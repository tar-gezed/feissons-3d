// House 147, Route du Couvent (BD TOPO 216586894): ground floor of squared stone, white living storey and gable of red-stained boards, two balconies of dark planks
// pierced with hearts under a rail of thin bars, terrace on its walls, garden shed. Panoramas Qy_pkqWA, CdxSmuGC, eoeyeBpZ (road), 17BTV6_x, VGW7u47o (track) and
// 0NAm4DyS, October 2024, on the IGN LiDAR and the Savoie PCRS. East side behind the shed by logic; dish, heat pumps, tarpaulin, clothes horse and cars left out.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { EAST, FLOOR, frontFoot, heartHouseAt, heartHousePlan, NORTH, STEPS, TERRACE, terraceTop } from "../../world/heartBalconyHouse.js";
import { casing, lying, weathered, worn } from "../boardFronts.js";
import { cappedStack } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { openShutters } from "../facades/helpers.js";
import { roofing } from "../houseKit.js";
import { wallQuad } from "../openings.js";
import { planSides } from "../planSides.js";
import { beam, object, plank, pottedFlowers, sawnBoard } from "../primitives.js";
import { skyward, tvAerial } from "../roofFittings.js";
import { sheetRib, snowStop } from "../steelSheets.js";
import { crazyPaving, squaredRubble } from "../stonework.js";
import { castSlab } from "../trough.js";
import { picnicTable } from "./churchYard.js";
import { sash } from "./crossedFarm.js";

const RIDGE = 4.75, ROOF = { west: -1.12, east: 10.53, north: -9.71, south: 1.04 }, BAND = 77.95, LOFT = 78.5, OUT = 1.02;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const RED = tone(0x8a4224, 1.25), UPRIGHT = tone(0x9c5028, 1.3), DARK = tone(0x6e3a28, 2.3), NORTHERN = tone(0x68442f, 1.95), BLACK = tone(0x40322c, 1.7), GUARD = tone(0x584538, 1.3), TANNED = tone(0x957050, 1.25), OAK = tone(0x7a4c36, 1.35), PURLIN = tone(0x8e4e2e, 1.75), SOFFIT = tone(0x743e26, 2.1), DOOR = tone(0xa84e26, 1.3);
const WHITE = 0xe9e5d9, CEMENT = 0xb9b5a8, SHEET = 0x454e50, RIB = 0x525c5d, VERGE = 0x7d806a, PIPE = 0x6d7678;
const roof = (u) => 82.38 - (u < RIDGE ? 0.465 * (RIDGE - u) : 0.472 * (u - RIDGE)), under = (u) => roof(u) - 0.13;
const at = (u, v, y) => { const [x, z] = heartHouseAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...heartHouseAt(u, v));
const f = planSides(heartHouseAt, { across: [-2, 17], along: [-10, 2] }), front = f.south(0), west = f.west(0), north = f.north(NORTH), east = f.east(EAST);
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.2, reveal: color(WHITE), ...more });

/** Heart that ends in a drop, as the planks of the balconies are pierced, in the unit square of a board `w` by `h`. */
function heartBoard(w, h) {
  const s = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => new T.Vector2(...p)));
  const line = Array.from({ length: 24 }, (_, k) => { const t = (k / 24) * 2 * Math.PI, c = Math.cos(t), y = (13 * c - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16; return new T.Vector2((0.068 * Math.sin(t) ** 3) / w, (0.085 * y - (y < -0.6 ? 0.1 * (-0.6 - y) : 0)) / h + 0.12); });
  s.holes.push(new T.Path(line));
  return sawnBoard(s);
}

/**
 * Guard along the side `s` from `a` to `b`: planks from `foot` to `top` between the posts `posts`, `hearts` the places of the pierced ones, thin bars above as far
 * as the rail at `high`; the posts stand outside the slab, rounded at both ends.
 */
function guard(s, d, a, b, { foot, top, high, posts, hearts, shade, seed }) {
  const board = heartBoard(0.18, top - foot), ends = [a, ...posts.filter((p) => p > a + 0.2 && p < b - 0.2), b], yaw = s.e.yaw;
  for (let k = 1; k < ends.length; k++) {
    const [p, q] = [ends[k - 1] + 0.055, ends[k] - 0.055], n = Math.round((q - p) / 0.186), w = (q - p) / n, pierced = hearts.filter((h) => h > p && h < q).map((h) => Math.min(n - 1, Math.floor((h - p) / w)));
    for (let i = 0; i < n; i++) {
      const t = p + w * (i + 0.5), tint = worn(shade, i * 3.1 + k * 7.7 + seed, 0.42), [x, , z] = s.point(t, 0, d);
      if (pierced.includes(i)) object(board, "timber", x, (foot + top) / 2, z, w - 0.008, top - foot, 0.028, yaw, tint);
      else s.put("timber", t, (foot + top) / 2, d, w - 0.008, top - foot, 0.028, tint);
    }
    s.put("timber", (p + q) / 2, top + 0.03, d + 0.004, q - p, 0.06, 0.075, worn(shade, k + seed, 0.2));
    s.put("timber", (p + q) / 2, high - 0.03, d + 0.004, q - p, 0.055, 0.085, worn(shade, k + seed + 4, 0.2));
    const bars = Math.round((q - p) / 0.118);
    for (let i = 1; i < bars; i++) s.put("timber", mix(p, q, i / bars), (top + high) / 2, d + 0.004, 0.034, high - top - 0.11, 0.034, worn(shade, i + k * 5, 0.25));
  }
}

/** Posts of a guard at the plan points `points`, from `low` to `head`, with a narrow neck under their head and a stepped foot. */
function guardPosts(points, low, head, shade) {
  for (const [k, [u, v]] of points.entries()) {
    const tint = worn(shade, k * 2.3 + low, 0.25), post = (y0, y1, size) => beam("timber", at(u, v, y0), at(u, v, y1), size, tint);
    post(low, low + 0.06, 0.07); post(low + 0.06, head - 0.12, 0.112); post(head - 0.12, head - 0.08, 0.078); post(head - 0.08, head, 0.105);
  }
}

/** Window with its brown sashes, its sill and its pair of plain shutters folded back, or one leaf on the side `sides`. */
function shuttered(s, h, n, shade, sides = "both") {
  sash(s, h, n, { shade: OAK, pane: 0x565f62 });
  s.put("aged", (h.a + h.b) / 2, h.y0 - 0.035, 0.03, h.b - h.a + 0.1, 0.07, 0.2, 0xc9c4b6);
  const [p, q] = [s.map(h.a), s.map(h.b)].sort((i, j) => i - j);
  openShutters(s.e, p, q, h.y0 - 0.02, h.y1 + 0.02, shade, { sides });
}

function stoneStorey() {
  const s = front, door = opening(1.0, 1.92, 73.2, 75.22, { depth: 0.32, solid: true, reveal: CEMENT }), slit = opening(2.7, 4.1, 74.8, 75.2, { depth: 0.36, reveal: CEMENT }), garage = opening(4.98, 7.95, 72.97, 75.24, { depth: 0.36, solid: true, reveal: CEMENT });
  s.panel("aged", 0, EAST, (u) => frontFoot(u) - 0.35, 75.4, CEMENT, [door, slit, garage]);
  s.panel("aged", EAST, TERRACE.wall, (u) => frontFoot(u) - 0.35, (u) => terraceTop(u) - 0.05, CEMENT);
  // Facing of squared grey and rust stones, in panels between the openings.
  const tones = [0xa7aeb0, 0x8b9498, 0xc4c4bc, 0x9aa1a1, 0xb0a284, 0xd2cfc6, 0x7f888c, 0xb4b8b6].map((k) => tone(k, 1.35)), grout = tone(0x9b988e, 1.3);
  const face = (a, b, low, high, seed) => squaredRubble({ length: b - a, low: (t) => (typeof low === "function" ? low(a + t) : low), high, place: (t, y, d) => s.point(a + t, y, 0.012 + d), tones, mortar: grout, module: [0.17, 0.088], joint: 0.013, seed });
  const base = (u) => frontFoot(u) - 0.12;
  face(0, door.a, base, 75.38, 1); face(door.b, garage.a, base, slit.y0, 2); face(door.b, slit.a, slit.y0, 75.38, 3); face(slit.b, garage.a, slit.y0, 75.38, 4); face(garage.b, TERRACE.wall, base, 75.38, 5);
  // Lintels of old beams.
  for (const [a, b, y0, y1] of [[0.8, 2.24, door.y1, 75.4], [2.6, 4.34, slit.y1, 75.39], [4.7, 8.14, garage.y1, 75.41]]) s.put("timber", (a + b) / 2, (y0 + y1) / 2, 0.0, b - a, y1 - y0, 0.13, worn(TANNED, a, 0.2));
  // Garage door of brown planks.
  { const n = 17, w = (garage.b - garage.a) / n, y = (garage.y0 + garage.y1) / 2, h = garage.y1 - garage.y0;
    s.put("paint", (garage.a + garage.b) / 2, y, -0.345, garage.b - garage.a, h, 0.02, 0x1d1511);
    for (let k = 0; k < n; k++) s.put("timber", garage.a + w * (k + 0.5), y, -0.32, w - 0.007, h, 0.03, worn(tone(0x70483a, 1.75), k * 2.9, 0.28));
    s.put("chrome", 6.55, 74.0, -0.295, 0.05, 0.05, 0.03, 0xb8babb); }
  // Low window: one pane in its brown frame.
  sash(s, slit, 1, { shade: OAK, pane: 0x5c666a });
  s.put("aged", 3.4, slit.y0 - 0.02, -0.17, 1.4, 0.05, 0.36, CEMENT);
  houseDoor(s, door);
  s.put("aged", 1.62, 73.13, 0.36, 1.9, 0.12, 0.72, 0xb4b0a2);
  { const [x, y, z] = at(2.5, 0.62, soil(2.5, 0.62)); object(potShape(), "paint", x, y, z, 1, 1, 1, 0, 0x6a6056); pottedFlowers(x, y + 0.4, z, 0.4, [0xc01a24, 0xd43a44], { kind: "rose" }); }
}

/** Flared pot, its foot at the origin. */
function potShape() {
  return new T.LatheGeometry([[0, 0.01], [0.15, 0], [0.21, 0.4], [0.235, 0.4], [0.235, 0.45], [0.19, 0.45], [0.18, 0.38], [0, 0.38]].map((p) => new T.Vector2(...p)), 20);
}

/** Red-brown door: raised panel below, pane under an arch above. */
function houseDoor(s, h) {
  const d = 0.05 - h.depth, put = (t, y, w, tall, k = 0, o = 0) => s.put("timber", t, y, d + o, w, tall, 0.05, worn(DOOR, t * 3 + y + k, 0.14)), m = (h.a + h.b) / 2, [a, b] = [h.a + 0.07, h.b - 0.07], stile = 0.1;
  for (const t of [h.a + 0.035, h.b - 0.035]) put(t, (h.y0 + h.y1) / 2, 0.07, h.y1 - h.y0, 1, 0.01);
  put(m, h.y1 - 0.035, b - a, 0.07, 2, 0.01);
  s.put("timber", m, (h.y0 + h.y1) / 2, d - 0.03, b - a, h.y1 - h.y0, 0.02, tone(0x7a3a1e, 1.2));
  for (const t of [a + stile / 2, b - stile / 2]) put(t, (h.y0 + h.y1 - 0.07) / 2, stile, h.y1 - h.y0 - 0.07);
  put(m, h.y0 + 0.09, b - a - 2 * stile, 0.18); put(m, h.y0 + 0.95, b - a - 2 * stile, 0.12);
  s.put("timber", m, h.y0 + 0.535, d - 0.004, b - a - 2 * stile - 0.06, 0.65, 0.05, worn(DOOR, 7, 0.1));
  const [p, q, y0, spring, top] = [a + stile, b - stile, h.y0 + 1.01, h.y1 - 0.36, h.y1 - 0.2], arc = (k) => { const t = mix(p, q, k / 20), c = (2 * (t - m)) / (q - p); return [t, spring + (top - spring) * Math.sqrt(Math.max(0, 1 - c * c))]; };
  { const e = s.e, turn = e.normal[0] * e.along[1] - e.normal[1] * e.along[0] < 0, four = [[p, y0], [q, y0], [q, top], [p, top]].map(([t, y]) => s.point(t, y, d - 0.01)), uv = [[1.1, 0], [1.9, 0], [1.9, 0.8], [1.1, 0.8]];
    getBuildingContext().batches.glass.quad(...(turn ? four : four.reverse()), color(0x7c8a90), turn ? uv : uv.reverse()); }
  for (let k = 0; k < 20; k++) {
    const [[t0, l], [t1, r]] = [arc(k), arc(k + 1)];
    wallQuad(s.e, "timber", [[t0, l], [t1, r], [t1, h.y1 - 0.06], [t0, h.y1 - 0.06]].map(([t, y]) => [s.map(t), y, d + 0.026]), [s.map(m), spring, 3], worn(DOOR, 3, 0.1));
  }
  s.put("iron", b - 0.05, h.y0 + 1.0, d + 0.05, 0.03, 0.2, 0.012, 0x24211f);
  s.put("iron", b - 0.1, h.y0 + 1.04, d + 0.075, 0.12, 0.02, 0.02, 0x24211f);
}

function livingStorey() {
  const window = opening(1.34, 2.84, 76.75, 77.9), bay = opening(6.56, 8.95, FLOOR + 0.03, 77.9, { reveal: OAK });
  front.panel("plaster", 0, EAST, 75.4, BAND + 0.1, WHITE, [window, bay]);
  shuttered(front, window, 2, UPRIGHT); sash(front, bay, 2, { shade: OAK, pane: 0x6a757a });
  casing(front, bay, OAK, { wide: 0.08, out: 0.012, ears: 0, foot: false });
  const side = opening(-7.7, -6.42, 76.95, 77.9);
  west.panel("plaster", NORTH, 0, (v) => soil(-0.3, v) - 0.5, BAND + 0.1, WHITE, [side]);
  shuttered(west, side, 2, DARK);
  const pair = [opening(6.92, 7.96, 77.08, 77.9), opening(4.34, 5.12, 77.0, 77.9)];
  north.panel("plaster", 0, EAST, (u) => soil(u, NORTH - 0.3) - 0.5, BAND + 0.1, WHITE, pair);
  shuttered(north, pair[0], 2, BLACK); shuttered(north, pair[1], 1, BLACK, north.map(0) < north.map(1) ? "left" : "right");
  const door = opening(-4.1, -2.7, FLOOR + 0.03, 77.75), kitchen = opening(-1.7, -0.8, 76.6, 77.75);
  east.panel("plaster", NORTH, 0, (v) => soil(EAST + 0.3, v) - 0.5, BAND + 0.1, WHITE, [door, kitchen]);
  sash(east, door, 2, { shade: OAK, pane: 0x565f62 }); shuttered(east, kitchen, 1, DARK, east.map(0) > east.map(-1) ? "right" : "left");
}

/** Boards of the four sides over the white storey: lying ones as high as the eaves, upright ones in both gables. */
function boardedStorey() {
  const doors = [opening(3.36, 4.34, LOFT, 80.83, { depth: 0.12, solid: true, reveal: OAK }), opening(5.0, 5.98, LOFT, 80.83, { depth: 0.12, solid: true, reveal: OAK })], back = [opening(5.28, 6.16, 78.55, 80.68, { depth: 0.14, reveal: BLACK }), opening(3.52, 4.3, 79.74, 80.68, { depth: 0.14, reveal: BLACK })];
  const band = 79.6, course = (shade) => (y) => worn(shade, y * 7.1, 0.34);
  for (const [s, holes, lower, upper] of [[front, doors, RED, UPRIGHT], [north, back, NORTHERN, NORTHERN]]) {
    s.panel("plaster", 0, EAST, BAND, under, 0x24150f, holes, [RIDGE]);
    lying(s, 0.16, EAST - 0.16, BAND + 0.18, band, holes, course(lower), { high: 0.145, seed: 147 });
    weathered(s, 0.02, EAST - 0.02, band + 0.02, (u) => under(u) - 0.02, (k) => ({ shade: () => worn(upper, k * 3.3, 0.3) }), { pitch: 0.16, holes, ragged: 0, out: 0.03 });
    s.put("timber", EAST / 2, BAND + 0.09, 0.03, EAST + 0.12, 0.18, 0.07, worn(lower, 2, 0.2));
    for (const [a, b] of s === front ? [[0, doors[0].a - 0.09], [doors[1].b + 0.09, EAST]] : [[0, 5.2], [6.24, EAST]]) s.put("timber", (a + b) / 2, band + 0.01, 0.05, b - a, 0.09, 0.05, worn(upper, a, 0.2));
    for (const t of [0.09, EAST - 0.09]) s.put("timber", t, (BAND + 0.18 + under(0) - 0.05) / 2 + 0.02, 0.035, 0.17, under(0) - BAND - 0.28, 0.07, worn(upper, t, 0.2));
    for (const h of holes) casing(s, h, upper, { wide: 0.08, out: 0.07, foot: h.y0 > 79 });
  }
  // Doors of the upper balcony behind their plank leaves; door and window of the back.
  for (const h of doors) {
    const n = 6, w = (h.b - h.a) / n;
    for (let k = 0; k < n; k++) front.put("timber", h.a + w * (k + 0.5), (h.y0 + h.y1) / 2, -0.06, w - 0.006, h.y1 - h.y0 - 0.02, 0.035, worn(TANNED, k * 3 + h.a, 0.25));
    for (const y of [h.y0 + 0.3, h.y1 - 0.24]) { front.put("timber", (h.a + h.b) / 2, y, -0.03, h.b - h.a - 0.1, 0.09, 0.025, worn(TANNED, y, 0.2)); front.put("iron", (h.a + h.b) / 2, y, -0.014, h.b - h.a - 0.16, 0.03, 0.008, 0x24211f); }
  }
  for (const [h, way] of [[back[0], 1], [back[1], -1]]) {
    sash(north, h, 1, { shade: OAK, pane: 0x565f62 });
    const w = h.b - h.a + 0.04, c = way > 0 ? h.b + 0.09 + w / 2 : h.a - 0.09 - w / 2, n = 5;
    for (let k = 0; k < n; k++) north.put("timber", c + (w * (k + 0.5)) / n - w / 2, (h.y0 + h.y1) / 2, 0.075, w / n - 0.005, h.y1 - h.y0 + 0.03, 0.028, worn(tone(0x6e4c34, 1.6), k * 2.1 + way, 0.25));
    for (const y of [h.y0 + 0.17, h.y1 - 0.17]) north.put("timber", c, y, 0.1, w - 0.04, 0.09, 0.024, worn(tone(0x6e4c34, 1.6), y, 0.2));
  }
  { const h = back[0], m = (h.a + h.b) / 2;
    for (const y of [h.y0 + 0.1, h.y0 + 0.86]) north.put("timber", m, y, 0.1, h.b - h.a + 0.1, 0.075, 0.05, worn(NORTHERN, y, 0.2));
    for (let k = 0; k < 6; k++) north.put("timber", mix(h.a + 0.06, h.b - 0.06, k / 5), h.y0 + 0.48, 0.1, 0.075, 0.7, 0.026, worn(NORTHERN, k, 0.3)); }
  north.put("timber", 4.69, (BAND + 0.18 + band) / 2, 0.045, 0.15, band - BAND - 0.2, 0.05, worn(NORTHERN, 6, 0.2));
  for (const [s, eave] of [[west, 0], [east, EAST]]) {
    const top = under(eave) - 0.03;
    s.panel("plaster", NORTH, 0, BAND, top, 0x24150f);
    lying(s, NORTH, 0, BAND + 0.18, top, [], course(DARK), { high: 0.145, seed: 3 });
    s.put("timber", NORTH / 2, BAND + 0.09, 0.03, -NORTH, 0.18, 0.07, worn(DARK, 2, 0.2));
    for (const t of [NORTH + 0.08, -4.46, -0.08]) s.put("timber", t, (BAND + 0.18 + top) / 2, 0.045, 0.14, top - BAND - 0.2, 0.05, worn(DARK, t, 0.2));
  }
}

function balconies() {
  castSlab(at, [[-0.04, 0.02], [-0.04, OUT - 0.02], [EAST + 0.95, OUT - 0.02], [EAST + 0.95, 0.02]].reverse(), () => FLOOR, FLOOR - 0.17, 0xb4afa1);
  castSlab(at, [[2.3, 0.02], [2.3, OUT - 0.02], [7.14, OUT - 0.02], [7.14, 0.02]].reverse(), () => LOFT, LOFT - 0.17, 0xb4afa1);
  const under_ = (u0, u1, y) => getBuildingContext().batches.aged.quad(...skyward([at(u0, 0.01, y), at(u1, 0.01, y), at(u1, OUT - 0.02, y), at(u0, OUT - 0.02, y)]).reverse(), color(0xc9c4b7), [[0, 0], [2, 0], [2, 0.4], [0, 0.4]]);
  under_(-0.04, EAST + 0.95, FLOOR - 0.17); under_(2.3, 7.14, LOFT - 0.17);
  const low = { foot: 75.46, top: 76.1, high: 76.73, shade: GUARD, seed: 1 }, high = { foot: 78.3, top: 78.94, high: 79.58, shade: TANNED, seed: 5 };
  const row = [0, 1.65, 3.42, 5.17, 6.9, 8.66, EAST + 0.98], loft = [2.27, 3.87, 5.5, 7.17], s = f.south(OUT);
  guard(s, 0.02, row[0], row.at(-1), { ...low, posts: row, hearts: [0.55, 1.18, 2.25, 2.91, 3.97, 4.59, 5.64, 6.29, 7.42, 8.05, 9.35, 9.95] });
  guard(s, 0.02, loft[0], loft[3], { ...high, posts: loft, hearts: [2.73, 3.37, 4.34, 4.98, 5.95, 6.56] });
  for (const [side, set] of [[f.west(-0.02), low], [f.east(EAST + 0.98), low], [f.west(2.27), high], [f.east(7.17), high]]) guard(side, 0.02, 0.05, OUT, { ...set, posts: [], hearts: [0.5] });
  guardPosts([...row.map((u) => [u, OUT + 0.035]), [-0.035, 0.06], [EAST + 0.99, 0.06]], 75.3, 76.82, GUARD);
  guardPosts([...loft.map((u) => [u, OUT + 0.035]), [2.255, 0.06], [7.185, 0.06]], 78.16, 79.67, tone(0x6e4a34, 1.35));
  { const [x, y, z] = at(6.95, OUT - 0.09, LOFT); tvAerial(x, y, z, 2.0, 0.6); }
}

function covering() {
  const { west: w, east: e, north: n, south: s } = ROOF, plan = (...points) => points.map((p) => heartHouseAt(...p)), on = (x, z) => roof(heartHousePlan(x, z)[0]), long = s - n, { paint } = getBuildingContext().batches;
  roofing([[plan([w, n], [RIDGE, n], [RIDGE, s], [w, s]), on, "paint", SHEET], [plan([RIDGE, n], [e, n], [e, s], [RIDGE, s]), on, "paint", SHEET]], ([x, , z]) => heartHousePlan(x, z).map((k) => k / 1.6).reverse(), { fascia: VERGE, timber: SOFFIT });
  for (const way of [-1, 1]) {
    const reach = way < 0 ? RIDGE - w : e - RIDGE, place = (d, t, h) => at(RIDGE + way * d, n + t, roof(RIDGE + way * d) + h), pan = long / 40, turned = way < 0;
    for (let k = 1; k < 40; k++) sheetRib(place, k * pan, 0.12, reach - 0.01, color(RIB));
    // Stops: three staggered rows above the gutter, more of them over the front.
    for (let k = 0; k < 40; k++) for (let r = 0; r < (k > 30 ? 9 : 3); r++) if ((k + r) % 2 === 0) snowStop(place, k * pan + 0.04, (k + 1) * pan - 0.04, reach - 0.3 - 0.52 * r, color(0x5c6666), color(0x1f2426), turned);
    paint.quad(...skyward([place(0, 0, 0.055), place(0, long, 0.055), place(0.2, long, 0.055), place(0.2, 0, 0.055)]), color(VERGE), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (const v of [s + 0.014, n - 0.014]) plank("paint", at(RIDGE, v, roof(RIDGE) - 0.04), at(way < 0 ? w : e, v, roof(way < 0 ? w : e) - 0.04), 0.02, 0.2, VERGE);
  }
  // Purlins out to the verge, on their struts over the front.
  for (const [k, u] of [0.2, 1.72, 3.24, RIDGE, 6.28, 7.8, EAST - 0.2].entries()) {
    const y = under(u) - 0.13, shade = worn(PURLIN, k * 3, 0.25);
    plank("timber", at(u, -0.05, y), at(u, s - 0.07, y), 0.14, 0.2, shade); plank("timber", at(u, NORTH + 0.05, y), at(u, n + 0.07, y), 0.14, 0.2, worn(NORTHERN, k, 0.2));
    beam("timber", at(u, 0.05, y - 0.62), at(u, 0.6, y - 0.06), 0.115, shade);
  }
  for (const [eave, wall, way] of [[w, 0, -1], [e, EAST, 1]]) {
    const y = roof(eave) - 0.07, x = eave + way * 0.055, d = wall + way * 0.07;
    beam("paint", at(x, n, y), at(x, s, y - 0.02), 0.062, PIPE, true);
    const steps = [[x, -0.05, y - 0.04], [eave - way * 0.12, -0.12, y - 0.26], [d, -0.34, y - 0.66], [d, -0.34, way < 0 ? soil(d, -0.34) + 0.75 : FLOOR]];
    for (let k = 1; k < steps.length; k++) beam("paint", at(...steps[k - 1]), at(...steps[k]), 0.045, PIPE, true);
    if (way < 0) beam("paint", at(d, -0.34, soil(d, -0.34) - 0.05), at(d, -0.34, soil(d, -0.34) + 0.78), 0.055, 0x6a3426, true);
  }
  cappedStack(heartHouseAt(3.45, -4.2), 80.6, 82.88, [0.42, 0.58], Math.atan2(-0.2746, 0.96156), 0x7c7a72, 2);
}

/** Terrace of pale flags behind its rail, dry wall that goes on, shed of red boards. */
function terrace() {
  const { east: e, north: n, wall, end } = TERRACE;
  crazyPaving([[EAST, n], [e, n], [e, -0.24], [EAST, -0.24]].map((p) => heartHouseAt(...p)), FLOOR - 0.02, { size: 0.5, joint: 0.012, tones: [0xd8cdb8, 0xcfc2aa, 0xe0d6c4, 0xc9bda8], mortar: 0xb3a994, seed: 147 });
  // Coping of the squared wall, and the floor between it and the balcony.
  castSlab(at, [[EAST, -0.26], [wall + 0.1, -0.26], [wall + 0.1, 0.07], [EAST, 0.07]], (u) => (u < EAST + 0.9 ? FLOOR : terraceTop(u)), 75.36, 0xb0ab9d);
  const tones = [0x8c8a80, 0xa39c8a, 0x77766f, 0xb0a68f, 0x94897a].map((k) => tone(k, 1.35)), s = front;
  s.panel("aged", wall, end, (u) => frontFoot(u) - 0.3, (u) => terraceTop(u) - 0.07, 0x7f7a6e);
  squaredRubble({ length: end - wall, low: (t) => frontFoot(wall + t) - 0.1 - terraceTop(wall + t), high: 0, place: (t, y, d) => s.point(wall + t, terraceTop(wall + t) + y, 0.02 + d * 2), tones, mortar: tone(0x4c483f, 1.2), module: [0.15, 0.05], joint: 0.012, proud: 0.04, seed: 9 });
  castSlab(at, [[wall + 0.1, -0.3], [end, -0.3], [end, 0.07], [wall + 0.1, 0.07]], (u) => terraceTop(u), 75.0, 0x9a9486);
  const posts = [EAST + 1.05, 12.2, e], rail = f.south(-0.16);
  for (const t of posts) beam("timber", at(t, -0.16, FLOOR - 0.05), at(t, -0.16, 76.6), 0.095, worn(GUARD, t, 0.2));
  for (const y of [75.95, 76.27, 76.55]) rail.put("timber", (posts[0] + e) / 2, y, 0.065, e - posts[0] + 0.14, 0.13, 0.032, worn(GUARD, y * 9, 0.25));
  picnicTable(...heartHouseAt(15.7, -3.1), Math.atan2(-0.96156, -0.2746));
  shed();
}

function shed() {
  const [w, e, n, s] = [10.16, 12.86, -9.35, -6.65], ridge = 11.51, top = (u) => 78.86 - 0.68 * Math.abs(u - ridge), sides = planSides(heartHouseAt, { across: [10, 13], along: [-9.6, -6.4] }), shade = tone(0x9a4c2a, 1.45), below = (u) => top(u) - 0.07;
  const door = opening(11.05, 11.97, FLOOR + 0.03, 77.55, { depth: 0.09, solid: true, reveal: DARK });
  for (const [side, a, b, high, holes, cuts] of [[sides.north(n), w, e, below, [], [ridge]], [sides.south(s), w, e, below, [door], [ridge]], [sides.west(w), n, s, below(w), [], []], [sides.east(e), n, s, below(e), [], []]]) {
    side.panel("plaster", a, b, (t) => Math.min(FLOOR, side === sides.north ? soil(t, n - 0.2) : FLOOR) - 0.5, high, 0x28160f, holes, cuts);
    lying(side, a, b, FLOOR - 0.05, typeof high === "function" ? high : high - 0.01, holes, (y) => worn(shade, y * 6.7, 0.26), { high: 0.13, seed: 12 });
    for (const t of [a + 0.05, b - 0.05]) side.put("timber", t, (FLOOR + top(w)) / 2 - 0.04, 0.05, 0.1, top(w) - FLOOR - 0.08, 0.04, worn(shade, t, 0.2));
  }
  { const side = sides.south(s), k = 7, wide = (door.b - door.a) / k; for (let i = 0; i < k; i++) side.put("timber", door.a + wide * (i + 0.5), (door.y0 + door.y1) / 2, -0.05, wide - 0.006, door.y1 - door.y0, 0.03, worn(OAK, i * 3, 0.2)); side.put("iron", door.a + 0.1, 76.55, -0.025, 0.03, 0.14, 0.02, 0x24211f); }
  const plan = (...points) => points.map((p) => heartHouseAt(...p)), on = (x, z) => top(heartHousePlan(x, z)[0]), out = [ridge - 1.6, ridge + 1.6, n - 0.38, s + 0.38];
  roofing([[plan([out[0], out[2]], [ridge, out[2]], [ridge, out[3]], [out[0], out[3]]), on, "asphalt", 0x77746f], [plan([ridge, out[2]], [out[1], out[2]], [out[1], out[3]], [ridge, out[3]]), on, "asphalt", 0x77746f]], ([x, , z]) => heartHousePlan(x, z).map((k) => k / 1.6), { fascia: 0x4c5a50, timber: shade });
  // Courses of shingles.
  for (const way of [-1, 1]) for (let k = 1; k < 13; k++) { const u = ridge + way * k * 0.123; beam("asphalt", at(u, out[2] + 0.02, top(u) + 0.004), at(u, out[3] - 0.02, top(u) + 0.004), 0.012, worn(0x5a5752, k, 0.3)); }
}

/** Steps held by logs along the west wall, their hand rail made of one long pole. */
function logSteps() {
  const { foot, head, low, high, count, west: a, east: b } = STEPS, rise = (high - low) / count, going = (foot - head) / (count - 1), WOOD = tone(0x8a7a66, 1.3), { dirt } = getBuildingContext().batches;
  for (let k = 0; k < count; k++) {
    const v = foot - going * k, y = low + rise * (k + 1), tint = worn(WOOD, k * 2.7, 0.3);
    beam("timber", at(a, v, y - 0.075), at(b, v, y - 0.07), 0.078, tint, true);
    if (k + 1 < count) dirt.quad(...skyward([at(a, v, y - 0.012), at(b, v, y - 0.012), at(b, v - going, y - 0.012), at(a, v - going, y - 0.012)]), color(0x9c8a72), [[0, 0], [1, 0], [1, 0.4], [0, 0.4]]);
  }
  beam("timber", at(-0.2, -0.42, 74.3), at(-0.2, -5.0, 76.3), 0.075, worn(WOOD, 4, 0.1), true);
  for (const v of [-0.5, -2.7, -4.85]) beam("timber", at(-0.2, v, soil(-0.2, v) - 0.1), at(-0.2, v, 74.3 + ((-0.42 - v) * 2) / 4.58), 0.05, worn(WOOD, v, 0.2), true);
}

/** Pillar of stacked wood with the letter box, dry grass round it. */
function garden() {
  const [u0, u1, v0, v1] = [8.62, 9.32, 4.2, 4.78], m = (u0 + u1) / 2, foot = soil(m, v0) - 0.1, s = f.south(v1), old = tone(0x86705a, 1.35);
  let top = foot;
  for (let k = 0; foot + k * 0.115 < 73.74; k++) {
    const over = 0.03 * (noise(k * 4.1) - 0.5), y = foot + 0.055 + k * 0.115;
    top = y + 0.054;
    s.put("timber", m + over, y, -(v1 - v0) / 2, u1 - u0 + 0.06 * noise(k * 2.7), 0.108, v1 - v0 + over, worn(old, k * 2.9, 0.4));
  }
  { const p = [[u0 - 0.16, v0 - 0.12], [u1 + 0.18, v0 - 0.1], [u1 + 0.18, v1 + 0.14], [u0 - 0.16, v1 + 0.12]]; castSlab(at, p, (u) => top + 0.09 - 0.05 * (u - u0), top - 0.004, 0x5c554c); }
  s.put("paint", 8.86, 73.36, 0.012, 0.32, 0.36, 0.06, 0x7a9450); s.put("paint", 8.86, 73.47, 0.046, 0.24, 0.035, 0.008, 0x35502a);
  dryGrass(getBuildingContext().batches.standingGrass, 420, (random) => { const [x, z] = heartHouseAt(10.4 + 1.5 * (random() - 0.5), 4.7 + 1.3 * (random() - 0.5)); return [x, ground(x, z), z]; }, 147, 1.0);
}

export function addHeartBalconyHouse() {
  stoneStorey();
  livingStorey();
  boardedStorey();
  balconies();
  covering();
  terrace();
  logSteps();
  garden();
}
