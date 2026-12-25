// Chalet of pale boards at the end of the gravel track, « Montée de la Salette » (plan and sources in world/paleChalet.js): gable of new vertical boards
// under red-brown tiles, brown joinery, old deck with its stair, open store on braced posts, a shed of old boards on each side. Front and roof
// measured on the photographs; the back, which they do not show, is plain.
import { color, mix, noise, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BANK_FOOT, CREST, DECK, GARDEN_WALL, paleAt as plan, STORE } from "../../world/paleChalet.js";
import { lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { beam, plank, polygonSurface, profile } from "../primitives.js";
import { boulder, rock, rubbleWall } from "../stonework.js";

const PALE = color(0xd1a453).multiplyScalar(1.72), FASCIA = color(0xd2ad6c).multiplyScalar(1.45), BROWN = color(0x86563a).multiplyScalar(1.5), DARK = color(0x5a483c).multiplyScalar(1.25), OLD = color(0x866a54).multiplyScalar(1.5);
const TILES = 0xa87466, COPPER = 0x7c5446, STONES = 0x9a968a, BACKING = 0x2b221c;
/** Side walls, back wall, back of the store; foot of the boards; right end of the full overhang, depth of the overhang beyond it. */
const SIDE = 3.94, BACK = -6.0, REAR = -4.2, FOOT = 76.07, SHORT = 2.83, RIM = 0.17, OUT = 0.96, EAVE = 4.55, NORTH = -6.75;
const roof = (u) => 79.54 - 0.385 * Math.abs(u), at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const sides = planSides(plan, { across: [-8, 8], along: [-8, 3] }), worn = (shade, k) => color(shade).multiplyScalar(0.78 + 0.4 * noise(k * 3.7 + 1.3));

/** Joinery with small panes set in its opening. */
function sash(f, a, b, y0, y1, columns, rows, panel = 0) {
  const d = -0.05, bar = 0.075, put = (t, y, w, h, o = 0) => f.put("timber", t, y, d + o, w, h, 0.05, BROWN), low = y0 + bar + panel;
  f.put("glass", (a + b) / 2, (y0 + y1) / 2, d - 0.012, b - a, y1 - y0, 0.012, 0x56646c);
  for (const t of [a + bar / 2, b - bar / 2]) put(t, (y0 + y1) / 2, bar, y1 - y0);
  for (const [y, h] of [[y1 - bar / 2, bar], [y0 + (bar + panel) / 2, bar + panel]]) put((a + b) / 2, y, b - a - 2 * bar, h);
  for (let k = 1; k < columns; k++) put(mix(a + bar, b - bar, k / columns), (low + y1 - bar) / 2, 0.026, y1 - bar - low, 0.008);
  for (let k = 1; k < rows; k++) put((a + b) / 2, mix(low, y1 - bar, k / rows), b - a - 2 * bar, 0.026, 0.008);
}

function walls() {
  const front = sides.south(0), under = (u) => roof(u) - 0.1, door = { a: -1.12, b: -0.18, y0: DECK + 0.02, y1: 78.2, depth: 0.12, solid: true }, window = { a: 0.16, b: 1.89, y0: 76.86, y1: 78.12, depth: 0.12 };
  const light = { a: -3.4, b: -2.4, y0: 76.7, y1: 77.65, depth: 0.12 };
  const wall = (f, a, b, high, holes, cuts = []) => f.panel("paint", a, b, FOOT, high, BACKING, holes.map((h) => ({ ...h, reveal: FASCIA })), cuts);
  wall(front, -SIDE, SIDE, under, [door, window], [0]);
  lappedBoards(front, -SIDE, SIDE, FOOT, under, PALE, { lap: false, pitch: 0.19,  holes: [door, window] });
  sash(front, door.a, door.b, door.y0, door.y1, 2, 5, 0.12);
  const m = (window.a + window.b) / 2;
  for (const [a, b] of [[window.a, m], [m, window.b]]) sash(front, a, b, window.y0, window.y1, 2, 4);
  // Pale casings, sill.
  for (const h of [door, window]) {
    for (const t of [h.a - 0.022, h.b + 0.022]) front.put("freshTimber", t, (h.y0 + h.y1) / 2, 0.05, 0.044, h.y1 - h.y0, 0.05, FASCIA);
    front.put("timber", (h.a + h.b) / 2, h.y1 + 0.022, 0.052, h.b - h.a + 0.088, 0.044, 0.056, BROWN);
  }
  front.put("freshTimber", m, window.y0 - 0.025, 0.085, window.b - window.a + 0.12, 0.05, 0.13, FASCIA);
  const across = () => roof(SIDE) - 0.1, east = sides.east(SIDE), west = sides.west(-SIDE), north = sides.north(BACK);
  wall(east, BACK, 0, across, [light]);
  wall(west, BACK, 0, across, []);
  lappedBoards(east, BACK, 0.05, FOOT, across, PALE, { lap: false, pitch: 0.19,  holes: [light] });
  lappedBoards(west, BACK, 0.05, FOOT, across, PALE, { lap: false, pitch: 0.19 });
  sash(east, light.a, light.b, light.y0, light.y1, 2, 3);
  for (const t of [light.a - 0.022, light.b + 0.022]) east.put("freshTimber", t, (light.y0 + light.y1) / 2, 0.05, 0.044, light.y1 - light.y0 + 0.088, 0.05, FASCIA);
  for (const y of [light.y0 - 0.022, light.y1 + 0.022]) east.put("freshTimber", (light.a + light.b) / 2, y, 0.05, 1.0, 0.044, 0.05, FASCIA);
  wall(north, -SIDE, SIDE, under, [], [0]);
  lappedBoards(north, -SIDE, SIDE, FOOT, under, PALE, { lap: false, pitch: 0.19 });
  // Masonry on three sides of the store.
  for (const f of [east, west]) f.panel("masonry", BACK, -0.12, (v) => Math.min(STORE, ground(...plan(SIDE * (f === east ? 1 : -1), v))) - 0.3, FOOT, STONES);
  north.panel("masonry", -SIDE, SIDE, (u) => ground(...plan(u, BACK - 0.1)) - 0.3, FOOT, STONES);
  sides.south(REAR).panel("masonry", -SIDE, SIDE, STORE - 0.3, FOOT - 0.15, 0x7c7a72);
  polygonSurface([[-SIDE, REAR], [SIDE, REAR], [SIDE, 0], [-SIDE, 0]].map((p) => plan(...p)), getBuildingContext().batches.timber, color(0x9a6c44), () => FOOT - 0.09, true);
  // Lantern under the ridge.
  front.put("paint", -0.14, 78.98, 0.07, 0.05, 0.2, 0.09, 0x2a2826);
  const [x, y, z] = front.point(-0.14, 78.62, 0.16);
  profile(x, y, z, [[0.045, 0], [0.06, 0.03], [0.055, 0.22]], 0, "glass", 0xe8e4d4, 10);
  profile(x, y, z, [[0.02, -0.05], [0.07, -0.01], [0.07, 0.03]], 0, "paint", 0x2a2826, 10);
  profile(x, y, z, [[0.12, 0.2], [0.05, 0.28], [0.03, 0.36]], 0, "paint", 0x2a2826, 10);
}

function covering() {
  const run = ([x, , z]) => { const [dx, dz] = [x + 86.66, z + 78.2]; return [(0.2773 * dx + 0.9608 * dz) * 0.42, (0.9608 * dx - 0.2773 * dz) * 0.44]; };
  const height = (x, z) => roof(0.9608 * (x + 86.66) - 0.2773 * (z + 78.2)), piece = (...ring) => [ring.map((p) => plan(...p)), height, "tiles", TILES];
  roofing([piece([-EAVE, OUT], [0, OUT], [0, NORTH], [-EAVE, NORTH]), piece([0, OUT], [SHORT, OUT], [SHORT, RIM], [0, RIM]), piece([0, RIM], [EAVE, RIM], [EAVE, NORTH], [0, NORTH])], run, { fascia: 0xcaa76c, timber: color(0xb98a54).multiplyScalar(1.3), overhang: false });
  // Barge boards, their outer edge under the tiles; round ridge tiles.
  const barge = (v, a, b) => {
    plank("freshTimber", at(a, v, roof(a) - 0.2), at(b, v, roof(b) - 0.2), 0.045, 0.27, FASCIA);
    // Bent ends of the tiles over the barge board, one lap after the other.
    const n = Math.round(Math.abs(b - a) / 0.34), edge = v + 0.064 * Math.sign(v - NORTH - 1);
    for (let k = 0; k < n; k++) { const [p, q] = [mix(a, b, k / n), mix(a, b, (k + 1) / n)], [s, t] = Math.abs(p) > Math.abs(q) ? [p, q] : [q, p]; plank("paint", at(s, edge, roof(s) + 0.012), at(t, edge, roof(t) - 0.008), 0.075, 0.1, worn(0x99584a, k + a)); }
  };
  barge(OUT - 0.02, -EAVE + 0.02, 0);
  barge(OUT - 0.02, 0, SHORT);
  barge(RIM - 0.02, SHORT, EAVE - 0.02);
  barge(NORTH + 0.02, -EAVE + 0.02, 0);
  barge(NORTH + 0.02, 0, EAVE - 0.02);
  for (const [u, v0, v1] of [[-EAVE + 0.02, NORTH, OUT], [EAVE - 0.02, NORTH, RIM], [SHORT, RIM, OUT]]) plank("freshTimber", at(u, v0, roof(u) - 0.1), at(u, v1, roof(u) - 0.1), 0.035, 0.15, FASCIA);
  for (let k = 0; k < 20; k++) { const v = mix(NORTH, OUT + 0.02, k / 20); beam("paint", at(0, v, roof(0) - 0.045), at(0, v + (OUT - NORTH) / 20 + 0.03, roof(0) - 0.035), 0.105, worn(0x8a5247, k), true); }
  // Purlins, dark but for the new one at the east end; rafters under both eaves.
  for (const [k, u] of [-3.82, -1.93, 0, 1.93].entries()) plank("timber", at(u, -0.1, roof(u) - 0.27), at(u, 0.86, roof(u) - 0.27), 0.2, 0.27, worn(DARK, k));
  plank("freshTimber", at(3.72, -0.1, roof(3.72) - 0.2), at(3.72, 0.13, roof(3.72) - 0.2), 0.16, 0.18, FASCIA);
  for (const s of [-1, 1]) for (let k = 0; k <= 12; k++) { const v = mix(NORTH + 0.1, s > 0 ? RIM - 0.12 : OUT - 0.12, k / 12); plank("timber", at(s * SIDE, v, roof(SIDE) - 0.12), at(s * (EAVE - 0.06), v, roof(EAVE - 0.06) - 0.12), 0.07, 0.11, worn(0xb98a54, k)); }
  // Copper gutters; the short one over the deck runs into the long one of the east eave.
  const pipe = (r, ...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], r, COPPER, true); }, low = (u) => roof(u) - 0.09;
  pipe(0.06, at(-EAVE - 0.05, NORTH, low(EAVE)), at(-EAVE - 0.05, OUT, low(EAVE)));
  pipe(0.06, at(EAVE + 0.05, NORTH, low(EAVE)), at(EAVE + 0.05, RIM, low(EAVE)));
  pipe(0.055, at(SHORT + 0.07, RIM + 0.02, low(SHORT) - 0.02), at(SHORT + 0.07, OUT, low(SHORT) - 0.02));
  pipe(0.035, at(SHORT + 0.07, RIM + 0.09, low(SHORT) - 0.05), at(SHORT + 0.12, RIM + 0.09, low(SHORT) - 0.4), at(EAVE + 0.02, RIM + 0.06, low(EAVE) - 0.05));
  for (const s of [-1, 1]) pipe(0.04, at(s * (EAVE + 0.05), NORTH + 0.2, low(EAVE) - 0.04), at(s * (SIDE + 0.09), NORTH + 0.85, low(EAVE) - 0.5), at(s * (SIDE + 0.09), BACK + 0.12, ground(...plan(s * (SIDE + 0.1), BACK + 0.12)) - 0.05));
}

/** Beam, posts and braces of the store, deck and stair of dark old wood. */
function deck() {
  const [W, E, F] = [-2.77, 3.58, 0.92], post = (u, v, y0, y1, size, k) => plank("timber", at(u, v, y0), at(u, v, y1), size, size, worn(DARK, k));
  plank("timber", at(-SIDE, -0.04, 75.94), at(3.78, -0.04, 75.94), 0.16, 0.24, DARK);
  for (const [k, u] of [-3.8, 0, 3.66].entries()) post(u, -0.05, STORE - 0.1, 75.83, k === 1 ? 0.22 : 0.18, k);
  for (const [k, [a, b, y]] of [[-0.95, -0.08, 75.0], [0.95, 0.08, 75.0], [3.0, 3.6, 75.15]].entries()) plank("timber", at(a, -0.04, 75.84), at(b, -0.04, y), 0.1, 0.12, worn(DARK, k + 5));
  for (let k = 0; k < 6; k++) { const v = mix(0.09, F - 0.06, k / 5); plank("timber", at(W, v, DECK - 0.022), at(E, v, DECK - 0.022), 0.15, 0.044, worn(OLD, k)); }
  for (let k = 0; k <= 8; k++) { const u = mix(W + 0.1, E - 0.1, k / 8); plank("timber", at(u, 0, DECK - 0.115), at(u, F + 0.02, DECK - 0.115), 0.09, 0.14, worn(DARK, k + 2)); }
  // Guard: four rough boards nailed on the posts.
  const line = F - 0.03, boardsAt = [[0.91, 0.05], [0.7, 0.085], [0.46, 0.085], [0.21, 0.08]];
  for (const [k, u] of [W + 0.04, -1.17, 0.42, 2.03].entries()) post(u, line, DECK - 0.2, DECK + 0.9, 0.07, k + 4);
  post(E - 0.04, line, DECK - 0.2, DECK + 1.3, 0.09, 3);
  for (const [k, [y, h]] of boardsAt.entries()) {
    plank("timber", at(W, line + 0.05, DECK + y), at(E + 0.02, line + 0.05, DECK + y + 0.012), 0.03, h, worn(OLD, k * 3));
    plank("timber", at(E + 0.01, line + 0.03, DECK + y + 0.012), at(E + 0.01, 0.06, DECK + y + 0.012), 0.03, h, worn(OLD, k * 3 + 1));
  }
  beam("paint", at(2.03, line - 0.02, DECK), at(2.03, line - 0.1, roof(2.03) - 0.4), 0.025, 0x8d9294, true);
  // Open stair along the front: two stringers, planks for treads, two rails.
  const COUNT = 11, FEET = -4.98, low = ground(...plan(FEET - 0.1, 0.5)), rise = (DECK - low) / COUNT, going = (W - FEET) / (COUNT - 1), slope = (DECK - low - rise) / (W - FEET), y = (u) => low + rise + (u - FEET) * slope;
  for (const [k, v] of [0.14, 0.86].entries()) plank("timber", at(FEET - 0.12, v, y(FEET - 0.12) - 0.17), at(W, v, y(W) - 0.17), 0.05, 0.22, worn(DARK, k));
  for (let k = 0; k < COUNT - 1; k++) plank("timber", at(FEET + going * k + 0.06, 0.12, low + rise * (k + 1) - 0.02), at(FEET + going * k + 0.06, 0.88, low + rise * (k + 1) - 0.02), 0.25, 0.04, worn(OLD, k + 7));
  post(-4.55, 0.92, y(-4.55) - 0.25, y(-4.55) + 0.98, 0.07, 9);
  for (const [k, [h, w]] of [[0.9, 0.06], [0.52, 0.09]].entries()) plank("timber", at(-4.62, 0.975, y(-4.62) + h), at(W + 0.02, 0.975, y(W) + h), 0.03, w, worn(OLD, k + 12));
}

function sheds() {
  const soil = (u, v) => ground(...plan(u, v)), low = (u, v) => soil(u, v) - 0.2;
  // West: old boards gone silver, flat roof of planks, door beside the foot of the stair.
  const [w, b, top] = [-6.15, -3.0, 75.86], f = sides.south(-0.06), door = { a: -6.0, b: -5.2, y0: soil(-5.6, 0) + 0.02, y1: 75.62 };
  f.panel("paint", w, -SIDE, (u) => low(u, 0), top, BACKING);
  sides.west(w).panel("paint", b, -0.06, (v) => low(w, v), top, BACKING);
  sides.north(b).panel("paint", w, -SIDE, (u) => low(u, b), top, BACKING);
  lappedBoards(f, w, -SIDE, soil(-5, 0) - 0.02, () => top, 0xa98468, { pitch: 0.16, lap: false, wear: true, batch: "timber", holes: [door] });
  lappedBoards(f, door.a + 0.01, door.b - 0.01, door.y0, () => door.y1, 0xb08c6e, { pitch: 0.155, lap: false, wear: true, batch: "timber" });
  for (const y of [door.y0 + 0.3, door.y1 - 0.25]) { f.put("timber", (door.a + door.b) / 2, y, 0.05, 0.74, 0.1, 0.026, worn(OLD, y)); f.put("iron", door.a + 0.2, y, 0.068, 0.4, 0.035, 0.008, 0x3a3532); }
  f.put("iron", door.b - 0.08, 74.9, 0.05, 0.025, 0.16, 0.03, 0x3a3532);
  for (const [side, u0, u1, y] of [[sides.west(w), b, 0, soil(w, b)], [sides.north(b), w, -SIDE, soil(-5, b)]]) lappedBoards(side, u0, u1, y - 0.05, () => top, 0xa07e66, { pitch: 0.17, lap: false, wear: true, batch: "timber" });
  plank("timber", at(w - 0.1, 0.02, top + 0.08), at(-SIDE, 0.02, top + 0.08), 0.14, 0.17, worn(DARK, 2));
  for (let k = 0; k < 9; k++) { const v = mix(0.1, b - 0.15, (k + 0.5) / 9); plank("timber", at(w - 0.15, v, top + 0.19), at(-SIDE - 0.06, v, top + 0.19), 0.35, 0.04, worn(OLD, k * 2)); }

  // East: brown boards under a low sheet with its pale edge.
  const [a, e, south, north] = [3.76, 6.0, 0.5, -2.6], g = sides.south(south), sheet = (v) => 76.0 - 0.05 * (v - 1.2), under = 75.8, gate = { a: 4.0, b: 4.9, y0: soil(4.5, 0.6) + 0.02, y1: 75.66 };
  g.panel("paint", a, e, (u) => low(u, south), under, BACKING);
  sides.west(a).panel("paint", 0.02, south, (v) => low(a, v), under, BACKING);
  lappedBoards(sides.west(a), 0.04, south, soil(a, 0.4) - 0.05, () => under, 0x96684e, { pitch: 0.17, lap: false, wear: true, batch: "timber" });
  lappedBoards(g, a, e, soil(5, 0.6) - 0.02, () => under, 0x96684e, { pitch: 0.17, lap: false, wear: true, batch: "timber", holes: [gate] });
  lappedBoards(g, gate.a + 0.01, gate.b - 0.01, gate.y0, () => gate.y1, 0xa0745a, { pitch: 0.17, lap: false, wear: true, batch: "timber" });
  for (const y of [gate.y0 + 0.3, gate.y1 - 0.25]) g.put("timber", (gate.a + gate.b) / 2, y, 0.05, 0.84, 0.1, 0.026, worn(OLD, y));
  g.put("iron", gate.b - 0.08, 74.9, 0.05, 0.025, 0.16, 0.03, 0x3a3532);
  for (const [side, p, q, y] of [[sides.east(e), north, south, soil(e, north)], [sides.north(north), SIDE + 0.03, e, soil(5, north)]]) { side.panel("paint", p, q, y - 0.4, under, BACKING); lappedBoards(side, p, q, Math.min(y, soil(e, south)) - 0.05, () => under, 0x96684e, { pitch: 0.17, lap: false, wear: true, batch: "timber" }); }
  const { batches } = getBuildingContext(), sheetTone = color(0x7f8a90);
  for (const [u0, u1, v0, v1] of [[3.4, 6.2, 0.06, 1.2], [SIDE + 0.09, 6.2, north - 0.15, 0.06]]) {
    const ring = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map((p) => plan(...p)), level = (x, z) => sheet(0.2773 * (x + 86.66) + 0.9608 * (z + 78.2));
    polygonSurface(ring, batches.paint, sheetTone, (x, z) => level(x, z) + 0.03);
    polygonSurface(ring, batches.timber, color(0x8a6a50), (x, z) => level(x, z) - 0.02, true);
  }
  plank("freshTimber", at(3.38, 1.2, sheet(1.2) - 0.045), at(6.22, 1.2, sheet(1.2) - 0.045), 0.03, 0.15, FASCIA);
  plank("timber", at(6.2, 1.2, sheet(1.2) - 0.03), at(6.2, north - 0.15, sheet(north) - 0.03), 0.03, 0.12, worn(OLD, 3));
  for (const [k, u] of [3.5, 4.8, 6.1].entries()) plank("timber", at(u, south, under - 0.03), at(u, 1.17, sheet(1.17) - 0.12), 0.07, 0.1, worn(DARK, k));

  // Split logs at the back of the store.
  logPile(sides.south(REAR + 0.5).e, 8 + 0.35, 8 + 3.5, () => STORE, (u) => STORE + 1.05 - 0.12 * Math.sin(u * 2.1), 0, 61, 0x9a8a78, 0.4);
}

/** Bank of loose stones, thrown in heaps, with its dead weeds: straw on the crest and between the heaps, red sorrel towards the track. Wall of the garden. */
function stones() {
  const random = seedRandom(8690), { batches } = getBuildingContext(), along = (line, t) => { const k = Math.min(line.length - 2, Math.floor(t * (line.length - 1))), s = t * (line.length - 1) - k; return [0, 1].map((i) => mix(line[k][i], line[k + 1][i], s)); };
  const place = (t, s) => { const [p, q] = [along(BANK_FOOT, t), along(CREST, t)]; return [mix(p[0], q[0], s), mix(p[1], q[1], s)]; };
  /** From 0 in the bare earth to 1 in the heaps. */
  const heap = (x, z) => 0.4 + 0.42 * Math.sin(x * 1.9 + z * 0.8) + 0.3 * Math.sin(x * 0.9 - z * 2.3 + 1.7);
  for (let k = 0; k < 7000; k++) {
    const t = random(), s = random() * 1.24 - 0.2, [x, z] = place(t, s), here = heap(x, z) * (t > 0.72 ? 0.35 : 1) * (s < 0 ? 0.5 + s * 2 : 1), pick = random(), big = random(), long = random(), flat = random(), turn = random() * 6.28;
    if (pick > here) continue;
    const size = mix(0.045, s < 0.3 ? 0.27 : 0.17, big ** 3.4), y = ground(x, z);
    (size > 0.17 ? boulder : rock)(x, y + size * 0.14, z, size * mix(1, 1.6, long), size * mix(0.45, 0.85, flat), size, turn, worn(0xe2dfd6, k));
  }
  // Heads of the rock in place, near the houses.
  for (const [x, z, high, wide, turn] of [[-88.1, -67.5, 0.62, 0.26, 0.5], [-87.75, -67.8, 0.75, 0.24, 0.42], [-87.4, -67.75, 0.66, 0.28, 0.55], [-87.0, -68.1, 0.72, 0.26, 0.45], [-86.6, -68.4, 0.56, 0.3, 0.35], [-87.3, -68.5, 0.6, 0.26, 0.5]]) boulder(x, ground(x, z) + high * 0.12, z, wide, high, 0.5, turn, 0xb3aea2);
  const weeds = (count, seed, tall, tones, wanted) => dryGrass(batches.paint, count, (r) => { const t = r(), s = r() * 1.25 - 0.1, [x, z] = place(t, s); return wanted(t, s, x, z, r()) ? [x, ground(x, z), z] : null; }, seed, tall, tones);
  weeds(9000, 1201, 0.34, undefined, (t, s, x, z, r) => r < (s > 0.86 ? 0.75 : 0.6 * (1 - heap(x, z))) * (t > 0.75 ? 0.5 : 1));
  weeds(9000, 1202, 0.26, [0x7a4a3c, 0x8a5844, 0x6d4438, 0x94684e, 0x8a7a4e], (t, _s, _x, _z, r) => t > 0.66 && r < (t - 0.6) * 2.4);
  rubbleWall(GARDEN_WALL, { height: 1, width: 0.45, material: "masonry", shade: 0x9b998f, cap: 0x9a988c, seed: 5, topAt: (x) => 74.67 + 0.03 * Math.sin(x * 1.7) });
}

export function addPaleChalet() {
  walls();
  covering();
  deck();
  sheds();
  stones();
}
