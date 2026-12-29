// Garage 4 (BD TOPO 216583890): lying boards painted grey brown, bleached to red on the valley side, two sectional doors on the court, the whole on an open shelter
// of concrete with its sliding gate and its walled garden. Panoramas qFhOdK7N, cBqVvCkF, 8E_SH6uT, tD2nWTwU (road and court), mMI_6tGY, inScsJ4Y, hFeHvlpE
// (lane), October 2024, on the IGN LiDAR and the Savoie PCRS. The things stored under the shelter, the lamp post and the poles are left out.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARDEN_FENCE, ROAD_KERB, SHELTER, shelterGarageAt, shelterGaragePlan } from "../../world/shelterGarage.js";
import { lying, worn } from "../boardFronts.js";
import { scallops, waveBoard } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { beam, plank, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { renderedWall, rock, squaredRubble } from "../stonework.js";
import { thuja } from "../thuja.js";
import { sash } from "./crossedFarm.js";

const E = 3.62, S = 8.55, RIDGE = -0.2, FLOOR = 50.78, DECK = 50.8, SOFFIT = 50.45, CLOSED = 4.95;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const BOARDS = tone(0xb8977a, 1), RED = tone(0xb46e5a, 1.45), TRIM = tone(0xc0a08c, 1.3), DOOR = tone(0xa8623e, 1), LINING = tone(0xa07a62, 1.5), OLD = tone(0x9c948a, 1.5);
const SHEET = 0x4c565a, RIB = 0x5a656a, GUTTER = 0x59615f, STEEL = 0x5c5e5e, CEMENT = 0xb4b0a4;
const roof = (u) => 55.5 - (u < RIDGE ? 0.41 * (RIDGE - u) : 0.44 * (u - RIDGE)), under = (u) => roof(u) - 0.13;
const at = (u, v, y) => { const [x, z] = shelterGarageAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...shelterGarageAt(u, v));
/** The road front and the lane side are a little askew: wall of the north, u of the west wall. */
const north = (u) => 0.125 + 0.065 * u, west = (v) => -4.83 + 0.0857 * (v + 0.2);
const W = west(-0.2), f = planSides(shelterGarageAt, { across: [-6, 5], along: [-1, 10] });
const road = planSides((u, v) => shelterGarageAt(u, north(u) + v), { across: [-6, 5], along: [-1, 1] }).north(0), lane = planSides((u, v) => shelterGarageAt(west(v) + u, v), { across: [-1, 1], along: [-1, 10] }).west(0);

/** Lying boards on their dark backing. */
function boarded(s, a, b, low, top, shade, holes = [], cuts = [], batch = "paint") {
  s.panel("paint", a, b, low, top, 0x2a211b, holes, cuts);
  lying(s, a, b, low, typeof top === "function" ? (t) => top(t) - 0.02 : top, holes, shade, { high: 0.148, seed: a * 3 + low, batch, spread: batch === "paint" ? 0.07 : 0.3 });
}
const post = (s, t, low, top, w = 0.15, d = 0.03) => s.put("timber", t, (low + top) / 2, d, w, top - low, 0.06, worn(TRIM, t + low));

function roadFront() {
  const foot = 51.55, low = (u) => ground(...shelterGarageAt(u, north(u) + 0.1)) - 0.4;
  road.panel("aged", W, E, low, foot, 0xc4bca2);
  boarded(road, W, E, foot, under, BOARDS, [], [RIDGE]);
  for (const u of [W + 0.08, RIDGE, E - 0.045]) post(road, u, foot - 0.02, under(u) - 0.05);
}

/** Court side: two equal doors between their posts, panelled door, boards to the corner. */
function court() {
  const s = f.east(E), n = north(E), head = 53.42, doors = [[0.83, 3.49], [3.77, 6.43]].map(([a, b]) => ({ a, b, y0: FLOOR, y1: head, depth: 0.3, solid: true, reveal: TRIM })), side = { a: 6.88, b: 7.6, y0: FLOOR + 0.03, y1: 53.02, depth: 0.22, solid: true, reveal: TRIM };
  s.panel("aged", n, S, (v) => Math.min(soil(E - 0.3, v), soil(E + 0.4, v)) - 0.4, FLOOR, CEMENT);
  s.panel("paint", n, S, FLOOR, under(E), 0x2a211b, [...doors, side]);
  // Upright boards about the doors, a concrete foot at the corner of the road.
  for (const [a, b, count] of [[n - 0.062, 0.83, 3], [6.43, 6.88, 3], [7.6, 8.12, 3]]) for (let k = 0; k < count; k++) { const w = (b - a) / count, y0 = a < 0.5 && k < 2 ? FLOOR + 0.8 : FLOOR - 0.02; s.put("timber", a + w * (k + 0.5), (y0 + head) / 2, 0.015, w - 0.008, head - y0, 0.03, worn(BOARDS, k * 2.1 + a)); }
  s.put("aged", n + 0.135, FLOOR + 0.38, 0.03, 0.39, 0.8, 0.06, CEMENT);
  boarded(s, 8.12, S, DECK, 53.42, BOARDS);
  s.put("timber", (6.88 + 7.6) / 2, (side.y1 + head) / 2, 0.015, 0.72, head - side.y1, 0.03, worn(BOARDS, 5, 0.05));
  post(s, S - 0.08, DECK, 53.42);
  s.put("timber", 3.63, (FLOOR + head) / 2, -0.03, 0.28, head - FLOOR, 0.3, worn(TRIM, 2));
  for (const v of [6.52, 8.12]) s.put("timber", v, (FLOOR + head) / 2, 0.05, 0.2, head - FLOOR, 0.12, worn(TRIM, v));
  // Sectional doors: each section with its groove, wood grain along it.
  for (const { a, b } of doors) for (let k = 0; k < 10; k++) {
    const rise = (head - FLOOR) / 10, y = FLOOR + rise * (k + 0.5);
    s.put("paint", (a + b) / 2, y, -0.27, b - a, rise - (k % 2 ? 0.012 : 0.006), 0.04, worn(DOOR, k + a, 0.05));
    s.put("paint", (a + b) / 2, y + rise / 2, -0.275, b - a, 0.016, 0.03, 0x5a2814);
  }
  for (const { a, b } of doors) s.put("aged", (a + b) / 2, FLOOR - 0.05, -0.02, b - a, 0.13, 0.5, 0xb6b2a6);
  // Panelled door, its handle and its letter plate.
  const m = (side.a + side.b) / 2, d = -0.18;
  s.put("timber", m, (side.y0 + side.y1) / 2, d, 0.72, side.y1 - side.y0, 0.04, worn(TRIM, 7).multiplyScalar(0.85));
  for (const t of [side.a + 0.05, side.b - 0.05]) s.put("timber", t, (side.y0 + side.y1) / 2, d + 0.025, 0.1, side.y1 - side.y0, 0.04, worn(TRIM, t));
  for (const [y, h] of [[side.y0 + 0.09, 0.18], [side.y0 + 0.98, 0.14], [side.y1 - 0.06, 0.12]]) s.put("timber", m, y, d + 0.025, 0.52, h, 0.04, worn(TRIM, y));
  for (const [y, h] of [[side.y0 + 0.54, 0.6], [side.y0 + 1.57, 0.86]]) s.put("timber", m, y, d + 0.02, 0.4, h, 0.03, worn(TRIM, y * 3));
  s.put("chrome", m - 0.06, side.y0 + 0.99, d + 0.052, 0.2, 0.045, 0.012, 0xb8bcbc);
  s.put("chrome", side.b - 0.06, side.y0 + 1.03, d + 0.06, 0.035, 0.18, 0.02, 0xb8bcbc);
  // Plate under the eave.
  plank("timber", at(E + 0.05, n - 0.28, 53.52), at(E + 0.05, S + 0.3, 53.52), 0.16, 0.2, worn(TRIM, 11));
}

function lowerSides() {
  boarded(lane, -0.19, CLOSED, 49.65, (v) => under(west(v)), BOARDS);
  boarded(lane, CLOSED, S, DECK - 0.06, (v) => under(west(v)), BOARDS);
  post(lane, -0.11, 49.62, under(W) - 0.02); post(lane, CLOSED, 49.6, under(west(5)) - 0.02, 0.2); post(lane, S - 0.08, DECK - 0.08, under(west(S)) - 0.02);
  const stones = [0xb8a286, 0x9c9a92, 0xc2ab8a, 0x8a8c8c, 0xa89a86].map((k) => tone(k, 1.55)), length = CLOSED + 0.19;
  squaredRubble({ length, low: (s) => ground(...shelterGarageAt(west(s) - 0.1, s - 0.19)) - 0.15, high: 49.66, place: (s, y, out) => at(west(s - 0.19) - out, s - 0.19, y), tones: stones, mortar: tone(0xaaa498, 1.3), module: [0.3, 0.2], seed: 4 });

  const s = f.south(S), w = west(S), windows = [[-2.0, -0.22], [-0.05, 1.73]].map(([a, b]) => ({ a, b, y0: 52.2, y1: 52.98, depth: 0.2, reveal: TRIM }));
  boarded(s, w, E, DECK, under, RED, windows, [RIDGE], "freshTimber");
  for (const u of [w + 0.08, E - 0.08]) post(s, u, DECK, under(u) - 0.03);
  for (const h of windows) {
    sash(s, h, 2, { shade: TRIM });
    for (const [t, y, a, b] of [[h.a - 0.04, 52.59, 0.08, 0.94], [h.b + 0.04, 52.59, 0.08, 0.94], [(h.a + h.b) / 2, h.y1 + 0.04, h.b - h.a + 0.16, 0.08], [(h.a + h.b) / 2, h.y0 - 0.04, h.b - h.a + 0.16, 0.08]]) s.put("timber", t, y, 0.04, a, b, 0.05, worn(TRIM, t + y));
  }
}

/** Open shelter: slab on posts, back wall of rubble and blocks with its ledge, sliding gate. */
function shelter() {
  const { batches } = getBuildingContext(), w = west(S), back = f.south(CLOSED + 0.3), s = f.south(S);
  batches.aged.quad(...skyward([at(west(CLOSED), CLOSED, SOFFIT), at(E, CLOSED, SOFFIT), at(E, S, SOFFIT), at(w, S, SOFFIT)]).reverse(), color(0xc4bda8), [[0, 0], [8, 0], [8, 3.6], [0, 3.6]]);
  s.panel("plaster", w, E, SOFFIT, DECK, 0xd8d5cc);
  lane.panel("plaster", CLOSED, S, SOFFIT, DECK - 0.06, 0xd0ccc0);
  const holes = [[-2.7, -1.95], [-0.7, 0]].map(([a, b]) => ({ a, b, y0: 49.72, y1: 50.24, depth: 0.2, reveal: CEMENT }));
  back.panel("masonry", west(CLOSED) + 0.1, E - 0.2, SHELTER - 0.3, 49.45, 0xb8ae9c);
  back.panel("block", west(CLOSED) + 0.1, E - 0.2, 49.45, SOFFIT, 0xc0bcb0, holes);
  back.put("aged", (west(CLOSED) + E) / 2, 49.46, 0.13, E - west(CLOSED) - 0.3, 0.09, 0.28, 0xbab6a8);
  for (const h of holes) sash(back, h, 1, { shade: LINING });
  f.west(E - 0.2).panel("aged", CLOSED, S - 0.1, SHELTER - 0.3, SOFFIT, 0xb0ab9e);
  s.panel("aged", E - 0.2, E, SHELTER - 0.4, SOFFIT, CEMENT);
  for (const u of [w + 0.17, -0.45]) beam("plaster", at(u, S - 0.17, soil(u, S) - 0.3), at(u, S - 0.17, SOFFIT), 0.29, 0xd4d1c8);

  // Gate of folded sheet between the foot of the wall and the garden, its guide on the corner post.
  const [n0, n1] = [CLOSED + 0.1, 8.95], out = 0.1, low = (v) => ground(...shelterGarageAt(west(v) - out, v)), foot = Math.max(low(n0), low(7), low(n1)) + 0.05, high = foot + 1.85, m = (n0 + n1) / 2;
  for (const v of [n0, n1]) lane.put("paint", v, (low(v) - 0.1 + high + 0.06) / 2, out, 0.14, high + 0.16 - low(v), 0.14, STEEL);
  lane.put("paint", m, (foot + high) / 2, out, n1 - n0, high - foot, 0.02, 0x505252);
  for (let k = 0; k < 38; k++) lane.put("paint", mix(n0 + 0.1, n1 - 0.1, k / 37), (foot + high) / 2, out + 0.018, 0.05, high - foot - 0.08, 0.018, STEEL);
  for (const y of [foot + 0.03, high - 0.03]) lane.put("paint", m, y, out + 0.01, n1 - n0, 0.07, 0.06, STEEL);
  const guide = 50.12;
  lane.put("paint", 7.6, guide, out + 0.02, 5.2, 0.1, 0.1, STEEL);
  beam("paint", lane.point(S - 0.2, guide, out), lane.point(S - 0.2, guide, -0.1), 0.06, STEEL);
  beam("paint", lane.point(S - 0.2, guide - 0.62, -0.06), lane.point(S - 0.2, guide - 0.03, out + 0.02), 0.045, STEEL);
  // Short closed panel from the gate to the fence.
  const [px, pz] = shelterGarageAt(west(n1) - out, n1), end = GARDEN_FENCE[0], e = segment([px, pz], [end[0], end[1]], 1);
  beam("paint", e.at(0.05, high - 0.55, 0), e.at(e.len, high - 0.55, 0), 0.05, STEEL, false, 1.1);
}

function covering() {
  const [tail, head] = [9.12, (u) => -0.47 + 0.045 * u], eaveW = (v) => west(v) - 0.6, eaveE = 4.76, plan = (...points) => points.map((p) => shelterGarageAt(...p)), on = (x, z) => roof(shelterGaragePlan(x, z)[0]);
  const nw = [eaveW(-0.7), head(eaveW(-0.7))], sw = [eaveW(tail), tail], long = tail - head(RIDGE);
  roofing([[plan(nw, [RIDGE, head(RIDGE)], [RIDGE, tail], sw), on, "paint", SHEET], [plan([RIDGE, head(RIDGE)], [eaveE, head(eaveE)], [eaveE, tail], [RIDGE, tail]), on, "paint", SHEET]], ([x, , z]) => shelterGaragePlan(x, z).map((k) => k / 1.6).reverse(), { fascia: 0x6d5848, timber: LINING, gutters: GUTTER });
  const place = (way) => (d, t, h) => { const u = RIDGE + way * d, first = head(u); return at(u, mix(first, tail, t / long), roof(u) + h); };
  for (const [way, run] of [[-1, (t) => RIDGE - mix(nw[0], sw[0], t / long)], [1, () => eaveE - RIDGE]]) steelSheets(place(way), run, 0, long, { cap: RIB, stops: 1.45, turned: way > 0 });
  const { paint } = getBuildingContext().batches, wave = waveBoard();
  for (const way of [-1, 1]) paint.quad(...skyward([place(way)(0, 0, 0.05), place(way)(0, long, 0.05), place(way)(0.2, long, 0.05), place(way)(0.2, 0, 0.05)]), color(0x66727a));
  for (const [[u, v], ridge, out] of [[nw, head(RIDGE), -0.02], [[eaveE, head(eaveE)], head(RIDGE), -0.02], [sw, tail, 0.02], [[eaveE, tail], tail, 0.02]]) {
    plank("paint", at(RIDGE, ridge + out, roof(RIDGE) - 0.04), at(u, v + out, roof(u) - 0.04), 0.022, 0.13, 0x5a656a);
    scallops(wave, at(u, v + out * 0.4, roof(u) - 0.1), at(RIDGE, ridge + out * 0.4, roof(RIDGE) - 0.1), 0.26, TRIM);
  }
  // Ends of the purlins on their corbels.
  for (const u of [-4.3, -2.3, RIDGE, 1.7, 3.45]) for (const [wall, edge, way] of [[north(u), head(u), 1], [S, tail, -1]]) {
    if (u < west(S) && way < 0) continue;
    const y = roof(u) - 0.29;
    plank("timber", at(u, wall, y), at(u, edge + 0.12 * way, y), 0.19, 0.24, worn(TRIM, u + way));
    plank("timber", at(u, wall, y - 0.2), at(u, mix(wall, edge, 0.5), y - 0.2), 0.17, 0.16, worn(TRIM, u + way + 3));
  }
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", at(...points[k - 1]), at(...points[k]), 0.045, GUTTER, true); };
  pipe([eaveE + 0.05, 8.8, roof(eaveE) - 0.12], [eaveE - 0.1, 8.75, roof(eaveE) - 0.3], [E + 0.1, S + 0.07, roof(eaveE) - 0.75], [E + 0.1, S + 0.07, SHELTER + 0.05]);
  pipe([eaveW(0) - 0.05, -0.35, roof(eaveW(0)) - 0.12], [eaveW(0) + 0.1, -0.3, roof(eaveW(0)) - 0.3], [W - 0.08, -0.3, roof(eaveW(0)) - 0.6], [W - 0.08, -0.3, soil(W - 0.2, -0.1) + 0.05]);
}

/** Cast kerb wall of the road with the strip of asphalt behind it, garden wall with its old fence, stones and thuja of the lawn. */
function surroundings() {
  const { batches } = getBuildingContext(), span = (line, x) => { const k = Math.max(1, line.findIndex(([q], i) => i && (line[0][0] < line.at(-1)[0] ? x <= q + 0.01 : false))), [a, b] = [line[k - 1], line[k]]; return mix(a[2], b[2], Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))); };
  renderedWall(ROAD_KERB.map(([x, z]) => [x, z]), { width: 0.2, topAt: (x) => span(ROAD_KERB, x), shade: 0xb0aa9a, base: (x, z) => ground(x, z) - 0.35 });
  const inset = (u) => (u < -2.9 ? 0.4 : mix(0.44, 0.67, (u + 2.9) / 6.5)), strip = [-4.75, -3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.55], lip = (u) => { const [x, z] = shelterGarageAt(u, north(u) - inset(u)); return x < ROAD_KERB[0][0] ? mix(51.76, 51.6, Math.min(1, Math.max(0, (u + 4.75) / 1.8))) - 0.03 : span(ROAD_KERB, x, z) - 0.012; };
  for (let k = 1; k < strip.length; k++) {
    const [a, b] = [strip[k - 1], strip[k]], inner = (u) => at(u, north(u) + 0.01, lip(u) + (u < -1 ? 0.16 : 0.13)), outer = (u) => at(u, north(u) - inset(u), lip(u));
    batches.aged.quad(...skyward([outer(a), outer(b), inner(b), inner(a)]), color(0x8c8a82), [[a, 0], [b, 0], [b, 0.5], [a, 0.5]]);
  }
  renderedWall(GARDEN_FENCE.map(([x, z]) => [x, z]), { width: 0.24, topAt: (x) => span(GARDEN_FENCE, x), shade: 0xa7a398, base: (x, z) => Math.min(ground(x - 0.4, z + 0.3), ground(x, z)) - 0.4 });
  for (let i = 1; i < GARDEN_FENCE.length; i++) {
    const [a, b] = [GARDEN_FENCE[i - 1], GARDEN_FENCE[i]], e = segment([a[0], a[1]], [b[0], b[1]], 1), n = Math.round(e.len / 0.185), bays = Math.round(e.len / 1.95), level = (t) => mix(a[2], b[2], t / e.len);
    for (let k = 0; k < n; k++) { const t = (e.len * (k + 0.5)) / n, y = level(t) + 0.03 + 0.02 * noise(k * 3.3), tall = 1.05 + 0.04 * noise(k * 7.7); beam("timber", e.at(t, y, 0.02), e.at(t, y + tall, 0.02), 0.166, worn(OLD, k * 2.3 + i * 40, 0.5), false, 0.022); }
    for (const h of [0.25, 0.85]) plank("timber", e.at(0, level(0) + h, -0.02), e.at(e.len, level(e.len) + h, -0.02), 0.045, 0.08, worn(OLD, h + i));
    for (let k = 0; k <= bays; k++) { const t = Math.min(e.len - 0.06, Math.max(0.06, (e.len * k) / bays)); beam("timber", e.at(t, level(t) - 0.02, -0.03), e.at(t, level(t) + 1.14, -0.03), 0.1, worn(OLD, k * 5.1 + i, 0.3)); }
  }
  for (let k = 0; k < 19; k++) { const t = k / 18, [x, z] = [mix(-51.4, -46.7, t), mix(60.5, 59.45, t) + 0.1 * Math.sin(k * 2.2)], r = 0.1 + 0.07 * noise(k * 3.9); rock(x, ground(x, z) + r * 0.35, z, r * 1.25, r * 0.8, r, k * 1.7, color([0xd8c8b0, 0xc89a78, 0xd6cfc4, 0xb8a898][k % 4]).multiplyScalar(1.3)); }
  thuja([-52.75, 61.0], 6.2, 1.45, { seed: 104, tip: 0.38, tones: [0x2f4524, 0x2a401c, 0x354b24, 0x2e4020] });
}

export function addShelterGarage() {
  roadFront();
  court();
  lowerSides();
  shelter();
  covering();
  surroundings();
}
