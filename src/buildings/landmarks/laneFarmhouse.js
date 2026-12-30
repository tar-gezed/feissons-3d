// Old farmhouse 172 and the barn behind it, Route du Couvent (BD TOPO 86904): peach front with three green balconies of sawn boards under a boarded half hip,
// render washed out and patched on the lane, barn of rubble under grey boards, rusty and galvanised sheets. Poses of nine panoramas of October 2024 solved
// together, roofs fitted on the IGN LiDAR and drawn from the PCRS, back of the barn seen on photograph 111 of Christmas 2026. The east sides, which nobody has
// photographed, follow logic; clutter left out.
import { color, mix, noise, smooth } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { laneFarmhouseAt } from "../../world/laneFarmhouse.js";
import { weathered } from "../boardFronts.js";
import { leaves, scallops, waveBoard } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { openShutters } from "../facades/helpers.js";
import { flight, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { dryGrass } from "../dryGrass.js";
import { plankDoor, planSides, sawn } from "../planSides.js";
import { beam, box, object, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets } from "../rustySheets.js";
import { steelSheets } from "../steelSheets.js";
import { sash } from "./crossedFarm.js";

/** Plan: house U wide, its back wall JOINT shared with the barn, which is BU wide and ends at N. */
const U = 12.03, JOINT = -6.67, N = -14.6, BU = 14.6, LEAN = -19.6;
const FLOOR = 70.35, UPPER = 72.65, ATTIC = 75.05, EDGE = 1.95, CEILING = 77.15;
const PEACH = color(0xdcb48e), WASHED = color(0xe6d6bd), RUSTY = color(0xcd9c70), CEMENT = color(0x9b958a), WHITE = 0xe6dece, PLASTER = color(0xc9c0a8), DAMP = color(0x8a8268);
const GREEN = color(0x28584c), WORN_GREEN = color(0x4d5e52), BARE = color(0xad9c8e), RED = color(0x9a4024).multiplyScalar(1.35), PINE = color(0xd09a44).multiplyScalar(1.75), BROWN = color(0x7a4228).multiplyScalar(1.35);
const BOARDS = color(0x988468).multiplyScalar(2.3), VERGE = color(0x9a5434).multiplyScalar(1.4), JOIST = color(0x7a4a30).multiplyScalar(1.3), SILVER = color(0xa39a8c).multiplyScalar(2), TAR = color(0x7a5a44).multiplyScalar(1.9), BEAM = color(0x7c6650).multiplyScalar(1.5), OLD = color(0x8b8578).multiplyScalar(1.6), DARK = color(0x6e6254).multiplyScalar(1.55);
const STEEL = 0x636c71, STEEL_RIB = 0x6f797e, GUTTER = 0x66706c;

const f = planSides(laneFarmhouseAt, { across: [0, U], along: [N, 0] }), at = (u, v, y) => { const [x, z] = laneFarmhouseAt(u, v); return [x, y, z]; };
const soil = (u, v) => ground(...laneFarmhouseAt(u, v)), worn = (shade, k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 3.7 + 1.3));
const hole = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.24, ...more });
const south = f.south(0), west = f.west(0), east = f.east(U);

/** Roof of the house, of its barn, and the boarded ceiling under the first. */
const house = (u) => (u < 5.45 ? 75.95 + 0.39 * u : 77.83 - 0.437 * (u - 6)), ceiling = (u) => Math.min(house(u) - 0.24, CEILING);
const barn = (u) => (u < 7.66 ? 76.2 + 0.41 * u : 78.75 - 0.44 * (u - 9)), under = (u) => barn(u) - 0.16;
/** Edge of the roof of the house over the front, cut by its half hip. */
const RIDGE = 5.44, HIP = [3.05, 6.55], BACK = 0.9, edgeAt = (u) => (u < RIDGE ? mix(BACK, EDGE, Math.min(1, (RIDGE - u) / (RIDGE - HIP[0]))) : mix(BACK, EDGE, Math.min(1, (u - RIDGE) / (HIP[1] - RIDGE))));

/** Metres along the ridges and down the slopes, for the pattern of the coverings. */
const down = ([x, , z]) => [(-0.4939 * (x - 93.81) + 0.8695 * (z + 35.53)) / 1.6, (0.8695 * (x - 93.81) + 0.4939 * (z + 35.53)) / 1.6], across = ([x, y, z]) => { const [a, b] = down([x, y, z]); return [b * 0.75, a * 0.7]; };
const blot = (t, y, k) => 0.5 + 0.25 * Math.sin(t * 1.7 + k + 1.3 * Math.sin(y * 1.1 + k)) + 0.25 * Math.sin(y * 2.3 - t * 0.9 + 2 * k);

/** Render of the front: peach, a little faded, damp over the cellar. */
function frontTint(u, y) {
  const c = PEACH.clone().lerp(WASHED, 0.22 * blot(u, y, 1) + 0.35 * smooth(1.9, 0.4, u) * smooth(72.4, 70.6, y));
  return c.lerp(RUSTY, 0.12 * smooth(0.55, 1, blot(u, y, 4)));
}

/** Render on the lane: orange stains under a paler middle, grey-brown with damp towards the ledge and below it. */
function laneTint(v, y) {
  const c = color(0xd6ccb8).lerp(color(0xc2a07e), 0.7 * smooth(0.35, 0.8, blot(v, y, 2)) * smooth(74.6, 72.6, y)), wet = smooth(72.3, 70.4, y + 0.5 * (blot(v * 1.7, y, 5) - 0.5));
  return c.lerp(color(0xa09380), 0.85 * wet).lerp(color(0x7a7566), 0.6 * smooth(0.6, 0.95, blot(v * 1.3, y * 1.6, 7)) * smooth(71.6, 70.2, y));
}

/** Grey render of the barn, browner towards its foot. */
function barnTint(v, y) {
  const c = PLASTER.clone().lerp(DAMP, smooth(74, 73.2, y + 0.45 * Math.sin(v * 1.4)) * (0.6 + 0.4 * blot(v, y, 3)));
  return c.multiplyScalar(0.94 + 0.14 * blot(v * 1.7, y, 5));
}

/** Pale band of paint round an opening, level with the render. */
function surround(s, h, { wide = 0.13, foot = true } = {}) {
  const m = (h.a + h.b) / 2, put = (t, y, w, tall) => s.put("plaster", t, y, 0.005, w, tall, 0.014, WHITE);
  for (const t of [h.a - wide / 2, h.b + wide / 2]) put(t, (h.y0 + h.y1) / 2, wide, h.y1 - h.y0);
  put(m, h.y1 + wide * 0.75, h.b - h.a + 2 * wide, wide * 1.5);
  if (foot) put(m, h.y0 - wide / 2, h.b - h.a + 2 * wide, wide);
}

function front() {
  const doors = [hole(3.98, 4.69, FLOOR + 0.03, 72.1, { solid: true }), hole(9.6, 10.22, FLOOR + 0.03, 72.13, { solid: true }), hole(3.8, 4.6, UPPER + 0.03, 74.55, { solid: true }), hole(3.87, 4.59, ATTIC + 0.03, 76.85, { solid: true })];
  const low = [hole(1.81, 2.51, 71.03, 72.18), hole(6.6, 7.28, 71.13, 72.2)], high = [hole(1.79, 2.57, 73.35, 74.46), hole(6.57, 7.27, 73.4, 74.5)];
  for (const h of [...doors, ...low, ...high]) h.reveal = WHITE;
  south.panel("plaster", 0, U, FLOOR - 0.12, ceiling, PEACH, [...doors, ...low, ...high], [3.7, 7], frontTint);
  // Cellar in grey cement: a wide door, a niche, a barred window.
  const cellar = hole(2.05, 3.85, soil(3, 0.6) + 0.04, 69.6, { depth: 0.11, solid: true }), niche = hole(6.36, 6.92, 68.68, 69.5, { arch: true, rise: 0.16 }), barred = hole(9.92, 11, 69.28, 70.02);
  south.panel("roughcast", 0, U, (u) => soil(u, 0.4) - 0.35, FLOOR - 0.12, CEMENT, [cellar, niche, barred]);
  plankDoor(south, cellar, BROWN, 12);
  south.put("paint", 2.3, 69.32, -0.045, 0.42, 0.26, 0.012, 0x565c5a);
  south.put("paint", 6.64, 69.05, -0.23, 0.6, 0.95, 0.01, 0x1d1b19);
  sash(south, barred, 2, { shade: BROWN });
  for (let k = 0; k < 5; k++) south.put("iron", mix(10, 10.92, k / 4), 69.65, -0.05, 0.018, 0.74, 0.018, 0x4a4742);
  for (const h of doors) { sash(south, h, 1, { shade: PINE, kick: h.y0 > ATTIC ? 0.5 : 0.34 }); surround(south, h, { foot: false }); }
  for (const h of [...low, ...high]) { sash(south, h, 2, { shade: h === low[0] ? BROWN : PINE }); surround(south, h); }
  // Leaves folded back beside the surround of their window: red ones below, louvred ones above.
  const e = south.e, m = (u) => south.map(u);
  for (const h of low) for (const s of [-1, 1]) { const w = (h.b - h.a) / 2, o = 0.13 * s; leaves(e, m(h.a + o), m(h.b + o), h.y0 - 0.02, h.y1 + 0.05, RED, { sides: [s], wide: w }); }
  for (const h of high) for (const side of ["left", "right"]) { const w = (h.b - h.a) / 2, o = side === "left" ? -0.13 : 0.13; openShutters(e, m(side === "left" ? h.a + o : h.b + o - w), m(side === "left" ? h.a + o + w : h.b + o), h.y0 - 0.02, h.y1 + 0.05, GREEN, { sides: side, louvres: true }); }
  // Closed leaves at the end of the balcony, pierced with trefoils.
  for (const s of [-1, 1]) {
    const c = 11.22 + s * 0.2;
    south.put("paint", c, 71.79, 0.028, 0.39, 1.18, 0.04, GREEN);
    for (const v of [-0.3, 0.3]) south.put("paint", c, 71.79 + v, 0.052, 0.27, 0.46, 0.012, worn(GREEN, v + s));
    for (const [x, y] of [[0, 0.09], [-0.045, 0.02], [0.045, 0.02], [0, -0.07]]) south.put("paint", c + x, 72.1 + y, 0.06, 0.034, 0.05, 0.006, 0xb9c4ba);
  }
  surround(south, { a: 10.82, b: 11.62, y0: 71.2, y1: 72.38 });
  // Corners painted white.
  south.put("plaster", 0.2, (FLOOR - 0.12 + 75.72) / 2, 0.006, 0.44, 75.72 - FLOOR + 0.12, 0.016, WHITE);
  south.put("plaster", U - 0.17, (FLOOR - 0.12 + ceiling(U)) / 2, 0.006, 0.34, ceiling(U) - FLOOR + 0.12, 0.016, WHITE);
}

/** Baluster board and edge of a floor, both sawn: right halves in a unit square. */
const balusterBoard = () => sawn([[0, 0.5], [0.5, 0.5], [0.5, 0.42], [0.27, 0.33], [0.13, 0.17], [0.12, 0.02], [0.24, -0.12], [0.5, -0.2], [0.5, -0.25], [0.33, -0.29], [0.28, -0.35], [0.33, -0.41], [0.5, -0.45], [0.5, -0.5], [0, -0.5]]);
const edgeBoard = () => sawn([[0, 0.5], [0.5, 0.5], [0.5, -0.06], [0.45, -0.06], [0.4, 0.02], [0.36, -0.02], [0.3, -0.34], [0.2, -0.46], [0.1, -0.34], [0.05, -0.02], [0, 0.03]]);

/** Side of a balcony along (u, v) `a` to `b`: rails, sawn boards green, bare or red in turn, scalloped edge under the floor. */
function guard(a, b, floor, top, board, edge, seed, drop = 0) {
  const e = f.side(a, b, -1), n = Math.max(2, Math.round(e.len / 0.265)), step = e.len / n, low = floor + 0.1, head = top - 0.05 - drop;
  for (let k = 0; k < n; k++) {
    const own = noise(k * 5.7 + seed), [x, , z] = e.at(step * (k + 0.5), 0, 0), tone = own < 0.44 ? GREEN.clone().lerp(BARE, 0.35 * noise(k + seed * 3)) : own > 0.965 ? color(0x8e3a26) : BARE.clone().lerp(GREEN, 0.14 * noise(k * 2 + seed)).multiplyScalar(0.86 + 0.24 * noise(k * 3 + seed));
    object(board, "paint", x, (low + head) / 2, z, step * 0.985, head - low, 0.026, e.yaw, tone);
  }
  beam("paint", e.at(-0.02, top - 0.03 - drop, 0), e.at(e.len + 0.02, top - 0.03 - drop, 0), 0.1, worn(GREEN, seed), false, 0.055);
  beam("paint", e.at(0, floor + 0.075, 0), e.at(e.len, floor + 0.075, 0), 0.06, worn(GREEN, seed + 1), false, 0.05);
  const m = Math.max(1, Math.round(e.len / 0.5));
  for (let k = 0; k < m; k++) { const [x, , z] = e.at((e.len * (k + 0.5)) / m, 0, 0.022); object(edge, "paint", x, floor - 0.115, z, e.len / m, 0.25, 0.024, e.yaw, worn(GREEN, k + seed * 2)); }
}

/** Floor on its joists, from `a` to `b`, `deep` before the wall. */
function deck(a, b, floor, deep, shade) {
  const n = Math.round((b - a) / 0.85), m = Math.round(deep / 0.18);
  for (let k = 0; k < m; k++) south.put("timber", (a + b) / 2, floor - 0.022, (deep * (k + 0.5)) / m, b - a, 0.044, deep / m - 0.006, worn(shade, k + floor));
  for (let k = 0; k <= n; k++) beam("timber", south.point(mix(a + 0.1, b - 0.1, k / n), floor - 0.1, -0.05), south.point(mix(a + 0.1, b - 0.1, k / n), floor - 0.1, deep - 0.03), 0.11, worn(JOIST, k * 1.3 + a), false, 0.1);
}

function balconies() {
  const board = balusterBoard(), edge = edgeBoard(), post = (u, v, y0, y1, shade = GREEN) => beam("paint", at(u, v, y0), at(u, v, y1), 0.085, shade);
  // First floor: its right part newer and a little lower, held at the step by an oblique arm.
  deck(1.63, 7.9, UPPER, 0.8, JOIST);
  guard([1.63, 0.8], [4.77, 0.8], UPPER, 73.47, board, edge, 3);
  guard([4.77, 0.8], [7.9, 0.8], UPPER, 73.47, board, edge, 11, 0.08);
  guard([1.63, 0.03], [1.63, 0.8], UPPER, 73.47, board, edge, 5);
  guard([7.9, 0.8], [7.9, 0.03], UPPER, 73.47, board, edge, 7, 0.08);
  for (const u of [1.63, 4.77, 7.9]) { post(u, 0.8, UPPER - 0.02, 73.5); beam("paint", at(u, 0.74, 73.47), at(u, 1.05, 73.62), 0.055, GREEN, false, 0.05); }
  beam("timber", at(6.05, 0.1, FLOOR), at(6.5, 0.7, UPPER - 0.16), 0.11, SILVER);
  // Garret.
  deck(3.42, 5.07, ATTIC, 0.85, JOIST);
  guard([3.42, 0.85], [5.07, 0.85], ATTIC, 75.95, board, edge, 17);
  guard([3.42, 0.03], [3.42, 0.85], ATTIC, 75.95, board, edge, 19);
  guard([5.07, 0.85], [5.07, 0.03], ATTIC, 75.95, board, edge, 23);
  for (const u of [3.42, 5.07]) post(u, 0.85, ATTIC - 0.02, 75.99);
  // Ground floor: thin square bars, grey and green, from the stair to the last window.
  const V = 0.95, end = 12.3;
  deck(1.88, end, FLOOR, V, SILVER);
  const bars = (a, b, seed) => {
    const e = f.side(a, b, -1), n = Math.round(e.len / 0.185);
    for (const [y, w, t] of [[71.17, 0.09, 0.05], [70.98, 0.04, 0.045], [70.48, 0.045, 0.05]]) beam("paint", e.at(0, y, 0), e.at(e.len, y, 0), w, worn(WORN_GREEN, y + seed), false, t);
    for (let k = 0; k < n; k++) beam("paint", e.at((e.len * (k + 0.5)) / n, 70.48, 0), e.at((e.len * (k + 0.5)) / n, 70.98, 0), 0.03, noise(k * 4.1 + seed) < 0.45 ? worn(GREEN, k) : worn(BARE, k).lerp(color(0xc9c6bc), 0.4));
    const m = Math.max(1, Math.round(e.len / 0.5));
    for (let k = 0; k < m; k++) { const [x, , z] = e.at((e.len * (k + 0.5)) / m, 0, 0.022); object(edge, "paint", x, FLOOR - 0.115, z, e.len / m, 0.25, 0.024, e.yaw, worn(WORN_GREEN, k + seed * 2)); }
  };
  bars([1.88, V], [8.9, V], 1);
  bars([8.9, V], [end, V], 2);
  bars([end, V], [end, 0.03], 3);
  for (const [u, dark] of [[1.88], [5.29], [8.9, true], [end, true]]) post(u, V, FLOOR - 0.02, 71.26, dark ? GREEN : WORN_GREEN);
  for (const u of [5.3, 8.9, 11.9]) beam("timber", at(u, -0.02, FLOOR - 0.95), at(u, V - 0.12, FLOOR - 0.15), 0.1, worn(JOIST, u));
  board.dispose();
  edge.dispose();
}

/** Rendered stair from the lane up to the balcony, its rail of green bars. */
function stair() {
  const top = 1.88, foot = -0.24, V = 0.95, low = soil(foot - 0.3, 0.5), steps = 10;
  flight({ from: [...laneFarmhouseAt(top, V / 2), FLOOR], to: [...laneFarmhouseAt(foot, V / 2), low], width: V, count: steps, base: (s) => soil(top - s, V) - 0.3 }, 0xa59d8e, "roughcast", "aged");
  f.east(top).panel("roughcast", 0.02, V, (v) => soil(top + 0.3, v) - 0.3, FLOOR - 0.045, 0xa59d8e);
  const level = (u) => mix(low, FLOOR, (u - foot) / (top - foot)), p = (u, h) => at(u, V - 0.05, level(u) + h);
  for (const [h, w] of [[0.9, 0.07], [0.72, 0.035], [0.16, 0.04]]) beam("paint", p(0.05, h), p(top, h), w, worn(GREEN, h * 9), false, 0.045);
  for (let k = 1; k < 10; k++) { const u = mix(0.05, top, k / 10); if (k !== 4) beam("paint", p(u, 0.16), p(u, 0.72), 0.03, k % 3 ? worn(BARE, k) : GREEN); }
  for (const u of [0.05, 0.72]) beam("paint", at(u, V - 0.05, level(u) - 0.1), p(u, 0.98), 0.075, worn(GREEN, u));
}

/** Wall on the lane: the house, then the barn under its leaning boards. */
function lane() {
  const window = hole(-3.28, -2.31, 70.98, 72.41, { depth: 0.3, reveal: PLASTER }), sill = soil(-0.5, -9.4) + 0.12, door = hole(-10.17, -8.67, sill + 0.02, 73.32, { depth: 0.11, solid: true, arch: "flat", rise: 0.16, reveal: PLASTER });
  west.panel("plaster", JOINT, 0, (v) => mix(70.55, 70.95, v / JOINT), ceiling(0), PEACH, [window], [], laneTint);
  west.panel("plaster", JOINT, 0, (v) => soil(-0.4, v) - 0.35, (v) => mix(70.55, 70.95, v / JOINT), PEACH, [], [], laneTint);
  beam("plaster", west.point(JOINT, 70.95, 0), west.point(0, 70.55, 0), 0.05, 0xb59d86, false, 0.03);
  // Bed of dead stems along the foot, behind a strip of old sheet.
  for (let k = 0; k < 9; k++) { const [p, q] = [k, k + 1].map((i) => { const v = mix(-6.3, -0.75, i / 9); return at(-0.44 - 0.02 * noise(i), v, soil(-0.44, v)); }); beam("aged", [p[0], p[1] + 0.02, p[2]], [q[0], q[1] + 0.02, q[2]], 0.035, worn(0x958f80, k), false, 0.26); }
  dryGrass(getBuildingContext().batches.standingGrass, 900, (random) => { const v = mix(-6.2, -0.8, random()), u = -0.06 - 0.34 * random(); return at(u, v, soil(u, v) - 0.01); }, 172, 0.5, [0x7a5a44, 0x8c6a4c, 0x5e4838, 0xa08462, 0x6e6246]);
  west.put("plaster", -0.21, (70.55 + ceiling(0)) / 2, 0.006, 0.43, ceiling(0) - 70.55, 0.016, WHITE);
  sash(west, window, 2, { shade: BROWN });
  west.put("stone", -2.795, 70.94, 0.05, 1.25, 0.08, 0.22, 0xb1aa9c);
  // Turquoise frames, white panels.
  for (const s of [-1, 1]) {
    const w = 0.485, c = s < 0 ? window.a - 0.02 - w / 2 : window.b + 0.02 + w / 2, y = (window.y0 + window.y1) / 2, h = window.y1 - window.y0;
    west.put("paint", c, y, 0.045, w - 0.12, h - 0.1, 0.028, 0xd8dcd4);
    for (const t of [-1, 1]) west.put("paint", c + t * (w / 2 - 0.035), y, 0.05, 0.07, h, 0.045, 0x3c8a78);
    for (const t of [-1, 0.12, 1]) west.put("paint", c, y + t * (h / 2 - 0.04), 0.05, w - 0.14, 0.08, 0.045, 0x3c8a78);
    for (const [x, t] of [[0, 0.37], [-0.05, 0.31], [0.05, 0.31], [0, 0.25]]) west.put("paint", c + x, y + t, 0.0615, 0.03, 0.04, 0.004, 0x46635c);
  }
  // Long crack filled with cement.
  const crack = [[-2.41, 76.3], [-2.38, 75.7], [-2.2, 75.2], [-2.12, 74.6], [-1.94, 74.1], [-1.98, 73.5], [-1.9, 73]];
  for (let k = 1; k < crack.length; k++) { const [p, q] = [crack[k - 1], crack[k]], w = 0.018 + 0.02 * noise(k); if (p[1] < ceiling(0)) seam(west, p, q, w); }
  // Barn: ragged head of the wall, boards leaning over it as far as the purlin.
  const head = [[N, 76.06], [-12.9, 75.8], [-11, 75.6], [-8.3, 75.4], [-7.3, 75.65], [JOINT, 75.75]], top = (v) => { const i = Math.max(1, head.findIndex(([t]) => t >= v - 1e-6)), [a, b] = [head[i - 1], head[i]]; return mix(a[1], b[1], (v - a[0]) / (b[0] - a[0])); };
  west.panel("roughcast", N, JOINT, (v) => soil(-0.4, v) - 0.35, (v) => Math.min(top(v), under(0) - 0.02), PLASTER, [door], head.slice(1, -1).map(([v]) => v), barnTint);
  boardLeaf(west, door, 9);
  west.put("aged", (door.a + door.b) / 2 + 0.3, sill - 0.12, 0.33, 2.5, 0.28, 0.66, 0xb3ada0);
  west.put("timber", -13.05, 74.38, 0.004, 1.5, 0.12, 0.03, SILVER);
  // Uneven boards lean from the head of the wall over to the purlin.
  const purlin = under(-0.85) - 0.13, count = Math.round((JOINT - N) / 0.2);
  for (let k = 0; k < count; k++) { const v = N + 0.12 + 0.2 * k, lean = 0.16 + 0.12 * noise(k * 3.1); plank("timber", at(0.06, v, top(v) - 0.05), at(-0.8, Math.min(v + lean, JOINT), purlin + 0.02), 0.185 + 0.03 * noise(k * 5), 0.026, worn(k % 4 === 1 ? SILVER : TAR, k * 1.7)); }
  beam("timber", at(-0.85, N - 0.4, purlin), at(-0.85, JOINT + 0.05, purlin), 0.12, BEAM, true);
  // Rain pipe at the corner, dark then white.
  for (const [a, b, shade, r] of [[[-1.1, 0.1, 75.36], [-0.62, -0.3, 75.05], 0x4c565c, 0.042], [[-0.62, -0.3, 75.05], [-0.09, -0.55, 74.85], 0x4c565c, 0.042], [[-0.09, -0.55, 74.87], [-0.09, -0.55, 71.72], 0x4c565c, 0.045], [[-0.09, -0.55, 71.72], [-0.09, -0.55, soil(-0.09, -0.55) + 0.06], 0xd4d4ce, 0.045]]) beam("paint", at(...a), at(...b), r, shade, true);
  for (const y of [74.1, 71.72, 69.7]) west.put("paint", -0.55, y, 0.05, 0.13, 0.03, 0.1, 0x5c6062);
}

/** Strip of cement on a wall, `w` wide, between two of its points. */
function seam(s, [a, y0], [b, y1], w) {
  const { roughcast, plaster } = getBuildingContext().batches, p = [[a + w, y0], [a - w, y0], [b - w, y1], [b + w, y1]];
  const [o, e, d] = [s.point(a, y0, 0), s.point(a + 1, y0, 0), s.point(a, y0, 1)], turned = (e[2] - o[2]) * (d[0] - o[0]) - (e[0] - o[0]) * (d[2] - o[2]) < 0;
  const list = p.map(([t, y]) => s.point(t, y, 0.008)), uv = p.map(([t, y]) => [t * 0.44, y * 0.39]);
  if (turned) { list.reverse(); uv.reverse(); }
  (roughcast ?? plaster).quad(...list.reverse(), color(0xa29c90), uv.reverse());
}

/** Old door of silvered planks under its low arch, on two strap hinges. */
function boardLeaf(s, h, n) {
  const w = (h.b - h.a) / n, low = h.y1 - h.rise * 0.6;
  s.put("paint", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, -0.112, h.b - h.a, h.y1 - h.y0, 0.01, 0x1a1816);
  for (let k = 0; k < n; k++) s.put("timber", h.a + w * (k + 0.5), (h.y0 + low) / 2, -0.075 + 0.008 * (k % 2), w - 0.012, low - h.y0, 0.045, worn(color(0x8c96a2).multiplyScalar(1.5), k * 2.3));
  for (const y of [h.y0 + 0.55, h.y0 + 1.75]) s.put("iron", h.a + 0.55, y, -0.044, 1, 0.05, 0.012, 0x3a3835);
}

/** Boarded ceiling under the overhangs, its wavy verge boards, the gutters. */
function eaves() {
  const { boards } = getBuildingContext().batches, W = -1.08, E = 14.03, back = JOINT + 0.3, wave = waveBoard();
  const sheet = (list) => { const c = skyward(list.map(([u, v]) => at(u, v, ceiling(u)))).reverse(); boards.quad(...c, BOARDS, c.map(([x, , z]) => [(-0.4939 * x + 0.8695 * z) * 1.0, 0.8695 * x + 0.4939 * z])); };
  // Boards laid along the front, one length to the ridge.
  for (const [a, b] of [[W, 0], [U, E]]) sheet([[a, back], [b, back], [b, EDGE], [a, EDGE]]);
  for (const [a, b] of [[0, 3.7], [3.7, 7], [7, U]]) sheet([[a, 0], [b, 0], [b, EDGE], [a, EDGE]]);
  const verge = [[W, house(W)], [HIP[0], house(HIP[0])], [HIP[1], house(HIP[1])], [E, house(E)]];
  for (let k = 1; k < verge.length; k++) {
    const [p, q] = [verge[k - 1], verge[k]];
    if (k !== 2) plank("paint", at(p[0], EDGE + 0.04, p[1] + 0.01), at(q[0], EDGE + 0.04, q[1] + 0.01), 0.03, 0.085, 0x8b9294);
    plank("timber", at(p[0], EDGE + 0.02, p[1] - 0.12), at(q[0], EDGE + 0.02, q[1] - 0.12), 0.03, 0.17, worn(VERGE, k));
    scallops(wave, at(p[0], EDGE - 0.012, p[1] - 0.17), at(q[0], EDGE - 0.012, q[1] - 0.17), 0.2, VERGE);
  }
  wave.dispose();
  // Fascia and gutters of both eaves and of the half hip.
  for (const [u, s] of [[W, -1], [E, 1]]) {
    beam("timber", at(u, back, house(u) - 0.13), at(u, EDGE, house(u) - 0.13), 0.035, VERGE, false, 0.2);
    beam("paint", at(u + s * 0.08, back, house(u) - 0.1), at(u + s * 0.08, EDGE + 0.02, house(u) - 0.1), 0.06, GUTTER, true);
  }
  beam("paint", at(HIP[0] - 0.05, EDGE + 0.1, house(HIP[0]) - 0.02), at(HIP[1] + 0.05, EDGE + 0.1, house(HIP[1]) - 0.02), 0.06, GUTTER, true);
}

/** Bar against the snow across the sheets, on its small feet. */
function snowBar(place, d, from, to, shade) {
  beam("paint", place(d, from, 0.11), place(d, to, 0.11), 0.045, shade);
  for (let t = from + 0.2; t < to; t += 1.25) plank("paint", place(d - 0.16, t, 0.03), place(d + 0.02, t, 0.1), 0.035, 0.02, shade);
}

function roofs() {
  const { paint } = getBuildingContext().batches, start = JOINT + 0.35, long = EDGE - start;
  // House: rust on the lane side, pale sheets with rusty streaks on the other.
  const lee = (d, t, h) => { const u = RIDGE - d; return at(u, Math.min(start + t, edgeAt(u)), house(u) + h); }, day = (d, t, h) => { const u = RIDGE + d; return at(u, Math.min(start + t, edgeAt(u)), house(u) + h); };
  const grey = (d, t) => 0.12 + 0.3 * noise(Math.floor(t / 0.42) * 3.3) * (0.5 + 0.5 * Math.sin(d * 1.7 + t)), orange = (d, t) => 0.93 - 0.85 * smooth(0.62, 0.8, noise(Math.floor(t / 0.31) * 7.1 + 2)) * smooth(0.5, 1.6, d) * (0.45 + 0.55 * noise(Math.floor(d / 1.9) * 5.3 + Math.floor(t / 0.31)));
  rustySheets(lee, RIDGE + 1.12, long, { seed: 172, bare: grey, breaks: [RIDGE - HIP[0]] });
  rustySheets(day, 14.08 - RIDGE, long, { seed: 31, bare: orange, zinc: 0x9a9d99, breaks: [HIP[1] - RIDGE] });
  const [a, b, c] = [[HIP[0], EDGE + 0.04], [HIP[1], EDGE + 0.04], [RIDGE, BACK]].map(([u, v]) => at(u, v, house(u) + 0.004)), flip = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0;
  paint.tri(...(flip ? [a, c, b] : [a, b, c]), color(STEEL), [[0, 0], [1, 0], [0, 1]]);
  for (const p of [HIP[0], HIP[1]]) plank("paint", at(RIDGE, BACK, house(RIDGE) + 0.03), at(p, EDGE, house(p) + 0.03), 0.2, 0.02, 0x7a868e);
  for (const s of [-1, 1]) paint.quad(...skyward([at(RIDGE, start, house(RIDGE) + 0.05), at(RIDGE, BACK, house(RIDGE) + 0.05), at(RIDGE + s * 0.2, BACK + 0.1, house(RIDGE + s * 0.2) + 0.03), at(RIDGE + s * 0.2, start, house(RIDGE + s * 0.2) + 0.03)]), color(0x747c7c));
  snowBar(lee, 5.75, 0.6, long - 0.3, 0x3f4343);
  snowBar(day, 3.1, 0.9, long - 0.4, 0x4c5252);
  snowBar(day, 5.9, 0.9, long - 0.4, 0x4c5252);
  // Barn: galvanised sheets, one clear brown one, a rusty strip along the east eave.
  const n = N - 0.5, s = -5.4, r = 7.66, w = -1.2, e = 15.75, covers = [], piece = (u0, u1, v0, v1, shade) => covers.push([[at(u0, v0, 0), at(u1, v0, 0), at(u1, v1, 0), at(u0, v1, 0)].map(([x, , z]) => [x, z]), (x, z) => barn(0.8695 * (x - 93.81) + 0.4939 * (z + 35.53)), "paint", shade]);
  piece(w, r, n, -10.05, STEEL);
  piece(w, 3, -10.05, -9.1, STEEL);
  piece(3, 6.6, -10.05, -9.1, 0x7d7058);
  piece(6.6, r, -10.05, -9.1, STEEL);
  piece(w, r, -9.1, s, STEEL);
  piece(r, 14.1, n, s, STEEL);
  for (let k = 0; k < 11; k++) piece(14.1, e, mix(n, s, k / 11), mix(n, s, (k + 1) / 11), color(k % 5 === 4 ? 0x6a6a64 : 0x4f3a31).multiplyScalar(0.85 + 0.35 * noise(k * 3.1)));
  roofing(covers, down, { fascia: 0x6a5c4e, timber: BEAM, gutters: GUTTER });
  const barnWest = (d, t, h) => at(r - d, n + t, barn(r - d) + h), barnEast = (d, t, h) => at(r + d, n + t, barn(r + d) + h);
  steelSheets(barnWest, () => r - w, 0.05, s - n - 0.05, { cap: STEEL_RIB, stops: Infinity });
  steelSheets(barnEast, () => 6.4, 0.05, s - n - 0.05, { cap: STEEL_RIB, stops: Infinity, turned: true });
  for (const d of [4.4, 8.1]) snowBar(barnWest, d, 0.7, s - n - 0.5, 0x596164);
  snowBar(barnEast, 4.1, 0.7, s - n - 0.5, 0x596164);
  for (const q of [-1, 1]) paint.quad(...skyward([at(r, n, barn(r) + 0.055), at(r, s, barn(r) + 0.055), at(r + q * 0.2, s, barn(r + 0.2) + 0.04), at(r + q * 0.2, n, barn(r + 0.2) + 0.04)]), color(STEEL_RIB));
}

/** Stacks: rough grey one with its red tiles on the lane side, brick one under a slab on the other. */
function chimneys() {
  const yaw = south.e.yaw, tall = laneFarmhouseAt(0.95, -3.9), brick = laneFarmhouseAt(11, -4.2), put = ([x, z], mat, y0, y1, w, shade) => box(mat, x, (y0 + y1) / 2, z, w, y1 - y0, w, yaw, shade);
  put(tall, "roughcast", 76, 79.05, 0.62, 0xb0aa9c);
  put(tall, "paint", 79.05, 79.13, 0.76, 0x8f897c);
  put(tall, "paint", 79.13, 79.32, 0.5, 0x4a2c22);
  put(tall, "paint", 79.32, 79.42, 0.78, 0x84503c);
  put(brick, "roughcast", 75.3, 77.75, 0.52, 0xb0745a);
  put(brick, "paint", 77.75, 77.82, 0.62, 0x6e6a62);
  put(brick, "paint", 77.82, 78.06, 0.4, 0x2a2826);
  put(brick, "paint", 78.06, 78.13, 0.7, 0x6e6a62);
}

/** Walls of the barn on the yards, its gable on the meadow, the tiled lean-to and the shelter for the wood. */
function barnWalls() {
  const north = f.north(N), side = f.east(BU), inner = f.south(JOINT + 0.4), joint = (u) => 74.6 + 0.75 * smooth(4.4, 5.4, u);
  // Gable: old render at the corner of the lane, bare rubble, grey boards as far as the roof with a dark hatch at the top.
  const hatch = { a: 6.05, b: 7.5, y0: 77.7, y1: 78.35 };
  north.panel("roughcast", 0, 1.95, (u) => soil(u, N - 0.4) - 0.35, joint, color(0xb9b09e));
  north.panel("masonry", 1.95, BU, (u) => soil(u, N - 0.4) - 0.35, joint, 0xaba695, [], [4.4, 5.4]);
  north.panel("paint", 0, BU, joint, (u) => under(u) - 0.03, 0x1d1a17, [], [4.4, 5.4, 7.66]);
  weathered(north, 0, BU, (u) => joint(u) - 0.05, (u) => under(u) - 0.02, (k) => ({ shade: () => worn(k % 9 === 4 ? DARK : OLD, k * 2.9) }), { pitch: 0.2, holes: [hatch], out: 0.03, batch: "timber", ragged: 0.08 });
  for (const [v, w] of [[74.95, 0.2], [74.72, 0.17]]) north.put("timber", 6.2, v, 0.05, 2.4, w, 0.04, worn(SILVER, v));
  for (const u of [-0.5, 3.2, 7.66, 11.4, 14.9]) beam("timber", at(u, N - 0.42, under(u) - 0.1), at(u, N + 0.1, under(u) - 0.1), 0.17, worn(BEAM, u));
  // Above the house, and the return of the barn beside it.
  inner.panel("paint", 0, BU, (u) => (u < U + 2 ? house(u) - 0.3 : 74), (u) => under(u) - 0.02, 0x1d1a17, [], [5.44, 7.66, U]);
  weathered(inner, 0, BU, (u) => Math.max(house(Math.min(u, 14)) - 0.1, 74), (u) => under(u) - 0.02, (k) => ({ shade: () => worn(k % 5 === 2 ? DARK : OLD, k * 1.9) }), { pitch: 0.2, out: 0.03, batch: "timber" });
  inner.panel("masonry", U, BU, (u) => soil(u, -5.8) - 0.35, 74.05, 0xaba695);
  // East side: rubble, a barn door, boards under the eave.
  const door = hole(-11.6, -8.9, soil(BU + 0.4, -10.2) + 0.05, soil(BU + 0.4, -10.2) + 2.75, { depth: 0.11, solid: true, reveal: 0xaba695 }), slit = hole(-13.4, -12.9, 71.6, 72.2);
  side.panel("masonry", N, JOINT + 0.4, (v) => soil(BU + 0.4, v) - 0.35, 73.6, 0xaba695, [door, slit]);
  plankDoor(side, door, TAR, 14);
  side.put("paint", -13.15, 71.9, -0.2, 0.5, 0.6, 0.01, 0x1b1a18);
  side.put("timber", -10.25, door.y1 + 0.1, 0.01, 3.1, 0.2, 0.1, BEAM);
  side.panel("paint", N, JOINT + 0.4, 73.6, under(BU) - 0.02, 0x1d1a17);
  weathered(side, N, JOINT + 0.4, 73.55, under(BU) - 0.02, (k) => ({ shade: () => worn(k % 6 === 2 ? DARK : OLD, k * 2.3) }), { pitch: 0.2, out: 0.03, batch: "timber" });
  // East side of the house, in the same peach render.
  const windows = [hole(-4.9, -4.1, 71.1, 72.2, { reveal: WHITE }), hole(-2.2, -1.4, 73.35, 74.4, { reveal: WHITE })], back = hole(-2.3, -1.45, soil(U + 0.5, -1.9) + 0.05, soil(U + 0.5, -1.9) + 1.95, { depth: 0.11, solid: true });
  east.panel("plaster", JOINT, 0, FLOOR - 0.12, ceiling(U), PEACH, windows, [], (v, y) => frontTint(U + v, y));
  east.panel("roughcast", JOINT, 0, (v) => soil(U + 0.4, v) - 0.35, FLOOR - 0.12, CEMENT, [back]);
  for (const h of windows) { sash(east, h, 2, { shade: PINE }); surround(east, h); }
  plankDoor(east, back, BROWN, 6);
  leanTo();
  woodStore(north);
}

/** Lean-to of dark boards under old mossy tiles. */
function leanTo() {
  const a = 7.45, b = 15.1, top = (v) => 75.55 + 0.31 * (v - N), front = f.north(LEAN), left = f.west(a), right = f.east(b), pieces = [], dark = (k) => ({ shade: () => worn(k % 4 === 1 ? OLD : DARK, k * 2.1) });
  const height = (x, z) => top(-0.4939 * (x - 93.81) + 0.8695 * (z + 35.53)), cover = (u0, u1, shade) => pieces.push([[at(u0, N - 0.02, 0), at(u1, N - 0.02, 0), at(u1, LEAN - 0.5, 0), at(u0, LEAN - 0.5, 0)].map(([x, , z]) => [x, z]), height, "tiles", shade]);
  cover(7.25, 9.9, 0xa58a78);
  cover(9.9, 11.1, 0xc27a58);
  cover(11.1, 15.35, 0xa88c7a);
  roofing(pieces, across, { fascia: 0x6a5c4e, timber: BEAM, gutters: false, skip: (p, q) => [p, q].every(([x, z]) => -0.4939 * (x - 93.81) + 0.8695 * (z + 35.53) > N - 0.1) });
  const pane = { a: 11.5, b: 12.4, y0: 72.85, y1: 73.4 }, gate = { a: 8.4, b: 10.2, y0: soil(9.3, LEAN - 0.4) + 0.04, y1: soil(9.3, LEAN - 0.4) + 2.05 };
  for (const [s, p, q, v, holes] of [[front, a, b, () => LEAN, [pane, gate]], [left, LEAN, N, (t) => t, []], [right, LEAN, N, (t) => t, []]]) {
    const base = (t) => (s === front ? soil(t, LEAN - 0.3) : soil(s === left ? a - 0.3 : b + 0.3, t));
    s.panel("paint", p, q, (t) => base(t) - 0.3, (t) => top(v(t)) - 0.14, 0x1b1714, holes.map((h) => ({ ...h, depth: 0.1, solid: true })));
    weathered(s, p, q, (t) => base(t) - 0.02, (t) => top(v(t)) - 0.13, dark, { pitch: 0.19, out: 0.03, holes, batch: "timber" });
  }
  sash(front, { ...pane, depth: 0.08 }, 2, { shade: SILVER, dusty: true });
  plankDoor(front, gate, TAR, 9);
}

/** Split logs along the gable, under a roof of clear sheets on posts. */
function woodStore(north) {
  const a = 1.4, b = 7.2, cover = (u, v) => 73.05 + 0.34 * (v - N), eave = N - 1.55, { paint } = getBuildingContext().batches;
  for (let k = 0; k < 6; k++) { const [p, q] = [mix(a, b, k / 6), mix(a, b, (k + 1) / 6)], c = skyward([at(p, N - 0.03, cover(p, N)), at(q, N - 0.03, cover(q, N)), at(q, eave, cover(q, eave)), at(p, eave, cover(p, eave))]); paint.quad(...c, worn(0x5d5950, k)); }
  for (const u of [a + 0.1, 3.4, 5.3, b - 0.1]) { beam("timber", at(u, eave + 0.12, soil(u, eave) - 0.1), at(u, eave + 0.12, cover(u, eave + 0.12) - 0.09), 0.1, worn(BEAM, u)); beam("timber", at(u, N, cover(u, N) - 0.05), at(u, eave, cover(u, eave) - 0.05), 0.07, worn(BEAM, u + 1)); }
  beam("timber", at(a, eave + 0.12, cover(0, eave) - 0.06), at(b, eave + 0.12, cover(0, eave) - 0.06), 0.08, BEAM);
  const [p, q] = [north.map(a + 0.2), north.map(b - 0.2)].sort((s, t) => s - t), base = (t) => soil(t, N - 1) + 0.02;
  logPile(north.e, p, q, base, (t) => base(t) + 1.15 + 0.1 * Math.sin(t * 2), 1.1, 172, 0xa8a09a, 0.9);
}

export function addLaneFarmhouse() {
  front();
  balconies();
  stair();
  lane();
  eaves();
  roofs();
  chimneys();
  barnWalls();
}
