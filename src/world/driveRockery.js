// Foot of the drive that climbs west from the lane, opposite farm 22: a dry wall of white quarry blocks holds the garden of
// chalet 73 above the drive, a second one holds the drive above the road. Lines from the Savoie PCRS, levels from the LiDAR,
// panoramas CGH9qL, xyOp_p, lALM4H and jFlrzw (October 2024). Drawn by buildings/landmarks/driveRockery.js.
import { wallBanks } from "./wallBanks.js";

/** Blocks above the drive, from the bank down to the lane: x, z, top, foot. */
export const GARDEN_BLOCKS = [
  [52.9, -54.3, 69.15, 68.5], [54.0, -53.85, 69.42, 68.3], [55.2, -53.3, 69.45, 68.15], [56.5, -52.75, 69.42, 67.98], [57.8, -52.3, 69.4, 67.86], [58.9, -51.75, 69.38, 67.8], [59.55, -50.9, 69.34, 67.76], [59.75, -49.7, 69.25, 67.68], [59.6, -48.4, 69.0, 67.55],
];

/** Blocks between the road and the drive, down to the point where both meet: x, z, top, foot. */
export const ROAD_BLOCKS = [
  [47.9, -51.45, 68.2, 67.4], [48.8, -51.0, 68.4, 67.28], [49.9, -50.5, 68.36, 67.22], [51.0, -50.1, 68.22, 67.2], [52.1, -49.75, 68.04, 67.18], [53.1, -49.3, 67.8, 67.17], [53.9, -48.8, 67.6, 67.17],
];

export const driveRockeryEdits = [
  // Even floor of the drive up to the turn of the blocks, where the LiDAR has a slope.
  { width: 1.5, feather: 0.35, points: [[58.2, -51.4, 67.76], [58.75, -50.4, 67.7], [58.85, -49.4, 67.62], [58.75, -48.4, 67.5], [58.8, -47.6, 67.38]] },
  ...wallBanks(GARDEN_BLOCKS, { behind: 0.85, before: 0.28, feathers: [0.22, 0.25] }),
  ...wallBanks(ROAD_BLOCKS, { behind: 0.8, before: 0.28, feathers: [0.22, 0.25] }),
];
export const driveRockeryPatches = [["driveRockery", [44, -58, 57, -45], 0.2], ["driveRockeryGarden", [57, -58, 66, -50], 0.2]];
