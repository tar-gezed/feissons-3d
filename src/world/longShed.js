// Plan of shed 63 along the lane of the old village, solved from five panoramas and the IGN LiDAR; u runs east along its doors, v south, down the slope.
import { mix, smooth } from "../core/utils.js";

export const longShedAt = (u, v) => [-17.1 + 0.9977 * u + 0.068 * v, 43.27 - 0.068 * u + 0.9977 * v];
/** Ground before the doors. */
export const shedForecourt = (u) => 48.06 - 0.022 * u;

const local = (x, z) => { const [a, b] = [x + 17.1, z - 43.27]; return [0.9977 * a - 0.068 * b, 0.068 * a + 0.9977 * b]; };

/** The verge runs level as far as the sills: the LiDAR lets it slide under the shed. */
export const longShedEdits = [
  { area: [[-0.35, -1.3], [10.5, -1.3], [10.5, 1], [-0.35, 1]].map(([u, v]) => longShedAt(u, v)), feather: 0.3, level: (x, z, present) => { const [u, v] = local(x, z); return mix(present, shedForecourt(u), smooth(-1.2, -0.3, v)); } },
];
