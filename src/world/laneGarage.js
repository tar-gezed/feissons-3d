// Garage 90 on the valley side of the lower lane. Plan: u along its front from north-west to south-east, v towards the valley, set on
// the IGN LiDAR HD roof. The LiDAR lost the kerb of the lane, which runs level up to the doors (0NAm4D, gJ0ncB, pnQHj0, October 2024).
export const laneGarageAt = (u, v) => [-135 + 0.5916 * u - 0.8062 * v, -58.4 + 0.8062 * u + 0.5916 * v];
export const GARAGE_FLOOR = 70.52;
/** Kerb of the lane between the garage and house 46, and north of the garage: feet of the green railings. */
export const LANE_RAILS = [[[-130.45, -52.2], [-131.6, -53.65], [-132.85, -55.25]], [[-137.35, -62.45], [-138.3, -63.75]]];

export const laneGarageEdits = [
  { area: [[-4.3, -0.75], [4.1, -0.75], [4.1, 0.6], [-4.3, 0.6]].map(([u, v]) => laneGarageAt(u, v)), level: () => GARAGE_FLOOR, feather: 0.45 },
  // The lane is level up to its railing, where the LiDAR has a hollow, and stops at its wall.
  { area: [[-123.2, -47.9], [-130.2, -51.25], [-130.55, -52.1], [-131.75, -53.6], [-133.15, -55.4], [-133.0, -56.6], [-131.6, -57.0], [-129.4, -54.4], [-126.5, -52.0], [-122.9, -50.2]], level: (x) => 70.5 - 0.034 * Math.max(0, x + 131), feather: 0.35 },
  { width: 0.7, feather: 0.5, points: [[-132.2, -52.2, 67.2], [-133.2, -53.2, 67.5], [-133.8, -54.2, 68.0], [-134.3, -55.1, 68.8]] },
];
export const laneGaragePatches = [["laneGarage90", [-143, -64.5, -131, -51], 0.25]];
