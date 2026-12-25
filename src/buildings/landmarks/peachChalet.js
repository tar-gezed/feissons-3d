// Peach-coloured house 71 below the bend of the D89B (BD TOPO 216583866, 65 and 67): three storeys over the meadow, two balconies of sawn boards, wide
// gable of red-brown boards, garage and carport on the road side. South front, balconies and roof measured on three photographs of December 2026
// (1 to 2 pixels), the other sides on the Street View panoramas cW2s4R, 74tMXR, rr, GlJt, OA9K (October 2024), plan of the roofs from the PCRS.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { CELLAR, peachAt, TERRACE, YARD } from "../../world/peachChalet.js";
import { closedShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, fixtureBox, flowerBox, object, openGlazing, paneWindow, plank, profile, sawnBoard, setWindow } from "../primitives.js";
import { snowStops } from "../roofFittings.js";
import { castSlab } from "../trough.js";
import { boarded, hole, wood } from "./bendFarm.js";
import { reshape } from "./heartChalet.js";
import { addPeachWoodpiles } from "./peachWoodpiles.js";

const RENDER = 0xdab38e, STEEL = 0xa8c1ce, VERGE = 0x86959c, CONCRETE = 0xb9b2a2, BACKING = 0x35211a, GREY = 0x778285, PIPE = 0xd9d8d2, GLASS = 0x66727c;
const BOARDS = color(0x8c5429).multiplyScalar(1.6), SHUTTER = color(0x9c7436).multiplyScalar(1.3), ORANGE = color(0xb4744a).multiplyScalar(1.5), OAK = color(0xb98648).multiplyScalar(1.25);
const LINTEL = color(0xd08e3e).multiplyScalar(1.5), DARK = color(0x6e4432).multiplyScalar(1.4), BEAM = color(0x7f5a42).multiplyScalar(1.7), EDGE = color(0xc4a98a).multiplyScalar(1.2);
const SLATS = [0x7a5636, 0x6b5038, 0x87603a, 0x665040, 0x76593e].map((shade) => color(shade).multiplyScalar(1.15)), WORN = color(0x857b66).multiplyScalar(1.15);
/** Walls: west, upper and lower east, back; first floor, its balcony and the upper one. */
const WEST = 0.2, EAST = 11.52, LOWER = 13.45, BACK = -8.2, UPPER = 65.55, FOOT = 65.45;

const west = (u) => 70.45 - 0.45 * (6.03 - u), east = (u) => 70.45 - 0.46 * (u - 6.03), roof = (u) => Math.min(west(u), east(u)), under = (u) => roof(u) - 0.1;
const RIDGE = 6.03, CREST = 4.28, annexWest = (u) => 67.35 - 0.481 * (CREST - u), annexEast = (u) => 67.35 - 0.496 * (u - CREST), annex = (u) => Math.min(annexWest(u), annexEast(u));
const lean = (u) => 66.35 - 0.36 * (u - EAST);
const kit = houseKit(peachAt), point = (u, v, y) => { const [x, z] = peachAt(u, v); return [x, y, z]; }, YAW = -Math.atan2(0.386, 0.923);

/** Open plank shutters of the window from `a` to `b`, each on two battens and a brace; `off`: thickness of the boards behind them. */
function shutters(e, a, b, foot, top, shade, { off = 0, sides = [-1, 1], leaf = (b - a) / 2 } = {}) {
  for (const s of sides) {
    const c = (s < 0 ? a : b) + s * (0.03 + leaf / 2), h = top - foot;
    closedShutters(e, c, (foot + top) / 2, leaf, h, shade, { leaves: 1, off });
    const at = (t, y) => e.at(c + t * (leaf / 2 - 0.07), foot + h * y, 0.088 + off);
    beam("timber", at(s, 0.21), at(-s, 0.79), 0.07, shade, false, 0.028);
  }
}

/** Window of two leaves, or window door, at the back of its reveal. */
function glazed(e, a, b, low, high, { door = false, frame = OAK, columns = 2, pane = GLASS, boards = false } = {}) {
  const u = (a + b) / 2, y = (low + high) / 2;
  if (!door && !boards) { paneWindow(e, u, y, b - a, high - low, { columns, frame, pane, sill: null }); return; }
  openGlazing(e, u, door ? y - 0.03 : y, b - a - 0.13, high - low - (door ? 0.06 : 0.13), frame, door);
}

/** Baluster of the balconies, 1 by 1: a board sawn to two waists. */
function sawnSlat() {
  const half = [[0.5, 0.5], [0.27, 0.5], [0.2, 0.42], [0.14, 0.35], [0.08, 0.35], [0.01, 0.42], [-0.05, 0.47], [-0.12, 0.47], [-0.19, 0.42], [-0.25, 0.35], [-0.31, 0.35], [-0.37, 0.44], [-0.41, 0.5], [-0.5, 0.5]];
  return sawnBoard(new T.Shape([...half, ...half.map(([y, x]) => [y, -x]).reverse()].map(([y, x]) => new T.Vector2(x, y))));
}

/** Guard along `e` from `a` to `b`: slats on the outer face of two thin rails, level board on top; grey from `worn` on. */
function guard(e, a, b, floor, slat, seed, { worn = Infinity, posts = [] } = {}) {
  const n = Math.round((b - a) / 0.205), step = (b - a) / n, yaw = e.yaw;
  for (const [h, tall, wide, d] of [[1.05, 0.045, 0.13, 0.02], [0.83, 0.035, 0.035, -0.03], [0.2, 0.035, 0.035, -0.03]]) fixtureBox(e, "timber", (a + b) / 2, floor + h, d, b - a + (h > 1 ? 0.1 : 0), tall, wide, h > 1 ? BEAM : 0x5c4636);
  for (let k = 0; k < n; k++) {
    const u = a + step * (k + 0.5), [x, , z] = e.at(u, 0, 0.003), shade = u > worn ? WORN : SLATS[(k * 7 + seed) % 5];
    object(slat, "timber", x, floor + 0.545, z, 0.152, 0.93, 0.024, yaw, shade.clone().multiplyScalar(0.94 + 0.03 * ((k * 3) % 5)));
  }
  for (const u of posts) fixtureBox(e, "timber", u, floor + 0.51, -0.075, 0.07, 1.02, 0.07, BEAM);
}

function southFront(slat) {
  const [from, to] = [1.38 - WEST, 10.25 - WEST], u = (s) => s - WEST, render = [[99, "plaster", RENDER]], [left, right, sole, head] = [11.3, 12.93, 59.95, 62.15];
  const s = kit.wall([WEST, 0], [EAST, 0], -1, under, [[from, render], [to, [[FOOT, "plaster", RENDER], [99, "paint", BACKING]]], [99, render]], { ridge: RIDGE, foot: TERRACE - 0.15 });
  // Lower storeys, open where the firewood is kept.
  const low = kit.wall([WEST, 0], [LOWER, 0], -1, () => TERRACE - 0.1, [[u(left), render], [u(right), [[sole, "plaster", RENDER], [head, null], [99, "plaster", RENDER]]], [99, render]]);
  const top = (q) => under(q + WEST) - 0.03, look = { width: 0.125, spread: 0.26 };
  const openings = [[1.43, 2.7, 66.73, 68.14], [5.18, 6.46, UPPER + 0.02, 68], [8.13, 9.42, UPPER + 0.02, 68]], slot = [5.78, 5.95, 69.35, 69.85];
  boarded(s, from, to, () => FOOT, top, BOARDS, { ...look, seed: 3 }, [...openings.map(([a, b, y0, y1]) => hole(u((a + b) / 2), (y0 + y1) / 2, b - a - 0.13, y1 - y0 - 0.13)), [u(slot[0]), u(slot[1]), slot[2], slot[3]]]);
  // Boards end on the slab of the upper balcony and, west of it, on a weathered edge.
  openings.forEach(([a, b, y0, y1], k) => {
    glazed(s, u(a), u(b), y0, y1, { door: k > 0, boards: true });
    shutters(s, u(a), u(b), k ? y0 + 0.08 : y0, y1, SHUTTER, { off: 0.045 });
  });
  glazed(s, u(1.4), u(2.68), 63.93, 65.35);
  shutters(s, u(1.4), u(2.68), 63.93, 65.35, SHUTTER);
  for (const [a, b] of [[5.15, 6.47], [8.1, 9.4]]) glazed(s, u(a), u(b), TERRACE + 0.02, 65.1, { door: true, frame: DARK });
  for (const [a, b] of [[5.25, 6.44], [8.15, 9.35]]) glazed(low, u(a), u(b), 61, 62.25);
  // Golden beam under the upper balcony, two thicker pieces over the window doors.
  for (const [a, b, k] of [[4.42, 4.85, 1], [6.65, 7.87, 2], [9.6, EAST, 3]]) fixtureBox(s, "timber", u((a + b) / 2), 65.26, 0.03, b - a, 0.3, 0.1, wood(LINTEL, k));
  for (const [a, b, k] of [[4.85, 6.65, 4], [7.87, 9.6, 5]]) fixtureBox(s, "timber", u((a + b) / 2), 65.31, 0.07, b - a, 0.34, 0.2, wood(LINTEL, k));
  // The upper storeys stand a little forward of the basement.
  fixtureBox(low, "plaster", u(2.3), 62.6, 0.012, 4.2, 0.03, 0.03, RENDER);

  // Cellar: metal leaves under an old beam, vent.
  setWindow(low, u(8.8), (CELLAR + 59.65) / 2, 1, 59.65 - CELLAR, 0, 0.1, [() => {
    for (const k of [-1, 1]) fixtureBox(low, "iron", u(8.8 + 0.25 * k), (CELLAR + 59.65) / 2, 0.02, 0.485, 1.22, 0.03, k < 0 ? 0x7d888b : GREY);
    for (const [q, w, h] of [[8.32, 0.04, 1.25], [9.28, 0.04, 1.25], [8.8, 1, 0.04]]) fixtureBox(low, "iron", u(q), h > 1 ? (CELLAR + 59.65) / 2 : 59.63, 0.04, w, h, 0.05, 0x5c6568);
  }, null]);
  fixtureBox(low, "timber", u(8.88), 59.77, 0.03, 1.75, 0.23, 0.1, DARK);
  for (let k = 0; k < 5; k++) fixtureBox(low, "paint", u(10), 58.8 + 0.055 * k, 0.02, 0.72, 0.022, 0.03, 0xb5aa98);
  for (const q of [-0.37, 0.37]) fixtureBox(low, "paint", u(10 + q), 58.91, 0.02, 0.035, 0.32, 0.04, 0xa89d8a);
  // Niche of the firewood: its logs fill it to the brim.
  const c = u((left + right) / 2), mid = (sole + head) / 2;
  box("paint", ...low.at(c, mid, -0.3), right - left + 0.1, head - sole + 0.1, 0.02, low.yaw, 0x1d1712);
  for (const k of [-1, 1]) { box("plaster", ...low.at(c + (k * (right - left + 0.03)) / 2, mid, -0.15), 0.03, head - sole + 0.06, 0.3, low.yaw, RENDER); box("plaster", ...low.at(c, mid + (k * (head - sole + 0.03)) / 2, -0.15), right - left, 0.03, 0.3, low.yaw, RENDER); }
  logPile(low, u(left), u(right), () => sole, () => head + 0.02, -0.03, 7101, 0xe6b27c);

  // Balconies: cast slabs, sawn slats before them.
  castSlab(point, [[10.25, 0], [10.25, 1.12], [4.45, 1.12], [4.45, 0]], () => UPPER, UPPER - 0.14, CONCRETE, 3);
  castSlab(point, [[LOWER, 0], [LOWER, 1.12], [4.42, 1.12], [4.42, 0]], () => TERRACE, TERRACE - 0.15, CONCRETE, 3);
  for (const [a, b, y] of [[4.45, 10.25, UPPER], [4.42, LOWER, TERRACE]]) castSlab(point, [[a, 0], [a, 1.12], [b, 1.12], [b, 0]].map(([p, q]) => [p, q]), () => y - (y === UPPER ? 0.14 : 0.15), y, 0xd8c2a0, 0);
  for (const [a, b, y, seed, worn] of [[4.5, 10.2, UPPER, 1, Infinity], [4.47, LOWER - 0.05, TERRACE, 4, 7.4]]) {
    const f = kit.side([a, 1.08], [b, 1.08], -1), n = Math.round((b - a) / 1.9);
    guard(f, 0, f.len, y, slat, seed, { worn, posts: Array.from({ length: n + 1 }, (_, k) => mix(0.05, f.len - 0.05, k / n)) });
    guard(kit.side([a, 0.02], [a, 1.02], -1), 0, 1, y, slat, seed + 2);
    if (y === UPPER) guard(kit.side([b, 0.02], [b, 1.02], 1), 0, 1, y, slat, seed + 3);
  }
}

/** Side towards the bend: boards between the eave and the render, two windows with orange shutters. */
function westSide() {
  const v = (t) => t - BACK, edge = [[99, "plaster", RENDER]], w = kit.wall([WEST, BACK], [WEST, 0], -1, under, [[v(-7.1), edge], [v(-1.2), [[65.22, "plaster", RENDER], [99, "paint", BACKING]]], [99, edge]]);
  const [a, b, low, high] = [-7.03, -5.75, 66.35, 67.45];
  boarded(w, v(-7.1), v(-1.2), () => 65.2, () => under(WEST) - 0.03, BOARDS, { width: 0.125, spread: 0.26, seed: 17 }, [hole(v((a + b) / 2), (low + high) / 2, b - a - 0.13, high - low - 0.13)]);
  glazed(w, v(a), v(b), low, high, { boards: true });
  shutters(w, v(a), v(b), low, high, ORANGE, { off: 0.045 });
  glazed(w, v(-3.72), v(-2.43), 63.95, 65.15);
  shutters(w, v(-3.72), v(-2.43), 63.95, 65.15, ORANGE);
  glazed(w, v(-4), v(-2.8), 61.65, 62.45);
  fixtureBox(w, "plaster", v(-2.5), 62.6, 0.012, 5, 0.03, 0.03, RENDER);
}

/** Back over the roof of the annex: boards from the garage to the carport, closed shutters, slot. */
function back() {
  const u = (s) => s - WEST, edge = [[99, "plaster", RENDER]], n = kit.wall([WEST, BACK], [EAST, BACK], 1, under, [[u(1.1), edge], [u(10.4), [[65.6, "plaster", RENDER], [99, "paint", BACKING]]], [99, edge]], { foot: YARD - 0.4, ridge: RIDGE });
  const pair = [6.6, 7.5, 66.95, 67.85], slot = [5.78, 5.95, 69.35, 69.85];
  boarded(n, u(1.1), u(10.4), () => 65.58, (q) => under(q + WEST) - 0.03, BOARDS, { width: 0.125, spread: 0.26, seed: 29 }, [pair, slot].map(([a, b, y0, y1]) => [u(a), u(b), y0, y1]));
  setWindow(n, u(7.05), 67.4, 0.9, 0.9, 0, 0.1, [() => closedShutters(n, u(7.05), 67.4, 0.9, 0.9, OAK), null]);
  // Front door under the carport, small window and number beside it.
  const [low, high] = [YARD + 0.01, 64.78];
  setWindow(n, u(6.52), (low + high) / 2, 1.1, high - low, 0, 0.12, [() => {
    for (const s of [-1, 1]) fixtureBox(n, "timber", u(6.52 + 0.52 * s), (low + high) / 2, 0.06, 0.06, high - low, 0.1, DARK);
    fixtureBox(n, "timber", u(6.52), high - 0.03, 0.06, 0.98, 0.06, 0.1, DARK);
    fixtureBox(n, "timber", u(6.52), (low + high) / 2 - 0.03, 0.02, 0.98, high - low - 0.06, 0.04, DARK);
    for (const s of [-1, 1]) for (const [y, h] of [[0.42, 0.55], [1.08, 0.5], [1.65, 0.38]]) fixtureBox(n, "timber", u(6.52 + 0.23 * s), low + y, 0.048, 0.34, h, 0.025, wood(DARK, s + 3));
    fixtureBox(n, "iron", u(6.95), low + 1, 0.06, 0.03, 0.12, 0.05, 0xb9b3a4);
  }, null]);
  glazed(n, u(4.75), u(5.4), 63.75, 64.6, { frame: DARK });
  fixtureBox(n, "paint", u(5.72), 64.35, 0.015, 0.2, 0.13, 0.012, 0xc87c4e);
}

/** Wooden wheel of radius `r` at `u` along the wall `e`, its foot `out` metres in front of it, its head against it. */
function wheel(e, u, r, out, seed) {
  const [x, , z] = e.at(u, 0, out), low = ground(x, z), lean = (h) => mix(out, 0.09, h / (2 * r)), grey = color(0xa9a294).multiplyScalar(1.15), at = (a, d) => { const h = r + d * Math.sin(a); return e.at(u + d * Math.cos(a), low + h * 0.985, lean(h)); };
  for (let k = 0; k < 24; k++) { const [a, b] = [(k * Math.PI) / 12, ((k + 1.04) * Math.PI) / 12]; plank("timber", at(a, r - 0.035), at(b, r - 0.035), 0.05, 0.07, wood(grey, (k >> 2) + seed)); }
  for (let k = 0; k < 12; k++) beam("timber", at((k * Math.PI) / 6 + 0.1 * seed, 0.06), at((k * Math.PI) / 6 + 0.1 * seed, r - 0.06), 0.02, wood(grey, k + seed), true);
  const c = at(0, 0);
  beam("timber", [c[0] - e.normal[0] * 0.05, c[1], c[2] - e.normal[1] * 0.05], [c[0] + e.normal[0] * 0.12, c[1] + 0.02, c[2] + e.normal[1] * 0.12], 0.075, wood(grey, 3), true);
}

/** Garage and carport under the lower roof. */
function garage() {
  const front = -11.15, side = -0.25, wall = 4.14, high = (u) => annex(u) - 0.1, render = all([99, "plaster", RENDER]);
  const f = kit.wall([side, front], [wall, front], 1, high, render, { foot: YARD - 0.3 }), at = (u) => u - side;
  setWindow(f, at(2.08), (YARD + 64.48) / 2, 2.8, 64.48 - YARD, 0, 0.14, [() => {
    fixtureBox(f, "timber", at(2.08), (YARD + 64.48) / 2, 0.01, 2.8, 64.48 - YARD, 0.02, 0x3a2116);
    for (let k = 0; k < 20; k++) fixtureBox(f, "timber", at(0.68 + 0.14 * (k + 0.5)), (YARD + 64.48) / 2, 0.035, 0.132, 64.48 - YARD - 0.02, 0.03, wood(ORANGE, k));
    fixtureBox(f, "iron", at(2.08), YARD + 0.95, 0.06, 0.12, 0.03, 0.04, 0x4c4a48);
  }, null]);
  kit.wall([wall, front], [wall, BACK], 1, () => high(wall), render, { foot: YARD - 0.3 });
  const w = kit.wall([side, front], [side, BACK], -1, () => high(side), all([99, "paint", BACKING]), { foot: YARD - 0.5 }), v = (t) => t - front;
  kit.wall([side, BACK], [WEST, BACK], -1, high, all([99, "paint", BACKING]), { foot: YARD - 0.6 });
  boarded(w, 0.02, w.len, (t) => { const [x, , z] = w.at(t, 0, 0.1); return ground(x, z) - 0.05; }, () => high(side) - 0.02, color(0x5d4436).multiplyScalar(1.25), { width: 0.15, spread: 0.3, seed: 47 }, [hole(v(-9.7), 64.45, 0.82, 0.52)]);
  glazed(w, v(-10.175), v(-9.225), 64.13, 64.78, { boards: true });
  shutters(w, v(-10.175), v(-9.225), 64.13, 64.78, ORANGE, { off: 0.045 });
  // Old cart wheels leaning on the boards.
  for (const [k, [d, r]] of [[-10.55, 0.62], [-9.75, 0.56], [-9.2, 0.6], [-8.5, 0.55]].entries()) wheel(w, v(d), r, k % 2 ? 0.2 : 0.32, k);
  const post = (u, d, low, top, wide = 0.2) => { const [x, z] = peachAt(u, d); box("timber", x, (low + top) / 2, z, wide, top - low, wide, YAW, wood(BEAM, Math.round(u * 3))); };
  post(side + 0.08, front - 0.02, YARD - 0.2, high(side) - 0.05, 0.22);

  // Frame of the carport: king post against the garage, tie beam, post on its block, struts, two rafters.
  const y = 64.62, line = front + 0.12, rod = (a, b, wide, tall) => beam("timber", point(...a), point(...b), wide, BEAM, false, tall);
  post(wall + 0.16, line, YARD - 0.1, high(wall + 0.16) - 0.02, 0.24);
  rod([wall + 0.2, line, y], [8.72, line, y], 0.18, 0.22);
  post(7.2, line, YARD + 0.45, y - 0.1);
  { const [x, z] = peachAt(7.2, line); box("aged", x, YARD + 0.12, z, 0.38, 0.66, 0.38, YAW, 0xb5b0a4); }
  for (const s of [-1, 1]) rod([7.2 + 0.08 * s, line, 63.72], [7.2 + 0.78 * s, line, y - 0.08], 0.14, 0.14);
  post(6.2, line, y + 0.1, high(6.2) - 0.4, 0.16);
  rod([5.1, line, y + 0.1], [6.12, line, high(6.2) - 0.52], 0.13, 0.13);
  for (const [d, k] of [[line, 0], [(front + BACK) / 2, 1]]) plank("timber", point(wall + 0.1, d, high(wall + 0.1) - 0.28), point(8.68, d, high(8.68) - 0.2), 0.13, 0.2, k ? BEAM : color(0x8a4c34).multiplyScalar(1.2));
  for (const u of [6.2, 8.55]) rod([u, front - 0.45, high(u) - 0.12], [u, BACK, high(u) - 0.12], 0.17, 0.22);
}

/** Side of the garden: upper wall of boards, covered terrace on the lower storey with its gate and its screen. */
function eastSide(slat) {
  const v = (t) => t - BACK, edge = [[99, "plaster", RENDER]];
  const e = kit.wall([EAST, BACK], [EAST, 0], 1, under, [[v(-1.05), [[65.3, "plaster", RENDER], [99, "paint", BACKING]]], [99, edge]], { foot: CELLAR - 0.25 });
  const windows = [[-3.01, -1.68, 66.5, 67.4], [-6, -5, 66.62, 67.35]];
  boarded(e, 0.01, v(-1.05), () => 65.28, () => under(EAST) - 0.03, BOARDS, { width: 0.16, spread: 0.26, seed: 61 }, windows.map(([a, b, y0, y1]) => hole(v((a + b) / 2), (y0 + y1) / 2, b - a - 0.13, y1 - y0 - 0.13)));
  for (const [a, b, y0, y1] of windows) { glazed(e, v(a), v(b), y0, y1, { boards: true }); shutters(e, v(a), v(b), y0, y1, ORANGE, { off: 0.045 }); }
  glazed(e, v(-6.7), v(-5.85), 64.35, 65.15);
  shutters(e, v(-6.7), v(-5.85), 64.35, 65.15, ORANGE, { sides: [1], leaf: 0.85 });
  // Lower storey under the terrace.
  kit.wall([LOWER, BACK], [LOWER, 0], 1, () => TERRACE - 0.1, all([99, "plaster", RENDER]), { foot: 59.6 });
  kit.wall([EAST, BACK], [LOWER, BACK], 1, () => TERRACE - 0.1, all([99, "plaster", RENDER]), { foot: 59.6 });
  castSlab(point, [[EAST, BACK - 0.05], [LOWER + 0.05, BACK - 0.05], [LOWER + 0.05, 0], [EAST, 0]], () => TERRACE, TERRACE - 0.15, CONCRETE, 2);
  // Step at the gate, picket fence, guard towards the valley.
  castSlab(point, [[LOWER + 0.05, -8.15], [LOWER + 0.45, -8.15], [LOWER + 0.45, -6.95], [LOWER + 0.05, -6.95]], () => TERRACE - 0.09, TERRACE - 0.5, CONCRETE);
  const g = kit.side([LOWER, -4.1], [LOWER, 1.02], 1), pickets = kit.side([LOWER, -7.02], [LOWER, -4.1], 1), gate = kit.side([LOWER, -8.06], [LOWER, -7.06], 1);
  guard(g, 0, g.len, TERRACE, slat, 2, { worn: 0, posts: [0.05, 1.7, 3.35] });
  for (const [f, seed] of [[pickets, 1], [gate, 3]]) {
    const n = Math.round(f.len / 0.215), step = f.len / n;
    for (const h of [0.3, 0.86]) fixtureBox(f, "timber", f.len / 2, TERRACE + h, -0.03, f.len - 0.02, 0.07, 0.03, WORN);
    for (let k = 0; k < n; k++) { const [x, , z] = f.at(step * (k + 0.5), 0, 0); object(slat, "timber", x, TERRACE + 0.58, z, 0.155, 1.02, 0.024, f.yaw, wood(WORN, k + seed)); }
  }
  fixtureBox(pickets, "timber", pickets.len / 2, TERRACE + 1.11, 0, pickets.len, 0.04, 0.1, WORN);
  // Rounded head of the gate.
  for (let k = 0; k < 7; k++) { const t = (k - 3) / 3.6; fixtureBox(gate, "timber", 0.5 + (k - 3) * 0.095, TERRACE + 1.09 + 0.12 * Math.sqrt(1 - t * t), 0.002, 0.09, 0.24 * Math.sqrt(1 - t * t), 0.024, wood(WORN, k)); }
  for (const [u, seed] of [[0.75, 3], [2.05, 8]]) flowerBox(pickets, u, TERRACE + 1.13, 0.04, 0.8, [0xe0567a, 0xd8405c], { box: 0x8a5a40, seed });
  const post = (u, d, low, wide = 0.15) => { const [x, z] = peachAt(u, d); box("timber", x, (low + lean(u) - 0.22) / 2, z, wide, lean(u) - 0.22 - low, wide, YAW, wood(OAK, 2)); };
  post(LOWER, -8.16, TERRACE - 0.02);
  post(LOWER, -4.24, TERRACE - 0.02);
  for (const d of [-8.16, -4.24]) plank("timber", point(EAST, d, lean(EAST) - 0.18), point(14.25, d, lean(14.25) - 0.18), 0.1, 0.15, OAK);
  beam("timber", point(LOWER, -8.4, lean(LOWER) - 0.17), point(LOWER, -4, lean(LOWER) - 0.17), 0.12, OAK, false, 0.14);
  // Screen of upright boards towards the road.
  const n = kit.side([EAST, BACK], [LOWER - 0.08, BACK], 1), count = 13, wide = n.len / count;
  for (const h of [0.35, 1.3, 2.25]) fixtureBox(n, "timber", n.len / 2, TERRACE + h, -0.03, n.len, 0.08, 0.04, WORN);
  for (let k = 0; k < count; k++) { const u = wide * (k + 0.5), high = lean(EAST + u + wide / 2) - 0.2; fixtureBox(n, "timber", u, (TERRACE - 0.12 + high) / 2, 0.01 + 0.012 * (k % 2), wide * (k % 2 ? 1.06 : 0.96), high - TERRACE + 0.12, 0.024, wood(color(0x7d7060).multiplyScalar(1.15), k)); }
}

/** Slab in the garden with its round table and four stools of sawn logs. */
function gardenTerrace() {
  const level = 62.47, [x, z] = peachAt(15.75, -6.05);
  castSlab(point, [[14.4, -7.45], [14.4, -4.65], [17.1, -4.65], [17.1, -7.45]], () => level, 62, 0xb5afa1);
  profile(x, level, z, [[0.2, 0], [0.16, 0.1], [0.14, 0.66], [0.3, 0.68], [0.58, 0.69], [0.6, 0.72], [0.59, 0.75], [0, 0.75]], 0, "aged", 0xb9b3a6, 28);
  for (let k = 0; k < 4; k++) { const a = 0.5 + (k * Math.PI) / 2; beam("timber", [x + 0.95 * Math.cos(a), level, z + 0.95 * Math.sin(a)], [x + 0.95 * Math.cos(a), level + 0.44, z + 0.95 * Math.sin(a)], 0.17, wood(WORN, k), true); }
}

/** Board sawn in long waves under the verge from `a` to `b`, `drop` under the roof line `at`. */
function waves(at, a, b, drop = 0.2) {
  const n = Math.max(1, Math.round(Math.abs(b - a) / 0.56)), ring = [[-0.5, 0.5], [-0.5, -0.12], [-0.38, -0.36], [-0.2, -0.5], [0, -0.5], [0.2, -0.42], [0.38, -0.22], [0.5, -0.12], [0.5, 0.5]], wave = sawnBoard(new T.Shape(ring.map((p) => new T.Vector2(...p))));
  for (let k = 0; k < n; k++) {
    const [p, q] = [at(mix(a, b, k / n)), at(mix(a, b, (k + 1) / n))], run = Math.hypot(q[0] - p[0], q[2] - p[2]), yaw = -Math.atan2(q[2] - p[2], q[0] - p[0]), x = (p[0] + q[0]) / 2, z = (p[2] + q[2]) / 2;
    reshape(() => object(wave, "timber", x, (p[1] + q[1]) / 2 - drop, z, run, 0.22, 0.024, yaw, wood(EDGE, k)), ({ p: at }, i) => { at[3 * i + 1] += ((q[1] - p[1]) / run) * ((at[3 * i] - x) * Math.cos(yaw) - (at[3 * i + 2] - z) * Math.sin(yaw)); });
  }
}

function roofs() {
  const plan = (points) => points.map((p) => peachAt(...p)), along = (x, z) => 0.923 * (x - 162.7) + 0.386 * (z - 42.8), on = (g) => (x, z) => g(along(x, z)), across = ([x, , z]) => 0.923 * (z - 42.8) - 0.386 * (x - 162.7);
  const down = (p) => [across(p) / 1.6, along(p[0], p[2]) / 1.6], look = { fascia: 0x9fb0b8, timber: 0x94603c, gutters: 0xb9c0c0 }, near = (value, target) => Math.abs(value - target) < 0.03;
  const [W, E, N, S] = [-0.95, 12.85, -9.2, 1.48];
  roofing([[plan([[W, N], [RIDGE, N], [RIDGE, S], [W, S]]), on(west), "zinc", STEEL], [plan([[RIDGE, N], [E, N], [E, S], [RIDGE, S]]), on(east), "zinc", STEEL]], down, look);
  const [AW, AE, AN, WALL] = [-0.77, 8.82, -11.65, BACK - 0.01], wall = (p) => near(across(p), WALL) || (near(along(p[0], p[2]), WEST - 0.01) && across(p) > WALL);
  roofing([[plan([[WEST - 0.01, WALL], [WEST - 0.01, -7.6], [AW, -7.6], [AW, AN], [CREST, AN], [CREST, WALL]]), on(annexWest), "zinc", STEEL], [plan([[CREST, WALL], [CREST, AN], [AE, AN], [AE, WALL]]), on(annexEast), "zinc", STEEL]], down, { ...look, skip: (a, b) => wall(a) && wall(b) });
  const [LE, LN, LS, IN] = [14.35, -8.45, -4.05, EAST + 0.01];
  roofing([[plan([[IN, LN], [LE, LN], [LE, LS], [IN, LS]]), on(lean), "zinc", STEEL]], down, { ...look, skip: (a, b) => near(along(a[0], a[2]), IN) && near(along(b[0], b[2]), IN) });

  // Folded verges, ridge caps, waves of the boards under them.
  const verge = (height, v, a, b, out) => { plank("paint", point(a, v + out * 0.02, height(a) - 0.02), point(b, v + out * 0.02, height(b) - 0.02), 0.05, 0.13, VERGE); waves((u) => point(u, v + out * 0.012, height(u)), a, b, 0.19); };
  for (const [v, out] of [[N, -1], [S, 1]]) { verge(west, v, W, RIDGE, out); verge(east, v, E, RIDGE, out); }
  verge(annexWest, AN, AW, CREST, -1); verge(annexEast, AN, AE, CREST, -1);
  verge(lean, LN, IN, LE, -1); verge(lean, LS, IN, LE, 1);
  for (const [u, a, b, y] of [[RIDGE, N, S, roof(RIDGE)], [CREST, AN, WALL, annex(CREST)]]) for (const s of [-1, 1]) plank("paint", point(u + 0.09 * s, a - 0.02, y - 0.012), point(u + 0.09 * s, b + (b > 0 ? 0.02 : 0), y - 0.012), 0.2, 0.012, VERGE);
  // Purlins as far as the verges.
  for (const u of [0.62, 1.86, 3.1, 4.5, RIDGE, 7.4, 8.7, 10.05, 11.2]) for (const [a, b] of [[-0.1, S - 0.12], [BACK + 0.1, N + 0.12]]) beam("timber", point(u, a, roof(u) - 0.27), point(u, b, roof(u) - 0.27), 0.17, wood(BEAM, Math.round(u * 2)), false, 0.22);
  for (const u of [2, CREST]) beam("timber", point(u, -11.05, annex(u) - 0.27), point(u, AN + 0.12, annex(u) - 0.27), 0.17, BEAM, false, 0.22);

  // Folded stops above the eaves, two bars on each slope.
  const place = (v, u, y) => point(u, v, y);
  snowStops(place, (u) => roof(u), RIDGE, [N + 0.3, S - 0.3], [-0.55, 0, 11.85, 12.4]);
  snowStops(place, (u) => annex(u), CREST, [AN + 0.3, WALL - 0.3], [-0.4, 0.15, 7.9, 8.4]);
  snowStops(place, (u) => lean(u), IN - 1, [LN + 0.25, LS - 0.25], [13.55, 14]);
  const bar = (height, u, a, b) => {
    beam("iron", point(u, a, height(u) + 0.14), point(u, b, height(u) + 0.14), 0.022, 0x76828a, true);
    for (let k = 0, n = Math.round((b - a) / 1.6); k <= n; k++) { const v = mix(a + 0.1, b - 0.1, k / n), s = Math.sign(height(u + 0.1) - height(u)); beam("iron", point(u + 0.12 * s, v, height(u + 0.12 * s)), point(u, v, height(u) + 0.15), 0.012, 0x76828a, true); }
  };
  for (const u of [0.95, 3.35, 9.5, 11.4]) bar(roof, u, N + 0.25, S - 0.25);
  bar(annex, 1.1, AN + 0.3, WALL - 0.3);

  chimneys();
  // Rain pipes: from the corners of the eaves to the walls, on the small roof, beside the gate.
  const pipe = (shade, ...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.045, shade, true); };
  const soil = (u, v) => { const [x, z] = peachAt(u, v); return ground(x, z) - 0.05; };
  pipe(PIPE, point(W - 0.04, -7.3, west(W) - 0.14), point(WEST - 0.1, -7.3, 66.45), point(WEST - 0.1, -7.3, soil(WEST - 0.1, -7.3)));
  pipe(0x4f5557, point(E + 0.04, -4.35, east(E) - 0.14), point(E - 0.05, -4.35, 67), point(E - 0.05, -4.35, lean(E - 0.05) + 0.05));
  pipe(PIPE, point(E + 0.04, -8.9, east(E) - 0.14), point(11.43, BACK - 0.1, 66.6), point(11.43, BACK - 0.1, soil(11.43, BACK - 0.1)));
  pipe(PIPE, point(AE + 0.04, -8.5, annexEast(AE) - 0.14), point(8.95, BACK - 0.1, 64.65), point(8.95, BACK - 0.1, soil(8.95, BACK - 0.1)));
  pipe(PIPE, point(LE + 0.04, LN + 0.12, lean(LE) - 0.12), point(LOWER + 0.13, -8.24, 64.95), point(LOWER + 0.13, -8.24, soil(LOWER + 0.13, -8.24)));
}

/** Dark cast chimney under its raised cap, light one with a flat cap. */
function chimneys() {
  const put = (material, u, v, y0, y1, w, d, shade) => { const [x, z] = peachAt(u, v); box(material, x, (y0 + y1) / 2, z, w, y1 - y0, d, YAW, shade); };
  put("aged", 4.33, -0.3, 69, 70.98, 0.48, 0.48, 0x6f6a62);
  put("paint", 4.33, -0.3, 70.98, 71.05, 0.62, 0.62, 0x4a4642);
  put("plaster", 7.68, -0.3, 69, 70.95, 0.44, 0.44, 0xcfc4ae);
  put("paint", 7.68, -0.3, 70.95, 71.02, 0.58, 0.58, 0x9a9183);
  for (const [u, top, shade] of [[4.33, 71.05, 0x4a4642], [7.68, 71.02, 0x9a9183]]) {
    for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) put("paint", u + a, -0.3 + b, top, top + 0.24, 0.07, 0.07, shade);
    put("paint", u, -0.3, top + 0.24, top + 0.3, 0.6, 0.6, shade);
  }
}

export function addPeachChalet() {
  const slat = sawnSlat();
  southFront(slat);
  westSide();
  back();
  garage();
  eastSide(slat);
  slat.dispose();
  gardenTerrace();
  roofs();
  addPeachWoodpiles();
}
