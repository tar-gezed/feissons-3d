// Thuja or juniper left to grow, drawn in the batch "hedge": foliage/leafCover.js covers it with sprays.
import { color, seedRandom } from "../core/utils.js";
import { ground } from "../world/grids.js";
import { getBuildingContext } from "./context.js";

/** Thuja left to grow freely: one skin of sprays, fuller at a third of its height. `tip`: 0 for a round head, 1 for a pointed one; `wild`: how far the sprays stand out of it. */
export function thuja([cx, cz], high, wide, { tones = [0x445820, 0x41551e, 0x475b21, 0x43571f], seed = 10523, tip = 0, wild = 0.12 } = {}) {
  const { batches } = getBuildingContext(), random = seedRandom(seed), y = ground(cx, cz) - 0.15, turns = 26, rows = 15;
  const reach = Array.from({ length: rows + 1 }, () => Array.from({ length: turns }, () => 1 - wild / 2 + wild * random()));
  const at = (row, k) => {
    const v = row / rows, a = (k * 2 * Math.PI) / turns + 0.12 * Math.sin(row * 1.9), body = wide * Math.min(1, 0.72 + 0.9 * v) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.32) / 0.68) ** 2.2)) * (1 - tip * Math.max(0, (v - 0.32) / 0.68));
    const r = body * reach[row][k % turns] * (1 + 0.07 * Math.sin(3 * a + v * 5));
    return [cx + r * Math.cos(a), y + high * v + (row && row < rows ? (0.05 + 0.67 * wild) * (reach[row][(k + 5) % turns] - 1) : 0), cz + r * Math.sin(a)];
  };
  for (let row = 0; row < rows; row++) for (let k = 0; k < turns; k++) {
    const shade = color(tones[Math.floor(random() * 4)]);
    if (row === rows - 1) batches.hedge.tri(at(row, k), at(rows, k), at(row, k + 1), shade, [[0, 0], [1, 1], [1, 0]]);
    else batches.hedge.quad(at(row, k), at(row + 1, k), at(row + 1, k + 1), at(row, k + 1), shade);
  }
}
