// Ground of chalet 72: garden level with the first floor behind it, gravel yard level with the cellars before it, held by a wall of big stones, concrete
// garage set in the bank between both. From photographs of December 2026, the IGN LiDAR and the Savoie PCRS.
import { wallBanks } from "./wallBanks.js";
import { mix } from "../core/utils.js";

/** Frame of the chalet: u along the south front towards the east, v down to the valley. */
export const boulderAt = (u, v) => [92 + 0.981 * u - 0.192 * v, 40 + 0.192 * u + 0.981 * v];

/** Levels: garden, yard; walls of the concrete garage, south and east. */
export const GARDEN = 53.1, YARD = 49.08, GARAGE = { south: 6.2, east: 15.05 };

const area = (points) => points.map(([u, v]) => boulderAt(u, v));
/** Level along `v` read between known places. */
const along = (list) => (x, z) => {
  const v = -0.192 * (x - 92) + 0.981 * (z - 40), k = list.findIndex(([s]) => s > v);
  if (k <= 0) return k ? list.at(-1)[1] : list[0][1];
  const [a, b] = [list[k - 1], list[k]];
  return mix(a[1], b[1], (v - a[0]) / (b[0] - a[0]));
};

/** Low wall of blocks that holds the drive above the meadow: x, z, top, foot. */
export const DRIVE_WALL = [[103.6, 62.3, 48.7, 47.85], [106, 63.1, 48.22, 47.4], [108.5, 64.2, 47.62, 46.95], [110.6, 64.95, 47.36, 46.72], [112.4, 65.75, 47.1, 46.5], [114.6, 66.85, 46.84, 46.25]];

export const boulderYardPatches = [["boulderYard", [82, 33, 118, 70], 0.2]];
export const boulderYardEdits = [
  // Garden and terrace behind the house, as far as the wall of the garage.
  { area: area([[-2.2, -5.2], [14.95, -5], [14.95, 0], [-2.2, 1.6]]), feather: 0.45, level: () => GARDEN },
  // Cut floors: nothing of the bank inside the house and the garage.
  { area: area([[1.2, 1.7], [14.7, 0.4], [14.7, 7], [1.2, 9.5]]), feather: 0.3, level: () => YARD - 0.1 },
  // Store below the lean-to: the bank stays under its roof.
  { area: area([[-1.95, 3.45], [1.5, 3.45], [1.5, 10.7], [-1.95, 10.7]]), feather: 0.25, level: (x, z, present) => Math.min(present, 51.9 + 0.515 * (0.981 * (x - 92) + 0.192 * (z - 40) - 0.9)) },
  // Yard, from the cellars to the edge of the stone wall.
  { area: area([[-2.7, 10.6], [6, 10.6], [6, 8], [9, 7.9], [9, 5.7], [14.7, 5.7], [15.3, 7.6], [16.4, 9.5], [14, 12], [14, 19.6], [15.6, 19.5], [14.3, 21.35], [-3.6, 21.45], [-3.2, 16]]), feather: 0.3, level: () => YARD },
  // Head of the drive, falling to the lane.
  { area: area([[13.8, 11.6], [16.6, 9.3], [17.7, 13.6], [21.5, 16.2], [21.5, 19.3], [15.7, 19.45], [13.8, 19.8]]), feather: 0.7, level: (x, z) => mix(YARD, 47.75, Math.max(0, 0.981 * (x - 92) + 0.192 * (z - 40) - 14) / 7.5) },
  // Grass along the garage.
  { area: area([[15.12, -4.9], [16.1, -4.9], [16.1, 5.9], [15.12, 6]]), feather: 1, level: along([[-5, 52.65], [-4, 52.35], [-1.8, 51.73], [-1, 51.45], [2.2, 50.65], [4.4, 49.95], [6.2, 49.35]]) },
  // Foot of the stone wall.
  { area: area([[-3.7, 22.25], [14.3, 22.25], [14.9, 21.6], [15.3, 23.2], [-3.7, 23.4]]), feather: 0.35, level: (x) => mix(47.2, 46.75, (x - 84) / 20) },
  ...wallBanks(DRIVE_WALL, { behind: 0.75, before: 0.4, skip: [0], feathers: [0.4, 0.4] }),
];
