// Gardens east and south of house 41 at Le Villard, held by three walls: the strip with stepping stones above the road,
// the upper garden behind its reed fence, the narrow bed at the foot of the chalet (panoramas QzTm5t, yOwysK, z9s3lG and
// 7pa5OE matched together, Savoie PCRS).
/** Walls: [x, z, top], the garden on the left hand side of the line. */
export const RAIL_WALL = [[-75.6, 326, -25.5], [-73.6, 323.6, -25.68], [-71.5, 320.9, -25.92], [-69.6, 318.1, -26.12], [-68, 315.5, -26.38], [-66.4, 312.6, -26.72], [-65.3, 310.7, -27]];
export const REED_WALL = [[-76.2, 317.25, -25.45], [-73.3, 317, -25.45], [-72, 315.9, -25.45], [-70.2, 313.6, -25.4], [-68.4, 311.5, -25.38], [-66.5, 308.7, -25.3], [-64.4, 305.9, -25.1], [-63.4, 303.6, -24.75]];
export const BED_WALL = [[-92.6, 333.2, -28.8], [-90.9, 333.65, -28.72], [-89.3, 333.5, -28.62], [-86.3, 332.6, -28.45], [-82.8, 331.4, -28.25], [-79.2, 329.9, -28.1], [-77, 328.4, -28], [-75.7, 327.1, -27.95]];

/** Lawn between the first two walls, up to the door of the chalet: [x, z, level]. */
const STRIP = [[-64.9, 308.6, -27.3], [-66.6, 311.3, -27.05], [-68.7, 314.3, -26.72], [-70.9, 317.2, -26.38], [-73, 319.9, -26.14], [-74.8, 322, -26.04], [-76, 324, -26]];

/** `line` moved by `d` metres towards the garden, `drop` under the top of its wall. */
const behind = (line, d, drop) => line.map((p, i) => {
  const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] + ((b[1] - a[1]) / long) * d, p[1] - ((b[0] - a[0]) / long) * d, p[2] - drop];
});

/** Ground at the foot of a wall, in front of it, a hand under its masonry. */
const foot = (line, levels) => behind(line, -0.4, 0).map(([x, z], i) => [x, z, levels[i]]);

// The high side of each wall first: the ground at its foot then cuts it straight under the masonry.
export const villardGardenEdits = [
  { width: 1.5, feather: 0.9, points: behind(REED_WALL.slice(1), 0.95, 0.12) },
  { width: 2.3, feather: 0.2, points: STRIP },
  { width: 1.2, feather: 0.4, points: foot(REED_WALL.slice(1), [-26.2, -26.3, -26.55, -26.8, -27.1, -27.22, -27.2]) },
  { width: 1.2, feather: 0.4, points: foot(RAIL_WALL, [-28.5, -28.35, -28.2, -28.1, -27.87, -27.6, -27.42]) },
  { width: 1.1, feather: 0.4, points: behind(BED_WALL, 0.75, 0.12) },
  { width: 1.2, feather: 0.4, points: foot(BED_WALL, [-28.95, -29.05, -29.1, -29.1, -29.1, -29, -28.9, -28.75]) },
];
export const villardGardenPatches = [
  ["roadsideVillardGarden", [-80, 300, -60, 330], 0.2],
  ["roadsideVillardBed", [-96, 330, -72, 337], 0.2],
];
