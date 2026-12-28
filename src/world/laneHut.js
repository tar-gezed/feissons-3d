// Plan of hut 37 on its posts beside the lower lane of Le Villard, solved from four panoramas on the IGN LiDAR; p runs from its open gable on the lane over the
// slope, q along that gable from the northern corner.
import { mix, smooth } from "../core/utils.js";

export const laneHutAt = (p, q) => [-55.29 + 0.816 * p - 0.5535 * q, 303.32 + 0.578 * p + 0.833 * q];
/** Floor of the hut, and the sill where the lane meets it. */
export const HUT_FLOOR = -26.94;

const across = (x, z) => { const [a, b] = [x + 55.29, z - 303.32]; return 0.833 * a + 0.5535 * b; };

/** The asphalt climbs to the sill; the LiDAR lets it slide under the hut. */
export const laneHutEdits = [
  { area: [[-1.7, -0.5], [0.12, -0.3], [0.12, 6.5], [-1.7, 6.7]].map(([p, q]) => laneHutAt(p, q)), feather: 0.25, level: (x, z, present) => mix(present, HUT_FLOOR - 0.09, smooth(-1.6, -0.35, across(x, z))) },
];
