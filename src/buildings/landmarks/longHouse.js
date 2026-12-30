// House 149, the long white front above the school (plan and sources in world/barnRow.js): two homes under one gable, their
// galleries and stairs, golden boards between dark posts under the ridge. Galleries and stairs are in longGalleries.js.
import { color, mix, noise } from "../../core/utils.js";
import { LOWER, longAt as plan, UPPER } from "../../world/barnRow.js";
import { ground } from "../../world/grids.js";
import { roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { battens, planSides, shutters, stoneArch, throat } from "../planSides.js";
import { meterBox } from "../boxes.js";
import { beam } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { SHEET, WHITE } from "./boardAnnexe.js";
import { glazing } from "./rowHouse.js";

const { south, north, east, west } = planSides(plan, { across: [-6, 21], along: [-10, 3] });
export const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const local = (x, z) => [0.9615 * (x + 50.31) - 0.2747 * (z + 8.26), 0.2747 * (x + 50.31) + 0.9615 * (z + 8.26)];
const ring = (...points) => points.map((p) => plan(...p)), foot = (u, v) => ground(...plan(u, v)) - 0.25;

/** South front, back, east wall. */
export const FRONT = -0.68;
const BACK = -8.0, E = 18.45, RIDGE = 7.44, FOLD = 15, BEAM = 65.55, LOFT = 13.3;
export const DARK = 0x7f5b49, BROWN = 0x97695a;
const LARCH = 0xe6b27a, PALE = 0xbd9a72, STONE = 0xb5afa2;
export const roofAt = (u) => (u < RIDGE ? 67.06 + 0.35 * u : u < FOLD ? 72.93 - 0.4386 * u : 66.351 - 0.533 * (u - FOLD));
const under = (u) => roofAt(u) - 0.06;
export const tones = (shade, k) => color(shade).multiplyScalar(0.86 + 0.28 * noise(k * 4.7));

/** Plank door in its opening. */
function planks(f, { a, b, y0, y1 }, shade, d = -0.1) {
  const n = Math.max(3, Math.round((b - a) / 0.14));
  for (let k = 0; k < n; k++) f.put("timber", mix(a, b, (k + 0.5) / n), (y0 + y1) / 2, d, (b - a) / n - 0.006, y1 - y0, 0.045, tones(shade, k + a));
  for (const y of [mix(y0, y1, 0.17), mix(y0, y1, 0.8)]) f.put("timber", (a + b) / 2, y, d + 0.035, b - a - 0.06, 0.11, 0.03, tones(shade, y));
}

function front() {
  const f = south(FRONT), low = (u) => foot(u, FRONT + 0.3), MIDDLE = 4.9, EAST = 9.55, depth = 0.2, solid = true;
  const window = { a: 1.6, b: 2.45, y0: 63.55, y1: 64.68, depth }, brown = { a: 3.95, b: 4.72, y0: UPPER, y1: 64.7, depth, solid };
  const arch = { a: 0.7, b: 1.55, y0: LOWER, y1: 62.2, rise: 0.17, arch: "flat" }, grille = { a: 2.75, b: 3.35, y0: 61.5, y1: 62.18, depth }, cellar = { a: 0.35, b: 1.45, y0: 57, y1: 60.05, depth: 0.5, solid };
  // West home: arched door in its stones, dark cellar under the landing.
  const ringed = stoneArch(f, arch, { ring: 0.17, count: 11, tones: (k) => tones([0x9f9a90, 0xada698, 0x96918a][k % 3], k), joints: 0x8f8b80, skew: WHITE });
  f.panel("plaster", 0, MIDDLE, low, BEAM, WHITE, [window, brown, grille, cellar, { ...ringed.outer, y0: LOWER }]);
  for (const [a, b] of [[ringed.outer.a, arch.a], [arch.b, ringed.outer.b]]) f.panel("plaster", a, b, LOWER, ringed.foot, WHITE);
  throat(f, arch, LOWER, 0.2, { jamb: "plaster", shade: 0xb9b6ad });
  planks(f, { ...arch, y1: 62.02 }, BROWN, -0.16);
  f.put("timber", (arch.a + arch.b) / 2, 62.1, -0.16, 0.85, 0.2, 0.045, tones(BROWN, 3));
  planks(f, brown, BROWN, -0.12);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0x6b5143, bars: [2.03], depth: 0.14, bar: 0.05 });
  glazing(f, grille.a, grille.b, grille.y0, grille.y1, { wood: 0x5b6a78, bars: [3.05], depth: 0.16, bar: 0.045 });
  for (let k = 1; k < 5; k++) f.put("iron", mix(grille.a, grille.b, k / 5), 61.84, -0.05, 0.015, 0.68, 0.015, 0x35302c);
  for (const y of [61.67, 61.84, 62.01]) f.put("iron", 3.05, y, -0.05, 0.6, 0.015, 0.012, 0x35302c);
  f.put("paint", 0.9, 58.6, -0.48, 1.12, 2.95, 0.012, 0x211e1a);
  f.put("timber", 0.9, 60.13, 0.03, 1.5, 0.18, 0.2, 0x73604f);

  // Middle home: bare stones showing through the old lime below, arched door of its cellar.
  const upper = { a: 5.4, b: 6.2, y0: UPPER, y1: 64.65, depth, solid }, second = { a: 7.7, b: 8.6, y0: UPPER, y1: 64.65, depth, solid }, down = { a: 5.4, b: 6.2, y0: LOWER, y1: 62.4, depth, solid }, wide = { a: 8.1, b: 9.05, y0: LOWER, y1: 62.45, depth, solid };
  const vault = { a: 5.4, b: 6.5, y0: 57, y1: 59.8, rise: 0.2, arch: "flat", depth: 0.25, solid };
  f.panel("limed", MIDDLE, EAST, low, 62.5, 0xc6c2b7, [down, wide, vault]);
  f.panel("plaster", MIDDLE, EAST, 62.5, BEAM, WHITE, [upper, second]);
  for (const h of [upper, second, down, wide]) glazing(f, h.a, h.b, h.y0, h.y1, { wood: PALE, bars: [(h.a + h.b) / 2], depth: 0.14, bar: 0.06 });
  planks(f, { ...vault, y0: 58.2, y1: 59.82 }, 0xa8623f, -0.2);

  // East home: red-brown shutters closed for the season.
  const door = { a: 13.85, b: 14.75, y0: LOWER, y1: 62.72, depth: 0.14, solid }, store = { a: 13.85, b: 14.95, y0: 58, y1: 60.3, depth: 0.3, solid }, low2 = { a: 11, b: 12.05, y0: 58, y1: 59.98, rise: 0.14, arch: "flat", depth: 0.2, solid };
  f.panel("plaster", EAST, LOFT, low, BEAM, WHITE, [low2]);
  f.panel("plaster", LOFT, E, low, under, WHITE, [door, store], [FOLD]);
  planks(f, { ...low2, y0: 58.75, y1: 59.99 }, BROWN, -0.15);
  planks(f, { ...store, y0: 58.75 }, 0x74503f, -0.22);
  planks(f, door, BROWN);
  for (const [a, b, y0, y1, leaves] of [[10.8, 11.7, UPPER + 0.02, 64.95, 2], [13.85, 14.85, 64.0, 64.95, 2], [10.75, 11.9, 61.2, 62.4, 2], [15.9, 17.1, 61.45, 62.8, 2]]) {
    shutters(f, a, b, y0, y1, 0x9a6455, leaves);
    if (y0 !== UPPER + 0.02) f.put("aged", (a + b) / 2, y0 - 0.05, 0.05, b - a + 0.2, 0.08, 0.14, 0xb8b3a7);
  }
  meterBox(f.e, f.map(9.75), 60.2, { wide: 0.42, high: 0.5, deep: 0.16, shade: 0xbdbbb2 });
  const level = (t) => ground(f.e.at(t, 0, 0.3)[0], f.e.at(t, 0, 0.3)[2]) + 0.04;
  logPile(f.e, f.map(12.25), f.map(13.6), level, () => 60.42, 0.45, 149, 0xb8a893);
  for (const u of [12.2, 13.66]) f.put("timber", u, 59.6, 0.24, 0.07, 1.75, 0.42, 0x6d5140);
}

/** Loft under the gable: posts, boards between them, panes that follow the slope. */
function gable() {
  const f = south(FRONT - 0.12), LOW = BEAM + 0.1, windows = [{ a: 5.5, b: 6.52, y0: 66.0, y1: 66.95 }, { a: 7.35, b: 8.38, y0: 66.0, y1: 66.95 }, { a: 9.65, b: 10.75, y0: 65.75, y1: 66.83 }];
  const head = (u) => roofAt(u) - 0.62, bays = [[0.75, 4.2], [11.3, 13.15]].map(([a, b]) => ({ a, b, y0: LOW + 0.06, y1: Math.max(head(a), head(b)), arch: [[a, head(a)], [b, head(b)]], depth: 0 }));
  f.panel("freshTimber", 0, LOFT, LOW, under, LARCH, [...bays, ...windows.map((h) => ({ ...h, depth: 0.14 }))], [RIDGE]);
  battens(f, 4.45, LOFT - 2.1, LOW, under, LARCH, 0.23, windows, 0.055, "freshTimber");
  for (const { a, b, y0 } of bays) glazing(f, a, b, y0, head, { wood: 0x87563c, bars: a < 1 ? [2.0, 3.1] : [], pane: 0x46545b });
  for (const h of windows) glazing(f, h.a, h.b, h.y0, h.y1, { wood: 0x7a4c3a, bars: [(h.a + h.b) / 2], depth: 0.1, bar: 0.055 });
  const [, , last] = windows;
  for (const y of [65.82, 66.25]) f.put("timber", (last.a + last.b) / 2, y, 0.03, 1.1, 0.045, 0.04, DARK);
  for (let k = 0; k < 8; k++) f.put("timber", mix(last.a, last.b, (k + 0.5) / 8), 66.03, 0.03, 0.03, 0.42, 0.025, DARK);
  // Tie beam over the render, posts standing on it.
  const w = south(FRONT);
  w.put("timber", LOFT / 2 + 0.1, BEAM + 0.02, 0.03, LOFT - 0.1, 0.22, 0.14, DARK);
  for (const u of [4.32, 7.0, 9.3, 11.1]) w.put("timber", u, (BEAM + roofAt(u) - 0.25) / 2, 0, 0.17, roofAt(u) - 0.25 - BEAM, 0.16, tones(DARK, u));
}

function otherSides() {
  const n = north(BACK), JOINT = 65.4;
  n.panel("stone", 0, E, (u) => foot(u, BACK - 0.3), (u) => Math.min(JOINT, under(u)), STONE, [], [16.65]);
  n.panel("timber", 0, 16.65, JOINT, under, 0xa8714a, [], [RIDGE, FOLD]);
  battens(n, 0, 16.6, JOINT - 0.04, under, 0xa8714a, 0.24);
  west(0).panel("plaster", BACK, FRONT, (v) => foot(-0.25, v), under(0), WHITE);
  const e = east(E), window = [-4.7, -3.75, 61.6, 62.75];
  e.panel("plaster", BACK, FRONT, (v) => foot(E + 0.3, v), under(E), WHITE);
  shutters(e, ...window, 0x9a6455, 2);
  e.put("aged", -4.22, 61.55, 0.05, 1.15, 0.08, 0.14, 0xb8b3a7);
}

function roof() {
  const uv = ([x, , z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.27]; }, [n, s] = [-9.15, 0.45], us = [-0.3, RIDGE, FOLD, 20.2], on = (x, z) => roofAt(local(x, z)[0]);
  // Pale green sheet of the west home, dark one of its neighbours.
  roofing([0, 1, 2].map((k) => [ring([us[k], n], [us[k + 1], n], [us[k + 1], s], [us[k], s]), on, "slate", k ? SHEET : 0xb6c4bd]), uv, { fascia: 0xbd8658, timber: 0xc0906a, overhang: false });
  for (const [side, shade] of [[-1, 0x9fb0a8], [1, 0x59626a]]) beam("paint", at(RIDGE + side * 0.09, n, roofAt(RIDGE) + 0.016), at(RIDGE + side * 0.09, s, roofAt(RIDGE) + 0.016), 0.18, shade, false, 0.03);
  for (let k = 0; k < 3; k++) beam("paint", at(us[k], s + 0.012, roofAt(us[k]) - 0.03), at(us[k + 1], s + 0.012, roofAt(us[k + 1]) - 0.03), 0.025, 0xbcc2bc, false, 0.13);
  const y = (u, drop) => roofAt(u) - 0.125 - drop;
  // Purlins on raking struts, rafters across them.
  for (const [k, u] of [0.3, 2.2, 4.32, RIDGE, 9.3, 11.1, 13.4, 16.0, 18.3].entries()) {
    beam("timber", at(u, FRONT, y(u, 0.24)), at(u, s - 0.06, y(u, 0.24)), 0.19, tones(DARK, k), false, 0.24);
    beam("timber", at(u, FRONT, y(u, 1.45)), at(u, s - 0.3, y(u, 0.35)), 0.14, tones(k === 8 ? 0xb8703f : DARK, k + 9), false, 0.17);
    if (u !== 2.2) beam("timber", at(u, BACK, y(u, 0.24)), at(u, n + 0.06, y(u, 0.24)), 0.19, tones(DARK, k + 20), false, 0.24);
  }
  for (const v of [s - 0.12, s - 0.52, s - 0.92, n + 0.15, n + 0.75]) for (let k = 0; k < 3; k++) beam("timber", at(us[k] + 0.05, v, y(us[k] + 0.05, 0.05)), at(us[k + 1] - 0.05, v, y(us[k + 1] - 0.05, 0.05)), 0.09, tones(0x9a7159, k + v), false, 0.11);
  for (let k = 0; k <= 9; k++) { const v = mix(BACK + 0.3, FRONT - 0.2, k / 9); beam("timber", at(E, v, y(E, 0.05)), at(us[3] - 0.05, v, y(us[3] - 0.05, 0.05)), 0.09, tones(0x9a7159, k), false, 0.11); }
  const zinc = 0x858a8c, eave = roofAt(us[3]) - 0.06;
  beam("paint", at(us[3] + 0.06, n, eave), at(us[3] + 0.06, s, eave), 0.068, zinc, true);
  beam("paint", at(us[3] + 0.03, FRONT - 0.15, eave - 0.05), at(E + 0.08, FRONT - 0.15, eave - 0.75), 0.045, zinc, true);
  beam("paint", at(E + 0.08, FRONT - 0.15, eave - 0.75), at(E + 0.08, FRONT - 0.15, ground(...plan(E + 0.2, FRONT - 0.15)) - 0.05), 0.045, zinc, true);
  const yaw = 0.278;
  for (const [u, v, top, width, shade] of [[4.9, -5.3, 71.05, 0.55, 0x8f7d6c], [10.5, -5.6, 71.75, 0.7, 0xbdb6a7], [8.15, -8.0, 70.35, 0.42, 0xc6c2b7]]) roofStack(plan(u, v), roofAt(u) - 0.3, top, width, yaw, shade);
}

export function addLongHouse() {
  front();
  gable();
  otherSides();
  roof();
}
