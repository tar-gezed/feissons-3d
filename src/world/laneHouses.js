// Houses 49 and 18, one row along the lane of Le Couvent: three roofs stepping up the slope (49), then a broad gable (18) as
// far as the upper road. IGN LiDAR HD for the roofs and the yard, Savoie PCRS for the paving, the roof windows and the walls of
// the yard; panoramas KVqp8K, LazO7P, MMMds5, yUX9ug, zhV1Ej, vZoXp2, e720PZ, 6iLYAr, 38nlbr and vhLdBV (October 2024) solved
// on the corners of the roofs. The scaffolding of 2024 is left out: the lane front of 49 is drawn finished.

/** Plan of 49: u from the lane towards the east, v downhill, towards the south, from the front edge of the roof. */
export const rowAt = (u, v) => [-88.85 + 0.974 * u + 0.228 * v, -8.95 - 0.228 * u + 0.974 * v];
/** Plan of 18: u towards the east from the ridge, v downhill. */
export const gableAt = (u, v) => [-91.29 + 0.9504 * u + 0.311 * v, -36 - 0.311 * u + 0.9504 * v];

/** 49: terrace, foot of the stair to its upper door. */
export const DECK = 64.55, LANDING = 66.72;
/** 18: gallery, little court behind its low wall, floor of the vault, road side. */
export const GALLERY = 69.0, COURT = 69.85, VAULT = 65.93, ROAD = 69.95;
/** Low wall under the fence of 49, along the lane then in front of the terrace. */
export const YARD_WALL = [[-87.85, -9.35], [-86.95, -6.3], [-83.3, -7.2]];
/** Border of the garden south of the yard. */
export const BORDER = [[-81.3, -0.9], [-79, -1.5], [-76.9, -2], [-75.5, -1.6], [-74.6, -0.6], [-74.1, -0.1]];

const row = (...points) => points.map((p) => rowAt(...p)), gable = (...points) => points.map((p) => gableAt(...p));

export const laneHouseEdits = [
  // 49: ground under the terrace, level with the yard, behind its low wall.
  { area: [[-87.3, -9.3], [-86.75, -6.7], [-83.4, -7.5], [-84.0, -10.3]], level: () => 61.95, feather: 0.3 },
  // 18, lane side: vault and its forecourt dug under the gallery, ramp to the lane.
  { area: gable([-5.95, -1.55], [-5.95, 4.85], [-0.7, 4.85], [-0.7, -1.55]), level: () => VAULT - 0.03, feather: 0.12 },
  { width: 1.6, feather: 1.1, points: [[...gableAt(-6.5, 3.2), 66.1], [...gableAt(-6.6, 4.7), 65.95]] },
  // Little court behind the low wall, bank under the gallery.
  { area: gable([-5.75, -9.0], [-5.5, -5.95], [-4.0, -5.95], [-4.0, -9.0]), level: () => COURT - 0.03, feather: 0.1 },
  // Concrete along the north wall, level with the road.
  { area: gable([-5.9, -11.6], [6.4, -11.6], [6.4, -9.1], [-5.9, -9.1]), level: () => ROAD, feather: 0.45 },
  // The survey has no ground under the roofs: the terrace of 49 behind the house stands on its own walls.
  // The meadow behind the garage stops at its wall: nothing of it over the turf terrace.
  { area: row([10.4, -20.6], [10.4, -17.2], [16.4, -17.2], [16.4, -20.6]), level: () => 66.4, feather: 0.3 },
  { area: row([9.5, -16.6], [9.5, -11.2], [12.6, -11.2], [12.6, -16.6]), level: () => 64.4, feather: 0.3 },
];
export const laneHousePatches = [["laneHouses", [-102, -46, -72, 0], 0.25]];
