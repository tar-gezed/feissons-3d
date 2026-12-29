// Corner of the fountain at Le Villard, between the main road, the lane that climbs behind it and the car park: a
// grassy bank with boulders bedded in it, a kerb of old concrete at its foot. Lines from the Savoie PCRS, levels from the LiDAR ground of the roads and the
// panoramas iWeUCX, OqPqJJ and DcE6HI (October 2024). Drawn by buildings/landmarks/fountainCorner.js.

/** Foot of the bank, from the west tip to the car park: x, z, level of the road, top of the bank. */
export const BOULDER_LINE = [
  [-103.0, 261.9, -14.66, -14.4], [-101.6, 263.0, -14.68, -13.75], [-100.2, 263.8, -14.76, -13.62], [-97.2, 264.5, -14.86, -13.7], [-94.3, 264.9, -14.97, -14.15],
];

/** The line moved by `by` metres towards the road, with one of its columns as level. */
const beside = (by, column, lift = 0) => BOULDER_LINE.map((p, i) => {
  const a = BOULDER_LINE[Math.max(0, i - 1)], b = BOULDER_LINE[Math.min(BOULDER_LINE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - ((b[1] - a[1]) / l) * by, p[1] + ((b[0] - a[0]) / l) * by, p[column] + lift];
});

/** Kerb round the bank, then along the car park up to the sunk containers: x, z. */
export const FOUNTAIN_KERB = [[-101.0, 263.35], [-100.2, 263.95], [-98.8, 264.45], [-97.2, 264.72], [-95.4, 264.85], [-94.0, 264.75], [-93.55, 264.2], [-93.5, 262.4], [-93.45, 260.75], [-93.0, 260.35], [-90, 260.2], [-85, 260.02], [-80.2, 259.8], [-76.2, 259.65]];

export const fountainEdits = [
  { width: 1.3, feather: 0.7, points: beside(-1.0, 3, -0.04) },
  { width: 2.4, feather: 0.7, points: [[-98.6, 261.4, -13.5], [-96.4, 261.6, -13.42]] },
  { width: 1.0, feather: 0.5, points: [[-93.3, 265, -15.05], [-93.1, 260.8, -14.95], [-88, 260.7, -15.1]] },
  // The LiDAR has a hollow in the road at the foot of the boulders; the asphalt is even there (DcE6HI, OqPqJJ).
  { width: 2.6, feather: 1, points: beside(1.2, 2) },
  // The bank runs down to the kerb without a step (iWeUCX).
  { width: 0.7, feather: 1.05, points: beside(0.3, 2, 0.1) },
  { width: 0.5, feather: 0.35, points: beside(0.5, 2) },
];
