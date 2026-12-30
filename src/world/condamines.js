// Yard of the house of the Rue des Condamines, 16 and 146: paved and nearly flat between the house and its plank fence
// (PCRS, wRDzMK, grlYUJ and 9zSi7Q, October 2024). The LiDAR, blind under the eaves, let it follow the bank.
export const TERRACE = 84.1;
/** Kerb of the plank fence, then of the sliding gate: [x, z, ground]. */
export const YARD_KERB = [[-123.86, -113.5, 80.72], [-119.45, -113.38, 81.02], [-115.15, -116.05, 81.5]];
export const GATE = [[-115.15, -116.05, 81.5], [-112.62, -117.42, 81.76]];
export const condaminesEdits = [
  { width: 3.1, feather: 0.35, points: [[-123, -117.2, 80.94], [-116.4, -117.2, 81.16]] },
];
export const condaminesPatches = [["roadsideCondamines", [-126, -122, -110, -112], 0.2]];
