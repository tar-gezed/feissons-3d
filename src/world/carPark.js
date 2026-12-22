// Car park under 129, its stair and the lower terrace of house 7, traced on the PCRS orthophoto; levels read on the
// panoramas of October 2024 (8E_SH6, qFhOdK, cBqVvC). Shared by the terrain and by landmarks/carPark.js.

/** Foot of the stair, then its top: x, z along the road side and along the bank side, level. */
export const STAIR = { road: [[-44.05, 35.15], [-48.4, 36.45]], bank: [[-43.45, 33.85], [-48.85, 35.35]], foot: 50.2, top: 52.6 };

/** Low stone wall behind the parked cars: x, z, top. */
export const CAR_PARK_WALL = [[-43.6, 34.95, 51.15], [-39.5, 34.2, 50.9], [-35.8, 33.5, 50.65], [-31, 32.65, 50.25]];

export const carParkEdits = [
  // Garden of 7 and landing of the stair, held by the walls.
  { width: 2.6, feather: 0.7, points: [[-57, 38.9, 52.9], [-54, 37.6, 52.9], [-51.2, 36.3, 52.75], [-49.4, 35.4, 52.6]] },
  // Lawn at the level of the low wall.
  { width: 0.9, feather: 1.1, points: [[-43.2, 33.6, 51.8], [-39.4, 33.1, 51.0], [-35.7, 32.4, 50.7], [-31, 31.6, 50.25]] },
  // Asphalt up to the walls.
  { width: 1.9, feather: 0.3, points: [[-60.2, 41.95, 51.6], [-55.45, 40.9, 51.05], [-51, 38.75, 50.6], [-48.1, 36.95, 50.4], [-43.8, 35.6, 50.1], [-39.4, 34.85, 49.8], [-35.7, 34.15, 49.6], [-30.8, 33.3, 49.3]] },
  { width: 0.7, feather: 0.25, points: [[-43.8, 34.5, 50.1], [-48.2, 35.85, 50.6]] },
];
