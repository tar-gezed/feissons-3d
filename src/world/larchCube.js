// House 102: u to the east, v to the north, from the south end of its ridge. Roof from the LiDAR and the orthophotograph; walls and openings from the
// photographs p75, p78 and p83 of December 2026, solved together on that roof (2 pixels of residual), and from the panoramas lVZC and oIJi (2024).
export const larchCubeAt = (u, v) => [-22.6 + 0.9963 * u - 0.0861 * v, -75 - 0.0861 * u - 0.9963 * v];
const place = (points) => points.map(([u, v]) => larchCubeAt(u, v));
/** Level of the drive before the garage, and of the bay beside it. */
export const GARAGE = 69.72;
export const larchCubeEdits = [
  { area: place([[-5.75, -3.4], [5.0, -3.4], [5.0, 1.95], [-1.7, 1.95], [-1.7, 5.7], [-5.75, 5.7]]), level: () => GARAGE, feather: 0.5 },
];
export const larchCubePatches = [["larchCube", [-31.5, -90, -11, -70], 0.25]];
