import { ground } from "../../world/grids.js";
import { color } from "../../core/utils.js";
import { ball, beam } from "../primitives.js";
import { rock } from "../stonework.js";

// Old wooden cross on the tongue of grass between the two tracks above the convent, and the boulder beside it: vVhsOcEL
// (October 2024), PCRS. Split grey wood, moss along the arms.
const AT = [-116.4, -156.0], WOOD = color(0xb3a48e).multiplyScalar(1.7), MOSS = 0x8a9b36;

export function addTrackCross() {
  const [x, z] = AT, y = ground(x, z), across = [0.968, -0.25];
  const at = (u, v, d) => [x + across[0] * u + 0.25 * d, y + v, z + across[1] * u + 0.968 * d];
  // Post in three lengths, a little bent and worn thinner towards its head.
  const post = [[0.05, -0.35], [0.02, 0.8], [-0.01, 1.6], [-0.06, 2.38]];
  for (let k = 1; k < post.length; k++) beam("timber", at(...post[k - 1], 0), at(...post[k], 0), 0.165 - 0.012 * k, WOOD);
  // One arm let into the front of the post.
  beam("timber", at(-0.76, 1.46, 0.06), at(0, 1.52, 0.065), 0.125, WOOD);
  beam("timber", at(-0.02, 1.52, 0.065), at(0.78, 1.58, 0.06), 0.135, WOOD);
  for (let k = 0; k < 22; k++) {
    const u = -0.72 + (1.46 * k) / 21, s = 0.018 + 0.016 * Math.abs(Math.sin(k * 5.3));
    if (k % 4 !== 1) ball("hedge", ...at(u, 1.52 + 0.077 * u + 0.062, 0.03 + 0.05 * Math.sin(k * 3.7)), s * 1.7, s, s * 1.3, k, MOSS);
  }
  for (let k = 0; k < 5; k++) ball("hedge", ...at(-0.06 + 0.05 * Math.sin(k * 2.4), 2.385, 0.05 * Math.cos(k * 2.4)), 0.035, 0.025, 0.035, k, MOSS);
  const [bx, bz] = [-115.0, -154.9];
  rock(bx, ground(bx, bz) + 0.12, bz, 0.5, 0.34, 0.38, 0.5, 0xbdb8aa, 0.43);
}
