// House 97: u along its north gable to the east, v towards the drive, from the north-west corner of its roof on the orthophotograph.
export const pinkHouseAt = (u, v) => [-57.9 + 0.9919 * u + 0.127 * v, -94.2 - 0.127 * u + 0.9919 * v];
/** Terrace on the south-west, drive before the garage; stair between them: ends, sides. */
export const TERRACE = 74.62, DRIVE = 72.2, STAIR = { top: 3.4, foot: 6.68, n: 10.3, s: 11.2 };

const place = (points) => points.map(([u, v]) => pinkHouseAt(u, v)), uOf = (x, z) => 0.9919 * (x + 57.9) - 0.127 * (z + 94.2);
const falling = (x, z) => TERRACE - 0.12 - (TERRACE - DRIVE) * Math.min(1, Math.max(0, (uOf(x, z) - STAIR.top) / (STAIR.foot - STAIR.top)));
export const pinkHouseEdits = [
  { area: place([[6.7, 7.5], [13.6, 7.5], [14.2, 13], [9, 18], [6.6, 17.4]]), level: () => DRIVE, feather: 0.6 },
  { area: place([[3, 11.4], [6.88, 11.4], [7.15, 13.2], [7.2, 15.2], [6.95, 17.0], [3, 17.2]]), level: (x, z) => 74.42 - 0.62 * Math.max(0, 0.127 * (x + 57.9) + 0.9919 * (z + 94.2) - 14.6) * Math.min(1, Math.max(0, (uOf(x, z) - 3) / 3)), feather: 0.04 },
  { area: place([[-0.6, 4.6], [2.6, 4.6], [2.6, 8.4], [3.4, 8.4], [3.4, 11.5], [-0.6, 11.5]]), level: () => TERRACE - 0.06, feather: 0.4 },
  { area: place([[3.2, 8.4], [7.2, 8.4], [7.2, 11.25], [3.2, 11.25]]), level: falling, feather: 0.05 },
];
export const pinkHousePatches = [["pinkHouseStair", [-58, -92, -42, -76], 0.2]];
