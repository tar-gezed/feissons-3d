// House 99 « Les 4 Bassins », around its walls: arch and porch under the terrace, plank garage, workshops under their shake
// roof, paved terrace with its stair, steel balcony and glazed roof, shelter with its hearth (plan in world/basinHouse.js).
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BANK_STAIR, basinHouseAt as plan, DECK, PAVED, PAVING, SHELTER, yardAt } from "../../world/basinHouse.js";
import { getBuildingContext } from "../context.js";
import { flight, roofing } from "../houseKit.js";
import { headOf, wallQuad } from "../openings.js";
import { ball, beam, box, polygonSurface, segment } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { shakeRoof } from "../shakes.js";
import { signBoard } from "../signBoards.js";
import { crazyPaving, renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { at, battens, BOARDS, DARK, east, LARCH, north, PALE_STONE, side, south, STONE, TIMBER, west, WHITE } from "./basinHouse.js";

const SHAKES = 0xb3b0a8, PLANKS = 0xa87c60, STEEL = 0x30383e, ZINC = 0x393838;
const tones = (shade, k) => color(shade).multiplyScalar(0.86 + 0.28 * (((k * 7 + 3) % 11) / 10));

/** Upright planks side by side over a hole, a door for instance. */
function planks(f, a, b, foot, top, d, shade, wide = 0.12) {
  const n = Math.round((b - a) / wide);
  for (let k = 0; k < n; k++) f.put("timber", a + ((b - a) * (k + 0.5)) / n, (foot + top) / 2, d, (b - a) / n - 0.006, top - foot, 0.04, tones(shade, k));
}
/** Glazed panel in a timber frame, `d` behind the wall. */
function glazed(f, a, b, foot, top, d, { bar = 0.07, shade = LARCH, pane = 0x343d42 } = {}) {
  const u = (a + b) / 2, y = (foot + top) / 2;
  f.put("glass", u, y, d - 0.012, b - a - bar, top - foot - bar, 0.012, pane);
  for (const s of [-1, 1]) {
    f.put("timber", u + s * ((b - a - bar) / 2), y, d, bar, top - foot, 0.05, shade);
    f.put("timber", u, y + s * ((top - foot - bar) / 2), d, b - a - 2 * bar, bar, 0.05, shade);
  }
}

/** Terrace on its wall of flat stones, the arch and the porch behind it. */
function arch() {
  const FRONT = -0.43, BACK = 0.07, WALL = 1.77, W = 4.74, E = 12.69, SOFFIT = 65.95, low = (u) => yardAt(u) - 0.35;
  const inner = { a: 5.24, b: 11.34, y0: 62.5, y1: 65.68, rise: 0.66, arch: "flat" };
  const line = headOf({ ...inner, u0: inner.a, u1: inner.b }), count = 34, ring = 0.38;
  // Points of the arch and of the back of its stones, square to its curve.
  const spot = (t, out) => {
    const middle = (inner.a + inner.b) / 2, half = (inner.b - inner.a) / 2, x = t * half, slope = (-2 * inner.rise * t) / half, l = Math.hypot(1, slope);
    return [middle + x - (slope / l) * out, inner.y1 - inner.rise * t * t + out / l];
  };
  const f = south(FRONT), outer = Array.from({ length: 13 }, (_, k) => spot(k / 6 - 1, ring));
  const [first, last] = [outer[0], outer.at(-1)], foot = spot(-1, 0)[1];
  // The stones of the arch take their own place in the wall.
  f.panel("stone", W, E, low, DECK, PALE_STONE, [{ a: first[0], b: last[0], y0: 62, y1: DECK, arch: outer, depth: 0 }]);
  for (const [a, b] of [[first[0], inner.a], [inner.b, last[0]]]) f.panel("stone", a, b, low, foot, PALE_STONE);
  const q = (points, d, mat, shade) => wallQuad(f.e, mat, points.map(([u, y]) => [f.map(u), y, d]), [f.map(8.3), 64, 2], color(shade));
  for (const s of [-1, 1]) q([[s < 0 ? first[0] : inner.b, foot], [s < 0 ? inner.a : last[0], foot], spot(s, 0), spot(s, ring)], 0, "aged", 0xa9a69b);
  for (let k = 0; k < count; k++) {
    const [s, t] = [(2 * k) / count - 1, (2 * (k + 1)) / count - 1], gap = 0.0035, long = ring - 0.05 * (((k * 7) % 5) / 4);
    q([spot(s, 0), spot(t, 0), spot(t, ring), spot(s, ring)], -0.012, "aged", 0x9b978b);
    q([spot(s + gap, 0), spot(t - gap, 0), spot(t - gap, long), spot(s + gap, long)], 0.012, "rock", tones(0xc3c1b8, k));
  }
  // Thickness of the wall: soffit of the arch, jambs, inner face.
  const e = f.e, eye = [f.map(8.3), 64, -0.25], depth = BACK - FRONT;
  for (let k = 1; k < line.length; k++) wallQuad(e, "aged", [[...line[k - 1], 0.012], [...line[k], 0.012], [...line[k], -depth], [...line[k - 1], -depth]].map(([u, y, d]) => [f.map(u), y, d]), eye, color(0xb7b4a9));
  for (const u of [inner.a, inner.b]) wallQuad(e, "stone", [[u, 62.5, 0], [u, foot, 0], [u, foot, -depth], [u, 62.5, -depth]].map(([a, y, d]) => [f.map(a), y, d]), eye, color(PALE_STONE));
  north(BACK).panel("plaster", 5.3, 12.3, low, SOFFIT, WHITE, [{ ...inner, depth: 0 }]);
  // Porch: stone to the left, white render behind and to the right.
  east(5.3).panel("stone", BACK, WALL, low, SOFFIT, STONE);
  west(12.3).panel("plaster", BACK, WALL, low, SOFFIT, WHITE);
  const b = south(WALL), door = { a: 5.88, b: 7.52, y0: 62.9, y1: 65.47, depth: 0.16, solid: true }, gate = { a: 8.85, b: 11.2, y0: 62.85, y1: 65.45, depth: 0.16, solid: true };
  // The window beside the door stops 1.2 m over the ground: two openings that touch.
  const left = { ...door, b: 6.86 }, right = { ...door, a: 6.86, y0: 64.2, solid: false };
  b.panel("plaster", 5.3, 12.3, low, SOFFIT, WHITE, [left, right, gate]);
  planks(b, left.a + 0.07, left.b - 0.03, yardAt(6.4) + 0.03, left.y1 - 0.07, -0.1, 0xc07e50, 0.13);
  for (const u of [left.a + 0.035, left.b]) b.put("timber", u, (62.95 + left.y1) / 2, -0.07, 0.07, left.y1 - 62.95, 0.12, LARCH);
  b.put("timber", (left.a + left.b) / 2, left.y1 - 0.035, -0.07, left.b - left.a - 0.1, 0.07, 0.12, LARCH);
  glazed(b, right.a + 0.04, right.b, right.y0, right.y1, -0.07, { pane: 0x8fa09b });
  for (const [u, y] of [[6.24, 64.55], [6.55, 64.75]]) for (const s of [-1, 0, 1]) b.put("iron", u + s * 0.045, y + (s ? 0 : 0.045), -0.074, s ? 0.018 : 0.09, s ? 0.09 : 0.018, 0.012, 0x35302d);
  b.put("iron", 6.73, 63.98, -0.06, 0.03, 0.14, 0.04, 0x2f2c2a);
  const low2 = yardAt(10) + 0.03, half = (gate.a + gate.b) / 2;
  for (const [p, r] of [[gate.a + 0.06, half - 0.008], [half + 0.008, gate.b - 0.06]]) {
    planks(b, p, r, low2, 64.72, -0.1, 0x9a6448, 0.125);
    b.put("timber", (p + r) / 2, 65.28, -0.1, r - p, 0.22, 0.04, 0x9a6448);
    const w = (r - p) / 2;
    for (const c of [0, 1]) glazed(b, p + w * c, p + w * (c + 1), 64.72, 65.17, -0.095, { bar: 0.09, shade: 0x9a6448 });
  }
  for (const u of [gate.a + 0.03, gate.b - 0.03]) b.put("timber", u, 64.2, -0.07, 0.06, 2.5, 0.12, 0x7a4430);
  b.put("timber", half, gate.y1 - 0.03, -0.07, gate.b - gate.a - 0.12, 0.06, 0.12, 0x7a4430);
  signBoard("quatreBassinsPlate", b.e, b.map(8.13), 64.78, 0.018, { thick: 0.012 });
  b.put("paint", 7.7, 64.05, 0.01, 0.08, 0.08, 0.02, 0xd8d5cc);
  const side5 = east(5.3);
  side5.put("paint", 1.24, 64.43, 0.02, 0.34, 0.28, 0.06, 0x4a4037);
  side5.put("paint", 1.24, 64.5, 0.055, 0.26, 0.05, 0.012, 0xb9b2a0);
  // Ceiling, floor of the terrace and its open sides.
  const { batches } = getBuildingContext(), terrace = [[W, FRONT], [E, FRONT], [E, 2.42], [11.4, 2.42], [11.4, WALL], [W, WALL]].map((p) => plan(...p));
  polygonSurface([[5.3, BACK], [12.3, BACK], [12.3, WALL], [5.3, WALL]].map((p) => plan(...p)), batches.plaster, color(WHITE), () => SOFFIT, true);
  polygonSurface(terrace, batches.plaster, color(0xa8a598), () => DECK);
  west(W).panel("stone", FRONT, 0.58, low(W), DECK, PALE_STONE);
  east(E).panel("stone", FRONT, 2.42, 62.9, DECK, PALE_STONE, [{ a: 0.62, b: 1.36, y0: 65.02, y1: 66.0, depth: 0.12, solid: true }]);
  planks(east(E), 0.64, 1.34, 65.02, 65.98, -0.09, DARK);
  north(2.42).panel("stone", 11.4, E, 65.3, DECK, PALE_STONE);
  heatPump(east(E + 0.18));
}

/** Outdoor unit of the heat pump on its two feet: two fans behind their grilles. */
function heatPump(f) {
  const [a, b, foot, top] = [0.7, 1.54, 65.31, 66.68], v = (a + b) / 2, shell = 0xc9cac6;
  f.put("paint", v, (foot + top) / 2, 0.17, b - a, top - foot, 0.33, shell);
  for (const s of [-0.3, 0.3]) f.put("paint", v + s, foot - 0.2, 0.17, 0.06, 0.42, 0.3, 0x8d8f8e);
  for (const y of [65.68, 66.3]) {
    const p = (r, k) => f.point(v + 0.07 + r * Math.cos((k * Math.PI) / 12), y + r * Math.sin((k * Math.PI) / 12), 0.345);
    ball("paint", ...f.point(v + 0.07, y, 0.33), 0.055, 0.055, 0.02, 0, 0x9da09e);
    for (const r of [0.11, 0.17, 0.23, 0.275]) for (let k = 0; k < 24; k += 2) beam("paint", p(r, k), p(r, k + 2), 0.008, r > 0.25 ? 0xaeb1af : 0x74787a);
    for (let k = 0; k < 24; k += 3) beam("paint", p(0.05, k), p(0.275, k), 0.007, 0x74787a);
  }
}

/** Plank garage between the workshops and the arch, under its own little roof. */
function garage() {
  const f = south(-0.1), foot = yardAt(3) - 0.02, head = 65.47, a = 1.62, b = 4.12;
  f.panel("stone", 4.46, 4.74, foot - 0.3, 65.95, PALE_STONE);
  f.panel("timber", 1.15, 4.46, head, 65.85, DARK);
  for (const [p, q] of [[1.15, a], [b, 4.46]]) {
    planks(f, p, q, foot - 0.15, head + 0.24, 0.02, 0xa07860, 0.17);
    f.put("timber", p < 2 ? 1.27 : 4.34, (foot + head) / 2, 0.075, 0.2, head - foot + 0.5, 0.09, 0xa47c62);
  }
  planks(f, a, 2.1, foot, head, -0.02, PLANKS, 0.105);
  planks(f, 3.66, b, foot, head, -0.02, PLANKS, 0.105);
  planks(f, 2.1, 3.66, foot, 64.84, -0.02, PLANKS, 0.105);
  planks(f, 2.1, 3.66, 65.26, head, -0.02, PLANKS, 0.105);
  glazed(f, 2.1, 3.66, 64.84, 65.26, 0.0, { bar: 0.09, shade: 0x8a5a3d, pane: 0x7d8a8d });
  f.put("timber", (a + b) / 2, head + 0.02, 0.05, b - a, 0.05, 0.08, 0x8a5a3d);
  f.put("iron", 2.95, 63.72, 0.02, 0.05, 0.12, 0.05, 0x2c2a28);
  const top = [66.5, 0.58], eave = [65.87, -0.42], L = 0.62, R = 4.72, down = ([y, v], u) => at(u, v, y);
  shakeRoof(down(top, L), down(top, R), down(eave, R), down(eave, L), 0x9d9184, { seed: 5, gauge: 0.165, edge: 0x4f4442 });
  // Cheek between this roof and the lower one of the workshops.
  const cheek = west(0.72);
  cheek.panel("timber", -0.3, 0.57, (v) => 65.35 + 0.713 * (v + 0.25), (v) => 65.86 + 0.63 * (v + 0.42) - 0.06, DARK);
  for (const u of [1.27, 4.34]) beam("timber", at(u, -0.1, 65.72), at(u, -0.36, 65.72), 0.1, 0x7d4d37, false, 0.12);
}

/** Workshops dug under the paved terrace: glazed gates, larch joinery, stone between them, deck with its table. */
function workshops() {
  const f = south(0.05), HEAD = 65.4, W = -8.7, low = (u) => yardAt(u) - 0.3, foot = (u) => yardAt(u) + 0.02;
  const bay = { a: -7.63, b: -4.83, y0: 62.8, y1: 65.2, depth: 0.2, solid: true, reveal: DARK }, tall = { a: -3.66, b: -2.5, y0: 63.22, y1: 65.0, depth: 0.24, reveal: LARCH };
  f.panel("stone", W, -1.75, low, HEAD, STONE, [bay, tall]);
  // Gates: two leaves of four panes over planks, between posts that brace the eave.
  for (const [a, b] of [[-7.36, -6.29], [-6.26, -5.12]]) {
    planks(f, a, b, foot(-6), 64.05, -0.1, 0xb58560, 0.13);
    const w = (b - a) / 2, h = 0.42;
    for (const c of [0, 1]) for (const r of [0, 1]) glazed(f, a + w * c, a + w * (c + 1), 64.05 + h * r, 64.05 + h * (r + 1), -0.09, { bar: 0.075, shade: 0xb98a64 });
    f.put("timber", (a + b) / 2, 64.98, -0.1, b - a, 0.17, 0.05, 0xb58560);
    f.put("iron", (a + b) / 2, 64.99, -0.07, (b - a) * 0.7, 0.04, 0.012, 0x2a2725);
  }
  f.put("timber", -6.23, 65.13, -0.06, 2.8, 0.14, 0.16, TIMBER);
  for (const u of [-7.5, -4.97]) {
    f.put("timber", u, 64.15, -0.03, 0.25, 2.1, 0.2, 0xa1623d);
    beam("timber", f.point(u, 64.62, 0.05), f.point(u, 65.1, 0.3), 0.15, 0xa1623d);
  }
  // Tall window of two leaves.
  for (const [a, b] of [[tall.a + 0.06, -3.085], [-3.075, tall.b - 0.06]]) glazed(f, a, b, tall.y0 + 0.4, tall.y1 - 0.06, -0.2, { bar: 0.08 });
  f.put("timber", -3.08, tall.y0 + 0.2, -0.2, 1.04, 0.4, 0.05, 0x8f5a3c);
  for (const u of [tall.a + 0.03, tall.b - 0.03]) f.put("timber", u, 64.1, -0.09, 0.06, 1.78, 0.2, LARCH);
  f.put("timber", -3.08, tall.y1 - 0.03, -0.09, 1.04, 0.06, 0.2, LARCH);
  // Glazed door and wide window in a timber front, boards under the glass, letter box.
  const { a: d0, b: d1 } = { a: -1.71, b: -1.06 };
  f.panel("timber", -1.75, 1.15, 64.95, HEAD, DARK);
  glazed(f, d0, d1, foot(-1) + 0.02, 64.95, -0.08, { bar: 0.1 });
  f.put("timber", (d0 + d1) / 2, 63.92, -0.075, d1 - d0 - 0.2, 0.09, 0.05, LARCH);
  f.put("timber", (d0 + d1) / 2, 63.25, -0.076, d1 - d0 - 0.2, 0.22, 0.045, LARCH);
  for (const u of [-1.73, -1.03]) f.put("timber", u, 64.0, -0.03, 0.05, 1.95, 0.16, LARCH);
  glazed(f, -1.0, 0.71, 63.6, 64.95, -0.03, { bar: 0.06, shade: 0x8a5638, pane: 0x4d565a });
  f.panel("timber", -1.0, 0.71, low, 63.6, PLANKS);
  battens(f, -1.0, 0.71, low, 63.56, PLANKS, 0.2);
  f.put("timber", -0.145, 63.59, 0.03, 1.76, 0.04, 0.1, 0xa07a5c);
  f.panel("timber", 0.71, 1.15, low, 64.95, DARK);
  battens(f, 0.74, 1.12, low, 64.95, DARK, 0.18);
  f.put("paint", 0.93, 64.13, 0.09, 0.27, 0.34, 0.12, 0x6d7274);
  f.put("paint", 0.93, 64.23, 0.155, 0.2, 0.03, 0.012, 0x3c4042);
  // West end, as far as the stair.
  west(W).panel("stone", 0.05, 1.3, (v) => Math.min(ground(...plan(W - 0.15, v)), 66) - 0.3, (v) => (v < 0.9 ? 65.2 + 0.713 * (v + 0.25) : 66.0), STONE, [], [0.9]);
  // Shake roof up to the parapet of the terrace, zinc along its eave and against the parapet.
  const L = -8.74, R = 0.62, up = (u) => at(u, 0.9, 66.12), eave = (u, y = 65.3) => at(u, -0.25, y);
  shakeRoof(up(L), up(R), eave(R), eave(L), SHAKES, { seed: 2, edge: 0x4b4240 });
  const front = south(-0.25), tube = 0x6b7072;
  for (let k = 0; k < 5; k++) front.put("paint", mix(L, R, (k + 0.5) / 5), 65.2, 0.012, (R - L) / 5 - 0.006, 0.2, 0.02, tones(ZINC, k * 3));
  beam("timber", at(L + 0.1, -0.12, 65.14), at(R + 0.4, -0.12, 65.14), 0.12, TIMBER, false, 0.16);
  beam("paint", at(L - 0.02, -0.34, 65.12), at(R + 0.02, -0.34, 65.08), 0.055, tube, true);
  for (let k = 0; k < 9; k++) beam("paint", at(mix(L + 0.3, R - 0.3, k / 8), -0.27, 65.22), at(mix(L + 0.3, R - 0.3, k / 8), -0.4, 65.13), 0.018, tube);
  beam("paint", at(-7.9, -0.34, 65.08), at(-7.75, 0.0, 64.72), 0.036, 0x8f9492, true);
  beam("paint", at(-7.75, 0.0, 64.72), at(-7.75, 0.0, foot(-7.7) - 0.05), 0.036, 0x8f9492, true);
}

/** Parapet of the paved terrace, its flagstones, the pillar at the head of the stair. */
function terrace() {
  const f = south(0.9), b = north(1.28), L = -8.75, R = 0.85, TOP = 66.42;
  f.panel("aged", L, R, 65.9, TOP, 0x8d877d);
  for (let k = 0; k < 6; k++) f.put("paint", mix(L, R, (k + 0.5) / 6), 66.23, 0.012, (R - L) / 6 - 0.005, 0.24, 0.018, tones(ZINC, k * 5 + 1));
  b.panel("aged", L, R, PAVED - 0.2, TOP, 0xa5a094);
  // Flat stones of the coping, their joints never in line with the zinc.
  let u = L;
  for (let k = 0; u < R - 0.05; k++) {
    const long = Math.min(R - u, 0.42 + 0.33 * (((k * 7) % 9) / 8)), next = R - u - long < 0.25 ? R : u + long;
    f.put("rock", (u + next) / 2, TOP + 0.022, -0.19, next - u - 0.012, 0.045 + 0.012 * ((k * 5) % 3), 0.47, tones(0x99978c, k));
    u = next;
  }
  crazyPaving(PAVING, PAVED + 0.012, { size: 0.46, joint: 0.03, tones: [0xc2b49c, 0xb8a78c, 0xcabfa9, 0xaca595, 0xbda98a], mortar: 0x9a9384, seed: 99 });
  // Pillar that ends the parapet, as deep as two of its widths.
  rubbleWall([plan(-8.55, 0.92), plan(-8.55, 1.98)], { topAt: () => 66.44, width: 0.44, shade: STONE, cap: 0x9a988d, seed: 14 });
}

/** Stair of rough slabs in the bank, its rail, the dry stones that hold the ground on the side of the yard. */
function bankStair() {
  const { from, to, width, count } = BANK_STAIR;
  flight({ from, to, width, count, base: (d) => mix(from[2], to[2], d / 5.7) - 0.75 }, 0x9da09e, "rock");
  const e = segment(from, to, 1), sideways = e.at(1, 0, 0.6)[0] > e.at(1, 0, -0.6)[0] ? 1 : -1, wood = 0x9c978b;
  const spot = (t, h) => e.at(e.len * t, mix(from[2], to[2], t) + h, sideways * (width / 2 + 0.13));
  const posts = [0.02, 0.34, 0.66, 0.97];
  for (const t of posts) { const [x, y, z] = spot(t, 0), top = spot(t, 0.98); beam("timber", [x, Math.min(ground(x, z), y) - 0.2, z], top, 0.1, wood); }
  for (const h of [0.5, 0.93]) beam("timber", spot(0.01, h), spot(0.985, h), 0.06, wood, false, 0.085);
  // Dry stone wall that holds the steps over the yard, the posts of the rail in its top.
  const foot = (t) => { const [x, , z] = e.at(e.len * t, 0, sideways * (width / 2 + 0.2)); return [x, z]; };
  const [a, b] = [foot(0.13), foot(0.985)], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
  rubbleWall([a, b], { topAt: (x, z) => mix(from[2], to[2], mix(0.13, 0.985, Math.hypot(x - a[0], z - a[1]) / long)) - 0.03, width: 0.36, shade: 0xa3a5a4, seed: 31 });
}

/** Balcony cased in steel on larch posts, its glass guard, the glazed roof that carries on behind it. */
function balcony() {
  const { batches } = getBuildingContext(), TOP = 68.94, LOW = 68.46, W = -2.6, E = 0.85, S = 0.64, N = 5.3, wood = 0xcf9260;
  const ring = [[W, S], [E, S], [E, N], [W, N]].map((p) => plan(...p));
  polygonSurface(ring, batches.timber, color(0x9d9484), () => TOP);
  polygonSurface(ring, batches.plaster, color(0xb9ae9c), () => LOW, true);
  const sides = [[south(S), W, E], [west(W), S, N], [north(N), W, E]];
  for (const [k, [f, a, b]] of sides.entries()) {
    f.panel("paint", a, b, LOW, TOP - 0.2, STEEL);
    f.put("paint", (a + b) / 2 - (k === 1 ? 0 : 0.0175), TOP - 0.1, 0.0, b - a + 0.035, 0.24, 0.07, STEEL);
    f.put("paint", (a + b) / 2, LOW + 0.02, 0.01, b - a, 0.04, 0.05, 0x262d32);
    const n = Math.round((b - a) / 1.55), low = TOP + 0.05, high = TOP + 0.98;
    for (let j = 0; j < n; j++) {
      const [p, q] = [mix(a, b, j / n) + 0.03, mix(a, b, (j + 1) / n) - 0.03];
      f.put("balustradeGlass", (p + q) / 2, (low + high) / 2, -0.055, q - p, high - low, 0.014, 0x7f949f);
    }
    for (let j = k === 1 ? 0 : 1; j <= n; j++) f.put("paint", mix(a + 0.045, b - 0.045, j / n), TOP + 0.5, -0.055, 0.05, 1.0, 0.05, 0x3d4a55);
    f.put("paint", (a + b) / 2, high + 0.02, -0.055, b - a - 0.07, 0.035, 0.05, 0x3d4a55);
  }
  // Beam along the posts, braced both ways, one end cut square past the first post.
  const u = -2.02, posts = [[1.12, 66.46], [5.45, PAVED - 0.02], [9.5, PAVED - 0.02]], head = LOW - 0.02, high = 0.24;
  beam("timber", at(u, 0.82, head - high / 2), at(u, 5.62, head - high / 2), 0.2, wood, false, high);
  for (const [v, foot] of posts.slice(0, 2)) {
    beam("timber", at(u, v, foot), at(u, v, head - high), 0.21, wood);
    for (const s of v > 2 ? [-1, 1] : [1]) beam("timber", at(u, v + s * 0.06, head - high - 0.62), at(u, v + s * 0.62, head - high + 0.01), 0.12, wood);
  }
  // Rain pipe from the balcony over the parapet and down the shakes.
  const pipe = [[-2.18, 0.86, 68.44], [-2.18, 0.86, 66.62], [-2.12, 0.72, 66.2], [-1.6, 0.1, 65.76], [-1.32, -0.22, 65.44]];
  for (let k = 1; k < pipe.length; k++) beam("paint", at(...pipe[k - 1]), at(...pipe[k]), 0.04, 0x3f3836, true);
  // Glazed roof: rafters, panes, eave beam; a wind wall of old planks at its north end.
  const slope = (x) => 68.3 + 0.28 * (x + 2.65), from = 5.42, end = 9.6, west0 = -2.65;
  beam("timber", at(-2.45, from + 0.05, slope(-2.45) - 0.24), at(-2.45, end, slope(-2.45) - 0.24), 0.14, TIMBER, false, 0.18);
  for (let k = 0; k <= 5; k++) { const v = mix(from + 0.05, end - 0.05, k / 5); beam("timber", at(west0 + 0.04, v, slope(west0 + 0.04) - 0.075), at(E, v, slope(E) - 0.075), 0.08, TIMBER, false, 0.13); }
  for (let k = 0; k < 5; k++) {
    const [p, q] = [mix(from, end, k / 5) + 0.008, mix(from, end, (k + 1) / 5) - 0.008], pane = [at(west0, p, slope(west0)), at(E, p, slope(E)), at(E, q, slope(E)), at(west0, q, slope(west0))];
    batches.balustradeGlass.quad(...pane, color(0xaab6ba));
    beam("paint", at(west0, q + 0.008, slope(west0) + 0.012), at(E, q + 0.008, slope(E) + 0.012), 0.05, 0x59605f, false, 0.02);
  }
  beam("timber", at(-2.45, 9.5, PAVED - 0.05), at(-2.45, 9.5, slope(-2.45) - 0.3), 0.15, TIMBER);
  beam("timber", at(-0.75, 9.5, PAVED - 0.05), at(-0.75, 9.5, slope(-0.75) - 0.14), 0.13, TIMBER);
  for (let k = 0; k < 7; k++) beam("timber", at(-2.6, 9.6, PAVED + 0.14 + k * 0.235), at(E, 9.6, PAVED + 0.14 + k * 0.235), 0.035, tones(0x70503f, k * 3), false, 0.225);
}

/** Lean-to and shelter behind the house: grey sheet to the north, stone slabs to the south, a hearth at the back. */
function shelter() {
  const RIDGE = 10.6, TOP = 69.85, NORTH = 14.35, SOUTH = 9.15, W = 3.3, HOUSE = 11.4, E = 16.1, wood = 0xa06c4e;
  const back = (v) => TOP - 0.31 * (v - RIDGE), front = (v) => TOP - 0.45 * (RIDGE - v), roofAt = (v) => (v > RIDGE ? back(v) : front(v)) - 0.13;
  const local = (x, z) => [0.92193 * (x - 172.95) + 0.38736 * (z - 18.75), 0.38736 * (x - 172.95) - 0.92193 * (z - 18.75)];
  const ring = (...points) => points.map((p) => plan(...p)), options = { fascia: 0x8f5a3c, timber: 0x8a4f35, overhang: false };
  roofing([
    [ring([W, 10.48], [HOUSE, 10.48], [HOUSE, NORTH], [W, NORTH]), (x, z) => back(local(x, z)[1]), "slate", 0x97a1a5],
    [ring([HOUSE, RIDGE], [E, RIDGE], [E, NORTH], [HOUSE, NORTH]), (x, z) => back(local(x, z)[1]), "slate", 0x97a1a5],
  ], ([x, , z]) => { const [u, v] = local(x, z); return [u * 0.28, v * 0.33]; }, options);
  roofing([[ring([HOUSE, SOUTH], [E, SOUTH], [E, RIDGE], [HOUSE, RIDGE]), (x, z) => front(local(x, z)[1]), "tiles", 0x8d9088]], ([x, , z]) => { const [u, v] = local(x, z); return [u * 0.5, v * 0.5]; }, options);
  for (const [p, q, y] of [[SOUTH, RIDGE, front], [RIDGE, NORTH, back]]) beam("paint", at(E, p, y(p) + 0.015), at(E, q, y(q) + 0.015), 0.1, 0xa3aaa9, false, 0.035);
  beam("paint", at(HOUSE + 0.02, SOUTH - 0.06, front(SOUTH) - 0.05), at(E, SOUTH - 0.06, front(SOUTH) - 0.05), 0.055, 0x6f7678, true);
  // Posts under the ridge, beams along the slopes, braces, rafters.
  const post = 15.17, foot = SHELTER, ridge = roofAt(RIDGE) - 0.13;
  beam("timber", at(HOUSE + 0.12, RIDGE, ridge - 0.13), at(E - 0.12, RIDGE, ridge - 0.13), 0.2, wood, false, 0.26);
  for (const u of [HOUSE + 0.13, post]) beam("timber", at(u, RIDGE - 0.1, foot - 0.05), at(u, RIDGE - 0.1, ridge - 0.26), u === post ? 0.27 : 0.2, wood);
  const purlin = roofAt(SOUTH + 0.22) - 0.13;
  beam("timber", at(HOUSE, SOUTH + 0.22, purlin - 0.09), at(E - 0.12, SOUTH + 0.22, purlin - 0.09), 0.15, wood, false, 0.18);
  beam("timber", at(post, RIDGE - 0.15, 67.95), at(post, SOUTH + 0.22, purlin - 0.15), 0.17, wood);
  beam("timber", at(post - 0.08, RIDGE - 0.1, 68.35), at(post - 0.95, RIDGE - 0.1, ridge - 0.2), 0.15, wood);
  beam("timber", at(post, RIDGE - 0.05, 68.32), at(post, 13.95, 68.3), 0.17, wood, false, 0.2);
  beam("timber", at(HOUSE, 13.9, back(13.9) - 0.34), at(E - 0.12, 13.9, back(13.9) - 0.34), 0.16, wood, false, 0.18);
  for (let k = 0; k < 9; k++) {
    const u = mix(HOUSE + 0.15, E - 0.1, k / 8);
    beam("timber", at(u, RIDGE, roofAt(RIDGE) - 0.055), at(u, NORTH - 0.08, roofAt(NORTH - 0.08) - 0.055), 0.085, tones(wood, k), false, 0.13);
    beam("timber", at(u, RIDGE, roofAt(RIDGE) - 0.055), at(u, SOUTH + 0.06, front(SOUTH + 0.06) - 0.185), 0.085, tones(wood, k + 4), false, 0.13);
  }
  // Stone walls against the bank, their corner to the south-east.
  const stone = (line, top) => renderedWall(line.map((p) => plan(...p)), { width: 0.4, topAt: () => top, shade: STONE, material: "masonry", base: (x, z) => Math.min(ground(x, z), SHELTER) - 0.3 });
  stone([[HOUSE, 14.12], [15.5, 14.12], [15.5, 11.55]], 68.18);
  // Hearth: rendered table and hood, the fire between them, its chimney through the roof.
  const h = south(13.35), mid = 13.75, cream = 0xc7bda4, soot = 0x2d2926;
  h.put("plaster", mid, 66.75, -0.28, 2.3, 0.8, 0.56, cream);
  h.put("rock", mid, 67.18, -0.25, 2.4, 0.06, 0.66, 0x98968c);
  for (const s of [-1, 1]) h.put("plaster", mid + s * 0.52, 67.62, -0.3, 0.18, 0.82, 0.52, cream);
  h.put("paint", mid, 67.62, -0.53, 0.86, 0.82, 0.05, soot);
  h.put("plaster", mid, 68.17, -0.3, 1.22, 0.28, 0.52, cream);
  roofStack(plan(13.95, 13.62), 68.3, 70.55, 0.46, side([0, 0], [1, 0], 1).yaw, 0xb5ada0);
  // Closed part along the house: rendered end towards the shelter, planks and a door to the west, a low wall in the bank.
  const roofLow = (v) => back(v) - 0.12;
  east(HOUSE).panel("plaster", 10.48, 13.95, SHELTER - 0.2, roofLow, cream);
  const door = { a: 11.35, b: 12.25, y0: 66.3, y1: 68.45, depth: 0.08, solid: true, reveal: DARK }, w = west(W + 0.12);
  w.panel("timber", 10.48, 14.2, 66.0, roofLow, BOARDS, [door]);
  planks(w, door.a + 0.02, door.b - 0.02, 66.44, door.y1 - 0.02, -0.05, 0x7a4a34);
  w.put("iron", door.a + 0.12, 67.45, -0.02, 0.03, 0.14, 0.04, 0x2a2725);
  north(14.2).panel("aged", W + 0.12, HOUSE, (u) => ground(...plan(u, 14.4)) - 0.3, back(14.2) - 0.12, 0xa8a59b);
  castSlab(at, [[HOUSE, 10.0], [15.3, 10.0], [15.3, 13.95], [HOUSE, 13.95]], () => SHELTER, SHELTER - 0.25, 0xa39f94);
}

/** Boards laid on the yard, the table and its two chairs, the wooden sign by the road. */
function yard() {
  const level = yardAt(-2.5) + 0.07, L = -4.28, R = -0.88, n = 26;
  for (let k = 0; k < n; k++) {
    const u = mix(L, R, (k + 0.5) / n);
    beam("timber", at(u, -1.42, level), at(u, 0.02, level), (R - L) / n - 0.008, tones(0xa39a8a, k), false, 0.03);
  }
  for (const v of [-1.3, -0.2]) beam("timber", at(L, v, level - 0.05), at(R, v, level - 0.05), 0.07, 0x6d6458, false, 0.07);
  const top = level + 0.015, rod = (a, b, w, shade, h = w) => beam("timber", at(...a), at(...b), w, shade, false, h);
  // Table: slats on two crossed feet.
  const [tu, tv, white] = [-3.0, -0.72, 0xc5bba8];
  for (let k = 0; k < 7; k++) rod([tu - 0.36 + k * 0.12, tv - 0.38, top + 0.73], [tu - 0.36 + k * 0.12, tv + 0.38, top + 0.73], 0.112, tones(white, k), 0.024);
  for (const s of [-0.24, 0.24]) {
    rod([tu + s, tv - 0.33, top + 0.02], [tu + s, tv + 0.33, top + 0.02], 0.05, white, 0.04);
    rod([tu + s, tv - 0.3, top + 0.69], [tu + s, tv + 0.3, top + 0.69], 0.045, white, 0.05);
    for (const d of [-1, 1]) rod([tu + s, tv + d * 0.05, top + 0.04], [tu + s, tv + d * 0.05, top + 0.68], 0.045, white);
  }
  rod([tu - 0.24, tv, top + 0.3], [tu + 0.24, tv, top + 0.3], 0.045, white);
  for (const [cu, s] of [[-3.72, -1], [-2.28, 1]]) {
    const brown = 0x6f5142, q = (a, b, y) => [cu + s * a, tv + 0.02 + b, top + y];
    for (const b of [-0.2, 0.2]) { rod(q(0.2, b, 0), q(0.2, b, 0.88), 0.045, brown); rod(q(-0.2, b, 0), q(-0.2, b, 0.42), 0.045, brown); rod(q(-0.2, b, 0.2), q(0.2, b, 0.2), 0.03, brown); }
    for (let k = 0; k < 4; k++) rod(q(-0.17 + k * 0.115, -0.22, 0.44), q(-0.17 + k * 0.115, 0.22, 0.44), 0.1, tones(brown, k), 0.022);
    for (const y of [0.62, 0.8]) rod(q(0.2, -0.2, y), q(0.2, 0.2, y), 0.022, brown, 0.12);
  }
  // Sign « Les 4 Bassins » above the road, readable from the bend.
  const e = side([-13.4, -2.4], [-13.4, -3.6], -1), wood = 0x7b7263;
  signBoard("quatreBassins", e, 0.6, 64.95, 0.05, { thick: 0.045, rear: 0x4b3426 });
  for (const u of [0.13, 1.0]) { const [x, , z] = e.at(u, 0, -0.045); beam("timber", [x, ground(x, z) - 0.3, z], [x, 65.12, z], 0.09, wood); }
  box("rock", ...at(-10.9, -4.35, ground(...plan(-10.9, -4.35)) + 0.01), 0.7, 0.12, 0.4, 0.5, 0x9b988d);
}

export function addBasinTerraces() {
  arch();
  garage();
  workshops();
  terrace();
  bankStair();
  balcony();
  shelter();
  yard();
}
