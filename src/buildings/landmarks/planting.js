// Shrubs of the gardens and banks, placed from the street panoramas of October 2024. They are volumes of
// the "hedge" batch: the profiles with `groundLayers` clothe them with leaf clumps (foliage/leafCover.js).
import { color, mix, seedRandom } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";

const EVERGREEN = 0x4b6433;
const BOXY = 0x5b7038;
const AUTUMN = 0x7b6b43;
const GOLD = 0x7b7742;
const RED = 0x6e5641;

// x, z, radius, height, colour
const SHRUBS = [
  // Garden of 153, along the Route du Couvent.
  [25.4, -61.9, 1.65, 2.9, EVERGREEN], [27.0, -62.7, 1.2, 2.3, EVERGREEN], [18.2, -61.9, 1.25, 2.8, AUTUMN],
  [16.6, -62.2, 1.1, 2.5, RED], [20.7, -62.9, 0.85, 1.9, GOLD], [22.4, -63.2, 1.0, 1.7, BOXY], [29.6, -62.9, 1.0, 2.2, BOXY],
  // Garden above the lane, left of shed 141.
  [127.3, 2.1, 1.0, 1.9, AUTUMN], [125.7, 1.5, 1.15, 2.0, BOXY], [123.8, 1.0, 1.1, 1.7, GOLD], [122.0, 0.3, 1.2, 2.2, BOXY], [120.2, -0.8, 1.3, 2.5, BOXY], [128.4, 3.6, 0.5, 1.0, RED],
  // Yard of 170: euphorbia and lavender on the wall, elder behind the house.
  [-102.3, -31.4, 0.75, 0.8, BOXY], [-103.7, -31.2, 0.85, 0.95, EVERGREEN], [-100.9, -31.0, 0.6, 0.6, GOLD], [-105.4, -31.4, 0.8, 1.2, GOLD],
  [-95.6, -15.4, 0.55, 0.6, BOXY], [-96.2, -13.6, 0.7, 0.7, GOLD], [-109.4, -16.6, 0.5, 0.8, EVERGREEN],
  // Ash suckers in front of 103.
  [-151.2, 209.5, 0.6, 2.2, BOXY], [-150.0, 210.3, 0.45, 1.6, BOXY],
  // Kitchen garden of 128: cotoneaster over the wall, dahlias and vegetables behind.
  [-41.2, 168.1, 0.7, 0.75, RED], [-40.0, 167.9, 0.8, 0.7, RED], [-38.7, 167.6, 0.75, 0.8, RED], [-37.4, 167.3, 0.8, 0.7, AUTUMN], [-36.1, 166.9, 0.7, 0.7, RED],
  [-34.6, 165.6, 0.6, 1.0, BOXY], [-33.2, 165.2, 0.65, 1.1, BOXY], [-31.8, 164.6, 0.6, 1.0, EVERGREEN], [-36.4, 164.9, 0.5, 0.8, BOXY],
  [-39.2, 165.2, 0.45, 0.55, BOXY], [-40.4, 165.6, 0.45, 0.5, EVERGREEN], [-38.0, 164.6, 0.45, 0.55, BOXY],
];

export function addShrubs(ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  for (const [i, [x, z, radius, height, shade]] of SHRUBS.entries()) {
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
