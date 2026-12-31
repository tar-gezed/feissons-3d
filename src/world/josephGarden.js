// Kitchen garden above the lane between houses 57 and 159: beds level with the cast wall that holds them 1.1 m over the lane, dry-stone wall under the
// orchard at their back (-q5yMr, duNlDw, FTfixD, October 2024; plan from the PCRS orthophoto). The LiDAR ground makes slopes of both steps.
import { wallBanks } from "./wallBanks.js";

/** [x, z, top, foot], the lower side on the right hand of the way. */
export const GARDEN_WALL = [[-113.4, 222.2, -6.95, -8.1], [-109.6, 225.7, -6.88, -8.03], [-104.9, 229.9, -6.78, -7.82], [-102.4, 231.8, -6.72, -7.72]];
export const ORCHARD_WALL = [[-110.6, 217.0, -5.35, -6.4], [-107.8, 218.6, -5.05, -6.22], [-105.3, 220.4, -4.95, -6.1], [-103.2, 222.0, -4.95, -5.98], [-101.5, 225.9, -5.45, -5.98]];

/** The beds: `u` metres along the wall of the lane, `v` behind it. */
export const bedAt = (u, v) => [-113.4 + 0.739 * u + 0.674 * v, 222.2 + 0.674 * u - 0.739 * v];
const bed = (v, width, from, to) => ({ width, feather: 0.6, points: [[...bedAt(0.9, v), from], [...bedAt(11.2, v), to]] });

export const josephGardenEdits = [
  bed(2.1, 1.9, -6.8, -6.62), bed(3.9, 1.7, -6.6, -6.35),
  ...wallBanks(ORCHARD_WALL, { behind: 0.72, before: 0.68, feathers: [0.8, 0.3] }),
  ...wallBanks(GARDEN_WALL, { behind: 0.68, before: 0.62, feathers: [0.3, 0.3] }),
  // Bank of the meadow at the end of the wall.
  { width: 0.4, feather: 0.6, points: [[-114.6, 222.0, -7.85], [-116.2, 220.7, -7.9]] },
  { width: 0.4, feather: 0.5, points: [[-113.8, 221.5, -7.4], [-114.9, 220.4, -7.45]] },
  { width: 0.4, feather: 0.5, points: [[-113.15, 221.3, -7.1], [-113.6, 220.2, -7.1]] },
];
export const josephGardenPatches = [["josephGarden", [-116.5, 214, -97.5, 234.5], 0.2]];
