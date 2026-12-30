// Dry grass and dead weeds left standing on banks and old walls: one face per blade, all in the batch "standingGrass".
import { color, mix, seedRandom } from "../core/utils.js";

const STRAW = [0xa8956a, 0x9a8557, 0x877a4c, 0xb8a87f, 0x7c7b45];

/** `spot(random, i)` returns the foot [x, y, z] of each blade, or null for none. */
export function dryGrass(batch, count, spot, seed, tall = 0.42, tones = STRAW) {
  const random = seedRandom(seed);
  for (let i = 0; i < count; i++) {
    const place = spot(random, i), turn = random() * Math.PI, high = tall * mix(0.3, 1, random() ** 1.6), lean = high * mix(-0.45, 0.45, random());
    const w = 0.006 + 0.008 * random(), c = Math.cos(turn) * w, s = Math.sin(turn) * w, tone = random();
    if (!place) continue;
    const [x, y, z] = place, tip = [x + lean * Math.sin(turn * 2), y + high, z + lean * Math.cos(turn * 2)], shade = color(tones[i % tones.length]).multiplyScalar(mix(0.7, 1.1, tone));
    // In the shade of its neighbours at the foot.
    const foot = shade.clone().multiplyScalar(0.42);
    batch.blend([[x - c, y - 0.03, z - s], [x + c, y - 0.03, z + s], tip], [foot, foot, shade], [[0, 0], [1, 0], [0.5, 1]]);
  }
}

/**
 * Tufts of long grass that hang over a wall: at each of `places` ([x, y, z, outward x, outward z]) `count` blades that rise,
 * lean out and fall. One in three is still green.
 */
export function hangingGrass(batch, places, count, seed, long = 0.5, tones = [0x8a7442, 0x7a6334, 0x6b5a30, 0x9a8450, 0x75702e]) {
  const random = seedRandom(seed), GREEN = [0x5c6a1c, 0x6e7a24, 0x4c5c18];
  for (const [px, py, pz, ox, oz] of places) {
    const size = long * mix(0.55, 1.1, random()), green = random() < 0.35;
    for (let k = 0; k < count; k++) {
      const aside = (random() - 0.5) * 0.34, reach = size * mix(0.25, 0.62, random()), rise = size * mix(0.05, 0.4, random()), fall = size * mix(0.35, 1, random()), turn = (random() - 0.5) * 0.3, w = 0.004 + 0.004 * random();
      const tone = color(green && random() < 0.8 ? GREEN[k % 3] : tones[k % tones.length]).multiplyScalar(mix(0.65, 1.1, random())), foot = tone.clone().multiplyScalar(0.4);
      // Along the wall, outwards and up, from the root (t = 0) to the tip.
      const at = (t, side) => { const s = aside + turn * t + side * w * (1 - t * t), out = reach * (1.6 * t - 0.6 * t * t); return [px - oz * s + ox * out, py + rise * 4 * t * (1 - t) - fall * t * t * t, pz + ox * s + oz * out]; };
      for (const [a, b] of [[0, 0.4], [0.4, 0.75], [0.75, 1]]) {
        const [from, to] = [a, b].map((t) => foot.clone().lerp(tone, Math.min(1, t * 1.6)));
        batch.blend(b < 1 ? [at(a, -1), at(a, 1), at(b, 1), at(b, -1)] : [at(a, -1), at(a, 1), at(b, 0)], b < 1 ? [from, from, to, to] : [from, from, to], [[0, a], [1, a], [1, b], [0, b]].slice(0, b < 1 ? 4 : 3));
      }
    }
  }
}

/** Clumps of iris leaves at `feet` ([x, y, z]): flat fans of sword-shaped blades, the outer ones bent over, a few tips already dry. `light`: under 1 for a bed in full sun. */
export function irisLeaves(batch, feet, seed, tall = 0.5, light = 1) {
  const random = seedRandom(seed), GREEN = [0x6f9a4a, 0x84ab55, 0x5f8a48, 0x9ab35a], DRY = color(0xc9b070);
  for (const [x, y, z] of feet) for (let fan = 0; fan < 4; fan++) {
    const yaw = random() * Math.PI, [c, s] = [Math.cos(yaw), Math.sin(yaw)], [ox, oz] = [0.13 * (random() - 0.5), 0.13 * (random() - 0.5)];
    for (let k = -2; k <= 2; k++) {
      const long = tall * (1 - 0.09 * Math.abs(k)) * (0.75 + 0.4 * random()), lean = k * 0.2 + 0.12 * (random() - 0.5), bend = lean * (0.6 + random()), w = 0.013 + 0.006 * random();
      const green = color(GREEN[Math.floor(random() * 4)]).multiplyScalar(light * (0.8 + 0.4 * random())), tip = random() < 0.3 ? DRY : green;
      const at = (t, side) => { const u = k * 0.018 + long * (lean * t + bend * t * t * 0.6), wide = w * side * Math.min(1, 3 * (1 - t) + 0.04); return [x + ox + c * (u + wide), y - 0.03 + long * t * (1 - 0.3 * Math.abs(bend) * t), z + oz + s * (u + wide)]; };
      for (let j = 0; j < 4; j++) {
        const [a, b] = [j / 4, (j + 1) / 4], shade = (t) => green.clone().lerp(tip, t * t).multiplyScalar(0.55 + 0.55 * t);
        batch.blend([at(a, -1), at(a, 1), at(b, 1), at(b, -1)], [shade(a), shade(a), shade(b), shade(b)], [[0, a], [1, a], [1, b], [0, b]]);
      }
    }
  }
}
