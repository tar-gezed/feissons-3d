// Chalet 120, beside the car park of the church: white ground storey, dark boards above, a loggia and its carved rail over the entrance,
// garage of schist under the north side, terrace and balcony on posts towards the valley. Places: src/world/loggiaChalet.js.
// The gable of the valley is on no photograph: its openings follow the balcony, seen from its two ends.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FLAGSTONES, loggiaChaletAt as plan, PORCH, TERRACE } from "../../world/loggiaChalet.js";
import { getBuildingContext } from "../context.js";
import { closedShutters } from "../facades/helpers.js";
import { roofing } from "../houseKit.js";
import { casement, door, leaf } from "../joinery.js";
import { battens, carvedGuard, plankDoor, planSides, sawn } from "../planSides.js";
import { beam, box, object } from "../primitives.js";
import { roofWindow } from "../roofFittings.js";
import { crazyPaving } from "../stonework.js";

/** Walls: W and E the gables, IN the wall behind the porch, N and S the long sides, BLOCK the side of the room beside the porch. */
const W = 0.35, IN = 10.65, E = 12, N = 1.55, BLOCK = 6.72, S = 12.85, RIDGE = 7.63, ROOF = { w: -0.57, e: 12.75, n: 0.28, s: 15.08 };
const BASE = 62.55, SILL = 65.38, LOGGIA = 65.8, YAW = Math.atan2(0.51354, 0.85806);
const WHITE = 0xd8d2c4, STONE = 0xb7ab96, BOARDS = 0xb27650, HONEY = 0xdd9c60, FRAME = 0x7a4a30, TIMBER = 0x9b6242, POST = 0xd48c5c, CARVED_WOOD = 0xc98357, RED = 0x96543f, SHEET = 0x98a29e;
const { south, north, east, west } = planSides(plan, { across: [W, E], along: [N, S] });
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

/** South side on its terrace, and the gable of the valley on its balcony. */
function valleySides() {
  const f = south(S), ways = [hole(9.55, 10.95, TERRACE + 0.04, 65.2), hole(4.7, 6.1, TERRACE + 0.04, 65.2)], rooms = [hole(7.35, 8.35, 64.0, 65.2), hole(1.6, 2.6, 64.0, 65.2)], low = (u) => foot(u, S + 0.15), top = () => under(S);
  f.panel("stone", W, 7.6, low, BASE, STONE);
  f.panel("plaster", 7.6, E, low, BASE, WHITE);
  f.panel("plaster", W, E, BASE, SILL, WHITE, [...ways, ...rooms]);
  f.panel("plaster", 11.58, E, SILL, top, WHITE);
  cladding(f, W, 11.58, SILL, top);
  for (const h of [...ways, ...rooms]) { glaze(f, h, 2); pairs(f, h); }
  const g = west(W), below = (v) => Math.min(foot(W - 0.15, v), foot(W, v) - 0.1), doors = [hole(3.6, 5.0, TERRACE + 0.04, 65.2), hole(8.9, 10.3, TERRACE + 0.04, 65.2)], loft = [hole(6.98, 8.28, 66.7, 68.0)];
  g.panel("stone", N, S, below, BASE, STONE);
  g.panel("plaster", N, S, BASE, SILL, WHITE, doors);
  for (const [a, b] of [[N, 2.82], [11.58, S]]) g.panel("plaster", a, b, SILL, under, WHITE);
  cladding(g, 2.82, 11.58, SILL, under, loft, [RIDGE]);
  for (const h of [...doors, ...loft]) { glaze(g, h, 2); pairs(g, h); }
}

/** Boards sawn to a spindle between two neighbours, a small heart under it. */
const CARVED = [[0.5, -0.5], [0.5, -0.37], [0.4, -0.31], [0.38, -0.27], [0.5, -0.215], [0.5, -0.18], [0.41, -0.12], [0.27, 0], [0.24, 0.05], [0.33, 0.14], [0.46, 0.2], [0.37, 0.26], [0.46, 0.33], [0.5, 0.39], [0.5, 0.5]];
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

function terrace(board) {
  const out = -0.85, near = 14.3, far = 15.35, jog = 7.8, end = 12.2, y = TERRACE, start = 1.65, lay = (a, b, k) => beam("timber", at(...a, y - 0.02), at(...b, y - 0.02), 0.137, color(0x9c7a62).multiplyScalar(0.84 + 0.05 * ((k * 5) % 6)), false, 0.04);
  for (let k = 0; k < 8; k++) lay([mix(out, W, (k + 0.5) / 8.4), start], [mix(out, W, (k + 0.5) / 8.4), S], k);
  for (let k = 0; k < 17; k++) { const v = S + 0.075 + k * 0.143; if (v < far) lay([out, v], [v < near ? end : jog, v], k); }
  const bearer = (a, b, h = 0.2, w = 0.14) => beam("timber", at(...a, y - 0.05 - h / 2), at(...b, y - 0.05 - h / 2), w, TIMBER, false, h);
  for (let v = start + 0.1; v < S; v += 1.12) bearer([W, v], [out + 0.05, v], 0.14, 0.1);
  for (let u = out + 0.6; u < end; u += 1.12) bearer([u, S], [u, (u < jog ? far : near) - 0.08], 0.14, 0.1);
  const line = [[W, start], [out, start], [out, far], [jog, far], [jog, near], [end, near], [end, S]];
  for (let i = 1; i < line.length; i++) bearer(line[i - 1], line[i], 0.22);
  // Posts: under the deck, struts from the wall under the balcony, and up to the purlin that carries the eave.
  const stand = (u, v, high, shade) => { const low = ground(...plan(u, v)), [x, z] = plan(u, v); if (high - low < 0.35) return; box("aged", x, low + 0.02, z, 0.32, 0.26, 0.32, YAW, 0xa3a096); box("timber", x, (low + 0.14 + high) / 2, z, 0.17, high - low - 0.14, 0.17, YAW, shade); };
  for (const [u, v] of [[out + 0.05, far - 0.05], [2, far - 0.05], [4.9, far - 0.05], [jog - 0.05, far - 0.05], [end - 0.08, near - 0.02]]) stand(u, v, y - 0.27, POST);
  for (const v of [1.75, 5.2, 8.7, 12.2]) beam("timber", at(W, v, 61.75), at(out + 0.1, v, y - 0.26), 0.13, TIMBER);
  const purlin = slope(13.95) - 0.31;
  beam("timber", at(ROOF.w + 0.15, 13.95, purlin), at(ROOF.e - 0.15, 13.95, purlin), 0.2, HONEY, false, 0.24);
  for (const u of [11.95, 7.75, 3.65, -0.35]) {
    const [x, z] = plan(u, 13.95);
    box("timber", x, (y + purlin - 0.12) / 2, z, 0.2, purlin - 0.12 - y, 0.2, YAW, POST);
    for (const s of [-1, 1]) if (u + s * 0.75 > ROOF.w && u + s * 0.75 < ROOF.e) beam("timber", at(u + s * 0.08, 13.95, purlin - 0.8), at(u + s * 0.72, 13.95, purlin - 0.1), 0.12, HONEY);
  }
  carvedGuard(plan, line, y - 0.18, y + 0.98, board, { width: 0.216, pitch: 0.22, wood: RED, bays: 2.1, seed: 4, rail: handRail(y + 1.02, 0x9c5a45, 0.15) });
}

function roof() {
  const { batches } = getBuildingContext(), v = (x, z) => 0.51354 * (x - 204.4) + 0.85806 * (z - 59.2), u = (x, z) => 0.85806 * (x - 204.4) - 0.51354 * (z - 59.2);
  const ring = (v0, v1) => [[ROOF.w, v0], [ROOF.e, v0], [ROOF.e, v1], [ROOF.w, v1]].map((p) => plan(...p)), on = (x, z) => slope(v(x, z));
  roofing([[ring(ROOF.n, RIDGE), on, "zinc", SHEET], [ring(RIDGE, ROOF.s), on, "zinc", SHEET]], ([x, , z]) => [u(x, z), v(x, z)], { fascia: 0x9ba39f, timber: TIMBER });
  for (const s of [-1, 1]) beam("paint", at(ROOF.w, RIDGE + s * 0.11, slope(RIDGE) - 0.025), at(ROOF.e, RIDGE + s * 0.11, slope(RIDGE) - 0.025), 0.24, 0x78827f, false, 0.025);
  // Barge boards, their lower edge in festoons.
  for (const [edge, side] of [[ROOF.w + 0.035, -1], [ROOF.e - 0.035, 1]]) for (const [a, b] of [[ROOF.n + 0.05, RIDGE], [RIDGE, ROOF.s - 0.05]]) {
    const n = Math.round((b - a) / 0.2) * 4, low = (k) => 0.2 + 0.055 * Math.sin(((k % 4) * Math.PI) / 4), p = (k, drop) => at(edge, mix(a, b, k / n), slope(mix(a, b, k / n)) - drop), shade = color(0x6f4632);
    for (let k = 0; k < n; k++) {
      const q = [p(k, low(k)), p(k + 1, low(k + 1)), p(k + 1, 0.075), p(k, 0.075)], uv = [[k / n, 0], [(k + 1) / n, 0], [(k + 1) / n, 0.09], [k / n, 0.09]].map(([s, t]) => [s * (b - a) * 0.4, t]);
      if (side > 0) { q.reverse(); uv.reverse(); }
      batches.timber.quad(...q, shade, uv);
      batches.timber.quad(...q.slice().reverse(), shade, uv.slice().reverse());
    }
  }
  // Ends of the purlins under the gable, downpipe of the north eave.
  for (const v of [2.1, 4.75, 7.63, 10.2, 12.72]) beam("timber", at(v < BLOCK ? IN : E, v, slope(v) - 0.22), at(ROOF.e - 0.14, v, slope(v) - 0.22), 0.2, 0x7a4d36);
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
  const board = sawn(CARVED);
  crazyPaving(FLAGSTONES.map(([u, v]) => plan(u, v)), PORCH + 0.012, { size: 0.62, joint: 0.022, tones: [0xa1957f, 0xada08a, 0x928875, 0xb5a994, 0x9b907d], mortar: 0x7d7566, seed: 12 });
  roadGable(board);
  northSide();
  valleySides();
  loggia(board);
  terrace(board);
  roof();
}
