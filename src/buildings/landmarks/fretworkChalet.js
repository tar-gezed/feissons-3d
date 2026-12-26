// Chalet « Le Trédard », 24, above the red gate: ground storey of limed stone, red-brown boards, two storeys of balconies in golden fretwork, purlins on their
// stepped corbels, steel roof with its snow logs, raspberry shutters. South gable and east side from the photographs p72, p73, p106 of December 2026 and
// the panoramas NcGh, _wvop, 8XNt of 2024; the west side and the back follow the plan, the drone view and the levels.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { fretworkAt } from "../../world/fretworkChalet.js";
import { ground } from "../../world/grids.js";
import { casing, lying, worn } from "../boardFronts.js";
import { cappedStack, lappedBoards, scallops, teeth } from "../chaletJoinery.js";
import { closedShutters } from "../facades/helpers.js";
import { roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { plantFlower } from "../planting.js";
import { beam, object, plank, sawnBoard } from "../primitives.js";
import { tvAerial } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { sash } from "./crossedFarm.js";

/** Walls: west, east over the terrace, east of the ground storey and of the back, south, north; step of the east side. */
const W = -7.6, E = 4.0, WIDE = 5.3, S = 1.8, N = 10.0, STEP = 4.65;
const FIRST = 83.22, LOFT = 85.78, NOTCH = -4.95, ROOF = { w: -8.9, e: 5.15, wide: 6.35, n: 10.7, notch: 1.2, step: 4.4 };
const slope = (u) => 90.12 - (u < 0 ? -0.385 * u : 0.4 * u), under = (u) => slope(u) - 0.16, uOf = (x, z) => 0.9991 * (x + 231.95) - 0.042 * (z + 104.6), vOf = (x, z) => -0.042 * (x + 231.95) - 0.9991 * (z + 104.6);
const RUST = color(0xa65a26).multiplyScalar(1.35), DARK = color(0x8a4a26).multiplyScalar(1.25), HONEY = color(0xc08038).multiplyScalar(1.4), JOIST = color(0x8a5a34).multiplyScalar(1.25), KNOB = color(0xd0a060).multiplyScalar(1.35);
const RASPBERRY = color(0x8e3044).multiplyScalar(1.12), LIME = 0xf4eee2, BACKING = 0x2a1810, SHEET = 0x656960, CAP = 0x727870, SASH = color(0xa06a34).multiplyScalar(1.3);
const f = planSides(fretworkAt, { across: [W, WIDE], along: [N, S] }), at = (u, v, y) => { const [x, z] = fretworkAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...fretworkAt(u, v)) - 0.3;
const opening = (a, b, y0, y1, depth = 0.16, more = {}) => ({ a, b, y0, y1, depth, ...more }), solid = { solid: true };
const south = f.south(S), east = f.east(E), rear = f.east(WIDE), north = f.north(N), west = f.west(W);

/** Boarded wall: dark backing with its openings, upright boards or lying ones, their frames. */
function boarded(s, a, b, low, high, holes, { flat = false, cuts = [], shade = RUST } = {}) {
  s.panel("paint", a, b, low, high, BACKING, holes.map((h) => ({ ...h, reveal: SASH })), cuts);
  const level = typeof high === "function" ? high : () => high, wide = holes.map((h) => ({ ...h, a: h.a - 0.005, b: h.b + 0.005 }));
  if (!flat) lappedBoards(s, a, b, low, (t) => level(t) - 0.04, shade, { pitch: 0.19, holes: wide, lap: false, wear: true, batch: "timber" });
  else lying(s, a, b, low, high, wide, shade, { high: 0.21, seed: a });
  for (const h of holes) casing(s, h, SASH, { wide: 0.09, foot: !h.solid, ears: 0.08 });
}
const closed = (s, h, leaves = 2) => closedShutters(s.e, s.map((h.a + h.b) / 2), (h.y0 + h.y1) / 2, h.b - h.a, h.y1 - h.y0, RASPBERRY, { leaves, louvres: "upper", off: -0.03 });
const folded = (s, h, sides = [-1, 1]) => { const w = (h.b - h.a) / 2; for (const k of sides) closedShutters(s.e, s.map(k < 0 ? h.a - 0.06 - w / 2 : h.b + 0.06 + w / 2), (h.y0 + h.y1) / 2, w, h.y1 - h.y0, RASPBERRY, { leaves: 1, louvres: "upper", off: 0.03 }); };

function groundStorey() {
  const top = FIRST - 0.1, holes = [opening(-7.1, -5.2, 80.66, 82.72, 0.3, solid), opening(-4.45, -3.35, 80.66, 82.7, 0.3, solid), opening(-1.1, 0, 80.66, 82.7, 0.3, solid), opening(2.4, 3.35, 80.66, 82.66, 0.3, solid), opening(4.15, 4.85, 81.45, 82.45, 0.3)];
  south.panel("limed", W, WIDE, (u) => foot(u, S - 0.2), top, LIME, holes);
  // Plank doors of the store and of the cellar, French window, window with its leaves.
  for (const h of [holes[0], holes[3]]) { const n = Math.round((h.b - h.a) / 0.16), w = (h.b - h.a) / n; for (let k = 0; k < n; k++) south.put("timber", h.a + w * (k + 0.5), (h.y0 + h.y1) / 2, -0.2, w - 0.006, h.y1 - h.y0, 0.05, worn(h === holes[0] ? 0x7a5236 : 0xb0703a, k + h.a)); }
  sash(south, holes[1], 2, { shade: SASH, bars: 2, kick: 0.3 });
  closed(south, holes[2]);
  sash(south, holes[4], 1, { shade: SASH, bars: 1 });
  for (const s of [-1, 1]) closedShutters(south.e, south.map(4.5 + s * 0.6), 81.95, 0.4, 1, RASPBERRY, { leaves: 1, louvres: "upper", off: 0.02 });
  const garage = opening(4.4, 7.0, 80.62, 82.8, 0.3, solid);
  west.panel("limed", S, N, (v) => foot(W - 0.2, v), top, LIME, [garage]);
  for (let k = 0; k < 14; k++) west.put("timber", 4.4 + (2.6 * (k + 0.5)) / 14, 81.71, -0.2, 2.6 / 14 - 0.007, 2.18, 0.05, worn(0x8a6040, k));
  rear.panel("limed", S, N, (v) => foot(WIDE + 0.2, v), top, LIME);
  north.panel("limed", W, WIDE, (u) => Math.min(foot(u, N + 0.2), top - 0.1), Math.max(top, FIRST), LIME);
}

function boards() {
  const rooms = [opening(-5.6, -4.4, FIRST, 85.35, 0.14, solid), opening(-2.2, -0.9, FIRST, 85.36, 0.14, solid), opening(1.5, 2.78, FIRST, 85.36, 0.14, solid)];
  boarded(south, W, E, FIRST - 0.1, LOFT, rooms);
  for (const h of rooms) sash(south, h, 2, { shade: SASH, bars: 2, kick: 0.3 });
  folded(south, rooms[0]);
  const loft = [opening(-2.3, -1.2, LOFT, 87.95, 0.14, solid), opening(1.2, 2.2, LOFT, 87.95, 0.14, solid)];
  boarded(south, W, E, LOFT, under, loft, { flat: true, cuts: [0], shade: DARK });
  closed(south, loft[0]);
  sash(south, loft[1], 1, { shade: SASH, bars: 2, kick: 0.3 });
  folded(south, loft[1]);

  // East side: wide window under its blind, boards lying above; then the back part, half a bay further out.
  const wide = opening(2.75, 4.2, 84.05, 85.75, 0.14);
  boarded(east, S, STEP, FIRST - 0.1, 86.0, [wide]);
  boarded(east, S, STEP, 86.0, under(E), [], { flat: true, shade: DARK });
  sash(east, wide, 2, { shade: SASH, bars: 1 });
  east.put("paint", 3.45, 85.95, 0.1, 2.0, 0.17, 0.16, 0x7f878a);
  boarded(f.south(STEP), E, WIDE, FIRST - 0.1, under, []);
  const back = opening(7.3, 8.2, 84.5, 85.6, 0.14);
  boarded(rear, STEP, N, FIRST - 0.1, under(WIDE), [back]);
  sash(rear, back, 2, { shade: SASH, bars: 1 });

  const doors = [opening(2.9, 4.1, FIRST, 85.3, 0.14, solid), opening(5.4, 6.6, FIRST, 85.3, 0.14, solid), opening(8.2, 9.1, 84.1, 85.2, 0.14)];
  boarded(west, S, N, FIRST - 0.1, under(W), doors);
  for (const h of doors) { sash(west, h, 2, { shade: SASH, bars: 1, kick: h.solid ? 0.3 : 0 }); folded(west, h, h.a > 5 && h.a < 6 ? [1] : [-1, 1]); }

  const entry = opening(1.3, 2.35, 83.75, 85.85, 0.14, solid), panes = [opening(-5.6, -4.5, 84.7, 85.8, 0.14), opening(-2.0, -1.0, 84.7, 85.8, 0.14)];
  boarded(north, W, WIDE, FIRST - 0.1, LOFT + 0.4, [entry, ...panes]);
  boarded(north, W, WIDE, LOFT + 0.4, under, [], { flat: true, cuts: [0], shade: DARK });
  for (let k = 0; k < 7; k++) north.put("timber", entry.a + 0.15 * (k + 0.5), 84.8, -0.06, 0.143, 2.1, 0.05, worn(SASH, k));
  for (const h of panes) { sash(north, h, 2, { shade: SASH, bars: 1 }); folded(north, h); }
}

/** Board of the guards: a heart between two pairs of drops, its edges notched so that two boards close a round hole and a star. */
function fretBoard() {
  const s = new T.Shape(), side = [[0.5, -0.5], [0.5, -0.36], [0.4, -0.31], [0.4, -0.25], [0.5, -0.2], [0.5, -0.07], [0.36, 0], [0.5, 0.07], [0.5, 0.2], [0.4, 0.25], [0.4, 0.31], [0.5, 0.36], [0.5, 0.5]];
  for (const [k, [x, y]] of [...side, ...side.map(([x, y]) => [-x, y]).reverse()].entries()) k ? s.lineTo(x, y) : s.moveTo(x, y);
  s.closePath();
  const heart = new T.Path();
  heart.moveTo(0, -0.17);
  heart.bezierCurveTo(-0.5, 0.03, -0.36, 0.2, 0, 0.09);
  heart.bezierCurveTo(0.36, 0.2, 0.5, 0.03, 0, -0.17);
  s.holes.push(heart);
  for (const y of [-0.33, 0.33]) { const drop = new T.Path(), t = Math.sign(y); drop.moveTo(0, y - 0.06 * t); drop.lineTo(0.13, y + 0.03 * t); drop.lineTo(0, y + 0.09 * t); drop.lineTo(-0.13, y + 0.03 * t); drop.closePath(); s.holes.push(drop); }
  return sawnBoard(s, 3);
}

/** Guard along the side `s` from `a` to `b` over the floor `y`: fretwork between turned posts, two rails, a moulded handrail. */
function guard(piece, s, a, b, y, posts, seed) {
  const n = Math.round((b - a) / 0.262), step = (b - a) / n, high = 0.84;
  for (let k = 0; k < n; k++) { const [x, , z] = s.point(a + step * (k + 0.5), 0, 0); object(piece, "timber", x, y + 0.11 + high / 2, z, step - 0.002, high, 0.03, s.e.yaw, worn(HONEY, k * 1.7 + seed, 0.24)); }
  for (const [h, w, d] of [[0.075, 0.09, 0.07], [0.99, 0.07, 0.085], [1.05, 0.05, 0.16]]) s.put("timber", (a + b) / 2, y + h, 0, b - a + (h > 1 ? 0.12 : 0), w, d, worn(HONEY, h + seed));
  for (const [k, t] of posts.entries()) s.put("timber", t, y + 0.46, 0.02, 0.13, 1.3, 0.13, worn(HONEY, k + seed + 5));
}

/** Floor of boards along `u` or `v`, over its joists; `rect` = [u0, v0, u1, v1]. */
function floor([u0, v0, u1, v1], y, joists, seed) {
  const n = Math.max(2, Math.round((v1 - v0) / 0.2)), w = (v1 - v0) / n;
  for (let k = 0; k < n; k++) plank("timber", at(u0, v0 + w * (k + 0.5), y - 0.025), at(u1, v0 + w * (k + 0.5), y - 0.025), w - 0.006, 0.05, worn(JOIST, k * 1.9 + seed));
  for (const [k, [a, b]] of joists.entries()) plank("timber", at(...a, y - 0.15), at(...b, y - 0.15), 0.15, 0.2, worn(JOIST, k + seed + 9));
}

function balconies() {
  const piece = fretBoard(), low = 0.15, high = 0.6, west = -10.7, end = 9.4;
  // Loft: along the gable, back to the wall on the east; stepped corbels under each joist.
  floor([-3.3, high + 0.04, 5.15, S - 0.03], LOFT, Array.from({ length: 9 }, (_, k) => { const u = mix(-3.15, 5.0, k / 8); return [[u, S + (u > E ? -0.02 : 0.05)], [u, high - 0.02]]; }), 3);
  for (let k = 0; k < 8; k++) { const u = mix(-3.15, 3.98, k / 7); for (let i = 0; i < 2; i++) plank("timber", at(u, S + 0.02, LOFT - 0.34 - 0.17 * i), at(u, high + 0.35 + 0.4 * i, LOFT - 0.34 - 0.17 * i), 0.14, 0.165, worn(JOIST, k + i * 7)); }
  guard(piece, f.south(high), -3.3, 5.2, LOFT, [-3.24, -0.65, 2.45, 5.14], 1);
  guard(piece, f.west(-3.24), high + 0.07, S - 0.03, LOFT, [], 31);
  guard(piece, f.east(5.14), high + 0.07, STEP - 0.05, LOFT, [], 41);
  floor([E + 0.03, S, 5.15, STEP - 0.03], LOFT, [[[E + 0.05, 2.7], [5.12, 2.7]], [[E + 0.05, 3.7], [5.12, 3.7]]], 13);

  // First floor: whole length of the gable, deck on the west, terrace on the ground storey at the east.
  floor([west, low + 0.04, W - 0.03, end], FIRST, Array.from({ length: 9 }, (_, k) => { const v = mix(0.4, end - 0.2, k / 8); return [[W + (v > S ? 0.05 : 0), v], [west + 0.05, v]]; }), 21);
  floor([W - 0.03, low + 0.04, WIDE, S - 0.03], FIRST, Array.from({ length: 13 }, (_, k) => { const u = mix(W + 0.1, WIDE - 0.1, k / 12); return [[u, S + 0.05], [u, low]]; }), 27);
  floor([E + 0.03, S - 0.03, WIDE, STEP - 0.03], FIRST, [], 33);
  const front = f.south(low), posts = [west + 0.06, ...Array.from({ length: 7 }, (_, k) => mix(west, WIDE, (k + 1) / 8)), WIDE - 0.06];
  guard(piece, front, west, WIDE, FIRST, posts, 51);
  guard(piece, f.west(west + 0.06), low + 0.07, end, FIRST, [2.5, 4.8, 7.1, end - 0.06], 61);
  guard(piece, f.east(WIDE - 0.06), low + 0.07, STEP - 0.05, FIRST, [2.4], 71);
  const last = f.north(end - 0.06);
  guard(piece, last, west + 0.12, -9.0, FIRST, [-9.0], 81);
  piece.dispose();
  // Green boxes hung behind the lower guard, their hardy plants over the rail.
  for (const [i, [a, b]] of [[-9.9, -8.9], [-7.9, -6.9], [-5.9, -4.9], [-3.9, -2.9], [-1.9, -0.9], [0.1, 1.1], [2.1, 3.1]].entries()) {
    front.put("paint", (a + b) / 2, FIRST + 0.72, 0.14, b - a, 0.17, 0.17, 0x3c5a48);
    for (let k = 0; k < 5; k++) { const [x, y, z] = front.point(mix(a, b, (k + 0.5) / 5), FIRST + 0.78, 0.14); plantFlower("dry", x, y, z, { size: 0.34 + 0.12 * noise(k + i * 5), yaw: k * 2.1 + i, tints: [0x6f8468, 0x8a9a78], seed: k + i * 5 }); }
  }
  // Deck on squared posts, closed by a stone wall at its south end.
  for (const v of [2.6, 4.8, 7.0, 9.2]) plank("timber", at(west + 0.25, v, FIRST - 0.35), at(west + 0.25, v + 0.001, FIRST - 0.35), 0.2, 0.2, JOIST);
  plank("timber", at(west + 0.25, 0.3, FIRST - 0.34), at(west + 0.25, end - 0.05, FIRST - 0.34), 0.2, 0.2, JOIST);
  for (const v of [2.6, 4.8, 7.0, 9.2]) beam("timber", at(west + 0.25, v, foot(west + 0.25, v)), at(west + 0.25, v, FIRST - 0.44), 0.2, worn(JOIST, v));
  for (const [s, a, b] of [[f.south(0.35), west + 0.15, W], [f.north(0.75), west + 0.15, W], [f.west(west + 0.15), 0.35, 0.75]]) s.panel("masonry", a, b, (t) => (s.e === undefined ? 0 : Math.min(foot(west, 0.4), foot(W, 0.4))) + 0 * t, FIRST - 0.24, 0xcac2b2);
}

/** Purlins on their stepped corbels: each course reaches further than the one below, its end rounded off and pale. */
function purlins() {
  const list = [[-7.55, 1], [-5.05, 1], [-2.6, 0], [0, 0], [2.3, 0], [3.95, 0]];
  for (const [k, [u, notch]] of list.entries()) for (const [wall, out, way] of [[S, notch ? ROOF.notch + 0.12 : 0.14, -1], [N, ROOF.n - 0.12, 1]]) {
    const top = slope(u) - (u ? 0.17 : 0.2) - 0.05, reach = Math.abs(out - wall), courses = way < 0 && !notch ? 5 : 3;
    for (let i = 0; i < courses; i++) {
      const y = top - 0.08 - 0.15 * i, end = wall + way * reach * (1 - (i / courses) * 0.92);
      plank("timber", at(u, wall - way * 0.06, y), at(u, end, y), 0.17, 0.146, worn(DARK, k * 5 + i));
      beam("timber", at(u, end - way * 0.02, y), at(u, end + way * 0.045, y), 0.072, worn(KNOB, k * 3 + i), true);
    }
  }
}

function roof() {
  const W0 = ROOF.w, ring = (points) => points.map(([u, v]) => fretworkAt(u, v)), high = (x, z) => slope(uOf(x, z));
  const left = [[0, ROOF.n], [W0, ROOF.n], [W0, ROOF.notch], [NOTCH, ROOF.notch], [NOTCH, 0], [0, 0]], right = [[0, ROOF.n], [0, 0], [ROOF.e, 0], [ROOF.e, ROOF.step], [ROOF.wide, ROOF.step], [ROOF.wide, ROOF.n]];
  roofing([[ring(left), high, "zinc", SHEET], [ring(right), high, "zinc", SHEET]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: 0x6a3c22, timber: 0x7a4626, gutters: 0x596062 });
  steelSheets((d, v, h) => at(-d, v, slope(-d) + h), (v) => (v < ROOF.notch ? -NOTCH : -W0), 0, ROOF.n, { cap: CAP, dark: 0x3c4240, stops: 0.96 });
  steelSheets((d, v, h) => at(d, v, slope(d) + h), (v) => (v < ROOF.step ? ROOF.e : ROOF.wide), 0, ROOF.n, { cap: CAP, dark: 0x3c4240, stops: 0.96, turned: true });
  for (const s of [-1, 1]) plank("paint", at(0.1 * s, 0, slope(0.1) + 0.045), at(0.1 * s, ROOF.n, slope(0.1) + 0.045), 0.22, 0.014, CAP);
  // Verges: pale folded cap over two boards; scalloped fascias at the eaves.
  const verge = (a, b, v, out) => {
    const p = (u, dv, h) => at(u, v + dv * out, slope(u) + h);
    plank("paint", p(a, -0.12, 0.035), p(b, -0.12, 0.035), 0.3, 0.03, 0x9a9a90);
    plank("paint", p(a, 0.035, -0.045), p(b, 0.035, -0.045), 0.022, 0.15, 0x9a9a90);
    plank("timber", p(a, 0.005, -0.2), p(b, 0.005, -0.2), 0.035, 0.17, worn(HONEY, a + v));
    plank("timber", p(a, -0.05, -0.33), p(b, -0.05, -0.33), 0.035, 0.12, worn(RUST, b + v));
  };
  verge(NOTCH, 0, 0, -1);
  verge(0, ROOF.e, 0, -1);
  verge(W0, NOTCH, ROOF.notch, -1);
  verge(ROOF.e, ROOF.wide, ROOF.step, -1);
  verge(W0, 0, ROOF.n, 1);
  verge(0, ROOF.wide, ROOF.n, 1);
  const tooth = teeth();
  for (const [u, a, b] of [[W0 + 0.03, ROOF.notch, ROOF.n], [ROOF.e - 0.03, 0, ROOF.step], [ROOF.wide - 0.03, ROOF.step, ROOF.n], [NOTCH, 0, ROOF.notch]]) scallops(tooth, at(u, a, slope(u) - 0.12), at(u, b, slope(u) - 0.12), 0.2, worn(RUST, u));
  tooth.dispose();
  // Snow logs in two rows on each side, held by irons.
  for (const [u, a, b] of [[-8.15, 1.5, 10.4], [-6.1, 1.5, 10.4], [4.3, 0.3, 10.4], [5.75, 4.7, 10.4], [3.1, 0.3, 10.4]]) {
    beam("timber", at(u, a, slope(u) + 0.17), at(u, b, slope(u) + 0.17), 0.075, worn(0x8d8478, u), true);
    for (let v = a + 0.5; v < b; v += 1.44) beam("paint", at(u + Math.sign(u) * 0.09, v, slope(u) - 0.02), at(u + Math.sign(u) * 0.09, v, slope(u) + 0.24), 0.03, 0x4a4e4c, false, 0.03);
  }
  for (const [x, z, w] of [[-233.2, -110, [0.75, 0.55]], [-232.95, -113.7, [0.55, 0.55]]]) cappedStack([x, z], slope(uOf(x, z)) - 0.3, slope(uOf(x, z)) + 1.45, w, 0.042, 0xe6e2d6, 2);
  tvAerial(-232.75, slope(uOf(-232.75, -112.6)) - 0.05, -112.6, 1.75, -0.6);
}

/** Red awning with two slopes on its white frame, over the paved corner east of the chalet; clear canopy under the west end of the balcony. */
function awnings() {
  const [x0, x1, z0, z1] = [-224.65, -221.85, -107.05, -102.45], g = ground(-223.2, -104.7), top = g + 2.75, edge = g + 2.35, mid = (x0 + x1) / 2, red = 0x88242e;
  for (const [a, k] of [[x0, 0], [x1, 1]]) {
    beam("paint", [(a + mid) / 2, (edge + top) / 2, z0], [(a + mid) / 2, (edge + top) / 2, z1], Math.hypot(mid - a, top - edge), red, false, 0.012);
    for (let i = 0; i < 9; i++) plank("paint", [a, edge - 0.09, mix(z0, z1, i / 9) + 0.01], [a, edge - 0.09, mix(z0, z1, (i + 1) / 9) - 0.01], 0.012, 0.18, k ? red : 0x7c2029);
  }
  for (const z of [z0 + 0.25, z1 - 0.25]) {
    beam("paint", [mid, g - 0.05, z], [mid, top - 0.03, z], 0.07, 0xd6d6d0);
    for (const x of [x0, x1]) beam("paint", [mid, top - 0.45, z], [mix(mid, x, 0.93), edge + 0.0, z], 0.035, 0xd6d6d0);
  }
  plank("paint", [mid, top - 0.02, z0], [mid, top - 0.02, z1], 0.1, 0.09, 0xd6d6d0);
}

export function addFretworkChalet() {
  groundStorey();
  boards();
  balconies();
  purlins();
  roof();
  awnings();
}
