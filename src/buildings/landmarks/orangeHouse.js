// House 154: a boarded barn on the Route du Couvent (rIJnm9, oIJib9, lVZCnm, cGrPws), two floors with balconies on the village side
// (LqfyHs, n21lfl; October 2024). Boards still orange under the eaves and washed grey at the foot, orange render, pale render on the
// west half of the ground floor. Plan and yard: world/orangeHouse.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { orangeAt as plan, YARD } from "../../world/orangeHouse.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { beam } from "../primitives.js";
import { roofStack, roofWindow, snowStops, solarPanels } from "../roofFittings.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { glazing } from "./rowHouse.js";

const { south, north, east, west } = planSides(plan, { across: [0, 20], along: [-9, 3] });
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const local = (x, z) => [0.99823 * (x + 33.9) - 0.0595 * (z + 38.9), 0.0595 * (x + 33.9) + 0.99823 * (z + 38.9)];
const foot = (u, v) => ground(...plan(u, v)) - 0.25;

const W = 1.9, E = 15.8, BACK = -6.5, BAY = -0.1, RECESS = -1.1, CORNER = 9.6, FIRST = 68.0;
const RIDGE = -3.27, SOUTH = 0.95, NORTH = -7.4, ENDS = [0.6, 16.7];
const slope = (v) => (v < RIDGE ? 75.55 + 0.569 * v : 71.88 - 0.5533 * v), under = (v) => slope(v) - 0.07;
const ORANGE = 0xdc9072, PALE = 0xe9d8bd, BOARD = 0xd9936b, OLD = 0xa08e78, TRIM = 0xc9764c, SHEET = 0x6f7679;
const tones = (shade, k) => color(shade).multiplyScalar(0.86 + 0.28 * noise(k * 4.7));

/** Plank door or shutter with its two ledges and, `lean` 1 or -1, its brace. */
function planks(f, { a, b, y0, y1 }, shade, { d = 0.045, pitch = 0.17, lean = 0, iron = true, frame = shade } = {}) {
  const n = Math.max(2, Math.round((b - a) / pitch)), w = (b - a) / n;
  for (let k = 0; k < n; k++) f.put("freshTimber", a + w * (k + 0.5), (y0 + y1) / 2, d, w - 0.007, y1 - y0, 0.04, tones(shade, k + a * 3));
  const low = y0 + 0.2, high = y1 - 0.2;
  for (const y of [low, high]) {
    f.put("freshTimber", (a + b) / 2, y, d + 0.035, b - a - 0.05, 0.13, 0.03, tones(frame, y));
    if (iron) f.put("iron", mix(a, b, 0.36), y, d + 0.055, (b - a) * 0.6, 0.045, 0.01, 0x26231f);
  }
  if (lean) beam("freshTimber", f.point(lean > 0 ? a + 0.08 : b - 0.08, low + 0.07, d + 0.036), f.point(lean > 0 ? b - 0.08 : a + 0.08, high - 0.07, d + 0.036), 0.03, tones(frame, a), false, 0.13);
}

/** Wooden balcony between two walls or in front of one: floor on joists, thin upright laths between two rails. */
function balcony(f, a, b, deep, floor, struts) {
  f.put("freshTimber", (a + b) / 2, floor - 0.03, deep / 2, b - a, 0.06, deep, OLD);
  f.put("freshTimber", (a + b) / 2, floor - 0.16, deep - 0.07, b - a, 0.2, 0.1, TRIM);
  for (const u of struts) {
    f.put("freshTimber", u, floor - 0.14, deep / 2 - 0.06, 0.13, 0.16, deep - 0.14, TRIM);
    beam("freshTimber", f.point(u, floor - 1.0, 0.05), f.point(u, floor - 0.22, deep - 0.16), 0.12, TRIM);
  }
  const run = (p, q, seed) => {
    const spot = (t, h) => f.point(mix(p[0], q[0], t), floor + h, mix(p[1], q[1], t)), long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(2, Math.round(long / 0.115)), posts = Math.max(1, Math.round(long / 1.7));
    // The first size of a beam that runs along the front is its height, that of a return its width.
    const bar = (h, high, wide, shade) => beam("freshTimber", spot(0, h), spot(1, h), ...(p[1] === q[1] ? [high, shade, false, wide] : [wide, shade, false, high]));
    bar(0.12, 0.08, 0.05, OLD);
    bar(0.9, 0.08, 0.05, OLD);
    bar(1.02, 0.045, 0.12, 0xb8a58c);
    for (let k = 1; k < n; k++) beam("freshTimber", spot(k / n, 0.05), spot(k / n, 0.97), 0.045, tones(OLD, k + seed), false, 0.03);
    for (let k = 0; k <= posts; k++) beam("freshTimber", spot(k / posts, -0.1), spot(k / posts, 1.0), 0.095, tones(TRIM, k + seed));
  };
  const out = deep - 0.06;
  run([a + 0.05, out], [b - 0.05, out], a);
  return { left: () => run([a + 0.05, 0.05], [a + 0.05, out], 3), right: () => run([b - 0.05, 0.05], [b - 0.05, out], 7) };
}

function villageSide() {
  const low = (v) => (u) => foot(u, v + 0.25), depth = 0.16, wood = 0xa8623c;
  // East half, brought forward: boards over the render.
  const bay = south(BAY), door = { a: 12.42, b: 13.72, y0: 68.12, y1: 70.05, depth }, wide = { a: 12.3, b: 13.87, y0: 65.6, y1: 67.55, depth }, small = { a: 10.05, b: 10.85, y0: 66.55, y1: 67.6, depth };
  bay.panel("plaster", CORNER, 11.15, low(BAY), FIRST, PALE, [small]);
  bay.panel("plaster", 11.15, E, low(BAY), FIRST, ORANGE, [wide]);
  bay.panel("paint", CORNER, E, FIRST, under(BAY), 0x8a5b42, [door]);
  weatheredBoards(bay.e, CORNER, E, () => FIRST - 0.03, () => under(BAY), [0xf0a47a, 0xf0a070], { width: 0.17, seed: 21, dry: 0.5, batch: "freshTimber", holes: [[door.a - 0.02, door.b + 0.02, door.y0, door.y1]] });
  // West half in its recess, level boards upstairs.
  const back = south(RECESS), window = { a: 7.55, b: 8.47, y0: 66.6, y1: 67.56, depth }, west2 = { a: 4.3, b: 5.05, y0: 66.6, y1: 67.5, depth };
  const doors = [{ a: 7.62, b: 8.47, y0: 68.12, y1: 70.42, depth }, { a: 4.6, b: 6.05, y0: 68.12, y1: 70.4, depth }];
  back.panel("plaster", W, CORNER, low(RECESS), FIRST, PALE, [window, west2]);
  back.panel("paint", W, CORNER, FIRST, under(RECESS), 0x5a3127, doors);
  const rows = Math.floor((under(RECESS) - FIRST) / 0.19);
  for (let r = 0; r < rows; r++) {
    const y = FIRST + 0.095 + r * 0.19, cuts = [W + 0.01, ...doors.filter((h) => y < h.y1 + 0.02).flatMap((h) => [h.b + 0.03, h.a - 0.03]).reverse(), CORNER - 0.01];
    for (let k = 0; k < cuts.length; k += 2) back.put("freshTimber", (cuts[k] + cuts[k + 1]) / 2, y, 0.013, cuts[k + 1] - cuts[k], 0.182, 0.024, tones(0xe08a64, r * 3 + k));
  }
  const side = west(CORNER);
  side.panel("plaster", RECESS, BAY, low(BAY)(CORNER), FIRST, PALE);
  side.panel("freshTimber", RECESS, BAY, FIRST, (v) => under(v), BOARD);
  for (const [f, h] of [[bay, door], [bay, wide], [bay, small], [back, window], [back, west2], ...doors.map((h) => [back, h])]) {
    glazing(f, h.a, h.b, h.y0, h.y1, { wood, bars: [(h.a + h.b) / 2], depth: 0.11, bar: 0.06 });
    f.put("timber", (h.a + h.b) / 2, h.y1 + 0.08, 0.035, h.b - h.a + 0.34, 0.15, 0.06, TRIM);
    if (h.y0 > 66 && h.y0 < 67) f.put("timber", (h.a + h.b) / 2, h.y0 - 0.03, 0.05, h.b - h.a + 0.2, 0.06, 0.14, TRIM);
  }
  balcony(back, 3.2, CORNER, RECESS * -1 - 0.06, FIRST + 0.1, [3.35, 5.4, 7.45, 9.35]).left();
  const outer = balcony(bay, 11.45, 14.5, 1.0, FIRST + 0.1, [11.65, 14.3]);
  outer.left();
  outer.right();
  // Slab before the glazed door, with one step to the yard; split logs against the pale wall.
  bay.put("aged", 13.1, YARD - 0.02, 0.62, 2.4, 0.5, 1.24, 0xb9b4a8);
  logPile(back.e, back.map(6.0), back.map(7.35), (t) => { const [x, , z] = back.e.at(t, 0, 0.3); return ground(x, z) + 0.03; }, () => 66.35, 0.42, 154, 0xc2a37e);
}

function roadSide() {
  const f = north(BACK), low = (u) => foot(u, BACK - 0.25), BARN = 9.1, SILL = 68.4;
  f.panel("paint", BARN, E, low, under(BACK), 0x6b452f);
  f.panel("plaster", W, BARN, low, SILL, ORANGE);
  f.panel("paint", W, BARN, SILL, under(BACK), 0x6b452f);
  const [a, m, b] = [W, BARN, E].map(f.map), batch = "freshTimber";
  weatheredBoards(f.e, m, b, (u) => low(u) + 0.21, () => under(BACK), [0xc6b498, 0xee9048], { width: 0.19, seed: 3, dry: 0.3, batch });
  weatheredBoards(f.e, a, m, () => SILL - 0.05, () => under(BACK), [0xcab698, 0xee9048], { width: 0.19, seed: 60, dry: 0.4, batch });
  const GREY = 0xcdbda4, level = (u) => ground(...plan(u, BACK - 0.3));
  // Barn door of two braced leaves, its lintel, the ledge of the loft hatch.
  const sill = Math.max(level(11.2), level(14.1)) + 0.04;
  for (const [p, q, lean] of [[11.15, 12.61, 1], [12.63, 14.1, -1]]) planks(f, { a: p, b: q, y0: sill, y1: 69.52 }, GREY, { lean, frame: 0xa3917c });
  f.put("timber", 12.65, 69.68, 0.06, 3.35, 0.26, 0.1, 0xc2895f);
  f.put("timber", 12.55, 69.9, 0.1, 1.3, 0.1, 0.16, 0x7d766b);
  for (const u of [11.95, 13.15]) f.put("timber", u, 70.2, 0.05, 0.05, 0.62, 0.05, 0x7d766b);
  // Braced shutter, door of the house and the beam that sheds the rain, letter boxes, lantern box, vent.
  planks(f, { a: 8.24, b: 9.02, y0: 68.34, y1: 69.2 }, GREY, { lean: 1 });
  f.put("timber", 8.63, 69.3, 0.06, 1.05, 0.16, 0.09, 0xa3917c);
  const step = level(6.1) + 0.12, u0 = 5.76, u1 = 6.52;
  f.put("aged", (u0 + u1) / 2, step - 0.12, 0.25, 1.1, 0.24, 0.5, 0xa39d91);
  f.put("timber", (u0 + u1) / 2, (step + 69.42) / 2, 0.05, u1 - u0, 69.42 - step, 0.07, 0xa08a72);
  f.put("glass", (u0 + u1) / 2, step + 1.45, 0.09, 0.42, 0.85, 0.012, 0x6c7270);
  for (const u of [u0 - 0.06, u1 + 0.06]) f.put("timber", u, (step + 69.42) / 2, 0.06, 0.12, 69.42 - step, 0.1, 0x8e7a64);
  f.put("timber", (u0 + u1) / 2, 69.54, 0.07, 1.15, 0.22, 0.13, 0xc2895f);
  f.put("timber", 6.15, 70.08, 0.12, 1.3, 0.11, 0.22, 0x867a6c);
  for (const [u, y] of [[7.42, 68.62], [6.88, 68.66]]) {
    f.put("timber", u, y, 0.14, 0.42, 0.4, 0.26, 0x8f8272);
    f.put("timber", u, y + 0.23, 0.16, 0.52, 0.05, 0.36, 0x7a6f61);
  }
  f.put("timber", 9.05, 70.12, 0.14, 0.36, 0.28, 0.26, 0x6a5442);
  f.put("paint", 9.97, 69.42, 0.04, 0.2, 0.26, 0.05, 0xdfe0c2);
  // Tool cupboard by the barn door, under two courses of boards.
  const [c0, c1, top] = [14.62, 16.25, 68.95], base = level(15.4) - 0.1;
  f.put("timber", (c0 + c1) / 2, (base + top) / 2, 0.36, c1 - c0, top - base, 0.68, 0x9d978b);
  planks({ ...f, put: (mat, u, y, d, ...rest) => f.put(mat, u, y, d + 0.7, ...rest) }, { a: c0 + 0.03, b: (c0 + c1) / 2 - 0.004, y0: base + 0.14, y1: top - 0.02 }, 0xaaa59a);
  planks({ ...f, put: (mat, u, y, d, ...rest) => f.put(mat, u, y, d + 0.7, ...rest) }, { a: (c0 + c1) / 2 + 0.004, b: c1 - 0.03, y0: base + 0.14, y1: top - 0.02 }, 0xa39d91);
  for (let k = 0; k < 9; k++) {
    const u = mix(c0 - 0.05, c1 + 0.05, (k + 0.5) / 9);
    beam("timber", f.point(u, 69.5, 0.05), f.point(u, top + 0.02, 0.98), 0.185, tones(0x8f8a80, k), false, 0.03);
  }
}

/** Entrance built against the east gable, its slope below the great roof. */
function porch() {
  const OUT = 17.25, S = -4.1, rise = (v) => 69.62 + 0.42 * (v + 7.25), high = (v) => rise(v) - 0.06, ring = [[E, -7.25], [OUT + 0.5, -7.25], [OUT + 0.5, S + 0.35], [E, S + 0.35]];
  const f = north(BACK), n = { a: 16.32, b: 17.0, y0: ground(...plan(16.6, BACK - 0.3)) + 0.14, y1: 69.3, depth: 0.1, solid: true };
  f.panel("timber", E, OUT, (u) => foot(u, BACK - 0.2), high(BACK), 0xb08a68, [n]);
  planks(f, n, 0xc6a583, { d: -0.05, iron: false });
  f.put("aged", 16.66, n.y0 - 0.2, 0.3, 1.0, 0.34, 0.6, 0xa39d91);
  const e = east(OUT), pane = { a: -5.45, b: -4.6, y0: 66.75, y1: 67.45, depth: 0.14 };
  e.panel("plaster", BACK, S, (v) => foot(OUT + 0.25, v), high, ORANGE, [pane]);
  glazing(e, pane.a, pane.b, pane.y0, pane.y1, { wood: 0x8b7a68, bars: [-5.02], depth: 0.1, bar: 0.05 });
  south(S).panel("plaster", E, OUT, (u) => foot(u, S + 0.25), high(S), ORANGE);
  roofing([[ring.map((p) => plan(...p)), (x, z) => rise(local(x, z)[1]), "slate", SHEET]], ([x, , z]) => { const [u, v] = local(x, z); return [u * 0.27, v * 0.28]; }, { fascia: TRIM, timber: 0xc58a5e, overhang: false });
  for (const u of [E + 0.2, OUT, OUT + 0.4]) beam("timber", at(u, -7.15, rise(-7.15) - 0.14), at(u, S + 0.3, rise(S + 0.3) - 0.14), 0.1, TRIM, false, 0.13);
  beam("paint", at(E + 0.05, -7.31, rise(-7.25) - 0.06), at(OUT + 0.55, -7.31, rise(-7.25) - 0.06), 0.06, 0x4c4d4d, true);
}

function gables() {
  const e = east(E), pane = { a: -3.2, b: -2.05, y0: 66.8, y1: 67.6, depth: 0.14 };
  e.panel("plaster", BACK, BAY, (v) => foot(E + 0.25, v), FIRST, ORANGE, [pane]);
  glazing(e, pane.a, pane.b, pane.y0, pane.y1, { wood: 0x8b7a68, bars: [-2.62], depth: 0.1, bar: 0.05 });
  e.panel("paint", BACK, BAY, FIRST, under, 0x5a3a29, [], [RIDGE]);
  weatheredBoards(e.e, e.map(BACK), e.map(BAY), () => FIRST - 0.03, (t) => under(BAY + ((BACK - BAY) * (t - e.map(BAY))) / (e.map(BACK) - e.map(BAY))), [0xcf9068, 0xdd9466], { width: 0.18, seed: 40, dry: 0.4, batch: "freshTimber" });
  const w = west(W);
  w.panel("plaster", BACK, RECESS, (v) => foot(W - 0.25, v), FIRST, ORANGE);
  w.panel("paint", BACK, RECESS, FIRST, under, 0x5a3a29, [], [RIDGE]);
  weatheredBoards(w.e, w.map(BACK), w.map(RECESS), () => FIRST - 0.03, (t) => under(BACK + ((RECESS - BACK) * (t - w.map(BACK))) / (w.map(RECESS) - w.map(BACK))), [0xb07c58, 0xcf8556], { width: 0.18, seed: 80, dry: 0.4, batch: "freshTimber" });
}

function roof() {
  const [u0, u1] = ENDS, on = (x, z) => slope(local(x, z)[1]), uv = ([x, , z]) => { const [u, v] = local(x, z); return [u * 0.27, v * 0.28]; }, ring = (n, s) => [[u0, n], [u1, n], [u1, s], [u0, s]].map((p) => plan(...p));
  roofing([[ring(NORTH, RIDGE), on, "slate", 0x5f676b], [ring(RIDGE, SOUTH), on, "slate", SHEET]], uv, { fascia: TRIM, timber: 0xc58a5e, overhang: false });
  beam("paint", at(u0, RIDGE, slope(RIDGE) + 0.01), at(u1, RIDGE, slope(RIDGE) + 0.01), 0.3, 0x5b6266, false, 0.035);
  // Deep fascia boards, purlins out to the verges, rafters over the eaves, gutters.
  for (const [v, s] of [[NORTH, 1], [SOUTH, -1]]) {
    beam("timber", at(u0, v + s * 0.05, slope(v) - 0.2), at(u1, v + s * 0.05, slope(v) - 0.19), 0.24, TRIM, false, 0.05);
    // Second board set back under the first, greyed by the rain.
    beam("freshTimber", at(u0 + 0.05, v + s * 0.14, slope(v) - 0.42), at(u1 - 0.05, v + s * 0.14, slope(v) - 0.375), 0.21, 0x9c8a74, false, 0.05);
    beam("paint", at(u0 - 0.03, v - s * 0.07, slope(v) - 0.06), at(u1 + 0.03, v - s * 0.07, slope(v) - 0.06), 0.068, 0x565c5e, true);
    const wall = s > 0 ? BACK : BAY;
    for (let k = 0; k <= 17; k++) {
      const u = mix(u0 + 0.12, u1 - 0.12, k / 17), from = s < 0 && u < CORNER && u > W ? RECESS : wall;
      beam("timber", at(u, from, slope(from) - 0.17), at(u, v + s * 0.1, slope(v + s * 0.1) - 0.17), 0.09, tones(0xc58a5e, k), false, 0.15);
    }
  }
  for (const v of [BACK, RIDGE, BAY - 0.1]) for (const [a, b] of [[u0 + 0.06, W], [E, u1 - 0.06]]) beam("timber", at(a, v, slope(v) - 0.34), at(b, v, slope(v) - 0.34), 0.16, TRIM, false, 0.22);
  // Downpipes with their swan necks, on the road by the shed and on the village side at the east corner.
  for (const [u, v, wall, s, y] of [[W + 0.12, NORTH, BACK, 1, ground(...plan(W + 0.12, BACK - 0.2))], [E - 0.12, SOUTH, BAY, -1, ground(...plan(E - 0.12, BAY + 0.2))]]) {
    const path = [at(u, v - s * 0.07, slope(v) - 0.1), at(u, v + s * 0.05, slope(v) - 0.35), at(u, wall - s * 0.09, slope(v) - 0.85), at(u, wall - s * 0.09, y)];
    for (let k = 1; k < path.length; k++) beam("paint", path[k - 1], path[k], 0.045, 0x5e6466, true);
  }
  const lift = (v0) => (u, v, h) => at(u, v0 + v * 0.875, slope(v0 + v * 0.875) + h);
  const black = lift(-2.62), heat = lift(-3.05);
  solarPanels((u, v, h) => black(1.0 + u, v, h), 5, 2, [1.02, 1.72], { cell: 0x1c222c, frame: 0x2a3038 });
  solarPanels((u, v, h) => heat(6.35 + u, v, h), 4, 1, [1.1, 2.3], { cell: 0x2b3b5a, frame: 0x8b7a74 });
  roofWindow((u, v) => plan(u, v), 13.5, -0.95, (_u, v) => slope(v), 0.78, 0.85);
  const yaw = 0.0595;
  roofStack(plan(4.8, -5.4), slope(-5.4) - 0.3, 73.75, 0.5, yaw, 0x918b82);
  roofStack(plan(14.3, -2.95), slope(-2.95) - 0.3, 74.6, 0.55, yaw, 0xc0b6a6);
  beam("zinc", at(1.65, -2.95, 73.2), at(1.65, -2.95, 74.75), 0.09, 0xb9bebf, true);
  beam("iron", at(1.65, -2.95, 74.75), at(1.65, -2.95, 74.85), 0.15, 0x33383a, true);
  const top = [4.3, -5.2];
  beam("zinc", at(...top, slope(-5.2)), at(...top, 75.1), 0.02, 0x7d8482, true);
  beam("zinc", at(2.9, -5.2, 74.95), at(4.7, -5.2, 74.95), 0.012, 0x8b918f, true);
  for (let k = 0; k < 8; k++) beam("zinc", at(2.95 + k * 0.24, -5.4, 74.95), at(2.95 + k * 0.24, -5.0, 74.95), 0.006, 0x8b918f, true);
  snowStops(at, slope, RIDGE, [u0 + 0.2, u1 - 0.3], [-6.9, -6.35, -5.8, -4.75, -4.2]);
  snowStops(at, slope, RIDGE, [11.2, u1 - 0.3], [0.4, -0.15, -1.7, -2.25]);
}

/** Tool shed against the west gable: door of old planks, one slope of grey sheet falling away from the house. */
function leanTo() {
  const { batches } = getBuildingContext(), OUT = -0.35, N = -7.1, S = -4.6, top = (u) => mix(69.55, 68.25, (W - u) / (W - OUT));
  north(N).panel("timber", OUT, W, (u) => foot(u, N - 0.2), top, 0xa79a89);
  west(OUT).panel("timber", N, S, (v) => foot(OUT - 0.2, v), top(OUT), 0xa79a89);
  south(S).panel("timber", OUT, W, (u) => foot(u, S + 0.2), top, 0xa79a89);
  const sill = ground(...plan(0.9, N - 0.3)) + 0.04, f = north(N);
  planks(f, { a: 0.25, b: 0.84, y0: sill, y1: 68.45 }, 0xa29686);
  planks(f, { a: 0.86, b: 1.45, y0: sill, y1: 68.45 }, 0xab9f8f);
  // Sheet with its two sides and its verge board.
  const corners = [[W, N - 0.25], [OUT - 0.25, N - 0.25], [OUT - 0.25, S + 0.1], [W, S + 0.1]], slab = (up) => corners.map(([u, v]) => at(u, v, top(u) + up));
  const [A, B, C, D] = slab(0.09), under1 = slab(0.03), uv = [[0, 0], [2.5, 0], [2.5, 2.7], [0, 2.7]];
  batches.zinc.quad(D, C, B, A, color(0x7b8284), uv);
  batches.timber.quad(...under1, color(0x5c4b3c), uv);
  for (const k of [0, 1]) beam("timber", at(...corners[k], top(corners[k][0]) + 0.02), at(...corners[k + 1], top(corners[k + 1][0]) + 0.02), 0.13, 0x84705a, false, 0.04);
}

export function addOrangeHouse() {
  villageSide();
  roadSide();
  gables();
  porch();
  roof();
  leanTo();
}
