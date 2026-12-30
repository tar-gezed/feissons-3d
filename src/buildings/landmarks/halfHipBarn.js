// Barn 77 above the Route du Couvent: tall walls of old render, half-hipped roof of stone slabs with rusty sheets along both eaves, soffits painted grey blue.
// North gable and west side from the photographs p85 and 111 of December 2026, solved on the LiDAR roof; valley gable and its balcony rectified from an
// aerial view.
import { getBuildingContext } from "../context.js";
import { skyward } from "../roofFittings.js";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { halfHipAt } from "../../world/halfHipBarn.js";
import { worn } from "../boardFronts.js";
import { boardGuard, lappedBoards } from "../chaletJoinery.js";
import { roofing } from "../houseKit.js";
import { planSides, plankDoor } from "../planSides.js";
import { logPile } from "../logPile.js";
import { beam, box, plank, segment } from "../primitives.js";
import { boulder, stoneSlabs } from "../stonework.js";
import { castSlab } from "../trough.js";
import { leaf, sash } from "./crossedFarm.js";

const W = 0.76, E = 12.65, N = 1.05, S = 10.45, RIDGE = 6.75, TOP = 79.35, FALL = 0.44, SHEETS = 3.75, FLOOR = 73.02;
/** Edges of the roof, ends of the ridge, half-width and slope of the hips. */
const EAVE = [0, 13.4], END = [0.32, 11.85], HIP = [1.6, 10.57], SPAN = 1.38;
const SLAB = color(0x83857c).multiplyScalar(1.25), DECK = 0x3a362f, RUST = color(0x42261e), ZINC = 0x646d70, BLUE = 0x8a9c96, RENDER = 0xccc8bf, OLD = color(0x7c7268).multiplyScalar(1.4), WOOD = color(0x665c52).multiplyScalar(1.35), GREEN = color(0x6f8a58).multiplyScalar(1.3), PAINT = 0x6d7a86;
const slope = (u) => TOP - FALL * Math.abs(u - RIDGE), hip = (v) => TOP - FALL * SPAN * Math.max(0, (HIP[0] - v) / (HIP[0] - END[0]), (v - HIP[1]) / (END[1] - HIP[1])), high = (u, v) => Math.min(slope(u), hip(v));
const at = (u, v, y) => { const [x, z] = halfHipAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...halfHipAt(u, v)) - 0.3, back = (x, z) => [0.8387 * (x - 132.2) + 0.5446 * (z + 41.3), -0.5446 * (x - 132.2) + 0.8387 * (z + 41.3)];
const f = planSides(halfHipAt, { across: [W, E], along: [N, S] }), north = f.north(N), south = f.south(S), west = f.west(W), east = f.east(E);
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.22, ...more }), solid = { solid: true };

function walls() {
  const turns = [RIDGE - SPAN, RIDGE + SPAN], hatch = opening(5.33, 6.72, 76.4, 78.33), shut = [opening(6.78, 7.8, 72.97, 73.9), opening(4.4, 5.48, 72.98, 73.45)], door = opening(2.42, 3.8, foot(3, 0.6) + 0.33, 73.08, solid);
  north.panel("aged", W, E, (u) => foot(u, N - 0.2), (u) => high(u, N) - 0.12, RENDER, [hatch, ...shut, door], turns);
  leaf(north, hatch, GREEN, { n: 9, d: -0.1 });
  for (const h of shut) {
    leaf(north, h, OLD, { n: 7, d: -0.03 });
    north.put("aged", (h.a + h.b) / 2, h.y0 - 0.05, 0.04, h.b - h.a + 0.3, 0.09, 0.2, 0xb4aea2);
  }
  leaf(north, door, color(PAINT).multiplyScalar(1.3), { n: 8 });
  north.put("aged", 3.11, 73.27, 0.012, 1.6, 0.36, 0.06, 0xd2cfc6);

  const barn = opening(2.06, 4.06, foot(0.4, 3) + 0.34, 74.1, { ...solid, depth: 0.3 }), small = opening(6.83, 7.78, 71.93, 73.23, { depth: 0.07 });
  west.panel("aged", N, S, (v) => foot(W - 0.2, v), slope(W) - 0.12, RENDER, [barn, small]);
  // Hatch under a flat brown sheet, in its rough surround of cement.
  west.put("paint", 7.305, (small.y0 + small.y1) / 2, -0.05, 0.95, small.y1 - small.y0, 0.03, 0x5c3522);
  for (const v of [6.75, 7.86]) west.put("aged", v, (small.y0 + small.y1) / 2 + 0.03, 0.008, 0.17, small.y1 - small.y0 + 0.1, 0.03, 0x9d978a);
  west.put("aged", 7.305, small.y1 + 0.11, 0.008, 1.28, 0.2, 0.03, 0x9d978a);
  // Sliding door of planks, its rails and one long strut, hung from an iron bar.
  const middle = (barn.y0 + barn.y1) / 2, n = 11, [a, b] = [1.97, 4.15], put = (v, y, w, h, d, k) => west.put("timber", v, y, d, w, h, 0.034, worn(WOOD, k));
  for (let k = 0; k < n; k++) put(mix(a, b, (k + 0.5) / n), middle, (b - a) / n - 0.008, barn.y1 - barn.y0 + 0.06, 0.075, k * 2.3);
  for (const [k, y] of [barn.y1 - 0.1, barn.y0 + 0.4].entries()) put((a + b) / 2, y, b - a, 0.16, 0.108, k + 40);
  beam("timber", west.point(a + 0.08, barn.y1 - 0.2, 0.112), west.point(b - 0.08, barn.y0 + 0.5, 0.112), 0.15, worn(WOOD, 51), false, 0.03);
  beam("paint", west.point(1.72, 74.2, 0.13), west.point(6.07, 74.2, 0.13), 0.026, 0x4a3c34, true);
  for (const v of [2.36, 3.66]) west.put("paint", v, 73.98, 0.13, 0.05, 0.56, 0.02, 0x3a322c);
  for (const v of [1.8, 3.9, 6]) west.put("paint", v, 74.2, 0.065, 0.05, 0.09, 0.13, 0x3a322c);

  // Valley gable: two doors on the balcony, a small window, cellar openings under it.
  const doors = [opening(5.66, 6.52, FLOOR + 0.02, 75.15, solid), opening(7.45, 8.3, FLOOR + 0.02, 75.15, solid)], pane = opening(9.4, 9.95, 74.45, 75.1), low = opening(5.66, 6.6, foot(6, S + 0.5) + 0.34, 72.35, solid), cellar = [opening(7.45, 8.4, 71.3, 72.3), opening(3.6, 4.4, 71.5, 72.3)];
  south.panel("aged", W, E, (u) => foot(u, S + 0.2), (u) => high(u, S) - 0.12, RENDER, [...doors, pane, low, ...cellar], turns);
  for (const h of doors) sash(south, h, 2, { shade: WOOD, bars: 2, kick: 0.3 });
  for (const h of [pane, ...cellar]) sash(south, h, 1, { shade: WOOD });
  plankDoor(south, low, WOOD, 6);
  const [p, q, out] = [3.7, 10.7, S + 1.0];
  castSlab(at, [[q, S - 0.02], [q, out], [p, out], [p, S - 0.02]], () => FLOOR, FLOOR - 0.16, 0xaaa598, 3);
  for (const u of [4.0, 5.9, 8.5, 10.4]) plank("aged", at(u, S - 0.05, FLOOR - 0.3), at(u, out - 0.2, FLOOR - 0.24), 0.18, 0.24, 0xa8a397);
  for (const [s, u0, u1] of [[f.south(out - 0.06), p, q], [f.west(p + 0.06), S + 0.02, out - 0.09], [f.east(q - 0.06), S + 0.02, out - 0.09]]) {
    const [t0, t1] = [s.map(u0), s.map(u1)].sort((m, n) => m - n), count = Math.max(1, Math.round((t1 - t0) / 1.75));
    boardGuard(s.e, { from: t0, to: t1, top: FLOOR + 0.95, foot: FLOOR + 0.08, rails: [FLOOR + 0.2, FLOOR + 0.82], posts: Array.from({ length: count + 1 }, (_, k) => mix(t0 + 0.05, t1 - 0.05, k / count)), under: FLOOR, wide: 0.1, pitch: 0.14, shade: OLD, size: 0.075 });
  }
  const side = [opening(3.2, 4.1, 73.3, 74.3), opening(7.4, 8.3, 73.3, 74.3)];
  east.panel("aged", N, S, (v) => foot(E + 0.2, v), slope(E) - 0.12, RENDER, side);
  for (const h of side) leaf(east, h, OLD, { n: 6, d: -0.03 });
}

function roof() {
  const ring = (points) => points.map(([u, v]) => halfHipAt(u, v)), [w, e] = EAVE, [n, s] = END, uv = ([x, , z]) => { const [u, v] = back(x, z); return [v / 2, u / 2]; }, [a, b] = [RIDGE - SHEETS, RIDGE + SHEETS];
  const on = (x, z) => high(...back(x, z)), eaves = { fascia: ZINC, timber: color(BLUE).multiplyScalar(2.2), gutters: 0x6f787a };
  roofing([
    ...Array.from({ length: 24 }, (_, k) => { const [p, q] = k % 2 ? [b, e] : [w, a], i = k >> 1, [v0, v1] = [mix(n, s, i / 12), mix(n, s, (i + 1) / 12)]; return [ring([[p, v0], [q, v0], [q, v1], [p, v1]]), on, "paint", RUST.clone().multiplyScalar(0.8 + 0.4 * noise(k * 3.7))]; }),
    [ring([[a, n], [RIDGE - SPAN, n], [RIDGE, HIP[0]], [RIDGE, HIP[1]], [RIDGE - SPAN, s], [a, s]]), on, "paint", DECK],
    [ring([[RIDGE + SPAN, n], [b, n], [b, s], [RIDGE + SPAN, s], [RIDGE, HIP[1]], [RIDGE, HIP[0]]]), on, "paint", DECK],
    [ring([[RIDGE - SPAN, n], [RIDGE + SPAN, n], [RIDGE, HIP[0]]]), on, "paint", DECK], [ring([[RIDGE + SPAN, s], [RIDGE - SPAN, s], [RIDGE, HIP[1]]]), on, "paint", DECK],
  ], uv, eaves);
  // Rough slabs in overlapping courses on their deck, slope by slope from the sheets up, then on both half hips.
  const l = (u, v) => at(u, v, high(u, v) + 0.004), courses = (points, seed) => stoneSlabs(points.map(([u, v]) => l(u, v)), SLAB, { gauge: 0.21, thick: 0.03, seed });
  for (const [k, q] of [-1, 1].entries()) {
    courses([[RIDGE + q * SHEETS, n], [RIDGE + q * SHEETS, s], [RIDGE + q * SPAN, s], [RIDGE + q * SPAN, n]], 77 + k);
    courses([[RIDGE + q * SPAN, n], [RIDGE + q * SPAN, s], [RIDGE, HIP[1]], [RIDGE, HIP[0]]], 81 + k);
  }
  courses([[RIDGE - SPAN, n], [RIDGE + SPAN, n], [RIDGE, HIP[0]], [RIDGE, HIP[0]]], 85);
  courses([[RIDGE - SPAN, s], [RIDGE + SPAN, s], [RIDGE, HIP[1]], [RIDGE, HIP[1]]], 86);
  // Folded joints of the sheets and the bars that held the snow; ridge and hips under grey sheet.
  const p = (u, v, h) => at(u, v, high(u, v) + h);
  for (const [from, to] of [[a, w], [b, e]]) {
    for (let k = 0; k <= 12; k++) { const v = mix(n + 0.03, s - 0.03, k / 12); plank("paint", p(from, v, 0.02), p(to, v, 0.02), 0.035, 0.045, [0x4a2c25, 0x6a5a52, 0x55382f][k % 3]); }
    for (const t of [0.13, 0.72]) beam("paint", p(mix(from, to, t), n + 0.1, 0.09), p(mix(from, to, t), s - 0.1, 0.09), 0.026, 0x5d5550, true);
  }
  for (const k of [-1, 1]) {
    getBuildingContext().batches.paint.quad(...skyward([[RIDGE, HIP[0]], [RIDGE + 0.24 * k, HIP[0] + 0.2], [RIDGE + 0.24 * k, HIP[1] - 0.2], [RIDGE, HIP[1]]].map(([u, v]) => p(u, v, 0.075))), color(ZINC));
    for (const [v, o] of [[n, HIP[0]], [s, HIP[1]]]) plank("paint", p(RIDGE + SPAN * k, v, 0.075), p(RIDGE + 0.12 * SPAN * k, mix(o, v, 0.12), 0.075), 0.17, 0.016, ZINC);
  }
  // Painted verges: board under the slabs, soffit in lengths between the ends of the purlins.
  for (const [v, o, wall] of [[n, -1, N], [s, 1, S]]) {
    const line = [w, RIDGE - SPAN, RIDGE + SPAN, e];
    for (let i = 1; i < line.length; i++) {
      const [q, r] = [line[i - 1], line[i]], y = (u) => Math.min(slope(u), TOP - FALL * SPAN);
      plank("paint", at(q, v + 0.03 * o, y(q) - 0.08), at(r, v + 0.03 * o, y(r) - 0.08), 0.03, 0.2, BLUE);
      plank("paint", at(q, v + 0.02 * o, y(q) + 0.035), at(r, v + 0.02 * o, y(r) + 0.035), 0.2, 0.016, ZINC);
    }
    // Boards of the soffit, each a step below the next one up the slope.
    for (const [a, b] of [[w + 0.05, line[1]], [line[2], e - 0.05]]) for (let k = 0, n = 11; k < n; k++) { const u = mix(a, b, (k + 0.5) / n), y = slope(u) - 0.22 - 0.015 * (k % 2); plank("paint", at(u, wall, y), at(u, v - 0.03 * o, y), (b - a) / n + 0.03, 0.03, color(BLUE).multiplyScalar(0.86 + 0.24 * noise(k * 4.3 + a))); }
    plank("paint", at(RIDGE, wall, TOP - FALL * SPAN - 0.2), at(RIDGE, v - 0.03 * o, TOP - FALL * SPAN - 0.2), 2 * SPAN, 0.03, BLUE);
  }
  // Square chimney with its crown of slabs.
  const put = (y, w0, h, shade, du = 0, dv = 0) => { const [x, z] = halfHipAt(8.6 + du, 1.95 + dv); box("paint", x, y, z, w0, h, w0, -0.576, shade); };
  put(78.9, 0.56, 1.5, 0x8d8474);
  put(78.72, 0.72, 0.06, ZINC);
  for (const [y, w0] of [[79.68, 0.74], [79.86, 0.66], [80.04, 0.6]]) put(y, w0, 0.055, 0x6e675c);
  for (const y of [79.77, 79.95]) for (const du of [-0.2, 0.2]) for (const dv of [-0.2, 0.2]) put(y, 0.13, 0.13, 0x7d7464, du, dv);
  // Rain pipe of the south-west corner.
  const pipe = [[0.02, 10.05, slope(0) - 0.12], [0.5, 10.1, 75.85], [W - 0.08, 10.1, 75.6], [W - 0.08, 10.1, 73.4], [W - 0.08, 10.1, foot(W - 0.1, 10.1) + 0.35]].map(([u, v, y]) => at(u, v, y));
  for (let i = 1; i < pipe.length; i++) beam("paint", pipe[i - 1], pipe[i], 0.045, i === 4 ? 0x7c8286 : 0x5c5048, true);
}

/** Hut of grey boards against the south-west corner. */
function hut() {
  const [w, e, n, s] = [1.2, 2.35, S + 0.03, S + 1.45], level = (v) => 73.12 - 0.12 * (v - n), g = planSides(halfHipAt, { across: [w, e], along: [n, s] });
  for (const [side, a, b, top] of [[g.west(w), n, s, level], [g.south(s), w, e, () => level(s)], [g.east(e), n, s, level]]) {
    const low = (t) => foot(side.e === g.south(s).e ? t : (w + e) / 2, side.e === g.south(s).e ? s : t);
    side.panel("paint", a, b, low, top, 0x3a332c);
    lappedBoards(side, a, b, (t) => low(t) + 0.32, (t) => top(t), OLD, { pitch: 0.14, wear: 1 });
  }
  roofing([[[[w - 0.12, n], [e + 0.12, n], [e + 0.12, s + 0.15], [w - 0.12, s + 0.15]].map((p) => halfHipAt(...p)), (x, z) => level(back(x, z)[1]) + 0.05, "rustedZinc", 0xb9b0a8]], ([x, , z]) => [x / 1.6, z / 1.6], { fascia: 0x6f6a64, timber: OLD });
}

/** Firewood stacked on the meadow under a flat sheet, boulders along the track (photograph 111). */
function yard() {
  const e = segment([125.3, -50], [119.3, -48.6], -1), level = (t) => { const [x, , z] = e.at(t, 0, -0.3); return ground(x, z) + 0.05; }, top = Math.max(level(0), level(e.len)) + 1.12;
  logPile(e, 0, e.len, level, () => top - 0.02, 0, 77, 0xa8a09a, 0.7, true);
  for (let k = 0; k < 3; k++) { const [a, b] = [(e.len * k) / 3 - 0.08 * !k, (e.len * (k + 1)) / 3 + 0.08], y = top + 0.012 * (k % 2); plank("paint", e.at(a, y, -0.33), e.at(b, y, -0.33), 0.95, 0.025, [0x6c7270, 0x62605a, 0x747a78][k]); }
  // Two on the meadow side of the track, four on its other edge: they keep the wheels on it (photograph 111, solved on the barn).
  for (const [k, [x, z, s]] of [[110.1, -64.35, 0.36], [109.75, -63.5, 0.28], [106.6, -67.25, 0.4], [106.2, -66.45, 0.43], [105.7, -65.65, 0.47], [104.95, -64.45, 0.3]].entries()) boulder(x, ground(x, z) + s * 0.55, z, s, s * 0.9, s * 0.88, k * 1.9, 0xbdb8aa, k + 3);
}

export function addHalfHipBarn() {
  walls();
  roof();
  hut();
  yard();
}
