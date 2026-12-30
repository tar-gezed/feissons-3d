// Row of houses 68, 69 and 24, « Montée de la Salette »: old house on the road with its annexe and terrace, cream house, white
// house, pink block and porch « Tche Tonin », lean-to shed; white house on the garden side. IGN LiDAR HD for the roofs, Savoie PCRS
// for their edges; panoramas Fz-Tvx, DYYMb4, avnBmJ, oBJWwz, 409ewN, -c2rDM, e720PZ and 38nlbr (October 2024) solved together
// on the eaves and the terrace of the LiDAR; Oty_Qs and ESHjD5 for the north gable. Corner house, terrace and
// garden fronts: thirteen photographs of December 2026 solved together with the roofs of the LiDAR, 1 to 4 pixels.

/** Plan of the lane side: u towards the east from the line of the lane, t uphill, towards the north. */
export const laneAt = (u, t) => [-103.47 + 0.9898 * u - 0.1425 * t, -53.95 - 0.1425 * u - 0.9898 * t];
export const laneOf = (x, z) => [0.9898 * (x + 103.47) - 0.1425 * (z + 53.95), -0.1425 * (x + 103.47) - 0.9898 * (z + 53.95)];

/** Outer face of the walls on the lane. */
export const LANE = 0.15;
/** Ends of the houses along the lane: old house, cream, white, pink block, porch. */
export const ENDS = { south: -0.981, cream: 7.5, white: 16.56, pink: 22, porch: 24.9, north: 32.75 };
/** Landings of the cream stair, slab in front of the door of 24. */
export const LANDINGS = [74.08, 74.65], SLAB = 76.03;
/** Porch: paving at the doors, raised floor on its plinth, foot of the cellar door (409ewN, g8488f and -c2rDM solved together). */
export const COURT = 77.58, DECK = 78.1, RECESS = 76.08, BACK = 2.75;
/** Walls of the raised floor: back of the recess, its corner on the lane. */
export const PLINTH = [[2.3], [0.15, 28.95]];
/** Paving, level along the back wall, falling towards the lane: it ends at `TOE` on a low wall, and at `COURT_END` on the recess of the cellar. */
export const TOE = -0.2, COURT_END = 27.35, apron = (u) => (u > 2.4 ? COURT : COURT - 0.3 * (2.4 - u));
/** South edge of the paving, slanting from the corner of the pink block to the low wall. */
export const courtSouth = (u) => ENDS.porch + Math.max(0, LANE - u) * 1.85;
/** Slab before the vaulted passage: from the lane up to the floor of the passage, `PASSAGE`. */
export const PASSAGE = 75.28, MOUTH = [[LANE, 21.98], [LANE, 24.3], [-0.98, 22.35], [-0.98, 21.98]], mouthLevel = (u, t) => PASSAGE - 0.17 * (LANE - u) + 0.05 * (t - 23.2);

/** Porch 47 across the lane: u towards the east from its low wall, t towards the north from the road; level of its floor. */
export const porchAt = (u, t) => [-109.6 + 0.9986 * u - 0.0535 * t, -52.4 - 0.0535 * u - 0.9986 * t], PORCH_FLOOR = 71.0;

const lane = (...points) => points.map((p) => laneAt(...p));

export const saletteRowEdits = [
  // Under the paving, the raised floor and the recess of the cellar door; paving behind the north gable.
  { area: lane([0.55, 25.2], [BACK, 25.2], [BACK, 27.15], [0.25, 27.15], [0.25, 26.2]), level: (x, z) => apron(laneOf(x, z)[0]) - 0.2, feather: 0.1 },
  { area: lane([-0.35, 27.45], [2.2, 27.45], [2.2, 28.85], [-0.35, 28.85]), level: () => RECESS, feather: 0.12 },
  { area: lane([0.3, 29.1], [BACK, 29.1], [BACK, 32.6], [0.3, 32.6]), level: () => 76.6, feather: 0.1 },
  { area: lane([0.9, 32.95], [6, 32.95], [6, 34.4], [0.9, 34.4]), level: () => 77.95, feather: 0.4 },
  // Vaulted passage of the pink block, old doorways of the house on the road.
  { area: lane([-0.1, 22.3], [2.3, 22.3], [2.3, 24.25], [-0.1, 24.25]), level: () => PASSAGE - 0.12, feather: 0.1 },
  { area: lane(...MOUTH), level: (x, z) => mouthLevel(...laneOf(x, z)) - 0.1, feather: 0.12 },
  { area: lane([-0.5, 0.05], [0.55, 0.05], [0.55, 1.72], [-0.5, 1.72]), level: () => 70.62, feather: 0.15 },
  { area: lane([-0.3, 4.1], [0.6, 4.1], [0.6, 5.3], [-0.3, 5.3]), level: () => 71.6, feather: 0.15 },
  { area: lane([-0.1, 2.35], [1.4, 2.35], [1.4, 3.65], [-0.1, 3.65]), level: () => 71.3, feather: 0.1 },
  { area: lane([-0.3, 8.1], [0.5, 8.1], [0.5, 9.2], [-0.3, 9.2]), level: () => 72.25, feather: 0.15 },
  // Concrete floor of the porch, level behind its low wall.
  { area: [[-0.17, 0.17], [-0.17, 5.5], [-3.6, 5.5], [-5.2, 0.17]].map((p) => porchAt(...p)), level: () => PORCH_FLOOR, feather: 0.02 },
];
export const saletteRowPatches = [["saletteRow", [-116, -88, -98, -50], 0.25]];
