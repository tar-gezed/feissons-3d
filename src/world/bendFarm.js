// Yard and garden of the farm at the bend (126): Savoie PCRS for the outlines, IGN LiDAR HD for the levels, aerial photographs 0114 and DJI_0118 of the owner
// for the retaining wall under the lane, which the LiDAR ground smooths into a slope.
import { wallBanks } from "./wallBanks.js";

/** Low side on the right hand: x, z, top, ground at the foot. Pale wall that carries the bend of the lane and the yard. */
export const LANE_WALL = [
  [-113.4, 63.6, 41.7, 40.5], [-111.9, 64.8, 42.6, 40.1], [-109.9, 66.3, 43.5, 40.1], [-108, 67.5, 43.8, 40.3], [-106.2, 68.2, 43.9, 40.4], [-104, 68.9, 44.2, 40.6], [-102, 69.5, 44.65, 40.7],
  [-100, 70.1, 45.0, 41.0], [-97.5, 70.8, 45.0, 41.4], [-94.2, 71.6, 44.85, 41.7], [-91, 72.4, 44.78, 42.1], [-88.6, 73, 44.72, 42.6], [-84.95, 73.45, 44.68, 43.6],
];
/** Terrace of slabs along the west wall of the house. */
export const TERRACE = { ring: [[-92.62, 47.6], [-87.6, 47.35], [-87.5, 51.55], [-92.62, 51.7]], level: 48.85 };
/** Swimming pool: centre, direction of its length, half length, half width, cut of the corners, level of the rim. */
export const POOL = { x: -101.1, z: 51.75, along: [0.9925, 0.1222], long: 3.08, wide: 2.25, cut: 1.3, rim: 48.78 };
export const poolRing = (inset) => {
  const [a, b, c] = [POOL.long - inset, POOL.wide - inset, POOL.cut - inset * 0.586], [cx, cz] = POOL.along;
  return [[-a, -b + c], [-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c]].map(([u, v]) => [POOL.x + u * cx - v * cz, POOL.z + u * cz + v * cx]);
};

export const bendFarmEdits = [
  { area: [[-99.5, 67.4], [-94, 66.6], [-84, 67.6], [-84, 73.3], [-88.6, 72.8], [-94.2, 71.4], [-97.5, 70.6], [-99.8, 69.9]], feather: 0.5, level: (_x, z) => 45.3 - 0.1 * (z - 66) },
  ...wallBanks(LANE_WALL, { behind: 0.65, before: 0.65 }),
  { area: TERRACE.ring, feather: 0.8, level: () => TERRACE.level },
  { area: poolRing(0.35), feather: 0.1, level: () => POOL.rim - 1.45 },
];
export const bendFarmPatches = [["bendFarmYard", [-114.5, 62, -84, 76], 0.25], ["bendFarmGarden", [-105, 46.8, -87.2, 55], 0.2]];
