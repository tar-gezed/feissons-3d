// Lane side of the row « Montée de la Salette » (plan and sources in world/saletteRow.js): the old house and its plank gallery, the
// cream house with its stair and its two galleries of sawn balusters, the white house 24 with its bare stones.
import { mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ENDS, LANDINGS, LANE, laneAt as plan, SLAB } from "../../world/saletteRow.js";
import { flight } from "../houseKit.js";
import { beam, shapedBaluster } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { castSlab } from "../trough.js";
import { glazing } from "./rowHouse.js";
import { at, creamRoof, north, oldRoof, planking, south, tones, west, whiteRoof } from "./saletteRoofs.js";
import { barRail, boardRail, turnedPost } from "./saletteRails.js";

const CREAM = 0xd6ccb4, WHITE = 0xcbccca, BROWN = 0x5f4234, STAIR = 0xa3603f, FADED = 0xb08074, DARK = 0x6b4d3c, CEMENT = 0x9c9a94, RUBBLE = 0x9a9082;
/** Old lime render of the house on the road, its board gable, its weathered wood. */
export const LIME = 0xc4ae9a, GABLE = 0x985a48, OLD = 0xc9b08c, GALLERY = 75.85;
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

function oldHouse() {
  const f = west(LANE), { south: S, cream: N } = ENDS, JOIN = 73.92, BANDS = [75.7, 77.5], roof = () => oldRoof(LANE) - 0.06;
  const cellar = { a: 0.41, b: 1.39, y0: 70.7, y1: 72.3, rise: 0.16, arch: "flat", depth: 0.32, solid: true }, stair = { a: 2.43, b: 3.42, y0: 71.0, y1: 73.72, depth: 1.35, solid: true, reveal: 0xb08f7c };
  const vault = { a: 4.12, b: 5.2, y0: 71.5, y1: 72.95, rise: 0.32, arch: "flat", depth: 0.4, solid: true };
  const lintel = { a: 2.2, b: 3.65, y0: stair.y1, y1: JOIN, depth: 0 }, cheeks = [2.2, 3.42].map((a) => ({ a, b: a + 0.23, y0: 73.46, y1: stair.y1, depth: 0 }));
  f.panel("aged", S, 5.35, foot(LANE - 0.1), JOIN, LIME, [cellar, { ...stair, solid: false }, vault, lintel, ...cheeks]);
  f.panel("stone", 5.35, N, foot(LANE - 0.1), JOIN, RUBBLE);
  const low = [{ a: -0.3, b: 1.15, y0: 74.02, y1: 75.0, depth: 0.42, reveal: CEMENT }, { a: 4.9, b: 6.12, y0: 74.05, y1: 75.2, depth: 0.42, reveal: CEMENT }, { a: 2.88, b: 3.13, y0: 74.65, y1: 74.85, depth: 0.25, solid: true, reveal: 0x4a433b }];
  // Half of the first window is walled up with blocks.
  const blocks = { a: 1.36, b: 1.88, y0: 74.09, y1: 75.03, depth: 0 }, WIDE = 0.2, NARROW = 0.13;
  f.panel("aged", S, N, JOIN, BANDS[0], LIME, [framed(low[0], [WIDE, WIDE, 0.1, WIDE]), framed(low[1], [WIDE, WIDE, 0.13, WIDE]), low[2], blocks]);
  const high = [{ a: 0.95, b: 1.8, y0: 76.3, y1: 77.3, depth: 0.35, reveal: CEMENT }, { a: 5.05, b: 6.1, y0: 76.3, y1: 77.3, depth: 0.35, reveal: CEMENT }];
  f.panel("stone", S, N, BANDS[0], BANDS[1], 0xb0a693, high.map((h) => framed(h, NARROW)));
  f.panel("timber", S, N, BANDS[1], roof, GABLE);
  for (const [k, h] of [...low.slice(0, 2), ...high].entries()) {
    glazing(f, h.a, h.b, h.y0, h.y1, { wood: 0x33383c, bars: k === 2 ? [] : [(h.a + h.b) / 2], depth: 0.36, bar: 0.05 });
    surround(f, h, k === 0 ? [WIDE, WIDE, 0.1, WIDE] : k === 1 ? [WIDE, WIDE, 0.13, WIDE] : NARROW);
  }
  f.panel("plaster", blocks.a, blocks.b, blocks.y0, blocks.y1, 0xa5a39c);
  // White lintel of the old doorway, wall at the back of its stair.
  for (const c of [lintel, ...cheeks]) f.panel("plaster", c.a, c.b, c.y0, c.y1, 0xcac8c0);
  // Stair going up in the wall.
  west(LANE + 1.35).panel("aged", stair.a, stair.b, stair.y0, stair.y1, 0xa89684);
  const [head, toe] = [plan(LANE + 1.3, 2.925), plan(LANE + 0.05, 2.925)], low0 = ground(...plan(LANE - 0.2, 2.9));
  flight({ from: [...head, low0 + 1.4], to: [...toe, low0], width: 0.98, count: 8, base: low0 - 0.2, flanks: false }, 0x9d9485, "aged", "rock");
  planks(f, cellar.a + 0.03, cellar.b - 0.03, cellar.y0, cellar.y1 - 0.05, -0.28, 0x8b6a50);
  for (const y of [71.1, 71.9]) f.put("iron", 0.9, y, -0.25, 0.8, 0.05, 0.015, 0x2f2a27);
  planks(f, vault.a + 0.05, vault.b - 0.05, vault.y0, vault.y1 - 0.12, -0.36, 0x97836c);
  signBoard("monteeSalette", f.e, f.map(-0.72), 72.62, 0.03, { thick: 0.02 });

  // Plank gallery on its raking beams, posts up to the roof.
  const out = 0.7, line = LANE - out + 0.07, y = GALLERY;
  planking(f, S + 0.11, N - 0.08, y, out, OLD, { boards: 3, thick: 0.05 });
  for (const [k, t] of [-0.7, 1.65, 4.05, 6.75].entries()) beam("timber", f.point(t + 0.06, y - 0.17, -0.02), f.point(t - 0.05, y - 0.13, out + 0.12), 0.13, tones(0x8a6f56, k), false, 0.16);
  barRail(at(line, -1.73, y), at(line, N - 0.12, y), 0x6e5644);
  barRail(at(line, N - 0.12, y), at(LANE, N - 0.12, y), 0x6e5644);
  for (const t of [2.25, 7.05]) beam("timber", at(line, t, y - 0.1), at(line, t, oldRoof(line) - 0.2), 0.06, 0x66503f, true);
}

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
  planks(f, cellar.a + 0.04, cellar.b - 0.04, cellar.y0, cellar.y1 - 0.06, -0.32, 0x3a332f, 0.11);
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

/** Stones left bare in the white render: [t, y, width, height]. */
const BARE = [
  [16.85, 77.75, 0.2, 0.32], [17.38, 77.27, 0.26, 0.15], [16.78, 76.62, 0.2, 0.2], [17.5, 76.1, 0.42, 0.28], [17.82, 76.38, 0.24, 0.17], [18.62, 76.62, 0.3, 0.15], [18.7, 76.35, 0.2, 0.18],
  [18.95, 76.18, 0.26, 0.14], [19.75, 76.42, 0.3, 0.17], [19.95, 76.15, 0.32, 0.32], [19.5, 77.92, 0.24, 0.22], [19.72, 77.68, 0.28, 0.2], [17.12, 78.38, 0.24, 0.3], [21.55, 77.02, 0.16, 0.24], [18.35, 74.95, 0.42, 0.5],
];

function whiteHouse(board) {
  const f = west(LANE), { white: S, pink: N } = ENDS, FLOOR = 78.65, roof = () => whiteRoof(LANE) - 0.06, oak = 0x6e4534;
  const window = { a: 17.8, b: 19.15, y0: 76.88, y1: 78.0, depth: 0.3, reveal: 0x8a5a42 }, door = { a: 20.35, b: 21.25, y0: SLAB + 0.02, y1: 77.98, depth: 0.34, solid: true }, cellar = { a: 17.0, b: 17.9, y0: 74.0, y1: 75.52, depth: 0.4, solid: true };
  // Each stone shows an outline of its own, cut in the render.
  const bare = BARE.map(([t, y, w, h], k) => {
    const [a, b, y0, y1] = [t - w * 0.56, t + w * 0.56, y - h * 0.55, y + h * 0.55], r = (n) => noise(k * 7.3 + n * 2.9), at0 = mix(0.12, 0.3, r(1)), at1 = mix(0.66, 0.86, r(2));
    return { a, b, y0, y1, depth: 0, arch: [[a, mix(y0, y1, 0.25 + 0.4 * r(3))], [mix(a, b, at0), mix(y0, y1, 0.86 + 0.1 * r(4))], [mix(a, b, 0.5), y1], [mix(a, b, at1), mix(y0, y1, 0.8 + 0.14 * r(5))], [b, mix(y0, y1, 0.2 + 0.45 * r(6))]] };
  });
  f.panel("plaster", S, N, foot(LANE - 0.1), FLOOR, WHITE, [window, door, cellar, ...bare]);
  for (const [k, { a, b, y0, y1 }] of bare.entries()) f.panel("rock", a, b, y0, y1, tones(0xa9a79c, k));
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0x9a6243, bars: [18.48], depth: 0.26 });
  f.put("timber", 18.5, 78.09, 0.02, 1.75, 0.17, 0.12, oak);
  f.put("timber", 18.475, 76.85, 0.03, 1.42, 0.05, 0.14, oak);
  f.put("timber", 17.5, 75.62, 0.02, 1.2, 0.16, 0.12, oak);
  signBoard("number24", f.e, f.map(17.94), 75.62, 0.086, { thick: 0.008, scale: 0.6 });
  planks(f, cellar.a + 0.03, cellar.b - 0.03, cellar.y0, cellar.y1, -0.36, 0x59463a);
  // Door with one narrow pane, under a small hood.
  planks(f, door.a, door.b, door.y0, door.y1, -0.29, 0xa46a45, 0.15);
  f.put("glass", 20.58, 77.0, -0.265, 0.2, 1.5, 0.012, 0x2c363d);
  for (const t of [door.a - 0.05, door.b + 0.05]) f.put("timber", t, (door.y0 + door.y1) / 2, 0.012, 0.1, door.y1 - door.y0, 0.05, 0x85523a);
  f.put("timber", 20.82, 78.13, 0.2, 1.5, 0.05, 0.42, 0x85523a);
  f.put("timber", 20.82, 78.08, 0.38, 1.5, 0.1, 0.05, 0x85523a);
  // Storey of the balcony: white piers at both ends, boards between them and under the roof.
  const PIER = [[S, 17.25, 81.0], [21.3, N, 81.2]], tall = { a: 18.6, b: 19.9, y0: FLOOR + 0.02, y1: 80.7, depth: 0.14, solid: true };
  for (const [a, b, y] of PIER) { f.panel("plaster", a, b, FLOOR, y, WHITE); f.panel("timber", a, b, y, roof, DARK); }
  f.panel("timber", 17.25, 21.3, FLOOR, roof, DARK, [tall]);
  glazing(f, tall.a, tall.b, tall.y0, tall.y1, { wood: 0x9a6243, bars: [19.25], depth: 0.12 });
  f.put("timber", 19.25, 81.05, 0.05, 4.2, 0.2, 0.18, oak);
  const [a, b, out] = [17.35, 21.2, 0.82], line = LANE - out + 0.06;
  planking(f, a, b, FLOOR, out, 0xb07a52, { joists: [17.6, 18.75, 19.9, 21.0], beamShade: 0xb07a52, size: [0.1, 0.14] });
  for (const [p, q] of [[[a, 0.02], [a, out]], [[a, out], [b, out]], [[b, out], [b, 0.02]]]) {
    const [P, Q] = [p, q].map(([t, d]) => f.point(t, FLOOR - 0.07, d));
    beam("timber", P, Q, 0.035, 0x5f4537, false, 0.26);
  }
  const corners = [[LANE, a + 0.05], [line, a + 0.05], [line, 18.65], [line, 19.95], [line, b - 0.05], [LANE, b - 0.05]];
  for (let k = 1; k < corners.length; k++) boardRail(board, at(...corners[k - 1], FLOOR), at(...corners[k], FLOOR), DARK, { width: 0.17, pitch: 0.19, seed: k, foot: 0.14 });
  for (const c of corners.slice(1, -1)) beam("timber", at(...c, FLOOR - 0.15), at(...c, FLOOR + 1.02), 0.1, 0x5f4537);
  // Slabs up to the door, along the wall.
  const OUT = 1.1, [T0, T1, T2] = [18.55, 20.1, 21.9], start = ground(...plan(LANE - 0.55, T0)), face = west(LANE - OUT), low = (t) => foot(LANE - OUT)(t);
  flight({ from: [...plan(LANE - OUT / 2, T1), SLAB], to: [...plan(LANE - OUT / 2, T0), start], width: OUT, count: 7, base: (s) => low(T1 - s) }, 0x9b9a92, "stone", "rock");
  face.panel("stone", T1, T2, low, SLAB - 0.08, 0x9b9a92);
  north(T2).panel("stone", LANE - OUT, LANE, low(T2), SLAB - 0.08, 0x9b9a92);
  castSlab((u, t, y) => at(u, t, y), [[LANE, T1], [LANE, T2 + 0.03], [LANE - OUT - 0.04, T2 + 0.03], [LANE - OUT - 0.04, T1]], () => SLAB, SLAB - 0.09, 0xa3a29a);
}

export function addSaletteLane() {
  const board = shapedBaluster();
  oldHouse();
  creamHouse(board);
  creamStair(board);
  whiteHouse(board);
  board.dispose();
}

