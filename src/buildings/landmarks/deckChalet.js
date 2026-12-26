// House on the slope below the road (BD TOPO 216586885 and 6886): white walls under red-brown boards, ribbed steel roof in three gables, great deck on the valley
// side and round the south-east corner. Roofs from the IGN LiDAR (2 cm of residual), north and east sides from the panoramas xo8pdR, NcGhZi, Qy_pkq, 0NAm4D
// and CdxSmu of October 2024, valley front from two aerial photographs; west side, which no picture shows, by logic.
import { color, mix, noise } from "../../core/utils.js";
import { DECK, deckChaletAt, SLAB } from "../../world/deckChalet.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { boardGuard, lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { planSides, plankDoor, roller } from "../planSides.js";
import { beam, box, plank, shapedBaluster } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { thuja } from "../thuja.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

/** Walls of the house, of the annexe before its north gable; foot of the boards. */
const W = 0.7, E = 11.4, N = 0.6, S = 7.95, WING = 5.3, ANNEX = { w: 1.45, e: 7.6, n: -2.6 }, BOARDS = 71.08;
/** Edges of the roofs and their ridges: main one, wing to the west, annexe. */
const ROOF = { w: 0, e: 12.35, n: 0, s: 9.2 }, LOW = { w: 1.1, e: 8.25, n: -2.95, s: N - 0.02 }, RIDGE = 7.6, CREST = 4.34, BACK = 4.49;
const main = (u) => (u < RIDGE ? 70.354 + 0.487 * u : 77.712 - 0.481 * u), wing = (v) => (v < CREST ? 71.45 + 0.44 * v : 75.246 - 0.435 * v), annex = (u) => (u < BACK ? main(u) : main(BACK) - 0.4 * (u - BACK));
/** Valleys between the wing and the main roof. */
const valley = (v) => (wing(v) - 70.354) / 0.487, TIP = valley(CREST), LEFT = valley(ROOF.n), RIGHT = valley(ROOF.s);
const RENDER = 0xf1ece1, BOARD = color(0x6e3a28).multiplyScalar(1.45), SUNNY = color(0x8a4a2c).multiplyScalar(1.5), SHUTTER = color(0x9a5f38).multiplyScalar(1.45), FRAME = color(0x8a5c38).multiplyScalar(1.4), DOOR = color(0xa8643a).multiplyScalar(1.45);
const GUARD = color(0x9c9184).multiplyScalar(1.35), PLANK = color(0xa89e90).multiplyScalar(1.4), POST = color(0x5e4a3c).multiplyScalar(1.3), WAVES = color(0x8c857a).multiplyScalar(1.3);
const SHEET = 0x525e5e, CAP = 0x738080, STEEL = 0x434d4e, GUTTER = 0x6a7472, SALMON = 0xc08a72, CONCRETE = 0xb9b2a4;
const at = (u, v, y) => { const [x, z] = deckChaletAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...deckChaletAt(u, v)) - 0.3;
const f = planSides(deckChaletAt, { across: [0, 12], along: [-3, 9] });
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.22, ...more }), solid = { solid: true };

/** Folded shutter of planks with its two hinges, on the side `way` of an opening. */
function shutter(s, h, way, wide, out = 0.05) {
  const a = way > 0 ? h.b + 0.02 : h.a - 0.02 - wide, n = Math.round(wide / 0.13), w = wide / n, tall = h.y1 - h.y0;
  for (let k = 0; k < n; k++) s.put("timber", a + w * (k + 0.5), (h.y0 + h.y1) / 2, out, w - 0.006, tall, 0.03, worn(SHUTTER, k * 1.7 + h.a, 0.18));
  for (const t of [0.17, 0.83]) s.put("paint", a + wide / 2, h.y0 + t * tall, out + 0.019, wide - 0.05, 0.04, 0.012, 0x2a2420);
}

/** Window with folded shutters and its sill. */
function dressed(s, h, wide, ways = [-1, 1], n = 2) {
  sash(s, h, n, { shade: FRAME });
  for (const way of ways) shutter(s, h, way, wide);
  s.put("aged", (h.a + h.b) / 2, h.y0 - 0.035, 0.05, h.b - h.a + 0.1, 0.07, 0.16, 0xd8d2c4);
}

/** Boards as far as the roof on their dark backing. */
function clad(s, a, b, low, high, shade, holes = [], cuts = []) {
  s.panel("paint", a, b, low, high, 0x24160f, holes, cuts);
  lappedBoards(s, a, b, low, (t) => (typeof high === "function" ? high(t) : high) - 0.02, shade, { pitch: 0.17, holes, batch: "timber" });
}

function walls() {
  const under = 0.14, east = f.east(E), south = f.south(S), west = f.west(W), top = main(E) - under;
  // East: roller shutter on the deck, small window with brown shutters, boards under the eave.
  const wide = opening(5.05, 7.35, DECK + 0.05, 70.48, solid), small = opening(2.5, 3.3, 69.5, 70.6);
  east.panel("plaster", N, S, (v) => foot(E + 0.2, v), BOARDS, RENDER, [wide, small]);
  clad(east, N, S, BOARDS, top, BOARD);
  roller(east, wide.a, wide.b, wide.y0, wide.y1, SALMON);
  dressed(east, small, 0.42);

  // Valley front: render, gable of boards with its two loft doors, wing in boards beside a second roller shutter; doors on the slab under the deck.
  const front = (u) => Math.max(main(u), wing(S)) - under, turn = (wing(S) - 70.354) / 0.487, pane = opening(6.1, 6.8, 69.4, 70.4), bay = opening(8.75, 10.8, DECK + 0.05, 70.35, solid), side = opening(3.9, 5.15, DECK + 0.05, 70.5, solid);
  const lofts = [opening(6.55, 7.35, 71.3, 72.55, solid), opening(8.05, 8.85, 71.3, 72.55, solid)], lower = [opening(3.3, 4.2, SLAB + 0.03, 66.72, solid), opening(4.9, 5.8, 65.5, 66.6), opening(9.6, 10.7, SLAB + 0.03, 66.72, solid)];
  south.panel("plaster", W, E, (u) => foot(u, S + 0.2), DECK - 0.1, RENDER, lower);
  south.panel("plaster", WING, E, DECK - 0.1, BOARDS, RENDER, [pane, bay]);
  clad(south, WING, E, BOARDS, front, SUNNY, lofts, [RIDGE]);
  clad(south, W, WING, DECK - 0.1, front, SUNNY, [side], [turn]);
  south.put("timber", WING - 0.02, (DECK + BOARDS) / 2, 0.035, 0.12, BOARDS - DECK, 0.07, worn(SUNNY, 4));
  roller(south, bay.a, bay.b, bay.y0, bay.y1, SALMON);
  roller(south, side.a, side.b, side.y0, side.y1, SALMON);
  sash(south, pane, 1, { shade: FRAME });
  south.put("aged", 6.45, pane.y0 - 0.035, 0.05, 0.8, 0.07, 0.16, 0xd8d2c4);
  for (const h of lofts) plankDoor(south, h, SHUTTER, 5);
  plankDoor(south, lower[0], DOOR, 6);
  sash(south, lower[1], 2, { shade: FRAME });
  sash(south, lower[2], 2, { shade: FRAME, kick: 0.5 });

  // West gable of the wing: boards above the render, a window at each level.
  const rooms = [opening(3.2, 4.3, 69.3, 70.5), opening(6.1, 7.1, 69.3, 70.5)], store = opening(4.2, 5.2, 66.9, 67.5), gable = (v) => wing(v) - under;
  west.panel("plaster", N, S, (v) => foot(W - 0.2, v), DECK - 0.1, RENDER, [store]);
  clad(west, N, S, DECK - 0.1, gable, BOARD, rooms, [CREST]);
  for (const h of rooms) { sash(west, h, 2, { shade: FRAME }); for (const way of [-1, 1]) shutter(west, h, way, 0.5, 0.075); }
  sash(west, store, 2, { shade: FRAME });

  // Back: boards of the gable above the roof of the annexe, render beside it.
  const north = f.north(N), hatches = [opening(7.75, 8.85, 71.6, 72.75, solid), opening(6.05, 6.8, 71.95, 72.85, solid)];
  const barn = opening(9.2, 11.05, ground(...deckChaletAt(10.1, N - 0.4)) + 0.05, 70.05, solid);
  north.panel("plaster", ANNEX.e, E, (u) => foot(u, N - 0.2), BOARDS, RENDER, [barn]);
  plankDoor(north, barn, BOARD, 10);
  clad(north, ANNEX.e, E, BOARDS, (u) => main(u) - under, BOARD, [hatches[0]], [RIDGE]);
  clad(north, BACK, ANNEX.e, (u) => annex(u) - 0.1, (u) => main(u) - under, BOARD, [hatches[1]]);
  clad(north, W, ANNEX.w, (u) => foot(u, N - 0.2), wing(N) - under, BOARD);
  for (const h of hatches) plankDoor(north, h, BOARD, 6);
}

/** Annexe of boards on a low concrete wall: small window to the road, plank door to the east. */
function shed() {
  const { w, e, n } = ANNEX, base = Math.max(foot(w, n), foot(e, n)) + 0.55, under = (u) => annex(u) - 0.14, north = f.north(n), east = f.east(e), west = f.west(w), light = opening(2.95, 3.55, 69.55, 69.95), door = opening(-1.75, -0.8, base - 0.12, 70.15, solid);
  for (const [s, a, b, low] of [[north, w, e, (u) => foot(u, n - 0.2)], [west, n, N, (v) => foot(w - 0.2, v)]]) s.panel("aged", a, b, low, base, CONCRETE);
  east.panel("aged", n, N, (v) => foot(e + 0.2, v), base - 0.12, CONCRETE);
  clad(north, w, e, base, under, BOARD, [light], [BACK]);
  clad(west, n, N, base, under(w), BOARD);
  clad(east, n, N, base - 0.12, under(e), BOARD, [door]);
  sash(north, light, 1, { shade: FRAME });
  plankDoor(east, door, BOARD, 6);
  east.put("paint", -1.1, base + 0.9, -0.045, 0.05, 0.16, 0.02, 0x9a9c98);
  east.put("paint", -0.35, 70.15, 0.05, 0.16, 0.16, 0.08, 0xe4e2da);
}

/** Deck of planks on its posts, walkway round the corner; guard of sawn boards; slab under it. */
function deck() {
  const [w, out, end, back] = [2.1, 11.45, 13.4, 5.6], plan = (u0, u1, v0, v1) => {
    const n = Math.round((u1 - u0) / 0.145), step = (u1 - u0) / n;
    for (let k = 0; k < n; k++) plank("timber", at(u0 + step * (k + 0.5), v0, DECK - 0.02), at(u0 + step * (k + 0.5), v1, DECK - 0.02), step - 0.008, 0.04, worn(PLANK, k * 1.3 + u0, 0.2));
  };
  plan(w, E + 0.02, S + 0.01, out);
  plan(E + 0.03, end, back, out);
  const joist = (a, b, high = 0.2) => plank("timber", at(...a, DECK - 0.04 - high / 2), at(...b, DECK - 0.04 - high / 2), 0.1, high, worn(POST, a[0] + a[1]));
  for (const v of [out - 0.12, 9.7]) joist([w, v], [end, v]);
  for (const u of [w + 0.06, end - 0.06]) joist([u, u > 5 ? back : S + 0.02], [u, out - 0.2]);
  for (let k = 1; k < 9; k++) joist([mix(w, end, k / 9), S + 0.02], [mix(w, end, k / 9), out - 0.2], 0.14);
  for (const [u, v] of [[w + 0.1, out - 0.12], [4.9, out - 0.12], [7.7, out - 0.12], [10.5, out - 0.12], [end - 0.08, out - 0.12], [end - 0.08, 8.4]]) beam("timber", at(u, v, foot(u, v)), at(u, v, DECK - 0.24), 0.15, worn(POST, u));
  const piece = shapedBaluster(), guard = (s, a, b, posts) => {
    const [p, q] = [s.map(a), s.map(b)].sort((m, n) => m - n);
    boardGuard(s.e, { from: p, to: q, top: DECK + 0.98, foot: DECK + 0.08, rails: [DECK + 0.2, DECK + 0.82], posts: Array.from({ length: posts }, (_, k) => mix(p + 0.05, q - 0.05, k / (posts - 1))), under: DECK, piece, wide: 0.12, pitch: 0.15, shade: GUARD, post: POST, rail: GUARD, size: 0.09 });
  };
  guard(f.south(out - 0.05), w, end, 7);
  guard(f.east(end - 0.05), back + 0.05, out - 0.05, 4);
  guard(f.west(w + 0.05), S + 0.03, out - 0.05, 3);
  piece.dispose();
  castSlab(at, [[11.9, S - 0.02], [11.9, 11.1], [W, 11.1], [W, S - 0.02]], () => SLAB, SLAB - 0.9, CONCRETE, 3);
}

function roof() {
  const { paint } = getBuildingContext().batches, ring = (points) => points.map(([u, v]) => deckChaletAt(u, v)), uOf = (x, z) => 0.9626 * (x + 180.04) + 0.271 * (z + 75.04), vOf = (x, z) => -0.271 * (x + 180.04) + 0.9626 * (z + 75.04), { w, e, n, s } = ROOF;
  const across = (h) => (x, z) => h(uOf(x, z)), along = (h) => (x, z) => h(vOf(x, z)), look = { fascia: STEEL, timber: BOARD, gutters: GUTTER };
  const near = (value, target) => Math.abs(value - target) < 0.03, on = (a, b, test) => test(uOf(a[0], a[2]), vOf(a[0], a[2])) && test(uOf(b[0], b[2]), vOf(b[0], b[2]));
  const uv = ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6];
  // Main roof with the two valleys of the wing; the west slope of the annexe carries on in the same plane.
  roofing([
    [ring([[RIDGE, s], [RIDGE, n], [e, n], [e, s]]), across(main), "paint", SHEET], [ring([[TIP, CREST], [LEFT, n], [RIDGE, n], [RIDGE, s], [RIGHT, s]]), across(main), "paint", SHEET],
    [ring([[w, CREST], [w, n], [LEFT, n], [TIP, CREST]]), along(wing), "paint", SHEET], [ring([[w, s], [w, CREST], [TIP, CREST], [RIGHT, s]]), along(wing), "paint", SHEET],
  ], uv, { ...look, skip: (a, b) => on(a, b, (u, v) => near(v, n) && u > LEFT - 0.05 && u < RIDGE + 0.05) });
  roofing([[ring([[LEFT, n], [LEFT, LOW.s], [LOW.w, LOW.s], [LOW.w, LOW.n], [BACK, LOW.n], [BACK, n]]), across(annex), "paint", SHEET], [ring([[BACK, LOW.n], [LOW.e, LOW.n], [LOW.e, LOW.s], [BACK, LOW.s]]), across(annex), "paint", SHEET]],
    uv, { ...look, skip: (a, b) => on(a, b, (_u, v) => v > n - 0.03) || on(a, b, (u) => near(u, LEFT)) });

  // Ribs down every slope, stopped by the valleys.
  const ribs = { cap: CAP, dark: 0x262c2c, pan: 0.34, stops: Infinity };
  steelSheets((d, v, h) => at(RIDGE + d, v, main(RIDGE + d) + h), () => e - RIDGE, n, s, { ...ribs, turned: true });
  steelSheets((d, v, h) => at(RIDGE - d, v, main(RIDGE - d) + h), (v) => RIDGE - valley(v) - 0.03, n, s, ribs);
  steelSheets((d, u, h) => at(u, CREST - d, wing(CREST - d) + h), (u) => (u < LEFT ? CREST : CREST - (main(u) - 71.45) / 0.44 - 0.03), w, TIP - 0.05, { ...ribs, turned: true });
  steelSheets((d, u, h) => at(u, CREST + d, wing(CREST + d) + h), (u) => (u < RIGHT ? s - CREST : (75.246 - main(u)) / 0.435 - CREST - 0.03), w, TIP - 0.05, ribs);
  steelSheets((d, v, h) => at(BACK - d, v, main(BACK - d) + h), () => BACK - LOW.w, LOW.n, n, ribs);
  steelSheets((d, v, h) => at(BACK + d, v, annex(BACK + d) + h), () => LOW.e - BACK, LOW.n, LOW.s, { ...ribs, turned: true });

  // Ridge caps folded over both slopes; flashings of the valleys.
  const cap = (a, b) => paint.quad(...skyward([a[0], b[0], b[1], a[1]].map(([u, v, h]) => at(u, v, h + 0.045))), color(CAP));
  for (const k of [-0.2, 0.2]) {
    cap([[RIDGE, n - 0.02, main(RIDGE)], [RIDGE + k, n - 0.02, main(RIDGE + k)]], [[RIDGE, s + 0.02, main(RIDGE)], [RIDGE + k, s + 0.02, main(RIDGE + k)]]);
    cap([[w - 0.02, CREST, wing(CREST)], [w - 0.02, CREST + k, wing(CREST + k)]], [[TIP - 0.05, CREST, wing(CREST)], [TIP - 0.35, CREST + k, wing(CREST + k)]]);
    cap([[BACK, LOW.n - 0.02, annex(BACK)], [BACK + k, LOW.n - 0.02, annex(BACK + k)]], [[BACK, n, annex(BACK)], [BACK + k, n, annex(BACK + k)]]);
  }
  // Verges: steel edge over a weathered board sawn in waves.
  const verge = (place, h, a, b, out) => {
    const p = (t, drop, o) => { const [u, v] = place(t, o * out); return at(u, v, h(t) - drop); };
    plank("paint", p(a, 0.05, 0.03), p(b, 0.05, 0.03), 0.024, 0.2, STEEL);
    const count = Math.max(2, Math.round(Math.abs(b - a) / 0.24));
    for (let k = 0; k < count; k++) { const [s0, s1] = [mix(a, b, k / count), mix(a, b, (k + 1) / count)]; plank("timber", p(s0, 0.215 + 0.03 * noise(k * 3.1), 0.01), p(s1, 0.215 + 0.03 * noise(k * 3.1), 0.01), 0.026, 0.16 + 0.05 * (k % 2), worn(WAVES, k)); }
  };
  const gable = (v) => (t, o) => [t, v + o], end = (u) => (t, o) => [u + o, t];
  verge(gable(n), main, RIDGE, BACK + 0.05, -1); verge(gable(n), main, RIDGE, e, -1); verge(gable(s), main, RIDGE, RIGHT, 1); verge(gable(s), main, RIDGE, e, 1);
  verge(end(w), wing, CREST, n, -1); verge(end(w), wing, CREST, s, -1); verge(gable(LOW.n), annex, BACK, LOW.w, -1); verge(gable(LOW.n), annex, BACK, LOW.e, -1);
  // Purlins under the south and west verges.
  for (const u of [2.6, 5, RIDGE, 9.6, 11.3]) plank("timber", at(u, S, main(u) - 0.3), at(u, s - 0.1, main(u) - 0.3), 0.15, 0.22, worn(POST, u));
  for (const v of [0.75, CREST, 7.8]) plank("timber", at(W, v, wing(v) - 0.3), at(w + 0.1, v, wing(v) - 0.3), 0.15, 0.22, worn(POST, v));

  // Block chimney in the valley under its slab on four feet.
  const put = (y, a, h, b, shade, du = 0, dv = 0) => { const [x, z] = deckChaletAt(6.32 + du, 4.86 + dv); box("paint", x, y, z, a, h, b, -0.2745, shade); };
  put(73.62, 0.56, 1.5, 0.56, 0x8a8478);
  for (const y of [74.4, 74.62]) put(y, 0.72, 0.07, 0.72, 0x77736a);
  for (const du of [-0.24, 0.24]) for (const dv of [-0.24, 0.24]) put(74.51, 0.1, 0.16, 0.1, 0x8a8478, du, dv);

  // Rain pipes: corner of the recess, south end of the wing.
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", at(...points[k - 1]), at(...points[k]), 0.045, GUTTER, true); };
  pipe([e - 0.02, 0.75, main(e) - 0.16], [e - 0.1, 0.75, main(e) - 0.4], [E + 0.09, 0.72, main(e) - 0.75], [E + 0.09, 0.72, foot(E + 0.1, 0.7) + 0.3]);
  pipe([0.5, s - 0.02, wing(s) - 0.16], [0.5, s - 0.1, wing(s) - 0.35], [W + 0.1, S + 0.09, wing(s) - 0.9], [W + 0.1, S + 0.09, SLAB]);
}

export function addDeckChalet() {
  walls();
  shed();
  deck();
  roof();
  thuja([-167.3, -69.6], 4.5, 1.9, { seed: 86, tip: 0.5 });
}
