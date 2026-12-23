// The light of the sky on the ground of the village, traced with the same rays as the walls (recordShade.js): a map of
// VILLAGE_REGION seen from above, rows from its smallest z, that world/sunBake.js puts beside the sun of the ground.
import { INSTANCE_BYTES, SPECIES_STEP, TREE_SPECIES, WIDTH_RANGE } from "../foliage/forestLayout.js";
import { createSkyTracer } from "./skyTrace.js";

const RAYS = 96, REACH = 30, RETURNED = 0.55; // light sent back by what hides the sky
const THROUGH = 0.32; // of the light of the sky, past a crown in autumn
const SIDES = 7;

/** A closed shape of revolution: rings of [radius, height], from the bottom to the top. */
function lathe(out, x, y, z, rings) {
  const at = ([r, h], k) => [x + r * Math.cos((2 * Math.PI * k) / SIDES), y + h, z + r * Math.sin((2 * Math.PI * k) / SIDES)];
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < SIDES; k++) {
    const [a, b, c, d] = [at(rings[i], k), at(rings[i], k + 1), at(rings[i + 1], k + 1), at(rings[i + 1], k)];
    out.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
}

/** Crowns of the trees and shrubs over the region, as simple closed shapes. */
export function crowns(megas, region) {
  const out = [];
  for (const { x, z, place, traits, count } of megas) for (let i = 0; i < count; i++) {
    const tx = x + place[i * 4], y = place[i * 4 + 1], tz = z + place[i * 4 + 2], h = place[i * 4 + 3];
    if (tx < region.minX - REACH || tx > region.maxX + REACH || tz < region.minZ - REACH || tz > region.maxZ + REACH) continue;
    const { kind, width } = TREE_SPECIES[Math.round(traits[i * INSTANCE_BYTES] / SPECIES_STEP)];
    const r = (width * (traits[i * INSTANCE_BYTES + 1] / 255) * WIDTH_RANGE * h) / 2;
    if (kind !== "conifer" && kind !== "larch") {
      const foot = h > 3.5 ? 0.24 : 0.04;
      lathe(out, tx, y, tz, [[0, foot], [0.62, foot + 0.1], [0.92, foot + 0.32], [0.8, 0.8], [0, 0.99]].map(([a, b]) => [a * r, b * h]));
    } else lathe(out, tx, y, tz, [[0, 0.07], [0.9, 0.1], [0.62, 0.42], [0, 1]].map(([a, b]) => [a * r, b * h]));
  }
  return new Float32Array(out);
}

/** `solid`: the triangles of the buildings. Returns the map, one byte per point. */
export async function recordGround({ solid, megas, ground, region, width, height }) {
  const tracer = createSkyTracer(solid, { veil: crowns(megas, region), through: THROUGH });
  const points = new Float32Array(width * height * 6), stepX = (region.maxX - region.minX) / width, stepZ = (region.maxZ - region.minZ) / height;
  for (let j = 0, p = 0; j < height; j++) for (let i = 0; i < width; i++, p += 6) {
    const x = region.minX + (i + 0.5) * stepX, z = region.minZ + (j + 0.5) * stepZ, d = 0.4;
    const nx = ground(x - d, z) - ground(x + d, z), nz = ground(x, z - d) - ground(x, z + d), l = Math.hypot(nx, 2 * d, nz);
    points.set([x, ground(x, z) + 0.03, z, nx / l, (2 * d) / l, nz / l], p);
  }
  const open = await tracer.open(points, REACH, RAYS);
  tracer.close();
  // Under the floors nothing is seen: the light of the nearest places is carried there, so that no dark edge leaks out.
  let map = open;
  for (let pass = 0; pass < 3; pass++) {
    const next = map.slice();
    for (let j = 1; j < height - 1; j++) for (let i = 1; i < width - 1; i++) {
      const at = j * width + i;
      if (map[at] > 0.004) continue;
      let sum = 0, count = 0;
      for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
        const v = map[at + b * width + a];
        if (v > 0.004) {
          sum += v;
          count++;
        }
      }
      if (count) next[at] = sum / count;
    }
    map = next;
  }
  return Uint8Array.from(map, (share) => Math.round((share + (1 - share) * RETURNED) * 255));
}
