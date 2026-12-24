// Chalet 121, on the drive below the church: render to the first floor, boards in the gables, blue-grey steel roof with rows of snow stops and
// solar panels. The road gable and the north side are measured (src/world/solarChalet.js); the fronts on the drive and on the terrace are on no
// photograph, their openings follow the floors and the gable of the road.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { SLAB, SLAB_PLAN, solarChaletAt as plan } from "../../world/solarChalet.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { casement, door, leaf } from "../joinery.js";
import { logPile } from "../logPile.js";
import { battens, plankDoor, planSides } from "../planSides.js";
import { beam, plank, segment } from "../primitives.js";
import { roofStack, snowStops, solarPanels } from "../roofFittings.js";
import { renderedWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { vegetableRow } from "./kitchenGardens.js";

const W = 0.1, E = 9.05, N = 1, S = 11.5, RIDGE = 6.22, ROOF = { w: -0.72, e: 10.2, n: -0.6, s: 13.3 }, LOFT = 55.65, GARAGE = 50.12, YAW = Math.atan2(0.41469, 0.90996);
const WHITE = 0xd6d1c4, BOARDS = 0xb56f42, SHUTTER = 0xb8693c, FRAME = 0x6a4430, SHEET = 0x7d8a90, TIMBER = 0x9a6340;
const { south, north, east, west } = planSides(plan, { across: [W, E], along: [N, S] });
const slope = (v) => 59.485 - 0.3795 * Math.abs(v - RIDGE), under = (v) => slope(v) - 0.07;
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const hole = (a, b, y0, y1, more) => ({ a: Math.min(a, b), b: Math.max(a, b), y0, y1, depth: 0.12, reveal: WHITE, ...more });
const foot = (u, v) => ground(...plan(u, v)) - 0.3;

/** Window with its two shutters folded back, a pale sill under it when it lies in the render. */
function opening(f, h, { columns = 2, shutters = true, sill = true, wide = (h.b - h.a) / 2 } = {}) {
  const [u0, u1] = [f.map(h.a), f.map(h.b)].sort((p, q) => p - q);
  casement(f.e, { ...h, u0, u1 }, { columns, rows: 1, shade: FRAME, pane: 0x39434a });
  if (sill) f.put("aged", (h.a + h.b) / 2, h.y0 - 0.03, 0.05, h.b - h.a + 0.16, 0.06, 0.14, 0xc3bfb3);
  if (shutters) for (const s of [-1, 1]) { const near = s > 0 ? h.b + 0.03 : h.a - 0.03, [a, b] = [f.map(near), f.map(near + s * wide)].sort((p, q) => p - q); leaf(f.e, a, b, h.y0, h.y1, SHUTTER, { hinge: Math.abs(f.map(near) - a) < 0.01 ? -1 : 1 }); }
}
const boards = (f, a, b, low, holes = [], cuts = [], high = under) => { f.panel("timber", a, b, low, high, color(BOARDS).multiplyScalar(0.85), holes, cuts); battens(f, a, b, low, high, BOARDS, 0.17, holes, 0.04); };
const inBoards = (a, b, y0, y1) => hole(a, b, y0, y1, { reveal: FRAME });

function roadGable() {
  const f = east(E), low = [hole(9.14, 10.07, 54.18, 55.14), hole(2.2, 3.09, 54.1, 55.04)], high = [inBoards(8.12, 9.07, 56.69, 57.68), inBoards(3.37, 3.91, 56.75, 57.64), inBoards(5.88, 6.7, 55.69, 56.58)];
  f.panel("plaster", N, S, (v) => foot(E + 0.15, v), LOFT, WHITE, low);
  for (const [a, b] of [[N, 2.6], [9.75, S]]) f.panel("plaster", a, b, LOFT, under, WHITE);
  boards(f, 2.6, 9.75, LOFT, high, [RIDGE]);
  for (const h of low) opening(f, h, { wide: 0.48 });
  opening(f, high[0], { sill: false });
  opening(f, high[1], { sill: false, columns: 1 });
  opening(f, high[2], { sill: false });
}

/** North side: the boards come down in steps with the floors. */
function northSide() {
  const f = north(N), low = (u) => Math.min(foot(u, N - 0.15), foot(u, N) - 0.1), top = () => under(N), small = hole(4.4, 5.22, 54.15, 54.88);
  f.panel("plaster", W, 4.3, low, 53.85, WHITE);
  f.panel("plaster", 4.3, 6.63, low, 54.93, WHITE, [small]);
  f.panel("plaster", 6.63, E, low, top, WHITE);
  f.panel("plaster", W, 0.82, 53.85, top, WHITE);
  boards(f, 0.82, 4.3, 53.85, [], [], top);
  boards(f, 4.3, 6.63, 54.93, [], [], top);
  opening(f, small, { columns: 1, shutters: false });
}

/** Garages and entrance on the drive, windows above them. */
function driveGable() {
  const f = west(W), low = (v) => Math.min(foot(W - 0.15, v), foot(W, v) - 0.1), bays = [hole(1.6, 4.1, GARAGE - 0.15, 52.25, { solid: true }), hole(5.0, 7.5, GARAGE - 0.15, 52.25, { solid: true })];
  const entry = hole(8.6, 9.55, GARAGE + 0.02, 52.15, { solid: true }), rooms = [hole(2.3, 3.4, 53.75, 54.95), hole(5.6, 6.8, 53.75, 54.95), hole(8.7, 9.6, 53.75, 54.95)], loft = [inBoards(3.9, 4.9, 56.6, 57.6), inBoards(7.5, 8.5, 56.6, 57.6)];
  f.panel("plaster", N, S, low, LOFT, WHITE, [...bays, entry, ...rooms]);
  for (const [a, b] of [[N, 2.6], [9.75, S]]) f.panel("plaster", a, b, LOFT, under, WHITE);
  boards(f, 2.6, 9.75, LOFT, loft, [RIDGE]);
  for (const h of rooms) opening(f, h);
  for (const h of loft) opening(f, h, { sill: false });
  for (const h of bays) plankDoor(f, h, 0x9a5f3c, 13);
  const inner = { ...f.e, at: (u, y, d) => f.e.at(u, y, d - 0.12) }, [a, b] = [f.map(entry.a), f.map(entry.b)].sort((p, q) => p - q);
  door(inner, a, b, entry.y0, entry.y1, { glazed: true, shade: 0x8a5738 });
  f.put("aged", 9.075, GARAGE - 0.05, 0.3, 1.2, 0.14, 0.62, 0xa9a69c);
}

function terraceFront() {
  const f = south(S), low = (u) => foot(u, S + 0.15), ways = [hole(4.3, 5.9, SLAB + 0.05, 54.95), hole(6.75, 7.95, SLAB + 0.05, 54.95)], room = hole(1.5, 2.6, 53.75, 54.95);
  f.panel("plaster", W, E, low, LOFT, WHITE, [...ways, room]);
  for (const [a, b] of [[W, 0.82], [8.3, E]]) f.panel("plaster", a, b, LOFT, () => under(S), WHITE);
  boards(f, 0.82, 8.3, LOFT, [], [], () => under(S));
  for (const h of ways) opening(f, h, { sill: false });
  opening(f, room);
  castSlab((u, v, y) => at(u, v, y), SLAB_PLAN, () => SLAB, 51.4, 0xb3aea2);
}

function roof() {
  const v = (x, z) => 0.41469 * (x - 184.7) + 0.90996 * (z - 97.6), u = (x, z) => 0.90996 * (x - 184.7) - 0.41469 * (z - 97.6);
  const ring = (v0, v1) => [[ROOF.w, v0], [ROOF.e, v0], [ROOF.e, v1], [ROOF.w, v1]].map((p) => plan(...p)), on = (x, z) => slope(v(x, z));
  roofing([[ring(ROOF.n, RIDGE), on, "zinc", SHEET], [ring(RIDGE, ROOF.s), on, "zinc", SHEET]], ([x, , z]) => [u(x, z), v(x, z)], { fascia: 0x8f989b, timber: TIMBER });
  for (const s of [-1, 1]) beam("paint", at(ROOF.w, RIDGE + s * 0.1, slope(RIDGE) - 0.022), at(ROOF.e, RIDGE + s * 0.1, slope(RIDGE) - 0.022), 0.22, 0x6d777a, false, 0.025);
  for (const line of [N + 0.1, 3.6, RIDGE, 8.8, S - 0.1, 12.9]) for (const [a, b] of [[E, ROOF.e - 0.12], [ROOF.w + 0.12, W]]) beam("timber", at(a, line, slope(line) - 0.22), at(b, line, slope(line) - 0.22), 0.16, TIMBER, false, 0.2);
  snowStops(at, slope, RIDGE, [ROOF.w + 0.3, ROOF.e - 0.3], [-0.2, 0.7, 1.6, 2.5, 3.4, 4.3, 5.2]);
  const lifted = (u0, v0) => (a, b, lift) => at(u0 + a, v0 + b, slope(v0 + b) + lift);
  solarPanels(lifted(-0.45, 6.9), 5, 6, [1.79, 1.04]);
  solarPanels(lifted(8.62, 9.85), 1, 3, [1.46, 1.06], { cell: 0x20242c, frame: 0x2c3036 });
  for (const [a, b, top] of [[8.62, 7.3, 60.15], [5.35, 4.7, 59.95]]) roofStack(plan(a, b), slope(b) - 0.25, top, 0.46, YAW, 0xb9b1a3);
  // Downpipes from the gutters to the corners of the road gable.
  for (const [edge, wall] of [[ROOF.n - 0.03, N - 0.07], [ROOF.s + 0.03, S + 0.07]]) {
    const y = slope(ROOF.n + 0.03) - 0.2, pipe = (a, b) => beam("paint", a, b, 0.045, 0x8b908e, true);
    pipe(at(E - 0.35, edge, y), at(E - 0.3, wall, y - 0.55));
    pipe(at(E - 0.3, wall, y - 0.55), at(E - 0.3, wall, ground(...plan(E - 0.3, wall)) + 0.02));
  }
}

/** Kitchen garden inside the bend of the drive: a low kerb of stones, cold frame, firewood under pale sheets, the last rows of October (PCRS). */
function kitchenGarden() {
  const { batches } = getBuildingContext(), over = (x, z) => ground(x, z) + 0.17;
  renderedWall([[171.6, 107.0], [173.4, 110.4], [175.7, 114.4], [177.6, 116.6], [179.7, 117.3], [181.9, 116.8], [183.7, 115.7], [184.4, 114.2], [184, 112], [183.1, 109], [182, 106], [181.3, 103.2], [180.7, 100.2]], { width: 0.2, topAt: over, material: "aged", shade: 0xc2bdaf });
  for (const [k, row] of [["cabbage", 176.2, 101.6, 177.6, 105.0], ["cabbage", 176.9, 101.4, 178.2, 104.7], ["leek", 172.4, 100.6, 175.0, 105.6], ["tuft", 173.6, 100.2, 176, 104.9], ["tuft", 175.6, 111.8, 180.2, 109.2], ["leek", 176.3, 113.0, 181.9, 110.4], ["beet", 176.9, 113.9, 182.6, 111.4], ["cabbage", 177.6, 114.8, 183.1, 112.6], ["leek", 178.4, 115.6, 183.3, 113.9], ["tuft", 179.2, 116.3, 182.8, 115.1]].entries()) vegetableRow(row[0], [row[1], row[2]], [row[3], row[4]], 400 + k, 0.2);
  // Cold frame: boards, and panes laid from the higher side to the lower one.
  const e = segment([172.9, 108.2], [177.9, 106.1], -1), y = Math.max(...[0, 0.5, 1].map((t) => ground(mix(172.9, 177.9, t), mix(108.8, 106.7, t)))), deep = 1.35, wood = 0xa39683, sign = e.normal[1] > 0 ? 1 : -1;
  const p = (u, d, h) => e.at(u, y + h, d * sign);
  for (const [d, h] of [[0, 0.42], [deep, 0.28]]) plank("timber", p(0, d, h / 2 - 0.1), p(e.len, d, h / 2 - 0.1), 0.035, h + 0.2, wood);
  for (const u of [0, e.len]) plank("timber", p(u, 0, 0.06), p(u, deep, 0.06), 0.035, 0.42, wood);
  for (let k = 0; k < 5; k++) {
    const [a, b] = [(e.len * k) / 5 + 0.02, (e.len * (k + 1)) / 5 - 0.02], quad = [p(a, 0, 0.44), p(b, 0, 0.44), p(b, deep, 0.3), p(a, deep, 0.3)];
    for (const q of [quad, quad.slice().reverse()]) batches.paint.quad(...q, color(0x9aa09c));
    for (const u of [a, (a + b) / 2, b]) beam("timber", p(u, 0, 0.45), p(u, deep, 0.31), 0.05, wood, false, 0.03);
  }
  // Firewood along the drive.
  const s = segment([179.0, 103.4], [180.25, 107.6], -1), low = Math.max(ground(179, 103.4), ground(180.25, 107.6)), post = (u, d, h) => { const [x, , z] = s.at(u, 0, d); beam("timber", [x, ground(x, z) - 0.1, z], [x, low + h, z], 0.09, 0x85705c); };
  for (const u of [0.05, s.len / 2, s.len - 0.05]) { post(u, -0.55, 1.45); post(u, 0.55, 1.75); }
  for (const [d, h] of [[-0.55, 1.47], [0.55, 1.77]]) beam("timber", s.at(-0.1, low + h, d), s.at(s.len + 0.1, low + h, d), 0.07, 0x85705c);
  const sheet = [s.at(-0.15, low + 1.47, -0.75), s.at(s.len + 0.15, low + 1.47, -0.75), s.at(s.len + 0.15, low + 1.87, 0.75), s.at(-0.15, low + 1.87, 0.75)];
  for (const q of [sheet, sheet.slice().reverse()]) batches.paint.quad(...q, color(0xa3a196));
  for (const [face, seed] of [[s, 77], [segment([180.25, 107.6], [179.0, 103.4], -1), 78]]) logPile(face, 0.12, face.len - 0.12, () => low, () => low + 1.2, 0.3, seed);
}

export function addSolarChalet() {
  roadGable();
  northSide();
  driveGable();
  terraceFront();
  roof();
  kitchenGarden();
}
