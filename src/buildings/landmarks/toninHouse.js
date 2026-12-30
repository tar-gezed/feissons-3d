// « Tche Tonin », north end of the row « Montée de la Salette » (plan and sources in world/saletteRow.js): pink block over a vaulted
// passage, porch between old posts with its paving, its raised floor and its raspberry rails, board gable and lean-to shed.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { apron, BACK, COURT, COURT_END, courtSouth, DECK, ENDS, LANE, laneAt as plan, laneOf, MOUTH, mouthLevel, PASSAGE, PLINTH, RECESS, TOE } from "../../world/saletteRow.js";
import { flight } from "../houseKit.js";
import { battens, stoneArch, throat } from "../planSides.js";
import { beam, facadePanel, segment, shapedBaluster } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { bareStones } from "../stonework.js";
import { castSlab } from "../trough.js";
import { glazing } from "./rowHouse.js";
import { framed, planks, surround } from "./saletteLane.js";
import { boardRail } from "./saletteRails.js";
import { at, EAST, east, north, pinkRoof, planking, shedRoof, south, surface, tones, west } from "./saletteRoofs.js";

const PINK = 0xc06e80, LARCH = color(0xc48c52).multiplyScalar(1.4), RUBBLE = 0xa9a294, FLAT = 0x868e90, OLD_WOOD = 0xa08a72, RASPBERRY = 0xa23a50, RED_BOARDS = 0x985a48;
const GOLD = color(0xc07a34).multiplyScalar(2.1);
const LOFT = 79.55, ROOM = 79.74, GALLERY = 80.35, PLATE = 81.87, SET = 0.46, POSTS = [28.98, 32.45], ROOM_END = 26.85;
const roofAt = (u) => () => pinkRoof(u) - 0.06;

/** Stones round the little window: [t, height, width, height of the stone] (g8488f). */
const STONES = [
  [23.02, 78.88, 0.27, 0.16], [23.3, 78.88, 0.25, 0.15], [23.54, 78.87, 0.19, 0.17], [22.98, 78.7, 0.19, 0.16], [23.02, 78.54, 0.27, 0.13],
  [23.585, 78.67, 0.11, 0.18], [23.585, 78.49, 0.11, 0.14], [22.97, 78.39, 0.18, 0.12], [23.21, 78.385, 0.26, 0.12], [23.49, 78.38, 0.27, 0.11],
];

function pinkBlock() {
  const f = west(LANE), { pink: S, porch: N } = ENDS, low = (t) => ground(...plan(LANE - 0.1, t)) - 0.35, DEEP = 2.2;
  // Wide low arch of thin stones set on edge, long and uneven, grey-green among a few ochre ones.
  const arch = { a: 22.3, b: 24.14, y1: 77.15, rise: 0.5 }, { outer, foot: spring } = stoneArch(f, arch, { ring: 0.42, count: 29, uneven: 0.13, tones: (k) => tones([0x8d959a, 0x7d868a, 0x9ba3a6, 0x9a958a, 0x858f90][(k * 3) % 5], k), joints: 0x8f9290, skew: 0x8f9290 });
  // Render stopped on the rubble of the foot, level with the back of the arch; square of bare stones round the little window.
  const frame = { a: 22.87, b: 23.65, y0: 78.31, y1: 78.98, depth: 0 }, hole = { a: 23.19, b: 23.52, y0: 78.47, y1: 78.77, depth: 0.3 }, FOOT = 76.95;
  f.panel("roughcast", S, outer.b, low, LOFT, PINK, [{ ...outer, y0: 73 }, frame]);
  f.panel("roughcast", outer.b, N, FOOT, LOFT, PINK);
  f.panel("masonry", outer.b, N, low, FOOT, FLAT);
  f.panel("aged", frame.a, frame.b, frame.y0, frame.y1, 0x9a9c98, [hole]);
  bareStones(f.e, STONES.map(([t, y, w, h]) => [f.map(t), y, w, h]), { tones: [0xa3a7a4, 0x8d938f, 0xb2ada0, 0x9c9484], seed: 47 });
  glazing(f, hole.a, hole.b, hole.y0, hole.y1, { wood: GOLD, depth: 0.26, bar: 0.045 });
  for (const [a, b] of [[Math.max(S, outer.a), arch.a], [arch.b, outer.b]]) f.panel("masonry", a, b, low, spring, FLAT);
  throat(f, arch, PASSAGE - 0.4, DEEP, { jamb: "stone", shade: 0x9c968a, soffit: 0x8d887c });
  castSlab((u, t, y) => at(u, t, y), MOUTH, mouthLevel, PASSAGE - 0.7, 0xa3a29c);
  surface([[LANE, arch.a], [LANE + DEEP, arch.a], [LANE + DEEP, arch.b], [LANE, arch.b]], "plaster", 0x8f8c84, () => PASSAGE);
  const back = west(LANE + DEEP), door = { a: 22.75, b: 23.65, y0: PASSAGE + 0.02, y1: 76.85, depth: 0.1, solid: true };
  back.panel("stone", arch.a, arch.b, PASSAGE - 0.4, arch.y1 + 0.02, 0x7d786e, [door]);
  planks(back, door.a, door.b, door.y0, door.y1, -0.06, 0x6d5343);
  // Larch storey, a little proud of the render, its window at the back of a deep box of boards.
  const FACE = LANE - 0.04, g = west(FACE), window = { a: 22.95, b: 23.76, y0: 80.98, y1: 81.95, depth: 0.3, reveal: 0xc08850 };
  g.panel("timber", S, N, LOFT, roofAt(FACE), LARCH, [window]);
  battens(g, S, N, LOFT, roofAt(FACE), LARCH, 0.21, [window]);
  surface([[FACE, S], [LANE, S], [LANE, N], [FACE, N]], "timber", LARCH, () => LOFT, true);
  glazing(g, window.a, window.b, window.y0, window.y1, { wood: 0xa8703f, bars: [23.355], depth: 0.26 });
  // Return wall on the porch: low plank door under its lintel, iron rosette of the tie rod.
  const r = north(N), gate = { a: 1.93, b: 2.55, y0: COURT + 0.02, y1: 78.86, depth: 0.12, solid: true };
  r.panel("roughcast", LANE, BACK, (u) => apron(u) - 0.35, ROOM, PINK, [gate]);
  r.panel("timber", FACE, SET, LOFT, (u) => pinkRoof(u) - 0.06, LARCH);
  planks(r, gate.a, gate.b, gate.y0, gate.y1, -0.08, 0x7a5a44);
  r.put("timber", (gate.a + gate.b) / 2, gate.y1 + 0.08, 0.02, 0.98, 0.16, 0.12, 0x6a5040);
  // Two rings and their twelve bars.
  const ray = (a, l) => r.point(1.08 + l * Math.cos(a), 78.78 + l * Math.sin(a), 0.025);
  for (let k = 0; k < 24; k++) {
    const [a, b] = [(k * Math.PI) / 12, ((k + 1) * Math.PI) / 12];
    for (const l of [0.23, 0.14]) beam("paint", ray(a, l), ray(b, l), 0.009, 0x3a332f, true);
    if (k % 2) beam("paint", ray(a, 0.14), ray(a, 0.23), 0.008, 0x3a332f, true);
  }
}

/** Glazed door of the paving: three leaves of four panes over a panel. */
function gardenDoor(f, door) {
  const n = 3, wide = (door.b - door.a) / n, D = -door.depth + 0.04, panel = door.y0 + 0.4;
  f.put("glass", (door.a + door.b) / 2, (panel + door.y1) / 2, D - 0.012, door.b - door.a, door.y1 - panel, 0.012, 0x3c474c);
  for (let k = 0; k < n; k++) {
    const a = door.a + k * wide, m = a + wide / 2, stile = 0.075, inner = wide - 2 * stile;
    for (const t of [a + stile / 2, a + wide - stile / 2]) f.put("timber", t, (door.y0 + door.y1) / 2, D, stile - 0.004, door.y1 - door.y0, 0.05, tones(GOLD, k + t));
    f.put("timber", m, door.y1 - 0.05, D, inner, 0.1, 0.048, tones(GOLD, k + 4));
    f.put("timber", m, door.y0 + 0.055, D, inner, 0.11, 0.048, tones(GOLD, k + 5));
    f.put("timber", m, panel - 0.04, D, inner, 0.08, 0.048, tones(GOLD, k + 6));
    f.put("timber", m, (door.y0 + panel + 0.03) / 2, D - 0.012, inner, panel - door.y0 - 0.19, 0.03, tones(GOLD, k + 8));
    for (const s of [0.25, 0.5, 0.75]) f.put("timber", m, mix(panel, door.y1 - 0.1, s), D, inner, 0.026, 0.036, GOLD);
  }
}

/** Room of boards over the paving, back wall of the porch with its doors. */
function porchWalls() {
  const S = ENDS.porch, N = ENDS.north, f = west(SET), window = { a: 25.3, b: 26.1, y0: 80.93, y1: 82.05, depth: 0.3, reveal: 0xc08850 }, roof = (u) => pinkRoof(u) - 0.06;
  f.panel("timber", S, ROOM_END, ROOM, roofAt(SET), LARCH, [window]);
  battens(f, S, ROOM_END, ROOM, roofAt(SET), LARCH, 0.21, [window]);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0xa8703f, bars: [25.7], depth: 0.26 });
  const n = north(ROOM_END), out = { a: 1.4, b: 2.3, y0: GALLERY + 0.02, y1: 82.2, depth: 0.12, solid: true };
  n.panel("timber", SET, BACK, ROOM, roof, 0xa8805c, [out]);
  planks(n, out.a, out.b, out.y0, out.y1, -0.08, 0x8a5f43);
  surface([[SET, S], [BACK, S], [BACK, ROOM_END], [SET, ROOM_END]], "timber", 0xd8a468, () => ROOM, true);
  for (const t of [25.75, 26.6]) beam("timber", at(SET, t, ROOM - 0.08), at(BACK, t, ROOM - 0.08), 0.12, tones(0xc09060, t), false, 0.16);
  const b = west(BACK), pair = { a: 24.96, b: 26.45, y0: COURT + 0.02, y1: 79.6, depth: 0.2, solid: true }, small = { a: 28.6, b: 29.3, y0: 79.1, y1: 79.96, depth: 0.25, reveal: 0xd0cec6 };
  const arched = { a: 30.32, b: 31.57, y0: DECK + 0.02, y1: 80.1, rise: 0.2, arch: "flat", depth: 0.22, solid: true };
  b.panel("stone", S, N, COURT - 0.35, GALLERY - 0.06, 0xb5ac9c, [pair, framed(small, 0.13), arched]);
  b.panel("timber", ROOM_END, N, GALLERY - 0.06, roofAt(BACK), 0xa8805c, [{ a: 29.4, b: 30.6, y0: 81.2, y1: 82.3, depth: 0.12 }]);
  glazing(b, 29.4, 30.6, 81.2, 82.3, { wood: 0xa8703f, bars: [30.0], depth: 0.09 });
  gardenDoor(b, pair);
  glazing(b, small.a, small.b, small.y0, small.y1, { wood: GOLD, bars: [(small.a + small.b) / 2], depth: 0.2, bar: 0.055 });
  for (const y of [79.4, 79.68]) b.put("timber", (small.a + small.b) / 2, y, -0.18, small.b - small.a, 0.022, 0.04, GOLD);
  surround(b, small, 0.13, 0xd0cec6);
  // Shutters open against the wall, each half as wide as the window.
  const half = (small.b - small.a) / 2;
  for (const p of [small.a - 0.15 - half, small.b + 0.15]) {
    planks(b, p, p + half, small.y0, small.y1, 0.035, RASPBERRY, 0.12);
    for (const y of [small.y0 + 0.15, small.y1 - 0.15]) b.put("timber", p + half / 2, y, 0.066, half - 0.04, 0.08, 0.022, 0x8a3c45);
  }
  // Glazed door under its flat arch, cream frame.
  const [l, r] = [arched.a, arched.b], m = (l + r) / 2, h = (r - l) / 2, head = (t) => arched.y1 - arched.rise * ((t - m) / h) ** 2 - 0.02, wood = 0xc8ab84;
  west(BACK + 0.185).panel("glass", l, r, DECK, head, 0x3c474c, [], [0.02, 0.06, 0.12, 0.2, 0.3, 0.42, 0.54].flatMap((d) => [l + d, r - d]));
  for (const t of [l + 0.06, r - 0.06]) b.put("timber", t, (DECK + head(t)) / 2, -0.15, 0.12, head(t) - DECK, 0.06, wood);
  for (let k = 0; k < 8; k++) { const [p, q] = [l + ((r - l) * k) / 8, l + ((r - l) * (k + 1)) / 8]; beam("timber", b.point(p, head(p) - 0.05, -0.15), b.point(q, head(q) - 0.05, -0.15), 0.06, wood, false, 0.1); }
  b.put("timber", m, DECK + 0.32, -0.15, r - l, 0.6, 0.05, wood);
}

function porchFloors() {
  const S = ENDS.porch, N = ENDS.north, EDGE = 1.42, HEAD = COURT_END, stone = "stone", level = (x, z) => apron(laneOf(x, z)[0]), below = (u, t) => ground(...plan(u, t)) - 0.3;
  // Paving of rubble laid flat in a mortar level with it, the same as the walls under it (409ewNJD, g8488fbY, -c2rDMvX).
  const strips = [TOE, LANE, 0.6, 1.05, 1.5, 1.95, 2.4, BACK];
  for (let k = 1; k < strips.length; k++) { const [u, v] = [strips[k - 1], strips[k]]; surface([[u, courtSouth(u)], [v, courtSouth(v)], [v, HEAD], [u, HEAD]], "masonry", FLAT, level); }
  // Low wall that carries it along the lane, turning to the corner of the pink block and to the recess of the cellar.
  west(TOE).panel("masonry", courtSouth(TOE), HEAD, (t) => below(TOE - 0.05, t), apron(TOE), FLAT);
  const corner = segment(plan(TOE, courtSouth(TOE)), plan(LANE, S), -1);
  facadePanel(corner, "masonry", 0, corner.len, below(TOE - 0.05, courtSouth(TOE)), below(LANE - 0.05, S - 0.05), apron(TOE), apron(LANE), color(FLAT));
  north(HEAD).panel("masonry", TOE, EDGE, RECESS - 0.3, apron, FLAT);
  // Raised floor on its rubble plinth, carried over the recess of the cellar by its beams.
  const [[INNER], [OUTER, TURN]] = PLINTH, low = RECESS - 0.3, under = DECK - 0.09, deck = [[BACK, HEAD], [BACK, N], [OUTER - 0.04, N], [OUTER - 0.04, TURN], [EDGE - 0.03, HEAD]];
  castSlab((u, t, y) => at(u, t, y), deck, () => DECK, DECK - 0.1, 0x97928a);
  surface(deck, "timber", 0x8a745c, () => under - 0.005, true);
  beam("timber", at(EDGE - 0.02, HEAD + 0.03, under - 0.07), at(OUTER + 0.02, TURN + 0.05, under - 0.07), 0.12, tones(RASPBERRY, 2), false, 0.14);
  west(OUTER).panel("masonry", TURN, N, (t) => below(LANE - 0.15, t), under, 0xa0a6ac);
  // Flags of the recess, a long stone for its threshold.
  surface([[-0.12, HEAD], [INNER, HEAD], [INNER, TURN], [OUTER, TURN]], "masonry", FLAT, () => RECESS + 0.03);
  castSlab((u, t, y) => at(u, t, y), [[-0.36, HEAD], [-0.12, HEAD], [OUTER, TURN - 0.12], [OUTER - 0.22, TURN - 0.02]], () => RECESS + 0.09, RECESS - 0.3, 0xa8a498);
  const doors = [{ a: 0.75, b: 1.6, y0: RECESS + 0.02, y1: 77.75, depth: 0.1, solid: true }, { a: HEAD + 0.35, b: TURN - 0.25, y0: RECESS + 0.02, y1: 77.75, depth: 0.1, solid: true }];
  for (const [f, a, b, door] of [[south(TURN), OUTER, INNER, doors[0]], [west(INNER), HEAD, TURN, doors[1]]]) {
    f.panel("masonry", a, b, low, under, FLAT, [door]);
    planks(f, door.a, door.b, door.y0, door.y1, -0.06, 0x9a6a4a);
  }
  north(HEAD).panel(stone, EDGE, INNER, low, under, RUBBLE);
  south(HEAD).panel(stone, EDGE, BACK, COURT - 0.6, under, RUBBLE);
  // Steps up from the paving, raspberry like the rails.
  flight({ from: [...plan(2.08, HEAD), DECK], to: [...plan(2.08, HEAD - 0.62), COURT], width: 1.3, count: 3, base: COURT - 0.5 }, 0x8f5a52, "timber", "timber");
}

function porchFrame(board) {
  const N = ENDS.north, u = 0.35, HEAD = COURT_END, rail = { height: 0.84, width: 0.112, pitch: 0.18 };
  for (const [k, t] of POSTS.entries()) beam("timber", at(u, t, DECK - 0.02), at(u, t, PLATE), 0.3, tones(OLD_WOOD, k));
  // Block of stone under the first post.
  const block = [[u - 0.22, POSTS[0] - 0.24], [u + 0.22, POSTS[0] - 0.24], [u + 0.22, POSTS[0] + 0.24], [u - 0.22, POSTS[0] + 0.24]];
  castSlab((p, t, y) => at(p, t, y), block, () => DECK + 0.13, DECK - 0.09, 0xb4aa98);
  beam("timber", at(u, ROOM_END, PLATE), at(u, N - 0.02, PLATE), 0.24, OLD_WOOD, false, 0.26);
  for (const [t, s, l] of [[POSTS[0], -1, 1.5], [POSTS[0], 1, 1.5], [POSTS[1], -1, 1.5]]) beam("timber", at(u, t + 0.1 * s, PLATE - 1.35), at(u, t + l * s, PLATE - 0.12), 0.15, tones(OLD_WOOD, t + s), false);
  // Old beam under the room of boards, from the pink block to the post.
  beam("timber", at(SET - 0.08, ENDS.porch, ROOM - 0.13), at(u, POSTS[0] - 0.14, ROOM - 0.18), 0.18, OLD_WOOD, false, 0.22);
  west(u).panel("timber", ROOM_END, N, PLATE + 0.13, roofAt(u), LARCH);
  east(u + 0.04).panel("timber", ROOM_END, N, PLATE + 0.13, roofAt(u), 0xa8805c);
  // Upper gallery and its joists.
  const f = west(BACK), out = BACK - 0.3;
  planking(f, ROOM_END, N - 0.02, GALLERY, out, 0xa58460, { boards: 14, joists: [27.4, 28.35, 29.35, 30.3, 31.3, 32.45], beamShade: OLD_WOOD, size: [0.13, 0.17] });
  boardRail(board, at(u, ROOM_END + 0.02, GALLERY), at(u, POSTS[0] - 0.15, GALLERY), RASPBERRY, { ...rail, seed: 1 });
  boardRail(board, at(u, POSTS[0] + 0.15, GALLERY), at(u, POSTS[1] - 0.15, GALLERY), RASPBERRY, { ...rail, seed: 6 });
  // Raised floor: from the steps to the post, then between the posts.
  boardRail(board, at(1.36, HEAD + 0.06, DECK), at(u, POSTS[0] - 0.3, DECK), RASPBERRY, { ...rail, seed: 3 });
  boardRail(board, at(u, POSTS[0] + 0.24, DECK), at(u, 30.65, DECK), RASPBERRY, { ...rail, seed: 5 });
  boardRail(board, at(u, 30.65, DECK), at(u, POSTS[1] - 0.15, DECK), RASPBERRY, { ...rail, seed: 8 });
  boardRail(board, at(1.44, HEAD - 0.64, COURT), at(1.44, HEAD + 0.02, DECK), RASPBERRY, rail);
  for (const [a, t, y] of [[1.44, HEAD - 0.66, COURT], [1.4, HEAD + 0.05, DECK], [u, 30.65, DECK]]) beam("timber", at(a, t, y - 0.05), at(a, t, y + 0.88), 0.09, 0x8a3c45);
  // Beam at the edge of the gallery, name of the house hung under the low one.
  beam("timber", at(u + 0.05, ROOM_END, GALLERY - 0.12), at(u + 0.05, N - 0.02, GALLERY - 0.12), 0.14, tones(OLD_WOOD, 3), false, 0.2);
  const w = west(u + 0.02);
  signBoard("tcheTonin", w.e, w.map(28.2), 79.2, 0, { thick: 0.04, scale: 0.8 });
  for (const t of [27.9, 28.5]) beam("paint", w.point(t, 79.26, -0.02), w.point(t, 79.46, -0.02), 0.005, 0x3a332f, true);
}

function northGable() {
  const { north: N } = ENDS, f = north(N), low = (u) => ground(...plan(u, N + 0.15)) - 0.3, roof = (u) => pinkRoof(u) - 0.06, E = EAST;
  const door = { a: 1.25, b: 2.6, y0: DECK + 0.02, y1: 80.15, depth: 0.1, solid: true }, rubble = { a: 2.95, b: 6.05, y1: 81.9 };
  f.panel("stone", 0.2, E, low, DECK, RUBBLE);
  f.panel("timber", 0.2, rubble.a, DECK, roof, RED_BOARDS, [door]);
  f.panel("stone", rubble.a, rubble.b, DECK, rubble.y1, 0xb0a693);
  f.panel("timber", rubble.a, rubble.b, rubble.y1, roof, RED_BOARDS, [], [5.16]);
  f.panel("timber", rubble.b, E, DECK, roof, RED_BOARDS);
  south(N - 0.1).panel("timber", 0.35, BACK, DECK, roof, 0xa8805c, [door]);
  planks(f, door.a, door.a + 0.88, door.y0, door.y1, -0.06, 0x8a5f43);
  planks(f, door.a + 0.9, door.b, door.y0, door.y1, -0.06, 0x8a5f43);
  f.put("glass", door.a + 0.44, 79.62, -0.034, 0.34, 0.4, 0.01, 0x3c474c);
  signBoard("number34", f.e, f.map(0.72), 79.68, 0.012, { thick: 0.008, scale: 0.8 });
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
