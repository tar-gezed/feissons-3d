// House 42: see world/terraceFarm.js for the sources and the plan. Cart shed under a long lean-to towards the road, cream render and
// red-brown boards over the terrace, with a balcony of carved boards along the whole front.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { RAMP_WALL, TERRACE_WALL, terraceFarmAt as plan, YARD_WALL } from "../../world/terraceFarm.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import { openShutters, sheet } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { archedPane, pierceWall } from "../openings.js";
import { beam, facadePanel, fixtureBox, paneWindow, polygonSurface, segment, setDoor } from "../primitives.js";
import { roofStack, snowStops, solarPanels } from "../roofFittings.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { guard } from "./villardCorner.js";

const { side, wall } = houseKit(plan);
const local = (x, z) => { const dx = x + 71.7, dz = z - 283.5; return [-0.92253 * dx + 0.38596 * dz, -0.38596 * dx - 0.92253 * dz]; };
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };

const AXIS = 4.12, RIDGE = -9.33, SLOPE = 0.41, EAVES = [-2.65, 11.2], VERGE = [-1.45, 8.8];
const slope = (u) => RIDGE - SLOPE * Math.abs(u - AXIS), under = (u) => slope(u) - 0.09;
/** Lean-to: its eave runs along the road, a little askew to the house. */
const EAVE = -13.2, eaveAt = (u) => 13.25 + 0.157 * u, lean = (u, v) => EAVE + ((eaveAt(u) - v) / 1.0123) * 0.288, SIDES = [-2.9, 9.85];
/** Outer faces: east, west, valley front, wall between the house and the shed; the two corners on the road. */
const E = -1.6, W = 9.35, F = -0.4, B = 8.25, EAST_END = [-1.3, 12.13], WEST_END = [9.24, 14.16];
const BALCONY = { floor: -16.88, from: -1.52, to: 9.28, edge: -1.72 };

const RENDER = 0xe1d6bf, STONE = 0xa59a87, CEMENT = 0xb3aa9b, BOARDS = color(0xffb080).multiplyScalar(1.45), OLD_BOARDS = 0x7d5b48, GREY_BOARDS = 0xb39c86, SHUTTER = 0xc87a56, FRAME = 0x9a6440, BEAM = 0x8a6248, LOGS = 0xaea399;
const front = (u) => u - E, along = (v) => v - F;

/** Window or French window with its two leaves folded back on the wall. */
function shuttered(e, a, b, foot, top, { sill = RENDER, pane = 0x515c62 } = {}) {
  paneWindow(e, (a + b) / 2, (foot + top) / 2, b - a, top - foot, { columns: 2, frame: FRAME, pane, sill });
  openShutters(e, a, b, foot, top, SHUTTER);
}

function valleyFront() {
  const e = wall([E, F], [W, F], 1, under, [[99, [[-12.24, "plaster", RENDER], [99, "timber", BOARDS]]]], { ridge: AXIS });
  for (const [a, b] of [[0.5, 1.72], [4.25, 5.47]]) {
    shuttered(e, front(a), front(b), -13.43, -12.26);
    shuttered(e, front(a), front(b), BALCONY.floor + 0.03, -14.69, { sill: null });
  }
  // Loft: a tall window behind its glazed guard between two round rails.
  const mid = front(AXIS), log = color(0x9c6548);
  paneWindow(e, mid, -10.68, 1.18, 1.42, { columns: 2, frame: FRAME, pane: 0x4b565c });
  for (const y of [-10.5, -11.42]) beam("timber", e.at(mid - 0.76, y, 0.2), e.at(mid + 0.76, y, 0.2), 0.045, log, true);
  for (const s of [-1, 1]) {
    beam("timber", e.at(mid + s * 0.66, -11.46, 0.2), e.at(mid + s * 0.66, -10.46, 0.2), 0.05, log);
    for (const y of [-10.5, -11.42]) beam("timber", e.at(mid + s * 0.7, y, 0), e.at(mid + s * 0.7, y, 0.2), 0.05, log);
  }
  fixtureBox(e, "glass", mid, -10.96, 0.2, 1.26, 0.82, 0.012, 0x7f8f94);
  // Lantern under its scroll, between the two upper windows.
  const u = front(3), iron = 0x3a3732, scroll = Array.from({ length: 9 }, (_, k) => { const t = (k / 8) * Math.PI * 1.25; return [0.17 - 0.17 * Math.cos(t), -13.86 + 0.17 * Math.sin(t)]; });
  for (let k = 1; k < scroll.length; k++) beam("iron", e.at(u, scroll[k - 1][1], scroll[k - 1][0]), e.at(u, scroll[k][1], scroll[k][0]), 0.02, iron);
  beam("iron", e.at(u, -14.22, 0.015), e.at(u, -13.82, 0.015), 0.03, iron);
  beam("iron", e.at(u, -13.72, 0.17), e.at(u, -13.98, 0.17), 0.015, iron);
  fixtureBox(e, "iron", u, -13.98, 0.17, 0.2, 0.04, 0.2, iron);
  fixtureBox(e, "glass", u, -14.1, 0.17, 0.14, 0.2, 0.14, 0xb9b39a);
  fixtureBox(e, "iron", u, -14.22, 0.17, 0.12, 0.03, 0.12, iron);
  // Cellar door under the balcony, firewood on both sides of it.
  const level = (s) => { const [x, , z] = e.at(s, 0, 0.5); return ground(x, z); };
  setDoor(e, front(4.9), level(front(4.9)) + 0.03, 0.9, 1.95, color(0x8b6a52));
  logPile(e, front(-0.9), front(2.4), level, (s) => -17.75 - 0.35 * Math.abs(Math.sin(s * 1.7)), 0.5, 4201, LOGS, 0.45);
  logPile(e, front(6.3), front(8.6), level, (s) => -18.2 - 0.2 * Math.abs(Math.sin(s * 2.3)), 0.5, 4202, LOGS, 0.45);
}

function balcony() {
  const { batches } = getBuildingContext(), { floor, from, to, edge } = BALCONY, ring = [[from, edge], [to, edge], [to, F], [from, F]], concrete = 0xcfc8b8;
  castSlab(at, ring, () => floor, floor - 0.16, concrete);
  polygonSurface(ring.map(([u, v]) => plan(u, v)), batches.plaster, color(concrete), () => floor - 0.16, true);
  // Tapered brackets, cast with the slab.
  for (const u of [-0.95, 1.4, 3.7, 6, 8.35]) {
    const e = side([u, F], [u, edge + 0.1], 1), low = [[0, floor - 0.62], [e.len, floor - 0.3]];
    for (const [s, turned] of [[0.09, false], [-0.09, true]]) {
      const q = [e.at(0, low[0][1], s), e.at(e.len, low[1][1], s), e.at(e.len, floor - 0.15, s), e.at(0, floor - 0.15, s)];
      const direct = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
      batches.plaster.quad(...(direct === turned ? q : q.reverse()), color(concrete));
    }
    const under = [e.at(0, low[0][1], -0.09), e.at(e.len, low[1][1], -0.09), e.at(e.len, low[1][1], 0.09), e.at(0, low[0][1], 0.09)];
    sheet(batches, "plaster", ...under, concrete, "bottom");
    const [p, q] = [e.at(e.len, 0, -0.09), e.at(e.len, 0, 0.09)], end = segment([p[0], p[2]], [q[0], q[2]], 1), out = end.normal[0] * e.along[0] + end.normal[1] * e.along[1] > 0 ? end : segment([p[0], p[2]], [q[0], q[2]], -1);
    facadePanel(out, "plaster", 0, out.len, low[1][1], low[1][1], floor - 0.15, floor - 0.15, color(concrete));
  }
  const bays = 6, line = [[from + 0.05, F], ...Array.from({ length: bays + 1 }, (_, k) => [from + 0.05 + ((to - from - 0.1) * k) / bays, edge + 0.05]), [to - 0.05, F]];
  guard(line.map(([u, v]) => at(u, v, floor)), SHUTTER, { carved: true, spacing: 0.176, height: 0.96 });
}

function eastSide() {
  const plain = [[99, "plaster", RENDER]], planks = [[-14.2, "plaster", RENDER], [99, "timber", OLD_BOARDS]], corner = [E + 0.207, B];
  const e = wall([E, F], corner, -1, under, [[4.25, [[-12.4, "plaster", RENDER], [99, "timber", OLD_BOARDS]]], [5.05, []], [8.3, planks], [99, plain]]);
  // The boards stop on a slanting line.
  const foot = (s) => { const [x, , z] = e.at(s, 0, 0.15); return ground(x, z) - 0.25; }, top = (s) => under(E + 0.0239 * s) - 0.05;
  facadePanel(e, "plaster", 4.25, 5.05, foot(4.25), foot(5.05), -12.4, -14.2, color(RENDER));
  facadePanel(e, "timber", 4.25, 5.05, -12.4, -14.2, top(4.25), top(5.05), color(OLD_BOARDS));
  paneWindow(e, 6.4, -12.82, 1.12, 0.76, { columns: 2, frame: FRAME, pane: 0x4a5358, sill: RENDER });
  // Rubble of the shed, patched with cement at the corner; open under the roof there.
  const shed = wall(corner, EAST_END, -1, (u, v) => lean(u, v) - 0.1, [[2.75, [[99, "stone", STONE]]], [99, [[-13.35, "plaster", CEMENT]]]]), level = (s) => { const [x, , z] = shed.at(s, 0, 0.4); return ground(x, z); };
  beam("timber", shed.at(2.6, lean(E, 10.9) - 0.28, -0.2), shed.at(shed.len, lean(-1.3, 12.13) - 0.22, -0.2), 0.16, BEAM);
  logPile(shed, 1.1, shed.len - 0.1, level, (s) => -14.35 - 0.3 * Math.max(0, 2 - s), 0.45, 4203, LOGS, 0.4);
}

function westSide() {
  const e = side([W, F], [W, B], 1), level = (s) => { const [x, , z] = e.at(s, 0, 0.15); return ground(x, z) - 0.25; };
  const holes = [[2.35, 3.45], [5.65, 6.75]].map(([a, b]) => ({ u0: along(a), u1: along(b), y0: -13.4, y1: -12.35, arch: "flat", rise: 0.17, depth: 0.2, reveal: color(RENDER) }));
  pierceWall(e, "plaster", { low: level, high: under(W) - 0.05, openings: holes, shade: color(RENDER) });
  for (const hole of holes) {
    archedPane(e, hole, color(FRAME), color(0x474f53));
    fixtureBox(e, "plaster", (hole.u0 + hole.u1) / 2, hole.y0 - 0.03, 0.05, 1.3, 0.07, 0.16, 0xd9d0bd);
    // Leaves cut to the arch, folded back: their high side is the outer one.
    const wide = (hole.u1 - hole.u0) / 2;
    for (const s of [-1, 1]) {
      const hinge = s < 0 ? hole.u0 : hole.u1;
      for (let k = 0; k < 4; k++) { const d = (k + 0.5) / 4, h = 1.05 - 0.17 * (1 - d) ** 2; fixtureBox(e, "timber", hinge + s * (0.02 + d * wide), hole.y0 + h / 2, 0.045, wide / 4 - 0.008, h, 0.035, color(SHUTTER).multiplyScalar(0.9 + 0.07 * k)); }
      for (const h of [0.2, 0.74]) fixtureBox(e, "timber", hinge + s * (0.02 + wide / 2), hole.y0 + h, 0.075, wide - 0.04, 0.08, 0.025, SHUTTER);
    }
  }
  // Tiled canopy over the firewood along the passage.
  const [a, b] = [along(0.3), along(7.5)], { batches } = getBuildingContext(), p = (s, d) => e.at(s, -14.52 - d * 0.52, d);
  sheet(batches, "tiles", p(a, 0.02), p(b, 0.02), p(b, 0.95), p(a, 0.95), 0xa8927e, "double");
  beam("timber", e.at(a + 0.05, -15.07, 0.86), e.at(b - 0.05, -15.07, 0.86), 0.09, BEAM);
  for (let k = 0; k <= 4; k++) {
    const s = a + 0.12 + ((b - a - 0.24) * k) / 4;
    beam("timber", e.at(s, -14.6, 0.02), e.at(s, -15.03, 0.9), 0.08, BEAM);
    beam("timber", e.at(s, -15.6, 0.03), e.at(s, -15.1, 0.72), 0.08, BEAM);
  }
  const floor = (s) => { const [x, , z] = e.at(s, 0, 0.4); return ground(x, z); };
  logPile(e, along(0.6), along(5.2), floor, () => -16.35, 0.55, 4204, LOGS, 0.5);
  wall([W, B], WEST_END, 1, (u, v) => lean(u, v) - 0.1, [[99, [[99, "stone", STONE]]]]);
}

function cartShed() {
  // Gable of the house over the lean-to, and the wall under it at the back of the shed.
  wall([E + 0.207, B], [W, B], -1, under, [[99, [[-11.4, "stone", 0x8d8577], [99, "timber", GREY_BOARDS]]]], { ridge: AXIS });
  const road = side(EAST_END, WEST_END, -1), floor = (s, d) => { const [x, , z] = road.at(s, 0, d); return ground(x, z); }, roofAt = (s, d) => { const [x, , z] = road.at(s, 0, d); return lean(...local(x, z)); };
  // Inner faces of the two side walls, 45 cm thick.
  const inside = (a, b, orient) => { const e = side(a, b, orient), top = (s) => { const [x, , z] = e.at(s, 0, 0); return lean(...local(x, z)) - 0.12; }, low = (s) => { const [x, , z] = e.at(s, 0, 0.1); return ground(x, z) - 0.2; }; facadePanel(e, "stone", 0, e.len, low(0), low(e.len), top(0), top(e.len), color(0x978c7b)); };
  inside([E + 0.66, B], [EAST_END[0] + 0.46, EAST_END[1] + 0.02], 1);
  inside([W - 0.46, B], [WEST_END[0] - 0.46, WEST_END[1] - 0.02], -1);
  // Pillars of rubble at both ends, two concrete posts with a gap at the end of the block wall between the bays.
  const lintel = -13.24, pillar = (mat, s, w, d, depth, shade, top = lintel) => { const low = floor(s, -d) - 0.3; fixtureBox(road, mat, s, (low + top) / 2, -d, w, top - low, depth, shade); };
  pillar("stone", 0.66, 1.32, 0.26, 0.5, STONE, -13.1);
  pillar("stone", road.len - 0.375, 0.75, 0.26, 0.5, STONE, -13.1);
  for (const s of [5.92, 6.47]) pillar("plaster", s, 0.28, 0.17, 0.28, 0xa9a297);
  const long = 4.3, low = Math.min(floor(5.5, -0.4), floor(5.5, -long)) - 0.3, tops = [roofAt(5.5, -0.35) - 0.14, roofAt(5.5, -long) - 0.14];
  for (const [s, orient] of [[5.4, 1], [5.6, -1]]) {
    const [p, q] = [road.at(s, 0, -0.35), road.at(s, 0, -long)], face = segment([p[0], p[2]], [q[0], q[2]], orient);
    const outward = (face.normal[0] * road.along[0] + face.normal[1] * road.along[1]) * (s < 5.5 ? -1 : 1) > 0 ? face : segment([p[0], p[2]], [q[0], q[2]], -orient);
    facadePanel(outward, "block", 0, outward.len, low, low, ...tops, color(0x9a8f86));
  }
  facadePanel(road, "block", 5.4, 5.6, low, low, tops[0], tops[0], color(0x9a8f86), -0.35);
  // Beam on the pillars and the posts, purlins of the lean-to.
  beam("timber", road.at(0.9, lintel + 0.1, -0.17), road.at(road.len - 0.4, lintel + 0.1, -0.17), 0.2, BEAM);
  for (const d of [-1.7, -3.2]) beam("timber", road.at(0.3, roofAt(0.3, d) - 0.24, d), road.at(road.len - 0.3, roofAt(road.len - 0.3, d) - 0.24, d), 0.18, BEAM);
}

function roof() {
  const metal = 0xaec3c9, trim = { fascia: 0x9aabb3, timber: 0x8c6650 }, ring = (...points) => points.map(([u, v]) => plan(u, v)), [e, w] = EAVES, [n, s] = VERGE;
  roofing([
    [ring([e, n], [AXIS, n], [AXIS, s], [e, s]), (x, z) => slope(local(x, z)[0]), "slate", metal],
    [ring([AXIS, n], [w, n], [w, s], [AXIS, s]), (x, z) => slope(local(x, z)[0]), "slate", metal],
  ], ([x, y, z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.25 + y * 0.14]; }, trim);
  const [l, r] = SIDES, join = [E, s + 0.02], turn = [W, s + 0.02];
  roofing([
    [ring([l, s + 0.02], join, [E, eaveAt(E)], [l, eaveAt(l)]), (x, z) => lean(...local(x, z)), "slate", 0x9fb4bb],
    [ring(join, [E, B], [W, B], turn, [W, eaveAt(W)], [E, eaveAt(E)]), (x, z) => lean(...local(x, z)), "slate", 0x9fb4bb],
    [ring(turn, [r, s + 0.02], [r, eaveAt(r)], [W, eaveAt(W)]), (x, z) => lean(...local(x, z)), "slate", 0x9fb4bb],
  ], ([x, y, z]) => { const [u, v] = local(x, z); return [u * 0.28, v * 0.25 + y * 0.14]; }, trim);
  // Snow stops in staggered rows on the three slopes.
  const crossing = (a, line, y) => at(line, a, y);
  snowStops(crossing, slope, AXIS, [n + 0.3, s - 0.3], [-2, -1.1, -0.2, 0.7, 1.6, 2.5, 3.4]);
  snowStops(crossing, slope, AXIS, [n + 0.3, s - 0.3], [8.1, 9, 9.9, 10.6]);
  snowStops((a, line, y) => at(a, eaveAt(a) - line, y), (line) => EAVE + (line / 1.0123) * 0.288, 9, [l + 0.3, r - 0.4], [3.4, 2.5, 1.6, 0.8]);
  // Round purlins under the overhang of the front.
  for (const u of [-1.1, 0.5, 2.3, AXIS, 5.94, 7.74, 9.2]) beam("timber", at(u, F, slope(u) - 0.29), at(u, n + 0.16, slope(u) - 0.29), 0.125, color(BEAM).multiplyScalar(1.05), true);
  // Black panels laid from the ridge down the west slope.
  const lie = 1 / Math.hypot(1, SLOPE);
  solarPanels((a, b, lift) => at(4.55 + b * lie, 4.1 - a, slope(4.55 + b * lie) + lift), 5, 2, [0.985, 1.62], { cell: 0x14181f, frame: 0x23272d });
  roofStack([-75.94, 277.22], slope(local(-75.94, 277.22)[0] - 0.4) - 0.1, -8.72, 0.72, -0.396, 0xb8ad9b);
  roofStack([-81.5, 282.6], slope(local(-81.5, 282.6)[0] + 0.3) - 0.1, -8.95, 0.5, -0.396, 0xb8ad9b);
  // Rain pipes: both corners of the balcony front, both ends of the shed.
  const tube = 0x9aa29f, pipe = (u, v, top, [gu, gv]) => {
    const [x, z] = plan(u, v);
    beam("paint", at(gu, gv, top + 0.42), [x, top, z], 0.04, tube, true);
    beam("paint", [x, top, z], [x, ground(x, z) - 0.05, z], 0.04, tube, true);
  };
  pipe(E + 0.12, F - 0.08, slope(e) - 0.62, [e - 0.02, F - 0.08]);
  pipe(W + 0.08, F + 0.12, slope(w) - 0.62, [w + 0.02, F + 0.12]);
  pipe(EAST_END[0] - 0.09, EAST_END[1] - 0.25, EAVE - 0.6, [EAST_END[0] - 0.4, eaveAt(EAST_END[0] - 0.4) + 0.04]);
}

function surroundings() {
  const top = (line, over) => (x, z) => wallTop(line, x, z) + over;
  rubbleWall(RAMP_WALL.map(([x, z]) => [x, z]), { topAt: top(RAMP_WALL, 0.06), width: 0.4, shade: 0xb9b0a0, seed: 4210, flat: 0xa9a294 });
  rubbleWall(TERRACE_WALL.map(([x, z]) => [x, z]), { topAt: top(TERRACE_WALL, 0.05), width: 0.42, shade: 0xc6bca9, seed: 4211, flat: 0xb2ab9c });
  renderedWall(YARD_WALL.map(([x, z]) => [x, z]), { width: 0.22, topAt: top(YARD_WALL, 0), shade: 0xc9bda6, material: "plaster" });
  // Split firewood under tin sheets, along the wall over the ramp.
  const e = segment([-65.07, 273.79], [-69.47, 280.49], 1), out = e.normal[0] > 0 ? e : segment([-65.07, 273.79], [-69.47, 280.49], -1), level = (s) => { const [x, , z] = out.at(s, 0, -0.5); return ground(x, z); };
  const back = segment(out.b, out.a, 1).normal[0] < 0 ? segment(out.b, out.a, 1) : segment(out.b, out.a, -1);
  logPile(out, 0, out.len, level, (s) => level(s) + 0.92, 0, 4212, LOGS, 0.42);
  logPile(back, 0, back.len, (s) => level(back.len - s), (s) => level(back.len - s) + 0.95, 0.85, 4213, LOGS, 0.42);
  const { batches } = getBuildingContext(), cover = (s, d, h) => out.at(s, level(s) + h, d);
  for (let k = 0; k < 4; k++) { const a = (out.len * k) / 4 - 0.06, b = (out.len * (k + 1)) / 4 + 0.06; sheet(batches, "streakedZinc", cover(a, -1, 1.18 + 0.012 * k), cover(b, -1, 1.18 + 0.012 * k), cover(b, 0.18, 0.98 + 0.012 * k), cover(a, 0.18, 0.98 + 0.012 * k), 0xa8aaa6, "double"); }
}

export function addTerraceFarm() {
  valleyFront();
  balcony();
  eastSide();
  westSide();
  cartShed();
  roof();
  surroundings();
}
