// Barn 117 at the bend of the village street: its plan frame and the asphalt apron that runs up to the sill of its sliding doors (nDkDBQnF, pLE1HE),
// where the IGN LiDAR mixes the street with the bank under the barn. Drawn by buildings/landmarks/busBarn.js.
import { mix, smooth } from "../core/utils.js";

/** `u` along the front from its east corner, `v` out towards the street. */
export const busBarnAt = (u, v) => [-136.8 - 0.68 * u + 0.7333 * v, 240.6 - 0.7333 * u - 0.68 * v];
export const busBarnSill = -14.06;
const out = (x, z) => 0.7333 * (x + 136.8) - 0.68 * (z - 240.6);

export const busBarnEdits = [
  { area: [[-0.3, 0.45], [6.35, 0.45], [6.35, 4.6], [-0.3, 4.6]].map(([u, v]) => busBarnAt(u, v)), level: (x, z, present) => mix(busBarnSill - 0.06, present, smooth(1, 4.5, out(x, z))), feather: 0.4 },
];
export const busBarnPatches = [["busBarn", [-145, 233, -132, 243], 0.2]];
