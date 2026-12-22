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
  { width: 2.2, feather: 0.9, points: line([[-3.3, 10.2, 9.95], [1, 10.2, 10.2], [5.5, 10.2, 10.42], [8.4, 10.4, 10.6]]) },
  // Patio with its brick landing and flower bed.
  { width: 3.9, feather: 0.12, points: line([[6.2, 3.75, 7.86], [11.9, 3.75, 7.86]]) },
  { width: 2.2, feather: 0.4, points: line([[11.9, 3.3, 7.86], [13.1, 3.9, 7.9]]) },
];
