// House 133, on the slope under the main street: forecourt level with the street in front of its barn doors, held on both
// sides, garden half a storey lower on the west, one storey on the east, paved strip at the foot of the south gable.
// Savoie PCRS for the plan, IGN LiDAR HD for the roofs, panoramas KS8TqF, leQIab, WLxfRa and jtmMMu (October 2024) solved
// on the corners of the roofs, aerial panorama DJI_0114 for the south gable.

/** Plan of the house: u across from its ridge towards the east, v from its street gable towards the valley. */
export const slopeHouseAt = (u, v) => [32 + 0.998 * u - 0.0665 * v, 4.5 + 0.0665 * u + 0.998 * v];
export const COURT = 56.86, YARD_FLOOR = 53.98, SOUTH_FLOOR = 52;
const line = (level, ...points) => points.map(([u, v, y]) => [...slopeHouseAt(u, v), y ?? level]);
export const slopeHouseEdits = [
  { width: 4.4, feather: 0.5, points: [[30.4, 2.55, COURT - 0.03], [35.2, 2.7, COURT + 0.01]] },
  { width: 1.7, feather: 0.4, points: line(0, [-5.1, 0.2, 54.75], [-5, 3.6, 54.15], [-5.1, 6.5, 53.7], [-5.75, 9.5, 53.1], [-5.75, 14.5, 52.1]) },
  { width: 1.5, feather: 0.12, points: [[28.43, -1.4, 56.68], [28.43, 4.25, COURT - 0.06]] },
  { width: 1.5, feather: 0.12, points: [[36.78, -0.6, 56.98], [36.78, 4.3, COURT + 0.02]] },
  { width: 1.6, feather: 0.5, points: line(YARD_FLOOR, [5.4, 5.2], [5.4, 8.7]) },
  { width: 1.7, feather: 0.4, points: line(SOUTH_FLOOR, [-4.6, 15.4], [4.6, 15.4]) },
];
export const slopeHousePatches = [["slopeHouse133", [22, -2, 42, 24], 0.2]];
