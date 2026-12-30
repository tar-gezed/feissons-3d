// House 102 (« 150 »): larch boards laid flat, weathered to grey at the back, anthracite joinery and panels, steel roof with wide overhangs, deck on posts over
// the garage. North gable and east side from the photographs p75, p78 and p83 of December 2026, valley gable and west side from the panoramas lVZC,
// oIJi and rIJn of 2024; the old shed of boards at its corner from p78 and p83.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARAGE, larchCubeAt } from "../../world/larchCube.js";
import { casing, lying, worn } from "../boardFronts.js";
import { roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { beam, box, plank, segment } from "../primitives.js";
import { skyward, tvAerial } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { getBuildingContext } from "../context.js";
import { castSlab } from "../trough.js";

/** Walls: half width, valley gable, back; bay left open under the south-west corner. */
const HALF = 5.33, S = 1.4, N = 9.97, BAY = { u: -1.9, v: 5.2 };
const FLOOR = 72.9, DECK = 72.72, EAVE = 6.35, RUN = [-0.05, 11.05];
const slope = (u) => 80.17 - 0.504 * Math.abs(u), under = (u) => slope(u) - 0.24;
// The boards have turned golden on the valley side, they are still red on the meadow (photograph 117 of Christmas 2026).
const LARCH = color(0xc08436).multiplyScalar(1.5), RED = color(0xb0603c).multiplyScalar(1.5), PALE = color(0xcaa06a).multiplyScalar(1.85), SILVER = color(0xaa9678).multiplyScalar(1.85), SOFFIT = color(0xc88a3e).multiplyScalar(1.45), REVEAL = color(0xb07a48).multiplyScalar(1.3), OLD = color(0x9a8c78).multiplyScalar(1.15);
const BACKING = 0x2c2018, SASH = 0x2f353a, PANEL = 0x3b434a, ZINC = 0x646e74, STEEL = 0x3d4448, SHEET = 0x3c4550, CONCRETE = 0xb9b3a4;
const at = (u, v, y) => { const [x, z] = larchCubeAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...larchCubeAt(u, v)) - 0.3;
const f = planSides(larchCubeAt, { across: [-HALF, HALF], along: [N, S] }), north = f.north(N), south = f.south(S), east = f.east(HALF), west = f.west(-HALF);
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.2, ...more }), solid = { solid: true };

/** Anthracite frame and pane at the back of a deep reveal; `top` may slope, `bars`: uprights over the level `from`, `rail`: level of the cross bar,
 * `back`: side that carries a sloping pane. */
function pane(s, h, { bars = [], from = h.y0, rail = null, back = null } = {}) {
  const d = -0.13, w = 0.06, [a, b] = [h.a, h.b], high = h.arch ? (t) => mix(h.arch[0][1], h.arch[1][1], (t - a) / (b - a)) : () => h.y1, put = (t, y, wide, tall) => s.put("paint", t, y, d, wide, tall, 0.07, SASH);
  if (h.arch) back.panel("glass", a, b, h.y0, high, 0x46545e);
  else s.put("glass", (a + b) / 2, (h.y0 + h.y1) / 2, d - 0.02, b - a - 0.02, h.y1 - h.y0 - 0.02, 0.012, 0x46545e);
  for (const t of [a + w / 2, b - w / 2]) put(t, (h.y0 + high(t)) / 2, w, high(t) - h.y0);
  for (const t of bars) put(t, (from + high(t)) / 2, w * 1.5, high(t) - from);
  put((a + b) / 2, h.y0 + w / 2, b - a, w);
  if (rail) put((a + b) / 2, rail, b - a, w * 1.4);
  if (h.arch) plankAlong(s, a, b, high, d, w);
  else put((a + b) / 2, h.y1 - w / 2, b - a, w);
}
/** Head of a frame under a sloping lintel. */
const plankAlong = (s, a, b, high, d, w) => plank("paint", s.point(a, high(a) - w / 2, d), s.point(b, high(b) - w / 2, d), 0.07, w, SASH);

/** Boards of the back: grey where the snow lies against them, golden higher up, one here and there still red (photograph 98). */
function weathered(y) {
  const t = Math.max(0, Math.min(1, (y - 73) / 2.4)), s = Math.max(0, Math.min(1, (y - 75.8) / 1.8));
  const board = SILVER.clone().lerp(PALE, t).lerp(LARCH, s * 0.8).multiplyScalar(1.28);
  return noise(Math.floor(y / 0.134) * 3.7) > 0.84 ? board.lerp(RED, 0.55) : board;
}

/** Lying boards on a dark backing between two levels, their openings lined with larch. */
function clad(s, a, b, low, high, holes, shade, seed) {
  s.panel("paint", a, b, low, high, BACKING, holes.map((h) => ({ reveal: REVEAL, ...h })), a < 0 && b > 0 ? [0] : []);
  const cut = holes.map((h) => ({ ...h, a: h.a - 0.004, b: h.b + 0.004 }));
  lying(s, a, b, low, high, cut, shade, { high: 0.134, seed });
}

function backGable() {
  // Dark strip from the door to the roof: door, panel, window, panel.
  const strip = [-2.5, -1.63], door = opening(...strip, FLOOR + 0.1, 75.1, solid), upper = opening(...strip, 76.75, 77.88);
  const holes = [door, upper, opening(1.7, 2.52, 75.7, 77.8), opening(0.9, 1.48, 77.1, 77.82), opening(-1.46, -0.88, 77.14, 77.86), opening(0.88, 1.42, 74.38, 75.05), opening(-1.5, -0.94, 74.42, 75.08)];
  clad(north, -HALF, HALF, foot(0, N + 0.3), under, holes, weathered, 1);
  for (const h of holes.slice(1)) { pane(north, h); casing(north, h, REVEAL, { wide: 0.03, out: 0.03, ears: 0 }); }
  const mid = (strip[0] + strip[1]) / 2, w = strip[1] - strip[0], panel = (y0, y1) => north.put("paint", mid, (y0 + y1) / 2, 0.035, w, y1 - y0, 0.03, PANEL);
  panel(door.y1, upper.y0);
  north.panel("paint", ...strip, upper.y1, (u) => under(u) - 0.02, PANEL);
  panel(upper.y1, under(strip[0]) - 0.05);
  north.put("paint", mid, (door.y0 + door.y1) / 2, -0.12, w - 0.02, door.y1 - door.y0, 0.05, 0x2a3440);
  north.put("paint", strip[0] + 0.1, door.y0 + 1.02, -0.07, 0.13, 0.025, 0.04, 0xb8bcbc);
  castSlab(at, [[-0.95, N], [-0.95, N + 1.15], [-3.1, N + 1.15], [-3.1, N]], () => FLOOR - 0.1, FLOOR - 0.6, CONCRETE, 3);
}

function sides() {
  const french = opening(2.3, 4.27, FLOOR + 0.12, 75.1, solid), small = opening(6.45, 7.52, 74.02, 75.06);
  clad(east, S, N, FLOOR - 0.15, under(HALF), [french, small], RED, 31);
  pane(east, french, { bars: [3.28] });
  pane(east, small);
  for (const h of [french, small]) casing(east, h, REVEAL, { wide: 0.03, out: 0.03, ears: 0, foot: !h.solid });
  east.panel("plaster", S, N, (v) => foot(HALF + 0.2, v), FLOOR - 0.15, CONCRETE);
  // Two blocks for a step before the glazed door.
  castSlab(at, [[HALF, 4.5], [HALF, 2.1], [HALF + 0.7, 2.1], [HALF + 0.7, 4.5]], () => FLOOR + 0.02, foot(HALF + 0.4, 3.3), 0x9c8e7a, 4);
  const slit = opening(6.75, 7.28, 74.4, 75.05), wide = opening(3.55, 5.5, 74.2, 75.06);
  clad(west, S, N, FLOOR - 0.15, under(HALF), [slit, wide], LARCH, 47);
  pane(west, slit);
  pane(west, wide, { bars: [4.5] });
  for (const h of [slit, wide]) casing(west, h, REVEAL, { wide: 0.03, out: 0.03, ears: 0 });
  // Basement: wall down to the bank, low parapet beside the open bay.
  west.panel("plaster", BAY.v, N, (v) => Math.min(foot(-HALF - 0.2, v), FLOOR - 0.3), FLOOR - 0.15, CONCRETE);
  for (const s of [west, f.east(-HALF + 0.2)]) s.panel("plaster", 2.0, BAY.v, GARAGE - 0.3, 71.35, CONCRETE);
  plank("paint", at(-HALF + 0.1, 2, 71.35), at(-HALF + 0.1, BAY.v, 71.35), 0.24, 0.03, 0xaaa496);
  f.south(2.0).panel("plaster", -HALF, -HALF + 0.2, GARAGE - 0.3, 71.35, CONCRETE);
}

function valleyGable() {
  const lintel = (a, b, foot, l, r) => ({ ...opening(a, b, foot, Math.max(l, r)), arch: [[a, l], [b, r]] }), sill = 75.95;
  const lofts = [lintel(-3.85, -1.76, sill, 77.2, 78.24), lintel(0.2, 1.46, sill, 79.0, 78.38), lintel(1.8, 3.9, sill, 78.22, 77.17)], rooms = [opening(-3.85, -1.76, DECK + 0.08, 75.1, solid), opening(0.2, 1.46, DECK + 0.08, 75.1, solid), opening(1.8, 3.9, DECK + 0.08, 75.1, solid)];
  clad(south, -HALF, HALF, DECK - 0.2, under, [...lofts, ...rooms], LARCH, 61);
  for (const h of lofts) pane(south, h, { bars: [(h.a + h.b) / 2], from: 76.82, rail: 76.8, back: f.south(S + 0.15) });
  for (const h of rooms) { pane(south, h, { bars: [(h.a + h.b) / 2] }); casing(south, h, REVEAL, { wide: 0.03, out: 0.03, ears: 0, foot: false }); }
  // Zinc panels the whole height between the windows, their joints.
  const [a, b] = [-1.72, 0.15];
  south.panel("paint", a, b, DECK, (u) => under(u) - 0.03, ZINC, [], [0]);
  for (const [k, [p, q, y0, y1]] of [[a, -0.8, DECK, 75.15], [-0.79, b, DECK, 75.15], [a, b, 75.16, 75.8], [a, -0.8, 75.81, 78.7], [-0.79, b, 75.81, 78.7]].entries()) south.put("paint", (p + q) / 2, (y0 + y1) / 2, 0.045, q - p - 0.012, y1 - y0, 0.02, color(ZINC).multiplyScalar(0.97 + 0.025 * (k % 3)));
  south.put("paint", (a + b) / 2, 78.97, 0.045, b - a - 0.012, 0.5, 0.02, ZINC);
  for (const u of [-2.6, 2.85]) { south.put("paint", u, 75.55, 0.09, 0.09, 0.3, 0.09, 0x3a3e40); south.put("paint", u, 75.62, 0.05, 0.05, 0.05, 0.06, 0x3a3e40); }

  // Ground storey: garage door of four panels, glazed door, open bay with the door of the cellar at its back.
  const garage = opening(-1.1, 1.25, GARAGE, 72.08, { ...solid, depth: 0.25 }), glass = opening(1.85, 2.65, GARAGE + 0.03, 72.05, solid), top = DECK - 0.2, base = GARAGE - 0.3;
  south.panel("plaster", BAY.u, HALF, base, top, CONCRETE, [garage, glass]);
  for (let k = 0; k < 4; k++) south.put("paint", 0.075, GARAGE + 0.295 + 0.59 * k, -0.2, 2.35, 0.582, 0.04, 0x4a5052);
  pane(south, glass);
  const cellar = opening(-4.6, -3.7, GARAGE, 71.8, solid), back = f.south(BAY.v);
  back.panel("plaster", -HALF, BAY.u, base, top, CONCRETE, [cellar]);
  back.put("paint", -4.15, GARAGE + 1.04, -0.12, 0.88, 2.06, 0.05, 0x4a3c34);
  f.west(BAY.u).panel("plaster", S, BAY.v, base, top, CONCRETE);
  const lid = [at(-HALF, S, top), at(BAY.u, S, top), at(BAY.u, BAY.v, top), at(-HALF, BAY.v, top)], { batches } = getBuildingContext();
  batches.plaster.quad(...(skyward(lid) === lid ? lid.reverse() : lid), color(CONCRETE));
  beam("timber", at(-HALF + 0.12, S + 0.1, base), at(-HALF + 0.12, S + 0.1, top), 0.2, LARCH);
}

/** Deck on its posts, weathered edge beam, guard of three boards under a rail. */
function deck() {
  const front = -2.3, [a, b] = [-5.05, 5.05], rail = DECK + 1.03, count = Math.round((S - front) / 0.145), w = (S - front) / count;
  for (let k = 0; k < count; k++) plank("timber", at(a, front + w * (k + 0.5), DECK - 0.018), at(b, front + w * (k + 0.5), DECK - 0.018), w - 0.006, 0.036, worn(OLD, k * 1.7 + 3));
  for (let k = 0; k < 11; k++) { const u = mix(a + 0.2, b - 0.2, k / 10); plank("timber", at(u, S, DECK - 0.14), at(u, front + 0.1, DECK - 0.14), 0.08, 0.2, worn(LARCH, k)); }
  for (const [p, q] of [[[a - 0.06, front], [b + 0.06, front]], [[a, front], [a, S]], [[b, front], [b, S]]]) plank("timber", at(...p, DECK - 0.24), at(...q, DECK - 0.24), 0.12, 0.44, worn(OLD, p[0] + q[1]));
  for (const u of [-4.8, 1.3, 4.7]) beam("timber", at(u, front + 0.2, foot(u, front + 0.2)), at(u, front + 0.2, DECK - 0.24), 0.2, worn(PALE, u));
  const side = f.south(front + 0.04), WHITE = color(0xd8cfbe).multiplyScalar(1.6), boards = (s, p, q, seed) => { for (const [k, h] of [0.25, 0.42, 0.6].entries()) s.put("timber", (p + q) / 2, DECK + h, 0.05, q - p, 0.125, 0.028, worn(WHITE, k + seed, 0.16)); };
  const posts = Array.from({ length: 10 }, (_, k) => mix(a + 0.05, b - 0.05, k / 9));
  for (const u of posts) beam("timber", at(u, front + 0.04, DECK), at(u, front + 0.04, rail), 0.07, worn(PALE, u));
  boards(side, a, b, 1);
  plank("timber", at(a, front + 0.04, rail + 0.02), at(b, front + 0.04, rail + 0.02), 0.11, 0.04, worn(OLD, 5));
  for (const [s, u] of [[f.west(a + 0.05), a + 0.05], [f.east(b - 0.05), b - 0.05]]) {
    boards(s, front + 0.1, S - 0.08, u);
    for (const v of [-1.1, 0.1, S - 0.12]) beam("timber", at(u, v, DECK), at(u, v, rail), 0.07, worn(PALE, v + u));
    plank("timber", at(u, front, rail + 0.02), at(u, S - 0.08, rail + 0.02), 0.11, 0.04, worn(OLD, u));
  }
  // Firewood of the house, dry under the deck.
  const [p, q] = [larchCubeAt(3.0, 0.75), larchCubeAt(4.75, 0.75)], pile = segment(p, q, -1);
  logPile(pile, 0, pile.len, () => GARAGE, (t) => GARAGE + 1.05 - 0.1 * Math.sin(t * 3), 0, 1027, 0xe0c098, 0.4);
}

function roof() {
  const ring = (points) => points.map(([u, v]) => larchCubeAt(u, v)), [s, n] = RUN, uOf = (x, z) => 0.9963 * (x + 22.6) - 0.0861 * (z + 75), vOf = (x, z) => -0.0861 * (x + 22.6) - 0.9963 * (z + 75), high = (x, z) => slope(uOf(x, z));
  roofing([[ring([[0, n], [-EAVE, n], [-EAVE, s], [0, s]]), high, "paint", SHEET], [ring([[0, s], [EAVE, s], [EAVE, n], [0, n]]), high, "paint", SHEET]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: STEEL, timber: SOFFIT, gutters: 0xa0a6a6 });
  const ribs = { pan: 0.295, stops: 2.1, cap: 0x4a4f50, dark: 0x1f2426 };
  steelSheets((d, v, h) => at(-d, v, slope(d) + h), () => EAVE, s, n, ribs);
  steelSheets((d, v, h) => at(d, v, slope(d) + h), () => EAVE, s, n, { ...ribs, turned: true });
  for (const k of [-1, 1]) {
    plank("paint", at(0.09 * k, s, slope(0.09) + 0.05), at(0.09 * k, n, slope(0.09) + 0.05), 0.2, 0.014, 0x666b69);
    // Deep steel verges, larch boards under the overhangs, purlins.
    for (const [v, out] of [[s, -1], [n, 1]]) {
      const p = (u, dv, h) => at(u * k, v + dv * out, slope(u) + h);
      plank("paint", p(0, 0.05, -0.17), p(EAVE + 0.02, 0.05, -0.17), 0.024, 0.5, STEEL);
      plank("paint", p(0, -0.03, 0.055), p(EAVE + 0.02, -0.03, 0.055), 0.18, 0.02, 0x5a6266);
    }
    plank("paint", at((EAVE - 0.13) * k, s, slope(EAVE) - 0.27), at((EAVE - 0.13) * k, n, slope(EAVE) - 0.27), 0.024, 0.36, STEEL);
  }
  for (const u of [-5.15, -1.68, 0, 1.68, 5.15]) for (const [from, to] of [[S + 0.05, s + 0.14], [N - 0.05, n - 0.14]]) plank("timber", at(u, from, slope(u) - 0.38), at(u, to, slope(u) - 0.38), 0.16, 0.24, worn(SOFFIT, u + to, 0.16));
  // Two chimneys clad in steel, a small roof on four legs over each.
  for (const [u, v] of [[-0.5, 9.4], [-0.5, 2.1]]) {
    const [x, z] = larchCubeAt(u, v), put = (y, w, h, d, tone) => box("paint", x, y, z, w, h, d, 0.0862, tone), [w, d] = [0.8, 0.72];
    put(80.16, w, 1.0, d, 0x454c50);
    put(80.68, w + 0.07, 0.05, d + 0.07, 0x565e62);
    for (const p of [-1, 1]) for (const q of [-1, 1]) { const [lx, lz] = larchCubeAt(u + p * (w / 2 - 0.04), v + q * (d / 2 - 0.04)); box("paint", lx, 80.79, lz, 0.05, 0.18, 0.05, 0.0862, 0x454c50); }
    for (const p of [-1, 1]) plank("paint", at(u + p * 0.25, v - d / 2 - 0.1, 80.95), at(u + p * 0.25, v + d / 2 + 0.1, 80.95), 0.54, 0.03, 0x6a7276);
  }
  tvAerial(...(([x, z]) => [x, 80.65, z])(larchCubeAt(-1.0, 9.4)), 1.35, 0.4);
  // Rain pipes of pale steel, brought back to the corners.
  for (const k of [-1, 1]) { const line = [at((EAVE + 0.04) * k, 0.95, slope(EAVE) - 0.2), at((EAVE - 0.02) * k, 0.98, slope(EAVE) - 0.42), at((HALF + 0.09) * k, S + 0.12, slope(EAVE) - 0.72), at((HALF + 0.09) * k, S + 0.12, Math.max(foot(HALF * k, S), GARAGE) + 0.25)]; for (let i = 1; i < 4; i++) beam("paint", line[i - 1], line[i], 0.045, 0xb0b4b2, true); }
}

/** Old shed at the corner of the meadow: rough boards, two white doors, corrugated sheets held down by planks. */
function shed() {
  const [w, e, s, n] = [7.05, 9.35, 10.4, 13.2], b = planSides(larchCubeAt, { across: [w, e], along: [n, s] }), roofAt = (u, v) => 75.8 - 0.155 * (v - s), top = (v) => roofAt(0, v) - 0.05, low = (u, v) => ground(...larchCubeAt(u, v)) - 0.2, GREY = color(0x857a70).multiplyScalar(1.3), WARM = color(0xa8794c).multiplyScalar(1.3);
  for (const [side, u] of [[b.east(e), e], [b.west(w), w]]) {
    side.panel("paint", s, n, (v) => low(u, v), top, BACKING);
    lying(side, s, n, low(u, (s + n) / 2), 74.72, [], GREY, { high: 0.19, seed: u });
    for (let k = 0; k < 15; k++) { const v = mix(s, n, (k + 0.5) / 15); side.put("timber", v, (74.72 + top(v)) / 2, 0.03, (n - s) / 15 - 0.008, top(v) - 74.72, 0.026, worn(k % 4 === 1 ? GREY : WARM, k + u, 0.5)); }
  }
  const front = b.north(n), door = (a, c) => { front.put("paint", (a + c) / 2, (low(8, n) + 0.22 + top(n)) / 2, 0.03, c - a, top(n) - low(8, n) - 0.32, 0.04, 0xe2e4e2); };
  front.panel("paint", w, e, (u) => low(u, n), top(n), BACKING);
  b.south(s).panel("paint", w, e, (u) => low(u, s), top(s), BACKING);
  lying(b.south(s), w, e, low(8, s), top(s), [], GREY, { high: 0.19, seed: 9 });
  door(w + 0.16, w + 1.1);
  door(w + 1.24, e - 0.14);
  for (const u of [w + 0.07, w + 1.17, e - 0.06]) front.put("timber", u, (low(u, n) + top(n)) / 2, 0.045, 0.13, top(n) - low(u, n), 0.09, worn(GREY, u));
  // Corrugated sheets: one fold every 14 cm, both faces.
  const [u0, u1, v0, v1] = [w - 0.4, e + 0.3, s - 0.85, n + 0.45], { paint } = getBuildingContext().batches, folds = Math.round((u1 - u0) / 0.07);
  for (let k = 0; k < folds; k++) {
    const p = mix(u0, u1, k / folds), q = mix(u0, u1, (k + 1) / folds), lift = (i) => 0.02 + (i % 2 ? 0.035 : 0), quad = [at(p, v0, roofAt(p, v0) + lift(k)), at(q, v0, roofAt(q, v0) + lift(k + 1)), at(q, v1, roofAt(q, v1) + lift(k + 1)), at(p, v1, roofAt(p, v1) + lift(k))];
    paint.quad(...skyward(quad), color(0x565c60).multiplyScalar(k % 2 ? 0.92 : 1.05));
  }
  for (const v of [v0 + 0.3, (v0 + v1) / 2, v1 - 0.3]) plank("timber", at(u0 + 0.06, v, roofAt(0, v) - 0.03), at(u1 - 0.06, v, roofAt(0, v) - 0.03), 0.09, 0.07, worn(GREY, v));
  for (let k = 0; k < 6; k++) { const v = mix(v0 + 0.25, v1 - 0.35, k / 5); plank("timber", at(e - 0.25, v, roofAt(0, v) + 0.075), at(e + 0.27, v + 0.05, roofAt(0, v) + 0.075), 0.19, 0.03, worn(OLD, k)); }
}

export function addLarchCube() {
  backGable();
  sides();
  valleyGable();
  deck();
  roof();
  shed();
}
