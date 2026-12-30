// Chalet 84 at the bend of the lower road. IGN LiDAR HD and Savoie PCRS for the plan, the roof and the ground; drone photograph DJI_0118 for the
// valley front; photographs of the owner of Christmas 2026 for the entrance gable, the lane side, the gate and the west side; Street View of October 2024
// from (99.6, 209.1), (107.5, 216.3), (85.6, 197.2) and (92.3, 202.7).
import { wallBanks } from "./wallBanks.js";

/** Frame of the house: u along the entrance gable, from the garden corner to the lane; v towards the valley. */
const O = [67.41, 215.99], A = [0.8225, 0.5688];
export const at = (u, v) => [O[0] + A[0] * u - A[1] * v, O[1] + A[1] * u + A[0] * v];
/** Floors: living rooms and south terrace, paved yard before the door. */
export const FLOOR = 22.1, YARD = 21.55;
/** Paved yard before the door, in the frame of the house. */
export const YARD_RING = [[11.05, 0.36], [14.25, 0.25], [14.93, 0.64], [15.13, 2.45], [14.3, 4.76], [12.14, 5.79], [11.05, 5.79]];
/** x, z, top, foot; low side on the right hand. Rounded stone wall that holds the lawn over the road, low wall round the west lawn. */
export const LAWN_WALL = [[59.8, 234.7, 20.75, 19.1], [61.5, 234.95, 21.1, 18.95], [63.5, 235.3, 21.12, 18.85], [65.3, 235.75, 21.15, 18.9], [66.8, 235.85, 21.15, 19], [68, 235.4, 21.15, 19.1], [68.85, 234.6, 21.15, 19.2], [69.4, 233.46, 21.15, 19.35]];
export const WEST_WALL = [[58.4, 219.3, 20.75, 20.1], [57.2, 220.4, 20.8, 20], [56.1, 222, 20.85, 19.95], [55.35, 224.3, 20.85, 19.95], [55, 227, 20.85, 19.9], [55.2, 229.5, 20.8, 19.85], [56.2, 231.2, 20.7, 19.8]];

const drive = (x, z) => 19.6 + 0.13 * (x - 73) + 0.1 * Math.max(0, x - 76) + 0.4 * Math.max(0, 228 - z) * Math.min(1, Math.max(0, x - 76));
export const carvedChaletEdits = [
  // Drive to the garage: it lies a storey under the yard, along the wall of the terrace.
  { area: [at(11.45, 5.39), at(12.11, 5.39), at(14.17, 4.45), at(14.85, 2.94), [78.8, 226.6], [79.2, 227.6], [76.6, 229.4], [73.4, 231.6], [71.3, 233], [70, 234.4], at(11.4, 13.05)], feather: 0.5, level: drive },
  // Kept inside its wall: the slab hides the step.
  { area: [[10.8, 0.37], [12.14, 0.38], [14.25, 0.3], [14.63, 0.67], [14.54, 2.22], [13.74, 4.08], [12.09, 4.89], [10.8, 4.89]].map(([u, v]) => at(u, v)), feather: 0.15, level: () => YARD - 0.12 },
  { area: [[61, 234.3], [63.6, 234.65], [66.6, 235.15], [67.7, 234.85], [68.7, 233.7], at(9, 12.8), at(0.1, 12.8)], feather: 0.2, level: () => 21.05 },
  // Lawn along the west wall, falling towards the lean-to and the steps of the terrace.
  { area: [at(0.6, -0.4), at(0.6, 13.6), at(-3.6, 13.6), at(-3.6, -0.4)], feather: 1.2, level: (x, z) => 20.9 - 0.05 * Math.max(0, Math.min(9, (z - 215.99) * A[0] - (x - 67.41) * A[1])) },
  ...wallBanks(LAWN_WALL, { behind: 0.6, before: 0.6, skip: [5, 6, 7] }), ...wallBanks(WEST_WALL, { behind: 0.6, before: 0.5 }),
];
export const carvedChaletPatches = [["carvedChalet", [50, 210, 90, 242], 0.25]];
