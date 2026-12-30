// House 132-65 below the main street (BD TOPO 216583914 and 216583913): white render under gables of orange boards, two garages open on the yard under a concrete
// gallery, glazed veranda at the south-west corner, great wooden deck over the garden. Roof from the IGN LiDAR, west front rectified from the panoramas J2ej4FZg and
// DhfYwbWl, south front from 7DNfy9Bu and the drone photograph DJI_0118, north front from wOhI7n7R (October 2024); east side by logic. The cars, the tools, the
// laundry, the parasols and the scaffold on the gallery are left out.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { VERANDA_YARD, verandaHouseAt } from "../../world/verandaHouse.js";
import { worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides, plankDoor } from "../planSides.js";
import { beam, box, plank, pottedFlowers, segment } from "../primitives.js";
import { skyward, snowStops } from "../roofFittings.js";
import { getBuildingContext } from "../context.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

const W = 1.2, E = 16.7, N = -0.1, S = 8, RIDGE = 8.5, ROOF = { w: -0.35, e: 17.5, n: -1.95, s: 9.8 }, FLOOR = -3.4, LOFT = -0.35, SPLIT = 14;
const roof = (u) => 3.25 - 0.395 * Math.abs(u - RIDGE), under = (u) => roof(u) - 0.12;
const at = (u, v, y) => { const [x, z] = verandaHouseAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...verandaHouseAt(u, v)) - 0.3;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const WHITE = 0xebe5d8, CEMENT = 0xa39a88, SLAB = 0xb3aea2, BOARDS = tone(0xb4682c, 1.42), BEAM = tone(0x9c5c2c, 1.3), SOFFIT = tone(0x9c5e34, 1.35), GUARD = tone(0x9a6a44, 1.35), DECK = tone(0x9a7452, 1.45), SCREEN = tone(0x7c421c, 1.2), PVC = 0xdadad4;
const TILES = 0x77766f, STEEL = 0x474d50, FRAME = 0x5d666a, RAIL = 0x43494b, GUTTER = 0x5a6264;
const f = planSides(verandaHouseAt, { across: [-2, 18], along: [-3, 13] });
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.16, ...more }), solid = { solid: true };

/** White window or garden door, its sill of stone on the render. */
function white(s, h, n = 2, kick = 0) {
  sash(s, h, n, { shade: PVC, kick, frame: "paint" });
  if (!h.solid) s.put("plaster", (h.a + h.b) / 2, h.y0 - 0.03, 0.03, h.b - h.a + 0.14, 0.06, 0.12, 0xb9b4a8);
}

/** Boards of a gable on their dark backing, as far as the roof. */
function gable(s, a, b, from, holes, cuts) {
  s.panel("paint", a, b, from, under, 0x2a1a11, holes, cuts);
  lappedBoards(s, a, b, from - 0.03, (u) => under(u) - 0.02, BOARDS, { pitch: 0.15, holes, lap: false, batch: "timber" });
}

function southFront() {
  const s = f.south(S), doors = [opening(5.35, 6.6, FLOOR + 0.02, -1.3, solid), opening(9.2, 10.3, FLOOR + 0.02, -1.3, solid), opening(13.95, 15.05, FLOOR + 0.02, -1.2, solid)], bay = opening(1.7, 4, FLOOR + 0.02, -1.3, solid);
  const cellar = [opening(6.4, 7.3, -5.3, -4.55), opening(11.2, 12.2, -5.7, -4.6), opening(13.5, 14.5, -5.7, -4.6)], loft = opening(7.95, 9.95, LOFT + 0.03, 1.42, solid), store = opening(4.5, 5.45, -6.14, -4.15, solid);
  s.panel("plaster", W, E, (u) => foot(u, S + 0.2), FLOOR, WHITE, [store, ...cellar]);
  s.panel("plaster", W, SPLIT, FLOOR, -0.85, WHITE, [bay, ...doors.slice(0, 2), { ...doors[2], b: SPLIT }]);
  s.panel("plaster", SPLIT, E, FLOOR, under, WHITE, [{ ...doors[2], a: SPLIT }]);
  gable(s, W, SPLIT, -0.85, [loft], [RIDGE]);
  for (const h of cellar) white(s, h);
  plankDoor(s, store, SCREEN, 8);
  for (const h of [...doors, bay]) white(s, h, 2, 0.12);
  white(s, loft, 4, 0.25);
  // Box of the roller shutter over the loft doors.
  s.put("timber", 8.95, loft.y1 + 0.19, 0.12, 2.3, 0.3, 0.22, worn(BOARDS, 4));
}

function northFront() {
  const s = f.north(N), rooms = [opening(3.2, 4.3, -2.4, -1.2), opening(9.75, 10.65, -0.9, -0.12), opening(12.25, 12.9, -1.85, -1.05)], loft = opening(7.9, 9.1, 0.95, 2), entry = opening(7.7, 8.8, FLOOR, -1.3, solid);
  s.panel("plaster", W, SPLIT, (u) => foot(u, N - 0.2), 0.2, WHITE, [...rooms, entry]);
  s.panel("plaster", SPLIT, E, (u) => foot(u, N - 0.2), under, WHITE);
  gable(s, W, SPLIT, 0.2, [loft], [RIDGE]);
  for (const h of [...rooms, loft]) white(s, h);
  s.put("timber", 8.25, (entry.y0 + entry.y1) / 2, -0.1, 1.08, entry.y1 - entry.y0 - 0.02, 0.05, tone(0xb4b2a8, 1.2));
  for (const y of [-2.85, -1.85]) s.put("timber", 8.25, y, -0.07, 0.76, 0.7, 0.02, tone(0xa3a198, 1.2));
  s.put("iron", 7.86, -2.4, -0.05, 0.05, 0.16, 0.04, 0x2e3032);

  // Porch of dark boards under its own small roof of tiles.
  const out = N - 1.35, [a, b, ridge] = [7, 9.5, 8.25], height = (u) => -0.22 - 0.62 * Math.abs(u - ridge), dark = tone(0x5c3a26, 1.3);
  for (const [side, u] of [[f.west(a), a], [f.east(b), b]]) {
    side.panel("aged", out, N, (v) => foot(u, v), FLOOR + 0.12, SLAB);
    lappedBoards(side, out, N, FLOOR + 0.1, () => height(u) - 0.1, dark, { pitch: 0.14, lap: false, batch: "timber" });
  }
  const over = f.north(out);
  lappedBoards(over, a, b, (u) => (u > 7.45 && u < 9.05 ? -1.15 : FLOOR + 0.1), (u) => height(u) - 0.1, dark, { pitch: 0.139, lap: false, batch: "timber" });
  castSlab(at, [[a, out - 0.15], [b, out - 0.15], [b, N + 0.15], [a, N + 0.15]], () => FLOOR, -3.75, SLAB, 2);
  const uOf = (x, z) => 0.9798 * (x + 45) - 0.2 * (z - 222.1), ring = (p, q) => [[p, out - 0.3], [q, out - 0.3], [q, N], [p, N]].map(([u, v]) => verandaHouseAt(u, v)), wall = (p, q) => Math.abs(0.2 * (p[0] + 45) + 0.9798 * (p[2] - 222.1) - N) < 0.03 && Math.abs(0.2 * (q[0] + 45) + 0.9798 * (q[2] - 222.1) - N) < 0.03;
  roofing([[ring(a - 0.3, ridge), (x, z) => height(uOf(x, z)), "tiles", TILES], [ring(ridge, b + 0.3), (x, z) => height(uOf(x, z)), "tiles", TILES]], ([x, , z]) => [(z - 222) / 1.6, uOf(x, z) / 1.6], { fascia: 0x5a3a28, timber: SOFFIT, skip: wall });
  beam("tiles", at(ridge, out - 0.3, height(ridge) + 0.03), at(ridge, N - 0.01, height(ridge) + 0.03), 0.09, 0x86847d, true);
  logPile(segment(verandaHouseAt(10, N - 0.05), verandaHouseAt(11.8, N - 0.05), 1), 0, 1.8, () => FLOOR - 0.12, () => -2.45, 0.35, 132, 0xb4a48c, 0.35);
}

function yardFront() {
  const s = f.west(W), door = opening(1.35, 2.3, FLOOR + 0.02, -1.05, solid), bay = opening(5, 7.4, FLOOR + 0.02, -1.25, solid), gates = [opening(0.7, 2.85, VERANDA_YARD, -3.78, { solid: true, depth: 0.25 }), opening(4.5, 6.75, VERANDA_YARD, -3.78, { solid: true, depth: 0.25 })];
  s.panel("plaster", N, S, FLOOR, under(W), WHITE, [door, bay]);
  s.panel("aged", 0.3, S, VERANDA_YARD - 0.3, FLOOR, CEMENT, gates);
  white(s, door, 2, 0.35);
  white(s, bay, 3, 0.12);
  s.put("timber", 1.825, door.y1 + 0.1, 0.06, 1.1, 0.19, 0.12, tone(0x6a4632, 1.3));
  // Garages in the dark: floor, back, sides and ceiling of each room.
  for (const h of gates) {
    const back = f.west(3.3), room = (v, face) => face.panel("aged", W, 3.3, VERANDA_YARD - 0.1, FLOOR - 0.25, 0x5e584e);
    back.panel("aged", h.a - 0.3, h.b + 0.3, VERANDA_YARD - 0.1, FLOOR - 0.25, 0x4c4740);
    room(h.a - 0.3, f.south(h.a - 0.3));
    room(h.b + 0.3, f.north(h.b + 0.3));
    castSlab(at, [[W - 0.02, h.a - 0.3], [3.3, h.a - 0.3], [3.3, h.b + 0.3], [W - 0.02, h.b + 0.3]], () => VERANDA_YARD + 0.03, VERANDA_YARD - 0.2, 0x8f897d, 0);
    getBuildingContext().batches.aged.quad(...skyward([at(W, h.a - 0.3, FLOOR - 0.25), at(3.3, h.a - 0.3, FLOOR - 0.25), at(3.3, h.b + 0.3, FLOOR - 0.25), at(W, h.b + 0.3, FLOOR - 0.25)]).reverse(), color(0x5e584e));
    s.put("paint", (h.a + h.b) / 2, h.y1 - 0.05, -0.12, h.b - h.a, 0.1, 0.1, 0x4b4f50);
  }
  const vent = opening(7.2, 7.7, -5.2, -4.6);
  s.put("paint", 7.45, -4.9, 0.02, vent.b - vent.a, 0.6, 0.05, 0x77715f);
  s.put("glass", 7.45, -4.9, 0.05, 0.4, 0.5, 0.012, 0x5c6466);
}

function eastSide() {
  const s = f.east(E), holes = [opening(1.5, 2.6, -2.35, -1.15), opening(5, 6.2, -2.35, -1.15)];
  s.panel("plaster", N, S, (v) => foot(E + 0.2, v), under(E), WHITE, holes);
  for (const h of holes) white(s, h);
}

/** Rail along plan points: dark posts, two thin rods, hand rail of wood. */
function rail(points, base = FLOOR) {
  for (let i = 1; i < points.length; i++) {
    const e = segment(verandaHouseAt(...points[i - 1]), verandaHouseAt(...points[i]), 1), n = Math.max(1, Math.round(e.len / 1.35));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("paint", e.at((e.len * k) / n, base - 0.12), e.at((e.len * k) / n, base + 0.98), 0.045, RAIL);
    for (const h of [0.35, 0.68]) beam("paint", e.at(0, base + h), e.at(e.len, base + h), 0.014, 0x7c8280, true);
    beam("timber", e.at(-0.03, base + 1), e.at(e.len + 0.03, base + 1), 0.045, worn(GUARD, i), false, 0.09);
  }
}

/** Guard of upright laths between a low and a high rail, with its posts. */
function laths(points, base, high, shade) {
  for (let i = 1; i < points.length; i++) {
    const e = segment(verandaHouseAt(...points[i - 1]), verandaHouseAt(...points[i]), 1), n = Math.round(e.len / 0.17), bays = Math.max(1, Math.round(e.len / 2.2));
    for (let k = 0; k < n; k++) beam("timber", e.at((e.len * (k + 0.5)) / n, base + 0.06), e.at((e.len * (k + 0.5)) / n, base + high - 0.03), 0.028, worn(shade, k * 1.7 + i), false, 0.075);
    for (const h of [0.14, high - 0.1]) beam("timber", e.at(0, base + h, 0.045), e.at(e.len, base + h, 0.045), 0.04, worn(shade, h + i), false, 0.08);
    beam("timber", e.at(-0.05, base + high), e.at(e.len + 0.05, base + high), 0.12, worn(shade, 9 + i), false, 0.045);
    for (let k = i > 1 ? 1 : 0; k <= bays; k++) beam("timber", e.at((e.len * k) / bays, base - 0.2, 0.11), e.at((e.len * k) / bays, base + high - 0.02, 0.11), 0.085, worn(shade, 20 + k));
  }
}

function terraces() {
  const EDGE = -1.3, WEST = 12.2, SOUTH = 11.4, STEP = 3.8, END = 12.4, BALCONY = 9.6;
  // Concrete gallery over the garages on its square pillars; the bank behind it is held by a wall of rubble.
  castSlab(at, [[W, -0.4], [EDGE, -0.4], [EDGE, S + 0.1], [W, S + 0.1]], () => FLOOR, FLOOR - 0.22, SLAB, 3);
  getBuildingContext().batches.plaster.quad(...skyward([at(EDGE, -0.4, FLOOR - 0.22), at(W, -0.4, FLOOR - 0.22), at(W, S + 0.1, FLOOR - 0.22), at(EDGE, S + 0.1, FLOOR - 0.22)]).reverse(), color(0x9d978a));
  const pillar = (u, v, top, size = 0.24) => { const [x, z] = verandaHouseAt(u, v), low = ground(x, z) - 0.3; box("plaster", x, (low + top) / 2, z, size, top - low, size, 0.2013, SLAB); };
  for (const v of [3.9, S - 0.05]) pillar(EDGE + 0.14, v, FLOOR - 0.22);
  const bank = f.south(0.3);
  bank.panel("stone", EDGE, W, VERANDA_YARD - 0.3, FLOOR - 0.22, 0xa3998a);
  f.west(EDGE).panel("stone", -0.4, 0.3, (v) => foot(EDGE - 0.2, v), FLOOR - 0.22, 0xa3998a);
  f.north(-0.4).panel("stone", EDGE, W, (u) => foot(u, -0.6), FLOOR - 0.22, 0xa3998a);

  // Wooden deck over the garden, its boards on joists, two beams and posts with their braces.
  const n = Math.round((END - EDGE) / 0.146), wide = (END - EDGE) / n;
  for (let k = 0; k < n; k++) {
    const u = EDGE + wide * (k + 0.5), start = S + (u < W + 0.02 ? 0.1 : 0.01), v = u < STEP ? WEST : SOUTH;
    plank("timber", at(u, start, FLOOR - 0.02), at(u, v, FLOOR - 0.02), wide - 0.008, 0.04, worn(DECK, k * 1.3));
  }
  const deep = (u) => (u < STEP ? WEST : SOUTH);
  for (const share of [0.03, 0.36, 0.7]) plank("timber", at(EDGE + 0.05, mix(S + 0.1, SOUTH, share), FLOOR - 0.12), at(END - 0.05, mix(S + 0.1, SOUTH, share), FLOOR - 0.12), 0.08, 0.16, worn(BEAM, share * 9));
  for (const [a, b, v] of [[EDGE, STEP, WEST - 0.05], [STEP, END, SOUTH - 0.05]]) plank("timber", at(a, v, FLOOR - 0.14), at(b, v, FLOOR - 0.14), 0.05, 0.2, worn(DECK, v));
  for (const [u, sway] of [[EDGE + 0.2, 1], [1.2, 1], [3.6, -1], [6.4, 1], [9.3, 1], [12.1, -1]]) {
    const v = deep(u) - 0.35, low = foot(u, v), top = FLOOR - 0.42;
    plank("timber", at(u, S + 0.1, FLOOR - 0.31), at(u, deep(u) - 0.12, FLOOR - 0.31), 0.14, 0.22, worn(BEAM, u));
    beam("timber", at(u, v, low), at(u, v, top), 0.18, worn(BEAM, u + 3));
    beam("timber", at(u, v, top - 0.75), at(u + 0.75 * sway, v, FLOOR - 0.2), 0.09, worn(BEAM, u + 5));
  }
  // Red-brown boards close the space under the deck on the yard side.
  const screen = f.west(EDGE + 0.06);
  lappedBoards(screen, S + 0.15, WEST - 0.08, (v) => Math.max(ground(...verandaHouseAt(EDGE - 0.1, v)) + 0.05, FLOOR - 2.7), () => FLOOR - 0.24, SCREEN, { pitch: 0.16, batch: "timber" });
  rail([[0, -0.32], [EDGE + 0.07, -0.32], [EDGE + 0.07, WEST - 0.07], [STEP, WEST - 0.07], [STEP, SOUTH - 0.07], [END - 0.05, SOUTH - 0.07], [END - 0.05, BALCONY]]);

  // Balcony of concrete that goes on under the eave as far as the corner, on two pillars.
  const FAR = 17.35;
  castSlab(at, [[FAR, S], [FAR, BALCONY], [END, BALCONY], [END, S + 0.01]], () => FLOOR, FLOOR - 0.2, SLAB, 3);
  getBuildingContext().batches.plaster.quad(...skyward([at(END, S, FLOOR - 0.2), at(FAR, S, FLOOR - 0.2), at(FAR, BALCONY, FLOOR - 0.2), at(END, BALCONY, FLOOR - 0.2)]).reverse(), color(0x9d978a));
  for (const u of [12.7, 15.6]) pillar(u, BALCONY - 0.22, FLOOR - 0.2);
  laths([[FAR - 0.06, S + 0.02], [FAR - 0.06, BALCONY - 0.06], [END + 0.02, BALCONY - 0.06]], FLOOR, 1, GUARD);

  // Balcony of the loft on carried beams, hung from the purlins by two posts.
  const [a, b, front] = [4.75, 12.5, 9.5];
  for (let k = 0; k < 10; k++) { const v = S + 0.09 + 0.147 * k; plank("timber", at(a, v, LOFT - 0.02), at(b, v, LOFT - 0.02), 0.14, 0.04, worn(BOARDS, k + 40)); }
  for (const u of [4.85, 6.7, 8.6, 10.5, 12.4]) plank("timber", at(u, S, LOFT - 0.14), at(u, front - 0.02, LOFT - 0.14), 0.13, 0.2, worn(BEAM, u));
  plank("timber", at(a - 0.04, front, LOFT - 0.09), at(b + 0.04, front, LOFT - 0.09), 0.035, 0.24, worn(GUARD, 2));
  laths([[b - 0.05, S + 0.02], [b - 0.05, front - 0.05], [a + 0.05, front - 0.05], [a + 0.05, S + 0.02]], LOFT, 0.98, GUARD);
  for (const u of [5.15, 11.85]) beam("timber", at(u, front - 0.12, LOFT), at(u, front - 0.12, roof(u) - 0.42), 0.1, worn(GUARD, u));
  pottedFlowers(...verandaHouseAt(EDGE + 0.35, 3.1).flatMap((x, k) => (k ? [FLOOR + 0.3, x] : [x])), 0.22, [0xc02440, 0xd84a62]);
  { const [x, z] = verandaHouseAt(EDGE + 0.35, 3.1); beam("paint", [x, FLOOR, z], [x, FLOOR + 0.3, z], 0.19, 0xb83a68, true); }
}

/** Glazed veranda round the corner of the ground floor, under the eave and a small roof of sheets. */
function veranda() {
  const out = 0.1, [n, s, e] = [4, 9.3, 4.5], sill = FLOOR + 0.45, head = -1.02, top = -0.68;
  const slope = (v) => mix(top, head + 0.03, Math.max(0, v - S) / (s + 0.35 - S)), run = (face, a, b, count, lid = 0) => {
    const w = (b - a) / count, m = (a + b) / 2;
    face.put("paint", m, (FLOOR + sill) / 2, 0, b - a, sill - FLOOR, 0.06, FRAME);
    if (lid) face.put("paint", m, (head + lid) / 2, 0, b - a, lid - head, 0.06, 0x3f4547);
    for (let k = 0; k < count; k++) face.put("balustradeGlass", a + w * (k + 0.5), (sill + head) / 2, 0, w - 0.06, head - sill - 0.06, 0.012, 0x4e5b60);
    for (let k = 0; k <= count; k++) face.put("paint", mix(a + 0.03, b - 0.03, k / count), (FLOOR + head) / 2, 0.005, 0.06, head - FLOOR, 0.075, FRAME);
    for (const y of [sill, head]) face.put("paint", m, y, 0.007, b - a, 0.06, 0.08, FRAME);
  };
  run(f.west(out), n, s, 5);
  run(f.south(s), out, e, 4, slope(s) - 0.02);
  run(f.north(n), out, W, 1, top);
  run(f.east(e), S, s, 1);
  // Band over the panes of both sides, cut along the covering.
  f.west(out).put("paint", (n + S) / 2, (head + top) / 2, 0, S - n, top - head, 0.06, 0x3f4547);
  for (const side of [f.west(out), f.east(e)]) side.panel("paint", S, s, head, (v) => slope(v) - 0.01, 0x3f4547);
  const { paint } = getBuildingContext().batches;
  // Covering: level ceiling under the eave, then the slope of pale sheets before the gable.
  paint.quad(...skyward([at(out - 0.12, n - 0.06, top), at(W, n - 0.06, top), at(W, S, top), at(out - 0.12, S, top)]), color(0x4a5153));
  paint.quad(...skyward([at(out - 0.12, S, top), at(e + 0.15, S, top), at(e + 0.15, s + 0.35, slope(s + 0.35)), at(out - 0.12, s + 0.35, slope(s + 0.35))]), color(0x8f9694));
  for (let u = out; u < e + 0.1; u += 0.48) plank("paint", at(u, S + 0.01, top + 0.013), at(u, s + 0.35, slope(s + 0.35) + 0.013), 0.035, 0.026, 0x8f9694);
}

function roofs() {
  const plan = (...points) => points.map((p) => verandaHouseAt(...p)), uOf = (x, z) => 0.9798 * (x + 45) - 0.2 * (z - 222.1), vOf = (x, z) => 0.2 * (x + 45) + 0.9798 * (z - 222.1), on = (x, z) => roof(uOf(x, z));
  roofing([[plan([ROOF.w, ROOF.n], [RIDGE, ROOF.n], [RIDGE, ROOF.s], [ROOF.w, ROOF.s]), on, "tiles", TILES], [plan([RIDGE, ROOF.n], [ROOF.e, ROOF.n], [ROOF.e, ROOF.s], [RIDGE, ROOF.s]), on, "tiles", TILES]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: 0x6a4230, timber: SOFFIT, gutters: GUTTER });
  snowStops((v, u, y) => at(u, v, y), roof, RIDGE, [ROOF.n + 0.3, ROOF.s - 0.3], [0.6, 1.7, 2.8, 3.9, 13.1, 14.2, 15.3, 16.4]);
  // Verges of overlapping tiles, board under them; round tiles on the ridge.
  for (const [v, out] of [[ROOF.n, -0.035], [ROOF.s, 0.035]]) for (const a of [ROOF.w, ROOF.e]) {
    const n = Math.round(Math.abs(RIDGE - a) / 0.34), p = (k, t) => { const u = mix(a, RIDGE, (k + t) / n); return at(u, v + out, roof(u) - 0.045 + 0.016 * (1 - t)); };
    for (let k = 0; k < n; k++) beam("tiles", p(k, 0), p(k, 1), 0.05, worn(0x8d867a, k), false, 0.17);
    plank("timber", at(RIDGE, v + out * 0.3, roof(RIDGE) - 0.2), at(a, v + out * 0.3, roof(a) - 0.2), 0.03, 0.2, tone(0x7a4a30, 1.35));
  }
  const n = Math.round((ROOF.s - ROOF.n) / 0.4);
  for (let k = 0; k < n; k++) { const p = (q) => at(RIDGE, mix(ROOF.n, ROOF.s, q / n), roof(RIDGE) + 0.03 + 0.01 * (q - k)); beam("tiles", p(k), p(k + 1), 0.11, worn(0x8d8b84, k), true); }
  for (const [v, wall, way] of [[ROOF.s, S, -1], [ROOF.n, N, 1]]) for (const u of [0.9, 2.9, 4.8, 6.7, RIDGE, 10.3, 12.2, 14.1, 16.2]) plank("timber", at(u, wall, roof(u) - 0.33), at(u, v + 0.3 * way, roof(u) - 0.33), 0.2, 0.28, worn(BEAM, u + v));

  // Tapered stack of dark sheets on the west slope, rendered one with a pale cap on the other.
  const { paint } = getBuildingContext().batches, ring = (half, y) => [[-half, -half], [half, -half], [half, half], [-half, half]].map(([du, dv]) => at(6.1 + du, 4.3 + dv, y));
  const [low, high] = [ring(0.42, roof(6.1) - 0.35), ring(0.27, 3.55)];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; paint.quad(low[i], high[i], high[j], low[j], color(0x262a2b)); }
  const cap = (u, v, y, w, h, shade) => { const [x, z] = verandaHouseAt(u, v); box("paint", x, y, z, w, h, w, 0.2013, shade); };
  cap(6.1, 4.3, 3.58, 0.66, 0.06, STEEL); cap(6.1, 4.3, 3.7, 0.34, 0.2, 0x2f3335); cap(6.1, 4.3, 3.83, 0.6, 0.05, STEEL);
  cap(12.7, 4.3, 2.05, 0.56, 1.3, 0x8d877b); cap(12.7, 4.3, 2.73, 0.74, 0.08, 0xa39d90); cap(12.7, 4.3, 2.86, 0.4, 0.18, 0x3c3a36); cap(12.7, 4.3, 2.98, 0.72, 0.06, 0xa39d90);

  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", at(...points[k - 1]), at(...points[k]), 0.045, STEEL, true); };
  pipe([ROOF.w - 0.05, 0.15, roof(ROOF.w) - 0.12], [ROOF.w + 0.15, 0.12, roof(ROOF.w) - 0.35], [W - 0.08, 0.08, roof(ROOF.w) - 0.75], [W - 0.08, 0.08, FLOOR]);
  pipe([ROOF.e + 0.05, 7.7, roof(ROOF.e) - 0.12], [ROOF.e - 0.1, 7.7, roof(ROOF.e) - 0.35], [E + 0.08, 7.8, roof(ROOF.e) - 0.7], [E + 0.08, 7.8, foot(E + 0.1, 7.8)]);
}

export function addVerandaHouse() {
  southFront();
  northFront();
  yardFront();
  eastSide();
  terraces();
  veranda();
  roofs();
}
