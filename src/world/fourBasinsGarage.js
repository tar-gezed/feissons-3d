// Plan and ground of the garage of the route des Quatre Bassins (BD TOPO 216583936, n° 141): u runs along its front to the east, v towards the road, from
// the west corner of the front. Panoramas AyVlo4kY, WUeMuJDJ and vAi1NJyB solved together, set on the roof of the PCRS and of the IGN LiDAR.
import { mix, smooth } from "../core/utils.js";

const [X, Z, C, D] = [128.53, 3.61, 0.949, 0.316];
export const fourBasinsAt = (u, v) => [X + C * u - D * v, Z + D * u + C * v];
const planOf = (x, z) => [C * (x - X) + D * (z - Z), C * (z - Z) - D * (x - X)];

/** Sill of the doors; the meadow that climbs along the east wall; the garden held on the west. */
export const FLOOR = 63.52;
const meadow = (v) => 63.8 - 0.24 * v, garden = (v) => 64.95 - 0.16 * v;

/** Rubble wall that holds the garden above the lane: the gate post, the corner at the road, then along the lane to the garage. */
export const GARDEN_WALL = [[117.1, -3.5], [116.85, -1.95], [117.35, -0.4], [118.2, 0.75], [119.75, 1.68], [122.69, 2.4], [124.75, 3.07], [126.9, 3.66]];
/** Rendered cheek between that wall and the doors. */
export const CHEEK = [[126.8, 3.64], fourBasinsAt(-0.1, 0.02)];

const part = (points, feather, level) => ({ area: points.map((p) => fourBasinsAt(...p)), feather, level: (x, z, height) => level(...planOf(x, z), height) });
export const fourBasinsEdits = [
  // The survey took the low roof for the ground: garden and meadow beside it, bare earth under it, gravel before the doors.
  part([[-1.7, -6.2], [0.1, -6.2], [0.1, 0.1], [-1.7, 0.1]], 0.05, (u, v, height) => mix(Math.min(height, garden(v)), height, Math.max(smooth(-1, -1.7, u), smooth(-5.6, -6.2, v)))),
  part([[3.95, -6.2], [5.5, -6.2], [5.5, 0.5], [3.95, 0.5]], 0.05, (u, v, height) => mix(Math.min(height, meadow(v)), height, Math.max(smooth(4.9, 5.5, u), smooth(-5.7, -6.2, v)))),
  part([[-0.05, -5.55], [3.95, -5.55], [3.95, 0.05], [-0.05, 0.05]], 0.04, () => FLOOR - 0.12),
  part([[-1.75, 0.55], [-0.1, 0], [4.05, 0], [5.3, 0], [5.3, 2.2], [-1.75, 2.2]], 0.05, (u, v, height) => mix(Math.min(height, FLOOR - 0.04 - 0.12 * v), height, Math.max(smooth(4.1, 5.3, u), smooth(1.2, 2.2, v)))),
];
export const fourBasinsPatches = [["fourBasins", [125, -4, 136, 9], 0.2]];
