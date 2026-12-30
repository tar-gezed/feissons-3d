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

/** Clumps of iris leaves at `feet` ([x, y, z]): flat fans of sword-shaped blades, the outer ones bent over, a few tips already dry. */
export function irisLeaves(batch, feet, seed, tall = 0.5) {
  const random = seedRandom(seed), GREEN = [0x6f9a4a, 0x84ab55, 0x5f8a48, 0x9ab35a], DRY = color(0xc9b070);
  for (const [x, y, z] of feet) for (let fan = 0; fan < 4; fan++) {
    const yaw = random() * Math.PI, [c, s] = [Math.cos(yaw), Math.sin(yaw)], [ox, oz] = [0.13 * (random() - 0.5), 0.13 * (random() - 0.5)];
    for (let k = -2; k <= 2; k++) {
      const long = tall * (1 - 0.09 * Math.abs(k)) * (0.75 + 0.4 * random()), lean = k * 0.2 + 0.12 * (random() - 0.5), bend = lean * (0.6 + random()), w = 0.013 + 0.006 * random();
      const green = color(GREEN[Math.floor(random() * 4)]).multiplyScalar(0.8 + 0.4 * random()), tip = random() < 0.3 ? DRY : green;
      const at = (t, side) => { const u = k * 0.018 + long * (lean * t + bend * t * t * 0.6), wide = w * side * Math.min(1, 3 * (1 - t) + 0.04); return [x + ox + c * (u + wide), y - 0.03 + long * t * (1 - 0.3 * Math.abs(bend) * t), z + oz + s * (u + wide)]; };
      for (let j = 0; j < 4; j++) {
        const [a, b] = [j / 4, (j + 1) / 4], shade = (t) => green.clone().lerp(tip, t * t).multiplyScalar(0.55 + 0.55 * t);
        batch.blend([at(a, -1), at(a, 1), at(b, 1), at(b, -1)], [shade(a), shade(a), shade(b), shade(b)], [[0, a], [1, a], [1, b], [0, b]]);
      }
    }
  }
}
