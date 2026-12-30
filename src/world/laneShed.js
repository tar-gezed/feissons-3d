// Plan of shed 27 at the foot of the old street of Le Villard, solved from six panoramas; u runs from its east wall to the west, negative, v from its north wall
// to the south. The walls are not quite square to each other.
import { mix, smooth } from "../core/utils.js";

export const laneShedAt = (u, v) => [-98.83 + 0.991 * u + 0.149 * v, 326.09 + 0.131 * u + 0.989 * v];
/** Sill of the great door on the street. */
export const LANE_SILL = -28.2;

const across = (x, z) => { const [a, b] = [x + 98.83, z - 326.09]; return (0.989 * a - 0.149 * b) / 0.9606; };

/** The asphalt climbs to the sill of the great door. */
export const laneShedEdits = [
  { area: [[-0.6, 4.75], [1.7, 4.75], [1.7, 8.75], [-0.6, 8.75]].map(([u, v]) => laneShedAt(u, v)), feather: 0.35, level: (x, z, present) => mix(LANE_SILL - 0.02, present, smooth(0.35, 1.6, across(x, z))) },
];
