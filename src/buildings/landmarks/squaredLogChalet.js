// House 54: chalet of squared logs crossed at its corners and partitions, on a white cellar storey; its east bay stands forward, two balconies on corbels, a gallery
// all along the south that turns on posts to the east, a stair down from it. North, west and east sides from the photographs p77, p82, 105 and 122 of December 2026,
// the south one from the panoramas CGH9, lALM, xyOp and jFlr of 2024.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { LAWN, squaredLogAt } from "../../world/squaredLogChalet.js";
import { casing, lying, worn } from "../boardFronts.js";
import { boardGuard, scallops, teeth } from "../chaletJoinery.js";
import { roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { beam, box, plank, shapedBaluster } from "../primitives.js";
import { roofWindow } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

/** Sides, back, front of the east bay and of the rest, partition between them; middle partitions of the gables and of the long sides. */
const W = -4.95, E = 5.35, N = 9.6, BAY = 1, S = 2.4, PART = 1.38, MIDDLE = -1.42, CROSS = 5.6;
const LOGS = 73.86, FLOOR = 73.96, LOFT = 76.6, COURSE = 0.205;
const ROOF = { half: 6.28, n: 10.65, s: 0, step: 1.35, turn: -2.7 };
const slope = (u) => 81.15 - 0.49 * Math.abs(u), under = (u) => slope(u) - 0.2;
const RED = color(0xa4552a).multiplyScalar(1.5), WARM = color(0xb06a30).multiplyScalar(1.5), HONEY = color(0xb56e34).multiplyScalar(1.95), SHADED = color(0xa65a30).multiplyScalar(1.95), GREY = color(0x8f8c8a).multiplyScalar(1.95), OAK = color(0xc47a26).multiplyScalar(1.4), SHUTTER = color(0x7a4830).multiplyScalar(1.3), VERGE = color(0xb8743a).multiplyScalar(1.4), PALE = color(0xb49c74).multiplyScalar(1.45), OLD = color(0x9a8e7a).multiplyScalar(1.3);
const RENDER = 0xe8e2d2, STEEL = 0x4a5250, SHEET = 0x4b5762;
const at = (u, v, y) => { const [x, z] = squaredLogAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...squaredLogAt(u, v)) - 0.3;
const f = planSides(squaredLogAt, { across: [W, E], along: [N, BAY] }), north = f.north(N), east = f.east(E), west = f.west(W), bay = f.south(BAY), south = f.south(S), cheek = f.west(PART);
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.2, ...more }), solid = { solid: true };

/** Wall of squared logs on its dark joints, the openings framed in larch. */
function wall(s, a, b, high, holes, shade, seed, cuts = []) {
  s.panel("paint", a, b, LOGS, high, 0x2a1f18, holes.map((h) => ({ reveal: OAK, ...h })), cuts);
  lying(s, a, b, LOGS, high, holes, shade, { high: COURSE, seed, out: 0.03 });
}

function shutter(s, h, side, { wide = 0.5, shade = SHUTTER, d = 0.085 } = {}) {
  const a = side > 0 ? h.b + 0.09 : h.a - 0.09 - wide, n = Math.max(3, Math.round(wide / 0.15)), w = wide / n, m = a + wide / 2, tall = h.y1 - h.y0, [low, top] = [h.y0 + 0.2 * tall, h.y0 + 0.8 * tall];
  for (let k = 0; k < n; k++) s.put("timber", a + w * (k + 0.5), (h.y0 + h.y1) / 2, d, w - 0.005, tall + 0.04, 0.028, worn(shade, k * 1.9 + h.a, 0.22));
  for (const y of [low, top]) s.put("timber", m, y, d + 0.026, wide - 0.05, 0.085, 0.024, worn(shade, y, 0.2));
  beam("timber", s.point(m - side * (wide / 2 - 0.07), low + 0.03, d + 0.027), s.point(m + side * (wide / 2 - 0.07), top - 0.03, d + 0.027), 0.075, worn(shade, h.a), false, 0.022);
}

/** Closed pair of shutters in the opening `h`. */
function closed(s, h, seed) {
  const n = 6, w = (h.b - h.a) / n;
  for (let k = 0; k < n; k++) s.put("timber", h.a + w * (k + 0.5), (h.y0 + h.y1) / 2, 0.02, w - 0.006, h.y1 - h.y0 - 0.01, 0.035, worn(SHUTTER, k + seed, 0.22));
  for (const q of [0.15, 0.85]) for (const p of [0.25, 0.75]) s.put("timber", mix(h.a, h.b, p), mix(h.y0, h.y1, q), 0.05, (h.b - h.a) * 0.44, 0.09, 0.024, worn(SHUTTER, q + p + seed));
}

function windows(s, list) {
  for (const [h, { leaves = 1, sides = [], bars = 0, kick = 0, shade = SHUTTER, wide = 0.5, lintel = true } = {}] of list) {
    sash(s, h, leaves, { shade: OAK, bars, kick });
    casing(s, h, OAK, { wide: 0.08, out: 0.075, ears: 0, foot: !h.solid });
    if (h.solid) s.put("timber", (h.a + h.b) / 2, h.y0 - 0.02, -0.08, h.b - h.a, 0.04, 0.26, worn(OAK, h.b));
    if (lintel) s.put("timber", (h.a + h.b) / 2, h.y1 + 0.15, 0.1, h.b - h.a + 0.5, 0.14, 0.1, worn(GREY, h.a));
    for (const side of sides) shutter(s, h, side, { shade, wide });
  }
}

/**
 * Ends of the logs of a wall that crosses the side at (u, v): one course in two a little longer, the last ones stepping out under the roof as far as `reach`.
 * `way`: direction of the ends in the plan. The cut wood drinks the rain: darker than the walls.
 */
function crossing(u, v, way, top, reach, shade, { low = LOGS, seed = 0 } = {}) {
  const rows = Math.floor((top - low) / COURSE);
  for (let k = 0; k < rows; k++) {
    const y = low + COURSE * (k + 0.5), left = rows - 1 - k, room = way[0] ? (80.75 - y) / 0.49 - Math.abs(u) : reach, long = Math.min(room, Math.max(0.2 + 0.08 * (k % 2), reach - 0.27 * left)), tone = worn(typeof shade === "function" ? shade(y) : shade, k * 2.3 + seed, 0.4).multiplyScalar(0.62), high = COURSE - (k % 2 ? 0.012 : 0.03);
    if (long < 0.05) continue;
    plank("timber", at(u, v, y), at(u + way[0] * long, v + way[1] * long, y), 0.2, high, tone);
  }
}

/** Old grey wood where the snow and the wind reach it, red under the roof. */
const back = (y) => { const t = Math.max(0, Math.min(1, (y - 76.2) / 1.4)); return GREY.clone().lerp(HONEY, t); };

function backGable() {
  const lofts = [opening(-0.4, 0.22, 77.58, 78.38), opening(-3.2, -2.62, 77.6, 78.3), opening(2.5, 3.06, 77.62, 78.35)], rooms = [opening(2.2, 2.82, 75.02, 75.8), opening(-3.6, -2.6, 74.92, 76.0)];
  wall(north, W, E, under, [...lofts, ...rooms], back, 1, [0]);
  windows(north, [[lofts[0], { sides: [1] }], [lofts[1], { sides: [-1], shade: VERGE }], [lofts[2], { sides: [1] }], [rooms[0], { sides: [-1, 1], wide: 0.42 }], [rooms[1], { leaves: 2, sides: [-1, 1], wide: 0.52 }]]);
  for (const [k, u] of [W + 0.1, MIDDLE, PART + 0.12, E - 0.1].entries()) crossing(u, N, [0, 1], under(u), 0.78, back, { seed: k * 7 });
  crossing(3.84, N, [0, 1], 75.7, 0.2, back, { seed: 31 });
  north.panel("plaster", W, E, (u) => foot(u, N + 0.2), LOGS, RENDER);
  north.put("paint", 1.0, 73.4, 0.02, 0.17, 0.17, 0.03, 0x6c7072);
}

function longSides() {
  const rooms = [opening(7.08, 8.02, 74.92, 76.05), opening(3.65, 4.62, 74.92, 76.05)], cellar = [opening(6.95, 7.9, 72.66, 73.4), opening(3.7, 4.62, 72.68, 73.42)];
  wall(west, S, N, under(W), rooms, WARM, 41);
  windows(west, rooms.map((h) => [h, { leaves: 2, sides: [-1, 1], wide: 0.52, lintel: false }]));
  west.panel("plaster", S, N, (v) => foot(W - 0.2, v), LOGS, RENDER, cellar);
  for (const h of cellar) sash(west, h, 1, { shade: SHUTTER });
  const lights = [opening(2.66, 3.62, 74.96, 76.0), opening(6.74, 7.74, 74.92, 76.02)], below = [opening(3.07, 4.45, 72.2, 73.46), opening(7.6, 8.12, 72.56, 73.28)];
  wall(east, BAY, N, under(E), lights, SHADED, 53);
  windows(east, lights.map((h) => [h, { leaves: 2, sides: [-1, 1], wide: 0.52, shade: SHUTTER.clone().multiplyScalar(1.4) }]));
  east.panel("plaster", BAY, N, (v) => foot(E + 0.2, v), LOGS, RENDER, below);
  below.forEach((h, k) => sash(east, h, 2 - k, { shade: SHUTTER }));
  // Ends of the gables and of the partition, stepping out under the eaves.
  for (const [k, v] of [S + 0.1, CROSS, N - 0.1].entries()) crossing(W, v, [-1, 0], under(W) - 0.04, 0.9, k ? WARM : RED, { seed: 60 + k * 5 });
  for (const [k, v] of [BAY + 0.1, N - 0.1].entries()) crossing(E, v, [1, 0], under(E) - 0.04, 0.6, SHADED, { seed: 80 + k * 5 });
  crossing(E, 5.8, [1, 0], under(E) - 0.04, 0.6, SHADED, { low: 76.56, seed: 85 });
  crossing(E, 4.68, [1, 0], 76.72, 0.2, SHADED, { seed: 95 });
  for (const s of [west, east, north]) for (const [a, b] of s === north ? [[W, E]] : [[s === west ? S : BAY, N]]) s.put("paint", (a + b) / 2, LOGS - 0.03, 0.045, b - a, 0.09, 0.09, 0x33383a);
}

function valleyGable() {
  const low = [opening(-4.0, -2.35, FLOOR + 0.02, 75.95, solid), opening(-0.74, 0.62, FLOOR + 0.02, 75.95, solid)], high = [opening(-3.6, -2.65, LOFT + 0.03, 78.72, solid), opening(-0.36, 0.46, LOFT + 0.03, 78.68, solid)];
  wall(south, W, PART, under, [...low, ...high], RED, 91, [0]);
  windows(south, [[low[0], { leaves: 3, sides: [-1, 1], kick: 0.35, wide: 0.55 }], [low[1], { leaves: 2, sides: [-1, 1], kick: 0.35, wide: 0.42 }], [high[1], { sides: [-1], kick: 0.35, wide: 0.5 }]]);
  const front = [opening(2.5, 3.65, 74.86, 76.02), opening(2.35, 3.4, LOFT + 0.03, 78.75, solid)];
  wall(bay, PART, E, under, front, RED, 111);
  wall(cheek, BAY, S, under(PART), [], RED, 123);
  windows(bay, [[front[0], { leaves: 2, sides: [-1, 1], wide: 0.6 }]]);
  closed(south, high[0], 3);
  closed(bay, front[1], 9);
  for (const [u, v, reach, seed] of [[W + 0.1, S, 0.75, 131], [MIDDLE, S, 1.9, 137], [PART + 0.1, BAY, 0.75, 143], [E - 0.1, BAY, 0.75, 149]]) crossing(u, v, [0, -1], under(u), reach, RED, { seed });

  // Cellar storey: garage and door under the gallery, wide glazed door in the bay.
  const garage = opening(-4.4, -2.2, LAWN + 0.02, 73.36, solid), door = opening(-1.2, -0.25, LAWN + 0.02, 73.36, solid), glazed = opening(1.95, 4.3, LAWN + 0.04, 73.36, solid);
  south.panel("plaster", W, PART, (u) => foot(u, S - 0.2), LOGS, RENDER, [garage, door]);
  bay.panel("plaster", PART, E, (u) => foot(u, BAY - 0.2), LOGS, RENDER, [glazed]);
  cheek.panel("plaster", BAY, S, LAWN - 0.3, LOGS, RENDER);
  for (const [h, n] of [[garage, 14], [door, 6]]) for (let k = 0; k < n; k++) south.put("timber", mix(h.a, h.b, (k + 0.5) / n), (h.y0 + h.y1) / 2, -0.09, (h.b - h.a) / n - 0.006, h.y1 - h.y0, 0.04, worn(SHUTTER, k + n, 0.2));
  south.put("paint", door.b - 0.14, LAWN + 1.05, -0.055, 0.12, 0.03, 0.04, 0x2a2c2c);
  sash(bay, glazed, 3, { shade: OAK });
  for (const side of [-1, 1]) shutter(bay, { ...glazed, a: glazed.a + 0.05, b: glazed.b - 0.05 }, side, { wide: 0.52, d: 0.05, shade: PALE });
}

/** Boards of a floor along `u`, over their joists. */
function floor(a, b, v0, v1, y, joists, seed) {
  const n = Math.max(2, Math.round((v1 - v0) / 0.17)), w = (v1 - v0) / n;
  for (let k = 0; k < n; k++) plank("timber", at(a, v0 + w * (k + 0.5), y - 0.02), at(b, v0 + w * (k + 0.5), y - 0.02), w - 0.006, 0.04, worn(OLD, k * 1.9 + seed));
  for (const [k, [p, q]] of joists.entries()) plank("timber", at(...p, y - 0.14), at(...q, y - 0.14), 0.13, 0.19, worn(RED, k + seed));
}

/** Stair of the gallery, along the wall down to the meadow: open treads between two strings, two sloping rails on the outer one (photograph 122). */
const STAIR = { in: 5.62, out: 6.32, foot: 7.4 };
function stair(top) {
  const low = ground(...squaredLogAt((STAIR.in + STAIR.out) / 2, STAIR.foot)), steps = Math.round((FLOOR - low) / 0.215), rise = (FLOOR - low) / steps, going = (STAIR.foot - top) / (steps - 1), line = (v) => FLOOR - ((v - top) / going) * rise;
  for (let k = 1; k < steps; k++) plank("timber", at(STAIR.in, top + going * (k - 0.5), FLOOR - rise * k - 0.02), at(STAIR.out, top + going * (k - 0.5), FLOOR - rise * k - 0.02), going - 0.015, 0.04, worn(OLD, k * 1.7));
  const last = STAIR.foot - going / 2, slant = (u, dv, dy, wide, high, seed) => plank("timber", at(u, top + 0.01, line(top) + dy), at(u, last + dv, line(last + dv) + dy), wide, high, worn(OLD, seed));
  for (const [u, seed] of [[STAIR.in, 4], [STAIR.out, 7]]) slant(u, 0.12, -0.17, 0.045, 0.23, seed);
  const posts = [mix(top, last, 0.42), last - 0.12];
  for (const [y, seed] of [[0.88, 2], [0.42, 9]]) slant(STAIR.out + 0.045, -0.12, y, 0.035, 0.13, seed);
  for (const v of posts) beam("timber", at(STAIR.out + 0.11, v, line(v) - 0.3), at(STAIR.out + 0.11, v, line(v) + 1.0), 0.085, worn(OLD, v));
}

function balconies() {
  const piece = shapedBaluster(), rail = (s, a, b, y, shade) => {
    const [p, q] = [s.map(a), s.map(b)].sort((m, n) => m - n), n = Math.max(1, Math.round((q - p) / 1.7));
    boardGuard(s.e, { from: p, to: q, top: y + 0.98, foot: y + 0.1, rails: [y + 0.15, y + 0.9], posts: Array.from({ length: n + 1 }, (_, k) => mix(p + 0.05, q - 0.05, k / n)), under: y - 0.1, piece, wide: 0.165, pitch: 0.18, shade, rail: worn(shade, 3), size: 0.075 });
  };
  // Loft: the west one against the wall, the east one further out; joists let into the walls.
  const [a, b, near] = [-4.45, -0.15, 1.35], [c, d, far] = [-0.2, 4.6, -0.2];
  floor(a, b, near, S - 0.02, LOFT, [-4.3, -3.4, -2.4, -0.6].map((u) => [[u, S + 0.05], [u, near + 0.02]]), 3);
  floor(c, PART, far, S - 0.02, LOFT, [0.0, 0.7].map((u) => [[u, S + 0.05], [u, far + 0.02]]), 13);
  floor(PART, d, far, BAY - 0.02, LOFT, [2.2, 3.1, 4.45].map((u) => [[u, BAY + 0.05], [u, far + 0.02]]), 23);
  for (const u of [0.0, 4.45]) for (let i = 0; i < 2; i++) plank("timber", at(u, u > PART ? BAY : S, LOFT - 0.33 - 0.17 * i), at(u, far + 0.35 + 0.4 * i, LOFT - 0.33 - 0.17 * i), 0.13, 0.165, worn(RED, i + u));
  for (const [s, p, q] of [[f.south(near + 0.05), a, c], [f.west(a + 0.05), near + 0.1, S - 0.03], [f.south(far + 0.05), c, d], [f.west(c + 0.05), far + 0.1, near + 0.08], [f.east(d - 0.05), far + 0.1, BAY - 0.03]]) rail(s, p, q, LOFT, PALE);

  // Gallery: cast slab on its brackets before the house, boards on posts to the east.
  const [w, e, out, end] = [-5.1, 7.45, -0.3, 4.9], slab = 0xb4ac9a;
  castSlab(at, [[w, S], [w, out], [PART, out], [PART, S]], () => FLOOR, FLOOR - 0.17, slab, 2);
  castSlab(at, [[PART, out], [E, out], [E, BAY], [PART, BAY]], () => FLOOR, FLOOR - 0.17, slab, 1);
  for (const u of [-4.85, MIDDLE, PART + 0.1]) plank("aged", at(u, u > PART ? BAY : S, FLOOR - 0.3), at(u, out + 0.25, FLOOR - 0.24), 0.2, 0.26, slab);
  floor(E + 0.02, e, out, end, FLOOR, [0, 1.5, 3.0, 4.4].map((v) => [[E - 0.02, v], [e - 0.05, v]]), 33);
  for (const v of [out + 0.15, 2.2, end - 0.15]) {
    beam("timber", at(e - 0.15, v, foot(e, v)), at(e - 0.15, v, FLOOR - 0.24), 0.19, worn(OLD, v));
    beam("timber", at(e - 0.15, v, FLOOR - 0.95), at(e - 0.75, v, FLOOR - 0.26), 0.12, worn(OLD, v + 2));
  }
  plank("timber", at(e - 0.15, out, FLOOR - 0.33), at(e - 0.15, end, FLOOR - 0.33), 0.15, 0.2, worn(OLD, 8));
  for (const [s, p, q] of [[f.south(out + 0.05), w, e], [f.west(w + 0.05), out + 0.1, S - 0.03], [f.east(e - 0.05), out + 0.1, end], [f.north(end - 0.05), STAIR.out + 0.04, e - 0.08]]) rail(s, p, q, FLOOR, OLD);
  stair(end);
  piece.dispose();
}

function roof() {
  const ring = (points) => points.map(([u, v]) => squaredLogAt(u, v)), { half, n, s, step, turn } = ROOF, uOf = (x, z) => 0.985 * (x - 49.35) + 0.172 * (z + 69.1), vOf = (x, z) => 0.172 * (x - 49.35) - 0.985 * (z + 69.1), high = (x, z) => slope(uOf(x, z)), ribs = { pan: 0.28, stops: 4.2, cap: 0x596672, dark: 0x262c30 };
  roofing([[ring([[turn, step], [turn, s], [0, s], [0, n], [-half, n], [-half, step]].reverse()), high, "paint", SHEET], [ring([[0, s], [half, s], [half, n], [0, n]]), high, "paint", SHEET]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: STEEL, timber: VERGE, gutters: 0x4c5654 });
  steelSheets((d, v, h) => at(-d, v, slope(d) + h), (v) => (v < step ? -turn : half), s, n, ribs);
  steelSheets((d, v, h) => at(d, v, slope(d) + h), () => half, s, n, { ...ribs, turned: true });
  const piece = teeth();
  /** Steel edge over the sheets, two boards under them, the lower one scalloped. */
  const verge = (from, to, v, out) => {
    const p = (u, dv, h) => at(u, v + dv * out, slope(u) + h);
    plank("paint", p(from, 0.0, 0.055), p(to, 0.0, 0.055), 0.2, 0.02, 0x5a6262);
    plank("paint", p(from, 0.11, -0.02), p(to, 0.11, -0.02), 0.022, 0.15, STEEL);
    plank("timber", p(from, 0.08, -0.16), p(to, 0.08, -0.16), 0.028, 0.19, worn(VERGE, from + v, 0.16));
    scallops(piece, p(from, 0.05, -0.21), p(to, 0.05, -0.21), 0.17, VERGE);
  };
  verge(0, -half, n, 1);
  verge(0, half, n, 1);
  verge(0, half, s, -1);
  verge(0, turn, s, -1);
  verge(turn, -half, step, -1);
  plank("timber", at(turn - 0.02, s, slope(turn) - 0.16), at(turn - 0.02, step, slope(turn) - 0.16), 0.03, 0.26, VERGE);
  for (const [u, from] of [[-half + 0.12, step], [half - 0.12, s]]) scallops(piece, at(u, from + 0.05, slope(half) - 0.1), at(u, n - 0.05, slope(half) - 0.1), 0.22, VERGE);
  piece.dispose();
  for (const k of [-1, 1]) plank("paint", at(0.09 * k, s, slope(0.09) + 0.05), at(0.09 * k, n, slope(0.09) + 0.05), 0.2, 0.014, 0x646c6c);
  for (const u of [-3.4, 0, 3.4]) {
    plank("timber", at(u, N - 0.05, slope(u) - 0.33), at(u, n - 0.12, slope(u) - 0.33), 0.2, 0.22, worn(RED, u));
    plank("timber", at(u, u < 1 ? S : BAY, slope(u) - 0.33), at(u, u < turn ? step + 0.12 : s + 0.12, slope(u) - 0.33), 0.2, 0.22, worn(RED, u + 4));
  }
  roofWindow(squaredLogAt, 3.92, 7.12, (u) => slope(u), 1.02, 0.72);
  // Clad flue with its pale crown.
  const [cu, cv] = [-3.9, 5.2], put = (y, w, h, shade, p = 0, q = 0) => { const [x, z] = squaredLogAt(cu + p, cv + q); box("paint", x, y, z, w, h, w, -0.1728, shade); };
  put(79.85, 0.44, 1.9, 0x5c6264);
  for (const [y, w] of [[80.84, 0.58], [81.02, 0.5], [81.2, 0.52]]) put(y, w, 0.055, 0xb4b0a4);
  for (const y of [80.93, 81.11]) for (const p of [-0.18, 0, 0.18]) for (const q of [-0.18, 0.18]) put(y, 0.08, 0.125, 0xa8a498, p, q);
  const pipe = (points) => { for (let i = 1; i < points.length; i++) beam("paint", points[i - 1], points[i], 0.045, 0x3c4444, true); };
  pipe([at(-half - 0.02, n - 1.25, slope(half) - 0.15), at(-half + 0.1, n - 1.25, slope(half) - 0.35), at(W - 0.07, N - 0.32, 77.7), at(W - 0.07, N - 0.32, LAWN)]);
  pipe([at(half + 0.02, N - 0.42, slope(half) - 0.15), at(half - 0.1, N - 0.42, slope(half) - 0.34), at(E + 0.1, N - 0.42, 77.6), at(E + 0.1, N - 0.42, foot(E, N) + 0.3)]);
}

export function addSquaredLogChalet() {
  backGable();
  longSides();
  valleyGable();
  balconies();
  roof();
}
