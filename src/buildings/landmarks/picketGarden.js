// Kitchen garden below house 154, closed by white pickets towards the orchard and by netting on the meadow (Savoie PCRS; LqfyHs, n21lfl,
// October 2024). Its tilled earth is the "soil" of tools/review/surfaces.json, its fence lines are in world/orangeHouse.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { NETTING, PICKETS } from "../../world/orangeHouse.js";
import { beam } from "../primitives.js";
import { vegetableRow, wireFence } from "./kitchenGardens.js";

/** [crop, x0, z0, x1, z1]: rows of the orthophoto, what a garden keeps in October. */
const ROWS = [
  ["cabbage", -21.4, -31.1, -18.6, -31.3], ["leek", -21.4, -30.2, -18.4, -30.4], ["beet", -21.3, -29.2, -18.3, -29.4], ["tuft", -21.2, -28.3, -18.2, -28.5],
  ["leek", -13.7, -33.0, -13.6, -29.6], ["cabbage", -17.0, -28.6, -13.8, -28.8], ["tuft", -16.9, -29.5, -14.4, -29.6], ["cabbage", -12.8, -30.2, -10.4, -30.5], ["tuft", -12.8, -31.0, -10.3, -31.3],
];

export function addPicketGarden() {
  const GATE = [5, 0.36, 0.66]; // side of PICKETS, from and to
  for (let i = 1; i < PICKETS.length; i++) {
    const [a, b] = [PICKETS[i - 1], PICKETS[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 0.135), posts = Math.max(1, Math.round(long / 2));
    const at = (t, h, off = 0) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x + ((b[1] - a[1]) / long) * off, ground(x, z) + h, z - ((b[0] - a[0]) / long) * off]; };
    const lengthwise = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]), size = (shade, thin, broad) => (lengthwise ? [broad, shade, false, thin] : [thin, shade, false, broad]);
    const gate = i === GATE[0] ? GATE : null, white = (k) => color(0xe4dfd2).multiplyScalar(0.84 + 0.2 * noise(k * 3.3 + i * 11));
    for (let k = 0; k <= n; k++) {
      const t = k / n, high = 0.98 + 0.07 * noise(k * 5.7 + i);
      if (gate && (Math.abs(t - gate[1]) < 0.02 || Math.abs(t - gate[2]) < 0.02)) continue;
      beam("freshTimber", at(t, 0.07), at(t, high), ...size(white(k), 0.022, 0.075));
    }
    // Rails and posts behind the pickets; the gate swings between two posts of its own.
    const stops = gate ? [0, gate[1], gate[2], 1] : Array.from({ length: posts + 1 }, (_, k) => k / posts);
    for (let k = 0; k < stops.length; k++) {
      beam("freshTimber", at(stops[k], -0.25, 0.06), at(stops[k], 1.1, 0.06), 0.09, 0xb9b3a4);
      if (k) for (const h of [0.27, 0.78]) beam("freshTimber", at(stops[k - 1], h, 0.035), at(stops[k], h, 0.035), ...size(0xc4beb0, 0.035, 0.07));
    }
  }
  wireFence(NETTING, { height: 1.1, shade: 0xa9a294 });
  for (const [i, [crop, x0, z0, x1, z1]] of ROWS.entries()) vegetableRow(crop, [x0, z0], [x1, z1], 40 + i);
  // Low rail along the foot of the bank in front of the house, on its short posts.
  const rail = [[-27.4, -34.85], [-25.2, -34.95], [-23.0, -34.9]];
  for (const [x, z] of rail) beam("freshTimber", [x, ground(x, z) - 0.25, z], [x, ground(x, z) + 0.56, z], 0.09, 0x9c9384);
  for (let k = 1; k < rail.length; k++) beam("freshTimber", ...[rail[k - 1], rail[k]].map(([x, z]) => [x, ground(x, z) + 0.5, z + 0.06]), 0.14, 0xbab2a2, false, 0.05);
}
