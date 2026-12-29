// Firewood of house 71 in the meadow below it: long stacks of logs, split wood and branches under old corrugated sheets held by stones, and its letter
// box on a trunk beside the lane. Places from the Savoie PCRS, look from photographs of December 2026.
import { color, mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { logPile } from "../logPile.js";
import { beam, box, plank, segment } from "../primitives.js";
import { boulder } from "../stonework.js";
import { wood } from "./bendFarm.js";
import { sheets } from "./logShelters.js";

const FRESH = 0xeab27c, GREY = 0xa39b93, BARK = [0x7d6c5c, 0x8f8071, 0x6b5a4c, 0x9c8c78];
const SHEETS = [[0x9ba6aa, 0.3], [0xaab3b5, 0.45], [0x87949a, 0.2]];
/** Front from its left end to its right one, height, shade of the ends, share of the front filled with branches at the top. */
const STACKS = [
  [[157.05, 69.85], [160.5, 71.45], 1.45, GREY, 0.35], [[160.62, 71.5], [162.95, 72.45], 1.3, GREY, 0], [[163.05, 72.45], [165.3, 73.4], 1.6, FRESH, 0],
  [[163.3, 66.75], [166.75, 67.95], 1.25, 0xb49c85, 0.4], [[166.85, 67.98], [170.4, 68.7], 1.3, 0xb49c85, 0.3], [[171.35, 69.15], [173.75, 70.3], 1.35, FRESH, 0], [[173.85, 70.45], [175.6, 71.4], 1.2, 0xb49c85, 0],
  [[174.95, 68.85], [178.95, 65.45], 1.25, FRESH, 0], [[176.35, 65.55], [179.9, 63.15], 1.15, GREY, 0.25],
];

function stack([a, b, high, shade, twigs], seed) {
  const e = segment(a, b, -1), w = e.len, DEPTH = 1.35, random = seedRandom(seed), level = (u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
  const f = e.normal[1] > 0 ? e : segment(a, b, 1), foot = (u) => level(u, 0) + 0.04, line = (u) => mix(foot(0), foot(w), u / w) + high, top = (u) => line(u) + 0.03 * Math.sin(u * 2.7 + seed), logs = (u) => top(u) - twigs;
  const rear = segment(b, a, -1), r = rear.normal[1] * f.normal[1] < 0 ? rear : segment(b, a, 1);
  logPile(f, 0, w, foot, logs, 0, seed, shade, DEPTH - 0.1);
  logPile(r, 0, w, (u) => level(w - u, -DEPTH) + 0.02, (u) => logs(w - u), DEPTH, seed + 5, shade);
  // Ends: the last logs seen from their side.
  for (const u of [0.02, w - 0.02]) for (let y = foot(u) + 0.05, k = 0; y < logs(u) - 0.04; y += 0.098, k++) {
    const half = -DEPTH / 2 + 0.08 * Math.sin(k * 3.7), tone = wood(BARK[(k * 3 + seed) % 4], k);
    beam("timber", f.at(u, y, -0.02), f.at(u + 0.01, y, half + 0.02), 0.05, tone, true);
    beam("timber", f.at(u + 0.01, y, half - 0.02), f.at(u, y, -DEPTH + 0.02), 0.048, tone, true);
  }
  // Branches laid along the top.
  for (let k = 0, n = Math.round(twigs * 90); k < n; k++) {
    const long = mix(0.9, 1.9, random()), u = mix(0.02, w - 0.02 - long, random()), d = mix(-DEPTH + 0.05, 0.05, k % 2 ? 0.88 + 0.12 * random() : random()), y = logs(u) + twigs * (0.08 + 0.85 * random());
    beam("timber", f.at(u, y, d), f.at(u + long, y + (random() - 0.5) * 0.07, d + (random() - 0.5) * 0.08), mix(0.016, 0.036, random()), wood(BARK[k % 4], k), true);
  }
  // Sheets falling a little to the north, stones on them.
  const cover = (u, d) => line(u) + 0.11 + 0.07 * (d / DEPTH);
  sheets(f, -0.12, w + 0.12, 0.28, -DEPTH - 0.3, cover, SHEETS, seed + 9);
  for (const d of [-0.12, -DEPTH + 0.12]) beam("timber", f.at(0, cover(0, d) - 0.055, d), f.at(w, cover(w, d) - 0.055, d), 0.07, 0x8a7760);
  for (let k = 0, n = Math.round(w * 1.1); k < n; k++) {
    const u = (w * (k + 0.3 + 0.4 * random())) / n, d = -DEPTH * random(), s = mix(0.12, 0.2, random()), [x, y, z] = f.at(u, cover(u, d), d);
    boulder(x, y + s * 0.34, z, s, s * 0.7, s * 0.85, random() * 3, 0xcfcac0, k + seed);
  }
}

/** Little weathered house on a barked trunk, its door towards the lane. */
function letterBox() {
  const [x, z] = [160.05, 88.05], y = ground(x, z), yaw = 0.62, old = color(0x9a8d7c).multiplyScalar(1.15), at = (a, h, b) => [x + a * Math.cos(yaw) + b * Math.sin(yaw), y + h, z - a * Math.sin(yaw) + b * Math.cos(yaw)];
  const put = (mat, a, h, b, sx, sy, sz, shade) => { const [px, py, pz] = at(a, h, b); box(mat, px, py, pz, sx, sy, sz, yaw, shade); };
  beam("timber", [x, y - 0.15, z], [x, y + 0.82, z], 0.17, 0xb3a58f, true);
  put("timber", 0, 0.85, 0, 0.52, 0.05, 0.46, old);
  put("paint", 0, 1.1, -0.01, 0.4, 0.44, 0.34, 0x40372e);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) put("timber", 0.215 * s, 1.1, -0.15 + 0.1 * k, 0.025, 0.46, 0.094, wood(old, k + s));
  for (let k = 0; k < 4; k++) put("timber", 0, 0.94 + 0.105 * k, 0.185, 0.4, k === 3 ? 0.08 : 0.099, 0.025, wood(old, k * 2));
  put("paint", 0, 1.205, 0.2, 0.27, 0.05, 0.012, 0xd9dcda);
  // Two boards on each slope, the upper one lapping the lower, a strip over the ridge.
  for (const s of [-1, 1]) {
    plank("timber", at(s * 0.13, 1.432, 0.02), at(s * 0.32, 1.3, 0.02), 0.58, 0.018, wood(old, 5 + s));
    plank("timber", at(0, 1.54, 0.02), at(s * 0.165, 1.425, 0.02), 0.6, 0.018, wood(old, 9 + s));
  }
  beam("timber", at(0, 1.538, -0.28), at(0, 1.538, 0.32), 0.03, wood(old, 3));
  for (const [h, w] of [[1.345, 0.4], [1.415, 0.22]]) put("timber", 0, h, 0.185, w, 0.075, 0.022, old);
  put("paint", 0, 1.38, 0.213, 0.13, 0.085, 0.006, 0xb98a4e);
  // Number painted on the plate.
  for (const [a, h, sx, sy] of [[-0.028, 1.408, 0.036, 0.009], [-0.018, 1.378, 0.01, 0.056], [0.028, 1.38, 0.01, 0.062]]) put("paint", a, h, 0.2165, sx, sy, 0.003, 0xf2efe6);
}

export function addPeachWoodpiles() {
  STACKS.forEach((row, k) => stack(row, 7110 + 17 * k));
  letterBox();
}
