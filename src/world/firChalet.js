// Chalet above the bend, with fir trees sawn in its guard (landmarks/firChalet.js). The survey runs the lawn up the garage doors; panoramas
// n35vUb, MLHZCI, oqpeEL and UlsyIO (October 2024) and the PCRS show an even paved yard before them, a flat garden on both sides of the
// house held by dry stone walls, and the lawns that fall below these walls.

/** Frame of the chalet: `u` along the front from the road to the valley, `v` from the back wall to the front (roof of the IGN LiDAR). */
const [ALONG, ACROSS] = [0.81915, 0.57358];
export const firChaletAt = (u, v) => [134.317 + ALONG * u - ACROSS * v, 122.842 + ACROSS * u + ALONG * v];
const front = (x, z) => ALONG * (z - 122.842) - ACROSS * (x - 134.317);

/** Front wall, dry stone walls, level of the yard at the doors and of the gardens. */
export const FRONT = 10.23, HOLD = 7.72, YARD = 37, GARDEN = 39.55;
/** Lawn at the foot of both dry stone walls. */
export const lawn = (v) => 38.5 - 0.42 * Math.max(0, v - HOLD);

const area = (points) => points.map(([u, v]) => firChaletAt(u, v));
export const firChaletEdits = [
  { area: area([[-3.2, 3], [0.3, 3], [0.3, HOLD], [-3.2, HOLD]]), feather: 0.6, level: () => GARDEN },
  { area: area([[11.1, 3.2], [15.4, 3.2], [15.4, HOLD], [11.1, HOLD]]), feather: 0.6, level: () => GARDEN },
  // Lawns: the step falls in the thickness of the walls.
  { area: area([[-3.3, HOLD], [0.2, HOLD], [0.2, 11.2], [-3.3, 11.2]]), feather: 0.04, level: (x, z) => lawn(front(x, z)) },
  { area: area([[11.2, HOLD], [15.5, HOLD], [15.5, 11.2], [11.2, 11.2]]), feather: 0.04, level: (x, z) => lawn(front(x, z)) },
  { area: area([[0.2, 9.4], [11.2, 9.4], [11.2, 12.6], [0.2, 12.6]]), feather: 0.04, level: () => YARD },
  { area: area([[0.4, 12.55], [11, 12.55], [11, 14], [0.4, 14]]), feather: 1.6, level: () => YARD - 0.08 },
];
export const firChaletPatches = [["firChalet", [120, 122, 140, 142], 0.2]];
