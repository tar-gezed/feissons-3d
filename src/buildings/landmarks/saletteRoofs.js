// Roofs of the row « Montée de la Salette » (plan and sources in world/saletteRow.js): seven slopes of steel sheet at different
// heights, the walls that show between them, the dormer, the roof windows, the chimneys and the gutters.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ENDS, LANE, laneAt as plan, laneOf } from "../../world/saletteRow.js";
import { roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { beam, plank, polygonSurface } from "../primitives.js";
import { getBuildingContext } from "../context.js";
import { roofStack, roofWindow, snowStops } from "../roofFittings.js";

export const { south, north, east, west } = planSides(plan, { across: [-4, 13], along: [36, -4] });
/** Garden side and road front, square to the map: x to the east, z to the south. */
export const map = planSides((x, z) => [x, z], { across: [-106, -88], along: [-76, -50] });
export const at = (u, t, y) => { const [x, z] = plan(u, t); return [x, y, z]; };
export const tones = (shade, k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 3.7));

/** Roofs of the lane, in its plan: old house, cream house and the one behind it, white house, pink block with the porch. */
export const RIDGE = { old: 5.2, white: 5.29, pink: 5.16 };
export const oldRoof = (u) => (u < RIDGE.old ? 79.2 + 0.35 * u : 81.02 - 0.365 * (u - RIDGE.old));
export const creamRoof = (u, t = 14) => 81.52 + 0.527 * u - 0.009 * t;
export const whiteRoof = (u) => (u < RIDGE.white ? 82.61 + 0.3976 * u : 84.713 - 0.362 * (u - RIDGE.white));
export const pinkRoof = (u) => (u < RIDGE.pink ? 82.74 + 0.4161 * u : 84.887 - 0.3815 * (u - RIDGE.pink));
/** Lean-to shed behind the north gable. */
export const shedRoof = (u, t) => 90.272 + 0.0123 * u - 0.2514 * t;
/** Roofs of the garden side, on the map: green sheet, two old rusted ones. */
export const greenRoof = (x, z) => 48.18 - 0.3991 * x + 0.069 * z;
export const rustRoof = (x, z) => 45.741 - 0.4044 * x + 0.0439 * z;
export const lowRust = (x, z) => 54.497 - 0.2751 * x + 0.0141 * z;
/** Walls: road, east of the old house, garden side of the white house, south wall, east wall of the row. */
export const ROAD = -53.0, OLD_EAST = -96.25, SOUTH_WALL = -57.12, GARDEN = -91.97, EAST = 11.65;
export const TOP = 6.72, RISE = { cream: 5.9, back: 7.15 };

const SHEETS = { old: 0x737c82, cream: 0xc6d0d2, back: 0x8f9da6, white: 0x9fadac, pink: 0x7f9db6, green: 0x7f9a96, shed: 0x7f949f };
const ring = (...points) => points.map((p) => plan(...p));
export const LINE = 21.95;
/** Edge of the old roof over the road, square to the map. */
const eaves = (u) => -2.273 - 0.144 * u;

function slopes() {
  // Seams run down each slope: first coordinate along the eave.
  const along = ([x, , z]) => { const [u, t] = laneOf(x, z); return [t * 0.28, u * 0.3]; }, onMap = ([x, , z]) => [z * 0.28, x * 0.3];
  const on = (f) => (x, z) => f(...laneOf(x, z)), rect = (u0, t0, u1, t1) => ring([u0, t0], [u1, t0], [u1, t1], [u0, t1]);
  const wood = { fascia: 0x6d5546, timber: 0xa8755a, overhang: false }, boards = { ...wood, timber: color(0xb4703c).multiplyScalar(1.5) };
  roofing([
    [ring([-1.5, eaves(-1.5)], [5.2, eaves(5.2)], [5.2, 6.6], [-1.5, 6.6]), on(oldRoof), "slate", SHEETS.old],
    [rect(-1.5, 6.6, 1.4, 7.5), on(oldRoof), "slate", SHEETS.old],
    [ring([5.2, eaves(5.2)], [7.77, eaves(7.77)], laneOf(-95.35, -56.4), [7.17, 1.45], [7.17, 6.6], [5.2, 6.6]), on(oldRoof), "slate", SHEETS.old],
  ], along, boards);
  roofing([
    [rect(-2, 11.45, 1.4, 12.1), on(creamRoof), "slate", SHEETS.cream],
    [rect(-2, 12.1, 6.05, 16.35), on(creamRoof), "slate", SHEETS.cream],
    [rect(1.4, 6.6, 7.3, 12.1), on(creamRoof), "slate", SHEETS.back],
  ], along, wood);
  roofing([
    [ring([-1.35, 16.35], [RIDGE.white, 16.35], [RIDGE.white, LINE], [-1.25, LINE]), on(whiteRoof), "slate", SHEETS.white],
    [rect(RIDGE.white, 16.35, 12.15, LINE), on(whiteRoof), "slate", SHEETS.white],
  ], along, wood);
  roofing([
    [ring([-1.25, LINE], [RIDGE.pink, LINE], [RIDGE.pink, 33.05], [-0.7, 33.05]), on(pinkRoof), "slate", SHEETS.pink],
    [rect(RIDGE.pink, LINE, 12.15, 33.05), on(pinkRoof), "slate", SHEETS.pink],
  ], along, wood);
  roofing([[ring([4.95, 32.85], [11.2, 32.85], [11.0, 36.0], [4.95, 36.0]), on(shedRoof), "slate", SHEETS.shed]], ([x, , z]) => { const [u, t] = laneOf(x, z); return [u * 0.28, t * 0.3]; }, wood);
  roofing([[[plan(6.05, 16.35), [-91.5, -73], [-91.2, -68], plan(7.1, 12.0), plan(6.05, 12.1)], greenRoof, "slate", SHEETS.green]], onMap, wood);
  roofing([[[plan(7.1, 12.0), [-91.2, -67.95], [-90.7, -61.6], [-97.4, -61.6]], rustRoof, "rustedZinc", 0x9a7468]], onMap, wood);
  roofing([[[plan(7.17, 6.6), [-90.95, -61.6], [-90.95, -56.4], plan(7.17, 1.45)], lowRust, "rustedZinc", 0x9c8478]], onMap, wood);
}

/** Flat cap over a ridge. */
function cap(ridge, height, t0, t1, shade) {
  beam("paint", at(ridge, t0, height(ridge) + 0.016), at(ridge, t1, height(ridge) + 0.016), 0.2, shade, false, 0.03);
}

/** Pale plate folded over the end of a slope. */
function verge(height, u0, u1, t, shade = 0x8d979b, high = 0.17) {
  const s = t > 20 ? 1 : -1;
  beam("paint", at(u0, t + s * 0.014, height(u0, t) - 0.055), at(u1, t + s * 0.014, height(u1, t) - 0.055), 0.028, shade, false, high);
}

function trims() {
  cap(RIDGE.old, oldRoof, -3.01, 6.58, 0x5d666c);
  cap(RIDGE.white, whiteRoof, 16.36, LINE - 0.02, 0xc3c9c8);
  cap(RIDGE.pink, pinkRoof, LINE + 0.02, 33.04, 0x6d8aa2);
  for (const [f, r, a, b, t] of [[whiteRoof, RIDGE.white, -1.35, 12.15, 16.35], [pinkRoof, RIDGE.pink, -0.7, 12.15, 33.05]]) { verge(f, a, r, t); verge(f, r, b, t); }
  verge(creamRoof, 1.4, 7.3, 6.6);
  for (const [k, [a, b]] of [[-1.5, RIDGE.old], [RIDGE.old, 7.77]].entries()) {
    beam("timber", at(a, eaves(a) - 0.014, oldRoof(a) - 0.1), at(b, eaves(b) - 0.014, oldRoof(b) - 0.1), 0.035, k ? 0xb98452 : 0x8a5f45, false, 0.17);
  }
  beam("paint", [-90.94, lowRust(-90.94, -56.38) - 0.05, -56.385], [-96.55, lowRust(-96.55, -56.38) - 0.05, -56.385], 0.028, 0x8d8a84, false, 0.13);
}

/** Walls of the higher houses standing on the lower roofs. */
function steps() {
  const line = (u, t) => creamRoof(u, t) - 0.06, garden = (f) => (u, t) => f(...plan(u, t));
  south(16.5).panel("plaster", LANE, RISE.cream, (u) => creamRoof(u, 16.35) - 0.01, (u) => whiteRoof(u) - 0.06, 0xc9c8c2, [], [RIDGE.white]);
  south(16.5).panel("plaster", RISE.cream, EAST, (u) => garden(greenRoof)(u, 16.35) - 0.01, (u) => whiteRoof(u) - 0.06, 0xc9c8c2);
  south(TOP).panel("timber", 1.5, RISE.back, (u) => oldRoof(u) - 0.01, (u) => line(u, TOP), 0x7f6552, [], [RIDGE.old]);
  east(RISE.back).panel("timber", TOP, 12.0, (t) => (t < 7.73 ? garden(lowRust) : garden(rustRoof))(RISE.back, t) - 0.03, (t) => line(RISE.back, t), 0x86705e, [], [7.72, 7.74]);
  north(12.0).panel("timber", RISE.cream, RISE.back, (u) => garden(greenRoof)(u, 12.1) - 0.03, (u) => line(u, 12), 0x86705e);
  east(RISE.cream).panel("timber", 12.0, 16.5, (t) => garden(greenRoof)(6.05, t) - 0.03, (t) => line(RISE.cream, t), 0x86705e);
  // Between the two rusted slopes.
  map.south(-61.75).panel("timber", -96.9, GARDEN, (x) => lowRust(x, -61.6) - 0.01, (x) => rustRoof(x, -61.75) - 0.06, 0x7c4c3a);
}

function dormer() {
  const [m, half, top, front] = [18.95, 1.25, 84.3, 11.7], roof = (t) => top - 0.4 * Math.abs(t - m), back = (y) => RIDGE.white + (84.713 - y) / 0.362, [low, wall] = [roof(m + half), 0.98];
  const pieces = [-1, 1].map((s) => [ring([back(top), m], [front, m], [front, m + s * half], [back(low), m + s * half]), (x, z) => roof(laneOf(x, z)[1]), "slate", SHEETS.white]);
  roofing(pieces, ([x, , z]) => { const [u, t] = laneOf(x, z); return [u * 0.28, t * 0.3]; }, { fascia: 0x9aa3a2, timber: 0x7a4f3c, overhang: false });
  beam("paint", at(back(top) + 0.12, m, top + 0.016), at(front - 0.01, m, top + 0.016), 0.2, 0xd3d7d5, false, 0.03);
  const f = east(EAST), glass = { a: m - 0.55, b: m + 0.55, y0: 82.98, y1: 83.7, depth: 0.1 };
  f.panel("timber", m - wall, m + wall, whiteRoof(EAST) - 0.01, (t) => roof(t) - 0.06, 0x8a6a54, [glass], [m]);
  f.put("glass", m, 83.34, -0.09, 1.1, 0.72, 0.012, 0x3c474c);
  for (const t of [m - 0.52, m, m + 0.52]) f.put("timber", t, 83.34, -0.07, 0.06, 0.72, 0.05, 0x7a4f3c);
  for (const y of [83.01, 83.67]) f.put("timber", m, y, -0.07, 1.1, 0.06, 0.05, 0x7a4f3c);
  for (const [side, t] of [[south, m - wall], [north, m + wall]]) side(t).panel("timber", back(roof(m + wall)) + 0.3, EAST, (u) => whiteRoof(u) - 0.01, roof(m + wall) - 0.06, 0x8a6a54);
}

function fittings() {
  const yaw = 0.143, base = (f, u) => f(u) - 0.35;
  for (const [u, t, f] of [[4.0, 24.6, pinkRoof], [6.05, 24.95, pinkRoof], [2.0, 19.1, whiteRoof]]) roofWindow(plan, u, t, f, 0.8, 0.85);
  for (const [u, t, f, top, wide, shade] of [
    [5.45, 31.8, pinkRoof, 86.15, 0.72, 0xb3ab9a], [5.35, 23.0, pinkRoof, 86.0, 0.55, 0xa99f90], [5.75, 21.5, whiteRoof, 86.0, 0.5, 0xb8b0a2],
    [6.45, 14.8, () => greenRoof(...plan(6.45, 14.8)), 85.55, 0.62, 0xb0a594], [6.4, 0.6, oldRoof, 82.1, 0.5, 0xc9c5b9],
  ]) roofStack(plan(u, t), base(f, u), top, wide, yaw, shade);
  // Gutters along the lane and the garden, with their pipes.
  const zinc = 0x858a8c, half = (a, b, r = 0.066) => beam("paint", a, b, r, zinc, true);
  half(at(-1.56, 7.48, oldRoof(-1.5) - 0.07), at(-1.56, -2.04, oldRoof(-1.5) - 0.07));
  half(at(-2.06, 16.33, creamRoof(-2) - 0.07), at(-2.06, 11.47, creamRoof(-2) - 0.07));
  half(at(-1.41, 16.37, whiteRoof(-1.35) - 0.07), at(-1.31, LINE, whiteRoof(-1.25) - 0.07));
  half(at(-1.31, LINE, pinkRoof(-1.25) - 0.09), at(-0.76, 33.03, pinkRoof(-0.7) - 0.09));
  half(at(12.21, 16.4, whiteRoof(12.15) - 0.07), at(12.21, 33.03, pinkRoof(12.15) - 0.07));
  for (const [f, z0, z1, x0, x1] of [[greenRoof, -72.95, -68.03, -91.44, -91.14], [rustRoof, -67.93, -61.63, -91.12, -90.62], [lowRust, -61.55, -56.42, -90.88, -90.88]]) half([x0, f(x0, z0) - 0.07, z0], [x1, f(x1, z1) - 0.07, z1]);
  const pipe = (points, r = 0.045) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], r, zinc, true); };
  const foot = (u, t) => ground(...plan(u, t)) - 0.05;
  pipe([at(-1.5, 7.45, oldRoof(-1.5) - 0.12), at(LANE - 0.07, 7.62, 78.0), at(LANE - 0.07, 7.62, foot(-0.1, 7.6))]);
  pipe([at(-1.3, LINE, whiteRoof(-1.25) - 0.12), at(LANE - 0.08, LINE, 81.2), at(LANE - 0.08, LINE, foot(-0.1, LINE))], 0.05);
  pipe([[-91.4, greenRoof(-91.44, -72.9) - 0.12, -72.9], [-92.35, 79.0, -72.3], [-92.35, ground(-92.3, -72.3), -72.3]]);
  pipe([[-90.9, lowRust(-90.9, -56.5) - 0.12, -56.6], [GARDEN + 0.08, 78.2, SOUTH_WALL - 0.2], [GARDEN + 0.08, 71, SOUTH_WALL - 0.2]]);
  half([-95.29, 79.9, -51.75], [-95.29, 79.9, -56.35]);
  snowStops((z, x, y) => [x, y, z], (x, z) => oldRoof(laneOf(x, z)[0]), -98, [-56.2, -51.9], [-95.5], 0.55);
}

/** Purlins, rafters and boards seen from below, on the lane and over the road. */
function carpentry() {
  const rafter = (f, u0, u1, t, drop, shade, k) => beam("timber", at(u0, t, f(u0) - drop), at(u1, t, f(u1) - drop), 0.09, tones(shade, k), false, 0.12);
  for (const [f, u0, u1, t0, t1, shade] of [[oldRoof, -1.44, LANE, -1.0, 7.3, color(0xa87448).multiplyScalar(1.25)], [creamRoof, -1.94, LANE, 12.6, 16.2, 0x86604c], [whiteRoof, -1.28, LANE, 16.7, 21.7, 0xa88468], [pinkRoof, -0.66, 0.5, 22.3, 32.7, 0x7d5a46]]) {
    const n = Math.round((t1 - t0) / 0.62);
    for (let k = 0; k <= n; k++) { const t = mix(t0, t1, k / n), a = f === pinkRoof ? mix(-1.15, u0, (t - LINE) / 11) : u0; rafter(f, a, u1, t, 0.19, shade, k); }
  }
  // Old squared purlins of the corner house, running out over the road, two of them at the ridge; paler new ones at the east end. Rafters between them.
  const OLD = color(0x9a6a40).multiplyScalar(1.3), NEW = color(0xc09040).multiplyScalar(1.3), purlins = [[0.56, 0.24, OLD], [1.92, 0.24, OLD], [3.39, 0.24, OLD], [4.86, 0.22, OLD], [5.3, 0.2, OLD], [6.02, 0.24, OLD], [6.95, 0.15, NEW]];
  for (const [k, [u, size, shade]] of purlins.entries()) {
    const y = oldRoof(u) - 0.13 - size / 2, wall = laneOf(-103.47 + 0.9898 * u, ROAD)[1], edge = eaves(u);
    plank("timber", at(u, wall + 0.2, y), at(u, edge + 0.1, y), size, size * 1.05, tones(shade, k));
  }
  for (const d of [0.12, 0.62]) for (const [a, b] of [[-1.42, RIDGE.old], [RIDGE.old, 7.7]]) beam("timber", at(a, eaves(a) + d, oldRoof(a) - 0.085), at(b, eaves(b) + d, oldRoof(b) - 0.085), 0.09, tones(OLD, a + d), false, 0.09);
  // On the lane, heavy beams out of the cladding carry an old log under the rafters.
  for (const [k, t] of [-0.65, 3.65, 6.95].entries()) plank("timber", at(LANE, t, 78.36), at(-0.98, t, 78.36), 0.27, 0.25, tones(OLD, k));
  beam("timber", at(-0.68, -1.75, 78.575), at(-0.68, 7.35, 78.575), 0.1, tones(OLD, 2), true);
  // Soffit of the north verge: purlin ends of the pink block.
  for (const [k, u] of [0.36, 2.9, 5.16, 8.0, 11.4].entries()) beam("timber", at(u, ENDS.north, pinkRoof(u) - 0.26), at(u, 33.02, pinkRoof(u) - 0.26), 0.17, tones(0x6a4c3a, k), false, 0.2);
}

export function addSaletteRoofs() {
  slopes();
  trims();
  steps();
  dormer();
  fittings();
  carpentry();
}

/** Boards laid along a side, `out` metres deep, their top at `y`; joists on the wall at each of `joists`. */
export function planking(f, a, b, y, out, shade, { boards = 4, thick = 0.045, joists = [], beamShade = shade, from = 0, size = [0.13, 0.16] } = {}) {
  const wide = (out - from) / boards;
  for (let k = 0; k < boards; k++) f.put("timber", (a + b) / 2, y - thick / 2, from + wide * (k + 0.5), b - a, thick, wide - 0.008, tones(shade, k + a));
  for (const [k, u] of joists.entries()) f.put("timber", u, y - thick - size[1] / 2, (out - 0.03) / 2, size[0], size[1], out - 0.03, tones(beamShade, k * 1.7));
}

export const surface = (points, material, shade, level, down = false) => polygonSurface(ring(...points), getBuildingContext().batches[material], color(shade), level, down);
