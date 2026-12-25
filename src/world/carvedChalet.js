// Chalet 84 at the bend of the lower road. IGN LiDAR HD and Savoie PCRS for the plan, the roof and the ground; drone photograph DJI_0118 for the
// valley front; Street View of October 2024 from (99.6, 209.1), (107.5, 216.3), (85.6, 197.2) and (92.3, 202.7) for the lane side.
import { wallBanks } from "./wallBanks.js";

/** Frame of the house: u along the entrance gable, from the garden corner to the lane; v towards the valley. */
const O = [68.1, 216.8], A = [0.79, 0.613];
export const at = (u, v) => [O[0] + A[0] * u - A[1] * v, O[1] + A[1] * u + A[0] * v];
/** Floors: living rooms and south terrace, paved yard before the door. */
export const FLOOR = 22.1, YARD = 21.55;
/** Paved yard before the door, in the frame of the house. */
export const YARD_RING = [[10.8, -0.5], [11.1, -0.5], [13.2, -0.75], [13.9, -0.4], [14.2, 1.4], [13.5, 3.75], [11.4, 4.9], [10.8, 4.9]];
/** x, z, top, foot; low side on the right hand. Rounded stone wall that holds the lawn over the road, low wall round the west lawn. */
export const LAWN_WALL = [[59.8, 234.7, 20.75, 19.1], [61.5, 234.95, 21.1, 18.95], [63.5, 235.3, 21.12, 18.85], [65.3, 235.75, 21.15, 18.9], [66.8, 235.85, 21.15, 19], [68, 235.4, 21.15, 19.1], [68.85, 234.6, 21.15, 19.2], [69.4, 233.46, 21.15, 19.35]];
export const WEST_WALL = [[58.4, 219.3, 20.75, 20.1], [57.2, 220.4, 20.8, 20], [56.1, 222, 20.85, 19.95], [55.35, 224.3, 20.85, 19.95], [55, 227, 20.85, 19.9], [55.2, 229.5, 20.8, 19.85], [56.2, 231.2, 20.7, 19.8]];

const drive = (x, z) => 19.6 + 0.13 * (x - 73) + 0.1 * Math.max(0, x - 76) + 0.4 * Math.max(0, 228 - z) * Math.min(1, Math.max(0, x - 76));
export const carvedChaletEdits = [
  // Drive to the garage: it lies a storey under the yard, along the wall of the terrace.
  { area: [at(11.35, 4.5), at(13.35, 3.45), at(13.95, 1.9), [78.8, 226.6], [79.2, 227.6], [76.6, 229.4], [73.4, 231.6], [71.3, 233], [70, 234.4], [69.72, 233.75]], feather: 0.5, level: drive },
  // Kept inside its wall: the slab hides the step.
  { area: [[10.8, -0.5], [11.1, -0.5], [13.2, -0.7], [13.6, -0.35], [13.6, 1.2], [12.9, 3.1], [11.3, 4], [10.8, 4]].map(([u, v]) => at(u, v)), feather: 0.15, level: () => YARD - 0.12 },
  { area: [[61, 234.3], [63.6, 234.65], [66.6, 235.15], [67.7, 234.85], [68.7, 233.7], at(8, 12), at(0, 12.6)], feather: 0.2, level: () => 21.05 },
  // Foot of the steps at the west end of the terrace.
  { area: [at(-0.5, 9.9), at(-0.5, 11.4), at(-3.2, 11.4), at(-3.2, 9.9)], feather: 0.6, level: () => 20.85 },
  ...wallBanks(LAWN_WALL, { behind: 0.6, before: 0.6, skip: [5, 6, 7] }), ...wallBanks(WEST_WALL, { behind: 0.6, before: 0.5 }),
];
export const carvedChaletPatches = [["carvedChalet", [50, 210, 90, 242], 0.25]];
