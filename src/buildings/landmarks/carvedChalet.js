// Chalet 84: see world/carvedChalet.js for the sources. White walls between quoins of stone, scalloped boards in the gables, a terrace that turns the
// corner over the garage behind a carved guard, a rounded wall under the lawn and a carved gate between two pillars with their eagles.
import * as T from "three";
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FLOOR, LAWN_WALL, WEST_WALL, YARD, YARD_RING, at } from "../../world/carvedChalet.js";
import { wallTop } from "../../world/wallBanks.js";
import { boardSkirt, openShutters } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { archedPane, pierceWall } from "../openings.js";
import { ball, beam, benchAt, box, fixtureBox, flowerBox, object, openGlazing, paneWindow, pottedFlowers, sawnBoard, segment, setDoor } from "../primitives.js";
import { roofStack, roofWindow, snowStops } from "../roofFittings.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { slab } from "./boardedValley.js";

const { side, wall } = houseKit(at);
const RIDGE = 4.33, roof = (u) => Math.min(30.55 - 0.4485 * u, 26.66 + 0.448 * u), under = (u) => roof(u) - 0.1;
const WHITE = 0xefe6d6, STONE = 0xc9beab, BOARDS = 0x9c6444, SOUTH_BOARDS = 0xd08f5c, OAK = 0xd58f5e, SHUTTER = 0xa8584a, FRAME = 0x9a5642, GLASS = 0x4b555a, SHEET = 0x7d959b, OLD_WOOD = 0x94806f, SLAB = 0xdccdb4, ORANGE = 0xecccaa;
const BALCONY = 24.55, EAST = 10.8, OUT = 11.4, SOUTH = 12.35;

/** Boards of the guard with the flower of its joints, wavy edges of the gate and scallops of the fascias. */
const shape = (points) => sawnBoard(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))));
const mirrored = (right) => shape([...right, ...right.slice().reverse().map(([x, y]) => [-x, y])]);
const slotted = mirrored([[0.5, -0.5], [0.5, -0.3], [0.44, -0.24], [0.44, 0.12], [0.3, 0.2], [0.34, 0.29], [0.5, 0.34], [0.5, 0.5]]);
const wavy = mirrored([[0.36, -0.5], [0.36, -0.36], [0.48, -0.24], [0.4, -0.1], [0.27, 0], [0.4, 0.12], [0.48, 0.26], [0.36, 0.38], [0.36, 0.5]]);
const scallops = shape([[-0.5, 0.5], ...Array.from({ length: 25 }, (_, k) => [-0.5 + k / 24, -0.18 - 0.32 * Math.abs(Math.sin((k / 24) * Math.PI * 3))]), [0.5, 0.5]]);

/** Raised wing of an eagle: shoulder at the body, three long feathers. */
const wing = (s) => shape([[-0.5, -0.38], [-0.3, -0.02], [0.02, 0.22], [0.2, 0.5], [0.3, 0.3], [0.42, 0.36], [0.4, 0.12], [0.5, 0.1], [0.34, -0.16], [0.1, -0.34], [-0.2, -0.5], [-0.5, -0.5]].map(([x, y]) => [x * s, y]));
const wings = { 1: wing(1), [-1]: wing(-1) };

/** One piece of `form` standing on the line of the edge `e`, from `a` to `b` along it and `low` to `high`. */
function piece(form, e, a, b, low, high, d, thick, tone) {
  const [x, , z] = e.at((a + b) / 2, 0, d);
  object(form, "timber", x, (low + high) / 2, z, b - a, high - low, thick, e.yaw, tone);
}

/** Turned post: square foot and head, a waist between two rings. */
function post(e, u, low, high, d, tone, half = 0.055) {
  const h = high - low, p = (t) => e.at(u, low + h * t, d);
  for (const [s, t, r] of [[0, 0.24, 1], [0.24, 0.3, 0.72], [0.3, 0.55, 0.94], [0.55, 0.6, 0.72], [0.6, 0.86, 1], [0.86, 0.9, 0.7], [0.9, 1.04, 0.95]]) beam("timber", p(s), p(t), half * 2 * r, tone);
}

/** Carved guard along `e`: turned posts, broad handrail, slotted boards touching each other and the scalloped fascia that hides the edge of the floor. */
function carvedGuard(e, from, to, floor, d, { bays = 1, fascia = true, boxes = [] } = {}) {
  const tone = color(OAK), bay = (to - from) / bays, n = Math.max(2, Math.round(bay / 0.155));
  for (let k = 0; k < bays; k++) {
    const a = from + bay * k + 0.05, wide = (bay - 0.1) / n;
    for (let i = 0; i < n; i++) piece(slotted, e, a + wide * i + 0.002, a + wide * (i + 1) - 0.002, floor + 0.05, floor + 0.88, d, 0.03, tone.clone().multiplyScalar(0.9 + 0.05 * ((i * 3 + k) % 5)));
    if (fascia) for (let i = 0, m = Math.max(1, Math.round(bay / 0.75)); i < m; i++) piece(scallops, e, from + bay * k + (bay * i) / m, from + bay * k + (bay * (i + 1)) / m, floor - 0.27, floor + 0.05, d + 0.045, 0.03, tone.clone().multiplyScalar(0.94));
  }
  fixtureBox(e, "timber", (from + to) / 2, floor + 0.915, d, to - from + 0.08, 0.07, 0.13, tone);
  for (let k = 0; k <= bays; k++) post(e, from + bay * k, floor - 0.1, floor + 0.88, d + 0.02, color(0x9a5638));
  for (const u of boxes) flowerBox(e, u, floor + 0.72, d + 0.15, 0.75, [0xd01522, 0xe2502c], { box: 0x9a5638, seed: Math.round(u * 5) });
}

/** Window between its shutters under a beam, as those of the entrance front. */
function shuttered(e, u, foot, w, h, { sides = "both", lintel = 0.17, columns = 2 } = {}) {
  paneWindow(e, u, foot + h / 2, w, h, { columns, frame: FRAME, pane: GLASS });
  if (sides) openShutters(e, u - w / 2, u + w / 2, foot, foot + h, SHUTTER, { sides });
  if (lintel) fixtureBox(e, "timber", u, foot + h + 0.03 + lintel / 2, 0.045, w + 0.55, lintel, 0.09, OAK);
}

function entranceGable() {
  const stone = [99, "stone", STONE], base = [23.3, "stone", STONE];
  const e = wall([0, 0], [EAST, 0], 1, under, [
    [0.5, [stone]], [1.9, [base, [25.35, "plaster", WHITE], [99, "timber", BOARDS]]], [6.1, [base, [25.6, "plaster", WHITE], [99, "timber", BOARDS]]], [6.6, [base, [26, "plaster", WHITE], [99, "timber", BOARDS]]],
    [7.5, [[26, "plaster", WHITE], [99, "timber", BOARDS]]], [EAST - 0.45, [[99, "plaster", WHITE]]], [99, [stone]],
  ], { ridge: RIDGE });
  boardSkirt(e, [[0.5, 1.9, 25.25], [1.9, 6.1, 25.5], [6.1, 7.5, 25.9]], BOARDS, { drop: 0.14, depth: 0.02 });
  shuttered(e, 3.7, 25.85, 0.8, 0.95, { sides: "right", lintel: 0 });
  shuttered(e, 6.75, 26.02, 0.62, 0.6, { sides: null, lintel: 0, columns: 1 });
  shuttered(e, 2.9, 23.42, 0.85, 0.85, { sides: "right" });
  shuttered(e, 4.95, 23.42, 0.85, 0.85, { sides: "right" });
  shuttered(e, 1.2, 24.5, 0.55, 0.65, { sides: null, lintel: 0, columns: 1 });
}

function lane() {
  const e = wall([EAST, 0], [EAST, 8.42], 1, under, [[0.45, [[99, "stone", STONE]]], [7.97, [[FLOOR + 1.25, "stone", 0xddd2bf], [99, "plaster", WHITE]]], [99, [[99, "stone", STONE]]]]);
  const [door, wide] = [4.15, 0.9];
  // Ledge on the stone facing, open at the door.
  for (const [a, b] of [[0.45, door - wide / 2 - 0.04], [door + wide / 2 + 0.04, 7.97]]) fixtureBox(e, "plaster", (a + b) / 2, FLOOR + 1.27, 0.035, b - a, 0.05, 0.11, 0xcdbfa8);
  for (const v of [2.05, 6.35]) shuttered(e, v, FLOOR + 1.3, 1.05, 0.82);
  setDoor(e, door, FLOOR + 0.02, wide, 2.1, color(FRAME));
  fixtureBox(e, "timber", door, FLOOR + 2.24, 0.045, wide + 0.4, 0.2, 0.09, OAK);
  // Leaded pane of the door.
  fixtureBox(e, "glass", door, FLOOR + 1.45, 0.115, 0.36, 0.95, 0.02, 0x5a656a);
  for (const s of [-0.12, 0, 0.12]) fixtureBox(e, "paint", door + s, FLOOR + 1.45, 0.128, 0.015, 0.95, 0.012, 0x3b3430);
  beam("paint", e.at(0.2, 25.35, 0.12), e.at(0.2, YARD + 0.05, 0.12), 0.05, 0x4c5a5c, true);
}

function valley() {
  // Left room, one step forward: white wall and arched window door between its shutters.
  const left = side([0, 9.78], [3.6, 9.78], -1), hole = { u0: 0.78, u1: 2.42, y0: FLOOR + 0.03, y1: 24.98, arch: "round", depth: 0.16, reveal: color(WHITE), solid: true }, foot = (u) => { const [x, , z] = left.at(u, 0, 0.1); return ground(x, z) - 0.3; };
  pierceWall(left, "plaster", { low: foot, high: (u) => under(u) - 0.05, openings: [hole], shade: color(WHITE) });
  archedPane(left, hole, color(FRAME), color(GLASS));
  for (const u of [1.05, 1.6, 2.15]) fixtureBox(left, "timber", u, FLOOR + 1.06, -0.13, u === 1.6 ? 0.1 : 0.05, 2.05, 0.05, FRAME);
  fixtureBox(left, "timber", 1.6, FLOOR + 2.07, -0.13, 1.56, 0.08, 0.05, FRAME);
  openShutters(left, 0.78, 2.42, FLOOR + 0.06, FLOOR + 2.1, SHUTTER, { gap: 0.03 });
  wall([3.6, 8.42], [3.6, 9.78], 1, under, all([99, "plaster", WHITE]));

  const e = wall([3.6, 8.42], [EAST, 8.42], -1, under, [[4.35, [[BALCONY - 0.1, "plaster", WHITE], [99, "timber", SOUTH_BOARDS]]], [6.75, [[99, "plaster", WHITE]]], [99, [[99, "stone", STONE]]]], { ridge: RIDGE }), u = (x) => x - 3.6;
  openGlazing(e, u(8.15), FLOOR + 1.1, 1.25, 2.1, FRAME, true);
  openShutters(e, u(8.15) - 0.69, u(8.15) + 0.69, FLOOR + 0.05, FLOOR + 2.2, SHUTTER);
  openGlazing(e, u(5.05), FLOOR + 1.1, 1.25, 2.1, FRAME, true);
  openShutters(e, u(5.05) - 0.69, u(5.05) + 0.69, FLOOR + 0.05, FLOOR + 2.2, SHUTTER);
  // Loft balcony in the angle of the two walls.
  slab(e, 0, u(7.9), 1.28, BALCONY, 0.2);
  carvedGuard(e, 0.06, u(7.85), BALCONY, 1.2, { bays: 3 });
  carvedGuard(side([7.85, 8.46], [7.85, 9.56], 1), 0, 1.1, BALCONY, 0, { fascia: false });
  for (const x of [4.65, 6.45]) { openGlazing(e, u(x), BALCONY + 1.03, 0.85, 1.98, OAK, true); fixtureBox(e, "timber", u(x), BALCONY + 2.17, 0.045, 1.25, 0.14, 0.09, OAK); }

  const west = wall([0, 0], [0, 9.78], -1, under, [[0.5, [[99, "stone", STONE]]], [9.3, [[22.5, "stone", STONE], [99, "plaster", WHITE]]], [99, [[99, "stone", STONE]]]]);
  for (const v of [3, 6.8]) shuttered(west, v, 23.4, 1, 0.95);
}

function terrace() {
  const local = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, floor = () => FLOOR, top = () => FLOOR - 0.15;
  // Floors: grey slab before the arched door, pale paving before the living room and along the lane front to the door.
  castSlab(local, [[-0.3, 9.78], [-0.3, SOUTH], [3.6, SOUTH], [3.6, 9.78]], floor, FLOOR - 0.2, 0xc4c2bc, 2);
  castSlab(local, [[3.6, SOUTH], [OUT, SOUTH], [OUT, 8.42], [3.6, 8.42]], floor, FLOOR - 0.2, SLAB, 2);
  castSlab(local, [[OUT, 8.42], [OUT, 3.6], [EAST, 3.6], [EAST, 8.42]], floor, FLOOR - 0.2, SLAB, 2);
  // Walls that carry them, with the garage under the paved corner.
  const [s, l, w] = [SOUTH - 0.06, OUT - 0.06, -0.24];
  const lower = wall([l, 3.6], [l, s], 1, top, all([99, "plaster", ORANGE]));
  wall([w, s], [l, s], -1, top, all([99, "plaster", WHITE]));
  wall([w, 9.78], [w, s], -1, top, all([99, "plaster", WHITE]));
  wall([l, 3.6], [EAST, 3.6], -1, top, all([99, "plaster", ORANGE]));
  const [gx, , gz] = lower.at(6.55, 0, 0.8);
  setDoor(lower, 6.55, ground(gx, gz) + 0.02, 2.3, 2, color(0xc79a72));
  // Guard: along the lane, round the corner, open at the head of the garden steps.
  const eastEdge = side([OUT - 0.05, 5.2], [OUT - 0.05, SOUTH - 0.05], 1), southEdge = side([-0.25, SOUTH - 0.05], [OUT - 0.05, SOUTH - 0.05], -1), westEdge = side([-0.25, 9.95], [-0.25, SOUTH - 0.05], -1);
  carvedGuard(eastEdge, 0, eastEdge.len, FLOOR, 0, { bays: 4, boxes: [2.7, 4.5, 6.2] });
  carvedGuard(southEdge, 4.55, southEdge.len, FLOOR, 0, { bays: 4 });
  carvedGuard(southEdge, 0, 3.55, FLOOR, 0, { bays: 2 });
  carvedGuard(westEdge, 1.35, westEdge.len, FLOOR, 0, { bays: 1 });
  // Two ways down to the lawn: between the two halves of the guard and at the west end.
  const down = (from, to, width, count) => { const [a, b] = [at(...from), at(...to)]; flight({ from: [...a, FLOOR], to: [...b, ground(...b) + 0.02], width, count }, 0xc9c3b6, "plaster"); };
  down([3.8, SOUTH], [3.8, SOUTH + 1.4], 0.9, 6);
  down([-0.3, 10.6], [-2, 10.6], 1.15, 7);
  // Steps of the door down to the yard.
  for (const [k, u] of [[1, OUT], [2, OUT + 0.32]]) castSlab(local, [[u, 3.62], [u, 4.75], [u + 0.32, 4.75], [u + 0.32, 3.62]], () => FLOOR - 0.183 * k, YARD - 0.05, SLAB);
  benchAt(...at(EAST + 0.42, 2.05), -2.23, YARD);
}

/** Paved yard, its wall over the garage drive, fence on the kerb of the lane, gate between its pillars. */
function yard() {
  const local = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; };
  castSlab(local, YARD_RING, () => YARD, YARD - 0.3, SLAB);
  const edge = [[OUT + 0.05, 4.85], [13.45, 3.72], [14.12, 1.4]].map(([u, v]) => at(u, v));
  rubbleWall(edge, { width: 0.3, topAt: () => YARD - 0.02, height: 1, shade: 0xe6decf, cap: 0xd8cfbf, seed: 84 });
  fence([...edge, at(13.85, -0.35)].map(([x, z]) => [x, YARD, z]), 1, OAK);
  const kerb = [[79.45, 225.05], [80.7, 223.6], [82.6, 220.85]], level = (x, z) => ground(x, z) + 0.28;
  renderedWall(kerb, { width: 0.22, topAt: level, shade: 0xb5b0a6 });
  fence(kerb.map(([x, z]) => [x, level(x, z), z]), 0, OLD_WOOD);
  fence([[84.65, 216.5], [85.6, 214.8], [86.7, 212.6]].map(([x, z]) => [x, ground(x, z), z]), 0, OLD_WOOD);
  for (const [x, z] of [[84.45, 216.95], [82.8, 220.5]]) pillar(x, z);
  gate(segment([84.32, 217.25], [82.95, 220.2], 1));
  const p = at(11.75, 0.7), q = at(11.7, 2.9);
  for (const [[x, z], r] of [[p, 0.3], [q, 0.26]]) { beam("tiles", [x, YARD, z], [x, YARD + 0.32, z], 0.17, 0xc98a6a, true); pottedFlowers(x, YARD + 0.32, z, r); }
}

/** Fence of split boards along points [x, foot, z]: three rails, then a bay of pales, in turn from `turn`. */
function fence(points, turn, shade) {
  const wood = color(shade);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(len / 1.35)), p = (t, h) => a.map((v, k) => v + (b[k] - v) * t + (k === 1 ? h : 0));
    for (let k = 0; k <= n; k++) if (k || i === 1) beam("timber", p(k / n, -0.1), p(k / n, 0.95), 0.1, wood);
    for (let k = 0; k < n; k++) {
      const pales = (k + i + turn) % 2 === 0, [s, t] = [k / n, (k + 1) / n];
      for (const h of pales ? [0.25, 0.72] : [0.2, 0.48, 0.76]) beam("timber", p(s, h), p(t, h), 0.035, wood.clone().multiplyScalar(0.92), false, pales ? 0.08 : 0.14);
      if (pales) for (let j = 0; j < 8; j++) { const u = s + ((t - s) * (j + 0.5)) / 8; beam("timber", p(u, 0.08), p(u, 0.9 + 0.03 * ((j * 3) % 4)), 0.09, wood.clone().multiplyScalar(0.88 + 0.06 * ((j * 5) % 4)), false, 0.05); }
    }
  }
}

/** Pillar of pale stone, its cap and an eagle with raised wings. */
function pillar(x, z) {
  const y = ground(x, z), top = y + 1.4, white = 0xf2ede2, yaw = -1.14;
  rubbleWall([[x - 0.09, z + 0.19], [x + 0.09, z - 0.19]], { width: 0.42, topAt: () => top, height: 1, shade: 0xe9e0cf, cap: 0xd9d0c0, seed: 85 });
  box("plaster", x, top + 0.05, z, 0.5, 0.09, 0.5, yaw, 0xd9d0c0);
  ball("plaster", x, top + 0.17, z, 0.11, 0.09, 0.11, 0, white);
  ball("plaster", x, top + 0.34, z, 0.085, 0.17, 0.1, yaw, white);
  ball("plaster", x + 0.03, top + 0.53, z - 0.02, 0.055, 0.065, 0.06, yaw, white);
  for (const s of [-1, 1]) object(wings[s], "plaster", x + Math.cos(yaw) * 0.2 * s, top + 0.52, z - Math.sin(yaw) * 0.2 * s, 0.36, 0.56, 0.05, yaw, white);
}

/** Two carved leaves: turned posts, scalloped rails, wavy boards. */
function gate(e) {
  const y = (u) => { const [x, , z] = e.at(u, 0, 0); return ground(x, z); }, low = Math.max(y(0), y(e.len / 2), y(e.len)) + 0.07, tone = color(OAK), bays = 4, bay = e.len / bays;
  for (let k = 0; k <= bays; k++) for (const s of k === bays / 2 ? [-0.06, 0.06] : [0]) post(e, bay * k + s, low - 0.03, low + 1.18, 0, color(0x9a5638), 0.05);
  for (let k = 0; k < bays; k++) {
    const [a, b] = [bay * k + 0.05, bay * (k + 1) - 0.05], n = 8;
    piece(scallops, e, a, b, low, low + 0.2, 0, 0.035, tone);
    fixtureBox(e, "timber", (a + b) / 2, low + 0.3, 0, b - a, 0.06, 0.05, tone);
    fixtureBox(e, "timber", (a + b) / 2, low + 0.82, 0, b - a, 0.1, 0.05, tone);
    piece(scallops, e, a, b, low + 1, low + 1.16, 0, 0.035, tone);
    for (let i = 0; i < n; i++) piece(wavy, e, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, low + 0.33, low + 0.77, 0, 0.03, tone.clone().multiplyScalar(0.9 + 0.05 * ((i * 3) % 5)));
  }
}

/** Rounded wall of the lawn with its pale fence, low wall of the west lawn. */
function lawn() {
  const over = (line, lift) => (x, z) => wallTop(line, x, z) + lift, flat = (line) => line.map(([x, z]) => [x, z]);
  rubbleWall(flat(LAWN_WALL), { width: 0.46, topAt: over(LAWN_WALL, 0.12), height: 1, shade: 0xd9cebb, cap: 0xc4bba9, seed: 184 });
  rubbleWall(flat(WEST_WALL), { width: 0.35, topAt: over(WEST_WALL, 0.12), height: 1, shade: 0xb9ae9b, cap: 0xaaa090, seed: 284 });
  const line = LAWN_WALL.slice(1).map(([x, z, y]) => [x, y + 0.12, z]), wood = color(OLD_WOOD);
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.16), p = (t, h) => a.map((v, k) => v + (b[k] - v) * t + (k === 1 ? h : 0));
    for (const h of [0.25, 0.75]) beam("timber", p(0, h), p(1, h), 0.05, wood, false, 0.08);
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("timber", p(k / n, k === n ? -0.05 : 0.08), p(k / n, 0.95 + 0.04 * ((k * 3) % 3)), 0.085, wood.clone().multiplyScalar(0.84 + 0.07 * ((k * 5) % 4)), false, 0.05);
  }
}

export function addCarvedChalet() {
  entranceGable();
  lane();
  valley();
  terrace();
  yard();
  lawn();
  const [W, E, N, S] = [-2.05, 11.45, -1.45, 10.15], [x0, z0] = at(0, 0), along = [0.79, 0.613], uOf = (x, z) => ((x - x0) * along[0] + (z - z0) * along[1]) / Math.hypot(...along) ** 2;
  const height = (x, z) => roof(uOf(x, z)), sheet = (ring) => [ring.map(([u, v]) => at(u, v)), height, "zinc", SHEET];
  roofing([sheet([[RIDGE, N], [RIDGE, S], [W, S], [W, N]]), sheet([[E, N], [E, S], [RIDGE, S], [RIDGE, N]])], ([x, y, z]) => { const u = uOf(x, z), v = (z - z0) * along[0] - (x - x0) * along[1]; return [v * 0.25, u * 0.25 + y * 0.1]; }, { fascia: 0x8c6158, timber: 0x9a5c42 });
  snowStops((v, u, y) => { const [x, z] = at(u, v); return [x, y, z]; }, (u) => roof(u), RIDGE, [N + 0.3, S - 0.4], [-1.6, -0.8, 0, 3.2, 5.6, 6.4, 10.2, 11]);
  roofWindow(at, 7.95, 1.3, (u) => roof(u), 1.15, 0.95);
  roofStack(at(2, 4.7), 26.8, 28.95, 0.5, -Math.atan2(0.613, 0.79), 0xe6dccb);
}
