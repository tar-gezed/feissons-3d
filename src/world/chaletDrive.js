// Drive of the chalet 105, above the lane of building 160: concrete wall and its iron beam along the lane, heap of
// stones under young ashes, garden wall in squared stones with its hedge (panoramas 6Qaudq, Z3vkMg and DVlwKP of October
// 2024, Savoie PCRS), paved yard and small chalet behind it. The LiDAR had melted both walls into one slope.
import { aside } from "./couventGarden.js";

/** [x, z, top], from the shed 160 down to the drive. */
export const LANE_WALL = [[-142.2, 197.9, -7.5], [-138.6, 201.1, -7.7], [-135.4, 203.95, -7.9], [-133.5, 205.6, -8.1]];
/** Frame of the chalet: `t` along its road front from the south-west corner, `w` inwards (LiDAR roof corners and three panoramas, 2 cm apart). */
export const chaletAt = (t, w) => [-146.4 + 0.6716 * t + 0.7409 * w, 188 + 0.7409 * t - 0.6716 * w];
const line = (points) => points.map(([t, w, y]) => [...chaletAt(t, w), y]);
/** Garden wall, [t, w, top] from the corner of the garage; its second part, of larger blocks, climbs to a square end. */
export const GARDEN_WALL_LOW = line([[10.42, 5.2, -5.45], [16.3, 5.15, -5.45]]);
export const GARDEN_WALL_HIGH = line([[16.3, 5.15, -5.42], [17.6, 5.1, -4.68], [18.4, 5.08, -4.62]]);
/** Ground before both garage doors, paved yard behind the hedge, floor of the small chalet of the garden. */
export const FORECOURT = -7.3, COURT = -4.42, CABIN = -4.36;
/** Lane of the farm between two old concrete walls: [x, z, top] of the one that holds the bank, from its square end at the road, and of the one that
 * carries the lane beside the road, from nothing to the corner of the garage tower. */
export const BANK_WALL = [[-153.05, 186.3, -8.98], [-151.1, 187.75, -8.96], [-149.75, 190.7, -8.9], [-148.25, 192.8, -8.75], [-146.1, 194.9, -8.45], [-143.95, 196.75, -8.05], [-142.35, 198.0, -7.6]];
export const LANE_EDGE = [[-153.2, 191.5, -10.5], [-152.25, 193.3, -10.18], [-150.75, 195.2, -10.04], [-148.95, 196.8, -9.95], [-146.95, 198.2, -9.88]];
/** Middle of the drive. */
export const DRIVE = [[-138.2, 195.6, -7.4], [-134.8, 198.6, -7.55], [-132.6, 202, -8], [-130.9, 205.6, -8.6], [-129, 209.6, -9.2]];

const GARDEN = [...GARDEN_WALL_LOW, ...GARDEN_WALL_HIGH.slice(1)];
const area = (points) => points.map(([t, w]) => chaletAt(t, w));
const across = (x, z) => 0.7409 * (x + 146.4) - 0.6716 * (z - 188), along = (x, z) => 0.6716 * (x + 146.4) + 0.7409 * (z - 188);
const mix = (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k));
export const chaletDriveEdits = [
  { width: 2.4, feather: 0.5, points: aside(LANE_WALL, -1.35, (p) => p[2] - 0.06) },
  { width: 2.3, feather: 0.5, points: aside(LANE_WALL, 1.35, () => -9.45) },
  // Bank above the lane, the lane, and the verge of the road below it.
  { width: 1.5, feather: 0.7, points: aside(BANK_WALL, -1.0, (p) => p[2] - 0.05) },
  { width: 2.1, feather: 0.35, points: [[-152.6, 188.9, -10.42], [-151.4, 191.2, -10.28], [-150, 193.5, -10.1], [-147.9, 195.4, -9.96], [-145.6, 197.1, -9.82]] },
  // The step between both levels falls inside the wall.
  { width: 1.9, feather: 0.03, points: aside(BANK_WALL, 0.66, (_p, i) => [-10.44, -10.42, -10.28, -10.1, -9.96, -9.82, -9.72][i]) },
  { width: 1.2, feather: 0.6, points: aside(LANE_EDGE, 0.85, (_p, i) => [-10.82, -11, -11.14, -11.22, -11.28][i]) },
  // Bank of the hedge, from the top of the garden wall up to the yard.
  { area: area([[10.4, 5.35], [18.3, 5.3], [21.8, 5.6], [21.8, 7.9], [10.4, 7.9]]), feather: 0.6, level: (x, z) => mix(mix(-5.57, -4.76, (along(x, z) - 16.3) / 1.4), COURT, (across(x, z) - 5.6) / 2.2) },
  { area: area([[10.2, 7.9], [21.8, 7.9], [21.8, 13], [16.8, 13], [16.8, 11.2], [10.2, 11.2]]), feather: 0.5, level: () => COURT },
  { width: 2.5, feather: 0.6, points: DRIVE },
  { area: area([[5.9, -0.8], [11, 0.8], [10.9, 4.3], [5.9, 4.3]]), feather: 0.6, level: () => FORECOURT },
  // Under the log store against the west wall.
  { area: area([[-3.3, 1.6], [1, 1.6], [1, 3.6], [-3.3, 3.6]]), feather: 0.4, level: () => -6.9 },
  { width: 1.1, feather: 0.4, points: aside(GARDEN, 0.78, (_p, i) => [-7.32, -7.42, -7.5, -7.55][i]) },
  // The step up to the bank falls behind the hollows of the wall.
  { width: 0.75, feather: 0.05, points: aside(GARDEN, 0.32, (_p, i) => [-7.32, -7.42, -7.5, -7.55][i]) },
];
export const chaletDrivePatches = [["roadsideFarmLane", [-158, 184, -144, 194], 0.25], ["roadsideChaletDrive", [-144, 178, -118, 212], 0.25]];

/** Front of the log store on the bank of the road, before house 103: [x, z, level], north to south (PCRS, POptZw). */
export const LOG_STORE = [[-162.1, 164.9, -6.3], [-154.3, 178.1, -6.4]];
chaletDriveEdits.push({ width: 1.7, feather: 0.9, points: aside(LOG_STORE, -0.5) });
