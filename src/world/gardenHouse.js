// House 125, barn 36 and garage 114 at the bottom of the lane: street held by the shed of the barn, yard under the barn,
// kitchen garden behind its whitewashed wall. Panoramas cxVDCI, WMmd_q, 7DOlno, egeor5, I0Bsss and XKZTkz (October 2024)
// solved together on the corners of the roofs, Savoie PCRS, LiDAR of the roofs.

/** Whitewashed wall of the kitchen garden, from the street round to the yard: x, z, top. */
export const GARDEN_WALL = [[8.35, 81.7, 34.15], [8.85, 84, 34.12], [8.6, 86.4, 34.05], [8, 87.75, 33.98], [5.9, 88.05, 33.88], [4.2, 89.5, 33.68], [2.1, 91, 33.42], [0.6, 92, 33.15]];
/** Level of the yard, of the terrace in front of the house, of the garage floor. */
export const YARD = 35.22, TERRACE = 35.5, GARAGE = 32.5;
/** Plan of the garage: u across from its ridge, v from its door towards the valley. */
export const garageAt = (u, v) => [6.7 + 0.997 * u - 0.074 * v, 93.6 + 0.074 * u + 0.997 * v];

const beside = (by, drop, width) => ({ width, feather: 0.5, points: GARDEN_WALL.map(([x, z, top], i) => {
  const a = GARDEN_WALL[Math.max(0, i - 1)], b = GARDEN_WALL[Math.min(GARDEN_WALL.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [x - ((b[1] - a[1]) / l) * by, z + ((b[0] - a[0]) / l) * by, typeof drop === "number" ? top - drop : drop[i]];
}) });
export const gardenHouseEdits = [
  // The street keeps its slope along the shed.
  { width: 0.9, feather: 0.35, points: [[-5.3, 77.05, 35.6], [-6.2, 76.8, 36.15], [-8, 76.6, 36.55], [-11, 76.55, 37]] },
  beside(0.85, 0.16, 1),
  beside(-0.85, [33.72, 33.32, 32.95, 32.7, 32.62, 32.6, 32.55, 32.45], 1),
];
export const gardenHouseFloors = [
  { a: [0, 0], along: [1, 0], u: [-15.1, -5.9], d: [77.42, 82.85], level: YARD, feather: 0.12 },
  { a: garageAt(0, 0), along: [0.997, 0.074], u: [-2.4, 2.15], d: [0.05, 6.4], level: GARAGE - 0.2, feather: 0.05 },
];
export const gardenHousePatches = [["kitchenGarden125", [0, 80, 10, 94], 0.2], ["shed36", [-16, 76, -4, 84], 0.2]];
