// Cemetery and forecourt of the church: terraces held by walls above the lanes. The LiDAR ground runs from one to the other in slopes of two
// metres; levels on either side of the walls from its raw cells, plan from the PCRS orthophoto, wall tops from the panorama 8mpWlK.

/** Rendered wall on the lanes, from the hall round the corner to the gate; dry-stone wall under the track: [x, z, top]. */
export const LANE_WALL = [[268.3, 51.97, 72.05], [264.8, 53.2, 71.8], [261.3, 54.42, 71.55], [257.8, 55.65, 71.3], [254.3, 56.88, 71.05], [250.8, 58.1, 70.8], [247.42, 59.3, 70.58], [248.5, 62, 70.56], [249.6, 64.7, 70.54], [250.7, 67.4, 70.52], [251.75, 70.0, 70.5]];
/** The rendered wall turns the corner of the hall and stops against the dry stones. */
export const END_WALL = [[269.75, 54.55, 72.02], LANE_WALL[0]];
export const TRACK_WALL = [[269.75, 54.55, 72.0], [272.0, 57.7, 72.45], [274.0, 60.25, 72.95], [276.1, 63.0, 73.05], [278.5, 66.0, 73.0], [280.9, 68.9, 73.15], [283.1, 72.6, 73.75], [284.4, 75.4, 74.1],
  [284.6, 79.5, 73.5], [283.6, 83, 73.4], [281.5, 85.3, 73.0], [276, 87.3, 72.35], [274.1, 89.1, 72.2]];
/** Parapet of the forecourt from the gate to the presbytery; it goes on, lower, under the lane before the gate. */
export const FORECOURT_WALL = [[248.1, 71.5, 69.72], [249.05, 74.1, 69.86], [249.95, 76.4, 69.98], [251.1, 79.3, 70.0], [252.25, 82.2, 70.0], [253.4, 85.1, 70.0], [254.65, 88.1, 70.0], [256.3, 92.35, 70.0]];
export const RAIL_WALL = [[244.75, 65.4, 68.62], [245.6, 67.25, 68.88], [246.6, 69.45, 69.14], [247.75, 71.0, 69.42]];
export const FORECOURT = 69.5;

/** The line of a wall moved across it by `d` metres to its left hand, with its own levels. */
const beside = (line, d, levels) => line.map(([x, z], i) => {
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [x + ((b[1] - a[1]) / l) * d, z - ((b[0] - a[0]) / l) * d, Array.isArray(levels) ? levels[i] : levels];
});
const north = LANE_WALL.slice(0, 7), west = LANE_WALL.slice(6);
/** Corner of the cemetery inside both walls. */
const CORNER = [248.95, 60.0, 69.5];
const strip = (width, points, feather = 0.25) => ({ width, feather, points });
/** Ground kept level up to the middle of a wall, on its left hand (`side` 1) or its right: the step then hides inside the masonry. */
const foot = (line, side, levels) => strip(0.8, beside(line, side * (side > 0 ? 0.5 : 0.45), levels), 0.1);
const track = [LANE_WALL[0], ...TRACK_WALL];
/** The ramp before the gate, one even slope from the lane to the forecourt: level at a point, read along the cemetery wall. */
const RAMP = [[-3, 68.12], [0, 68.28], [3, 68.46], [5, 68.61], [7, 68.83], [9.1, 69.09], [11.2, 69.37], [12.2, 69.46]];
const rampAt = (x, z) => {
  const s = 0.375 * (x - 247.42) + 0.927 * (z - 59.3), k = Math.max(1, Math.min(RAMP.length - 1, RAMP.findIndex(([d]) => d >= s))), [a, b] = [RAMP[k - 1], RAMP[k]];
  return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0])));
};
const ramp = (line) => line.map(([x, z]) => rampAt(x, z));
/** Kerb of the pavement across the lane from the cemetery, with the level of the lane. */
export const KERB = [[239.05, 54.6, 67.06], [240.7, 55.7, 67.38], [242.7, 56.0, 67.72], [244.3, 55.8, 68.08], [246.8, 55.1, 68.62], [248.8, 54.2, 69.02], [251, 53, 69.44], [253.8, 51.8, 69.9], [257.9, 50.1, 70.36], [262.1, 48.35, 70.62]];
const LANES = { north: [70.74, 70.66, 70.52, 70.24, 69.72, 68.95, 68.28], west: ramp(west), yard: [67.25, 66.98, 66.82, 66.92, 67.28, 67.3, 67.62, 67.3], rail: [68.1, 67.88, 67.62, 67.32] };

export const churchYardEdits = [
  // Lanes at the foot of the walls, then the ground of the cemetery above them.
  strip(1.5, beside(north, -1.0, LANES.north), 0.5),
  strip(1.5, beside(west, -1.0, LANES.west), 0.5),
  strip(1.6, [...beside(north, 1.2, [71.3, 71.12, 70.82, 70.5, 70.18, 69.8, 69.5]).slice(0, -1), CORNER], 0.3),
  strip(1.6, [CORNER, ...beside(west, 1.2, [69.5, 69.62, 69.78, 69.8, 69.68]).slice(1)], 0.3),
  strip(1.5, beside(track, 1.1, [70.95, 71.45, 72.1, 72.75, 72.95, 72.85, 73.05, 73.6, 74.0, 73.75, 73.5, 73.05, 72.45, 72.3]), 0.6),
  strip(1.7, beside(track, -1.25, [71.3, 71.4, 71.45, 71.38, 71.28, 71.36, 71.46, 71.62, 71.75, 71.6, 71.4, 71.2, 71.0, 70.75]), 0.5),
  // Forecourt, level up to its parapet; verge of the lane below.
  strip(1.6, beside(FORECOURT_WALL, -1.15, LANES.yard), 0.5),
  strip(2.2, beside(FORECOURT_WALL, 1.45, FORECOURT - 0.02), 0.5),
  // Foot of the front, which the survey raises by 25 cm against the wall.
  strip(3.4, [[-6.2, 69.53], [-3, 69.5], [0.5, 69.44], [3, 69.42], [7.2, 69.4]].map(([v, y]) => [255 + 0.4044 * v, 80 + 0.9146 * v, y]), 0.5),
  strip(1.1, beside(RAIL_WALL, -0.85, LANES.rail), 0.4),
  { area: [[247.05, 60.6], [251.55, 70.35], [248.3, 71.4], [247.55, 70.7], [246.65, 69.05], [245.0, 65.5], [244.6, 62.9]], level: rampAt, feather: 0.45 },
  // Along the kerb of the pavement: an even fall, where the survey keeps the shoulders of the old coats.
  strip(1.9, KERB.map(([x, z, y]) => [x - 0.35, z - 1, y + 0.05]), 0.5),
  strip(1.7, KERB, 0.6),
  // Last, the narrow strips along both faces of the walls.
  foot(FORECOURT_WALL, 1, FORECOURT - 0.02),
  foot(RAIL_WALL, 1, ramp(RAIL_WALL)),
  foot(FORECOURT_WALL, -1, LANES.yard),
  foot(RAIL_WALL, -1, LANES.rail),
  foot(west, -1, LANES.west),
];
// One grid: near the edge of a grid the ground blends into the one around it, which would soften a step there.
// The second one, finer, holds the walls three metres high; they meet where the wall of the lane has the least step.
export const churchYardPatches = [["churchYard", [258, 48, 288, 94], 0.25], ["churchForecourt", [242, 54, 258, 94], 0.125]];
