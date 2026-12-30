// Small chalet behind the red gate, « 101 – 103 », west of the hairpin: built after the last LiDAR flight, it stands in no survey. Its plan and the ground round
// it come from four photographs of December 2026 solved together (2 to 3 pixels of residual) on the roofs of the two chalets above it.

/** Plan of the chalet: u along its gable from the west corner, v from the gable into the hillside. */
export const cabinAt = (u, v) => [-204.62 + 0.9988 * u - 0.049 * v, -96.93 - 0.049 * u - 0.9988 * v];
/** Line of the gate, pillars and small gate on it, from the south; stairs of the deck. */
export const GATE = { x: -193.88, south: -92.7, north: -96.57, post: -97.82, level: 74.78 };
export const DECK = { level: 76.02, east: 7.35, south: -0.05, north: 2.75, stair: [2.02, 2.72], run: 1 };
/** Dry-stone walls: the one of the bed at the foot of the spruce, on the road, and the one that holds the bank behind the court. */
export const BED_WALL = [[-193.6, -98.0], [-193.3, -99.5], [-193.9, -100.3]];
export const COURT_WALL = [[-193.9, -98.05], [-195.3, -100.75], [-197.2, -101.0], [-198.1, -100.6]];

const LEVELS = [[-240, 80.2], [-222, 77.9], [-210, 76.3], [-206, 75.82], [-202, 75.28], [-198, 74.92], [-194, 74.76], [-190, 74.55]];
/** Level of the drive, the same across it. */
export function drive(x) {
  const k = Math.max(1, LEVELS.findIndex(([at], i) => i && x <= at)), [[a, p], [b, q]] = x >= -190 ? LEVELS.slice(-2) : [LEVELS[k - 1], LEVELS[k]];
  return p + ((q - p) * (Math.max(a, Math.min(b, x)) - a)) / (b - a);
}
const place = (points) => points.map(([u, v]) => cabinAt(u, v));
export const redGateEdits = [
  // Bank cut behind the chalet, then the drive with the court before it.
  { area: place([[-0.5, -0.4], [6.4, -0.4], [6.4, 3.75], [-0.5, 3.75]]), level: (x) => Math.max(75.72, drive(x)), feather: 1.1 },
  { area: [[-206, -97.05], [-204.5, -97.0], [-198.4, -97.5], [-198.3, -100.35], [-197.2, -100.8], [-195.35, -100.55], [-193.95, -97.95], [-192.6, -97.6], [-192.6, -93.1], [-206, -93.9]], level: drive, feather: 0.2 },
];
export const redGatePatches = [["redGate", [-207, -103, -190, -90], 0.2]];
