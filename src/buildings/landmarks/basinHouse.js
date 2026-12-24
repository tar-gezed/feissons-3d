// House 99 « Les 4 Bassins »: see world/basinHouse.js for the sources and the plan. Rubble stone, white render and larch
// boards under a broad roof of grey steel shingles; its terraces, workshops and shelter are in basinTerraces.js.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { basinHouseAt as plan, DECK, PAVED } from "../../world/basinHouse.js";
import { getBuildingContext } from "../context.js";
import { closedShutters } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { pierceWall } from "../openings.js";
import { beam, fixtureBox, object, polygonSurface, sawnBoard, segment } from "../primitives.js";
import { roofWindow, satelliteDish } from "../roofFittings.js";
import { castSlab } from "../trough.js";

export const { side } = houseKit(plan);
export const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const local = (x, z) => [0.92193 * (x - 172.95) + 0.38736 * (z - 18.75), 0.38736 * (x - 172.95) - 0.92193 * (z - 18.75)];

export const WHITE = 0xcfcec8, STONE = 0xc4c0b4, PALE_STONE = 0xd2d1c8, LARCH = 0xcc8a58, BOARDS = 0xb08058, DARK = 0x7a5844, TIMBER = 0x7d604e;

/** Side of the house: `map` turns the plan into metres along the edge `e`, `back` the reverse. Openings are given in the plan, `a`, `b` along the side. */
const face = (e, map, back) => ({
  e, map,
  /** Wall of one material from `a` to `b` between two levels or functions of the place; `cuts`: where the roof turns. */
  panel(mat, a, b, low, high, shade, holes = [], cuts = []) {
    const level = (f) => (typeof f === "function" ? (t) => f(back(t)) : () => f), order = (p, q) => [map(p), map(q)].sort((s, t) => s - t), [from, to] = order(a, b);
    const openings = holes.map((h) => { const [u0, u1] = order(h.a, h.b); return { ...h, u0, u1, reveal: color(h.reveal ?? shade), arch: Array.isArray(h.arch) ? h.arch.map(([u, y]) => [map(u), y]) : h.arch }; });
    pierceWall(e, mat, { from, to, low: level(low), high: level(high), cuts: cuts.map(map), shade: color(shade), openings });
  },
  /** Box centred at `a`, `y`, its middle `d` in front of the wall. */
  put: (mat, a, y, d, sx, sy, sz, shade) => fixtureBox(e, mat, map(a), y, d, sx, sy, sz, shade),
  point: (a, y, d) => e.at(map(a), y, d),
});
const lengthwise = (v, orient) => face(side([-12, v], [18, v], orient), (u) => u + 12, (t) => t - 12), across = (u, orient) => face(side([u, 16], [u, -4], orient), (v) => 16 - v, (t) => 16 - t);
export const south = (v) => lengthwise(v, -1), north = (v) => lengthwise(v, 1), east = (u) => across(u, 1), west = (u) => across(u, -1);

const RIDGE = 6.342, FRONT = -0.85, BACK = 11.55, W = 0.85, E = 11.4, N = 10.46, BLOCK = 0.58, WALL = 1.77, INNER = 5.38;
/** Upper floor, and the foot of its boards. */
const FLOOR = 68.92;
const slope = (u) => (u < RIDGE ? 71.34 + 0.5 * u : 77.717 - 0.5055 * u), under = (u) => slope(u) - 0.06;

/** Slatted shutter rolled down in its opening, under its box. */
export function roller(f, a, b, foot, top, shade, box = null) {
  const rows = Math.round((top - foot) / 0.085), u = (a + b) / 2, w = b - a;
  f.put("paint", u, (foot + top) / 2, -0.085, w, top - foot, 0.02, color(shade).multiplyScalar(0.72));
  for (let k = 0; k < rows; k++) f.put("paint", u, mix(foot, top, (k + 0.5) / rows), -0.066, w - 0.02, 0.07, 0.022, color(shade).multiplyScalar(0.95 + 0.08 * noise(k * 5.1)));
  if (box !== null) f.put("paint", u, top + 0.095, 0.07, w + 0.16, 0.19, 0.17, box);
}

/** Boards with a cover strip on each joint, as far as the roof or a level. */
export function battens(f, a, b, low, high, shade, pitch = 0.235, holes = []) {
  const n = Math.round((b - a) / pitch), level = (h, t) => (typeof h === "function" ? h(t) : h);
  for (let k = 0; k <= n; k++) {
    const t = mix(a + 0.03, b - 0.03, k / n), tone = color(shade).multiplyScalar(0.8 + 0.34 * noise(k * 3.7 + a)), y0 = level(low, t), y1 = level(high, t) - 0.02;
    const hole = holes.find((h) => t > h.a - 0.03 && t < h.b + 0.03);
    for (const [p, q] of hole ? [[y0, hole.y0], [hole.y1, y1]] : [[y0, y1]]) if (q - p > 0.05) f.put("timber", t, (p + q) / 2, 0.014, 0.055, q - p, 0.028, tone);
  }
}

/** Closed shutters with their long strap hinges, in the plane of the boards. */
export function shutters(f, a, b, foot, top, shade, leaves = 2) {
  closedShutters(f.e, f.map((a + b) / 2), (foot + top) / 2, b - a, top - foot, shade, { leaves });
  const leaf = (b - a) / leaves;
  for (let k = 0; k < leaves; k++) for (const y of [foot + 0.14, top - 0.14]) f.put("iron", a + leaf * (k + 0.5) + (k % 2 ? 0.05 : -0.05), y, 0.081, leaf * 0.82, 0.035, 0.012, 0x24211f);
}

function frontWalls() {
  // Stone block of the west half, a square window deep in it, boards above on a belt beam.
  const f = south(BLOCK), hole = { a: 2.02, b: 3.48, y0: 67.1, y1: 68.56, depth: 0 };
  f.panel("stone", W, INNER, 66.05, FLOOR, STONE, [hole]);
  const u = (hole.a + hole.b) / 2, y = (hole.y0 + hole.y1) / 2, w = hole.b - hole.a, h = hole.y1 - hole.y0;
  for (const s of [-1, 1]) {
    f.put("timber", u + s * (w / 2 - 0.025), y, -0.15, 0.05, h, 0.35, LARCH);
    f.put("timber", u, y + s * (h / 2 - 0.025), -0.15, w - 0.1, 0.05, 0.35, LARCH);
    f.put("paint", u + s * (w / 2 - 0.08), y, -0.28, 0.06, h - 0.1, 0.05, 0x7a4c30);
    f.put("paint", u, y + s * (h / 2 - 0.08), -0.28, w - 0.22, 0.06, 0.05, 0x7a4c30);
  }
  f.put("glass", u, y, -0.29, w - 0.2, h - 0.2, 0.014, 0x3f6f80);
  // Flat stone that shades the lamp.
  f.put("rock", 4.62, 68.02, 0.11, 0.3, 0.05, 0.26, 0x8f9088);
  f.put("paint", 4.62, 67.95, 0.06, 0.1, 0.09, 0.1, 0x35332f);
  const shut = { a: 2.6, b: 4.1, y0: 69.84, y1: 71.26 };
  f.panel("timber", W, INNER, FLOOR, under, BOARDS);
  battens(f, W, INNER, FLOOR - 0.02, 71.3, BOARDS, 0.235, [shut]);
  battens(f, W, INNER, 71.48, under, BOARDS);
  f.put("timber", (W + INNER) / 2, 71.39, 0.035, INNER - W, 0.18, 0.07, LARCH);
  shutters(f, shut.a, shut.b, shut.y0, shut.y1, 0xb48663);
  // Cheek of the loggia.
  const cheek = east(INNER);
  cheek.panel("stone", BLOCK, WALL, DECK - 0.1, 68.7, STONE);
  cheek.panel("timber", BLOCK, WALL, FLOOR - 0.2, under(INNER), DARK);
  // Back of the loggia: two french windows on the terrace, two wide doors on the balcony, all closed.
  const back = south(WALL), doors = [[5.75, 7.25], [9.15, 10.35]];
  back.panel("plaster", INNER, E, DECK - 0.1, 68.72, WHITE, doors.map(([a, b]) => ({ a, b, y0: DECK + 0.05, y1: 68.48, depth: 0.1 })));
  for (const [a, b] of doors) roller(back, a, b, DECK + 0.05, 68.48, 0xd4d1c6, 0xb6b2aa);
  back.panel("timber", INNER, E, FLOOR, under, DARK, [], [RIDGE]);
  shutters(back, 5.95, 7.05, FLOOR + 0.03, 71.2, 0x8a6048);
  shutters(back, 8.25, 10.45, FLOOR + 0.03, 71.2, 0x8a6048, 4);
}

function eastWall() {
  const f = east(E), door = { a: 3.42, b: 5.32, y0: 66.04, y1: 68.48, depth: 0.1 }, shut = { a: 8.78, b: 9.75, y0: 67.45, y1: 68.5 }, STEP = 6.6, END = 9.27, HIGH = 69.95;
  const foot = (v) => Math.min(ground(...plan(E + 0.15, v)), 66.1) - 0.25;
  f.panel("plaster", WALL, N, foot, FLOOR, WHITE, [door]);
  f.panel("plaster", STEP, END, FLOOR, HIGH, WHITE);
  f.panel("plaster", END, N, FLOOR, under(E), WHITE);
  f.panel("timber", WALL, STEP, FLOOR, under(E), BOARDS);
  f.panel("timber", STEP, END, HIGH, under(E), BOARDS);
  const high = [{ a: 3.65, b: 4.95, y0: 69.96, y1: 71.08 }, { a: 8.13, b: 9.23, y0: 69.98, y1: 71.08 }];
  battens(f, WALL, STEP, FLOOR - 0.03, under(E), BOARDS, 0.21, high);
  battens(f, STEP + 0.1, END, HIGH - 0.03, under(E), BOARDS, 0.21, high);
  for (const s of high) { shutters(f, s.a, s.b, s.y0, s.y1, LARCH); f.put("timber", (s.a + s.b) / 2, s.y1 + 0.08, 0.05, s.b - s.a + 0.2, 0.13, 0.1, LARCH); }
  roller(f, door.a, door.b, door.y0, door.y1, 0xd9d7cf, 0xaeaaa2);
  f.put("aged", 4.37, door.y0 - 0.05, 0.1, 2.0, 0.1, 0.3, 0xa9a69c);
  shutters(f, shut.a, shut.b, shut.y0, shut.y1, LARCH);
  f.put("plaster", (shut.a + shut.b) / 2, shut.y0 - 0.06, 0.07, 1.22, 0.07, 0.18, 0xbfbdb4);
  // Vents, lamp, and swallows in wrought iron.
  f.put("paint", 6.4, 68.79, 0.012, 0.15, 0.14, 0.03, 0xb3a894);
  f.put("paint", 7.35, 69.0, 0.07, 0.1, 0.07, 0.14, 0x3a3936);
  for (const [v, y] of [[8.5, 67.42], [9.62, 70.0]]) for (const s of [-1, 1]) beam("iron", f.point(v, y, 0.02), f.point(v + s * 0.09, y + 0.06, 0.02), 0.022, 0x262422, false, 0.012);
}

function backWalls() {
  // North side, seen from no photograph: render as high as on the east side, boards in the gable, one window over the lean-to.
  const n = north(N), low = (u) => (u < 3.3 ? ground(...plan(u, N + 0.15)) - 0.25 : 69.3), shut = { a: 5.75, b: 6.95, y0: 71.0, y1: 72.1 };
  n.panel("plaster", W, 3.3, low, 70.9, WHITE);
  n.panel("plaster", 3.3, E, 69.3, 70.9, WHITE);
  n.panel("timber", W, E, 70.9, under, BOARDS, [], [RIDGE]);
  battens(n, W, E, 70.87, under, BOARDS, 0.24, [shut]);
  shutters(n, shut.a, shut.b, shut.y0, shut.y1, LARCH);
  // West side: stone as far as the end of the block, white render under the balcony, boards on the upper floor.
  const f = west(W), door = { a: 2.95, b: 4.7, y0: PAVED + 0.06, y1: 68.12, depth: 0.12 }, small = { a: 7.05, b: 7.95, y0: PAVED + 0.06, y1: 68.0, depth: 0.12 };
  f.panel("stone", BLOCK, 2.39, 65.6, FLOOR, STONE);
  f.panel("plaster", 2.39, N, 65.7, FLOOR, WHITE, [door, small]);
  roller(f, door.a, door.b, door.y0, door.y1, 0x3f2c25, 0x211d1c);
  shutters(f, small.a, small.b, small.y0, small.y1, 0x96684a, 1);
  const wide = { a: 2.3, b: 4.3, y0: 68.99, y1: 71.05, depth: 0.12, reveal: LARCH }, honey = { a: 8.4, b: 9.24, y0: 69.3, y1: 70.7 };
  f.panel("timber", BLOCK, 9.3, FLOOR, under(W), BOARDS, [wide]);
  f.panel("plaster", 9.3, N, FLOOR, under(W), WHITE);
  battens(f, BLOCK, 9.3, FLOOR - 0.02, under(W), BOARDS, 0.235, [wide, honey]);
  shutters(f, honey.a, honey.b, honey.y0, honey.y1, 0xc08345);
  const middle = (wide.a + wide.b) / 2, y = (wide.y0 + wide.y1) / 2;
  f.put("glass", middle, y, -0.1, 1.94, wide.y1 - wide.y0 - 0.06, 0.014, 0x3c474c);
  for (const t of [wide.a + 0.045, middle - 0.045, middle + 0.045, wide.b - 0.045]) f.put("timber", t, y, -0.08, 0.085, wide.y1 - wide.y0, 0.05, LARCH);
  for (const h of [wide.y0 + 0.07, wide.y1 - 0.05]) f.put("timber", middle, h, -0.082, 1.98, 0.11, 0.05, LARCH);
}

function carpentry() {
  const tone = (k) => color(TIMBER).multiplyScalar(0.88 + 0.24 * (((k * 5) % 7) / 6)), high = 0.24;
  // Purlins out to the edge of both gables; those of the east half carry the loggia as far as its back wall.
  for (const [k, u] of [0.98, 2.35, 3.7, 5.05, RIDGE, 7.65, 8.95, 10.2, 11.42].entries()) {
    const y = slope(u) - 0.125 - high / 2 - (u === RIDGE ? 0.02 : 0.045);
    beam("timber", at(u, u > INNER ? WALL : BLOCK, y), at(u, FRONT + 0.1, y), 0.17, tone(k), false, high);
    beam("timber", at(u, N, y), at(u, BACK - 0.1, y), 0.17, tone(k + 3), false, high);
  }
  // Rafter tails under both eaves.
  for (let k = 0; k <= 22; k++) {
    const v = mix(FRONT + 0.25, BACK - 0.25, k / 22), drop = 0.185;
    for (const [a, b] of [[W, -0.22], [E, 12.87]]) beam("timber", at(a, v, slope(a) - drop), at(b, v, slope(b) - drop), 0.085, tone(k), false, 0.115);
  }
  // Open truss of the loggia on its corner post.
  const v = 0.87, foot = 71.34, p = (u, y) => at(u, v, y), wood = color(0x6b5042), top = (u) => slope(u) - 0.27;
  beam("timber", p(INNER, foot), p(E + 0.14, foot), 0.19, wood, false, 0.26);
  beam("timber", at(11.43, v, DECK - 0.02), at(11.43, v, foot - 0.13), 0.24, wood);
  beam("timber", p(RIDGE, foot + 0.13), p(RIDGE, top(RIDGE) + 0.02), 0.2, wood);
  beam("timber", p(RIDGE + 0.1, top(RIDGE) - 0.1), p(E, top(E) - 0.02), 0.17, wood, false, 0.2);
  beam("timber", p(INNER, top(INNER) - 0.02), p(RIDGE - 0.1, top(RIDGE) - 0.1), 0.17, wood, false, 0.2);
  for (const u of [7.64, 8.93, 10.17]) beam("timber", p(u, foot + 0.13), p(u, top(u) - 0.08), 0.14, wood);
  for (const [a, y, b, h] of [[INNER + 0.1, top(INNER) - 0.25, RIDGE - 0.12, foot + 0.17], [7.55, top(7.55) - 0.15, RIDGE + 0.12, foot + 0.2], [7.75, top(7.75) - 0.2, 8.85, foot + 0.17], [9.02, top(9.02) - 0.18, 10.1, foot + 0.17]]) beam("timber", p(a, y), p(b, h), 0.12, wood);
  beam("timber", p(10.5, foot - 0.13), p(11.33, foot - 1.05), 0.13, wood);
  beam("timber", at(11.43, v + 0.1, foot - 1.0), at(11.43, WALL, foot - 0.2), 0.13, wood);
  satelliteDish(south(v).e, 12 + 5.72, 71.78, 0.24, 0.27, [12 + 5.72, foot + 0.1, 0.08]);
  // Aerial on the west rafter of the gable.
  const mast = at(1.2, 0.35, 71.0), metal = 0x9a9c9c;
  beam("paint", at(1.2, BLOCK, 71.05), mast, 0.025, metal, true);
  beam("paint", mast, at(1.2, 0.35, 71.72), 0.016, metal, true);
  beam("paint", at(1.2, -0.25, 71.66), at(1.2, 0.5, 71.66), 0.012, metal, true);
  for (let k = 0; k < 7; k++) beam("paint", at(1.2 - 0.2 + 0.012 * k, -0.22 + k * 0.1, 71.67), at(1.2 + 0.2 - 0.012 * k, -0.22 + k * 0.1, 71.67), 0.006, metal, true);
}

function roof() {
  const uv = ([x, y, z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.25 + y * 0.14]; }, sheet = 0x8a959c, W0 = -0.3, E0 = 12.95;
  const ring = (...points) => points.map(([u, v]) => plan(u, v)), on = (x, z) => slope(local(x, z)[0]);
  roofing([
    [ring([W0, FRONT], [W0, BACK], [RIDGE, BACK], [RIDGE, FRONT]), on, "slate", sheet],
    [ring([RIDGE, FRONT], [RIDGE, BACK], [E0, BACK], [E0, FRONT]), on, "slate", sheet],
  ], uv, { fascia: 0x9a5c38, timber: 0x7a4a36, overhang: false });
  // Snow stops folded in each shingle, staggered from one course to the next.
  const { batches } = getBuildingContext(), hook = color(0x434b50);
  for (const s of [-1, 1]) for (let u = RIDGE + s * 0.42, k = 0; s > 0 ? u < E0 - 0.12 : u > W0 + 0.12; u += s * 0.4, k++) for (let v = FRONT + 0.32 + (k % 2) * 0.45; v < BACK - 0.2; v += 0.9) {
    const y = slope(u), a = [at(u, v - 0.13, y + 0.004), at(u, v + 0.13, y + 0.004), at(u - s * 0.02, v + 0.12, y + 0.05), at(u - s * 0.02, v - 0.12, y + 0.05)];
    const b = [at(u - s * 0.13, v - 0.1, slope(u - s * 0.13) + 0.006), at(u - s * 0.13, v + 0.1, slope(u - s * 0.13) + 0.006)];
    // v runs uphill, to the left of u: the sides of a stop turn the other way round than on 128.
    batches.paint.quad(...(s > 0 ? a : [a[1], a[0], a[3], a[2]]), hook);
    batches.paint.quad(...(s > 0 ? [a[3], a[2], b[1], b[0]] : [a[2], a[3], b[0], b[1]]), hook);
  }
  // Ridge cap and dark trim on the barge boards.
  for (const v of [FRONT, BACK]) for (const [a, b] of [[W0, RIDGE], [RIDGE, E0]]) beam("paint", at(a, v, slope(a) + 0.012), at(b, v, slope(b) + 0.012), 0.1, 0x5f696f, false, 0.035);
  for (const s of [-1, 1]) {
    const lift = (d) => [at(RIDGE + s * d, FRONT, slope(RIDGE + s * d) + 0.03), at(RIDGE + s * d, BACK, slope(RIDGE + s * d) + 0.03)], [p, q] = lift(0), [r, t] = lift(0.16);
    batches.paint.quad(...(s > 0 ? [p, r, t, q] : [q, t, r, p]), color(0x66717a));
  }
  // Gutters; their pipes come back to the north corners.
  for (const [u, wall] of [[W0 - 0.06, W - 0.07], [E0 + 0.06, E + 0.07]]) {
    const y = slope(u) - 0.05, tube = 0x4f5558;
    beam("paint", at(u, FRONT + 0.03, y), at(u, BACK - 0.03, y), 0.065, tube, true);
    beam("paint", at(u, 10.95, y - 0.05), at(wall, N - 0.12, y - 0.75), 0.042, tube, true);
    const [x, z] = plan(wall, N - 0.12), foot = u > 0 ? 69.75 : ground(x, z) - 0.05;
    beam("paint", [x, y - 0.75, z], [x, foot, z], 0.042, tube, true);
  }
  // Chimney cased in grey steel, its louvres.
  const f = south(6.05), foot = slope(3.4) - 0.1;
  f.put("paint", 3.7, (foot + 74.72) / 2, 0, 0.56, 74.72 - foot, 0.56, 0x6a747a);
  for (let k = 0; k < 3; k++) f.put("paint", 3.7, 74.8 + k * 0.1, 0, 0.68 - 0.05 * k, 0.03, 0.68 - 0.05 * k, 0x596268);
  f.put("paint", 3.7, 74.86, 0, 0.36, 0.28, 0.36, 0x2c2f31);
  roofWindow(plan, 7.15, 3.9, slope, 1.05, 0.8);
}

/** Sawn board from its right half [x, y], in a unit square. */
function sawn(right) {
  const s = new T.Shape();
  s.moveTo(...right[0]);
  for (const p of right.slice(1)) s.lineTo(...p);
  for (const [x, y] of right.slice().reverse()) if (x > 0) s.lineTo(-x, y);
  s.closePath();
  return sawnBoard(s, 1);
}
/** Terrace: a belly over a narrow waist, a pointed foot. Balcony: longer belly, square head. */
const TERRACE_BOARD = [[0, -0.5], [0.3, -0.45], [0.44, -0.4], [0.4, -0.355], [0.2, -0.32], [0.19, -0.26], [0.36, -0.12], [0.49, 0.02], [0.48, 0.12], [0.32, 0.28], [0.2, 0.36], [0.33, 0.4], [0.33, 0.44], [0.24, 0.47], [0.24, 0.5]];
const BALCONY_BOARD = [[0, -0.5], [0.34, -0.46], [0.47, -0.4], [0.4, -0.35], [0.24, -0.32], [0.3, -0.2], [0.44, -0.04], [0.5, 0.1], [0.42, 0.24], [0.28, 0.33], [0.42, 0.37], [0.42, 0.5]];

/** Rail along (u, v) points, outside on their right: sawn boards on two rails, a hand rail, posts. */
export function carvedGuard(points, foot, top, board, { width, pitch, wood, rail, bays = 1.8, seed = 0 }) {
  const tone = color(wood);
  for (let i = 1; i < points.length; i++) {
    const e = segment(plan(...points[i - 1]), plan(...points[i]), -1), parts = Math.max(1, Math.round(e.len / bays)), n = Math.max(1, Math.round(e.len / parts / pitch));
    for (let b = 0; b < parts; b++) {
      for (let k = 0; k < n; k++) {
        const j = b * n + k, [x, , z] = e.at((e.len * (b + (k + 0.5) / n)) / parts, 0, 0.03);
        object(board, "timber", x, (foot + top) / 2, z, width, top - foot, 0.028, e.yaw, color(wood).multiplyScalar(0.8 + 0.4 * (((j * 7 + i * 3 + seed) % 11) / 10)));
      }
      if (b) beam("timber", e.at((e.len * b) / parts, foot + 0.05, -0.035), e.at((e.len * b) / parts, top, -0.035), 0.08, tone);
    }
    for (const y of [foot + 0.17, top - 0.09]) beam("timber", e.at(0.02, y, -0.012), e.at(e.len - 0.02, y, -0.012), 0.05, tone, false, 0.08);
    rail(e, i > 1, i < points.length - 1);
  }
  for (const [u, v] of points) beam("timber", at(u, v, foot + 0.05), at(u, v, top), 0.09, tone);
}

function guards() {
  // Balcony of the loggia, its white slab.
  const right = 11.22, out = 0.52, slab = [[INNER, WALL], [INNER, out], [right, out], [right, WALL]], outline = slab.map(([u, v]) => plan(u, v)), { batches } = getBuildingContext();
  castSlab((u, v, y) => at(u, v, y), slab, () => FLOOR, 68.72, 0xb3b0a7);
  polygonSurface(outline, batches.plaster, color(WHITE), () => 68.72, true);
  const upper = sawn(BALCONY_BOARD), lower = sawn(TERRACE_BOARD);
  carvedGuard([[INNER + 0.05, out - 0.03], [right + 0.03, out - 0.03], [right + 0.03, WALL]], 68.76, 69.7, upper, { width: 0.142, pitch: 0.16, wood: 0x99654c, seed: 3,
    rail: (e, before, after) => { beam("timber", e.at(before ? -0.02 : -0.05, 69.74, 0), e.at(e.len + (after ? 0.075 : 0), 69.74, 0), 0.16, 0x76543f, false, 0.055); beam("timber", e.at(0, 69.66, 0.052), e.at(e.len, 69.66, 0.052), 0.03, 0x76543f, false, 0.1); } });
  // Terrace: broad pale rail, a thin dark bar standing over it.
  carvedGuard([[4.66, BLOCK], [4.66, -0.47], [12.73, -0.47], [12.73, 2.42]], DECK - 0.06, 67.02, lower, { width: 0.135, pitch: 0.178, wood: 0x94705a,
    rail: (e, before, after) => {
      const a = before ? 0.03 : 0, b = e.len + (after ? 0.1 : 0);
      beam("timber", e.at(a, 67.1, 0.055), e.at(b - (after ? 0.03 : 0), 67.1, 0.055), 0.045, 0xd09a68, false, 0.17);
      beam("timber", e.at(a, 67.2, 0), e.at(b, 67.2, 0), 0.19, 0xc99264, false, 0.035);
      beam("paint", e.at(a, 67.29, 0.01), e.at(b - 0.08, 67.29, 0.01), 0.04, 0x4a3a30, false, 0.02);
      for (let u = 0.3; u < e.len; u += 1.5) beam("paint", e.at(u, 67.21, 0.01), e.at(u, 67.285, 0.01), 0.018, 0x4a3a30);
    } });
  upper.dispose();
  lower.dispose();
}

export function addBasinHouse() {
  frontWalls();
  eastWall();
  backWalls();
  carpentry();
  roof();
  guards();
}
