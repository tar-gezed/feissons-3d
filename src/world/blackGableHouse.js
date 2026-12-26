// House 153: u to the east, v to the north, from the south end of its ridge. Roof from the LiDAR and the orthophotograph; walls and openings from the photographs
// p76, p80 and p81 of December 2026, solved together on that roof (1 to 1.5 pixels of residual), and from the panoramas owGa, 2cTA and 1pC0 (2024).
export const blackGableAt = (u, v) => [23.35 + 0.988 * u + 0.156 * v, -70.25 + 0.156 * u - 0.988 * v];
/** Level of the garden at its foot, the same all round. */
export const GARDEN = 71.35;
const place = (points) => points.map(([u, v]) => blackGableAt(u, v));
export const blackGableEdits = [{ area: place([[-8.8, -2.6], [6.2, -2.6], [6.2, 9.9], [-8.8, 9.9]]), level: () => GARDEN, feather: 1.4 }];
