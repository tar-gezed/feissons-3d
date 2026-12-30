// Chalet above the bend of the road: garages faced with stone, long terrace behind a grey guard whose boards are sawn with fir trees, two
// orange balconies in a wide boarded gable. Roof from the IGN LiDAR; front and back walls from two photographs of December 2026 solved on it (a few
// centimetres), sides from the Street View panoramas MLHZCI, XYKd5W, oqpeEL, 5w7Hdl (road) and UlsyIO (valley), October 2024.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { FRONT, firChaletAt, GARDEN, HOLD, YARD } from "../../world/firChalet.js";
import { ground } from "../../world/grids.js";
import { closedShutters, glazedShutters, lattice } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, fixtureBox, flowerBox, object, openGlazing, paneWindow, plank, pottedFlowers, sawnBoard, setDoor, setWindow } from "../primitives.js";
import { roofWindow, snowStops } from "../roofFittings.js";
import { boulder, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { boarded, hole } from "./bendFarm.js";
import { slab } from "./boardedValley.js";
import { reshape } from "./heartChalet.js";
import { corrugated } from "./logShelters.js";

const WHITE = 0xebddc9, STONES = 0xbfae8c, CONCRETE = 0xbdb8ac, TILES = 0x5e5d50, VERGE = 0x706e62, BACKING = 0x3a2a20, GLASS = 0x5b666e, SHUTTER_BOX = 0x3b3632;
const BOARDS = color(0xcd8c42).multiplyScalar(1.42), LYING = color(0xb87238).multiplyScalar(1.3), OLD = color(0x8a6844).multiplyScalar(1.75), WOOD = color(0xc98b4e).multiplyScalar(1.2), FRAME = color(0xc08046).multiplyScalar(1.15);
const GREY = 0x9f9684, PANEL = 0xa8683e, GARAGE = 0xcb9b62;
/** Back wall, valley side, ridge; floors of the terrace and of the balconies. */
const BACK = 1.15, EAST = 11.42, RIDGE = 5.7, DECK = 39.71, FLOOR = 42.5, HIGH = 43.76, LOW = 42.3, LINTEL = 44.63;
const WEST_RAIL = -1, EAST_RAIL = 12.95, EDGE = 11.35, BASE = DECK - 0.27;

const west = (u) => 45.092 + 0.4437 * u, east = (u) => 50.15 - 0.4437 * u, roof = (u) => Math.min(west(u), east(u)), under = (u) => roof(u) - 0.1;
const kit = houseKit(firChaletAt), point = (u, v, y) => { const [x, z] = firChaletAt(u, v); return [x, y, z]; };
const wood = (shade, k) => color(shade).multiplyScalar(0.9 + 0.05 * ((k * 7) % 5));

/** Two boards, 1 by 1, each with half a fir tree sawn in its edge: side by side they show the tree. */
const FIRS = [1, -1].map((side) => {
  const tree = [[0.5, 0.36], [0.4, 0.22], [0.45, 0.22], [0.33, 0.06], [0.41, 0.06], [0.26, -0.1], [0.38, -0.1], [0.2, -0.27], [0.45, -0.27], [0.45, -0.4], [0.5, -0.4]], ring = [[-0.5, -0.5], [0.5, -0.5], ...tree.reverse(), [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => new T.Vector2(x * side, y));
  return sawnBoard(new T.Shape(side < 0 ? ring.reverse() : ring));
});

/** Guard of upright laths between posts along `e`; the bays of `firs` have sawn boards under shorter laths. */
function guard(e, a, b, floor, d, bays, shade, { firs = [], height = 0.92, foot = 0.1, lath = 0.045, pitch = 0.13, post = 0.09 } = {}) {
  const wide = (b - a) / bays, yaw = Math.atan2(e.normal[0], e.normal[1]), tone = color(shade), first = e.along[0] * Math.cos(yaw) - e.along[1] * Math.sin(yaw) > 0 ? 0 : 1;
  fixtureBox(e, "timber", (a + b) / 2, floor + height, d, b - a + post, 0.05, 0.12, tone.clone().multiplyScalar(1.08));
  fixtureBox(e, "timber", (a + b) / 2, floor + height - 0.1, d, b - a, 0.045, 0.045, tone);
  fixtureBox(e, "timber", (a + b) / 2, floor + foot, d, b - a, 0.06, 0.045, tone);
  for (let k = 0; k <= bays; k++) fixtureBox(e, "timber", a + wide * k, floor + height / 2 - 0.02, d, post, height, post, wood(shade, k));
  for (let k = 0; k < bays; k++) {
    const from = a + wide * k + post / 2, span = wide - post, n = Math.round(span / pitch) - 1, low = firs.includes(k) ? foot + 0.52 : foot;
    for (let i = 1; i <= n; i++) fixtureBox(e, "timber", from + (span * i) / (n + 1), floor + (low + height - 0.1) / 2, d, lath, height - 0.1 - low, 0.028, wood(shade, i + k));
    if (low === foot) continue;
    fixtureBox(e, "timber", from + span / 2, floor + low, d, span, 0.04, 0.045, tone);
    for (let i = 0; i < 6; i++) { const [x, y, z] = e.at(from + (span * (i + 0.5)) / 6, floor + foot + 0.26, d); object(FIRS[(i + first) % 2], "timber", x, y, z, span / 6 - 0.004, 0.46, 0.026, yaw, wood(PANEL, i + k)); }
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
    const n = Math.round((b - a) / 0.15), w = (b - a) / n;
    fixtureBox(e, "timber", (a + b) / 2, (low + high) / 2, 0.02, b - a, high - low, 0.03, color(GARAGE).multiplyScalar(0.55));
    for (let k = 0; k < n; k++) fixtureBox(e, "timber", a + w * (k + 0.5), (low + high) / 2, 0.045, w - 0.014, high - low - 0.03, 0.025, wood(GARAGE, k));
  }, null]);
  fixtureBox(e, "timber", (a + b) / 2, high + 0.08, 0.03, b - a + 0.44, 0.16, 0.08, FRAME);
  for (const u of [a + 0.03, b - 0.03]) fixtureBox(e, "timber", u, (low + high) / 2, 0.01, 0.06, high - low, 0.08, FRAME);
}

/** Boards of a gable round a frame `from`-`to` of lying ones: they end at `ends` beside it, on the beam at `head` over it. */
function gable(e, v, [from, to], ends, head, windows, seed) {
  const high = (u) => under(u) - 0.02, look = { width: 0.17, spread: 0.15 };
  boarded(e, 0.01, from, () => ends[0], high, BOARDS, { ...look, seed });
  boarded(e, from, to, () => head, high, BOARDS, { ...look, seed: seed + 3 }, windows.map(([a, b, y0, y1]) => hole((a + b) / 2, (y0 + y1) / 2, b - a, y1 - y0)));
  boarded(e, to, e.len - 0.01, () => ends[1], high, BOARDS, { ...look, seed: seed + 9 });
  for (const [a, b, y0, y1] of windows) {
    openGlazing(e, (a + b) / 2, (y0 + y1) / 2, b - a, y1 - y0, FRAME, true);
    for (const s of [-1, 1]) {
      fixtureBox(e, "timber", (a + b) / 2 + (s * (b - a + 0.19)) / 2, (y0 + y1) / 2, 0.115, 0.1, y1 - y0 + 0.28, 0.03, WOOD);
      fixtureBox(e, "timber", (a + b) / 2, (y0 + y1) / 2 + (s * (y1 - y0 + 0.19)) / 2, 0.115, b - a + 0.09, 0.1, s < 0 ? 0.07 : 0.03, WOOD);
    }
  }
  beam("timber", e.at(from - 0.25, head - 0.02, 0.07), e.at(to + 0.2, head - 0.02, 0.07), 0.12, wood(WOOD, 1), false, 0.17);
}

function walls() {
  const outer = [[BASE, "masonry", STONES], [HIGH, "plaster", WHITE], [99, "timber", BOARDS]], side = (low) => [[low, "plaster", WHITE], [99, "timber", BOARDS]], v = (s) => s - BACK;
  // Front: boards down to the balconies in the middle, lying ones behind these.
  const edge = [[BASE, "masonry", STONES], [HIGH, "plaster", WHITE], [99, "paint", BACKING]];
  const f = kit.wall([0, FRONT], [EAST, FRONT], -1, under, [[1.4, edge], [10.1, [[BASE, "masonry", STONES], [LOW, "plaster", WHITE], [LINTEL, "timber", LYING, true], [99, "paint", BACKING]]], [99, edge]], { foot: YARD - 0.2, ridge: RIDGE });
  gable(f, FRONT, [1.4, 10.1], [HIGH - 0.02, HIGH - 0.02], LINTEL, [[4.4, 5.28, 45.94, 46.6], [6.2, 7.08, 45.92, 46.58]], 3);
  for (const u of [1.49, 10.02]) fixtureBox(f, "timber", u, (LOW + LINTEL - 0.1) / 2, 0.05, 0.16, LINTEL - 0.1 - LOW, 0.1, wood(WOOD, 4));
  shut(f, 2.57, 3.87, FLOOR + 0.04, 44.46, WOOD);
  glazed(f, 7.66, 8.86, FLOOR + 0.04, 44.46, { door: true });
  glazedShutters(f, 8.26, (FLOOR + 0.04 + 44.46) / 2, 1.06, 44.46 - FLOOR - 0.1, WOOD);
  for (const [a, b] of [[2.42, 3.84], [7.66, 9.08]]) glazed(f, a, b, DECK + 0.03, 41.86, { door: true, box: FRAME });
  // Rolling shutter of the second one, half down.
  for (let k = 0; k < 20; k++) fixtureBox(f, "paint", 8.37, 41.83 - 0.05 * k, -0.03, 1.36, 0.044, 0.03, wood(0x9a6a42, k));
  garage(f, 0.75, 3.25, YARD, 39.12);
  garage(f, 8.32, 10.82, YARD, 39.12);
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

  // Back: the same frame, its lying boards gone dark, two small windows in them and two under them, each with its only shutter.
  const [from, to, sill, head, step] = [1.33, 10.14, 42.22, 44.88, 43.58], wing = [[step, "plaster", WHITE], [99, "paint", BACKING]];
  const n = kit.wall([0, BACK], [EAST, BACK], 1, under, [[from, wing], [to, [[sill, "plaster", WHITE], [head, "timber", OLD, true], [99, "paint", BACKING]]], [99, wing]], { foot: GARDEN - 0.3, ridge: RIDGE });
  gable(n, BACK, [from, to], [step - 0.02, step - 0.02], head, [[4.67, 5.13, 45.78, 46.38], [6.38, 6.84, 45.78, 46.38]], 41);
  for (const u of [from + 0.15, 5.73, to - 0.15]) fixtureBox(n, "timber", u, (sill + head - 0.1) / 2, 0.05, u > 5 && u < 6 ? 0.17 : 0.3, head - 0.1 - sill, 0.1, wood(OLD, Math.round(u)));
  beam("timber", n.at(from, sill - 0.02, 0.05), n.at(to, sill - 0.02, 0.05), 0.1, wood(OLD, 2), false, 0.05);
  for (const m of [4.55, 6.9]) {
    paneWindow(n, m, 43.99, 0.36, 0.56, { columns: 1, frame: FRAME, pane: GLASS });
    for (const s of [-1, 1]) { fixtureBox(n, "timber", m + s * 0.26, 43.99, 0.05, 0.1, 0.82, 0.06, wood(OLD, 3)); fixtureBox(n, "timber", m, 43.99 + s * 0.37, 0.05, 0.42, 0.1, s < 0 ? 0.13 : 0.06, wood(s < 0 ? WOOD : OLD, 3)); }
  }
  for (const [m, s] of [[4.1, -1], [7.35, 1]]) {
    paneWindow(n, m, 41.3, 0.38, 0.52, { columns: 1, frame: FRAME, pane: GLASS });
    const leaf = m + s * 0.44;
    for (let k = 0; k < 3; k++) fixtureBox(n, "timber", leaf + ((k - 1) * 0.4) / 3, 41.3, 0.04, 0.4 / 3 - 0.004, 0.58, 0.025, wood(FRAME, k * 2));
    for (const y of [41.1, 41.5]) fixtureBox(n, "timber", leaf, y, 0.06, 0.38, 0.07, 0.02, wood(FRAME, 4));
  }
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
  guard(front, 0, front.len, DECK, 0, 10, GREY, { firs: [0, 1, 4, 5, 8, 9] });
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
  // Open shelter of old boards against the wall, under its little shingled roof.
  const [a, b, d, top] = [5.28, 6.02, 0.36, 41.56];
  for (let k = 0; k < 5; k++) fixtureBox(f, "timber", mix(a, b, (k + 0.5) / 5), (DECK + top) / 2, 0.04, (b - a) / 5 - 0.012, top - DECK, 0.025, wood(0x8d6442, k));
  for (const u of [a, b]) { fixtureBox(f, "timber", u, (DECK + top) / 2, d / 2 + 0.02, 0.03, top - DECK, d, wood(0x96603c, 2)); beam("timber", f.at(u, top - 0.28, d + 0.03), f.at(u, top - 0.03, d + 0.16), 0.04, 0x96603c, false, 0.05); }
  fixtureBox(f, "timber", (a + b) / 2, DECK + 0.98, d / 2 + 0.02, b - a - 0.03, 0.03, d - 0.02, wood(WOOD, 3));
  const deck = (u, t, lift) => f.at(u, mix(top + 0.27, top - 0.02, t) + lift, mix(0.02, d + 0.2, t));
  for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) { const u = mix(a - 0.1, b + 0.1, (k + 0.5) / 7); beam("timber", deck(u, row / 3, 0.03 - row * 0.004), deck(u, (row + 1.15) / 3, 0.045 - row * 0.004), (b - a + 0.2) / 7 - 0.008, wood(0x8a7a66, k + row * 3), false, 0.012); }
  for (const u of [a - 0.1, b + 0.1]) beam("timber", deck(u, 0, 0), deck(u, 1, 0), 0.03, 0x9a6a42, false, 0.05);
}

function balconies({ f }) {
  for (const [a, b] of [[1.75, 4.75], [6.82, 9.83]]) {
    const depth = 0.85, laths = { height: 0.94, foot: 0.12, lath: 0.085, pitch: 0.18, post: 0.1 };
    slab(f, a, b, depth, FLOOR, 0.17);
    guard(f, a + 0.06, b - 0.06, FLOOR, depth, 2, WOOD, laths);
    wavyBoard((u) => f.at(u, FLOOR, depth + 0.035), a - 0.02, b + 0.02, 0.2, 0.07);
    for (const u of [a + 0.06, b - 0.06]) {
      const e = kit.side([u, FRONT], [u, FRONT + depth], 1);
      guard(e, 0.05, depth - 0.1, FLOOR, 0, 1, WOOD, laths);
      const out = u < (a + b) / 2 ? a - 0.02 : b + 0.02;
      wavyBoard((v) => point(out, FRONT + v, FLOOR), 0, depth, 0.2, 0.07);
    }
  }
  // Screen of lying boards with a rounded head at the road end of the second balcony.
  const e = kit.side([6.8, FRONT], [6.8, FRONT + 0.85], 1), n = 13;
  for (let k = 0; k < n; k++) {
    const y = 0.95 + (0.95 * (k + 0.5)) / n, reach = 0.8 * Math.sqrt(1 - Math.max(0, (y - 1.35) / 0.58) ** 2);
    fixtureBox(e, "timber", reach / 2, FLOOR + y, 0, reach, 0.95 / n - 0.006, 0.03, wood(WOOD, k));
  }
}

/** Board from `a` to `b` under the tiles of a verge or round a balcony, `high`, its middle `drop` under `at`: straight above, long waves below. */
function wavyBoard(at, a, b, high = 0.11, drop = 0.125) {
  const n = Math.round(Math.abs(b - a) / 0.62), shape = new T.Shape([[-0.5, 0.5], [-0.5, -0.32], [-0.36, -0.5], [-0.12, -0.44], [0.1, -0.2], [0.3, -0.14], [0.5, -0.32], [0.5, 0.5]].map((p) => new T.Vector2(...p))), wave = sawnBoard(shape);
  for (let k = 0; k < n; k++) {
    const [p, q] = [at(mix(a, b, k / n)), at(mix(a, b, (k + 1) / n))], run = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = -Math.atan2(q[2] - p[2], q[0] - p[0]), x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2;
    reshape(() => object(wave, "timber", x, (p[1] + q[1]) / 2 - drop, z, run, high, 0.024, yaw, wood(WOOD, k)), ({ p: at }, i) => { at[3 * i + 1] += ((q[1] - p[1]) / run) * ((at[3 * i] - x) * Math.cos(yaw) - (at[3 * i + 2] - z) * Math.sin(yaw)); });
  }
}

function roofs() {
  const plan = (...points) => points.map((p) => firChaletAt(...p)), along = (x, z) => 0.81915 * (x - 134.317) + 0.57358 * (z - 122.842), on = (g) => (x, z) => g(along(x, z));
  const down = ([x, , z]) => [(0.81915 * (z - 122.842) - 0.57358 * (x - 134.317)) / 1.6, along(x, z) / 1.6], [W, E, N, S] = [-1.02, 12.68, 0.05, 11.52];
  roofing([[plan([W, N], [RIDGE, N], [RIDGE, S], [W, S]), on(west), "tiles", TILES], [plan([RIDGE, N], [E, N], [E, S], [RIDGE, S]), on(east), "tiles", TILES]], down, { fascia: 0xc98f52, timber: 0xb87f4c, gutters: 0x3b3d3a });
  snowStops((v, u, y) => point(u, v, y), (u) => roof(u), RIDGE, [0.35, 11.2], [-0.4, 0.4, 1.2, 2, 2.8, 8.6, 9.4, 10.2, 11, 11.8]);
  for (const [v, out] of [[N, -0.035], [S, 0.035]]) for (const a of [W, E]) {
    const n = Math.round(Math.abs(RIDGE - a) / 0.34);
    for (let k = 0; k < n; k++) { const p = (t) => { const u = mix(a, RIDGE, t / n); return point(u, v + out, roof(u) - 0.045 + 0.016 * (k + 1 - t)); }; beam("tiles", p(k), p(k + 1), 0.05, wood(VERGE, k), false, 0.19); }
    // Verge board and the narrower one nailed on its upper half, its lower edge sawn in long waves.
    const [near, far] = [0, 1].map((t) => { const u = mix(a, RIDGE, t); return point(u, v + out * 0.3, roof(u) - 0.17); });
    beam("timber", near, far, 0.03, WOOD, false, 0.2);
    wavyBoard((u) => point(u, v + out, roof(u)), a, RIDGE);
  }
  for (let k = 0; k < 29; k++) { const t = (q) => { const v = mix(N, S, q / 29); return point(RIDGE, v, roof(RIDGE) + 0.035 + 0.01 * (q - k)); }; beam("tiles", t(k), t(k + 1), 0.11, wood(0x55544a, k), true); }
  // Wide chimney under a small gabled roof on four piers, aerial beside it.
  {
    const [u, v] = [5.92, 8.1], yaw = -0.6109, [x, z] = firChaletAt(u, v), put = (material, du, dv, y0, y1, w, d, shade) => { const [a, b] = firChaletAt(u + du, v + dv); box(material, a, (y0 + y1) / 2, b, w, y1 - y0, d, yaw, shade); };
    box("plaster", x, 47.62, z, 0.96, 1.05, 0.7, yaw, 0xc9bda8);
    put("plaster", 0, 0, 48.14, 48.25, 1.08, 0.82, 0xa79f90);
    for (const du of [-0.42, 0.42]) for (const dv of [-0.28, 0.28]) put("plaster", du, dv, 48.25, 48.5, 0.12, 0.12, 0xa79f90);
    put("paint", 0, 0, 48.25, 48.36, 0.5, 0.3, 0x2c2a27);
    for (const s of [-1, 1]) plank("paint", point(u - s * 0.02, v, 48.79), point(u + s * 0.68, v, 48.5), 1, 0.05, 0x6f695f);
    const mast = [u - 0.56, v - 0.3];
    beam("iron", point(...mast, roof(mast[0]) - 0.05), point(...mast, 48.95), 0.017, 0xa7aaab, true);
    beam("iron", point(mast[0], mast[1] - 0.15, 48.85), point(mast[0] - 0.95, mast[1] + 0.2, 48.85), 0.01, 0xa7aaab, true);
    for (let k = 0; k < 7; k++) { const q = [mast[0] - 0.1 - 0.13 * k, mast[1] - 0.1 + 0.046 * k]; beam("iron", point(...q, 48.71), point(...q, 48.99), 0.005, 0xa7aaab, true); }
  }
  for (const u of [4.45, 7.1]) roofWindow(firChaletAt, u, 5.35, (a) => roof(a), 0.9, 1.05);
  // Purlins under both verges.
  for (const u of [0.35, 2.15, 3.95, RIDGE, 7.45, 9.25, 11.05]) {
    const y = roof(u) - 0.32;
    beam("timber", point(u, FRONT - 0.1, y), point(u, S - 0.32, y), 0.2, wood(BOARDS, 1), false, 0.28);
    // End sawn in a hollow, its fresh cut paler.
    beam("timber", point(u, S - 0.33, y + 0.045), point(u, S - 0.17, y + 0.06), 0.2, wood(0xe3c592, 3), false, 0.19);
    beam("timber", point(u, BACK + 0.1, y), point(u, N + 0.2, y), 0.2, wood(BOARDS, 3), false, 0.26);
  }
  for (const [out, wall, way] of [[W - 0.1, 0, -1], [E + 0.1, EAST, 1]]) {
    const places = [[out, 0.4, 44.42], [out, 0.45, 44.28], [wall + way * 0.02, BACK - 0.08, 43.68], [wall - way * 0.2, BACK - 0.08, 43.5], [wall - way * 0.2, BACK - 0.08, GARDEN]];
    for (let k = 1; k < places.length; k++) beam("paint", point(...places[k - 1]), point(...places[k]), 0.05, 0x5b4c3c, true);
  }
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
  corrugated([point(4.5, -5.35, cover(4.5)), point(4.5, -0.5, cover(4.5)), point(5.95, -0.5, cover(5.95)), point(5.95, -5.35, cover(5.95))], 0x99917f, { lying: true, rust: 0.12, seed: 6 });
  corrugated([point(5.9, -5.35, cover(5.9) - 0.03), point(5.9, -0.5, cover(5.9) - 0.03), point(7.3, -0.5, cover(7.3)), point(7.3, -5.35, cover(7.3))], 0x888270, { lying: true, rust: 0.05, seed: 7 });
  const pile = kit.side([5.4, -5], [5.4, -0.85], -1);
  logPile(pile, 0, pile.len, (u) => floor(5.2, -5 + u) - 0.05, (u) => cover(5.4) - 0.22 - 0.1 * Math.abs(Math.sin(u * 2.1)), 0.35, 74, 0xb39a7c, 0.5, true);

  // Boulders at the corners of the front.
  for (const [k, [u, v, r]] of [[-0.35, 10.45, 0.34], [-0.95, 10.2, 0.3], [-0.6, 10.95, 0.22], [-1.45, 9.95, 0.2], [11.85, 10.4, 0.34], [12.5, 10.15, 0.27], [12.1, 10.95, 0.21]].entries()) { const [x, z] = firChaletAt(u, v); boulder(x, ground(x, z) + r * 0.25, z, r * 1.25, r * 0.62, r, k * 1.3, 0xb0a596); }
  for (const [u, seed] of [[5.78, 3]]) {
    const [x, , z] = point(u, FRONT + 0.45, 0), e = kit.side([u - 0.27, FRONT + 0.45], [u + 0.27, FRONT + 0.45], -1);
    fixtureBox(e, "timber", 0.27, YARD + 0.17, 0, 0.54, 0.34, 0.4, 0xb0704e);
    pottedFlowers(x, YARD + 0.33, z, 0.13, [0xd8a23a, 0xc84a4a], { kind: "dahlia", seed });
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
  slateBox();
}

/** Letter box of chalet 135 on its post, where its drive leaves the road: dark boards between pale corner planks, roof of old slate sheets on a small
 * open truss, green door towards the drive (photograph of December 2026, panoramas ukx_m7 and UlsyIO). */
function slateBox() {
  const [x, z] = [127.7, 164.4], foot = ground(x, z), a = -0.47, at = (u, v, h) => [x + Math.cos(a) * u - Math.sin(a) * v, foot + h, z + Math.sin(a) * u + Math.cos(a) * v];
  const [w, d, low, high] = [0.21, 0.16, 0.86, 1.23], box = houseKit((u, v) => { const q = at(u, v, 0); return [q[0], q[2]]; }), dark = (k) => wood(0x4a3528, k), pale = 0xd9a869, ridge = high + 0.27;
  beam("timber", at(0, 0, -0.2), at(0, 0, low - 0.02), 0.1, 0x5a4334, false, 0.1);
  beam("timber", at(-0.05, -d, low - 0.02), at(-0.05, d, low - 0.02), 0.24, pale, false, 0.025);
  const faces = [box.side([-w, d], [w, d], -1), box.side([-w, -d], [w, -d], 1), box.side([-w, -d], [-w, d], -1), box.side([w, -d], [w, d], 1)];
  for (const [f, e] of faces.entries()) {
    for (let k = 0; k < 4; k++) fixtureBox(e, "timber", e.len / 2, foot + mix(low, high, (k + 0.5) / 4), -0.012, e.len, (high - low) / 4 - 0.004, 0.022, dark(k + f));
    if (f < 2) for (const u of [0.03, e.len - 0.03]) fixtureBox(e, "timber", u, foot + (low + high) / 2, 0.012, 0.065, high - low + 0.02, 0.022, wood(pale, f + 1));
  }
  // Door of the post towards the drive.
  fixtureBox(faces[1], "paint", w, foot + (low + high) / 2, 0.02, 0.27, 0.32, 0.03, 0x24513f);
  fixtureBox(faces[1], "paint", w, foot + high - 0.09, 0.038, 0.2, 0.03, 0.008, 0x163428);
  for (const v of [-d, d]) {
    beam("timber", at(-w - 0.05, v, high + 0.02), at(w + 0.05, v, high + 0.02), 0.03, 0x7a6a56, false, 0.04);
    beam("timber", at(0, v, high + 0.03), at(0, v, ridge - 0.04), 0.035, 0xa07a50);
    for (const s of [-1, 1]) beam("timber", at(s * (w + 0.02), v, high + 0.05), at(0, v, ridge - 0.03), 0.03, 0xa07a50, false, 0.03);
  }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const q = (t, v) => at(s * mix(0, w + 0.1, t), v, mix(ridge + 0.03, high - 0.02, t) + 0.012 * (1 - k / 3));
    plank("slate", q(k / 3, 0), q((k + 1.12) / 3, 0), 2 * d + 0.18, 0.014, wood(k === 1 ? 0x8a8272 : 0x6e6f6a, k + s));
  }
}

export function addFirChalet() {
  const drawn = walls();
  terrace(drawn);
  balconies(drawn);
  roofs();
  surroundings();
  entrance();
}
