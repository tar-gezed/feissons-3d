// Small chalet behind the red gate, « 101 – 103 », west of the hairpin: old timber frame filled with wide golden boards on a rubble base, roof of rough stone
// slabs, raspberry shutters, deck on the east; gate of red aluminium between two concrete pillars, slate-grey planters, walls of dry stone.
// Gable, east side and gate from four photographs of December 2026; west side and back follow the frame of the gable.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BED_WALL, cabinAt, COURT_WALL, DECK, drive, GATE } from "../../world/redGate.js";
import { casing, lying, worn } from "../boardFronts.js";
import { closedShutters } from "../facades/helpers.js";
import { flight } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { plantFlower } from "../planting.js";
import { beam, box, facadePanel, plank, segment } from "../primitives.js";
import { rubbleWall, stoneSlabs } from "../stonework.js";
import { wireMesh } from "../wireMesh.js";
import { sash } from "./crossedFarm.js";

/** Outer faces of the frame, sill and plate of the walls, ridge, verges and eaves. */
const W = 0.42, E = 6.24, N = 2.98, SILL = 76.0, PLATE = 78.15, HEAD = 78.35, RIDGE = 3.3, ROOF = { w: -0.62, e: 7.12, s: -0.46, n: 3.42 };
const slope = (u) => 79.96 - 0.385 * Math.abs(u - RIDGE);
const GOLD = color(0xc98c2e).multiplyScalar(1.42), SUNNY = color(0xd6963a).multiplyScalar(1.8), PALE = color(0xb89868).multiplyScalar(1.45), OLD = color(0x9c8464).multiplyScalar(1.4), OAK = color(0xb07a34).multiplyScalar(1.3);
const RASPBERRY = color(0x8e3044).multiplyScalar(1.12), RED = color(0x86182a).multiplyScalar(1.45), CONCRETE = 0xb3b3ab, PLANTER = 0x5d656d, STONE = 0xb4ad9c, SLATES = 0x7c8386, ZINC = 0x7d8486, BACKING = 0x2c1c10;
const f = planSides(cabinAt, { across: [W, E], along: [N, 0] }), south = f.south(0), north = f.north(N), east = f.east(E), west = f.west(W);
const at = (u, v, y) => { const [x, z] = cabinAt(u, v); return [x, y, z]; };
const opening = (a, b, y0, y1, depth = 0.13, more = {}) => ({ a, b, y0, y1, depth, reveal: OAK, ...more });

/** Rubble base, dark wall behind the boards, lying boards between the posts, then the posts, the sill and the plate of squared logs. */
function framed(s, a, b, posts, holes, foot) {
  s.panel("masonry", a, b, foot, SILL - 0.18, STONE);
  s.panel("paint", a, b, SILL - 0.18, HEAD, BACKING, holes);
  const cut = holes.map((h) => ({ a: h.a - 0.005, b: h.b + 0.005, y0: h.y0 - 0.005, y1: h.y1 + 0.005 })), stops = [a, ...posts, b].sort((p, q) => p - q);
  for (let k = 1; k < stops.length; k++) lying(s, stops[k - 1] + 0.02, stops[k] - 0.02, SILL + 0.01, PLATE, cut, GOLD, { high: 0.24, seed: k * 11 + a, out: 0.004 });
  for (const [k, t] of posts.entries()) s.put("timber", t, (SILL + PLATE) / 2, 0.045, 0.15, PLATE - SILL, 0.11, worn(PALE, k * 2.3 + a));
}

/** Shutter of two louvred halves or of three panels, its foot at `y0`. */
const louvred = (s, a, b, y0, y1) => closedShutters(s.e, s.map((a + b) / 2), (y0 + y1) / 2, b - a, y1 - y0, RASPBERRY, { leaves: 1, louvres: "upper", off: 0.02 });
function panelled(s, a, b, y0, y1) {
  const m = (a + b) / 2, w = b - a;
  s.put("timber", m, (y0 + y1) / 2, 0.052, w - 0.02, y1 - y0 - 0.02, 0.02, color(RASPBERRY).multiplyScalar(0.9));
  for (const t of [a + 0.035, b - 0.035]) s.put("timber", t, (y0 + y1) / 2, 0.062, 0.07, y1 - y0, 0.036, RASPBERRY);
  for (const [y, h] of [[y0 + 0.045, 0.09], [mix(y0, y1, 0.36), 0.07], [y1 - 0.045, 0.09]]) s.put("timber", m, y, 0.062, w - 0.14, h, 0.036, RASPBERRY);
}

function gable() {
  const small = opening(1.24, 1.68, 77.15, 77.71), middle = opening(2.92, 3.7, 76.55, 77.84), right = opening(4.97, 5.4, 77.16, 77.82), holes = [small, middle, right];
  framed(south, W, E, [W + 0.075, 2.445, 4.245, E - 0.1], holes, (u) => ground(...cabinAt(u, -0.15)) - 0.3);
  sash(south, small, 1, { shade: OAK });
  sash(south, middle, 2, { shade: OAK, bars: 3 });
  for (const t of [mix(middle.a, middle.b, 0.26), mix(middle.a, middle.b, 0.74)]) south.put("timber", t, (middle.y0 + middle.y1) / 2, 0.056 - middle.depth, 0.022, middle.y1 - middle.y0 - 0.2, 0.05, OAK);
  sash(south, right, 2, { shade: OAK, bars: 1 });
  for (const h of holes) casing(south, h, 0xe0a850, { wide: h === middle ? 0.075 : 0.065, ears: 0 });
  // One leaf with its Z brace, two louvred ones, two with panels.
  closedShutters(south.e, south.map(0.84), 77.43, 0.56, 0.79, RASPBERRY, { leaves: 1, off: 0.012 });
  beam("timber", south.point(0.64, 77.24, 0.108), south.point(1.04, 77.62, 0.108), 0.065, RASPBERRY, false, 0.026);
  louvred(south, 2.43, 2.83, 76.42, 77.93);
  louvred(south, 3.79, 4.19, 76.42, 77.93);
  panelled(south, 4.45, 4.75, 77.02, 77.96);
  panelled(south, 5.53, 5.9, 77.02, 77.96);
  // Heather in the window box.
  south.put("paint", 3.31, 76.5, 0.17, 0.62, 0.13, 0.17, 0x34373a);
  for (let k = 0; k < 7; k++) { const [x, y, z] = south.point(3.06 + 0.083 * k, 76.56, 0.17); plantFlower("heather", x, y, z, { size: 0.2, yaw: k * 1.9, tints: [0xb8607e, 0xd49ab0], seed: k }); }

  // Sill and plate, their ends past the posts.
  plank("timber", at(W - 0.26, -0.03, SILL - 0.09), at(E + 0.05, -0.03, SILL - 0.09), 0.24, 0.18, PALE);
  plank("timber", at(W - 0.3, -0.05, (PLATE + HEAD) / 2), at(E + 0.3, -0.05, (PLATE + HEAD) / 2), 0.2, 0.2, PALE);
}

/** Pointed part of both gables: upright boards, king post on its two braces, short posts under the purlins. */
function points() {
  for (const [s, way, seed] of [[south, 1, 0], [north, -1, 40]]) {
    const top = (u) => slope(u) - 0.17;
    s.panel("paint", W, E, HEAD, top, BACKING, [], [RIDGE]);
    for (let u = W + 0.02, k = 0; u < E - 0.05; k++) {
      const wide = Math.min(E - u, 0.15 + 0.12 * noise(k * 3.1 + seed)), m = u + wide / 2, lift = 0.385 * wide * 0.5 * (Math.abs(m - RIDGE) > wide / 2 ? 1 : 0);
      facadePanel(s.e, "timber", ...[s.map(u + 0.003), s.map(u + wide - 0.003)].sort((p, q) => p - q), HEAD - 0.01, HEAD - 0.01, top(m) + (way * (m - RIDGE) < 0 ? -lift : lift), top(m) + (way * (m - RIDGE) < 0 ? lift : -lift), worn(SUNNY, k * 1.9 + seed), 0.016 + 0.006 * (k % 2));
      u += wide;
    }
    s.put("timber", RIDGE, (HEAD + 79.46) / 2, 0.06, 0.2, 79.46 - HEAD, 0.1, OLD);
    for (const side of [-1, 1]) {
      s.put("timber", RIDGE + side * 1.36, (HEAD + slope(RIDGE + 1.36) - 0.45) / 2, 0.055, 0.18, slope(RIDGE + 1.36) - 0.45 - HEAD, 0.09, worn(OLD, side + seed));
      beam("timber", s.point(RIDGE + side * 1.06, HEAD + 0.06, 0.05), s.point(RIDGE + side * 0.13, 79.34, 0.05), 0.13, worn(OLD, side * 3 + seed), false, 0.075);
    }
  }
  // Squared purlins from one verge to the other.
  for (const [k, u] of [W + 0.13, RIDGE - 1.36, RIDGE, RIDGE + 1.36, E - 0.13].entries()) {
    const y = slope(u) - 0.17 - (k === 2 ? 0.05 : 0.15);
    for (const [a, b] of [[ROOF.s + 0.07, 0.06], [N - 0.06, ROOF.n - 0.07]]) plank("timber", at(u, a, y), at(u, b, y), 0.24, 0.24, worn(OLD, k * 3 + a));
  }
}

/** Other sides: four louvred leaves on the deck, boards and one small window on the west and at the back. */
function sides() {
  const door = opening(0.94, 1.94, DECK.level + 0.03, 77.93, 0.1, { solid: true }), window = opening(1.25, 1.75, 77.05, 77.75), rear = opening(3.0, 3.6, 77.1, 77.7);
  const low = (u, v) => ground(...cabinAt(u, v)) - 0.3;
  framed(east, 0, N, [N - 0.075], [door], (v) => low(E + 0.15, v));
  framed(west, 0, N, [N - 0.075], [window], (v) => low(W - 0.15, v));
  framed(north, W, E, [W + 0.075, 2.445, 4.245, E - 0.075], [rear], (u) => low(u, N + 0.15));
  for (const [k, u] of [E - 0.02, W + 0.02].entries()) {
    plank("timber", at(u, 0.05, (PLATE + HEAD) / 2), at(u, N + 0.2, (PLATE + HEAD) / 2), 0.17, 0.2, worn(OLD, k));
    plank("timber", at(u, 0.08, SILL - 0.09), at(u, N + 0.1, SILL - 0.09), 0.2, 0.18, worn(OLD, k + 4));
  }
  plank("timber", at(W - 0.05, N, SILL - 0.09), at(E + 0.05, N, SILL - 0.09), 0.2, 0.18, OLD);
  plank("timber", at(W - 0.1, N + 0.02, (PLATE + HEAD) / 2), at(E + 0.1, N + 0.02, (PLATE + HEAD) / 2), 0.19, 0.2, OLD);
  east.put("paint", (door.a + door.b) / 2, (door.y0 + door.y1) / 2, -0.085, door.b - door.a, door.y1 - door.y0, 0.02, BACKING);
  casing(east, door, 0xd8a452, { wide: 0.08, ears: 0.3, foot: false });
  closedShutters(east.e, east.map((door.a + door.b) / 2), (door.y0 + door.y1) / 2, door.b - door.a, door.y1 - door.y0, color(RASPBERRY).multiplyScalar(1.35), { leaves: 4, louvres: true, off: -0.02 });
  for (const [s, h] of [[west, window], [north, rear]]) { sash(s, h, 1, { shade: OAK }); casing(s, h, 0xd8a452, { wide: 0.065, ears: 0 }); }
}

function roof() {
  const { w, e, s, n } = ROOF, deck = (u) => slope(u) + 0.02;
  for (const [k, u] of [[0, w], [1, e]]) {
    stoneSlabs([at(u, s, deck(u)), at(u, n, deck(u)), at(RIDGE, n, deck(RIDGE)), at(RIDGE, s, deck(RIDGE))], SLATES, { gauge: 0.2, thick: 0.04, seed: 5 + k });
    // Close boarding under the slabs, on a few rafters.
    const quad = [at(u, s, deck(u) - 0.02), at(u, n, deck(u) - 0.02), at(RIDGE, n, deck(RIDGE) - 0.02), at(RIDGE, s, deck(RIDGE) - 0.02)];
    for (let i = 0, count = 14; i < count; i++) { const p = (a, b, t) => a.map((c, j) => mix(c, b[j], t)), t = (i + 0.5) / count; beam("timber", p(quad[0], quad[3], t), p(quad[1], quad[2], t), 3.99 / count - 0.004, worn(0xa07848, i + k * 20), false, 0.022); }
    for (let i = 0; i < 6; i++) { const v = mix(s + 0.35, n - 0.35, i / 5); if (v < 0 || v > N) continue; plank("timber", at(u + (k ? -0.02 : 0.02), v, deck(u) - 0.1), at(RIDGE, v, deck(RIDGE) - 0.1), 0.1, 0.12, worn(OLD, i + k * 9)); }
    // Verge: broad board over a narrower one; fascia, half-round gutter on its brackets.
    for (const [v, out] of [[s, -1], [n, 1]]) {
      plank("timber", at(u, v + 0.02 * out, deck(u) - 0.1), at(RIDGE, v + 0.02 * out, deck(RIDGE) - 0.1), 0.05, 0.2, worn(0xddb274, k + v));
      plank("timber", at(u + (k ? -0.12 : 0.12), v - 0.03 * out, deck(u) - 0.21), at(RIDGE, v - 0.03 * out, deck(RIDGE) - 0.25), 0.045, 0.13, worn(0xc8923e, k + v + 3));
    }
    const out = k ? 0.075 : -0.075, y = deck(u) - 0.07;
    plank("paint", at(u + out * 0.15, s + 0.04, y), at(u + out * 0.15, n - 0.04, y), 0.02, 0.12, 0x3d4244);
    beam("zinc", at(u + out, s - 0.02, y - 0.05), at(u + out, n + 0.2 * k, y - 0.05), 0.058, ZINC, true);
    // Rain pipe swung back to the corner of the wall.
    const pipe = k ? [[u + out, n + 0.1, y - 0.09], [u + out, n + 0.1, y - 0.22], [E + 0.12, N - 0.14, 77.9], [E + 0.12, N - 0.14, DECK.level + 0.05]] : [[u + out, n - 0.1, y - 0.09], [u + out, n - 0.1, y - 0.22], [W - 0.12, N - 0.1, 77.9], [W - 0.12, N - 0.1, ground(...cabinAt(W - 0.12, N - 0.1)) - 0.05]];
    for (let i = 1; i < pipe.length; i++) beam("zinc", at(...pipe[i - 1]), at(...pipe[i]), 0.04, ZINC, true);
  }
  // Slabs bedded on the ridge; log that holds the snow on the east slope.
  for (let v = s, i = 0; v < n - 0.05; i++) { const long = 0.42 + 0.3 * noise(i * 2.3), b = Math.min(n, v + long); plank("rock", at(RIDGE + 0.05 * (i % 2 ? 1 : -1), v, deck(RIDGE) + 0.075), at(RIDGE + 0.05 * (i % 2 ? 1 : -1), b - 0.01, deck(RIDGE) + 0.085), 0.36, 0.035, color(SLATES).multiplyScalar(1.0 + 0.5 * noise(i))); v = b; }
  beam("timber", at(5.5, 0.55, deck(5.5) + 0.19), at(5.5, n - 0.1, deck(5.5) + 0.19), 0.09, worn(0x8a8078, 4), true);
  for (const v of [1.0, 2.3, 3.5]) beam("paint", at(5.61, v, deck(5.61) + 0.07), at(5.61, v, deck(5.61) + 0.26), 0.035, 0x5a4a40, false, 0.03);
}

/** Deck of old squared logs before the shutters, its iron rails, steps down to the court. */
function deck() {
  const { level, east: e, south: s, north: n, stair, run } = DECK, foot = (u, v) => ground(...cabinAt(u, v));
  const count = 7, wide = (e - E - 0.02) / count;
  for (let k = 0; k < count; k++) plank("timber", at(E + 0.03 + wide * (k + 0.5), s, level - 0.025), at(E + 0.03 + wide * (k + 0.5), n, level - 0.025), wide - 0.008, 0.05, worn(OLD, k * 1.7));
  for (const [k, v] of [s + 0.12, 1.35, n - 0.12].entries()) {
    plank("timber", at(E + 0.02, v, level - 0.17), at(e + 0.05, v, level - 0.17), 0.2, 0.22, worn(PALE, k));
    for (const u of [E + 0.2, e - 0.14]) box("timber", ...at(u, v, (level - 0.28 + foot(u, v) - 0.2) / 2), 0.2, level - 0.28 - foot(u, v) + 0.2, 0.2, -0.049, worn(OLD, k + u));
  }
  // Iron posts and two rods.
  const line = [[E + 0.1, s + 0.05], [e - 0.05, s + 0.05], [e - 0.05, stair[0] - 0.03]], rust = 0x4a3a32, posts = [line[0], [6.8, s + 0.05], line[1], [e - 0.05, 0.98], line[2], [e - 0.05, n - 0.03], [E + 0.1, n - 0.03]];
  for (const [u, v] of posts) beam("paint", at(u, v, level), at(u, v, level + 0.93), 0.012, rust, true);
  for (const h of [0.3, 0.6, 0.9]) for (const [p, q] of [[line[0], line[1]], [line[1], line[2]], [posts[5], posts[6]]]) beam("paint", at(...p, level + h), at(...q, level + h), h > 0.8 ? 0.012 : 0.007, rust, true);
  const m = (stair[0] + stair[1]) / 2, to = foot(e + run, m) + 0.02, [a, b] = [cabinAt(e, m), cabinAt(e + run, m)];
  flight({ from: [...a, level], to: [...b, to], width: stair[1] - stair[0], count: 7 }, OLD, "timber");
}

/** Curve of the gate: high in the middle, low against the pillar; t from the middle to the pillar. */
const crest = (t) => { const s = Math.max(0, Math.min(1, (t - 0.12) / 0.7)); return mix(1.69, 1.45, s * s * (3 - 2 * s)); };

/** Leaf of the gate between two places z of its line: frame, slats, curved upper rail. */
function gateLeaf(from, to, slats, curve) {
  const y = GATE.level + 0.055, x = GATE.x, wide = Math.abs(to - from), pt = (t, h, d = 0) => [x + d, y + h, mix(from, to, t)], bar = (a, b, w, deep = 0.045) => beam("paint", a, b, deep, RED, false, w), stile = 0.05 / wide;
  for (const t of [stile, 1 - stile]) box("paint", ...pt(t, curve(t) / 2), 0.05, curve(t), 0.1, 0, RED);
  for (const [h, w] of [[0.09, 0.18], [0.85, 0.07]]) box("paint", ...pt(0.5, h), 0.045, w, wide - 0.2, 0, RED);
  const steps = 14;
  for (let k = 0; k < steps; k++) { const [a, b] = [mix(2 * stile, 1 - 2 * stile, k / steps), mix(2 * stile, 1 - 2 * stile, (k + 1) / steps)]; bar(pt(a, curve(a) - 0.045), pt(b + 0.004, curve(b) - 0.045), 0.09); }
  for (let k = 0; k < slats; k++) { const t = mix(2 * stile, 1 - 2 * stile, (k + 0.75) / (slats + 0.5)), top = curve(t) - 0.08; for (const [p, q] of [[0.18, 0.815], [0.885, top]]) box("paint", ...pt(t, (p + q) / 2), 0.028, q - p, 0.085, 0, RED); }
}

function gate() {
  const { x, south: s, north: n, post, level } = GATE, middle = (s + n) / 2, half = 0.17;
  for (const z of [s, n]) {
    box("aged", x, level + 0.81, z, 0.34, 1.9, 0.34, 0, CONCRETE);
    box("aged", x, level + 1.785, z, 0.46, 0.05, 0.46, 0, 0xc6c6be);
  }
  gateLeaf(middle + 0.008, s - half - 0.03, 9, crest);
  gateLeaf(middle - 0.008, n + half + 0.03, 9, crest);
  box("paint", x + 0.03, level + 0.05, middle, 0.09, 0.09, 0.2, 0, 0x5c1420);
  // Small gate, its tall red post against the bank; hinges of the leaves.
  gateLeaf(n - half - 0.02, post + 0.09, 4, (t) => mix(1.69, 1.42, t * t * (3 - 2 * t)));
  box("paint", x, level + 0.86, post, 0.13, 1.84, 0.13, 0, RED);
  for (const [z, w] of [[s - half - 0.015, 0.04], [n + half + 0.015, 0.04], [n - half - 0.01, 0.03]]) for (const h of [0.2, 1.36]) box("paint", x, level + h, z, 0.05, 0.05, w, 0, 0x5c1420);
  box("paint", x + 0.045, level + 1.02, post + 0.17, 0.05, 0.03, 0.13, 0, 0x24262a);
  // Concrete sill under the leaves, flush with the asphalt.
  box("aged", x, drive(x) - 0.09, middle, 0.3, 0.21, s - n - 2 * half, 0, 0xbdbcb4);
  // Bell plate, lamp on the pillar.
  box("paint", x + 0.177, level + 1.5, n + 0.04, 0.014, 0.12, 0.1, 0, 0xc9c6b8);
  box("paint", x + 0.02, level + 1.86, n, 0.09, 0.11, 0.09, 0, 0xd8d2c2);
}

/** Planter of grey resin, its earth. */
function planter(x, z, [w, d], high, yaw, base = ground(x, z)) {
  const c = Math.cos(yaw), s = Math.sin(yaw), put = (dx, dz, sx, sz, h0, h1, shade, mat = "paint") => box(mat, x + dx * c + dz * s, base + (h0 + h1) / 2, z - dx * s + dz * c, sx, h1 - h0, sz, yaw, shade);
  for (const k of [-1, 1]) { put((k * (w - 0.03)) / 2, 0, 0.03, d, 0, high, PLANTER); put(0, (k * (d - 0.03)) / 2, w - 0.06, 0.03, 0, high, PLANTER); }
  put(0, 0, w - 0.06, d - 0.06, 0.02, high - 0.06, 0x4a3b30, "dirt");
  return base + high - 0.06;
}

function forecourt() {
  // Conical dwarf spruce with its red berries before the north pillar, tall planter past the small gate, barberry in the south one.
  const front = planter(-193.3, -96.55, [0.62, 1.0], 0.56, 0.1);
  for (let k = 0; k < 5; k++) plantFlower("dry", -193.3 + 0.18 * (noise(k * 2.7) - 0.5), front, -96.42 + 0.1 * k, { size: 0.4 + 0.2 * noise(k), yaw: k * 2.4, tints: [0xb03a28, 0xc4562c], seed: k });
  planter(-193.45, -98.2, [0.44, 0.44], 1.0, 0.05);
  const south = planter(-193.35, -92.3, [0.46, 0.66], 0.52, 0.05, 74.98);
  for (let k = 0; k < 7; k++) plantFlower("dry", -193.35 + 0.13 * (noise(k * 2.1) - 0.5), south, -92.54 + 0.08 * k, { size: 0.62 + 0.3 * noise(k), yaw: k * 2.4, tints: [0x7c3a30, 0x9a5a3c], seed: k });

  // Pier of large stones that ends the old bed, dry-stone walls of the spruce and of the bank.
  rubbleWall([[-193.05, -93.15], [-193.05, -91.85]], { height: 0.62, width: 0.95, material: "masonry", shade: 0xb4ac9e, cap: 0x9aa398, seed: 72, topAt: (_x, z) => 75.05 - 0.1 * Math.max(0, z + 92.2) });
  rubbleWall(BED_WALL, { height: 1.1, width: 0.42, material: "masonry", shade: 0xc4b9a4, cap: 0xb8b09e, seed: 101, topAt: (_x, z) => 75.82 - 0.1 * Math.max(0, -99.5 - z) });
  rubbleWall(COURT_WALL, { height: 1.1, width: 0.4, material: "masonry", shade: 0xc0b6a2, cap: 0xb4ac9a, seed: 103, topAt: (x) => 75.75 + 0.06 * Math.max(0, -194.5 - x) });
  // Mesh panels on their grey posts before the bed.
  const panels = [[-193.05, -98.45], [-192.92, -99.85], [-193.2, -100.9]], grey = 0x3c4448, foot = panels.map(([x, z]) => ground(x, z));
  wireMesh(panels.map(([x, z], k) => [x, foot[k] + 0.06, foot[k] + 1.26, z]), 0x4a5458, { cell: [0.06, 0.2], plain: true });
  for (const [k, [x, z]] of panels.entries()) box("paint", x, foot[k] + 0.62, z, 0.05, 1.4, 0.05, 0, grey);
}

/** Fence of round rails on squat posts, from the south pillar along the track. */
function railFence() {
  const line = [[-193.0, -91.75], [-193.25, -90.95], [-195.7, -91.15], [-198.2, -91.3], [-200.7, -91.45], [-203.2, -91.6], [-205.7, -91.7]], foot = line.map(([x, z]) => ground(x, z)), wood = 0x9a8f7e;
  for (const [k, [x, z]] of line.entries()) beam("timber", [x, foot[k] - 0.3, z], [x, foot[k] + 1.12, z], 0.075, color(0x8f957c).multiplyScalar(1.15 + 0.2 * noise(k)), true);
  for (let k = 1; k < line.length; k++) {
    const e = segment(line[k - 1], line[k], -1);
    for (const [j, h] of [0.2, 0.56, 0.95].entries()) beam("timber", e.at(-0.1, foot[k - 1] + h + 0.04 * (k % 2), 0.09), e.at(e.len + 0.1, foot[k] + h + 0.04 * (k % 2), 0.09), 0.055, worn(wood, k * 3 + j), true);
  }
}

export function addRedGateChalet() {
  gable();
  points();
  sides();
  roof();
  deck();
  gate();
  forecourt();
  railFence();
}
