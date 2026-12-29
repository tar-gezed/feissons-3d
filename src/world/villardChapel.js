// Plan and ground of the Saint-Joseph chapel of the Villard (BD TOPO 334738825): u runs eastwards along its front, v southwards from its north wall to the
// front at v = 0. Roofs from the IGN LiDAR, walls and lane from the panoramas okPx8e, RhUU0z, K6VuW5 and _gWUoN (October 2024).
import { wallBanks } from "./wallBanks.js";

export const villardChapelAt = (u, v) => [-92.7 + 0.9945 * u + 0.1045 * v, 238.9 - 0.1045 * u + 0.9945 * v];

/** Wall that holds the meadow of barn 57 along the lane, from the wood shed up: [x, z, top, foot]. */
export const CHAPEL_LANE_WALL = [[-84.05, 236.05, -6.3, -8.2], [-82.2, 235.15, -6.15, -7.95], [-80.6, 233.95, -6, -7.72], [-79, 232.65, -5.85, -7.4], [-77.4, 231.45, -5.7, -7.05], [-76.1, 230.6, -5.6, -6.85], [-75.3, 229.4, -5.5, -6.5]];

export const villardChapelEdits = wallBanks(CHAPEL_LANE_WALL, { behind: 0.75, before: 0.62, skip: [6], feathers: [0.7, 0.45] });
export const villardChapelPatches = [["villardChapel", [-97, 228.4, -73.4, 241], 0.25]];
