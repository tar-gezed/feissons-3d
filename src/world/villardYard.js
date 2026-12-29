// Ground around the Maison du Villard, measured on the drone photos (DJI_0050 from above, DJI_0134, DJI_0126 and the
// aerial view from the south-west, matched to a few centimetres on the corners of the house) and on the Savoie PCRS.
// The photos have the last word over the LiDAR, which smooths every step and wall of this yard into a slope.
import { clamp, mix } from "../core/utils.js";

/** Frame of the house: u along the front to the east, v towards the road. */
export const homeAt = (u, v) => [-62.55 + 0.98499 * u - 0.17263 * v, 201.65 - 0.17263 * u - 0.98499 * v];
export const PAVING = 5.03, TERRACE = 7.9, PARKING = 10.7;

/** Outline of the pavers under the terrace: level, rounded towards the meadow, back to the garage door. */
export const PAVED = [
  [-3.95, 2.38], [-5.2, 2.38], [-5.36, 1.3], [-5.3, 0.2], [-5.02, -0.62], [-4.55, -1.38], [-3.86, -1.98], [-2.9, -2.4], [-1.6, -2.62], [0, -2.68],
  [2.4, -2.7], [4.4, -2.72], [4.86, -2.5], [5.06, -1.9], [5.1, 0], [-3.51, 0], [-3.51, 0.3], [-3.95, 0.3],
];

/** Stone wall that holds the lawn, from the terrace to the lane: u, v, foot, top. */
export const LAWN_WALL = [
  [-5.75, 2.62, 5.0, 7.84], [-7.0, 3.38, 5.45, 7.86], [-8.4, 4.1, 5.72, 7.86], [-10.5, 5.0, 6.1, 7.86], [-11.8, 5.62, 6.42, 7.84], [-13.1, 6.35, 6.85, 7.78], [-14.3, 7.3, 7.3, 7.72],
];
/** Rows of concrete logs under the hedge: u, v of the lowest one. */
export const LOG_ROWS = { line: [[-3.72, 9.12], [-6.3, 9.12], [-8.7, 9.36], [-10.9, 9.8]], step: 0.3, rise: 0.27, rows: 3, foot: 7.86 };

/** Slabs of washed gravel on the east side, the paved landing at the foot of the steps, the concrete wall of the parking. */
export const PATIO = { level: 7.93, west: 6.29, east: 11.3, south: 1.89, north: 6.0 };
export const LANDING = { level: 8.05, outline: [[11.3, 6.0], [11.3, 3.56], [12.5, 3.38], [13.6, 3.62], [13.54, 4.5], [11.79, 6.0]] };
export const PARKING_WALL = { from: 9.15, to: 12.06, face: 5.98, thick: 0.4 };

/**
 * Steps rebuilt in 2026, from the landing to the road: 18 concrete kerbs with small pavers behind them. The front edge of each one, at its end on the
 * meadow side (measured on five photos of the owner matched to the house): u, v.
 */
const kerbs = [
  [13.54, 4.50], [13.87, 4.89], [14.17, 5.29], [14.48, 5.68], [14.80, 6.08], [15.06, 6.47], [15.37, 6.82], [15.67, 7.19], [15.93, 7.54],
  [16.20, 7.90], [16.49, 8.24], [16.78, 8.60], [17.05, 9.02], [17.26, 9.53], [17.43, 10.12], [17.54, 10.73], [17.57, 11.35], [17.50, 11.95],
];
/** Lengths of the first kerbs: they widen towards the wall of the parking, where the lavenders stand. */
const wide = [2.3, 1.5, 1.28, 1.16];
/** The steps: `near` and `far` ends of the front edge (meadow side, bank side), the way up, the depth of the tread, its level. */
export const STEPS = kerbs.map((near, i) => {
  const a = kerbs[Math.max(0, i - 1)], b = kerbs[Math.min(kerbs.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), up = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const next = kerbs[i + 1] ?? [near[0] + up[0] * 0.4, near[1] + up[1] * 0.4], w = wide[i] ?? 1.08;
  return { near, far: [near[0] - up[1] * w, near[1] + up[0] * w], up, wide: w, deep: Math.hypot(next[0] - near[0], next[1] - near[1]), level: 8.05 + (i + 1) * 0.17 };
});
/** Apron of white concrete behind the last kerb, down to the asphalt of the road (photograph 1 of Christmas 2026): from its meadow end round to the bank. */
export const APRON = [[17.5, 12.03], [17.49, 12.4], [17.46, 12.75], [17.37, 12.77], [17.24, 12.63], [17.08, 12.53], [16.9, 12.39], [16.73, 12.32], [16.5, 12.18], [16.27, 12.07], [16.13, 11.97], [16.12, 11.87], [16.2, 11.8], [16.42, 11.88]];
const middle = ({ near, far, up, deep, level }, by = 0) => [(near[0] + far[0]) / 2 + (up[0] * deep) / 2, (near[1] + far[1]) / 2 + (up[1] * deep) / 2, level + by];

const line = (points, by = 0) => points.map(([u, v, h], i) => {
  const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [...homeAt(u + ((b[1] - a[1]) / l) * by, v - ((b[0] - a[0]) / l) * by), h];
});
const wallFoot = LAWN_WALL.map(([u, v, foot]) => [u, v, foot]), wallTop = LAWN_WALL.map(([u, v, , top]) => [u, v, top - 0.05]);

/**
 * Bank between the parking and the steps, held by tiers of concrete planters (photos of the owner, summer): section by section from the corner of the
 * parking wall up along the steps, its foot [u, v, h] and its top [u, v], level with the parking.
 */
const bank = [[12.1, 6.03], [12.2, 6.15], [12.35, 6.35], [12.75, 7.05], [13.2, 7.62], [13.62, 8.1], [14.12, 8.62], [14.72, 9.25], [15.35, 9.85], [16.0, 10.75]].map((top, k) => {
  if (!k) return [[12.07, 5.96, STEPS[0].level - 0.06], top]; // against the wall
  const { far, near, level, wide: w } = STEPS[[0, 1, 2, 4, 6, 8, 10, 12, 14, 15][k]], d = 0.1 / w;
  return [[far[0] + (far[0] - near[0]) * d, far[1] + (far[1] - near[1]) * d, level - 0.06], top];
});
const TIERS = 7, TIER = 0.394, BASE = 8.0, BANK_TOP = PARKING + 0.02;
/** Along the bank: `s` from 0 to 1, `q` from its foot to its top. */
const bankAt = (s, q) => {
  const k = Math.min(bank.length - 2, Math.floor(s * (bank.length - 1))), t = s * (bank.length - 1) - k, mix = (a, b) => a + (b - a) * t;
  const [f, g] = [bank[k][0], bank[k + 1][0]], [e, d] = [bank[k][1], bank[k + 1][1]], u = mix(f[0], g[0]), v = mix(f[1], g[1]);
  return { u: u + (mix(e[0], d[0]) - u) * q, v: v + (mix(e[1], d[1]) - v) * q, foot: mix(f[2], g[2]) };
};
/** The tiers: `base`, `top` and the points [u, v] of each row of planters; it stops where the steps have climbed to its top. */
export const BANK_TIERS = Array.from({ length: TIERS }, (_, k) => {
  const base = BASE + k * TIER, top = Math.min(base + TIER, BANK_TOP), points = [];
  for (let i = 0; i <= 90; i++) {
    const { foot } = bankAt(i / 90, 0), q = Math.max(0, (base - foot) / (BANK_TOP - foot));
    if (foot > top - 0.1) break;
    const { u, v } = bankAt(i / 90, q);
    points.push([u, v, i / 90, q]);
  }
  return { base, top, points };
});
export { bankAt };
/** The ground stays under the earth of the tiers, and comes up to the parking behind the last one. */
const bankLevel = (x, z) => {
  let best = [Infinity, 0, 0];
  for (let i = 0; i <= 45; i++) for (let j = 0; j <= 8; j++) {
    const { u, v } = bankAt(i / 45, j / 8), [a, b] = homeAt(u, v), d = (a - x) ** 2 + (b - z) ** 2;
    if (d < best[0]) best = [d, i / 45, j / 8];
  }
  const [, s, q] = best, { foot } = bankAt(s, 0), h = foot + (BANK_TOP - foot) * q;
  return h > BASE + (TIERS - 1) * TIER + 0.06 ? BANK_TOP - 0.04 : Math.max(h - TIER + 0.04, foot - 0.14);
};

/** Verge between the road and shed 111 (landmarks/ribbedShed.js, u along its wall, v away from the road): it hides the foot of the wall. */
const shedVerge = (x, z) => { const u = 0.8967 * (x + 95) + 0.4425 * (z - 196.4), v = 0.8967 * (z - 196.4) - 0.4425 * (x + 95); return mix(7.3 - 0.15 * Math.abs(u - 3.4), 7.72 - 0.05 * Math.abs(u - 3.4), clamp(-v / 3.2, 0, 1)); };

export const villardYardEdits = [
  { area: [[0.2, 0.3], [6.8, 0.3], [6.8, -3.2], [0.2, -3.2]].map(([u, v]) => [-95 + 0.8967 * u - 0.4425 * v, 196.4 + 0.4425 * u + 0.8967 * v]), level: shedVerge, feather: 0.7 },
  // Lawn, level from the wall to the concrete logs, and the terraces of the bank behind them.
  { width: 4.6, feather: 0.5, points: line([[-3.6, 6.9, 7.85], [-7.5, 7.2, 7.85], [-10.9, 7.7, 7.84]]) },
  { width: 1.5, feather: 0.4, points: line(wallTop, 0.9) },
  ...[2, 1, 0].map((k) => ({ width: 0.56 + (k === 2 ? 0.5 : 0), feather: k === 2 ? 0.5 : 0.08, points: line(LOG_ROWS.line.map(([u, v]) => [u, v + LOG_ROWS.step * (k + 0.55) + (k === 2 ? 0.25 : 0), LOG_ROWS.foot + LOG_ROWS.rise * (k + 1) - 0.05])) })),
  // Foot of the lawn wall and paved yard.
  { width: 1.3, feather: 0.5, points: line(wallFoot, -0.8) },
  { width: 2.9, feather: 0.4, points: line([[-5.4, -1.32, PAVING - 0.05], [5.3, -1.32, PAVING - 0.05]]) },
  { width: 1.9, feather: 0.3, points: line([[-4.4, -0.4, PAVING - 0.05], [-4.4, 2.3, PAVING - 0.05]]) },
  { width: 2.5, feather: 0.6, points: line([[-5.5, 0.95, PAVING - 0.04], [-6.4, 1.3, 5.26], [-7.4, 1.7, 5.58], [-8.4, 2.1, 5.84]]) },
  // Parking, level up to the concrete wall that holds it.
  { width: 1.9, feather: 0.2, points: line([[6.3, 7.06, PARKING - 0.02], [12.5, 7.06, PARKING]]) },
  // Gravel between the house and the road: the LiDAR swells against the wall.
  { width: 2.2, feather: 0.9, points: line([[-2.1, 10.3, 9.98], [1, 10.2, 10.2], [5.5, 10.2, 10.42], [8.4, 10.4, 10.6]]) },
  { area: [...bank.map(([, [u, v]]) => homeAt(u, v)), ...bank.map(([[u, v]]) => homeAt(u, v)).reverse()], level: bankLevel, feather: 0.12 },
  // End of the slabs along the west wall, level up to the logs.
  { width: 1.1, feather: 0.3, points: line([[-5.3, 8.5, 7.86], [-3.4, 8.5, 7.86]]) },
  // Beaten earth between the last step and the road, level with it.
  { area: [[17.62, 11.86], [16.3, 11.7], [16.3, 12.9], [17.8, 13.1]].map((p) => homeAt(...p)), level: () => STEPS[17].level - 0.025, feather: 0.5 },
  // Steps, the ground a hand under their pavers; then the landing and the slabs, level up to the wall of the parking.
  { width: 1.06, feather: 0.45, points: STEPS.slice(2, 17).map((step) => { const [u, v, h] = middle(step, -0.12); return [...homeAt(u, v), h]; }) },
  ...STEPS.slice(0, 3).map(({ near, far, up, deep, level }) => ({ area: [near, far, [far[0] + up[0] * deep, far[1] + up[1] * deep], [near[0] + up[0] * deep, near[1] + up[1] * deep]].map((p) => homeAt(...p)), level: () => level - 0.13, feather: 0.1 })),
  { area: [STEPS[17].near, STEPS[17].far, [16.1, 11.95], [17.42, 12.85]].map((p) => homeAt(...p)), level: () => STEPS[17].level - 0.03, feather: 0.14 },
  { area: LANDING.outline.map(([u, v]) => homeAt(u, v)), level: () => LANDING.level - 0.12, feather: 0.16 },
  { area: [[6.2, 1.84], [11.4, 1.84], [11.4, 6.18], [9.1, 6.18], [9.1, 6.4], [6.2, 6.4]].map((p) => homeAt(...p)), level: () => PATIO.level - 0.08, feather: 0.12 },
];
