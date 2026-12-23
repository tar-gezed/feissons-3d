// Ground around house 159 at Le Villard, from the Savoie PCRS, the LiDAR and the panoramas OqPqJJ, SZXQwm and eUdkw1
// (October 2024): a garden held above the road by a stone wall, and a yard in front of the garages.

/** Garden wall along the road, from its north-west end to the entrance of the yard: x, z, foot, top. */
export const GARDEN_WALL = [
  [-119.1, 247.6, -14.62, -12.42], [-117.6, 249.6, -14.64, -12.42], [-115.7, 251.6, -14.64, -12.42], [-113.2, 253.4, -14.6, -12.42],
  [-110.4, 254.35, -14.42, -12.44], [-108.2, 254.55, -14.25, -12.46], [-106.7, 254.2, -14.0, -12.55], [-105.9, 253.4, -13.75, -12.7],
];

const beside = (by, column) => GARDEN_WALL.map((p, i) => {
  const a = GARDEN_WALL[Math.max(0, i - 1)], b = GARDEN_WALL[Math.min(GARDEN_WALL.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - ((b[1] - a[1]) / l) * by, p[1] + ((b[0] - a[0]) / l) * by, p[column]];
});

export const terraceHouseEdits = [
  // Yard, level along the garage doors.
  { width: 2.6, feather: 1.4, points: [[-107.6, 250.0, -12.85], [-104.9, 248.9, -12.95], [-102.2, 250.6, -13.1], [-100.3, 251.8, -13.2]] },
  // Under the terrace: the bank of the survey came through its floor.
  { width: 5.6, feather: 0.4, points: [[-102.6, 245.0, -12.95], [-96.4, 248.0, -13.1]] },
  { width: 1.5, feather: 1.3, points: beside(-0.95, 3).map(([x, z, h]) => [x, z, h - 0.05]) },
  { width: 1.3, feather: 0.4, points: beside(0.75, 2) },
];
