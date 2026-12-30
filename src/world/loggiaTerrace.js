// Chalet with a loggia above the D89B (landmarks/loggiaTerrace.js): level yard before its cellars, open passage under the terrace, retaining
// wall of the kitchen garden. The survey let the yard run up as a slope into the stone front (panoramas ukx_m7, Pus67R and UlsyIO, October 2024).

/** Frame of the chalet: `u` along the front from the north eave, `v` from the back to the yard (roof of the IGN LiDAR). */
const [ALONG, ACROSS] = [0.40674, 0.91355];
export const loggiaTerraceAt = (u, v) => [159.3 + ALONG * u - ACROSS * v, 165.3 + ACROSS * u + ALONG * v];

export const FRONT = 10.8, YARD = 36.2, SOUTH_END = 17.5;
/** Passage under the terrace: its north side and the back of the shelter. */
export const PASSAGE = [13.65, 15.9], SHELTER = 7.85;
/** Line of the wall that holds the garden, from the terrace round to the yard. */
export const GARDEN_WALL = [[17.62, 10.62], [20.4, 11.1], [20.1, 12.8]].map((p) => loggiaTerraceAt(...p));
const GARDEN = 37.65;

const area = (points) => points.map(([u, v]) => loggiaTerraceAt(u, v));
export const loggiaTerraceEdits = [
  // Below the boards of the terrace.
  { area: area([[11.8, 1.5], [17.3, 1.5], [17.3, 7.6], [11.8, 7.6]]), feather: 0.25, level: () => 38.72 },
  { area: area([[17.6, 8.6], [20.4, 8.6], [23, 11.2], [20.4, 12.6], [20.4, 11.1], [17.6, 10.6]]), feather: 0.9, level: () => GARDEN },
  { area: area([[3, 9.9], [13.25, 9.9], [13.25, 7.4], [17.32, 7.4], [17.32, 10.6], [20.4, 11.12], [20.1, 12.75], [17, 14], [3, 13]]), feather: 0.06, level: () => YARD },
];
export const loggiaTerracePatches = [["loggiaTerrace", [144, 168, 166, 190], 0.2]];
