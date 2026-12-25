// House 103 of bare blocks above the road, west of the village (landmarks/blockHouse.js). The survey let the bank run into the yard, against
// both garage doors: the yard is one level up to the walls (Savoie PCRS, Street View wsJpYg and 32Yj2K, October 2024).

/** Frame of the house: `u` along its road front from the north-west, `v` inwards (roofs of the IGN LiDAR). */
export const blockAt = (u, v) => [-155.2 + 0.6616 * u + 0.7498 * v, 170.2 + 0.7498 * u - 0.6616 * v];
/** Yard and top of the terrace over it. */
export const BLOCK_YARD = -6.15, TERRACE = -3.36;
/** Old wall under slates that holds the bank beside the yard: [x, z, top]. */
export const SLATE_WALL = [[-158.2, 162.9, -3.6], [-156.15, 163.93, -2.5], [-152.55, 165.72, -3.2]];

const area = (points) => points.map(([u, v]) => blockAt(u, v));
export const blockHouseEdits = [
  { area: area([[-4.4, -2.2], [13.9, -1.6], [13.9, 1.45], [1.45, 1.45], [1.45, 5.3], [-1.3, 4.9]]), feather: 0.5, level: () => BLOCK_YARD },
  { area: area([[12.7, 0.2], [13.75, 0.2], [13.75, 3.3], [12.7, 3.3]]), feather: 0.4, level: () => BLOCK_YARD - 0.05 },
  { area: [[-158.3, 163.25], [-156.2, 164.3], [-152.6, 166.1], [-153.2, 167.6], [-157.6, 165.7], [-159, 164.6]], feather: 0.3, level: () => BLOCK_YARD },
];
export const blockHousePatches = [["roadsideBlockHouse", [-160, 160, -144, 184], 0.25]];
