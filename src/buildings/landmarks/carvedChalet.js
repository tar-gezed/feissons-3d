// Chalet 84: see world/carvedChalet.js for the sources. Pinkish render between quoins of blue-grey stone over a storey faced with the same stone, uneven
// boards in the gable, brown shutters under carved lintels, ribbed sheets, a terrace that turns the corner over the garage behind a carved guard, a
// lean-to under its western end.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FLOOR, YARD, at } from "../../world/carvedChalet.js";
import { weathered, worn } from "../boardFronts.js";
import { waveBoard } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, flight, houseKit } from "../houseKit.js";
import { archedPane, pierceWall } from "../openings.js";
import { planSides, shutters } from "../planSides.js";
import { beam, benchAt, box, fixtureBox, object, openGlazing, plank, setDoor } from "../primitives.js";
import { roofWindow, skyward } from "../roofFittings.js";
import { sheetRib, snowStop } from "../steelSheets.js";
import { squaredRubble } from "../stonework.js";
import { castSlab } from "../trough.js";
import { slab } from "./boardedValley.js";
import { carvedLawn, carvedYard } from "./carvedGate.js";
import { OAK, carvedGuard, flagged, plankWave, shape } from "./carvedPieces.js";
import { sash } from "./crossedFarm.js";
import { bracketLantern } from "../wallLantern.js";
import { carvedName } from "./carvedPlaque.js";

const { side, wall } = houseKit(at);
const RIDGE = 5.69, roof = (u) => Math.min(31.187 - 0.4495 * u, 26.09 + 0.4469 * u), under = (u) => roof(u) - 0.12;
const tone = (hex, k) => color(hex).multiplyScalar(k), up = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, soil = (u, v) => ground(...at(u, v));
const RENDER = 0xf6dcc8, SOUTH_BOARDS = 0xd08f5c, SHUTTER = 0xa8584a, FRAME = 0x9a5642, GLASS = 0x4b555a, ORANGE = 0xb8ab98;
const BOARDS = tone(0xae6826, 2), BROWN = tone(0x8a5c38, 1.9), LINTEL = tone(0x86684a, 1.9), OLD = tone(0x7e7058, 1.75), WINDOW = tone(0xa05a30, 1.45), RED = tone(0xa05c44, 1.8), SOFFIT = tone(0x8a5838, 1.7), SILVER = tone(0x8a7c6a, 1.6);
const SHEET = 0x41525e, RIB = 0x4a5c68, ZINC = 0x667074, STONES = [0xa2a8a4, 0x949c9a, 0xb4b2a8, 0x9ca19c, 0xb89e78, 0xa6aaa2, 0xbcb09a].map((k) => tone(k, 1.75)), MORTAR = tone(0x9c988c, 1.6);
const BALCONY = 24.55, EAST = 11.15, OUT = 11.8, SOUTH = 13.1, STEP = 3.95, FRONT = 10, BACK = 8.95, LEDGE = 23.1;
const house = planSides(at, { across: [0, EAST], along: [0, FRONT] });
const DOVE = [[-0.5, 0.05], [-0.2, 0.32], [0.05, 0.12], [0.3, 0.5], [0.34, 0.06], [0.5, -0.1], [0.1, -0.22], [-0.05, -0.5], [-0.18, -0.14]];
const dove = shape(DOVE), rosette = shape(Array.from({ length: 48 }, (_v, k) => { const a = (k * Math.PI) / 24, r = [0.5, 0.42, 0.26, 0.42][k % 4]; return [r * Math.cos(a), r * Math.sin(a)]; }));

/** Facing of squared stones on the side `f` from `a` to `b`, from the ground or a level to `high`, left out in the openings. */
function facing(f, a, b, low, high, seed, holes = [], module = [0.17, 0.11]) {
  const cuts = [a, b, ...holes.flatMap((h) => [h.a, h.b])].filter((t) => t >= a && t <= b).sort((p, q) => p - q);
  for (let k = 1; k < cuts.length; k++) {
    const [p, q] = [cuts[k - 1], cuts[k]], hole = holes.find((h) => (p + q) / 2 > h.a && (p + q) / 2 < h.b), base = typeof low === "function" ? low : () => low;
    if (q - p < 0.02) continue;
    const course = (from, to, n) => squaredRubble({ length: q - p, low: (s) => from(p + s), high: to, place: (s, y, out) => f.point(p + s, y, out), tones: STONES, mortar: MORTAR, module, seed: seed * 7 + k * 3 + n });
    if (!hole) course(base, high, 0);
    else { if (hole.y0 !== null) course(base, hole.y0, 1); if (hole.y1 < high - 0.03) course(() => hole.y1, high, 2); }
  }
}

/** Recess of an opening left in the stones: its four faces, dark at the back. */
function recess(f, h, depth, shade = 0x8d8a80) {
  const [m, y, w, tall] = [(h.a + h.b) / 2, (h.y0 + h.y1) / 2, h.b - h.a, h.y1 - h.y0];
  for (const t of [h.a - 0.03, h.b + 0.03]) f.put("aged", t, y, -depth / 2 - 0.02, 0.06, tall + 0.1, depth, shade);
  f.put("aged", m, h.y0 - 0.03, 0.01 - depth / 2, w + 0.08, 0.06, depth + 0.1, shade); f.put("aged", m, h.y1 + 0.03, -depth / 2 - 0.02, w, 0.06, depth, shade);
  f.put("paint", m, y, -depth, w, tall, 0.02, 0x17140f);
}

/** Leaf folded back beside its window, from `a` to `b`, its oblique brace falling towards the window. */
function folded(f, a, b, foot, top, inner) {
  closedShutters(f.e, f.map((a + b) / 2), (foot + top) / 2, b - a, top - foot, BROWN, { leaves: 1 });
  for (const y of [foot + 0.15, top - 0.15]) f.put("timber", (a + b) / 2, y, 0.088, b - a - 0.04, 0.09, 0.028, BROWN);
  const [p, q] = inner < a ? [a + 0.06, b - 0.06] : [b - 0.06, a + 0.06];
  beam("timber", f.point(p, foot + 0.2, 0.088), f.point(q, top - 0.2, 0.088), 0.08, BROWN, false, 0.026);
}

/** Old beam over an opening; `carved`: its foot is wavy and carries its carvings. */
function lintel(f, a, b, y0, y1, shade, k, carved = false) {
  if (!carved) { f.put("timber", (a + b) / 2, (y0 + y1) / 2, 0.05, b - a, y1 - y0, 0.11, worn(shade, k, 0.2)); return; }
  const [x, , z] = f.point((a + b) / 2, 0, 0.045);
  object(plankWave, "timber", x, (y0 + y1) / 2, z, b - a, y1 - y0, 0.09, f.e.yaw, worn(shade, k, 0.12));
  const cut = (form, u, out, w, h, material, shadeOf) => { const [px, , pz] = f.point(u, 0, out); object(form, material, px, (y0 + y1) / 2 + 0.01, pz, w, h, 0.012, f.e.yaw, shadeOf); }, m = (a + b) / 2, high = y1 - y0;
  // Pierced figures through which the render shows, a rosette cut at each end.
  for (const s of b - a > 1.65 ? [-0.17, 0.17] : [0]) { cut(dove, m + s, 0.092, 0.24, high * 0.7, "plaster", color(RENDER)); cut(dove, m + s + 0.012, 0.096, 0.12, high * 0.38, "timber", worn(shade, k + s, 0.1)); }
  for (const s of [-1, 1]) cut(rosette, m + s * ((b - a) / 2 - 0.15), 0.093, high * 0.72, high * 0.72, "timber", worn(shade, k + s * 2, 0.1).multiplyScalar(1.18));
}

function entranceGable() {
  const n = house.north(0), base = (u) => soil(u, -0.1) - 0.3, ledge = 23.34, edge = EAST - 0.46;
  const cellar = { a: 2.7, b: 3.32, y0: 22.3, y1: 22.8 }, narrow = { a: 1.04, b: 1.72, y0: 24.46, y1: 25.25 }, mid = { a: 2.51, b: 3.31, y0: 24.26, y1: 25.22, depth: 0.2, reveal: WINDOW }, top = { a: 7.67, b: 8.6, y0: 25.72, y1: 26.69, depth: 0.2, reveal: WINDOW };
  facing(n, 1.72, edge, base, ledge, 1, [cellar]);
  facing(n, 0, 1.72, base, under(0), 2, [narrow]); facing(n, edge, EAST, base, under(EAST), 3, [], [0.22, 0.15]);
  n.panel("stone", 0, 1.72, under(0), under, 0xaaa89e); n.panel("stone", edge, EAST, under(EAST), under, 0xaaa89e);
  recess(n, cellar, 0.3);
  n.put("timber", 3.01, 22.86, 0.03, 0.86, 0.1, 0.1, OLD);
  // Render up to the uneven feet of the boards, which stop beside the window of the gable.
  n.panel("plaster", 1.72, 4.07, ledge, 25.35, RENDER, [mid]); n.panel("plaster", 4.07, top.b, ledge, 25.68, RENDER); n.panel("plaster", top.b, edge, ledge, under, RENDER);
  for (const [a, b, low, holes, cuts] of [[1.72, 4.07, 25.35, [], []], [4.07, top.b, 25.68, [top], [RIDGE]]]) {
    n.panel("paint", a, b, low, under, 0x241a14, holes, cuts);
    weathered(n, a, b, low - 0.07, under, (k) => { const s = worn(BOARDS, k * 1.7 + a, 0.34); return { shade: () => s }; }, { pitch: 0.15, holes, ragged: 0.12 });
  }
  sash(n, top, 2, { shade: WINDOW }); folded(n, top.a - 0.95, top.a - 0.02, top.y0, top.y1, top.b);
  shutters(n, 5.13, 6.02, 25.72, 26.75, BROWN, 1);
  sash(n, mid, 2, { shade: WINDOW }); folded(n, mid.b + 0.02, mid.b + 0.82, mid.y0, mid.y1, mid.a);
  n.put("timber", 2.91, mid.y0 - 0.03, 0.03, 0.9, 0.06, 0.1, BROWN);
  recess(n, narrow, 0.2, 0x9c9a90); shutters(n, narrow.a + 0.01, narrow.b - 0.01, narrow.y0 + 0.01, narrow.y1 - 0.01, BROWN, 1);
  n.put("aged", 1.38, narrow.y0 - 0.04, 0.05, 0.84, 0.06, 0.16, 0x8f8d86);
  for (const [k, [a, b, y0]] of [[6.28, 7.17, 23.22], [4.52, 5.21, 23.37]].entries()) { shutters(n, a, b, y0, 24.19, BROWN, 1); lintel(n, a - 0.22, b + 0.2, 24.2, 24.41, OLD, k); }
  // Ledge of flat stones on the facing, open where the wider shutter comes down over it.
  for (const [a, b] of [[1.74, 6.26], [7.19, edge]]) n.put("aged", (a + b) / 2, ledge + 0.015, 0.045, b - a, 0.05, 0.13, 0xa69c88);
  carvedName(n, 9.8, 24.55, tone(0x8a6e4a, 1.9));
}

function lane() {
  const e = house.east(EAST), base = (v) => soil(EAST + 0.1, v) - 0.3, door = { a: 3.82, b: 4.78, y0: FLOOR, y1: 24.15, depth: 0.3, solid: true, reveal: BROWN };
  const windows = [{ a: 1.62, b: 2.78 }, { a: 5.9, b: 7 }].map((h) => ({ ...h, y0: 23.2, y1: 24.17, depth: 0.22, reveal: WINDOW })), [from, to] = [0.8, BACK - 0.9];
  facing(e, 0, from, base, under(EAST), 4); facing(e, to, BACK, base, under(EAST), 5);
  facing(e, from, to, base, LEDGE, 6, [{ a: door.a, b: door.b, y0: null, y1: LEDGE }]);
  e.panel("plaster", from, to, LEDGE, under(EAST), RENDER, [{ ...door, y0: LEDGE - 0.1 }, ...windows]);
  for (const [a, b] of [[from, door.a], [door.b, to]]) e.put("aged", (a + b) / 2, LEDGE + 0.015, 0.045, b - a, 0.05, 0.13, 0xb2a892);
  for (const [k, h] of windows.entries()) {
    sash(e, h, 2, { shade: WINDOW });
    const w = (h.b - h.a) / 2;
    folded(e, h.a - w - 0.02, h.a - 0.02, h.y0, h.y1, h.b); folded(e, h.b + 0.02, h.b + w + 0.02, h.y0, h.y1, h.a);
    lintel(e, h.a - 0.32, h.b + 0.32, 24.2, 24.46, LINTEL, k + 3, true);
  }
  // Door of dark boards with its leaded pane, at the back of a lining of the same wood, on a brown stone.
  const m = (door.a + door.b) / 2, tall = door.y1 - door.y0;
  for (const v of [door.a + 0.025, door.b - 0.025]) e.put("timber", v, (door.y0 + LEDGE) / 2, -0.13, 0.05, LEDGE - door.y0, 0.32, BROWN);
  for (let k = 0; k < 6; k++) e.put("timber", door.a + 0.05 + 0.1433 * (k + 0.5), door.y0 + tall / 2, -0.26, 0.139, tall, 0.045, worn(BROWN, k * 1.3, 0.1));
  e.put("glass", m - 0.12, door.y0 + 1.42, -0.23, 0.3, 0.95, 0.02, 0x5a656a);
  for (const s of [-0.22, -0.12, -0.02]) e.put("paint", m + s, door.y0 + 1.42, -0.215, 0.014, 0.95, 0.01, 0x3b3430);
  e.put("chrome", door.a + 0.13, door.y0 + 1.02, -0.21, 0.04, 0.16, 0.05, 0xb8bab8);
  e.put("aged", m, FLOOR - 0.13, -0.11, door.b - door.a, 0.26, 0.4, 0x8c6d58);
  lintel(e, 3.5, 5.1, 24.2, 24.47, LINTEL, 7, true);
  bracketLantern(e.e, e.map(4.55), 24.66, { high: 0.21, reach: 0.2 });
  // Pipe of the gutter, bent back over the quoin.
  const pipe = [up(12.6, 0.1, roof(12.48) - 0.18), up(12.45, 0.12, 25.15), up(EAST + 0.09, 0.2, 24.65), up(EAST + 0.09, 0.2, YARD - 0.1)];
  for (let k = 1; k < pipe.length; k++) beam("paint", pipe[k - 1], pipe[k], 0.045, 0x4d5557, true);
}

function west() {
  const w = house.west(0), base = (v) => soil(-0.1, v) - 0.3, high = 23.06, window = { a: 3.81, b: 4.87, y0: 24.17, y1: 25.17, depth: 0.22, reveal: WINDOW };
  const low = [{ a: 2.75, b: 3.58, y0: 21.77, y1: 22.18 }, { a: 4.02, b: 4.94, y0: 21.77, y1: 22.18 }], cellar = { a: 6.2, b: 8.3, y0: soil(-0.1, 7.2) + 0.03, y1: 21.4 };
  facing(w, 0, 0.5, base, under(0), 8, [], [0.22, 0.15]); facing(w, 0.5, 8.85, base, high, 9, [...low, cellar], [0.21, 0.15]); facing(w, 8.85, FRONT, base, under(0), 10, [], [0.22, 0.15]);
  w.panel("plaster", 0.5, 8.85, high, under(0), RENDER, [window]);
  w.put("aged", 4.67, high + 0.01, 0.035, 8.35, 0.04, 0.1, 0xb0aa9a);
  sash(w, window, 2, { shade: WINDOW });
  folded(w, window.a - 1.08, window.a - 0.02, window.y0, window.y1, window.b); folded(w, window.b + 0.02, window.b + 1.08, window.y0, window.y1, window.a);
  for (const h of low) { recess(w, h, 0.32, 0xa09c90); w.put("aged", (h.a + h.b) / 2, h.y0 - 0.02, 0.05, h.b - h.a + 0.16, 0.05, 0.16, 0xb8b2a2); }
  recess(w, cellar, 0.5, 0xa09c90);
  w.put("timber", 3.8, 22.31, 0.03, 2.62, 0.26, 0.12, tone(0xb08048, 1.4)); w.put("timber", 7.25, 21.51, 0.03, 2.6, 0.22, 0.12, tone(0xa08058, 1.4));
}

function valley() {
  // Left room, one step forward: white wall and arched window door between its shutters.
  const left = side([0, FRONT], [STEP, FRONT], -1), hole = { u0: 1.15, u1: 2.79, y0: FLOOR + 0.03, y1: 24.98, arch: "round", depth: 0.16, reveal: color(RENDER), solid: true }, foot = (u) => { const [x, , z] = left.at(u, 0, 0.1); return ground(x, z) - 0.3; };
  pierceWall(left, "plaster", { low: foot, high: (u) => under(u) - 0.05, openings: [hole], shade: color(RENDER) });
  archedPane(left, hole, color(FRAME), color(GLASS));
  for (const u of [1.42, 1.97, 2.52]) fixtureBox(left, "timber", u, FLOOR + 1.06, -0.13, u === 1.97 ? 0.1 : 0.05, 2.05, 0.05, FRAME);
  fixtureBox(left, "timber", 1.97, FLOOR + 2.07, -0.13, 1.56, 0.08, 0.05, FRAME);
  openShutters(left, 1.15, 2.79, FLOOR + 0.06, FLOOR + 2.1, SHUTTER, { gap: 0.03 });
  wall([STEP, BACK], [STEP, FRONT], 1, under, all([99, "plaster", RENDER]));

  const u = (x) => x - STEP, e = wall([STEP, BACK], [EAST, BACK], -1, under, [[u(8.3), [[BALCONY - 0.1, "plaster", RENDER], [99, "timber", SOUTH_BOARDS]]], [u(10.7), [[99, "plaster", RENDER]]], [99, [[99, "stone", 0xaaa89e]]]], { ridge: RIDGE });
  for (const x of [5.4, 8.5]) { openGlazing(e, u(x), FLOOR + 1.1, 1.25, 2.1, FRAME, true); openShutters(e, u(x) - 0.69, u(x) + 0.69, FLOOR + 0.05, FLOOR + 2.2, SHUTTER); }
  // Loft balcony in the angle of the two walls.
  slab(e, 0, u(8.25), 1.03, BALCONY, 0.2);
  carvedGuard(e, 0.06, u(8.2), BALCONY, 0.96, { bays: 3 });
  carvedGuard(side([8.2, BACK + 0.04], [8.2, BACK + 0.9], 1), 0, 0.86, BALCONY, 0, { fascia: false });
  for (const x of [5, 6.8]) { openGlazing(e, u(x), BALCONY + 1.03, 0.85, 1.98, OAK, true); fixtureBox(e, "timber", u(x), BALCONY + 2.17, 0.045, 1.25, 0.14, 0.09, OAK); }
}

function terrace() {
  const floor = () => FLOOR, top = () => FLOOR - 0.15;
  // Floors: grey slab before the arched door, pale paving before the living room and along the lane front to the door.
  castSlab(up, [[-0.3, FRONT], [-0.3, SOUTH], [STEP, SOUTH], [STEP, FRONT]], floor, FLOOR - 0.2, 0xaeaba2, 2);
  flagged([[STEP, SOUTH], [OUT, SOUTH], [OUT, BACK], [STEP, BACK]], FLOOR, FLOOR - 0.2, 2, 85);
  flagged([[OUT, BACK], [OUT, 4.9], [EAST, 4.9], [EAST, BACK]], FLOOR, FLOOR - 0.2, 2, 86);
  // Walls that carry them, with the garage under the paved corner.
  const [s, l, w] = [SOUTH - 0.06, OUT - 0.06, -0.24], lower = wall([l, 4.9], [l, s], 1, top, all([99, "plaster", ORANGE]));
  wall([w, s], [l, s], -1, top, all([99, "plaster", RENDER]));
  wall([w, FRONT], [w, s], -1, top, all([99, "plaster", RENDER]));
  wall([l, 4.9], [EAST, 4.9], -1, top, all([99, "plaster", ORANGE]));
  const [gx, , gz] = lower.at(6.35, 0, 0.8);
  setDoor(lower, 6.35, ground(gx, gz) + 0.02, 2.3, 2, color(0xc79a72));
  // Guard: along the lane, round the corner, open at the head of the garden steps; its western end has turned grey.
  const eastEdge = side([OUT - 0.05, 5.55], [OUT - 0.05, SOUTH - 0.05], 1), southEdge = side([-0.25, SOUTH - 0.05], [OUT - 0.05, SOUTH - 0.05], -1), westEdge = side([-0.25, FRONT + 0.05], [-0.25, SOUTH - 0.05], -1);
  carvedGuard(eastEdge, 0, eastEdge.len, FLOOR, 0, { bays: 4, boxes: [2.8, 4.6, 6.4] });
  carvedGuard(southEdge, 4.9, southEdge.len, FLOOR, 0, { bays: 4 });
  carvedGuard(southEdge, 0, 3.9, FLOOR, 0, { bays: 2 });
  carvedGuard(westEdge, 0, 2.12, FLOOR, 0, { bays: 2, shade: SILVER });
  // Two ways down to the lawn: between the two halves of the guard and at the west end.
  const down = (from, to, width, count) => { const [a, b] = [at(...from), at(...to)]; flight({ from: [...a, FLOOR], to: [...b, ground(...b) + 0.02], width, count }, 0xaaa28f, "aged"); };
  down([4.15, SOUTH], [4.15, SOUTH + 1.4], 0.9, 6);
  down([-0.3, 12.65], [-2.4, 12.65], 0.76, 8);
  benchAt(...at(EAST + 0.42, 2.2), -Math.atan2(0.5688, 0.8225) + Math.PI / 2, YARD);
}

/** Lean-to under the western guard: pale ribbed sheets, scalloped fascia, old boards set apart. */
function leanTo() {
  const { paint, timber } = getBuildingContext().batches, [a, b] = [9.5, 12.24], [p, q] = [-0.31, -1.85], level = (u) => 21.9 - ((p - u) / (p - q)) * 0.78, on = (h) => skyward([up(p, a, level(p) + h), up(q, a, level(q) + h), up(q, b, level(q) + h), up(p, b, level(p) + h)]);
  paint.quad(...on(0), color(0xa39a72)); timber.quad(...on(-0.05).reverse(), SILVER);
  for (let k = 0; k <= 13; k++) sheetRib((d, v, h) => up(p - d, v, level(p - d) + h), a + 0.02 + ((b - a - 0.04) * k) / 13, 0.02, p - q - 0.005, worn(0x8c8566, k, 0.3));
  for (const v of [a, b]) plank("paint", up(p, v, level(p) - 0.03), up(q, v, level(q) - 0.03), 0.03, 0.1, 0x6c777c);
  const front = side([q + 0.04, a], [q + 0.04, b], -1), board = waveBoard();
  for (let k = 0; k < 4; k++) { const [x, , z] = front.at((front.len * (k + 0.5)) / 4, 0, 0); object(board, "timber", x, level(q) - 0.12, z, front.len / 4, 0.16, 0.024, front.yaw, worn(SILVER, k)); }
  plank("paint", up(q - 0.02, a, level(q) - 0.02), up(q - 0.02, b, level(q) - 0.02), 0.03, 0.07, 0x9aa09c);
  for (let k = 0; k < 13; k++) { const v = a + 0.12 + ((b - a - 0.24) * k) / 12, y = soil(q + 0.1, v); beam("timber", up(q + 0.13, v, y - 0.05), up(q + 0.13, v, level(q) - 0.05), 0.12, worn(OLD, k * 2.3, 0.5), false, 0.025); }
  for (const v of [a + 0.08, b - 0.08]) { beam("timber", up(q + 0.17, v, soil(q, v) - 0.1), up(q + 0.17, v, level(q + 0.17) - 0.06), 0.1, OLD); beam("timber", up(p - 0.03, v, level(p) - 0.12), up(q + 0.1, v, level(q + 0.1) - 0.12), 0.07, OLD, false, 0.12); }
}

function covering() {
  const { paint, timber } = getBuildingContext().batches, [W, E, N, S] = [-1.02, 12.48, -0.93, 11.37], pan = 0.25, fascia = waveBoard(), cap = color(RIB), hollow = color(0x23292d);
  for (const [way, run] of [[-1, RIDGE - W], [1, E - RIDGE]]) {
    const on = (d, v, h) => up(RIDGE + way * d, v, roof(RIDGE + way * d) + h), outline = (h) => [on(0, N, h), on(run, N, h), on(run, S, h), on(0, S, h)], turned = way < 0;
    paint.quad(...skyward(outline(0)), color(SHEET));
    timber.quad(...skyward(outline(-0.1)).reverse(), SOFFIT, [[0, 0], [0, run], [S - N, run], [S - N, 0]]);
    for (let v = N + 0.13, k = 0; v < S - 0.05; v += pan, k++) {
      sheetRib(on, v, 0.12, run - 0.01, cap);
      // Two rows of folded stops over the gutter, small points on the ribs above them.
      if (k % 2 === 0 && v < S - 0.3) snowStop(on, v + 0.03, v + pan - 0.03, run - 0.3, cap, hollow, turned);
      else if (v < S - 0.3) snowStop(on, v + 0.03, v + pan - 0.03, run - 0.62, cap, hollow, turned);
      if (k % 2) continue;
      for (let d = 0.7 + (k % 4) * 0.22; d < run - 0.9; d += 0.88) {
        const [p, q, r, s] = [on(d - 0.05, v, 0.034), on(d + 0.05, v - 0.035, 0.034), on(d + 0.05, v + 0.035, 0.034), on(d + 0.035, v, 0.1)];
        for (const face of [[p, q, s], [r, p, s]]) paint.tri(...(turned ? [face[0], face[2], face[1]] : face), color(0x9aa6aa), [[0, 0], [0.1, 0], [0, 0.1]]);
      }
    }
    // Wavy fascias, gutter on its hooks, folded edge of the verges.
    const line = (a, b) => { const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.62)), yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]); return { n, yaw, mid: (k) => a.map((x, i) => x + ((b[i] - x) * (k + 0.5)) / n), long: Math.hypot(b[0] - a[0], b[2] - a[2]) / n }; };
    const eave = line(on(run + 0.015, N, -0.13), on(run + 0.015, S, -0.13));
    for (let k = 0; k < eave.n; k++) object(fascia, "timber", ...eave.mid(k), eave.long, 0.2, 0.026, eave.yaw, worn(RED, k * 1.9 + way, 0.24));
    beam("paint", on(run + 0.09, N - 0.02, -0.07), on(run + 0.09, S + 0.02, -0.08), 0.062, ZINC, true);
    for (let v = N + 0.4; v < S; v += 0.72) beam("paint", on(run + 0.02, v, -0.005), on(run + 0.155, v, -0.035), 0.022, 0x8d979a);
    for (const v of [N, S]) {
      const o = v === N ? -0.015 : 0.015;
      for (let k = 0, n = Math.round(run / 0.62); k < n; k++) verge(on, v + o, (run * k) / n, (run * (k + 1)) / n, worn(RED, k * 2.3 + v, 0.24));
      plank("paint", on(0, v + 2.4 * o, -0.005), on(run + 0.01, v + 2.4 * o, -0.005), 0.03, 0.1, 0x5f6d74);
      // Ends of the purlins.
      for (const d of [0.2, 2.6, run - 1.7]) { const p = on(d, v === N ? N + 0.1 : S - 0.1, -0.22), q = on(d, v === N ? 0 : BACK, -0.22); beam("timber", p, q, 0.17, worn(SOFFIT, d), false, 0.2); }
    }
    paint.quad(...skyward([on(0, N - 0.04, 0.055), on(0.17, N - 0.04, 0.045), on(0.17, S + 0.04, 0.045), on(0, S + 0.04, 0.055)]), cap);
  }
  roofWindow(at, 9.7, 3.35, (u) => roof(u), 1.25, 1.1);
  // Chimney: flashing at its foot, open cap on four legs.
  const [x, z] = at(3.6, 5.45), yaw = -Math.atan2(0.5688, 0.8225), [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  box("plaster", x, 28.03, z, 0.5, 1.9, 0.5, yaw, 0xd8cab8); box("paint", x, 27.72, z, 0.54, 0.6, 0.54, yaw, 0x6b757a);
  for (const [y, w] of [[29, 0.76], [29.3, 0.68]]) box("paint", x, y, z, w, 0.055, w, yaw, 0x3b4042);
  for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) box("paint", x + a * c + b * s, 29.15, z - a * s + b * c, 0.08, 0.27, 0.08, yaw, 0x3b4042);
}

/** Piece of the verge board from `d0` to `d1` down the slope, its foot cut in shallow waves. */
function verge(on, v, d0, d1, shade) {
  const { timber } = getBuildingContext().batches, n = 8, foot = (t) => -0.24 + 0.022 * Math.cos(t * 4 * Math.PI), away = v < 1;
  for (let k = 0; k < n; k++) {
    const [s, t] = [k / n, (k + 1) / n], [p, q] = [d0 + (d1 - d0) * s, d0 + (d1 - d0) * t], face = [on(p, v, foot(s)), on(q, v, foot(t)), on(q, v, -0.03), on(p, v, -0.03)], grain = [[0, p], [0, q], [0.2, q], [0.2, p]];
    const [a, b, c] = face, out = at(0, away ? -1 : 1).map((x, i) => x - at(0, 0)[i]), normal = [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
    if (normal[0] * out[0] + normal[1] * out[1] < 0) { face.reverse(); grain.reverse(); }
    timber.quad(...face, shade.clone().multiplyScalar(0.94 + 0.1 * noise(p * 5)), grain);
  }
}

export function addCarvedChalet() {
  entranceGable();
  lane();
  west();
  valley();
  terrace();
  leanTo();
  carvedYard();
  carvedLawn();
  covering();
}
