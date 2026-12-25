// Chalet with a loggia above the D89B: stone cellars, white floor, wide gable of upright boards. The south half of the front stands back under the
// great roof, with a box balcony of boards; a long balcony whose guard is sawn with fir trees, a dog and a goose runs before both halves and joins the
// timber terrace over an open passage. Roof from the IGN LiDAR; walls and openings from Street View panoramas (October 2024) solved on it: ukx_m7,
// Pus67R and UlsyIO on the front, n35vUb and MLHZCI on the north side; south side from the owner's drone photo.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { FRONT, GARDEN_WALL, loggiaTerraceAt, PASSAGE, SHELTER, SOUTH_END, YARD } from "../../world/loggiaTerrace.js";
import { ground } from "../../world/grids.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, benchAt, box, fixtureBox, object, openGlazing, paneWindow, sawnBoard, setDoor, setWindow } from "../primitives.js";
import { snowStops, solarPanels } from "../roofFittings.js";
import { rubbleWall } from "../stonework.js";
import { slab } from "./boardedValley.js";
import { pipe } from "./heartChalet.js";
import { vegetableRow } from "./kitchenGardens.js";

const WHITE = 0xe3e1db, STONES = 0x9d9a92, TILES = 0x5a6065, GLASS = 0x5b666e, CONCRETE = 0xa5a29a, DECKING = 0xb3a796;
const BOARDS = 0xb87048, GUARD = 0x6e4a3c, DARK_GUARD = 0x65483c, BOX = 0x94583e, WOOD = 0xcb8450, LEAVES = 0x8a5540, BEAMS = 0x9c6244, DARK = 0x4a4440, IRON = 0x5f5a55;
/** North and south walls, end of the front half, back wall, recessed front, ridge; levels. */
const NORTH = 0.95, SOUTH = 12.2, HALF = 7.5, BACK = 1.55, RECESS = 9.2, RIDGE = 7.15, FLOOR = 39.1, BASE = 39.02, LOFT = 41.9, BALCONY = 42.05;
const RAIL = 11.68, LEFT = 1.9, RIGHT = 14.3, LINTEL = 38.7;

const north = (u) => 43.033 + 0.4145 * u, south = (u) => 49.143 - 0.44 * u, roof = (u) => Math.min(north(u), south(u)), under = (u) => roof(u) - 0.1;
const kit = houseKit(loggiaTerraceAt), point = (u, v, y) => { const [x, z] = loggiaTerraceAt(u, v); return [x, y, z]; };
const wood = (shade, k) => color(shade).multiplyScalar(0.86 + 0.06 * ((k * 7) % 5));

/** A board, 1 by 1, with these outlines cut through it. */
const pierced = (...holes) => {
  const board = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => new T.Vector2(...p)));
  for (const hole of holes) board.holes.push(new T.Path(hole.map((p) => new T.Vector2(...p))));
  return sawnBoard(board);
};
const half = [[0, 0.3], [0.2, 0.12], [0.09, 0.12], [0.3, -0.06], [0.13, -0.06], [0.38, -0.26], [0.07, -0.26], [0.07, -0.34]];
const FIR = pierced([...half, ...half.slice(1).reverse().map(([x, y]) => [-x, y])]);
const DOG = pierced([[-0.4, 0.2], [-0.3, 0.34], [-0.2, 0.3], [-0.14, 0.14], [0.26, 0.16], [0.4, 0.34], [0.42, 0.26], [0.34, 0.08], [0.32, -0.32], [0.24, -0.32], [0.2, -0.06], [-0.06, -0.08], [-0.1, -0.32], [-0.18, -0.32], [-0.2, 0.04], [-0.26, 0.12]]);
const GOOSE = pierced([[-0.36, 0.3], [-0.22, 0.4], [-0.1, 0.32], [-0.06, 0.08], [0.1, 0.04], [0.4, -0.2], [0.3, -0.24], [0.06, -0.3], [0.04, -0.42], [-0.04, -0.42], [-0.04, -0.3], [-0.18, -0.16], [-0.2, 0.14], [-0.22, 0.26]]);

/**
 * One bay of the long guard from `a` to `b`: upright boards, those of `motifs` sawn; with `open`, short laths above them. `foot` and `top`: the boards.
 */
function bay(e, a, b, foot, top, d, shade, motifs, open = false) {
  const wide = 0.36, high = (open ? mix(foot, top, 0.6) : top) - foot, y = foot + high / 2, yaw = Math.atan2(e.normal[0], e.normal[1]), run = b - a;
  const starts = motifs.map((_, k) => a + (run * (k + 0.5)) / motifs.length - wide / 2);
  let at = a, tone = Math.round(a * 7);
  const plain = (from, to) => { const n = Math.max(1, Math.round((to - from) / 0.15)), w = (to - from) / n; for (let k = 0; k < n; k++) fixtureBox(e, "timber", from + w * (k + 0.5), y, d, w - 0.004, high, 0.026, wood(shade, tone++)); };
  motifs.forEach((motif, k) => {
    if (starts[k] - at > 0.02) plain(at, starts[k]);
    const [x, , z] = e.at(starts[k] + wide / 2, y, d);
    object(motif, "timber", x, y, z, wide - 0.004, high, 0.026, yaw, wood(shade, tone++));
    at = starts[k] + wide;
  });
  plain(at, b);
  if (!open) return;
  fixtureBox(e, "timber", (a + b) / 2, foot + high + 0.03, d, run, 0.05, 0.05, wood(shade, 1));
  const n = Math.round(run / 0.13);
  for (let k = 1; k < n; k++) fixtureBox(e, "timber", a + (run * k) / n, (foot + high + 0.055 + top) / 2, d, 0.05, top - foot - high - 0.055, 0.026, wood(shade, k));
}
/** Handrail, bottom rail and flat steel posts bolted to the edge of the floor. */
function rails(e, a, b, floor, top, d, posts, shade) {
  fixtureBox(e, "timber", (a + b) / 2, top + 0.03, d - 0.02, b - a + 0.06, 0.05, 0.12, shade);
  for (const h of [floor + 0.24, top - 0.05]) fixtureBox(e, "timber", (a + b) / 2, h, d - 0.036, b - a, 0.07, 0.045, wood(shade, 2));
  for (let k = 0; k <= posts; k++) fixtureBox(e, "iron", mix(a + 0.03, b - 0.03, k / posts), (floor - 0.24 + top) / 2, d + 0.03, 0.045, top - floor + 0.24, 0.03, IRON);
}

/** Long balcony before both halves of the house. */
function longBalcony() {
  const e = kit.side([LEFT, FRONT], [RIGHT, FRONT], -1), d = RAIL - FRONT, bays = 9, wide = (RIGHT - LEFT) / bays, [foot, top] = [FLOOR + 0.14, FLOOR + 1.04];
  slab(e, 0, RIGHT - LEFT, d - 0.06, FLOOR - 0.01, 0.18);
  const kinds = [[[FIR, FIR, FIR], true], [[FIR, FIR, FIR]], [[FIR, FIR, FIR], true], [[FIR, FIR, FIR]], [[DOG, GOOSE], true], [[FIR, FIR, FIR]], [[FIR, FIR, FIR], true], [[FIR, FIR, FIR]], [[]]];
  kinds.forEach(([motifs, open], k) => bay(e, wide * k, wide * (k + 1), foot, top, d, GUARD, motifs, open));
  rails(e, 0, RIGHT - LEFT, FLOOR, top, d, bays, GUARD);
  for (const [u, orient] of [[LEFT, -1], [RIGHT, 1]]) {
    const s = kit.side([u, FRONT + 0.02], [u, RAIL - 0.02], orient);
    bay(s, 0, s.len, foot, top, 0, GUARD, []);
    fixtureBox(s, "timber", s.len / 2, top + 0.03, 0, s.len, 0.05, 0.12, GUARD);
  }
}

/** Timber terrace on its stone walls, with the open passage under it. */
function terrace() {
  const edge = SOUTH_END - 0.17, low = SHELTER - 0.25, stone = { height: 3, width: 0.34, shade: STONES, flat: CONCRETE }, at = (...points) => points.map((p) => loggiaTerraceAt(...p));
  // Boards along the house; joists seen from the passage.
  const s = kit.side([SOUTH, 1.2], [SOUTH, FRONT], 1), r = kit.side([HALF, RECESS], [HALF, FRONT], 1);
  const planks = (e, from, to, n, wide) => { for (let k = 0; k < n; k++) fixtureBox(e, "timber", (from + to) / 2, FLOOR - 0.025, wide * (k + 0.5), to - from, 0.05, wide - 0.008, wood(DECKING, k)); };
  planks(s, 0, s.len + 0.04, 37, (SOUTH_END - SOUTH) / 37);
  planks(r, 0, r.len + 0.04, 33, (SOUTH - HALF) / 33);
  for (let k = 0; k < 6; k++) beam("timber", point(PASSAGE[0], SHELTER + 0.3 + 0.58 * k, FLOOR - 0.14), point(edge, SHELTER + 0.3 + 0.58 * k, FLOOR - 0.14), 0.12, BEAMS, false, 0.17);
  // Front: stone from the house to the passage, lintel on its post, corner pier.
  const stones = all([99, "masonry", STONES]), flat = () => BASE;
  const f = kit.wall([HALF, FRONT], [PASSAGE[0], FRONT], -1, flat, stones, { foot: YARD - 0.3 });
  kit.wall([PASSAGE[0], SHELTER], [PASSAGE[0], FRONT], 1, flat, stones, { foot: YARD - 0.3 });
  kit.wall([PASSAGE[0], SHELTER], [SOUTH_END, SHELTER], -1, flat, all([99, "timber", 0x6d4a3a]), { foot: YARD - 0.2 });
  beam("timber", point(PASSAGE[0] - 0.12, FRONT - 0.13, LINTEL + 0.14), point(PASSAGE[1] + 0.4, FRONT - 0.13, LINTEL + 0.14), 0.24, BEAMS, false, 0.28);
  beam("timber", point(PASSAGE[1] + 0.17, FRONT - 0.13, YARD - 0.05), point(PASSAGE[1] + 0.17, FRONT - 0.13, LINTEL), 0.3, WOOD, false, 0.24);
  rubbleWall(at([PASSAGE[1] + 0.34, FRONT - 0.17], [edge, FRONT - 0.17], [edge, 9.9]), { ...stone, seed: 1351, topAt: () => BASE });
  rubbleWall(at([edge, 9.9], [edge, 8.6]), { ...stone, height: 1.95, seed: 1352, topAt: () => 37.95 });
  rubbleWall(at([edge, 8.6], [edge, 3]), { ...stone, seed: 1353, topAt: () => BASE });
  beam("timber", point(edge, 8.45, BASE - 0.1), point(edge, 10.05, BASE - 0.1), 0.3, BEAMS, false, 0.2);
  for (const v of [8.65, 9.25, 9.85]) beam("timber", point(edge, v, 37.93), point(edge, v, BASE - 0.18), 0.09, WOOD, false, 0.09);
  // Guard: dark boards round the terrace, a bay of laths on the yard.
  const w = kit.side([RIGHT, FRONT + 0.06], [SOUTH_END + 0.12, FRONT + 0.06], -1), e = kit.side([SOUTH_END + 0.12, low - 3.6], [SOUTH_END + 0.12, FRONT + 0.06], 1), [foot, top] = [FLOOR - 0.12, FLOOR + 0.92];
  bay(w, 0.05, 0.6, foot, top, 0, DARK_GUARD, [FIR]);
  bay(w, 0.6, 1.95, foot, top, 0, DARK_GUARD, [FIR, FIR], true);
  bay(w, 1.95, w.len, foot, top, 0, DARK_GUARD, [FIR, FIR]);
  for (let k = 0; k < 5; k++) bay(e, (e.len * k) / 5, (e.len * (k + 1)) / 5, foot, top, 0, DARK_GUARD, k % 2 ? [FIR, FIR] : [FIR, FIR, FIR], k % 2 === 1);
  for (const [g, posts] of [[w, 2], [e, 5]]) {
    fixtureBox(g, "timber", g.len / 2, top + 0.03, 0, g.len + 0.08, 0.05, 0.13, DARK_GUARD);
    for (let k = 0; k <= posts; k++) fixtureBox(g, "timber", mix(0.08, g.len - 0.05, k / posts), (foot + top) / 2 - 0.05, -0.06, 0.09, top - foot + 0.1, 0.09, wood(DARK_GUARD, k));
  }
  return f;
}

/** Window or window door between posts of light wood under a lintel that runs past them. */
function framed(e, a, b, low, high, { door = false, joinery = DARK, jamb = 0.2 } = {}) {
  const u = (a + b) / 2, y = (low + high) / 2;
  if (door) openGlazing(e, u, y, b - a, high - low, joinery, true); else paneWindow(e, u, y, b - a, high - low, { columns: b - a > 0.6 ? 2 : 1, frame: joinery, pane: GLASS });
  for (const x of [a - jamb / 2, b + jamb / 2]) fixtureBox(e, "timber", x, y - (door ? 0 : 0.04), 0.035, jamb, high - low + (door ? 0 : 0.08), 0.09, WOOD);
  fixtureBox(e, "timber", u, high + 0.08, 0.05, b - a + 2 * jamb + 0.2, 0.16, 0.13, wood(WOOD, 4));
  if (!door) fixtureBox(e, "timber", u, low - 0.1, 0.05, b - a + 2 * jamb + 0.06, 0.08, 0.14, wood(WOOD, 3));
}
/** Cellar door of upright boards in two leaves, at the back of its opening. */
function boarded(e, a, b, foot, top, shade) {
  const u = (a + b) / 2, y = (foot + top) / 2, n = Math.round((b - a) / 0.13), wide = (b - a) / n;
  setWindow(e, u, y, b - a, top - foot, 0, 0.12, [() => {
    fixtureBox(e, "timber", u, y, 0.012, b - a, top - foot, 0.02, color(shade).multiplyScalar(0.4));
    for (let k = 0; k < n; k++) fixtureBox(e, "timber", a + wide * (k + 0.5), y + 0.01, 0.034, wide - 0.008, top - foot - 0.04, 0.02, wood(shade, k));
    for (const x of [u - 0.08, u + 0.08]) fixtureBox(e, "iron", x, foot + 1.02, 0.052, 0.035, 0.16, 0.02, 0x2f2f2e);
  }, null]);
  fixtureBox(e, "timber", u, top + 0.09, 0.03, b - a + 0.4, 0.18, 0.1, BEAMS);
}

function walls(cellar) {
  const skin = all([BASE, "masonry", STONES], [LOFT, "plaster", WHITE], [99, "timber", BOARDS]), upper = all([LOFT, "plaster", WHITE], [99, "timber", BOARDS]);
  const f = kit.wall([NORTH, FRONT], [HALF, FRONT], -1, under, skin, { foot: YARD - 0.3, ridge: RIDGE }), u = (x) => x - NORTH;
  const n = kit.wall([NORTH, BACK], [NORTH, FRONT], -1, under, skin, { foot: YARD - 0.4 }), v = (s) => s - BACK;
  const side = kit.wall([HALF, RECESS], [HALF, FRONT], 1, under, upper, { foot: FLOOR - 0.2 });
  const back = kit.wall([HALF, RECESS], [SOUTH, RECESS], -1, under, upper, { foot: FLOOR - 0.2 }), w = (x) => x - HALF;
  const s = kit.wall([SOUTH, BACK], [SOUTH, RECESS], 1, under, upper, { foot: 38.6 });
  const b = kit.wall([NORTH, BACK], [SOUTH, BACK], 1, under, skin, { foot: 38.3, ridge: RIDGE });

  framed(f, u(3.85), u(5.45), FLOOR + 0.02, 41.25, { door: true });
  framed(f, u(4.72), u(5.5), 43.05, 44.1, { jamb: 0.09 });
  boarded(f, u(3.5), u(5.75), YARD, LINTEL, LEAVES);
  boarded(cellar, 8.6 - HALF, 10.65 - HALF, YARD, LINTEL, LEAVES);
  for (const [e, x] of [[f, u(5.86)], [cellar, 10.76 - HALF]]) fixtureBox(e, "timber", x, (YARD + LINTEL) / 2, 0.04, 0.2, LINTEL - YARD, 0.1, WOOD);
  const [x, z] = loggiaTerraceAt(7.25, FRONT + 0.4);
  benchAt(x, z, -Math.atan2(0.91355, 0.40674) + Math.PI, YARD);

  // Loggia: door of the floor, window door of the loft behind the box balcony.
  framed(back, w(9.35), w(10.2), FLOOR + 0.02, 41.2, { door: true });
  framed(back, w(8.7), w(10), BALCONY + 0.02, 44.05, { door: true, jamb: 0.1 });
  const e = kit.side([HALF, RECESS], [11.8, RECESS], -1), d = 0.85, top = BALCONY + 1.02;
  for (let k = 0; k < 6; k++) fixtureBox(e, "timber", (e.len) / 2, BALCONY - 0.03, 0.07 + 0.14 * k, e.len, 0.05, 0.135, wood(BEAMS, k));
  for (const t of [0.12, 1.5, 2.9, e.len - 0.1]) fixtureBox(e, "timber", t, BALCONY - 0.15, 0.46, 0.14, 0.18, 0.94, BEAMS);
  bay(e, 0, e.len, BALCONY - 0.1, top, d, BOX, []);
  const end = kit.side([11.8, RECESS + 0.02], [11.8, RECESS + d - 0.02], 1);
  bay(end, 0, end.len, BALCONY - 0.1, top, 0, BOX, []);
  for (const [g, off] of [[e, d], [end, 0]]) fixtureBox(g, "timber", g.len / 2, top + 0.03, off, g.len + 0.06, 0.06, 0.13, BEAMS);

  // North side: two windows in their wooden frames, loading hatch of the loft, cellar door in the slope.
  framed(n, v(2.75), v(3.65), 40.4, 41.5, { jamb: 0.14 });
  framed(n, v(8.95), v(9.85), 40.4, 41.5);
  setWindow(n, v(5.2), 42.35, 0.95, 1.05, 0, 0.1, [() => closedShutters(n, v(5.2), 42.35, 0.95, 1.05, 0x9a7a64), null]);
  setDoor(n, v(8.85), 36.85, 0.8, 1.8, 0x5a3d32);

  // Terrace and back.
  framed(s, v(6.4), v(8), FLOOR + 0.02, 41.25, { door: true });
  framed(s, v(3), v(4.1), 40.15, 41.3, { jamb: 0.12 });
  openShutters(s, v(3) - 0.12, v(4.1) + 0.12, 40.1, 41.34, LEAVES);
  for (const [from, to, low, high] of [[2.4, 3.5, 40.2, 41.35], [8.9, 10, 40.2, 41.35], [6.6, 7.6, 43, 44]]) framed(b, u(from), u(to), low, high, { jamb: 0.1 });
  return side;
}

/** Tapered chimney of rough plaster under its slab, dark with soot at the top. */
function chimney(u, v) {
  const [x, z] = loggiaTerraceAt(u, v), yaw = Math.atan2(-0.91355, 0.40674), foot = roof(u) - 0.35, top = roof(u) + 1.35;
  for (let k = 0; k < 4; k++) { const [y0, y1] = [mix(foot, top, k / 4), mix(foot, top, (k + 1) / 4)], w = mix(0.92, 0.5, (k + 0.5) / 4); box("plaster", x, (y0 + y1) / 2, z, w, y1 - y0, w, yaw, 0x6d6a66); }
  box("plaster", x, top + 0.16, z, 0.34, 0.32, 0.34, yaw, 0x4a4745);
  box("plaster", x, top + 0.35, z, 0.72, 0.07, 0.72, yaw, 0x77736d);
}

function roofs() {
  const plan = (...points) => points.map((p) => loggiaTerraceAt(...p)), across = (x, z) => 0.40674 * (x - 159.3) + 0.91355 * (z - 165.3), on = (g) => (x, z) => g(across(x, z)), [N, S, B, F] = [-0.08, 13.7, -0.08, 12.3];
  roofing([[plan([N, B], [RIDGE, B], [RIDGE, F], [N, F]), on(north), "tiles", TILES], [plan([RIDGE, B], [S, B], [S, F], [RIDGE, F]), on(south), "tiles", TILES]],
    ([x, , z]) => [(0.40674 * (z - 165.3) - 0.91355 * (x - 159.3)) / 1.6, across(x, z) / 1.6], { fascia: 0x5c5048, timber: 0xb0704c });
  snowStops((v, u, y) => point(u, v, y), (u) => roof(u), RIDGE, [0.2, 12], [0.8, 2, 3.2, 11, 12.2, 13]);
  chimney(3.95, 6.35);
  chimney(3.75, 2.15);
  solarPanels((a, b, lift) => { const u = 7.95 + b, v = 2.15 + a; return point(u, v, roof(u) + lift); }, 2, 1, [1.32, 1.75]);
  // Purlins under both verges; braces on the front, post of the terrace under the last one.
  for (const u of [0.45, NORTH + 0.12, 3.9, RIDGE, 9.7, SOUTH - 0.1, 12.95]) {
    const y = roof(u) - 0.3, wall = u > HALF ? RECESS : FRONT, inside = u > NORTH && u < SOUTH;
    beam("timber", point(u, u > SOUTH || u < NORTH ? 0.05 : wall - 0.1, y), point(u, 12.15, y), 0.18, BEAMS, false, 0.24);
    if (!inside) continue;
    beam("timber", point(u, BACK + 0.1, y), point(u, 0.05, y), 0.18, BEAMS, false, 0.24);
    beam("timber", point(u, wall + 0.02, y - 0.85), point(u, wall + 0.9, y - 0.1), 0.13, BEAMS, false, 0.15);
    beam("timber", point(u, BACK - 0.02, y - 0.85), point(u, BACK - 0.9, y - 0.1), 0.13, BEAMS, false, 0.15);
  }
  beam("timber", point(12.95, 10, FLOOR), point(12.95, 10, roof(12.95) - 0.4), 0.3, BEAMS, false, 0.3);
  beam("timber", point(12.95, 10, roof(12.95) - 1.2), point(12.95, 11, roof(12.95) - 0.4), 0.14, BEAMS, false, 0.16);
  beam("timber", point(12.95, 1, FLOOR), point(12.95, 1, roof(12.95) - 0.4), 0.26, BEAMS, false, 0.26);
  pipe(point(-0.14, 0.3, 42.75), point(0, 0.6, 42.55), point(NORTH - 0.08, BACK + 0.12, 42.1), point(NORTH - 0.08, BACK + 0.12, 38.7));
  pipe(point(13.78, 0.3, 42.85), point(13.6, 0.6, 42.65), point(SOUTH + 0.08, BACK + 0.12, 42.1), point(SOUTH + 0.08, BACK + 0.12, FLOOR));
}

/** Kitchen garden on the south side, held by a rubble wall above the yard, with its fence of posts and three wires. */
function garden() {
  rubbleWall(GARDEN_WALL, { height: 1.9, width: 0.34, shade: STONES, seed: 1354, topAt: () => 37.78 });
  const line = [[20.55, 10.7], [20.6, 7], [20.5, 3.6], [18.2, 1.5]].map((p) => loggiaTerraceAt(...p));
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.8), at = (t, h) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, ground(x, z) + h, z]; };
    for (let i = k === 1 ? 0 : 1; i <= n; i++) beam("timber", at(i / n, -0.2), at(i / n, 1.15), 0.055, wood(0x8d8175, i + k), true);
    for (let i = 0; i < n; i++) for (const h of [0.35, 0.7, 1.05]) beam("iron", at(i / n, h), at((i + 1) / n, h), 0.005, 0x8d8b84, true);
  }
  ["leek", "cabbage", "beet", "tuft", "cabbage"].forEach((crop, k) => vegetableRow(crop, loggiaTerraceAt(18.3, 7.4 - 0.85 * k), loggiaTerraceAt(20.1, 7.4 - 0.85 * k), k + 135));
}

export function addLoggiaTerrace() {
  walls(terrace());
  longBalcony();
  roofs();
  garden();
}
