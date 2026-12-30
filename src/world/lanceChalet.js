// Chalet above the bend of the D89B (landmarks/lanceChalet.js): even yard before its garages, terrace held by a stone wall on the valley
// side, stair between them. The survey let the meadow run down against the house there (panoramas NzDP1L, Kj05x7 and rOtLvX of October 2024).

/** Frame of the chalet: `u` along the front from the north eave, `v` from the back to the drive (roof of the IGN LiDAR). */
const [ALONG, ACROSS] = [0.40674, 0.91355];
export const lanceChaletAt = (u, v) => [154.9 + ALONG * u - ACROSS * v, 199.9 + ACROSS * u + ALONG * v];
const depth = (x, z) => ALONG * (z - 199.9) - ACROSS * (x - 154.9), across = (x, z) => ALONG * (x - 154.9) + ACROSS * (z - 199.9);

export const FRONT = 9.56, YARD = 32.65, TERRACE = 35.2, LANDING = 34.35;
/** Axis of the wall that holds the terrace, up to the head of the stair. */
export const HOLD = 9.72, STAIR_SIDE = 14.55;

const area = (points) => points.map(([u, v]) => lanceChaletAt(u, v));
/** Meadow beside the stair, falling from the terrace to the drive. */
const bank = (v) => Math.max(YARD, TERRACE - 0.5 * Math.max(0, v - 8.4));
export const lanceChaletEdits = [
  { area: area([[0.6, 9.47], [1.3, 9.47], [1.3, 8.6], [11.8, 8.6], [12.2, 9.47], [12.2, 13], [0.6, 13]]), feather: 0.06, level: () => YARD },
  { area: area([[12, 9.76], [16.6, 9.76], [16.6, 12.8], [12, 12.8]]), feather: 0.7, level: (x, z) => YARD + Math.max(0, Math.min(1, (across(x, z) - 12.8) / 3)) * (bank(depth(x, z)) - YARD) },
  { area: area([[14.6, 8.4], [18, 8.4], [18, 12], [15.8, 12], [15.8, 9.9], [14.6, 9.9]]), feather: 0.6, level: (x, z) => bank(depth(x, z)) },
  { area: area([[14.6, 8.5], [15.72, 8.5], [15.72, 10.8], [14.6, 10.8]]), feather: 0.05, level: (x, z) => bank(depth(x, z)) - 0.4 },
  { area: area([[11.95, 1], [17, 1], [17, 8.42], [STAIR_SIDE, 8.42], [STAIR_SIDE, HOLD], [12.3, HOLD], [12.3, 9.2], [11.95, 8.6]]), feather: 0.05, level: () => TERRACE },
];
/** Niche of the hydrant at the bend, dug into the bank (landmarks/meadowShed.js). */
export const NICHE = [152.75, 237.45], NICHE_FLOOR = 30.2;
{
  const [c, s] = [Math.cos(0.86), Math.sin(0.86)], at = (u, v) => [NICHE[0] + c * u - s * v, NICHE[1] + s * u + c * v];
  lanceChaletEdits.push({ area: [at(-0.68, -0.48), at(0.68, -0.48), at(0.68, 0.75), at(-0.68, 0.75)], feather: 0.05, level: () => NICHE_FLOOR - 0.06 });
}
export const lanceChaletPatches = [["lanceChalet", [142, 204, 162, 222], 0.2], ["hydrantNiche", [150, 234, 156, 240], 0.15]];
