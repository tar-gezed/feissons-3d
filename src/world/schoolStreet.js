// Street in front of the town hall: the lawn of house 149 stands 1.4 m above it, held by a wall of rough stones (LqfyHs, n21lfl, ldxdWf,
// UvUQ2P, October 2024; plan from the PCRS orthophoto). The LiDAR ground makes a slope of the step.

/** Middle of the wall from the garage of the chalet to its west corner, then the broken end down to the hydrant: [x, z, top, street]. */
export const LAWN_WALL = [[-17.55, -5.35, 56.86, 55.92], [-20, -4.68, 56.96, 55.92], [-23.5, -3.3, 57.16, 55.84], [-27, -2.1, 57.1, 55.78], [-31.8, -1.05, 57.06, 55.72], [-34.5, -0.1, 57.0, 55.66]];
export const LOW_END = [[-34.5, -0.1, 56.5, 55.66], [-36.1, 0.75, 56.3, 55.62], [-37.3, 1.3, 55.98, 55.58]];
export const HYDRANT = [-38.15, 1.72];

/** The line moved by `d` metres to the north (the lawn) or, negative, to the street, at the levels of column `k`. */
const beside = (line, d, k, lift = 0) => line.map((p, i) => {
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, p[k] + lift];
});
/** Face of the wall on the street, and the end of its return on the pier of the garage: [x, z, top]. */
export const LAWN_FACE = beside(LAWN_WALL, -0.25, 2);
export const LAWN_RETURN = [-18.3, -7.75, 56.84];
const strip = (width, points, feather) => ({ width, feather, points });

export const schoolStreetEdits = [
  strip(2.2, beside([[-19.1, -4.95, 56.92], ...LAWN_WALL.slice(1)], 1.05, 2, 0.02), 0.9),
  strip(1.4, beside(LOW_END, 0.75, 2, 0.02), 0.7),
  strip(2.0, beside(LAWN_WALL, -1.05, 3), 0.7),
  strip(1.6, beside(LOW_END, -0.9, 3), 0.6),
  // The lawn goes on behind the return as far as the corner of the chalet; the forecourt of the garage starts at its foot.
  strip(1.1, [[-19.1, -7.5, 56.88], [-18.55, -5.75, 56.9]], 0.15),
  strip(0.9, [[-17.75, -7.75, 56.3], [-17.0, -5.3, 55.98]], 0.15),
  // Up to the middle of the masonry on the side of the street.
  strip(0.7, beside(LAWN_WALL, -0.42, 3), 0.1),
];
export const schoolStreetPatches = [["schoolStreet", [-40, -8, -14, 4], 0.2]];
