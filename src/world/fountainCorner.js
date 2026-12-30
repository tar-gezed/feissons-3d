// Corner of the fountain at Le Villard, between the main road, the lane that climbs behind it and the car park: a
// grassy shelf held by a dry wall of quarry blocks, a kerb of old concrete at its foot. Lines from the Savoie PCRS, levels from the LiDAR ground of the roads and the
// panoramas iWeUCX, OqPqJJ and DcE6HI (October 2024). Drawn by buildings/landmarks/fountainCorner.js.

import { wallBanks } from "./wallBanks.js";

/** Foot of the bank, from the west tip to the car park: x, z, level of the road. */
const BANK_FOOT = [[-103.0, 261.9, -14.66], [-101.6, 263.0, -14.68], [-100.2, 263.8, -14.76], [-97.2, 264.5, -14.86], [-94.3, 264.9, -14.97]];

/** Dry wall of quarry blocks that holds the shelf of the trough above the road, from the meter boxes to the notice board: x, z, top, foot. */
export const BLOCK_WALL = [
  [-101.35, 262.5, -13.72, -14.6], [-100.6, 263.0, -13.56, -14.62], [-99.6, 263.55, -13.45, -14.66], [-98.4, 263.92, -13.42, -14.7], [-97.1, 264.12, -13.42, -14.74], [-95.8, 264.18, -13.5, -14.78], [-94.75, 264.0, -13.85, -14.82],
];

/** Schist laid bare by the car park at the foot of the bank (DcE6HI, Wg7TZo): x, z, top, foot. */
export const SCHIST_CUT = [
  [-93.1, 258.75, -13.6, -13.72], [-92.3, 258.95, -13.52, -13.98], [-91.2, 259.05, -13.2, -14.2], [-89.6, 259.05, -13.25, -14.4], [-87.6, 258.95, -13.5, -14.65], [-85.4, 258.8, -13.8, -14.85], [-83.2, 258.65, -14.15, -14.95], [-81.2, 258.5, -14.5, -15.05], [-79.6, 258.4, -14.75, -15.08],
];

/** The foot of the bank moved by `by` metres towards the road. */
const beside = (by) => BANK_FOOT.map((p, i) => {
  const a = BANK_FOOT[Math.max(0, i - 1)], b = BANK_FOOT[Math.min(BANK_FOOT.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - ((b[1] - a[1]) / l) * by, p[1] + ((b[0] - a[0]) / l) * by, p[2]];
});

/** Kerb round the bank, then along the car park up to the sunk containers: x, z. */
export const FOUNTAIN_KERB = [[-101.0, 263.35], [-100.2, 263.95], [-98.8, 264.45], [-97.2, 264.72], [-95.4, 264.85], [-94.0, 264.75], [-93.55, 264.2], [-93.5, 262.4], [-93.45, 260.75], [-93.0, 260.35], [-90, 260.2], [-85, 260.02], [-80.2, 259.8], [-76.2, 259.65]];

/** Sunk containers at the end of the car park: x, z (PCRS), side of their opening, contents. */
export const SORTING = [[-75.05, 259.35, [-0.35, 0.94], "household"], [-73.75, 261.2, [-0.92, 0.39], "packaging"], [-72.5, 263.15, [-1, 0.05], "glass"]];

export const fountainEdits = [
  // Floor of the car park up to the containers, whose skirts hold the foot of the bank.
  { width: 2.0, feather: 0.55, points: SORTING.map(([x, z], i) => [x - 0.15, z + 0.1, [-15.93, -15.98, -16.04][i]]) },
  { width: 2.4, feather: 0.7, points: [[-98.6, 261.4, -13.5], [-96.4, 261.6, -13.42]] },
  // Even floor of the car park up to its kerb, then the verge behind it.
  { width: 4.5, feather: 0.4, points: [[-92.4, 262.7, -15.06], [-90, 262.6, -15.17], [-88, 262.5, -15.29], [-85, 262.4, -15.45], [-82, 262.25, -15.62], [-79, 262.15, -15.8], [-76.5, 262.1, -15.94]] },
  { width: 0.7, feather: 0.4, points: [[-92.6, 259.85, -14.8], [-90, 259.7, -15.0], [-88, 259.62, -15.12], [-85, 259.52, -15.28], [-82, 259.4, -15.45], [-79, 259.25, -15.62], [-76.5, 259.15, -15.75]] },
  // The LiDAR has a hollow in the road at the foot of the boulders; the asphalt is even there (DcE6HI, OqPqJJ).
  { width: 2.6, feather: 1, points: beside(1.2) },
  // Level shelf behind the blocks, narrow verge between them and the kerb.
  ...wallBanks(BLOCK_WALL, { behind: 1.0, before: 0.4, feathers: [0.22, 0.25] }),
  ...wallBanks(SCHIST_CUT, { behind: 0.72, before: 0.4, skip: [0], feathers: [0.35, 0.3] }),
];
