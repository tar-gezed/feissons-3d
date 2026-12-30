// Ground of the last farm of the village, 2 and 119 below the willow: porch and planter over the road, flagstones along
// the front, terrace of the workshop. Panoramas hHiPD7, e5RyDr and acqEMY (October 2024) solved together, Savoie PCRS.
export const PORCH_FLOOR = 75.3, VERANDA_FLOOR = 75.05, WORKSHOP_FLOOR = 77.35;
/** Rubble edge of the planter above the road: [x, z, top]. */
export const PLANTER_WALL = [[255.6, 10.05, 74.68], [258, 10, 74.8], [260.2, 9.8, 74.95], [261.5, 9.35, 75]];

export const farmEndEdits = [
  // Drive before and behind the red gate, below the bank (i7LLT1).
  { width: 2.6, feather: 0.7, points: [[243.0, 12.8, 71.0], [245.35, 10.6, 71.32]] },
  // Landing at the foot of the porch steps and its way to the road.
  { width: 1.4, feather: 0.5, points: [[253, 8.9, 74.15], [253.6, 10.4, 73.6]] },
  { width: 1.3, feather: 0.25, points: [[255.7, 9.35, 74.55], [258, 9.3, 74.65], [260, 9.1, 74.8], [261.2, 8.8, 74.85]] },
  { width: 1.8, feather: 0.35, points: [[261.6, 8.2, 74.93], [263.6, 8.2, VERANDA_FLOOR - 0.04], [265.6, 8.1, 75.42], [267.4, 8, 75.8], [268.6, 7.9, 76.05]] },
  // The road keeps its slope in front of the planter wall.
  { width: 0.8, feather: 0.4, points: [[255.4, 10.65, 73.75], [258, 10.6, 74.1], [260.5, 10.4, 74.45]] },
  { width: 2.3, feather: 0.15, points: [[269.3, 5.85, WORKSHOP_FLOOR - 0.04], [276.6, 5.7, WORKSHOP_FLOOR - 0.04]] },
  { width: 3.9, feather: 0.15, points: [[275.35, 0.5, WORKSHOP_FLOOR - 0.04], [275.35, 5.4, WORKSHOP_FLOOR - 0.04]] },
  { width: 1, feather: 0.4, points: [[269.6, 7.7, 76.35], [272, 7.75, 76.7], [274.4, 7.7, 77.05], [277.6, 7.6, 77.25]] },
];
export const farmEndPatches = [["roadsideFarmEnd", [250, -2, 280, 13], 0.2]];
