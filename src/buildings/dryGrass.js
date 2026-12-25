// Dry grass and dead weeds left standing on banks and old walls: two crossed faces per blade, one draw call with the other painted pieces.
import { color, mix, seedRandom } from "../core/utils.js";
import { bottomTri, topTri } from "./primitives.js";

const STRAW = [0xa8956a, 0x9a8557, 0x877a4c, 0xb8a87f, 0x7c7b45];

/** `spot(random, i)` returns the foot [x, y, z] of each blade, or null for none. */
export function dryGrass(batch, count, spot, seed, tall = 0.42, tones = STRAW) {
  const random = seedRandom(seed);
  for (let i = 0; i < count; i++) {
    const place = spot(random, i), turn = random() * Math.PI, high = tall * mix(0.3, 1, random() ** 1.6), lean = high * mix(-0.45, 0.45, random());
    const w = 0.006 + 0.008 * random(), c = Math.cos(turn) * w, s = Math.sin(turn) * w, tone = random();
    if (!place) continue;
    const [x, y, z] = place, tip = [x + lean * Math.sin(turn * 2), y + high, z + lean * Math.cos(turn * 2)], shade = color(tones[i % tones.length]).multiplyScalar(mix(0.7, 1.1, tone));
    const a = [x - c, y - 0.03, z - s], b = [x + c, y - 0.03, z + s], uv = [[0, 0], [1, 0], [0.5, 1]];
    topTri(batch, a, b, tip, shade, uv);
    bottomTri(batch, a, b, tip, shade, uv);
  }
}
