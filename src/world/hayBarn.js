// Yard of the hay barn 9 and 136 on the Route du Couvent: a small lawn level with the floor of the open wing, held above
// the road by a low curved wall (panoramas inScsJ, 2SNm3K and pA-qMT of October 2024, Savoie PCRS). The LiDAR had let
// it run down into the road.
/** Front corners of the walls: west post of the wing, corner of the barn, east end of the barn. */
export const WING_WEST = [-43.6, 68.3], CORNER = [-37.95, 67.25], EAST = [-27.45, 64.53];
export const WING_FLOOR = 44.68;
/** [x, z, top], the lawn behind the line. */
export const YARD_WALL = [[-51.4, 66.8, 44.52], [-50.6, 67.6, 44.46], [-48.8, 69, 44.42], [-47.4, 69.65, 44.36], [-46, 70.2, 44.2], [-44, 71, 43.92]];

/** Wire fence on the edge of the bank, [x, z]. */
export const BANK_FENCE = [[-43.9, 71.25], [-41.6, 71.75], [-38, 72.55], [-33, 72.7], [-27, 72.9]];

export const hayBarnEdits = [
  { width: 2.6, feather: 0.9, points: [[-51, 65.3, 44.5], [-49.7, 66.3, 44.44], [-47.9, 67.6, 44.4], [-46.4, 68.2, 44.4], [-44.9, 69, 44.1]] },
  { width: 1, feather: 0.5, points: [[-46.1, 69.35, 44.12], [-44.4, 70.05, 43.85]] },
  { width: 5.4, feather: 0.4, points: [[-44.3, 65.8, WING_FLOOR - 0.06], [-38.8, 64.3, WING_FLOOR - 0.06]] },
  // Foot of the walls.
  { width: 1.2, feather: 0.4, points: [[-43.5, 68.72, 43.55], [-41, 68.25, 43.2], [-37.9, 67.68, 42.75], [-33, 66.4, 42.5], [-27.3, 65, 42.6]] },
  { width: 1.2, feather: 0.4, points: [[-51.7, 67.1, 44.25], [-50.85, 67.95, 43.9], [-49, 69.4, 43.5], [-47.55, 70.02, 43.22], [-46.15, 70.58, 43], [-43.9, 71.45, 42.78]] },
];
export const hayBarnPatches = [["roadsideHayBarn", [-54, 60, -34, 74], 0.2]];
