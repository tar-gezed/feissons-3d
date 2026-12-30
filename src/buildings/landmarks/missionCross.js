// Mission cross at the crossing of the farm track and the D89, with the name of the village before it. Photographs of Christmas 2026 for the wood, the
// PCRS for their places, Street View of October 2024 from (92.3, 202.7) for the board; the builders' cabins that stood behind them have gone.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { beam, profile, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";

const GREY = color(0x9a9282).multiplyScalar(1.75), GREEN = 0x2f4a3c;

export function addMissionCross() {
  // The arms run along the road; the word is cut on the side of the crossing.
  const [x, z] = [108.06, 211.25], foot = ground(x, z), arms = segment([x - 0.27, z - 0.675], [x + 0.27, z + 0.675], -1), middle = arms.len / 2, level = foot + 2.38;
  beam("timber", [x, foot - 0.25, z], [x, foot + 3.05, z], 0.17, worn(GREY, 1, 0.1), false, 0.15);
  profile(x, foot + 3.05, z, [[0.075, 0], [0.066, 0.05], [0, 0.16]], 0, "timber", worn(GREY, 2, 0.1), 4);
  for (const [a, b, k] of [[0, middle - 0.09, 3], [middle + 0.09, arms.len, 4]]) beam("timber", arms.at(a, level, 0.03), arms.at(b, level, 0.03), 0.13, worn(GREY, k, 0.16), false, 0.17);
  beam("timber", arms.at(middle - 0.091, level, 0.045), arms.at(middle + 0.091, level, 0.045), 0.1, worn(GREY, 5, 0.1), false, 0.168);
  signBoard("mission", arms, middle, level + 0.01, 0.099, { scale: 1.25 });

  const board = segment([102.7, 208.12], [103.4, 207.48], 1), low = Math.min(...[0.09, 0.86].map((u) => { const [px, , pz] = board.at(u, 0, 0); return ground(px, pz); })), y = low + 1.35;
  signBoard("chefLieu", board, board.len / 2, y, 0.045, { rear: 0x6a5a48 });
  for (const u of [0.09, 0.86]) { const [px, , pz] = board.at(u, 0, 0); beam("paint", [px, ground(px, pz) - 0.2, pz], [px, y + 0.27, pz], 0.06, GREEN, false, 0.04); }
}
