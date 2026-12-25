// Ground of chalet 121, on the drive below the church: yard at the level of its garage, open shelter dug under its terrace, kitchen garden held by a low
// wall of big pale stones along the drive. From photographs of December 2026, the IGN LiDAR and the Savoie PCRS.
import { wallBanks } from "./wallBanks.js";

const C = 0.90996, S = 0.41469;
/** Plan of the scene from the frame of the chalet: `u` from the yard to the gable of the road, `v` from the north side to the terrace. */
export const solarChaletAt = (u, v) => [184.7 + C * u + S * v, 97.6 - S * u + C * v];
/** Levels: yard and shelter, floor of the terrace. */
export const YARD = 49.95, TERRACE = 52.48;
/** Wall of the kitchen garden, from the north: x, z, its top, its foot on the drive. */
export const GARDEN_WALL = [
  [166.9, 97.4, 48.1, 47.45], [168.3, 100, 48.17, 47.5], [169.3, 102.9, 48.22, 47.5], [170.6, 106.3, 48.33, 47.6], [172, 109.2, 48.45, 47.75], [173.6, 111.9, 48.62, 47.95], [175.5, 114.5, 48.92, 48.3], [177.6, 116.7, 49.2, 48.62], [179.7, 117.6, 49.35, 48.95],
];
const area = (points) => points.map(([u, v]) => solarChaletAt(u, v));
export const solarChaletPatches = [["solarChalet", [181, 91, 205, 115], 0.2]];
export const solarChaletEdits = [
  // Terrace on the bank, level with the meadow at its east end.
  { area: area([[5.7, 11.2], [9.2, 11.2], [9.2, 14.35], [5.7, 14.35]]), level: () => TERRACE - 0.12, feather: 0.6 },
  // Yard before the garage, shelter of the cars and ground floor.
  { area: area([[-3.2, 0.2], [0.6, 0.6], [0.6, 14.33], [-3.2, 14.6]]), level: () => YARD, feather: 0.5 },
  { area: area([[0.4, 1.25], [8.7, 1.25], [8.7, 11], [5.55, 11], [5.55, 14.3], [0.4, 14.3]]), level: () => YARD, feather: 0.25 },
  ...wallBanks(GARDEN_WALL, { behind: 0.75, before: 0.65 }),
];
