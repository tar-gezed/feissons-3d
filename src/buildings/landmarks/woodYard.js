// Wood yard below the D89B, from the panoramas TEedKk, zRlusY and CRbiXm (October 2024) and the Savoie PCRS: large
// block of firewood under old sheets, two low sheds behind it, stack of round logs with their ends to the road.
import { color, mix, noise, seedRandom } from "../../core/utils.js";
import { LOG_STORE } from "../../world/chaletDrive.js";
import { ground } from "../../world/grids.js";
import { logPile } from "../logPile.js";
import { beam, segment } from "../primitives.js";
import { corrugated, crib, sheets } from "./logShelters.js";

const GREYS = [[0xa9b0ad, 0.25], [0xb7bcba, 0.12], [0x8f999b, 0.45], [0x9aa3a5, 0.3]], OLD = [[0x7d817c, 0.35], [0x8b8c84, 0.55], [0x6d716c, 0.25]];
const flat = (p) => [p[0], p[2]];

/**
 * Firewood under two rows of sheets. `a`, `b`: ends of the front, from left to right for who looks at it; `deep`: depth;
 * `top`: level of the wood, `rise`: height of the ridge over it. Sides named in `metal` are closed by sheets.
 */
function coveredPile(a, b, deep, top, rise, tones, seed, metal = []) {
  const e = segment(a, b, -1), w = e.len, p = (u, d) => flat(e.at(u, 0, d));
  const sides = { front: [p(0, 0), p(w, 0)], right: [p(w, 0), p(w, -deep)], back: [p(w, -deep), p(0, -deep)], left: [p(0, -deep), p(0, 0)] };
  for (const [name, [from, to]] of Object.entries(sides)) {
    const s = segment(from, to, -1), foot = (u) => { const [x, , z] = s.at(u, 0, 0.1); return ground(x, z) + 0.02; };
    // Under the ridge the gable ends are a little higher.
    const gable = name === "left" || name === "right", high = (u) => top + (gable ? rise * 0.8 * (1 - Math.abs((2 * u) / s.len - 1)) : 0) + 0.04 * Math.sin(u * 2.3 + seed);
    if (metal.includes(name)) {
      const n = Math.ceil(s.len / 0.86);
      for (let k = 0; k < n; k++) {
        const u = (s.len * k) / n, v = (s.len * (k + 1)) / n + 0.03, [tone, rust] = tones[k % tones.length];
        corrugated([s.at(v, foot(v) - 0.1, 0.02), s.at(u, foot(u) - 0.1, 0.02), s.at(u, high(u), 0), s.at(v, high(v), 0)], tone, { rust, seed: seed + k });
      }
      continue;
    }
    crib(s, 0.36, foot(0.3), high(0.3), 0, 0.6, seed + 1);
    crib(s, s.len - 0.36, foot(s.len), high(s.len), 0, 0.6, seed + 2);
    logPile(s, 0.68, s.len - 0.68, foot, high, 0, seed + 3, 0xa8957c, 0.5);
  }
  const cover = (u, d) => top + 0.07 + rise * (1 - Math.abs(d + deep / 2) / (deep / 2)) + 0.05 * Math.sin(u * 1.7 + seed);
  sheets(e, -0.25, w + 0.25, 0.3, -deep / 2 - 0.12, cover, tones, seed + 10);
  sheets(e, -0.25, w + 0.25, -deep / 2 + 0.12, -deep - 0.3, (u, d) => cover(u, d) + (d > -deep / 2 ? 0.05 : 0.02), tones, seed + 40);
  // Poles laid on the sheets against the wind.
  for (let k = 0; k < Math.round(w / 1.4); k++) {
    const u = 0.5 + k * 1.4 + 0.4 * noise(seed + k), d = k % 2 ? -0.35 : -deep / 2 - 0.4, turn = 0.5 * (noise(k * 3.7 + seed) - 0.5), over = 0.075;
    beam("timber", e.at(u, cover(u, d) + over, d), e.at(u + turn, cover(u + turn, d - deep * 0.36) + over, d - deep * 0.36), 0.075, 0x857c6e, true);
  }
}

/** Round logs of 2 m, each dropped where it falls lowest; the biggest two lie in front. */
function roundLogs() {
  const e = segment([36.2, 192.6], [32.2, 189.4], -1), w = e.len, random = seedRandom(8107), LONG = 2;
  const base = (u) => { const [x, , z] = e.at(u, 0, -0.5); return ground(x, z) - 0.02; };
  const placed = [], crest = (u) => 1.75 - 0.9 * Math.max(0, Math.abs(u / w - 0.55) * 2 - 0.55);
  for (let k = 0; k < 150; k++) {
    const r = 0.085 + 0.1 * random() ** 1.7;
    let best = null;
    for (let t = 0; t < 50; t++) {
      const u = r + random() * (w - 2 * r);
      let y = r;
      for (const o of placed) if (Math.abs(o.u - u) < o.r + r) y = Math.max(y, o.y + Math.sqrt((o.r + r) ** 2 - (o.u - u) ** 2));
      if (y + r < crest(u) && (!best || y < best.y)) best = { u, y, r };
    }
    if (best) placed.push(best);
  }
  for (const { u, y, r } of placed) {
    const h = base(u) + y, out = 0.14 * (random() - 0.5), slant = 0.05 * (random() - 0.5), tone = color([0x6f5f4e, 0x7c6b58, 0x655a4d][Math.floor(random() * 3)]);
    beam("timber", e.at(u + slant, h, out - LONG), e.at(u, h, out - 0.012), r, tone, true);
    beam("logEnd", e.at(u, h, out - 0.012), e.at(u, h, out), r * 0.97, color(0xc4b49c).multiplyScalar(0.72 + 0.35 * random()), true);
  }
  for (const [from, to, r, bark, cut] of [[-0.5, 2.9, 0.25, 0x64574b, 0xb9a68c], [2.96, 4.1, 0.2, 0xa07048, 0xbba88e]]) {
    const at = (u) => e.at(u, base(u) + r - 0.03, 0.75);
    beam("timber", at(from + 0.012), at(to - 0.012), r, bark, true);
    beam("logEnd", at(from), at(from + 0.012), r * 0.97, cut, true);
    beam("logEnd", at(to - 0.012), at(to), r * 0.97, cut, true);
  }
}

/** Firewood of house 103: fifteen metres in eight bays under low sheets, on the bank above the road. */
function bankPile() {
  const e = segment(...LOG_STORE.map(([x, z]) => [x, z]), -1), n = 9, bay = e.len / n, deep = 0.95;
  const foot = (u) => mix(LOG_STORE[0][2], LOG_STORE[1][2], u / e.len) - 0.12, eave = (u) => foot(u) + 2 - 0.05 * Math.floor(u / (bay * 3) + 1e-6);
  const back = segment(flat(e.at(e.len, 0, -deep)), flat(e.at(0, 0, -deep)), -1);
  for (let k = 0; k < n; k++) {
    const a = k * bay + 0.07, b = (k + 1) * bay - 0.05, wood = k < 2 ? 0xa58c74 : [0xb5a794, 0xada08f, 0xbaae9c][k % 3], top = 0.1 + 0.24 * noise(k * 9.1);
    logPile(e, a, b, foot, (u) => eave(u) - top - 0.04 * Math.sin(u * 3 + k), 0, 900 + k, wood, 0.42);
    logPile(back, e.len - b, e.len - a, (u) => foot(e.len - u), (u) => eave(e.len - u) - top, 0, 940 + k, wood, 0.42);
    for (const d of [0.06, -deep - 0.06]) beam("timber", e.at(k * bay, foot(k * bay) - 0.3, d), e.at(k * bay, eave(k * bay + 0.01) + (d < 0 ? 0.12 : 0), d), 0.07, k % 3 ? 0x8d857a : 0x7f8c80, true);
  }
  for (const d of [0.06, -deep - 0.06]) beam("timber", e.at(e.len, foot(e.len) - 0.3, d), e.at(e.len, eave(e.len - 0.01) + (d < 0 ? 0.12 : 0), d), 0.07, 0x8d857a, true);
  for (const [u, turn] of [[0.07, 1], [e.len - 0.05, -1]]) crib(e, u + turn * 0.3, foot(u), eave(u - 0.02 * turn) - 0.12, 0, 0.6, turn > 0 ? 981 : 983);
  for (let k = 0; k < 3; k++) {
    const [a, b] = [(k * e.len) / 3, ((k + 1) * e.len) / 3], level = eave((a + b) / 2);
    sheets(e, a - (k ? 0 : 0.2), b + (k < 2 ? 0 : 0.2), 0.3, -deep - 0.28, (_u, d) => level + 0.08 + 0.1 * ((0.3 - d) / (deep + 0.58)), [[[0xa9bdc2, 0.05], [0xb4c2c4, 0.08]], [[0xa3b5ba, 0.08], [0xb9c1bf, 0.15]], [[0xa6bbc4, 0.05], [0xafbfc4, 0.06]]][k], 1200 + k * 40);
  }
}

export function addWoodYard() {
  bankPile();
  coveredPile([50.6, 195.4], [45.2, 192.2], 4.9, 18.0, 0.35, GREYS, 611);
  coveredPile([42.7, 198.7], [36.2, 195.1], 4.8, 17.35, 0.4, OLD, 617, ["front", "right"]);
  coveredPile([48.2, 201.7], [43.2, 199.3], 3.0, 17.35, 0.25, OLD, 623);
  roundLogs();
}
