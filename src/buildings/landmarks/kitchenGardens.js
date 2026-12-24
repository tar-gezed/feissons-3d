// Kitchen gardens of the village: rows read on the PCRS orthophoto (5 cm), late-autumn vegetables of the panoramas.
// The tilled earth itself is the "soil" of tools/review/surfaces.json.
import { color, mix, noise } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { ball, beam, plank } from "../primitives.js";

/** Leek: a fan of blue-green blades. */
function leek(x, y, z, k) {
  for (let b = 0; b < 5; b++) {
    const a = k * 2.4 + b * 1.256, reach = 0.13 + 0.05 * ((k + b) % 3), h = 0.42 + 0.06 * ((k * 3 + b) % 4);
    beam("hedge", [x, y, z], [x + Math.cos(a) * reach, y + h, z + Math.sin(a) * reach], 0.036, [0x6d8a72, 0x7d9a80, 0x5f7c69][(k + b) % 3], false, 0.008);
  }
}

/** Cabbage or beet: open leaves round a heart. */
function cabbage(x, y, z, k, tones = [0x5d8246, 0x6f9452, 0x4b6d3f, 0x6b4a4a]) {
  const s = 0.13 + 0.05 * ((k * 5) % 3), shade = tones[k % tones.length];
  for (let b = 0; b < 5; b++) ball("hedge", x + Math.cos(b * 1.256 + k) * s * 0.7, y + s * 0.8, z + Math.sin(b * 1.256 + k) * s * 0.7, s * 0.8, s * 0.75, s * 0.32, b * 1.256 + k, shade);
  ball("hedge", x, y + s * 0.95, z, s * 0.62, s * 0.62, s * 0.62, k, shade);
}

/** Low tuft: strawberries, lamb's lettuce, seedlings. */
function tuft(x, y, z, k) {
  for (let b = 0; b < 4; b++) {
    const a = k * 1.9 + b * 1.57, r = 0.05 + 0.03 * noise(k * 3.1 + b);
    ball("hedge", x + Math.cos(a) * r, y + 0.045, z + Math.sin(a) * r, 0.07, 0.05, 0.035, a, [0x5c7d3c, 0x6d8c46, 0x4e6e38][(k + b) % 3]);
  }
}
const CROPS = { leek: [leek, 0.21], cabbage: [cabbage, 0.44], beet: [(x, y, z, k) => cabbage(x, y, z, k, [0x4d3f36, 0x505f35, 0x552f36]), 0.34], tuft: [tuft, 0.24] };

/** One row from a to b; `gaps`: share of the plants already picked. */
export function vegetableRow(crop, a, b, seed = 0, gaps = 0.12) {
  const { ground } = getBuildingContext(), [plant, pitch] = CROPS[crop], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / pitch));
  for (let k = 0; k < n; k++) {
    if (noise(seed * 7.3 + k * 3.7) < gaps) continue;
    const t = (k + 0.5) / n, x = mix(a[0], b[0], t) + 0.05 * (noise(seed + k * 5.1) - 0.5), z = mix(a[1], b[1], t) + 0.05 * (noise(seed + k * 9.7) - 0.5);
    plant(x, ground(x, z), z, k + seed * 3);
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
export function wireFence(line, { height = 1.05, shade = 0x7c7363 } = {}) {
  const { ground } = getBuildingContext();
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.1)), at = (t, h) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, ground(x, z) + h, z]; };
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("timber", at(k / n, -0.15), at(k / n, height + 0.06 * noise(k * 3 + i)), 0.07, shade, true);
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
  wireFence([[103.9, 23.8], [96.3, 21.3], [94.9, 28], [94.3, 33.1], [99.9, 34.7], [102.2, 30], [103.4, 25.6]]);
  // Boards that hold the strip.
  for (const z of [111.0, 112.95]) for (let x = -35.4; x < -23.6; x += 3) {
    const b = Math.min(x + 2.98, -23.4);
    plank("timber", [x, ground(x, z) + 0.08, z], [b, ground(b, z) + 0.08, z], 0.05, 0.26, color(0xa79d8b).multiplyScalar(0.9 + 0.16 * noise(x)));
  }
}
