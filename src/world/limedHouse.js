// House 170 below the Montée du Cossaire. Plan: u along its ridge from west to east, v towards the valley, set on the IGN LiDAR HD
// roof (both slopes within 2 cm). The yard on the lane side is flat up to a low dry wall and falls from there to the lower lane;
// the LiDAR ran a straight slope from the house to the lane (yUX9ug, MMMds5, KVqp8K, October 2024).
import { wallBanks } from "./wallBanks.js";

export const limedHouseAt = (u, v) => [-111.3 + 0.85527 * u - 0.51816 * v, -23.2 + 0.51816 * u + 0.85527 * v];

/** Low dry wall that holds the yard above the lower lane: x, z, top, foot. */
export const YARD_WALL = [[-106.75, -17.85, 64.38, 63.75], [-104.75, -16.75, 64.4, 63.65], [-102.9, -15.85, 64.38, 63.6], [-100.75, -15.45, 64.36, 63.55], [-98.7, -15.05, 64.34, 63.55], [-96.95, -14.15, 64.22, 63.5], [-95.5, -13.3, 63.9, 63.4]];

export const limedHouseEdits = [
  { width: 2.5, feather: 0.7, points: [[5.55, 0.85, 64.34], [8.2, 0.75, 64.36], [10.4, 0.5, 64.32]].map(([u, v, y]) => [...limedHouseAt(u, v), y]) },
  ...wallBanks(YARD_WALL, { behind: 0.72, before: 0.38, feathers: [0.6, 0.35] }),
  // Yard before the foot of the stair.
  { width: 1.5, feather: 0.6, points: [[4.9, 3.75, 61.98], [7, 4.2, 61.96]].map(([u, v, y]) => [...limedHouseAt(u, v), y]) },
];
export const limedHousePatches = [["limedHouse170", [-110, -23, -92, -10], 0.25]];
