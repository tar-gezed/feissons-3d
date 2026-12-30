// Carpentry workshop between the main street and house 133 (BD TOPO 8963796), two joined halls: the west one is rendered white under the boards of its gable, with
// the garage door and the trade sign; the taller one is boarded over a wall of pale blocks, with a great door of planks on the yard and dusty panes to the street.
// Roofs from the IGN LiDAR and the orthophotograph, fronts rectified from the panoramas 2r1Q8l, 3EONzD, -RAmQU, wyP0ru, eo8QBM and ZxNbo3 of October 2024; back and
// east side by logic. The lorries, the trailer, the scaffolding and the stacks of timber are left out.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { WORKSHOP_YARD, workshopAt } from "../../world/carpentryWorkshop.js";
import { worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { planSides, plankDoor } from "../planSides.js";
import { beam, box, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { signBoard } from "../signBoards.js";
import { steelSheets } from "../steelSheets.js";
import { sash } from "./crossedFarm.js";

/** Walls, roof edges and ridge of the white hall; the same of the tall one. */
const LOW = { w: -12.35, n: -11, s: 0.75, ridge: -4.24, roof: { w: -13.6, n: -11.95, s: 2.25 } }, TALL = { w: 4, e: 17, n: -11.1, s: 6.3, ridge: 10.49, roof: { w: 3.1, e: 17.9, n: -12, s: 8.1 } };
const low = (u) => 52.61 - 0.297 * Math.abs(u - LOW.ridge), tall = (u) => 54.96 - 0.356 * Math.abs(u - TALL.ridge);
const WHITE = 0xf0ece2, BLOCKS = 0xc6c5bb, BOARDS = color(0x8c4c2a).multiplyScalar(1.45), STREET = color(0xb8743c).multiplyScalar(1.5), YARD_SIDE = color(0x96562c).multiplyScalar(1.45), DOOR = color(0x9c6236).multiplyScalar(1.4), LARCH = color(0xa8622e).multiplyScalar(1.45), SOFFIT = color(0xba7c48).multiplyScalar(1.45), BEAM = color(0xb8733c).multiplyScalar(1.45), WAVES = 0xb9b1a0;
const PALE = 0x707b76, PALE_CAP = 0x848f8a, DARK = 0x4e5456, DARK_CAP = 0x626a6d, STEEL = 0x5a6262, ZINC = 0x858c8a, DUSTY = 0x7d7a5c;
const at = (u, v, y) => { const [x, z] = workshopAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...workshopAt(u, v)), foot = (u, v) => soil(u, v) - 0.3;
const f = planSides(workshopAt, { across: [-13, 18], along: [-12, 8] });
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.2, ...more }), solid = { solid: true };

/** Boards as far as the roof on their dark backing. */
function clad(s, a, b, from, high, shade, holes = [], cuts = []) {
  s.panel("paint", a, b, from, high, 0x24160f, holes, cuts);
  lappedBoards(s, a, b, from - 0.03, (t) => (typeof high === "function" ? high(t) : high) - 0.03, shade, { pitch: 0.145, holes, batch: "timber" });
}

/** Panes of dusty plastic between upright bars, sill of sheet metal under them. */
function panes(s, h, columns, tint, frame = LARCH) {
  const w = (h.b - h.a) / columns, tallness = h.y1 - h.y0, m = (h.a + h.b) / 2, y = (h.y0 + h.y1) / 2;
  for (let k = 0; k < columns; k++) s.put("paint", h.a + w * (k + 0.5), y, -0.1, w - 0.06, tallness - 0.08, 0.012, color(tint).multiplyScalar(0.92 + 0.16 * noise(k * 5.3 + h.a)));
  for (let k = 0; k <= columns; k++) s.put("timber", h.a + mix(0.035, h.b - h.a - 0.035, k / columns), y, -0.05, 0.07, tallness, 0.12, worn(frame, k + h.a));
  for (const level of [h.y0 + 0.03, h.y1 - 0.03]) s.put("timber", m, level, -0.05, h.b - h.a, 0.06, 0.12, worn(frame, level));
  s.put("paint", m, h.y0 - 0.02, 0.06, h.b - h.a + 0.12, 0.025, 0.16, 0x5c6060);
}

function whiteHall() {
  const south = f.south(LOW.s), west = f.west(LOW.w), north = f.north(LOW.n), under = (u) => low(u) - 0.12, split = 49.85;
  const gate = opening(-6.37, -1.6, WORKSHOP_YARD + 0.03, 51, { ...solid, depth: 0.22 }), windows = [opening(-9.1, -7.8, 48.95, 49.7), opening(-0.28, 1.24, 48.98, 49.67)];
  south.panel("plaster", LOW.w, gate.a, (u) => foot(u, LOW.s + 0.2), split, WHITE, [windows[0]]);
  south.panel("plaster", gate.b, TALL.w, (u) => foot(u, LOW.s + 0.2), split, WHITE, [windows[1]]);
  clad(south, LOW.w, gate.a, split, under, BOARDS);
  clad(south, gate.a, gate.b, gate.y1, under, BOARDS, [], [LOW.ridge]);
  clad(south, gate.b, TALL.w, split, under, BOARDS);
  for (const h of windows) { sash(south, h, 2, { shade: color(0x7a4a2c).multiplyScalar(1.3) }); south.put("plaster", (h.a + h.b) / 2, h.y0 - 0.035, 0.05, h.b - h.a + 0.12, 0.07, 0.14, WHITE); }
  // Sectional door in the depth of the wall, white posts beside it, the trade sign on it.
  const m = (gate.a + gate.b) / 2, wide = gate.b - gate.a, high = gate.y1 - gate.y0, sections = 7;
  south.put("paint", m, gate.y0 + high / 2, -0.19, wide, high, 0.02, 0xa9aaa4);
  for (let k = 0; k < sections; k++) south.put("paint", m, gate.y0 + (high * (k + 0.5)) / sections, -0.16, wide, high / sections - 0.012, 0.04, 0xe2e1da);
  for (const u of [gate.a - 0.09, gate.b + 0.09]) south.put("paint", u, (gate.y0 + gate.y1) / 2, 0.01, 0.18, high, 0.1, 0xe6e3da);
  south.put("paint", m, gate.y1 + 0.05, 0.02, wide + 0.36, 0.1, 0.12, 0xe6e3da);
  signBoard("aparicio", south.e, south.map(gate.a + 2.0), gate.y0 + high * 0.72, -0.137);

  const side = [opening(-8.6, -7.4, 48.35, 49.15), opening(-3.6, -2.4, 47.95, 48.75)].map((h) => ({ ...h, y1: Math.min(h.y1, low(LOW.w) - 0.35) }));
  west.panel("plaster", LOW.n, LOW.s, (v) => foot(LOW.w - 0.2, v), low(LOW.w) - 0.12, WHITE, side);
  for (const h of side) sash(west, h, 2, { shade: LARCH });
  north.panel("plaster", LOW.w, TALL.w, (u) => foot(u, LOW.n - 0.2), (u) => Math.min(50.4, under(u)), WHITE, [], [LOW.ridge - (52.49 - 50.4) / 0.297, LOW.ridge + (52.49 - 50.4) / 0.297]);
  const [a, b] = [LOW.ridge - (52.49 - 50.4) / 0.297, LOW.ridge + (52.49 - 50.4) / 0.297];
  clad(north, a, Math.min(b, TALL.w), 50.4, under, BOARDS, [], [LOW.ridge]);
}

function tallHall() {
  const south = f.south(TALL.s), west = f.west(TALL.w), east = f.east(TALL.e), north = f.north(TALL.n), under = (u) => tall(u) - 0.14, split = 49.95;
  const lofts = [[opening(6, 8.2, 51.5, 52.8), 4], [opening(10, 11.35, 51.5, 52.8), 3], [opening(12.9, 15.1, 51.5, 52.8), 4]], lower = [[opening(7.1, 8.45, 48, 49.82), 2], [opening(9.85, 11.4, 48, 49.82), 3], [opening(13, 15, 48, 49.82), 3]];
  south.panel("block", TALL.w, TALL.e, (u) => foot(u, TALL.s + 0.2), split, BLOCKS, lower.map(([h]) => h));
  clad(south, TALL.w, TALL.e, split, under, STREET, lofts.map(([h]) => h), [TALL.ridge]);
  for (const [k, [h, n]] of lofts.entries()) panes(south, h, n, k === 2 ? 0x8a8a78 : DUSTY);
  for (const [k, [h, n]] of lower.entries()) panes(south, h, n, [0x39444a, 0x8a7448, 0x646c70][k]);

  // Great door of planks on the yard, two scratched panes in it, steel post and pier at its side.
  const gate = opening(2.35, 5.8, WORKSHOP_YARD + 0.03, 51.3, { ...solid, depth: 0.24 }), top = tall(TALL.w) - 0.14;
  west.panel("block", LOW.s - 0.3, gate.a, (v) => foot(TALL.w - 0.2, v), split, BLOCKS);
  west.panel("aged", gate.b, TALL.s, (v) => foot(TALL.w - 0.2, v), split, 0xb0aca0);
  clad(west, LOW.s, gate.a, split, top, YARD_SIDE);
  clad(west, gate.a, gate.b, gate.y1, top, YARD_SIDE);
  clad(west, gate.b, TALL.s, split, top, YARD_SIDE);
  clad(west, TALL.n, LOW.s, low(TALL.w) - 0.05, top, YARD_SIDE);
  plankDoor(west, gate, DOOR, 20);
  for (const [a, b] of [[2.6, 3.9], [4.35, 5.65]]) west.put("paint", (a + b) / 2, 50.1, -0.05, b - a, 0.62, 0.012, 0x7c7862);
  west.put("timber", (gate.a + gate.b) / 2, gate.y1 + 0.03, 0.12, gate.b - gate.a + 0.3, 0.05, 0.24, worn(YARD_SIDE, 2));
  west.put("paint", gate.b + 0.05, (gate.y0 + gate.y1) / 2, 0.03, 0.12, gate.y1 - gate.y0, 0.1, 0x43474a);
  west.put("paint", 3.95, 51.95, 0.1, 0.24, 0.16, 0.1, 0x2a2c2e);

  const rear = opening(-1.2, 1.2, soil(TALL.e + 0.4, 0) + 0.04, 50.9, { ...solid, depth: 0.24 }), row = [opening(-8.2, -6.4, 51.05, 52), opening(3, 4.8, 51.05, 52)];
  east.panel("block", TALL.n, TALL.s, (v) => foot(TALL.e + 0.2, v), split, BLOCKS, [{ ...rear, y1: split }]);
  clad(east, TALL.n, rear.a, split, tall(TALL.e) - 0.14, STREET, [row[0]]);
  clad(east, rear.a, rear.b, rear.y1, tall(TALL.e) - 0.14, STREET);
  clad(east, rear.b, TALL.s, split, tall(TALL.e) - 0.14, STREET, [row[1]]);
  plankDoor(east, rear, DOOR, 14);
  for (const h of row) panes(east, h, 3, DUSTY);
  north.panel("block", TALL.w, TALL.e, (u) => foot(u, TALL.n - 0.2), 51.4, BLOCKS);
  clad(north, TALL.w, TALL.e, 51.4, under, STREET, [], [TALL.ridge]);
}

function roofs() {
  const { paint } = getBuildingContext().batches, uOf = (x, z) => 0.9375 * (x - 20) + 0.348 * (z - 36), vOf = (x, z) => -0.348 * (x - 20) + 0.9375 * (z - 36), ring = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => workshopAt(u, v));
  const uv = ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], near = (value, a, b) => Math.abs(uOf(a[0], a[2]) - value) < 0.03 && Math.abs(uOf(b[0], b[2]) - value) < 0.03, on = (g) => (x, z) => g(uOf(x, z));
  const l = LOW.roof, t = TALL.roof, end = TALL.w - 0.01;
  // The white hall runs under the eave of the tall one as far as its wall.
  roofing([[ring(l.w, LOW.ridge, l.n, l.s), on(low), "paint", PALE], [ring(LOW.ridge, end, l.n, l.s), on(low), "paint", PALE]], uv, { fascia: STEEL, timber: SOFFIT, gutters: ZINC, skip: (a, b) => near(end, a, b) });
  roofing([[ring(t.w, TALL.ridge, t.n, t.s), on(tall), "paint", DARK], [ring(TALL.ridge, t.e, t.n, t.s), on(tall), "paint", DARK]], uv, { fascia: STEEL, timber: SOFFIT, gutters: ZINC });
  const sheets = (g, ridge, way, run, n, s, cap, stops, dark = 0x2c3133) => steelSheets((d, v, h) => at(ridge + way * d, v, g(ridge + way * d) + h), () => run, n, s, { cap, stops, pan: 0.42, dark, turned: way > 0 });
  sheets(low, LOW.ridge, -1, LOW.ridge - l.w, l.n, l.s, PALE_CAP, 1.9, 0x4c5552); sheets(low, LOW.ridge, 1, end - LOW.ridge, l.n, l.s, PALE_CAP, 1.9, 0x4c5552);
  sheets(tall, TALL.ridge, -1, TALL.ridge - t.w, t.n, t.s, DARK_CAP, 1.4); sheets(tall, TALL.ridge, 1, t.e - TALL.ridge, t.n, t.s, DARK_CAP, 1.4);
  for (const [g, ridge, edge, shade] of [[low, LOW.ridge, l, PALE_CAP], [tall, TALL.ridge, t, DARK_CAP]]) for (const k of [-0.2, 0.2]) paint.quad(...skyward([at(ridge, edge.n - 0.02, g(ridge) + 0.045), at(ridge, edge.s + 0.02, g(ridge) + 0.045), at(ridge + k, edge.s + 0.02, g(ridge + k) + 0.045), at(ridge + k, edge.n - 0.02, g(ridge + k) + 0.045)]), color(shade));

  // Verges, purlins and the rafters that carry the soffit between them; board sawn in waves on the white hall.
  for (const [g, ridge, from, to, edge, walls, purlins, dark] of [[low, LOW.ridge, l.w, end, l, LOW, [-11.65, -9.9, -8.1, -6.2, LOW.ridge, -2.3, -0.35, 1.6], false], [tall, TALL.ridge, t.w, t.e, t, TALL, [5.05, 6.95, 8.8, TALL.ridge, 12.4, 14.3, 16.1], true]]) {
    for (const [v, wall, o] of [[edge.s, walls.s, 1], [edge.n, walls.n, -1]]) {
      const reach = Math.abs(v - wall);
      for (const u of [from, to]) {
        plank("paint", at(ridge, v + 0.03 * o, g(ridge) - 0.05), at(u, v + 0.03 * o, g(u) - 0.05), 0.024, dark ? 0.24 : 0.16, STEEL);
        for (const share of reach > 1.4 ? [0.36, 0.7] : [0.5]) plank("timber", at(ridge, wall + reach * share * o, g(ridge) - 0.13), at(u + 0.12 * Math.sign(ridge - u), wall + reach * share * o, g(u + 0.12 * Math.sign(ridge - u)) - 0.13), 0.08, 0.1, worn(SOFFIT, u + share));
        if (!dark && o > 0) for (let k = 0, n = Math.round(Math.abs(u - ridge) / 0.26); k < n; k++) { const [a, b] = [mix(ridge, u, k / n), mix(ridge, u, (k + 1) / n)]; plank("timber", at(a, v + 0.012, g(a) - 0.18 - 0.03 * (k % 2)), at(b, v + 0.012, g(b) - 0.18 - 0.03 * (k % 2)), 0.022, 0.12, worn(WAVES, k)); }
      }
      for (const u of purlins) plank("timber", at(u, wall, g(u) - 0.3), at(u, v - 0.12 * o, g(u) - 0.3), 0.16, 0.24, worn(BEAM, u + v));
    }
  }
  // Rafter ends under the eave of the tall hall on the yard.
  for (let v = 2.7; v < 6.2; v += 0.7) plank("timber", at(TALL.w, v, tall(TALL.w) - 0.15), at(t.w + 0.08, v, tall(t.w + 0.08) - 0.15), 0.08, 0.12, worn(SOFFIT, v));

  // Block chimney of the white hall; steel pipes from the gutters down the corner of the two halls.
  const put = (y, w, h, shade) => { const [x, z] = workshopAt(-7.9, -3.6); box("paint", x, y, z, w, h, w, -0.3555, shade); };
  put(52.2, 0.44, 1.9, 0x62635e);
  put(53.19, 0.6, 0.08, 0x4a4844);
  put(53.3, 0.36, 0.14, 0x37352f);
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", at(...points[k - 1]), at(...points[k]), 0.05, ZINC, true); };
  pipe([t.w - 0.06, 2.5, tall(t.w) - 0.14], [t.w + 0.1, 2.5, tall(t.w) - 0.45], [TALL.w - 0.09, 2.15, tall(t.w) - 0.85], [TALL.w - 0.09, 2.15, soil(TALL.w - 0.2, 2.15)]);
  pipe([t.e + 0.05, t.s - 0.5, tall(t.e) - 0.14], [t.e - 0.1, t.s - 0.6, tall(t.e) - 0.4], [TALL.e + 0.08, TALL.s - 0.1, tall(t.e) - 1.1], [TALL.e + 0.08, TALL.s - 0.1, soil(TALL.e + 0.1, TALL.s)]);
  pipe([l.w - 0.05, 1.9, low(l.w) - 0.14], [l.w + 0.1, 1.7, low(l.w) - 0.4], [LOW.w - 0.09, LOW.s - 0.15, low(l.w) - 0.75], [LOW.w - 0.09, LOW.s - 0.15, soil(LOW.w - 0.2, LOW.s)]);
}

export function addWorkshop() {
  whiteHall();
  tallHall();
  roofs();
}
