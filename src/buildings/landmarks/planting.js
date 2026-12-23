// Garden shrubs of the light profiles: volumes of the "hedge" batch. The profiles with `bakedTrees` plant
// path-traced bushes at the same places instead (foliage/gardenShrubs.js, workers/forestWorker.js).
import { quality } from "../../core/quality.js";
import { color, mix, seedRandom } from "../../core/utils.js";
import { SHRUBS, TALL_SHRUB } from "../../foliage/gardenShrubs.js";
import { getBuildingContext } from "../context.js";

export function addShrubs(ctx = null) {
  if (quality.bakedTrees) return;
  const { batches, ground } = getBuildingContext(ctx);
  for (const [i, [x, z, radius, height, shade]] of SHRUBS.entries()) {
    if (height >= TALL_SHRUB) continue; // a small tree, planted by workers/forestWorker.js
    const random = seedRandom(4400 + i * 71);
    const floor = ground(x, z);
    // Several unequal domes from one root: no ball, no box.
    const lobes = Math.max(3, Math.round(radius * 3.4));
    for (let k = 0; k < lobes; k++) {
      const turn = ((k + random() * 0.6) / lobes) * Math.PI * 2;
      const off = k === 0 ? 0 : radius * mix(0.32, 0.62, random());
      const r = radius * mix(0.42, 0.62, random());
      const top = height * (k === 0 ? 1 : mix(0.55, 0.92, random()));
      const cx = x + Math.cos(turn) * off, cz = z + Math.sin(turn) * off;
      dome(batches.hedge, cx, Math.min(floor, ground(cx, cz)) - 0.12, cz, r, top + 0.12, color(shade).multiplyScalar(mix(0.84, 1.16, random())), random);
    }
  }
}

function dome(batch, x, y, z, radius, height, shade, random) {
  const RINGS = 5, SIDES = 9;
  const bumps = Array.from({ length: SIDES * (RINGS + 1) }, () => mix(0.82, 1.18, random()));
  const at = (ring, side) => {
    const t = ring / RINGS;
    const angle = (side / SIDES) * Math.PI * 2;
    // Narrower foot, widest at 40 % of the height, rounded head.
    const profile = ring === RINGS ? 0 : (t < 0.4 ? mix(0.62, 1, Math.sqrt(t / 0.4)) : Math.sqrt(1 - ((t - 0.4) / 0.62) ** 2)) * bumps[ring * SIDES + (side % SIDES)];
    return [x + Math.cos(angle) * radius * profile, y + height * t, z + Math.sin(angle) * radius * profile];
  };
  for (let ring = 0; ring < RINGS; ring++) {
    for (let side = 0; side < SIDES; side++) {
      const a = at(ring, side), b = at(ring, side + 1), c = at(ring + 1, side + 1), d = at(ring + 1, side);
      if (ring < RINGS - 1) batch.quad(b, a, d, c, shade);
      else batch.tri(b, a, d, shade, [[0, 0], [1, 0], [0.5, 1]]);
    }
  }
}
