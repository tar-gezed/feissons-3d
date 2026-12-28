// Long farm above the road of the upper village: house under a cross gable at the west end of a barn of 48 m, wide canopy round its east end. Roofs
// from the IGN LiDAR, openings from twelve Street View panoramas (October 2024) set on them: zRlusY, TEedKk, sPvjbZ, pVV2ir, c1SbMO and EuafQw on
// the road, qzf7yZ and CRbiXm on the west, YpeTDQ and Wqyzg3 on the north, ukx_m7 on the east.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { APRON, APRON_WALL, DOORSTEP, farmAt } from "../../world/longFarm.js";
import { boardWall, closedShutters } from "../facades/helpers.js";
import { getBuildingContext } from "../context.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, paneWindow, polygonSurface } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";
import { rubbleWall } from "../stonework.js";
import { addBarnYard } from "./barnYard.js";
import { slab } from "./boardedValley.js";
import { pipe } from "./heartChalet.js";

const RENDER = 0xe9e2d1, CEMENT = 0x9d978a, BOARDS = 0xa9674a, OLD_BOARDS = 0x8c604c, POST = 0xa8604c, FRAME = 0x9a6a4c, PALE = 0xcfc9ba, GLASS = 0x5b666e, SHEETS = 0xb9c4c8, NEW_SHEETS = 0x54656e, DARK = 0x2c251f;
/** Upright boards stand clear of the dark wall behind them: closer, the wall counts as covered and the gaps between them would show the sky. */
const PLANKS = { width: 0.23, depth: 0.09, spread: 0.5, back: null };
/** Walls: east and south of the house, south, east and north of the barn, north of the hay bay, and the return between both. */
const HOUSE_E = 11.2, HOUSE_S = 16.6, BARN_S = 5.7, BARN_E = 47.1, BARN_N = -11.7, BAY = -6.4, RETURN = 8.75;
const FLOOR = 29.6, BAND = 32.05;

// Top of the sheets.
const north = (s, t) => 0.4319 * t + 37.465 - 0.0078 * s, south = (s, t) => 36.765 - 0.4312 * t + 0.0085 * s;
const west = (s, t) => 0.4156 * s + 34.419 + 0.0052 * t, east = (s, t) => 39.232 - 0.4136 * s - 0.0086 * t;
const porchS = (_s, t) => 32.04 - 0.474 * (t - 5.94), porchE = (s) => 32.04 - 0.4289 * (s - 47.12);
const barn = (s, t) => Math.min(north(s, t), south(s, t)), house = (s, t) => Math.min(west(s, t), east(s, t));
const ridge = (s) => 0.0189 * s - 0.811;
const under = (roof) => (s, t) => roof(s, t) - 0.1;

const kit = houseKit(farmAt), point = (s, t, y) => { const [x, z] = farmAt(s, t); return [x, y, z]; };
const onRoof = (roof) => (x, z) => roof(0.84476 * (x - 61.85) + 0.53514 * (z - 153.76), 0.84476 * (z - 153.76) - 0.53514 * (x - 61.85));

/** Window of `a`..`b`, `low`..`high`, in a lining of brown boards over a pale sill. */
function framed(e, a, b, low, high, { columns = 2, sill = true, out = 0.17, shade = FRAME } = {}) {
  const t = 0.07, u = (a + b) / 2, wide = b - a, tall = high - low, wood = color(shade);
  paneWindow(e, u, (low + high) / 2, wide - 2 * t, tall - 2 * t, { columns, frame: 0xa8724e, pane: GLASS });
  for (const s of [-1, 1]) fixtureBox(e, "timber", u + (s * (wide - t)) / 2, (low + high) / 2, out / 2 - 0.035, t, tall, out, wood);
  for (const y of [low + t / 2, high - t / 2]) fixtureBox(e, "timber", u, y, out / 2 - 0.035, wide - 2 * t, t, out, wood);
  if (sill) fixtureBox(e, "plaster", u, low - 0.045, 0.09, wide + 0.3, 0.09, 0.26, PALE);
}

/** Upright boards from `low` to `high` along a wall, left out at `openings`: [from, to, low, high]. */
function cladding(e, from, to, low, high, shade, openings, seed) {
  const style = { ...PLANKS, width: 0.2, spread: 0.42 };
  let at = from;
  for (const [k, [a, b, foot, top]] of openings.entries()) {
    boardWall(e, at, a, low, high, shade, { ...style, seed: seed + k * 9 });
    boardWall(e, a, b, low, () => foot, shade, { ...style, seed: seed + k * 9 + 3 });
    boardWall(e, a, b, () => top, high, shade, { ...style, seed: seed + k * 9 + 5 });
    at = b;
  }
  boardWall(e, at, to, low, high, shade, { ...style, seed: seed + 77 });
}

/** Door with boards under a row of panes, in its frame. */
function halfGlazed(e, a, b, low, split, high, { columns, shade, frame = 0x4f4640, leaves = 1 }) {
  const t = 0.06, u = (a + b) / 2, n = Math.round((b - a - 2 * t) / 0.14);
  paneWindow(e, u, (split + high) / 2, b - a - 2 * t, high - split - t, { columns, frame, pane: GLASS });
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", mix(a + t, b - t, (k + 0.5) / n), (low + split) / 2, 0.035, (b - a - 2 * t) / n - 0.008, split - low, 0.05, color(shade).multiplyScalar(0.88 + 0.06 * ((k * 3) % 5)));
  for (const s of [a + t / 2, b - t / 2]) fixtureBox(e, "timber", s, (low + high) / 2, 0.05, t, high - low, 0.12, frame);
  for (const y of [high - t / 2, split]) fixtureBox(e, "timber", u, y, 0.05, b - a - 2 * t, t, 0.1, frame);
  if (leaves === 2) fixtureBox(e, "timber", u, (low + high) / 2, 0.075, 0.07, high - low - t, 0.05, frame);
}

/** Guard of brown boards on two flat irons under a handrail; `level`: foot of the guard along the wall. */
function boardGuard(e, a, b, level, d) {
  const n = Math.round((b - a) / 0.235), at = (u, h) => e.at(u, level(u) + h, d);
  for (const [h, r] of [[0.14, 0.018], [0.68, 0.018], [0.85, 0.026]]) beam("paint", at(a, h), at(b, h), r, h > 0.8 ? 0x4a3a33 : 0x55504a, true);
  for (let k = 0; k <= n; k++) {
    const u = mix(a, b, k / n);
    if (k % 6 === 0) beam("paint", at(u, 0), at(u, 0.85), 0.018, 0x55504a, true);
    if (k < n) { const c = u + 0.1175; fixtureBox(e, "timber", c, level(c) + 0.42, d + 0.03, 0.118, 0.66, 0.024, color(0xc58a60).multiplyScalar(0.9 + 0.06 * ((k * 3) % 4))); }
  }
}

function houseWalls() {
  const roof = under(house), white = [[BAND, "plaster", RENDER], [99, "paint", DARK]];
  // Valley side: garage, porch, doors to the long balcony, three windows in the boards.
  const e = kit.wall([HOUSE_E, BARN_S], [HOUSE_E, HOUSE_S], 1, roof, [[3.05, [[27.7, "plaster", CEMENT], ...white]], [5.6, [[DOORSTEP, "plaster", RENDER], [29.05, null], ...white]], [99, [[28, "plaster", CEMENT], ...white]]], { foot: (_s, t) => (t > 12 ? APRON : DOORSTEP) - 0.4 });
  const high = (u) => roof(HOUSE_E, BARN_S + u) - 0.02;
  const tops = [[1.45, 2.6], [3.8, 5.05], [8.05, 9.25]].map(([a, b]) => [a, b, 33.2, 34.12]);
  cladding(e, 0, e.len, () => BAND - 0.03, high, BOARDS, tops, 3);
  for (const o of tops) framed(e, ...o);
  framed(e, 8, 9.25, 30.68, 31.87, { out: 0.09 });
  framed(e, 3.7, 5, FLOOR + 0.03, 31.87, { sill: false, out: 0.09 });
  closedShutters(e, 2.07, (FLOOR + 31.85) / 2, 1.24, 31.85 - FLOOR - 0.06, 0xa85a3e);
  halfGlazed(e, 7.25, 10, APRON + 0.03, 28.2, 29.2, { columns: 6, shade: 0xa35a3c, leaves: 2 });
  halfGlazed(e, 1.4, 2.55, DOORSTEP + 0.03, 28.1, 29.08, { columns: 2, shade: 0x6d5040 });
  // Porch: a recess of one metre, the door at its back.
  const [a, b, deep] = [BARN_S + 3.05, BARN_S + 5.6, HOUSE_E - 1.05], { batches } = getBuildingContext(), tone = color(RENDER);
  const back = kit.wall([deep, a], [deep, b], 1, () => 29.1, all([99, "plaster", RENDER]), { foot: DOORSTEP - 0.1 });
  for (const [t, turn] of [[a, -1], [b, 1]]) { const side = kit.side([deep, t], [HOUSE_E, t], turn); facadePanel(side, "plaster", 0, side.len, DOORSTEP - 0.1, DOORSTEP - 0.1, 29.05, 29.05, tone); }
  const plan = [[deep, a], [HOUSE_E, a], [HOUSE_E, b], [deep, b]].map(([s, t]) => farmAt(s, t));
  polygonSurface(plan, batches.plaster, tone, () => 29.05, true);
  polygonSurface(plan, batches.plaster, color(CEMENT), () => DOORSTEP + 0.02);
  halfGlazed(back, 0.95, 1.85, DOORSTEP + 0.05, 28, 28.98, { columns: 1, shade: 0xd98a52, frame: 0xc07444 });
  // Lantern beside the shutters.
  fixtureBox(e, "paint", 0.65, 31.72, 0.1, 0.05, 0.05, 0.2, 0x3f3c38);
  fixtureBox(e, "paint", 0.65, 31.56, 0.2, 0.14, 0.24, 0.14, 0xb9b2a0);
  fixtureBox(e, "paint", 0.65, 31.7, 0.2, 0.2, 0.05, 0.2, 0x3f3c38);

  const s = kit.wall([0, HOUSE_S], [HOUSE_E, HOUSE_S], -1, roof, all(...white), { foot: 24.9, ridge: 5.52 });
  const gable = (u) => roof(u, HOUSE_S) - 0.02, lows = [[1.95, 3.1], [5.2, 6.35], [8.4, 9.6]], upper = lows.map(([p, q]) => [p, q, 33.35, 34.5]);
  // Boards up to the ridge in two halves, the attic window in the middle.
  cladding(s, 0, 5.2, () => BAND - 0.03, gable, BOARDS, upper.slice(0, 1), 21);
  boardWall(s, 5.2, 6.35, () => BAND - 0.03, () => 33.35, BOARDS, { ...PLANKS, width: 0.2, spread: 0.42, seed: 31 });
  boardWall(s, 5.2, 6.35, () => 34.5, () => 35.42, BOARDS, { ...PLANKS, width: 0.2, spread: 0.42, seed: 33 });
  boardWall(s, 5.2, 5.42, () => 35.42, gable, BOARDS, { ...PLANKS, width: 0.2, spread: 0.42, seed: 35 });
  boardWall(s, 6.08, 6.35, () => 35.42, gable, BOARDS, { ...PLANKS, width: 0.2, spread: 0.42, seed: 36 });
  boardWall(s, 5.42, 6.08, () => 35.95, () => gable(5.42), BOARDS, { ...PLANKS, width: 0.2, spread: 0.42, seed: 37 });
  cladding(s, 6.35, HOUSE_E, () => BAND - 0.03, gable, BOARDS, upper.slice(2), 41);
  framed(s, 5.42, 6.08, 35.42, 35.95, { columns: 1, sill: false });
  for (const o of upper) framed(s, ...o);
  for (const [p, q] of lows) framed(s, p, q, 27.88, 29.02, { out: 0.09 });
  for (const [p, q] of [[2.1, 3.2], [4.85, 5.9], [8, 9.3]]) framed(s, p, q, 25.55, 26.15, { sill: false, out: 0.08 });
  framed(s, 1.95, 3.1, 30.68, 31.87, { out: 0.09 });
  framed(s, 5.1, 6.35, FLOOR + 0.03, 31.87, { sill: false, out: 0.09 });
  framed(s, 8.4, 9.6, 30.68, 31.87, { out: 0.09 });

  // Meadow side: one render from the gable of the barn to the road, boards only on the top floor of the house.
  const line = [[99, "plaster", RENDER]], w = kit.wall([0, BAY], [0, HOUSE_S], -1, under((p, t) => (t < 5.37 ? barn(p, t) : west(p, t))), [[10.85, line], [11.775, [[BAND - 0.05, "plaster", RENDER], [99, "paint", DARK]]], [99, [[BAND - 0.05, "plaster", RENDER], [99, "paint", DARK]]]], { foot: (_s, t) => Math.min(ground(...farmAt(-0.2, t)), ground(...farmAt(-0.2, t + 1)), 29) - 0.5, ridge: ridge(0) });
  const from = -BAY, wtops = [[5.8, 7.1], [9.35, 10.6]].map(([p, q]) => [p + from, q + from, 33.2, 34.12]);
  cladding(w, 10.85, w.len, () => BAND - 0.08, (u) => { const t = u + BAY; return (t < 5.37 ? barn(0, t) : west(0, t)) - 0.12; }, OLD_BOARDS, wtops, 61);
  for (const o of wtops) framed(w, ...o);
  for (const [p, q, low, top] of [[5.95, 7.15, 30.6, 31.85], [9.5, 10.7, 31.05, 31.85], [5.9, 7.1, 28.25, 29], [9.5, 10.7, 28.4, 29.05]]) framed(w, p + from, q + from, low, top, { out: 0.09 });
  fixtureBox(w, "plaster", (4 + w.len) / 2, 29.55, 0.02, w.len - 4, 0.05, 0.05, 0xd8d0bd);
  return { e, s, w };
}

function balcony({ e, s }) {
  const wide = 1.05, front = 0.9, thick = 0.2, end = e.len;
  slab(e, 0, end, wide, FLOOR, thick);
  slab(s, 0, HOUSE_E + wide, front, FLOOR, thick);
  boardGuard(e, 1.12, end + front - 0.05, () => FLOOR, wide - 0.06);
  boardGuard(s, 0.05, HOUSE_E + wide - 0.06, () => FLOOR, front - 0.06);
  boardGuard(kit.side([0.05, HOUSE_S], [0.05, HOUSE_S + front - 0.06], -1), 0.03, front - 0.06, () => FLOOR, 0);
  // Stair along the barn, from the north end of the balcony to the doorstep.
  const mid = BARN_S + 0.53, top = HOUSE_E + wide, foot = 15.2, count = 14;
  flight({ from: [...farmAt(top, mid), FLOOR], to: [...farmAt(foot, mid), DOORSTEP + 0.02], width: 1.02, count }, 0xb9b4a8, "plaster");
  const out = kit.side([top, BARN_S], [foot, BARN_S], -1);
  boardGuard(out, 0.02, out.len - 0.1, (u) => mix(FLOOR, DOORSTEP + 0.1, u / out.len), 1.07);
}

function barnWalls() {
  const roof = under(barn), x = (s) => s - HOUSE_E, low = (s) => (s < 22 ? DOORSTEP - 0.9 : 25.4), wood = [[FLOOR, "plaster", CEMENT], [99, "paint", DARK]], plain = [[FLOOR, "plaster", CEMENT], [99, "plaster", RENDER]];
  const e = kit.wall([HOUSE_E, BARN_S], [BARN_E, BARN_S], -1, roof, [[x(13.65), plain], [x(25.75), wood], [x(30.5), plain], [99, wood]], { foot: low });
  const top = (u) => roof(u + HOUSE_E, BARN_S) - 0.02, style = PLANKS;
  boardWall(e, x(13.65), x(25.75), () => FLOOR - 0.05, top, OLD_BOARDS, { ...style, seed: 3 });
  boardWall(e, x(30.5), e.len, () => FLOOR - 0.08, top, BOARDS, { ...style, seed: 11 });
  for (const s of [13.72, 17.7, 21.7, 25.7, 30.56, 35.05, 39.3, 43.8, 47.02]) fixtureBox(e, "timber", x(s), (FLOOR + top(x(s))) / 2, 0.1, 0.17, top(x(s)) - FLOOR, 0.1, color(POST).multiplyScalar(1.15));
  // Stable windows in the cement wall, under their lintels, and the two half-glazed doors.
  for (const [a, b] of [[13.55, 14.9], [18.4, 19.7], [20.25, 21.55], [22.25, 23.55], [24.35, 25.6], [26.5, 27.8], [28.6, 29.95], [33.2, 34.65], [35.4, 36.85], [37.6, 39.05], [39.8, 41.1], [42, 43.4], [44.4, 45.8]]) framed(e, x(a), x(b), 28, 29.12, { columns: a > 30 ? 1 : 2, sill: false, out: 0.12, shade: 0x86634d });
  halfGlazed(e, x(15.55), x(17.8), DOORSTEP + 0.03, 28.05, 29.1, { columns: 4, shade: 0xa35a3c, leaves: 2, frame: FRAME });
  halfGlazed(e, x(31.05), x(32.75), 26.27, 27.85, 29.05, { columns: 2, shade: 0x9a5440, frame: FRAME });
  // Doorstep of concrete along the wall, before the second door.
  slab(e, x(30.7), x(35), 1.25, 26.24, 0.5);

  const slope = (t) => roof(BARN_E, t), g = kit.wall([BARN_E, BARN_N], [BARN_E, BARN_S], 1, roof, all([FLOOR + 0.1, "plaster", CEMENT], [99, "paint", DARK]), { foot: 25.1, ridge: ridge(BARN_E) });
  const v = (t) => t - BARN_N, peak = v(ridge(BARN_E)), line = (u) => slope(u + BARN_N) - 0.02, base = () => FLOOR + 0.05;
  boardWall(g, 0, v(-9.7), base, line, BOARDS, { ...style, seed: 21 });
  boardWall(g, v(-9.7), v(-8), () => 31.6, line, BOARDS, { ...style, seed: 25 });
  boardWall(g, v(-8), peak - 1.9, base, line, BOARDS, { ...style, seed: 27 });
  // Narrow slats that let the hay breathe under the ridge.
  for (const [p, q] of [[peak - 1.9, peak], [peak, peak + 1.5]]) { boardWall(g, p, q, base, () => 35.75, BOARDS, { ...style, seed: 31 }); boardWall(g, p, q, () => 35.78, line, BOARDS, { ...PLANKS, width: 0.16, spread: 0.3, seed: 33 }); }
  boardWall(g, peak + 1.5, g.len, base, line, BOARDS, { ...style, seed: 41 });
  const sill = ground(...farmAt(BARN_E + 0.8, -8.85)) + 0.03;
  for (let k = 0; k < 2; k++) boardWall(g, v(-9.7) + 0.85 * k, v(-9.7) + 0.85 * (k + 1) - 0.02, () => sill, () => 31.58, 0x6a4a3c, { ...PLANKS, width: 0.17, spread: 0.3, seed: 51 + k });

  // Uphill side: yellowed ribbed sheets over a cement foot.
  const n = kit.wall([RETURN, BARN_N], [BARN_E, BARN_N], 1, roof, all([30.85, "plaster", CEMENT], [99, "zinc", 0xa59a7a]), { foot: (s) => Math.min(ground(...farmAt(s, BARN_N - 0.2)), 30.2) - 0.7 });
  for (let u = 0; u <= n.len + 0.01; u += n.len / 8) fixtureBox(n, "timber", u, 31.4, 0.05, 0.14, 1.1, 0.1, POST);
  const r = kit.wall([RETURN, BARN_N], [RETURN, BAY], -1, roof, all([29.4, "plaster", CEMENT], [99, "paint", DARK]), { foot: 28.6 });
  boardWall(r, 0, r.len, () => 29.35, (u) => roof(RETURN, BARN_N + u) - 0.02, OLD_BOARDS, { ...style, seed: 71 });
}

/** Hay bay open on the uphill yard: sliding panels on their rail, dark boards inside. */
function hayBay() {
  const roof = under(north), step = 29.36, head = 34, { batches } = getBuildingContext();
  const n = kit.wall([0, BAY], [RETURN, BAY], 1, roof, [[1.05, [[99, "plaster", 0xd9c79a]]], [4.75, [[step, "plaster", CEMENT], [head, null], [99, "timber", 0x6a4c3a]]], [99, [[step, "plaster", CEMENT], [99, "paint", DARK]]]], { foot: 28.5 });
  boardWall(n, 4.75, RETURN, () => step, () => 31.45, 0x5f4234, { ...PLANKS, width: 0.19, seed: 5 });
  facadePanel(n, "paint", 4.75, RETURN, 31.45, 31.45, roof(4.75, BAY), roof(RETURN, BAY), color(0xcdb67a), 0.1);
  for (let k = 0; k < 4; k++) fixtureBox(n, "paint", 5.24 + k, 32.6, 0.17, 0.97, 2.2, 0.05, color(0xd2bb80).multiplyScalar(0.95 + 0.04 * (k % 2)));
  beam("iron", n.at(0.9, 33.8, 0.21), n.at(RETURN - 0.1, 33.8, 0.21), 0.035, 0x55504a);
  const [a, b, deep] = [1.05, 4.75, -1.6], plan = [[a, BAY], [b, BAY], [b, deep], [a, deep]].map(([s, t]) => farmAt(s, t)), dark = 0x6a4f3e;
  const back = kit.side([a, deep], [b, deep], 1), wall = (e) => facadePanel(e, "paint", 0, e.len, step, step, head, head, color(DARK));
  wall(back);
  boardWall(back, 0, back.len, () => step, () => head, dark, { ...PLANKS, seed: 9 });
  for (const [s, turn] of [[a, 1], [b, -1]]) { const side = kit.side([s, BAY], [s, deep], turn); wall(side); boardWall(side, 0, side.len, () => step, () => head, dark, { ...PLANKS, seed: 13 + turn }); }
  polygonSurface(plan, batches.plaster, color(0x9a9385), () => step);
  polygonSurface(plan, batches.timber, color(0x5d4636), () => head, true);
}

function roofs() {
  const across = ([x, , z]) => 0.84476 * (z - 153.76) - 0.53514 * (x - 61.85), along = ([x, , z]) => 0.84476 * (x - 61.85) + 0.53514 * (z - 153.76);
  const down = (p) => [along(p) / 1.6, across(p) / 1.6], sideways = (p) => [across(p) / 1.6, along(p) / 1.6], wood = { fascia: 0x8c999e, timber: 0x9c7f6c };
  const plan = (...points) => points.map(([s, t]) => farmAt(s, t)), r = ridge, W = -1, J = [5.8, -0.04];
  // Valleys between both roofs: no eave there.
  const inValley = (p) => { const [s, t] = [along(p), across(p)]; return Math.abs(t - (5.376 - 0.9329 * s)) < 0.03 || Math.abs(t - (0.9988 * s - 5.838)) < 0.03; }, skip = (p, q) => inValley(p) && inValley(q);
  const [N, SOUTH, WEST, EAST] = [north, south, west, east].map(onRoof), vw = [W, 6.309], ve = [12.29, 6.437];
  roofing([
    [plan([W, r(W)], [8, r(8)], [8, -7.6], [W, -7.6]), N, "zinc", SHEETS], [plan([8, r(8)], [32, r(32)], [32, -12.49], [8, -12.49]), N, "zinc", NEW_SHEETS], [plan([32, r(32)], [48.11, r(48.11)], [48.11, -12.49], [32, -12.49]), N, "zinc", NEW_SHEETS],
    [plan([W, r(W)], J, vw), SOUTH, "zinc", SHEETS], [plan([W, r(W)], [J[0], r(J[0])], J), SOUTH, "zinc", SHEETS], [plan([J[0], r(J[0])], [12.29, r(12.29)], ve, J), SOUTH, "zinc", SHEETS], [plan([12.29, r(12.29)], [32, r(32)], [32, 6.64], [12.29, 6.64]), SOUTH, "zinc", NEW_SHEETS], [plan([32, r(32)], [48.11, r(48.11)], [48.11, 6.64], [32, 6.64]), SOUTH, "zinc", NEW_SHEETS],
  ], down, { ...wood, skip });
  roofing([[plan(vw, J, [5.513, 17.52], [W, 17.52]), WEST, "zinc", SHEETS], [plan(J, ve, [12.29, 17.52], [5.513, 17.52]), EAST, "zinc", SHEETS]], sideways, { ...wood, skip });
  // Canopy round the south-east corner of the barn.
  const atWall = (p, q) => [p, q].every((c) => across(c) < 5.96 && along(c) < 47.14), hip = [47.12, 5.94], corner = [53.02, 11.28], meets = (p, q) => atWall(p, q) || [p, q].every((c) => Math.abs((across(c) - 5.94) / 5.34 - (along(c) - 47.12) / 5.9) < 0.02);
  roofing([[plan([38.43, 5.72], [47.12, 5.72], hip, corner, [38.43, 11.28]), onRoof(porchS), "zinc", NEW_SHEETS]], down, { ...wood, skip: meets });
  roofing([[plan(hip, [47.12, -7.4], [53.02, -7.4], corner), onRoof(porchE), "zinc", NEW_SHEETS]], sideways, { ...wood, skip: meets });
  beam("zinc", point(...hip, porchE(hip[0]) + 0.03), point(...corner, porchE(corner[0]) + 0.03), 0.07, NEW_SHEETS, true);

  // Snow bars: steel on the high roofs, logs on the canopy.
  snowStops((s, t, y) => point(s, t, y), (t, s) => barn(s, t), 0, [0, 47.2], [-6.6, -3.4]);
  snowStops((s, t, y) => point(s, t, y), (t, s) => barn(s, t), 0, [9, 47.2], [-11.4]);
  snowStops((s, t, y) => point(s, t, y), (t, s) => barn(s, t), 0, [13.4, 47.2], [5.9]);
  snowStops((t, s, y) => point(s, t, y), (s, t) => house(s, t), 5.5, [7.4, 16.9], [-0.4, 11.7]);
  for (const [a, b, roof] of [[[39.3, 10.2], [45.4, 10.2], porchS], [[45.7, 10.2], [51.5, 10.2], porchS], [[51.75, 9.6], [51.75, 1.6], porchE], [[51.75, 1.2], [51.75, -6.8], porchE]]) {
    const at = (k, lift) => { const [s, t] = [mix(a[0], b[0], k), mix(a[1], b[1], k)]; return point(s, t, roof(s, t) + lift); };
    beam("timber", at(0, 0.15), at(1, 0.13), 0.075, 0x8f7c68, true);
    for (const k of [0.08, 0.5, 0.92]) beam("iron", at(k, 0.02), at(k, 0.26), 0.02, 0x6d5a4c, true);
  }
  for (const [s, t, y] of [[10.36, 12.6, 36.5], [9.31, 5, 36.7], [6.25, -5.75, 36.25], [16, -5.5, 36.3], [27.75, -5.75, 35.9]]) roofStack(farmAt(s, t), (t < 0 ? north : east)(s, t) - 0.4, y, 0.5, -0.5647, 0xcbbfa8);

  // Purlins that carry the overhanging verges.
  const purlin = (roof, a, b) => beam("timber", point(...a, roof(...a) - 0.3), point(...b, roof(...b) - 0.3), 0.13, 0x8f6a54, false, 0.2);
  for (const t of [-11.4, -8.9, -6.4, -3.6, 0, 2.7, 5.3]) purlin(barn, [BARN_E - 0.1, t], [47.95, t]);
  for (const t of [-6.3, -3.4, -0.75, 2.2, 4.6]) purlin(barn, [0.1, t], [-0.85, t]);
  for (const s of [0.15, 2.9, 5.52, 8.3, 11]) purlin(house, [s, HOUSE_S - 0.1], [s, 17.36]);
  // Rain pipes.
  for (const [s, t, y, wall, foot] of [[12.32, 15.95, 34, HOUSE_E + 0.08, APRON], [-1.02, 16.05, 33.9, -0.08, 24.9]]) pipe(point(s, t, y), point(mix(s, wall, 0.2), t, y - 0.15), point(wall, t, y - 0.75), point(wall, t, foot));
  for (const [s, foot] of [[13.15, DOORSTEP], [30.35, 26]]) pipe(point(s, 6.66, 33.98), point(s, 6.45, 33.8), point(s, BARN_S + 0.09, 33.2), point(s, BARN_S + 0.09, foot));
  pipe(point(0.35, -7.6, 34.08), point(0.35, -7.4, 33.9), point(0.35, BAY - 0.09, 33.4), point(0.35, BAY - 0.09, 29.2));
}

/** Posts, beams, ties and rafters under the canopy. */
function canopy() {
  const wood = 0xa06a50, row = 10.45, line = 52.15, cap = (y) => y - 0.42, sTop = cap(porchS(0, row)), eTop = cap(porchE(line));
  const post = (s, t, foot, top) => beam("timber", point(s, t, foot), point(s, t, top), 0.13, wood);
  for (const [k, s] of [39.6, 43.95, 47.2, line].entries()) {
    const floor = ground(...farmAt(s, row));
    let foot = Math.max(floor, k > 1 ? 26.48 : 0);
    if (k === 0) { fixtureBox(kit.side([s - 0.5, row], [s + 0.5, row], -1), "plaster", 0.5, floor + 0.35, 0, 0.62, 1.1, 0.62, 0xc3bfb2); foot = floor + 0.88; }
    if (k === 1) { beam("plaster", point(s, row, floor - 0.2), point(s, row, floor + 1.1), 0.17, 0xc9c5b8, true); foot = floor + 1.08; }
    post(s, row, foot, sTop - 0.1);
    beam("timber", point(s, BARN_S + 0.05, sTop - 0.55), point(s, row + 0.35, sTop - 0.55), 0.11, wood, false, 0.18);
    for (const d of [-1, 1]) if ((k > 0 || d > 0) && (k < 3 || d < 0)) beam("timber", point(s, row, sTop - 0.95), point(s + d * 0.8, row, sTop - 0.12), 0.055, wood);
  }
  for (const t of [6.2, 2, -2.3, -6.6]) {
    post(line, t, Math.max(ground(...farmAt(line, t)), 26.08) - 0.05, eTop - 0.1);
    beam("timber", point(BARN_E + 0.05, t, eTop - 0.55), point(line + 0.35, t, eTop - 0.55), 0.11, wood, false, 0.18);
    for (const d of [-1, 1]) if (t > -6 || d > 0) beam("timber", point(line, t, eTop - 0.95), point(line, t + d * 0.8, eTop - 0.12), 0.055, wood);
  }
  beam("timber", point(38.55, row, sTop), point(line + 0.1, row, sTop), 0.13, wood, false, 0.22);
  beam("timber", point(line, row + 0.1, eTop), point(line, -7.3, eTop), 0.13, wood, false, 0.22);
  for (let s = 38.75; s < 46.9; s += 0.95) beam("timber", point(s, BARN_S + 0.05, porchS(s, BARN_S) - 0.2), point(s, 11.15, porchS(s, 11.15) - 0.2), 0.06, wood, false, 0.12);
  for (let t = -7.2; t < 5.5; t += 0.95) beam("timber", point(BARN_E + 0.05, t, porchE(BARN_E) - 0.2), point(52.9, t, porchE(52.9) - 0.2), 0.06, wood, false, 0.12);
  beam("timber", point(47.15, 5.97, porchE(47.15) - 0.24), point(52.85, 11.13, porchE(52.85) - 0.24), 0.08, wood, false, 0.16);
  for (let k = 1; k < 6; k++) {
    const s = 47.12 + k * 0.95, t = 5.94 + ((s - 47.12) / 5.9) * 5.34;
    beam("timber", point(s, t, porchE(s) - 0.2), point(s, 11.15, porchS(s, 11.15) - 0.2), 0.06, wood, false, 0.12);
    beam("timber", point(s, t, porchE(s) - 0.2), point(52.9, t, porchE(52.9) - 0.2), 0.06, wood, false, 0.12);
  }
  pipe(point(52.6, 11.3, 29.42), point(52.5, 11.1, 29.2), point(line, row + 0.2, 28.7), point(line, row + 0.2, 26.5));
}

export function addLongFarm() {
  balcony(houseWalls());
  barnWalls();
  hayBay();
  roofs();
  canopy();
  rubbleWall(APRON_WALL.map(([x, z]) => [x, z]), {
    width: 0.4, shade: 0xb1aa9b, seed: 821,
    topAt: (x) => { const k = Math.max(0, Math.min(1, (x - APRON_WALL[0][0]) / (APRON_WALL[2][0] - APRON_WALL[0][0]))); return mix(APRON_WALL[0][2], APRON_WALL[2][2], k); },
  });
  addBarnYard();
}
