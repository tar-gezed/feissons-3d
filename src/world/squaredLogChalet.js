// House 54: u to the east, v to the north, from the south end of its ridge. Roof from the LiDAR and the orthophotograph; north and west sides from the photographs
// p77 and p82 of December 2026, solved together on that roof and on the one of house 153, south and east ones from the panoramas CGH9, lALM, xyOp and jFlr (2024).
export const squaredLogAt = (u, v) => [49.35 + 0.985 * u + 0.172 * v, -69.1 + 0.172 * u - 0.985 * v];
/** Level of the garden before its cellar. */
export const LAWN = 71.2;
const place = (points) => points.map(([u, v]) => squaredLogAt(u, v));
export const squaredLogEdits = [{ area: place([[-6.4, -2.2], [8.2, -2.2], [8.2, 5.6], [-6.4, 5.6]]), level: () => LAWN, feather: 1.6 }];
