// House 11, below the bend of the D89B at Le Villard, from the panoramas R4YwA-, qzf7yZ, iupHTK and CRbiXm (October
// 2024), the LiDAR planes of its roof and the Savoie PCRS: long eastern slope, north gable of boards of three ages,
// larch posts and beams. The south and east sides are on no picture: kept plain.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { beam, box, facadePanel, fixtureBox, openGlazing, plank, polygonSurface, segment, setDoor } from "../primitives.js";

/** Local frame: u along the north gable, from west to east, v towards the valley. */
const at = (u, v) => [-0.2 + 0.9876 * u - 0.1571 * v, 179.5 + 0.1571 * u + 0.9876 * v];
const WEST = -0.4, EAST = 11.4, NORTH = -0.1, SOUTH = 9.1, RIDGE = 4.45, TOP = 14.72, PITCH = 0.459, FLOOR = 9.0, BEAM = 11.4;
const LARCH = 0xa8703a, OLD = 0x5c4334, GREY = 0x85857c, SAWN = 0x77604b, RENDER = 0xbdb5a4;
const roof = (u) => TOP - PITCH * Math.abs(u - RIDGE);
const point = (u, v, y) => [...at(u, v), y];
const slope = (u0, u1) => {
  const [a, b, c, d] = [[u0, -1.25], [u1, -1.25], [u1, 9.9], [u0, 9.9]].map(([u, v]) => point(u, v, roof(u)));
  return [a, b, c, a, c, d];
};
/** Outline and roof for wallInsets.js: the footprint stopped 2.8 m short of the east wall. */
export const LANE_CHALET = {
  ring: [[EAST, SOUTH], [RIDGE, SOUTH], [WEST, SOUTH], [WEST, NORTH], [RIDGE, NORTH], [EAST, NORTH]].map(([u, v]) => at(u, v)),
  runs: [[4, "zinc", 0x7b8987]],
  rafters: false,
  mesh: [...slope(-1.3, RIDGE), ...slope(RIDGE, 12.65)],
};

/** Walls drawn by builder.js, edge by edge (see wallRenders.js). */
export function laneChaletWalls(e, i) {
  const plinth = [8.85, "plaster", 0x8f8a7f], grey = [BEAM, "timber", GREY], old = [99, "timber", OLD];
  // The horizontal boards under the ridge are drawn below, in the opening left for them.
  if (i === 3) return [{ to: 3.1, bands: [plinth, grey, old] }, { to: e.len, bands: [plinth, grey, [99, null]] }];
  if (i === 4) return [{ to: 1.5, bands: [plinth, grey, [99, null]] }, { to: 3.25, bands: [plinth, grey, old] }, { to: e.len, bands: [plinth, old] }];
  if (i === 2) return [{ to: e.len, bands: [plinth, old] }];
  return [{ to: e.len, bands: [[FLOOR, "plaster", RENDER], old] }];
}

const side = (a, b, orient) => segment(at(...a), at(...b), orient);

function northGable() {
  // Seen from the road, u of the frame grows to the left.
  const e = side([WEST, NORTH], [EAST, NORTH], 1), s = (u) => u - WEST;
  const cuts = [2.7, RIDGE, 5.95];
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]];
    facadePanel(e, "timber", s(a), s(b), BEAM, BEAM, roof(a), roof(b), color(SAWN), 0, true);
  }
  const post = (u, low, high) => beam("timber", e.at(s(u), low, 0.03), e.at(s(u), high, 0.03), 0.17, LARCH);
  post(7.7, 8.75, roof(7.7) - 0.12);
  post(EAST - 0.1, 8.4, roof(EAST) - 0.12);
  beam("timber", e.at(0.02, BEAM, 0.03), e.at(s(10.2), BEAM, 0.03), 0.18, LARCH);
  // Pair of windows, each with the shutter that opens towards the other one.
  for (const [u, dir] of [[7.0, -1], [5.05, 1]]) {
    openGlazing(e, s(u), 10.55, 0.5, 1.05, LARCH);
    // One leaf as wide as the window and its frame.
    const c = s(u + dir * 0.646);
    fixtureBox(e, "timber", c, 10.574, 0.05, 0.626, 1.12, 0.035, LARCH);
    for (const h of [-0.38, 0.38]) fixtureBox(e, "timber", c, 10.55 + h, 0.082, 0.58, 0.09, 0.028, 0x9a6433);
    beam("timber", e.at(c - dir * 0.25, 10.22, 0.082), e.at(c + dir * 0.25, 10.88, 0.082), 0.045, 0x9a6433);
  }
  // Door of the loft: closed boards on two iron hinges.
  const l = s(3.87);
  fixtureBox(e, "timber", l, 13.13, 0.03, 1.0, 1.28, 0.06, LARCH);
  fixtureBox(e, "timber", l, 13.13, 0.072, 0.84, 1.12, 0.03, 0xb57e42);
  for (const h of [-0.4, 0.4]) fixtureBox(e, "paint", l + 0.1, 13.13 + h, 0.092, 0.6, 0.045, 0.012, 0x2f2b28);
}

/** Timber under the roof: purlins and barge boards of the two gables, the metal flue and the roof window. */
function roofParts() {
  for (const [from, to] of [[NORTH, -1.12], [SOUTH, 9.78]]) for (const u of [WEST + 0.05, 2.0, RIDGE, 7.7, EAST - 0.05]) {
    const y = roof(u) - (u === RIDGE ? 0.26 : 0.24), [ax, az] = at(u, from), [bx, bz] = at(u, to);
    beam("timber", [ax, y, az], [bx, y, bz], 0.17, 0x8a6240);
  }
  for (const v of [-1.18, 9.83]) for (const [a, b] of [[-1.2, RIDGE], [RIDGE, 12.55]]) {
    const p = ([x, z], y) => [x, y, z];
    plank("timber", p(at(a, v), roof(a) - 0.24), p(at(b, v), roof(b) - 0.24), 0.035, 0.2, LARCH);
  }
  const [fx, fz] = at(2.75, 3.1), yaw = -Math.atan2(0.1571, 0.9876);
  box("paint", fx, 14.6, fz, 0.52, 1.7, 0.52, yaw, 0x2b2e30);
  for (const [du, dv] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    const [x, z] = at(2.75 + du, 3.1 + dv);
    box("paint", x, 15.52, z, 0.035, 0.16, 0.035, yaw, 0x2b2e30);
  }
  box("paint", fx, 15.62, fz, 0.66, 0.05, 0.66, yaw, 0x34383a);
  // Roof window with its outer blind down.
  const { batches } = getBuildingContext(), lift = 0.09, w = [5.75, 6.75, 2.95, 3.75], ring = [[w[0], w[2]], [w[1], w[2]], [w[1], w[3]], [w[0], w[3]]];
  const level = (x, z) => roof((x + 0.2) * 0.9876 + (z - 179.5) * 0.1571) + lift;
  polygonSurface(ring.map(([u, v]) => at(u, v)), batches.paint, color(0x8d9491), level);
  for (let k = 0; k < 4; k++) {
    const [a, b] = [ring[k], ring[(k + 1) % 4]], [m, n] = [(w[0] + w[1]) / 2, (w[2] + w[3]) / 2], e = side(a, b, 1), out = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), [cx, cz] = at(m, n);
    const f = e.normal[0] * (out[0] - cx) + e.normal[1] * (out[1] - cz) > 0 ? e : side(a, b, -1);
    facadePanel(f, "paint", 0, f.len, roof(a[0]) - 0.02, roof(b[0]) - 0.02, roof(a[0]) + lift, roof(b[0]) + lift, color(0x4c5454));
  }
}

function otherSides() {
  const west = side([WEST, NORTH], [WEST, SOUTH], -1), south = side([WEST, SOUTH], [EAST, SOUTH], -1), east = side([EAST, NORTH], [EAST, SOUTH], 1);
  for (const [e, u, w] of [[west, 2.6, 1.0], [south, 2.2, 1.3], [south, 6.2, 1.3], [east, 5.2, 0.9]]) {
    openGlazing(e, u, 10.45, w, 1.05, LARCH);
    for (const s of [-1, 1]) fixtureBox(e, "timber", u + s * (w * 0.75 + 0.04), 10.45, 0.05, w / 2, 1.08, 0.035, LARCH);
  }
  // Glazed door on the terrace of the south-west corner, garage on the drive of the valley side.
  openGlazing(west, 7.3, FLOOR + 1.06, 1.4, 2.1, LARCH, true);
  for (const s of [-1, 1]) fixtureBox(west, "timber", 7.3 + s * 1.08, FLOOR + 1.08, 0.05, 0.7, 2.1, 0.035, LARCH);
  const drive = ground(...at(7.8, SOUTH + 0.6));
  setDoor(south, 8.2, drive, 2.6, 2.1, 0x8a6240);
  setDoor(south, 4.6, drive, 0.95, 2.05, 0x8a6240);
  // Terrace: concrete slab on its walls, steel railing on the valley side.
  const { batches } = getBuildingContext(), corners = [[-2.9, 6.2], [WEST, 6.2], [WEST, 9.6], [-2.9, 9.6]];
  polygonSurface(corners.map(([u, v]) => at(u, v)), batches.plaster, color(0x9d978b), () => FLOOR);
  for (const [a, b, orient] of [[corners[3], corners[2], -1], [corners[0], corners[3], -1], [corners[0], corners[1], 1], [[WEST, SOUTH], [WEST, 9.6], 1]]) {
    const e = side(a, b, orient), foot = (u) => { const [x, , z] = e.at(u, 0, 0.1); return Math.min(FLOOR - 0.05, ground(x, z)) - 0.2; };
    facadePanel(e, "plaster", 0, e.len, foot(0), foot(e.len), FLOOR, FLOOR, color(0xaaa497));
  }
  for (const [a, b] of [[[-2.85, 6.9], [-2.85, 9.55]], [[-2.85, 9.55], [WEST - 0.05, 9.55]]]) {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.12), p = (t, h) => { const [x, z] = at(mix(a[0], b[0], t), mix(a[1], b[1], t)); return [x, FLOOR + h, z]; };
    beam("paint", p(0, 1.02), p(1, 1.02), 0.045, 0x8f9494);
    beam("paint", p(0, 0.1), p(1, 0.1), 0.03, 0x8f9494);
    for (let k = 0; k <= n; k++) beam("paint", p(k / n, k % 9 ? 0.1 : 0), p(k / n, 1.02), k % 9 ? 0.014 : 0.04, 0x8f9494);
  }
}

export function addLaneChalet() {
  northGable();
  roofParts();
  otherSides();
}
