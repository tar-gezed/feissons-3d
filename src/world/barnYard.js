/**
 * Cellar under the canopy of the long barn of Le Villard: a concrete box open on the yard, its roof over one metre above
 * the porch beside it, and the bank east of the yard held by boulders. The LiDAR melts all of it into one slope.
 * Plan from the PCRS orthophoto, heights from the panoramas c1SbMO, pVV2ir and EuafQw (Oct. 2024) solved on the LiDAR roofs.
 *
 * Frame: `u` along the edge of the canopy from its south-east corner westwards, `v` from that edge to the wall.
 */
const ORIGIN = [99.6, 191.7], ALONG = [-0.833, -0.553];
export const cellarPoint = (u, v) => [ORIGIN[0] + ALONG[0] * u - ALONG[1] * v, ORIGIN[1] + ALONG[1] * u + ALONG[0] * v];

/** Inside of the cellar; levels of its floor, of the porch west of it, and of the slab that covers it. */
export const CELLAR = { from: 0.7, to: 4.5, depth: 4, wall: 0.36, floor: 23.5, porch: 25.3, slab: 26.5 };

/** Foot of the boulder wall, from the cellar to the lane: x, z, foot, top. */
export const BOULDERS = [[99.2, 191.75, 23.5, 26.42], [98.75, 193.4, 23.62, 25.95], [98.3, 195.2, 23.8, 25.7], [97.85, 197, 23.95, 25.2], [97.6, 198.4, 24.05, 24.75]];

/** Low wall between the ramp of the cellar and the yard west of it: x, z, top. */
export const RAMP_WALL = [[95.5, 189.1, 25.25], [94.98, 190.55, 24.95], [94.45, 192.05, 24.5]];

const run = (v, u0, u1, level) => [[...cellarPoint(u0, v), level], [...cellarPoint(u1, v), level]];
const { from, to, floor, porch, slab } = CELLAR;

/** Floor under the canopy: a little higher at the foot of the wall. */
const porchLevel = (x, z) => porch + 0.11 * Math.max(0, -ALONG[1] * (x - ORIGIN[0]) + ALONG[0] * (z - ORIGIN[1]));

export const barnYardEdits = [
  // Grass on the slab level east of the cellar, then the lower porch west of it.
  { width: 1.6, feather: 0.9, points: [[...cellarPoint(-1.05, 3.4), slab - 0.05], [...cellarPoint(-1.05, -0.3), slab - 0.08]] },
  ...[0.5, 1.5, 2.5, 3.5].map((v) => ({ width: 1.1, feather: 0.1, points: run(v, -0.1, 0.15, slab - 0.02) })),
  { area: [cellarPoint(to + 0.4, -0.3), cellarPoint(13.4, -0.3), cellarPoint(21.6, 4.4), cellarPoint(21.6, 6.1), cellarPoint(to + 0.4, 6.1)], feather: 0.35, level: porchLevel },
  // Yard west of the ramp, down to the lane.
  { width: 2.2, feather: 0.8, points: [[93.75, 188.9, 25.18], [93.3, 190.4, 24.85], [92.85, 192, 24.5], [92.4, 194.2, 24.17]] },
  // Bank behind the boulders.
  { width: 1.6, feather: 0.7, points: BOULDERS.map(([x, z, , top]) => [x + 1.35, z + 0.35, top - 0.03]) },
  // Ramp and floor of the cellar.
  { width: 1.6, feather: 0.5, points: [[95.7, 197.4, 23.98], [96.3, 194.6, 23.75], [97, 192.2, 23.55]] },
  { width: 1.2, feather: 0.12, points: BOULDERS.map(([x, z, foot]) => [x - 0.45, z - 0.1, foot]) },
  { width: 0.9, feather: 0.1, points: [[95.93, 189.25, floor], [95.43, 190.7, 23.6], [94.92, 192.2, 23.85]] },
  { width: 1.2, feather: 0.8, points: run(-0.7, from + 1.1, to - 1.1, floor) },
  ...[0, 0.5, 1, 1.5, 2, 2.5, 3, 3.4, 3.7].map((v) => ({ width: 1, feather: 0.08, points: run(v, from + 0.22, to - 0.25, floor) })),
];
