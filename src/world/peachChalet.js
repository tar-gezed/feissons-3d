// Ground of the peach-coloured house 71 below the bend of the D89B: level yard before the garage and the carport, floor dug under the terrace,
// threshold of the cellar door. From photographs of December 2026 and the Savoie PCRS.
/** Frame of the house: u along the south front towards the east, v down to the valley. */
export const peachAt = (u, v) => [162.7 + 0.923 * u - 0.386 * v, 42.8 + 0.386 * u + 0.923 * v];

/** Levels: yard on the road side, floor of the terrace, foot of the cellar door. */
export const YARD = 62.76, TERRACE = 62.75, CELLAR = 58.4;

const area = (points) => points.map(([u, v]) => peachAt(u, v));
export const peachChaletPatches = [["peachChalet", [154, 29, 184, 58], 0.2]];
export const peachChaletEdits = [
  { area: area([[-0.5, -12.6], [9.3, -12.6], [12.6, -10.6], [13.6, -8.6], [13.2, -7.2], [0.6, -7.2], [-0.5, -8]]), feather: 0.8, level: () => YARD - 0.03 },
  // Landing at the gate of the terrace.
  { area: area([[12.9, -8.9], [15.2, -8.7], [15.2, -6.8], [12.9, -6.8]]), feather: 0.6, level: () => TERRACE - 0.17 },
  // Under the terrace and the floors.
  { area: area([[0.8, -7.8], [13, -7.8], [13, -0.7], [0.8, -0.7]]), feather: 0.35, level: () => 58.2 },
  // Small terrace of the garden, on a mound of the lawn.
  { area: area([[14.35, -7.5], [17.15, -7.5], [17.15, -4.6], [14.35, -4.6]]), feather: 1.7, level: () => 62.4 },
  // Before the low door of the cellar.
  { area: area([[7.9, -0.8], [9.7, -0.8], [9.6, 1.1], [8, 1.1]]), feather: 0.55, level: () => CELLAR - 0.02 },
];
