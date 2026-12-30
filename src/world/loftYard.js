// Garage court of house 157 below the lane: its floor, the low wall that holds the lane in front of the terrace, the flagstones that climb
// to the glazed entry. Places from the Savoie PCRS (5 cm), on which the panoramas KVqp8K and LazO7P (October 2024) were set; levels from the
// LiDAR on the lane and in the court, which it joins by a slope. Drawn by buildings/landmarks/loftHouse.js.
import { wallBanks } from "./wallBanks.js";

/** Along the front of the house (u, westwards) and out of it (v). */
const lane = (u, v) => [-88.3 - 0.907 * u + 0.421 * v, 0.4 - 0.421 * u - 0.907 * v];

/** Low wall, from the pier under the corner of the terrace to its free end: x, z, level of the lane, level of the court; court on the right. */
export const LOFT_WALL = { line: [[-87.2, 2.7, 60.12, 59.24], [-87.08, 3.8, 59.86, 59.2], [-86.95, 5.0, 59.6, 59.18]], top: [60.88, 60.56], court: [[-87.62, 3.05], [-87.5, 4.8]] };
export const COURT = 59.17;

/** Flagstones: outline and level. */
export const LOFT_FLAGS = [[-90.79, 6.96], [-85.3, 9.42], [-84.98, 9.66], [-91.5, 9.22]];
export const flagLevel = (x) => 59.47 - 0.042 * (x + 91);

export const loftYardEdits = [
  { area: [[0.2, -1.8], [-1.7, -1.8], [-2.7, -3.7], [-2.7, -5.2], [-1.9, -6.9], [0.2, -6.9]].map(([u, v]) => lane(u, v)), feather: 0.4, level: () => COURT },
  wallBanks(LOFT_WALL.line, { behind: 0.5, before: 0.6, feathers: [0.35, 0.3] })[0],
  { area: [[-90.9, 7.1], [-85.6, 9.44], [-85.2, 9.9], [-91.6, 9.5]], feather: 0.12, level: (x) => flagLevel(x) - 0.07 },
];
