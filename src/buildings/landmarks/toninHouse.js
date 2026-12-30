// « Tche Tonin », north end of the row « Montée de la Salette » (plan and sources in world/saletteRow.js): pink block over a vaulted
// passage, porch between old posts with its paving, its raised floor and its raspberry rails, board gable and lean-to shed.
import { mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { apron, BACK, COURT, DECK, ENDS, LANE, laneAt as plan, laneOf, PLINTH, RECESS, TOE } from "../../world/saletteRow.js";
import { flight } from "../houseKit.js";
import { battens, stoneArch, throat } from "../planSides.js";
import { beam, shapedBaluster } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { castSlab } from "../trough.js";
import { glazing } from "./rowHouse.js";
import { framed, planks, surround } from "./saletteLane.js";
import { boardRail } from "./saletteRails.js";
import { at, EAST, east, north, pinkRoof, planking, shedRoof, south, surface, tones, west } from "./saletteRoofs.js";

const PINK = 0xcb8390, LARCH = 0xd0a07a, GOLD = 0xeab068, RUBBLE = 0xa9a294, FLAT = 0x868e90, OLD_WOOD = 0xa08a72, RASPBERRY = 0xa23a50, RED_BOARDS = 0x985a48;
const LOFT = 79.2, ROOM = 79.45, GALLERY = 80.07, PLATE = 82.03, SET = 0.46, POSTS = [29.35, 32.45], ROOM_END = 27.1;
const roofAt = (u) => () => pinkRoof(u) - 0.06;

function pinkBlock() {
  const f = west(LANE), { pink: S, porch: N } = ENDS, low = (t) => ground(...plan(LANE - 0.1, t)) - 0.35, DEEP = 2.2;
  const arch = { a: 22.32, b: 24.18, y1: 76.7, rise: 0.62 }, { outer, foot: spring } = stoneArch(f, arch, { ring: 0.3, count: 25, tones: (k) => tones([0x9c9a92, 0x8b8a83, 0xaaa79d][k % 3], k), joints: 0x8f8a7d });
  const frame = { a: 22.72, b: 23.55, y0: 77.72, y1: 78.52, depth: 0 }, hole = { a: 23.02, b: 23.36, y0: 78.04, y1: 78.31, depth: 0.3 };
  f.panel("roughcast", S, N, low, LOFT, PINK, [{ ...outer, y0: 73 }, frame]);
  f.panel("masonry", frame.a, frame.b, frame.y0, frame.y1, RUBBLE, [hole]);
  glazing(f, hole.a, hole.b, hole.y0, hole.y1, { wood: 0x5f4537, depth: 0.26, bar: 0.035 });
  for (const [a, b] of [[Math.max(S, outer.a), arch.a], [arch.b, outer.b]]) f.panel("stone", a, b, low, spring, RUBBLE);
  throat(f, arch, 74.6, DEEP, { jamb: "stone", shade: 0x9c968a, soffit: 0x8d887c });
  const back = west(LANE + DEEP), door = { a: 22.75, b: 23.65, y0: 75.14, y1: 76.6, depth: 0.1, solid: true };
  back.panel("stone", arch.a, arch.b, 74.6, arch.y1 + 0.02, 0x7d786e, [door]);
  planks(back, door.a, door.b, door.y0, door.y1, -0.06, 0x6d5343);
  // Larch storey, a little proud of the render.
  const FACE = LANE - 0.04, g = west(FACE), window = { a: 22.75, b: 23.7, y0: 80.75, y1: 81.9, depth: 0.12 };
  g.panel("timber", S, N, LOFT, roofAt(FACE), LARCH, [window]);
  battens(g, S, N, LOFT, roofAt(FACE), LARCH, 0.21, [window]);
  surface([[FACE, S], [LANE, S], [LANE, N], [FACE, N]], "timber", LARCH, () => LOFT, true);
  glazing(g, window.a, window.b, window.y0, window.y1, { wood: 0xa8703f, bars: [23.22], depth: 0.09 });
  // Return wall on the porch, iron rosette of its tie rod.
  const r = north(N), gate = { a: 1.75, b: 2.6, y0: COURT + 0.02, y1: 79.0, depth: 0.12, solid: true };
  r.panel("roughcast", LANE, BACK, (u) => Math.min(apron(u), COURT) - 0.35, ROOM, PINK, [gate]);
  r.panel("timber", FACE, SET, LOFT, (u) => pinkRoof(u) - 0.06, LARCH);
  planks(r, gate.a, gate.b, gate.y0, gate.y1, -0.08, 0x8a6a50);
  r.put("timber", (gate.a + gate.b) / 2, gate.y1 + 0.08, 0.02, 1.15, 0.16, 0.12, 0x7a5c46);
  // Two rings and their twelve bars.
  const ray = (a, l) => r.point(1.05 + l * Math.cos(a), 78.44 + l * Math.sin(a), 0.025);
  for (let k = 0; k < 24; k++) {
    const [a, b] = [(k * Math.PI) / 12, ((k + 1) * Math.PI) / 12];
    for (const l of [0.21, 0.125]) beam("iron", ray(a, l), ray(b, l), 0.009, 0x3a332f, true);
    if (k % 2) beam("iron", ray(a, 0.125), ray(a, 0.21), 0.008, 0x3a332f, true);
  }
}

/** Room of boards over the paving, back wall of the porch with its doors. */
function porchWalls() {
  const S = ENDS.porch, N = ENDS.north, f = west(SET), window = { a: 25.4, b: 26.25, y0: 80.8, y1: 82.25, depth: 0.12 }, roof = (u) => pinkRoof(u) - 0.06;
  f.panel("timber", S, ROOM_END, ROOM, roofAt(SET), LARCH, [window]);
  battens(f, S, ROOM_END, ROOM, roofAt(SET), LARCH, 0.21, [window]);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0xa8703f, bars: [25.82], depth: 0.09 });
  const n = north(ROOM_END), out = { a: 1.4, b: 2.3, y0: GALLERY + 0.02, y1: 82.05, depth: 0.12, solid: true };
  n.panel("timber", SET, BACK, ROOM, roof, 0xa8805c, [out]);
  planks(n, out.a, out.b, out.y0, out.y1, -0.08, 0x8a5f43);
  surface([[SET, S], [BACK, S], [BACK, ROOM_END], [SET, ROOM_END]], "timber", 0xd8a468, () => ROOM, true);
  for (const t of [25.5, 26.1, 26.7]) beam("timber", at(SET, t, ROOM - 0.08), at(BACK, t, ROOM - 0.08), 0.12, tones(0xc09060, t), false, 0.16);
  const b = west(BACK), pair = { a: 25.05, b: 26.75, y0: COURT + 0.02, y1: 79.25, depth: 0.2, solid: true }, small = { a: 28.92, b: 29.72, y0: 78.8, y1: 79.62, depth: 0.25, reveal: 0xd0cec6 }, arched = { a: 30.7, b: 31.95, y0: DECK + 0.02, y1: 79.72, rise: 0.42, arch: "flat", depth: 0.22, solid: true };
  b.panel("stone", S, N, COURT - 0.35, GALLERY - 0.06, 0xb5ac9c, [pair, framed(small, 0.13), arched]);
  b.panel("timber", ROOM_END, N, GALLERY - 0.06, roofAt(BACK), 0xa8805c, [{ a: 29.4, b: 30.6, y0: 81.0, y1: 82.1, depth: 0.12 }]);
  glazing(b, 29.4, 30.6, 81.0, 82.1, { wood: 0xa8703f, bars: [30.0], depth: 0.09 });
  glazing(b, pair.a, pair.b, pair.y0, pair.y1, { wood: GOLD, bars: [25.48, 25.9, 26.32], depth: 0.16, bar: 0.08 });
  for (const t of [25.27, 25.69, 26.11, 26.53]) b.put("timber", t, COURT + 0.24, -0.14, 0.36, 0.36, 0.045, tones(GOLD, t));
  for (const y of [COURT + 0.44, 78.05, 78.62]) b.put("timber", 25.9, y, -0.135, 1.6, y < 78 ? 0.08 : 0.03, 0.05, GOLD);
  glazing(b, small.a, small.b, small.y0, small.y1, { wood: GOLD, bars: [29.32], depth: 0.2, bar: 0.055 });
  surround(b, small, 0.13, 0xd0cec6);
  for (const [p, q] of [[28.36, 28.77], [29.87, 30.28]]) { planks(b, p, q, small.y0, small.y1, 0.035, RASPBERRY, 0.14); for (const y of [78.95, 79.47]) b.put("timber", (p + q) / 2, y, 0.066, q - p - 0.04, 0.08, 0.022, 0x8a3c45); }
  // Glazed door under its flat arch.
  const head = (t) => 79.3 + 0.42 * Math.sqrt(Math.max(0, 1 - ((t - 31.325) / 0.625) ** 2)) - 0.02;
  west(BACK + 0.185).panel("glass", 30.7, 31.95, DECK, head, 0x3c474c, [], [0.02, 0.06, 0.12, 0.2, 0.3, 0.42, 0.54].flatMap((d) => [31.325 - 0.625 + d, 31.325 + 0.625 - d]));
  for (const t of [30.75, 31.325, 31.9]) b.put("timber", t, (DECK + head(t)) / 2, -0.16, 0.1, head(t) - DECK, 0.06, GOLD);
  for (const y of [DECK + 0.09, DECK + 0.85, 79.25]) b.put("timber", 31.325, y, -0.16, 1.25, 0.1, 0.06, GOLD);
}

function porchFloors() {
  const S = ENDS.porch, N = ENDS.north, EDGE = 1.4, HEAD = 27.9, stone = "stone";
  // Paving: it meets the lane at its toe.
  const level = (x, z) => { const [u] = laneOf(x, z); return u > -0.1 ? apron(u) : mix(apron(-0.1), ground(x, z) + 0.02, Math.min(1, (-0.1 - u) / (-0.1 - TOE))); };
  // Rubble laid flat in a mortar level with it, the same as the walls under it (409ewNJD, g8488fbY).
  const strips = Math.ceil((BACK - TOE) / 0.4);
  for (let k = 0; k < strips; k++) {
    const [u, v] = [mix(TOE, BACK, k / strips), mix(TOE, BACK, (k + 1) / strips)];
    for (const [a, from, to] of [[u, S, ROOM_END], [Math.max(u, EDGE), ROOM_END, HEAD]]) if (a < v) surface([[a, from], [v, from], [v, to], [a, to]], "masonry", FLAT, level);
  }
  const side = (u, t) => level(...plan(u, t)) - 0.02, below = (u, t) => ground(...plan(u, t)) - 0.3;
  south(S).panel(stone, TOE + 0.05, LANE, (u) => below(u, S - 0.1), (u) => side(u, S), FLAT, [], [-0.5, -0.1]);
  north(ROOM_END).panel(stone, TOE + 0.05, EDGE, (u) => Math.min(below(u, ROOM_END + 0.15), RECESS - 0.3), (u) => side(u, ROOM_END), FLAT, [], [-0.5, -0.1]);
  west(EDGE).panel(stone, ROOM_END, HEAD, RECESS - 0.3, apron(EDGE) - 0.02, RUBBLE);
  // Raised floor on its rubble plinth, carried over the recess of the cellar by its beams.
  const [[INNER], [OUTER, TURN]] = PLINTH, low = RECESS - 0.3, under = DECK - 0.09, deck = [[BACK, HEAD], [BACK, N], [OUTER - 0.04, N], [OUTER - 0.04, TURN], [EDGE - 0.03, HEAD]];
  castSlab((u, t, y) => at(u, t, y), deck, () => DECK, DECK - 0.1, 0x97928a);
  surface(deck, "timber", 0x8a745c, () => under - 0.005, true);
  beam("timber", at(EDGE - 0.02, HEAD + 0.03, under - 0.07), at(OUTER + 0.02, TURN + 0.05, under - 0.07), 0.12, tones(RASPBERRY, 2), false, 0.14);
  west(OUTER).panel(stone, TURN, N, (t) => below(LANE - 0.15, t), under, RUBBLE);
  const doors = [{ a: 0.75, b: 1.6, y0: RECESS + 0.02, y1: 77.35, depth: 0.1, solid: true }, { a: HEAD + 0.15, b: TURN - 0.12, y0: RECESS + 0.02, y1: 77.35, depth: 0.1, solid: true }];
  for (const [f, a, b, door] of [[south(TURN), OUTER, INNER, doors[0]], [west(INNER), HEAD, TURN, doors[1]]]) {
    f.panel(stone, a, b, low, under, RUBBLE, [door]);
    planks(f, door.a, door.b, door.y0, door.y1, -0.06, 0x9a6a4a);
  }
  north(HEAD).panel(stone, EDGE, INNER, low, under, RUBBLE);
  south(HEAD).panel(stone, EDGE, BACK, COURT - 0.6, under, RUBBLE);
  // Steps up from the paving, raspberry like the rails.
  flight({ from: [...plan(2.08, HEAD), DECK], to: [...plan(2.08, 27.2), COURT], width: 1.16, count: 4, base: COURT - 0.5 }, 0x8f5a52, "timber", "timber");
}

function porchFrame(board) {
  const N = ENDS.north, u = 0.35, rail = { height: 1.02, width: 0.112, pitch: 0.18 };
  for (const [k, t] of POSTS.entries()) beam("timber", at(u, t, DECK - 0.02), at(u, t, PLATE), 0.3, tones(OLD_WOOD, k));
  beam("timber", at(u, ROOM_END, PLATE), at(u, N - 0.02, PLATE), 0.24, OLD_WOOD, false, 0.26);
  for (const [t, s] of [[POSTS[0], -1], [POSTS[0], 1], [POSTS[1], -1]]) beam("timber", at(u, t + 0.1 * s, PLATE - 0.95), at(u, t + 0.85 * s, PLATE - 0.12), 0.13, tones(OLD_WOOD, t + s), false, 0.15);
  beam("timber", at(SET + 0.1, ENDS.porch, ROOM - 0.14), at(SET + 0.1, POSTS[0] - 0.14, ROOM - 0.14), 0.2, OLD_WOOD, false, 0.24);
  west(u).panel("timber", ROOM_END, N, PLATE + 0.13, roofAt(u), GOLD);
  east(u + 0.04).panel("timber", ROOM_END, N, PLATE + 0.13, roofAt(u), 0xa8805c);
  // Upper gallery and its joists.
  const f = west(BACK), out = BACK - 0.3;
  planking(f, ROOM_END, N - 0.02, GALLERY, out, 0xa58460, { boards: 14, joists: [27.4, 28.35, 29.35, 30.3, 31.3, 32.45], beamShade: OLD_WOOD, size: [0.13, 0.17] });
  boardRail(board, at(u, ROOM_END + 0.02, GALLERY), at(u, POSTS[0] - 0.15, GALLERY), RASPBERRY, { ...rail, seed: 1 });
  boardRail(board, at(u, POSTS[0] + 0.15, GALLERY), at(u, POSTS[1] - 0.15, GALLERY), RASPBERRY, { ...rail, seed: 6 });
  // Raised floor: from the steps to the post, then between the posts.
  boardRail(board, at(1.32, 27.98, DECK), at(u, POSTS[0] - 0.62, DECK), RASPBERRY, { ...rail, seed: 3 });
  boardRail(board, at(u, POSTS[0] - 0.62, DECK), at(u, POSTS[0] - 0.15, DECK), RASPBERRY, rail);
  boardRail(board, at(u, POSTS[0] + 0.15, DECK), at(u, POSTS[1] - 0.15, DECK), RASPBERRY, { ...rail, seed: 5 });
  boardRail(board, at(1.44, 27.18, COURT), at(1.44, 27.93, DECK), RASPBERRY, rail);
  for (const [a, t, y] of [[1.44, 27.16, COURT], [1.38, 27.95, DECK], [u, POSTS[0] - 0.62, DECK]]) beam("timber", at(a, t, y - 0.05), at(a, t, y + 1.06), 0.09, 0x8a3c45);
  // Beam at the edge of the gallery, name of the house hung under the low one.
  beam("timber", at(u + 0.05, ROOM_END, GALLERY - 0.15), at(u + 0.05, N - 0.02, GALLERY - 0.15), 0.14, tones(OLD_WOOD, 3), false, 0.2);
  const w = west(SET + 0.04);
  signBoard("tcheTonin", w.e, w.map(28.4), 78.99, 0, { thick: 0.04, scale: 0.8 });
  for (const t of [28.1, 28.7]) beam("iron", w.point(t, 79.05, -0.02), w.point(t, 79.22, -0.02), 0.005, 0x3a332f, true);
}

function northGable() {
  const { north: N } = ENDS, f = north(N), low = (u) => ground(...plan(u, N + 0.15)) - 0.3, roof = (u) => pinkRoof(u) - 0.06, E = EAST;
  const door = { a: 1.25, b: 2.6, y0: DECK + 0.02, y1: 79.85, depth: 0.1, solid: true }, rubble = { a: 2.95, b: 6.05, y1: 81.9 };
  f.panel("stone", 0.2, E, low, DECK, RUBBLE);
  f.panel("timber", 0.2, rubble.a, DECK, roof, RED_BOARDS, [door]);
  f.panel("stone", rubble.a, rubble.b, DECK, rubble.y1, 0xb0a693);
  f.panel("timber", rubble.a, rubble.b, rubble.y1, roof, RED_BOARDS, [], [5.16]);
  f.panel("timber", rubble.b, E, DECK, roof, RED_BOARDS);
  south(N - 0.1).panel("timber", 0.35, BACK, DECK, roof, 0xa8805c, [door]);
  planks(f, door.a, door.a + 0.88, door.y0, door.y1, -0.06, 0x8a5f43);
  planks(f, door.a + 0.9, door.b, door.y0, door.y1, -0.06, 0x8a5f43);
  f.put("glass", door.a + 0.44, 79.25, -0.034, 0.34, 0.4, 0.01, 0x3c474c);
  signBoard("number34", f.e, f.map(0.72), 79.3, 0.012, { thick: 0.008, scale: 0.8 });
  castSlab((u, t, y) => at(u, t, y), [[0.9, N], [3.0, N], [3.0, N + 1.05], [0.9, N + 1.05]], () => DECK, DECK - 0.35, 0xa3a094);
  // Lean-to shed.
  const [w, n, e] = [5.2, 35.75, 10.85], top = (u, t) => shedRoof(u, t) - 0.06, g = (u, t) => ground(...plan(u, t)) - 0.3, floor = ground(...plan(4.8, 34.4));
  west(w).panel("timber", N, n, (t) => g(w - 0.1, t), (t) => top(w, t), RED_BOARDS, [{ a: 33.6, b: 34.9, y0: floor + 0.02, y1: floor + 2.0, depth: 0.08, solid: true }]);
  planks(west(w), 33.6, 34.9, floor + 0.02, floor + 2.0, -0.05, 0x7a4c3a);
  north(n).panel("timber", w, e, (u) => g(u, n + 0.1), (u) => top(u, n), RED_BOARDS);
  east(e).panel("timber", N, n, (t) => g(e + 0.1, t), (t) => top(e, t), RED_BOARDS);
}

/** Pickets along the lane, the gate left open for the path to the gable. */
function pickets() {
  for (const [t0, t1] of [[33.0, 33.35], [34.5, 37.4]]) {
    const n = Math.max(2, Math.round((t1 - t0) / 0.13)), y = (t) => ground(...plan(0.1, t));
    for (let k = 0; k <= n; k++) { const t = mix(t0, t1, k / n), h = 0.82 + 0.06 * noise(k * 5.1); beam("timber", at(0.1, t, y(t) - 0.1), at(0.1, t, y(t) + h), 0.075, tones(0x9c8468, k), false, 0.022); }
    for (const h of [0.22, 0.62]) beam("timber", at(0.135, t0, y(t0) + h), at(0.135, t1, y(t1) + h), 0.04, 0x8a745c, false, 0.06);
  }
}

export function addToninHouse() {
  const board = shapedBaluster();
  pinkBlock();
  porchWalls();
  porchFloors();
  porchFrame(board);
  northGable();
  pickets();
  board.dispose();
}
