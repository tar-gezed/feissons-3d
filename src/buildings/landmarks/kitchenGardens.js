// Kitchen gardens of the village: rows read on the PCRS orthophoto (5 cm), late-autumn vegetables of the panoramas.
// The tilled earth itself is the "soil" of tools/review/surfaces.json.
import { color, mix, noise } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { plantFlower } from "../planting.js";
import { beam, plank } from "../primitives.js";

/** Model of tools/foliage/flower_models.py, step along the row, size of a full-grown plant. */
const CROPS = { leek: ["leek", 0.17, 0.92], cabbage: ["cabbage", 0.46, 0.9], beet: ["beet", 0.3, 0.86], tuft: ["lettuce", 0.21, 0.9] };

/** One row from a to b; `gaps`: share of the plants already picked. */
export function vegetableRow(crop, a, b, seed = 0, gaps = 0.12) {
  const { ground } = getBuildingContext(), [kind, pitch, size] = CROPS[crop], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / pitch));
  for (let k = 0; k < n; k++) {
    if (noise(seed * 7.3 + k * 3.7) < gaps) continue;
    const t = (k + 0.5) / n, x = mix(a[0], b[0], t) + 0.05 * (noise(seed + k * 5.1) - 0.5), z = mix(a[1], b[1], t) + 0.05 * (noise(seed + k * 9.7) - 0.5);
    plantFlower(kind, x, ground(x, z) - (kind === "cabbage" ? 0.035 : 0), z, { size: size * (0.75 + 0.4 * noise(seed * 5 + k * 2.3)), yaw: (k + seed) * 2.4, seed: k + seed });
  }
}

/** Tunnel of clouded plastic on hoops, centred on (x, z), its length along `along`. */
export function plasticTunnel([x, z], along, length = 3.6, r = 0.82) {
  const { batches, ground } = getBuildingContext(), film = color(0xb4b7ac), inward = [along[1], -along[0]], y = ground(x, z);
  const ring = (t, u) => [x + along[0] * u + inward[0] * Math.cos(t) * r, y - 0.1 + Math.sin(t) * r * (1.02 + 0.05 * Math.sin(u * 5.2)), z + along[1] * u + inward[1] * Math.cos(t) * r];
  const both = (q, shade) => { batches.paint.quad(...q, shade); batches.paint.quad(q[1], q[0], q[3], q[2], shade); };
  for (let i = 0; i < 6; i++) for (let k = 0; k < 10; k++) {
    const u0 = (i / 6 - 0.5) * length, u1 = ((i + 1) / 6 - 0.5) * length, t0 = (Math.PI * k) / 10, t1 = (Math.PI * (k + 1)) / 10;
    both([ring(t0, u0), ring(t0, u1), ring(t1, u1), ring(t1, u0)], film.clone().multiplyScalar(0.9 + 0.1 * ((i * 3 + k) % 3)));
  }
  for (const u of [-0.5, 0.5]) for (let k = 0; k < 10; k++) {
    const p = ring((Math.PI * k) / 10, u * length), q = ring((Math.PI * (k + 1)) / 10, u * length), c = ring(Math.PI / 2, u * length), flat = [[0, 0], [1, 0], [0.5, 1]];
    c[1] = y - 0.1;
    batches.paint.tri(c, p, q, film, flat);
    batches.paint.tri(c, q, p, film, flat);
  }
}

/** Wire fence on thin posts round a garden. */
export function wireFence(line, { height = 1.05, shade = 0x958c7c } = {}) {
  const { ground } = getBuildingContext();
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.1)), at = (t, h) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, ground(x, z) + h, z]; };
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("freshTimber", at(k / n, -0.15), at(k / n, height + 0.06 * noise(k * 3 + i)), 0.042, shade, true);
    for (let k = 0; k < n; k++) for (const h of [0.12, 0.45, 0.78, 1.0]) beam("iron", at(k / n, h * height), at((k + 1) / n, h * height), 0.006, 0x6f7371, true);
  }
}

/** [crop, x0, z0, x1, z1] */
const ROWS = [
  // North of house 6: dug over for the winter, two rows left at the foot.
  ["cabbage", 20.6, 110.6, 24.4, 113.4], ["leek", 21.0, 110.0, 24.9, 112.9],
  // Garden between the two sheds of the lane.
  ["leek", 69.0, -8.8, 69.0, -7.0], ["cabbage", 70.4, -8.7, 70.3, -6.7], ["cabbage", 71.0, -8.6, 70.9, -6.7], ["beet", 71.6, -8.5, 71.5, -6.7], ["leek", 72.2, -8.4, 72.1, -6.8], ["tuft", 66.4, -6.0, 73.8, -4.5], ["tuft", 66.3, -5.6, 73.6, -4.1],
  // North-west of house 38.
  ["cabbage", -64.2, 287.6, -61.0, 286.2], ["tuft", -64.0, 288.5, -60.6, 287.0], ["leek", -63.4, 289.6, -60.0, 288.2], ["tuft", -63.0, 290.6, -59.6, 289.1],
  ...[0, 1, 2, 3, 4].map((k) => ["beet", -61.7 + k * 0.72, 292.6 - k * 0.32, -59.9 + k * 0.72, 295.6 - k * 0.32]),
  // Two gardens behind Saint-Joseph.
  ["tuft", -8.3, 103.2, -8.2, 106.0], ["tuft", -7.7, 103.2, -7.6, 106.2], ["leek", -6.0, 103.1, -5.9, 106.2], ["cabbage", -5.0, 103.0, -4.9, 106.1], ["leek", -3.6, 103.0, -3.5, 105.9],
  ["beet", -2.7, 103.2, -2.6, 105.8], ["beet", -2.2, 103.2, -2.1, 105.8], ["beet", -1.7, 103.2, -1.6, 105.6],
  ...[0, 1, 2, 3].map((k) => ["cabbage", -1.1 + k * 0.42, 100.0, -1.1 + k * 0.42, 102.3]),
  ["cabbage", -7.9, 110.2, -7.7, 119.2], ["cabbage", -7.1, 110.1, -6.9, 119.2], ["leek", -6.4, 110.0, -6.1, 118.6], ["beet", -5.6, 110.0, -5.3, 117.6], ["tuft", -4.8, 109.9, -4.6, 114.4], ["tuft", -4.0, 109.8, -3.8, 112.4], ["tuft", -3.2, 109.7, -3.0, 111.6],
  // Fenced garden below the lane of the bend.
  ["cabbage", 96.2, 24.0, 98.6, 24.7], ["leek", 98.6, 24.0, 102.6, 25.3], ["cabbage", 96.1, 25.4, 102.3, 27.2], ["tuft", 96.0, 26.4, 102.0, 28.2], ["cabbage", 95.8, 27.4, 101.7, 29.2], ["tuft", 95.6, 28.4, 101.4, 30.1], ["leek", 95.5, 29.5, 100.9, 31.2], ["beet", 95.2, 30.7, 100.2, 32.3],
  // Above the wall of 128: leeks and cabbages across the slope, seedlings, the last rows by the dahlias.
  ...[0, 1, 2, 3, 4, 5].map((k) => [["leek", "cabbage", "beet"][k % 3], -42.0, 159.3 + k * 0.72, -36.8, 158.9 + k * 0.72]),
  ["tuft", -41.2, 165.6, -37.6, 165.0], ["tuft", -41.2, 166.4, -36.8, 165.7], ["cabbage", -35.6, 163.4, -32.0, 162.3], ["beet", -35.3, 164.2, -31.9, 163.0],
  // Strip between two boards behind the barn of Saint-Joseph.
  ["tuft", -29.3, 111.7, -26.0, 111.75], ["leek", -29.3, 112.1, -26.0, 112.15], ["tuft", -29.3, 112.5, -26.0, 112.55], ["cabbage", -34.4, 112.1, -30.2, 112.1],
];

export function addKitchenGardens() {
  const { ground } = getBuildingContext();
  for (const [i, [crop, x0, z0, x1, z1]] of ROWS.entries()) vegetableRow(crop, [x0, z0], [x1, z1], i + 1);
  plasticTunnel([-13.4, 115.4], [0.08, 0.997], 4.8, 1.25);
  // Closed below by the palisade of chalet 72, widened to the east since its garage was built.
  wireFence([[106.2, 25.4], [103.9, 23.8], [96.3, 21.3], [94.9, 28], [94, 33.2]]);
  wireFence([[100.9, 36.2], [101.9, 34.8], [103.1, 33.4], [104.3, 32.2], [105.5, 30.6], [106.4, 28], [106.2, 25.4]]);
  // Boards that hold the strip.
  for (const z of [111.0, 112.95]) for (let x = -35.4; x < -23.6; x += 3) {
    const b = Math.min(x + 2.98, -23.4);
    plank("timber", [x, ground(x, z) + 0.08, z], [b, ground(b, z) + 0.08, z], 0.05, 0.26, color(0xa79d8b).multiplyScalar(0.9 + 0.16 * noise(x)));
  }
}
