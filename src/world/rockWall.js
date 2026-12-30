// Boulder wall of house 29 over the crossroads, measured on the PCRS orthophoto (foot of the wall) and on the
// panoramas of October 2024 (levels). Shared by the terrain, which is flat on both sides, and the façade code.

/** Foot of the wall, from the grass bank in the west to the log house: x, z, top of the wall, level of the road. */
export const ROCK_WALL = [
  [-63.2, 11.6, 58.8, 55.45], [-61.6, 12.05, 59.0, 55.2], [-59.5, 11.9, 59.1, 55.05], [-57.5, 11.15, 59.1, 55.1],
  [-55.5, 10.0, 59.1, 55.2], [-53.6, 8.85, 59.1, 55.3], [-52.0, 7.6, 59.05, 55.4], [-51.2, 6.5, 59.0, 55.5],
  [-50.8, 5.0, 58.9, 55.6], [-50.4, 3.2, 58.6, 55.8], [-49.9, 1.6, 58.1, 56.1], [-49.6, 0.3, 57.7, 56.5],
];

/** Picket fence of the garden: up the bank from the wall, then along its top. */
export const ROCK_WALL_FENCE = [
  [-66.3, 6.1], [-65.2, 7.7], [-64.2, 9.4], [-62.9, 10.4], [-61.4, 10.8], [-59.7, 10.65], [-58.1, 10.0], [-56.2, 8.9],
  [-54.4, 7.85], [-53.0, 6.85], [-52.4, 5.95], [-52.05, 4.75], [-51.6, 2.9], [-51.1, 1.5],
];

/** The wall line moved by `d` towards the road, with the level given by column `k`. */
const beside = (d, k, from = 0) =>
  ROCK_WALL.map((p, i) => {
    const a = ROCK_WALL[Math.max(0, i - 1)];
    const b = ROCK_WALL[Math.min(ROCK_WALL.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, p[k]];
  }).slice(from);

/** Garden level behind the wall, then road level at its foot. */
export const rockWallEdits = [
  { width: 3.0, feather: 1.4, points: beside(-2.6, 2, 1) },
  { width: 1.7, feather: 0.35, points: beside(0.2, 3) },
];
