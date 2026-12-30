// Car park under 129, its stair and the lower terrace of house 7, traced on the PCRS orthophoto; levels read on the
// panoramas of October 2024 (8E_SH6, qFhOdK, cBqVvC). Shared by the terrain and by landmarks/carPark.js.

/** Foot of the stair, which arrives on a landing open to the car park, then its top: x, z along the road side and along the bank side, level. */
export const STAIR = { road: [[-45.35, 35.54], [-48.4, 36.45]], bank: [[-45.72, 34.48], [-48.85, 35.35]], foot: 50.2, top: 52.6 };

/** Low stone wall behind the parked cars: x, z, top. */
export const CAR_PARK_WALL = [[-43.6, 34.95, 51.15], [-39.5, 34.2, 50.9], [-35.8, 33.5, 50.65], [-31, 32.65, 50.25]];

/** Curb wall of the reserved bay beside the school, then the wall that closes it: x, z, top. */
export const BAY_WALL = [[-42.25, 10.35, 55.62], [-38.95, 16.1, 55.6], [-36.25, 14.65, 55.75]];

export const carParkEdits = [
  // Reserved bay beside the school, level up to its walls.
  { width: 3.4, feather: 0.4, points: [[-38.6, 9.8, 55.4], [-37.5, 13.2, 55.3]] },
  { width: 2.2, feather: 0.12, points: [[-40.9, 10.2, 55.4], [-38.5, 14.6, 55.3], [-37.0, 13.9, 55.3]] },
  // Bank at the foot of those walls, on their outer side: it starts under them, half a metre wide.
  { width: 0.5, feather: 0.02, points: [[-42.42, 10.45, 55.3], [-41.73, 11.65, 55.05], [-40.88, 13.14, 54.65], [-39.75, 15.1, 54.15], [-39.03, 16.37, 53.8], [-37.58, 15.59, 54.05], [-36.16, 14.83, 54.6]] },
  // Garden of 7 and landing of the stair, held by the walls.
  { width: 2.6, feather: 0.7, points: [[-57, 38.9, 52.9], [-54, 37.6, 52.9], [-51.2, 36.3, 52.75], [-49.4, 35.4, 52.6]] },
  // Lawn at the level of the low wall.
  { width: 0.9, feather: 1.1, points: [[-43.2, 33.6, 51.8], [-39.4, 33.1, 51.0], [-35.7, 32.4, 50.7], [-31, 31.6, 50.25]] },
  // Asphalt up to the walls.
  { width: 1.9, feather: 0.3, points: [[-60.2, 41.95, 51.6], [-55.45, 40.9, 51.05], [-51, 38.75, 50.6], [-48.1, 36.95, 50.4], [-43.8, 35.6, 50.1], [-39.4, 34.85, 49.8], [-35.7, 34.15, 49.6], [-30.8, 33.3, 49.3]] },
  // Landing at the foot of the stair, ground under its steps.
  { width: 1.75, feather: 0.1, points: [[-44.35, 34.9, 50.14], [-45.5, 35.22, 50.16], [-47.6, 35.83, 50.4]] },
  { width: 1.25, feather: 0.1, points: [[-44.25, 34.42, 50.14], [-44.9, 34.6, 50.15]] },
  // Its corner, up to the return of the wall.
  { width: 0.62, feather: 0.06, points: [[-43.86, 34.9, 50.13], [-43.66, 33.98, 50.14]] },
  // Way up beside the stair of house 7, at the level of its last step (C3051e): the LiDAR saw nothing under the two eaves.
  { width: 1.7, feather: 0.5, points: [[-54.55, 31.92, 53.78], [-55.2, 29.79, 54.0], [-56.1, 28.33, 54.35]] },
  // Landing at its top.
  { width: 1.16, feather: 0.08, points: [[-49.3, 36.05, 52.5], [-51, 36.6, 52.62]] },
];
