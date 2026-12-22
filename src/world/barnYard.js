/**
 * Cellar under the canopy of the long barn of Le Villard: a concrete box open on the yard, its roof one metre above
 * the porch beside it, and the bank east of the yard held by boulders. The LiDAR melts all of it into one slope.
 * Plan from the PCRS orthophoto, heights from the panoramas c1SbMO and pVV2ir (Oct. 2024).
 *
 * Frame: `u` along the edge of the canopy from its south-east corner westwards, `v` from that edge to the wall.
 */
const ORIGIN = [99.6, 191.7], ALONG = [-0.833, -0.553];
export const cellarPoint = (u, v) => [ORIGIN[0] + ALONG[0] * u - ALONG[1] * v, ORIGIN[1] + ALONG[1] * u + ALONG[0] * v];

/** Inside of the cellar; levels of its floor, of the porch west of it, and of the slab that covers it. */
export const CELLAR = { from: 0.7, to: 5.55, depth: 4, wall: 0.36, floor: 23.5, porch: 25.05, slab: 26.1 };

/** Foot of the boulder wall, from the cellar to the lane: x, z, foot, top. */
export const BOULDERS = [[99.2, 191.75, 23.5, 26.05], [98.75, 193.4, 23.62, 25.95], [98.3, 195.2, 23.8, 25.7], [97.85, 197, 23.95, 25.2], [97.6, 198.4, 24.05, 24.75]];

/** Low wall between the ramp of the cellar and the yard west of it: x, z, top. */
export const RAMP_WALL = [[94.86, 188.75, 25.0], [94.35, 190.2, 24.8], [93.85, 191.7, 24.45]];

const run = (v, u0, u1, level) => [[...cellarPoint(u0, v), level], [...cellarPoint(u1, v), level]];
const { from, to, floor, porch, slab } = CELLAR;

export const barnYardEdits = [
  // Porch on the slab level east of the cellar, then the lower one west of it.
  ...[0.5, 1.5, 2.5, 3.5].map((v) => ({ width: 1.1, feather: 0.1, points: run(v, -0.1, 0.15, slab - 0.02) })),
  ...[0.45, 0.95, 1.45, 1.95, 2.45, 2.95, 3.45, 3.95].map((v) => ({ width: 1, feather: 0.12, points: run(v, to + 0.4, 13.2, porch) })),
  // Yard west of the ramp, down to the lane.
  { width: 2.2, feather: 0.8, points: [[93.2, 188.6, 24.93], [92.75, 190.1, 24.7], [92.3, 191.8, 24.42], [92.0, 194, 24.15]] },
  // Bank behind the boulders.
  { width: 1.6, feather: 0.7, points: BOULDERS.map(([x, z, , top]) => [x + 1.35, z + 0.35, top - 0.03]) },
  // Ramp and floor of the cellar.
  { width: 1.6, feather: 0.5, points: [[95.6, 197.4, 23.98], [96.0, 194.6, 23.75], [96.6, 192.2, 23.55]] },
  { width: 1.2, feather: 0.12, points: BOULDERS.map(([x, z, foot]) => [x - 0.45, z - 0.1, foot]) },
  { width: 0.9, feather: 0.1, points: [[95.29, 188.9, floor], [94.79, 190.35, 23.6], [94.28, 191.85, 23.85]] },
  { width: 1.2, feather: 0.8, points: run(-0.7, from + 1.1, to - 1.1, floor) },
  ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.4, 3.7].map((v) => ({ width: 1, feather: 0.08, points: run(v, from + 0.22, to - 0.25, floor) })),
];
