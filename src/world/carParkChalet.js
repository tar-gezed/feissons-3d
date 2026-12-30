// Chalet 31, in the meadow below the car park of the church. Plan from the PCRS orthophoto, which shows its whole roof, and from the panoramas
// 8mpWlK and BGK_W6 (October 2024), solved on the corners of that roof. `u` runs along the front of the drive from west to east, `v` uphill.
import { mix } from "../core/utils.js";

const C = 0.9096, S = 0.4155;
/** Plan of the scene from the frame of the chalet, whose origin is the north-west corner of the roof. */
export const carParkChaletAt = (u, v) => [194 + C * u + S * v, 120.1 - S * u + C * v];
/** Step of the entrance, on the drive. */
export const ENTRANCE = 51.02;
/** Level of the yard along the front, from the garage to the last window. */
export const yardAt = (v) => mix(50.12, 50.78, Math.max(0, Math.min(1, (v - 5) / 7)));
const area = (points) => points.map(([u, v]) => carParkChaletAt(u, v));
export const carParkChaletPatches = [["carParkChalet", [194, 113, 215, 140], 0.2]];
export const carParkChaletEdits = [
  // The drive is level before the entrance; the LiDAR lets the meadow run down against the wall.
  { area: area([[1.9, -0.75], [4.7, -0.75], [4.7, 1.0], [1.9, 1.0]]), level: () => ENTRANCE - 0.06, feather: 0.9 },
  // Yard along the front, then the floors dug in the slope.
  { area: area([[-0.6, 1.2], [2.8, 1.2], [2.8, 15.6], [-0.6, 15.6]]), level: (x, z) => yardAt(S * (x - 194) + C * (z - 120.1)), feather: 0.7 },
  { area: area([[2.75, 1.3], [9.9, 1.3], [9.9, 14.55], [2.75, 14.55]]), level: () => 50, feather: 0.25 },
];
