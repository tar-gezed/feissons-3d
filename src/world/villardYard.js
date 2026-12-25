// Ground around the Maison du Villard, measured on the drone photos (DJI_0050 from above, DJI_0134, DJI_0126 and the
// aerial view from the south-west, matched to a few centimetres on the corners of the house) and on the Savoie PCRS.
// The photos have the last word over the LiDAR, which smooths every step and wall of this yard into a slope.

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

/** Slate steps from the brick landing to the road: u, v (17 steps of 16 cm). */
const climb = [[13.6, 4.93], [14.1, 5.4], [14.45, 5.79], [14.79, 6.17], [15.14, 6.57], [15.42, 6.96], [15.74, 7.35], [15.99, 7.74], [16.26, 8.13], [16.56, 8.48], [16.71, 8.93], [16.93, 9.29], [17.18, 9.73], [17.39, 10.05], [17.66, 10.38], [17.78, 10.9], [17.74, 11.46]];
export const STEPS = climb.map(([u, v], i) => [u, v, 8.06 + i * 0.16]);

const line = (points, by = 0) => points.map(([u, v, h], i) => {
  const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [...homeAt(u + ((b[1] - a[1]) / l) * by, v - ((b[0] - a[0]) / l) * by), h];
});
const wallFoot = LAWN_WALL.map(([u, v, foot]) => [u, v, foot]), wallTop = LAWN_WALL.map(([u, v, , top]) => [u, v, top - 0.05]);

/**
 * Bank between the parking and the steps, held by tiers of concrete pales (photos of the owner, summer): section by section from the corner of the
 * parking wall up along the steps, its foot [u, v, h] and its top [u, v], level with the parking.
 */
const bank = (() => {
  const beside = (i, d = 0.62) => {
    const [u, v, h] = STEPS[i], [a, b] = STEPS[i - 1] ?? STEPS[0], [c, e] = STEPS[i + 1], l = Math.hypot(c - a, e - b);
    return [u - ((e - b) / l) * d, v + ((c - a) / l) * d, h - 0.1];
  };
  return [
    [[12.2, 5.26, 7.95], [12.14, 5.95]], [[12.72, 5.24, 7.96], [12.22, 6.08]], [beside(0), [12.32, 6.2]], [beside(2), [12.75, 7.05]], [beside(4), [13.2, 7.62]], [beside(6), [13.62, 8.1]],
    [beside(8), [14.12, 8.62]], [beside(10), [14.72, 9.25]], [beside(12), [15.35, 9.85]], [beside(14), [16.1, 10.75]],
  ];
})();
const TIERS = 7, TIER = 0.394, BASE = 7.94, BANK_TOP = PARKING + 0.02;
/** Along the bank: `s` from 0 to 1, `q` from its foot to its top. */
const bankAt = (s, q) => {
  const k = Math.min(bank.length - 2, Math.floor(s * (bank.length - 1))), t = s * (bank.length - 1) - k, mix = (a, b) => a + (b - a) * t;
  const [f, g] = [bank[k][0], bank[k + 1][0]], [e, d] = [bank[k][1], bank[k + 1][1]], u = mix(f[0], g[0]), v = mix(f[1], g[1]);
  return { u: u + (mix(e[0], d[0]) - u) * q, v: v + (mix(e[1], d[1]) - v) * q, foot: mix(f[2], g[2]) };
};
/** The tiers: `base`, `top` and the points [u, v] of each row of pales; it stops where the steps have climbed to its top. */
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

export const villardYardEdits = [
  // Lawn, level from the wall to the concrete logs, and the terraces of the bank behind them.
  { width: 4.6, feather: 0.5, points: line([[-3.6, 6.9, 7.85], [-7.5, 7.2, 7.85], [-10.9, 7.7, 7.84]]) },
  { width: 1.5, feather: 0.4, points: line(wallTop, 0.9) },
  ...[2, 1, 0].map((k) => ({ width: 0.56 + (k === 2 ? 0.5 : 0), feather: k === 2 ? 0.5 : 0.08, points: line(LOG_ROWS.line.map(([u, v]) => [u, v + LOG_ROWS.step * (k + 0.55) + (k === 2 ? 0.25 : 0), LOG_ROWS.foot + LOG_ROWS.rise * (k + 1) - 0.05])) })),
  // Foot of the lawn wall and paved yard.
  { width: 1.3, feather: 0.5, points: line(wallFoot, -0.8) },
  { width: 2.9, feather: 0.4, points: line([[-5.4, -1.32, PAVING - 0.05], [5.3, -1.32, PAVING - 0.05]]) },
  { width: 1.9, feather: 0.3, points: line([[-4.4, -0.4, PAVING - 0.05], [-4.4, 2.3, PAVING - 0.05]]) },
  { width: 2.5, feather: 0.6, points: line([[-5.5, 0.95, PAVING - 0.04], [-6.4, 1.3, 5.26], [-7.4, 1.7, 5.58], [-8.4, 2.1, 5.84]]) },
  // Steps in the meadow: a ramp just wider than they are.
  { width: 1.15, feather: 0.55, points: STEPS.map(([u, v, h]) => [...homeAt(u, v), h - 0.1]) },
  // Parking, level up to the concrete wall that holds it.
  { width: 1.9, feather: 0.2, points: line([[6.3, 6.95, PARKING - 0.02], [12.5, 6.95, PARKING]]) },
  // Gravel between the house and the road: the LiDAR swells against the wall.
  { width: 2.2, feather: 0.9, points: line([[-2.1, 10.3, 9.98], [1, 10.2, 10.2], [5.5, 10.2, 10.42], [8.4, 10.4, 10.6]]) },
  { area: [...bank.map(([, [u, v]]) => homeAt(u, v)), ...bank.map(([[u, v]]) => homeAt(u, v)).reverse()], level: bankLevel, feather: 0.12 },
  // End of the slabs along the west wall, level up to the logs.
  { width: 1.1, feather: 0.3, points: line([[-5.3, 8.5, 7.86], [-3.4, 8.5, 7.86]]) },
  // Patio with its brick landing and flower bed.
  { width: 3.9, feather: 0.12, points: line([[6.2, 3.75, 7.86], [11.9, 3.75, 7.86]]) },
  { width: 2.2, feather: 0.4, points: line([[11.9, 3.3, 7.86], [13.1, 3.9, 7.9]]) },
];
