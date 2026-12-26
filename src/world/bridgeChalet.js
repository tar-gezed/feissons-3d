// House 93, below the track of the red gate: u to the east from the ridge, v to the north from its valley gable. Roof from the LiDAR and the orthophotograph,
// levels from the panoramas NcGh and xo8p (2024) and the drone views 0114 and 0118; the outline of the BD TOPO stands .8 m off and cut at a corner.
export const bridgeAt = (u, v) => [-200.9 + u, -73.4 - v];

const SLOPE = [[-13.4, 74.0], [-12.3, 73.9], [-11, 72.6], [-9.4, 72.0], [-6.5, 70.75], [-4.6, 69.6], [-2.6, 69.0], [-0.6, 68.1], [0.6, 67.35], [2.6, 66.55], [3.6, 66.2]];
/** Level of the bank at the distance `v` behind the valley gable: the survey digs a hole under the house, down to 59 m. */
function bank(v) {
  const s = Math.max(SLOPE[0][0], Math.min(3.6, -v)), k = Math.max(1, SLOPE.findIndex(([at], i) => i && s <= at)), [[a, p], [b, q]] = [SLOPE[k - 1], SLOPE[k]];
  return p + ((q - p) * (s - a)) / (b - a);
}
const place = (points) => points.map(([u, v]) => bridgeAt(u, v));
export const bridgeEdits = [
  { area: place([[-5.7, -3.2], [9.2, -3.2], [9.2, 12], [-5.7, 12]]), level: (x, z) => bank(-73.4 - z), feather: 1.1 },
  // Landing before the store at the east end, end of the footbridge on the track.
  { area: place([[5.4, -1.3], [8.9, -1.3], [8.9, 1.2], [5.4, 1.2]]), level: () => 69.28, feather: 2.4 },
  { area: place([[-5.2, 12.35], [2.6, 12.35], [2.6, 15.4], [-5.2, 15.4]]), level: () => 74.16, feather: 0.35 },
];
export const bridgePatches = [["bridgeChalet", [-208, -90, -190, -69.5], 0.25]];
