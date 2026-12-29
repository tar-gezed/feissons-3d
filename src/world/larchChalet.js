// Dry-stone wall that holds the bank below the garden of the larch chalet, along the lane (panoramas lALM4H, CGH9qL and jFlrzw, October 2024): its line from
// the PCRS orthophoto, its height from the panoramas and from the LiDAR behind it, which smooths the wall itself into a slope.
import { wallBanks } from "./wallBanks.js";

/** [x, z, top, foot] from the gravel drive in the west to the corner of the parking, the lane on the right hand. */
export const LANE_WALL = [[61.5, -44.95, 67.95, 67.1], [62.2, -44.6, 68.45, 67.08], [63.5, -44.15, 68.62, 67.05], [65, -43.5, 68.6, 67], [66.3, -42.85, 68.3, 66.97], [67.2, -42.45, 67.85, 66.95], [67.75, -42.9, 67.6, 67]];
export const larchChaletEdits = wallBanks(LANE_WALL, { behind: 0.8, before: 0.42, skip: [6], feathers: [0.22, 0.22] });
export const larchChaletPatches = [["larchChalet", [57, -50, 73, -38], 0.2]];
