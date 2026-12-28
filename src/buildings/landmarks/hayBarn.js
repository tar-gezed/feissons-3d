// Hay barn 9 and its open wing 136 on the Route du Couvent, from the panoramas 2SNm3K, pA-qMT and inScsJ (October 2024)
// solved on the corners of the LiDAR roofs. Rubble walls half a metre behind the eaves, lime left on the front, drying
// gallery closed with old boards, roof carried by an open frame. Two roofs of rusty corrugated sheets, that of the wing half a metre lower: planes of the LiDAR,
// edges and patches of bare zinc of the Savoie PCRS.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BANK_FENCE, CORNER, EAST, WING_FLOOR, WING_WEST } from "../../world/hayBarn.js";
import { getBuildingContext } from "../context.js";
import { archFace, beam, facadePanel, fixtureBox, plank, segment } from "../primitives.js";
import { rustySheets, zincPatches } from "../rustySheets.js";

const STONE = 0xdccdaf, LIME = 0xe8dfcb, OAK = 0xb6957a, OLD = 0x94765f, THICK = 0.5;
const LOFT = 47.86, NORTH_WEST = [-39.21, 61.44], NORTH_EAST = [-28.71, 58.72], WING_NORTH = [-45.05, 63.35];

/** Plan of the roofs: u along the front from the corner of the barn, v towards the road. Planes of both roofs, top of the sheets. */
const [C, D] = [0.968, 0.2507], RIDGE = 5.25, EAVE = 0.95, BACK = -6.95;
const place = (u, v) => [CORNER[0] + C * u + D * v, CORNER[1] - D * u + C * v], along = (x, z) => C * (x - CORNER[0]) - D * (z - CORNER[1]);
const barnRoof = (u) => 52.42 - 0.373 * Math.abs(u - RIDGE), wingRoof = (u) => 49.05 + 0.31 * (u + 3);

/** Sheets of a roof on their battens: from `u0`, the high side, to `u1`. */
function sheets(level, u0, u1, v0, more) {
  const way = Math.sign(u1 - u0), run = Math.abs(u1 - u0), long = v0 - BACK, at = (d, t, h) => { const u = u0 + way * d, [x, z] = place(u, v0 - t); return [x, level(u) + h, z]; };
  rustySheets(at, run, long, more);
  for (let k = 0, n = Math.round(run / 0.8); k <= n; k++) { const d = mix(0.12, run - 0.1, k / n); beam("timber", at(d, 0.06, -0.045), at(d, long - 0.06, -0.045), 0.06, OLD); }
}

const flat = (p) => [p[0], p[2]];
const lowest = (e, a, b, d) => Math.min(...[a, (a + b) / 2, b].map((u) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); })) - 0.25;

/** Wall with its two faces, its top and its ends; `bands` are [from, to, foot, head, material, shade] along the outer face. */
function wall(p, q, orient, head, bands, { ends = [true, true] } = {}) {
  const { batches } = getBuildingContext(), e = segment(p, q, orient), low = lowest(e, 0, e.len, 0.2);
  for (const [a, b, y0, y1, mat, shade] of bands ?? [[0, e.len, low, head, "stone", STONE]]) facadePanel(e, mat, a, b, y0 ?? low, y0 ?? low, y1, y1, color(shade));
  const back = segment(flat(e.at(e.len, 0, -THICK)), flat(e.at(0, 0, -THICK)), orient);
  facadePanel(back, "stone", 0, back.len, low, low, head, head, color(STONE));
  [[0, 1], [e.len, -1]].forEach(([u, side], k) => {
    if (!ends[k]) return;
    const end = segment(flat(e.at(u, 0, 0)), flat(e.at(u, 0, -THICK)), orient * side);
    facadePanel(end, "stone", 0, THICK, low, low, head, head, color(STONE));
  });
  const top = [e.at(0, head, 0), e.at(e.len, head, 0), e.at(e.len, head, -THICK), e.at(0, head, -THICK)], up = (top[1][0] - top[0][0]) * (top[2][2] - top[0][2]) - (top[1][2] - top[0][2]) * (top[2][0] - top[0][0]) < 0;
  batches.rock.quad(...(up ? top : top.reverse()), color(0xa39e92), [[0, 0], [e.len, 0], [e.len, THICK], [0, THICK]]);
  return e;
}

export function addHayBarn() {
  const roof = (e, u, d) => { const [x, , z] = e.at(u, 0, d); return barnRoof(along(x, z)) - 0.22; };
  sheets(barnRoof, RIDGE, -1.4, EAVE, { seed: 3, cap: 0.34, bare: zincPatches([[0.35, 1.05, 0.1, 1.3, 0.8], [0.3, 1, 2, 2.5, 0.7], [0.35, 1.05, 3, 4.1, 0.85], [0.3, 1.1, 5.3, 6.4, 0.85], [0.4, 1, 6.9, 7.5, 0.6], [3, 3.9, 5, 5.45, 0.75], [1.2, 2.6, 0, 0.25, 0.6]]) });
  sheets(barnRoof, RIDGE, 11.85, EAVE, { seed: 8, cap: 0.34, bare: zincPatches([[0.2, 2.6, 7.3, 7.7, 0.6], [2.1, 3.1, 2.4, 3.5, 0.8], [2.7, 3.3, 4.4, 5.2, 0.7], [0.4, 3, 1.5, 1.7, 0.45], [0.5, 2.9, 5.5, 5.65, 0.4], [4.5, 4.8, 6.4, 7.2, 0.6]]) });
  const high = LOFT - 0.12;
  const front = segment(CORNER, EAST, -1), w = front.len, low = lowest(front, 0, w, 0.2), door = [2.46, 3.3], top = low + 0.25 + 1.95;
  // Rubble corner up to the roof plate, whitewash worn off on both sides of the boards.
  const quoin = 1.25, limed = getBuildingContext().batches.limed ? "limed" : "plaster";
  wall(CORNER, EAST, -1, high, [[0, quoin, null, high, "stone", STONE], [quoin, 6.2, null, high, limed, LIME], [6.2, w, null, high, "stone", STONE]], { ends: [false, true] });
  wall(CORNER, NORTH_WEST, 1, 48.75, null, { ends: [true, true] });
  wall(NORTH_WEST, NORTH_EAST, 1, high, null, { ends: [false, false] });
  wall(EAST, NORTH_EAST, -1, high, null, { ends: [false, false] });
  // The corner goes on above the loft floor.
  const pier = segment(CORNER, front.at(quoin, 0, 0).filter((_, k) => k !== 1), -1);
  facadePanel(pier, "stone", 0, quoin, high, high, 48.75, 48.75, color(STONE));
  facadePanel(segment(flat(front.at(quoin, 0, 0)), flat(front.at(quoin, 0, -THICK)), -1), "stone", 0, THICK, high, high, 48.75, 48.75, color(STONE));

  const sill = ground(...flat(front.at((door[0] + door[1]) / 2, 0, 0.2))) + 0.05;
  archFace(front, (door[0] + door[1]) / 2, sill, door[1] - door[0], Math.min(1.9, top - sill), "timber", 0xb3a996, 0.02);
  for (let k = 0; k < 5; k++) fixtureBox(front, "timber", door[0] + 0.09 + k * 0.165, sill + 0.76, 0.035, 0.155, 1.5, 0.03, [0x9a6a58, 0x8d5f50, 0xa27462][k % 3]);
  for (const y of [0.3, 1.2]) fixtureBox(front, "timber", (door[0] + door[1]) / 2, sill + y, 0.06, 0.8, 0.09, 0.03, 0x7d5446);
  fixtureBox(front, "paint", 2.82, 46.62, 0.012, 0.46, 0.92, 0.02, 0x241f1b);
  for (const s of [-1, 1]) fixtureBox(front, "timber", 2.82 + s * 0.25, 46.62, 0.03, 0.07, 1, 0.05, 0x8b725d);
  fixtureBox(front, "timber", 2.82, 47.14, 0.04, 0.72, 0.1, 0.07, 0x8b725d);

  loft(front, w);
  gallery(front, w);
  frame(front, w, (u, d) => roof(front, u, d));
  frame(segment(NORTH_WEST, NORTH_EAST, 1), w, (u, d) => roof(segment(NORTH_WEST, NORTH_EAST, 1), u, d), true);
}

/** Floor of the hay loft, seen from below under the gallery and from above through the open frame. */
function loft(front, w) {
  const { batches } = getBuildingContext(), back = -6.45, rows = 8;
  for (let k = 0; k < rows; k++) {
    const d0 = mix(0.05, back, k / rows), d1 = mix(0.05, back, (k + 1) / rows), tone = color(OLD).multiplyScalar(0.86 + 0.3 * ((k * 5) % 7) / 6);
    const p = (u, d, y) => front.at(u, y, d);
    batches.timber.quad(p(0.1, d0, LOFT), p(w - 0.1, d0, LOFT), p(w - 0.1, d1, LOFT), p(0.1, d1, LOFT), tone, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    batches.timber.quad(p(0.1, d1, LOFT - 0.06), p(w - 0.1, d1, LOFT - 0.06), p(w - 0.1, d0, LOFT - 0.06), p(0.1, d0, LOFT - 0.06), tone, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
}

/** Narrow floor on the ends of the joists; old boards nailed from it down to a ledge. */
function gallery(front, w) {
  const OUT = 0.62, from = 0.75, boards = 3.35, foot = 45.02;
  for (let u = from + 0.35; u < w; u += 1.32) beam("timber", front.at(u, LOFT - 0.16, -0.3), front.at(u, LOFT - 0.16, OUT + 0.2), 0.2, OAK, false, 0.17);
  for (let k = 0; k < 4; k++) {
    const d = 0.1 + k * 0.17;
    plank("timber", front.at(from + 0.09 * ((k * 7) % 4), LOFT - 0.03, d), front.at(w + 0.06 * ((k * 5) % 3), LOFT - 0.03, d), 0.155, 0.045, [0xa08a72, 0x917c66, 0xab957d, 0x89745f][k]);
  }
  for (let u = boards + 0.2; u < w + 0.1; u += 1.75) {
    const a = Math.min(u, w - 0.08);
    beam("timber", front.at(a, foot, 0), front.at(a, foot, OUT + 0.02), 0.12, OAK);
    beam("timber", front.at(a, foot, OUT - 0.06), front.at(a, LOFT - 0.1, OUT - 0.06), 0.11, OAK);
  }
  plank("timber", front.at(boards - 0.1, foot + 0.02, OUT - 0.02), front.at(w, foot + 0.02, OUT - 0.02), 0.26, 0.05, 0x9c876f);
  for (const y of [45.5, 47]) beam("timber", front.at(boards, y, OUT - 0.06), front.at(w, y, OUT - 0.06), 0.09, OAK);
  // A grey door that closed the gallery, then red-brown boards of unequal height.
  for (let k = 0; k < 5; k++) fixtureBox(front, "timber", boards + 0.1 + k * 0.185, 46.2, OUT, 0.175, 2.1, 0.03, [0xc9bfb2, 0xbdb2a4, 0xd1c8bc][k % 3]);
  for (const y of [45.5, 46.25, 47]) fixtureBox(front, "timber", boards + 0.47, y, OUT + 0.03, 0.9, 0.1, 0.03, 0xb7ab9c);
  for (let u = boards + 1.05, k = 0; u < w; k++) {
    const chance = (s) => (Math.abs(Math.sin(k * 91.7 + s * 47.3) * 3571.3)) % 1, width = 0.19 + 0.07 * chance(1), head = 47.66 - 0.3 * chance(2) * chance(3);
    fixtureBox(front, "timber", u + width / 2, (foot + head) / 2 + 0.03, OUT + 0.012 * (k % 2), width - 0.014, head - foot, 0.028, [0xa87c69, 0x96705f, 0xb48c79, 0x8d6d60, 0xa3897a][Math.floor(chance(4) * 5)]);
    u += width;
  }
}

/** Open frame under one end of the roof: sill, posts, tie beam, struts and rafters. */
function frame(e, w, roof, plain = false) {
  const d = -0.22, posts = plain ? [0.1, 3.6, 7.2, w - 0.1] : [0.62, 2.35, 4.1, 5.5, 7.1, 8.9, w - 0.1], tie = 48.95;
  beam("timber", e.at(plain ? 0 : 0.45, LOFT + 0.12, d), e.at(w, LOFT + 0.12, d), 0.2, OAK);
  for (const u of posts) {
    const y = roof(u, d) - 0.12;
    if (y > LOFT + 0.4) beam("timber", e.at(u, LOFT + 0.1, d), e.at(u, y, d), 0.15, OAK);
  }
  beam("timber", e.at(0.05, tie, d + 0.05), e.at(w - 0.05, tie, d + 0.05), 0.22, OAK, false, 0.2);
  // Principal rafters just under the sheets, from each side to the ridge.
  const n = 24, levels = Array.from({ length: n + 1 }, (_, k) => roof((w * k) / n, d)), peak = levels.indexOf(Math.max(...levels));
  beam("timber", e.at(0.05, levels[0] - 0.08, d), e.at((w * peak) / n, levels[peak] - 0.08, d), 0.16, OAK);
  beam("timber", e.at((w * peak) / n, levels[peak] - 0.08, d), e.at(w - 0.05, levels[n] - 0.08, d), 0.16, OAK);
  if (plain) return;
  // Common rafters, seen from the road under the overhang and through the frame.
  for (const back of [0.42, -1.15, -2.1, -3.05, -4]) {
    const y = (u) => roof(u, back) + 0.05;
    beam("timber", e.at(-1.3, y(-1.3), back), e.at((w * peak) / n, y((w * peak) / n), back), 0.13, OLD);
    beam("timber", e.at((w * peak) / n, y((w * peak) / n), back), e.at(w + 0.9, y(w + 0.9), back), 0.13, OLD);
  }
  beam("timber", e.at(2.35, tie, d), e.at((w * peak) / n - 0.5, roof((w * peak) / n - 0.5, d) - 0.2, d), 0.12, OAK);
  beam("timber", e.at(8.9, tie, d), e.at((w * peak) / n + 0.5, roof((w * peak) / n + 0.5, d) - 0.2, d), 0.12, OAK);
}

/** Open wing: low rubble wall level with the lawn behind it, posts and rail on the wall, boards at the back. */
export function addHayWing() {
  const at = (e, u, d) => { const [x, , z] = e.at(u, 0, d); return wingRoof(along(x, z)) - 0.21; };
  // One sheet of clear plastic lights the wing.
  sheets(wingRoof, -0.7, -6.6, 0.4, { seed: 5, bare: zincPatches([[1.1, 2.85, 2.75, 4.25, 1.3], [1, 1.55, 0, 1.9, 0.5]]) });
  const front = wall(WING_WEST, CORNER, -1, WING_FLOOR + 0.06, null, { ends: [true, false] }), w = front.len, base = WING_FLOOR + 0.05, d = -0.2;
  for (const [u, from] of [[0.1, base], [2, 46.78], [3.65, 46.6], [w - 0.14, base]]) beam("timber", front.at(u, from, d), front.at(u, at(front, u, d) - 0.05, d), 0.16, OAK);
  beam("timber", front.at(0, at(front, 0.02, d) - 0.12, d), front.at(w, at(front, w - 0.02, d) - 0.12, d), 0.17, OAK);
  beam("timber", front.at(0.1, 46.95, d), front.at(w - 0.1, 46.5, d), 0.17, OAK);
  beam("timber", front.at(0.12, 45.85, d), front.at(1.35, 46.85, d), 0.12, OAK);
  beam("timber", front.at(0.3, at(front, 0.3, d) - 0.2, d), front.at(0.95, 46.88, d), 0.11, OAK);
  beam("timber", front.at(w - 0.2, 45.15, d), front.at(w - 1.45, 46.6, d), 0.12, OAK);
  beam("timber", front.at(w - 0.95, 46.55, d), front.at(w - 0.2, 47.35, d), 0.11, OAK);
  for (const back of [0.35, -1, -1.9, -2.8, -3.7]) beam("timber", front.at(-0.8, at(front, -0.8, back) + 0.03, back), front.at(w - 0.05, at(front, w - 0.05, back) + 0.03, back), 0.12, OLD);
  // Slates and planks left flat on the wall head hide its joint with the floor.
  for (const [a, b, off, tone] of [[0.4, 2.3, -0.1, 0xa8a195], [1.7, 4.1, -0.28, 0x9b8f80], [3.6, w - 0.5, -0.12, 0xb0a99d]]) plank("timber", front.at(a, base + 0.05, off), front.at(b, base + 0.05, off - 0.05), 0.2, 0.04, tone);

  const west = segment(WING_NORTH, WING_WEST, -1), W = west.len, foot = (u) => { const [x, , z] = west.at(u, 0, -0.05); return ground(x, z) - 0.15; };
  for (const u of [0.08, 2.1]) beam("timber", west.at(u, foot(u), -0.1), west.at(u, at(west, u, -0.1), -0.1), 0.17, OLD);
  beam("timber", west.at(0, at(west, 0.05, -0.1) - 0.1, -0.1), west.at(W, at(west, W - 0.05, -0.1) - 0.1, -0.1), 0.19, OLD);
  for (let k = 0; k < 6; k++) {
    const u = W - 0.3 - k * 0.2, y = foot(u);
    fixtureBox(west, "timber", u, y + 1.35 - k * 0.03, -0.02 + (k % 2) * 0.035, 0.17, 2.7 - k * 0.06, 0.03, [0x5a463a, 0x7a6250, 0x4d3c32][k % 3]);
  }
  // Boards that close the north side, seen from both sides.
  const north = segment(WING_NORTH, NORTH_WEST, 1), inside = segment(NORTH_WEST, WING_NORTH, 1), low = lowest(north, 0, north.len, 0.05);
  const eave = (u) => at(north, u, -0.05);
  for (let k = 0; k < 4; k++) {
    const a = (north.len * k) / 4, b = (north.len * (k + 1)) / 4;
    facadePanel(north, "timber", a, b, low, low, eave(a), eave(b), color(0x7a5a48));
    facadePanel(inside, "timber", north.len - b, north.len - a, low, low, eave(b), eave(a), color(0x8a5f4c), 0.04);
  }
  for (const h of [46.6, 47.6]) beam("timber", inside.at(0.2, h, 0.12), inside.at(inside.len - 0.1, h - (h > 47 ? 0.2 : 0), 0.12), 0.1, OLD);
}

/** Rough stakes and wire mesh on the bank above the road. */
export function addBankFence() {
  const stakes = [];
  for (let i = 1; i < BANK_FENCE.length; i++) {
    const [ax, az] = BANK_FENCE[i - 1], [bx, bz] = BANK_FENCE[i], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 1.8);
    for (let k = i > 1 ? 1 : 0; k <= n; k++) stakes.push([mix(ax, bx, k / n), mix(az, bz, k / n)]);
  }
  stakes.forEach(([x, z], k) => {
    const y = ground(x, z), lean = 0.05 * Math.sin(k * 2.7);
    beam("timber", [x, y - 0.2, z], [x + lean, y + 1.02 + 0.09 * Math.sin(k * 5.1), z + lean * 0.6], 0.075, [0xa29a8c, 0x90877a, 0xaea698][k % 3], true);
    if (!k) return;
    const [px, pz] = stakes[k - 1], low = ground(px, pz);
    for (const h of [0.12, 0.32, 0.52, 0.72, 0.92]) beam("paint", [px, low + h, pz], [x, y + h, z], 0.006, 0x4c554c, true);
  });
}

/** Leaning wicket of grey pales between the end of the yard wall and the wing. */
export function addYardWicket() {
  const e = segment([-43.95, 70.85], [-43.8, 69.35], -1), foot = (u) => { const [x, , z] = e.at(u, 0); return ground(x, z); };
  for (let k = 0; k < 9; k++) {
    const u = 0.06 + k * 0.17;
    fixtureBox(e, "timber", u, foot(u) + 0.52, 0, 0.085, 0.95 + 0.05 * ((k * 3) % 4), 0.025, [0xa99f92, 0x978c7f, 0xb3aa9d][k % 3]);
  }
  for (const h of [0.28, 0.78]) beam("timber", e.at(0, foot(0) + h, 0.03), e.at(e.len, foot(e.len) + h, 0.03), 0.06, 0x8f8578);
  for (const u of [0, e.len]) beam("timber", e.at(u, foot(u) - 0.2, 0.05), e.at(u, foot(u) + 1.08, 0.05), 0.1, 0x80756a);
}
