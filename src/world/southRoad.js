// The Route de Feissons where it enters the village from the south, and the Chemin du Pied de la Roche that leaves it for the lower
// Villard. Edges of the asphalt from the Savoie PCRS (5 cm), levels of the road from the LiDAR, heights of the boulder walls and of the
// kerbs from the panoramas PiPo3R, 8BRO0G, 28ns-g, RHSLML, xgnfkM, WWUuCk, nbk61Q, oPk6FW and XRsLgg (October 2024).

/** Uphill edge of the asphalt, from the bend of house 3 to the south: x, z, level. */
export const INNER = [
  [-31.9, 273.75, -18.9], [-30.6, 279.4, -19.27], [-28.75, 283.1, -19.65], [-25, 290, -20.12], [-21.9, 296.25, -20.68], [-18.75, 301.9, -21.25], [-15, 307.5, -21.88],
  [-11.25, 311.6, -22.53], [-6.25, 316.25, -23.18], [-1.25, 320, -23.8], [3.75, 322.8, -24.38], [8, 325.4, -24.9], [12.5, 327.2, -25.42], [20, 329.4, -26],
  [27.5, 330.9, -26.6], [35, 332.6, -27.23], [42.5, 334.9, -27.9], [49.4, 336.9, -28.52], [55, 339.4, -29], [60, 342.5, -29.42], [65, 345.2, -29.87],
  [70, 348, -30.32], [75, 350.9, -30.8], [80, 354.1, -31.3], [85, 357.4, -31.8], [90, 360.3, -32.3], [95, 364.4, -32.82], [99.4, 369.1, -33.4],
  [103.1, 374.7, -33.95], [105.6, 379.4, -34.4], [107.5, 384.4, -34.83], [108.75, 390, -35.27], [110, 395, -35.7], [110.6, 400, -36.1], [111.2, 405, -36.6], [112.2, 410, -37.1], [113.8, 415.2, -37.6],
];
/** Edge towards the valley, under the parapet: x, z, level of the road, ground at the foot of the retaining wall. */
export const OUTER = [
  [1.9, 329.5, -24.4, -25.65], [5, 330.4, -24.85, -27], [10, 332, -25.42, -28.15], [15, 333.6, -26.05, -28.6], [25, 335.3, -26.58, -28.7], [30, 337, -27, -29], [35, 338.6, -27.42, -29.55],
  [40.6, 340.3, -27.95, -30.1], [47.5, 341.8, -28.47, -31], [50, 343.1, -28.88, -31.3], [56.3, 345.9, -29.33, -31.45], [62.5, 349.7, -29.88, -32], [68.75, 353.4, -30.42, -32.4],
  [75, 357.2, -31, -33.1], [80.6, 360, -31.58, -33.5], [85, 363.8, -32.15, -34.3], [90, 368.4, -32.75, -34.9], [93.75, 372.2, -33.3, -35.2], [96.9, 376.3, -33.8, -35.4], [99.4, 380.9, -34.3, -35.75],
  [100.9, 385.6, -34.75, -36.2], [102.2, 390, -35.15, -36.95], [103.1, 395, -35.58, -37.65], [103.9, 400, -36.08, -38.4], [105.3, 410, -37.12, -39.3], [107.5, 421, -38.65, -41.1],
  [111.2, 433, -39.85, -42.6], [115.9, 446, -40.9, -43.6],
];
/** The same for the Chemin du Pied de la Roche. */
export const LANE = [
  [-42.5, 299.7, -25.9, -26.4], [-39.4, 302.5, -25.67, -27.1], [-36.25, 306.6, -25.4, -27.15], [-32.5, 311.25, -25.1, -27.3], [-28.75, 315.6, -24.88, -27.3], [-25, 319.4, -24.73, -27.3],
  [-20.6, 322.2, -24.48, -27.05], [-15, 325.3, -24.1, -26.9], [-10, 328.1, -23.88, -26.7], [-5.6, 328.9, -23.85, -25.65],
];
/** Grass bank between the two: its edge along the road, then along the lane. */
const BANK = [[-33.1, 283.75, -19.5], [-30.6, 290, -19.96], [-28.75, 296.25, -20.45], [-26.9, 301.9, -20.9], [-24.4, 306.25, -21.31], [-20.6, 311.6, -21.82], [-15.6, 317.5, -22.43], [-10.6, 321.9, -22.96]];
const LANE_BANK = [[-40, 293.1, -25.85], [-36.9, 298.1, -25.46], [-33.1, 303.75, -25.26], [-30, 308.1, -25.09], [-26.9, 311.9, -24.84], [-22.5, 315.6, -24.56], [-17.5, 319.4, -24.26], [-12.5, 322.5, -23.92]];

/** Points at `d` metres towards the valley. */
export const beside = (line, d) => line.map((p, i) => {
  const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, ...p.slice(2)];
});
const piece = (from, to, heights) => INNER.slice(from, to + 1).map(([x, z, y], i) => [x, z, y, heights[i]]);
/** Boulder walls: x, z, level of the road, height. Their foot stands back from the asphalt by `back` metres and they lean by `batter`. */
export const BOULDER_WALLS = [
  { line: beside(piece(1, 10, [0.55, 1.5, 2.05, 2.1, 2.05, 2.0, 2.2, 2.4, 2.35, 1.95]), -0.55), batter: 0.26, largest: 0.43 },
  { line: beside([[16.4, 328.4, -25.72, 0.7], ...piece(13, 24, [1.5, 1.7, 1.85, 1.9, 1.85, 1.75, 1.65, 1.55, 1.4, 1.3, 1.25, 1.2])], -0.9), batter: 0.14, largest: 0.5 },
  { line: beside(piece(24, 27, [1.2, 2.7, 3.0, 1.15]), -0.9), batter: 0.8, largest: 0.5 },
  { line: [[109.15, 390.4, -35.3, 2.7], [109.95, 393.8, -35.6, 2.8]], batter: 1.3, largest: 0.27 },
];
/** Edge of the meadow above the second wall. */
export const SCREE_TOP = [
  [101.6, 371.6], [100.6, 367.5], [99.4, 361.9], [97.5, 356.9], [95.6, 353.75], [92.5, 352.4], [84.4, 352.8], [81.9, 350.6], [77.5, 349.1], [72.5, 344.7], [68.1, 341.1], [63.1, 337.9],
  [55, 334.8], [50, 331.9], [40, 329.3], [30, 326.9], [21.3, 325.5], [18, 325.6], [15.6, 327.1],
];
/** Broken stone between that edge and the wall. */
export const SCREE = [...beside([[16.4, 328.4], ...INNER.slice(13, 28)], -1.0).map(([x, z]) => [x, z]), ...SCREE_TOP];
/** Verge between the wall and the asphalt, where the small stones end. */
export const VERGE = [...beside(INNER.slice(13, 27), -0.12), ...beside(INNER.slice(13, 27), -0.95).reverse()].map(([x, z]) => [x, z]);

const level = (line) => line.map(([x, z, y]) => [x, z, y]);
const foot = (line) => line.map(([x, z, , y]) => [x, z, y]);
const crest = ({ line, batter }, set, rise = -0.06) => beside(line.map(([x, z, y, h]) => [x, z, y + h + rise, h]), -1).map(([x, z, y, h], i) => [line[i][0] + (x - line[i][0]) * (h * batter + set), line[i][1] + (z - line[i][1]) * (h * batter + set), y]);
/** Ground `deep` metres under the blocks of a wall that leans on the slope. */
const bed = ({ line, batter }, deep) => [0.17, 0.42, 0.67, 0.92].map((k) => ({
  width: 0.5, feather: 0.45,
  points: crest({ line: line.map(([x, z, y, h]) => [x, z, y, h * k]), batter }, 0.15, -deep),
}));
export const southRoadEdits = [
  { width: 1.6, feather: 0.45, points: level(beside(INNER, 0.2)) },
  { width: 1, feather: 0.4, points: level(beside(BANK, -0.4)) },
  { width: 1, feather: 0.4, points: level(beside(LANE_BANK, 0.4)) },
  ...[OUTER, LANE].flatMap((line) => [
    { width: 1.5, feather: 0.35, points: level(beside(line, -0.5)) },
    { width: 0.9, feather: 0.55, points: foot(beside(line, 1.2)) },
  ]),
  // Behind the first wall the bank climbs from the crest without a bench.
  { width: 0.5, feather: 0.7, points: crest(BOULDER_WALLS[0], 1.45, 0.4) },
  { width: 0.5, feather: 0.3, points: crest(BOULDER_WALLS[0], 0.42) },
  // Behind the second wall the broken stone climbs at once: a narrow edge, no bench.
  { width: 0.4, feather: 0.3, points: crest(BOULDER_WALLS[1], 0.3) },
  // The last wall and the stone gutter lie on the slope: the ground follows under their blocks.
  ...bed(BOULDER_WALLS[2], 0.45),
  ...bed(BOULDER_WALLS[3], 0.5),
];
/** Fine ground: a row of tiles along the two roads. Cells of 25 cm, of which the 2 m between two tiles hold a whole number: the sides they share have the same points. */
export const southRoadPatches = [
  [-46, 292, -32, 318], [-32, 280, -18, 328], [-18, 296, -4, 334], [-4, 314, 14, 338], [14, 320, 32, 344], [32, 324, 50, 348], [50, 330, 66, 356], [66, 338, 82, 366], [82, 346, 100, 390], [100, 360, 116, 400],
].map((box, i) => [`southRoad${i}`, box, 0.25, "southRoad"]);
