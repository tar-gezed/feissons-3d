// Chalet 120, beside the car park of the church: white ground storey, dark boards above, a loggia and its carved rail over the entrance,
// garage of schist under the north side; on the valley, gable of honey boards over a base of schist, second loggia behind a raking beam, long balcony of
// sawn boards on braced posts. Places: src/world/loggiaChalet.js. Gable of the valley from five photographs of December 2026 solved together
// (1 to 3 pixels of residual); the south side, behind its terrace, follows the floors.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FLAGSTONES, loggiaChaletAt as plan, PORCH, TERRACE } from "../../world/loggiaChalet.js";
import { getBuildingContext } from "../context.js";
import { leaves, lined, pierced, sawnShape, scallops, swanEnd, teeth } from "../chaletJoinery.js";
import { closedShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { casement, door, leaf } from "../joinery.js";
import { battens, carvedGuard, plankDoor, planSides, sawn } from "../planSides.js";
import { beam, box, fixtureBox, object, plank, sawnBoard } from "../primitives.js";
import { roofWindow } from "../roofFittings.js";
import { crazyPaving } from "../stonework.js";
import { boarded, wood } from "./bendFarm.js";

/** Walls: W and E the gables, IN the wall behind the porch, N and S the long sides, BLOCK the side of the room beside the porch. */
const W = 0.35, IN = 10.65, E = 12, N = 1.55, BLOCK = 6.72, S = 12.85, RIDGE = 7.63, ROOF = { w: -0.57, e: 12.75, n: 0.28, s: 15.08 };
/** Valley: south walls, wall set back beyond the boards of the gable, under and behind the second loggia. */
const SV = 12.85, BACK = 1.62;
const BASE = 62.55, SILL = 65.38, LOGGIA = 65.8, YAW = Math.atan2(0.51354, 0.85806);
const WHITE = 0xd8d2c4, STONE = 0xb7ab96, SCHIST = 0xa3a082, BOARDS = 0xb27650, HONEY = 0xdd9c60, FRAME = 0x7a4a30, TIMBER = 0x9b6242, CARVED_WOOD = 0xc98357, SHEET = 0x98a29e;
const GOLD = color(0xc68a1c).multiplyScalar(1.18), LARCH = color(0xbc8228).multiplyScalar(1.15), LEAF = color(0xbe8226).multiplyScalar(1.15), PALE = color(0xb08c48).multiplyScalar(1.2), WARM = color(0xb06a18).multiplyScalar(1.4), BACKING = 0x2e1c14;
const { south, north, east } = planSides(plan, { across: [W, E], along: [N, S] }), kit = houseKit(plan);
const slope = (v) => 69.66 - (v < RIDGE ? 0.457 * (RIDGE - v) : 0.461 * (v - RIDGE)), under = (v) => slope(v) - 0.07;
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const hole = (a, b, y0, y1, more) => ({ a: Math.min(a, b), b: Math.max(a, b), y0, y1, depth: 0.12, reveal: FRAME, ...more });
const foot = (u, v) => ground(...plan(u, v)) - 0.3;

function glaze(f, h, columns = 1) {
  const [u0, u1] = [f.map(h.a), f.map(h.b)].sort((p, q) => p - q);
  casement(f.e, { ...h, u0, u1 }, { columns, rows: 1, shade: FRAME, pane: 0x39434a });
}
/** Shutter folded back beside the opening `h`, on the side of its larger (1) or smaller (-1) place; as wide as the part it closes. */
function folded(f, h, side, wide = h.b - h.a) {
  const near = side > 0 ? h.b + 0.03 : h.a - 0.03, [a, b] = [f.map(near), f.map(near + side * (wide - 0.02))].sort((p, q) => p - q);
  leaf(f.e, a, b, h.y0, h.y1, HONEY, { hinge: Math.abs(f.map(near) - a) < 0.01 ? -1 : 1 });
}
const pairs = (f, h) => { for (const s of [-1, 1]) folded(f, h, s, (h.b - h.a) / 2); };
const shut = (f, a, b, y0, y1, leaves = 1) => closedShutters(f.e, f.map((a + b) / 2), (y0 + y1) / 2, b - a, y1 - y0, HONEY, { leaves });
const lintel = (f, a, b, y0, y1) => f.put("timber", (a + b) / 2, (y0 + y1) / 2, 0.035, b - a, y1 - y0, 0.07, TIMBER);
/** Boards 30 cm apart under wide cover boards. */
const cladding = (f, a, b, low, high, holes = [], cuts = [], tone = 1) => { f.panel("timber", a, b, low, high, color(BOARDS).multiplyScalar(0.8 * tone), holes, cuts); battens(f, a + 0.05, b - 0.05, low, high, color(BOARDS).multiplyScalar(tone), 0.3, holes, 0.19); };

/** Gable of the road: the room in front, then the porch and the loggia over it. */
function roadGable(board) {
  const f = east(E), low = (v) => foot(E + 0.15, v), edge = 11.58;
  f.panel("plaster", BLOCK, edge, low, SILL, WHITE);
  f.panel("plaster", edge, S, low, under, WHITE);
  cladding(f, BLOCK, edge, SILL, under, [], [RIDGE]);
  shut(f, 10.14, 10.84, 64.18, 65.36);
  shut(f, 7.82, 8.36, 64.46, 65.24);
  lintel(f, 9.94, 11.08, 65.36, 65.52);
  lintel(f, 7.6, 8.58, 65.36, 65.52);
  shut(f, 10.14, 10.63, 66.98, 67.66);
  lintel(f, 9.92, 10.82, 67.67, 67.84);
  // Loft door: its shutter, and the carved boards across its lower half.
  shut(f, 7.95, 8.55, 66.98, 68.08);
  f.put("paint", 8.25, 66.52, 0.02, 0.66, 0.92, 0.03, 0x2c1d15);
  for (let k = 0; k < 3; k++) { const [x, y, z] = f.point(8.05 + k * 0.2, 66.52, 0.05); object(board, "timber", x, y, z, 0.196, 0.88, 0.028, f.e.yaw, CARVED_WOOD); }
  for (const y of [66.07, 66.97]) f.put("timber", 8.25, y, 0.06, 0.72, 0.07, 0.09, TIMBER);
  lintel(f, 7.68, 8.78, 68.09, 68.26);
  const g = north(BLOCK);
  g.panel("plaster", IN, E, (u) => foot(u, BLOCK - 0.1), SILL, WHITE);
  cladding(g, IN, E, SILL, () => under(BLOCK));
  // Wall behind the porch.
  const r = east(IN), way = hole(5.1, 6.05, PORCH, 65.22, { solid: true }), pane = hole(3.52, 4.31, 64.02, 65.3);
  r.panel("plaster", N, BLOCK, PORCH - 0.4, LOGGIA - 0.1, WHITE, [way, pane]);
  r.panel("plaster", N, 2.83, LOGGIA - 0.1, under, WHITE);
  cladding(r, 2.83, BLOCK, LOGGIA - 0.1, under, [], [], 0.62);
  const inner = { ...r.e, at: (u, y, d) => r.e.at(u, y, d - 0.12) }, [d0, d1] = [r.map(way.a), r.map(way.b)].sort((p, q) => p - q);
  door(inner, d0, d1, way.y0, way.y1, { panels: true, shade: 0x8a5738 });
  r.put("aged", 5.57, PORCH + 0.02, 0.2, 1.2, 0.05, 0.4, 0x9f9b90);
  glaze(r, pane);
  folded(r, pane, -1);
  letterBox(r);
}

/** Letter box in the shape of a chalet and wall lantern. */
function letterBox(f) {
  const v = 2.35, y = 64.5;
  f.put("timber", v, y, 0.13, 0.4, 0.32, 0.22, HONEY);
  f.put("paint", v, y + 0.03, 0.243, 0.26, 0.05, 0.012, 0x4c3527);
  for (const s of [-1, 1]) beam("timber", f.point(v + s * 0.29, y + 0.16, 0.14), f.point(v, y + 0.3, 0.14), 0.32, 0x5f3d2a, false, 0.03);
  f.put("paint", v, 65.95, 0.05, 0.05, 0.34, 0.05, 0x23262a);
  beam("paint", f.point(v, 66.0, 0.05), f.point(v, 65.96, 0.24), 0.02, 0x23262a, true);
  f.put("paint", v, 65.9, 0.24, 0.2, 0.035, 0.2, 0x23262a);
  f.put("glass", v, 65.76, 0.24, 0.13, 0.24, 0.13, 0x8f8a78);
  f.put("paint", v, 65.63, 0.24, 0.15, 0.03, 0.15, 0x23262a);
}

/** Long north side: garage in the schist, render, then boards round the windows. */
function northSide() {
  const f = north(N), low = (u) => Math.min(foot(u, N - 0.15), foot(u, N) - 0.1), garage = hole(1.85, 4.3, 60.1, 62.35, { solid: true, reveal: STONE });
  const single = hole(8.8, 9.36, 64.4, 65.21), wide = hole(6.72, 7.42, 64.02, 65.19), twin = hole(3.5, 4.2, 64.02, 65.19), top = () => under(N);
  f.panel("stone", W, 9.7, low, BASE, STONE, [garage]);
  f.panel("plaster", 9.7, IN, low, BASE, WHITE);
  f.panel("plaster", W, 1.85, BASE, top, WHITE);
  f.panel("plaster", 1.85, 7.55, BASE, 63.95, WHITE);
  f.panel("plaster", 7.55, 9.55, BASE, 65.25, WHITE, [single]);
  f.panel("plaster", 9.55, IN, BASE, top, WHITE);
  cladding(f, 1.85, 7.55, 63.95, top, [wide, twin]);
  cladding(f, 7.55, 9.55, 65.25, top);
  for (const h of [single, wide, twin]) glaze(f, h);
  folded(f, single, -1);
  folded(f, wide, -1);
  for (const s of [-1, 1]) folded(f, twin, s);
  plankDoor(f, garage, 0x8d4a38, 14);
  lintel(f, 1.62, 4.55, 62.35, BASE + 0.05);
  shut(f, 5.5, 6.15, 61.35, 62.2);
  lintel(f, 5.35, 6.3, 62.21, 62.38);
}

/** South side on its terrace. */
function southSide() {
  const ways = [hole(9.55, 10.95, TERRACE + 0.04, 65.1), hole(4.7, 6.1, TERRACE + 0.04, 65.1)], rooms = [hole(7.35, 8.35, 64.0, 65.1), hole(2.3, 3.3, 64.0, 65.1)], low = (u) => foot(u, S + 0.15), top = () => under(SV);
  const f = south(SV);
  f.panel("stone", W, 7.6, low, BASE, SCHIST);
  f.panel("plaster", 7.6, E, low, BASE, WHITE);
  f.panel("plaster", W, BACK, BASE, TERRACE - 0.06, WHITE);
  f.panel("plaster", BACK, E, BASE, SILL, WHITE, [...ways, ...rooms]);
  for (const [a, z] of [[BACK, 2.1], [11.58, E]]) f.panel("plaster", a, z, SILL, top, WHITE);
  cladding(f, 2.1, 11.58, SILL, top);
  for (const h of [...ways, ...rooms]) { glaze(f, h, 2); pairs(f, h); }
}

/** Gable of the valley: base of schist, white corner, boards with waney edges; beyond them the wall is set back behind the loggia and the raking beam. */
function valleyGable(cut) {
  const v = (t) => t - N, shift = ([a, b, y0, y1]) => [v(a), v(b), y0, y1], roofAt = (_u, t) => under(t), high = (t) => roofAt(W, t + N) - 0.02, L = [8.47, 11.5], sill = 65.62;
  const doors = [[2.9, 4.34, TERRACE + 0.03, 65.02], [5.5, 6.86, TERRACE + 0.03, 65.02]], cellar = [6.33, 7.06, 61.22, 62.44], loft = [6.52, 7.12, 66.82, 67.92];
  const e = kit.wall([W, N], [W, L[0]], -1, roofAt, pierced([...doors, loft].map(shift), [v(2.52), 99], (t) => (
    t < v(2.52) ? [[99, "plaster", WHITE]] : [[65.1, "plaster", WHITE], [99, "paint", BACKING]]
  )), { ridge: RIDGE, foot: BASE });
  // Base of schist, up to the joists of the balcony.
  const base = kit.wall([W - 0.03, N - 0.03], [W - 0.03, SV], -1, () => TERRACE - 0.06, pierced([shift(cellar)], [99], () => [[99, "stone", SCHIST]]), { foot: (u, t) => Math.min(foot(W - 0.15, t), foot(W, t) - 0.1) });
  lined(base, shift(cellar), LEAF, {});
  leaves(base, v(cellar[0]), v(cellar[1]), cellar[2], cellar[3], LEAF, { sides: [1], brace: 2, wide: 0.69 });
  for (const [a, b, y0, y1, count] of [[3.75, 4.53, 61.2, 62.42, 1], [9.6, 11.33, 60.98, 62.16, 2]]) {
    closedShutters(base, v((a + b) / 2), (y0 + y1) / 2, b - a, y1 - y0, LEAF, { leaves: count });
    for (const y of [y0 + 0.16, y1 - 0.16]) for (const u of count > 1 ? [a + 0.24, b - 0.24] : [b - 0.24]) fixtureBox(base, "iron", v(u), y, 0.084, 0.42, 0.04, 0.012, 0x6c6f70);
  }
  boarded(e, v(2.52), v(L[0]), () => 65.08, high, GOLD, { width: 0.235, spread: 0.3, seed: 5810 }, [loft].map(shift));
  const beamOver = (edge, a, b, y0, y1, shade, out = 0.11) => fixtureBox(edge, "timber", (a + b) / 2, (y0 + y1) / 2, out, b - a, y1 - y0, 0.12, shade), lintel = (a, b, y0, y1, shade) => beamOver(e, v(a), v(b), y0, y1, shade);
  for (const d of doors) {
    lined(e, shift(d), LEAF, { door: true, out: 0.05, lights: 2 });
    leaves(e, v(d[0]), v(d[1]), d[2] + 0.05, d[3], LEAF, { brace: 2, wide: 0.6 });
  }
  lintel(2.1, 4.95, 65.08, 65.24, LARCH);
  lintel(5.12, 7.5, 65.08, 65.28, LARCH);
  // Hatch of the attic, and its door behind a carved panel.
  closedShutters(e, v(4.99), 66.93, 0.62, 0.74, color(0xb06a28).multiplyScalar(1.3), { leaves: 1, off: 0.07 });
  lintel(4.43, 5.5, 67.35, 67.54, LARCH);
  lined(e, shift(loft), LARCH, { out: 0.115 });
  lintel(6.4, 7.34, 67.94, 68.15, LARCH);
  for (let k = 0; k < 3; k++) { const [x, , z] = e.at(v(6.66 + k * 0.2), 0, 0.16); object(cut.board, "timber", x, 66.31, z, 0.196, 0.98, 0.028, e.yaw, wood(LARCH, k)); }
  for (const y of [65.92, 66.7]) fixtureBox(e, "timber", v(6.86), y, 0.125, 0.62, 0.07, 0.05, LARCH);

  // Wall set back: render, its door, boards behind the loggia; the return of the gable closes it on the north.
  const t = (x) => x - L[0], way = [0.2, 1.16, sill + 0.03, 67.72], door = [t(9.71), t(11.48), TERRACE + 0.03, 65.08];
  const back = kit.wall([BACK, L[0]], [BACK, SV], -1, roofAt, pierced([door, way], [t(11.58), 99], (x) => (x < t(11.58) ? [[65.34, "plaster", WHITE], [99, "timber", WARM]] : [[99, "plaster", WHITE]])), { foot: BASE });
  lined(back, door, LEAF, { door: true, out: 0.05, lights: 2 });
  leaves(back, door[0], door[1], door[2] + 0.05, door[3], LEAF, { brace: 2, wide: 0.58 });
  beamOver(back, t(9.5), t(11.7), 65.14, 65.34, PALE, 0.13);
  lined(back, way, LARCH, { door: true, deep: 0.16 });
  kit.wall([W, L[0]], [BACK, L[0]], -1, roofAt, all([65.1, "plaster", WHITE], [99, "timber", WARM]), { foot: BASE });
  // Floor of the loggia on its joists, open below.
  for (let k = 0; k < 6; k++) { const u = mix(W - 0.02, BACK, (k + 0.5) / 6); plank("timber", at(u, L[0], sill - 0.02), at(u, L[1], sill - 0.02), (BACK - W + 0.02) / 6 - 0.006, 0.04, wood(WARM, k)); }
  for (const x of [9.1, 9.86, 10.63]) plank("timber", at(W, x, sill - 0.13), at(BACK, x, sill - 0.13), 0.1, 0.17, wood(WARM, x));
  plank("timber", at(W - 0.05, L[0], sill - 0.2), at(W - 0.05, L[1], sill - 0.2), 0.12, 0.17, LARCH);
  scallops(cut.teeth, at(W - 0.13, L[0], sill), at(W - 0.13, L[1], sill), 0.12, LARCH);
  carvedGuard(plan, [[W + 0.06, L[0] + 0.02], [W + 0.06, L[1] - 0.02], [BACK, L[1] - 0.02]], sill + 0.06, sill + 1.04, cut.board, { width: 0.183, pitch: 0.187, wood: 0xca9a34, bays: 9, rail: handRail(sill + 1.07, LARCH) });
  for (const t of [8.53, 9.4, 10.33, 11.2]) bracket(cut, W - 0.03, t, sill + 0.02, sill + 1.04);
  // Raking beam before the wall, the two posts that hold it with a purlin, the tie at its foot.
  const beamAt = 0.22, rake = (t) => slope(t) - 1.17;
  beam("timber", at(beamAt, L[0] - 0.05, rake(L[0] - 0.05)), at(beamAt, 14.2, rake(14.2)), 0.2, GOLD, false, 0.26);
  for (const t of [11.33, 11.61]) beam("timber", at(beamAt - 0.02, t, 65.08), at(beamAt - 0.02, t, slope(t) - 0.36), 0.1, wood(PALE, t > 11.5 ? 1 : 2), false, 0.16);
  plank("timber", at(BACK, 11.47, sill - 0.13), at(-0.05, 11.47, sill - 0.13), 0.17, 0.2, LARCH);
  plank("timber", at(beamAt, 11.67, 65.52), at(beamAt, 14.16, 65.52), 0.18, 0.22, PALE);
}

/** Boards sawn between two neighbours: a heart, a drop that comes to a point, a star under a small slit. */
const CARVED = [[0.5, -0.5], [0.5, -0.35], [0.38, -0.3], [0.38, -0.28], [0.44, -0.262], [0.5, -0.285], [0.5, -0.215], [0.37, -0.16], [0.24, -0.1], [0.22, -0.05], [0.3, 0.03], [0.41, 0.11], [0.46, 0.18], [0.45, 0.235], [0.33, 0.255], [0.42, 0.28], [0.36, 0.305], [0.45, 0.31], [0.43, 0.35], [0.45, 0.385], [0.5, 0.4], [0.5, 0.5]];
const handRail = (y, shade, wide = 0.13) => (e, before, after) => beam("timber", e.at(before ? 0 : -0.06, y, 0), e.at(e.len + (after ? wide / 2 : 0.05), y, 0), wide, shade, false, 0.055);

function loggia(board) {
  const north0 = 3.22, floor = LOGGIA;
  for (let k = 0; k < 8; k++) beam("timber", at(mix(IN, E, (k + 0.5) / 8), north0, floor - 0.02), at(mix(IN, E, (k + 0.5) / 8), BLOCK, floor - 0.02), (E - IN) / 8 - 0.006, color(BOARDS).multiplyScalar(0.8 + 0.06 * (k % 4)), false, 0.04);
  for (const v of [north0 + 0.1, 4.4, 5.55, BLOCK - 0.12]) beam("timber", at(IN, v, floor - 0.13), at(E - 0.1, v, floor - 0.13), 0.12, TIMBER, false, 0.18);
  beam("timber", at(E - 0.02, 1.7, floor - 0.14), at(E - 0.02, BLOCK, floor - 0.14), 0.16, TIMBER, false, 0.2);
  carvedGuard(plan, [[IN, north0 + 0.06], [E - 0.02, north0 + 0.06], [E - 0.02, BLOCK]].reverse(), floor + 0.05, floor + 0.96, board, { width: 0.236, pitch: 0.24, wood: CARVED_WOOD, bays: 1.75, rail: handRail(floor + 1, 0xa9683f) });
  // Raking beam under the roof, its two posts.
  const rake = (v) => 66.2 + (v - 1.4) * 0.437, tall = (v, y0, y1, wide, shade) => { const [x, z] = plan(E - 0.02, v); box("timber", x, (y0 + y1) / 2, z, wide, y1 - y0, wide, YAW, shade); };
  beam("timber", at(E - 0.02, 1.38, rake(1.38)), at(E - 0.02, BLOCK, rake(BLOCK)), 0.18, 0xb87a50, false, 0.24);
  tall(1.83, PORCH + 0.16, rake(1.83) - 0.11, 0.21, 0x9c5c3e);
  tall(3.28, floor - 0.04, rake(3.28) - 0.11, 0.2, TIMBER);
  const [x, z] = plan(E - 0.02, 1.83);
  box("aged", x, PORCH + 0.06, z, 0.42, 0.26, 0.42, YAW, 0xa9a69c);
}

/** Upright board sawn in waves, square to the guard, from its floor to its hand rail. */
function bracket(cut, u, v, low, high, turn = 0) { const [x, z] = plan(u, v); object(cut.wave, "timber", x, (low + high) / 2, z, 0.17, high - low, 0.055, YAW + turn, LARCH); }

/** Terrace of the south side and balcony of the valley, on one floor carried by braced posts. */
function terrace(cut) {
  const out = -0.88, near = 14.3, far = 15.42, jog = 7.8, end = 12.2, y = TERRACE, start = 1.72, first = -0.56, line = 14.02;
  // Floor: boards across the joists.
  for (let k = 0; k < 8; k++) { const u = mix(out, W, (k + 0.5) / 8); plank("timber", at(u, start, y - 0.02), at(u, SV, y - 0.02), (W - out) / 8 - 0.008, 0.04, color(0x9c7a62).multiplyScalar(0.84 + 0.05 * ((k * 5) % 6))); }
  for (let k = 0; k < 20; k++) { const v = SV + 0.07 + k * 0.144; if (v < far) plank("timber", at(out, v, y - 0.02), at(v < near ? end : jog, v, y - 0.02), 0.136, 0.04, color(0x9c7a62).multiplyScalar(0.84 + 0.05 * ((k * 5) % 6))); }
  for (let k = 0; k < 8; k++) { const u = mix(W, BACK, (k + 0.5) / 8); plank("timber", at(u, 8.47, y - 0.02), at(u, SV, y - 0.02), (BACK - W) / 8 - 0.008, 0.04, color(0x9c7a62).multiplyScalar(0.84 + 0.05 * ((k * 5) % 6))); }
  // Joists, square to the gable, then the three beams that carry them.
  for (let v = start + 0.12, k = 0; v < far; v += 0.565, k++) plank("timber", at(out + 0.06, v, y - 0.12), at(v < SV ? W : v < near ? end - 0.05 : jog - 0.05, v, y - 0.12), 0.09, 0.15, wood(WARM, k));
  for (const u of [first, 3.4, 7.55]) {
    const from = u < W ? start - 0.06 : SV, to = far - 0.1, [x, z] = plan(u, to + 0.1);
    plank("timber", at(u, from, y - 0.3), at(u, to, y - 0.3), 0.18, 0.2, PALE);
    object(cut.swan, "timber", x, y - 0.3, z, 0.24, 0.2, 0.18, YAW - Math.PI / 2, PALE);
  }
  // Posts on their blocks and the pairs of braces.
  const stand = (u, v, high, wide = 0.19, shade = PALE) => { const low = ground(...plan(u, v)), [x, z] = plan(u, v); if (high - low < 0.35) return; box("aged", x, low + 0.02, z, 0.32, 0.2, 0.32, YAW, 0xa3a096); box("timber", x, (low + 0.1 + high) / 2, z, wide, high - low - 0.1, wide, YAW, shade); };
  for (const v of [2.6, 8.42, line]) {
    stand(first, v, y - 0.4, 0.2);
    for (const s of [-1, 1]) plank("timber", at(first, v + 0.08 * s, y - 1.2), at(first, v + 0.98 * s, y - 0.38), 0.11, 0.13, wood(PALE, v + s));
  }
  for (const u of [3.4, 7.55]) stand(u, line, y - 0.4);
  stand(end - 0.1, near - 0.08, y - 0.2);
  // Beam of the eave on its four posts, a tie from the wall to each of them, the purlin above.
  const plate = 65.3, purlin = slope(13.95) - 0.31;
  plank("timber", at(0.02, 13.95, plate), at(12.35, 13.95, plate), 0.18, 0.22, LARCH);
  for (const [u, s] of [[-0.09, 1], [12.46, 0]]) { const [x, z] = plan(u, 13.95); object(cut.swan, "timber", x, plate, z, 0.24, 0.22, 0.18, YAW + s * Math.PI, LARCH); }
  for (const u of [1.45, 4.6, 7.75, 11.95]) {
    const [x, z] = plan(u, 13.95);
    box("timber", x, (y + purlin - 0.12) / 2, z, 0.19, purlin - 0.12 - y, 0.19, YAW, LARCH);
    for (const s of [-1, 1]) if (u + s < 12.2) plank("timber", at(u + s * 0.08, 13.95, plate - 0.95), at(u + s * 0.86, 13.95, plate - 0.1), 0.12, 0.12, wood(LARCH, s));
    if (u > 2) plank("timber", at(u, SV - 0.02, plate + 0.22), at(u, 14.14, plate + 0.22), 0.16, 0.2, LARCH);
  }
  // Guard: rim board, sawn boards, waved brackets.
  const edge = [[W, start], [out, start], [out, far], [jog, far], [jog, near], [end, near], [end, SV]];
  for (let i = 1; i < edge.length; i++) plank("timber", at(...edge[i - 1], y - 0.1), at(...edge[i], y - 0.1), 0.05, 0.14, wood(PALE, i));
  carvedGuard(plan, edge, y + 0.04, y + 0.98, cut.board, { width: 0.187, pitch: 0.192, wood: 0xc49a4c, bays: 9, seed: 4, rail: handRail(y + 1.01, PALE, 0.15) });
  for (let k = 0; k < 11; k++) bracket(cut, out - 0.1, 2.15 + k * 1.314, y - 0.18, y + 0.98);
  for (let k = 0; k < 6; k++) bracket(cut, mix(out + 0.35, jog - 0.12, k / 5), far + 0.1, y - 0.18, y + 0.98, Math.PI / 2);
  for (let k = 0; k < 4; k++) bracket(cut, mix(jog + 0.5, end - 0.15, k / 3), near + 0.1, y - 0.18, y + 0.98, Math.PI / 2);
}

function roof(cut) {
  const L0 = 8.47;
  const { batches } = getBuildingContext(), v = (x, z) => 0.51354 * (x - 204.4) + 0.85806 * (z - 59.2), u = (x, z) => 0.85806 * (x - 204.4) - 0.51354 * (z - 59.2);
  const ring = (v0, v1) => [[ROOF.w, v0], [ROOF.e, v0], [ROOF.e, v1], [ROOF.w, v1]].map((p) => plan(...p)), on = (x, z) => slope(v(x, z));
  roofing([[ring(ROOF.n, RIDGE), on, "zinc", SHEET], [ring(RIDGE, ROOF.s), on, "zinc", SHEET]], ([x, , z]) => [u(x, z), v(x, z)], { fascia: 0x9ba39f, timber: TIMBER });
  for (const s of [-1, 1]) beam("paint", at(ROOF.w, RIDGE + s * 0.11, slope(RIDGE) - 0.025), at(ROOF.e, RIDGE + s * 0.11, slope(RIDGE) - 0.025), 0.24, 0x78827f, false, 0.025);
  // Barge boards, their lower edge in festoons.
  for (const [edge, side] of [[ROOF.w + 0.035, -1], [ROOF.e - 0.035, 1]]) for (const [a, b] of [[ROOF.n + 0.05, RIDGE], [RIDGE, ROOF.s - 0.05]]) {
    const n = Math.round((b - a) / 0.2) * 4, low = (k) => 0.2 + 0.055 * Math.sin(((k % 4) * Math.PI) / 4), p = (k, drop) => at(edge, mix(a, b, k / n), slope(mix(a, b, k / n)) - drop), shade = color(0x6c5040);
    for (let k = 0; k < n; k++) {
      const q = [p(k, low(k)), p(k + 1, low(k + 1)), p(k + 1, 0.075), p(k, 0.075)], uv = [[k / n, 0], [(k + 1) / n, 0], [(k + 1) / n, 0.09], [k / n, 0.09]].map(([s, t]) => [s * (b - a) * 0.4, t]);
      if (side > 0) { q.reverse(); uv.reverse(); }
      batches.timber.quad(...q, shade, uv);
    }
  }
  // Ends of the purlins under the gable, downpipe of the north eave.
  for (const v of [2.1, 4.75, 7.63, 10.2, 12.72]) beam("timber", at(v < BLOCK ? IN : E, v, slope(v) - 0.22), at(ROOF.e - 0.14, v, slope(v) - 0.22), 0.2, 0x7a4d36);
  for (const [k, v] of [1.2, 2.5, 3.78, 5.07, 6.36, RIDGE, 8.93, 10.2, 11.47, 12.72, 13.95].entries()) {
    const y = slope(v) - 0.31, [x, z] = plan(-0.23, v);
    beam("timber", at(v > L0 ? BACK + 0.05 : W + 0.05, v, y), at(-0.12, v, y), 0.17, wood(WARM, k), false, 0.24);
    object(cut.swan, "timber", x, y, z, 0.24, 0.24, 0.17, YAW + Math.PI, wood(LARCH, k));
  }
  const pipe = (a, b) => beam("paint", a, b, 0.045, 0x8b908e, true), wall = N - 0.07;
  pipe(at(9.3, ROOF.n - 0.03, slope(ROOF.n) - 0.16), at(9.55, ROOF.n + 0.2, slope(ROOF.n) - 0.34));
  pipe(at(9.55, ROOF.n + 0.2, slope(ROOF.n) - 0.34), at(10.36, wall, 65.3));
  pipe(at(10.36, wall, 65.3), at(10.36, wall, ground(...plan(10.36, wall)) + 0.02));
  // Round logs that hold the snow, on their brackets.
  for (const [a, b, line] of [[0, 6.0, 1.42], [6.55, 12.3, 1.42], [-0.1, 5.75, 3.95], [6.3, 12.2, 3.95], [0.3, 6.95, 11.2], [8.15, 12.35, 11.2], [0.2, 6.35, 13.85], [6.8, 12.4, 13.85]]) {
    const y = slope(line) + 0.13;
    beam("timber", at(a, line, y), at(b, line, y), 0.062, 0x8d7a68, true);
    for (let k = 0, m = Math.round((b - a) / 1.7); k <= m; k++) { const s = line < RIDGE ? -1 : 1, t = mix(a + 0.2, b - 0.2, k / m); beam("paint", at(t, line + s * 0.09, slope(line + s * 0.09)), at(t, line + s * 0.09, y + 0.05), 0.035, 0x5d6468); beam("paint", at(t, line + s * 0.09, y + 0.06), at(t, line - s * 0.45, slope(line - s * 0.45) + 0.01), 0.03, 0x5d6468, false, 0.012); }
  }
  roofWindow(plan, 5.08, 4.95, (a, b) => slope(b), 0.6, 0.85);
  roofWindow(plan, 7.6, 11.15, (a, b) => slope(b), 0.6, 0.85);
  chimney(2.35, 7.85);
}

/** Rendered stack, broader at its foot, two mouths under a folded hat. */
function chimney(u, v) {
  const [x, z] = plan(u, v), y = slope(v) - 0.3, { batches } = getBuildingContext(), ring = (r, h) => [[-r, -r], [r, -r], [r, r], [-r, r]].map(([a, b]) => at(u + a, v + b, h)), low = ring(0.47, y), high = ring(0.36, 70.3), tone = color(0xc4bfb2);
  for (let k = 0; k < 4; k++) batches.plaster.quad(low[(k + 1) % 4], low[k], high[k], high[(k + 1) % 4], tone);
  box("paint", x, 70.42, z, 0.5, 0.26, 0.5, YAW, 0x2b2927);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [a, b] = plan(u + i * 0.29, v + j * 0.29); box("plaster", a, 70.42, b, 0.14, 0.26, 0.14, YAW, tone); }
  for (const s of [-1, 1]) beam("paint", at(u + s * 0.52, v, 70.54), at(u, v, 70.78), 0.98, 0x4b4a47, false, 0.05);
}

export function addLoggiaChalet() {
  const waves = Array.from({ length: 25 }, (_, k) => [0.5 - 0.17 * (1 - Math.cos((k / 24) * 4 * Math.PI)) - (k % 24 ? 0 : 0.1), -0.5 + k / 24]);
  const cut = { board: sawn(CARVED), wave: sawnBoard(sawnShape([[-0.5, -0.5], ...waves, [-0.5, 0.5]])), teeth: teeth(), swan: swanEnd() };
  crazyPaving(FLAGSTONES.map(([u, v]) => plan(u, v)), PORCH + 0.012, { size: 0.62, joint: 0.022, tones: [0xa1957f, 0xada08a, 0x928875, 0xb5a994, 0x9b907d], mortar: 0x7d7566, seed: 12 });
  roadGable(cut.board);
  northSide();
  southSide();
  valleyGable(cut);
  loggia(cut.board);
  terrace(cut);
  roof(cut);
  for (const piece of Object.values(cut)) piece.dispose();
}
