// Twin garage on the lower lane (landmarks/twinGarage.js): its yard is even up to the doors and to the concrete wall that holds it above the
// meadow; the survey let it slope down there (panoramas PjAC9M, Wqyzg3 and -1UfL1 of October 2024, Savoie PCRS).

/** Frame of the garage: `u` along the doors from the west eave, `v` from the lane to the meadow (roof of the IGN LiDAR). */
const [ALONG, ACROSS] = [0.84805, 0.52992];
export const twinGarageAt = (u, v) => [60.2 + ALONG * u - ACROSS * v, 131.1 + ACROSS * u + ALONG * v];

export const FRONT = 1.65, YARD = 32.82;
/** Wall of the yard, from the corner of the garage: `x, z, top`. */
export const YARD_WALL = [[...twinGarageAt(8.05, 1.78), 32.62], [...twinGarageAt(9.05, 1.8), 32.6], [69.25, 132.1, 32.86]];

const area = (points) => points.map(([u, v]) => twinGarageAt(u, v));
export const twinGarageEdits = [
  { area: area([[0.9, -2.6], [2, -3.6], [7.6, -3.6], [8, 1.2], [1.15, 1.2]]), feather: 0.6, level: () => YARD },
  { area: area([[1.05, 0.8], [8.5, -1.5], [8.98, 1.72], [8.05, 1.72], [8, 1.95], [1.05, 1.95]]), feather: 0.04, level: (x, z) => YARD - 0.13 * Math.max(0, 0.84805 * (x - 60.2) + 0.52992 * (z - 131.1) - 7.4) },
];
export const twinGaragePatches = [["twinGarage", [56, 130, 72, 142], 0.2]];
