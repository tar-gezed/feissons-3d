// Barn and house of cinder blocks above the south road (BD TOPO 216583831 and 3830, numbers 116 and 115): bay of waney slabs on the valley front, hay door with
// its hoist under the east gable, two tall windows of the house behind their pickets, low lean-to against the slope. Roofs from the IGN LiDAR (4 cm), valley front
// and east gable from the panoramas _2NmiT, 2fggAM, dzDnfx and lI8d44 of October 2024 and the aerial photograph 0118; west gable and lean-to by logic.
import { color, mix, noise } from "../../core/utils.js";
import { cinderAt, UPPER_YARD } from "../../world/cinderBarn.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { planSides, plankDoor } from "../planSides.js";
import { beam, fixtureBox, plank, segment } from "../primitives.js";
import { roofWindow, skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { sash } from "./crossedFarm.js";

/** Barn: its walls, its roof. House: the same. Lean-to behind the barn. */
const W = 11, E = 28, N = 4.35, S = 16.25, RIDGE = 10.3, ROOF = { w: 10.15, e: 28.9, n: 3.55, s: 17.15 };
const HOUSE = { w: 1.3, n: 0.3, roof: { w: -0.4, e: W - 0.01, n: -0.25, s: 17.3 }, ridge: 10.2 }, SHED = { e: 27.8, n: 0.45, roof: { w: W + 0.02, e: 28.8, n: -0.1, s: N - 0.01 } };
const barn = (v) => 29.46 - (v < RIDGE ? 0.398 : 0.42) * Math.abs(v - RIDGE), house = (v) => 27.2 - (v < HOUSE.ridge ? 0.4 : 0.387) * Math.abs(v - HOUSE.ridge), shed = (v) => 23.72 + 0.36 * v;
const BLOCK = 0xaaaaa1, SLAB = color(0x8e5228).multiplyScalar(1.5), INNER = color(0x6e4026).multiplyScalar(1.4), JOINERY = color(0xb06a34).multiplyScalar(1.45), LEAF = color(0xb87a50).multiplyScalar(1.55), OLD = color(0x7a4632).multiplyScalar(1.35), SOFFIT = color(0xb07c50).multiplyScalar(1.4), PALE = color(0xc8a474).multiplyScalar(1.45);
const SHEET = 0x7c8a87, CAP = 0x95a19d, DARK = 0x464d50, STEEL = 0x56645c, PIPE = 0x9aa09e, IRON = 0x6d8060;
const at = (u, v, y) => { const [x, z] = cinderAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...cinderAt(u, v)), foot = (u, v) => soil(u, v) - 0.3;
const f = planSides(cinderAt, { across: [0, 29], along: [0, 17] }), south = f.south(S);
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.2, ...more }), solid = { solid: true };

/** Opening closed by crossed laths over the dark. */
function lattice(s, h) {
  const w = h.b - h.a, tall = h.y1 - h.y0, m = (h.a + h.b) / 2;
  s.put("paint", m, (h.y0 + h.y1) / 2, -0.16, w, tall, 0.02, 0x1c1713);
  for (const way of [-1, 1]) for (let k = -3; k < 9; k++) {
    const x = h.a + k * 0.2, p = (t) => (way > 0 ? x + t : h.a + h.b - x - t), from = Math.max(0, h.a - x), to = Math.min(tall, h.b - x);
    if (to - from > 0.08) beam("timber", s.point(p(from), h.y0 + from, -0.07 - 0.02 * way), s.point(p(to), h.y0 + to, -0.07 - 0.02 * way), 0.014, worn(PALE, k + way), false, 0.05);
  }
  for (const y of [h.y0 + 0.03, h.y1 - 0.03]) s.put("timber", m, y, -0.04, w, 0.06, 0.08, worn(SLAB, y));
}

/** Tall window in orange wood, pickets before its lower half. */
function balconette(h) {
  sash(south, h, 3, { shade: JOINERY });
  const n = 11, step = (h.b - h.a) / n;
  for (let k = 0; k < n; k++) south.put("timber", h.a + step * (k + 0.5), h.y0 + 0.52, 0.075, step * 0.66, 0.94, 0.025, worn(JOINERY, k * 1.9 + h.a, 0.2));
  for (const y of [h.y0 + 0.16, h.y0 + 0.86]) south.put("timber", (h.a + h.b) / 2, y, 0.045, h.b - h.a + 0.1, 0.08, 0.04, worn(JOINERY, y));
}

/** Waney slabs side by side: uneven widths and heads, a dark gap between them, bark side out. */
function slabs(a, b, low, top, seed, hole) {
  let t = a, k = 0;
  while (t < b - 0.08) {
    const wide = Math.min(b - t, 0.15 + 0.11 * noise(k * 7.3 + seed * 31)), m = t + wide / 2, thick = 0.035 + 0.03 * noise(k * 3.1 + seed), high = top - 0.07 * noise(k * 5.7 + seed), cut = m + wide / 2 > hole.a && m - wide / 2 < hole.b;
    const parts = cut && hole.y0 < high && hole.y1 > low ? [[low, hole.y0], [hole.y1, high]] : [[low, high]];
    for (const [y0, y1] of parts) if (y1 - y0 > 0.05) south.put("timber", m, (y0 + y1) / 2, 0.02 + thick / 2, wide - 0.022, y1 - y0, thick, color(SLAB).multiplyScalar(0.62 + 0.62 * noise(k * 4.3 + seed * 17)));
    t += wide;
    k++;
  }
}

function valleyFront() {
  const under = (g) => () => g(S) - 0.14, bay = [15.25, 23.8], vents = [opening(13.35, 14.85, 23.6, 24.52), opening(20.65, 22.05, 23.72, 24.52)], low = 21.4;
  const door = opening(20.9, 22.2, soil(21.5, S + 0.3) + 0.05, 19.75, solid), lights = opening(15.9, 18.6, 19.4, 20.5);
  south.panel("block", W, bay[0], (u) => foot(u, S + 0.2), under(barn), BLOCK, [vents[0]]);
  south.panel("block", bay[0], bay[1], (u) => foot(u, S + 0.2), low, BLOCK, [door, lights]);
  south.panel("block", bay[1], E, (u) => foot(u, S + 0.2), under(barn), BLOCK);
  south.panel("paint", bay[0], bay[1], low, under(barn), 0x2a1a13, [vents[1]]);
  // Waney slabs in two storeys on their rail, older boards behind them under the eave.
  slabs(...bay, low + 0.02, 23.58, 1, vents[1]);
  slabs(...bay, 23.66, 25.05, 2, vents[1]);
  lappedBoards(south, ...bay, 25.05, under(barn), INNER, { pitch: 0.19, holes: [], batch: "timber" });
  south.put("timber", (bay[0] + bay[1]) / 2, 23.62, 0.085, bay[1] - bay[0], 0.11, 0.07, worn(SLAB, 3));
  south.put("timber", (bay[0] + bay[1]) / 2, low - 0.02, 0.05, bay[1] - bay[0], 0.08, 0.12, worn(OLD, 5));
  for (const h of vents) lattice(south, h);
  plankDoor(south, door, OLD, 7);
  // Row of dusty panes of the stable.
  sash(south, lights, 4, { shade: 0x8f8b80, dusty: true });

  const tall = [opening(2.65, 4.45, 20.9, 23.1, solid), opening(7.45, 9.35, 21.35, 23.55, solid)], small = [opening(4.0, 4.45, 20.05, 20.5), opening(5.55, 5.95, 19.75, 20.5), opening(8.55, 9.05, 20.05, 20.5), opening(9.3, 9.8, 20.05, 20.5)].filter((h) => h.a > 5), gates = [opening(5.4, 7.85, soil(6.6, S + 0.3) + 0.05, 19.5, solid), opening(8.15, 10.6, soil(9.4, S + 0.3) + 0.05, 19.5, solid)];
  south.panel("block", HOUSE.w, W, (u) => foot(u, S + 0.2), under(house), BLOCK, [...tall, ...small, ...gates]);
  tall.forEach(balconette);
  for (const h of small) sash(south, h, 1, { shade: 0x55504a });
  for (const h of gates) {
    plankDoor(south, h, PALE, 14);
    for (const y of [h.y0 + 0.35, h.y1 - 0.35]) south.put("iron", (h.a + h.b) / 2, y, -0.045, h.b - h.a - 0.2, 0.05, 0.012, 0x3a3733);
  }
}

/** East gable: two hay doors open under the ridge, between the iron beams of the hoist; great door on the upper yard, small one on the road. */
function eastGable() {
  const s = f.east(E), under = (v) => barn(v) - 0.14, loft = opening(9.5, 12.5, 25.6, 28.1, solid), great = opening(6.5, 10.2, UPPER_YARD + 0.05, 24.3, { ...solid, depth: 0.3 }), blind = opening(10.9, 13.2, 21.2, 24.3), stable = opening(14.1, 15.8, soil(E + 0.3, 15) + 0.05, 19.9, solid);
  s.panel("block", N, S, (v) => foot(E + 0.2, v), under, BLOCK, [loft, great, blind, stable], [RIDGE]);
  s.put("paint", 11, 26.85, -0.19, 3, 2.5, 0.02, 0x1d1814);
  s.put("block", 11, 26.85, -0.08, 0.34, 2.5, 0.2, BLOCK);
  for (const [a, b] of [[8.05, 9.45], [12.55, 13.95]]) {
    const n = 8, step = (b - a) / n;
    for (let k = 0; k < n; k++) s.put("timber", a + step * (k + 0.5), 26.72, 0.06, step - 0.006, 2.1, 0.03, worn(LEAF, k * 1.7 + a, 0.2));
    for (const y of [25.95, 27.5]) s.put("timber", (a + b) / 2, y, 0.09, b - a - 0.06, 0.11, 0.03, worn(LEAF, y));
    beam("timber", s.point(a + 0.1, 26.02, 0.09), s.point(b - 0.1, 27.42, 0.09), 0.028, worn(LEAF, a), false, 0.1);
  }
  plankDoor(s, { ...great, b: 8.33 }, OLD, 10);
  plankDoor(s, { ...great, a: 8.37 }, OLD, 10);
  plankDoor(s, { ...blind, a: blind.a, b: blind.b }, OLD, 12);
  plankDoor(s, stable, OLD, 9);
  for (const v of [10.35, 11.65]) plank("paint", at(E - 0.1, v, 27.75), at(E + 2.6, v, 27.75), 0.09, 0.2, IRON);
  beam("paint", at(E + 2.35, 10.35, 27.86), at(E + 2.35, 11.65, 27.86), 0.03, IRON, true);
  beam("paint", at(E + 0.2, 10.35, 27.86), at(E + 2.35, 11.65, 27.86), 0.02, IRON, true);

  // Back of the barn above the lean-to, its west gable above the roof of the house.
  const back = f.north(N), west = f.west(W), high = (v) => (v > HOUSE.roof.s - 0.1 ? 0 : house(v) - 0.25);
  back.panel("block", W, E, shed(N) - 0.3, barn(N) - 0.14, BLOCK);
  west.panel("block", N, S, high, under, BLOCK, [], [HOUSE.ridge, RIDGE]);
}

/** West gable of the house: boards above the blocks, two windows; back walls against the slope; lean-to open to the yard. */
function hiddenSides() {
  const west = f.west(HOUSE.w), under = (v) => house(v) - 0.14, floor = 23.6, rooms = [opening(7, 8.2, 21.9, 23.1), opening(12.2, 13.4, 21.3, 22.5)], attic = opening(9.6, 10.8, 24.5, 25.6), entry = opening(3.4, 4.4, soil(HOUSE.w - 0.4, 3.9) + 0.05, 23.15, solid);
  west.panel("block", HOUSE.n, S, (v) => foot(HOUSE.w - 0.2, v), (v) => Math.min(floor, under(v)), BLOCK, [...rooms, entry], [(floor - under(0)) / 0.4]);
  const turn = (floor - under(0)) / 0.4, end = HOUSE.ridge + (under(HOUSE.ridge) - floor) / 0.387;
  west.panel("paint", turn, Math.min(end, S), floor, under, 0x2a1a13, [attic], [HOUSE.ridge]);
  lappedBoards(west, turn, Math.min(end, S), floor - 0.03, (v) => under(v) - 0.03, INNER, { pitch: 0.19, holes: [attic], batch: "timber" });
  for (const h of [...rooms, attic]) sash(west, h, 2, { shade: JOINERY });
  plankDoor(west, entry, JOINERY, 7);
  f.north(HOUSE.n).panel("block", HOUSE.w, W, (u) => Math.min(foot(u, HOUSE.n - 0.2), under(HOUSE.n) - 0.2), under(HOUSE.n), BLOCK);

  const low = (v) => shed(v) - 0.12, bay = opening(1.5, 4.0, soil(SHED.e + 0.5, 3) + 0.05, 23.5, { ...solid, depth: 0.3 }), out = f.east(SHED.e);
  f.north(SHED.n).panel("block", W, SHED.e, (u) => Math.min(foot(u, SHED.n - 0.2), low(SHED.n) - 0.2), low(SHED.n), BLOCK);
  out.panel("block", SHED.n, N, (v) => foot(SHED.e + 0.2, v), low, BLOCK, [bay]);
  plankDoor(out, bay, OLD, 14);
}

function roofs() {
  const { paint } = getBuildingContext().batches, ring = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => cinderAt(u, v)), uOf = (x, z) => 0.777 * (x + 120.3) + 0.63 * (z - 106), vOf = (x, z) => -0.63 * (x + 120.3) + 0.777 * (z - 106), on = (g) => (x, z) => g(vOf(x, z));
  const uv = ([x, , z]) => [uOf(x, z) / 1.6, vOf(x, z) / 1.6], along = (value, a, b, of) => Math.abs(of(a[0], a[2]) - value) < 0.03 && Math.abs(of(b[0], b[2]) - value) < 0.03;
  const { w, e, n, s } = ROOF, h = HOUSE.roof, d = SHED.roof;
  roofing([[ring(w, e, n, RIDGE), on(barn), "paint", SHEET], [ring(w, e, RIDGE, s), on(barn), "paint", SHEET]], uv, { fascia: STEEL, timber: SOFFIT, gutters: 0x5d6b64 });
  roofing([[ring(h.w, h.e, h.n, HOUSE.ridge), on(house), "paint", DARK], [ring(h.w, h.e, HOUSE.ridge, h.s), on(house), "paint", DARK]], uv, { fascia: 0x3f4a45, timber: SOFFIT, gutters: 0x4a5552, skip: (a, b) => along(h.e, a, b, uOf) });
  roofing([[ring(d.w, d.e, d.n, d.s), on(shed), "paint", SHEET]], uv, { fascia: STEEL, timber: SOFFIT, gutters: false, skip: (a, b) => along(d.s, a, b, vOf) || along(d.w, a, b, uOf) });
  // Ribs of the sheets; three rows of snow stops along the eaves of the barn.
  const slope = (g, top, way, from, long, look) => steelSheets((t, u, y) => at(from + u, top + way * t, g(top + way * t) + y), () => look.run, 0.05, long - 0.05, { stops: Infinity, pan: 0.36, ...look, turned: way < 0 });
  slope(barn, RIDGE, 1, w, e - w, { run: s - RIDGE, cap: CAP }); slope(barn, RIDGE, -1, w, e - w, { run: RIDGE - n, cap: CAP });
  slope(house, HOUSE.ridge, 1, h.w, h.e - h.w, { run: h.s - HOUSE.ridge, cap: 0x596164 }); slope(house, HOUSE.ridge, -1, h.w, h.e - h.w, { run: HOUSE.ridge - h.n, cap: 0x596164 });
  slope(shed, d.s, -1, d.w, d.e - d.w, { run: d.s - d.n, cap: CAP });
  for (const [k, v] of [s - 0.35, s - 0.8, s - 1.25, n + 0.35, n + 0.8].entries()) for (let u = w + 0.3 + 0.36 * (k % 2); u < e - 0.3; u += 0.72) plank("paint", at(u, v, barn(v) + 0.045), at(u + 0.3, v, barn(v) + 0.045), 0.03, 0.05, 0x59655f);
  const cap = (g, top, a, b, shade) => { for (const k of [-0.2, 0.2]) paint.quad(...skyward([at(a, top, g(top) + 0.045), at(b, top, g(top) + 0.045), at(b, top + k, g(top + k) + 0.045), at(a, top + k, g(top + k) + 0.045)]), color(shade)); };
  cap(barn, RIDGE, w - 0.02, e + 0.02, CAP);
  cap(house, HOUSE.ridge, h.w - 0.02, h.e, 0x596164);
  // Verges and the purlins under them.
  const verge = (g, u, a, b, out, shade) => plank("paint", at(u + 0.03 * out, a, g(a) - 0.06), at(u + 0.03 * out, b, g(b) - 0.06), 0.024, 0.22, shade);
  for (const [u, out] of [[w, -1], [e, 1]]) for (const v of [n, s]) verge(barn, u, RIDGE, v, out, STEEL);
  for (const v of [h.n, h.s]) verge(house, h.w, HOUSE.ridge, v, -1, 0x3f4a45);
  verge(shed, d.e, d.s, d.n, 1, STEEL);
  for (const v of [N + 0.1, 6.4, 8.4, RIDGE, 12.2, 14.2, S - 0.1]) plank("timber", at(E, v, barn(v) - 0.26), at(e - 0.08, v, barn(v) - 0.26), 0.12, 0.18, worn(SOFFIT, v));
  for (const v of [N + 0.4, 7.4, RIDGE, 13.2, S - 0.1]) plank("timber", at(W, v, barn(v) - 0.26), at(w + 0.08, v, barn(v) - 0.26), 0.12, 0.18, worn(SOFFIT, v));
  for (const v of [HOUSE.n + 0.1, 5, HOUSE.ridge, 13.5, S - 0.1]) plank("timber", at(HOUSE.w, v, house(v) - 0.26), at(h.w + 0.1, v, house(v) - 0.26), 0.14, 0.2, worn(SOFFIT, v));

  roofWindow(cinderAt, 8.95, 13.7, (_u, v) => house(v), 0.78, 0.98);
  roofWindow(cinderAt, 8.95, 7.55, (_u, v) => house(v), 0.78, 0.98);
  // Steel flue under its hood.
  const top = at(20.7, 12.8, 0), up = (y, du = 0, dv = 0) => { const [x, z] = cinderAt(20.7 + du, 12.8 + dv); return [x, y, z]; };
  beam("paint", [top[0], 28.3, top[2]], [top[0], 29.45, top[2]], 0.2, 0x8f9692, true);
  for (const du of [-0.16, 0.16]) for (const dv of [-0.16, 0.16]) beam("paint", up(29.4, du, dv), up(29.8, du * 1.25, dv * 1.25), 0.02, 0x4c524f, true);
  const eaves = segment(cinderAt(20.4, 12.8), cinderAt(21, 12.8), -1);
  fixtureBox(eaves, "paint", 0.3, 29.83, 0, 0.62, 0.05, 0.62, 0x4c524f);
  // Rain pipes: before the boards, at the corner of the house.
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", at(...points[k - 1]), at(...points[k]), 0.05, PIPE, true); };
  pipe([17.45, s - 0.02, barn(s) - 0.12], [17.45, s - 0.1, barn(s) - 0.35], [17.45, S + 0.17, barn(s) - 0.95], [17.45, S + 0.17, soil(17.45, S + 0.2)]);
  pipe([10.75, h.s - 0.02, house(h.s) - 0.12], [10.75, h.s - 0.1, house(h.s) - 0.35], [10.75, S + 0.09, house(h.s) - 1], [10.75, S + 0.09, soil(10.75, S + 0.2)]);
  pipe([E - 0.4, d.n + 0.05, mix(shed(0), shed(1), 0) - 0.1], [E - 0.4, SHED.n - 0.08, shed(0) - 0.35], [E - 0.4, SHED.n - 0.08, soil(E - 0.4, SHED.n - 0.1)]);
}

export function addCinderBarn() {
  valleyFront();
  eastGable();
  hiddenSides();
  roofs();
}
