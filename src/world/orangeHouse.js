// House 154 between the Route du Couvent and the orchard behind the town hall, with its white-picketed garden. Plan: u from the west
// to the east, v towards the village, solved on the LiDAR roof with LqfyHs, oIJib9 and lVZCnm (October 2024).
export const orangeAt = (u, v) => [-33.9 + 0.99823 * u + 0.0595 * v, -38.9 - 0.0595 * u + 0.99823 * v];
/** Level of the yard along the south front. */
export const YARD = 65.35;

/** Garden fence on the Savoie PCRS: white pickets, then the thin netting of the east side. */
export const PICKETS = [[-18.4, -35.85], [-21.95, -35.2], [-22.25, -33.4], [-21.65, -25.5], [-14, -26.1], [-13.85, -23.95], [-10.6, -24.1]];
export const NETTING = [[-18.4, -35.85], [-14, -35.7], [-10, -35.1], [-8.4, -34.8], [-6.7, -33.7], [-5.9, -32.6], [-5.65, -31], [-5.6, -28.6], [-7.9, -28.65], [-8.4, -24.4], [-10.6, -24.1]];

/** Bank from the yard down to the orchard: the LiDAR ground ran straight from the wall to the grass, the photograph shows a flat yard and its edge. */
const bank = (z) => {
  const steps = [[-40, YARD], [-37.7, YARD - 0.05], [-36.4, 64.65], [-34.9, 63.35], [-33.2, 62.5]];
  for (let k = 1; k < steps.length; k++) if (z < steps[k][0]) { const [a, b] = [steps[k - 1], steps[k]], t = Math.max(0, (z - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * t; }
  return steps.at(-1)[1];
};
export const orangeHouseEdits = [
  { area: [[-35.5, -39.6], [-18.6, -40.4], [-18.2, -36.2], [-18.6, -34.2], [-35.5, -33.8]], level: (x, z) => bank(z) - 0.32 * Math.max(0, -30.5 - x), feather: 1.8 },
];
export const orangeHousePatches = [["orangeHouse", [-36, -48, -4, -23], 0.25]];
