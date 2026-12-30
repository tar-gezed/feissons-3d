// Thuja or juniper left to grow, drawn in the batch "hedge": foliage/leafCover.js covers it with sprays.
import { color, seedRandom } from "../core/utils.js";
import { ground } from "../world/grids.js";
import { getBuildingContext } from "./context.js";

/** Thuja left to grow freely: a skin of sprays, fuller at a third of its height, and the plumes that stand out of it. `tip`: 0 for a round head, 1 for a pointed one; `wild`: how far the sprays stand out of it. */
export function thuja([cx, cz], high, wide, { tones = [0x445820, 0x41551e, 0x475b21, 0x43571f], seed = 10523, tip = 0, wild = 0.12 } = {}) {
  const { batches } = getBuildingContext(), random = seedRandom(seed), y = ground(cx, cz) - 0.15, turns = 26, rows = 15, stem = high > 3 ? high * 0.86 : high;
  const reach = Array.from({ length: rows + 1 }, () => Array.from({ length: turns }, () => 1 - wild / 2 + wild * random()));
  const at = (row, k) => {
    const v = row / rows, a = (k * 2 * Math.PI) / turns + 0.12 * Math.sin(row * 1.9), body = wide * Math.min(1, 0.72 + 0.9 * v) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.32) / 0.68) ** 2.2)) * (1 - tip * Math.max(0, (v - 0.32) / 0.68));
    const r = body * reach[row][k % turns] * (1 + 0.07 * Math.sin(3 * a + v * 5));
    return [cx + r * Math.cos(a), y + stem * v + (row && row < rows ? (0.05 + 0.67 * wild) * (reach[row][(k + 5) % turns] - 1) : 0), cz + r * Math.sin(a)];
  };
  for (let row = 0; row < rows; row++) for (let k = 0; k < turns; k++) {
    const shade = color(tones[Math.floor(random() * 4)]);
    if (row === rows - 1) batches.hedge.tri(at(row, k), at(rows, k), at(row, k + 1), shade, [[0, 0], [1, 1], [1, 0]]);
    else batches.hedge.quad(at(row, k), at(row + 1, k), at(row + 1, k + 1), at(row, k + 1), shade);
  }
  // The sprays of a tree left to grow stand out of its skin as pointed plumes, up and outwards, with shade between them; a few leaders share its head.
  const crown = high > 3 ? Math.round(9 * high * Math.sqrt(wide)) : 0;
  for (let i = 0; i < crown; i++) {
    const v = i < 5 ? 0.86 + 0.02 * i : 0.05 + 0.88 * ((i * 0.61803) % 1), row = v * rows, k = Math.floor(random() * turns), p = at(Math.min(rows - 1, Math.floor(row)), k), q = at(Math.min(rows, Math.floor(row) + 1), k), f = row - Math.floor(row);
    const root = i < 5 ? [cx + (p[0] - cx) * 0.45, y + stem * (0.8 + 0.045 * i), cz + (p[2] - cz) * 0.45] : [0, 1, 2].map((n) => p[n] + (q[n] - p[n]) * Math.min(1, f)), [ox, oz] = [root[0] - cx, root[2] - cz], l = Math.hypot(ox, oz) || 1, long = (0.55 + 0.55 * random()) * Math.min(1.25, 0.45 + high * 0.09) * (i < 5 ? 1.15 : 1 - 0.35 * v);
    const out = (i < 5 ? 0.1 : 0.5 - 0.22 * v) * long, side = (random() - 0.5) * 0.3 * long, w = long * (0.17 + 0.07 * random()), shade = color(tones[Math.floor(random() * 4)]).multiplyScalar(0.9 + 0.3 * random());
    const tip = [root[0] + (ox * out - oz * side) / l, root[1] + long * 0.86, root[2] + (oz * out + ox * side) / l], foot = [root[0] - (ox / l) * w, root[1] - long * 0.12, root[2] - (oz / l) * w];
    const ring = Array.from({ length: 5 }, (_, n) => { const a = (n * 2 * Math.PI) / 5 + i; return [foot[0] + (tip[0] - foot[0]) * 0.42 + w * Math.cos(a), foot[1] + (tip[1] - foot[1]) * 0.42, foot[2] + (tip[2] - foot[2]) * 0.42 + w * Math.sin(a)]; });
    for (let n = 0; n < 5; n++) {
      batches.hedge.tri(ring[n], tip, ring[(n + 1) % 5], shade, [[0, 0], [0.5, 1], [1, 0]]);
      batches.hedge.tri(ring[(n + 1) % 5], foot, ring[n], shade, [[1, 1], [0.5, 0], [0, 1]]);
    }
  }
}
