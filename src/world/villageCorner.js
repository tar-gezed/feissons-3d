// House 40 at Le Villard (no. 476): its terrace is level with the road that passes in front of the gate. The LiDAR has no
// ground under the house and lets the road fall away against its corner (panoramas DcE6HI and Wg7TZo, October 2024).

/** Slab of the terrace, in the loggia. */
export const TERRACE = -15.07;

export const villageCornerEdits = [
  { width: 0.9, feather: 0.7, points: [[-92.2, 274.35, -15.07], [-90.9, 274.15, -15.12], [-89.4, 274.0, -15.22]] },
  { width: 0.9, feather: 1.1, points: [[-89.3, 274.1, -15.24], [-87.7, 274.2, -15.4], [-86.2, 274.2, -15.5]] },
];
export const villageCornerPatches = [["villageCorner476", [-100, 272, -86, 286], 0.25]];
