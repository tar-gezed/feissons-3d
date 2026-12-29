// House 159 at Le Villard, from the panoramas okPx8e, eUdkw1, OqPqJJ, SZXQwm, dCr77Y, RhUU0z and -q5yMr (October 2024),
// matched together to about 0.3 degrees: a plain two-slope house in bare concrete and boards, its open corner room,
// two balconies of carved boards, and the garage whose flat roof is the terrace of the first floor.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARDEN_WALL } from "../../world/terraceHouseYard.js";
import { letterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, glazedShutters, openShutters } from "../facades/helpers.js";
import { beam, box, facadePanel, fixtureBox, object, openGlazing, polygonSurface, segment, setDoor, shapedBaluster, windowFrame } from "../primitives.js";
import { rubbleWall } from "../stonework.js";

/** Local frame: s runs down the ridge from the north-east gable, t towards the north-west side. */
const at = (s, t) => [-107.35 - 0.53 * s - 0.848 * t, 239.8 + 0.848 * s - 0.53 * t];
const TERRACE = -10.27, FLOOR = -10.15, UPPER = -7.6, BOARDS = -7.8, HEAD = -7.92, BARE = -6.4, SLAB = 0.2;
const EAST = -5.15, WEST = 4.9, NORTH = 0.5, SOUTH = 10.15, ROOM_S = 8.83, ROOM_T = -1.87;
// Boards browned by the sun, redder under the deep eaves of the north gable; concrete never rendered, almost white.
const CONCRETE = 0xe2ded2, BOARD = color(0x80603c).multiplyScalar(1.75), REDDER = color(0x7c4a30).multiplyScalar(1.85), STONE = 0x9f9c95, CARVED = color(0xa2917c).multiplyScalar(1.4), SHUTTER = color(0xd28f4e).multiplyScalar(1.4), LINTEL = color(0x7d6047).multiplyScalar(1.4);
const RIDGE = -2.18, EAVE = -5.1;

const corners = [[NORTH, EAST], [5.82, EAST], [ROOM_S, EAST], [SOUTH, EAST], [SOUTH, -3.43], [SOUTH, ROOM_T], [SOUTH, -0.15], [SOUTH, 2.82], [SOUTH, WEST], [5.8, WEST], [NORTH, WEST], [NORTH, -0.15]];
const point = (s, t, y) => [...at(s, t), y];
/** Outline and roof for wallInsets.js: the survey had a twelve-cornered outline that no picture shows. */
export const TERRACE_HOUSE = {
  ring: corners.map(([s, t]) => at(s, t)),
  runs: [[4, "zinc", 0x78848b]],
  rafters: false,
  mesh: [
    point(-0.45, -0.15, RIDGE), point(-0.45, -6.4, EAVE), point(11.45, -6.4, EAVE), point(-0.45, -0.15, RIDGE), point(11.45, -6.4, EAVE), point(11.45, -0.15, RIDGE),
    point(-0.45, -0.15, RIDGE), point(11.45, -0.15, RIDGE), point(11.45, 6.3, EAVE), point(-0.45, -0.15, RIDGE), point(11.45, 6.3, EAVE), point(-0.45, 6.3, EAVE),
  ],
};

/** Walls drawn by builder.js, edge by edge (see wallRenders.js). */
export function terraceHouseWalls(e, i) {
  const boards = [99, "timber", i > 8 ? REDDER : BOARD], base = [FLOOR - SLAB, "stone", STONE], bare = (y) => [y, "plaster", CONCRETE], whole = (...bands) => [{ to: e.len, bands }];
  if (i === 0) return [{ to: 4.75, bands: [[TERRACE - 0.05, null], bare(BOARDS), boards] }, { to: e.len, bands: [base, bare(BOARDS), boards] }];
  if (i === 1) return whole(base, bare(BARE), boards);
  if (i === 2) return [{ to: e.len - 0.26, bands: [base, bare(FLOOR), [HEAD, null], bare(BARE), boards] }, { to: e.len, bands: [base, bare(BARE), boards] }];
  if (i === 3) return [{ to: 0.55, bands: [base, bare(BARE), boards] }, { to: e.len, bands: [base, bare(FLOOR), [HEAD, null], bare(BARE), boards] }];
  if (i === 4) return whole(base, bare(FLOOR), [HEAD, null], bare(BOARDS), boards);
  if (i < 7) return whole(base, bare(BOARDS), boards);
  if (i < 9) return whole(base, bare(BARE), boards);
  return whole(bare(BOARDS), boards);
}

/** Edge between two points of the local frame whose outside looks towards (ds, dt); u runs from the first point when it can. */
function edge(a, b, ds, dt) {
  const p = at(...a), q = at(...b), o = [-0.53 * ds - 0.848 * dt, 0.848 * ds - 0.53 * dt], e = segment(p, q, 1);
  return e.normal[0] * o[0] + e.normal[1] * o[1] > 0 ? e : segment(p, q, -1);
}
const east = () => edge([0, EAST], [SOUTH, EAST], 0, -1), gable = () => edge([SOUTH, 0], [SOUTH, WEST], 1, 0);
const foot = (e, u, d = 0.3) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };

/** Open room at the south corner: back wall, side wall, ceiling and pillar behind the two openings of the walls. */
function cornerRoom() {
  const { batches } = getBuildingContext(), back = edge([ROOM_S, EAST], [ROOM_S, ROOM_T], 1, 0), side = edge([ROOM_S, ROOM_T], [SOUTH, ROOM_T], 0, -1);
  for (const e of [back, side]) facadePanel(e, "plaster", 0, e.len, FLOOR, FLOOR, HEAD, HEAD, color(CONCRETE));
  const room = [at(ROOM_S, EAST), at(SOUTH, EAST), at(SOUTH, ROOM_T), at(ROOM_S, ROOM_T)];
  polygonSurface(room, batches.plaster, color(CONCRETE), () => HEAD, true);
  polygonSurface(room, batches.aged, color(0x9d998e), () => FLOOR);
  const [x, z] = at(SOUTH - 0.13, EAST + 0.275), yaw = Math.atan2(0.848, 0.53);
  box("plaster", x, (FLOOR + HEAD) / 2, z, 0.255, HEAD - FLOOR, 0.545, yaw, CONCRETE);
  closedShutters(back, 1.75, FLOOR + 1.07, 1.5, 2.1, SHUTTER, { lintel: LINTEL });
  const [lx, lz] = at(9.5, -3.6);
  beam("iron", [lx, HEAD, lz], [lx, HEAD - 0.3, lz], 0.012, 0x2a2a2a, true);
  box("iron", lx, HEAD - 0.36, lz, 0.1, 0.13, 0.1, 0.6, 0x3b332c);
}

const carved = shapedBaluster();
/** Carved boards between two rails along a line of the local frame. */
function guard(from, to, ds, dt, floor) {
  const e = edge(from, to, ds, dt), n = Math.round(e.len / 0.152), high = 0.98;
  for (let k = 0; k < n; k++) {
    const [x, , z] = e.at((e.len * (k + 0.5)) / n, 0, -0.04), tone = color(CARVED).multiplyScalar(0.84 + 0.28 * noise(k * 3.7 + floor + from[1]));
    object(carved, "timber", x, floor + 0.07 + high / 2, z, 0.142, high - 0.08, 0.026, e.yaw, tone);
  }
  for (const [y, h, d, w] of [[0.12, 0.09, -0.085, 0.05], [0.84, 0.09, -0.085, 0.05], [high + 0.02, 0.05, -0.05, 0.14]]) fixtureBox(e, "timber", e.len / 2, floor + y, d, e.len, h, w, 0x8f7d66);
}
function balconies() {
  const { batches } = getBuildingContext(), OUT = 11.4;
  const slab = (points, floor) => {
    const ring = points.map((p) => at(...p));
    polygonSurface(ring, batches.aged, color(0xa39f94), () => floor);
    polygonSurface(ring, batches.aged, color(CONCRETE), () => floor - SLAB, true);
  };
  const face = (a, b, ds, dt, floor) => { const e = edge(a, b, ds, dt); facadePanel(e, "aged", 0, e.len, floor - SLAB, floor - SLAB, floor, floor, color(0xb7b4aa)); };
  slab([[SOUTH, 4.7], [OUT, 4.7], [OUT, -6.5], [5.55, -6.5], [5.55, EAST], [SOUTH, EAST]], FLOOR);
  for (const [a, b, ds, dt] of [[[SOUTH, 4.7], [OUT, 4.7], 0, 1], [[OUT, 4.7], [OUT, -6.5], 1, 0], [[OUT, -6.5], [5.55, -6.5], 0, -1], [[5.55, -6.5], [5.55, EAST], -1, 0]]) {
    face(a, b, ds, dt, FLOOR);
    guard(a, b, ds, dt, FLOOR);
  }
  slab([[SOUTH, 2.35], [OUT, 2.35], [OUT, -2.8], [SOUTH, -2.8]], UPPER);
  for (const [a, b, ds, dt] of [[[SOUTH, 2.35], [OUT, 2.35], 0, 1], [[OUT, 2.35], [OUT, -2.8], 1, 0], [[OUT, -2.8], [SOUTH, -2.8], 0, -1]]) {
    face(a, b, ds, dt, UPPER);
    guard(a, b, ds, dt, UPPER);
  }
}

/** Roller shutter in the depth of the wall. */
function roller(e, u, w, low, high, shade) {
  const back = color(shade).multiplyScalar(0.8), rows = Math.round((high - low) / 0.085);
  fixtureBox(e, "paint", u, (low + high) / 2, 0.012, w, high - low, 0.03, back);
  for (let k = 0; k < rows; k++) fixtureBox(e, "paint", u, mix(low, high, (k + 0.5) / rows), 0.03, w - 0.05, 0.068, 0.022, color(shade).multiplyScalar(0.94 + 0.1 * noise(k * 5.1)));
  for (const s of [-1, 1]) fixtureBox(e, "paint", u + (s * w) / 2, (low + high) / 2, 0.035, 0.07, high - low, 0.05, 0x5b4a40);
}
const sill = (e, u, y, w) => fixtureBox(e, "aged", u, y, 0.05, w, 0.07, 0.14, 0xbdbab0);

function openings() {
  const e = east(), g = gable(), n = edge([NORTH, 0], [NORTH, WEST], -1, 0), w = edge([0, WEST], [SOUTH, WEST], 0, 1);
  const side = (t) => (g.at(1, 0)[0] < g.at(0, 0)[0] ? t : -t);
  // Terrace front: door in its recess, orange shutters, boards ending on a beam above the door.
  setDoor(e, 4.95, TERRACE + 0.06, 0.42, 2.05, 0x6d4a33, 0.02);
  openGlazing(e, 4.25, TERRACE + 1.1, 0.94, 2.02, 0xb0703f, true);
  for (const y of [-0.62, -0.2, 0.22, 0.64]) fixtureBox(e, "timber", 4.25, TERRACE + 1.1 + y, 0.078, 0.94, 0.035, 0.035, 0xb0703f);
  for (const s of [-0.24, 0.24]) fixtureBox(e, "timber", 4.25 + s, TERRACE + 1.1, 0.078, 0.035, 2.0, 0.035, 0xb0703f);
  fixtureBox(e, "timber", 3.55, TERRACE + 1.1, 0.05, 0.42, 2.06, 0.05, 0xc47c49);
  for (const y of [0.42, 1.1, 1.75]) fixtureBox(e, "timber", 3.55, TERRACE + y, 0.082, 0.26, 0.42, 0.02, 0xb06c3c);
  fixtureBox(e, "timber", 3.1, BOARDS + 0.02, 0.045, 5.3, 0.17, 0.12, LINTEL);
  for (const [u, width] of [[7.03, 1.12], [1.92, 1.06]]) {
    closedShutters(e, u, -8.6, width, 1.08, SHUTTER, u > 5 ? { lintel: LINTEL } : {});
    sill(e, u, -9.2, width + 0.24);
  }
  windowFrame(e, 3.06, -5.88, 0.92, 1.12, 0x8d5c39);
  openShutters(e, 2.525, 3.595, -6.455, -5.245, SHUTTER);
  // Nesting box, letterbox, number.
  fixtureBox(e, "timber", 5.6, -8.4, 0.12, 0.24, 0.3, 0.2, SHUTTER);
  for (const s of [-1, 1]) beam("timber", e.at(5.6 + s * 0.2, -8.29, 0.12), e.at(5.6, -8.13, 0.12), 0.27, 0xa7683a, false, 0.025);
  fixtureBox(e, "paint", 5.62, -7.35, 0.05, 0.18, 0.12, 0.012, 0xdedcd2);
  // Garage under the balcony.
  const low = foot(e, 7.1) - 0.02, u0 = 5.95, u1 = 8.32;
  roller(e, (u0 + u1) / 2, u1 - u0, low, -10.62, 0x6d5143);
  // South gable.
  for (const [t, width] of [[3.6, 1.3], [1.05, 1.42]]) closedShutters(g, side(t), -8.62, width, 1.1, SHUTTER, { lintel: LINTEL });
  closedShutters(g, side(-1.58), -9.05, 0.5, 2.05, SHUTTER, { leaves: 1 });
  openGlazing(g, side(1.25), UPPER + 1.08, 1.0, 2.1, 0x8d5c39, true);
  glazedShutters(g, side(1.25), UPPER + 1.09, 1.0, 2.1, SHUTTER);
  closedShutters(g, side(-1.43), UPPER + 1.08, 1.15, 2.1, SHUTTER, {});
  for (const t of [1.25, -1.43]) fixtureBox(g, "timber", side(t), UPPER + 2.24, 0.06, 1.5, 0.15, 0.14, LINTEL);
  for (const [t, width, y, h] of [[-2.94, 1.05, -11.17, 1.16], [2.25, 1.0, -11.2, 1.1]]) {
    windowFrame(g, side(t), y, width, h, 0x7a5940);
    fixtureBox(g, "timber", side(t), y + h / 2 + 0.1, 0.05, width + 0.35, 0.18, 0.14, 0x6f5743);
    sill(g, side(t), y - h / 2 - 0.05, width + 0.2);
  }
  // North gable and north-west side, seen from the lane above.
  const north = (t) => (n.at(1, 0)[0] < n.at(0, 0)[0] ? t : -t);
  for (const t of [-1.75, 0.35]) closedShutters(n, north(t), -5.75, 0.62, 0.95, color(0xd99a4e).multiplyScalar(1.7), { leaves: 1 });
  closedShutters(w, 3.6, -6.35, 0.95, 1.1, 0x9c6a42, {});
  for (const u of [3.3, 7.9]) { closedShutters(w, u, -9.05, 0.95, 1.1, 0x6b5140, { lintel: LINTEL }); sill(w, u, -9.66, 1.15); }
  setDoor(w, 9.3, foot(w, 9.3) + 0.03, 0.86, 1.95, 0x5d4a3c);
}

/** Purlins under the deep verge of the south gable, and the two flues. */
function carpentry() {
  for (const t of [-4.6, -3.1, -1.6, -0.15, 1.35, 2.85, 4.5]) {
    const y = mix(RIDGE, EAVE, Math.abs(t + 0.15) / 6.35) - 0.3, [ax, az] = at(SOUTH - 0.02, t), [bx, bz] = at(11.25, t);
    beam("timber", [ax, y, az], [bx, y, bz], 0.13, 0x7f6a53, false, 0.2);
  }
  // Long snow bar of each slope, on its brackets.
  for (const [t, y] of [[-5.0, -1], [4.7, 1]].map(([v]) => [v, mix(RIDGE, EAVE, Math.abs(v + 0.15) / 6.35) + 0.13])) {
    const p = (s, h) => { const [x, z] = at(s, t); return [x, h, z]; };
    beam("paint", p(-0.3, y), p(11.3, y), 0.024, 0x4b5459, true);
    for (let k = 0; k < 11; k++) beam("paint", p(0.05 + k * 1.09, y - 0.14), p(0.05 + k * 1.09, y + 0.03), 0.03, 0x4b5459, false, 0.012);
  }
  const yaw = Math.atan2(0.848, 0.53);
  for (const [s, t, top] of [[5.6, 0.25, -1.12], [5.5, 2.75, -2.3]]) {
    const [x, z] = at(s, t), low = mix(RIDGE, EAVE, Math.abs(t + 0.15) / 6.35) - 0.35;
    box("aged", x, (low + top) / 2, z, 0.46, top - low, 0.46, yaw, 0xa9a294);
    box("aged", x, top + 0.03, z, 0.58, 0.06, 0.58, yaw, 0x8f8a7e);
    for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const [px, pz] = at(s + i * 0.18, t + j * 0.18); box("plaster", px, top + 0.14, pz, 0.08, 0.17, 0.08, yaw, 0x8f8a7e); }
    box("aged", x, top + 0.25, z, 0.6, 0.055, 0.6, yaw, 0x7f7b70);
  }
}

/** Garage with the terrace on it: bare concrete, dark membrane, low upstand with its flashing, block wall at the back. */
function garage() {
  const { batches } = getBuildingContext(), GREY = 0xcfcabc;
  const ring = [[5.25, EAST], [5.25, -15.1], [1.8, -16.6], [-2.6, -15.4], [-1.7, -8.9], [NORTH, EAST]], outs = [[1, 0], [0.4, -1], [-0.2, -1], [-1, 0], [-1, 0]];
  polygonSurface(ring.map((p) => at(...p)), batches.aged, color(0x807a64), () => TERRACE);
  const walls = outs.map(([ds, dt], i) => edge(ring[i], ring[i + 1], ds, dt));
  walls.forEach((e, i) => {
    const n = Math.max(1, Math.round(e.len / 1.6)), high = i < 3 ? TERRACE + 0.22 : TERRACE + 0.95;
    const low = (u) => foot(e, Math.min(e.len - 0.1, Math.max(0.1, u))) - 0.3;
    for (let k = 0; k < n; k++) facadePanel(e, i < 3 ? "aged" : "block", (e.len * k) / n, (e.len * (k + 1)) / n, low((e.len * k) / n), low((e.len * (k + 1)) / n), high, high, color(i < 3 ? GREY : 0xcfcbbf));
    // Inner face and top.
    const a = ring[i], b = ring[i + 1], inner = edge(a, b, -outs[i][0], -outs[i][1]), t = i < 3 ? 0.18 : 0.2;
    facadePanel(inner, i < 3 ? "aged" : "block", 0, inner.len, TERRACE - 0.02, TERRACE - 0.02, high, high, color(i < 3 ? 0x7f7c6e : 0xd8d5ca), t);
    if (i < 3) fixtureBox(e, "slate", e.len / 2, high + 0.012, -t / 2, e.len + 0.02, 0.03, t + 0.05, 0x4a4e50);
    else fixtureBox(e, "aged", e.len / 2, high + 0.02, -t / 2, e.len, 0.045, t + 0.03, 0xaaa79c);
  });
  const e = walls[0], u = (t) => (Math.hypot(e.at(0, 0)[0] - at(5.25, EAST)[0], e.at(0, 0)[2] - at(5.25, EAST)[1]) < 0.1 ? EAST - t : e.len - (EAST - t));
  const door = foot(e, u(-6.07)) + 0.03;
  openGlazing(e, u(-6.07), (door - 10.52) / 2, 0.92, -10.52 - door, 0x6b4a36, true);
  fixtureBox(e, "paint", u(-6.07), door + 0.36, 0.07, 0.8, 0.7, 0.05, 0x6b4a36);
  windowFrame(e, u(-8.03), -11.17, 1.36, 1.24, 0x9a6b4c);
  for (const s of [-0.34, 0.34]) fixtureBox(e, "paint", u(-8.03) + s, -11.17, 0.05, 0.56, 1.14, 0.012, 0xd9d8d2);
  roller(e, u(-12.1), 4.6, foot(e, u(-12.1), 0.2) - 0.12, -10.62, 0x4b4744);
  for (const t of [-6.7, -12.1]) { fixtureBox(e, "iron", u(t), -10.33, 0.1, 0.24, 0.13, 0.09, 0x3a3b3c); fixtureBox(e, "iron", u(t), -10.38, 0.04, 0.05, 0.05, 0.1, 0x3a3b3c); }
  // Letterbox at the corner of the house.
  letterBox(e, u(-5.4), -11.05, 0.01, { wide: 0.36, high: 0.26, deep: 0.24, shade: 0x1f5a43 });
  // Wing wall that holds the lane, sloping down to the road.
  const line = [[5.25, -15.1], [10.6, -13.6]], W = 0.24;
  for (const side of [-1, 1]) {
    const f = edge(...line, 0.27 * side, side), first = Math.hypot(f.at(0, 0)[0] - at(...line[0])[0], f.at(0, 0)[2] - at(...line[0])[1]) < 0.1;
    const top = (s) => { const k = first ? s : 1 - s; return mix(-11.35, -12.62, k); };
    facadePanel(f, "aged", 0, f.len, foot(f, 0.2, 0.4) - 0.4, foot(f, f.len - 0.2, 0.4) - 0.4, top(0), top(1), color(0xc3c0b6), W / 2);
    if (side > 0) {
      batches.aged.quad(f.at(0, top(0), W / 2), f.at(f.len, top(1), W / 2), f.at(f.len, top(1), -W / 2), f.at(0, top(0), -W / 2), color(0xb9b6ac), [[0, 0], [f.len * 0.4, 0], [f.len * 0.4, 0.1], [0, 0.1]]);
      const end = edge([10.6, -13.6 - W / 2], [10.6, -13.6 + W / 2], 1, 0);
      facadePanel(end, "aged", 0, end.len, foot(end, 0.1) - 0.4, foot(end, 0.1) - 0.4, -12.62, -12.62, color(0xc3c0b6));
    }
  }
}

/** Old grape press set on the terrace: slatted basket, two iron hoops, screw and wheel (okPx8e, RhUU0z). */
function press() {
  const x = -99.1, z = 244.9, y = TERRACE;
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box("timber", x + i * 0.5, y + 0.2, z + j * 0.4, 0.12, 0.4, 0.12, 0.6, 0x9c6b48);
  box("timber", x, y + 0.44, z, 1.35, 0.12, 1.1, 0.6, 0xa9744c);
  for (let k = 0; k < 22; k++) {
    const a = (k * Math.PI) / 11;
    box("timber", x + Math.cos(a) * 0.46, y + 0.86, z + Math.sin(a) * 0.46, 0.11, 0.72, 0.035, Math.PI / 2 - a, k % 3 ? 0xa08a74 : 0xb49c82);
    for (const h of [0.62, 1.1]) box("iron", x + Math.cos(a) * 0.485, y + h, z + Math.sin(a) * 0.485, 0.14, 0.045, 0.012, Math.PI / 2 - a, 0x4a3a35);
  }
  beam("iron", [x, y + 0.5, z], [x, y + 1.75, z], 0.03, 0x5f5a55, true);
  box("timber", x, y + 1.28, z, 0.8, 0.1, 0.16, 0.6, 0x8a6349);
  box("iron", x, y + 1.45, z, 0.3, 0.16, 0.3, 0.6, 0x8e3f34);
  beam("iron", [x - 0.35, y + 1.52, z - 0.2], [x + 0.35, y + 1.52, z + 0.2], 0.02, 0x8e3f34, true);
}

/** What stands in front of the house: garden wall, bench and a garden chair. */
function yard() {
  rubbleWall(GARDEN_WALL.map(([x, z]) => [x, z]), {
    width: 0.45, shade: 0xb4b0a4, flat: 0xa5a193, seed: 159,
    topAt: (x, z) => {
      let best = [Infinity, 0];
      for (let i = 1; i < GARDEN_WALL.length; i++) {
        const a = GARDEN_WALL[i - 1], b = GARDEN_WALL[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
        const d = Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z);
        if (d < best[0]) best = [d, mix(a[3], b[3], k)];
      }
      return best[1];
    },
  });
  const g = gable(), side = (t) => (g.at(1, 0)[0] < g.at(0, 0)[0] ? t : -t), base = foot(g, side(-2.9), 0.6);
  fixtureBox(g, "timber", side(-2.9), base + 0.46, 0.62, 2.0, 0.06, 0.32, 0x9f8a6c);
  for (const s of [-0.75, 0.75]) fixtureBox(g, "timber", side(-2.9) + s, base + 0.2, 0.62, 0.09, 0.48, 0.28, 0x84705a);
  const e = east();
  const u = 8.95, d = 0.75, y = foot(e, u, d), white = 0xd8d8d3;
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) beam("paint", e.at(u + i * 0.24, y, d + j * 0.22), e.at(u + i * 0.2, y + 0.42, d + j * 0.19), 0.035, white);
  fixtureBox(e, "paint", u, y + 0.43, d, 0.46, 0.03, 0.42, white);
  for (let k = -2; k < 3; k++) beam("paint", e.at(u + k * 0.09, y + 0.44, d - 0.2), e.at(u + k * 0.1, y + 0.86, d - 0.28), 0.05, white, false, 0.02);
  beam("paint", e.at(u - 0.24, y + 0.86, d - 0.28), e.at(u + 0.24, y + 0.86, d - 0.28), 0.06, white, false, 0.02);
}

export function addTerraceHouse() {
  cornerRoom();
  balconies();
  openings();
  carpentry();
  garage();
  press();
  yard();
}
