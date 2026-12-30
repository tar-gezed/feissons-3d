// Lane side of the row « Montée de la Salette » (plan and sources in world/saletteRow.js; corner house in saletteCorner.js):
// cream house with its stair and its two galleries of sawn balusters, the white house 24 with its bare stones.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ENDS, LANDINGS, LANE, laneAt as plan, SLAB } from "../../world/saletteRow.js";
import { flight } from "../houseKit.js";
import { beam, shapedBaluster } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { bareStones } from "../stonework.js";
import { castSlab } from "../trough.js";
import { glazing } from "./rowHouse.js";
import { at, creamRoof, north, oldRoof, planking, south, tones, west, whiteRoof } from "./saletteRoofs.js";
import { boardRail, turnedPost } from "./saletteRails.js";

const CREAM = 0xd6ccb4, WHITE = 0xcbccca, BROWN = 0x5f4234, STAIR = 0xa3603f, FADED = 0xb08074, DARK = 0x6b4d3c, CEMENT = 0x9c9a94, RUBBLE = 0x9a9082;
const YAW = 0.143, foot = (u) => (t) => ground(...plan(u, t)) - 0.3;

/** Boards of a door set in its opening. */
export function planks(f, a, b, y0, y1, d, shade, wide = 0.14) {
  const n = Math.max(1, Math.round((b - a) / wide));
  for (let k = 0; k < n; k++) f.put("timber", mix(a, b, (k + 0.5) / n), (y0 + y1) / 2, d, (b - a) / n - 0.006, y1 - y0, 0.04, tones(shade, k + a));
}

/** Room left in a wall for the surround of an opening, `wide` on each side (or left, right, bottom, top). */
export const framed = (h, wide) => { const [l, r, b, t] = Array.isArray(wide) ? wide : [wide, wide, wide, wide]; return { a: h.a - l, b: h.b + r, y0: h.y0 - b, y1: h.y1 + t, depth: 0 }; };
/** Surround flush with the wall, in the room left by `framed`. */
export const surround = (f, h, wide, shade = CEMENT, material = "plaster") => { const o = framed(h, wide); f.panel(material, o.a, o.b, o.y0, o.y1, shade, [h]); };

function creamStair(board) {
  const OUT = 1.24, AXIS = LANE - 1.15, [low, high] = LANDINGS, T = { toe: 9.62, one: 11.3, two: 12.25, three: 13.06, end: 16.45 }, face = west(LANE - OUT);
  const start = ground(...plan(LANE - 0.62, T.toe)), middle = (t) => plan(LANE - OUT / 2, t), below = (t0, way) => (s) => ground(...plan(LANE - OUT / 2, t0 + way * s)) - 0.3;
  flight({ from: [...middle(T.one), low], to: [...middle(T.toe), start], width: OUT, count: 8, base: below(T.one, -1) }, RUBBLE, "stone", "rock");
  flight({ from: [...middle(T.three), high], to: [...middle(T.two), low], width: OUT, count: 3, base: below(T.three, -1) }, WHITE, "plaster", "rock");
  // Rubble under the first landing; plank doors, then rubble, under the second.
  face.panel("stone", T.one, T.two, foot(LANE - OUT), low - 0.09, RUBBLE);
  castSlab((u, t, y) => at(u, t, y), [[LANE, T.one], [LANE, T.two], [LANE - OUT - 0.03, T.two], [LANE - OUT - 0.03, T.one]], () => low, low - 0.1, 0xa39f95);
  const store = { a: 13.35, b: 15.25, y0: 73.2, y1: high - 0.2, depth: 0.1, solid: true };
  face.panel("stone", T.three, T.end, foot(LANE - OUT), high - 0.13, RUBBLE, [store]);
  north(T.end).panel("stone", LANE - OUT, LANE, foot(0).call(null, T.end), high - 0.13, RUBBLE);
  planks(face, store.a, store.b, store.y0, store.y1, -0.05, STAIR, 0.19);
  castSlab((u, t, y) => at(u, t, y), [[LANE, T.three], [LANE, T.end], [LANE - OUT - 0.04, T.end], [LANE - OUT - 0.04, T.three]], () => high, high - 0.14, 0xaeaaa0);
  const run = [[T.toe, start], [T.one, low], [T.two, low], [T.three, high], [15.1, high], [T.end - 0.07, high]];
  for (const [k, [t, y]] of run.entries()) {
    turnedPost(at(AXIS, t, y), STAIR, YAW);
    if (k) boardRail(board, at(AXIS, run[k - 1][0], run[k - 1][1]), at(AXIS, t, y), STAIR, { seed: k * 3 });
  }
  boardRail(board, at(AXIS, T.end - 0.07, high), at(LANE, T.end - 0.07, high), STAIR, { seed: 5 });
}

function creamHouse(board) {
  const f = west(LANE), { cream: S, white: N } = ENDS, LOFT = 79.05, FLOORS = [76.55, 76.95], STEP = 12.9, roof = (t) => creamRoof(LANE, t) - 0.06;
  const cellar = { a: 8.2, b: 9.12, y0: 72.1, y1: 73.85, rise: 0.24, arch: "flat", depth: 0.36, solid: true }, alcove = { a: 10.95, b: 12.15, y0: LANDINGS[0], y1: 76.05, rise: 0.34, arch: "flat", depth: 0.42, solid: true };
  const window = { a: 8.4, b: 9.55, y0: 75.2, y1: 76.42, depth: 0.34 }, french = { a: 13.68, b: 14.8, y0: LANDINGS[1] + 0.03, y1: 76.6, depth: 0.16, solid: true };
  const doors = [{ a: 11.35, b: 12.15, y0: FLOORS[0] + 0.02, y1: 78.5, depth: 0.14, solid: true }, { a: 14.0, b: 14.85, y0: FLOORS[1] + 0.02, y1: 78.88, depth: 0.14, solid: true }];
  f.panel("roughcast", S, N, foot(LANE - 0.1), LOFT, CREAM, [cellar, alcove, window, french, ...doors]);
  f.panel("timber", 12.4, N, LOFT, roof, BROWN);
  planks(f, cellar.a, cellar.b, cellar.y0, cellar.y1, -0.32, 0x3a332f, 0.11);
  signBoard("number16", f.e, f.map(8.66), 73.42, -0.29, { thick: 0.012, scale: 0.7 });
  // Back of the alcove, its door with one pane.
  west(LANE + 0.36).panel("roughcast", alcove.a, alcove.b, alcove.y0, alcove.y1, CREAM);
  f.put("timber", 11.58, 74.95, -0.34, 0.8, 1.72, 0.05, BROWN);
  f.put("glass", 11.58, 75.35, -0.31, 0.46, 0.62, 0.012, 0x3c474c);
  glazing(f, window.b - 0.72, window.b, window.y0, window.y1, { wood: BROWN, depth: 0.3, bar: 0.06 });
  f.put("roughcast", window.a + 0.215, (window.y0 + window.y1) / 2, -0.3, 0.43, window.y1 - window.y0, 0.08, CREAM);
  for (const h of [french, ...doors]) glazing(f, h.a, h.b, h.y0, h.y1, { wood: BROWN, bars: [(h.a + h.b) / 2], depth: 0.13 });
  // Shutters folded on the wall: the window has one leaf, the french window two.
  const leaf = (a, b, y0, y1) => { planks(f, a, b, y0, y1, 0.035, BROWN, 0.13); for (const y of [y0 + 0.18, y1 - 0.18]) f.put("timber", (a + b) / 2, y, 0.066, b - a - 0.04, 0.09, 0.022, 0x523829); };
  leaf(7.75, 8.36, 75.2, 76.42);
  leaf(13.08, 13.64, 74.72, 76.58);
  leaf(14.85, 15.41, 74.72, 76.58);

  // Gallery in two levels, one step between them.
  const beams = { thick: 0.045, beamShade: 0x80604c, size: [0.14, 0.17] }, [d0, d1] = [1.0, 0.95], wood = 0xb8785c;
  planking(f, 7.95, STEP, FLOORS[0], d0, wood, { ...beams, joists: [8.1, 9.85, 11.2, 12.75] });
  planking(f, STEP, 16.05, FLOORS[1], d1, wood, { ...beams, joists: [13.1, 14.95, 15.95] });
  f.put("timber", STEP + 0.015, (FLOORS[0] + FLOORS[1]) / 2 - 0.05, d1 / 2, 0.03, FLOORS[1] - FLOORS[0], d1, wood);
  f.put("timber", STEP - 0.16, FLOORS[0] + 0.1, d1 / 2, 0.32, 0.2, d1 - 0.12, wood);
  const [a0, a1] = [LANE - d0 + 0.07, LANE - d1 + 0.07], walk = [[a0, 8.02, 0], [a0, 10.6, 0], [a0, STEP - 0.05, 0], [a1, STEP + 0.12, 1], [a1, 14.7, 1], [a1, 15.98, 1]];
  for (const [k, [u, t, s]] of walk.entries()) {
    turnedPost(at(u, t, FLOORS[s]), FADED, YAW);
    if (k && walk[k - 1][2] === s) boardRail(board, at(walk[k - 1][0], walk[k - 1][1], FLOORS[s]), at(u, t, FLOORS[s]), FADED, { seed: k * 5 });
  }
  boardRail(board, at(LANE, 8.02, FLOORS[0]), at(a0, 8.02, FLOORS[0]), FADED);
  boardRail(board, at(LANE, 15.98, FLOORS[1]), at(a1, 15.98, FLOORS[1]), FADED);

  // Roof terrace over the gallery, cut in the slope: its floor, the boards of the loft behind it, its rail.
  const OUT = 1.0, INNER = 1.5, back = west(INNER), line = LANE - OUT + 0.07, open = { a: 9.2, b: 10.5, y0: LOFT + 0.02, y1: 81.1, depth: 0.12, solid: true };
  planking(f, S + 0.03, 12.4, LOFT, OUT, 0xa08a70, { boards: 13, from: LANE - INNER, joists: [7.7, 8.9, 10.1, 11.3, 12.3], beamShade: 0xa06e54, size: [0.1, 0.15] });
  back.panel("timber", S, 12.4, LOFT - 0.05, (t) => creamRoof(INNER, t) - 0.06, 0x8a6550, [open]);
  glazing(back, open.a, open.b, open.y0, open.y1, { wood: BROWN, bars: [9.85], depth: 0.1 });
  south(12.4).panel("timber", LANE, INNER, LOFT - 0.05, (u) => creamRoof(u, 12.4) - 0.06, BROWN);
  north(S).panel("timber", (LOFT - 79.2 + 0.05) / 0.35, INNER, LOFT - 0.05, (u) => oldRoof(u) - 0.06, 0x8a6550);
  f.put("timber", (S + 12.45) / 2, LOFT - 0.16, OUT + 0.015, 12.4 - S, 0.36, 0.03, 0x6d4432);
  for (const [t0, t1] of [[7.62, 10.0], [10.0, 12.33]]) { boardRail(board, at(line, t0, LOFT), at(line, t1, LOFT), 0xb09486, { seed: 2 }); turnedPost(at(line, t0, LOFT), 0xb09486, YAW, { low: 0.02 }); }
  turnedPost(at(line, 12.33, LOFT), 0xb09486, YAW, { low: 0.02 });
  boardRail(board, at(line, 12.33, LOFT), at(LANE, 12.33, LOFT), 0xb09486);
  boardRail(board, at(line, 7.62, LOFT), at(INNER, 7.62, LOFT), 0xb09486);
  beam("timber", at(line, 12.28, FLOORS[0]), at(line, 12.28, LOFT - 0.05), 0.12, 0x584034);
  beam("timber", at(line, 12.35, LOFT), at(line, 12.35, creamRoof(line, 12.3) - 0.15), 0.12, 0x584034);
}

/** Stones left bare in the white lime of 24: [t, y, width, height], set from two panoramas of the lane (oBJWww and g8488f). */
const BARE = [
  [17.32, 78.92, 0.32, 0.18], [17.72, 78.79, 0.26, 0.2], [17.78, 78.56, 0.22, 0.2], [19.09, 78.85, 0.25, 0.25], [19.72, 78.26, 0.3, 0.26], [19.99, 78.16, 0.23, 0.18], [19.83, 78.07, 0.17, 0.12], [19.96, 77.96, 0.21, 0.18],
  [17.11, 78.19, 0.16, 0.12], [16.98, 78.12, 0.1, 0.15], [17.06, 77.95, 0.25, 0.18], [17.69, 77.67, 0.28, 0.12], [18.86, 77.17, 0.31, 0.18], [18.96, 76.86, 0.13, 0.13], [19.03, 76.74, 0.2, 0.11], [18.86, 76.76, 0.1, 0.09],
  [19.2, 76.63, 0.16, 0.1], [18.2, 76.79, 0.19, 0.25], [18.06, 76.64, 0.16, 0.12], [17.92, 76.66, 0.16, 0.11], [17.85, 76.44, 0.47, 0.28], [20.32, 76.55, 0.46, 0.44], [20.11, 76.86, 0.25, 0.19], [20.3, 76.8, 0.1, 0.07],
  [21.64, 77.38, 0.1, 0.11], [21.67, 77.28, 0.05, 0.06], [21.6, 77.27, 0.09, 0.08], [21.6, 77.19, 0.18, 0.08], [20.4, 78.6, 0.2, 0.15], [21.28, 78.83, 0.2, 0.24], [21.62, 78.52, 0.15, 0.18], [16.71, 75.68, 0.16, 0.13], [16.84, 75.57, 0.19, 0.12], [18.45, 75.54, 0.16, 0.13],
];
/** Weathered brown ones: beside the window, over the meter, at the foot of the wall. */
const RUSSET = [[16.88, 76.99, 0.21, 0.22], [18.77, 76.0, 0.26, 0.13], [19.55, 76.05, 0.33, 0.16], [18.52, 75.23, 0.34, 0.42]];

function whiteHouse(board) {
  const f = west(LANE), { white: S, pink: N } = ENDS, FLOOR = 79.15, roof = () => whiteRoof(LANE) - 0.06, oak = 0x6e4534;
  const window = { a: 18.07, b: 19.4, y0: 77.29, y1: 78.41, depth: 0.3, reveal: 0x8a5a42 }, door = { a: 20.58, b: 21.48, y0: SLAB + 0.35, y1: 78.42, depth: 0.3, reveal: 0x7a4a34 }, cellar = { a: 17.05, b: 17.98, y0: 74.0, y1: 75.95, depth: 0.4, solid: true };
  const meter = { a: 19.78, b: 20.34, y0: SLAB - 0.3, y1: SLAB + 0.01, depth: 0.2, solid: true };
  // Rubble bared beside the vaulted passage of the next house.
  const PIER_FOOT = { a: 21.7, b: N, y0: 73, y1: 77.14, depth: 0 };
  f.panel("homePlaster", S, N, foot(LANE - 0.1), FLOOR, WHITE, [window, door, cellar, meter, PIER_FOOT]);
  f.panel("masonry", PIER_FOOT.a, PIER_FOOT.b, foot(LANE - 0.1), PIER_FOOT.y1, 0x868e90);
  const stones = (list) => list.map(([t, y, w, h]) => [f.map(t), y, w, h]);
  bareStones(f.e, stones(BARE), { tones: [0xa8a69c, 0x9a9b95, 0xb2ada0, 0xa3a097], seed: 24 });
  bareStones(f.e, stones(RUSSET), { tones: [0x9a7d5e, 0xa88a66, 0x8d7a66], seed: 25 });
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0x9a6243, bars: [18.75], depth: 0.26 });
  f.put("timber", 18.73, 78.51, 0.02, 1.66, 0.19, 0.12, oak);
  f.put("timber", 18.735, 77.26, 0.03, 1.4, 0.05, 0.14, oak);
  f.put("timber", 17.54, 76.04, 0.02, 1.24, 0.17, 0.12, oak);
  signBoard("number24", f.e, f.map(17.98), 76.04, 0.086, { thick: 0.008, scale: 0.6 });
  planks(f, cellar.a + 0.02, cellar.b - 0.02, cellar.y0, cellar.y1, -0.36, 0x7c4e3a);
  f.put("timber", 20.08, SLAB + 0.1, 0.02, 0.66, 0.18, 0.1, oak);
  planks(f, meter.a, meter.b, meter.y0, meter.y1, -0.18, 0x4a3a30);
  // Glazed door in its brown casing, three boards under the pane, box of the roller shutter over it.
  const leaf = color(0xc07a34).multiplyScalar(1.35), [l, r, sill, head] = [door.a + 0.07, door.b - 0.07, door.y0, door.y1], m = (l + r) / 2, D = -0.2;
  for (const t of [door.a + 0.02, door.b - 0.02]) f.put("timber", t, (sill + head) / 2, -0.12, 0.1, head - sill, 0.28, 0x7a4a34);
  for (const t of [l + 0.06, r - 0.06]) f.put("timber", t, (sill + head) / 2, D, 0.12, head - sill, 0.06, leaf);
  f.put("timber", m, head - 0.07, D, r - l - 0.24, 0.14, 0.06, leaf);
  for (let k = 0; k < 4; k++) f.put("timber", m, sill + 0.075 + k * 0.145, D + (k ? -0.012 : 0.012), r - l - 0.24, 0.14, 0.05, tones(leaf, k));
  f.put("glass", m, (sill + 0.58 + head - 0.14) / 2, D - 0.01, r - l - 0.24, head - sill - 0.72, 0.012, 0x3c474c);
  f.put("paint", l + 0.06, sill + 1.02, D + 0.036, 0.035, 0.2, 0.012, 0xa9aaa8);
  f.put("paint", l + 0.11, sill + 1.06, D + 0.075, 0.13, 0.02, 0.02, 0xa9aaa8);
  f.put("paint", m, head + 0.13, 0.08, 1.08, 0.26, 0.2, 0x7d4c35);
  // Storey of the balcony: white piers at both ends, boards between them and under the roof.
  const PIER = [[S, 17.25, 81.4], [21.3, N, 81.5]], tall = { a: 18.6, b: 19.9, y0: FLOOR + 0.02, y1: 81.2, depth: 0.14, solid: true };
  for (const [a, b, y] of PIER) { f.panel("plaster", a, b, FLOOR, y, WHITE); f.panel("timber", a, b, y, roof, DARK); }
  f.panel("timber", 17.25, 21.3, FLOOR, roof, DARK, [tall]);
  glazing(f, tall.a, tall.b, tall.y0, tall.y1, { wood: 0x9a6243, bars: [19.25], depth: 0.12 });
  f.put("timber", 19.25, 81.55, 0.05, 4.2, 0.2, 0.18, oak);
  const [a, b, out] = [17.35, 21.2, 0.82], line = LANE - out + 0.06;
  planking(f, a, b, FLOOR, out, 0xb07a52, { joists: [17.6, 18.75, 19.9, 21.0], beamShade: 0xb07a52, size: [0.1, 0.14] });
  for (const [p, q] of [[[a, 0.02], [a, out]], [[a, out], [b, out]], [[b, out], [b, 0.02]]]) {
    const [P, Q] = [p, q].map(([t, d]) => f.point(t, FLOOR - 0.07, d));
    beam("timber", P, Q, 0.035, 0x5f4537, false, 0.26);
  }
  const corners = [[LANE, a + 0.05], [line, a + 0.05], [line, 18.65], [line, 19.95], [line, b - 0.05], [LANE, b - 0.05]];
  for (let k = 1; k < corners.length; k++) boardRail(board, at(...corners[k - 1], FLOOR), at(...corners[k], FLOOR), DARK, { width: 0.17, pitch: 0.19, seed: k, foot: 0.14 });
  for (const c of corners.slice(1, -1)) beam("timber", at(...c, FLOOR - 0.15), at(...c, FLOOR + 1.02), 0.1, 0x5f4537);
  // Slabs up to the door along the wall: a low ledge, five steps, the landing, two shallow steps before the threshold.
  const OUT = 1.15, NARROW = 0.85, LEDGE = SLAB - 0.98, [T0, T1, T2, T3] = [18.25, 19.23, 20.55, 21.95], face = west(LANE - OUT), low = (t) => foot(LANE - OUT)(t), stone = color(0xb3b0a4).multiplyScalar(1.2), flags = 0xb0aea4;
  const flat = (t0, t1, out, y, thick, open) => castSlab((u, t, h) => at(u, t, h), [[LANE, t0], [LANE, t1], [LANE - out, t1], [LANE - out, t0]], () => y, y - thick, flags, open);
  west(LANE - NARROW).panel("stone", T0, T1, low, LEDGE - 0.06, stone);
  south(T0).panel("stone", LANE - NARROW, LANE, low(T0), LEDGE - 0.06, stone);
  flat(T0, T1, NARROW + 0.03, LEDGE, 0.07);
  flight({ from: [...plan(LANE - OUT / 2, T2), SLAB], to: [...plan(LANE - OUT / 2, T1), LEDGE], width: OUT, count: 5, base: (s) => low(T2 - s) }, stone, "stone", "rock");
  face.panel("stone", T2, T3, low, SLAB - 0.08, stone);
  north(T3).panel("stone", LANE - OUT, LANE, low(T3), SLAB - 0.08, stone);
  flat(T2, T3 + 0.03, OUT + 0.04, SLAB, 0.09);
  for (const [out, y] of [[0.62, SLAB + 0.16], [0.32, SLAB + 0.32]]) {
    west(LANE - out).panel("stone", 20.52, 21.6, SLAB - 0.05, y - 0.05, stone);
    south(20.52).panel("stone", LANE - out, LANE, SLAB - 0.05, y - 0.05, stone);
    north(21.6).panel("stone", LANE - out, LANE, SLAB - 0.05, y - 0.05, stone);
    flat(20.5, 21.62, out + 0.02, y, 0.05);
  }
}

export function addSaletteLane() {
  const board = shapedBaluster();
  creamHouse(board);
  creamStair(board);
  whiteHouse(board);
  board.dispose();
}

