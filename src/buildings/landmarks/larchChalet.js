// Larch chalet above the car park: great roof of folded sheets stepped at both eaves, balcony of grey boards with hearts on three sides, open shelter
// under it. Roof from the IGN LiDAR; walls and openings from Street View panoramas (October 2024) solved on it: cxYDtN, YrUZL-, mTTlcl and 8OSBMf from
// the east, OwuV7a, CGH9qL, lALM4H and jFlrzw from the south; north gable, west side and their shelters from the photographs p84 and p86 of December 2026,
// solved on the same roof to a few centimetres. Frame: `u` from the west eave, `v` from the north eave down to the car park.
import * as T from "three";
import { letterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { LANE_WALL } from "../../world/larchChalet.js";
import { addDriveRockery } from "./driveRockery.js";
import { casing, worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { plantFlower } from "../planting.js";
import { beam, benchAt, box, fixtureBox, object, plank, sawnBoard, segment } from "../primitives.js";
import { steelSheets } from "../steelSheets.js";
import { ripRap } from "../ripRap.js";
import { curvedEdge } from "../stonework.js";
import { leaf, sash } from "./crossedFarm.js";
import { pipe } from "./heartChalet.js";
import { corrugated } from "./logShelters.js";

const at = (u, v) => [74.8 + 0.96358 * u - 0.26749 * v, -73.4 + 0.26749 * u + 0.96358 * v];
const LARCH = color(0xb8661e).multiplyScalar(1.3), WARM = color(0xb4641a).multiplyScalar(1.4), SILVER = color(0x66625e).multiplyScalar(1.4), BEAMS = color(0xb06a30).multiplyScalar(1.45), AGED = color(0x6e5c4a).multiplyScalar(1.4), PALE = color(0xc08e4e).multiplyScalar(1.5), DECK = color(0xa8906e).multiplyScalar(1.5);
const RAIL = 0xc2b8a8, CREAM = 0xe8e0cc, CAST = 0xaaa79d, SHEET = 0x5a625e, STEEL = 0x424a4c, GUTTER = 0x727a78;
/** Walls: west, east, north, south; edges of the balcony; levels. */
const W = 3.75, E = 12.45, N = 1.4, S = 9.5, OUT = { west: 0.55, east: 16.42, south: 11.2, north: 1.3 }, FLOOR = 74.5, RAILING = 75.58, YARD = 71.4, RIDGE = 8.35, STEP = 6.7;

const west = (u, v) => 77.66 + 0.4259 * u + 0.0132 * v, east = (u, v) => 84.717 - 0.4206 * u - 0.0092 * v, roof = (u, v) => Math.min(west(u, v), east(u, v)), under = (u, v) => roof(u, v) - 0.12;
const kit = houseKit(at), plan = planSides(at, { across: [W, E], along: [N, S] }), north = plan.north(N), south = plan.south(S), eastSide = plan.east(E), westSide = plan.west(W);
const point = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, wood = (shade, k) => color(shade).multiplyScalar(0.86 + 0.06 * ((k * 7) % 5));

/** Two boards of the railing with the heart sawn across their joint. */
const HEART = (() => {
  const board = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => new T.Vector2(...p))), side = [[0, 0.13], [0.1, 0.175], [0.2, 0.17], [0.23, 0.12], [0.16, 0.05]];
  board.holes.push(new T.Path([...side, [0, -0.02], ...side.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new T.Vector2(x, y + 0.16))));
  return sawnBoard(board);
})();
/** Bracket curved from the wall (0, -1) to the purlin (1, 0). */
const BRACKET = sawnBoard(new T.Shape([[0, -1], [0.16, -0.98], [0.3, -0.7], [0.55, -0.42], [0.98, -0.2], [1, 0], [0.82, -0.02], [0.45, -0.2], [0.16, -0.5], [0, -0.78]].map((p) => new T.Vector2(...p))));

/** Railing from `a` to `b` on the edge `e`: wide boards, a heart every 1.25 m, handrail. */
function railing(e, a, b, shade) {
  const n = Math.round((b - a) / 0.139), w = (b - a) / n, yaw = Math.atan2(e.normal[0], e.normal[1]), low = FLOOR - 0.06, y = (low + RAILING) / 2, high = RAILING - low;
  for (let k = 0; k < n; k++) {
    if (k % 9 === 4 && k + 1 < n) { const [x, , z] = e.at(a + w * (k + 1), 0, 0); object(HEART, "timber", x, y, z, 2 * w - 0.006, high, 0.028, yaw, wood(shade, k)); k++; continue; }
    fixtureBox(e, "timber", a + w * (k + 0.5), y + 0.008 * (((k * 5) % 5) - 2), 0, w - 0.006, high, 0.028, wood(shade, k));
  }
  fixtureBox(e, "timber", (a + b) / 2, RAILING + 0.025, -0.03, b - a + 0.04, 0.05, 0.15, 0xc0ab8c);
  for (const h of [low + 0.2, RAILING - 0.2]) fixtureBox(e, "timber", (a + b) / 2, h, -0.045, b - a, 0.09, 0.05, wood(shade, 2));
}

const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.2, reveal: PALE, ...more }), solid = { solid: true };

/** Wall of lapped boards of the upper storeys on its dark joints. */
function boarded(f, a, b, holes, shade, cuts = []) {
  const high = f === south || f === north ? (u) => under(u, f === south ? S : N) : (v) => under(f === eastSide ? E : W, v);
  f.panel("paint", a, b, FLOOR - 0.1, high, 0x33241a, holes, cuts);
  if (f !== north) return lappedBoards(f, a, b, FLOOR - 0.12, high, shade, { pitch: 0.2, holes });
  // Weathered gable: silver boards, red again under the roof, each one down to its own level.
  const run = (t, k) => high(t) - (0.8 + 1.7 * noise(t * 3.1 + 7) ** 1.3) * [0.45, 0.75, 1][k], floor = 77.02, pitch = 0.152;
  const bands = [[(t) => Math.max(floor, run(t, 0)), high, 0], [(t) => Math.max(floor, run(t, 1)), (t) => Math.max(floor, run(t, 0)), 0.4], [(t) => Math.max(floor, run(t, 2)), (t) => Math.max(floor, run(t, 1)), 0.75], [() => floor, (t) => Math.max(floor, run(t, 2)), 1], [() => FLOOR - 0.04, () => 76.97, 1]];
  for (const [low, top, k] of bands) lappedBoards(f, a, b, low, top, WARM.clone().lerp(SILVER, k), { pitch, holes });
}

/** Joinery of an opening: `n` sashes, casing of pale larch, lintel board. */
function glazed(f, h, n, { lintel = LARCH, kick = 0 } = {}) {
  sash(f, h, n, { shade: PALE, kick });
  casing(f, h, PALE, { wide: 0.07, out: 0.085, ears: 0, foot: !h.solid });
  if (h.solid) f.put("timber", (h.a + h.b) / 2, h.y0 - 0.015, -0.08, h.b - h.a, 0.03, 0.26, worn(PALE, h.a));
  if (lintel) f.put("timber", (h.a + h.b) / 2, h.y1 + 0.18, 0.09, h.b - h.a + 0.5, 0.18, 0.07, worn(lintel, h.a));
}

function walls() {
  const doors = [opening(5.4, 7.45, FLOOR + 0.02, 76.8, solid), opening(8.45, 10.6, FLOOR + 0.02, 76.8, solid)], lofts = [opening(6.35, 7.15, 78.58, 79.32), opening(8.85, 9.7, 78.58, 79.32)];
  boarded(south, W, E, [...doors, ...lofts], LARCH, [RIDGE]);
  for (const h of doors) glazed(south, h, 2, { lintel: null });
  for (const h of lofts) glazed(south, h, 2, { lintel: null });
  south.put("timber", (W + E) / 2, 77.0, 0.09, E - W + 0.1, 0.2, 0.07, worn(BEAMS, 3));
  const bay = opening(5.6, 7.85, FLOOR + 0.02, 76.84, solid), side = opening(3.42, 4.68, 76.2, 77.02);
  boarded(eastSide, N, S, [bay, side], LARCH);
  glazed(eastSide, bay, 2);
  glazed(eastSide, side, 2);
  const door = opening(5.72, 6.5, FLOOR + 0.02, 76.72, solid), light = opening(6.78, 7.98, 75.66, 76.78);
  boarded(westSide, N, S, [door, light], WARM);
  glazed(westSide, light, 1);
  leaf(westSide, { ...door, a: door.a + 0.03, b: door.b - 0.03 }, LARCH, { d: -0.12 });
  casing(westSide, door, PALE, { wide: 0.07, out: 0.085, ears: 0, foot: false });
  westSide.put("timber", 6.11, door.y0 - 0.015, -0.08, 0.78, 0.03, 0.26, worn(PALE, 5));
  westSide.put("iron", door.b - 0.12, FLOOR + 1.02, -0.085, 0.03, 0.14, 0.03, 0x2a2826);
  const tops = [opening(9.55, 10.4, 78.5, 79.2), opening(7.56, 8.0, 78.55, 79.2)], room = opening(9.45, 10.58, 76.02, 76.68);
  boarded(north, W, E, [...tops, room], SILVER, [RIDGE]);
  glazed(north, tops[0], 2, { lintel: null });
  glazed(north, tops[1], 1, { lintel: null });
  glazed(north, room, 2, { lintel: SILVER });
  north.put("paint", (W + E) / 2, 76.995, 0.05, E - W, 0.05, 0.07, 0x3c3a38);
  north.put("paint", (W + E) / 2, FLOOR - 0.07, 0.07, E - W + 0.1, 0.09, 0.13, 0x3e4648);
  pipe(point(7.23, N - 0.1, 80.3), point(7.23, N - 0.1, YARD + 0.4));

  // Ground floor in cream render: workshop door under the balcony, wide windows on the garden.
  const foot = (u, v) => ground(...at(u, v)) - 0.3, low = [opening(5.2, 6.95, 73.0, 74.0), opening(8.3, 10.1, 73.0, 74.0)], shop = opening(6.2, 8, YARD + 0.03, 73.92, solid);
  south.panel("plaster", W, E, (u) => foot(u, S + 0.15), FLOOR - 0.1, CREAM, low);
  for (const h of low) sash(south, h, 2, { shade: PALE });
  eastSide.panel("plaster", N, S, (v) => foot(E + 0.15, v), FLOOR - 0.1, CREAM, [shop]);
  for (const [k, h] of [[0, { ...shop, b: 7.09 }], [1, { ...shop, a: 7.11 }]]) leaf(eastSide, h, LARCH, { d: -0.08, hinge: k ? 1 : -1 });
  westSide.panel("plaster", N, S, (v) => foot(W - 0.15, v), FLOOR - 0.1, CREAM);
  north.panel("plaster", W, E, (u) => foot(u, N - 0.15), FLOOR - 0.1, CREAM);
  // Storerooms of boards under both sides of the balcony.
  for (const [wall, out, tone] of [[E, 16.2, LARCH], [W, 0.82, AGED]]) {
    const way = Math.sign(out - wall), sides = planSides(at, { across: [Math.min(wall, out), Math.max(wall, out)], along: [2.15, 5.05] }), [a, b] = [Math.min(wall, out), Math.max(wall, out)];
    for (const [f, p, q, level] of [[sides.north(2.15), a, b, (u) => foot(u, 2.05)], [way > 0 ? sides.east(out) : sides.west(out), 2.15, 5.05, (v) => foot(out + 0.1 * way, v)], [sides.south(5.05), a, b, (u) => foot(u, 5.15)]]) {
      f.panel("paint", p, q, level, FLOOR - 0.24, 0x33241a);
      lappedBoards(f, p, q, (t) => level(t) + 0.32, () => FLOOR - 0.24, tone, { pitch: 0.17 });
    }
  }
}

function balcony() {
  const { west: A, east: B, south: C, north: D } = OUT;
  // Floor: boards along the walls, joists under them, edge beam on its posts.
  const front = kit.side([A, S], [B, S], -1), strips = (e, from, to, reach, tone) => { const n = Math.round(reach / 0.142); for (let k = 0; k < n; k++) fixtureBox(e, "timber", (from + to) / 2, FLOOR - 0.022, (reach * (k + 0.5)) / n, to - from, 0.044, reach / n - 0.006, wood(tone, k)); };
  strips(front, 0, B - A, C - S, DECK);
  strips(kit.side([E, D], [E, S], 1), 0, S - D, B - E, DECK);
  strips(kit.side([W, D], [W, S], -1), 0, S - D, W - A, DECK);
  const joist = (p, q, k) => beam("timber", point(...p, FLOOR - 0.13), point(...q, FLOOR - 0.13), 0.09, wood(0x9c7454, k), false, 0.17);
  for (let k = 0; k <= 8; k++) { const v = mix(D + 0.1, S - 0.1, k / 8); joist([E, v], [B + 0.1, v], k); joist([W, v], [A - 0.1, v], k + 3); }
  for (let k = 0; k <= 13; k++) { const u = mix(A + 0.2, B - 0.2, k / 13); joist([u, S], [u, C + 0.1], k); }
  const edge = (p, q) => beam("timber", point(...p, FLOOR - 0.32), point(...q, FLOOR - 0.32), 0.16, BEAMS, false, 0.21);
  edge([B - 0.22, D + 0.05], [B - 0.22, C - 0.05]);
  edge([A + 0.22, D + 0.05], [A + 0.22, C - 0.05]);
  for (const [u, vs] of [[B - 0.22, [2.15, 5.3, 8.85, 10.95]], [A + 0.22, [2.15, 5.3, 8.1, 10.95]]]) for (const v of vs) {
    const foot = ground(...at(u, v));
    beam("timber", point(u, v, foot + 0.25), point(u, v, FLOOR - 0.42), 0.22, wood(RAIL, Math.round(v)), false, 0.22);
    box("plaster", ...point(u, v, foot + 0.08), 0.32, 0.4, 0.32, -0.27, CAST);
  }
  // Curved struts from the wall to the front edge.
  for (const u of [4.4, 8.2, 11.9]) strut(kit.side([W, S], [E, S], -1), u - W, FLOOR - 0.2, C - S - 0.1, 2.2, 0xa8683f);
  railing(kit.side([A, C], [B, C], -1), 0, B - A, 0xcfc8ba);
  railing(kit.side([B, D], [B, C], 1), 0, C - D, RAIL);
  // The west side is open as far as the second post, where its storey is entered from the meadow side.
  railing(kit.side([A, D], [A, C], -1), 4.9 - D, C - D, 0xb9b2a5);
  railing(kit.side([E, D], [B, D], 1), 0, B - E, 0xb0a99c);
  const [x, z] = at(11.55, S + 0.4);
  benchAt(x, z, -0.27 , FLOOR);
}
function strut(e, u, y, reach, drop, shade) {
  const [x, , z] = e.at(u, 0, 0);
  object(BRACKET, "timber", x, y, z, reach, drop, 0.13, Math.atan2(e.normal[0], e.normal[1]) - Math.PI / 2, shade);
}

function roofs() {
  const ring = (...points) => points.map((p) => at(...p)), back = (x, z) => [0.96358 * (x - 74.8) + 0.26749 * (z + 73.4), -0.26749 * (x - 74.8) + 0.96358 * (z + 73.4)], on = (g) => (x, z) => g(...back(x, z));
  const [NE, SE, wide, tight] = [0.32, 11.05, [0.38, 16.58], [2.85, 13.35]], ribs = { pan: 0.49, stops: 2.1, cap: 0x6a726e, dark: 0x434a47 };
  roofing([
    [ring([RIDGE, NE], [RIDGE, SE], [tight[0], SE], [tight[0], STEP], [wide[0], STEP], [wide[0], NE]), on(west), "paint", SHEET],
    [ring([RIDGE, NE], [wide[1], NE], [wide[1], STEP], [tight[1], STEP], [tight[1], SE], [RIDGE, SE]), on(east), "paint", SHEET],
  ], ([x, , z]) => { const [u, v] = back(x, z); return [v / 1.6, u / 1.6]; }, { fascia: STEEL, timber: LARCH, gutters: GUTTER });
  steelSheets((d, v, h) => point(RIDGE - d, v, west(RIDGE - d, v) + h), (v) => RIDGE - (v < STEP ? wide : tight)[0], NE, SE, { ...ribs, turned: true });
  steelSheets((d, v, h) => point(RIDGE + d, v, east(RIDGE + d, v) + h), (v) => (v < STEP ? wide : tight)[1] - RIDGE, NE, SE, ribs);
  for (const k of [-1, 1]) plank("paint", point(RIDGE + 0.09 * k, NE, roof(RIDGE + 0.09 * k, NE) + 0.05), point(RIDGE + 0.09 * k, SE, roof(RIDGE + 0.09 * k, SE) + 0.05), 0.2, 0.014, 0x6a726e);
  // Verges: steel edge over the sheets and down before them, larch board behind it.
  for (const [v, out, ends] of [[NE, -1, wide], [SE, 1, tight]]) for (const u of ends) {
    const p = (t, d, h) => point(t, v + d * out, roof(t, v) + h);
    plank("paint", p(RIDGE, 0, 0.055), p(u, 0, 0.055), 0.2, 0.02, 0x566062);
    plank("paint", p(RIDGE, 0.11, -0.09), p(u, 0.11, -0.09), 0.022, 0.3, STEEL);
    plank("timber", p(RIDGE, 0.08, -0.19), p(u, 0.08, -0.19), 0.028, 0.2, worn(AGED, u + v));
  }
  // Steps of both eaves.
  for (const [p, q, g] of [[wide[0], tight[0], west], [tight[1], wide[1], east]]) plank("paint", point(p, STEP + 0.03, g(p, STEP) - 0.06), point(q, STEP + 0.03, g(q, STEP) - 0.06), 0.022, 0.26, STEEL);
  // Purlins and their curved brackets under the south verge, the ridge beam longer than the others; plain ends under the north one.
  for (const [k, u] of [4.29, 5.67, 6.93, RIDGE, 9.5, 10.84, 12.12].entries()) {
    const y = roof(u, S) - 0.3, reach = u === RIDGE ? SE + 0.65 : SE - 0.12;
    beam("timber", point(u, S - 0.1, y), point(u, reach, y), 0.17, worn(BEAMS, k), false, 0.22);
    strut(south.e, u - W, y - 0.12, 1.15, 1.25, BEAMS);
    beam("timber", point(u, N + 0.1, y), point(u, NE + 0.14, y), 0.17, worn(AGED, k), false, 0.22);
  }
  // Outer eaves: plate on two posts that stand on the balcony, tie beams back to the house with a king post, braces both ways.
  for (const [u, sign, tone] of [[16.12, 1, BEAMS], [0.86, -1, WARM]]) {
    const y = roof(u, 3.5) - 0.3, tie = y + 0.02, home = sign > 0 ? E : W, middle = mix(u, home, 0.72);
    beam("timber", point(u, NE + 0.1, y), point(u, STEP - 0.1, y), 0.2, worn(tone, u), false, 0.24);
    beam("timber", point(mix(u, home, 0.38), NE + 0.14, roof(mix(u, home, 0.38), 3.5) - 0.28), point(mix(u, home, 0.38), STEP - 0.1, roof(mix(u, home, 0.38), 3.5) - 0.28), 0.17, worn(tone, u + 1), false, 0.21);
    for (const v of [2.2, 5.1]) {
      beam("timber", point(u, v, FLOOR), point(u, v, y - 0.1), 0.2, worn(sign > 0 ? BEAMS : AGED, v + u), false, 0.2);
      for (const t of [-1, 1]) beam("timber", point(u, v + t * 0.08, y - 1.05), point(u, v + t * 1.22, y - 0.1), 0.12, worn(AGED, v + t), false, 0.15);
      beam("timber", point(u, v, tie), point(home, v, tie), 0.16, worn(tone, v), false, 0.2);
      beam("timber", point(u - sign * 0.08, v, y - 1.05), point(u - sign * 1.15, v, tie - 0.08), 0.12, worn(AGED, v + 3), false, 0.15);
      beam("timber", point(middle, v, tie), point(middle, v, roof(middle, v) - 0.12), 0.15, worn(AGED, v + 5), false, 0.15);
    }
  }
  const [px, pz] = at(7.6, 5.0), foot = roof(7.6, 5.0);
  beam("paint", [px, foot - 0.1, pz], [px, foot + 0.12, pz], 0.2, 0x565e5a, true);
  beam("paint", [px, foot + 0.1, pz], [px, foot + 1.34, pz], 0.1, 0x9c9a90, true);
  beam("paint", [px, foot + 1.36, pz], [px, foot + 1.41, pz], 0.15, 0x6d7371, true);
  for (const [u, side] of [[16.66, 1], [0.3, -1]]) { const y = roof(u, 5.6) - 0.1, p = u - side * 0.02; pipe(point(u, 5.35, y), point(p, 5.3, y - 0.35), point(p, 5.3, ground(...at(p, 5.3)) + 0.02)); }
}

/** Behind the house: firewood under a low roof of sheets. In the meadow, a long shed of corrugated sheets. */
function sheds() {
  const e = kit.side([6.95, N], [12.8, N], 1), deep = 1.6, level = (d) => 74.36 - 0.1 * d, yard = (u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
  for (let k = 0; k < 4; k++) { const [p, q] = [(e.len * k) / 4, (e.len * (k + 1)) / 4 + 0.03], y = 0.012 * (k % 2), c = (u, d) => e.at(u, level(d) + y, d); corrugated([c(p, deep), c(q, deep), c(q, 0.03), c(p, 0.03)], [0x6f7573, 0x7d8280][k % 2], { rust: 0.25, seed: 730 + k }); }
  for (let k = 0; k < 4; k++) { const u = mix(0.1, e.len - 0.1, k / 3); beam("timber", e.at(u, yard(u, deep - 0.15) - 0.15, deep - 0.15), e.at(u, level(deep) - 0.05, deep - 0.15), 0.12, wood(0x8a7763, k), false, 0.12); }
  beam("timber", e.at(0, level(deep) - 0.09, deep - 0.15), e.at(e.len, level(deep) - 0.09, deep - 0.15), 0.11, 0x8a7763, false, 0.13);
  logPile(e, 0.25, e.len - 0.25, (u) => yard(u, 0.9) + 0.05, () => 73.75, 1.15, 731, 0xb0a698, 0.9);

  const c = [[92.45, -69.15], [98.9, -66.3], [98.2, -64.45], [91.75, -67.35]], [a, b, far, near] = c, top = [74.0, 73.75, 73.3, 73.5], wall = (p, q, y0, y1, shade, seed) => { const g = (t) => ground(mix(p[0], q[0], t), mix(p[1], q[1], t)) - 0.05; corrugated([[p[0], g(0), p[1]], [q[0], g(1), q[1]], [q[0], y1, q[1]], [p[0], y0, p[1]]], shade, { rust: 0.3, seed }); };
  const inner = (p, t = 0.12) => { const [mx, mz] = [95.3, -66.8]; return [mix(p[0], mx, t * 0.35), mix(p[1], mz, t)]; }, [A, B, F, G] = [a, b, far, near].map((p) => inner(p));
  wall(A, B, top[0] - 0.08, top[1] - 0.08, 0xa3aaa8, 71);
  wall(B, F, top[1] - 0.08, top[2] - 0.08, 0x9aa09e, 72);
  wall(G, A, top[3] - 0.08, top[0] - 0.08, 0x8f8a83, 73);
  wall(G, [mix(G[0], F[0], 0.45), mix(G[1], F[1], 0.45)], top[3] - 0.08, mix(top[3], top[2], 0.45) - 0.08, 0xa3aaa8, 74);
  corrugated([[near[0], top[3], near[1]], [far[0], top[2], far[1]], [b[0], top[1], b[1]], [a[0], top[0], a[1]]], 0x8d938f, { rust: 0.35, seed: 75 });
  for (const t of [0.46, 0.72, 0.99]) { const [x, z] = [mix(G[0], F[0], t), mix(G[1], F[1], t)]; beam("timber", [x, ground(x, z) - 0.15, z], [x, mix(top[3], top[2], t) - 0.05, z], 0.11, 0x8a7763, false, 0.11); }
}

/** Flat stones set in the grass, from the garden side of the house down to the road. */
function steps() {
  const line = [[74.0, -62.6], [73.1, -60.4], [71.9, -57.4], [70.3, -54.6], [68.6, -51.6]];
  for (let i = 1, k = 0; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], count = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.52), yaw = -Math.atan2(q[1] - p[1], q[0] - p[0]);
    for (let j = 0; j < count; j++, k++) { const t = (j + 0.5) / count, x = mix(p[0], q[0], t) + 0.12 * (noise(k * 3.3) - 0.5), z = mix(p[1], q[1], t) + 0.12 * (noise(k * 5.1) - 0.5); box("rock", x, ground(x, z) + 0.01, z, 0.36 + 0.08 * noise(k), 0.08, 0.46 + 0.12 * noise(k * 1.7), yaw + 0.3 * (noise(k * 2.1) - 0.5), wood(0xbdb6a6, k)); }
  }
}

/** Dry-stone wall of the bank along the lane: rough blocks without mortar, long dry grass hanging over them, a letter box like a little house on top. */
function laneWall() {
  const e = curvedEdge(LANE_WALL.map(([x, z, , foot]) => [x, z, foot]), -1), tops = LANE_WALL.map((p) => p[2]), feet = LANE_WALL.map((p) => p[3]);
  const top = (u) => e.value(tops, u);
  ripRap(e, (u) => e.value(feet, u) - 0.15, top, { shade: 0xe6dcc0, ochre: 0.65, seed: 17020, largest: 0.135, batter: 0.07, least: 0.035 });
  const STRAW = 0xb9a468, GREEN = 0x7d8a45;
  for (let k = 0, u = 0.1; u < e.len - 0.3; u += 0.2, k++) {
    const n = noise(k * 1.7), [x, , z] = e.at(u, 0, -0.16 - 0.4 * noise(k * 4.3));
    if (n < 0.9) plantFlower("blades", x, Math.max(ground(x, z), top(u) - 0.05) - 0.05, z, { size: 0.4 + 0.4 * n, yaw: k * 2.3, seed: k + 300, tints: [noise(k * 3.1) < 0.65 ? STRAW : GREEN] });
    if (noise(k * 5.9) > 0.78) { const [fx, , fz] = e.at(u, 0, 0.3); plantFlower("blades", fx, ground(fx, fz) - 0.04, fz, { size: 0.2 + 0.2 * n, yaw: k, seed: k + 400, tints: [GREEN] }); }
  }
  // The box stands on the last blocks before the parking (jFlrzw).
  const f = segment(e.at(e.len - 2.05, 0, -0.12).filter((_, i) => i !== 1), e.at(e.len - 1.55, 0, -0.12).filter((_, i) => i !== 1), -1), low = top(e.len - 1.8) + 0.03, wood = color(0xc07038).multiplyScalar(1.6);
  fixtureBox(f, "timber", 0.25, low + 0.19, 0, 0.5, 0.36, 0.34, wood);
  letterBox(f, 0.25, low + 0.19, 0.12, { wide: 0.26, high: 0.28, deep: 0.06, shade: 0xd9d6cb });
  const { batches } = getBuildingContext(), roof = color(0x5c5048), gable = wood, uv = [[0, 0], [0.5, 0], [0.5, 0.36], [0, 0.36]];
  for (const s of [-1, 1]) {
    const slope = [f.at(0.25 + s * 0.34, low + 0.34, 0.26), f.at(0.25 + s * 0.34, low + 0.34, -0.26), f.at(0.25, low + 0.53, -0.26), f.at(0.25, low + 0.53, 0.26)];
    batches.timber.quad(...(s < 0 ? slope.reverse() : slope), roof, uv);
    const face = [f.at(0, low + 0.37, s * 0.17), f.at(0.5, low + 0.37, s * 0.17), f.at(0.25, low + 0.51, s * 0.17)];
    batches.timber.tri(...(s < 0 ? face.reverse() : face), gable, [[0, 0], [0.5, 0], [0.25, 0.14]]);
  }
}

export function addLarchChalet() {
  steps();
  walls();
  balcony();
  roofs();
  sheds();
  laneWall();
  addDriveRockery();
}
