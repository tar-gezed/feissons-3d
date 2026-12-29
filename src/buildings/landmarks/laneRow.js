// Row of three joined houses above the lane, 60 on the plan: beige house under folded steel, old house with its boards and
// carved balcony, white house under a dark roof. Six panoramas of October 2024 (CWw02z, MKbOq9, l5l04W, jbYfT3, LazO7P, KVqp8K)
// solved together on the corners of the LiDAR roofs, within 1 degree; south front completed from the aerial panorama DJI_0114.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { flushDoor, letterBox, meterBox, standing } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { fallenRender, pierceWall } from "../openings.js";
import { beam, facadePanel, fittedBalcony, fixtureBox, object, openGlazing, paneWindow, plank, polygonSurface, segment, setDoor, sawnBoard } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { roofStack, roofWindow } from "../roofFittings.js";
import { bareStones, curvedEdge, mortaredRubble, rubbleWall } from "../stonework.js";
import { wallLantern } from "../wallLantern.js";
import { weatheredBoards } from "../weatheredBoards.js";

const { side, wall } = houseKit((x, z) => [x, z]);
const slope = (a, b, c) => (x, z) => a * (x + 85) + b * (z - 20) + c;
// Roof planes fitted on the LiDAR, 3 cm off at most.
const [UW, UE] = [slope(0.4766, -0.0147, 68.28), slope(-0.4998, 0.2031, 67.524)], [MW, ME] = [slope(0.4568, -0.0022, 67.332), slope(-0.4002, -0.0557, 66.686)], [LW, LE] = [slope(0.4143, 0.0416, 65.343), slope(-0.4132, -0.0405, 65.894)];
const upper = (x, z) => Math.min(UW(x, z), UE(x, z)), middle = (x, z) => Math.min(MW(x, z), ME(x, z)), lower = (x, z) => Math.min(LW(x, z), LE(x, z));
// Corners of the walls, along the lane from south to north, then behind.
const L = { se: [-78.2, 36.57], ne: [-78.86, 29.12], sw: [-94.0, 35.05], nw: [-93.15, 29.0] };
const M = { se: [-79.05, 29.12], ne: [-80.07, 19.22], sw: [-93.15, 29.0], nw: [-92.2, 19.25] };
const U = { se: [-79.83, 19.22], step: [-82.11, 13.67], notch: [-83.22, 13.68], ne: [-84.94, 9.65], nw: [-91.6, 9.2], sw: [-92.1, 19.25] };
const lit = (hex, gain) => color(hex).multiplyScalar(gain);
const WHITE = 0xe0d3ba, BEIGE = 0xc6a888, OCHRE = 0xc9b99a, CONCRETE = 0xb4b0a6, SHUTTER = 0x83594a, DARK = 0x4b382d;
const PIER = [0xcdbf9f, 0xbab09a, 0xdac59b, 0xada58f, 0xc6ac82, 0xc0b69f].map((hex) => color(hex).multiplyScalar(1.35));
const PLUM = [0x84665b, 0xa08074], OLD = [0x6b4233, 0x7d4e3d], BLACKENED = [0x6b523d, 0x7a5e48], CARVED = lit(0xc98d56, 1.5), DECK = 57.3;

const onWall = (a, b, roof) => (t) => roof(mix(a[0], b[0], t), mix(a[1], b[1], t));
/** Where a gable meets the ridge, on the axis used by `wall`. */
function ridge(a, b, west, east) {
  const d = (t) => onWall(a, b, west)(t) - onWall(a, b, east)(t), t = d(0) / (d(0) - d(1));
  return mix(a[1], b[1], t);
}
/** Old boards from `low` to the roof; the dark of the loft shows between them. */
function boards(e, a, b, roof, from, to, low, tones, options) {
  const h = onWall(a, b, roof), end = Math.min(to, e.len), high = (u) => h(u / e.len) - 0.07;
  facadePanel(e, "paint", from, end, low + 0.06, low + 0.06, high(from), high(end), color(0x211b17));
  weatheredBoards(e, from, end, () => low, high, tones, options);
}
const glass = (e, u0, u1, y0, y1, shade = DARK) => openGlazing(e, (u0 + u1) / 2, (y0 + y1) / 2, u1 - u0 - 0.12, y1 - y0 - 0.12, shade, true);
/** Shutter leaf fixed open against the wall, on its two iron straps. */
function leaf(e, u0, u1, y0, y1, shade = SHUTTER) {
  closedShutters(e, (u0 + u1) / 2, (y0 + y1) / 2, u1 - u0, y1 - y0, shade, { leaves: 1 });
}
/** Leaves folded back beside the window drawn by `glass` with the same figures: closed, they cover it. */
const beside = (e, u0, u1, y0, y1, sides, fold = 1) => openShutters(e, u0, u1, y0 + 0.045, y1, SHUTTER, { sides, fold });
/** Opening under a low arch, pierced in the wall by `pierceWall`: its feet at u0 and u1, its crown at y1. */
const arched = (u0, u1, y0, y1, rise, depth, reveal) => ({ u0, u1, y0, y1, rise, arch: "flat", depth, reveal: color(reveal), solid: true });
/** Joinery that closes an `arched` opening behind its reveal: planks under the arch, then glazed `leaves` (shares of the width) over panels as high as `panel`. */
function archedJoinery(e, { u0, u1, y0, y1, rise, depth }, { wood, head = wood, leaves, panel = 0, bar = 0.075 }) {
  const n = 9, spring = y1 - rise, m = (u0 + u1) / 2, back = -depth + 0.01, at = (k) => mix(u0, u1, k / n), top = (k) => spring + rise * (1 - (2 * k / n - 1) ** 2);
  for (let k = 0; k < n; k++) facadePanel(e, "timber", at(k), at(k + 1), spring - 0.02, spring - 0.02, top(k) + 0.05, top(k + 1) + 0.05, color(head).multiplyScalar(0.92 + 0.05 * (k % 3)), back);
  const rail = (u, y, w, h, d = 0.03) => fixtureBox(e, "timber", u, y, back + d, w, h, 0.055, wood);
  rail(m, spring - bar / 2, u1 - u0, bar, 0.045);
  let from = u0;
  for (const share of leaves) {
    const to = from + (u1 - u0) * share, c = (from + to) / 2, inner = to - from - 2 * bar, high = spring - bar, foot = y0 + panel;
    for (const u of [from + bar / 2, to - bar / 2]) rail(u, (y0 + high) / 2, bar - 0.006, high - y0);
    rail(c, high - bar / 2, inner, bar);
    rail(c, foot + bar / 2, inner, bar);
    fixtureBox(e, "glass", c, (foot + bar + high - bar) / 2, back + 0.02, inner, high - foot - 2 * bar, 0.012, 0x5f676b);
    if (panel) { rail(c, y0 + 0.06, inner, 0.12); fixtureBox(e, "timber", c, y0 + panel / 2 + 0.03, back + 0.014, inner, panel - 0.06, 0.03, color(wood).multiplyScalar(0.82)); }
    from = to;
  }
}
/** Frame and pane at the back of a straight opening pierced in the wall. */
function framedPane(e, { u0, u1, y0, y1, depth }, wood) {
  const back = -depth + 0.03, bar = 0.065, [m, h] = [(u0 + u1) / 2, (y0 + y1) / 2];
  fixtureBox(e, "glass", m, h, back - 0.01, u1 - u0, y1 - y0, 0.012, 0x5f676b);
  for (const u of [u0 + bar / 2, u1 - bar / 2]) fixtureBox(e, "timber", u, h, back, bar, y1 - y0, 0.06, wood);
  for (const y of [y0 + bar / 2, y1 - bar / 2]) fixtureBox(e, "timber", m, y, back, u1 - u0 - 2 * bar, bar, 0.06, wood);
}

/**
 * Planks of the balcony (l5l04W, MKbOq9): each has one edge sawn in points, the other in the stem of a lyre whose scrolls bite into the wood, a comma pierced
 * between them. Two neighbours are mirrored: together they draw the lyres and the spindles. Outline read on the panorama, in metres from the stem.
 */
const PLANK = { width: 0.209, foot: 0.09, head: 0.925 };
function scrollPlanks() {
  const middle = 0.609, up = (line) => [...line, ...line.slice().reverse().map(([x, y]) => [x, 2 * middle - y])], W = PLANK.width;
  const stem = up([[0.004, 0.155], [0.004, 0.33], [0.02, 0.334], [0.006, 0.385], [0.017, 0.42], [0.005, 0.455], [0.005, 0.503], [0.02, 0.49], [0.05, 0.462], [0.07, 0.442], [0.084, 0.44], [0.076, 0.42], [0.092, 0.404], [0.101, 0.386], [0.092, 0.374], [0.078, 0.387], [0.07, 0.375], [0.084, 0.36], [0.104, 0.358], [0.12, 0.378], [0.124, 0.404], [0.115, 0.436], [0.096, 0.466], [0.066, 0.497], [0.036, 0.52], [0.012, 0.53]]);
  const points = up([[W - 0.004, 0.155], [W - 0.004, 0.33], [W - 0.044, 0.334], [W - 0.024, 0.357], [W - 0.011, 0.386], [W - 0.012, 0.415], [W - 0.022, 0.452], [W - 0.034, 0.478], [W - 0.038, 0.488], [W - 0.012, 0.504], [W - 0.022, 0.528], [W - 0.027, 0.56]]);
  const foot = [[W - 0.024, 0.153], [W - 0.032, 0.166], [W - 0.046, 0.166], [W - 0.052, 0.15], [W - 0.074, 0.13], [W / 2 + 0.012, 0.112], [W / 2, 0.09], [W / 2 - 0.012, 0.112], [0.074, 0.13], [0.052, 0.15], [0.046, 0.166], [0.032, 0.166], [0.024, 0.153]];
  const comma = [[0.104, 0.668], [0.089, 0.642], [0.08, 0.605], [0.087, 0.572], [0.105, 0.548], [0.129, 0.544], [0.135, 0.562], [0.118, 0.566], [0.111, 0.584], [0.122, 0.596], [0.112, 0.628]];
  return [1, -1].map((turn) => {
    const unit = ([x, y]) => new T.Vector2(turn * (x / W - 0.5), (y - PLANK.foot) / (PLANK.head - PLANK.foot) - 0.5), shape = new T.Shape([...stem, ...[[0.004, PLANK.head], [W - 0.004, PLANK.head]], ...points.slice().reverse(), ...foot].map(unit));
    shape.holes.push(new T.Path(comma.map(unit)));
    return sawnBoard(shape);
  });
}

/** One length of the board under the deck, its lower edge sawn in waves and teeth; the grain runs along it. */
const WAVE = 0.62;
function waveBoard() {
  const edge = [[0, 0.785], [0.02, 0.8], [0.035, 0.05], [0.06, 0.95], [0.085, 0.12], [0.11, 0.98], [0.14, 0.95], [0.17, 0.75], [0.22, 0.66], [0.28, 0.7], [0.36, 0.84], [0.44, 0.9], [0.5, 0.88], [0.525, 0.76], [0.55, 0.88], [0.62, 0.9], [0.7, 0.8], [0.8, 0.68], [0.88, 0.66], [0.94, 0.78], [0.965, 1], [1, 1]].map(([x, y], k) => [x - 0.5, 0.5 - (k === 2 || k === 4 ? 0.8 : y)]);
  const board = sawnBoard(new T.Shape([[-0.5, 0.5], ...edge, [0.5, 0.5]].map(([x, y]) => new T.Vector2(x, y)))), { uv } = board.attributes;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), uv.getX(i));
  return board;
}

/** Carved guard from `a` to `b`: square posts notched at three heights, sawn planks, moulded rail, waved board under the deck. */
function carvedGuard({ planks, wave }, a, b, bays, floor) {
  const e = segment(a, b, -1), wood = (k) => color(CARVED).multiplyScalar(0.88 + 0.2 * noise(k * 3.7 + e.len)), post = 0.17;
  fixtureBox(e, "timber", e.len / 2, floor + 1.0, 0, e.len + 0.16, 0.05, 0.18, wood(1));
  fixtureBox(e, "timber", e.len / 2, floor + 0.948, 0, e.len, 0.054, 0.09, wood(2));
  const at = (k) => mix(post / 2, e.len - post / 2, k / bays);
  for (let k = 0; k <= bays; k++) {
    let y = floor + 0.02;
    for (const [h, w] of [[0.05, 0.15], [0.21, post], [0.02, 0.14], [0.2, post], [0.02, 0.14], [0.2, post], [0.02, 0.14], [0.235, post]]) { fixtureBox(e, "timber", at(k), y + h / 2, 0, w, h, w, wood(k + 5)); y += h; }
    if (k === bays) continue;
    const from = at(k) + post / 2, span = at(k + 1) - post / 2 - from, n = 2 * Math.max(1, Math.round(span / PLANK.width / 2));
    for (let i = 0; i < n; i++) {
      const [x, y, z] = e.at(from + (span * (i + 0.5)) / n, floor + (PLANK.foot + PLANK.head) / 2, 0.012);
      object(planks[i % 2], "timber", x, y, z, span / n, PLANK.head - PLANK.foot, 0.027, e.yaw, wood(k * 9 + i));
    }
  }
  const n = Math.max(1, Math.round(e.len / WAVE));
  for (let k = 0; k < n; k++) { const [x, y, z] = e.at((e.len * (k + 0.5)) / n, floor - 0.145, 0.045); object(wave, "timber", x, y, z, e.len / n, 0.21, 0.034, e.yaw, color(0xb8713f).multiplyScalar(1.5)); }
}

function whiteHouse() {
  // Front on the lane: arched door, windows between their open shutters, dark cladding under the eaves.
  const e = wall(L.se, L.ne, -1, lower, [[3.2, [[61.25, "plaster", WHITE]]], [99, [[59.8, "plaster", WHITE]]]]);
  boards(e, L.se, L.ne, lower, 0, 3.2, 61.18, PLUM, { width: 0.115, seed: 3, ragged: 0 });
  boards(e, L.se, L.ne, lower, 3.2, 99, 59.72, PLUM, { width: 0.115, seed: 31, depth: 0.05, ragged: 0, holes: [[6.7, 7.1, 59.78, 60.2]] });
  glass(e, 6.68, 7.12, 59.76, 60.2);
  for (const [a, b, y0, y1] of [[4.77, 5.14, 58.5, 58.94], [4.77, 5.14, 56.68, 57.1]]) glass(e, a, b, y0, y1);
  // Undivided panes in brown frames; the window over the arch has a leaf of its own width on each side (MKbOq9).
  for (const [a, b, y0, y1] of [[2.33, 3.05, 57.52, 58.68], [0.7, 1.38, 60.2, 61.14], [2.45, 3.12, 60.2, 61.14]]) paneWindow(e, (a + b) / 2, (y0 + y1) / 2, b - a, y1 - y0, { columns: 1, frame: DARK, pane: 0x5a6268 });
  for (const a of [1.36, 3.16]) leaf(e, a, a + 0.74, 57.5, 58.68);
  beside(e, 0.7, 1.38, 60.2, 61.14, "right", 2);
  beside(e, 2.45, 3.12, 60.2, 61.14, "left", 2);
  const sill = 53.76;
  setDoor(e, 1.765, sill, 2.23, 56.06 - sill, 0x9c6a4c);
  fixtureBox(e, "plaster", 1.77, sill - 0.3, 0.05, 2.4, 0.6, 0.18, CONCRETE);
  // Relieving arch of thin rough stones on edge, a little proud of the render, each with its own length (MKbOq9, 49FxC9).
  const [u, y, r] = [1.74, 55.05, 1.57], half = Math.asin(1.25 / 1.57), ragged = (s) => 0.02 * Math.sin(s * 31) + 0.025 * Math.sin(s * 57 + 1);
  const arch = (s, up, out) => { const a = -half + s / r, l = r + up; return e.at(u + l * Math.sin(a), y + l * Math.cos(a), out + 0.004); };
  mortaredRubble({ length: 2 * half * r, low: (s) => 0.012 + 0.5 * ragged(s + 3), high: (s) => 0.33 + ragged(s), place: arch, tones: [0xd8d3c6, 0xc3bfb4, 0xb3b1a8, 0xcfc4ad, 0xa7a9a5].map((hex) => color(hex).multiplyScalar(1.3)), size: [0.088, 0.33], joint: 0.006, proud: 0.055, seed: 60 });
  // Lantern under its crown, board of the house on the render beside it.
  wallLantern(e, u, 56.7, { reach: 0.3, drop: 0.09, bar: 0.016, high: 0.23, sides: 4, hat: "chapel", iron: 0x4a534c, coat: "paint" });
  signBoard("lePariou", e, 2.42, 56.16, 0.026, { thick: 0.022 });
  flushDoor(e, 6.65, 55.82, 0.015, 0.48, 0.48, 0xcfccc2);
  // Low wall that holds the bank beside the ramp, letter box on its post.
  rubbleWall([[-78.4, 33.42], [-76.7, 33.3]], { width: 0.34, shade: 0xa39e92, seed: 60, topAt: (x) => mix(54.42, 54.1, (x + 78.4) / 1.7) });
  const post = e.at(3.75, 0, 0.75), foot = ground(post[0], post[2]);
  beam("iron", [post[0], foot - 0.1, post[2]], [post[0], foot + 0.4, post[2]], 0.045, 0x9a9b96);
  letterBox(standing(post[0], post[2], Math.atan2(e.normal[0], e.normal[1])), 0, foot + 0.55, -0.14, { wide: 0.4, high: 0.3, deep: 0.28, shade: 0xcac3b2 });
  // South front: six shuttered windows, boards and loggia under the gable, two blind arches at the foot.
  const s = southWall(), rake = onWall(L.se, L.sw, lower);
  // Purlins that carry the overhang of the gable (49FxC9, CWw02z).
  for (const u of [0.35, 1.75, 3.15, 4.55, 5.95, 7.3, 8.7, 10.1, 11.5, 12.9, 14.3, 15.6]) {
    const y = rake(u / s.len) - 0.24;
    plank("timber", s.at(u, y, -0.05), s.at(u, y, 0.98), 0.13, 0.19, 0xb5785a);
  }
  for (const [a, b, y0, y1] of [[0.79, 1.41, 57.45, 58.62], [2.55, 3.15, 57.45, 58.62], [5.36, 5.76, 57.97, 58.42], [6.6, 7.2, 57.45, 58.62], [7.75, 8.45, 57.45, 58.62], [10.45, 11.05, 57.45, 58.62], [2.86, 3.46, 60.17, 61.06], [10.2, 10.8, 60.03, 61.06], [11.7, 12.1, 60.62, 61.02], [13.63, 14.2, 60.17, 61.06]]) glass(s, a, b, y0, y1);
  for (const [a, b, sides] of [[0.79, 1.41, "right"], [2.55, 3.15, "right"], [6.6, 7.2, "left"], [7.75, 8.45, "right"], [10.45, 11.05, "left"]]) beside(s, a, b, 57.45, 58.62, sides);
  beside(s, 5.36, 5.76, 57.97, 58.42, "left");
  beside(s, 12.8, 13.55, 56.38, 58.62, "left");
  glass(s, 5.57, 7.48, 60.17, 61.08);
  glass(s, 5.68, 7.4, 61.8, 63.85, 0x6b4738);
  glass(s, 9.0, 10.66, 62.5, 63.6, 0x6b4738);
  fixtureBox(s, "plaster", 9.83, 62.42, 0.1, 1.9, 0.08, 0.2, 0xd8d2c4);
  fittedBalcony(s, 6.54, 61.78, 2.1, 0.55, 0x8a5a40, null, false, "timber", false);
  glass(s, 2.34, 3.06, 54.72, 55.92);
  beside(s, 2.34, 3.06, 54.72, 55.92, "right");
  // Balcony on two posts at the south-west corner, its French window.
  glass(s, 12.8, 13.55, 56.38, 58.62);
  fittedBalcony(s, 13.3, 56.33, 7.2, 1.62, 0xa8694a, null, false, "timber", false);
  for (const u of [10.0, 13.3, 16.6]) {
    const p = s.at(u, 0, 1.45), q = s.at(u, 0, 1.45);
    beam("timber", [p[0], ground(p[0], p[2]) - 0.1, p[2]], [q[0], 56.2, q[2]], 0.15, 0x9c5f42);
    if (u < 16) beam("timber", s.at(u, 55.2, 0.03), s.at(u, 56.2, 1.2), 0.11, 0x9c5f42);
  }
  // Garden side, hidden from the lane.
  const w = wall(L.sw, L.nw, 1, lower, all([99, "plaster", WHITE]));
  for (const u of [1.4, 4.2]) { glass(w, u - 0.35, u + 0.35, 57.45, 58.62); beside(w, u - 0.35, u + 0.35, 57.45, 58.62, "right"); }
}

/** South wall of the white house with its two shallow blind arches. */
function southWall() {
  const e = side(L.se, L.sw, 1), roof = onWall(L.se, L.sw, lower), low = (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; }, shade = color(WHITE), BACK = -0.24;
  const t = ridge(L.se, L.sw, LW, LE), peak = ((t - L.se[1]) / (L.sw[1] - L.se[1])) * e.len, FOOT = 61.1;
  const panel = (a, b, y0, y1, z0, z1, shift = 0) => facadePanel(e, "plaster", a, b, y0, y1, z0, z1, shade, shift);
  const arches = [[6.5, 10.3, 56.0], [11.2, 15.0, 55.96]], RISE = 1.55;
  let u = 0;
  for (const [a, b, crown] of [...arches, [e.len, e.len, 0]]) {
    // Plain wall up to the boards, or to the roof at both ends.
    for (const [p, q] of [[u, Math.min(a, 2.07)], [Math.max(u, 2.07), Math.min(a, 14.3)], [Math.max(u, 14.3), a]]) {
      if (q - p < 0.02) continue;
      const free = p < 2 || p >= 14.29;
      panel(p, q, low(p), low(q), free ? roof(p / e.len) - 0.05 : FOOT, free ? roof(q / e.len) - 0.05 : FOOT);
    }
    if (a === b) break;
    const n = 12, cuts = Array.from({ length: n + 1 }, (_, k) => mix(a, b, k / n)), arc = (v) => crown - RISE * (1 - Math.sqrt(Math.max(0, 1 - ((2 * v - a - b) / (b - a)) ** 2)));
    for (let k = 1; k <= n; k++) {
      const [p, q] = [cuts[k - 1], cuts[k]], [h0, h1] = [arc(p), arc(q)], free = p >= 14.29, top = (v) => (free ? roof(v / e.len) - 0.05 : FOOT);
      panel(p, q, h0, h1, top(p), top(q));
      panel(p, q, low(p), low(q), h0, h1, BACK);
      const soffit = [e.at(p, h0, 0), e.at(q, h1, 0), e.at(q, h1, BACK), e.at(p, h0, BACK)];
      getBuildingContext().batches.plaster.quad(...soffit, shade);
    }
    for (const [v, out] of [[a, 1], [b, -1]]) {
      const [f, g] = [e.at(v, 0, 0), e.at(v, 0, BACK)], jamb = segment([g[0], g[2]], [f[0], f[2]], out);
      facadePanel(jamb, "plaster", 0, jamb.len, low(v), low(v), arc(v), arc(v), shade);
    }
    u = b;
  }
  const mid = (arches[0][0] + arches[0][1]) / 2;
  fixtureBox(e, "glass", mid - 0.15, 55.35, BACK + 0.02, 0.56, 0.56, 0.03, 0x3a4042);
  for (let k = -1; k < 2; k++) beam("iron", e.at(mid - 0.15 + k * 0.15, 55.07, BACK + 0.06), e.at(mid - 0.15 + k * 0.15, 55.63, BACK + 0.06), 0.022, 0x4d4a44);
  fixtureBox(e, "glass", 13.1, 55.35, BACK + 0.02, 0.56, 0.5, 0.03, 0x3a4042);
  const h = (v) => roof(v / e.len) - 0.07, tones = [0x744b3c, 0x8a5644];
  for (const [from, to, seed] of [[2.07, peak, 7], [peak, 14.3, 90]]) weatheredBoards(e, from, to, () => FOOT - 0.07, h, tones, { width: 0.17, seed, ragged: 0, holes: [[5.68, 7.4, 61.8, 63.85], [9.0, 10.66, 62.5, 63.6]] });
  return e;
}

function oldHouse(sawn) {
  const [a, b] = [M.se, M.ne], e = side(a, b, -1), { batches } = getBuildingContext();
  const low = (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; }, lime = batches.aged ? "aged" : "plaster", rubble = batches.limed ? "limed" : "stone", BAY = [1.32, 4.88], HEAD = 57.02, DEPTH = -0.8;
  const panel = (material, s, t, y0, y1, shade, shift = 0) => facadePanel(e, material, s, t, ...(typeof y0 === "function" ? [y0(s), y0(t)] : [y0, y0]), ...(typeof y1 === "function" ? [y1(s), y1(t)] : [y1, y1]), color(shade), shift);
  // Storey of the garage: dry masonry, bay between its concrete jambs.
  panel("stone", 0, BAY[0], low, DECK, 0xa9a396);
  for (let k = 0; k < 4; k++) panel("stone", mix(BAY[1], e.len, k / 4), mix(BAY[1], e.len, (k + 1) / 4), low, DECK, 0xa9a396);
  panel("plaster", ...BAY, HEAD, DECK, CONCRETE);
  for (const [u, out] of [[BAY[0], 1], [BAY[1], -1]]) {
    const [f, g] = [e.at(u, 0, 0), e.at(u, 0, DEPTH)], jamb = segment([g[0], g[2]], [f[0], f[2]], out);
    facadePanel(jamb, "plaster", 0, jamb.len, 54.6, 54.6, HEAD, HEAD, color(CONCRETE));
  }
  polygonSurface([e.at(BAY[0], 0, 0), e.at(BAY[1], 0, 0), e.at(BAY[1], 0, DEPTH), e.at(BAY[0], 0, DEPTH)].map(([x, , z]) => [x, z]), batches.plaster, color(CONCRETE), () => HEAD, true);
  panel("paint", BAY[0], 4.02, 54.7, HEAD, 0x565e60, DEPTH);
  panel("plaster", 4.02, BAY[1], 54.7, HEAD, CONCRETE, DEPTH);
  for (let k = 1; k < 5; k++) { const p = e.at(BAY[0], 54.9 + k * 0.43, DEPTH + 0.01), q = e.at(4.02, 54.9 + k * 0.43, DEPTH + 0.01); beam("paint", p, q, 0.02, 0x3a4041); }
  // Pier of rough stones against the white house, thicker at its foot: the stones of the corner show on both faces.
  const pier = curvedEdge([[-78.95, 29.06], [-78.27, 29.06], [-78.29, 28.06], [-79.2, 28.06]], -1), head = DECK - 0.24;
  mortaredRubble({ length: pier.len, corners: [0.68, 1.68], low: (s) => { const [x, , z] = pier.at(s, 0, 0.1); return Math.min(ground(x, z), head - 1) - 0.15; }, high: () => head, place: (s, h, out) => pier.at(s, h, out + 0.045 * (head - h)), tones: PIER, mortar: 0x6d675c, size: [0.4, 0.125], joint: 0.02, proud: 0.04, seed: 61 });
  // Living floor: ochre roughcast worn down to the stones, old boards above.
  panel(rubble, 0, 1.5, DECK, 61.85, OCHRE);
  // Window between cement jambs, door under its wide stone arch, window behind its bars; the lime has left the stones bare beside them (l5l04W).
  const old = color(OCHRE), jamb = color(0xb6ae9e), window = { u0: 1.6, u1: 2.36, y0: 58.1, y1: 59.78, depth: 0.24, reveal: jamb }, door = arched(3.05, 4.87, DECK + 0.01, 60.0, 0.52, 0.32, 0xbdb096), barred = { u0: 6.44, u1: 7.2, y0: 58.02, y1: 59.8, depth: 0.27, reveal: jamb };
  const bare = [fallenRender(2.41, 3.0, 58.35, 59.72, 24, old), fallenRender(7.32, 8.68, 57.42, 58.95, 57, old)];
  pierceWall(e, lime, { from: 1.5, to: 5.4, low: DECK, high: 60.46, openings: [window, door, bare[0]], shade: old });
  pierceWall(e, lime, { from: 5.4, to: 8.75, low: DECK, high: 62.05, openings: [barred, bare[1]], shade: old });
  for (const [k, hole] of bare.entries()) bareStones(e, hole, { tones: [0xb3aa98, 0x9f978a, 0xc2b69e, 0x8e8a82, 0xb09a7c].map((hex) => lit(hex, 1.1)), mortar: 0xb5a88e, size: [0.23, 0.11], seed: 40 + k });
  panel(rubble, 8.75, e.len, DECK, 59.3, OCHRE);
  panel(lime, 8.75, e.len, 59.3, 62.05, OCHRE);
  boards(e, a, b, middle, 0, 1.5, 61.8, OLD, { width: 0.2, seed: 5 });
  boards(e, a, b, middle, 1.5, 5.4, 60.38, OLD, { width: 0.2, seed: 13, depth: 0.12 });
  boards(e, a, b, middle, 5.4, 99, 61.98, OLD, { width: 0.2, seed: 41 });
  framedPane(e, window, lit(0x7a3c30, 1.5));
  framedPane(e, barred, lit(0x7a3c30, 1.5));
  archedJoinery(e, door, { wood: lit(0xb0683a, 1.7), head: lit(0x7e3a2a, 1.5), leaves: [0.5, 0.5], panel: 0.5 });
  for (let k = 0; k < 4; k++) { const u = mix(barred.u0, barred.u1, (k + 1) / 5); beam("iron", e.at(u, barred.y0, -0.05), e.at(u, barred.y1, -0.05), 0.011, 0x5b5149, true); }
  for (const y of [58.32, 59.5]) beam("iron", e.at(barred.u0, y, -0.05), e.at(barred.u1, y, -0.05), 0.012, 0x5b5149, true);
  leaf(e, 7.33, 8.07, 60.75, 61.72, 0x7e3f33);
  // Overhang: a beam that follows the edge of the roof, on posts that stand on stubs coming out of the wall; struts under two of them (MKbOq9, b4DaA_).
  const reach = (u) => mix(1.78, 0.86, u / e.len), eave = (u) => { const [x, , z] = e.at(u, 0, reach(u)); return middle(x, z) - 0.29; }, dark = (k) => lit(0x755644, 1.05 + 0.25 * noise(k * 5.3));
  beam("timber", e.at(-0.75, eave(-0.75), reach(-0.75)), e.at(9.75, eave(9.75), reach(9.75)), 0.2, dark(1), false, 0.22);
  for (const [k, [u, stub, foot, arms]] of [[0.16, 62.0, 60.0, [1]], [5.42, 62.2, 60.95, [-1, 1]], [9.25, 62.3, null, [-1]]].entries()) {
    const d = reach(u), knee = Math.min(0.62, (eave(u) - stub) * 0.55);
    beam("timber", e.at(u, stub, -0.06), e.at(u, stub, d + 0.2), 0.24, dark(k + 2));
    beam("timber", e.at(u, stub + 0.11, d), e.at(u, eave(u) - 0.09, d), 0.16, dark(k + 6));
    for (const s of arms) beam("timber", e.at(u, eave(u) - 0.12 - knee, d), e.at(u + s * knee, eave(u + s * knee) - 0.08, reach(u + s * knee)), 0.11, dark(k + s + 9));
    if (foot) beam("timber", e.at(u, foot, 0.04), e.at(u, stub - 0.08, d - 0.12), 0.17, dark(k + 12));
  }
  // Four rafters and three laths, what is left of a canopy over the door.
  const shed = (d) => 60.98 - 0.4 * d;
  for (const [k, u] of [0.35, 1.15, 1.95, 2.75].entries()) plank("timber", e.at(u, shed(-0.05), -0.05), e.at(u, shed(1.02), 1.02), 0.1, 0.16, lit(0x8d7860, 1.05 + 0.2 * noise(k * 7.7)));
  for (const [k, d] of [0.3, 0.6, 0.92].entries()) plank("timber", e.at(0.12 + 0.06 * k, shed(d) + 0.1, d), e.at(3.2 - 0.05 * k, shed(d) + 0.1, d), 0.1, 0.045, lit(0xa08a70, 1.05 + 0.2 * noise(k * 3.1)));
  // Balcony: open at its upper end, level with the lane.
  const S = [-76.92, 28.05], N = [-78.2, 19.12], back = [e.at(0.95, 0, 0), e.at(e.len - 0.02, 0, 0)].map(([x, , z]) => [x, z]), wood = lit(0xb08a66, 1.35);
  const planks = Math.round(Math.hypot(N[0] - S[0], N[1] - S[1]) / 0.145);
  for (let k = 0; k < planks; k++) {
    const t = (k + 0.5) / planks, across = (p, q, y) => [mix(p[0], q[0], t), y, mix(p[1], q[1], t)];
    plank("timber", across(S, N, DECK - 0.02), across(back[0], back[1], DECK - 0.02), 0.14, 0.04, wood.clone().multiplyScalar(0.86 + 0.26 * (((k * 7 + 2) % 6) / 5)));
  }
  carvedGuard(sawn, S, N, 6, DECK);
  carvedGuard(sawn, back[0], S, 1, DECK);
  const end = segment(N, back[1], -1);
  fixtureBox(end, "timber", end.len / 2, DECK - 0.1, 0, end.len, 0.2, 0.05, 0xb8713f);
  // Joists along the house, their ends out in the open to the south, on a cross beam held by a post and a brace.
  const honey = (k) => lit(0xb87845, 1.35 + 0.25 * noise(k * 4.1)), across = (t, s, y) => { const [p, q] = [[S, back[0]], [N, back[1]]].map(([f, g]) => [mix(f[0], g[0], t), mix(f[1], g[1], t)]); return [mix(p[0], q[0], s), y, mix(p[1], q[1], s)]; };
  for (const [k, t] of [0.1, 0.38, 0.66, 0.93].entries()) plank("timber", across(t, 0.004, DECK - 0.13), across(t, 0.985, DECK - 0.13), 0.11, 0.18, honey(k));
  plank("timber", [-78.62, DECK - 0.31, 27.62], [-77.02, DECK - 0.31, 27.62], 0.16, 0.18, honey(7));
  const sole = ground(-78.36, 27.62) - 0.1;
  beam("timber", [-78.36, sole, 27.62], [-78.36, DECK - 0.4, 27.62], 0.16, honey(8));
  beam("timber", [-78.33, 55.75, 27.62], [-77.24, DECK - 0.38, 27.62], 0.15, honey(9));
  // Dry wall that carries the balcony beyond the garage: it comes out of the house, turns, and dies in the bank of the lane (MKbOq9, CWw02z).
  const bend = curvedEdge([[4.86, 0.02], [5.2, 0.62], [5.65, 1.2], [6.3, 1.62], [7.2, 1.8], [9.6, 1.68]].map(([u, d]) => { const [x, , z] = e.at(u, 0, d); return [x, z]; }), -1);
  mortaredRubble({ length: bend.len, low: (s) => { const [x, , z] = bend.at(s, 0, 0.12); return Math.min(ground(x, z), DECK - 0.4) - 0.15; }, high: () => DECK - 0.215, place: (s, h, out) => bend.at(s, h, out + 0.05 * (DECK - h)), tones: PIER, mortar: 0x6d675c, size: [0.42, 0.13], joint: 0.02, proud: 0.04, seed: 91 });
  // Garden side.
  const w = wall(M.sw, M.nw, 1, middle, all([60.4, lime, OCHRE], [99, "timber", OLD[0]]));
  for (const u of [2.5, 6.8]) glass(w, u - 0.35, u + 0.35, 58.0, 59.2);
}

function beigeHouse() {
  const e = side(U.se, U.step, -1), low = (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; };
  // Window and door under low arches, in old dark frames behind their reveals (jbYfT3).
  const [x, , z] = e.at(1.1, 0, 0.3), sill = ground(x, z) + 0.02, bay = arched(0.19, 1.27, 59.62, 61.4, 0.26, 0.13, BEIGE), door = arched(0.41, 1.79, sill, 59.36, 0.28, 0.13, BEIGE), brown = lit(0x5a4434, 1.35);
  pierceWall(e, "plaster", { low, high: 63.86, openings: [bay, door], shade: color(BEIGE) });
  archedJoinery(e, bay, { wood: brown, leaves: [1], bar: 0.12 });
  archedJoinery(e, door, { wood: brown, leaves: [0.3, 0.36, 0.34], panel: 0.86, bar: 0.07 });
  boards(e, U.se, U.step, upper, 0, 99, 63.79, BLACKENED, { width: 0.15, seed: 17, depth: 0.02, holes: [[0.97, 4.03, 63.79, 64.05]] });
  for (const y of [62.93, 64.06]) fixtureBox(e, "timber", 2.5, y, 0.06, 3.1, 0.1, 0.1, 0x5a4436);
  for (const u of [0.98, 1.99, 3.01, 4.02]) fixtureBox(e, "timber", u, 63.5, 0.06, 0.14, 1.05, 0.1, 0x5a4436);
  for (const u of [1.48, 2.5, 3.52]) glass(e, u - 0.42, u + 0.42, 62.99, 63.98, 0x7a4f36);
  glass(e, 3.42, 3.92, 60.42, 61.22, DARK);
  glass(e, 3.75, 4.25, 58.46, 59.05, DARK);
  wall(U.step, U.notch, -1, upper, all([63.86, "plaster", BEIGE], [99, "timber", BLACKENED[0]]));
  const n = wall(U.notch, U.ne, -1, upper, all([63.95, "plaster", BEIGE]));
  boards(n, U.notch, U.ne, upper, 0, 99, 63.88, BLACKENED, { width: 0.15, seed: 61, depth: 0.03 });
  glass(n, 1.86, 2.5, 60.16, 61.2, DARK);
  glass(n, 1.9, 2.5, 62.86, 63.7, DARK);
  // North gable: old boards above the render, meter box and cable.
  const r = ridge(U.ne, U.nw, UW, UE), g = wall(U.ne, U.nw, -1, upper, all([64.75, "plaster", BEIGE]), { ridge: r }), peak = ((r - U.ne[1]) / (U.nw[1] - U.ne[1])) * g.len;
  for (const [from, to, seed] of [[0, peak, 23], [peak, 99, 70]]) boards(g, U.ne, U.nw, upper, from, to, 64.68, [0x7d7064, 0x5e4a3b], { width: 0.19, seed, dry: 0.5 });
  beam("timber", g.at(0.05, 64.62, 0.1), g.at(g.len - 0.05, 64.62, 0.1), 0.14, 0x5d4a3c);
  meterBox(g, 1.15, 60.3, { wide: 0.44, high: 0.5, deep: 0.06, shade: 0xc3b09c });
  beam("paint", g.at(0.28, 58.9, 0.03), g.at(0.25, 64.5, 0.03), 0.03, 0x57504a, true);
  const w = wall(U.nw, U.sw, -1, upper, all([63.0, "plaster", BEIGE], [99, "timber", BLACKENED[0]]));
  for (const u of [3.0, 7.2]) glass(w, u - 0.35, u + 0.35, 60.2, 61.35);
}

/** What stands out between two roofs: the upper gable above the lower one. */
function betweenRoofs() {
  for (const [a, b, over, under, material, shade] of [[[-79.83, 19.24], U.sw, upper, middle, "plaster", BEIGE], [M.se, M.sw, middle, lower, "timber", OLD[0]]]) {
    const e = side(a, b, 1), n = 12;
    for (let k = 0; k < n; k++) {
      const [s, t] = [k / n, (k + 1) / n], high = onWall(a, b, over), low = onWall(a, b, under);
      const [y0, y1, z0, z1] = [low(s) - 0.12, low(t) - 0.12, high(s) - 0.05, high(t) - 0.05];
      if (z0 > y0 && z1 > y1) facadePanel(e, material, s * e.len, t * e.len, y0, y1, z0, z1, color(shade));
    }
  }
}

function roofs() {
  const uv = ([x, y, z]) => [z * 0.28, x * 0.25 + y * 0.14], top = (west, east) => (z) => { const f = (x) => west(x, z) - east(x, z), k = f(-85) / (f(-84) - f(-85)); return [-85 - k, z]; };
  const [u, m, l] = [top(UW, UE), top(MW, ME), top(LW, LE)], dark = { fascia: 0x596063, timber: 0xb07a60, gutters: 0x9aa2a2 };
  roofing([
    [[u(9.25), [-83.95, 9.2], [-82.45, 13.25], [-81.65, 13.25], [-78.95, 19.6], u(19.55)], UE, "slate", 0x9b9f9f],
    [[u(19.55), [-93.2, 19.5], [-92.95, 8.8], u(9.25)], UW, "slate", 0x9b9f9f],
  ], uv, dark);
  roofing([
    [[m(19.3), [-79.05, 19.3], [-78.8, 20.0], [-76.15, 29.4], m(28.95)], ME, "tiles", 0x7b6e66],
    [[m(28.95), [-94.5, 28.65], [-93.2, 19.3], m(19.3)], MW, "tiles", 0x7b6e66],
  ], uv, dark);
  roofing([
    [[l(29.08), [-77.05, 29.13], [-76.75, 37.8], l(36.95)], LE, "slate", 0x686864],
    [[l(36.95), [-95.65, 35.95], [-94.65, 29.0], l(29.08)], LW, "slate", 0x686864],
  ], uv, dark);
  for (const [x, z, roof, height, width, shade] of [[-86.45, 10.5, UE, 1.95, 0.5, 0xcdbfae], [-89.4, 18.7, UW, 1.0, 0.75, 0x9d968c], [-86.7, 21.4, MW, 1.35, 0.7, 0xb9b3a6], [-87.35, 23.8, MW, 0.8, 0.45, 0xa8755c], [-87.65, 32.0, LW, 1.2, 0.7, 0xc9c1b2]])
    roofStack([x, z], roof(x, z) - 0.45, roof(x, z) + height, width, -0.1, shade);
  for (const [x, z, roof] of [[-82.8, 31.1, LE], [-80.9, 34.0, LE], [-91.35, 30.2, LW], [-91.5, 33.0, LW]]) roofWindow((a, b) => [b, a], z, x, (a, b) => roof(b, a), 0.85, 1.1);
  // Snow bars of the lower roof.
  for (const [x, dx, roof] of [[-81.7, 0.13, LE], [-79.1, 0.15, LE], [-90.6, 0.13, LW], [-93.9, 0.13, LW]]) {
    const p = (z) => { const q = x + dx * (z - 30); return [q, roof(q, z) + 0.12, z]; };
    beam("paint", p(29.9), p(36), 0.045, 0xa3a8a8);
    for (let k = 0; k < 5; k++) { const [q, y, z] = p(30.2 + k * 1.35); beam("paint", [q, y - 0.1, z], [q, y, z], 0.035, 0xa3a8a8); }
  }
  // Down pipes: corner of the white house, both joints of the row.
  const pipe = (points, shade = 0xa2a9a9) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.048, shade, true); };
  pipe([[-76.72, 61.68, 37.4], [-78.276, 60.9, 36.63], [-78.276, 53.62, 36.63]]);
  // Its foot in cast iron, and the collars that hold it to the corner.
  beam("paint", [-78.276, 53.66, 36.63], [-78.276, 52.6, 36.63], 0.045, 0x4a4a48, true);
  for (const y of [54.6, 56.7, 58.8, 60.6]) { beam("paint", [-78.276, y - 0.014, 36.63], [-78.276, y + 0.014, 36.63], 0.055, 0x8d9393, true); beam("zinc", [-78.27, y, 36.57], [-78.274, y, 36.61], 0.014, 0x8d9393, true); }
  // Gutter of the middle roof, along its sloping edge, and its pipe: down the corner, over the pier, into the ground (MKbOq9, CWw02z).
  const lip = (x, z) => [x + 0.065, ME(x, z) - 0.085, z - 0.018];
  beam("paint", lip(-78.8, 20.02), lip(-76.16, 29.38), 0.066, 0x7f8787, true);
  pipe([[-76.17, 62.55, 29.24], [-78.74, 61.1, 29.0], [-78.74, 57.35, 29.0], [-78.2, 56.95, 28.5], [-78.1, 56.2, 28.4], [-77.94, 55.35, 28.28], [-77.86, ground(-77.86, 28.22) - 0.05, 28.22]]);
  for (const y of [60.7, 58.9, 57.6]) beam("paint", [-78.74, y - 0.014, 29.0], [-78.74, y + 0.014, 29.0], 0.057, 0x8d9393, true);
  pipe([[-78.9, 64.1, 19.9], [-79.975, 63.3, 19.42], [-79.975, 57.3, 19.42]]);
}

/** Garden south of the white house: gate of uneven planks across the drive, pale fence on the low wall of the lane. */
function garden() {
  rubbleWall([[-80.45, 40.25], [-82.0, 42.05], [-85.2, 42.95], [-91.3, 43.65]], { width: 0.35, shade: 0xb0aa9c, seed: 62, topAt: (x, z) => ground(x, z - 0.5) + 0.12 });
  const from = [-80.0, 36.62], to = [-80.45, 40.05], e = segment(from, to, 1), n = 25, y = (u) => { const [x, , z] = e.at(u, 0, 0); return ground(x, z); };
  for (const [u, h, shade] of [[0, 1.65, 0xa87350], [e.len, 1.6, 0x9a9184]]) beam("timber", e.at(u, y(u) - 0.2, 0), e.at(u, y(u) + h, 0), 0.17, shade);
  for (const h of [0.32, 0.62, 1.32]) for (const [a, b] of [[0.1, e.len / 2 - 0.02], [e.len / 2 + 0.02, e.len - 0.1]]) beam("timber", e.at(a, y(a) + h, -0.03), e.at(b, y(b) + h, -0.03), 0.1, 0x9b8f7f, false, 0.045);
  for (const [a, b] of [[0.15, e.len / 2 - 0.1], [e.len - 0.15, e.len / 2 + 0.1]]) beam("timber", e.at(a, y(a) + 0.35, -0.06), e.at(b, y(b) + 1.28, -0.06), 0.09, 0x8f8272, false, 0.04);
  for (let k = 0; k < n; k++) {
    const u = 0.16 + ((e.len - 0.32) * (k + 0.5)) / n, h = 1.38 + 0.1 * (((k * 11) % 7) / 6), tone = k % 9 === 4 ? 0xb87850 : 0xa39888;
    fixtureBox(e, "timber", u, y(u) + 0.05 + h / 2, 0.02, 0.1 + 0.02 * ((k * 3) % 2), h - 0.1, 0.024, color(tone).multiplyScalar(0.84 + 0.3 * (((k * 5) % 6) / 5)));
  }
}

export function addLaneRow() {
  const sawn = { planks: scrollPlanks(), wave: waveBoard() };
  whiteHouse();
  oldHouse(sawn);
  beigeHouse();
  betweenRoofs();
  roofs();
  garden();
  for (const board of [...sawn.planks, sawn.wave]) board.dispose();
}
