// House n° 40 above the D89B and its lane (landmarks/diamondChalet.js): level yard before the garages and along the north wall, garden held by
// a stone wall, grass ramp between this wall and the one of the lane. Levels of the IGN LiDAR HD, which smooths every wall into a slope; walls from
// four photographs of the lane (December 2026) solved on the roof.

import { wallBanks } from "./wallBanks.js";

/** Frame of the house: `u` along the front from the north eave, `v` from the front verge to the slope (roof of the IGN LiDAR). */
const [ALONG, ACROSS] = [0.506, 0.8625];
export const diamondAt = (u, v) => [152.81 + ALONG * u + ACROSS * v, 126.04 + ACROSS * u - ALONG * v];
export const alongFront = (x, z) => ALONG * (x - 152.81) + ACROSS * (z - 126.04);
/** Log cabin with a loft beside the lane: `p` along the lane, `q` away from it; corner of its roof. */
export const loftAt = (p, q) => [163.85 + 0.5 * p + 0.866 * q, 144.35 + 0.866 * p - 0.5 * q];

/** Yard, terrace, garden; walls [u, v, top] of the garden and of the lane, and the concrete one behind the north yard. */
export const YARD = 42.05, TERRACE = 44.78, GARDEN = 44.38;
export const GARDEN_WALL = [[11.55, 1.09, 44.5], [13.1, 1.48, 44.5], [16.9, 2.22, 44.52]];
export const LANE_WALL = [[13.9, 0.83, 42.4], [18.05, 0.43, 43.95], [20.15, 0.23, 43.98]];
export const NORTH_WALL = [[1.15, 10.93, 44.9], [-3.2, 10.93, 44.3]];
/** Rockery that carries the lower edge of the lane: [u, v, top, foot]. */
export const ROCKERY = [[-0.4, -5.6, 41.7, 40.25], [1.5, -5.25, 41.8, 40.25], [3.4, -4.85, 41.85, 40.3], [5.4, -4.4, 41.9, 40.55], [7.4, -4.15, 41.9, 40.95], [9.6, -4.1, 41.95, 41.45]];
export const inScene = (line) => line.map(([u, v, ...levels]) => [...diamondAt(u, v), ...levels]);
const ramp = (u) => YARD + 1.8 * Math.max(0, Math.min(1, (u - 12.4) / 5.5));

const area = (points) => points.map(([u, v]) => diamondAt(u, v));
export const diamondEdits = [
  ...wallBanks(inScene(ROCKERY), { behind: 0.75, before: 0.7 }),
  { area: area([[-2.4, 2], [1.6, 0.6], [1.6, 9.5], [-2.4, 9.5]]), feather: 1.1, level: () => YARD },
  { area: area([[-3.1, 8.6], [1.7, 8.6], [1.7, 10.86], [-3.1, 10.86]]), feather: 0.1, level: () => YARD },
  { area: area([[1.2, -0.6], [11.9, -0.6], [11.9, 0.9], [11.4, 2.7], [1.2, 2.7]]), feather: 0.35, level: () => YARD },
  { area: area([[12.25, 1.25], [13.1, 1.55], [16.9, 2.3], [18, 4.6], [18, 7], [12.3, 7]]), feather: 0.2, level: () => GARDEN },
  { area: area([[11.9, 0.2], [13.9, 0.83], [19.8, 0.27], [19.9, 1.9], [18.2, 2.9], [16.9, 2.15], [13.1, 1.41], [11.9, 1.08]]), feather: 0.12, level: (x, z) => ramp(alongFront(x, z)) },
  // Bank of the lawn at the end of the wall, down to the yard.
  { width: 0.6, feather: 0.6, points: area([[20.35, 0.75], [20.45, 1.9]]).map(([x, z], i) => [x, z, i ? 43.3 : 43.05]) },
];
export const diamondPatches = [["diamondChalet", [144, 116, 172, 151], 0.2]];
