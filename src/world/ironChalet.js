// House at the end of the lane under the D89B, with wrought-iron balconies (landmarks/ironChalet.js): level yard, garage dug under the terrace, terrace
// level with the slope behind. Levels of the IGN LiDAR HD, which smooths the front of the garage into a bank.

/** Frame of the house: `u` along the front from the north eave, `v` from the front verge to the slope (roof of the IGN LiDAR). */
const [ALONG, ACROSS] = [0.352, 0.936];
export const ironAt = (u, v) => [171.91 + ALONG * u + ACROSS * v, 159.02 + ACROSS * u - ALONG * v];

/** Yard, terrace over the garage. */
export const YARD = 42.7, TERRACE = 45.5;

const area = (points) => points.map(([u, v]) => ironAt(u, v));
export const ironEdits = [
  { area: area([[-1, -1.4], [19.4, -1.4], [19.4, 0.5], [18.3, 2.4], [-1, 2.4]]), feather: 0.8, level: () => YARD },
  { area: area([[12.1, 2.6], [17.8, 2.6], [17.8, 10.8], [12.1, 10.8]]), feather: 0.15, level: () => TERRACE - 0.2 },
];
export const ironPatches = [["ironChalet", [167, 150, 191, 180], 0.2]];
