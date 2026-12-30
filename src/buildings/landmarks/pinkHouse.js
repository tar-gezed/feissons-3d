// House 97: pale pink render under brown boards with a ragged lower edge, open porch on the south-west corner, two balconies over the garage on the valley side,
// stair along the front. East and north sides from the photographs p79, 96 and 109 of December 2026, valley front from the panoramas lVZC and oIJi of 2024, placed on that photograph.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { DRIVE, pinkHouseAt, STAIR, TERRACE } from "../../world/pinkHouse.js";
import { worn } from "../boardFronts.js";
import { boardGuard, lappedBoards } from "../chaletJoinery.js";
import { flight, roofing } from "../houseKit.js";
import { planSides, plankDoor, roller } from "../planSides.js";
import { beam, box, plank, shapedBaluster } from "../primitives.js";
import { roofWindow } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { rubbleWall } from "../stonework.js";
import { thuja } from "../thuja.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

/** Walls, corner of the porch, foot of the boards; edges of the roof, its ridge. */
const W = 0.8, E = 12.28, N = 0.95, S = 9.17, PORCH = { e: 2.3, n: 5.4 }, BOARDS = 77.42, LOFT = 77.5, FLOOR = 74.72;
const ROOF = { w: 0, e: 13.25, n: 0, s: 10.05 }, RIDGE = 6.65;
const slope = (u) => 81.2 - (u < RIDGE ? 0.415 : 0.402) * Math.abs(u - RIDGE), under = (u) => slope(u) - 0.18;
const RENDER = 0xf2dbcf, BOARD = color(0x70472c).multiplyScalar(1.6), GABLE = color(0x9a7a4a).multiplyScalar(1.75), SUNNY = color(0x946a48).multiplyScalar(1.7), SHUTTER = color(0x7c5e48).multiplyScalar(1.75), FRAME = color(0xb07038).multiplyScalar(1.45), DOOR = color(0xc07c3c).multiplyScalar(1.6), GUARD = color(0xa87850).multiplyScalar(1.5), LINTEL = color(0x66462f).multiplyScalar(1.7);
const SHEET = 0x4a5562, STEEL = 0x424a4e, GUTTER = 0x5a6468, CONCRETE = 0xb4ac9c;
const at = (u, v, y) => { const [x, z] = pinkHouseAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...pinkHouseAt(u, v)) - 0.3;
const f = planSides(pinkHouseAt, { across: [W, E], along: [N, S] }), north = f.north(N), south = f.south(S), east = f.east(E), west = f.west(W), porch = f.west(PORCH.e), back = f.south(PORCH.n);
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.24, ...more }), solid = { solid: true };

/** Shutter of planks folded beside the opening, two strap hinges on it. */
function shutter(s, h, side, wide) {
  const a = side > 0 ? h.b + 0.02 : h.a - 0.02 - wide, n = Math.round(wide / 0.13), w = wide / n, tall = h.y1 - h.y0;
  for (let k = 0; k < n; k++) s.put("timber", a + w * (k + 0.5), (h.y0 + h.y1) / 2, 0.05, w - 0.006, tall, 0.03, worn(SHUTTER, k * 1.7 + h.a, 0.18));
  for (const t of [0.17, 0.83]) s.put("paint", a + wide / 2 - side * 0.02, h.y0 + t * tall, 0.069, wide - 0.05, 0.04, 0.012, 0x2a2420);
}

/** Window with its two shutters, pale sill, board over it. */
function dressed(s, h, wide, n = 2) {
  sash(s, h, n, { shade: FRAME });
  for (const side of [-1, 1]) shutter(s, h, side, wide);
  const m = (h.a + h.b) / 2, w = h.b - h.a;
  s.put("aged", m, h.y0 - 0.035, 0.05, w + 0.1, 0.07, 0.16, 0xd8d2c4);
  s.put("timber", m, h.y1 + 0.085, 0.035, w + 0.62, 0.15, 0.06, worn(LINTEL, h.a));
}

/** Boards one over the other, sawn to uneven lengths: the wavy edge over the render. */
function ragged(s, a, b, low, high, shade, holes = []) {
  lappedBoards(s, a, b, (t) => low - 0.05 + 0.1 * noise(t * 2.7) - 0.035 * noise(t * 11.3), (t) => high(t) - 0.03, shade, { pitch: 0.16, holes, batch: "timber" });
}

function walls() {
  // East: two windows, cellar window at the foot.
  const wins = [opening(6.2, 7.43, 76, 77), opening(2.34, 3.54, 75.75, 77.03)], cellar = opening(6.28, 7.43, 73.62, 74.15);
  east.panel("plaster", N, S, (v) => foot(E + 0.2, v), BOARDS, RENDER, [...wins, cellar]);
  east.panel("paint", N, S, BOARDS, under(E), 0x2a1c14);
  ragged(east, N, S, BOARDS, () => under(E), BOARD);
  dressed(east, wins[0], 0.64);
  dressed(east, wins[1], 0.6);
  sash(east, cellar, 2, { shade: LINTEL });

  // North gable: closed shutters of the loft, one window under the boards.
  const loft = opening(4.0, 5.4, 77.85, 79.25), rear = [opening(6.45, 7.5, 76.1, 77.12)], edge = 77.34;
  north.panel("plaster", W, E, (u) => foot(u, N - 0.2), edge, RENDER, rear);
  north.panel("paint", W, E, edge, under, 0x2a1c14, [loft], [RIDGE]);
  ragged(north, W, E, edge, under, GABLE, [loft]);
  for (const h of rear) dressed(north, h, 0.52);
  plankDoor(north, { ...loft, b: 4.69 }, SHUTTER, 5);
  plankDoor(north, { ...loft, a: 4.71 }, SHUTTER, 5);

  // West side and the open porch cut in its south end, up to the roof.
  const side = opening(2.6, 3.7, 75.75, 76.95), entry = opening(6.6, 7.55, TERRACE + 0.03, 76.72, solid);
  west.panel("plaster", N, PORCH.n, (v) => foot(W - 0.2, v), edge, RENDER, [side]);
  west.panel("paint", N, PORCH.n, edge, under(W), 0x2a1c14);
  ragged(west, N, PORCH.n, edge, () => under(W), BOARD);
  dressed(west, side, 0.56);
  back.panel("plaster", W, PORCH.e, (u) => foot(u, PORCH.n + 0.2), BOARDS, RENDER);
  back.panel("paint", W, PORCH.e, BOARDS, under, 0x2a1c14);
  ragged(back, W, PORCH.e, BOARDS, under, SUNNY);
  porch.panel("plaster", PORCH.n, S, (v) => foot(PORCH.e - 0.2, v), BOARDS, RENDER, [entry]);
  porch.panel("paint", PORCH.n, S, BOARDS, under(PORCH.e), 0x2a1c14);
  ragged(porch, PORCH.n, S, BOARDS, () => under(PORCH.e), BOARD);
  plankDoor(porch, entry, DOOR, 7);
  porch.put("timber", 7.075, entry.y0 - 0.015, -0.08, 0.95, 0.03, 0.26, LINTEL);
  // Post of the open corner, its braces and the beams it carries.
  const [u, v] = [W + 0.1, S - 0.12], top = under(u) - 0.28;
  beam("timber", at(u, v, TERRACE - 0.1), at(u, v, top), 0.18, worn(LINTEL, 2));
  plank("timber", at(u, PORCH.n, top), at(u, ROOF.s - 0.08, top), 0.16, 0.22, worn(LINTEL, 4));
  plank("timber", at(u - 0.3, v, top - 0.2), at(PORCH.e, v, top - 0.2), 0.14, 0.18, worn(LINTEL, 6));
  beam("timber", at(u, v - 0.1, top - 0.95), at(u, v - 0.8, top - 0.12), 0.12, worn(LINTEL, 7));
  beam("timber", at(u + 0.1, v, top - 1.05), at(u + 0.8, v, top - 0.3), 0.12, worn(LINTEL, 8));
}

/** Valley front: French window, orange door and wide window on the long balcony, two doors on the upper one, garage door below. */
function front() {
  const french = opening(4.05, 5.5, FLOOR + 0.03, 77.02, solid), door = opening(7.4, 8.38, FLOOR + 0.03, 76.98, solid), wide = opening(9.72, 10.8, 75.87, 77.05), garage = opening(9.1, 11.9, DRIVE + 0.04, 74.14, { ...solid, depth: 0.3 });
  const lofts = [opening(5.36, 6.19, LOFT + 0.03, 79.68, solid), opening(6.92, 7.75, LOFT + 0.03, 79.68, solid)];
  south.panel("plaster", PORCH.e, E, (u) => foot(u, S + 0.2), BOARDS, RENDER, [french, door, wide, garage]);
  south.panel("paint", PORCH.e, E, BOARDS, under, 0x2a1c14, lofts, [RIDGE]);
  ragged(south, PORCH.e, E, BOARDS + 0.03, under, SUNNY, lofts);
  sash(south, french, 3, { shade: FRAME, kick: 0.3 });
  shutter(south, french, 1, 0.62);
  shutter(south, french, -1, 0.62);
  dressed(south, wide, 0.68);
  for (const h of lofts) sash(south, h, 1, { shade: FRAME, kick: 0.45 });
  // Door of orange wood with two small panes.
  plankDoor(south, door, DOOR, 7);
  south.put("timber", 7.89, 76.32, -0.045, 0.66, 0.52, 0.03, worn(FRAME, 3));
  for (const u of [7.73, 8.05]) south.put("glass", u, 76.32, -0.026, 0.26, 0.4, 0.012, 0x5c6466);
  for (const h of [french, door]) south.put("timber", (h.a + h.b) / 2, h.y1 + 0.085, 0.035, h.b - h.a + 0.4, 0.15, 0.06, worn(LINTEL, h.a));
  roller(south, garage.a, garage.b, garage.y0, garage.y1, 0x6a7278);

  const slab = (a, b, out, y, thick, shade) => castSlab(at, [[b, S - 0.02], [b, out], [a, out], [a, S - 0.02]], () => y, y - thick, shade, 3), piece = shapedBaluster();
  slab(PORCH.e, 12.34, 10.26, FLOOR, 0.42, 0xd2c8b8);
  slab(4.0, 8.94, 10.1, LOFT, 0.22, 0xcfc4b0);
  const guard = (s, a, b, y, posts) => { const [p, q] = [s.map(a), s.map(b)].sort((m, n) => m - n); boardGuard(s.e, { from: p, to: q, top: y + 0.94, foot: y + 0.1, rails: [y + 0.17, y + 0.86], posts: Array.from({ length: posts }, (_, k) => mix(p + 0.05, q - 0.05, k / (posts - 1))), under: y, piece, wide: 0.105, pitch: 0.135, shade: GUARD, post: GUARD, size: 0.08 }); };
  guard(f.south(10.2), STAIR.top + 0.05, 12.3, FLOOR, 6);
  guard(f.east(12.28), S + 0.02, 10.13, FLOOR, 2);
  guard(f.south(10.04), 4.04, 8.9, LOFT, 4);
  guard(f.east(8.88), S + 0.02, 9.97, LOFT, 2);
  guard(f.west(4.06), S + 0.02, 9.97, LOFT, 2);
  piece.dispose();
}

/** Terrace, stair down to the drive between the front and the garden, dry walls along the garden and the drive. */
function approach() {
  const { top, foot: low, n, s } = STAIR, v = (n + s) / 2;
  castSlab(at, [[top, 10.27], [top, 11.6], [0.35, 11.6], [0.35, 10.27]], () => TERRACE, TERRACE - 0.5, CONCRETE, 3);
  castSlab(at, [[0.35, 10.27], [0.35, S - 0.1], [PORCH.e, S - 0.1], [PORCH.e, 10.27]], () => TERRACE, TERRACE - 0.5, CONCRETE, 1);
  castSlab(at, [[PORCH.e, S - 0.1], [W - 0.1, S - 0.1], [W - 0.1, PORCH.n - 0.02], [PORCH.e, PORCH.n - 0.02]], () => TERRACE, TERRACE - 0.5, CONCRETE, 2);
  flight({ from: [...pinkHouseAt(top, v), TERRACE], to: [...pinkHouseAt(low, v), DRIVE + 0.02], width: s - n, count: 12, base: DRIVE - 0.5 }, 0xb0a896);
  const line = (points) => points.map(([a, b]) => pinkHouseAt(a, b));
  rubbleWall(line([[top + 0.05, s + 0.2], [low + 0.2, s + 0.2], [7.15, 13.2], [7.2, 15.2], [6.95, 17.0]]), { height: 1.2, width: 0.36, material: "masonry", shade: 0xaca28e, cap: 0xa8a294, topAt: (x, z) => Math.min(74.62, 74.62 - 0.62 * (0.127 * (x + 57.9) + 0.9919 * (z + 94.2) - 14.6)), seed: 97 });
  rubbleWall([[-42.9, -85.95], [-41.4, -85.1], [-40.2, -84.2], [-39.2, -83.1]], { height: 0.5, width: 0.35, material: "masonry", shade: 0xaca28e, cap: 0xa8a294, seed: 98 });
  for (const [k, [a, b, h, r]] of [[15.2, 7.7, 4.7, 0.52], [15.25, 8.55, 5.2, 0.56]].entries()) thuja(pinkHouseAt(a, b), h, r, { seed: 970 + k, tip: 0.8 });
}

function roof() {
  const ring = (points) => points.map(([u, v]) => pinkHouseAt(u, v)), { w, e, n, s } = ROOF, uOf = (x, z) => 0.9919 * (x + 57.9) - 0.127 * (z + 94.2), vOf = (x, z) => 0.127 * (x + 57.9) + 0.9919 * (z + 94.2), high = (x, z) => slope(uOf(x, z));
  roofing([[ring([[RIDGE, n], [RIDGE, s], [w, s], [w, n]]), high, "paint", SHEET], [ring([[RIDGE, s], [RIDGE, n], [e, n], [e, s]]), high, "paint", SHEET]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: STEEL, timber: BOARD, gutters: GUTTER });
  const ribs = { pan: 0.43, stops: 1.95, cap: 0x596165, dark: 0x25292c };
  steelSheets((d, v, h) => at(RIDGE - d, v, slope(RIDGE - d) + h), () => RIDGE - w, n, s, ribs);
  steelSheets((d, v, h) => at(RIDGE + d, v, slope(RIDGE + d) + h), () => e - RIDGE, n, s, { ...ribs, turned: true });
  for (const [v, o, wall] of [[n, -1, N], [s, 1, S]]) {
    for (const end of [w, e]) {
      plank("paint", at(RIDGE, v + 0.03 * o, slope(RIDGE) - 0.04), at(end, v + 0.03 * o, slope(end) - 0.04), 0.024, 0.24, STEEL);
      plank("paint", at(RIDGE, v - 0.04 * o, slope(RIDGE) + 0.05), at(end, v - 0.04 * o, slope(end) + 0.05), 0.15, 0.018, 0x596165);
    }
    for (const u of [0.95, 3.8, RIDGE, 9.5, 12.1]) if (o < 0 || u > 1) plank("timber", at(u, wall, slope(u) - 0.31), at(u, v - 0.1 * o, slope(u) - 0.31), 0.15, 0.22, worn(LINTEL, u + v));
  }
  for (const k of [-1, 1]) plank("paint", at(RIDGE + 0.09 * k, n, slope(RIDGE + 0.09) + 0.05), at(RIDGE + 0.09 * k, s, slope(RIDGE + 0.09) + 0.05), 0.2, 0.014, 0x596165);
  roofWindow(pinkHouseAt, 10.5, 2.65, (u) => slope(u), 1.15, 1.25);
  roofWindow(pinkHouseAt, 3.1, 2.0, (u) => slope(u), 0.8, 0.85);
  // Rendered chimney by the ridge under its crown of slabs.
  const put = (y, a, h, b, shade, du = 0, dv = 0) => { const [x, z] = pinkHouseAt(5.35 + du, 1.15 + dv); box("paint", x, y, z, a, h, b, 0.1273, shade); };
  put(80.95, 1.1, 0.9, 0.62, 0xc9beb0);
  for (const y of [81.43, 81.6]) put(y, 1.26, 0.05, 0.78, 0x6a665e);
  for (const du of [-0.5, 0, 0.5]) for (const dv of [-0.26, 0.26]) put(81.515, 0.12, 0.12, 0.1, 0x8a8478, du, dv);
  // Rain pipe at the north end of the east front.
  const pipe = [at(e - 0.02, 1.15, slope(e) - 0.16), at(e - 0.08, 1.15, slope(e) - 0.4), at(E + 0.09, 1.1, slope(e) - 0.62), at(E + 0.09, 1.1, foot(E + 0.1, 1.1) + 0.35)];
  for (let i = 1; i < pipe.length; i++) beam("paint", pipe[i - 1], pipe[i], 0.045, GUTTER, true);
}

/** Logs of the old fence that have slipped: one end still on its post, the other in the grass. */
function fallenRails() {
  const grey = color(0x968e80), post = (x, z, high) => beam("timber", [x, ground(x, z) - 0.15, z], [x, ground(x, z) + high, z], 0.11, grey);
  const log = ([x, z, y], [u, v]) => beam("timber", [x, ground(x, z) + y, z], [u, ground(u, v) + 0.1, v], 0.17, worn(grey, x));
  post(-40.6, -101.8, 0.95);
  log([-40.6, -101.8, 0.88], [-40.25, -100.0]);
  log([-46.4, -101.05, 0.72], [-48.5, -101.1]);
  log([-39.5, -89.95, 0.82], [-39.65, -88.4]);
}

export function addPinkHouse() {
  walls();
  front();
  approach();
  fallenRails();
  roof();
}
