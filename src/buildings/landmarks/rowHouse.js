// House 49, three roofs stepping up the lane of Le Couvent (plan and sources in world/laneHouses.js): the front on the yard
// with its two carved balconies under a deep gable, the shed roofs behind it, the back. Lane side in rowLane.js, terrace,
// stairs and yard in rowYard.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { rowAt as plan } from "../../world/laneHouses.js";
import { getBuildingContext } from "../context.js";
import { openShutters } from "../facades/helpers.js";
import { flight, roofing } from "../houseKit.js";
import { battens, carvedGuard, planSides, roller, sawn, shutters } from "../planSides.js";
import { beam, box, facadePanel, flowerBox, polygonSurface, segment } from "../primitives.js";
import { roofStack, roofWindow } from "../roofFittings.js";

export const { south, north, east, west } = planSides(plan, { across: [-4, 24], along: [-26, 6] });
export const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const local = (x, z) => [0.974 * (x + 88.85) - 0.228 * (z + 8.95), 0.228 * (x + 88.85) + 0.974 * (z + 8.95)];
const on = (height) => (x, z) => height(...local(x, z)), ring = (...points) => points.map((p) => plan(...p));

/** White coat of the lane end, older beige one behind the balconies: the joint shows beside the round tower. */
export const WHITE = 0xcfcdc5, BEIGE = 0xbcb3a0;
export const RED_BOARDS = 0xb4785a, OLD_BOARDS = 0x84705f, RED_WOOD = 0xa0664a, PALE_WOOD = 0xc4906a, STONE = 0x9ea3a6;

const RIDGE = 9.65, W = 0.65, E = 19.6, BACK = -10.3, GABLE = -1.8, RECESS = -3.4, CHEEK = 17.8, BLOCK = -0.82;
/** Roofs, from the yard up: the wide gable, the two shed roofs behind it. */
export const lowRoof = (u) => (u < RIDGE ? 69.62 + 0.387 * u : 73.35 - 0.393 * (u - RIDGE)), midRoof = (u) => 71.7 + 0.372 * u, highRoof = (u) => 73.18 + 0.335 * u;
const under = (roof) => (u) => roof(u) - 0.06;
/** Upper and lower balconies of the front. */
const UPPER = 67.45, LOWER = 65.0;
const footOf = (v, out) => (u) => ground(...plan(u, v + out)) - 0.25;

/** Frame and pane in an opening `depth` behind the wall, a bar at each of `bars`; `top` may slope with the roof. */
export function glazing(f, a, b, foot, top, { wood = RED_WOOD, bars = [], pane = 0x3c474c, depth = 0.1, bar = 0.07 } = {}) {
  const high = typeof top === "function" ? top : () => top, middle = (a + b) / 2, slanted = typeof top === "function";
  if (slanted) {
    f.panel("glass", a, b, foot, high, pane, []);
  } else f.put("glass", middle, (foot + top) / 2, -depth, b - a, top - foot, 0.012, pane);
  const d = slanted ? 0.03 : -depth + 0.02;
  for (const u of [a + bar / 2, ...bars, b - bar / 2]) f.put("timber", u, (foot + high(u)) / 2, d, bar, high(u) - foot, 0.06, wood);
  f.put("timber", middle, foot + bar / 2, d, b - a, bar, 0.06, wood);
  beam("timber", f.point(a, high(a) - bar / 2, d), f.point(b, high(b) - bar / 2, d), 0.06, color(wood), false, bar);
}

function front() {
  // Lane end: a block one storey lower than the gable, its flat top full of geraniums.
  const b = south(BLOCK), foot = footOf(BLOCK, 0.3), doors = [[1.95, 2.75, 0xb9b6ac], [3.0, 4.0, 0x7a4c34]];
  const cellar = { a: 3.67, b: 4.77, y0: 61.7, y1: 63.97, rise: 0.2, arch: "flat", depth: 0.16, solid: true };
  b.panel("plaster", W, 5.4, foot, 67.59, WHITE, [cellar, ...doors.map(([p, q]) => ({ a: p, b: q, y0: 64.6, y1: 66.86, depth: 0.12, solid: true }))]);
  for (const [p, q, shade] of doors) {
    glazing(b, p, q, 64.6, 66.86, { wood: shade, bars: [(p + q) / 2] });
    b.put("paint", (p + q) / 2, 66.77, -0.04, q - p - 0.02, 0.17, 0.08, shade);
  }
  for (let k = 0; k < 9; k++) b.put("timber", mix(3.67, 4.77, (k + 0.5) / 9), 62.9, -0.13, 0.117, 2.2, 0.04, color(0x5d4334).multiplyScalar(0.85 + 0.3 * noise(k * 3.3)));
  b.put("paint", 2.85, 67.15, 0.06, 0.09, 0.2, 0.1, 0x35332f);
  east(5.4).panel("plaster", GABLE, BLOCK, (v) => ground(...plan(5.55, v)) - 0.25, 67.59, WHITE);
  const slab = [[W - 0.06, GABLE], [5.52, GABLE], [5.52, -0.62], [W - 0.06, -0.62]], { batches } = getBuildingContext();
  polygonSurface(ring(...slab), batches.plaster, color(0xc2c0b8), () => 67.69);
  polygonSurface(ring(...slab), batches.plaster, color(0xa8a59b), () => 67.6, true);
  for (const [f, p, q] of [[south(-0.62), W - 0.06, 5.52], [east(5.52), GABLE, -0.62], [west(W - 0.06), GABLE, -0.62]]) f.panel("plaster", p, q, 67.6, 67.69, 0xb5b2a8);
  const edge = south(-0.8);
  for (const [k, u] of [1.65, 3.05, 4.35].entries()) flowerBox(edge.e, edge.map(u), 67.77, 0, 0.85, [0xd22530, 0xe04450], { box: 0x9c5a40, seed: k * 41 });

  // Gable: render below, red-brown boards above, the glazed bays of the loft under the slope.
  const g = south(GABLE), low = footOf(GABLE, 0.3), JOINT = 8.6, HIGH = 9.15, slot = { a: 4.7, b: 5.52, y0: 68.26, y1: 68.62, depth: 0.14 };
  g.panel("plaster", W, 5.4, 67.6, 68.95, WHITE, [slot]);
  g.put("glass", 5.11, 68.44, -0.13, 0.82, 0.36, 0.012, 0x2f373a);
  const laundry = { a: 7.0, b: 7.75, y0: 64.65, y1: 65.45, depth: 0.12 }, grille = { a: 6.3, b: 6.98, y0: 62.0, y1: 64.1, depth: 0.14, solid: true };
  g.panel("plaster", 5.4, JOINT, low, 68.95, WHITE, [laundry, grille]);
  roller(g, laundry.a, laundry.b, laundry.y0, laundry.y1, 0x6a4a38);
  glazing(g, grille.a, grille.b, 62.0, 64.1, { wood: 0x8a4f34, depth: 0.12 });
  for (let k = 1; k < 5; k++) g.put("iron", mix(grille.a, grille.b, k / 5), 63.1, -0.06, 0.015, 1.95, 0.015, 0x4a3b33);
  for (let k = 0; k < 7; k++) g.put("iron", 6.64, 62.35 + k * 0.26, -0.06, 0.62, 0.015, 0.012, 0x4a3b33);
  g.put("timber", 6.64, 64.17, 0.03, 0.95, 0.16, 0.12, 0x8a4f34);
  // Behind the balconies: doors and windows, some shut.
  const door = { a: 9.4, b: 10.25, y0: UPPER + 0.02, y1: 69.2, depth: 0.14, solid: true }, small = { a: 11.35, b: 11.95, y0: 67.98, y1: 68.86, depth: 0.14 };
  const twins = [[11.1, 11.6], [12.25, 12.76]].map(([p, q]) => ({ a: p, b: q, y0: 65.9, y1: 67.0, depth: 0.14 })), lower = { a: 13.76, b: 14.5, y0: LOWER + 0.02, y1: 66.98, depth: 0.14, solid: true };
  g.panel("plaster", JOINT, HIGH, low, 68.95, BEIGE);
  g.panel("plaster", HIGH, CHEEK, LOWER - 0.06, 69.35, BEIGE, [door, small, ...twins, lower]);
  const planks = (p, q, y0, y1, shade, d = -0.11) => { const n = Math.round((q - p) / 0.13); for (let k = 0; k < n; k++) g.put("timber", mix(p, q, (k + 0.5) / n), (y0 + y1) / 2, d, (q - p) / n - 0.006, y1 - y0, 0.04, color(shade).multiplyScalar(0.86 + 0.28 * noise(k * 5.3 + p))); };
  planks(door.a, door.b, door.y0, door.y1, 0xa87450);
  planks(lower.a, lower.b, lower.y0, lower.y1, 0xa06443);
  g.put("timber", 9.82, 69.27, 0.02, 1.15, 0.14, 0.1, 0x8a6248);
  for (const w of [small, ...twins]) glazing(g, w.a, w.b, w.y0, w.y1, { wood: 0x8c6248, bars: w === small ? [] : [(w.a + w.b) / 2], bar: 0.05 });
  openShutters(g.e, g.map(small.a), g.map(small.b), small.y0, small.y1, 0xa8754f, { sides: "right" });
  // The twin windows share the wall between them: a leaf folded on each side of both.
  for (const w of twins) openShutters(g.e, g.map(w.a), g.map(w.b), w.y0, w.y1, 0x9a6a4a);
  shutters(g, 14.6, 15.9, 67.85, 68.85, 0xa8754f);
  shutters(g, 15.0, 15.86, 65.92, 66.98, 0x6d6560);
  g.put("paint", 13.2, 67.2, 0.12, 0.17, 0.2, 0.17, 0xb8b6ae);
  // Ground floor: beige pier, larch door, pale blocks, two openings on the cellars.
  const plank = { a: 10.75, b: 12.1, y0: 62.0, y1: 64.8, depth: 0.12, solid: true }, cellar2 = { a: 16.5, b: 17.35, y0: 62.0, y1: 64.65, depth: 0.12, solid: true };
  g.panel("plaster", HIGH, 12.3, low, LOWER - 0.06, BEIGE, [plank]);
  planks(plank.a, plank.b, 62.1, plank.y1, 0xa85a38, -0.09);
  for (const u of [plank.a, plank.b]) g.put("timber", u, 63.5, 0, 0.14, 2.65, 0.16, 0x84583f);
  g.put("timber", 11.42, 64.86, 0.02, 1.7, 0.17, 0.2, 0x84583f);
  g.panel("stone", 12.3, CHEEK, low, LOWER - 0.06, STONE, [{ a: 13.75, b: 13.98, y0: 64.35, y1: 64.8, depth: 0.2 }, cellar2]);
  g.put("paint", 13.86, 64.57, -0.19, 0.23, 0.45, 0.012, 0x191817);
  planks(cellar2.a, cellar2.b, 62.1, cellar2.y1, 0x5b4a3e, -0.08);

  // Boards and their glazing: sills level, heads along the slope.
  const bays = [[2.05, 2.85], [3.19, 4.75], [5.1, 6.7], [7.14, 8.8]].map(([p, q]) => ({ a: p, b: q, y0: 69.5 }));
  const head = (u) => Math.min(lowRoof(u) - 0.42, 71.3), roof = under(lowRoof), shaped = bays.map((h) => ({ ...h, arch: [[h.a, head(h.a)], [h.b, head(h.b)]], y1: head(h.b), depth: 0 }));
  g.panel("timber", W, 8.95, 68.95, roof, RED_BOARDS, shaped);
  g.panel("timber", 8.95, CHEEK, 69.35, roof, RED_BOARDS, [], [RIDGE]);
  // The panes stand level with the boards, their frames in front.
  bays.forEach(({ a, b: right }, k) => glazing(g, a, right, 69.5, head, { wood: 0x9a6648, bars: k ? [(a + right) / 2] : [], pane: 0x46545b }));
  battens(g, W, 8.95, 68.9, 69.46, RED_BOARDS, 0.24);
  battens(g, 8.95, CHEEK, 69.3, roof, RED_BOARDS, 0.24);
  g.put("aged", 13.4, 69.33, 0.03, 8.7, 0.07, 0.1, 0xb0a897);
}

/** Rounded tower against the front, under its little shingled cap, and its post. */
function tower() {
  const { batches } = getBuildingContext(), line = [[8.3, GABLE]], N = 7;
  for (let k = 0; k <= N; k++) { const t = (Math.PI / 2) * (k / N); line.push([8.75 - 0.45 * Math.cos(t), -1.35 + 0.45 * Math.sin(t)]); }
  line.push([9.66, -0.88], [9.66, GABLE]);
  const top = ([u]) => mix(66.6, 67.08, (u - 8.3) / 1.36), tone = color(BEIGE);
  let run = 0;
  for (let k = 1; k < line.length; k++) {
    const [p, q] = [line[k - 1], line[k]], e = segment(plan(...p), plan(...q), -1), low = ([u, v]) => ground(...plan(u, v + 0.3)) - 0.25;
    const four = [e.at(0, low(p), 0), e.at(e.len, low(q), 0), e.at(e.len, top(q), 0), e.at(0, top(p), 0)];
    batches.plaster.quad(...four, tone, [[run, 0], [run + e.len, 0], [run + e.len, 4.6], [run, 4.6]].map(([a, y]) => [a * 0.44, y * 0.39]));
    run += e.len;
  }
  const f = south(-1.3);
  for (let k = 0; k < 7; k++) {
    const u = mix(8.2, 9.75, k / 6), y = mix(66.58, 67.1, k / 6);
    beam("timber", at(u, GABLE, y + 0.05), at(u, -0.74, y + 0.02), 0.3, color(0x8d8072).multiplyScalar(0.85 + 0.3 * noise(k * 7.7)), false, 0.045);
  }
  f.put("timber", 9.8, 66.05, 0.4, 0.13, 2.1, 0.13, 0x7a5a46);
}

/** Dark recess at the end of the front, its post, the walls of the back. */
function behind() {
  const roof = under(lowRoof), foot = (f, out) => (v) => ground(...plan(f + out, v)) - 0.25;
  east(CHEEK).panel("timber", RECESS, GABLE, 62.0, roof(CHEEK), OLD_BOARDS);
  const r = south(RECESS), hole = { a: 18.15, b: 19.2, y0: 62.1, y1: 64.5, depth: 0 };
  r.panel("stone", CHEEK, E, footOf(RECESS, 0.3), LOWER - 0.1, 0xa8a498, [hole]);
  r.put("paint", 18.67, 63.3, -0.02, 1.05, 2.4, 0.012, 0x1b1917);
  r.panel("timber", CHEEK, E, LOWER - 0.1, roof, OLD_BOARDS);
  battens(r, CHEEK, E, LOWER, roof, OLD_BOARDS, 0.22);
  beam("timber", at(19.72, -0.5, 62.0), at(19.72, -0.5, lowRoof(19.72) - 0.2), 0.2, 0x8c5a40);
  const side = east(E);
  side.panel("stone", BACK, RECESS, foot(E, 0.3), 65.2, 0xa8a498);
  side.panel("timber", BACK, RECESS, 65.2, roof(E), OLD_BOARDS);
  battens(side, BACK, RECESS, 65.15, roof(E), OLD_BOARDS, 0.24);
  const n = north(BACK);
  n.panel("plaster", 8, E, (u) => ground(...plan(u, BACK - 0.3)) - 0.25, 67.0, BEIGE);
  n.panel("timber", 8, E, 67.0, roof, OLD_BOARDS, [], [RIDGE]);
  battens(n, 8, E, 66.95, roof, OLD_BOARDS, 0.24);

  // The two houses above: boards over the roof in front, old barn wood towards the garden.
  south(-9.15).panel("timber", 0.62, 8, (u) => lowRoof(u) - 0.4, under(midRoof), RED_BOARDS);
  battens(south(-9.15), 0.62, 8, (u) => lowRoof(u) - 0.1, under(midRoof), RED_BOARDS, 0.23);
  const m = east(8);
  m.panel("plaster", -15.8, BACK, 63.8, 67.0, BEIGE);
  m.panel("timber", -15.8, -9.15, (v) => (v < BACK ? 67.0 : lowRoof(8) - 0.4), under(midRoof)(8), OLD_BOARDS, [], [BACK]);
  battens(m, -15.8, BACK, 66.95, under(midRoof)(8), OLD_BOARDS, 0.23);
  south(-15.75).panel("timber", 0.45, 9.9, (u) => (u < 8.1 ? midRoof(u) - 0.4 : 66.5), under(highRoof), RED_BOARDS, [], [8.1]);
  battens(south(-15.75), 0.45, 9.9, (u) => (u < 8.1 ? midRoof(u) - 0.1 : 67.0), under(highRoof), RED_BOARDS, 0.23);
  const h = east(9.9), window = { a: -20.35, b: -19.85, y0: 73.9, y1: 74.3, depth: 0.1 };
  h.panel("timber", -21.05, -15.75, 66.5, under(highRoof)(9.9), 0x8d8175, [window]);
  battens(h, -21.05, -15.75, 66.5, under(highRoof)(9.9), 0x8d8175, 0.22, [window]);
  glazing(h, window.a, window.b, window.y0, window.y1, { wood: 0x8d8175, bar: 0.05 });
  // Party wall with 18, seen above the lower side of its roof.
  const party = segment(plan(-0.05, -20.1), plan(9.9, -21.05), 1), y0 = highRoof(-0.05) - 0.06, y1 = highRoof(9.9) - 0.06;
facadePanel(party, "timber", 0, party.len, 71.5, 71.5, ...(party.at(0, 0, 0)[0] < party.at(party.len, 0, 0)[0] ? [y0, y1] : [y1, y0]), color(OLD_BOARDS));
}

function balconies() {
  const { batches } = getBuildingContext(), deck = (outline, y, thick, shade) => {
    polygonSurface(ring(...outline), batches.timber, color(shade), () => y);
    polygonSurface(ring(...outline), batches.timber, color(shade).multiplyScalar(0.8), () => y - thick, true);
  };
  // Turned balusters cut in a board: a long belly on the pale balcony, a wide one with a ring on the dark one.
  const slim = sawn([[0, -0.5], [0.42, -0.5], [0.42, -0.36], [0.24, -0.33], [0.3, -0.2], [0.46, -0.02], [0.36, 0.16], [0.2, 0.32], [0.42, 0.36], [0.42, 0.5]]);
  const broad = sawn([[0, -0.5], [0.46, -0.5], [0.46, -0.38], [0.24, -0.35], [0.2, -0.3], [0.44, -0.16], [0.49, -0.02], [0.3, 0.12], [0.2, 0.16], [0.32, 0.2], [0.2, 0.25], [0.46, 0.38], [0.46, 0.5]]);
  const flat = (tone, y, wide = 0.12) => (e, before, after) => beam("timber", e.at(before ? -0.02 : -0.03, y, 0), e.at(e.len + (after ? wide / 2 : 0.02), y, 0), wide, tone, false, 0.05);
  const V = -0.85, [a, b, c] = [6.46, 8.95, 17.3];
  deck([[a, GABLE], [c, GABLE], [c, V], [a, V]], UPPER, 0.05, 0x9a7050);
  const under1 = south(V);
  under1.put("timber", (a + b) / 2, UPPER - 0.11, -0.04, b - a, 0.18, 0.08, 0x9a5638);
  under1.put("timber", (b + c) / 2, UPPER - 0.11, -0.04, c - b, 0.18, 0.08, 0xa8754f);
  for (const u of [6.9, 8.85, 10.7, 12.9, 14.7, 16.9]) beam("timber", at(u, GABLE, UPPER - 0.15), at(u, V + 0.08, UPPER - 0.15), 0.17, 0x7d5a44, false, 0.18);
  carvedGuard(plan, [[a, V], [b, V]], UPPER + 0.04, UPPER + 0.92, slim, { width: 0.115, pitch: 0.15, wood: 0x9a5a42, rail: flat(0x84503c, UPPER + 0.96), bays: 1.25 });
  carvedGuard(plan, [[b, V], [c, V]], UPPER + 0.04, UPPER + 0.92, slim, { width: 0.1, pitch: 0.165, wood: PALE_WOOD, rail: flat(0xa8754f, UPPER + 0.96), bays: 2.05, seed: 5 });
  // Lower balcony, dark, as far as the recess; its boards nailed outside the edge of the floor.
  const D = -0.35, [p, q] = [9.76, 19.75];
  deck([[p, GABLE], [CHEEK, GABLE], [CHEEK, RECESS], [q - 0.12, RECESS], [q - 0.12, D], [p, D]], LOWER, 0.05, 0x7d6656);
  const under2 = south(D);
  under2.put("timber", (p + q) / 2, LOWER - 0.12, -0.05, q - p, 0.2, 0.1, 0x7c4c3a);
  for (const u of [10.1, 11.9, 13.7, 15.5, 17.3, 19.2]) beam("timber", at(u, u > CHEEK ? RECESS : GABLE, LOWER - 0.16), at(u, D + 0.08, LOWER - 0.16), 0.17, 0x6d5140, false, 0.18);
  carvedGuard(plan, [[p, GABLE], [p, D], [q, D], [q, RECESS]], LOWER - 0.1, LOWER + 0.95, broad, { width: 0.15, pitch: 0.172, wood: 0x7a6254, rail: flat(0x6d5748, LOWER + 0.99, 0.14), bays: 1.75, seed: 2 });
  slim.dispose();
  broad.dispose();
  // Ladder stair between them against the wall, and its rail.
  flight({ from: [...plan(c - 0.02, -1.32), UPPER], to: [...plan(18.9, -1.32), LOWER], width: 0.8, count: 12 }, 0x8c6249, "timber");
  for (const v of [-0.93]) {
    beam("timber", at(c + 0.05, v, UPPER + 0.96), at(18.95, v, LOWER + 1.0), 0.07, 0x8a5a42, false, 0.09);
    for (let k = 0; k <= 9; k++) { const t = k / 9, u = mix(c + 0.1, 18.9, t), y = mix(UPPER, LOWER + 0.1, t); beam("timber", at(u, v, y - 0.1), at(u, v, y + 0.92), 0.05, k % 9 ? 0xa06a4c : 0x84583f); }
  }
}

function carpentry() {
  const tone = (k) => color(0x8a5d44).multiplyScalar(0.86 + 0.28 * noise(k * 4.1)), high = 0.24;
  const purlin = (k, u) => { const y = lowRoof(u) - 0.125 - 0.1 - high / 2; beam("timber", at(u, u > CHEEK ? RECESS : GABLE, y), at(u, -0.08, y), 0.18, tone(k), false, high); return y; };
  // Purlins as far as the edge of the gable, held by raking struts from the boards.
  for (const [k, u] of [0.9, 3.15, 5.05, 7.0, RIDGE, 12.3, 14.9, 17.4, 19.75].entries()) {
    const y = purlin(k, u);
    if (u < 2 || u > 19) continue;
    beam("timber", at(u, GABLE + 0.02, y - 1.35), at(u, -0.55, y - 0.13), 0.13, tone(k + 5), false, 0.15);
  }
  // Rafters across them, seen from below on the whole overhang.
  for (let k = 0; k < 3; k++) {
    const v = -0.12 - k * 0.72;
    for (const [a, b] of [[0.04, RIDGE - 0.06], [RIDGE + 0.06, 19.95]]) beam("timber", at(a, v, lowRoof(a) - 0.17), at(b, v, lowRoof(b) - 0.17), 0.09, tone(k * 3 + a), false, 0.1);
  }
  for (let k = 0; k <= 9; k++) { const v = mix(-2.2, -8.8, k / 9); beam("timber", at(W, v, lowRoof(W) - 0.18), at(0.04, v, lowRoof(0.04) - 0.18), 0.085, tone(k), false, 0.11); }
  // Log post of the corner, on the slab of the block.
  beam("timber", at(1.02, -1.0, 67.69), at(1.02, -1.0, lowRoof(1.02) - 0.42), 0.12, 0xb8794f, true);
  // Pulley under the gable, as the photograph shows it.
  const wheel = at(12.15, -0.7, 71.42);
  beam("iron", at(12.15, -0.7, 71.95), wheel, 0.02, 0x4a4643, true);
  for (let k = 0; k < 10; k++) { const p = (j) => [wheel[0] + 0.14 * Math.cos((j * Math.PI) / 5), wheel[1] + 0.14 * Math.sin((j * Math.PI) / 5), wheel[2]]; beam("paint", p(k), p(k + 1), 0.022, 0xb9b8b2, true); if (k % 2) beam("paint", wheel, p(k), 0.012, 0xb9b8b2, true); }
}

function roofs() {
  const uv = ([x, , z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.27]; }, wood = { fascia: 0x8a5a42, timber: 0x8a5d44 };
  const us = [0, 8.2, RIDGE, 14.3, 20], vs = [-10.75, -8.95, -5.2, 0], cells = [];
  for (let i = 0; i < 4; i++) for (let j = i ? 0 : 1; j < 3; j++) {
    const shade = i < 2 ? ["slate", 0x8b9399] : i === 2 && j < 2 ? ["rustedZinc", 0xb0a49c] : ["streakedZinc", 0xb4b5b2];
    cells.push([ring([us[i], vs[j]], [us[i + 1], vs[j]], [us[i + 1], vs[j + 1]], [us[i], vs[j + 1]]), on(lowRoof), ...shade]);
  }
  roofing(cells, uv, { ...wood, overhang: false });
  roofing([[ring([-0.4, -15.1], [8.2, -15.1], [8.2, -8.95], [-0.4, -8.95]), on(midRoof), "slate", 0xaeb8bd]], uv, wood);
  roofing([[ring([-0.5, -15], [10.3, -15.9], [10.3, -21.9], [8.4, -21.9], [6.2, -20.8], [2.5, -20.1], [-0.9, -19.6]), on(highRoof), "slate", 0xaeb8bd]], uv, wood);
  roofing([[ring([8.0, -16.1], [13.1, -16.1], [13.1, -10.7], [8.0, -10.7]), on(() => 66.86), "slate", 0x9aa19f]], uv, wood);
  // Gutter of the lane eave and its pipe, brown.
  const tube = 0x5a4a42, y = lowRoof(0) - 0.05;
  beam("paint", at(-0.06, -8.9, y), at(-0.06, -0.05, y), 0.065, tube, true);
  beam("paint", at(-0.06, -8.6, y - 0.05), at(W - 0.08, -9.05, y - 0.6), 0.04, tube, true);
  beam("paint", at(W - 0.08, -9.25, y - 0.6), at(W - 0.08, -9.25, ground(...plan(0.4, -9.25)) + 0.02), 0.04, tube, true);
  for (const s of [-1, 1]) for (const v of [0.012]) beam("paint", at(RIDGE, v, lowRoof(RIDGE) - 0.04), at(s < 0 ? 0 : 20, v, lowRoof(s < 0 ? 0 : 20) - 0.04), 0.03, s < 0 ? 0x5f676b : 0xa9aaa7, false, 0.17);

  const slope = (roof) => (a, b) => roof(local(...plan(a, b))[0]);
  const place = (x, z, roof, along, down) => { const [u, v] = local(x, z); roofWindow(plan, u, v, slope(roof), down, along); };
  place(-88.55, -18.2, lowRoof, 1.05, 0.95);
  place(-88.4, -15.0, lowRoof, 1.05, 0.95);
  place(-89.2, -22.3, midRoof, 1.3, 1.15);
  const yaw = 0.23;
  for (const [x, z, roof, top, width, shade] of [[-85.6, -15.5, lowRoof, 73.35, 0.32, 0x9a958c], [-76.75, -16, lowRoof, 73.8, 0.62, 0xb5a898], [-90, -20.3, midRoof, 73.7, 0.46, 0xcfcdc5], [-87.6, -26.5, highRoof, 76.45, 0.42, 0xcfcdc5]]) {
    roofStack([x, z], roof(local(x, z)[0]) - 0.3, top, width, yaw, shade);
  }
  // Aerial beside the stove pipe.
  const [mu, mv] = local(-85.9, -16.3), mast = lowRoof(mu);
  beam("paint", at(mu, mv, mast), at(mu, mv, mast + 1.5), 0.018, 0x9a9c9c, true);
  beam("paint", at(mu - 0.45, mv, mast + 1.42), at(mu + 0.45, mv, mast + 1.42), 0.012, 0x9a9c9c, true);
  for (let k = 0; k < 7; k++) beam("paint", at(mu - 0.42 + k * 0.14, mv - 0.2 + k * 0.012, mast + 1.43), at(mu - 0.42 + k * 0.14, mv + 0.2 - k * 0.012, mast + 1.43), 0.006, 0x9a9c9c, true);
}

/** Turf terrace on the garage behind the house: white parapet, dark guard towards the yard. */
function terrace() {
  const [W0, E0, N0, S0, FLOOR, TOP] = [9.9, 16.9, -21, -16.1, 67.1, 67.75], { batches } = getBuildingContext(), wall = 0xcac4b4;
  const low = (u, v) => ground(...plan(u, v)) - 0.25;
  for (const [f, a, b, foot, top] of [[south(S0), 8, E0, (u) => low(u, S0 + 0.3), FLOOR], [east(E0), N0, S0, (v) => low(E0 + 0.3, v), TOP], [north(N0), W0, E0, (u) => low(u, N0 - 0.3), TOP]]) f.panel("plaster", a, b, foot, top, wall);
  west(E0 - 0.18).panel("plaster", N0 + 0.18, S0, FLOOR, TOP, wall);
  south(N0 + 0.18).panel("plaster", W0, E0 - 0.18, FLOOR, TOP, wall);
  south(S0).panel("plaster", E0 - 0.18, E0, FLOOR, TOP, wall);
  for (const outline of [[[W0, N0], [E0, N0], [E0, N0 + 0.18], [W0, N0 + 0.18]], [[E0 - 0.18, N0 + 0.18], [E0, N0 + 0.18], [E0, S0], [E0 - 0.18, S0]]]) polygonSurface(ring(...outline), batches.plaster, color(0xbdb8aa), () => TOP);
  const [a, b, c, d] = [10.3, 14.9, -20.3, -16.5], paving = color(0xbab4a5);
  for (const outline of [[[W0, N0 + 0.18], [E0 - 0.18, N0 + 0.18], [E0 - 0.18, c], [W0, c]], [[W0, c], [a, c], [a, d], [W0, d]], [[b, c], [E0 - 0.18, c], [E0 - 0.18, d], [b, d]], [[W0, d], [E0 - 0.18, d], [E0 - 0.18, S0], [W0, S0]]]) polygonSurface(ring(...outline), batches.plaster, paving, () => FLOOR);
  polygonSurface(ring([a, c], [b, c], [b, d], [a, d]), batches.plaster, color(0x55703f), () => FLOOR);
  const e = south(S0), bar = 0x4a403a;
  for (let k = 0; k <= 5; k++) e.put("timber", mix(W0 + 0.05, E0 - 0.24, k / 5), FLOOR + 0.5, -0.06, 0.08, 1.0, 0.08, bar);
  for (const h of [0.28, 0.6, 0.95]) e.put("timber", (W0 + E0 - 0.18) / 2, FLOOR + h, -0.06, E0 - W0 - 0.2, 0.09, 0.045, bar);
  box("plaster", ...at(16.55, -16.9, FLOOR + 0.16), 0.36, 0.32, 0.36, 0.23, 0xa39c8e);
}

export function addRowHouse() {
  front();
  tower();
  behind();
  balconies();
  carpentry();
  roofs();
  terrace();
}
