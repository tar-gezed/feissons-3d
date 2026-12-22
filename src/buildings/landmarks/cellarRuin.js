// Ruined cellar on the D89B, in front of barn 110 (Street View 110:0-110:3, October 2024; plan from the
// Savoie PCRS): two walls in worn lime render, 3 m high, filled to the brim and overgrown with dry grass.
import { color, mix, seedRandom } from "../../core/utils.js";
import { beam, bottomTri, box, facadePanel, fixtureBox, polygonSurface, segment, topTri } from "../primitives.js";
import { getBuildingContext } from "../context.js";
import { rock } from "../stonework.js";

const CORNER = [-76.5, -55.05];
const FRONT = [[-88.1, -55.2], CORNER];
const SIDE = [CORNER, [-77.2, -63.4]];
const THICK = 0.55;
const RENDER = 0xaaa698;
const STRAW = [0xa8956a, 0x9a8557, 0x877a4c, 0xb8a87f, 0x7c7b45];

/** Standing dry grass: `spots` returns [x, y, z] for each blade. */
function dryGrass(batch, count, spot, seed, tall = 0.42) {
  const random = seedRandom(seed);
  for (let i = 0; i < count; i++) {
    const [x, y, z] = spot(random, i);
    const turn = random() * Math.PI, high = tall * mix(0.3, 1, random() ** 1.6), lean = high * mix(-0.45, 0.45, random());
    const w = 0.011 + 0.008 * random(), c = Math.cos(turn) * w, s = Math.sin(turn) * w;
    const tip = [x + lean * Math.sin(turn * 2), y + high, z + lean * Math.cos(turn * 2)];
    const shade = color(STRAW[i % STRAW.length]).multiplyScalar(mix(0.7, 1.1, random()));
    const a = [x - c, y - 0.03, z - s], b = [x + c, y - 0.03, z + s], uv = [[0, 0], [1, 0], [0.5, 1]];
    topTri(batch, a, b, tip, shade, uv);
    bottomTri(batch, a, b, tip, shade, uv);
  }
}

export function addCellarRuin(ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  const shade = color(RENDER);
  const front = segment(...FRONT, -1), side = segment(...SIDE, -1);
  // The crest is broken: never two metres at the same level.
  const crest = (e) => (u) => 73.24 + 0.05 * Math.sin(u * 2.1 + e.len) + 0.035 * Math.sin(u * 5.3) - (e === front ? 0.55 * Math.max(0, 1 - u / 0.9) : 0.012 * u);
  const openings = new Map([
    [front, [[4.45, 5.03, 70.86, 71.6], [6.02, 7.2, 70.2, 71.72]]],
    [side, [[2.3, 3.05, 70.98, 71.98]]],
  ]);
  for (const e of [front, side]) {
    const top = crest(e), holes = openings.get(e);
    const foot = (u) => { const [x, , z] = e.at(u, 0, 0.2); return Math.min(ground(x, z), 71) - 0.3; };
    const n = Math.ceil(e.len / 0.45);
    const cuts = [...Array.from({ length: n + 1 }, (_, i) => (e.len * i) / n), ...holes.flatMap(([a, b]) => [a, b])].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1], b = cuts[i];
      if (b - a < 0.005) continue;
      const hole = holes.find(([l, r]) => (a + b) / 2 > l && (a + b) / 2 < r);
      if (hole) {
        if (hole[2] > foot(a)) facadePanel(e, "limed", a, b, foot(a), foot(b), hole[2], hole[2], shade);
        facadePanel(e, "limed", a, b, hole[3], hole[3], top(a), top(b), shade);
      } else facadePanel(e, "limed", a, b, foot(a), foot(b), top(a), top(b), shade);
      // Worn arris: loose stones and earth.
      batches.dirt.quad(e.at(a, top(a), 0.01), e.at(b, top(b), 0.01), e.at(b, top(b) + 0.06, -THICK), e.at(a, top(a) + 0.06, -THICK), color(0xb2a686));
    }
    for (const [l, r, low, high] of holes) {
      facadePanel(e, "paint", l, r, low, low, high, high, color(0x14130f), -0.5);
      const reveal = color(0x8f897b);
      for (const [p, q] of [[l, 1], [r, -1]]) {
        const quad = [e.at(p, low, 0), e.at(p, low, -0.5), e.at(p, high, -0.5), e.at(p, high, 0)];
        batches.plaster.quad(...(q > 0 ? quad : [quad[1], quad[0], quad[3], quad[2]]), reveal);
      }
      batches.plaster.quad(e.at(l, high, -0.5), e.at(r, high, -0.5), e.at(r, high, 0), e.at(l, high, 0), reveal);
      batches.plaster.quad(e.at(l, low, 0), e.at(r, low, 0), e.at(r, low, -0.5), e.at(l, low, -0.5), reveal);
      if (r - l > 1) {
        fixtureBox(e, "timber", (l + r) / 2, high - 0.07, -0.04, r - l, 0.15, 0.16, 0xc6bca8);
        fixtureBox(e, "timber", l + 0.05, (low + high) / 2, -0.05, 0.1, high - low, 0.14, 0x8c6d4e);
      } else for (const p of [l + 0.03, r - 0.03]) fixtureBox(e, "stone", p, (low + high) / 2, 0.005, 0.09, high - low + 0.1, 0.05, 0xc9c4b5);
    }
  }
  // Broken west end of the front wall, down to the gate.
  const end = segment([-87.95, -56.1], FRONT[0], -1);
  facadePanel(end, "limed", 0, end.len, 69.8, 69.8, 73, 72.7, shade);
  const west = segment([-87.2, -62.6], [-87.95, -56.1], -1);
  facadePanel(west, "limed", 0, west.len, 69.8, 69.8, 73.1, 73, shade);
  // Filling, level with the crest: earth and thatch.
  const inner = [front.at(0.1, 0, -THICK), front.at(front.len - THICK, 0, -THICK), side.at(side.len, 0, -THICK), west.at(0, 0, 0)].map((p) => [p[0], p[2]]);
  const level = (x, z) => 73.3 + 0.07 * Math.sin(x * 1.1) * Math.cos(z * 0.9);
  polygonSurface(inner, batches.dirt, color(0x9f9464), level);
  const north = segment(inner[3], inner[2], 1);
  for (const e of [north, segment(inner[2], inner[3], 1)]) facadePanel(e, "limed", 0, e.len, 71, 71, 73.25, 73.25, shade);
  const inside = (random) => {
    const u = random() * front.len, d = -0.05 - 7.4 * random() ** 1.7;
    const [x, , z] = front.at(Math.min(u, front.len - 0.25 + d * 0.08), 0, d);
    return [x, level(x, z) - (d > -THICK ? 0.06 : 0), z];
  };
  dryGrass(batches.paint, 8200, inside, 1101, 0.36);
  dryGrass(batches.paint, 900, (random) => { const [x, y, z] = side.at(random() * side.len, 73.27, -0.05 - random() * 0.7); return [x, y, z]; }, 1102);
  // Bare suckers standing in the filling.
  const random = seedRandom(1103);
  for (let i = 0; i < 26; i++) {
    const [x, y, z] = inside(random), h = mix(0.5, 1.5, random());
    beam("timber", [x, y, z], [x + (random() - 0.5) * 0.4, y + h, z + (random() - 0.5) * 0.4], 0.014, 0x8a7352);
  }
  // Carved millstone leaning on the wall, stones fallen at the foot.
  for (const [u, s] of [[9.3, 0.42], [2.4, 0.2], [3.4, 0.14], [7.9, 0.16]]) {
    const [x, , z] = front.at(u, 0, 0.3);
    rock(x, ground(x, z) + s * 0.55, z, s, s * 0.8, s * 0.5, front.yaw + u, 0xb6a68c);
  }
  // White mesh gates of the yard, hung on a stone post.
  const gate = segment([-92.0, -54.35], [-88.15, -55.0], -1), white = 0xe3e6e3;
  const at = (u) => { const [x, , z] = gate.at(u, 0); return ground(x, z); };
  {
    const [x, , z] = gate.at(1.35, 0), h = at(1.35);
    box("stone", x, h + 0.7, z, 0.3, 1.7, 0.3, gate.yaw, 0xc9bfa8);
  }
  for (const [a, b] of [[0.05, 1.15], [1.55, 2.65], [2.7, 3.8]]) {
    const h = Math.max(at(a), at(b)) + 0.12;
    for (const v of [0, 0.62, 1.05]) beam("iron", gate.at(a, h + v), gate.at(b, h + v), 0.042, white, true);
    for (const u of [a, b]) beam("iron", gate.at(u, h - 0.02), gate.at(u, h + 1.07), 0.045, white, true);
    for (let u = a; u < b - 0.05; u += 0.075) {
      beam("iron", gate.at(u, h + 0.62), gate.at(Math.min(b, u + 0.2), h + 1.05), 0.008, white);
      beam("iron", gate.at(Math.min(b, u + 0.2), h + 0.62), gate.at(u, h + 1.05), 0.008, white);
    }
    fixtureBox(gate, "paint", (a + b) / 2, h + 0.31, 0, b - a, 0.6, 0.012, white);
  }
}
