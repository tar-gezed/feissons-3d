/**
 * Corner of the D89B and the lane of house 11: concrete wall on boulders along the bend, gravel lane below it, stone
 * steps down the lawn, kerb of the car park, and the wood yard below the road further east. Lines from the Savoie
 * PCRS, levels from the panoramas qzf7yZ, R4YwA-, iupHTK and TEedKk (Oct. 2024).
 */
import { aside } from "./couventGarden.js";

/** Middle of the wall and level of the road beside it. */
export const BEND_WALL = [[5.65, 162.55, 15.3], [8, 162.65, 15.44], [10, 162.95, 15.68], [12, 163.45, 15.88], [13.9, 164.65, 16.08], [16.6, 167.1, 16.42], [20.1, 169.6, 16.72], [23, 171.3, 16.96]];
export const BEND_WIDTH = 0.42;
/** Ground at the foot of its boulders. */
export const BEND_FOOT = [15.12, 14.6, 14.4, 14.3, 14.35, 14.75, 15.35, 16.35];

/** Steps of the lawn, from the car park down to house 11. */
export const LAWN_STEPS = [[2.05, 166.75], [3.6, 168], [5.2, 169.9], [6.8, 171.9], [8.2, 174], [9.4, 175.9], [10.2, 177.6]];

export const bendCornerEdits = [
  { width: 2.6, feather: 0.7, points: aside(BEND_WALL, -1.5) },
  { width: 1.1, feather: 0.5, points: aside(BEND_WALL, 0.55, (_p, i) => BEND_FOOT[i]) },
  // Top of the gravel lane.
  { width: 1.5, feather: 0.6, points: [[4.9, 163.3, 15.12], [5.3, 164.4, 14.72], [6.1, 166, 13.95]] },
  // Under the old sheds of the wood yard the survey kept their roofs as mounds.
  { width: 4.6, feather: 1.5, points: [[37.4, 197.6, 16.25], [41, 199.6, 16.2], [45.4, 201.9, 16.1]] },
];
