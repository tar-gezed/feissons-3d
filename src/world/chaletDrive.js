// Drive of the chalet 105, above the lane of building 160: concrete wall and its iron beam along the lane, heap of
// stones under young ashes, garden wall in squared stones with its hedge (panoramas 6Qaudq, Z3vkMg and DVlwKP of October
// 2024, Savoie PCRS). The LiDAR had melted both walls into one slope.
import { aside } from "./couventGarden.js";

/** [x, z, top], from the shed 160 down to the drive. */
export const LANE_WALL = [[-142.2, 197.9, -7.5], [-138.6, 201.1, -7.7], [-135.4, 203.95, -7.9], [-133.5, 205.6, -8.1]];
/** [x, z, top], from the corner of the garage; the second part stands higher. */
export const GARDEN_WALL_LOW = [[-135.1, 193.75, -5.6], [-132.45, 196.75, -5.5]];
export const GARDEN_WALL_HIGH = [[-132.45, 196.75, -5.3], [-130.15, 199.6, -4.85]];
/** Middle of the drive. */
export const DRIVE = [[-138.2, 195.6, -7.36], [-134.8, 198.6, -7.55], [-132.6, 202, -8], [-130.9, 205.6, -8.6], [-129, 209.6, -9.2]];

const GARDEN = [...GARDEN_WALL_LOW, GARDEN_WALL_HIGH[1]];
export const chaletDriveEdits = [
  { width: 2.4, feather: 0.5, points: aside(LANE_WALL, -1.35, (p) => p[2] - 0.06) },
  { width: 2.3, feather: 0.5, points: aside(LANE_WALL, 1.35, () => -9.45) },
  { width: 1.6, feather: 0.8, points: aside(GARDEN, -1, (p) => p[2] - 0.12) },
  { width: 2.5, feather: 0.6, points: DRIVE },
  { width: 1.1, feather: 0.4, points: aside(GARDEN, 0.78, (_p, i) => [-7.4, -7.5, -7.75][i]) },
];
export const chaletDrivePatches = [["roadsideChaletDrive", [-144, 190, -126, 212], 0.2]];

/** Front of the log store on the bank of the road, before house 103: [x, z, level], north to south (PCRS, POptZw). */
export const LOG_STORE = [[-162.1, 164.9, -6.3], [-154.3, 178.1, -6.4]];
chaletDriveEdits.push({ width: 1.7, feather: 0.9, points: aside(LOG_STORE, -0.5) });
