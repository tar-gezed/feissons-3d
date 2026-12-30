// Large farm with crossed balconies (BD TOPO 86926 and 86925), « Route du Couvent » 51: white and lavender render, dark red boards, three balconies of
// crossed bars on the valley, loggia and terrace on the east side, rubble wall on the road, workshop of old boards at the west corner.
// Valley and east sides from three photographs of December 2026, road and north-west sides from the panoramas lALM4HHS, jFlrzwrp, CGH9qL5D, OwuV7a_V.
import { letterBox, standing } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { color, mix, noise } from "../../core/utils.js";
import { farmAt, GATE, PARKING, SLATES, TERRACE, workshopAt, yard, YARD_WALL } from "../../world/crossedFarm.js";
import { ground } from "../../world/grids.js";
import { flatSheet, lappedBoards, leaves, scallops, teeth } from "../chaletJoinery.js";
import { dryGrass } from "../dryGrass.js";
import { boardWall } from "../facades/helpers.js";
import { flight, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { beam, box, chimneyHead, facadePanel, fixtureBox, plank } from "../primitives.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { wireMesh } from "../wireMesh.js";

/** Walls: west and east ends of the valley front, loggia between `L0` and `L1` with its back at `BACK`; road wall between two corners. */
const E = 17.9, L0 = -6.2, L1 = -11.3, BACK = 16.2, NW = [0.3, -9.55], NE = [E, -12];
const RIDGE = 7.1, BREAK = 10, slope = (u) => (u < RIDGE ? 72.72 + 0.37 * u : u < BREAK ? 75.35 - 0.43 * (u - RIDGE) : 74.1 - 0.288 * (u - BREAK)), under = (u) => slope(u) - 0.12;
/** Floors of the gallery, of the balcony, of the loft balcony and of the loggia. */
const GALLERY = 66.47, MIDDLE = 68.8, LOFT = 71.35, DECK = 69.2;
const WHITE = 0xe9e6dd, LAVENDER = 0xcdd6f0, CREAM = 0xe6e0d2, EARTH = 0xb9ab92, BACKING = 0x2a1812, SLAB = 0xcac7bf;
const BOARDS = color(0x6e3c28).multiplyScalar(1.15), GOLD = color(0xc8882c).multiplyScalar(1.35), BROWN = color(0x8a5634).multiplyScalar(1.2), CROSSED = color(0x8c5236).multiplyScalar(1.2), GREY = color(0x877a6c).multiplyScalar(1.2), RED = color(0x8e3c22).multiplyScalar(1.25);
const f = planSides(farmAt, { across: [0, E], along: [-12, 0] }), valley = f.south(0), east = f.east(E), at = (u, v, y) => { const [x, z] = farmAt(u, v); return [x, y, z]; };
const worn = (shade, k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 3.7 + 1.3)), foot = (u, v) => ground(...farmAt(u, v)) - 0.3;
const opening = (a, b, y0, y1, depth = 0.26, more = {}) => ({ a, b, y0, y1, depth, ...more });

/** Window or French window at the back of its reveal: frame, sashes with `bars` cross bars; `dusty`: the white panes of the workshop. */
export function sash(s, h, n = 2, { shade = BROWN, bars = 0, pane = 0x5c6466, dusty = false, kick = 0, frame = "timber" } = {}) {
  const d = 0.05 - h.depth, a = Math.min(h.a, h.b), b = Math.max(h.a, h.b), put = (t, y, w, tall, o = 0) => s.put(frame, t, y, d + o, w, tall, 0.055, frame === "paint" ? shade : worn(shade, t * 3 + y)), rim = 0.05, w = (b - a - 2 * rim) / n, bar = 0.065, [low, top] = [h.y0 + rim, h.y1 - rim];
  s.put(dusty ? "paint" : "glass", (a + b) / 2, (h.y0 + h.y1) / 2, d - 0.016, b - a - 0.02, h.y1 - h.y0 - 0.02, 0.012, dusty ? 0xb4b5ae : pane);
  for (const t of [a + rim / 2, b - rim / 2]) put(t, (h.y0 + h.y1) / 2, rim, h.y1 - h.y0);
  for (const y of [h.y0 + rim / 2, h.y1 - rim / 2]) put((a + b) / 2, y, b - a - 2 * rim, rim);
  for (let k = 0; k < n; k++) {
    const [p, q] = [a + rim + w * k, a + rim + w * (k + 1)];
    for (const t of [p + bar / 2 + 0.003, q - bar / 2 - 0.003]) put(t, (low + top) / 2, bar, top - low, 0.014);
    put((p + q) / 2, top - bar / 2, w - 2 * bar, bar, 0.014);
    put((p + q) / 2, low + (bar + kick) / 2, w - 2 * bar, bar + kick, 0.014);
    for (let i = 1; i <= bars; i++) put((p + q) / 2, mix(low + kick, top, i / (bars + 1)), w - 2 * bar, 0.03, 0.006);
  }
}

/** Band of white paint round an opening, on the lavender render. */
function surround(s, h, wide = 0.11, floor = false) {
  const m = (h.a + h.b) / 2;
  for (const t of [h.a - wide / 2, h.b + wide / 2]) s.put("plaster", t, (h.y0 + h.y1) / 2, 0.005, wide, h.y1 - h.y0, 0.014, WHITE);
  s.put("plaster", m, h.y1 + wide / 2, 0.005, h.b - h.a + 2 * wide, wide, 0.014, WHITE);
  if (!floor) s.put("plaster", m, h.y0 - wide / 2, 0.005, h.b - h.a + 2 * wide, wide, 0.014, WHITE);
}

/** Closed leaf of upright planks with its two strap hinges, in the opening. */
export function leaf(s, h, shade, { d = -0.05, n = Math.round((h.b - h.a) / 0.14), hinge = 1 } = {}) {
  const w = (h.b - h.a) / n, y = (h.y0 + h.y1) / 2;
  for (let k = 0; k < n; k++) s.put("timber", h.a + w * (k + 0.5), y, d, w - 0.006, h.y1 - h.y0 - 0.012, 0.035, worn(shade, k * 2.3 + h.a));
  for (const q of [0.16, 0.84]) s.put("iron", mix(h.a, h.b, 0.5 + 0.24 * hinge), mix(h.y0, h.y1, q), d + 0.022, 0.46 * (h.b - h.a), 0.035, 0.008, 0x2b2725);
}

const loft = { a: 5.85, b: 6.5, y0: 72.32, y1: 73.5 }, hatch = { a: 7.1, b: 7.95, y0: 71.4, y1: 73.5 };
const upper = [opening(2.52, 3.58, 69.5, 70.82, 0.12), opening(5.45, 6.38, MIDDLE, 70.72, 0.3, { solid: true, reveal: GOLD }), opening(8.23, 9.13, 69.5, 70.78, 0.12)];
const rooms = [opening(2.6, 3.5, GALLERY, 68.42, 0.3, { solid: true }), opening(5.5, 6.4, GALLERY, 68.46, 0.3, { solid: true, reveal: GOLD }), opening(8.35, 9.85, 67.12, 68.38, 0.32)];
const louvred = opening(14.15, 15.05, 67.08, 68.6), entry = opening(12.95, 14.8, 64.05, 65.8, 0.16, { solid: true }), boarded = [opening(12.12, 13.05, 69.86, 71.14, 0.34), opening(15.86, 16.82, 69.78, 71.1, 0.34)];

function valleyFront() {
  const low = [opening(2.65, 3.25, 65.5, 66.15, 0.24), opening(3.9, 4.75, 65.45, 66.1, 0.24), opening(7.55, 8.35, 64.75, 65.75, 0.3)], split = 10.75, step = 11.7, quoin = 17.5, base = (u) => foot(u, 0.15);
  valley.panel("aged", 0, 9.9, base, GALLERY, EARTH, low);
  valley.panel("plaster", 9.9, E, base, 67.05, WHITE, [entry]);
  valley.panel("plaster", 0, 9.9, GALLERY, MIDDLE - 0.1, CREAM, rooms);
  valley.panel("plaster", 9.9, split, 67.05, MIDDLE - 0.1, CREAM);
  valley.panel("plaster", 0, step, MIDDLE - 0.1, 71.2, LAVENDER, upper.map((h) => ({ ...h, y0: Math.max(h.y0, MIDDLE - 0.1) })));
  valley.panel("plaster", split, step, 67.05, MIDDLE - 0.1, LAVENDER);
  valley.panel("plaster", step, quoin, 67.05, 69.68, LAVENDER, [louvred]);
  valley.panel("plaster", quoin, E, 67.05, 69.68, WHITE);
  // Boards above, lower on the east half, where two windows sit deep behind them.
  const oak = { reveal: BROWN }, high = [{ ...opening(loft.a, loft.b, loft.y0, loft.y1, 0.16), ...oak }, { ...opening(hatch.a, hatch.b, hatch.y0, hatch.y1, 0.1), ...oak }], framed = boarded.map((h) => ({ ...h, reveal: worn(BOARDS, h.a) }));
  valley.panel("paint", 0, step, 71.2, under, BACKING, high, [RIDGE, BREAK]);
  valley.panel("paint", step, E, 69.68, under, BACKING, framed, []);
  const top = (u) => under(u) - 0.03, skin = (h) => ({ a: h.a - 0.02, b: h.b + 0.02, y0: h.y0 - 0.02, y1: h.y1 + 0.02 }), boards = { pitch: 0.185, wear: true, batch: "timber" };
  for (const [a, b] of [[0.02, RIDGE], [RIDGE, BREAK], [BREAK, step]]) lappedBoards(valley, a, b, 71.13, top, BOARDS, { ...boards, holes: high.map(skin) });
  lappedBoards(valley, step, E - 0.02, 69.6, top, BOARDS, { ...boards, wear: null, pitch: 0.155, holes: framed.map(skin) });
  valley.put("timber", step, 70.4, 0.03, 0.07, 1.6, 0.075, worn(BOARDS, 3));
  valley.put("timber", E - 0.03, 70.7, 0.034, 0.1, 2.24, 0.085, worn(BOARDS, 5));
  sash(valley, high[0], 2, { bars: 2 });
  leaf(valley, high[1], RED, { d: -0.05 });
  valley.put("timber", (hatch.a + hatch.b) / 2, hatch.y1 + 0.06, 0.07, 1.2, 0.12, 0.09, 0x4a2c20);

  // Upper floor: two windows closed by one plank leaf, French window between its golden shutters.
  for (const h of [upper[0], upper[2]]) { surround(valley, h); leaf(valley, h, GOLD); }
  sash(valley, upper[1], 1, { kick: 0.45 });
  valley.put("timber", 5.915, upper[1].y1 + 0.045, 0.02, 1.15, 0.09, 0.1, GOLD);
  leaves(valley.e, upper[1].a - 0.02, upper[1].b + 0.02, MIDDLE + 0.06, upper[1].y1 - 0.02, GOLD);
  // Gallery floor.
  sash(valley, rooms[0], 2, { kick: 0.3 });
  leaves(valley.e, rooms[0].a - 0.02, rooms[0].b + 0.02, GALLERY + 0.06, rooms[0].y1, BROWN);
  sash(valley, rooms[1], 1, { bars: 2, kick: 0.5 });
  valley.put("timber", 5.95, rooms[1].y1 + 0.045, 0.02, 1.12, 0.09, 0.1, GOLD);
  leaves(valley.e, rooms[1].a - 0.02, rooms[1].b + 0.02, GALLERY + 0.06, rooms[1].y1 - 0.02, GOLD);
  sash(valley, rooms[2], 2);
  leaves(valley.e, rooms[2].a, rooms[2].b, rooms[2].y0, rooms[2].y1, GOLD);
  valley.put("plaster", 9.1, rooms[2].y0 - 0.03, -0.12, 1.56, 0.06, 0.34, WHITE);
  // East half: louvred shutters, two windows in the boards on their thick sills, cellar door of two leaves.
  surround(valley, louvred);
  sash(valley, louvred, 2);
  valley.put("timber", 14.6, louvred.y0 - 0.02, -0.08, 1.0, 0.045, 0.34, BROWN);
  for (const [a, b] of [[louvred.a - 0.49, louvred.a - 0.03], [louvred.b + 0.03, louvred.b + 0.49]]) {
    const m = (a + b) / 2, put = (t, y, w, h, d = 0.045, z = 0.04) => valley.put("timber", t, y, d, w, h, z, worn(BROWN, t + y));
    for (const t of [a + 0.035, b - 0.035]) put(t, 67.84, 0.07, 1.52);
    for (const y of [67.115, 67.84, 68.565]) put(m, y, b - a - 0.14, 0.07);
    for (let y = 67.18; y < 68.52; y += 0.052) if (Math.abs(y - 67.84) > 0.05) put(m, y, b - a - 0.14, 0.036, 0.04, 0.03);
  }
  for (const [k, h] of boarded.entries()) {
    if (k) sash(valley, h, 2, { shade: GOLD, bars: 2 });
    else leaf(valley, h, GOLD, { d: 0.03 - h.depth });
    valley.put("timber", (h.a + h.b) / 2, h.y0 - 0.02, -0.11, h.b - h.a + 0.14, 0.06, 0.42, k ? worn(GOLD, 1) : worn(BROWN, 2));
  }
  surround(valley, entry, 0.12, true);
  const m = (entry.a + entry.b) / 2;
  for (const [a, b] of [[entry.a, m - 0.006], [m + 0.006, entry.b]]) {
    const n = 7, w = (b - a) / n, c = (a + b) / 2;
    for (let k = 0; k < n; k++) valley.put("timber", a + w * (k + 0.5), (entry.y0 + entry.y1) / 2, -0.09, w - 0.006, entry.y1 - entry.y0, 0.045, worn(BROWN, k + a));
    valley.put("paint", c, 65.38, -0.062, 0.2, 0.44, 0.012, 0x97a5b0);
    for (const t of [c - 0.115, c + 0.115]) valley.put("timber", t, 65.38, -0.06, 0.03, 0.5, 0.02, BROWN);
    for (const y of [65.15, 65.61]) valley.put("timber", c, y, -0.06, 0.2, 0.03, 0.02, BROWN);
  }
  valley.put("iron", m + 0.1, 65.0, -0.05, 0.04, 0.16, 0.03, 0x1f1e1d);
  valley.put("aged", m, 64.035, -0.02, entry.b - entry.a + 0.1, 0.05, 0.34, SLAB);
  // Cellar windows under the gallery, one of them behind slanting laths.
  for (const h of low.slice(0, 2)) sash(valley, h, 2, { shade: GREY, pane: 0x39403f });
  sash(valley, low[2], 1, { shade: GREY, pane: 0x24221f });
  for (let k = 0; k < 6; k++) { const a = low[2].a + 0.04 + k * 0.12; beam("timber", valley.point(a, low[2].y0 + 0.04, -0.06), valley.point(Math.min(a + 0.42, low[2].b - 0.02), low[2].y0 + 0.04 + Math.min(0.42, low[2].b - 0.02 - a) * 1.9, -0.06), 0.03, worn(GREY, k), false, 0.02); }
}

/** Guard of crossed bars between two points of the plan: bays of a cross in its frame, one upright between two bays. */
function crossed(p, q, floor, { high = 0.9, bay = 0.62, posts = [], double = false } = {}) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / bay)), w = len / n, pt = (t, h) => at(mix(p[0], q[0], t / len), mix(p[1], q[1], t / len), (typeof floor === "function" ? floor(t) : floor) + h), bar = (a, b, r, k, deep = 0.035) => beam("timber", a, b, r, worn(CROSSED, k), false, deep);
  const [low, top] = [0.12, high - 0.1];
  bar(pt(0, low), pt(len, low), 0.06, len, 0.055);
  bar(pt(0, top), pt(len, top), 0.05, len + 1, 0.05);
  plank("timber", pt(-0.04, high), pt(len + 0.04, high), 0.13, 0.05, worn(CROSSED, len + 2));
  for (let k = 0; k < n; k++) {
    const [a, b] = [k * w + 0.1, (k + 1) * w - 0.05];
    for (const t of [a, b]) bar(pt(t, low), pt(t, top), 0.042, k * 3 + t);
    bar(pt(a, low + 0.02), pt(b, top - 0.02), 0.04, k * 5 + 1, 0.022);
    bar(pt(a, top - 0.02), pt(b, low + 0.02), 0.04, k * 5 + 2, 0.018);
    if (double) { const [c, d, l, h] = [a + 0.1, b - 0.1, low + 0.14, top - 0.14]; bar(pt(c, l), pt(d, l), 0.03, k, 0.03); bar(pt(c, h), pt(d, h), 0.03, k + 1, 0.03); }
    bar(pt(k * w + 0.025, low), pt(k * w + 0.025, top), 0.036, k * 7);
  }
  for (const t of posts) bar(pt(t, -0.18), pt(t, high + 0.09), 0.1, t * 9, 0.1);
}

/** Floor of planks laid along the front between two depths, its joists under it. */
function floorOf(a, b, deep, level, shade, joists) {
  const n = Math.round(deep / 0.16);
  for (let k = 0; k < n; k++) { const v = mix(0.03, deep, (k + 0.5) / n); plank("timber", at(a, v, level - 0.022), at(b, v, level - 0.022), (deep - 0.03) / n - 0.006, 0.044, worn(shade, k + level)); }
  for (const u of joists) plank("timber", at(u, -0.1, level - 0.12), at(u, deep + 0.03, level - 0.12), 0.13, 0.15, worn(0x4c3226, u));
}

function balconies() {
  // Loft balcony on six corbels, one tall post up to the roof.
  const [a, b] = [2.88, 8.78], deep = 0.72;
  floorOf(a, b, deep, LOFT, CROSSED, []);
  for (let k = 0; k < 6; k++) {
    const u = mix(a + 0.08, b - 0.08, k / 5);
    plank("timber", at(u, -0.05, LOFT - 0.14), at(u, deep + 0.1, LOFT - 0.14), 0.17, 0.19, worn(0x40291f, k));
    fixtureBox(valley.e, "timber", u, LOFT - 0.14, deep + 0.104, 0.15, 0.17, 0.012, 0xb7ab9c);
    beam("timber", at(u, 0.02, LOFT - 0.52), at(u, deep * 0.62, LOFT - 0.23), 0.11, worn(0x40291f, k + 9), false, 0.13);
  }
  crossed([a, deep - 0.05], [b, deep - 0.05], LOFT, { high: 0.84, bay: 0.74, double: true });
  crossed([b, 0.06], [b, deep - 0.05], LOFT, { high: 0.84 });
  crossed([a, 0.06], [a, deep - 0.05], LOFT, { high: 0.84 });
  beam("timber", at(a, deep - 0.05, LOFT), at(a, deep - 0.05, under(a) - 0.12), 0.08, worn(CROSSED, 4));

  // Middle balcony over its scalloped fringe; its west end runs in front of the boarded annexe.
  const west = -0.72, end = 9.44, out = 0.78;
  floorOf(west, end, out, MIDDLE, CROSSED, [west + 0.1, 0.9, 2.2, 3.8, 5.2, 6.7, 8.0, end - 0.1]);
  crossed([west, out - 0.05], [end, out - 0.05], MIDDLE, { posts: [1.67, 5.85, end - west - 0.03] });
  crossed([end, 0.06], [end, out - 0.05], MIDDLE);
  plank("timber", at(west, out + 0.01, MIDDLE - 0.09), at(end + 0.02, out + 0.01, MIDDLE - 0.09), 0.03, 0.14, worn(CROSSED, 6));
  for (let u = west + 0.07; u < end; u += 0.14) beam("timber", at(u, out + 0.002, MIDDLE - 0.16), at(u, out + 0.018, MIDDLE - 0.16), 0.062, worn(CROSSED, 6), true);

  // Gallery on its posts, then the stair down to the yard.
  const last = 9.5, front = 0.9;
  floorOf(west, last, front, GALLERY, GREY, [west + 0.1, 1.15, 2.6, 4.3, 5.9, 7.35, 8.55, last - 0.08]);
  crossed([west, front - 0.05], [last, front - 0.05], GALLERY, { high: 0.95, posts: [8.05, last - west - 0.02] });
  plank("timber", at(west, front - 0.06, GALLERY - 0.27), at(last, front - 0.06, GALLERY - 0.27), 0.14, 0.17, worn(GREY, 3));
  for (const [k, u] of [-0.45, 1.15, 2.6, 7.35, 8.55, last - 0.1].entries()) {
    const y = yard(u) - 0.1;
    beam("timber", at(u, front - 0.06, y), at(u, front - 0.06, GALLERY - 0.35), 0.13, worn(GREY, k + 11));
    box("stone", ...at(u, front - 0.06, yard(u) + 0.03), 0.26, 0.16, 0.26, 0.57, 0x9c988c);
  }
  stair(last, front);
}

/** Open stair from the gallery to the yard: two strings, thick treads, crossed guard, upright slats under it. */
function stair(from, front) {
  const count = 13, top = GALLERY, low = yard(12), run = 2.95, near = front - 0.06, far = 0.08, line = (u) => mix(top, low, (u - from) / run);
  for (const v of [near, far]) plank("timber", at(from - 0.02, v, line(from) - 0.17), at(from + run + 0.12, v, line(from + run) - 0.13), 0.06, 0.3, worn(v === near ? color(0x8c6a50).multiplyScalar(1.15) : GREY, v * 5));
  for (let k = 1; k < count; k++) { const u = from + (run * (k - 0.5)) / (count - 1), y = mix(top, low, k / count); plank("timber", at(u, far + 0.03, y - 0.02), at(u, near - 0.03, y - 0.02), 0.27, 0.042, worn(GREY, k * 2)); }
  crossed([from + 0.05, near], [from + run, near], (t) => line(from + 0.05 + t), { high: 0.92, bay: 0.62, posts: [0.05, run - 0.08] });
  plank("timber", at(from + 0.35, 0.07, line(from + 0.35) + 0.9), at(from + run, 0.07, line(from + run) + 0.9), 0.05, 0.09, worn(RED, 2));
  for (const u of [from + 0.5, from + run / 2, from + run - 0.15]) box("timber", ...at(u, 0.03, line(u) + 0.86), 0.05, 0.06, 0.08, -0.57, 0x5a3626);
  for (let k = 0; k < 13; k++) { const u = from + 0.12 + k * 0.16; plank("timber", at(u, near - 0.06, yard(u) - 0.05), at(u, near - 0.06, line(u) - 0.3), 0.022, 0.13, worn(0x8c8378, k * 3)); }
}

/** East side: boards under the eave, French window on the terrace, loggia of the second dwelling over its garage. */
function eastSide() {
  const glass = opening(-3.6, -2.65, TERRACE.level, 68.72, 0.24, { solid: true }), top = () => under(E), base = (v) => foot(E + 0.15, v);
  east.panel("plaster", -0.42, 0, base, 70.6, WHITE);
  east.panel("plaster", -5.75, -0.42, base, 70.6, LAVENDER, [glass]);
  east.panel("plaster", L0, -5.75, base, 70.6, WHITE);
  east.panel("paint", L0, 0, 70.6, top, BACKING);
  lappedBoards(east, L0 + 0.01, -0.01, 70.5, () => top() - 0.02, BOARDS, { pitch: 0.155, batch: "timber" });
  surround(east, glass, 0.1, true);
  sash(east, glass, 2, { kick: 0.4 });
  for (const [a, b] of [[glass.a - 0.5, glass.a - 0.03], [glass.b + 0.03, glass.b + 0.5]]) {
    const m = (a + b) / 2, put = (t, y, w, h, d = 0.045, z = 0.04) => east.put("timber", t, y, d, w, h, z, worn(RED, t + y)), [y0, y1] = [glass.y0 + 0.05, glass.y1];
    for (const t of [a + 0.035, b - 0.035]) put(t, (y0 + y1) / 2, 0.07, y1 - y0);
    for (const y of [y0 + 0.05, y0 + 0.95, y1 - 0.035]) put(m, y, b - a - 0.14, 0.09);
    for (let y = y0 + 0.13; y < y1 - 0.08; y += 0.06) if (Math.abs(y - y0 - 0.95) > 0.06) put(m, y, b - a - 0.14, 0.044, 0.04, 0.03);
  }
  // Loggia: cream render, two doors on the return wall, two narrow windows on each floor, garage under the slab.
  const inner = f.north(L0), end = f.south(L1), back = f.east(BACK), floor = PARKING - 0.4, high = (u) => under(u) - 0.02;
  const doors = [opening(16.32, 17.08, PARKING + 0.02, 68.25, 0.12, { solid: true }), opening(16.32, 17.08, DECK, 71.15, 0.12, { solid: true })], slots = [67.55, 70.2].flatMap((y) => [-7.5, -8.05].map((v) => opening(v - 0.16, v + 0.16, y, y + 0.76, 0.2)));
  const garage = opening(-10.75, -8.5, PARKING, 68.62, 0.2, { solid: true }), room = opening(-9.95, -9.05, DECK, 71.2, 0.2, { solid: true });
  inner.panel("plaster", BACK, E, floor, high, CREAM, doors);
  end.panel("plaster", BACK, E, floor, high, CREAM);
  back.panel("plaster", L1, L0, floor, () => high(BACK), CREAM, [...slots, garage, room]);
  east.panel("plaster", NE[1], L1, base, top, CREAM);
  for (const h of doors) { leaf(inner, h, BROWN, { d: -0.07, hinge: -1 }); for (const y of [0.3, 0.72]) inner.put("timber", (h.a + h.b) / 2, mix(h.y0, h.y1, y), -0.045, 0.56, 0.6, 0.02, worn(BROWN, y * 9)); inner.put("iron", h.b - 0.09, h.y0 + 1.0, -0.03, 0.03, 0.14, 0.05, 0x2a2826); }
  for (const h of slots) { sash(back, h, 1); back.put("plaster", (h.a + h.b) / 2, h.y0 - 0.035, 0.02, 0.5, 0.07, 0.2, WHITE); }
  sash(back, room, 2, { kick: 0.4 });
  leaves(back.e, room.a + 12, room.b + 12, room.y0 + 0.05, room.y1, BROWN);
  const wide = (garage.b - garage.a) / 2;
  for (const [a, b] of [[garage.a, garage.a + wide - 0.006], [garage.b - wide + 0.006, garage.b]]) leaf(back, { ...garage, a, b }, 0x6a4030, { d: -0.12, n: 7, hinge: a === garage.a ? -1 : 1 });
  // Slab of the loggia with its slatted guard.
  const face = 17.3, slab = [[BACK - 0.05, L0], [face, L0], [face, L1], [BACK - 0.05, L1]];
  castSlab((u, v, y) => at(u, v, y), [slab[1], slab[2], slab[3], slab[0]], () => DECK, DECK - 0.17, 0xe9e6de, 1);
  flatSheet(slab.map(([u, v]) => at(u, v, DECK - 0.17)), 0xe0dccf, "plaster");
  slatted([face - 0.08, L0 - 0.03], [face - 0.08, L1 + 0.03], () => DECK, color(0xb06c34).multiplyScalar(1.35), 0.97, 0.13);
  beam("timber", at(E - 0.12, L0, under(E) - 0.13), at(E - 0.12, L1, under(E) - 0.13), 0.2, 0x4c3022, false, 0.24);
  flatSheet([at(BACK, L0, under(BACK) - 0.03), at(18.42, L0, under(18.42) - 0.03), at(18.42, L1, under(18.42) - 0.03), at(BACK, L1, under(BACK) - 0.03)], 0x8a5a3c, "timber");
}

/** Guard of upright boards between two rails, posts every 1.7 m, its foot on `level(u)`. */
function slatted(p, q, level, shade, high = 0.92, pitch = 0.135) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / pitch), pt = (t, h) => at(mix(p[0], q[0], t / len), mix(p[1], q[1], t / len), level(t / len) + h), posts = Math.max(1, Math.round(len / 1.7));
  for (let k = 0; k < n; k++) { const t = (len * (k + 0.5)) / n; plank("timber", pt(t, 0.07), pt(t, high - 0.12), 0.024, 0.078, worn(shade, k * 1.9)); }
  for (const h of [0.16, high - 0.15]) beam("timber", pt(0, h), pt(len, h), 0.04, worn(shade, h * 9), false, 0.075);
  plank("timber", pt(-0.05, high), pt(len + 0.05, high), 0.13, 0.045, worn(shade, 5));
  for (let k = 0; k <= posts; k++) beam("timber", pt((len * k) / posts, -0.12), pt((len * k) / posts, high - 0.02), 0.085, worn(shade, k * 4));
}

/** Terrace slab on the slope, guard of old boards, parking behind its low wall by the road. */
function eastGround() {
  const { edge, from, to, level } = TERRACE, grey = color(0x8d7a64).multiplyScalar(1.2), slab = [[edge, from], [edge, to], [E, to], [E, from]];
  castSlab((u, v, y) => at(u, v, y), [[E, from], [edge, from], [edge, to], [E, to]], () => level, level - 0.17, SLAB, 2);
  flatSheet(slab.map(([u, v]) => at(u, v, level - 0.17)), 0x9f9b91, "aged");
  for (const v of [-1.2, -4.4]) for (const s of [0, 1]) plank("aged", at(E, v, level - 0.3 - 0.16 * s), at(edge - 0.25 - 0.45 * s, v, level - 0.25 - 0.08 * s), 0.22, 0.16, 0xa8a499);
  slatted([edge - 0.07, from - 0.07], [edge - 0.07, to], () => level, grey);
  slatted([E + 0.05, from - 0.07], [edge - 0.2, from - 0.07], () => level, grey);
  // The guard goes on along the parking in paler boards, then turns back (photograph 137 of Christmas 2026).
  const line = [[edge - 0.07, to - 0.15], [20.7, -6.8], [22.1, -7.08], [22.35, -8.0]], heights = [level, PARKING, PARKING + 0.04, PARKING + 0.05], silver = color(0xa39a8a).multiplyScalar(1.5);
  for (let k = 1; k < line.length; k++) slatted(line[k - 1], line[k], (t) => mix(heights[k - 1], heights[k], t), k > 1 ? silver : grey);
  // Thin slates stacked dry, holding the bank below the parking: long and short ones, none quite level, black gaps between them.
  for (let i = 1; i < SLATES.length; i++) {
    const [p, q] = [SLATES[i - 1], SLATES[i]], len = Math.hypot(q[0] - p[0], q[1] - p[1]), yaw = -0.5714 - Math.atan2(q[1] - p[1], q[0] - p[0]), foot = (m) => ground(...farmAt(mix(p[0], q[0], m), mix(p[1], q[1], m) + 0.35)) - 0.1;
    for (let row = 0; row < 34; row++) for (let t = -0.3 * noise(row * 3.1), k = 0; t < len; k++) {
      const n = row * 7.3 + k * 2.9 + i * 5, long = 0.28 + 0.62 * noise(n), m = Math.max(0, Math.min(1, (t + long / 2) / len)), y = 65.86 - row * 0.046 + 0.05 * Math.sin((t + i * 3) * 1.7), out = 0.09 * noise(row * 5.7 + k * 3.3), [x, z] = farmAt(mix(p[0], q[0], m), mix(p[1], q[1], m) - 0.12 + out);
      if (y > foot(m)) box("rock", x, y - 0.02, z, long - 0.02, 0.026 + 0.014 * noise(n + 1), 0.4, yaw + 0.12 * (noise(n + 2) - 0.5), color([0x6c6a64, 0x57595a, 0x7a766c, 0x625c52][(row * 3 + k) % 4]).multiplyScalar(0.85 + 0.5 * noise(n + 3)));
      t += long;
    }
  }
  // Low edge of stones round the parking.
  rubbleWall([[22.45, -7.42], [24.7, -7.95], [27.3, -8.6]].map(([u, v]) => farmAt(u, v)), { width: 0.3, material: "stone", shade: 0xa8a294, seed: 137, topAt: (x, z) => PARKING + 0.08 + 0.035 * Math.max(0, 0.8412 * (x - 50.716) + 0.5407 * (z + 32.476) - 21.4) });
  // Split logs under the slab, out of the rain.
  const stack = f.side([18.75, -3.4], [18.75, -0.9], 1);
  logPile(stack, 0, stack.len, (u) => ground(...farmAt(18.75, u - 3.4)) - 0.02, (u) => 65.62 + 0.04 * Math.sin(u * 5), 0, 2261, 0xf2d4a4, 0.42);
  // Low wall of cast concrete between the parking and the road, letter box on its end.
  const wall = [farmAt(18.05, -11.8), farmAt(21.98, -11.05)], top = (x, z) => ground(x, z) + 0.55;
  renderedWall(wall, { width: 0.36, topAt: (x, z) => Math.max(top(x, z), PARKING + 0.72), shade: 0xa8a498, material: "aged" });
  const [x, , z] = at(18.85, -11.54, 0);
  letterBox(standing(x, z, -0.57 + Math.PI), 0, PARKING + 0.86, -0.135, { wide: 0.36, high: 0.27, deep: 0.27, shade: 0x274a38 });
}

/** Road wall: concrete blocks at the east end, ochre rubble under a worn band of lime, silver boards in the gable. */
function roadWall() {
  const face = f.side(NE, NW, Math.sign(-1)), len = face.len, roofAt = (u) => under(mix(NE[0], NW[0], u / len)), shift = 2.1, footAt = (u) => { const [x, , z] = face.at(u, 0, 0.1); return ground(x, z); };
  const cuts = [...new Set([0, 2.1, 5.7, (E - BREAK) / 0.992, (E - RIDGE) / 0.992, len])].sort((a, b) => a - b), panel = (mat, a, b, low, high, shade, d = 0) => facadePanel(face, mat, a, b, low(a), low(b), high(a), high(b), color(shade), d), flat = (y) => () => y;
  const deep = (u) => footAt(u) - 0.4;
  panel("block", 0, 2.1, deep, roofAt, 0xd6d3ca);
  panel("block", 2.1, 5.7, flat(71.45), roofAt, 0xd6d1c4);
  // One skin: rubble at the foot, worn lime with the stones showing through it, rubble again up to the boards (lALM4H, jFlrzw).
  const steps = [2.1];
  for (const end of cuts.filter((u) => u >= 5.7)) for (let from = steps.at(-1), n = Math.ceil((end - from) / 0.3), i = 1; i <= n; i++) steps.push(mix(from, end, i / n));
  const worn = (u) => footAt(u) + 0.34 + 0.2 * Math.sin(u * 0.9 + 1) + 0.1 * Math.sin(u * 2.7) + 0.07 * Math.sin(u * 7.3 + 1), lime = (u) => 70.45 + 0.012 * u + 0.18 * Math.sin(u * 1.1 + 2) + 0.1 * Math.sin(u * 4.1) + 0.08 * Math.sin(u * 9.7);
  for (let k = 1; k < steps.length; k++) {
    const [p, q] = [steps[k - 1], steps[k]];
    panel("masonry", p, q, deep, worn, 0xd9c4ac);
    panel(getBuildingContext().batches.limed ? "limed" : "roughcast", p, q, worn, lime, 0xead9c4);
    panel("masonry", p, q, lime, q <= 5.71 ? flat(71.45) : roofAt, 0xd9c4ac);
  }
  fixtureBox(face, "stone", 6.4 + shift, footAt(8.5) + 1.62, 0.05, 0.86, 0.24, 0.12, 0xb3aea2);
  fixtureBox(face, "timber", 6.4 + shift, footAt(8.5) + 1.0, 0.05, 0.6, 1.02, 0.07, color(0xa04a3a).multiplyScalar(1.5));
  const silver = 0xccc8c0, high = (u) => roofAt(u) - 0.03;
  boardWall(face, 3.7 + shift, 5.9 + shift, () => 70.95, () => 72.25, silver, { width: 0.2, depth: 0.05, seed: 3 });
  for (const [a, b, low, seed] of [[5.7, cuts[3], 72.12, 5], [cuts[3], cuts[4], 72.12, 6], [cuts[4], 16.5, 72.94, 1]]) if (b - a > 0.3) boardWall(face, a, b, () => low, high, silver, { width: 0.21, depth: 0.06, seed });
}

/** North-west side: rubble, ochre render above, two canopies of folded steel on brackets, boarded bay standing out. */
function northWest() {
  const back = f.side(NW, [0, 0], -1), s = back.len, lowAt = (u) => { const [x, , z] = back.at(u, 0, 0.1); return ground(x, z); }, topAt = (u) => under(mix(NW[0], 0, u / s));
  // Read on CGH9qL and xyOp_p together (3 cm apart), their scale set by the LiDAR of the roof. One skin: rubble, render, rubble behind the boards.
  const BAY = 7.27, BOARDS = 3.78, eave = 72.18, cuts = [0, s / 4, BOARDS, BAY, s];
  for (let k = 1; k < cuts.length; k++) {
    const [p, q] = [cuts[k - 1], cuts[k]], right = p >= BOARDS - 0.01, from = right ? 69.9 : 70.66, to = right ? 71.4 : eave;
    facadePanel(back, "masonry", p, q, lowAt(p) - 0.4, lowAt(q) - 0.4, from, from, color(0xb9ac98));
    facadePanel(back, "aged", p, q, from, from, to, to, color(right ? 0xc6bb9f : 0xc2ae98));
    facadePanel(back, "masonry", p, q, to, to, topAt(p), topAt(q), color(0x8d8271));
  }
  // Old beam under the eave, slate on the render, slit; boards of the barn, with the wide one that closes them and the ends of two beams.
  fixtureBox(back, "timber", 1.85, eave + 0.11, 0.05, 3.7, 0.22, 0.12, 0xa89578);
  const slate = [[2.97, 71.75], [3.36, 71.41], [3.48, 71.62], [3.49, 72.09], [3.39, 72.06]].map(([u, y]) => back.at(u, y, 0.022));
  for (let k = 2; k < slate.length; k++) getBuildingContext().batches.paint.tri(slate[0], slate[k - 1], slate[k], color(0x6d6b6e), [[0, 0], [1, 0], [1, 1]]);
  fixtureBox(back, "timber", 5.39, 70.86, 0.012, 0.12, 0.33, 0.03, 0x231f1a);
  boardWall(back, BOARDS, s, () => 71.17, (u) => topAt(u) - 0.05, 0xa89c8d, { width: 0.19, depth: 0.16, seed: 2 });
  fixtureBox(back, "timber", 3.7, 71.72, 0.15, 0.2, 1.0, 0.3, 0x8f7760);
  for (const [u, y] of [[4.05, 71.5], [4.12, 71.12]]) fixtureBox(back, "timber", u, y, 0.2, 0.26, 0.17, 0.3, 0x6f5f4d);
  // Two canopies of folded steel: flashing on the wall, seams, zinc gutter over a scalloped fringe, oak brackets.
  const oak = color(0xa05c38).multiplyScalar(1.35), steel = 0x4b484a, fringe = teeth();
  for (const [from, to, y, fall, props] of [[-0.04, 4.27, 70.66, 0.52, [0.66, 3.3]], [3.86, BAY - 0.02, 69.92, 0.48, [4.14, 6.72]]]) {
    const depth = 1.02, on = (u, d, lift = 0) => back.at(u, y - (fall * d) / depth + lift, d);
    flatSheet([on(from, 0.02), on(to, 0.02), on(to, depth), on(from, depth)], steel, "paint");
    fixtureBox(back, "paint", (from + to) / 2, y + 0.05, 0.015, to - from, 0.13, 0.03, 0x55565a);
    const seams = Math.round((to - from) / 0.33);
    for (let k = 0; k <= seams; k++) { const u = mix(from + 0.01, to - 0.01, k / seams); beam("paint", on(u, 0.03, 0.014), on(u, depth, 0.014), 0.024, 0x565357); }
    fixtureBox(back, "timber", (from + to) / 2, y - fall - 0.07, depth - 0.05, to - from - 0.04, 0.12, 0.04, oak);
    scallops(fringe, back.at(from + 0.04, y - fall - 0.17, depth - 0.05), back.at(to - 0.04, y - fall - 0.17, depth - 0.05), 0.09, oak);
    beam("zinc", on(from, depth + 0.05, -0.01), on(to, depth + 0.05, -0.01), 0.05, 0xb9bdbd, true);
    for (const u of props) {
      fixtureBox(back, "timber", u, y - 1.02, 0.09, 0.16, 1.1, 0.17, oak);
      fixtureBox(back, "timber", u, y - fall - 0.12, depth * 0.45, 0.15, 0.16, depth * 0.88, oak);
      beam("timber", back.at(u, y - 1.38, 0.15), back.at(u, y - fall - 0.18, depth * 0.72), 0.13, oak);
    }
  }
  fringe.dispose();
  // Rain water: from the upper gutter to the lower canopy, then along the wall to the ground.
  beam("zinc", back.at(4.05, 70.08, 1.05), back.at(3.95, 69.9, 0.12), 0.035, 0xb9bdbd, true);
  beam("zinc", back.at(4, 69.4, 1.05), back.at(3.92, 69.05, 0.09), 0.035, 0xb9bdbd, true);
  beam("zinc", back.at(3.92, 69.07, 0.09), back.at(3.92, lowAt(3.92), 0.09), 0.035, 0xb9bdbd, true);
  fixtureBox(back, "paint", 0.2, 69.03, 0.18, 0.34, 0.31, 0.34, 0xd9d3c6);
  // Low cellar door in its cement frame, half hidden by the dead weeds of the foot.
  const step = lowAt(2.28), head = Math.max(68.43, step + 1.55);
  fixtureBox(back, "aged", 2.28, (step - 0.2 + head) / 2, 0.02, 1.01, head - step + 0.2, 0.06, 0xb9b4a8);
  fixtureBox(back, "timber", 2.31, (step + head - 0.3) / 2, 0.055, 0.7, head - 0.3 - step, 0.03, 0x84705c);
  dryGrass(getBuildingContext().batches.standingGrass, 900, (random) => { const u = 0.4 + 6.7 * random(), [x, , z] = back.at(u, 0, 0.15 + 1.1 * random()); return Math.abs(u - 2.31) < 0.55 ? null : [x, ground(x, z), z]; }, 1175, 0.95, [0xb3a17f, 0x9e8a65, 0x7b7646, 0x938359, 0xa9926d]);
}

/** Boarded annexe at the west corner, a door on each balcony, under its rusty sheets. */
function annexe() {
  const west = -1.0, north = -2.28, roofAt = (u) => 71.78 + 0.58 * (u - 0.05), g = planSides(farmAt, { across: [west, 0], along: [north, 0] }), old = 0x9a9085;
  const doors = [opening(-0.86, -0.08, GALLERY, 68.4, 0.06, { solid: true, reveal: 0x4a2a20 }), opening(-0.86, -0.08, MIDDLE, 70.7, 0.06, { solid: true, reveal: 0x4a2a20 })], high = (u) => roofAt(u) - 0.08;
  g.south(0).panel("paint", west, 0, (u) => foot(u, 0.15), high, 0x1f1713, doors);
  lappedBoards(g.south(0), west, 0, yard(-1) - 0.05, high, 0x6a4030, { pitch: 0.165, wear: true, batch: "timber", holes: doors });
  leaf(g.south(0), doors[0], RED, { d: -0.03, n: 5 });
  leaf(g.south(0), doors[1], BROWN, { d: -0.03, n: 5 });
  for (const [side, a, b, top, place] of [[g.west(west), north, 0, () => high(west), (v) => foot(west - 0.15, v)], [g.north(north), west, 0, high, (u) => foot(u, north - 0.15)]]) {
    side.panel("paint", a, b, place, top, 0x1f1a16);
    lappedBoards(side, a, b, Math.min(place(a), place(b)) + 0.25, top, old, { pitch: 0.19, wear: true, batch: "timber" });
  }
  const [p, q, v0, v1] = [-1.52, 0.02, -2.56, 0.95];
  for (let k = 0; k < 4; k++) { const [a, b] = [mix(v0, v1, k / 4), mix(v0, v1, (k + 1) / 4)], lift = 0.01 * (k % 2); flatSheet([at(q, a, roofAt(q) + lift), at(q, b, roofAt(q) + lift), at(p, b, roofAt(p) + lift), at(p, a, roofAt(p) + lift)], [0x877a74, 0x7a6660, 0x9c9894, 0x80685f][k], "rustedZinc"); }
  for (const v of [v0 + 0.02, 0.35, v1 - 0.02]) plank("timber", at(q, v, roofAt(q) - 0.06), at(p, v, roofAt(p) - 0.06), 0.05, 0.1, 0x5a4234);
  beam("timber", at(west - 0.02, 0.86, 70.0), at(west - 0.02, 0.86, roofAt(west) - 0.1), 0.09, 0x5a4234);
}

const RUST = 0x8d8480, PALE = 0xbcc2ca, CAPPED = 0x888d90;
/** Roof in three planes: rusty sheets with standing snow hooks towards the west, new pale ones towards the east. */
function roof() {
  const front = (u) => 1.65 - 0.035 * u, rear = (u) => -10.8 - 0.107 * u, [w, e] = [-0.12, 18.52], ring = (a, b) => [[a, rear(a)], [b, rear(b)], [b, front(b)], [a, front(a)]].map(([u, v]) => farmAt(u, v)), uOf = (x, z) => 0.8412 * (x - 50.716) + 0.5407 * (z + 32.476), vOf = (x, z) => -0.5407 * (x - 50.716) + 0.8412 * (z + 32.476), high = (x, z) => slope(uOf(x, z));
  roofing([[ring(w, RIDGE), high, "rustedZinc", RUST], [ring(RIDGE, BREAK), high, "zinc", PALE], [ring(BREAK, e), high, "zinc", PALE]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: 0x4a4038, timber: 0x5a3626, gutters: 0x7f8686 });
  for (const s of [-1, 1]) plank("tiles", at(RIDGE + 0.1 * s, rear(RIDGE), slope(RIDGE) - 0.012), at(RIDGE + 0.1 * s, front(RIDGE), slope(RIDGE) - 0.012), 0.22, 0.012, CAPPED);
  // Verges of folded steel over a dark board.
  for (const [edge, out] of [[front, 1], [rear, -1]]) for (const [a, b] of [[w, RIDGE], [RIDGE, BREAK], [BREAK, e]]) {
    plank("paint", at(a, edge(a) + 0.03 * out, slope(a) - 0.05), at(b, edge(b) + 0.03 * out, slope(b) - 0.05), 0.05, 0.19, CAPPED);
    plank("timber", at(a, edge(a) + 0.005 * out, slope(a) - 0.2), at(b, edge(b) + 0.005 * out, slope(b) - 0.2), 0.03, 0.12, 0x3f2a20);
  }
  // Ribs of the sheets, hooks standing on one rib in two of the old ones, small stops above the east eave.
  const pan = 0.48, first = Math.ceil(-10.7 / pan), last = Math.floor(1.6 / pan);
  for (let k = first - 4; k <= last; k++) {
    const v = k * pan;
    if (k >= first) plank("paint", at(w + 0.03, v, slope(w) + 0.022), at(RIDGE - 0.12, v, slope(RIDGE - 0.12) + 0.012), 0.03, 0.03, k % 3 ? 0x7d7672 : 0x83685c);
    const near = Math.max(RIDGE + 0.12, (-v - 10.8) / 0.107 + 0.05);
    if (near < BREAK) plank("paint", at(near, v, slope(near) + 0.012), at(BREAK, v, slope(BREAK) + 0.012), 0.03, 0.03, 0xa7acb2);
    if (near < e && v < front(e)) {
      plank("paint", at(Math.max(BREAK, near), v, slope(Math.max(BREAK, near)) + 0.012), at(e - 0.03, v, slope(e) + 0.02), 0.03, 0.03, 0xa7acb2);
      for (const d of [0.4, 1]) { const u = e - d - 0.3 * (k & 1), y = slope(u) + 0.052; plank("paint", at(u, v + pan / 2 - 0.1, y), at(u, v + pan / 2 + 0.1, y), 0.03, 0.07, 0x70777c); }
    }
    if (k >= first && k % 2 === 0) for (let j = 0; j < 4; j++) {
      const u = 0.7 + j * 1.35 + 0.65 * (((k / 2) & 1)), y = slope(u) + 0.03;
      plank("paint", at(u, v, y), at(u, v, y + 0.24), 0.035, 0.035, 0x4f4a47);
      plank("paint", at(u, v - 0.12, y + 0.14), at(u, v + 0.12, y + 0.14), 0.03, 0.03, 0x4f4a47);
    }
  }
  // Purlins under the front overhang, with long braces from the boards.
  for (const [k, u] of [0.35, 2.15, 3.9, 5.5, RIDGE, 8.8, 10.7, 12.7, 14.9, 17.2].entries()) {
    const y = slope(u) - 0.3, out = front(u) - 0.18;
    plank("timber", at(u, -0.15, y), at(u, out, y), 0.2, 0.24, worn(0x4a2e22, k));
    if (k > 0 && k < 7) beam("timber", at(u, 0.1, y - 1.35), at(u, out - 0.3, y - 0.1), 0.12, worn(0x4a2e22, k + 20), false, 0.12);
    plank("timber", at(u * 0.97 + 0.4, rear(u) + 1.3, y), at(u * 0.97 + 0.4, rear(u) + 0.2, y), 0.18, 0.22, worn(0x6a5648, k + 40));
  }
  chimneys();
  aerial();
  // Rain pipes: west corner of the front, middle of the east side.
  const pipe = (points, r, shade) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], r, shade, true); };
  pipe([at(-0.08, 0.5, slope(0) - 0.16), at(0.18, 0.1, 71.9), at(0.18, 0.1, yard(0) + 0.05)], 0.052, 0x9fb0b8);
  pipe([at(18.56, -5.3, slope(e) - 0.12), at(18.56, -5.3, slope(e) - 0.26), at(E + 0.09, -5.55, 70.75), at(E + 0.09, -5.55, 66.4)], 0.052, 0x93a2a0);
}

/** Four stacks: two tall narrow ones, the large one under its slab, one with two capped flues. */
function chimneys() {
  for (const [u, v, h, w, shade] of [[6.01, -9.12, 1.15, 0.42, 0xb3aca0], [4.29, -4.21, 1.0, 0.42, 0xb0aaa0]]) {
    const y = slope(u), [x, , z] = at(u, v, 0);
    box("plaster", x, y + (h - 0.3) / 2, z, w, h + 0.3, w * 0.9, -0.57, shade);
    box("paint", x, y + 0.03, z, w + 0.12, 0.12, w + 0.08, -0.57, 0x6f6a66);
    chimneyHead(x, y + h + 0.32, z, w, -0.57, shade);
  }
  const [x, , z] = at(10.95, -1.99, 0), y = slope(10.95), pale = 0xc9c0b0;
  box("paint", x, y + 0.45, z, 0.78, 1.5, 0.62, -0.57, pale);
  box("paint", x, y + 1.24, z, 0.92, 0.08, 0.76, -0.57, 0x8f8b82);
  for (const a of [-0.36, 0.36]) for (const b of [-0.26, 0.26]) box("paint", x + 0.841 * a - 0.541 * b, y + 1.4, z + 0.541 * a + 0.841 * b, 0.11, 0.26, 0.11, -0.57, 0x8f8b82);
  box("paint", x, y + 1.38, z, 0.44, 0.22, 0.34, -0.57, 0x1c1b19);
  box("paint", x, y + 1.57, z, 1.12, 0.08, 0.94, -0.57, 0x9a968c);
  const [p, , q] = at(14.45, -5.6, 0), l = slope(14.45);
  box("paint", p, l + 0.35, q, 0.86, 1.3, 0.5, -0.57, 0xbfb6a6);
  box("paint", p, l + 1.03, q, 0.98, 0.07, 0.62, -0.57, 0x8f8b82);
  for (const a of [-0.22, 0.22]) {
    const [m, n] = [p + 0.841 * a, q + 0.541 * a];
    beam("paint", [m, l + 1.05, n], [m, l + 1.42, n], 0.1, 0x4a4744, true);
    box("paint", m, l + 1.46, n, 0.36, 0.03, 0.36, -0.57, 0x3c3a38);
  }
}

/** Television aerial on its mast, by the last stack. */
function aerial() {
  const [x, y, z] = at(13.7, -5.4, slope(13.7)), top = y + 2.5, tone = 0x8d9294, bar = (a, b, w) => beam("paint", a, b, w, tone, true);
  bar([x, y - 0.1, z], [x, top, z], 0.02);
  bar([x - 0.5, top - 0.1, z - 0.32], [x + 0.55, top - 0.1, z + 0.35], 0.011);
  for (let k = 0; k < 8; k++) { const t = mix(-0.48, 0.53, k / 7), h = 0.2 - 0.012 * k; bar([x + t + 0.54 * h, top - 0.1, z + 0.64 * t - 0.84 * h], [x + t - 0.54 * h, top - 0.1, z + 0.64 * t + 0.84 * h], 0.005); }
}

/** Dry-stone wall before the yard, wire fence behind it, gate with its steps, stacked wood under the gallery. */
function frontYard() {
  const top = (x, z) => yard(0.8412 * (x - 50.716) + 0.5407 * (z + 32.476)) + 0.03;
  for (const [k, line] of YARD_WALL.entries()) rubbleWall(line.map((p) => farmAt(...p)), { height: 0.75, width: 0.42, material: "masonry", shade: 0xa29c8f, topAt: top, flat: 0xa6a297, seed: 220 + k });
  const [a, b] = GATE, m = (a + b) / 2, low = ground(...farmAt(m, 2.75));
  flight({ from: [...farmAt(m, 1.42), yard(m)], to: [...farmAt(m, 2.4), low], width: b - a - 0.06, count: 4, base: low - 0.4 }, 0xaaa69b);
  const v = 1.5, post = (u, high = 1.25) => beam("timber", at(u, v, yard(u) - 0.2), at(u, v, yard(u) + high), 0.075, worn(GREY, u), true);
  for (const [from, to] of [[-1.4, a - 0.06], [b + 0.06, 18.3]]) {
    const n = Math.round((to - from) / 2.1), line = [];
    for (let k = 0; k <= n; k++) post(mix(from, to, k / n));
    for (let k = 0; k <= n * 2; k++) { const u = mix(from, to, k / (n * 2)), [x, , z] = at(u, v + 0.05, 0); line.push([x, yard(u) + 0.04, yard(u) + 1.05, z]); }
    wireMesh(line, 0xaeb2b0, { plain: true });
    if (from < 0) for (let k = 0; k < n; k++) beam("timber", at(mix(from, to, k / n), v + 0.05, yard(mix(from, to, k / n)) + 1.12), at(mix(from, to, (k + 1) / n), v + 0.05, yard(mix(from, to, (k + 1) / n)) + 1.12), 0.045, worn(GREY, k + 3), true);
  }
  // Gate of old slats with its brace, standing open towards the wall.
  const g = f.side([b, v + 0.02], [b - 0.05, v - 0.86], 1), floor = yard(b) + 0.05;
  for (let k = 0; k < 8; k++) fixtureBox(g, "timber", 0.05 + k * 0.111, floor + 0.55, 0.0, 0.07, 1.05 + 0.08 * noise(k * 3), 0.02, worn(0x9a9184, k));
  for (const y of [0.2, 0.88]) fixtureBox(g, "timber", 0.44, floor + y, 0.024, 0.88, 0.08, 0.024, worn(0x9a9184, y * 9));
  beam("timber", g.at(0.05, floor + 0.24, 0.04), g.at(0.83, floor + 0.86, 0.04), 0.06, 0x9a9184, false, 0.02);
  for (const [from, to, high, seed, depth] of [[0.95, 2.45, 65.75, 2211, 0.42], [6.45, 7.2, 66.05, 2212, 0.5], [8.62, 9.35, 66.0, 2213, 0.5]]) logPile(valley.e, from, to, (u) => yard(u) + 0.03, (u) => high + 0.05 * Math.sin(u * 4), depth, seed, 0xd8b890, depth - 0.02);
}

/** Workshop: red-brown boards, white panes, pale corrugated roof falling to the west, lower and darker at its far end. */
function workshop() {
  const w = planSides(workshopAt, { across: [-6.6, 6.75], along: [-5.1, -0.35] }), put = (u, v, y) => { const [x, z] = workshopAt(u, v); return [x, y, z]; }, low = (u, v) => ground(...workshopAt(u, v)) - 0.3, line = (u) => 67.2 + 0.253 * u, split = -2.45, red = color(0x743c28).multiplyScalar(1.15), north = (u) => (u < split ? -3.7 : -5.1), base = 64.35;
  const door = opening(-0.69, 0.28, 64.0, 65.88, 0.08, { solid: true }), panes = [opening(4.89, 6.48, 67.48, 68.08, 0.07), opening(3.27, 4.45, 67.36, 67.78, 0.07), opening(-5.81, -5.02, 64.6, 65.26, 0.07), opening(-4.35, -3.93, 64.62, 65.24, 0.07)], holes = [door, ...panes], high = (u) => line(u) - (u < split ? 0.22 : 0.1), front = w.south(-0.35);
  front.panel("masonry", -6.6, 6.75, (u) => low(u, -0.2), base, 0x9a968a, [{ ...door, y1: base }]);
  front.panel("paint", -6.6, 6.75, base, (u) => high(u) - 0.02, 0x20130e, holes.map((h) => ({ ...h, y0: Math.max(h.y0, base) })), [split]);
  const skin = { pitch: 0.2, wear: true, batch: "timber", holes: holes.map((h) => ({ a: h.a - 0.02, b: h.b + 0.02, y0: h.y0 - 0.02, y1: h.y1 + 0.02 })) };
  for (const [a, b] of [[-6.6, split], [split, 6.75]]) lappedBoards(front, a, b, base - 0.06, (u) => high(u) - 0.03, red, skin);
  sash(front, door, 2, { shade: 0xcfcdc4, bars: 4, dusty: true });
  for (const [k, h] of panes.entries()) sash(front, h, k ? (k === 3 ? 1 : 2) : 3, { shade: k < 2 ? 0x6a3a28 : 0xc9c6bc, bars: k > 1 ? 1 : 0, dusty: true });
  for (const [side, a, b, level, u, tone] of [[w.east(6.75), -5.1, -0.35, line(6.75) - 0.1, 6.9, red], [w.west(-6.6), -3.7, -0.35, line(-6.6) - 0.22, -6.75, 0x7a5a48], [w.west(split), -5.1, -3.7, line(split) - 0.1, split - 0.15, 0x7a5a48]]) {
    const hole = u > 6 ? [opening(-1.6, -1.05, 67.2, 67.95, 0.07)] : [];
    side.panel("masonry", a, b, (v) => low(u, v), base + 0.1, 0x9a968a);
    side.panel("paint", a, b, base + 0.1, () => level - 0.02, 0x20130e, hole);
    lappedBoards(side, a, b, base + 0.04, () => level - 0.02, tone, { ...skin, holes: hole });
    if (hole.length) sash(side, hole[0], 1, { shade: 0x6a3a28, bars: 1 });
  }
  for (const [a, b] of [[-6.6, split], [split, 6.75]]) {
    const side = w.north(north(a + 0.1));
    side.panel("masonry", a, b, (u) => low(u, north(a + 0.1) - 0.15), base + 0.35, 0x9a968a);
    side.panel("paint", a, b, base + 0.35, (u) => high(u) - 0.02, 0x20130e);
    lappedBoards(side, a, b, base + 0.3, (u) => high(u) - 0.03, 0x7a5a48, { ...skin, holes: [] });
  }
  // Sheets: long white ones on the main part, three of them gone to rust; grey ones lower down.
  for (const [a, b, v0, v1, drop, tones] of [[split - 0.15, 7.45, -5.35, 0.05, 0, [0xb4bbc0, 0xabb2b7, 0xb8bfc4]], [-7.2, split + 0.1, -3.95, 0.05, 0.12, [0x8d9698, 0x969fa1]]]) {
    const n = 6, y = (u) => line(u) - drop;
    for (let k = 0; k < n; k++) {
      const [p, q] = [mix(v0, v1, k / n), mix(v0, v1, (k + 1) / n)], rusty = !drop && k === 3;
      for (const [c, d] of rusty ? [[a, 0.8], [0.8, 4.2], [4.2, b]] : [[a, b]]) flatSheet([put(d, p, y(d)), put(d, q, y(d)), put(c, q, y(c)), put(c, p, y(c))], rusty && c === 0.8 ? 0xab9488 : tones[k % tones.length], rusty && c === 0.8 ? "rustedZinc" : "zinc");
    }
    for (const [v, tall] of [[v1 + 0.026, 0.17], [v0 - 0.026, 0.12]]) plank("paint", put(a, v, y(a) - 0.05), put(b + 0.045, v, y(b) - 0.05), 0.045, tall, drop ? 0x868d8f : 0xb6babb);
    plank("paint", put(b + 0.026, v0, y(b) - 0.065), put(b + 0.026, v1, y(b) - 0.065), 0.045, 0.12, drop ? 0x868d8f : 0xb6babb);
    for (let u = a + 0.5; u < b; u += 1.55) plank("timber", put(u, v0 + 0.1, y(u) - 0.09), put(u, v1 - 0.06, y(u) - 0.09), 0.09, 0.12, 0x5a3a2a);
  }
}

export function addCrossedFarm() {
  valleyFront();
  balconies();
  eastSide();
  eastGround();
  roadWall();
  northWest();
  annexe();
  roof();
  frontYard();
  workshop();
}
