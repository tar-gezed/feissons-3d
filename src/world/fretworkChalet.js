// Frame of the chalet « Le Trédard » (24): u to the east, v to the north, from the south end of the ridge. Roof from the LiDAR and the orthophotograph, gable
// from the photographs p72 and p73 of December 2026; the outline of the BD TOPO stands a metre off and turned.
export const fretworkAt = (u, v) => [-231.95 + 0.9991 * u - 0.042 * v, -104.6 - 0.042 * u - 0.9991 * v];
const place = (points) => points.map(([u, v]) => fretworkAt(u, v));
/** Yard under the deck and before the doors of the ground storey, level with the parking; the survey lets the bank flow through the ground storey there. */
export const fretworkEdits = [{ area: place([[-13, -0.6], [-7.0, -0.6], [-7.0, 7.4], [-13, 7.4]]), level: () => 80.6, feather: 0.9 }, { area: place([[-9.8, 8.2], [-7.0, 8.2], [-7.0, 10.2], [-11.2, 10.2], [-11.2, 9.7]]), level: () => 82.85, feather: 0.8 }, { area: place([[-8.6, -0.8], [5.6, -0.8], [5.6, 2.5], [-8.6, 2.5]]), level: () => 80.6, feather: 0.5 }];
export const fretworkPatches = [["fretworkChalet", [-246, -117, -226, -103], 0.25]];
