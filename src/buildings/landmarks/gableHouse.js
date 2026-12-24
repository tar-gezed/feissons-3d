// House 18, the broad gable between the lane and the upper road (plan and sources in world/laneHouses.js): grey roughcast
// and weathered boards on the road, large panes over the garden. The lane side, under the deep eave, is in gableLane.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { gableAt as plan, ROAD } from "../../world/laneHouses.js";
import { roofing } from "../houseKit.js";
import { battens, planSides } from "../planSides.js";
import { beam, box } from "../primitives.js";
import { roofStack, roofWindow, satelliteDish } from "../roofFittings.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { glazing } from "./rowHouse.js";

export const { south, north, east, west } = planSides(plan, { across: [-10, 10], along: [-12, 10] });
export const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const local = (x, z) => [0.9504 * (x + 91.29) - 0.311 * (z + 36), 0.311 * (x + 91.29) + 0.9504 * (z + 36)];

export const GREY = 0xa39f93, BOARDS = 0x9a6248, FADED = 0x857060, RASPBERRY = 0x7a2a40;
/** Walls: north, garden, lane, south, west end of the wing that shelters the little court. */
export const N = -9.35, E = 5.95, W = -4.45, S = 6.45, WING = -6.05;
export const slope = (u, v = 0) => 77.37 - 0.011 * v - (u < 0 ? -0.473 * u : 0.44 * u);
const EAVE = [-6.7, 6.9], ENDS = [-10.25, -5.7, 6.0];

/** Leaf of painted boards on two battens, closed in its opening over a stone sill. */
export function painted(f, a, b, foot, top, leaves = 1, shade = RASPBERRY) {
  const wide = (b - a) / leaves;
  for (let i = 0; i < leaves; i++) {
    const n = Math.max(3, Math.round(wide / 0.14)), left = a + wide * i;
    for (let k = 0; k < n; k++) f.put("paint", left + (wide * (k + 0.5)) / n, (foot + top) / 2, 0.02, wide / n - 0.008, top - foot, 0.04, color(shade).multiplyScalar(0.93 + 0.14 * noise(k * 4.7 + a)));
    for (const y of [mix(foot, top, 0.18), mix(foot, top, 0.82)]) f.put("paint", left + wide / 2, y, 0.05, wide - 0.05, 0.085, 0.022, shade);
  }
  f.put("aged", (a + b) / 2, foot - 0.045, 0.06, b - a + 0.16, 0.085, 0.16, 0xc3bfb2);
}

function roadSide() {
  const f = north(N), foot = (out) => (u) => ground(...plan(u, N - out)) - 0.25, HEAD = 74.12, JOINT = -3.2, roof = (u) => slope(u, N) - 0.06;
  f.panel("roughcast", JOINT, E, foot(0.3), HEAD, GREY);
  painted(f, 0.67, 1.3, 70.42, 71.25);
  // Boards of the gable, silvered at their foot; two panes cut along the slope.
  const panes = [[0.35, 1.38], [-1.03, -0.02]].map(([a, b]) => ({ a, b, y0: 75.42, y1: 76.2, depth: 0.1, reveal: 0x8a5a42, arch: [[a, slope(a) - 1.0], [b, slope(b) - 1.0]] }));
  f.panel("timber", JOINT, E, HEAD, roof, BOARDS, panes, [0]);
  for (const { a, b, arch } of panes) {
    f.put("paint", (a + b) / 2, 75.8, -0.1, b - a, 0.85, 0.01, 0x2a2622);
    glazing(f, a, b, 75.42, Math.min(arch[0][1], arch[1][1]), { wood: 0x8a5a42, bar: 0.06, depth: 0.08, pane: 0x5a7290 });
  }
  const holes = panes.map(({ a, b }) => [f.map(Math.min(a, b)) - 0.04, f.map(Math.max(a, b)) + 0.04, 75.38, 76.3]);
  weatheredBoards(f.e, f.map(JOINT), f.map(E), () => HEAD - 0.04, (u) => roof(u - 10), [0x7d6a5a, 0xa8664a], { seed: 18, width: 0.17, depth: 0.012, holes, dry: 0.45 });
  // West end: an older wall one step forward, the boards of the wing standing on it.
  const g = north(N - 0.1), LOW = 71.68;
  g.panel("roughcast", WING, JOINT, foot(0.4), LOW, 0x97948a);
  west(JOINT).panel("roughcast", N - 0.1, N, 69.5, LOW, 0x97948a);
  east(JOINT).panel("roughcast", N - 0.1, N, 69.5, LOW, 0x97948a);
  f.panel("timber", WING, JOINT, LOW, roof, BOARDS);
  weatheredBoards(f.e, f.map(WING), f.map(JOINT), () => LOW + 0.02, (u) => roof(u - 10), [0x77706a, 0x9c6249], { seed: 40, width: 0.17, depth: 0.012, dry: 0.3 });
  g.put("aged", (WING + JOINT) / 2, LOW + 0.01, -0.04, JOINT - WING, 0.04, 0.14, 0x9d9a8f);
  // Meter cabinet, rain pipes at the joint and at both corners.
  f.put("paint", -2.83, 71.42, 0.12, 0.56, 0.56, 0.24, 0xc4c3bb);
  f.put("paint", -2.68, 71.52, 0.243, 0.12, 0.16, 0.006, 0xa79f7e);
  const zinc = 0x858a8c;
  beam("paint", f.point(-3.12, HEAD + 0.02, 0.06), f.point(-3.12, 71.72, 0.06), 0.04, zinc, true);
}

function gardenSide() {
  const f = east(E), roof = (v) => slope(E, v) - 0.06, SPLIT = -5.35, SILL = 70.9, foot = (v) => ground(...plan(E + 0.3, v)) - 0.25;
  f.panel("roughcast", N, SPLIT, foot, roof, GREY);
  for (const [a, b, leaves] of [[-8.55, -7.8, 2], [-6.97, -6.42, 1]]) { painted(f, a, b, 73.2, 74.08, leaves); painted(f, a, b, 70.82, 71.8, leaves); }
  // Two plate-glass bays between the boards, a pale jamb on the south side of each.
  const bays = [[-4.2, -1.15, 73.5], [0.15, 2.7, 73.42]].map(([a, b, y1]) => ({ a, b, y0: SILL + 0.35, y1, depth: 0.22, reveal: 0xb0a48f }));
  f.panel("roughcast", SPLIT, S, foot, SILL, GREY);
  f.panel("timber", SPLIT, S, SILL, roof, BOARDS, bays);
  battens(f, SPLIT, S, SILL - 0.03, roof, BOARDS, 0.21, bays);
  for (const { a, b, y0, y1 } of bays) {
    f.put("glass", (a + b) / 2 - 0.2, (y0 + y1) / 2, -0.19, b - a - 0.4, y1 - y0, 0.014, 0x7f97a5);
    f.put("aged", b - 0.2, (y0 + y1) / 2, -0.17, 0.4, y1 - y0, 0.06, 0xb0a48f);
    f.put("timber", (a + b) / 2, y1 + 0.05, 0.03, b - a + 0.16, 0.1, 0.07, 0xb8794f);
    for (const v of [a - 0.05, b + 0.05]) f.put("timber", v, (y0 + y1) / 2, 0.025, 0.1, y1 - y0, 0.055, 0xa8684a);
    f.put("timber", (a + b) / 2, y0 - 0.04, 0.04, b - a + 0.2, 0.07, 0.12, 0xa8684a);
  }
}

function southGable() {
  const f = south(S);
  f.panel("timber", W, E, 72.4, (u) => slope(u, S) - 0.06, BOARDS, [], [0]);
}

function carpentry() {
  const tone = (k) => color(0x7a4f3c).multiplyScalar(0.86 + 0.28 * noise(k * 4.3)), high = 0.24, v0 = ENDS[0] + 0.06;
  for (const [k, u] of [-5.9, -4.35, -2.2, 0, 2.2, 4.2, 5.9].entries()) {
    const y = slope(u, N) - 0.125 - high / 2 - 0.05;
    beam("timber", at(u, N, y), at(u, v0, y + 0.01), 0.18, tone(k), false, high);
  }
  // Rafters under both eaves: short to the garden, long over the lane.
  for (let k = 0; k <= 21; k++) {
    const v = mix(ENDS[0] + 0.12, ENDS[2] - 0.15, k / 21), drop = 0.18;
    if (v < N - 0.05) continue;
    beam("timber", at(E, v, slope(E, v) - drop), at(EAVE[1] - 0.06, v, slope(EAVE[1] - 0.06, v) - drop), 0.09, tone(k), false, 0.12);
    beam("timber", at(W, v, slope(W, v) - drop), at(EAVE[0] + 0.06, v, slope(EAVE[0] + 0.06, v) - drop), 0.1, color(0xa06a48).multiplyScalar(0.85 + 0.3 * noise(k * 2.9)), false, 0.13);
  }
}

function roof() {
  const uv = ([x, , z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.27]; }, on = (x, z) => slope(...local(x, z)), pieces = [];
  // Pale sheet over the road end, dark one below; its south edge follows the roof of 49.
  const [n, m, s] = ENDS, ring = (...points) => points.map((p) => plan(...p));
  for (const [v0, v1, shade] of [[n, m, 0xb3c1c9], [m, s, 0x858d93]]) for (const [a, b] of [[EAVE[0], 0], [0, EAVE[1]]]) pieces.push([ring([a, v0], [b, v0], [b, v1], [a, v1]), on, "slate", shade]);
  roofing(pieces, uv, { fascia: 0x6d5546, timber: 0x7a4f3c, overhang: false });
  const cap = (v0, v1, shade) => { for (const s2 of [-1, 1]) beam("paint", at(s2 * 0.09, v0, slope(0, v0) - 0.01), at(s2 * 0.09, v1, slope(0, v1) - 0.01), 0.19, shade, false, 0.03); };
  cap(n, m, 0xaab7bd);
  cap(m, s, 0x5f686e);
  for (const [a, b] of [[EAVE[0], 0], [0, EAVE[1]]]) beam("paint", at(a, n - 0.012, slope(a, n) - 0.04), at(b, n - 0.012, slope(b, n) - 0.04), 0.03, 0x9aa5aa, false, 0.18);
  const zinc = 0x858a8c;
  for (const [u, wall] of [[EAVE[0] - 0.06, WING - 0.08], [EAVE[1] + 0.06, E + 0.08]]) {
    const y = slope(u, n) - 0.06, end = slope(u, s) - 0.06, corner = N + 0.12, foot = u < 0 ? ground(...plan(WING - 0.1, corner)) : ROAD;
    beam("paint", at(u, n + 0.03, y), at(u, s - 0.03, end), 0.068, zinc, true);
    beam("paint", at(u, corner - 0.4, y - 0.05), at(wall, corner, y - 0.42), 0.045, zinc, true);
    beam("paint", at(wall, corner, y - 0.42), at(wall, corner, foot - 0.05), 0.045, zinc, true);
  }
  const height = (u, v) => slope(u, v), place = (x, z, down, along) => roofWindow(plan, ...local(x, z), height, down, along);
  place(-96.0, -39.3, 1.15, 1.0);
  for (const [x, z] of [[-95.1, -36.8], [-94.1, -34.0], [-93.3, -31.5]]) place(x, z, 0.95, 0.85);
  place(-90.5, -40.9, 1.15, 1.0);
  place(-88.0, -33.2, 1.15, 1.0);
  const yaw = 0.316, base = (x, z) => slope(...local(x, z)) - 0.4;
  // Old stack of rubble with its slab, the dish and the aerial on it; two small ones.
  const [sx, sz] = [-93.0, -42.8], b = base(sx, sz);
  box("stone", sx, (b + 77.85) / 2, sz, 0.75, 77.85 - b, 0.95, yaw, 0xb5aa9c);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [u, v] = local(sx, sz); box("aged", ...at(u + i * 0.28, v + j * 0.37, 77.97), 0.16, 0.24, 0.16, yaw, 0x9a9184); }
  box("rock", sx, 78.13, sz, 0.95, 0.08, 1.15, yaw, 0x8f8b84);
  const [du, dv] = local(sx, sz), d = south(dv + 0.5);
  satelliteDish(d.e, d.map(du), 77.5, 0.25, 0.3, [d.map(du), 77.3, 0]);
  roofStack([-88.7, -42.6], base(-88.7, -42.6), 76.55, 0.4, yaw, 0xb8b2a4);
  roofStack([-86.0, -33.6], base(-86, -33.6), 76.5, 0.42, yaw, 0xcfcdc5);
}

export function addGableHouse() {
  roadSide();
  gardenSide();
  southGable();
  carpentry();
  roof();
}
