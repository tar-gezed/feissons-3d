// House of the bend above the car park: grey cement on the road and behind, cream render on the valley side, boarded gables with their panes under the
// roof, long red balcony, terrace of boards over a room of the ground floor, stair along the east wall. Roof from the IGN LiDAR; walls, openings and
// terrace from eight Street View panoramas of October 2024 solved together on that roof and on the PCRS orthophoto (qfAsB9, 49FxC9, MKbOq9, l5l04W,
// C3051e, cBqVvC, 8E_SH6, taBQjS), most sights within 3 cm. Frame: `u` from the road to the east, `v` from the bank behind down to the car park.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { letterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { boardWall, closedShutters } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, object, openGlazing, plank, polygonSurface, sawnBoard, segment, setDoor } from "../primitives.js";
import { roofStack, roofWindow } from "../roofFittings.js";

const COS = 0.90851, SIN = 0.41787;
export const kerbHouseAt = (u, v) => [COS * u + SIN * v, -SIN * u + COS * v];
const inFrame = (x, z) => [COS * x - SIN * z, SIN * x + COS * z];
/** Walls: west, east, north, south; back of the porch under the terrace, side of its room; levels of the terrace and of the balcony; top of the render. */
const W = -73.36, E = -63.72, N = 2.3, S = 8.68, PORCH = 9.88, ROOM = -67.6, DECK = 55.6, UPPER = 58.55, BOARDS = 60.48;
/** Edge of the terrace from the west corner of the house to the landing of the stair, then the foot of its guard. */
const EDGE = [[W, S], [-73.18, 11.9], [-71.66, 12.92], [-67.32, 13.42], [-63.62, 9.8], [-62.58, 9.3]], FOOT = [-62.55, 6.1, 53.8];
const GREY = 0xa1998e, PLINTH = 0x7b756f, CREAM = 0xe6d8b6, HONEY = 0xc28c46, JOINERY = color(0xb8743c).multiplyScalar(1.6), RED = 0x86402a, ZINC = 0x606a67;
/** Weathered boards of the terrace: silver to the valley, still russet on the road. */
const SILVER = [0x9c8f7e, 0x8a7c6c, 0xa89c8a, 0x7d6c5b], RUSSET = [0x66503f, 0x4d4037, 0x755843, 0x41372f];

const kit = houseKit(kerbHouseAt), point = (u, v, y) => { const [x, z] = kerbHouseAt(u, v); return [x, y, z]; };
const north = (x, z) => 0.1848 * x + 0.3663 * z + 61.1101, south = (x, z) => -0.1442 * x - 0.3486 * z + 65.8977;
const roofAt = (u, v) => { const [x, z] = kerbHouseAt(u, v); return Math.min(north(x, z), south(x, z)); }, under = (u, v) => roofAt(u, v) - 0.12;
const ridge = (u) => { let [a, b] = [4, 8]; for (let k = 0; k < 40; k++) { const m = (a + b) / 2, [x, z] = kerbHouseAt(u, m); if (north(x, z) < south(x, z)) a = m; else b = m; } return a; };
const tone = (shade, k) => color(shade).multiplyScalar(0.86 + 0.07 * ((k * 7) % 5));

/** Boards of a gable round its panes: `panes` = [from, to, foot, head at `from`, head at `to`], from north to south. */
function gable(e, u, panes) {
  const at = (t) => t - N, roof = (t) => under(u, t + N) - 0.03, cuts = [N, ...panes.flatMap(([a, b]) => [a, b]), S], look = { width: 0.13, seed: 7, spread: 0.22, back: null, tight: true };
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [at(cuts[k - 1]), at(cuts[k])], pane = panes.find(([p]) => p === cuts[k - 1]);
    if (!pane) { boardWall(e, a, b, () => BOARDS, roof, color(HONEY).multiplyScalar(1.25), look); continue; }
    const [, , foot, h0, h1] = pane, head = (t) => mix(h0, h1, (t - a) / (b - a));
    boardWall(e, a, b, () => BOARDS, () => foot, color(HONEY).multiplyScalar(1.25), look);
    boardWall(e, a, b, head, roof, color(HONEY).multiplyScalar(1.25), look);
    facadePanel(e, "glass", a, b, foot, foot, h0, h1, color(0x5f6f78), -0.05);
    const frame = [[a, foot], [b, foot], [b, h1], [a, h0]];
    for (let q = 0; q < 4; q++) beam("timber", e.at(...frame[q], 0.01), e.at(...frame[(q + 1) % 4], 0.01), 0.075, color(HONEY).multiplyScalar(1.4), false, 0.09);
  }
}

function west() {
  const e = kit.wall([W, N], [W, S], -1, under, all([BOARDS, "roughcast", GREY]), { ridge: ridge(W) }), v = (t) => t - N;
  gable(e, W, [[4.72, 6.0, 60.68, 61.0, 61.5], [6.3, 7.62, 60.68, 61.5, 61.02]]);
  fixtureBox(e, "timber", e.len / 2, BOARDS - 0.02, 0.05, e.len, 0.16, 0.07, color(HONEY).multiplyScalar(1.3));
  openGlazing(e, v(4.86), 59.66, 0.5, 0.86, JOINERY);
  fixtureBox(e, "plaster", v(4.87), 59.1, 0.07, 1.38, 0.08, 0.2, 0xc9c1b0);
  openGlazing(e, v(6.75), 55.22, 0.09, 0.36, 0x4a4642, true);
  // Kerb of cast concrete along the foot of the wall.
  for (const [a, b] of [[[2.95, 54.28], [6.0, 53.92]], [[6.0, 53.92], [8.3, 53.3]]]) beam("aged", point(W - 0.12, a[0], a[1] - 0.36), point(W - 0.12, b[0], b[1] - 0.36), 0.24, 0xb4b0a6, false, 0.72);
  // Pipes of the two gutters, down both corners.
  const p = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.05, 0x9ba4a5, true); };
  p(point(W - 0.12, 1.86, roofAt(W, 1.9) - 0.14), point(W - 0.09, N + 0.12, 60.15), point(W - 0.09, N + 0.12, ground(...kerbHouseAt(W - 0.1, N + 0.1))));
  p(point(W - 0.12, 10.5, roofAt(W, 10.45) - 0.16), point(W - 0.09, S - 0.1, 59.85), point(W - 0.09, S - 0.1, ground(...kerbHouseAt(W - 0.1, S - 0.1))));
}

function back() {
  const e = kit.wall([W, N], [E, N], 1, under, all([56.5, "roughcast", PLINTH], [99, "roughcast", GREY]));
  openGlazing(e, -70.92 - W, 57.97, 0.72, 0.52, JOINERY);
  fixtureBox(e, "plaster", -70.92 - W, 57.6, 0.08, 1.12, 0.1, 0.2, 0xb9b1a0);
}

function east() {
  // The dark foot follows the way up to the bank.
  const e = kit.side([E, N], [E, S], 1), line = (t) => mix(56.5, 55.35, (t - N) / (S - N)), foot = (t) => ground(...kerbHouseAt(E + 0.15, t)) - 0.25;
  for (let k = 0; k < 8; k++) {
    const [a, b] = [mix(N, S, k / 8), mix(N, S, (k + 1) / 8)];
    facadePanel(e, "roughcast", a - N, b - N, foot(a), foot(b), line(a), line(b), color(PLINTH));
  }
  facadePanel(e, "roughcast", 0, e.len, line(N), line(S), BOARDS, BOARDS, color(GREY));
  gable(e, E, [[6.15, 7.5, 61.05, 61.7, 61.7]]);
  fixtureBox(e, "timber", e.len / 2, BOARDS - 0.02, 0.05, e.len, 0.16, 0.07, color(HONEY).multiplyScalar(1.3));
  letterBox(e, 4.95 - N, 55.12, 0, { wide: 0.5, high: 0.3, deep: 0.26, shade: 0x1f6b48 });
}

/** Little fir sawn in a board, between the bars of the balcony. */
function fir() {
  const right = [[0.09, -0.5], [0.09, -0.4], [0.5, -0.4], [0.26, -0.14], [0.4, -0.14], [0.2, 0.12], [0.3, 0.12], [0, 0.5]];
  return sawnBoard(new T.Shape([...right, ...right.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map((p) => new T.Vector2(...p))));
}

function balcony(e) {
  const [a, b] = [-72.3 - W, -64.1 - W], OUT = 0.92, red = color(RED).multiplyScalar(2.3), put = (mat, u, y, d, w, h, thick, shade) => fixtureBox(e, mat, u, y, d, w, h, thick, shade), middle = (a + b) / 2;
  for (let k = 0; k < 6; k++) put("timber", middle, UPPER - 0.02, 0.09 + 0.155 * k, b - a, 0.04, 0.148, tone(0x9a7258, k).multiplyScalar(1.6));
  put("timber", middle, UPPER - 0.12, OUT - 0.03, b - a, 0.16, 0.07, red);
  for (const u of [a + 0.35, mix(a, b, 0.28), mix(a, b, 0.54), mix(a, b, 0.78), b - 0.3]) beam("timber", e.at(u, UPPER - 0.2, 0), e.at(u, UPPER - 0.15, OUT - 0.07), 0.13, red, false, 0.18);
  const yaw = Math.atan2(e.normal[0], e.normal[1]), tree = fir(), front = OUT - 0.03, posts = 4, bars = 15;
  for (let k = 0; k <= posts; k++) put("timber", mix(a + 0.04, b - 0.04, k / posts), UPPER + 0.49, front, 0.075, 0.98, 0.075, red);
  for (const [y, h, thick] of [[0.99, 0.05, 0.11], [0.84, 0.045, 0.05], [0.13, 0.045, 0.05]]) put("timber", middle, UPPER + y, front, b - a, h, thick, red);
  for (let k = 0; k < posts; k++) for (let i = 1; i < bars; i++) {
    const u = mix(mix(a + 0.04, b - 0.04, k / posts), mix(a + 0.04, b - 0.04, (k + 1) / posts), i / bars);
    if (i % 5 === 3) { const [x, y, z] = e.at(u, UPPER + 0.485, front); object(tree, "timber", x, y, z, 0.17, 0.62, 0.02, yaw, tone(0xb7bd92, k + i).multiplyScalar(1.7)); } else put("paint", u, UPPER + 0.485, front, 0.02, 0.67, 0.02, 0xd6d2c6);
  }
  for (const u of [a + 0.03, b - 0.03]) {
    for (const [y, h] of [[0.99, 0.05], [0.84, 0.045], [0.13, 0.045]]) put("timber", u, UPPER + y, (front - 0.04) / 2, 0.05, h, front - 0.04, red);
    for (let i = 1; i < 7; i++) put("paint", u, UPPER + 0.485, ((front - 0.04) * i) / 7, 0.02, 0.67, 0.02, 0xd6d2c6);
  }
}

function valley() {
  const e = kit.wall([W, S], [E, S], -1, under, all([BOARDS, "plaster", CREAM], [99, "timber", color(0xc06c34).multiplyScalar(1.75)]), { foot: DECK - 0.25 }), u = (x) => x - W;
  for (const [a, b] of [[-70.8, -69.8], [-67.8, -66.85], [-65.9, -64.9]]) openGlazing(e, u((a + b) / 2), (UPPER + 60.2) / 2, b - a - 0.13, 60.2 - UPPER - 0.12, JOINERY, true);
  openGlazing(e, u(-70.35), (DECK + 57.6) / 2, 1.2, 57.6 - DECK - 0.1, JOINERY, true);
  openGlazing(e, u(-66.75), (DECK + 57.65) / 2, 0.82, 57.65 - DECK - 0.1, JOINERY, true);
  setDoor(e, u(-65.12), DECK, 0.86, 2.05, color(0x8f4e30).multiplyScalar(1.5));
  balcony(e);
  // Beam that carries the deep eave, on its brackets.
  const v = 9.75, y = (x) => roofAt(x, v) - 0.38;
  beam("timber", point(-73.5, v, y(-73.5)), point(-63.05, v, y(-63.05)), 0.2, color(0x5b4030).multiplyScalar(1.4), false, 0.22);
  for (const x of [-73.2, -70.1, -66.9, -63.9]) beam("timber", point(x, S, y(x) - 0.3), point(x, v + 0.14, y(x) - 0.2), 0.18, color(0x6b4a36).multiplyScalar(1.4), false, 0.2);
}

/** Two of the smooth hills of a noise: 0 to 1. */
function patches(x, y) {
  const [a, b] = [Math.floor(x), Math.floor(y)], soft = (k) => k * k * (3 - 2 * k), at = (i, j) => noise(i * 3.71 + j * 11.37 + 2);
  return mix(mix(at(a, b), at(a + 1, b), soft(x - a)), mix(at(a, b + 1), at(a + 1, b + 1), soft(x - a)), soft(y - b));
}

/** Rendered wall in one skin whose paint has come off in patches, showing the dark cement: `worn(u, y)` from 0 to 1 is its share of loss. */
function peeling(e, low, high, worn, from = 0) {
  const { batches } = getBuildingContext(), columns = Math.ceil(e.len / 0.045), top = high - 0.02, base = Math.min(low(0), low(e.len)), [from0, to0] = [Math.max(base + 0.02, 53.15), 54.62], fine = Math.ceil((to0 - from0) / 0.045);
  // Fine rows where the paint has gone, one for the rest: the upper half was painted again.
  const levels = [base, ...Array.from({ length: fine + 1 }, (_, k) => mix(from0, to0, k / fine)), to0 + 0.012, top], rows = levels.length - 1;
  const out = e.along[0] * e.normal[1] - e.along[1] * e.normal[0] > 0, clean = color(CREAM), faded = color(0xdccdaa), bare = color(0x4b4844), old = color(0x9d9484);
  // Corners off the lattice: the edge of a patch is ragged, never a staircase.
  const inside = (i, j) => i > 0 && i < columns && j > 1 && j < rows - 2;
  const spot = (i, j) => {
    const off = (q) => (inside(i, j) ? 0.036 * (noise(i * 5.3 + j * 17.9 + q) - 0.5) : 0), s = (e.len * i) / columns + off(1), y = Math.max(levels[j] + off(2), Math.min(low(s), top)), k = from + s, field = 0.55 * patches(k * 2.1, y * 3.1) + 0.3 * patches(k * 6.3 + 9, y * 7.9) + 0.15 * patches(k * 13 + 4, y * 14), loss = field - 1 + worn(s, y);
    const shade = loss > 0.03 ? bare : loss > 0 ? old : y > to0 + 0.01 ? clean : faded;
    return { p: e.at(s, y, 0), tone: shade.clone().multiplyScalar(0.95 + 0.09 * patches(k * 4.1, y * 2.3)), uv: [k * 0.44, y * 0.39] };
  };
  const grid = Array.from({ length: columns + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => spot(i, j)));
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const c = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]];
    if (c[3].p[1] - c[0].p[1] < 0.004 && c[2].p[1] - c[1].p[1] < 0.004) continue;
    const q = out ? c : [c[1], c[0], c[3], c[2]];
    batches.plaster.blend(q.map((k) => k.p), q.map((k) => k.tone), q.map((k) => k.uv));
  }
}

/** Guard of upright boards from `a` to `b`, [u, v, level of the floor]; rails behind them, flat handrail. */
function boardsGuard(a, b, shades, seed) {
  const e = segment(kerbHouseAt(a[0], a[1]), kerbHouseAt(b[0], b[1]), -1), n = Math.round(e.len / 0.128), y = (s) => mix(a[2], b[2], s / e.len), d = 0.03;
  for (let k = 0; k < n; k++) { const s = (e.len * (k + 0.5)) / n; fixtureBox(e, "timber", s, y(s) + 0.56, d, 0.092, 0.92, 0.024, color(shades[Math.floor(noise(k * 1.7 + seed) * 4)]).multiplyScalar(1.25 + 0.55 * noise(k * 3.1 + seed))); }
  for (const [h, wide, deep] of [[0.24, 0.04, 0.08], [0.86, 0.04, 0.08], [1.05, 0.14, 0.035]]) beam("timber", e.at(0, y(0) + h, wide > 0.1 ? 0 : -0.005), e.at(e.len, y(e.len) + h, wide > 0.1 ? 0 : -0.005), wide, color(shades[1]).multiplyScalar(1.5), false, deep);
  const posts = Math.max(1, Math.round(e.len / 1.7));
  for (let k = 0; k <= posts; k++) { const s = mix(0.05, e.len - 0.05, k / posts); fixtureBox(e, "timber", s, y(s) + 0.47, -0.06, 0.07, 1.1, 0.07, color(shades[3]).multiplyScalar(1.2)); }
}

function terrace() {
  const { batches } = getBuildingContext(), plan = (points) => points.map((p) => kerbHouseAt(...p)), side = (k) => segment(kerbHouseAt(...EDGE[k]), kerbHouseAt(...EDGE[k + 1]), -1);
  const floor = [...EDGE, [-62.58, S], [E, S]];
  // Boards of the deck, laid along the house.
  const reach = (v) => { const hits = []; for (let k = 0; k < floor.length; k++) { const [p, q] = [floor[k], floor[(k + 1) % floor.length]]; if ((p[1] - v) * (q[1] - v) < 0) hits.push(mix(p[0], q[0], (v - p[1]) / (q[1] - p[1]))); } return [Math.min(...hits), Math.max(...hits)]; };
  for (let k = 0, wide = 0.145; S + wide * (k + 1) < 13.42; k++) { const v = S + wide * (k + 0.5), [a, b] = reach(v); plank("timber", point(a + 0.02, v, DECK - 0.02), point(b - 0.02, v, DECK - 0.02), wide - 0.008, 0.035, tone(0xa2937f, k)); }
  // Panels under it over the porch, room and landing closed by their walls.
  polygonSurface(plan([[ROOM, PORCH], [ROOM, 13.38], EDGE[3], EDGE[4], [E, PORCH]]), batches.plaster, color(0xcfc8b6), () => DECK - 0.34, true);
  const foot = (e) => (s) => { const [x, , z] = e.at(s, 0, 0.15); return ground(x, z) - 0.2; };
  // Room of the ground floor: its lower half has lost its paint on the road.
  const band = (y, middle, half) => Math.max(0, 1 - Math.abs(y - middle) / half), [road, bend, front] = [side(0), side(1), side(2)];
  peeling(road, foot(road), DECK - 0.14, (s, y) => 0.72 * band(y, 53.98, 0.95) * Math.min(1, 0.55 + s / 3));
  peeling(bend, foot(bend), DECK - 0.14, (s, y) => 0.4 * band(y, 53.2, 1.1), 3.3);
  facadePanel(front, "plaster", 0, front.len, foot(front)(0), foot(front)(front.len), DECK - 0.14, DECK - 0.14, color(CREAM));
  closedShutters(front, 2.1, 54.3, 1.04, 1.08, 0xb9a184, { leaves: 2 });
  for (const y of [53.96, 54.64]) for (const s of [-1, 1]) fixtureBox(front, "iron", 2.1 + s * 0.3, y, 0.112, 0.52, 0.04, 0.012, 0x2b2b2a);
  // Pipe of the room, cut under the deck.
  beam("paint", road.at(2.62, 55.12, 0.06), road.at(2.68, foot(road)(2.65), 0.06), 0.055, 0xbcc0be, true);
  // Porch: side of the room with its glazed door, back wall with a door and a small window, up to the stair.
  const flank = segment(kerbHouseAt(-67.36, 13.38), kerbHouseAt(ROOM, PORCH), -1), rear = segment(kerbHouseAt(ROOM, PORCH), kerbHouseAt(-63.62, 9.8), -1), GARDEN = 52.9, cream = color(CREAM);
  facadePanel(flank, "plaster", 0, flank.len, GARDEN - 0.3, GARDEN - 0.3, DECK - 0.34, DECK - 0.34, cream);
  facadePanel(rear, "plaster", 0, rear.len, GARDEN - 0.3, GARDEN - 0.3, DECK - 0.34, DECK - 0.34, cream);
  openGlazing(flank, 2.6, GARDEN + 0.98, 0.92, 1.86, JOINERY, true);
  openGlazing(rear, 0.72, GARDEN + 1.06, 0.78, 2.0, JOINERY, true);
  openGlazing(rear, 2.38, 54.3, 0.3, 0.6, JOINERY);
  // Fascias: one weathered board on its strip of zinc over the room, three boards over the porch.
  for (const [k, e] of [road, bend, front].entries()) {
    fixtureBox(e, "timber", e.len / 2, DECK - 0.05, 0.03, e.len + 0.03, 0.17, 0.05, color(k < 2 ? 0x55443a : 0x7d6c5b).multiplyScalar(1.2));
    fixtureBox(e, "paint", e.len / 2, DECK - 0.165, 0.025, e.len + 0.02, 0.06, 0.05, 0x4c5254);
  }
  const open = side(3), landing = side(4);
  for (let k = 0; k < 3; k++) fixtureBox(open, "timber", open.len / 2, DECK - 0.02 - 0.112 * k, 0.02, open.len, 0.108, 0.05, tone(0x9c8a76, k * 3 + 1).multiplyScalar(1.5));
  facadePanel(landing, "aged", 0, landing.len, GARDEN - 0.3, GARDEN - 0.3, DECK - 0.04, DECK - 0.04, color(0xddd3bd));
  for (const [k, shades] of [RUSSET, RUSSET, SILVER, SILVER, SILVER].entries()) boardsGuard([...EDGE[k], DECK], [...EDGE[k + 1], DECK], shades, k * 13);
  // Stair against the east wall, on its own masonry, and its guard.
  const top = [EDGE[5][1] - 0.32, DECK], middle = (E - 62.58) / 2, wide = -62.58 - E;
  facadePanel(segment(kerbHouseAt(...EDGE[5]), kerbHouseAt(-62.58, top[0]), -1), "aged", 0, 0.32, GARDEN - 0.3, GARDEN - 0.3, DECK - 0.04, DECK - 0.04, color(0xddd3bd));
  boardsGuard([...EDGE[5], DECK], [-62.58, top[0], DECK], SILVER, 67);
  flight({ from: [...kerbHouseAt(middle, top[0]), top[1]], to: [...kerbHouseAt(middle, FOOT[1]), FOOT[2]], width: wide, count: 10, base: 52.6 }, 0xe6dcc4, "aged");
  boardsGuard([-62.6, top[0], DECK], [-62.6, 6.65, mix(DECK, FOOT[2], (top[0] - 6.65) / (top[0] - FOOT[1])) + 0.1], SILVER, 71);
  // Pickets of the garden on the white wall, then down to the house.
  for (const [a, b, low] of [[[-55.55, 40.2], [-51.3, 38.15], 53.05], [[-51.3, 38.1], [-52.5, 34.9], 52.9]]) {
    const f = segment(a, b, -1), n = Math.round(f.len / 0.19);
    for (const h of [0.2, 0.68]) fixtureBox(f, "timber", f.len / 2, low + h, -0.03, f.len, 0.07, 0.04, 0x77706a);
    for (let i = 0; i < n; i++) fixtureBox(f, "timber", (f.len * (i + 0.5)) / n, low + 0.46 + noise(i * 1.3) * 0.05, 0, 0.1, 0.86 + noise(i * 1.3) * 0.1, 0.025, color(noise(i * 2.9) > 0.5 ? 0x9a928a : 0x857d76).multiplyScalar(1.4));
  }
}

function roof() {
  const plan = (...points) => points.map((p) => kerbHouseAt(...p)), [a, b, back, front] = [-73.6, -63.0, 1.88, 10.5];
  roofing([
    [plan([a, back], [b, back], [b, ridge(b)], [a, ridge(a)]), north, "zinc", ZINC],
    [plan([a, ridge(a)], [b, ridge(b)], [b, front], [a, front]), south, "zinc", ZINC],
  ], ([x, , z]) => inFrame(x, z).map((k) => k / 1.6), { fascia: 0x59615f, timber: color(0xc4773a).multiplyScalar(1.9) });
  const lies = (x, z) => Math.min(north(x, z), south(x, z)), place = (u, v) => kerbHouseAt(u, v);
  for (const [u, v, w, h] of [[-71.1, 6.97, 0.94, 1.18], [-66.3, 6.99, 0.94, 1.18], [-67.55, 3.55, 0.5, 0.6]]) roofWindow(place, u, v, (p, q) => lies(...kerbHouseAt(p, q)), w, h);
  const [x, z] = kerbHouseAt(-71.9, 3.4);
  roofStack([x, z], lies(x, z) - 0.3, 63.1, 0.42, Math.atan2(SIN, COS), 0xc9c0ae);
}

export function addKerbHouse() {
  west();
  back();
  east();
  valley();
  terrace();
  roof();
}
