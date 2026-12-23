/**
 * Chalet 55 under the D89B: three blocks stepping down the slope. Local frame from the LiDAR ridges, u to the east
 * across the gables, v down to the valley; levels of its forecourt and garden from the panoramas (October 2024).
 */
export const onChalet = (u, v) => [-17.8 + 0.97 * u + 0.2425 * v, 175.6 - 0.2425 * u + 0.97 * v];

export const FORECOURT = 13.42;
/** Edge of the forecourt over the garden: along the lawn, then back to the house. */
export const FORECOURT_EDGE = [[7.45, -2.1], [7.15, 2.1], [3.9, 3.3]];
export const PATIO = 11.65;

const line = (points) => points.map(([u, v, h]) => [...onChalet(u, v), h]);

export const stepChaletEdits = [
  { width: 1.3, feather: 0.45, points: line([[-5.6, 0.9, FORECOURT], [4, 0.9, FORECOURT]]) },
  { width: 2.2, feather: 0.35, points: line([[5.6, -1.6, 13.5], [5.5, 0.6, FORECOURT], [5.1, 1.1, FORECOURT]]) },
  // Lawn, garden and porch at the foot of the retaining wall.
  { width: 1.1, feather: 0.2, points: line([[8, -2.2, 13.4], [7.75, -1, 12.3], [7.65, 0.4, 11.35], [7.6, 1.6, 10.8], [7.4, 2.9, 10.65], [5.7, 3.55, 10.7], [4.3, 4.1, 10.72]]) },
  { width: 3.9, feather: 1, points: line([[5.7, 5.3, 10.7], [5.7, 7, 10.5], [5.7, 9, 10.1], [5.7, 11.5, 9.4]]) },
  // Below the patio, which has its own slab.
  { width: 2.4, feather: 0.2, points: line([[-7.95, 0.9, 11.35], [-7.9, 4.4, 11.2]]) },
  { width: 1.6, feather: 0.4, points: line([[-5.4, 3.2, 11.35], [-5.4, 4, 11.35]]) },
];
