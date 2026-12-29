// House 34: floor of the passage under the terrace, dug into the slope, open to the front; the ground outside stays as surveyed.
import { clamp, mix, smooth } from "../core/utils.js";

const C = 0.854, D = 0.5202;
/** Plan of the house: u along its front from the western corner, v into the slope. */
export const drivewayAt = (u, v) => [38.7 + C * u + D * v, 51.41 + D * u - C * v];
export const PASSAGE = { floor: 45.18, west: 10.78, east: 13.86, back: 5.66 };

const { floor, west, east, back } = PASSAGE;
/** The floor runs out level to the drive on the left, under the grass of the bank on the right. */
function level(x, z, present) {
  const [dx, dz] = [x - 38.7, z - 51.41], u = C * dx + D * dz, v = D * dx - C * dz, right = smooth(12.3, 13.7, u), edge = mix(-0.25, 0.75, right);
  return mix(present, floor, smooth(0, 1, clamp((v - edge + 1.1) / 1.1)));
}
export const drivewayHouseEdits = [{ area: [[west - 0.12, -1.35], [east, -1.35], [east, back + 0.35], [west - 0.12, back + 0.35]].map((p) => drivewayAt(...p)), feather: 0.07, level }];
export const drivewayHousePatches = [["drivewayHouse34", [44, 48, 58, 62], 0.2]];
