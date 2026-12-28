// Yard of the log shed 155: the two walls that hold its lawn above the D89B and above the drive of 88, and the
// ground at their foot and behind them. Lines from the Savoie PCRS, levels from the panoramas of October 2024.
// Drawn by buildings/landmarks/logShelters.js.

/** Face on the road, from the north: x, z, level of the road, top. */
export const ROAD_WALL = [
  [127.6, 175.5, 32.33, 32.4], [128.25, 179, 32.12, 32.66], [128.9, 185, 31.75, 32.84], [129.75, 191.5, 31.42, 32.72],
  [130.5, 196.5, 31.12, 32.38], [130.95, 199.6, 30.95, 32.2],
];
/** Middle of the stone wall along the drive, from the road: x, z, level of the drive, top. */
export const DRIVE_WALL = [
  [131.2, 199.75, 30.92, 32.2], [134.2, 200.1, 31.3, 32.42], [138.3, 202.9, 31.92, 32.95], [141.9, 205.5, 32.3, 33.2], [144.3, 204.5, 32.85, 33.3],
];
export const ROAD_WALL_WIDTH = 0.32;

/** The line moved `by` metres to its left (north-east here), at the level `column` plus `lift`. */
function beside(line, by, column, lift = 0) {
  return line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] + ((b[1] - a[1]) / l) * by, p[1] - ((b[0] - a[0]) / l) * by, p[column] + lift];
  });
}

export const logShedEdits = [
  { width: 1.1, feather: 0.7, points: beside(ROAD_WALL, 0.83, 3, -0.06) },
  { width: 1.1, feather: 0.7, points: beside(DRIVE_WALL, 0.78, 3, -0.08) },
  { width: 1.18, feather: 0.04, points: beside(ROAD_WALL, -0.38, 2) },
  { width: 1.0, feather: 0.04, points: beside(DRIVE_WALL, -0.52, 2) },
];
