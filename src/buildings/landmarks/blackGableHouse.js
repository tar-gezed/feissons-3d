// House 153: cream render under black boards, larch wing hung over its own ground floor on the west, porch, loggia and balcony over a glazed room on the south, outside
// stair on the east. North, west and east sides from the photographs p76, p80 and p81 of December 2026, south side from the panoramas owGa, 2cTA and 1pC0 of 2024.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { blackGableAt, GARDEN } from "../../world/blackGableHouse.js";
import { casing, worn } from "../boardFronts.js";
import { boardGuard, lappedBoards, mirrored, sawnShape, scallops, teeth } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { flight, roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { beam, box, plank, sawnBoard } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { crazyPaving } from "../stonework.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

/** Main house: sides, gables, wall at the back of the loggia; level of the first floor, foot of the boards. */
const W = -4.05, E = 3.95, S = 1.2, BACK = 2.2, N = 8.45, FIRST = 73.98, BOARDS = 76.18;
/** Wing: outer wall, back, its upper storey and its ground floor on the south; foot and east end of the storey. */
const WING = { w: -7.9, n: 5.55, s: 0.45, low: 2.0, foot: 73.82, e: -3.65 };
const ROOF = { half: 5.5, s: 0, n: 9.5 }, SHED = { w: -8.6, s: 0.04, n: 6.1 };
const slope = (u) => 80 - 0.45 * Math.abs(u), under = (u) => slope(u) - 0.2, wing = (u) => 76.98 + 0.432 * (u + 5.5), wingUnder = (u) => wing(u) - 0.18;
const RENDER = 0xebe2c6, BLACK = color(0x5e5048).multiplyScalar(2.1), BROWN = color(0x6a5846).multiplyScalar(1.25), LARCH = color(0xc48234).multiplyScalar(1.5), WORN = color(0xb08a62).multiplyScalar(1.4), SHUTTER = color(0x5a4638).multiplyScalar(1.15), OAK = color(0xa8703a).multiplyScalar(1.35), VERGE = color(0x9a6c48).multiplyScalar(1.3), PALE = color(0xd0a468).multiplyScalar(1.5);
const STEEL = 0x3c4246, SHEET = 0x4e5252, GUTTER = 0x666c6e;
const at = (u, v, y) => { const [x, z] = blackGableAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...blackGableAt(u, v)) - 0.3;
const f = planSides(blackGableAt, { across: [W, E], along: [N, S] }), north = f.north(N), south = f.south(S), east = f.east(E), west = f.west(W);
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.22, ...more }), solid = { solid: true };

/** Shutter of planks folded beside the opening `h`, its two bars and its brace; `side`: 1 towards the growing coordinate, `wide`: its width. */
function shutter(s, h, side, wide, shade = SHUTTER) {
  const a = side > 0 ? h.b + 0.02 : h.a - 0.02 - wide, n = Math.max(3, Math.round(wide / 0.14)), w = wide / n, m = a + wide / 2, tall = h.y1 - h.y0, d = 0.062;
  for (let k = 0; k < n; k++) s.put("timber", a + w * (k + 0.5), (h.y0 + h.y1) / 2, d, w - 0.005, tall - 0.02, 0.028, worn(shade, k * 1.9 + h.a, 0.2));
  const [low, top] = [h.y0 + 0.2 * tall, h.y0 + 0.8 * tall];
  for (const y of [low, top]) s.put("timber", m, y, d + 0.026, wide - 0.05, 0.085, 0.024, worn(shade, y, 0.2));
  beam("timber", s.point(m - side * (wide / 2 - 0.07), low + 0.03, d + 0.027), s.point(m + side * (wide / 2 - 0.07), top - 0.03, d + 0.027), 0.075, worn(shade, h.a), false, 0.022);
}

/** Boards of the gables, nearly black in the shade, faded to brown by the sun on the south. */
function blackBoards(s, a, b, high, holes = [], low = BOARDS, shade = BLACK) {
  lappedBoards(s, a, b, low - 0.03, high, shade, { pitch: 0.185, holes, batch: "timber" });
}

function backGable() {
  const loft = opening(-0.35, 0.27, 77.76, 78.62), middle = opening(-0.38, 0.27, 75.4, BOARDS - 0.03), low = opening(-0.38, 0.27, 72.74, 73.5);
  north.panel("plaster", W, E, (u) => foot(u, N + 0.2), BOARDS, RENDER, [middle, low]);
  north.panel("paint", W, E, BOARDS, under, 0x1c1916, [{ ...loft, reveal: 0x2c241e }], [0]);
  blackBoards(north, W, E, (u) => under(u) - 0.03, [loft]);
  for (const h of [loft, middle, low]) { sash(north, h, 1, { shade: OAK }); shutter(north, h, -1, 0.62); }
  north.put("plaster", -0.02, loft.y0 - 0.075, 0.075, 0.9, 0.13, 0.16, 0xf0ece0);
  for (const h of [middle, low]) north.put("aged", (h.a + h.b) / 2, h.y0 - 0.03, 0.03, h.b - h.a + 0.12, 0.06, 0.12, 0xb8b0a0);

  // Low store against the wall: mossy sheets over old boards.
  const [a, b, out] = [0.85, 3.35, N + 1.05], roofAt = (v) => 73.62 - 0.55 * (v - N), hut = planSides(blackGableAt, { across: [a, b], along: [out, N] });
  for (const [s, p, q, top] of [[hut.north(out), a, b, () => roofAt(out) - 0.05], [hut.east(b), N, out, (v) => roofAt(v) - 0.05], [hut.west(a), N, out, (v) => roofAt(v) - 0.05]]) {
    s.panel("paint", p, q, GARDEN - 0.3, top, 0x1c1916);
    lappedBoards(s, p, q, GARDEN - 0.1, (t) => top(t) - 0.04, 0x4c3a2c, { pitch: 0.16, batch: "timber" });
  }
  const { rock } = getBuildingContext().batches, lid = [at(a - 0.2, N, roofAt(N)), at(b + 0.2, N, roofAt(N)), at(b + 0.2, out + 0.3, roofAt(out + 0.3)), at(a - 0.2, out + 0.3, roofAt(out + 0.3))];
  rock.quad(...skyward(lid), color(0x59623a), [[0, 0], [1.6, 0], [1.6, 0.9], [0, 0.9]]);
  plank("paint", at(a - 0.2, out + 0.31, roofAt(out + 0.3) - 0.05), at(b + 0.2, out + 0.31, roofAt(out + 0.3) - 0.05), 0.02, 0.1, STEEL);
  for (const u of [a - 0.21, b + 0.21]) plank("paint", at(u, N, roofAt(N) - 0.05), at(u, out + 0.3, roofAt(out + 0.3) - 0.05), 0.02, 0.1, STEEL);
}

function eastSide() {
  const high = opening(6.1, 7.05, 74.95, BOARDS - 0.03), low = opening(6.1, 7.05, 72.3, 73.5);
  east.panel("plaster", BACK, N, (v) => foot(E + 0.2, v), BOARDS, RENDER, [high, low]);
  east.panel("paint", S, N, BOARDS, under(E), 0x1c1916);
  blackBoards(east, S, N, () => under(E) - 0.03);
  for (const h of [high, low]) { sash(east, h, 2, { shade: OAK }); for (const side of [-1, 1]) shutter(east, h, side, 0.52); }
}

function westSide() {
  const high = opening(6.42, 7.14, 74.9, BOARDS - 0.03), low = opening(6.12, 7.06, 72.22, 73.52);
  west.panel("plaster", S, N, (v) => foot(W - 0.2, v), BOARDS, RENDER, [high, low]);
  west.panel("paint", S, N, BOARDS, (v) => (v < WING.n ? wing(W) + 0.1 : under(W)), 0x1c1916, [], [WING.n]);
  lappedBoards(west, WING.n + 0.03, N, BOARDS - 0.03, () => under(W) - 0.03, LARCH, { pitch: 0.135, batch: "timber" });
  for (const h of [high, low]) { sash(west, h, 2, { shade: OAK }); shutter(west, h, 1, 0.52); }
  shutter(west, high, -1, 0.5);
  shutter(west, low, -1, 0.44);
}

/** Upright larch boards of the wing on their dark backing, the openings cut in both. */
function larch(s, a, b, low, high, holes = [], cuts = []) {
  s.panel("paint", a, b, low, high, 0x2c2018, holes.map((h) => ({ reveal: PALE, ...h })), cuts);
  lappedBoards(s, a, b, typeof low === "function" ? low((a + b) / 2) : low, (t) => (typeof high === "function" ? high(t) : high) - 0.03, LARCH, { pitch: 0.135, holes, batch: "timber" });
}

function larchWing() {
  const { w, n, s, low, foot: level, e } = WING, base = GARDEN - 0.02, k = planSides(blackGableAt, { across: [w, e], along: [n, s] }), out = k.west(w), back = k.north(n), front = k.south(s), under2 = k.south(low);
  const tall = opening(4.32, 5.02, 73.28, 75.18), small = opening(2.85, 3.6, 72.38, 73.6), room = opening(-5.85, -4.95, 75.08, 76.1), door = opening(-6.2, -4.95, GARDEN + 0.02, 73.42, solid);
  back.panel("aged", w, W, (u) => foot(u, n + 0.2), base, 0xa8a294);
  larch(back, w, W, base, wingUnder);
  out.panel("aged", low, n, (v) => foot(w - 0.2, v), base, 0xa8a294);
  larch(out, low, n, base, wingUnder(w), [tall, small]);
  larch(out, s, low, level, wingUnder(w));
  larch(front, w, e, level, wingUnder, [room]);
  larch(k.east(e), s, S, level, wingUnder(e));
  under2.panel("aged", w, W, (u) => foot(u, low - 0.2), base, 0xa8a294);
  larch(under2, w, W, base, level, [door]);
  // Boarded underside of the storey, lamp over the door.
  const { batches } = getBuildingContext(), soffit = (a, b, c, d) => { const q = [at(a, b, level), at(c, b, level), at(c, d, level), at(a, d, level)]; batches.timber.quad(...(skyward(q) === q ? q.reverse() : q), LARCH, [[0, 0], [2.2, 0], [2.2, 0.7], [0, 0.7]]); };
  soffit(w, s, e, S);
  soffit(w, S, W, low);
  under2.put("paint", -5.6, 73.62, 0.08, 0.12, 0.14, 0.12, 0xd8d4c8);
  sash(out, tall, 1, { shade: PALE });
  sash(out, small, 1, { shade: PALE });
  shutter(out, small, -1, 0.72, PALE);
  sash(front, room, 2, { shade: PALE });
  shutter(front, room, 1, 0.62, PALE);
  for (const [s1, h] of [[out, tall], [out, small], [front, room]]) casing(s1, h, PALE, { wide: 0.035, out: 0.045, ears: 0 });
  // Pale door and its narrow pane; door of boards under the porch.
  for (let i = 0; i < 6; i++) under2.put("timber", door.a + 0.15 * (i + 0.5), (door.y0 + door.y1) / 2, -0.1, 0.144, door.y1 - door.y0, 0.05, worn(color(0xcdb090).multiplyScalar(1.4), i, 0.14));
  sash(under2, { ...door, a: door.a + 0.92 }, 1, { shade: PALE });
  back.put("timber", -7.3, GARDEN + 1.03, 0.05, 0.84, 2.02, 0.03, worn(LARCH, 3));
  back.put("paint", -7.62, GARDEN + 1.05, 0.085, 0.14, 0.03, 0.04, 0x2a2c2c);

  // Porch: small roof of sheets against the wing, on two posts with their braces.
  const [a, b, v1] = [W, w - 0.12, 7.35], lid = (v) => 74.46 - 0.37 * (v - n), corner = (u, v, h = 0) => at(u, v, lid(v) + h);
  batches.paint.quad(...skyward([corner(a, n), corner(b, n), corner(b, v1), corner(a - 0.05, v1)]), color(SHEET));
  { const q = [corner(a, n, -0.05), corner(b, n, -0.05), corner(b, v1, -0.05), corner(a - 0.05, v1, -0.05)]; batches.timber.quad(...(skyward(q) === q ? q.reverse() : q), LARCH, [[0, 0], [2, 0], [2, 1], [0, 1]]); }
  for (let i = 1; i < 8; i++) { const u = mix(a, b, i / 8); plank("paint", corner(u, n + 0.05, 0.014), corner(u, v1, 0.014), 0.03, 0.03, 0x5c6266); }
  for (const u of [b - 0.012]) plank("paint", corner(u, n, -0.05), corner(u, v1, -0.05), 0.02, 0.17, STEEL);
  plank("paint", at(a, n + 0.03, lid(n) + 0.05), at(b, n + 0.03, lid(n) + 0.05), 0.05, 0.14, STEEL);
  beam("paint", at(a - 0.02, v1 + 0.07, lid(v1) - 0.05), at(b, v1 + 0.07, lid(v1) - 0.05), 0.055, GUTTER, true);
  beam("timber", at(a - 0.05, 6.75, lid(6.75) - 0.15), at(b + 0.14, 6.75, lid(6.75) - 0.15), 0.16, worn(LARCH, 8));
  for (const [u, way] of [[-5.05, -1], [-7.75, 1]]) {
    beam("timber", at(u, 6.75, foot(u, 6.75)), at(u, 6.75, lid(6.75) - 0.15), 0.13, worn(LARCH, u));
    beam("timber", at(u, 6.75, lid(6.75) - 0.78), at(u + 0.55 * way, 6.75, lid(6.75) - 0.2), 0.1, worn(LARCH, u + 2));
  }
}

/** Board of the guard: two of them close a tall drop, a diamond over it and a small heart under it. */
function dropBoard() {
  const edge = [[0.5, 0.5], [0.26, 0.5], [0.235, 0.46], [0.21, 0.5], [0.185, 0.44], [0.165, 0.31], [0.12, 0.25], [-0.02, 0.3], [-0.25, 0.46], [-0.265, 0.5], [-0.29, 0.44], [-0.31, 0.49], [-0.33, 0.38], [-0.36, 0.36], [-0.4, 0.49], [-0.46, 0.49], [-0.5, 0.36]];
  return sawnBoard(sawnShape(mirrored(edge)));
}

/** Loggia, balcony over the glazed room, landing and stair on the east. */
function valleyGable() {
  const g = 0.25, loft = opening(-0.12, 0.52, 77.8, 78.58), middle = opening(-2.45, -1.27, 74.88, BOARDS - 0.03), low = opening(-2.25, -1.2, 72.2, 73.46), lintel = 76.45;
  south.panel("plaster", W, g, (u) => foot(u, S - 0.2), BOARDS, RENDER, [middle, low]);
  south.panel("paint", W, g, BOARDS, under, 0x1c1916, [], [0]);
  south.panel("paint", g, E, lintel, under, 0x1c1916);
  blackBoards(south, W, g, (u) => under(u) - 0.03, [loft], BOARDS, BROWN);
  blackBoards(south, g, E, (u) => under(u) - 0.03, [loft], lintel, BROWN);
  for (const [h, sides] of [[middle, [-1, 1]], [low, [-1, 1]]]) { sash(south, h, 2, { shade: OAK, bars: 1 }); for (const side of sides) shutter(south, h, side, 0.6); }
  // Window of the loft, set on the boards.
  south.put("paint", 0.2, 78.19, 0.062, 0.62, 0.76, 0.012, 0x59666c);
  for (const [u, y, w, h] of [[-0.09, 78.19, 0.06, 0.78], [0.49, 78.19, 0.06, 0.78], [0.2, 77.83, 0.64, 0.06], [0.2, 78.55, 0.64, 0.06]]) south.put("timber", u, y, 0.075, w, h, 0.04, OAK);
  shutter(south, { ...loft }, -1, 0.92);
  south.put("timber", 0.2, 77.72, 0.085, 0.92, 0.13, 0.05, LARCH);
  south.put("timber", -1.76, 73.55, 0.035, 1.35, 0.12, 0.09, worn(0x8a5a34, 3));
  south.put("timber", -1.8, 74.15, 0.03, 1.05, 0.11, 0.08, worn(0x54402e, 1));

  // Loggia: its two white walls, ceiling, French window, post and scalloped board on the edge of the boards.
  const back = f.south(BACK), french = opening(1.47, 2.67, FIRST + 0.02, 75.98, solid), { batches } = getBuildingContext();
  back.panel("plaster", g, E, GARDEN - 0.3, lintel, RENDER, [french]);
  f.east(g).panel("plaster", S, BACK, FIRST - 0.3, lintel, RENDER);
  sash(back, french, 2, { shade: OAK, bars: 1, kick: 0.35 });
  for (const side of [-1, 1]) shutter(back, french, side, 0.6);
  const lid = [at(g, S, lintel), at(E, S, lintel), at(E, BACK, lintel), at(g, BACK, lintel)];
  batches.timber.quad(...(skyward(lid) === lid ? lid.reverse() : lid), color(0x6a5240), [[0, 0], [2, 0], [2, 0.6], [0, 0.6]]);
  const teethPiece = teeth();
  scallops(teethPiece, at(g, S - 0.075, lintel + 0.06), at(E, S - 0.075, lintel + 0.06), 0.14, LARCH);
  teethPiece.dispose();
  beam("timber", at(E - 0.1, S + 0.1, FIRST), at(E - 0.1, S + 0.1, lintel), 0.15, worn(BLACK, 2));
  back.put("paint", 0.75, 75.95, 0.09, 0.16, 0.16, 0.16, 0xe8e4d8);

  // Balcony on the roof of the glazed room, landing on its white block, stair along the wall.
  const front = 0.2, edge = 5.15, end = 3.3, glazed = -0.25, tone = 0xc9c1b0;
  castSlab(at, [[0.02, front], [edge, front], [edge, end], [E, end], [E, BACK], [E, S]].slice(0, 3).concat([[E, end]]), () => FIRST, FIRST - 0.16, tone, 3);
  castSlab(at, [[0.02, front], [E, front], [E, BACK], [0.02, BACK]], () => FIRST, FIRST, tone, 0);
  const block = planSides(blackGableAt, { across: [E, edge], along: [end, front] });
  block.south(front + 0.08).panel("plaster", 4.25, edge - 0.02, foot(4.6, front) - 0.1, FIRST - 0.15, RENDER);
  block.east(edge - 0.02).panel("plaster", front + 0.08, end, foot(edge, 2) - 0.1, FIRST - 0.15, RENDER);
  flight({ from: [...blackGableAt((E + edge) / 2, end), FIRST], to: [...blackGableAt((E + edge) / 2, 6.0), GARDEN], width: edge - E - 0.04, count: 14, base: GARDEN - 0.3 }, 0xb4aea0, "aged");
  // Steel edge of the glazed room, its beam, posts and panes.
  const [ga, gb] = [-0.3, 4.2], rim = 73.86, top = (v) => rim + 0.1 * (v - glazed) / (front - glazed), sheet = [at(ga, glazed, rim), at(gb, glazed, rim), at(gb, front + 0.05, top(front)), at(ga, front + 0.05, top(front))];
  batches.paint.quad(...skyward(sheet), color(STEEL));
  batches.paint.quad(...skyward([at(ga, front, top(front)), at(0.04, front, top(front)), at(0.04, S, top(front)), at(ga, S, top(front))]), color(STEEL));
  for (const [p, q] of [[[ga - 0.012, glazed - 0.012], [gb + 0.012, glazed - 0.012]], [[ga - 0.012, glazed], [ga - 0.012, S]], [[gb + 0.012, glazed], [gb + 0.012, front + 0.08]]]) for (const [h, tall, shade] of [[-0.075, 0.13, 0x565e62], [-0.2, 0.13, STEEL]]) plank("paint", at(...p, rim + h), at(...q, rim + h), 0.024, tall, shade);
  const room = planSides(blackGableAt, { across: [-0.1, 4.1], along: [S, glazed + 0.2] }), head = rim - 0.4, face = room.south(glazed + 0.2), glass = (s, p, q) => sash(s, { a: p, b: q, y0: GARDEN + 0.3, y1: head, depth: 0.08 }, 1, { shade: OAK, pane: 0x6a767c });
  for (const [s, p, q] of [[face, -0.1, 4.1], [room.west(-0.1), glazed + 0.2, S], [room.east(4.1), glazed + 0.2, front + 0.08]]) {
    s.panel("aged", p, q, GARDEN - 0.3, GARDEN + 0.3, 0xb8b2a4);
    s.put("timber", (p + q) / 2, head + 0.12, -0.04, q - p + 0.1, 0.26, 0.16, worn(LARCH, p + 7));
  }
  for (let k = 0; k <= 4; k++) face.put("timber", mix(-0.02, 4.02, k / 4), (GARDEN + 0.3 + head) / 2, -0.05, 0.17, head - GARDEN - 0.3, 0.17, worn(LARCH, k * 3));
  for (let k = 0; k < 4; k++) glass(face, mix(-0.02, 4.02, k / 4) + 0.09, mix(-0.02, 4.02, (k + 1) / 4) - 0.09);
  glass(room.west(-0.1), glazed + 0.3, S - 0.02);
  batches.plaster.quad(...((q) => (skyward(q) === q ? q.reverse() : q))([at(ga, glazed, rim - 0.27), at(gb, glazed, rim - 0.27), at(gb, BACK, rim - 0.27), at(ga, BACK, rim - 0.27)]), color(0xd8d0be));

  const piece = dropBoard(), guard = { top: FIRST + 0.98, foot: FIRST + 0.02, rails: [FIRST + 0.13, FIRST + 0.86], wide: 0.21, pitch: 0.213, shade: WORN, rail: worn(WORN, 4), size: 0.08 };
  const rails = [[f.south(front + 0.06), 0.06, edge - 0.02, piece], [f.west(0.08), front + 0.1, S, piece], [f.east(edge - 0.06), front + 0.1, end, piece]];
  for (const [s, a, b, cut] of rails) { const [p, q] = [s.map(a), s.map(b)].sort((x, y) => x - y); boardGuard(s.e, { ...guard, piece: cut, from: p, to: q, posts: [p + 0.08, (p + q) / 2, q - 0.08] }); }
  piece.dispose();
  // Rail of the stair: posts, a hand rail and upright slats, dark with age.
  const rake = (v) => FIRST - ((FIRST - GARDEN) * (v - end)) / (6.0 - end), OLD = color(0x5c4a3c).multiplyScalar(1.2), u = edge - 0.06;
  for (const v of [end + 0.05, (end + 6.0) / 2, 5.92]) beam("timber", at(u, v, rake(v) - 0.12), at(u, v, rake(v) + 0.95), 0.085, worn(OLD, v));
  for (const h of [0.2, 0.92]) plank("timber", at(u, end + 0.05, rake(end + 0.05) + h), at(u, 5.92, rake(5.92) + h), 0.05, 0.09, worn(OLD, h));
  for (let k = 0; k < 17; k++) { const v = mix(end + 0.16, 5.82, k / 16); plank("timber", at(u + 0.035, v, rake(v) + 0.14), at(u + 0.035, v, rake(v) + 0.9), 0.022, 0.1, worn(OLD, k)); }
}

function roof() {
  const ring = (points) => points.map(([u, v]) => blackGableAt(u, v)), { half, s, n } = ROOF, uOf = (x, z) => 0.988 * (x - 23.35) + 0.156 * (z + 70.25), vOf = (x, z) => 0.156 * (x - 23.35) - 0.988 * (z + 70.25);
  const uv = ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], trim = { fascia: STEEL, timber: VERGE, gutters: GUTTER }, high = (x, z) => slope(uOf(x, z)), ribs = { pan: 0.33, stops: 2.3, cap: 0x5e666a, dark: 0x262b2e };
  roofing([[ring([[0, n], [-half, n], [-half, s], [0, s]]), high, "paint", SHEET], [ring([[0, s], [half, s], [half, n], [0, n]]), high, "paint", SHEET]], uv, trim);
  steelSheets((d, v, h) => at(-d, v, slope(d) + h), () => half, s, n, ribs);
  steelSheets((d, v, h) => at(d, v, slope(d) + h), () => half, s, n, { ...ribs, turned: true });
  const t = SHED, end = WING.e + 0.2;
  roofing([[ring([[t.w, t.s], [end, t.s], [end, S], [W, S], [W, t.n], [t.w, t.n]]), (x, z) => wing(uOf(x, z)), "paint", SHEET]], uv, { ...trim, timber: LARCH, skip: (a, b) => Math.min(uOf(a[0], a[2]), uOf(b[0], b[2])) > W - 0.1 });
  steelSheets((d, v, h) => at(-half - d, v, wing(-half - d) + h), () => -half - t.w, t.s, t.n, ribs);
  const piece = teeth(), cap = (p, q) => { plank("paint", p(0, 0.02), q(0, 0.02), 0.2, 0.02, 0x4a5256); plank("paint", p(0.1, -0.045), q(0.1, -0.045), 0.022, 0.13, STEEL); };
  for (const [v, out] of [[s, -1], [n, 1]]) {
    for (const k of [-1, 1]) {
      const p = (u) => (dv, h) => at(u * k, v + (dv + 0.0) * out, slope(u) + 0.045 + h);
      cap(p(0), p(half + 0.02));
      // Two boards under the sheets, the lower one scalloped.
      plank("timber", at(0, v + 0.075 * out, slope(0) - 0.15), at(half * k, v + 0.075 * out, slope(half) - 0.15), 0.028, 0.17, worn(VERGE, k + v, 0.16));
      scallops(piece, at(0, v + 0.045 * out, slope(0) - 0.19), at(half * k, v + 0.045 * out, slope(half) - 0.19), 0.17, VERGE);
    }
    for (const u of [-4.9, -2.45, 0, 2.45, 4.9]) plank("timber", at(u, v > 5 ? N - 0.05 : S + 0.05, slope(u) - 0.33), at(u, v - 0.12 * out, slope(u) - 0.33), 0.15, 0.2, worn(BLACK, u + v));
  }
  piece.dispose();
  for (const k of [-1, 1]) plank("paint", at(0.09 * k, s, slope(0.09) + 0.05), at(0.09 * k, n, slope(0.09) + 0.05), 0.2, 0.014, 0x5e666a);
  for (const [v, out, stop] of [[t.s, -1, end], [t.n, 1, -half + 0.05]]) {
    plank("paint", at(t.w - 0.02, v + 0.03 * out, wing(t.w) - 0.1), at(stop, v + 0.03 * out, wing(stop) - 0.1), 0.024, 0.32, STEEL);
    plank("paint", at(t.w - 0.02, v - 0.05 * out, wing(t.w) + 0.055), at(stop, v - 0.05 * out, wing(stop) + 0.055), 0.17, 0.02, 0x4a5256);
  }
  for (const u of [-4.2, -7.7]) plank("timber", at(u, WING.s + 0.05, wing(u) - 0.3), at(u, t.s + 0.1, wing(u) - 0.3), 0.15, 0.2, worn(LARCH, u));
  // Zinc between the roof of the wing and the eave of the house.
  plank("paint", at(-half + 0.1, WING.n + 0.5, slope(half) - 0.3), at(-half + 0.1, 0.05, slope(half) - 0.3), 0.02, 0.44, 0x74767a);

  // Chimney of blocks across the ridge: slab, small piers, its flat stone.
  const [cx, cz] = blackGableAt(0.17, 5.05), yaw = -0.1567, tone = 0x948e80, put = (y, w, h, d, shade, p = 0, q = 0) => { const [x, z] = blackGableAt(0.17 + p, 5.05 + q); box("paint", x, y, z, w, h, d, yaw, shade); };
  box("paint", cx, 80.1, cz, 0.84, 1.0, 0.66, yaw, tone);
  put(80.63, 1.0, 0.06, 0.82, 0x7c776c);
  for (const q of [-0.3, 0.3]) for (let k = 0; k < 6; k++) put(80.74, 0.07, 0.17, 0.09, tone, mix(-0.4, 0.4, k / 5), q);
  for (const p of [-0.4, 0.4]) for (const q of [-0.1, 0.1]) put(80.74, 0.09, 0.17, 0.07, tone, p, q);
  put(80.85, 1.0, 0.05, 0.82, 0x7c776c);

  // Rain pipes: two down the north wall, one with a long slant over the store, one at the corner of the wing.
  const pipe = (points, shade) => { for (let i = 1; i < points.length; i++) beam("paint", points[i - 1], points[i], 0.045, shade, true); };
  pipe([at(half - 0.02, 9.0, slope(half) - 0.15), at(half - 0.15, 9.0, slope(half) - 0.35), at(E + 0.07, N + 0.07, 76.02), at(E - 0.05, N + 0.07, 75.9), at(E - 0.05, N + 0.07, 75.1), at(0.78, N + 0.07, 73.9), at(0.72, N + 0.07, 73.75), at(0.72, N + 0.07, GARDEN)], 0x3a3f42);
  pipe([at(-half + 0.02, 8.9, slope(half) - 0.15), at(-half + 0.15, 8.9, slope(half) - 0.35), at(W - 0.07, N - 0.15, 76.3), at(W - 0.07, N - 0.15, GARDEN)], 0x3a3f42);
  pipe([at(t.w - 0.03, 5.75, wing(t.w) - 0.15), at(t.w + 0.05, 5.75, wing(t.w) - 0.35), at(WING.w - 0.07, WING.n - 0.12, 75.0), at(WING.w - 0.07, WING.n - 0.12, GARDEN)], 0x8a9092);
}

/** Small pillar of blocks under a slab, in the garden before the porch. */
function pillar() {
  const [x, z] = blackGableAt(-9.6, 9.6), y = ground(x, z);
  box("block", x, y + 0.5, z, 0.62, 1.3, 0.62, 0.35, 0xdcc8a0);
  box("rock", x, y + 1.19, z, 0.86, 0.07, 0.86, 0.35, 0x7d8286);
}

/** Flat stones laid in the grass, from the door of the wing down to the road. */
function path() {
  const [a, b] = [blackGableAt(-6.3, 2.05), blackGableAt(-4.75, 2.05)], left = [a, [15.9, -70.2], [14.75, -68], [14.05, -65], [13.6, -61.2]], right = [b, [17.5, -69.3], [16.15, -67.5], [15.1, -65], [14.75, -61.2]];
  for (let k = 1; k < left.length; k++) crazyPaving([left[k - 1], right[k - 1], right[k], left[k]], (x, z) => ground(x, z) + 0.025, { size: 0.55, joint: 0.045, tones: [0xb4ac9a, 0xa8a08e, 0xbdb5a4, 0x9f9786], mortar: 0x6f7050, material: "rock", seed: 153 + k });
}

export function addBlackGableHouse() {
  path();
  backGable();
  eastSide();
  westSide();
  larchWing();
  valleyGable();
  roof();
  pillar();
}
