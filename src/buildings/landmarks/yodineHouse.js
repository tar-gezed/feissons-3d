// Chalet de la Yodine, drawn from its own measures. The street front is solved on two photographs of the owner and on the
// panoramas psfAJA, V0HAc4, 2iQTcb, jtmMMu and ldxdWf (October 2024), which agree within 15 cm, the roof on the IGN LiDAR HD.
// Frame of the scene: x to the east, z to the road.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { TERRACE } from "../../world/terraceChalet.js";
import { letterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { climber, closedShutters } from "../facades/helpers.js";
import { all, houseKit } from "../houseKit.js";
import { plankGuard } from "../plankGuard.js";
import { addProfileRoof, beam, box, facadePanel, fixtureBox, flowerBox, object, openGlazing, paneWindow, panelDoor, plank, polygonSurface, roofProfileShape, sawnBoard, segment, setDoor, signedArea } from "../primitives.js";
import { pinned, signBoard } from "../signBoards.js";
import { waneyBoards } from "../waneyBoards.js";
import { weatheredBoards } from "../weatheredBoards.js";

const WEST = -5.72, EAST = 13.42, FRONT = -9.12, BACK = -19.67, JOINT = 3.9;
const BEIGE = 0xd2c4a2, WHITE = 0xe4e2dc, SEAM = 59.24, LIME = 0xe6e2d8, STONE = 0xe6e2d9, LARCH = 0xbc803f, HONEY = 0xb98452, OLD = 0x9a6038, BROWN = 0x8a5a3c, SHEET = 0xc0c7cb, LARCH_EAST = color(0xc87e44).multiplyScalar(1.25);
// Windows of the east side: [z, middle, width, height]; the boards over the white wall stop round them (Sc-tHg, KS8TqF).
const EAST_WINDOWS = [[-11.4, 61.2, 1.25, 1.1], [-15.4, 61.2, 0.9, 1.1], [-11.4, 64.3, 1.25, 1.2], [-15.4, 64.3, 0.9, 1.2], [-11.4, 67.1, 1.1, 0.85], [-15.4, 67.1, 0.8, 0.85]];
const at = (x, z, y) => [x, y, z], { wall } = houseKit((x, z) => [x, z]);

export function addYodineHouse() {
  const { geo } = getBuildingContext(), profile = geo.roofProfiles.yodine, shape = roofProfileShape(profile, 0.54, { from: 4.3, slope: 0.64 });
  const { origin: [x0, z0], across: [ax, az], depth: [bx, bz] } = profile;
  const roof = (x, z) => shape.h((x - x0) * ax + (z - z0) * az, (x - x0) * bx + (z - z0) * bz) - 0.06;
  addProfileRoof(shape, "zinc", color(SHEET), { soffit: 0xb96a38, lining: "freshTimber" });
  shell(roof);
  entrances();
  windows();
  loggia();
  balconies(roof);
  stair();
  rearWing();
  annex();
}

/** Outer walls: white ground floor up to the foot of the shutters, beige above it (V0HAc4, well exposed), white sides, granite under the loggia. */
/** Where the hip of the roof meets its two slopes, on the line z. */
function hipEnds(roof, z = -8.02) {
  const drop = 72 - roof(3.66, z);
  return [3.66 - drop / 0.4424, 3.66 + drop / 0.4189];
}

function shell(roof) {
  const ridge = 3.66, [left, right] = hipEnds(roof, FRONT);
  const boards = [99, "freshTimber", OLD], render = (level, shade = BEIGE) => [level, "plaster", shade];
  // The recess of the entrance and the loggia stay open; the front above them hangs on the storey floors.
  const DOORS = 1.4, ends = [WEST, DOORS, left, JOINT, right, EAST].sort((a, b) => a - b);
  for (let k = 1; k < ends.length; k++) {
    const [a, b] = [ends[k - 1], ends[k]], middle = (a + b) / 2, foot = middle < DOORS ? null : middle < JOINT ? 58.74 : 61.95;
    wall([a, FRONT], [b, FRONT], -1, roof, all(...(middle < JOINT ? [render(SEAM, WHITE), render(61.95)] : []), boards), { foot, ridge: a < ridge && ridge < b ? ridge : null });
  }
  wall([WEST, BACK], [WEST, FRONT], -1, roof, all(render(61.35, LIME), [99, "timber", 0x5f4131]));
  wall([EAST, BACK], [EAST, FRONT], 1, roof, all(render(62.1, LIME), [99, "freshTimber", 0xa8693c]));
  // Two rows of boards with the edge of the tree left on them, the upper one over the heads of the lower.
  const east = segment([EAST, BACK], [EAST, FRONT], 1), holes = EAST_WINDOWS.filter(([, y]) => y > 62).map(([z, y, w, h]) => [z - BACK - w / 2 - 0.05, z - BACK + w / 2 + 0.05, y - h / 2 - 0.05, y + h / 2 + 0.05]);
  waneyBoards(east, 0, east.len, () => 62.06, () => 65.72, LARCH_EAST, { jag: 0.16, seed: 4, holes, foot: 0x9a8458 });
  waneyBoards(east, 0, east.len, () => 65.62, (u) => roof(EAST, BACK + u) - 0.02, LARCH_EAST, { depth: 0.046, jag: 0.05, seed: 31, holes });
  wall([WEST, BACK], [EAST, BACK], 1, roof, all(render(61.03, LIME), [99, "timber", 0x7a523a]), { ridge });
}

/** Ground floor on the road: glazed double door, recessed entrance on its step, granite with window, garage and small door. */
function entrances() {
  const { batches } = getBuildingContext(), front = segment([WEST, FRONT], [EAST, FRONT], -1), u = (x) => x - WEST, foot = (x) => ground(x, FRONT + 0.25);
  const DOOR = -1.68, sill = foot(DOOR) + 0.02;
  panelDoor(front, u(DOOR), sill, 2.24, 58.7 - sill, 0x83563d, { pane: 0xb9aeab });
  // Recess: chamfered jamb, back wall, underside of the storey above.
  const DEEP = FRONT - 0.45, JAMB = 1.72, HEAD = 58.74, step = Math.max(56.47, foot(2.4) + 0.12), recess = () => HEAD + 0.05;
  wall([1.4, FRONT], [JAMB, DEEP], -1, recess, all([99, "plaster", WHITE]));
  const inner = wall([JAMB, DEEP], [JOINT, DEEP], -1, recess, all([99, "plaster", WHITE])), s = (x) => x - JAMB;
  polygonSurface([[1.4, FRONT], [JOINT, FRONT], [JOINT, DEEP], [JAMB, DEEP]], batches.plaster, color(WHITE), () => HEAD, true);
  polygonSurface([[1.6, FRONT + 0.12], [JOINT, FRONT + 0.12], [JOINT, DEEP], [JAMB, DEEP]], batches.plaster, color(0xa49e92), () => step);
  for (const [a, b, o] of [[[1.6, FRONT + 0.12], [JOINT, FRONT + 0.12], -1], [[JAMB, DEEP], [1.6, FRONT + 0.12], -1], [[JOINT, FRONT], [JOINT, FRONT + 0.12], 1]]) wall(a, b, o, () => step + 0.05, all([99, "plaster", 0xa49e92]));
  entry(inner, s(2.38), step);
  noticeHouse(inner, s(3.12), 57.9);
  letterBox(inner, s(3.36), 57.25, 0.005, { wide: 0.42, high: 0.3, deep: 0.17, shade: 0x6b2338 });
  // The menu under its small chalet roof, the board of the restaurant, the logo between the windows and the row over the doors.
  menuCase(front, u(0.43));
  for (const [name, x, y] of [["yodineLogo", -0.843, 59.9], ["yodineRestaurant", 0.4, 56.985], ["yodineSummer", -3.605, 59.015], ["yodineGite", -0.825, 59.015], ["yodineWinter", 2.0, 59.015]]) signBoard(name, front, u(x), y, 0.026, { thick: 0.022 });
  fixtureBox(front, "paint", u(-0.8), 60.58, 0.16, 0.2, 0.05, 0.14, 0x2c2d30);
  beam("paint", front.at(u(-0.8), 60.66, 0.01), front.at(u(-0.8), 60.61, 0.12), 0.025, 0x2c2d30);
  // Granite cladding.
  const masonry = [99, "masonry", STONE], SLAB = 58.98, stone = wall([JOINT, FRONT], [EAST, FRONT], -1, () => SLAB + 0.05, all(masonry)), g = (x) => x - JOINT;
  wall([JOINT, DEEP], [JOINT, FRONT], -1, () => HEAD + 0.05, all(masonry));
  paneWindow(stone, g(5.31), 58.38, 1.2, 0.64, { columns: 2, frame: 0x6f4a35, pane: 0x4b5354, sill: 0x9d978b });
  flowerBox(stone, g(5.31), 58.12, 0.15, 1.1, [0xd01522, 0xe2503c], { seed: 3 });
  fixtureBox(stone, "freshTimber", g(5.45), 58.83, 0.05, 1.64, 0.2, 0.14, BROWN);
  sectionalDoor(stone, g(7.02), g(10.28), foot(8.6) + 0.02, 58.74);
  fixtureBox(stone, "freshTimber", g(9), 58.86, 0.06, 4.2, 0.21, 0.16, BROWN);
  letterBox(stone, g(10.98), 58.12, 0, { wide: 0.42, high: 0.4, deep: 0.2, shade: 0x2f6a4a });
  fixtureBox(stone, "timber", g(11.54), 58.14, 0.1, 0.34, 0.42, 0.2, 0x8f5a3a);
  setDoor(stone, g(12.17), foot(12.17) + 0.02, 0.86, 58.66 - foot(12.17), color(0xb06f48));
  roseTub();
  fixtureBox(stone, "freshTimber", g(12.3), 58.79, 0.06, 1.24, 0.18, 0.15, BROWN);
}

/** Panelled door with a tall narrow pane. */
function entry(e, u, sill) {
  const high = 58.66 - sill, wood = 0x8f5c3f;
  setDoor(e, u, sill, 0.98, high, color(wood));
  fixtureBox(e, "glass", u + 0.02, sill + 1.34, 0.12, 0.2, 1.05, 0.02, 0x46525c);
  for (const s of [-0.27, 0.31]) for (const [y, h] of [[0.33, 0.36], [0.86, 0.36], [1.4, 0.4], [1.84, 0.24]]) fixtureBox(e, "timber", u + s, sill + y, 0.12, 0.21, h, 0.024, 0xa56c4a);
  fixtureBox(e, "timber", u + 0.02, sill + 0.5, 0.12, 0.2, 0.42, 0.024, 0xa56c4a);
}

function noticeHouse(e, u, y) {
  fixtureBox(e, "timber", u, y, 0.05, 0.34, 0.38, 0.1, 0x7a4e37);
  fixtureBox(e, "paint", u, y - 0.02, 0.105, 0.27, 0.31, 0.01, 0x8f6a4c);
  pinned(1, e, u, y - 0.02, 0.11, 0.19);
  for (const s of [-1, 1]) plank("timber", e.at(u - s * 0.012, y + 0.335, 0.08), e.at(u + s * 0.26, y + 0.165, 0.08), 0.2, 0.025, 0x7a4e37);
}

/** Case of the menus: small chalet front with its two galleries under a broken roof, papers behind the pane. */
function menuCase(e, u) {
  const wood = 0x8a5c40, dark = 0x5a3d2d, y = 57.55, half = 0.53;
  fixtureBox(e, "timber", u, y + 0.22, 0.04, 2 * half, 0.5, 0.08, 0xa0603f);
  signBoard("yodineMenu", e, u - 0.07, y + 0.24, 0.092, { thick: 0.012 });
  fixtureBox(e, "timber", u, y - 0.03, 0.07, 2 * half + 0.05, 0.06, 0.14, wood);
  const top = (s) => y + 0.88 - 0.62 * Math.max(0, Math.abs(s) - 0.16) * 0.72;
  facadePanel(e, "timber", u - half, u - 0.16, y + 0.47, y + 0.47, top(-half), top(0), color(dark), 0.05);
  facadePanel(e, "timber", u - 0.16, u + 0.16, y + 0.47, y + 0.47, top(0), top(0), color(dark), 0.05);
  facadePanel(e, "timber", u + 0.16, u + half, y + 0.47, y + 0.47, top(0), top(half), color(dark), 0.05);
  for (const s of [-0.52, -0.32, -0.11, 0.11, 0.32, 0.52]) beam("timber", e.at(u + s, y + 0.47, 0.11), e.at(u + s, top(s), 0.11), 0.026, wood);
  for (const [h, w] of [[0.53, half], [0.72, 0.32]]) {
    for (const k of [0, 0.075]) fixtureBox(e, "timber", u, y + h + k, 0.12, 2 * w, 0.016, 0.02, 0x7d5a42);
    for (let k = 0; k < Math.round(w * 34); k++) fixtureBox(e, "timber", u - w + ((k + 0.5) * 2 * w) / Math.round(w * 34), y + h + 0.037, 0.12, 0.018, 0.06, 0.012, 0x7d5a42);
  }
  for (const [a, b] of [[-half - 0.1, -0.145], [-0.175, 0.175], [0.145, half + 0.1]]) plank("timber", e.at(u + a, top(a) + 0.02, 0.1), e.at(u + b, top(b) + 0.02, 0.1), 0.26, 0.035, 0x7d6857);
}

/** White garage door in five sections. */
function sectionalDoor(e, a, b, low, high) {
  const u = (a + b) / 2, w = b - a, shade = 0xdcdcd7;
  for (let k = 0; k < 5; k++) fixtureBox(e, "paint", u, mix(low, high, (k + 0.5) / 5), 0.03, w - 0.08, (high - low) / 5 - 0.012, 0.06, shade);
  fixtureBox(e, "paint", u, (low + high) / 2, 0.012, w - 0.04, high - low, 0.03, 0x8e8f8c);
  for (const s of [a + 0.03, b - 0.03]) fixtureBox(e, "paint", s, (low + high) / 2, 0.04, 0.07, high - low, 0.08, 0xb9b8b1);
}

/** French windows of the first floor between their shutters, windows of both sides and of the back. */
function windows() {
  const front = segment([WEST, FRONT], [JOINT, FRONT], -1), u = (x) => x - WEST;
  for (const [a, b, seed] of [[-3.95, -2.35, 3], [0.69, 2.3, 8]]) {
    const m = u((a + b) / 2), low = 59.33, wide = b - a, sill = low + 0.03;
    paneWindow(front, m, low + 1.13, wide, 2.26, { columns: 2, frame: 0x74492f, pane: 0x7b8588 });
    for (const s of [-1, 1]) openShutter(front, m + s * (wide / 2 + 0.42), low - 0.02, 0.8, 2.32);
    // Guard of turned bars between two rails, in the plane of the shutters.
    for (const [h, t] of [[0.07, 0.07], [0.22, 0.05], [0.98, 0.08]]) fixtureBox(front, "timber", m, sill + h, 0.13, wide, t, 0.07, BROWN);
    for (let k = 0; k < 12; k++) fixtureBox(front, "timber", m - wide / 2 + (wide * (k + 0.5)) / 12, sill + 0.6, 0.13, 0.055, 0.72, 0.035, 0x8a5b42);
    flowerBox(front, m, sill + 1.08, 0.22, 0.62, undefined, { box: 0x8b5a3e, seed });
  }
  for (const x of [-5.12, -0.8]) bracket(x, FRONT, 60.6);
  const west = segment([WEST, BACK], [WEST, FRONT], -1), w = (z) => z - BACK;
  for (const [z, y] of [[-10.85, 63.1], [-14, 63.1], [-10.85, 65.85], [-14, 65.85]]) {
    paneWindow(west, w(z), y, 0.95, 1.25, { columns: 2, frame: 0x54382a, pane: 0x454f55 });
    for (const s of [-1, 1]) openShutter(west, w(z) + s * 0.74, y - 0.65, 0.5, 1.3);
  }
  openGlazing(west, w(-15.3), TERRACE + 1.02, 0.95, 2.0, 0x82614b, true);
  const east = segment([EAST, BACK], [EAST, FRONT], 1);
  for (const [z, y, wide, h] of EAST_WINDOWS) {
    paneWindow(east, w(z), y, wide, h, { columns: 2, frame: 0xd07c46, pane: 0x454f55 });
    if (y > 66) for (const s of [-1, 1]) openShutter(east, w(z) + s * (wide * 0.75 + 0.06), y - h / 2, wide / 2, h, 0.095, 0x7a4334);
  }
  // Downpipe of the west gutter.
  const pipe = [[-6.86, 67.25, -8.6], [WEST - 0.07, 66.3, FRONT - 0.15], [WEST - 0.07, ground(WEST - 0.07, FRONT - 0.15) - 0.05, FRONT - 0.15]];
  for (let k = 1; k < pipe.length; k++) beam("zinc", pipe[k - 1], pipe[k], 0.045, 0x8d9496, true);
}

/** Leaf of a shutter folded back on the wall: four boards and two battens. */
function openShutter(e, u, low, w, h, d = 0.05, shade = 0x8d5f49) {
  for (let k = 0; k < 4; k++) fixtureBox(e, "freshTimber", u - w / 2 + (w * (k + 0.5)) / 4, low + h / 2, d, w / 4 - 0.006, h, 0.05, color(shade).multiplyScalar(0.9 + 0.07 * ((k * 7) % 4)));
  for (const t of [0.17, 0.52, 0.85]) fixtureBox(e, "freshTimber", u, low + h * t, d + 0.035, w - 0.04, 0.09, 0.025, color(shade).multiplyScalar(0.9));
}

/** Bracket of a balcony: post against the wall, brace and arm. */
function bracket(x, z, low, arm = 61.98) {
  const wood = 0xb87850;
  beam("freshTimber", at(x, z + 0.1, low), at(x, z + 0.1, arm - 0.1), 0.2, wood);
  beam("freshTimber", at(x, z, arm), at(x, -8.2, arm), 0.2, wood, false, 0.22);
  beam("freshTimber", at(x, z + 0.14, low + 0.35), at(x, -8.45, arm - 0.08), 0.18, wood);
}

/** First floor on the east: open gallery between white walls, over the granite. */
function loggia() {
  const { batches } = getBuildingContext(), REAR = -10.5, FLOOR = 59.17, CEILING = 61.9, EDGE = -8.3, PIER = 0.22, white = [99, "plaster", LIME], high = () => CEILING + 0.05;
  const rear = wall([JOINT, REAR], [EAST - PIER, REAR], -1, high, all(white), { foot: FLOOR });
  wall([JOINT, REAR], [JOINT, FRONT], 1, high, all(white), { foot: FLOOR });
  wall([EAST - PIER, REAR], [EAST - PIER, FRONT], -1, high, all(white), { foot: FLOOR });
  wall([EAST - PIER, FRONT], [EAST, FRONT], -1, () => 62, all(white), { foot: 58.98 });
  polygonSurface([[JOINT, FRONT], [EAST - PIER, FRONT], [EAST - PIER, REAR], [JOINT, REAR]], batches.plaster, color(LIME), () => CEILING, true);
  // Concrete slab, its white edge on the road.
  const slab = [[3.45, EDGE], [EAST, EDGE], [EAST, FRONT], [3.45, FRONT]];
  polygonSurface([[3.45, EDGE], [EAST, EDGE], [EAST, FRONT], [EAST - PIER, FRONT], [EAST - PIER, REAR], [JOINT, REAR], [JOINT, FRONT], [3.45, FRONT]], batches.plaster, color(0xa79f92), () => FLOOR);
  polygonSurface(slab, batches.plaster, color(LIME), () => 58.98, true);
  for (const [a, b, o] of [[slab[0], slab[1], -1], [slab[3], slab[0], -1], [slab[1], slab[2], -1]]) wall(a, b, o, () => FLOOR + 0.05, all(white), { foot: 58.98 });
  for (const [a, b] of [[4.7, 6.15], [7.55, 9], [10.55, 11.95]]) {
    closedShutters(rear, (a + b) / 2 - JOINT, FLOOR + 1.17, b - a, 2.3, 0xe6b777);
    for (const h of [0.45, 1.95]) fixtureBox(rear, "paint", (a + b) / 2 - JOINT, FLOOR + h, 0.112, b - a - 0.1, 0.045, 0.012, 0x24211f);
  }
  boardedGuard([3.5, EDGE + 0.05], [EAST - 0.03, EDGE + 0.05], FLOOR, 0xa5694a, { seed: 5, low: () => 0.03, step: 0.235 });
  boardedGuard([3.5, FRONT], [3.5, EDGE + 0.05], FLOOR, 0xa5694a, { seed: 1, low: () => 0.03, step: 0.235 });
  boardedGuard([EAST - 0.03, EDGE + 0.05], [EAST - 0.03, FRONT], FLOOR, 0xa5694a, { seed: 2, low: () => 0.03, step: 0.235 });
  // Braces against the back wall, under the posts of the balconies.
  for (const x of [3.62, 7.14, 10.42, 13.05]) bracket(x, x < JOINT ? FRONT : REAR, 60.35, 61.8);
}

/** Guard of rough boards outside its rails, their feet at `low` under the floor; no rail across the posts. */
function boardedGuard(a, b, floor, shade, { seed = 0, low, step = 0.21, high = 1.02 }) {
  const e = segment(a, b, -1), n = Math.max(1, Math.round(e.len / step)), wide = e.len / n;
  for (let k = 0; k < n; k++) {
    const i = k + seed, u = wide * (k + 0.5), foot = floor - low(u / e.len, i), top = floor + high - 0.05, tone = color(shade).multiplyScalar(0.8 + 0.36 * (((i * 11 + 5) % 7) / 6)), w = wide * (0.72 + 0.1 * (((i * 5) % 6) / 5));
    fixtureBox(e, "timber", u, (foot + top) / 2, 0.055, w, top - foot, 0.028, tone);
  }
  for (const h of [0.2, 0.8]) beam("timber", e.at(0, floor + h, 0), e.at(e.len, floor + h, 0), 0.05, 0x6d452f, false, 0.09);
  beam("timber", e.at(0, floor + high, 0.03), e.at(e.len, floor + high, 0.03), 0.15, 0x7b5038, false, 0.045);
}

/**
 * The left and the right board of a pair, sawn along their joint: crown, slot with three beads, heart, cross (V0HAc4).
 * SAWN: depth of the cut in each board, in metres, and height over that of the board.
 */
const PAIRED = 0.215, SAWN = [
  [0, 0.04], [0.011, 0.045], [0.011, 0.088], [0.032, 0.1], [0.011, 0.114], [0.011, 0.165], [0, 0.185], [0, 0.25], [0.03, 0.285], [0.056, 0.335], [0.054, 0.365], [0.036, 0.385], [0.012, 0.366], [0.01, 0.455], [0.028, 0.47],
  [0.01, 0.486], [0.01, 0.565], [0.028, 0.58], [0.01, 0.596], [0.01, 0.675], [0.028, 0.69], [0.01, 0.706], [0.01, 0.8], [0.032, 0.822], [0.06, 0.9], [0.032, 0.87], [0.014, 0.93], [0, 0.945],
];
function heartBoards() {
  return [1, -1].map((s) => sawnBoard(new T.Shape([[-0.5, -0.5], [0.5, -0.5], ...SAWN.map(([d, t]) => [0.5 - d / PAIRED, t - 0.5]), [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => new T.Vector2(s * x, y)))));
}

/** Guard of the upper galleries: boards in pairs, a gap of a few centimetres between two pairs. */
function pairedGuard(a, b, floor, shade, boards, seed) {
  const e = segment(a, b, -1), n = Math.max(1, Math.round(e.len / 0.51)), pitch = e.len / n, foot = floor - 0.12, top = floor + 0.97;
  for (let k = 0; k < 2 * n; k++) {
    const i = k + seed, u = pitch * ((k >> 1) + 0.5) + (k % 2 ? 0.5 : -0.5) * (PAIRED + 0.003), [x, , z] = e.at(u, 0, 0.055);
    object(boards[k % 2], "freshTimber", x, (foot + top) / 2, z, PAIRED, top - foot, 0.028, e.yaw, color(shade).multiplyScalar(0.84 + 0.3 * (((i * 11 + 5) % 7) / 6)));
  }
  guardRails(e, floor, 1.02);
}

function guardRails(e, floor, high) {
  // The first size of a level beam is its height along x, its width along z.
  const lying = (wide, tall) => (Math.abs(e.along[0]) > 0.7 ? [tall, wide] : [wide, tall]);
  const rail = (mat, y, d, shade, [first, second]) => beam(mat, e.at(0, y, d), e.at(e.len, y, d), first, shade, false, second);
  for (const h of [0.2, 0.8]) rail("freshTimber", floor + h, 0, 0x99603f, lying(0.05, 0.09));
  rail("timber", floor + high, 0.03, 0x6b4636, lying(0.15, 0.045));
}

/** Floor of a gallery seen from the street: short boards from the wall to the edge, on beams that run along the front. */
function galleryFloor(a, b, edge, level) {
  const n = Math.round((b - a) / 0.2), wide = (b - a) / n;
  for (let k = 0; k < n; k++) {
    const x = a + wide * (k + 0.5);
    plank("freshTimber", at(x, FRONT, level - 0.02), at(x, edge, level - 0.02), wide - 0.012, 0.04, color(0xa56a3e).multiplyScalar(0.72 + 0.4 * (((k * 5) % 7) / 6)));
  }
  for (const z of [FRONT + 0.4, edge - 0.09]) beam("freshTimber", at(a, z, level - 0.12), at(b, z, level - 0.12), 0.16, 0x9a5f36, false, 0.1);
}

/** Three galleries one above the other between posts that carry the edge of the roof. */
function balconies(roof) {
  const { batches } = getBuildingContext(), EDGE = -8.02, POSTS = [-5.38, -2.48, 0.63, 3.79, 7.14, 10.42, 13.5], hearts = heartBoards();
  const arch = (posts) => (t, i) => { const x = mix(posts[0], posts.at(-1), t), k = Math.max(1, posts.findIndex((p) => p > x)), [a, b] = [posts[k - 1], posts[k] ?? posts[k - 1] + 3], s = Math.min(1, Math.max(0, (x - a) / (b - a))); return 0.3 - 0.13 * Math.sin(Math.PI * s) + 0.02 * ((i * 7) % 3); };
  const first = 62.26, middle = 65.0, last = 67.77;
  for (const [level, a, b] of [[first, -5.55, 13.68], [middle, POSTS[0], POSTS[6]], [last, POSTS[1], POSTS[5]]]) galleryFloor(a, b, EDGE - 0.02, level);
  // First gallery: old streaked boards on the west, new honey boards sawn in arches on the east.
  boardedGuard([-5.5, EDGE], [3.62, EDGE], first, 0x8d5a3e, { seed: 3, low: (_t, i) => 0.13 + 0.05 * ((i * 7) % 3), step: 0.19 });
  boardedGuard([3.62, EDGE], [13.64, EDGE], first, HONEY, { seed: 9, low: arch([3.62, 7.14, 10.42, 13.64]), step: 0.225 });
  boardedGuard([-5.5, FRONT], [-5.5, EDGE], first, 0x8d5a3e, { seed: 1, low: () => 0.15, step: 0.19 });
  boardedGuard([13.64, EDGE], [13.64, FRONT], first, HONEY, { seed: 4, low: () => 0.22, step: 0.225 });
  // Upper galleries, bay by bay between the posts, whose carved feet hang under the lower one.
  const tone = (x) => (x < 1 ? 0x94592f : x < 4 ? 0xa86a38 : LARCH);
  for (const [level, posts] of [[middle, POSTS], [last, POSTS.slice(1, 6)]]) {
    for (let k = 1; k < posts.length; k++) pairedGuard([posts[k - 1] + 0.09, EDGE], [posts[k] - 0.09, EDGE], level, tone(posts[k]), hearts, k * 5);
    for (const x of [posts[0], posts.at(-1)]) pairedGuard(x < 4 ? [x, FRONT] : [x, EDGE - 0.09], x < 4 ? [x, EDGE - 0.09] : [x, FRONT], level, tone(x), hearts, 2);
  }
  for (const x of POSTS) {
    beam("freshTimber", at(x, EDGE, 64.62), at(x, EDGE, roof(x, EDGE) - 0.12), 0.18, 0xad6632);
    // Two beams that hold each gallery clasp the post.
    for (const level of [middle, last]) if (roof(x, EDGE) > level + 1.2) for (const s of [-0.13, 0.13]) beam("freshTimber", at(x + s, FRONT, level - 0.28), at(x + s, EDGE + 0.17, level - 0.28), 0.08, 0xa5622f, false, 0.16);
    // Foot cut to a point.
    const ring = [[-0.09, -0.09], [-0.09, 0.09], [0.09, 0.09], [0.09, -0.09]].map(([a, b]) => at(x + a, EDGE + b, 64.62));
    ring.forEach((p, k) => batches.freshTimber.tri(p, at(x, EDGE, 64.5), ring[(k + 1) % 4], color(0xad6632), [[0, 1], [0.5, 0], [1, 1]]));
  }
  // Beam from post to post under the lining of the eaves; it breaks where the hip begins.
  const line = [...POSTS, ...hipEnds(roof)].sort((a, b) => a - b), under = (x) => at(x, EDGE, roof(x, EDGE) - 0.21);
  for (let k = 1; k < line.length; k++) beam("freshTimber", under(line[k - 1]), under(line[k]), 0.2, 0xad6632, false, 0.14);
  // Glazed doors of the three floors.
  const front = segment([WEST, FRONT], [EAST, FRONT], -1), u = (x) => x - WEST;
  for (const [level, most, spans] of [[first, 64.45, [[-3.92, -2.67], [0.63, 2.2], [4.9, 6.1], [7.25, 8.47], [10.2, 11.5]]], [middle, 67.2, [[-3.92, -2.95], [-0.05, 1.15], [2, 3.1], [5, 6.2], [8, 9.2], [11, 12.1]]], [last, 69.75, [[-0.9, 0.25], [1.4, 2.5], [4.9, 6.1], [8.1, 9.2]]]]) {
    for (const [a, b] of spans) {
      // Lower under the slopes of the roof.
      const top = Math.min(most, roof(a, FRONT) - 0.3, roof(b, FRONT) - 0.3);
      openGlazing(front, u((a + b) / 2), (level + 0.04 + top) / 2, b - a, top - level - 0.04, 0x70452f, true);
      if (level === first) for (const s of [a - 0.42, b + 0.42]) openShutter(front, u(s), level + 0.05, 0.62, top - level - 0.05);
    }
  }
}

/** Straight concrete stair along the front, up to the landing of the terrace: smooth underside, one round post, planks on the street side. */
function stair() {
  const { batches } = getBuildingContext(), LOW = -2.98, HIGH = -7, Z = -8.55, half = 0.5, foot = ground(LOW + 0.2, Z), count = 17, rise = (TERRACE - foot) / count, wide = (LOW - HIGH) / (count - 1);
  const grey = color(0xb9b5aa), pale = color(0xd9d6ce), nosing = (x) => foot + rise + ((LOW - x) * rise) / wide, soffit = (x) => nosing(x) - 0.36;
  const ring = (x0, x1) => [[x0, Z - half], [x1, Z - half], [x1, Z + half], [x0, Z + half]];
  for (let k = 0; k < count - 1; k++) {
    const x1 = LOW - wide * k, x0 = x1 - wide, y = foot + rise * (k + 1);
    polygonSurface(ring(x0, x1), batches.plaster, grey, () => y);
    facadePanel(segment([x1, Z - half], [x1, Z + half], 1), "plaster", 0, 2 * half, y - rise - (k ? 0 : 0.1), y - rise - (k ? 0 : 0.1), y, y, grey);
    for (const [z, side] of [[Z + half, -1], [Z - half, 1]]) facadePanel(segment([x0, z], [x1, z], side), "plaster", 0, wide, soffit(x0), soffit(x1), y, y, pale);
  }
  polygonSurface(ring(HIGH, LOW), batches.plaster, pale, soffit, true);
  const post = -4.9;
  beam("plaster", at(post, Z - 0.1, ground(post, Z - 0.1) - 0.1), at(post, Z - 0.1, soffit(post) + 0.2), 0.11, 0xd4d1ca, true);
  plankGuard([HIGH, Z + half + 0.03], [LOW, Z + half + 0.03], TERRACE + rise * 0.5, foot + rise * 0.5, { orientation: -1, below: 0.3, tone: 0x8d654f, seed: 2 });
}

/** Wing behind the house, lower, down to the garden. */
function rearWing() {
  const { geo } = getBuildingContext(), prof = roofProfileShape(geo.roofProfiles.yodineRear, { left: 0.43, right: 0.43, back: 0.43, front: 0.26 }), ring = prof.ring, edges = [];
  const turn = Math.sign(signedArea(ring));
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], e = segment(a, b, turn), split = 61.03, foot = (q) => Math.min(split, ground(q[0], q[1]) - 0.2);
    facadePanel(e, "plaster", 0, e.len, foot(a), foot(b), split, split, color(LIME));
    facadePanel(e, "timber", 0, e.len, split, split, a[2], b[2], color(0x7a523a));
    edges.push(e);
  }
  const back = edges.filter((e) => e.normal[1] < -0.9);
  for (const e of back) if (e.len > 2) paneWindow(e, e.len / 2, 67.0, 0.93, 1.25, { columns: 2, frame: 0x6d4a38, pane: 0x454f55 });
  addProfileRoof(prof, "zinc", color(SHEET));
}

/** Climbing rose in its stone tub against the pier, up to the corner of the gallery (q8Vq25, jtmMMu, V0HAc4). */
function roseTub() {
  const x = 13.02, z = -8.78, y = ground(x, z), top = y + 0.5;
  box("aged", x, y + 0.2, z, 0.76, 0.6, 0.42, 0, 0xb4b1a8);
  box("rock", x, top - 0.015, z, 0.66, 0.05, 0.32, 0, 0x5b4c3c);
  const stems = [[[x, top, z], [x - 0.04, 57.7, z - 0.1], [x + 0.08, 58.6, -8.42], [x + 0.2, 59.2, -8.16], [x + 0.1, 60.1, -8.16]], [[x + 0.06, top, z], [x + 0.14, 57.9, z - 0.05], [x + 0.3, 58.8, -8.4], [x + 0.46, 59.4, -8.3], [x + 0.46, 60.05, -8.45]]];
  for (const stem of stems) for (let k = 1; k < stem.length; k++) beam("timber", stem[k - 1], stem[k], 0.026 - 0.004 * k, 0x7a6048, true);
  const leaves = { tones: [0x5d7a34, 0x738a3e, 0x4c6a2e, 0x8a8a3c, 0x9a6a3a], size: 0.075, perMetre: 300, spread: 0.85, deep: 0.3 };
  const guard = segment([12, -8.2], [EAST, -8.2], -1), side = segment([EAST, FRONT], [EAST, -8.2], 1), pier = segment([12, -8.8], [EAST, -8.8], -1), u = (v) => v - 12;
  climber(guard, [[[u(x + 0.2), 58.95], [u(x + 0.05), 59.6], [u(x - 0.1), 60.15]], [[u(x + 0.25), 59.1], [u(x - 0.35), 59.35]]], { ...leaves, seed: 5 });
  climber(side, [[[0.75, 58.9], [0.6, 59.5], [0.5, 60.1]]], { ...leaves, spread: 0.7, seed: 77 });
  climber(pier, [[[u(x), top + 0.05], [u(x), 57.7], [u(x + 0.08), 58.7]]], { ...leaves, perMetre: 60, spread: 0.34, deep: 0.2, seed: 140 });
}

/**
 * Timber garage against the east wall, on a base of concrete blocks, under one slope of rusty sheet that falls to the bank
 * (q8Vq25, jtmMMu; roof on the LiDAR). Two leaves hung from a rail slide one before the other: the way in stays open on the left.
 */
function annex() {
  const { batches } = getBuildingContext(), [x0, x1, x2, zf, zb] = [EAST, 18.7, 19.2, -10, -17.6], gf = ground(x0 + 1, zf + 0.25), HEAD_RAIL = 59.2, IN = -13.4;
  const height = (_x, z) => 60.08 + 0.13 * (z - zf), WAIST = 58.9, base = [[gf + 0.72, "limed", 0xd8d0bc], [WAIST, "block", 0xf6efdf], [99, "timber", 0x5a3526]];
  // In short lengths: the foot follows the bank behind it.
  const bands = Array.from({ length: 9 }, (_v, k) => [k === 8 ? 99 : k + 1, base]), red = 0x8d4f36;
  const front = wall([x0, zf], [x1, zf], -1, height, all([99, "timber", red]), { foot: HEAD_RAIL });
  for (let k = 0; k < 24; k++) fixtureBox(front, "timber", ((x1 - x0) * (k + 0.5)) / 24, 59.66, 0.014, 0.05, 0.72, 0.028, color(red).multiplyScalar(0.86 + 0.3 * (((k * 7) % 5) / 4)));
  wall([x2, zb], [x1, zf], 1, height, bands);
  // Lane side: red boards from the blocks to the roof, ends of three purlins.
  const side = segment([x2, zb], [x1, zf], 1), over = (u) => height(0, zb + ((zf - zb) * u) / side.len) - 0.02;
  waneyBoards(side, 0, side.len, () => WAIST - 0.02, over, color(0xb0623a).multiplyScalar(1.5), { wave: 0.002, jag: 0.03, pitch: 0.16, seed: 9, foot: 0x6e4028 });
  for (const u of [1.6, 3.9, 6.3]) beam("timber", side.at(u, over(u) - 0.1, -0.1), side.at(u, over(u) - 0.1, 0.17), 0.13, 0x8a6a50);
  wall([x0, zb], [x2, zb], 1, height, bands);
  // Way in: concrete of the house, dark inside.
  const deep = segment([x0, IN], [x0 + 3, IN], -1), left = segment([x0 + 0.02, IN], [x0 + 0.02, zf], 1), right = segment([x0 + 3, IN], [x0 + 3, zf], -1);
  facadePanel(left, "aged", 0, left.len, 56.2, 56.2, HEAD_RAIL, HEAD_RAIL, color(0xa8a194));
  facadePanel(deep, "timber", 0, deep.len, 56.2, 56.2, HEAD_RAIL, HEAD_RAIL, color(0x33271f));
  facadePanel(right, "timber", 0, right.len, 56.2, 56.2, HEAD_RAIL, HEAD_RAIL, color(0x33271f));
  polygonSurface([[x0, zf], [x0 + 3, zf], [x0 + 3, IN], [x0, IN]], batches.timber, color(0x4a382c), () => HEAD_RAIL, true);
  // Leaves: dark at the top, bleached by the rain at the foot.
  const tones = [0xc4b496, 0x4e2a1c], low = () => gf + 0.04, high = () => HEAD_RAIL - 0.02;
  for (const [a, b, d, seed] of [[1.2, 3.86, 0.11, 11], [3.7, x1 - x0 + 0.02, 0.05, 47]]) {
    fixtureBox(front, "timber", (a + b) / 2, (gf + HEAD_RAIL) / 2 + 0.03, d - 0.04, b - a - 0.02, HEAD_RAIL - gf - 0.08, 0.03, 0x4d3527);
    weatheredBoards(front, a, b, low, high, tones, { width: 0.13, depth: d, seed, dry: 0.72, wet: [0.2, 0.12], batch: "freshTimber" });
  }
  for (const [u, d] of [[2.74, 0.135], [4.0, 0.075]]) signBoard("fadedNoParking", front, u, gf + 1.45, d, { scale: 0.44 });
  // Rail and its brackets.
  beam("freshTimber", front.at(-0.02, HEAD_RAIL + 0.03, 0.13), front.at(x1 - x0 + 0.12, HEAD_RAIL + 0.03, 0.13), 0.07, 0xb9a88a, false, 0.06);
  for (const u of [0.62, 1.34, 1.78, 2.62, 3.05, 4.55]) fixtureBox(front, "zinc", u, HEAD_RAIL + 0.13, 0.12, 0.05, 0.16, 0.05, 0xb9b8ae);
  const corners = [[x0, zf + 0.22], [x1 + 0.2, zf + 0.22], [x2 + 0.2, zb - 0.25], [x0, zb - 0.25]], cover = (x, z) => height(x, z) + 0.05;
  polygonSurface(corners, batches.rustedZinc ?? batches.zinc, color(0x8f6a5a), cover);
  polygonSurface(corners, batches.timber, color(0x7a5a4a), (x, z) => cover(x, z) - 0.05, true);
  const p = ([x, z], drop = 0.05) => [x, cover(x, z) - drop, z];
  beam("paint", p(corners[0], 0.15), p(corners[1], 0.15), 0.18, 0x8f9897, false, 0.03);
  for (const k of [1, 2]) beam("paint", p(corners[k]), p(corners[k + 1]), 0.15, 0xa3aba9, false, 0.04);
}
