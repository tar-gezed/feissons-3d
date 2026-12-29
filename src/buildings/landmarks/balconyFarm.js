// Farm between the road and the lower lane: rendered house with two long balconies, barn of rendered walls and bare blocks, terrace on a garage at
// the east gable. Roof from the IGN LiDAR; walls and openings from eight Street View panoramas (October 2024) solved on it to 5 cm:
// -1UfL1 and Wqyzg3 on the yard, l6HRuz on the lane, KH88v-, zl0fJg and unMr3A on the road, 5w7Hdl and oqpeEL on the east.
import { color, mix } from "../../core/utils.js";
import { balconyFarmAt, ROAD_CORNER, YARD } from "../../world/balconyFarm.js";
import { ground } from "../../world/grids.js";
import { boardWall, climber, closedShutters, lattice } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { plantFlower } from "../planting.js";
import { letterBox, meterBox } from "../boxes.js";
import { beam, fixtureBox, paneWindow, setWindow } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";
import { castSlab } from "../trough.js";
import { slab } from "./boardedValley.js";
import { pipe } from "./heartChalet.js";
import { corrugated } from "./logShelters.js";

const RENDER = 0xada89f, CEMENT = 0xaaaaa2, CONCRETE = 0xa9a59a, BLOCKS = 0xb3b4ae, STONES = 0xb9afa0, WHITE = 0xe8e6df, SHEETS = 0x8fa1ab;
const ORANGE = 0xe0a868, FRAME = 0xa8704e, PANELS = 0x77695c, OLD_BOARDS = 0x7a6455, LATHS = 0x9c6a4c, IRON = 0x3d3d3b, GLASS = 0x5b666e, DARK = 0x2a2622;
/** Walls: west gable, east gable, road, yard front of the house and of the barn, return between both; ridge of the roof. */
const WEST = 0.65, EAST = 26.76, ROAD = 0.73, HOUSE = 9.13, BARN = 11.47, RETURN = 15.55, RIDGE = 17.64;
const FIRST = 38.36, SECOND = 41.05, DEPTH = 1.4, STONE = 38.13, TERRACE = 38.33, TERRACE_E = 29.87, TERRACE_S = 6.1, LANDING = 36.95;

const west = (s) => 0.3002 * s + 43.087, east = (s) => 53.608 - 0.2964 * s, roof = (s) => Math.min(west(s), east(s)), under = (s) => roof(s) - 0.1;
const kit = houseKit(balconyFarmAt), point = (s, t, y) => { const [x, z] = balconyFarmAt(s, t); return [x, y, z]; };

/** Joinery at the back of an opening, between white sides; `sill`: tone of its sill, which stands out of the wall. */
function inset(e, a, b, low, high, draw, sill = null) {
  const u = (a + b) / 2, y = (low + high) / 2;
  setWindow(e, u, y, b - a, high - low, 0, 0.1, [() => draw(u, y, b - a, high - low), null]);
  if (sill !== null) fixtureBox(e, "plaster", u, low - 0.05, 0.08, b - a + 0.22, 0.09, 0.26, sill);
}
const panes = (e, a, b, low, high, { columns = 2, sill = WHITE, frame = FRAME, pane = GLASS } = {}) => {
  paneWindow(e, (a + b) / 2, (low + high) / 2, b - a, high - low, { columns, frame, pane });
  if (sill !== null) fixtureBox(e, "plaster", (a + b) / 2, low - 0.05, 0.08, b - a + 0.22, 0.09, 0.26, sill);
};
const shutters = (e, a, b, low, high, options = {}, sill = null) => inset(e, a, b, low, high, (u, y, w, h) => {
  fixtureBox(e, "timber", u, y, 0.012, w, h, 0.02, color(ORANGE).multiplyScalar(0.55));
  closedShutters(e, u, y, w, h, ORANGE, { louvres: true, ...options });
}, sill);
/** Opening of the hayloft closed by crossed laths. */
const laths = (e, a, b, low, high) => inset(e, a, b, low, high, (u, y, w, h) => {
  fixtureBox(e, "timber", u, y, 0.01, w, h, 0.02, DARK);
  lattice(e, a + 0.025, b - 0.025, low + 0.03, high - 0.03, 0.06, LATHS, 0.2);
});
/** Loft window behind upright slats. */
const slats = (e, a, b, low, high) => inset(e, a, b, low, high, (u, y, w, h) => {
  fixtureBox(e, "timber", u, y, 0.01, w, h, 0.02, DARK);
  const n = Math.round(w / 0.17);
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", a + (w * (k + 0.5)) / n, y, 0.05, 0.1, h, 0.03, color(ORANGE).multiplyScalar(0.85 + 0.07 * ((k * 3) % 4)));
});

/** Door of square raised panels, `leaves` of `columns` by `rows`; the top row is glazed on `panes` of them. */
function panelled(e, a, b, low, high, leaves, columns, rows, { glazed = 0 } = {}) {
  inset(e, a, b, low, high, (u, y, w, h) => {
    const wood = color(PANELS), leaf = w / leaves, wide = (leaf - 0.1) / columns, tall = (h - 0.1) / rows;
    fixtureBox(e, "timber", u, y, 0.03, w, h, 0.05, wood.clone().multiplyScalar(0.72));
    for (let l = 0; l < leaves; l++) for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) {
      const x = a + leaf * l + 0.05 + wide * (c + 0.5), v = low + 0.05 + tall * (r + 0.5), top = glazed && r === rows - 1;
      fixtureBox(e, top ? "glass" : "timber", x, v, 0.062, wide - 0.07, tall - 0.07, 0.02, top ? GLASS : wood.clone().multiplyScalar(0.9 + 0.05 * ((l + c * 2 + r * 3) % 5)));
    }
    for (let l = 1; l < leaves; l++) fixtureBox(e, "timber", a + leaf * l, y, 0.065, 0.035, h, 0.03, wood.clone().multiplyScalar(0.6));
  });
}

/** Iron guard whose bars bend outwards under the handrail, from `a` to `b` along `e`; `level`: floor under it. */
function guard(e, a, b, level, d, posts = [a, b]) {
  const at = (u, h, out = 0) => e.at(u, level(u) + h, d + out), n = Math.max(2, Math.round((b - a) / 0.128)), bar = [[0.84, 0], [0.62, 0], [0.53, 0.07], [0.1, 0]];
  beam("paint", at(a, 0.86), at(b, 0.86), 0.02, IRON, false, 0.012);
  beam("paint", at(a, 0.1), at(b, 0.1), 0.012, IRON, false, 0.012);
  for (const u of posts) beam("paint", at(u, 0), at(u, 0.86), 0.018, IRON);
  for (let k = 1; k < n; k++) for (let j = 1; j < bar.length; j++) beam("paint", at(mix(a, b, k / n), ...bar[j - 1]), at(mix(a, b, k / n), ...bar[j]), 0.0075, IRON);
}

function houseWalls() {
  const base = (material, shade) => [[STONE, material, shade], [99, "roughcast", RENDER]], stones = base("masonry", STONES), frame = base("plaster", CONCRETE);
  const s = kit.wall([RETURN, HOUSE], [EAST, HOUSE], -1, under, [[2.75, frame], [3.72, stones], [5.05, frame], [7, stones], [10.15, frame], [99, stones]], { foot: 35, ridge: RIDGE });
  // Yard front, from the cellar up: doors, two floors on their balconies, loft.
  inset(s, 0.75, 1.65, YARD, 37.7, (u, y, w, h) => closedShutters(s, u, y, w, h, 0x5d4638, { leaves: 1, panels: true }));
  panes(s, 3.95, 4.9, 37.4, 37.75, { columns: 2, sill: null, frame: PANELS });
  panelled(s, 3.95, 4.9, YARD - 0.03, 37.36, 1, 2, 4);
  panelled(s, 7.35, 9.95, YARD - 0.08, 37.98, 4, 2, 6, { glazed: 1 });
  for (const [floor, top] of [[FIRST, 40.68], [SECOND, 43.45]]) {
    for (const [a, b] of [[4, 5.32], [8.1, 9.5]]) {
      if (floor === SECOND && a > 8) { shutters(s, a, b, floor + 0.02, top); continue; }
      panes(s, a + 0.07, b - 0.07, floor + 0.03, top, { sill: null });
      fixtureBox(s, "timber", (a + b) / 2, floor + 0.32, 0.075, b - a - 0.2, 0.58, 0.05, FRAME);
      for (const u of [a + 0.03, b - 0.03]) fixtureBox(s, "timber", u, (floor + top) / 2, 0.03, 0.06, top - floor - 0.06, 0.1, ORANGE);
    }
  }
  panes(s, 0.6, 1.45, FIRST + 0.03, 40.68, { columns: 1, sill: null });
  fixtureBox(s, "timber", 1.025, FIRST + 0.42, 0.075, 0.7, 0.76, 0.05, FRAME);
  shutters(s, 0.6, 1.45, 42.2, 43.45, {}, WHITE);
  shutters(s, 0.6, 1.5, 45, 46.15);
  slats(s, 4.1, 5.45, 44.72, 46.05);
  slats(s, 8.1, 9.5, 44.72, 45.42);

  // East gable: door of the terrace between two windows, the same two above, loft under the eave.
  const u = (t) => t - ROAD, e = kit.wall([EAST, ROAD], [EAST, HOUSE], 1, under, [[u(TERRACE_S), [[99, "roughcast", RENDER]]], [99, stones]], { foot: 35 });
  for (const [a, b] of [[1.83, 3.17], [6.35, 7.67]].map((q) => q.map(u))) {
    panes(e, a, b, 39.3, 40.58, { pane: 0xa8283a }); // red curtains
    panes(e, a, b, 42.03, 43.36);
    for (const [low, high] of [[39.3, 40.58], [42.03, 43.36]]) for (const v of [a - 0.035, b + 0.035]) fixtureBox(e, "timber", v, (low + high) / 2, 0.045, 0.045, high - low, 0.07, ORANGE);
    slats(e, a, b, 44.72, 45.22);
  }
  const [a, b] = [4.08, 5.02].map(u);
  panes(e, a, b, TERRACE + 0.02, 40.58, { columns: 3, sill: null });
  fixtureBox(e, "timber", (a + b) / 2, TERRACE + 0.42, 0.075, b - a - 0.1, 0.76, 0.05, FRAME);
  for (const y of [39.35, 39.95]) fixtureBox(e, "timber", (a + b) / 2, y, 0.075, b - a - 0.1, 0.05, 0.05, FRAME);
  fixtureBox(e, "paint", u(4.55), 41.15, 0.07, 0.2, 0.2, 0.1, 0xf0eee6);
  letterBox(e, u(1.35), 39.75, 0.03, { wide: 0.4, high: 0.28, deep: 0.22, shade: 0xd6d3c8 });

  const r = kit.wall([RETURN, HOUSE], [RETURN, BARN], 1, under, all([99, "roughcast", RENDER]), { foot: 35 });
  return { s, e, r };
}

function barnWalls() {
  const x = (s) => s - WEST, blocks = [[99, "block", BLOCKS]], line = [[99, "roughcast", RENDER]];
  const s = kit.wall([WEST, BARN], [RETURN, BARN], -1, under, [[x(6.3), blocks], [99, line]], { foot: 35 });
  fixtureBox(s, "plaster", x(3.5), 40.95, 0.004, 5.7, 0.24, 0.03, CONCRETE);
  for (const [a, b, low, high] of [[1.6, 2.95, 39.28, 40.58], [4.15, 5.5, 39.28, 40.58], [7.6, 8.95, 39.28, 40.58], [10.5, 11.85, 39.28, 40.58], [13.25, 14.55, 39.28, 40.58], [4.15, 5.5, 41.95, 43.28], [7.6, 8.95, 41.95, 43.28], [10.5, 11.85, 41.95, 43.28],
    [13.3, 14.6, 41.95, 43.28], [10.5, 11.85, 44.88, 45.42], [13.35, 14.65, 44.75, 45.95]]) laths(s, x(a), x(b), low, high);
  // Yard level: old glazed leaves, stable door, plank door, window over the landing of the stair.
  panes(s, x(1.2), x(3.3), 36.75, 37.95, { columns: 3, sill: null, frame: 0xb9ac97 });
  inset(s, x(1.2), x(3.3), YARD, 36.72, (u, y, w, h) => closedShutters(s, u, y, w, h, 0xcfc4b0, { leaves: 3 }));
  panes(s, x(6.9), x(8.1), 37.15, 37.9, { sill: CONCRETE });
  inset(s, x(9.95), x(11.8), YARD, 37.55, (u, y, w, h) => closedShutters(s, u, y, w, h, 0x8a5a42));
  panes(s, x(9.95), x(11.8), 37.58, 37.95, { columns: 3, sill: null, frame: 0x8a5a42 });
  panes(s, x(13.2), x(14.4), 37.12, 38, { sill: null, frame: 0x7c8f9c });

  // Road side, from the west: bare blocks round the upper door, smooth cement, then the render of the house.
  const n = kit.wall([WEST, ROAD], [EAST, ROAD], 1, under, [[x(6.3), blocks], [x(17.86), [[99, "plaster", CEMENT]]], [99, line]], { ridge: RIDGE }), out = (u) => EAST - u - WEST;
  const row = [[5.35, 6], [6.45, 7.12], [7.53, 8.2]];
  for (const [a, b] of [[4.27, 4.95], ...row]) panes(n, out(b), out(a), 39.75, 40.5, { columns: 1 });
  for (const [a, b] of row) {
    shutters(n, out(b), out(a), 42.52, 43.24, {}, WHITE);
    inset(n, out(b), out(a), 44.9, 45.9, (u, y, w, h) => closedShutters(n, u, y, w, h, 0x8d8a83, { leaves: 1 }));
  }
  // Barn doors on their rails, loft door between them and the roof.
  const planks = (a, b, low, high, shade) => inset(n, out(b), out(a), low, high, (u, y, w, h) => closedShutters(n, u, y, w, h, shade));
  planks(9.55, 12.65, 39.28, 42.6, OLD_BOARDS);
  planks(21.25, 24.65, 40.06, 43.32, OLD_BOARDS);
  planks(9.92, 13.2, 44.1, 46.55, 0x6c5a4e);
  for (const [a, b, y] of [[12.6, 15.1, 42.74], [18.3, 24.7, 43.4]]) fixtureBox(n, "iron", (out(a) + out(b)) / 2, y, 0.09, b - a, 0.06, 0.06, 0x4b443e);
  const hood = (u, y, d) => n.at(out(u), y, d);
  corrugated([hood(13.05, 42.66, 0.62), hood(9.4, 42.6, 0.58), hood(9.4, 43, 0.02), hood(13.05, 43, 0.02)], 0x8f9290, { lying: true, rust: 0.45, seed: 5 });
  // Steel gantry that lifted the hay to the loft door.
  for (const u of [10.75, 12.9]) {
    for (const y of [46.62, 46.82]) beam("paint", n.at(out(u), y, 0), n.at(out(u), y, 2.75), 0.06, 0xa3a9ab, false, 0.012);
    beam("paint", n.at(out(u), 46.72, 0), n.at(out(u), 46.72, 2.75), 0.1, 0x969c9e, false, 0.01);
  }
  beam("paint", n.at(out(10.75), 46.72, 2.7), n.at(out(12.9), 46.72, 2.7), 0.09, 0xa3a9ab);
  beam("paint", n.at(out(10.75), 46.72, 1.35), n.at(out(12.9), 46.72, 2.7), 0.035, 0xa3a9ab);
  // Kerbs at the foot of the wall, meter boxes and pipe near the corner.
  const kerb = (a, b, rise) => { const at = (u, v) => ground(...balconyFarmAt(EAST - u, ROAD - v)); castSlab((u, v, y) => n.at(out(u), y, v), [[a, 0], [b, 0], [b, 0.16], [a, 0.16]], (u) => at(u, 0.3) + rise, 38, CONCRETE); };
  kerb(0.05, 8.9, 0.14);
  kerb(15.5, 21.1, 0.22);
  meterBox(n, out(1.05), 39.75, { wide: 0.42, high: 0.55, deep: 0.22, shade: 0xc9c3b1 });
  beam("paint", n.at(out(1.35), 38.3, 0.12), n.at(out(1.35), 39.6, 0.12), 0.03, 0xb9b8b0, true);
  beam("paint", n.at(out(0.85), 39.6, 0.06), n.at(out(0.85), 45, 0.06), 0.018, 0x3f3f3d, true);
  kit.wall([WEST, ROAD], [WEST, BARN], -1, under, all(...blocks), { foot: 34.8 });
}

/** Balconies of the yard front. */
function balconies({ s }) {
  const end = EAST - RETURN, line = DEPTH - 0.06;
  for (const [level, from] of [[FIRST, 1.4], [SECOND, 0.03]]) {
    slab(s, 0, end, DEPTH, level, 0.2);
    guard(s, from, end - 0.05, () => level, line, [from, 5.6, end - 0.05]);
    guard(kit.side([EAST - 0.05, HOUSE], [EAST - 0.05, HOUSE + line], 1), 0.03, line, () => level, 0, [line]);
  }
  guard(s, 0.03, 0.5, () => FIRST, line);
}

/** Stair from the yard to the first balcony: a flight down from a block of masonry, a second one against the return of the wall. */
function yardStair() {
  const v = [-0.8713, 0.4907], out = [0.4907, 0.8713], A = [17, 12.15], B = [A[0] + 1.25 * v[0], A[1] + 1.25 * v[1]], C = [B[0] + 0.95 * v[0], B[1] + 0.95 * v[1]], side = 0.93;
  const back = [C[0] - (out[0] * (C[1] - BARN)) / out[1], BARN];
  castSlab((s, t, y) => point(s, t, y), [back, C, B, A, [A[0], BARN], [A[0], BARN - 0.02]].slice(0, 5), () => LANDING, 35, CONCRETE);
  // Second flight, square to the balcony.
  const top = [16.5, HOUSE + DEPTH], foot = [16.5, 11.85];
  flight({ from: [...balconyFarmAt(...top), FIRST], to: [...balconyFarmAt(...foot), LANDING], width: side, count: 7 }, CONCRETE, "plaster");
  const m = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], run = 1.72, low = [m[0] + out[0] * run, m[1] + out[1] * run], floor = ground(...balconyFarmAt(...low)) + 0.01;
  flight({ from: [...balconyFarmAt(...m), LANDING], to: [...balconyFarmAt(...low), floor], width: 0.95, count: 8, base: 35 }, CONCRETE, "plaster");
  const step = (LANDING - floor) / 8, slope = (from, to, len, lift) => (u) => mix(from, to, u / len) + lift;
  const edge = kit.side(A, B, -1);
  guard(edge, 0.03, edge.len - 0.02, () => LANDING, -0.05);
  const down = kit.side(B, [B[0] + out[0] * run, B[1] + out[1] * run], 1);
  guard(down, 0.02, down.len - 0.1, slope(LANDING, floor + step, down.len, 0.05), -0.05);
  for (const [s, turn] of [[top[0] + side / 2 - 0.05, 1], [top[0] - side / 2 + 0.05, 1]]) {
    const e = kit.side([s, top[1]], [s, foot[1] + 0.05], turn);
    guard(e, 0.02, e.len, slope(FIRST, LANDING + 0.1, e.len, 0.03), 0);
  }
  // Old boards close the space under it.
  const e = kit.side([16.42, HOUSE + 0.05], [16.86, 11.98], 1);
  boardWall(e, 0, e.len, () => YARD, (u) => Math.min(FIRST - 0.21, mix(FIRST, LANDING, Math.max(0, u - 1.35) / 1.35) - 0.32), 0xa0583c, { width: 0.16, spread: 0.35, seed: 7, back: null, depth: 0.05 });
}

/** Terrace of the east gable on its garage, the stair that goes round it from the road, rose and creepers. */
function terrace({ e }) {
  const inner = 0.22, n = kit.wall([EAST, inner], [TERRACE_E, inner], 1, () => TERRACE - 0.09, all([99, "plaster", RENDER]), { foot: (s) => (s < 27.9 ? 37.6 : 36.2) });
  const front = kit.wall([TERRACE_E, inner], [TERRACE_E, TERRACE_S], 1, () => TERRACE - 0.09, all([99, "plaster", RENDER]), { foot: 34.9 }), yard = kit.wall([EAST, TERRACE_S], [TERRACE_E, TERRACE_S], -1, () => TERRACE - 0.09, all([99, "plaster", CONCRETE]), { foot: 34.9 });
  castSlab((s, t, y) => point(s, t, y), [[EAST, inner - 0.05], [TERRACE_E + 0.07, inner - 0.05], [TERRACE_E + 0.07, TERRACE_S + 0.05], [EAST, TERRACE_S + 0.05]], () => TERRACE, TERRACE - 0.15, CONCRETE);
  panelled(yard, 0.25, 2.3, YARD - 0.14, 37.72, 2, 3, 6);
  panes(front, 2.45 - inner, 3.25 - inner, 37.42, 37.92, { sill: CONCRETE });
  const level = () => TERRACE;
  guard(front, 0.05, front.len - 0.05, level, -0.05, [0.05, 2.9, front.len - 0.05]);
  guard(yard, 0.03, yard.len - 0.05, level, -0.05);
  guard(n, 1.05, n.len - 0.05, level, -0.06);
  // Gate at the head of the stair, open against the guard.
  guard(kit.side([27.79, inner + 0.08], [27.79, inner + 1], 1), 0.03, 0.9, () => TERRACE + 0.03, 0);
  // Stair down to the drive, along the wall.
  const from = 27.8, to = 29.9, foot = ground(...balconyFarmAt(to + 0.35, -0.4)) + 0.02;
  castSlab((s, t, y) => point(s, t, y), [[EAST + 0.02, -0.95], [from, -0.95], [from, inner - 0.01], [EAST + 0.02, inner - 0.01]], () => ROAD_CORNER + 0.06, 37.4, CONCRETE);
  flight({ from: [...balconyFarmAt(from, -0.39), ROAD_CORNER + 0.06], to: [...balconyFarmAt(to, -0.39), foot], width: 1.12, count: 7, base: 36.4 }, CONCRETE, "plaster");

  // Climbing rose at the corner of the house, creepers on the terrace.
  const rose = { tones: [0x4d6b34, 0x5d7a3c, 0x6b7f45, 0x7c6a45], size: 0.075, perMetre: 95, spread: 0.36, deep: 0.16 };
  const corner = 7.9, stems = [[[corner, 35.3], [corner - 0.1, 36.8], [corner - 0.25, 38.3], [corner - 0.2, 39.3]], [[corner + 0.12, 35.3], [corner + 0.2, 37], [corner + 0.1, 38.6], [corner + 0.25, 39.6]], [[corner - 0.1, 36.2], [corner - 0.6, 37.4], [corner - 0.75, 38.5]], [[corner + 0.05, 36.6], [corner - 0.45, 38], [corner - 0.5, 39.2]]];
  climber(e, stems, { ...rose, seed: 3 });
  for (let k = 0; k < 16; k++) fixtureBox(e, "paint", corner - 0.75 + ((k * 0.377) % 1.05), 36.9 + ((k * 0.811) % 2.6), 0.2 + 0.05 * (k % 3), 0.07, 0.065, 0.07, [0xb8293a, 0xc9404e, 0x9c2233][k % 3]);
  const creeper = { tones: [0x4c6a36, 0x5b7740, 0x6f8047], size: 0.085, perMetre: 130, spread: 0.34, deep: 0.14 };
  climber(front, [[[3.9, 36.2], [3.8, 37.2], [3.6, 38.2]], [[4.2, 36.6], [4.5, 37.6], [4.7, 38.3]], [[3.9, 36.6], [4.2, 37.5], [4.1, 38.35]]], { ...creeper, seed: 5 });
  climber(front, [[[0.9, 36.7], [0.9, 37.7], [0.7, 38.5]], [[1.1, 36.7], [1.4, 37.6], [1.35, 38.4]]], { ...creeper, seed: 9 });
}

/** Dahlias and asters between the stair and the kerb of the road. */
function flowers() {
  for (let k = 0; k < 26; k++) {
    const a = (k * 0.618) % 1, b = (k * 0.381) % 1, s = mix(28.5, 30.7, a), [x, z] = balconyFarmAt(s, mix(-1.12, -1.25 - 0.85 * a, b));
    const [kind, tints] = [["dahlia", [0xd8432f, 0xe07a3c]], ["zinnia", [0xc23a5a, 0xe4a23a]], ["aster", [0x9a7ab8, 0xb08cc4]], ["greens", undefined]][k % 4];
    plantFlower(kind, x, ground(x, z) - 0.02, z, { size: 0.42 + 0.16 * b, yaw: k * 2.4, tints, seed: k });
  }
}

function roofs() {
  const plan = (...points) => points.map(([s, t]) => balconyFarmAt(s, t)), on = (f) => (x, z) => f(0.89528 * (x - 62.2) + 0.4455 * (z - 102.3));
  const down = ([x, , z]) => [(0.89528 * (z - 102.3) - 0.4455 * (x - 62.2)) / 1.6, (0.89528 * (x - 62.2) + 0.4455 * (z - 102.3)) / 1.6], N = -0.2, S = 10.1, W = -0.2, E = 28, notch = 16.65;
  roofing([
    [plan([W, N], [notch, N], [notch, S], [W, S]), on(west), "zinc", SHEETS], [plan([notch, N], [RIDGE, N], [RIDGE, S], [notch, S]), on(west), "zinc", SHEETS],
    [plan([W, S], [notch, S], [notch, 12.5], [W, 12.5]), on(west), "zinc", SHEETS], [plan([RIDGE, N], [E, N], [E, S], [RIDGE, S]), on(east), "zinc", SHEETS],
  ], down, { fascia: 0x8a979d, timber: 0x9a6a52 });
  snowStops((t, s, y) => point(s, t, y), (s) => roof(s), RIDGE, [0, 9.9], [1.2, 5.2, 11.2, 21.3, 26]);
  snowStops((t, s, y) => point(s, t, y), (s) => roof(s), RIDGE, [10.1, 12.3], [1.2, 5.2, 11.2]);
  roofStack(balconyFarmAt(21.9, 5.5), east(21.9) - 0.4, 48.35, 0.62, -0.4619, RENDER);
  // Purlins under both verges.
  for (const s of [0.8, 4.4, 8, 11.6, 15.2, RIDGE, 20.8, 23.8, 26.6]) {
    const y = roof(s) - 0.3, yard = s < RETURN ? [BARN, 12.35] : [HOUSE, 9.95];
    beam("timber", point(s, ROAD + 0.1, y), point(s, -0.05, y), 0.12, 0x8f6550, false, 0.18);
    beam("timber", point(s, yard[0] - 0.1, y), point(s, yard[1], y), 0.12, 0x8f6550, false, 0.18);
  }
  // Rain pipes: over the blocks of the barn, and at the corner of the rose.
  pipe(point(-0.28, BARN + 0.4, 42.85), point(0.7, BARN + 0.1, 42.65), point(5.9, BARN + 0.1, 41.35), point(6.05, BARN + 0.1, 41.1), point(6.05, BARN + 0.1, ground(point(6.05, BARN + 0.1, 0)[0], point(6.05, BARN + 0.1, 0)[2]) - 0.05));
  pipe(point(28.08, 8.75, 45.2), point(27.9, 8.75, 45), point(EAST + 0.09, 8.75, 44.4), point(EAST + 0.09, 8.75, 35.4));
  // Low shed against the west gable, under the trees.
  const shed = (s) => 38.35 + 0.42 * (s - WEST), low = Math.min(...[5.3, 10.4].map((t) => ground(...balconyFarmAt(-1.8, t)))) - 0.1;
  corrugated([point(-1.95, 5.2, shed(-1.95)), point(-1.95, 10.5, shed(-1.95)), point(WEST, 10.5, shed(WEST)), point(WEST, 5.2, shed(WEST))], 0x8d979a, { lying: true, rust: 0.3, seed: 8 });
  const boards = kit.side([-1.75, 5.3], [-1.75, 10.4], -1);
  boardWall(boards, 0, boards.len, () => low, () => shed(-1.75) - 0.06, OLD_BOARDS, { width: 0.2, spread: 0.4, seed: 4 });
}

export function addBalconyFarm() {
  const walls = houseWalls();
  barnWalls();
  balconies(walls);
  yardStair();
  terrace(walls);
  flowers();
  roofs();
}
