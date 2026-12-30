// Farm above the lower lane (landmarks/balconyFarm.js). The survey lets the bank of the road run under the eaves of the farm; panoramas
// -1UfL1, Wqyzg3, unMr3A and 5w7Hdl (October 2024) show an even yard up to the garage doors, a terrace on a second garage at the
// east gable, and a drive that falls along it from the road to the yard.

/** Frame of the farm: `s` along the road from its west eave, `t` from the road to the yard (roofs of the IGN LiDAR). */
const [ALONG, ACROSS] = [0.89528, 0.4455];
export const balconyFarmAt = (s, t) => [62.2 + ALONG * s - ACROSS * t, 102.3 + ACROSS * s + ALONG * t];
const across = (x, z) => ALONG * (z - 102.3) - ACROSS * (x - 62.2), along = (x, z) => ALONG * (x - 62.2) + ACROSS * (z - 102.3);

/** Yard before the doors, and where the stair of the terrace leaves the road. */
export const YARD = 35.38, ROAD_CORNER = 38.2;
const yard = (x, z) => YARD - 0.012 * Math.max(0, along(x, z) - 16) - 0.09 * Math.max(0, across(x, z) - 10.5);
const drive = (_x, z, t = across(_x, z)) => Math.max(35.24, 36.98 - 0.25 * (t + 1));

const area = (points) => points.map(([s, t]) => balconyFarmAt(s, t));
export const balconyFarmEdits = [
  // Yard along both fronts, from the thickness of the walls.
  { area: area([[0.9, 11.3], [15.75, 11.3], [15.75, 8.95], [26.6, 8.95], [26.6, 5.9], [30.4, 5.9], [30.4, 11.6], [16, 12.6], [0.9, 12.6]]), feather: 0.9, level: yard },
  { area: area([[0.8, 10.6], [15.7, 10.6], [15.7, 8.2], [26.6, 8.2], [26.6, 0.9], [29.75, 0.9], [29.75, 5.98], [27, 5.98], [26.6, 8.98], [15.75, 8.98], [15.72, 11.32], [0.8, 11.32]]), feather: 0.03, level: yard },
  // Drive between the terrace and the garden, bank of the flower bed beside its stair.
  { area: area([[29.8, -0.9], [31.5, -0.9], [31.5, 6.2], [29.8, 6.2]]), feather: 0.5, level: drive },
  { area: area([[26.8, -1.05], [27.8, -1.05], [27.8, 0.3], [26.8, 0.3]]), feather: 0.5, level: () => ROAD_CORNER },
  { area: area([[27.75, -1.05], [29.95, -1.05], [29.95, 0.32], [27.75, 0.32]]), feather: 0.04, level: (x, z) => ROAD_CORNER - 0.35 - 0.6 * Math.max(0, along(x, z) - 27.75) },
];
export const balconyFarmPatches = [["balconyFarm", [58, 100, 94, 128], 0.2]];
