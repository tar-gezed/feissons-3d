/**
 * North side of the church road below house 99: rubble wall of the lawn, the four troughs in a row, curved garden stair.
 * The LiDAR melts them into the bank. Plan from the Savoie PCRS (5 cm), levels from the LiDAR of the road, heights from
 * the panoramas OAoi3F, GlJtp4, OA9K5Q and rr82Ul (October 2024), whose cameras were solved on that plan.
 * Drawn by buildings/landmarks/roadFountain.js.
 */
/** Middle of the wall: x, z, ground at its foot, its top. */
export const LAWN_WALL = [
  [182.28, 26.2, 62.82, 63.42], [181.93, 27.25, 62.62, 63.4], [182.25, 27.95, 62.45, 63.38], [184.05, 28.6, 62.3, 63.3], [186.05, 29.24, 62.2, 63.12],
  [188.05, 29.78, 62.1, 62.93], [190.05, 29.98, 62.08, 62.76], [193.08, 30.23, 62.02, 62.62],
];
/** Nosings of the stair, from the yard up: inner and outer ends. */
export const NOSINGS = [
  [182.5, 25.0, 182.15, 26.0], [182.9, 24.92, 182.62, 26.08], [183.32, 25.05, 183.24, 26.2], [183.66, 25.1, 183.73, 26.25], [184.06, 25.14, 184.24, 26.2], [184.46, 25.08, 184.8, 26.12],
  [184.84, 24.96, 185.36, 26.02], [185.2, 24.75, 185.9, 25.76], [185.6, 24.48, 186.4, 25.48], [186.05, 24.2, 186.9, 25.14], [186.48, 23.94, 187.34, 24.76], [186.9, 23.64, 187.76, 24.32],
  [187.27, 23.24, 188.16, 23.86], [187.6, 22.86, 188.5, 23.38], [187.86, 22.5, 188.78, 22.94], [188.02, 22.12, 189.0, 22.48], [188.1, 21.74, 189.14, 22.0], [188.16, 21.36, 189.25, 21.55], [188.2, 21.0, 189.3, 21.13], [188.2, 20.62, 189.32, 20.75],
];
export const YARD = 62.86, RISE = 0.158;
/** Level of the tread behind the nosing `k`. */
export const tread = (k) => YARD + RISE * (k + 1);
/** Front left corner of the troughs on the road side, their direction, level of the rims. */
export const TROUGHS = [[192.92, 31.42, 0.9935, 0.1138, 62.55], [195.07, 31.665, 0.9935, 0.1138, 62.53], [197.33, 31.93, 0.991, 0.1337, 62.42], [199.36, 32.205, 0.991, 0.1337, 62.42]];

const offset = (d, column, lift, from = 0, to = LAWN_WALL.length) => LAWN_WALL.map((p, i) => {
  const a = LAWN_WALL[Math.max(0, i - 1)], c = LAWN_WALL[Math.min(LAWN_WALL.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[1] - a[1]);
  return [p[0] - (d * (c[1] - a[1])) / l, p[1] + (d * (c[0] - a[0])) / l, p[column] + lift];
}).slice(from, to);

export const roadFountainEdits = [
  // Lawn held by the wall.
  { width: 0.9, feather: 1.3, points: offset(-1.05, 3, 0.08) },
  { width: 0.62, feather: 0.12, points: offset(-0.56, 3, -0.04) },
  // Lawn flush with the back rim of the troughs, the road at their front.
  { width: 0.7, feather: 0.3, points: [[193.5, 29.85, 62.56], [197.1, 30.27, 62.56], [201.6, 30.87, 62.5]] },
  { width: 1.05, feather: 0.1, points: [[193.45, 30.98, 62.02], [197.2, 31.42, 62.02], [200.9, 31.95, 62.1]] },
  // The road along the foot of the wall and of the troughs.
  { width: 0.8, feather: 0.14, points: offset(0.52, 2, 0) },
  { width: 0.8, feather: 0.12, points: [[192.6, 31.95, 62.0], [197.3, 32.45, 62.0], [199.4, 32.7, 62.04], [201.6, 33.05, 62.16]] },
  // Planters held by low walls in steps up the house, bed of the stair, then its landing of flagstones, one riser above the last tread.
  { width: 0.95, feather: 0.1, points: [[183.45, 23.98, 63.5], [184.3, 24.34, 63.5]] },
  { width: 0.95, feather: 0.1, points: [[183.3, 24.3, 63.5], [184.55, 24.35, 63.5]] },
  { width: 0.9, feather: 0.1, points: [[185.65, 24.0, 64.25], [185.85, 23.25, 64.25], [186.65, 23.1, 64.25]] },
  { width: 1.05, feather: 0.1, points: [[186.2, 22.15, 64.95], [187.3, 22.1, 64.95]] },
  { width: 0.75, feather: 0.1, points: [[186.4, 21.2, 65.55], [187.8, 21.15, 65.55]] },
  { width: 1.12, feather: 0.16, points: NOSINGS.slice(0, -1).map(([a, b, c, d], k) => {
    const [e, f, g, h] = NOSINGS[k + 1];
    return [(a + c + e + g) / 4, (b + d + f + h) / 4, tread(k) - 0.16];
  }) },
  { width: 1.2, feather: 0.12, points: [[186.75, 19.95, 65.99], [188.75, 20.02, 65.99]] },
];
