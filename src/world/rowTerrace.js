// Garden side of house 41 at Le Villard: terrace, concrete yard in front of it, wedge of garden behind its little wall. Savoie PCRS for the plan, IGN LiDAR
// for the levels, panorama WP0wsJ (October 2024) turned by 0.8 degrees on the corners of the roofs, which gives the openings and the rails to 5 cm.

/** Wall of the middle house and of the lower bay beside it; its corner where the roof steps down, at 6.95 m. */
export const GARDEN_WALL = [[-86.62, 290.21], [-84.06, 300.3]];
/** Corners of the footprint on that side: the survey left out the middle house and closed its place with a front of its own. */
export const GARDEN_CORNERS = [
  [6, [-85.38, 290]], [7, GARDEN_WALL[0]], [8, [-84.857, 297.01]], [9, GARDEN_WALL[1]], ...[10, 11, 12, 13, 14, 15].map((i) => [i, [-82.25, 299.87]]),
];
/** Floor of the terrace, edge of its slab from the corner of the north house to the barn. */
export const TERRACE = -18.58, TERRACE_EDGE = [[-83.66, 290.15], [-81.15, 298.75], [-82.12, 299.8]];
/** Low concrete wall of the garden wedge, its higher ground on the north side. */
export const WEDGE_WALL = [[-80.4, 298.7], [-77.85, 297.62]];
/** Picket fence between the lawn and the yard. */
export const PICKETS = [[-82.75, 289.3], [-80.6, 292.1], [-78.4, 295.2], [-76.3, 297.95], [-75.65, 299.1]];

const yard = (x, z) => -19.38 - 0.15 * Math.min(6, Math.max(0, z - 290.4));
export const rowTerraceEdits = [
  { area: [[-84.6, 289.4], [-82.7, 289.2], [-80.3, 292.4], [-80.1, 293.8], [-80.8, 294.4], [-80.8, 297], [-81.75, 298.8], [-84.25, 290.3]], feather: 0.3, level: yard },
  { area: [[-80.7, 294.6], [-80, 294], [-77.9, 297.5], [-80.35, 298.55], [-80.95, 298.3], [-80.8, 297]], feather: 0.25, level: (x, z) => -19.95 - 0.05 * (z - 294) },
  { width: 0.5, feather: 0.4, points: [[-80.7, 299.1, -20.75], [-77.9, 297.95, -20.6]] },
  // Under the slab.
  { area: [[-87, 290.3], [-84.75, 290.4], [-82.3, 298.6], [-82.7, 299.7], [-84.3, 300.3]], feather: 0.12, level: () => TERRACE - 0.4 },
];
export const rowTerracePatches = [["rowTerrace", [-87.5, 287.5, -76, 304.5], 0.2]];
