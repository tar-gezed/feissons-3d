// House 96 with 21, « Montée de la Salette », at the foot of the gravel track: upper storey of rough red-brown boards over beige render, hipped roof of
// salmon tiles, flue climbing the west wall, stair to the front door, terrace over the garage, and before it a new fountain cut in a trunk. Street and
// track fronts from four photographs of December 2026 (3 to 5 pixels of residual), garden side from the panoramas _M9IJ_uT and BbXvGInU (October 2024),
// plan and roof from the PCRS orthophoto and the LiDAR. The north gable, which nothing shows, is plain.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { lappedBoards, scallops, teeth } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { flight, roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { beam, box, facadePanel, fixtureBox, flowerBox, plank, polygonSurface, profile, segment } from "../primitives.js";
import { roofWindow } from "../roofFittings.js";
import { boulder } from "../stonework.js";
import { stillWater, waterJet } from "../trough.js";

/** Walls, eaves, ridge; height of the eaves; foot of the boards; levels of the landing and of the terrace. */
const W = -73.9, E = -66.15, N = -65.95, S = -56.75, EAVES = { w: -74.67, e: -65.33, n: -66.55, s: -56 }, RIDGE = -70, EAVE = 76.5, PITCH = 0.577;
const FOOT = 73.95, LANDING = 71.5, DECK = 71.5, TERRACE = { e: -62.3, n: -63.1, s: -56.2 };
const BEIGE = 0xdcc8a4, WEST = 0xaaa392, PINK = 0xb89076, WHITE = 0xebe8e0, CREAM = 0xe8dcb8, CAST = 0xb0aa9c, TILES = 0xe0946a, BACKING = 0x2a1a12, SOFFIT = 0x3a3032, ZINC = 0x9aa0a0, IRON = 0x737a66;
const RED = color(0x90501c), OAK = color(0xa0683c).multiplyScalar(1.35), LOG = color(0xb8924e).multiplyScalar(1.05), CUT = color(0xa88050), GREY = color(0x6e5a4c).multiplyScalar(1.2);
const sides = planSides((x, z) => [x, z], { across: [W, E], along: [N, S] });
const side = (x) => EAVE + PITCH * (EAVES.e - RIDGE - Math.abs(x - RIDGE)), hip = (z) => EAVE + PITCH * (EAVES.s - z), roof = (x, z) => Math.min(side(x), hip(z));
const low = (x, z) => ground(x, z) - 0.3, hole = (a, b, y0, y1, depth = 0.22, reveal = CREAM) => ({ a, b, y0, y1, depth, reveal });

/** Metal shutters folded shut at the back of the opening `h`, three rows of slots. */
function persienne(f, h) {
  const w = h.b - h.a, d = -h.depth + 0.03, rows = 21;
  f.put("paint", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, d, w, h.y1 - h.y0, 0.03, CREAM);
  for (const s of [1 / 3, 2 / 3]) f.put("paint", h.a + w * s, (h.y0 + h.y1) / 2, d + 0.017, 0.012, h.y1 - h.y0 - 0.04, 0.006, 0x9d9478);
  for (let c = 0; c < 3; c++) for (let k = 0; k < rows; k++) f.put("paint", h.a + (w * (c + 0.5)) / 3, mix(h.y0 + 0.09, h.y1 - 0.09, k / (rows - 1)), d + 0.017, w / 3 - 0.09, 0.013, 0.006, 0x584f3c);
  // Sheet sill, brown casing among the boards.
  f.put("paint", (h.a + h.b) / 2, h.y0 - 0.012, 0.03, w + 0.12, 0.024, 0.16, 0xa9a69c);
  for (const t of [h.a - 0.03, h.b + 0.03]) f.put("timber", t, (h.y0 + h.y1) / 2, 0.045, 0.05, h.y1 - h.y0 + 0.1, 0.07, RED);
  f.put("timber", (h.a + h.b) / 2, h.y1 + 0.03, 0.045, w + 0.11, 0.05, 0.07, RED);
}

/** White band round an opening of the ground floor, wider at its head. */
function surround(f, h, foot) {
  for (const [t, y0, y1, w] of [[h.a - 0.08, foot, h.y1, 0.16], [h.b + 0.08, foot, h.y1, 0.16], [h.a - 0.2, h.y1 - 0.24, h.y1, 0.08], [h.b + 0.2, h.y1 - 0.24, h.y1, 0.08]]) f.put("plaster", t, (y0 + y1) / 2, 0.008, w, y1 - y0, 0.024, WHITE);
}

/** One casement of varnished wood. */
function sash(f, h, solid = 0) {
  const d = -h.depth + 0.05, bar = 0.07, put = (t, y, w, tall) => f.put("timber", t, y, d, w, tall, 0.055, OAK), y0 = h.y0 + solid;
  f.put("glass", (h.a + h.b) / 2, (y0 + h.y1) / 2, d - 0.015, h.b - h.a, h.y1 - y0, 0.012, 0x59666c);
  for (const t of [h.a + bar / 2, h.b - bar / 2]) put(t, (h.y0 + h.y1) / 2, bar, h.y1 - h.y0);
  put((h.a + h.b) / 2, h.y1 - bar / 2, h.b - h.a - 2 * bar, bar);
  put((h.a + h.b) / 2, h.y0 + (bar + solid) / 2, h.b - h.a - 2 * bar, bar + solid);
}

function southFront() {
  const f = sides.south(S), upper = [hole(-72.33, -71.47, 75.2, 76.36), hole(-68.88, -68.02, 75.2, 76.36)], under = () => hip(S) - 0.1, STEP = -67.55;
  const door = hole(-72.3, -71.38, LANDING, 73.9, 0.24, WHITE), window = hole(-68.8, -68.02, 72.42, 73.84, 0.24, WHITE), cellar = hole(-72.2, -71.36, ground(-71.8, S + 0.3) + 0.02, 71.18, 0.16, WHITE);
  const foot = (x) => low(x, S + 0.15), slope = (x) => mix(LANDING, ground(-66.8, -56.2), Math.max(0, (x + 70.05) / 3.2));
  // Pink roughcast up to the stair, beige render over it.
  const pink = (x) => (x < -70.05 ? 72.05 : slope(x) + 0.12);
  const [p, q] = [door.a - 0.16, door.b + 0.16];
  f.panel("roughcast", W, p, foot, pink, PINK);
  f.panel("roughcast", p, q, foot, LANDING, PINK, [cellar]);
  f.panel("roughcast", q, E, foot, pink, PINK, [], [-70.05]);
  f.panel("plaster", W, p, pink, FOOT, BEIGE);
  f.panel("plaster", p, q, LANDING, FOOT, WHITE, [door]);
  f.panel("plaster", q, STEP, pink, FOOT, BEIGE, [window], [-70.05]);
  f.panel("plaster", STEP, E, pink, 73.62, BEIGE);
  f.panel("paint", W, STEP, FOOT, under, BACKING, upper);
  f.panel("paint", STEP, E, 73.62, under, BACKING);
  lappedBoards(f, W + 0.1, STEP, FOOT - 0.03, under, RED, { holes: upper, pitch: 0.19 });
  lappedBoards(f, STEP, E + 0.05, 73.59, under, RED, { pitch: 0.19 });
  f.put("plaster", W + 0.05, (FOOT + under()) / 2, 0.02, 0.1, under() - FOOT, 0.05, 0xc9c2b2);
  for (const h of upper) persienne(f, h);
  surround(f, door, LANDING);
  surround(f, window, window.y0);
  f.put("plaster", (window.a + window.b) / 2, window.y0 - 0.045, 0.06, 1.2, 0.09, 0.2, 0xcfcac0);
  sash(f, window);
  // Shutter folded in the right-hand reveal.
  f.put("paint", window.b - 0.02, (window.y0 + window.y1) / 2, -0.09, 0.025, window.y1 - window.y0 - 0.06, 0.17, CREAM);
  // Front door: old white panels worn to the wood, a light over it.
  const m = (door.a + door.b) / 2, d = -0.17, w = door.b - door.a, put = (y, tall, wide, out, shade, mat = "timber") => f.put(mat, m, y, d + out, wide, tall, 0.04, shade);
  for (const t of [door.a + 0.035, door.b - 0.035]) f.put("timber", t, (door.y0 + door.y1) / 2, d + 0.02, 0.07, door.y1 - door.y0, 0.08, OAK);
  for (const y of [door.y1 - 0.03, 73.5]) put(y, 0.06, w - 0.14, 0.02, OAK);
  f.put("glass", m, 73.68, d, w - 0.14, 0.3, 0.012, 0x66757e);
  put((LANDING + 73.47) / 2, 73.47 - LANDING, w - 0.14, -0.01, OAK);
  const paint = 0xd9d2d2;
  put(72.9, 1.02, w - 0.28, 0.012, paint, "paint");
  for (const y of [72.31, 72.2]) put(y, 0.075, w - 0.2, 0.02, paint, "paint");
  put(71.86, 0.5, w - 0.28, 0.012, paint, "paint");
  f.put("paint", door.a + 0.12, 72.5, d + 0.05, 0.03, 0.14, 0.03, 0x4a443c);
  // Number plate.
  f.put("paint", -71.0, 73.1, 0.012, 0.15, 0.1, 0.012, 0x6a4334);
  for (const t of [cellar.a - 0.055, cellar.b + 0.055]) f.put("plaster", t, (cellar.y0 + cellar.y1) / 2, 0.008, 0.11, cellar.y1 - cellar.y0, 0.024, WHITE);
  f.put("plaster", (cellar.a + cellar.b) / 2, cellar.y1 + 0.05, 0.008, cellar.b - cellar.a + 0.22, 0.1, 0.024, WHITE);
  for (let k = 0; k < 6; k++) f.put("timber", mix(cellar.a, cellar.b, (k + 0.5) / 6), (cellar.y0 + cellar.y1) / 2, -0.12, (cellar.b - cellar.a) / 6 - 0.008, cellar.y1 - cellar.y0, 0.04, color(0xb07c34).multiplyScalar(1.1 + 0.25 * noise(k * 3.1)));
  f.put("paint", (cellar.a + cellar.b) / 2, (cellar.y0 + cellar.y1) / 2, -0.15, cellar.b - cellar.a, cellar.y1 - cellar.y0, 0.02, 0x2a2018);
}

/** Landing, stair in one slab with it, light railing of thin bars. */
function stair() {
  const [a, b, end] = [-72.6, -70.05, -66.85], out = S + 1.05, foot = ground(end, S + 0.6), { batches } = getBuildingContext(), m = S + 0.53;
  box("aged", (a + b) / 2, LANDING - 0.09, m, b - a, 0.18, 1.04, 0, CAST);
  const slope = (x) => mix(LANDING, foot, (x - b) / (end - b)), under = (s) => slope(b + s) - 0.34;
  flight({ from: [b, m, LANDING], to: [end, m, foot], width: 1.04, count: 14, base: (s) => Math.max(under(s), foot - 0.2) }, CAST);
  polygonSurface([[b, S + 0.01], [end, S + 0.01], [end, out], [b, out]], batches.aged, color(0x8f8a7e), (x) => under(x - b), true);
  const rail = (p, q, bars) => {
    beam("iron", [p[0], p[1] + 0.95, p[2]], [q[0], q[1] + 0.95, q[2]], 0.032, IRON);
    for (let k = 0; k <= bars; k++) { const [x, y, z] = p.map((v, i) => mix(v, q[i], k / bars)), post = k === 0 || k === bars; beam("iron", [x, y - 0.03, z], [x, y + 0.94, z], post ? 0.028 : 0.013, IRON); }
  };
  rail([a + 0.04, LANDING, S + 0.04], [a + 0.04, LANDING, out - 0.05], 8);
  rail([a + 0.04, LANDING, out - 0.05], [b, LANDING, out - 0.05], 20);
  rail([b, LANDING, out - 0.05], [end - 0.12, slope(end - 0.12) + 0.06, out - 0.05], 25);
}

function westWall() {
  const f = sides.west(W), under = () => side(W) - 0.1, LINE = 73.1, foot = (z) => low(W - 0.15, z), top = (z) => (z > -57.5 ? 73.6 : z < -63.45 ? 73.35 : LINE);
  const hatches = [hole(-60.1, -59.74, 72.62, 73.02, 0.2, WEST), hole(-63.42, -63.08, 72.55, 72.98, 0.2, WEST)], loft = hole(-64.2, -63.48, 74.75, 75.9, 0.26, color(0xc99a4c).multiplyScalar(1.3)), bands = [[N, -63.45], [-63.45, -57.5], [-57.5, S]];
  for (const [a, b] of bands) {
    const level = top((a + b) / 2);
    f.panel("roughcast", a, b, foot, level, WEST, hatches.filter((h) => (h.a + h.b) / 2 > a && (h.a + h.b) / 2 < b));
    f.panel("paint", a, b, level, under, BACKING, a === N ? [loft] : []);
  }
  lappedBoards(f, N - 0.04, -63.45, 73.32, under, RED, { holes: [loft], pitch: 0.18 });
  lappedBoards(f, -62.66, -57.5, LINE - 0.03, under, RED, { pitch: 0.18 });
  lappedBoards(f, -57.5, S + 0.05, 73.57, under, RED, { pitch: 0.18 });
  for (const h of [...hatches, loft]) f.put("timber", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, -h.depth + 0.02, h.b - h.a, h.y1 - h.y0, 0.03, h === loft ? color(0xc98c3c).multiplyScalar(1.2) : 0x7a4a2c);
  // Flue on the outside of the wall, through the eave, under its slab and its round cowl.
  const [x, z] = [W - 0.19, -63.05], TOP = 78.5;
  box("plaster", x, (LINE - 0.02 + TOP) / 2, z, 0.38, TOP - LINE + 0.02, 0.74, 0, 0xb9b09c);
  box("timber", x, LINE - 0.05, z, 0.44, 0.07, 0.86, 0, GREY);
  box("paint", x, TOP + 0.03, z, 0.62, 0.06, 0.98, 0, 0x6f6c64);
  profile(x, TOP + 0.05, z, [[0.13, 0], [0.13, 0.26], [0.2, 0.3], [0.21, 0.42], [0.16, 0.52], [0.02, 0.56]], 0, "plaster", 0x9c978a, 14);
  // Meter box.
  f.put("paint", -57.35, 71.15, 0.09, 0.5, 0.42, 0.18, 0x959a9a);
  f.put("paint", -57.35, 71.375, 0.1, 0.54, 0.03, 0.22, 0x868b8b);
}

function gardenSide() {
  const f = sides.east(E), under = () => side(E) - 0.1, upper = [hole(-59.5, -58.62, 75.2, 76.36), hole(-63.1, -62.22, 75.2, 76.36)], ways = [hole(-59.85, -58.85, DECK, 73.72, 0.24, WHITE), hole(-63.0, -62.2, DECK, 73.62, 0.24, WHITE)], LINE = 73.62, STEP = -58.4;
  const foot = (z) => low(E + 0.15, z);
  f.panel("plaster", STEP, S, foot, LINE, BEIGE);
  f.panel("plaster", N, STEP, foot, FOOT, BEIGE, ways);
  f.panel("paint", STEP, S, LINE, under, BACKING);
  f.panel("paint", N, STEP, FOOT, under, BACKING, upper);
  lappedBoards(f, STEP, S + 0.06, LINE - 0.03, under, RED, { pitch: 0.19 });
  lappedBoards(f, N - 0.04, STEP, FOOT - 0.03, under, RED, { holes: upper, pitch: 0.19 });
  for (const h of upper) persienne(f, h);
  for (const h of ways) { surround(f, h, DECK); sash(f, h, 0.28); }
  const n = sides.north(N), gable = (x) => side(x) - 0.1;
  n.panel("plaster", W, E, (x) => low(x, N - 0.15), 73.6, BEIGE);
  n.panel("paint", W, E, 73.6, gable, BACKING, [], [RIDGE]);
  lappedBoards(n, W - 0.05, E + 0.05, 73.57, gable, RED, { pitch: 0.19 });
}

/** Terrace of cast concrete over the garage: grey posts, three green pipes, flowers along the edge. */
function terrace() {
  const { batches } = getBuildingContext(), t = TERRACE, at = segment([E, t.s], [t.e, t.s], -1), east = segment([t.e, t.n], [t.e, t.s], 1), north = segment([E, t.n], [t.e, t.n], 1), g = ground(-64.3, t.s + 0.3) + 0.02, gate = { a: 0.55, b: 3.15 };
  polygonSurface([[E, t.n], [t.e, t.n], [t.e, t.s], [E, t.s]], batches.aged, color(0xb8ab94), () => DECK);
  const panel = (e, a, b, y0, y1, shade = BEIGE) => facadePanel(e, "plaster", a, b, y0(a), y0(b), y1, y1, color(shade)), foot = (e) => (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.3; };
  panel(at, 0, gate.a, foot(at), DECK - 0.18);
  panel(at, gate.b, at.len, foot(at), DECK - 0.18);
  panel(at, gate.a, gate.b, () => 71.18, DECK - 0.18);
  for (const e of [east, north]) for (let k = 0; k < 6; k++) panel(e, (e.len * k) / 6, (e.len * (k + 1)) / 6, foot(e), DECK - 0.18);
  for (const e of [at, east, north]) fixtureBox(e, "aged", e.len / 2, DECK - 0.09, 0, e.len + (e === at ? 0 : 0.12), 0.18, 0.12, 0x9c978a);
  // Two leaves of old planks, set back in the wall.
  const inner = segment([E + gate.a, t.s - 0.14], [E + gate.b, t.s - 0.14], -1);
  for (const [u, o] of [[gate.a, 1], [gate.b, -1]]) { const x = E + u; batches.plaster.quad(...(o > 0 ? [[x, g - 0.3, t.s], [x, g - 0.3, t.s - 0.16], [x, 71.18, t.s - 0.16], [x, 71.18, t.s]] : [[x, g - 0.3, t.s - 0.16], [x, g - 0.3, t.s], [x, 71.18, t.s], [x, 71.18, t.s - 0.16]]), color(BEIGE)); }
  polygonSurface([[E + gate.a, t.s - 0.16], [E + gate.b, t.s - 0.16], [E + gate.b, t.s], [E + gate.a, t.s]], batches.plaster, color(BEIGE), () => 71.18, true);
  fixtureBox(inner, "paint", inner.len / 2, (g + 71.18) / 2, -0.02, inner.len, 71.2 - g, 0.02, 0x1c1410);
  for (let k = 0; k < 16; k++) fixtureBox(inner, "timber", ((k + 0.5) * inner.len) / 16, (g + 71.18) / 2, 0.02, inner.len / 16 - (k === 7 ? 0.02 : 0.006), 71.17 - g, 0.04, color(0x7c5238).multiplyScalar(0.95 + 0.4 * noise(k * 4.3)));
  // Posts and pipes.
  const post = (x, z) => { box("aged", x, DECK + 0.49, z, 0.2, 0.98, 0.2, 0, 0xa8a498); box("aged", x, DECK + 1.0, z, 0.27, 0.05, 0.27, 0, 0xb4b0a4); }, edge = t.e - 0.16, front = t.s - 0.14, back = t.n + 0.14;
  const posts = [[E + 0.42, front], [edge, front], [edge, -59.65], [edge, back]];
  for (const p of posts) post(...p);
  const pipes = (a, b) => { for (const y of [0.24, 0.54, 0.86]) beam("paint", [a[0], DECK + y, a[1]], [b[0], DECK + y, b[1]], 0.024, 0x7f9484, true); };
  for (let k = 1; k < posts.length; k++) pipes(posts[k - 1], posts[k]);
  pipes([E + 0.02, front], posts[0]);
  pipes(posts[3], [E + 1.9, back]);
  beam("paint", [E + 1.9, DECK - 0.02, back], [E + 1.9, DECK + 0.88, back], 0.024, 0x7f9484, true);
  const row = segment([edge - 0.3, back], [edge - 0.3, front], 1);
  for (const [u, seed] of [[2.0, 3], [4.6, 9]]) flowerBox(row, u, DECK + 0.08, 0, 0.95, [0xe8641c, 0xf08a24, 0xd8401c], { seed, box: 0x7a4c34 });
}

function covering() {
  const e = EAVES, apex = [RIDGE, e.s - (e.e - RIDGE)], piece = (...ring) => [ring, roof, "tiles", TILES];
  // The courses follow the slope of each face.
  const run = (p, _k, face) => { const flat = Math.abs(face[0][0] - face[1][0]) + Math.abs(face[1][0] - face[2][0]), south = face.every(([x, , z]) => side(x) > hip(z) - 0.01); return flat && south ? [p[0] * 0.44, p[2] * 0.46] : [p[2] * 0.44, p[0] * 0.46]; };
  roofing([piece([e.w, e.n], [RIDGE, e.n], apex, [e.w, e.s]), piece([RIDGE, e.n], [e.e, e.n], [e.e, e.s], apex), piece([e.w, e.s], apex, [e.e, e.s])], run, { fascia: 0x7c4a30, timber: SOFFIT, gutters: false });
  // Scalloped boards under the gutters, zinc gutters.
  const saw = teeth(), brown = color(0x8a5434).multiplyScalar(1.3), y = EAVE - 0.05;
  for (const [a, b] of [[[e.w + 0.02, e.n], [e.w + 0.02, e.s]], [[e.w, e.s - 0.02], [e.e, e.s - 0.02]], [[e.e - 0.02, e.s], [e.e - 0.02, e.n]]]) scallops(saw, [a[0], y - 0.05, a[1]], [b[0], y - 0.05, b[1]], 0.15, brown);
  for (const [a, b] of [[[e.w - 0.06, e.n], [e.w - 0.06, e.s + 0.06]], [[e.w - 0.06, e.s + 0.06], [e.e + 0.06, e.s + 0.06]], [[e.e + 0.06, e.s + 0.06], [e.e + 0.06, e.n]]]) beam("paint", [a[0], EAVE - 0.05, a[1]], [b[0], EAVE - 0.05, b[1]], 0.065, 0x6f7676, true);
  // Ridge and hips, one round tile after the other; finial where they meet.
  const line = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.38); for (let k = 0; k < n; k++) { const p = a.map((v, i) => mix(v, b[i], k / n)), q = a.map((v, i) => mix(v, b[i], (k + 1.06) / n)); beam("tiles", [p[0], p[1] - 0.045, p[2]], [q[0], q[1] - 0.03, q[2]], 0.1, color(TILES).multiplyScalar(0.85 + 0.3 * noise(k * 3.3 + a[0])), true); } }, top = [apex[0], roof(...apex), apex[1]];
  line([RIDGE, top[1], e.n], top);
  for (const x of [e.w, e.e]) line([x, EAVE, e.s], top);
  profile(top[0], top[1] - 0.02, top[2], [[0.13, 0], [0.12, 0.08], [0.05, 0.14], [0.05, 0.24], [0.1, 0.3], [0.1, 0.38], [0.03, 0.44], [0.01, 0.56]], 0, "paint", 0xa8583a, 12);
  // Rendered stack under its mitre of brick, on the garden slope.
  const [cx, cz] = [-68.6, -62.0], head = 80.0;
  box("plaster", cx, (side(cx) - 0.4 + head) / 2, cz, 0.52, head - side(cx) + 0.4, 0.52, 0, 0xd8c8a8);
  box("paint", cx, head + 0.03, cz, 0.66, 0.06, 0.66, 0, 0xb0694c);
  profile(cx, head + 0.05, cz, [[0.42, 0], [0.4, 0.05], [0.2, 0.38], [0.14, 0.42], [0.14, 0.62], [0.17, 0.66], [0.02, 0.68]], Math.PI / 4, "paint", 0xb0644a, 4);
  roofWindow((u, v) => [u, v], -71.05, -65.2, (x) => side(x), 0.6, 0.8);
  // Snow bars on their brackets.
  const bar = (a, b, n) => { const lift = (p, h) => [p[0], roof(...p) + h, p[1]]; beam("paint", lift(a, 0.13), lift(b, 0.13), 0.024, 0x6a5a50, true); for (let k = 0; k < n; k++) { const p = a.map((v, i) => mix(v, b[i], (k + 0.5) / n)); beam("paint", lift(p, -0.01), lift(p, 0.15), 0.03, 0x4c4440); } };
  bar([-73.3, -56.95], [-66.7, -56.95], 5);
  bar([-73.75, -66.2], [-73.75, -57.3], 7);
  bar([-66.25, -66.2], [-66.25, -57.3], 7);
  // Rain pipes: the one of the street corner goes from zinc to brown.
  const pipe = (r, shade, ...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], r, shade, true); }, px = W + 0.07, pz = S + 0.12;
  pipe(0.045, ZINC, [e.w + 0.1, EAVE - 0.1, e.s + 0.05], [px, EAVE - 0.45, pz], [px, 73.85, pz], [px + 0.06, 73.7, pz - 0.05], [px + 0.06, 72.9, pz - 0.05]);
  pipe(0.055, 0x4e3a38, [px + 0.06, 72.95, pz - 0.05], [px + 0.06, ground(px, pz) - 0.05, pz - 0.05]);
  const ex = E - 0.08;
  pipe(0.045, ZINC, [e.e - 0.1, EAVE - 0.1, e.s + 0.05], [ex, EAVE - 0.45, pz], [ex, DECK - 0.3, pz], [ex, ground(ex, pz) - 0.05, pz]);
  pipe(0.045, 0x8f9696, [e.w - 0.05, EAVE - 0.1, e.n + 0.15], [W - 0.09, EAVE - 0.5, N + 0.12], [W - 0.09, ground(W - 0.1, N) - 0.05, N + 0.12]);
}

/** Old shed of boards leaning on the north gable. */
function shed() {
  const [a, b, back] = [W + 0.05, E - 0.05, -68.3], height = (_x, z) => 74.15 + 0.3 * (z - N), f = planSides((x, z) => [x, z], { across: [a, b], along: [back, N] }), old = { wear: true, batch: "timber", pitch: 0.2 };
  for (const [s, p, q] of [[f.west(a), back, N], [f.east(b), back, N], [f.north(back), a, b]]) {
    const level = Math.min(...[p, (p + q) / 2, q].map((t) => (s.e.normal[0] ? ground(s.e.normal[0] < 0 ? a : b, t) : ground(t, back)))), top = (t) => (s.e.normal[0] ? height(0, t) : height(0, back)) - 0.08;
    s.panel("paint", p, q, level - 0.3, top, BACKING);
    lappedBoards(s, p, q, level - 0.05, top, GREY, old);
  }
  roofing([[[[a - 0.15, back - 0.3], [b + 0.2, back - 0.3], [b + 0.2, N], [a - 0.15, N]], height, "rustedZinc", 0x8a7a6c]], ([x, , z]) => [x * 0.28, z * 0.25], { fascia: 0x5a463a, timber: 0x55443a, gutters: false, skip: (p, q) => p[2] > N - 0.05 && q[2] > N - 0.05 });
}

/** Fountain cut in a peeled trunk, on two logs, its post under a slab of wood. */
function fountain() {
  const { batches } = getBuildingContext(), [x0, x1, z] = [-73.0, -71.0, -55.35], R = 0.27, H = 0.2, y = ground(-72, z) + 0.26 + R - 0.03, SIDES = 22, lip = 0.72, WATER = y + 0.09;
  const at = (x, a, r) => { const knot = r === R ? 1 + 0.03 * Math.sin(a * 3 + x * 2.1) + 0.015 * Math.sin(a * 8 - x * 5) : 1, round = r === R && x > x1 - 0.12 ? 1 - 0.18 * ((x - x1 + 0.12) / 0.12) ** 2 : 1; return [x, y + Math.cos(a) * r * knot * round, z + Math.sin(a) * r * knot * round]; };
  const facing = (p, out, tone, uv) => { const u = p[1].map((v, k) => v - p[0][k]), w = p[2].map((v, k) => v - p[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], same = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0; batches.freshTimber.quad(...(same ? p : p.slice().reverse()), tone, same ? uv : uv.slice().reverse()); };
  const stations = [x0, x0 + 0.2, x0 + 0.36, x0 + 0.5, x0 + 1.0, x0 + 1.45, x1 - 0.25, x1 - 0.12, x1 - 0.05, x1];
  for (let i = 1; i < stations.length; i++) {
    const [p, q] = [stations[i - 1], stations[i]], open = p > x0 + 0.3 && q < x1 - 0.2, from = open ? lip : 0, to = Math.PI * 2 - from;
    for (let k = 0; k < SIDES; k++) {
      const [a, b] = [mix(from, to, k / SIDES), mix(from, to, (k + 1) / SIDES)], m = (a + b) / 2, out = [0, Math.cos(m), Math.sin(m)], uv = (r) => [[3 + a * r, p], [3 + a * r, q], [3 + b * r, q], [3 + b * r, p]];
      facing([at(p, a, R), at(q, a, R), at(q, b, R), at(p, b, R)], out, LOG.clone().multiplyScalar(0.84 + 0.26 * noise(k * 2.3 + i * 0.7)), uv(R));
      if (open) facing([at(p, a, H), at(q, a, H), at(q, b, H), at(p, b, H)], out.map((v) => -v), color(0x8a5c34), uv(H));
    }
    if (open) for (const a of [lip, -lip]) facing([at(p, a, R), at(q, a, R), at(q, a, H), at(p, a, H)], [0, 1, 0], LOG, [[0, p], [0, q], [0.1, q], [0.1, p]]);
  }
  const [h0, h1] = [stations[2], stations[6]];
  for (const [x, o] of [[h0, 1], [h1, -1]]) for (let k = 0; k < 14; k++) { const [a, b] = [(k / 14) * Math.PI * 2, ((k + 1) / 14) * Math.PI * 2]; facing([[x, y, z], at(x, a, R * 0.985), at(x, b, R * 0.985), [x, y, z]], [o, 0, 0], color(0x96683c), [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]]); }
  const disc = (c, r, axis, o, tone) => { for (let k = 0; k < SIDES; k++) { const g = [k, k + 1].map((v) => (v / SIDES) * Math.PI * 2), p = g.map((a) => (axis ? [c[0], c[1] + Math.cos(a) * r, c[2] + Math.sin(a) * r] : [c[0] + Math.sin(a) * r, c[1] + Math.cos(a) * r, c[2]])), uv = g.map((a) => [0.5 + Math.sin(a) * 0.47, 0.5 + Math.cos(a) * 0.47]), turn = axis ? o > 0 : o < 0; batches.logEnd.tri(c, ...(turn ? [p[0], p[1]] : [p[1], p[0]]), color(tone), [[0.5, 0.5], ...(turn ? uv : [uv[1], uv[0]])]); } };
  disc([x0, y, z], R, 1, -1, 0xa88656);
  disc([x1, y, z], R * 0.82, 1, 1, 0xb09260);
  for (const x of [x0 + 0.32, x1 - 0.3]) {
    const b = ground(x, z) + 0.13, [za, zb] = [z - 0.6, z + 0.55];
    beam("freshTimber", [x, b, za], [x + 0.03, b, zb], 0.145, LOG.clone().multiplyScalar(0.86), true);
    disc([x + 0.03, b, zb + 0.004], 0.142, 0, 1, CUT);
    disc([x, b, za - 0.004], 0.142, 0, -1, CUT);
  }
  // Post, its slab, wooden spout.
  const px = x0 - 0.13, foot = ground(px, z), TOP = foot + 1.52;
  plank("freshTimber", [px, foot - 0.05, z], [px, TOP, z], 0.22, 0.22, LOG);
  plank("freshTimber", [px - 0.3, TOP + 0.03, z], [px + 0.42, TOP + 0.075, z], 0.34, 0.075, LOG.clone().multiplyScalar(1.05));
  const spout = [px + 0.72, TOP - 0.38, z];
  beam("freshTimber", [px + 0.08, TOP - 0.31, z], spout, 0.028, LOG, true);
  stillWater([[h0, WATER, z - 0.175], [h1, WATER, z - 0.175], [h1, WATER, z + 0.175], [h0, WATER, z + 0.175]], [spout[0] - 0.01, z]);
  waterJet([spout[0] - 0.01, spout[1] - 0.02, z], [spout[0] - 0.01, WATER, z], 0.008);
}

/** Foot of the wall on the track: loose stones, dead stems. */
function verge() {
  for (let k = 0; k < 26; k++) {
    const z = mix(-57.2, -65.6, (k + 0.6 * noise(k * 3.9)) / 26), x = W - 0.18 - 0.75 * noise(k * 7.3) ** 1.5, s = 0.1 + 0.24 * noise(k * 5.7) ** 2;
    boulder(x, ground(x, z) + s * 0.12, z, s * 1.3, s * 0.6, s, k * 1.9, color(0xbab3a3).multiplyScalar(0.85 + 0.3 * noise(k * 2.1)));
  }
  dryGrass(getBuildingContext().batches.standingGrass, 420, (random) => { const z = mix(-57, -66, random()), x = W - 0.05 - 0.9 * random() ** 1.6; return [x, ground(x, z), z]; }, 9621, 0.24, [0x8f7a4c, 0xa08a5a, 0x77693f]);
}

export function addTrunkFountainHouse() {
  verge();
  southFront();
  stair();
  westWall();
  gardenSide();
  terrace();
  covering();
  shed();
  fountain();
}
