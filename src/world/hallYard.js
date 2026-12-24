/**
 * Back yard of the village hall: level asphalt at its south front, and the white wall that holds the bank east of it.
 * The LiDAR runs the bank right across the yard. Plan from the PCRS orthophoto, heights from the panorama 8mpWlK.
 */
export const YARD = 70.7;
/** Wing wall from the front to its free end: middle of its thickness. */
export const WING = { from: [277.02, 41.28], to: [279.7, 48.4], width: 0.3, top: 74.1 };

export const hallYardEdits = [
  { area: [[264.2, 47.2], [268.05, 45.1], [276.9, 41.5], [279, 47], [277.2, 47.7], [275.6, 48.45], [272, 50], [268.4, 50.6], [264.6, 49.3]], level: () => YARD, feather: 0.6 },
  { width: 3.6, feather: 0.4, points: [[265.57, 46.78, YARD - 0.04], [271.27, 44.48, YARD], [275.77, 42.63, YARD]] },
  { width: 1.6, feather: 0.12, points: [[276.05, 41.05, YARD], [278.0, 46.2, YARD + 0.03]] },
  { width: 1.6, feather: 0.12, points: [[277.86, 40.43, 73.34], [278.24, 41.42, 73.32], [279.44, 44.52, 73.28], [280.3, 46.8, 73.12], [280.69, 47.82, 72.85]] },
];
