// Crossroads below the church: oratory with its grille and carved valances, white garden house with a tiled roof and
// its steel gate, stone wall along the lane (plan and sources in world/wayside.js).
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { HUT_FLOOR as FLOOR, LANE_STONES, hutAt, oratoryAt } from "../../world/wayside.js";
import { plantFlower } from "../planting.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { leaf, slab } from "../joinery.js";
import { pierceWall } from "../openings.js";
import { beam, box, fixtureBox, profile, segment } from "../primitives.js";
import { rubbleWall, stoneSlabs } from "../stonework.js";

/** Wall between two points of a plan, its outside turned away from `middle`. */
function wallOf(at, a, b, middle) {
  const [p, q] = [at(...a), at(...b)], [cx, cz] = at(...middle), e = segment(p, q, 1);
  return e.normal[0] * (cx - p[0]) + e.normal[1] * (cz - p[1]) < 0 ? e : segment(p, q, -1);
}
const flatUv = (at) => { const o = at(0, 0), i = at(1, 0), j = at(0, 1); return ([x, , z]) => [((x - o[0]) * (i[0] - o[0]) + (z - o[1]) * (i[1] - o[1])) * 0.5, ((x - o[0]) * (j[0] - o[0]) + (z - o[1]) * (j[1] - o[1])) * 0.5]; };

/** Oratory: roof edges along `a`, half width, level of the eaves, slope; walls. */
const EDGE = [-1.5, 1.52], HALF = 1.1, EAVE = 68.05, SLOPE = 0.727, HIP = EDGE[0] + HALF, SLABS = 0x7d7f78, MOSSY = 0x7b7f62, BODY = [-1.08, 1.15], SIDE = 0.75;

function oratory() {
  const roof = (a, b) => EAVE + SLOPE * Math.min(HALF - Math.abs(b), a - EDGE[0]), at = oratoryAt, plan = (list) => list.map((p) => at(...p)), inv = (x, z) => { const [dx, dz] = [x - 226.25, z - 32.54]; return [0.949 * dx - 0.316 * dz, 0.316 * dx + 0.949 * dz]; };
  const north = (x, z) => EAVE + SLOPE * (HALF + inv(x, z)[1]), south = (x, z) => EAVE + SLOPE * (HALF - inv(x, z)[1]), front = (x, z) => EAVE + SLOPE * (inv(x, z)[0] - EDGE[0]), boards = ["timber", 0x7a5a48];
  roofing([
    [plan([[EDGE[0], -HALF], [EDGE[1], -HALF], [EDGE[1], 0], [HIP, 0]]), north, ...boards],
    [plan([[EDGE[1], HALF], [EDGE[0], HALF], [HIP, 0], [EDGE[1], 0]]), south, ...boards],
    [plan([[EDGE[0], HALF], [EDGE[0], -HALF], [HIP, 0]]), front, ...boards],
  ], flatUv(at), { fascia: 0x5b5a54, timber: 0x7a4a3c, gutters: false });
  // Old slabs on the boards, green with moss on the side of the bank.
  const deck = (a, b) => { const [x, z] = at(a, b); return [x, roof(a, b) + 0.03, z]; }, over = 0.05;
  stoneSlabs([deck(EDGE[0] - over, -HALF - over), deck(EDGE[1] + over, -HALF - over), deck(EDGE[1] + over, 0), deck(HIP, 0)], SLABS, { gauge: 0.17, thick: 0.03, seed: 41 });
  stoneSlabs([deck(EDGE[1] + over, HALF + over), deck(EDGE[0] - over, HALF + over), deck(HIP, 0), deck(EDGE[1] + over, 0)], MOSSY, { gauge: 0.17, thick: 0.03, seed: 42 });
  stoneSlabs([deck(EDGE[0] - over, HALF + over), deck(EDGE[0] - over, -HALF - over), deck(HIP, 0), deck(HIP, 0)], SLABS, { gauge: 0.17, thick: 0.03, seed: 43 });
  const middle = [0, 0], white = color(0xcfcec6), old = color(0xe6d6a8), low = () => 65.15;
  const face = wallOf(at, [BODY[0], -SIDE], [BODY[0], SIDE], middle), flip = (u) => (face.at(u, 0, 0)[2] > oratoryAt(BODY[0], 0)[1] ? 1 : -1) * (u - SIDE);
  const niche = { u0: 0.24, u1: 1.26, y0: 66.3, y1: 67.95, arch: "flat", rise: 0.16, depth: 0.85, reveal: white }, below = { u0: 0.38, u1: 1.12, y0: 65.71, y1: 66.2, depth: 0.32, reveal: white };
  pierceWall(face, "plaster", { low, high: (u) => roof(BODY[0], flip(u)) - 0.12, openings: [niche, below], shade: white });
  for (const b of [-SIDE, SIDE]) pierceWall(wallOf(at, [BODY[0], b], [BODY[1], b], middle), "roughcast", { low, high: () => roof(0, b) - 0.12, openings: [], shade: old });
  const back = wallOf(at, [BODY[1], -SIDE], [BODY[1], SIDE], middle);
  pierceWall(back, "roughcast", { low, high: (u) => roof(BODY[1], u - SIDE) - 0.12, cuts: [SIDE], openings: [], shade: old });
  fixtureBox(face, "plaster", 0.75, 65.96, -0.33, 0.78, 0.52, 0.02, white);
  fixtureBox(face, "plaster", 0.75, 67.13, -0.86, 1.06, 1.7, 0.02, white);
  // Grille of thin bars, a third of the way into the niche; Virgin and bouquets behind it, wreath on the step.
  for (let k = 0; k <= 13; k++) { const u = 0.27 + (0.96 * k) / 13, t = (2 * (u - 0.24)) / 1.02 - 1; beam("paint", face.at(u, 66.32, -0.34), face.at(u, 67.93 - 0.16 * t * t, -0.34), 0.008, 0xa9aba8, true); }
  for (const y of [66.36, 67.0, 67.7]) beam("paint", face.at(0.25, y, -0.335), face.at(1.25, y, -0.335), 0.011, 0xa9aba8, true);
  const [sx, , sz] = face.at(0.75, 0, -0.68);
  box("aged", sx, 66.42, sz, 0.34, 0.24, 0.26, face.yaw, 0xb9b3a4);
  profile(sx, 66.54, sz, [[0.1, 0], [0.105, 0.05], [0.085, 0.3], [0.095, 0.42], [0.075, 0.5], [0.035, 0.53], [0.05, 0.58], [0.045, 0.64], [0, 0.68]], 0, "paint", 0xaeb9c4, 10);
  for (const [u, d, h, tones] of [[0.42, -0.55, 0.42, [0xb0506a, 0xc9a2a8]], [1.06, -0.52, 0.5, [0xc06a6e, 0xcdb9b0]], [0.72, -0.46, 0.3, [0xb8415a, 0xc8b04a]]]) { const [x, , z] = face.at(u, 0, d); bouquet(x, 66.3, z, h, tones); }
  box("aged", ...face.at(0.75, 65.5, 0.14), 1.5, 0.42, 0.3, face.yaw, 0xb7b3a6);
  for (const [u, d, h] of [[0.62, -0.12, 0.42], [0.9, -0.08, 0.36]]) { const [px, , pz] = face.at(u, 0, d); bouquet(px, 65.71, pz, h, [0xb35f86, 0xc9b6c4]); }
  const side = wallOf(at, [BODY[0], SIDE], [BODY[1], SIDE], middle), near = Math.hypot(side.at(0, 0, 0)[0] - at(BODY[0], SIDE)[0], side.at(0, 0, 0)[2] - at(BODY[0], SIDE)[1]) < 0.1 ? 0.2 : side.len - 0.2;
  fixtureBox(side, "paint", near, 67.05, 0.012, 0.2, 0.28, 0.02, 0x2f3331);
  valances(roof);
  letterBox();
  guardRail();
}

/** Bunch of flowers in a pot, at a given level. */
function bouquet(x, y, z, height, tones) {
  profile(x, y, z, [[0.06, 0], [0.085, 0.13], [0.075, 0.14]], 0, "paint", 0x6d4a3c, 10);
  plantFlower("mum", x, y + 0.1, z, { size: 0.45 + height * 0.45, yaw: height * 40, tints: tones, seed: Math.round(height * 90) });
}

/** Boards under the edges of the roof, sawn in waves; those of the gable follow its slopes. */
function valances(roof) {
  const shade = color(0x7d5c50), wave = (t) => 0.13 + 0.035 * Math.cos(t * Math.PI * 2);
  const run = (from, to, waves, level) => {
    const e = wallOf(oratoryAt, from, to, [0, 0]), n = waves * 8;
    for (let k = 0; k < n; k++) {
      const [u, w] = [(e.len * k) / n, (e.len * (k + 1)) / n], [y, h] = [level(u / e.len) - 0.07, level(w / e.len) - 0.07];
      slab(e, [[u, y - wave((k * waves) / n) - 0.05], [w, h - wave(((k + 1) * waves) / n) - 0.05], [w, h], [u, y]], -0.09, -0.065, shade);
    }
  };
  run([EDGE[0], -HALF], [EDGE[0], HALF], 5, () => EAVE);
  for (const s of [-HALF, HALF]) run([EDGE[0], s], [EDGE[1], s], 7, () => EAVE);
  run([EDGE[1], -HALF], [EDGE[1], HALF], 6, (t) => roof(EDGE[1], (t * 2 - 1) * HALF));
}

/** Letter box of dark boards on its post, under a small roof of stone slabs. */
function letterBox() {
  const [x, z] = oratoryAt(-0.75, -1.12), y = ground(x, z), yaw = Math.atan2(0.316, 0.949);
  beam("timber", [x, y - 0.1, z], [x, y + 0.96, z], 0.075, 0x86735e, true);
  box("timber", x, y + 1.18, z, 0.46, 0.5, 0.36, yaw, 0x4d4037);
  const e = segment(oratoryAt(-1.05, -1.32), oratoryAt(-0.45, -1.32), 1);
  // Two courses of small slabs on boards, open under the ridge.
  const corner = (u, side) => e.at(u, side ? y + 1.42 : y + 1.6, -0.2 + 0.27 * side), { batches } = getBuildingContext(), far = e.len + 0.04, dark = color(0x4d4037);
  for (const s of [-1, 1]) stoneSlabs([corner(-0.04, s), corner(far, s), corner(far, 0), corner(-0.04, 0)], MOSSY, { gauge: 0.13, thick: 0.014, seed: 45 + s });
  for (const u of [0.05, e.len - 0.05]) batches.timber.tri(corner(u, -1), corner(u, 1), corner(u, 0), dark, [[0, 0], [1, 0], [0.5, 1]]);
}

/** Low rail of round wood on two posts, on the bank to the south of the oratory (wpDFqY, IHmXat). */
function guardRail() {
  const [a, b] = [[226.08, 34.55], [226.97, 35.15]], level = Math.max(ground(...a), ground(...b)) + 0.52, wood = 0xa39a86;
  for (const [x, z] of [a, b]) beam("timber", [x, ground(x, z) - 0.35, z], [x, level + 0.17, z], 0.052, wood, true);
  const at = (t) => [a[0] + (b[0] - a[0]) * t - 0.055, level, a[1] + (b[1] - a[1]) * t + 0.082];
  beam("timber", at(-0.22), at(1.22), 0.05, 0xada48f, true);
}

/** Garden house: its walls stand inside the roof, 5.28 m by 4.3. */
const WIDE = 5.28, LONG = 4.3, W = 0.45, E = 4.83, FRONT = 0.75, BACK = 4.0;

function gardenHouse() {
  const at = hutAt, roof = (u) => 70 + 0.436 * (WIDE / 2 - Math.abs(u - WIDE / 2)), across = (x, z) => 0.9 * (x - 222) + 0.436 * (z - 18.2), plan = (list) => list.map((p) => at(...p)), half = WIDE / 2, middle = [half, 2.4];
  roofing([
    [plan([[0, 0], [half, 0], [half, LONG], [0, LONG]]), (x, z) => 70 + 0.436 * across(x, z), "tiles", 0x96604c],
    [plan([[half, 0], [WIDE, 0], [WIDE, LONG], [half, LONG]]), (x, z) => 70 + 0.436 * (WIDE - across(x, z)), "tiles", 0x7f5c44],
  ], flatUv(at), { fascia: 0x7d3c36, timber: 0x9a7550, gutters: false });
  const shade = color(0xc9c5b6), low = () => FLOOR - 0.3, top = (u) => roof(u) - 0.12, reveal = shade;
  const front = wallOf(at, [W, FRONT], [E, FRONT], middle), door = { u0: 1.1, u1: 1.95, y0: FLOOR + 0.05, y1: 69.62, depth: 0.14, reveal, solid: true }, window = { u0: 2.4, u1: 3.75, y0: 68.76, y1: 69.62, depth: 0.12, reveal, solid: true }, vent = { u0: 2.22, u1: 2.47, y0: 70.15, y1: 70.34, depth: 0.2, reveal, solid: true };
  pierceWall(front, "plaster", { low, high: (u) => top(u + W), cuts: [half - W], openings: [door, window, vent], shade });
  pierceWall(wallOf(at, [W, BACK], [E, BACK], middle), "plaster", { low, high: (u) => top(u + W), cuts: [half - W], openings: [], shade });
  const east = wallOf(at, [E, FRONT], [E, BACK], middle), slit = { u0: 0.45, u1: 0.88, y0: 68.75, y1: 69.62, depth: 0.12, reveal, solid: true };
  pierceWall(east, "plaster", { low, high: () => top(E), openings: [slit], shade });
  pierceWall(wallOf(at, [W, FRONT], [W, BACK], middle), "plaster", { low, high: () => top(W), openings: [], shade });
  const back = (e, d) => ({ ...e, at: (u, y, q) => e.at(u, y, q - d) });
  leaf(back(front, 0.13), door.u0 + 0.02, door.u1 - 0.02, door.y0, door.y1 - 0.02, 0x8f4a33);
  for (const [e, h, panes] of [[front, window, 2], [east, slit, 1]]) {
    const u = (h.u0 + h.u1) / 2, y = (h.y0 + h.y1) / 2, w = h.u1 - h.u0, tall = h.y1 - h.y0;
    fixtureBox(e, "glass", u, y, -0.1, w - 0.04, tall - 0.04, 0.012, 0x3f4a48);
    for (let k = 0; k <= panes; k++) fixtureBox(e, "timber", h.u0 + 0.035 + ((w - 0.07) * k) / panes, y, -0.075, 0.07, tall, 0.05, 0x7a5a3c);
    for (const v of [h.y0 + 0.035, h.y1 - 0.035]) fixtureBox(e, "timber", u, v, -0.078, w - 0.14, 0.07, 0.05, 0x7a5a3c);
  }
  // Round purlins that carry the overhang of the front.
  for (const u of [0.8, half, WIDE - 0.8]) { const [x, z] = at(u, 0.12), [p, q] = at(u, FRONT + 0.05), y = roof(u) - 0.26; beam("timber", [x, y, z], [p, y, q], 0.085, 0x8d6c4a, true); }
  gate();
}

/** Gate of two steel leaves between the corner of the house and a concrete post. */
function gate() {
  const a = hutAt(E + 0.02, FRONT + 0.15), b = [227.62, 22.5], e = segment(a, b, 1), steel = 0x5a5650, y = FLOOR + 0.06, half = e.len / 2;
  box("aged", b[0], FLOOR + 0.6, b[1], 0.22, 1.8, 0.22, e.yaw, 0xbdb9ad);
  for (const [p, q] of [[0.1, half - 0.02], [half + 0.02, e.len - 0.16]]) {
    fixtureBox(e, "paint", (p + q) / 2, y + 0.24, 0, q - p, 0.42, 0.012, steel);
    for (const h of [0.03, 0.46, 1.08]) beam("paint", e.at(p, y + h, 0), e.at(q, y + h, 0), 0.03, steel);
    const n = Math.round((q - p) / 0.13);
    for (let k = 0; k <= n; k++) beam("paint", e.at(p + ((q - p) * k) / n, y + (k % n ? 0.46 : 0), 0), e.at(p + ((q - p) * k) / n, y + 1.22, 0), k % n ? 0.011 : 0.019, steel, true);
  }
}

export function addWayside() {
  oratory();
  gardenHouse();
  const line = LANE_STONES.map(([x, z]) => [x, z]);
  rubbleWall(line, { width: 0.45, shade: 0xa3a5a4, cap: 0xa09f9a, seed: 57, topAt: (x, z) => {
    let best = null;
    for (let k = 1; k < LANE_STONES.length; k++) {
      const [p, q] = [LANE_STONES[k - 1], LANE_STONES[k]], l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, t = Math.min(1, Math.max(0, ((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / l2)), d = Math.hypot(p[0] + t * (q[0] - p[0]) - x, p[1] + t * (q[1] - p[1]) - z);
      if (!best || d < best[0]) best = [d, p[2] + t * (q[2] - p[2])];
    }
    return best[1];
  } });
}
