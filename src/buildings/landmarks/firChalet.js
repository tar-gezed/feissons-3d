// Chalet above the bend of the road: garages faced with stone, long terrace behind a grey guard whose boards are sawn with fir trees, two
// orange balconies in a wide boarded gable. Roof from the IGN LiDAR; walls and openings from eight Street View panoramas (October 2024)
// solved on it: n35vUb, ukx_m7 and Pus67R on the front, MLHZCI, XYKd5W, oqpeEL and 5w7Hdl on the road side, UlsyIO on the valley side.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { FRONT, firChaletAt, GARDEN, HOLD, YARD } from "../../world/firChalet.js";
import { ground } from "../../world/grids.js";
import { closedShutters, glazedShutters, lattice } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, fixtureBox, flowerBox, object, openGlazing, paneWindow, pottedFlowers, sawnBoard, setDoor, setWindow } from "../primitives.js";
import { roofStack, roofWindow } from "../roofFittings.js";
import { boulder, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { slab } from "./boardedValley.js";
import { pipe, scalloped } from "./heartChalet.js";
import { corrugated } from "./logShelters.js";

const WHITE = 0xe3e1db, STONES = 0xa79f92, CONCRETE = 0x9c9d99, TILES = 0x5a6065, GLASS = 0x5b666e, SHUTTER_BOX = 0x3b3632;
const BOARDS = 0xcf8353, LYING = 0xa05a3e, WOOD = 0xd48e54, FRAME = 0xbf7a4c, GREY = 0xa3a199, PANEL = 0xa86a50, GARAGE = 0xc09468;
/** Back wall, valley side, ridge; floors of the terrace and of the balconies. */
const BACK = 1.15, EAST = 11.42, RIDGE = 5.7, DECK = 39.71, FLOOR = 42.5, HIGH = 43.78, LOW = 42.42;
const WEST_RAIL = -1, EAST_RAIL = 12.95, EDGE = 11.35, BASE = DECK - 0.27;

const west = (u) => 45.092 + 0.4437 * u, east = (u) => 50.15 - 0.4437 * u, roof = (u) => Math.min(west(u), east(u)), under = (u) => roof(u) - 0.1;
const kit = houseKit(firChaletAt), point = (u, v, y) => { const [x, z] = firChaletAt(u, v); return [x, y, z]; };
const wood = (shade, k) => color(shade).multiplyScalar(0.9 + 0.05 * ((k * 7) % 5));

/** A board, 1 by 1, with a fir tree cut through it. */
let fir = null;
function firBoard() {
  if (fir) return fir;
  const board = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => new T.Vector2(...p))), half = [[0, 0.4], [0.16, 0.2], [0.08, 0.2], [0.24, 0], [0.12, 0], [0.31, -0.22], [0.07, -0.22], [0.07, -0.38]];
  board.holes.push(new T.Path([...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])].map((p) => new T.Vector2(...p))));
  return (fir = sawnBoard(board));
}

/** Guard of upright laths between posts along `e`; the bays of `firs` have sawn boards under shorter laths. */
function guard(e, a, b, floor, d, bays, shade, { firs = [], height = 0.92, foot = 0.1, lath = 0.045, pitch = 0.13, post = 0.09 } = {}) {
  const wide = (b - a) / bays, yaw = Math.atan2(e.normal[0], e.normal[1]), tone = color(shade);
  fixtureBox(e, "timber", (a + b) / 2, floor + height, d, b - a + post, 0.05, 0.12, tone.clone().multiplyScalar(1.08));
  fixtureBox(e, "timber", (a + b) / 2, floor + height - 0.1, d, b - a, 0.045, 0.045, tone);
  fixtureBox(e, "timber", (a + b) / 2, floor + foot, d, b - a, 0.06, 0.045, tone);
  for (let k = 0; k <= bays; k++) fixtureBox(e, "timber", a + wide * k, floor + height / 2 - 0.02, d, post, height, post, wood(shade, k));
  for (let k = 0; k < bays; k++) {
    const from = a + wide * k + post / 2, span = wide - post, n = Math.round(span / pitch) - 1, low = firs.includes(k) ? foot + 0.52 : foot;
    for (let i = 1; i <= n; i++) fixtureBox(e, "timber", from + (span * i) / (n + 1), floor + (low + height - 0.1) / 2, d, lath, height - 0.1 - low, 0.028, wood(shade, i + k));
    if (low === foot) continue;
    fixtureBox(e, "timber", from + span / 2, floor + low, d, span, 0.04, 0.045, tone);
    for (let i = 0; i < 5; i++) { const [x, y, z] = e.at(from + (span * (i + 0.5)) / 5, floor + foot + 0.26, d); object(firBoard(), "timber", x, y, z, span / 5 - 0.004, 0.46, 0.026, yaw, wood(PANEL, i + k)); }
  }
}

/** Window or window door in its wooden frame, `box`: housing of its rolling shutter above. */
function glazed(e, a, b, low, high, { door = false, box = null, frame = FRAME, columns = 2 } = {}) {
  const u = (a + b) / 2, y = (low + high) / 2;
  if (door) openGlazing(e, u, y, b - a - 0.14, high - low - 0.07, frame, true); else paneWindow(e, u, y, b - a - 0.14, high - low - 0.14, { columns, frame, pane: GLASS });
  if (box !== null) fixtureBox(e, "timber", u, high + 0.09, 0.06, b - a + 0.04, 0.16, 0.14, box);
}
const shut = (e, a, b, low, high, shade, options) => setWindow(e, (a + b) / 2, (low + high) / 2, b - a, high - low, 0, 0.1, [() => closedShutters(e, (a + b) / 2, (low + high) / 2, b - a, high - low, shade, options), null]);

/** Garage door of narrow upright boards. */
function garage(e, a, b, low, high) {
  setWindow(e, (a + b) / 2, (low + high) / 2, b - a, high - low, 0, 0.1, [() => {
    const n = Math.round((b - a) / 0.13), w = (b - a) / n;
    fixtureBox(e, "timber", (a + b) / 2, (low + high) / 2, 0.02, b - a, high - low, 0.03, color(GARAGE).multiplyScalar(0.55));
    for (let k = 0; k < n; k++) fixtureBox(e, "timber", a + w * (k + 0.5), (low + high) / 2, 0.045, w - 0.014, high - low - 0.03, 0.025, wood(GARAGE, k));
  }, null]);
  fixtureBox(e, "timber", (a + b) / 2, high + 0.07, 0.03, b - a + 0.2, 0.15, 0.08, FRAME);
}

function walls() {
  const outer = [[BASE, "masonry", STONES], [HIGH, "plaster", WHITE], [99, "timber", BOARDS]], side = (low) => [[low, "plaster", WHITE], [99, "timber", BOARDS]], v = (s) => s - BACK;
  // Front: boards down to the balconies in the middle, lying ones behind these.
  const f = kit.wall([0, FRONT], [EAST, FRONT], -1, under, [[1.42, outer], [9.98, [[BASE, "masonry", STONES], [LOW, "plaster", WHITE], [44.95, "timber", LYING, true], [99, "timber", BOARDS]]], [99, outer]], { foot: YARD - 0.2, ridge: RIDGE });
  fixtureBox(f, "timber", 5.7, 45, 0.05, 8.95, 0.13, 0.1, WOOD);
  for (const u of [1.45, 9.95]) fixtureBox(f, "timber", u, (LOW + 44.94) / 2, 0.035, 0.16, 44.94 - LOW, 0.07, WOOD);
  for (const [a, b] of [[4.4, 5.28], [6.12, 7]]) {
    glazed(f, a, b, 45.92, 46.6);
    for (const [u, y, w, h] of [[(a + b) / 2, 46.65, b - a + 0.2, 0.1], [(a + b) / 2, 45.87, b - a + 0.2, 0.1], [a - 0.05, 46.26, 0.1, 0.68], [b + 0.05, 46.26, 0.1, 0.68]]) fixtureBox(f, "timber", u, y, 0.03, w, h, 0.06, WOOD);
  }
  for (const [a, b] of [[2.62, 3.82], [7.6, 8.8]]) {
    glazed(f, a, b, FLOOR + 0.04, 44.52, { door: true });
    glazedShutters(f, (a + b) / 2, (FLOOR + 0.04 + 44.52) / 2, b - a - 0.14, 44.52 - FLOOR - 0.1, WOOD);
  }
  for (const [a, b] of [[2.42, 3.78], [7.62, 9.02]]) glazed(f, a, b, DECK + 0.03, 41.92, { door: true, box: FRAME });
  garage(f, 0.8, 3.3, YARD, 39.17);
  garage(f, 8.3, 10.8, YARD, 39.17);
  for (const [a, b] of [[4.58, 5.52], [6.05, 6.99]]) {
    glazed(f, a, b, YARD + 0.02, 39.2, { door: true });
    fixtureBox(f, "timber", (a + b) / 2, YARD + 0.5, 0.075, b - a - 0.2, 0.92, 0.05, FRAME);
  }

  const w = kit.wall([0, BACK], [0, FRONT], -1, under, [[v(2.45), side(HIGH)], [v(HOLD), side(LOW)], [v(8.95), [[BASE, "masonry", STONES], ...side(LOW)]], [99, outer]], { foot: (_u, s) => (s > HOLD - 0.05 ? 37.2 : GARDEN - 0.3) });
  const e = kit.wall([EAST, BACK], [EAST, FRONT], 1, under, [[v(2.45), side(HIGH)], [v(HOLD), side(LOW)], [v(8.95), [[BASE, "masonry", STONES], ...side(LOW)]], [99, outer]], { foot: (_u, s) => (s > HOLD - 0.05 ? 37.2 : GARDEN - 0.3) });
  for (const [k, x] of [w, e].entries()) {
    const large = k ? [4.65, 5.75] : [4.9, 6.1];
    glazed(x, v(2.85), v(3.45), 43.62, 44.42, { columns: 1 });
    glazed(x, v(large[0]), v(large[1]), 43.45, 44.42);
    glazedShutters(x, v((large[0] + large[1]) / 2), 43.935, large[1] - large[0] - 0.14, 0.83, WOOD);
    glazed(x, v(5.35), v(7.35), GARDEN + 0.1, 42, { door: true, box: SHUTTER_BOX, frame: 0x7a5240 });
  }
  // Awning rolled up on the road side, shutters of the small window, cellar window under the terrace.
  fixtureBox(w, "paint", v(6.1), 42.6, 0.1, 4.8, 0.15, 0.17, SHUTTER_BOX);
  shut(w, v(2.05), v(2.9), 40.85, 41.85, 0xa98a5c, { panels: false });
  glazed(e, v(2.55), v(3.45), 40.85, 41.85);
  shut(w, v(8.9), v(9.4), 38.35, 39.33, 0x8a5a44, { leaves: 1 });

  const n = kit.wall([0, BACK], [EAST, BACK], 1, under, all([LOW, "plaster", WHITE], [99, "timber", BOARDS]), { foot: GARDEN - 0.3, ridge: RIDGE });
  setDoor(n, 2.8, GARDEN + 0.05, 0.92, 2.05, FRAME);
  fixtureBox(n, "plaster", 2.8, GARDEN - 0.04, 0.45, 1.3, 0.16, 0.9, CONCRETE);
  for (const [a, b, low, high] of [[8.6, 9.7, 40.75, 41.85], [2.2, 3.3, 43.3, 44.4], [8.1, 9.2, 43.3, 44.4]]) { glazed(n, a, b, low, high); glazedShutters(n, (a + b) / 2, (low + high) / 2, b - a - 0.14, high - low - 0.14, WOOD); }
  return { f };
}

/** Terrace round the front, its guard, the gardens it opens on. */
function terrace({ f }) {
  const at = (u, v, y) => point(u, v, y), ring = [[WEST_RAIL - 0.08, HOLD - 0.1], [0, HOLD - 0.1], [0, FRONT], [EAST, FRONT], [EAST, HOLD - 0.1], [EAST_RAIL + 0.08, HOLD - 0.1], [EAST_RAIL + 0.08, EDGE + 0.08], [WEST_RAIL - 0.08, EDGE + 0.08]];
  // Three slabs meet on the lines of the side walls: only their outer edges are drawn.
  const slabs = [[ring[7], ring[6], [EAST_RAIL + 0.08, FRONT], [WEST_RAIL - 0.08, FRONT]], [[WEST_RAIL - 0.08, FRONT], ring[2], ring[1], ring[0]], [ring[3], [EAST_RAIL + 0.08, FRONT], ring[5], ring[4]]];
  for (const outline of slabs) {
    castSlab(at, outline, () => DECK, DECK - 0.27, CONCRETE);
    castSlab(at, outline.slice().reverse(), () => BASE, BASE, CONCRETE, 0);
  }
  const front = kit.side([WEST_RAIL, EDGE], [EAST_RAIL, EDGE], -1), w = kit.side([WEST_RAIL, HOLD - 0.05], [WEST_RAIL, EDGE], -1), e = kit.side([EAST_RAIL, HOLD - 0.05], [EAST_RAIL, EDGE], 1);
  guard(front, 0, front.len, DECK, 0, 10, GREY, { firs: [0, 1, 4, 5, 9] });
  guard(w, 0, w.len - 0.1, DECK, 0, 3, GREY);
  guard(e, 0, e.len - 0.1, DECK, 0, 3, GREY);
  for (const [u, seed] of [[8.2, 1], [10.35, 4], [12.7, 7]]) flowerBox(front, u, DECK + 1, 0.06, 0.72, [0xd8455a, 0xe8848c], { box: 0x9a5a44, seed });
  // Gardens: dry stone walls that hold them, fence of laths under a band of lattice.
  for (const [a, b, seed] of [[-3.25, 0, 740], [EAST, 15.5, 745]]) {
    rubbleWall([firChaletAt(a, HOLD), firChaletAt(b, HOLD)], { height: 1.2, width: 0.42, shade: 0xa8a296, cap: 0xa39e92, seed, topAt: () => GARDEN - 0.03 });
    const [from, to] = a < 0 ? [-2.95, WEST_RAIL - 0.12] : [EAST_RAIL + 0.12, 15.1], g = kit.side([from, HOLD], [to, HOLD], -1);
    guard(g, 0, g.len, GARDEN + 0.02, 0, 1, 0x8d867c, { height: 0.72, foot: 0.09, lath: 0.075, pitch: 0.125, post: 0.08 });
    lattice(g, 0.03, g.len - 0.03, GARDEN + 0.77, GARDEN + 0.95, 0, 0x8d867c, 0.14);
  }
  // Tall cupboard of old boards between the window doors.
  const [a, b, d] = [5.3, 6.12, 0.36];
  for (let k = 0; k < 6; k++) fixtureBox(f, "timber", mix(a, b, (k + 0.5) / 6), DECK + 0.98, d, (b - a) / 6 - 0.008, 1.9, 0.03, wood(0xa56a4e, k));
  for (const u of [a + 0.015, b - 0.015]) fixtureBox(f, "timber", u, DECK + 0.98, d / 2, 0.03, 1.9, d - 0.03, wood(0x9a6249, 2));
  fixtureBox(f, "timber", (a + b) / 2, DECK + 1.96, d / 2 + 0.04, b - a + 0.16, 0.05, d + 0.16, 0x8f5f48);
}

function balconies({ f }) {
  for (const [a, b] of [[1.75, 4.75], [6.82, 9.83]]) {
    const depth = 0.85, laths = { height: 0.94, foot: 0.12, lath: 0.085, pitch: 0.18, post: 0.1 };
    slab(f, a, b, depth, FLOOR, 0.17);
    guard(f, a + 0.06, b - 0.06, FLOOR, depth, 2, WOOD, laths);
    scalloped((s) => f.at(mix(a - 0.02, b + 0.02, s), FLOOR + 0.08, depth + 0.035), WOOD);
    for (const u of [a + 0.06, b - 0.06]) {
      const e = kit.side([u, FRONT], [u, FRONT + depth], 1);
      guard(e, 0.05, depth - 0.1, FLOOR, 0, 1, WOOD, laths);
      const out = u < (a + b) / 2 ? a - 0.02 : b + 0.02;
      scalloped((s) => point(out, FRONT + depth * s, FLOOR + 0.08), WOOD);
    }
  }
  // Screen of lying boards with a rounded head at the road end of the second balcony.
  const e = kit.side([6.8, FRONT], [6.8, FRONT + 0.85], 1), n = 13;
  for (let k = 0; k < n; k++) {
    const y = 0.95 + (0.95 * (k + 0.5)) / n, reach = 0.8 * Math.sqrt(1 - Math.max(0, (y - 1.35) / 0.58) ** 2);
    fixtureBox(e, "timber", reach / 2, FLOOR + y, 0, reach, 0.95 / n - 0.006, 0.03, wood(WOOD, k));
  }
}

function roofs() {
  const plan = (...points) => points.map((p) => firChaletAt(...p)), along = (x, z) => 0.81915 * (x - 134.317) + 0.57358 * (z - 122.842), on = (g) => (x, z) => g(along(x, z));
  const down = ([x, , z]) => [(0.81915 * (z - 122.842) - 0.57358 * (x - 134.317)) / 1.6, along(x, z) / 1.6], [W, E, N, S] = [-1.02, 12.68, 0.05, 11.52];
  roofing([[plan([W, N], [RIDGE, N], [RIDGE, S], [W, S]), on(west), "tiles", TILES], [plan([RIDGE, N], [E, N], [E, S], [RIDGE, S]), on(east), "tiles", TILES]], down, { fascia: 0xc98f62, timber: 0xc28a62 });
  roofStack(firChaletAt(RIDGE + 0.1, 7.5), 46.9, 48.75, 0.72, -0.6109, 0xb9b2a4);
  for (const u of [4.45, 7.1]) roofWindow(firChaletAt, u, 5.35, (a) => roof(a), 0.9, 1.05);
  // Purlins and their braces under both verges.
  for (const u of [0.35, 2.15, 3.95, RIDGE, 7.45, 9.25, 11.05]) {
    const y = roof(u) - 0.32;
    beam("timber", point(u, FRONT - 0.1, y), point(u, S - 0.12, y), 0.17, 0xb98260, false, 0.24);
    beam("timber", point(u, FRONT + 0.02, y - 0.62), point(u, FRONT + 0.62, y - 0.12), 0.11, 0xa8714f, false, 0.13);
    beam("timber", point(u, BACK + 0.1, y), point(u, N + 0.12, y), 0.17, 0x9a6a50, false, 0.24);
  }
  pipe(point(-1.1, 0.35, 44.35), point(-0.95, 0.5, 44.2), point(-0.1, BACK + 0.1, 43.6), point(-0.1, BACK + 0.1, GARDEN));
  pipe(point(12.76, 0.35, 44.35), point(12.6, 0.5, 44.2), point(EAST + 0.1, BACK + 0.1, 43.6), point(EAST + 0.1, BACK + 0.1, GARDEN));
}

/** Tool shed and wood store behind the house, letter box and fence of the drive, kerb of the lawn. */
function surroundings() {
  // Shed of pale boards, its roof rising towards the house.
  const top = (u) => 41.05 + 0.4 * (u + 1.4), [a, b, n, s] = [-1.35, 0.05, -1.6, -0.3];
  kit.wall([a, s], [b, s], -1, top, all([99, "timber", 0xa7a39a]), { foot: GARDEN - 0.3 });
  kit.wall([a, n], [b, n], 1, top, all([99, "timber", 0xa7a39a]), { foot: GARDEN - 0.3 });
  kit.wall([a, n], [a, s], -1, top, all([99, "timber", 0xd2c9b4]), { foot: GARDEN - 0.3 });
  const e = kit.wall([b, n], [b, s], 1, top, all([99, "timber", 0xd2c9b4]), { foot: GARDEN - 0.3 });
  setDoor(e, e.len / 2, GARDEN + 0.02, 0.75, 1.45, 0xb5ab95);
  corrugated([point(a - 0.12, n - 0.12, top(a - 0.12)), point(a - 0.12, s + 0.12, top(a - 0.12)), point(b + 0.12, s + 0.12, top(b + 0.12)), point(b + 0.12, n - 0.12, top(b + 0.12))], 0x8f9698, { lying: true, rust: 0.15, seed: 4 });
  // Wood store: two rows of logs under low sheets.
  const cover = (u) => 41.25 - 0.08 * (u - 4.6), floor = (u, v) => ground(...firChaletAt(u, v));
  for (const v of [-5.1, -2.9, -0.75]) for (const u of [4.7, 7.1]) beam("timber", point(u, v, floor(u, v) - 0.1), point(u, v, cover(u) - 0.08), 0.1, 0x9a8570);
  for (const u of [4.7, 7.1]) beam("timber", point(u, -5.2, cover(u) - 0.06), point(u, -0.6, cover(u) - 0.06), 0.09, 0x9a8570, false, 0.12);
  corrugated([point(4.5, -5.35, cover(4.5)), point(4.5, -0.5, cover(4.5)), point(5.95, -0.5, cover(5.95)), point(5.95, -5.35, cover(5.95))], 0xc3cbcc, { lying: true, rust: 0, seed: 6 });
  corrugated([point(5.9, -5.35, cover(5.9) - 0.03), point(5.9, -0.5, cover(5.9) - 0.03), point(7.3, -0.5, cover(7.3)), point(7.3, -5.35, cover(7.3))], 0x7f9a82, { lying: true, rust: 0, seed: 7 });
  const pile = kit.side([5.4, -5], [5.4, -0.85], -1);
  logPile(pile, 0, pile.len, (u) => floor(5.2, -5 + u) - 0.05, (u) => cover(5.4) - 0.22 - 0.1 * Math.abs(Math.sin(u * 2.1)), 0.35, 74, 0xb39a7c, 0.5);

  // Boulders at the corners of the front.
  for (const [k, [u, v, r]] of [[-0.35, 10.45, 0.34], [-0.95, 10.2, 0.3], [-0.6, 10.95, 0.22], [-1.45, 9.95, 0.2], [11.85, 10.4, 0.34], [12.5, 10.15, 0.27], [12.1, 10.95, 0.21]].entries()) { const [x, z] = firChaletAt(u, v); boulder(x, ground(x, z) + r * 0.25, z, r * 1.25, r * 0.62, r, k * 1.3, 0xb0a596); }
  for (const [u, seed] of [[5.78, 3], [9.55, 8]]) {
    const [x, , z] = point(u, FRONT + 0.45, 0), e = kit.side([u - 0.27, FRONT + 0.45], [u + 0.27, FRONT + 0.45], -1);
    fixtureBox(e, "timber", 0.27, YARD + 0.17, 0, 0.54, 0.34, 0.4, 0xb0704e);
    pottedFlowers(x, YARD + 0.33, z, 0.13, [0xd8a23a, 0xc84a4a], { kind: seed === 3 ? "dahlia" : "oleander", seed });
  }

  // Kerb of white concrete between the drive and the lawn.
  const line = [[126.75, 132.45], [124.55, 135.35], [122.3, 137.85], [121.45, 138.3], [120.7, 138.45], [116.1, 138.35], [113.3, 137.65]];
  rubbleWall(line, { height: 0.3, width: 0.2, material: "plaster", shade: 0xd6d3ca, flat: 0xdedbd2, seed: 751, topAt: (x, z) => ground(x, z) + 0.22 });
}

/** Fence of thick boards at the entrance of the drive, letter box in the shape of a chalet at its end. */
function entrance() {
  const posts = [[114.36, 143.85], [115.82, 142.5], [117.06, 142.85], [118.11, 142.93], [119.2, 142.85]], foot = posts.map((p) => ground(...p)), p = (k, h) => [posts[k][0], foot[k] + h, posts[k][1]];
  for (let k = 0; k < posts.length; k++) beam("timber", p(k, -0.15), p(k, 0.92), 0.1, 0x8c7763);
  for (let k = 1; k < posts.length; k++) for (const h of [0.1, 0.42, 0.76]) beam("timber", p(k - 1, h), p(k, h), 0.04, wood(0xb3a894, k + h * 10), false, 0.13);
  beam("timber", p(0, 0.12), p(1, 0.74), 0.035, 0x9d907d, false, 0.11);
  const [x, z] = [119.72, 142.72], y = ground(x, z), a = 0.61, at = (u, v, h) => [x + Math.cos(a) * u - Math.sin(a) * v, y + h, z + Math.sin(a) * u + Math.cos(a) * v];
  const box = houseKit((u, v) => { const q = at(u, v, 0); return [q[0], q[2]]; }), [w, d] = [0.27, 0.21], head = (u) => y + 1.43 - 0.62 * Math.abs(u);
  for (const u of [-0.21, 0.21]) for (const v of [-0.15, 0.15]) beam("timber", at(u, v, -0.15), at(u, v, 0.86), 0.06, 0xa9714f);
  for (const v of [-d, d]) box.wall([-w, v], [w, v], v < 0 ? 1 : -1, head, all([99, "timber", 0xc07f58]), { foot: y + 0.84, ridge: 0 });
  for (const u of [-w, w]) box.wall([u, -d], [u, d], u < 0 ? -1 : 1, head, all([99, "timber", 0xc07f58]), { foot: y + 0.84 });
  castSlab((u, v, h) => at(u, v, h - y), [[-w - 0.04, -d - 0.04], [w + 0.04, -d - 0.04], [w + 0.04, d + 0.04], [-w - 0.04, d + 0.04]], () => y + 0.86, y + 0.82, 0x9c6a4c);
  for (const s of [-1, 1]) { const q = (u, v) => at(u * s, v, head(u) - y + 0.03); corrugated([q(0.37, -0.31), q(0.37, 0.31), q(0, 0.31), q(0, -0.31)], 0x7a3f3c, { rust: 0, seed: 3 }); }
}

export function addFirChalet() {
  const drawn = walls();
  terrace(drawn);
  balconies(drawn);
  roofs();
  surroundings();
  entrance();
}
