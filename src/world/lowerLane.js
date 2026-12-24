// Lane below house 124: the LiDAR spreads the foot of its retaining wall over two metres of road. Panoramas CTnu5r, SjNOlY and
// GOx3G8 (October 2024) show the asphalt level up to the stones.

/** Road face of the wall, [x, z, level of its cap], from the west. */
export const LANE_WALL = [[51.2, 115.6, 35.26], [55, 117.9, 35.27], [59, 120.35, 35.32], [64, 123.12, 35.26], [69, 126.1, 35.12], [74.8, 129.43, 34.81], [77.4, 131.12, 34.62]];

const FOOT = [[51.2, 32.6], [55, 32.65], [59, 32.78], [64, 32.85], [69, 32.92], [74.8, 33.0], [77.4, 33.0]];
const between = (table, x, k = 1) => {
  const i = Math.max(1, table.findIndex((p) => p[0] >= x)), n = i < 1 || table.at(-1)[0] < x ? table.length - 1 : i, [a, b] = [table[n - 1], table[n]];
  return a[k] + ((b[k] - a[k]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))));
};
/** The line of the wall moved by `d` metres towards the road. */
const beside = (d) => LANE_WALL.map(([x, z], i) => {
  const [a, b] = [LANE_WALL[Math.max(0, i - 1)], LANE_WALL[Math.min(LANE_WALL.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [x - ((b[1] - a[1]) / l) * d, z + ((b[0] - a[0]) / l) * d];
});

export const lowerLaneEdits = [
  { area: [...beside(-0.12), ...beside(2.6).reverse()], level: (x) => between(FOOT, x), feather: 0.02 },
  // Garden kept level behind the wall.
  { area: [...beside(-0.2), ...beside(-1.4).reverse()], level: (x) => between(LANE_WALL, x, 2) - 0.12, feather: 0.05 },
];
export const lowerLanePatches = [["roadsideLowerLane", [50, 114, 80, 130], 0.2]];
