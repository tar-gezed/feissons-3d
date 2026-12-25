// Terraced garden below house 46: rendered walls that the LiDAR smoothed into banks. Lines from the Savoie PCRS (5 cm), feet and heights
// from the aerial panorama DJI_0114 cast on the LiDAR ground, checked on DJI_0118.
import { wallBanks } from "./wallBanks.js";

/** x, z, top of the wall, ground at its foot; the lower side on the right hand. */
export const TERRACE_WALL = [
  [-138.5, -44.9, 64.95, 64.4], [-139.4, -42.4, 64.6, 63.2], [-137.3, -41.0, 64.55, 63.2], [-134.5, -39.5, 64.5, 63.15], [-133.0, -38.6, 64.5, 63.1], [-131.6, -37.5, 64.45, 63.1],
  [-129.8, -36.4, 64.6, 63.1], [-127.7, -35.4, 64.7, 63.2], [-126.6, -37.3, 65.1, 64.2],
];
export const LAWN_WALL_46 = [[-144.1, -43.2, 63.1, 62.4], [-141.0, -42.0, 63.25, 62.45], [-138.9, -39.6, 63.2, 62.6]];
export const ANNEX_WALL = [[-119.45, -34.75, 65.25, 63.95], [-117.7, -34.2, 65.25, 63.95], [-115.6, -32.8, 65.15, 64.2]];
export const BED_WALL = [[-121.9, -27.2, 62.55, 61.9], [-119.2, -25.6, 62.55, 61.85], [-116.3, -23.7, 62.6, 61.95]];

/** Flags under the garden table, below the annex. */
export const TABLE_46 = [-120.35, -33.0];

export const stoneGardenEdits = [
  { area: [[-2.0, -1.5], [2.0, -1.5], [2.0, 1.5], [-2.0, 1.5]].map(([u, v]) => [TABLE_46[0] + 0.86 * u - 0.51 * v, TABLE_46[1] + 0.51 * u + 0.86 * v]), level: () => 63.42, feather: 0.7 },
  ...wallBanks(TERRACE_WALL, { skip: [0, 1, 7, 8] }), ...wallBanks(LAWN_WALL_46), ...wallBanks(ANNEX_WALL, { skip: [0] }), ...wallBanks(BED_WALL),
];
export const stoneGardenPatches = [["stoneGarden46", [-145.5, -46, -114.5, -22.5], 0.25]];
