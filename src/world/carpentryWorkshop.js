// Carpentry workshop on the main street (BD TOPO 8963796): u along its street front to the east, v towards the street.
export const workshopAt = (u, v) => [20 + 0.9375 * u - 0.348 * v, 36 + 0.348 * u + 0.9375 * v];
/** Level of the asphalt before the two great doors. */
export const WORKSHOP_YARD = 46.8;
const place = (points) => points.map(([u, v]) => workshopAt(u, v)), along = (x, z) => 0.9375 * (x - 20) + 0.348 * (z - 36);
export const workshopEdits = [
  { area: place([[-7.4, -0.3], [5, -0.3], [5, 6.2], [3.4, 6.2], [2.4, 4.2], [-7.4, 4.2]]), level: () => WORKSHOP_YARD, feather: 1 },
  // Behind the white hall the slope stops under the eave.
  { area: place([[-14, -13], [3.4, -13], [3.4, -9.5], [-14, -9.5]]), level: (x, z) => 49.95 + 0.045 * (along(x, z) - 3), feather: 0.5 },
];
