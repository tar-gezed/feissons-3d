// Bank and garden east of the car park of the town hall, down to house 148 (q8Vq25, jtmMMu and XFRXG_, October 2024; plan from the
// PCRS orthophoto): net of the pasture along the road, old fence of stakes with its gate, a few rows left on the dug soil.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam } from "../primitives.js";
import { vegetableRow, wireFence } from "./kitchenGardens.js";

/** [crop, x0, z0, x1, z1] */
const ROWS = [
  ["leek", 20.5, 2.6, 25.4, 2.7], ["tuft", 20.4, 3.5, 25.2, 3.6], ["cabbage", 20.2, 4.9, 25.0, 5.0], ["tuft", 19.9, 6.6, 24.6, 6.8], ["beet", 19.6, 8.0, 24.3, 8.3],
  ["leek", 17.8, 13.6, 20.9, 12.6], ["tuft", 17.6, 15.0, 20.5, 14.2], ["cabbage", 17.5, 15.8, 20.3, 15.0],
];

/** Light net on white stakes that keeps a flock off the road. */
export function pastureNet(line, height = 0.92) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(long / 2.6)), m = Math.max(1, Math.round(long / 0.55));
    const at = (t, h) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, ground(x, z) + h, z]; };
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      const [x, y, z] = at(k / n, 0), lean = 0.12 * (noise(k * 5 + i) - 0.5);
      beam("paint", [x, y - 0.15, z], [x + lean, y + height + 0.1, z + lean], 0.016, 0xc9cbc4);
    }
    // The net sags a little between two stakes.
    const sag = (t) => 0.05 * Math.sin(Math.PI * ((t * n) % 1));
    for (let k = 0; k < m; k++) {
      const [s, e] = [k / m, (k + 1) / m];
      for (const h of [0.12, 0.36, 0.64, 1]) beam("paint", at(s, h * height - sag(s)), at(e, h * height - sag(e)), 0.005, h === 1 ? 0xcfd3c6 : 0x8fae86);
      if (k) beam("paint", at(s, 0.1), at(s, height - sag(s)), 0.004, 0x8fae86);
    }
  }
}

/** Gate of old pickets between two stakes. */
function gate(a, b) {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / 0.14), at = (t, h, off = 0) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, ground(x, z) + h, z + off]; };
  for (const t of [0, 1]) beam("timber", at(t, -0.3), at(t, 1.12), 0.1, 0x8a8172, true);
  for (const h of [0.3, 0.78]) beam("timber", at(0.03, h, 0.035), at(0.97, h, 0.035), 0.07, 0x857b6b, false, 0.035);
  for (let k = 0; k < n; k++) beam("timber", at((k + 0.5) / n, 0.06), at((k + 0.5) / n, 0.94 + 0.08 * noise(k * 7)), 0.09, color(0x91877a).multiplyScalar(0.86 + 0.24 * noise(k * 3 + 1)), false, 0.024);
}

export function addCarParkGarden() {
  pastureNet([[9.2, 4.4], [9.75, 0.4], [10.35, -1.5], [16, -1.35], [21.8, -0.95]]);
  gate([19.5, 1.25], [20.65, 1.3]);
  wireFence([[27.6, 1.5], [24, 1.4], [20.65, 1.3]], { height: 1.0, shade: 0x8d8577 });
  wireFence([[19.5, 1.25], [18.8, 4.6], [18.0, 8.6], [16.6, 12.4], [15.8, 14.4]], { height: 1.0, shade: 0x8d8577 });
  wireFence([[12.2, 1.9], [11.6, 4.4], [11.2, 7.0]], { height: 0.9, shade: 0x7d7365 });
  for (const [i, [crop, x0, z0, x1, z1]] of ROWS.entries()) vegetableRow(crop, [x0, z0], [x1, z1], 70 + i, 0.3);
}
