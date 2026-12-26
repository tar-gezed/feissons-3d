// Plan and ground of house 169 on the village lane (BD TOPO 216583926) and of the rusty shed against it (216583925): u runs eastwards along the lane, v southwards.
// Four panoramas solved together on the roof of the IGN LiDAR put the front wall 1.65 m before the outline of the BD TOPO.
const [X, Z, C, D] = [-41.3, 49, 0.9752, 0.2212];
export const yellowLaneAt = (u, v) => [X + C * u + D * v, Z - D * u + C * v];
export const yellowLanePlan = (x, z) => [C * (x - X) - D * (z - Z), D * (x - X) + C * (z - Z)];

/** Flagged terrace before the front, and the court behind the house below the gate. */
export const TERRACE = 50.1;
export const COURT = 47.35;
/** Concrete before the garage of number 4, up to the fence. */
export const apron = (u) => TERRACE + 0.03 - 0.055 * Math.min(0, u + 0.8);
/** Fence on its low wall: from the gate to the garage. */
export const FENCE = [[-1.95, 0.72], [-7.85, 3.75]];
/** Place of the step in the edge of the terrace. */
export const STEP = [3.72, 5.14];

const area = (points) => points.map((p) => yellowLaneAt(...p));
export const yellowLaneEdits = [
  { area: area([[-9, -0.9], [0.4, -1.5], [0.4, 1.4], [-1.6, 1.4], [-2, 0.9], [-7.9, 3.95], [-9, 3.95]]), level: (x, z) => apron(yellowLanePlan(x, z)[0]), feather: 0.7 },
  { area: area([[-0.9, -2.78], [STEP[0] - 0.1, -2.78], [STEP[0] - 0.1, -2.42], [STEP[1] + 0.1, -2.42], [STEP[1] + 0.1, -2.78], [9.2, -2.78], [9.2, -0.9], [-0.9, -0.9]]), level: () => TERRACE - 0.05, feather: 0.05 },
  { area: area([[-0.4, 1.36], [-1.95, 1.36], [-1.95, 0.9], [-7.95, 3.98], [-7.4, 8.4], [-2.8, 9.4], [-0.4, 8.8]]), level: () => COURT, feather: 0.05 },
];

export const yellowLanePatches = [["yellowLane", [-50.2, 43.6, -31, 59.5], 0.2]];
