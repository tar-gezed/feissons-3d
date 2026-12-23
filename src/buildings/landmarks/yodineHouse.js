// Chalet de la Yodine, drawn from its own measures. The street front is solved on two photographs of the owner and on the
// panoramas psfAJA, V0HAc4, 2iQTcb, jtmMMu and ldxdWf (October 2024), which agree within 15 cm, the roof on the IGN LiDAR HD.
// Frame of the scene: x to the east, z to the road.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { TERRACE } from "../../world/terraceChalet.js";
import { getBuildingContext } from "../context.js";
import { closedShutters } from "../facades/helpers.js";
import { all, houseKit } from "../houseKit.js";
import { addProfileRoof, ball, beam, facadePanel, fixtureBox, flowerBox, object, openGlazing, paneWindow, panelDoor, plank, polygonSurface, roofProfileShape, segment, setDoor, signedArea } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { deck } from "./timberDecks.js";

const WEST = -5.72, EAST = 13.42, FRONT = -9.12, BACK = -19.67, JOINT = 3.9;
const BEIGE = 0xcbbb96, LIME = 0xe6e2d8, STONE = 0xb4b0a6, LARCH = 0xa87049, HONEY = 0xb98452, OLD = 0x7c4f36, BROWN = 0x7c523b, SHEET = 0xc0c7cb;
const at = (x, z, y) => [x, y, z], { wall } = houseKit((x, z) => [x, z]);

export function addYodineHouse() {
  const { geo } = getBuildingContext(), profile = geo.roofProfiles.yodine, shape = roofProfileShape(profile, 0.54, { from: 4.3, slope: 0.64 });
  const { origin: [x0, z0], across: [ax, az], depth: [bx, bz] } = profile;
  const roof = (x, z) => shape.h((x - x0) * ax + (z - z0) * az, (x - x0) * bx + (z - z0) * bz) - 0.06;
  addProfileRoof(shape, "zinc", color(SHEET));
  shell(roof);
  entrances();
  windows();
  loggia();
  balconies(roof);
  stair();
  rearWing();
  annex();
}

/** Outer walls: beige render and white render meet at the first post east of the doors, granite under the loggia. */
function shell(roof) {
  const ridge = 3.66, crest = roof(ridge, FRONT), left = ridge - (72.06 - 0.06 - crest) / 0.4424, right = ridge + (72.06 - 0.06 - crest) / 0.4189;
  const boards = [99, "timber", OLD], render = (level, shade = BEIGE) => [level, "plaster", shade];
  // The recess of the entrance and the loggia stay open; the front above them hangs on the storey floors.
  const DOORS = 1.4, ends = [WEST, DOORS, left, JOINT, right, EAST].sort((a, b) => a - b);
  for (let k = 1; k < ends.length; k++) {
    const [a, b] = [ends[k - 1], ends[k]], middle = (a + b) / 2, foot = middle < DOORS ? null : middle < JOINT ? 58.74 : 61.95;
    wall([a, FRONT], [b, FRONT], -1, roof, all(...(middle < JOINT ? [render(61.95)] : []), boards), { foot, ridge: a < ridge && ridge < b ? ridge : null });
  }
  wall([WEST, BACK], [WEST, FRONT], -1, roof, all(render(61.35), [99, "timber", 0x5f4131]));
  wall([EAST, BACK], [EAST, FRONT], 1, roof, all(render(62.1, LIME), [99, "timber", 0x9a6a44]));
  wall([WEST, BACK], [EAST, BACK], 1, roof, all(render(61.03, LIME), [99, "timber", 0x7a523a]), { ridge });
}

/** Ground floor on the road: glazed double door, recessed entrance on its step, granite with window, garage and small door. */
function entrances() {
  const { batches } = getBuildingContext(), front = segment([WEST, FRONT], [EAST, FRONT], -1), u = (x) => x - WEST, foot = (x) => ground(x, FRONT + 0.25);
  const DOOR = -1.68, sill = foot(DOOR) + 0.02;
  panelDoor(front, u(DOOR), sill, 2.24, 58.7 - sill, 0x83563d, { pane: 0xb9aeab });
  // Recess: chamfered jamb, back wall, underside of the storey above.
  const DEEP = FRONT - 0.45, JAMB = 1.72, HEAD = 58.74, step = Math.max(56.47, foot(2.4) + 0.12), recess = () => HEAD + 0.05;
  wall([1.4, FRONT], [JAMB, DEEP], -1, recess, all([99, "plaster", BEIGE]));
  const inner = wall([JAMB, DEEP], [JOINT, DEEP], -1, recess, all([99, "plaster", BEIGE])), s = (x) => x - JAMB;
  polygonSurface([[1.4, FRONT], [JOINT, FRONT], [JOINT, DEEP], [JAMB, DEEP]], batches.plaster, color(BEIGE), () => HEAD, true);
  polygonSurface([[1.6, FRONT + 0.12], [JOINT, FRONT + 0.12], [JOINT, DEEP], [JAMB, DEEP]], batches.plaster, color(0xa49e92), () => step);
  for (const [a, b, o] of [[[1.6, FRONT + 0.12], [JOINT, FRONT + 0.12], -1], [[JAMB, DEEP], [1.6, FRONT + 0.12], -1], [[JOINT, FRONT], [JOINT, FRONT + 0.12], 1]]) wall(a, b, o, () => step + 0.05, all([99, "plaster", 0xa49e92]));
  entry(inner, s(2.38), step);
  noticeHouse(inner, s(3.12), 57.9);
  fixtureBox(inner, "paint", s(3.36), 57.25, 0.09, 0.42, 0.3, 0.17, 0x6b2338);
  fixtureBox(inner, "paint", s(3.36), 57.38, 0.18, 0.34, 0.03, 0.01, 0x3d1220);
  // The menu under its small chalet roof, the board of the restaurant, the logo between the windows and the row over the doors.
  menuCase(front, u(0.43));
  for (const [name, x, y] of [["yodineLogo", -0.843, 59.9], ["yodineRestaurant", 0.4, 56.985], ["yodineSummer", -3.605, 59.015], ["yodineGite", -0.825, 59.015], ["yodineWinter", 2.0, 59.015]]) signBoard(name, front, u(x), y, 0.026, { thick: 0.022 });
  fixtureBox(front, "paint", u(-0.8), 60.58, 0.16, 0.2, 0.05, 0.14, 0x2c2d30);
  beam("paint", front.at(u(-0.8), 60.66, 0.01), front.at(u(-0.8), 60.61, 0.12), 0.025, 0x2c2d30);
  // Granite cladding.
  const masonry = [99, "masonry", STONE], SLAB = 58.98, stone = wall([JOINT, FRONT], [EAST, FRONT], -1, () => SLAB + 0.05, all(masonry)), g = (x) => x - JOINT;
  wall([JOINT, DEEP], [JOINT, FRONT], -1, () => HEAD + 0.05, all(masonry));
  paneWindow(stone, g(5.31), 58.38, 1.2, 0.64, { columns: 2, frame: 0x6f4a35, pane: 0x4b5354, sill: 0x9d978b });
  flowerBox(stone, g(5.31), 58.12, 0.15, 1.1, [0xc22f3a, 0xd8566f, 0xe0a040], { seed: 3 });
  fixtureBox(stone, "timber", g(5.45), 58.83, 0.05, 1.64, 0.2, 0.14, BROWN);
  sectionalDoor(stone, g(7.02), g(10.28), foot(8.6) + 0.02, 58.74);
  fixtureBox(stone, "timber", g(9), 58.86, 0.06, 4.2, 0.21, 0.16, BROWN);
  fixtureBox(stone, "paint", g(11.4), 58.12, 0.1, 0.42, 0.4, 0.2, 0x2f6a4a);
  fixtureBox(stone, "timber", g(11.95), 58.14, 0.1, 0.34, 0.42, 0.2, 0x8f5a3a);
  setDoor(stone, g(12.76), foot(12.76) + 0.02, 0.86, 58.66 - foot(12.76), color(0x71462f));
  fixtureBox(stone, "timber", g(12.76), 58.79, 0.06, 1.24, 0.18, 0.15, BROWN);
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
  fixtureBox(e, "paint", u, y - 0.02, 0.105, 0.24, 0.28, 0.01, 0xd8d8d4);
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
    flowerBox(front, m, sill + 1.08, 0.22, 0.62, [0xc22f3a, 0xd8566f], { box: 0x8b5a3e, seed });
  }
  for (const x of [-5.12, -0.8]) bracket(x, FRONT, 60.6);
  const west = segment([WEST, BACK], [WEST, FRONT], -1), w = (z) => z - BACK;
  for (const [z, y] of [[-10.85, 63.1], [-14, 63.1], [-10.85, 65.85], [-14, 65.85]]) {
    paneWindow(west, w(z), y, 0.95, 1.25, { columns: 2, frame: 0x54382a, pane: 0x454f55 });
    for (const s of [-1, 1]) openShutter(west, w(z) + s * 0.74, y - 0.65, 0.5, 1.3);
  }
  openGlazing(west, w(-15.3), TERRACE + 1.02, 0.95, 2.0, 0x82614b, true);
  const east = segment([EAST, BACK], [EAST, FRONT], 1);
  for (const [z, y, h] of [[-11.4, 61.2, 1.1], [-11.4, 64.3, 1.2], [-15.4, 64.3, 1.2], [-11.4, 67.1, 0.95], [-15.4, 67.1, 0.95]]) paneWindow(east, w(z), y, 0.95, h, { columns: 2, frame: 0xa5633a, pane: 0x454f55 });
  // Downpipe of the west gutter.
  const pipe = [[-6.86, 67.25, -8.6], [WEST - 0.07, 66.3, FRONT - 0.15], [WEST - 0.07, TERRACE + 0.05, FRONT - 0.15]];
  for (let k = 1; k < pipe.length; k++) beam("zinc", pipe[k - 1], pipe[k], 0.045, 0x8d9496, true);
}

/** Leaf of a shutter folded back on the wall: four boards and two battens. */
function openShutter(e, u, low, w, h) {
  for (let k = 0; k < 4; k++) fixtureBox(e, "timber", u - w / 2 + (w * (k + 0.5)) / 4, low + h / 2, 0.05, w / 4 - 0.006, h, 0.05, color(0x7e5440).multiplyScalar(0.9 + 0.07 * ((k * 7) % 4)));
  for (const t of [0.17, 0.52, 0.85]) fixtureBox(e, "timber", u, low + h * t, 0.085, w - 0.04, 0.09, 0.025, 0x744c39);
}

/** Bracket of a balcony: post against the wall, brace and arm. */
function bracket(x, z, low, arm = 61.98) {
  const wood = 0x9a5f3f;
  beam("timber", at(x, z + 0.1, low), at(x, z + 0.1, arm - 0.1), 0.2, wood);
  beam("timber", at(x, z, arm), at(x, -8.2, arm), 0.2, wood, false, 0.22);
  beam("timber", at(x, z + 0.14, low + 0.35), at(x, -8.45, arm - 0.08), 0.18, wood);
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
    closedShutters(rear, (a + b) / 2 - JOINT, FLOOR + 1.17, b - a, 2.3, 0xb98a55);
    for (const h of [0.45, 1.95]) fixtureBox(rear, "paint", (a + b) / 2 - JOINT, FLOOR + h, 0.112, b - a - 0.1, 0.045, 0.012, 0x24211f);
  }
  boardedGuard([3.5, EDGE + 0.05], [EAST - 0.03, EDGE + 0.05], FLOOR, 0x8d5638, { seed: 5, low: () => 0.03, step: 0.235 });
  boardedGuard([3.5, FRONT], [3.5, EDGE + 0.05], FLOOR, 0x8d5638, { seed: 1, low: () => 0.03, step: 0.235 });
  boardedGuard([EAST - 0.03, EDGE + 0.05], [EAST - 0.03, FRONT], FLOOR, 0x8d5638, { seed: 2, low: () => 0.03, step: 0.235 });
  // Braces against the back wall, under the posts of the balconies.
  for (const x of [3.62, 7.14, 10.42, 13.05]) bracket(x, x < JOINT ? FRONT : REAR, 60.35, 61.8);
}

/** Guard of rough boards outside its rails, their feet at `low` under the floor; no rail across the posts. */
function boardedGuard(a, b, floor, shade, { seed = 0, low, step = 0.21, high = 1.02, cut = null }) {
  const e = segment(a, b, -1), n = Math.max(1, Math.round(e.len / step)), wide = e.len / n;
  for (let k = 0; k < n; k++) {
    const i = k + seed, u = wide * (k + 0.5), foot = floor - low(u / e.len, i), top = floor + high - 0.05, tone = color(shade).multiplyScalar(0.8 + 0.36 * (((i * 11 + 5) % 7) / 6)), w = wide * (cut ? 0.985 : 0.72 + 0.1 * (((i * 5) % 6) / 5));
    if (cut) { const [x, , z] = e.at(u, 0, 0.055); object(cut, "timber", x, (foot + top) / 2, z, w, top - foot, 0.028, e.yaw, tone); }
    else fixtureBox(e, "timber", u, (foot + top) / 2, 0.055, w, top - foot, 0.028, tone);
  }
  for (const h of [0.2, 0.8]) beam("timber", e.at(0, floor + h, 0), e.at(e.len, floor + h, 0), 0.05, 0x6d452f, false, 0.09);
  beam("timber", e.at(0, floor + high, 0.03), e.at(e.len, floor + high, 0.03), 0.15, 0x7b5038, false, 0.045);
}

/** Board with half a heart sawn in each side: two neighbours draw the whole heart. */
function heartBoard() {
  const half = (s) => [[s * 0.5, 0.1], [s * 0.36, 0.14], [s * 0.2, 0.1], [s * 0.2, 0.04], [s * 0.36, -0.02], [s * 0.5, -0.07]];
  const outline = [[-0.5, -0.5], [0.5, -0.5], ...half(1).reverse(), [0.5, 0.5], [-0.5, 0.5], ...half(-1)], board = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)));
  const solid = new T.ExtrudeGeometry(board, { depth: 1, bevelEnabled: false });
  solid.translate(0, 0, -0.5);
  return solid;
}

/** Three galleries one above the other between posts that carry the edge of the roof. */
function balconies(roof) {
  const EDGE = -8.02, POSTS = [-5.38, -2.48, 0.63, 3.79, 7.14, 10.42, 13.5], hearts = heartBoard();
  const arch = (posts) => (t, i) => { const x = mix(posts[0], posts.at(-1), t), k = Math.max(1, posts.findIndex((p) => p > x)), [a, b] = [posts[k - 1], posts[k] ?? posts[k - 1] + 3], s = Math.min(1, Math.max(0, (x - a) / (b - a))); return 0.3 - 0.13 * Math.sin(Math.PI * s) + 0.02 * ((i * 7) % 3); };
  const first = 62.26, middle = 65.0, last = 67.77;
  for (const [level, a, b] of [[first, -5.55, 13.68], [middle, POSTS[0], POSTS[6]], [last, POSTS[1], POSTS[5]]]) deck((u, v, y) => [u, y, v], [a, b], [FRONT, EDGE - 0.02], level, 0x86563c);
  // First gallery: old streaked boards on the west, new honey boards sawn in arches on the east.
  boardedGuard([-5.5, EDGE], [3.62, EDGE], first, 0x8d5a3e, { seed: 3, low: (_t, i) => 0.13 + 0.05 * ((i * 7) % 3), step: 0.19 });
  boardedGuard([3.62, EDGE], [13.64, EDGE], first, HONEY, { seed: 9, low: arch([3.62, 7.14, 10.42, 13.64]), step: 0.225 });
  boardedGuard([-5.5, FRONT], [-5.5, EDGE], first, 0x8d5a3e, { seed: 1, low: () => 0.15, step: 0.19 });
  boardedGuard([13.64, EDGE], [13.64, FRONT], first, HONEY, { seed: 4, low: () => 0.22, step: 0.225 });
  // Upper galleries, bay by bay between the posts, whose carved feet hang under the lower one.
  for (const [level, posts] of [[middle, POSTS], [last, POSTS.slice(1, 6)]]) {
    for (let k = 1; k < posts.length; k++) boardedGuard([posts[k - 1] + 0.09, EDGE], [posts[k] - 0.09, EDGE], level, k > 2 ? 0xa86f47 : LARCH, { seed: k * 5, low: () => 0.12, step: 0.2, cut: hearts });
    for (const x of [posts[0], posts.at(-1)]) boardedGuard(x < 4 ? [x, FRONT] : [x, EDGE - 0.09], x < 4 ? [x, EDGE - 0.09] : [x, FRONT], level, LARCH, { seed: 2, low: () => 0.12, step: 0.2, cut: hearts });
  }
  for (const x of POSTS) {
    beam("timber", at(x, EDGE, 64.62), at(x, EDGE, roof(x, EDGE) - 0.12), 0.16, 0x7a4c34);
    ball("timber", x, 64.56, EDGE, 0.085, 0.1, 0.085, 0, 0x6d4330);
  }
  // Glazed doors of the three floors.
  const front = segment([WEST, FRONT], [EAST, FRONT], -1), u = (x) => x - WEST;
  for (const [level, top, spans] of [[first, 64.45, [[-3.92, -2.67], [0.63, 2.2], [4.9, 6.1], [7.25, 8.47], [10.2, 11.5]]], [middle, 67.2, [[-3.92, -2.95], [-0.05, 1.15], [2, 3.1], [5, 6.2], [8, 9.2], [11, 12.1]]], [last, 69.75, [[-0.9, 0.25], [1.4, 2.5], [4.9, 6.1], [8.1, 9.2]]]]) {
    for (const [a, b] of spans) {
      openGlazing(front, u((a + b) / 2), (level + 0.04 + top) / 2, b - a, top - level - 0.04, 0x70452f, true);
      if (level === first) for (const s of [a - 0.42, b + 0.42]) openShutter(front, u(s), level + 0.05, 0.62, top - level - 0.05);
    }
  }
  // Satellite dish on the middle post.
  beam("paint", at(3.79, EDGE + 0.08, 70.35), at(3.95, EDGE + 0.3, 70.45), 0.035, 0x9b9d9c);
  ball("paint", 3.98, 70.47, EDGE + 0.36, 0.34, 0.3, 0.07, 0.3, 0xcfcfca);
}

/** Straight stair along the front, up to the landing of the terrace. */
function stair() {
  const LOW = -2.98, HIGH = -7.02, Z = -8.55, half = 0.47, foot = ground(LOW + 0.2, Z), count = 17, rise = (TERRACE - foot) / count, wide = (LOW - HIGH) / (count - 1);
  for (let k = 0; k < count - 1; k++) {
    const x = LOW - wide * (k + 0.5), y = foot + rise * (k + 1);
    fixtureBox(segment([x - wide / 2, Z], [x + wide / 2, Z], -1), "timber", wide / 2, y - 0.025, 0, wide + 0.03, 0.05, 2 * half, 0x8a6a50);
  }
  for (const z of [Z - half, Z + half]) plank("timber", at(LOW + 0.12, z, foot - 0.02), at(HIGH - 0.02, z, TERRACE - 0.2), 0.05, 0.26, 0x6a4632);
  const edge = Z + half + 0.05, n = 18, level = (t) => mix(foot + rise, TERRACE, t);
  for (let k = 0; k <= n; k++) { const t = k / n, x = mix(LOW, HIGH + 0.06, t); beam("timber", at(x, edge, level(t) - 0.22), at(x, edge, level(t) + 0.92), 0.1, color(0x6d4836).multiplyScalar(0.88 + 0.07 * ((k * 5) % 4)), false, 0.03); }
  beam("timber", at(LOW + 0.05, edge - 0.03, level(0) + 0.95), at(HIGH, edge - 0.03, TERRACE + 0.95), 0.075, 0xa08a6c, true);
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

/** Timber garage against the east wall, on a base of concrete blocks, under one slope of rusty sheet (PCRS, jtmMMu). */
function annex() {
  const { batches } = getBuildingContext(), [x0, x1, zf, zb] = [EAST, 19.3, -9.4, -17.8], gf = Math.min(ground(x0 + 0.4, zf + 0.3), ground(x1, zf + 0.3)), eave = gf + 2.95, back = gf + 3.55;
  const height = (_x, z) => mix(eave, back, (zf - z) / (zf - zb)), base = [[gf + 0.85, "block", 0xb4b1a8], [99, "timber", 0x7a5a40]];
  // In short lengths: the foot follows the bank behind it.
  const bands = Array.from({ length: 9 }, (_v, k) => [k === 8 ? 99 : k + 1, base]);
  const front = wall([x0, zf], [x1, zf], -1, height, all([99, "timber", 0x7a5a40]));
  wall([x1, zb], [x1, zf], 1, height, bands);
  wall([x0, zb], [x1, zb], 1, height, bands);
  // Two wide leaves of boards hung from a rail, most of the front.
  for (const u of [2.62, 4.62]) setDoor(front, u, gf + 0.03, 1.98, 2.12, color(0x8a6749));
  fixtureBox(front, "timber", 3.62, gf + 2.24, 0.07, 4.2, 0.1, 0.08, 0xa58f74);
  const corners = [[x0, zf + 0.35], [x1 + 0.3, zf + 0.35], [x1 + 0.3, zb - 0.3], [x0, zb - 0.3]], cover = (x, z) => height(x, z) + 0.05;
  polygonSurface(corners, batches.rustedZinc ?? batches.zinc, color(0x8f6a5a), cover);
  polygonSurface(corners, batches.timber, color(0x7a5a4a), (x, z) => cover(x, z) - 0.05, true);
  const p = ([x, z]) => [x, cover(x, z) - 0.05, z];
  for (const k of [0, 1, 2]) beam("zinc", p(corners[k]), p(corners[k + 1]), 0.04, 0xa7aaa8, false, 0.14);
}
