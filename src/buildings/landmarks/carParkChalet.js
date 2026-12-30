// Chalet 31, below the church: gable on the valley with its deep loggia under the roof, on five double posts, long balcony on a cast slab, yellow shutters;
// boards with cover strips on the three other sides, broad roof of dark steel with its rows of snow stops. Front on the valley from two photographs of
// December 2026 (1 pixel of residual), east and north fronts from the panoramas BGK_W6, 8mpWlK and Z56dnu (October 2024), roof and chimneys from the PCRS
// orthophoto and the LiDAR. The openings of the south front follow the floors.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { carParkChaletAt as plan, ENTRANCE, yardAt } from "../../world/carParkChalet.js";
import { boardGuard, cappedStack, leaves, lined, pierced, scallops, swanEnd, teeth } from "../chaletJoinery.js";
import { closedShutters, lattice } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { casement, door } from "../joinery.js";
import { logPile } from "../logPile.js";
import { wallQuad } from "../openings.js";
import { battens, planSides } from "../planSides.js";
import { beam, box, facadePanel, fixtureBox, flowerBox, object, plank } from "../primitives.js";
import { steelSheets } from "../steelSheets.js";
import { castSlab } from "../trough.js";
import { boarded, wood } from "./bendFarm.js";
import { picnicTable } from "./churchYard.js";
import { leaf } from "./crossedFarm.js";
import { wallLantern } from "../wallLantern.js";

const W = 2.42, E = 10.3, N = 0.92, S = 14.93, RIDGE = 10.5, ROOF = { w: 0, e: 11.15, n: 0, s: 16.35 };
const GARAGE = [2.3, 4.6, 50.1, 51.92]; // Garage door of the valley front: from, to, foot, head.
const BASE = 56.06, DECK = 52.67, LOGGIA = 56.02, FRONT = 0.28, YAW = Math.atan2(0.4155, 0.9096);
const WHITE = 0xefe5cc, BOARDS = color(0xc87a30).multiplyScalar(1.7), HONEY = 0xe0ac5a, FRAME = 0x4b2c20, SHEET = 0x4f5d69, TIMBER = 0x9a6238, CAP = 0x6a6c66, GUTTER = 0x6f7676, PIPE = 0xaab0b0, BACKING = 0x2e1c14;
const GOLD = color(0xd2861c).multiplyScalar(1.45), SHUTTER = color(0xc88a20).multiplyScalar(1.45), FADED = color(0xb8866a).multiplyScalar(1.4), PALE = color(0xa27c5e).multiplyScalar(1.45), POST = color(0xa06c36).multiplyScalar(1.4), BEAM = color(0xba7426).multiplyScalar(1.45), FASCIA = color(0xd6a050).multiplyScalar(1.6);
const kit = houseKit(plan), point = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const { south, north, east } = planSides(plan, { across: [W, E], along: [N, S] });
const slope = (v) => (v < RIDGE ? 57 + 0.4035 * v : 61.237 - 0.418 * (v - RIDGE)), under = (v) => slope(v) - 0.07;
const put = (material, u, v, y, su, sy, sv, shade) => { const [x, z] = plan(u, v); box(material, x, y, z, su, sy, sv, YAW, shade); };
const hole = (a, b, y0, y1) => ({ a: Math.min(a, b), b: Math.max(a, b), y0, y1, depth: 0.12, reveal: FRAME });
const meadow = (u, v) => ground(...plan(u, v)) - 0.3;

/** Window of the side `f` in the place `h` left in its wall. */
function glaze(f, h, columns = 1) {
  const [u0, u1] = [f.map(h.a), f.map(h.b)].sort((p, q) => p - q);
  casement(f.e, { ...h, u0, u1 }, { columns, rows: 1, shade: FRAME, pane: 0x39434a });
}
const shut = (f, h) => closedShutters(f.e, f.map((h.a + h.b) / 2), (h.y0 + h.y1) / 2, h.b - h.a, h.y1 - h.y0, HONEY, { leaves: 1 });

function eastFront() {
  const f = east(E), foot = (v) => meadow(E + 0.15, v), low = [hole(9.4, 9.97, 55.08, 56.02), hole(7.1, 7.7, 55.08, 56.02)];
  const high = [hole(11.05, 12.1, 57.46, 58.84), hole(7.7, 8.65, 57.46, 58.84), hole(5.58, 6.2, 57.22, 58.08)], store = hole(12.15, 13.2, 55.0, 56.0), way = { ...hole(3.05, 3.8, ground(...plan(E + 0.4, 3.4)) + 0.06, 55.5), solid: true };
  f.panel("plaster", 6.75, S, foot, BASE, WHITE, low);
  f.panel("plaster", N, 2.9, foot, 55.5, WHITE);
  f.panel("timber", 6.75, S, BASE, under, BOARDS, high.slice(0, 2), [RIDGE]);
  f.panel("timber", 2.9, 6.75, foot, under, BOARDS, [high[2], way]);
  f.panel("timber", N, 2.9, 55.5, under, BOARDS);
  battens(f, 6.8, S, BASE - 0.03, under, BOARDS, 0.23, high);
  battens(f, 2.95, 6.75, (v) => foot(v) + 0.2, under, BOARDS, 0.23, [high[2], way]);
  battens(f, N, 2.9, 55.47, under, BOARDS, 0.23);
  for (const h of [...low, high[2]]) glaze(f, h);
  for (const h of high.slice(0, 2)) closedShutters(f.e, f.map((h.a + h.b) / 2), (h.y0 + h.y1) / 2, h.b - h.a, h.y1 - h.y0, color(BOARDS).multiplyScalar(0.72), { leaves: 1, off: 0.045 });
  for (const h of low) f.put("aged", (h.a + h.b) / 2, h.y0 - 0.03, 0.05, 0.72, 0.06, 0.14, 0xb5b2a8);
  shut(f, store);
  // Garden door between its two golden leaves, logs stacked under slates along the wall.
  leaf(f, way, color(0x8a4a24).multiplyScalar(1.5), { n: 5 });
  f.put("aged", 3.42, way.y0 - 0.04, 0.2, 0.95, 0.08, 0.5, 0xb5b2a8);
  leaves(f.e, Math.min(f.map(way.a), f.map(way.b)), Math.max(f.map(way.a), f.map(way.b)), way.y0 + 0.04, way.y1, SHUTTER, { wide: 0.37, off: 0.045 });
  const [from, to] = [f.map(9.3), f.map(13.5)].sort((p, q) => p - q), soil = (t) => { const [x, , z] = f.e.at(t, 0, 0.5); return ground(x, z) + 0.04; }, top = (t) => 54.86 + 0.06 * Math.sin(t * 2.6);
  logPile(f.e, from, to, soil, top, 0.72, 313, 0xb4a08a, 0.62);
  for (let k = 0; k < 9; k++) { const t = mix(from + 0.25, to - 0.25, k / 8), [x, , z] = f.e.at(t, 0, 0.42 + 0.06 * (k % 3)); box("rock", x, top(t) + 0.03 + 0.025 * (k % 2), z, 0.62, 0.025, 0.74, YAW + Math.PI / 2 + 0.12 * ((k % 3) - 1), 0x7d8386); }
}

function northFront() {
  const f = north(N), foot = (u) => meadow(u, N - 0.15), top = () => under(N), small = hole(7.38, 8.04, 55.82, 56.45), wide = hole(4.34, 5.5, 54.04, 55.38), entry = { ...hole(3.22, 4.18, ENTRANCE, 53.08), depth: 0.2, solid: true };
  f.panel("plaster", W, 9.45, foot, 53.26, WHITE, [entry]);
  f.panel("plaster", W, 3.83, 53.26, top, WHITE);
  f.panel("plaster", 9.45, E, foot, 55.52, WHITE);
  f.panel("timber", 3.83, 9.45, 53.26, top, BOARDS, [small, wide]);
  f.panel("timber", 9.45, E, 55.52, top, BOARDS);
  battens(f, 3.86, 9.42, 53.24, top, BOARDS, 0.23, [small, wide]);
  battens(f, 9.48, E, 55.5, top, BOARDS, 0.23);
  glaze(f, small);
  casement(f.e, { ...wide, u0: Math.min(f.map(wide.a), f.map(wide.b)), u1: Math.max(f.map(wide.a), f.map(wide.b)) }, { columns: 2, rows: 1, shade: color(0x9a5c2c).multiplyScalar(1.4), pane: 0x39434a });
  leaves(f.e, Math.min(f.map(wide.a), f.map(wide.b)), Math.max(f.map(wide.a), f.map(wide.b)), wide.y0, wide.y1, SHUTTER, { off: 0.045, wide: 0.54, sides: [f.map(1) > f.map(0) ? 1 : -1] });
  // Entrance on the drive.
  const inner = { ...f.e, at: (u, y, d) => f.e.at(u, y, d - 0.2) };
  door(inner, Math.min(f.map(entry.a), f.map(entry.b)), Math.max(f.map(entry.a), f.map(entry.b)), entry.y0, entry.y1, { glazed: true, shade: FRAME });
  f.put("aged", 3.7, ENTRANCE - 0.09, 0.42, 1.5, 0.18, 0.96, 0xa9a69c);
}

/** Pane under the slope of the roof, at the back of the wall between its lining boards. */
function gablePane(e, a, b, foot) {
  const top = (u) => slope(u + N) - 0.5, d = -0.13, edge = 0.07, middle = -0.02;
  facadePanel(e, "glass", a + edge, b - edge, foot + edge, foot + edge, top(a + edge) - edge, top(b - edge) - edge, color(0x4f5c62), d);
  const bar = (p, q, wide, high) => plank("timber", p, q, wide, high, GOLD);
  for (const u of [a + 0.012, b - 0.012]) beam("timber", e.at(u, foot, middle), e.at(u, top(u) + 0.02, middle), 0.024, GOLD, false, 0.27);
  bar(e.at(a, foot + 0.012, middle), e.at(b, foot + 0.012, middle), 0.27, 0.024);
  bar(e.at(a, top(a) - 0.012, middle), e.at(b, top(b) - 0.012, middle), 0.27, 0.024);
  for (const u of [a + 0.055, b - 0.055]) beam("timber", e.at(u, foot, d + 0.02), e.at(u, top(u), d + 0.02), 0.07, wood(BEAM, 1), false, 0.06);
  bar(e.at(a, foot + 0.055, d + 0.02), e.at(b, foot + 0.055, d + 0.02), 0.06, 0.07);
  bar(e.at(a, top(a) - 0.055, d + 0.02), e.at(b, top(b) - 0.055, d + 0.02), 0.06, 0.07);
  // Boards from the head of the pane to the soffit.
  boarded(e, a, b, (u) => top(u) - 0.01, (u) => slope(u + N) - 0.15, GOLD, { width: 0.21, seed: 6190 });
}

/** Gable on the valley: render, golden boards behind the loggia. */
function valleyFront() {
  const v = (t) => t - N, shift = ([a, b, foot, head]) => [v(a), v(b), foot, head], roofAt = (_u, t) => slope(t) - 0.12;
  const hatch = [4.02, 4.6, 56.24, 57.26], ways = [[8.38, 9.95, LOGGIA + 0.1, 58.5], [10.62, 12.24, LOGGIA + 0.1, 58.5]], panes = [[8.38, 9.95, 58.88, Infinity], [10.62, 12.24, 58.88, Infinity]];
  const rooms = [[2.75, 3.98, 53.32, 54.9]], doors = [[6.64, 7.95, DECK + 0.03, 55.42], [12.86, 14.14, DECK + 0.03, 55.46]], low = [[6.6, 7.8, 51.3, 52.32], [12.4, 13.9, 51.3, 52.3]], entry = [9.43, 10.6, yardAt(10) + 0.03, 52.32], span = [v(3.14), 99];
  const e = kit.wall([W, N], [W, S], -1, roofAt, pierced([GARAGE, hatch, ...ways, ...panes, ...rooms, ...doors, ...low, entry].map(shift), span, (t) => (t < span[0] ? [[99, "plaster", WHITE]] : [[56.1, "plaster", WHITE], [99, "paint", BACKING]])), { ridge: RIDGE, foot: 49.7 });
  boarded(e, span[0], v(S), () => 56.07, (t) => roofAt(W, t + N) - 0.03, GOLD, { width: 0.21, spread: 0.24, tight: true, seed: 6110 }, [hatch, ...ways, ...panes].map(shift));
  lined(e, shift(hatch), GOLD, { out: 0.115 });
  for (const w of ways) lined(e, shift(w), GOLD, { door: true, out: 0.115, lights: 2 });
  for (const w of panes) gablePane(e, ...shift(w));
  for (const [a, b] of ways) fixtureBox(e, "timber", v((a + b) / 2), 58.72, 0.1, b - a + 0.2, 0.3, 0.12, wood(GOLD, 3));
  for (const w of rooms) { lined(e, shift(w), GOLD, { lights: 2 }); leaves(e, v(w[0]), v(w[1]), w[2], w[3], SHUTTER); }
  for (const w of doors) { lined(e, shift(w), GOLD, { door: true, lights: 2 }); leaves(e, v(w[0]), v(w[1]), w[2] + 0.05, w[3], SHUTTER, { brace: 2 }); }
  for (const [k, w] of low.entries()) { lined(e, shift(w), GOLD, { lights: 2 }); leaves(e, v(w[0]), v(w[1]), w[2], w[3], k ? FADED : SHUTTER); }
  lined(e, shift(entry), GOLD, { door: true });
  leaves(e, v(entry[0]), v(entry[1]), entry[2] + 0.05, entry[3], SHUTTER, { brace: 2 });
  closedShutters(e, v(10.4), 54.62, 1.2, 1.76, color(HONEY).multiplyScalar(1.15), { leaves: 2 });
  for (const s of [-1, 1]) for (const y of [54, 55.24]) fixtureBox(e, "iron", v(10.4 + 0.38 * s), y, 0.082, 0.4, 0.035, 0.012, 0x2b2825);
  fixtureBox(e, "paint", v(3.36), 53.28, 0.04, 1.36, 0.05, 0.1, FRAME);

  // Sectional door, white, at the back of its reveal; lantern between the shutters of the ground floor.
  const [left, right, foot, head] = shift(GARAGE), rows = 5, tall = (head - foot) / rows;
  for (let k = 0; k < rows; k++) {
    fixtureBox(e, "paint", (left + right) / 2, foot + tall * (k + 0.5), -0.2, right - left, tall - 0.01, 0.04, 0xcfcec6);
    for (const s of [-1, 0, 1]) fixtureBox(e, "paint", (left + right) / 2 + s * 0.74, foot + tall * (k + 0.5), -0.178, 0.6, tall - 0.13, 0.014, 0xd6d5cd);
  }
  fixtureBox(e, "paint", (left + right) / 2, (foot + head) / 2, -0.225, right - left, head - foot, 0.02, 0x8f8f8a);
  fixtureBox(e, "paint", (left + right) / 2, foot + 0.72, -0.165, 0.12, 0.03, 0.03, 0x2f3130);
  const eye = [(left + right) / 2, (foot + head) / 2, 0.3], corners = [[left, foot], [left, head], [right, head], [right, foot]];
  for (let k = 1; k < 4; k++) wallQuad(e, "plaster", [[...corners[k - 1], 0], [...corners[k], 0], [...corners[k], -0.22], [...corners[k - 1], -0.22]], eye, color(WHITE));
  const lamp = [v(11.32), 52.2];
  fixtureBox(e, "timber", lamp[0], lamp[1], 0.03, 0.12, 0.42, 0.03, FADED);
  wallLantern(e, lamp[0], lamp[1] + 0.15, { depth: 0.045, reach: 0.2, drop: 0.05, high: 0.19, sides: 4, iron: 0x3f342c, coat: "paint" });

  // Long balcony on its slab.
  castSlab(point, [[W, 4.55], [FRONT, 4.55], [FRONT, 15.35], [W, 15.35]], () => DECK, DECK - 0.2, 0xc9bfa8, 3);
  castSlab(point, [[W, 4.55], [FRONT, 4.55], [FRONT, 15.35], [W, 15.35]], () => DECK - 0.2, DECK - 0.18, 0xc9bfa8, 0);
  const guard = { top: 53.78, foot: DECK + 0.04, rails: [DECK + 0.26, 53.66], wide: 0.105, pitch: 0.165, shade: PALE, rail: PALE, post: POST, under: DECK - 0.08, size: 0.1 };
  const l = kit.side([FRONT + 0.05, 4.6], [FRONT + 0.05, 15.3], -1);
  boardGuard(l, { ...guard, posts: Array.from({ length: 8 }, (_, k) => mix(0.05, l.len - 0.05, k / 7)) });
  for (const [t, orient, b] of [[4.6, 1, W - 0.05], [15.3, -1, W - 0.05]]) boardGuard(kit.side([FRONT + 0.1, t], [b, t], orient), { ...guard, posts: [] });
}

/** Loggia of the gable: beams out of the wall, floor of planks, double posts up to the purlins, guards with their flower boxes. */
function loggia(cut) {
  const posts = [5.76, 8.16, 10.5, 12.9, 15.2], foot = LOGGIA - 0.44, line = 0.3;
  for (let k = 0; k < 9; k++) plank("timber", point(mix(line - 0.1, W, (k + 0.5) / 9), 5.6, LOGGIA - 0.03), point(mix(line - 0.1, W, (k + 0.5) / 9), 15.34, LOGGIA - 0.03), 0.23, 0.05, wood(BEAM, k).multiplyScalar(0.9));
  for (const v of [6.96, 9.33, 11.7, 14.05]) beam("timber", point(W, v, LOGGIA - 0.13), point(line, v, LOGGIA - 0.13), 0.09, wood(BEAM, 2), false, 0.14);
  for (const [k, v] of posts.entries()) {
    const top = slope(v) - 0.46, y = slope(v) - 0.3;
    for (const s of [-1, 1]) beam("timber", point(line, v + 0.13 * s, foot), point(line, v + 0.13 * s, top + 0.14), 0.085, wood(POST, k * 2 + s), false, 0.2);
    // Floor beam and purlin between the two boards of the post, their ends rounded.
    beam("timber", point(W + 0.05, v, LOGGIA - 0.24), point(line - 0.1, v, LOGGIA - 0.24), 0.17, wood(BEAM, k), false, 0.24);
    beam("timber", point(W + 0.1, v, y), point(line - 0.1, v, y), 0.17, wood(BEAM, k + 1), false, 0.24);
    for (const h of [LOGGIA - 0.24, y]) { const [x, z] = plan(line - 0.22, v); object(cut.swan, "timber", x, h, z, 0.24, 0.24, 0.17, YAW + Math.PI, wood(FASCIA, k).multiplyScalar(0.75)); }
    fixtureBox(kit.side([line, v - 0.3], [line, v + 0.3], -1), "timber", 0.3, foot + 0.05, 0, 0.18, 0.08, 0.16, wood(POST, k));
  }
  const guard = { top: 57.16, foot: LOGGIA + 0.14, rails: [LOGGIA + 0.36, 57.05], wide: 0.105, pitch: 0.172, shade: PALE, rail: PALE, post: POST, posts: [] };
  for (let k = 1; k < posts.length; k++) {
    const e = kit.side([line, posts[k - 1] + 0.18], [line, posts[k] - 0.18], -1);
    boardGuard(e, guard);
    fixtureBox(e, "timber", e.len / 2, LOGGIA - 0.13, 0.02, e.len, 0.16, 0.09, wood(BEAM, k));
    flowerBox(e, e.len * 0.45, 56.98, 0.2, 0.95, [0xb8604c, 0xc47a62, 0x9a4a40], { box: 0xb5653f, seed: 6120 + k });
  }
  for (const [v, orient] of [[posts[0], 1], [posts[4], -1]]) boardGuard(kit.side([line + 0.12, v], [W - 0.08, v], orient), guard);
  // Post from the corner of the lower balcony, brace under the last beam.
  put("timber", FRONT + 0.12, 15.2, (DECK + foot) / 2, 0.15, foot - DECK, 0.15, wood(POST, 3));
  beam("timber", point(W - 0.02, 15.2, LOGGIA - 1.25), point(1.15, 15.2, LOGGIA - 0.34), 0.13, wood(BEAM, 4), false, 0.15);
}

function southFront() {
  const g = south(S), below = (u) => meadow(u, S + 0.15), rooms = [hole(4.0, 5.2, 53.5, 54.9), hole(7.6, 8.8, 53.5, 54.9)], loft = [hole(4.2, 5.1, 56.7, 57.8), hole(7.4, 8.3, 56.7, 57.8)];
  g.panel("plaster", W, E, below, BASE, WHITE, rooms);
  g.panel("timber", W, E, BASE, () => under(S), BOARDS, loft);
  battens(g, W, E, BASE - 0.03, () => under(S), BOARDS, 0.23, loft);
  for (const h of loft) glaze(g, h);
  for (const h of rooms) { glaze(g, h, 2); g.put("aged", (h.a + h.b) / 2, h.y0 - 0.03, 0.05, 1.4, 0.06, 0.14, 0xb5b2a8); leaves(g.e, g.map(h.a), g.map(h.b), h.y0, h.y1, SHUTTER); }
  // Trellis beside the corner of the yard.
  const e = kit.side([W + 0.1, S + 0.1], [W + 0.1, 16.5], -1), y = Math.max(ground(...plan(W, S)), ground(...plan(W, 16.4)));
  lattice(e, 0.05, e.len, y + 0.1, y + 1.35, 0, FADED, 0.14);
}

function roof(cut) {
  const v = (x, z) => 0.4155 * (x - 194) + 0.9096 * (z - 120.1), u = (x, z) => 0.9096 * (x - 194) - 0.4155 * (z - 120.1);
  const ring = (v0, v1) => [[ROOF.w, v0], [ROOF.e, v0], [ROOF.e, v1], [ROOF.w, v1]].map((p) => plan(...p)), on = (x, z) => slope(v(x, z));
  roofing([[ring(ROOF.n, RIDGE), on, "paint", SHEET], [ring(RIDGE, ROOF.s), on, "paint", SHEET]], ([x, , z]) => [u(x, z) / 1.6, v(x, z) / 1.6], { fascia: 0x8a7a68, timber: TIMBER, gutters: GUTTER });
  for (const s of [-1, 1]) plank("tiles", point(ROOF.w, RIDGE + 0.09 * s, slope(RIDGE) - 0.014), point(ROOF.e, RIDGE + 0.09 * s, slope(RIDGE) - 0.014), 0.2, 0.012, 0x5b6267);
  // Verges: folded cap, broad fascia sawn in scallops along its foot.
  for (const [u0, out] of [[ROOF.w, -1], [ROOF.e, 1]]) for (const [a, b] of [[ROOF.n, RIDGE], [RIDGE, ROOF.s]]) {
    plank("paint", point(u0 + 0.025 * out, a, slope(a) + 0.005), point(u0 + 0.025 * out, b, slope(b) + 0.005), 0.07, 0.13, CAP);
    plank("timber", point(u0 + 0.012 * out, a, slope(a) - 0.13), point(u0 + 0.012 * out, b, slope(b) - 0.13), 0.03, 0.15, FASCIA);
    scallops(cut.teeth, point(u0 + 0.014 * out, a, slope(a) - 0.2), point(u0 + 0.014 * out, b, slope(b) - 0.2), 0.12, FASCIA);
  }
  // Board of the eaves, behind the gutters.
  for (const [t, out] of [[ROOF.n, -1], [ROOF.s, 1]]) plank("timber", point(ROOF.w + 0.02, t + 0.004 * out, slope(t) - 0.15), point(ROOF.e - 0.02, t + 0.004 * out, slope(t) - 0.15), 0.03, 0.17, wood(BEAM, 2));
  // Purlins: short ends beside the loggia, all of them on the other gable.
  for (const [k, line] of [1.1, 3.4, 5.76, 8.16, RIDGE, 12.9, 15.2].entries()) for (const [a, b] of [...(k < 2 ? [[W + 0.1, ROOF.w + 0.34]] : []), [E - 0.1, ROOF.e - 0.34]]) {
    const y = slope(line) - 0.3, out = Math.sign(b - a), [x, z] = plan(b + 0.13 * out, line);
    beam("timber", point(a, line, y), point(b, line, y), 0.17, wood(BEAM, k), false, 0.24);
    object(cut.swan, "timber", x, y, z, 0.26, 0.24, 0.17, YAW + (out < 0 ? Math.PI : 0), wood(FASCIA, k).multiplyScalar(0.7));
  }
  // Ribbed sheets with their joint across the slope and the staggered snow stops (photographs p44 and p45 of December 2026).
  const sheets = { cap: 0x5e6c78, dark: 0x1d2224, stops: 2.05 }, long = ROOF.e - ROOF.w;
  steelSheets((d, u0, h) => point(ROOF.w + u0, RIDGE - d, slope(RIDGE - d) + h), () => RIDGE - ROOF.n, 0.1, long - 0.1, { ...sheets, turned: true });
  steelSheets((d, u0, h) => point(ROOF.w + u0, RIDGE + d, slope(RIDGE + d) + h), () => ROOF.s - RIDGE, 0.1, long - 0.1, sheets);
  plank("paint", point(ROOF.w + 0.05, 5.9, slope(5.9) + 0.012), point(ROOF.e - 0.05, 5.9, slope(5.9) + 0.012), 0.05, 0.012, sheets.cap);
  for (const [a, b, size, top] of [[4.25, 4.8, [0.46, 0.46], 60.42], [6.4, 9.35, [0.66, 0.6], 62.0]]) cappedStack(plan(a, b), slope(b) - 0.25, top, size, YAW, 0xc2b8a4);
  // Rain pipe from the north eave to the white strip of the corner.
  const eave = slope(ROOF.n) - 0.2, pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.045, PIPE, true); };
  pipe(point(E + 0.15, ROOF.n - 0.05, eave), point(E + 0.12, ROOF.n + 0.02, eave - 0.14), point(E - 0.25, N - 0.08, eave - 0.62), point(E - 0.25, N - 0.08, ground(...plan(E - 0.25, N - 0.1)) - 0.05));
  pipe(point(W + 0.22, ROOF.n - 0.05, eave), point(W + 0.22, ROOF.n + 0.02, eave - 0.14), point(W + 0.22, N - 0.08, eave - 0.5), point(W + 0.22, N - 0.08, ground(...plan(W + 0.22, N - 0.1)) - 0.05));
}

export function addCarParkChalet() {
  const cut = { teeth: teeth(), swan: swanEnd() };
  eastFront();
  northFront();
  valleyFront();
  loggia(cut);
  southFront();
  roof(cut);
  for (const [x, z] of [[199.9, 107.4], [208, 135.4]]) picnicTable(x, z, YAW);
  for (const piece of Object.values(cut)) piece.dispose();
}
