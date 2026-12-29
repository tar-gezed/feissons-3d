// Row of three joined houses above the lane, 60 on the plan: beige house under folded steel, old house with its boards and
// carved balcony, white house under a dark roof. Six panoramas of October 2024 (CWw02z, MKbOq9, l5l04W, jbYfT3, LazO7P, KVqp8K)
// solved together on the corners of the LiDAR roofs, within 1 degree; south front completed from the aerial panorama DJI_0114.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, facadePanel, fittedBalcony, fixtureBox, object, openGlazing, panelDoor, paneWindow, plank, polygonSurface, segment, setDoor, sawnBoard } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { roofStack, roofWindow } from "../roofFittings.js";
import { curvedEdge, mortaredRubble, rubbleWall } from "../stonework.js";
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
const WHITE = 0xe0d3ba, BEIGE = 0xc6a888, OCHRE = 0xc9b99a, CONCRETE = 0xb4b0a6, SHUTTER = 0x83594a, DARK = 0x4b382d;
const PIER = [0xcdbf9f, 0xbab09a, 0xdac59b, 0xada58f, 0xc6ac82, 0xc0b69f].map((hex) => color(hex).multiplyScalar(1.35));
const PLUM = [0x84665b, 0xa08074], OLD = [0x6b4233, 0x7d4e3d], BLACKENED = [0x6b523d, 0x7a5e48], CARVED = 0xc98d56, DECK = 57.3;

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
/** Boards or glass under a low arch, in a wooden frame: `spring` to `spring + rise`. */
function archHead(e, u, w, spring, rise, inside, frame, depth = 0.07) {
  const n = 8, top = (s) => spring + rise * (1 - (2 * s - 1) ** 2), at = (k) => u - w / 2 + (w * k) / n;
  for (let k = 0; k < n; k++) {
    facadePanel(e, "paint", at(k), at(k + 1), spring, spring, top(k / n), top((k + 1) / n), color(inside), depth);
    beam("timber", e.at(at(k), top(k / n), depth), e.at(at(k + 1), top((k + 1) / n), depth), 0.09, frame, false, 0.12);
  }
}

/** Plank sawn in scrolls: two neighbours leave the lyres of the balcony between them. */
function scrollPlank() {
  const n = 13, cut = (t) => 0.5 - 0.36 * Math.exp(-(((t - 0.46) / 0.12) ** 2)) - 0.4 * Math.exp(-(((t - 0.76) / 0.075) ** 2)) - 0.2 * Math.exp(-(((t - 0.2) / 0.05) ** 2)), s = new T.Shape();
  s.moveTo(0, -0.5);
  for (let k = 0; k <= n; k++) s.lineTo(cut(k / n), 0.04 + 0.96 * (k / n) - 0.5);
  for (let k = n; k >= 0; k--) s.lineTo(-cut(k / n), 0.04 + 0.96 * (k / n) - 0.5);
  return sawnBoard(s);
}

/** Carved guard from `a` to `b`: square posts, planks sawn in scrolls, moulded rail, waved fascia under the deck. */
function carvedGuard(plank, a, b, bays, floor) {
  const e = segment(a, b, -1), pitch = 0.168;
  fixtureBox(e, "timber", e.len / 2, floor + 1.0, 0, e.len + 0.16, 0.055, 0.17, CARVED);
  fixtureBox(e, "timber", e.len / 2, floor + 0.92, 0.02, e.len, 0.07, 0.06, 0xb67a48);
  fixtureBox(e, "timber", e.len / 2, floor + 0.13, -0.02, e.len, 0.07, 0.05, 0xb67a48);
  for (let k = 0; k <= bays; k++) fixtureBox(e, "timber", 0.06 + ((e.len - 0.12) * k) / bays, floor + 0.48, 0, 0.13, 0.98, 0.13, 0xc08450);
  const n = Math.round(e.len / pitch);
  for (let k = 0; k < n; k++) {
    const [x, y, z] = e.at((e.len * (k + 0.5)) / n, floor + 0.5, 0.035);
    object(plank, "timber", x, y, z, e.len / n - 0.004, 0.83, 0.028, e.yaw, color(CARVED).multiplyScalar(0.86 + 0.26 * (((k * 7 + 3) % 6) / 5)));
  }
  fixtureBox(e, "timber", e.len / 2, floor - 0.12, 0.03, e.len + 0.06, 0.2, 0.04, 0xb8713f);
  const waves = Math.round(e.len / 0.21);
  for (let k = 0; k < waves; k++) { const u = (e.len * (k + 0.5)) / waves; for (const [w, y] of [[0.19, -0.235], [0.1, -0.265]]) fixtureBox(e, "timber", u, floor + y, 0.03, w, 0.03, 0.036, 0xa86237); }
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
  fixtureBox(e, "paint", 6.65, 55.82, 0.03, 0.48, 0.48, 0.04, 0xcfccc2);
  // Low wall that holds the bank beside the ramp, letter box on its post.
  rubbleWall([[-78.4, 33.42], [-76.7, 33.3]], { width: 0.34, shade: 0xa39e92, seed: 60, topAt: (x) => mix(54.42, 54.1, (x + 78.4) / 1.7) });
  const post = e.at(3.75, 0, 0.75), foot = ground(post[0], post[2]);
  beam("iron", [post[0], foot - 0.1, post[2]], [post[0], foot + 0.4, post[2]], 0.045, 0x9a9b96);
  box("paint", post[0], foot + 0.55, post[2], 0.4, 0.3, 0.28, e.yaw, 0xcac3b2);
  box("paint", post[0], foot + 0.707, post[2], 0.43, 0.016, 0.31, e.yaw, 0xd3cdbd);
  const face = e.at(3.75, 0, 0.892);
  box("paint", face[0], foot + 0.535, face[2], 0.35, 0.235, 0.006, e.yaw, 0xd5cfbf);
  box("paint", face[0], foot + 0.61, face[2], 0.24, 0.03, 0.011, e.yaw, 0x8f8a7e);
  box("paint", face[0], foot + 0.525, face[2], 0.09, 0.03, 0.011, e.yaw, 0xefece2);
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

function oldHouse(plank) {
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
  panel(lime, 1.5, 5.4, DECK, 60.46, OCHRE);
  panel(lime, 5.4, 8.75, DECK, 62.05, OCHRE);
  panel(rubble, 8.75, e.len, DECK, 59.3, OCHRE);
  panel(lime, 8.75, e.len, 59.3, 62.05, OCHRE);
  boards(e, a, b, middle, 0, 1.5, 61.8, OLD, { width: 0.2, seed: 5 });
  boards(e, a, b, middle, 1.5, 5.4, 60.38, OLD, { width: 0.2, seed: 13, depth: 0.12 });
  boards(e, a, b, middle, 5.4, 99, 61.98, OLD, { width: 0.2, seed: 41 });
  glass(e, 1.6, 2.36, 58.1, 59.78);
  fixtureBox(e, "plaster", 1.98, 59.86, 0.05, 1.0, 0.14, 0.1, 0xa89f90);
  archHead(e, 3.95, 1.72, 59.4, 0.5, 0x9a5230, 0x8a5636, 0.06);
  glass(e, 3.12, 4.78, DECK + 0.02, 59.42, 0xb0683a);
  glass(e, 6.46, 7.18, 58.02, 59.8, 0x7a3c30);
  for (let k = 0; k < 5; k++) beam("iron", e.at(6.56 + k * 0.13, 58.02, 0.17), e.at(6.56 + k * 0.13, 59.78, 0.17), 0.018, 0x5b5149);
  for (const y of [58.5, 59.3]) beam("iron", e.at(6.46, y, 0.17), e.at(7.18, y, 0.17), 0.022, 0x5b5149);
  leaf(e, 7.33, 8.07, 60.75, 61.72, 0x7e3f33);
  // Eave beam on its struts, rack of three old planks above the door.
  const out = 1.72, eave = (u) => { const [x, , z] = e.at(u, 0, out); return middle(x, z) - 0.33; };
  beam("timber", e.at(0.1, eave(0.1), out), e.at(8.95, eave(8.95), out), 0.18, 0x6e5140);
  for (const u of [0.3, 5.45, 8.8]) beam("timber", e.at(u, eave(u) - 1.95, 0.08), e.at(u, eave(u) - 0.05, out - 0.05), 0.16, 0x755644);
  for (const u of [0.95, 2.05, 3.15]) { beam("timber", e.at(u, 60.62, 0.02), e.at(u, 60.62, 0.92), 0.11, 0x8d7860); beam("timber", e.at(u, 60.25, 0.02), e.at(u, 60.6, 0.7), 0.09, 0x8d7860); }
  for (const d of [0.3, 0.58, 0.86]) beam("timber", e.at(0.7, 60.7, d), e.at(3.45, 60.72, d), 0.2, 0xa08a70, false, 0.05);
  // Balcony: open at its upper end, level with the lane.
  const S = [-76.92, 28.05], N = [-78.2, 19.12], back = [e.at(0.95, 0, 0), e.at(e.len - 0.02, 0, 0)].map(([x, , z]) => [x, z]), wood = color(0xb08a66);
  const planks = Math.round(Math.hypot(N[0] - S[0], N[1] - S[1]) / 0.145);
  for (let k = 0; k < planks; k++) {
    const t = (k + 0.5) / planks, across = (p, q, y) => [mix(p[0], q[0], t), y, mix(p[1], q[1], t)];
    beam("timber", across(S, N, DECK - 0.02), across(back[0], back[1], DECK - 0.02), 0.137, wood.clone().multiplyScalar(0.86 + 0.26 * (((k * 7 + 2) % 6) / 5)), false, 0.04);
  }
  carvedGuard(plank, S, N, 6, DECK);
  carvedGuard(plank, back[0], S, 1, DECK);
  const end = segment(N, back[1], -1);
  fixtureBox(end, "timber", end.len / 2, DECK - 0.1, 0, end.len, 0.2, 0.05, 0xb8713f);
  for (let k = 0; k < 13; k++) {
    const t = (k + 0.4) / 13, p = [mix(S[0], N[0], t), mix(S[1], N[1], t)], q = [mix(back[0][0], back[1][0], t), mix(back[0][1], back[1][1], t)];
    beam("timber", [p[0], DECK - 0.14, p[1]], [q[0], DECK - 0.14, q[1]], 0.1, 0xa06c44, false, 0.16);
  }
  // Downpipe of the eaves, bent across the pier down to its foot (CWw02z).
  const spout = [[-78.2, DECK - 0.3, 28.5], [-78.12, 56.2, 28.42], [-77.98, 55.35, 28.3], [-77.9, ground(-77.9, 28.24) - 0.05, 28.24]];
  for (let k = 1; k < spout.length; k++) beam("zinc", spout[k - 1], spout[k], k === 3 ? 0.052 : 0.045, 0xa9adac, true);
  // Wall post of the strut: from the ground, against the pier.
  const sole = ground(-78.36, 27.93) - 0.1;
  beam("timber", [-78.36, sole, 27.93], [-78.36, DECK - 0.22, 27.93], 0.17, 0xb87845);
  beam("timber", [-78.33, 55.75, 27.93], [-77.02, DECK - 0.24, 27.95], 0.15, 0xb87845);
  // Garden side.
  const w = wall(M.sw, M.nw, 1, middle, all([60.4, lime, OCHRE], [99, "timber", OLD[0]]));
  for (const u of [2.5, 6.8]) glass(w, u - 0.35, u + 0.35, 58.0, 59.2);
}

function beigeHouse() {
  const e = wall(U.se, U.step, -1, upper, all([63.86, "plaster", BEIGE]));
  boards(e, U.se, U.step, upper, 0, 99, 63.79, BLACKENED, { width: 0.15, seed: 17, depth: 0.02, holes: [[0.97, 4.03, 63.79, 64.05]] });
  for (const y of [62.93, 64.06]) fixtureBox(e, "timber", 2.5, y, 0.06, 3.1, 0.1, 0.1, 0x5a4436);
  for (const u of [0.98, 1.99, 3.01, 4.02]) fixtureBox(e, "timber", u, 63.5, 0.06, 0.14, 1.05, 0.1, 0x5a4436);
  for (const u of [1.48, 2.5, 3.52]) glass(e, u - 0.42, u + 0.42, 62.99, 63.98, 0x7a4f36);
  archHead(e, 0.72, 1.06, 61.12, 0.26, 0x2f2a28, 0x5a4434);
  glass(e, 0.19, 1.25, 59.62, 61.14, 0x5a4434);
  const [x, , z] = e.at(1.1, 0, 0.3), sill = ground(x, z) + 0.02;
  panelDoor(e, 1.1, sill, 1.38, 59.1 - sill, 0x5c4232);
  archHead(e, 1.1, 1.38, 59.08, 0.26, 0x4c382c, 0x5a4434);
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
  fixtureBox(g, "paint", 1.15, 60.55, 0.02, 0.44, 0.5, 0.03, 0xc3b09c);
  beam("paint", g.at(0.28, 59.5, 0.03), g.at(0.25, 64.5, 0.03), 0.03, 0x57504a, true);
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
  pipe([[-76.95, 61.5, 37.4], [-78.276, 60.9, 36.63], [-78.276, 53.62, 36.63]]);
  // Its foot in cast iron, and the collars that hold it to the corner.
  beam("paint", [-78.276, 53.66, 36.63], [-78.276, 52.6, 36.63], 0.045, 0x4a4a48, true);
  for (const y of [54.6, 56.7, 58.8, 60.6]) { beam("paint", [-78.276, y - 0.014, 36.63], [-78.276, y + 0.014, 36.63], 0.055, 0x8d9393, true); beam("zinc", [-78.27, y, 36.57], [-78.274, y, 36.61], 0.014, 0x8d9393, true); }
  pipe([[-76.35, 62.35, 29.15], [-78.82, 60.7, 29.0], [-78.82, 58.4, 29.0]]);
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
  const plank = scrollPlank();
  whiteHouse();
  oldHouse(plank);
  beigeHouse();
  betweenRoofs();
  roofs();
  garden();
  plank.dispose();
}
