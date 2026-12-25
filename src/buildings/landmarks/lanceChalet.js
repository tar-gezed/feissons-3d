// Chalet above the bend of the D89B: brown boards on a stone ground floor, two long balconies whose boards are sawn with lances, garages of
// upright boards, terrace on the valley side with its stone pillar and its stair. Roof from the IGN LiDAR; walls and openings from eight Street
// View panoramas (October 2024) solved on it: rOtLvX, 9Eurrm and ddJnDV on the drive, NzDP1L and Kj05x7 on the valley side, 99ikw8, PEJ0tc, MZWWl0.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { FRONT, HOLD, LANDING, lanceChaletAt, STAIR_SIDE, TERRACE, YARD } from "../../world/lanceChalet.js";
import { climber, closedShutters, glazedShutters, openShutters } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { beam, fixtureBox, object, openGlazing, paneWindow, sawnBoard, setDoor, setWindow } from "../primitives.js";
import { roofStack, roofWindow, snowStops } from "../roofFittings.js";
import { rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { slab } from "./boardedValley.js";
import { pipe, scalloped } from "./heartChalet.js";
import { addMeadowShed } from "./meadowShed.js";

const STONES = 0xa79f92, TILES = 0x656c71, GLASS = 0x5b666e, CONCRETE = 0x9c9d99;
const BOARDS = 0xa06a4a, WOOD = 0xb87c52, SHUTTERS = 0x9c6244, GUARD = 0x82604a, SILL = 0x8d8175, GARAGE = 0x8a5f4c, STEEL = 0x45423e, BEAMS = 0x8a5a42, RAIL = 0x7d5c48;
/** North, south and back walls, ridge; floors and top of the stone. */
const NORTH = 1.12, SOUTH = 12.07, BACK = 0.66, RIDGE = 4.94, BASE = 35.32, FLOOR = 35.52, UPPER = 38.38;
const EDGE = 10.95, LOFT = 10.5;

const north = (u) => 39.8386 + 0.4081 * u, south = (u) => 44.11 - 0.456 * u, roof = (u) => Math.min(north(u), south(u)), under = (u) => roof(u) - 0.1;
const kit = houseKit(lanceChaletAt), point = (u, v, y) => { const [x, z] = lanceChaletAt(u, v); return [x, y, z]; };
const wood = (shade, k) => color(shade).multiplyScalar(0.86 + 0.06 * ((k * 7) % 5));

/** Half gap between two boards of the guards, from the top: a small diamond, a lance on a bead, another diamond. */
const LANCE = [[0, 0], [0.02, 0], [0.055, 0.07], [0.09, 0], [0.19, 0], [0.42, 0.2], [0.48, 0.15], [0.5, 0.04], [0.53, 0.17], [0.57, 0.2], [0.61, 0.15], [0.635, 0.03], [0.68, 0.12], [0.73, 0], [1, 0]];
const lance = sawnBoard(new T.Shape([...LANCE.map(([y, d]) => [0.5 - d, 0.5 - y]), ...LANCE.slice().reverse().map(([y, d]) => [d - 0.5, 0.5 - y])].map((p) => new T.Vector2(...p))));

/** Guard of sawn boards between posts, on the weathered plank that edges the floor. */
function guard(e, a, b, floor, d, bays) {
  const run = b - a, yaw = Math.atan2(e.normal[0], e.normal[1]), n = Math.round(run / 0.145), pitch = run / n;
  for (let k = 0; k < n; k++) { const [x, y, z] = e.at(a + pitch * (k + 0.5), floor + 0.48, d); object(lance, "timber", x, y, z, pitch - 0.002, 0.8, 0.024, yaw, wood(GUARD, k)); }
  for (const h of [0.17, 0.81]) fixtureBox(e, "timber", (a + b) / 2, floor + h, d - 0.04, run, 0.07, 0.05, GUARD);
  fixtureBox(e, "timber", (a + b) / 2, floor + 0.915, d - 0.01, run + 0.08, 0.05, 0.13, SILL);
  for (let k = 0; k <= bays; k++) fixtureBox(e, "timber", mix(a + 0.03, b - 0.03, k / bays), floor + 0.36, d - 0.085, 0.08, 1.04, 0.07, BEAMS);
  fixtureBox(e, "timber", (a + b) / 2, floor - 0.08, d + 0.01, run + 0.06, 0.2, 0.05, SILL);
}

function balcony(f, a, b, edge, floor, bays) {
  const depth = edge - FRONT, from = a - NORTH, to = b - NORTH;
  slab(f, from, to, depth - 0.03, floor, 0.17);
  guard(f, from, to, floor, depth, bays);
  for (const [u, orient] of [[a, -1], [b, 1]]) { const e = kit.side([u, FRONT], [u, edge], orient); guard(e, 0.02, depth - 0.05, floor, 0, 1); }
}

/** Window or window door in its wooden frame. */
function glazed(e, a, b, low, high, { door = false, columns = 2 } = {}) {
  const u = (a + b) / 2, y = (low + high) / 2;
  if (door) openGlazing(e, u, y, b - a - 0.14, high - low - 0.07, WOOD, true); else paneWindow(e, u, y, b - a - 0.14, high - low - 0.14, { columns, frame: WOOD, pane: GLASS });
}
function shuttered(e, a, b, low, high, options = {}) {
  glazed(e, a, b, low, high, options);
  glazedShutters(e, (a + b) / 2, (low + high) / 2, b - a - 0.14, high - low - 0.14, SHUTTERS);
}

/** Twin tilting doors of narrow upright boards, each in its dark steel frame under a cast lintel. */
const GARAGES = [[2.38, 4.8], [8.99, 11.41]], GARAGE_TOP = 34.88;
function garage(e, a, b) {
  const u = (a + b) / 2, y = (YARD + GARAGE_TOP) / 2, tall = GARAGE_TOP - YARD, from = a + 0.07, run = b - a - 0.14, n = Math.round(run / 0.115), wide = run / n;
  setWindow(e, u, y, b - a, tall, 0, 0.14, [() => {
    fixtureBox(e, "timber", u, y, 0.012, b - a, tall, 0.02, color(GARAGE).multiplyScalar(0.4));
    for (const x of [a + 0.035, b - 0.035]) fixtureBox(e, "paint", x, y, 0.045, 0.07, tall, 0.07, STEEL);
    fixtureBox(e, "paint", u, GARAGE_TOP - 0.035, 0.045, run, 0.07, 0.07, STEEL);
    for (let k = 0; k < n; k++) fixtureBox(e, "timber", from + wide * (k + 0.5), y - 0.03, 0.034, wide - 0.008, tall - 0.09, 0.02, wood(GARAGE, k));
    fixtureBox(e, "iron", u, YARD + 0.72, 0.055, 0.13, 0.05, 0.03, 0x2f2f2e);
  }, null]);
  fixtureBox(e, "plaster", u, GARAGE_TOP + 0.12, 0.012, b - a + 0.44, 0.24, 0.05, CONCRETE);
}

function walls() {
  const skin = all([BASE, "masonry", STONES], [99, "timber", BOARDS]), u = (x) => x - NORTH, v = (s) => s - BACK;
  const f = kit.wall([NORTH, FRONT], [SOUTH, FRONT], -1, under, skin, { foot: YARD - 0.3, ridge: RIDGE });
  const n = kit.wall([NORTH, BACK], [NORTH, FRONT], -1, under, skin, { foot: YARD - 0.3 });
  const s = kit.wall([SOUTH, BACK], [SOUTH, FRONT], 1, under, skin, { foot: YARD - 0.3 });
  const b = kit.wall([NORTH, BACK], [SOUTH, BACK], 1, under, skin, { foot: 34.6, ridge: RIDGE });
  // Beams between the storeys, posts of the corners.
  for (const [from, to] of [[NORTH, 2.4], [7.25, SOUTH]]) fixtureBox(f, "timber", u((from + to) / 2), 38.2, 0.04, to - from, 0.2, 0.08, BEAMS);
  fixtureBox(n, "timber", n.len / 2, 38.2, 0.04, n.len, 0.2, 0.08, BEAMS);
  fixtureBox(b, "timber", u(5.6), 38.2, 0.04, 8.9, 0.2, 0.08, BEAMS);

  for (const [from, to] of [[2.76, 3.84], [5.82, 6.86]]) shuttered(f, u(from), u(to), FLOOR + 0.02, 37.6, { door: true });
  for (const [from, to] of [[3.38, 4.26], [5.52, 6.4]]) glazed(f, u(from), u(to), UPPER + 0.02, 40.32, { door: true });
  glazed(f, u(8.52), u(10.85), FLOOR + 0.02, 37.6, { door: true });
  for (const [from, to] of GARAGES) garage(f, u(from), u(to));
  // Window and glazed door of the ground floor, side by side in one frame.
  glazed(f, u(6.08), u(6.9), 34, 34.92, { columns: 1 });
  setDoor(f, u(7.55), YARD + 0.03, 0.78, 2.05, 0x7c5042);
  fixtureBox(f, "timber", u(7.03), 34.46, 0.03, 0.2, 0.92, 0.07, WOOD);
  fixtureBox(f, "plaster", u(7.55), YARD + 0.01, 0.2, 1, 0.05, 0.34, CONCRETE);
  climber(f, [[[u(8.35), YARD], [u(8.4), 34.2], [u(8.3), 35.2]], [[u(8.42), YARD], [u(8.62), 34.4], [u(8.75), 35.2]]], { tones: [0x4a6430, 0x64783c, 0x6e6a3a], size: 0.11, perMetre: 90, spread: 0.45, deep: 0.12, seed: 88 });

  // Meadow side: cellar window, windows of the floor.
  glazed(n, v(7.35), v(8.25), 34.12, 34.98);
  for (const [from, to] of [[6.85, 7.9], [3.1, 4.15]]) shuttered(n, v(from), v(to), 36.45, 37.6);

  // Terrace: door with its open shutter, wide window behind closed shutters, lantern at the corner.
  setDoor(s, v(4.6), TERRACE + 0.16, 0.9, 2.1, 0x7c4c38);
  openShutters(s, v(4.12), v(5.08), TERRACE + 0.2, 37.5, SHUTTERS, { sides: "right" });
  fixtureBox(s, "plaster", v(4.6), TERRACE + 0.07, 0.25, 1.1, 0.16, 0.5, CONCRETE);
  setWindow(s, v(3), 37.12, 1.4, 1.24, 0, 0.1, [() => closedShutters(s, v(3), 37.12, 1.4, 1.24, SHUTTERS), null]);
  fixtureBox(s, "timber", v(3), 36.46, 0.05, 1.56, 0.07, 0.12, WOOD);
  fixtureBox(s, "iron", v(9.2), 37.95, 0.1, 0.04, 0.04, 0.2, 0x35332f);
  fixtureBox(s, "glass", v(9.2), 37.77, 0.18, 0.13, 0.2, 0.13, 0xd9d6c8);
  fixtureBox(s, "iron", v(9.2), 37.89, 0.18, 0.18, 0.04, 0.18, 0x35332f);

  for (const [from, to, low, high] of [[2.6, 3.7, 36.4, 37.55], [8.2, 9.3, 36.4, 37.55], [3.4, 4.35, 38.95, 40], [5.7, 6.65, 38.95, 40]]) shuttered(b, u(from), u(to), low, high);
  return f;
}

/** Stone pillar under the eave, wall of the terrace, stair in two flights with its rails. */
function terrace() {
  rubbleWall([lanceChaletAt(12.92, 7.22), lanceChaletAt(12.92, 7.66)], { height: 2.95, width: 0.44, shade: STONES, flat: CONCRETE, seed: 881, topAt: () => 37.93 });
  rubbleWall([lanceChaletAt(SOUTH + 0.02, HOLD), lanceChaletAt(STAIR_SIDE, HOLD), lanceChaletAt(STAIR_SIDE, 8.42)], { height: 3, width: 0.32, shade: STONES, flat: CONCRETE, seed: 882, topAt: () => TERRACE + 0.05 });
  // Outer parapet: level along the landing, then rising with the steps.
  const rise = (x, z) => { const s = 0.40674 * (z - 199.9) - 0.91355 * (x - 154.9); return LANDING + 0.12 + Math.max(0, Math.min(1, (9.75 - s) / 1.3)) * (TERRACE - LANDING + 0.1); };
  rubbleWall([lanceChaletAt(15.76, 10.98), lanceChaletAt(15.76, 9.75), lanceChaletAt(15.76, 8.45), lanceChaletAt(15.76, 7.9)], { height: 1.9, width: 0.26, shade: STONES, flat: CONCRETE, seed: 883, topAt: rise });
  const stone = { foot: YARD - 0.4 }, level = () => LANDING - 0.05;
  kit.wall([14.64, EDGE], [15.64, EDGE], -1, level, all([99, "masonry", STONES]), stone);
  castSlab(point, [[14.64, 9.86], [15.64, 9.86], [15.64, EDGE + 0.03], [14.64, EDGE + 0.03]], () => LANDING, LANDING - 0.11, 0xada79b);
  const [x0, z0] = lanceChaletAt(14.66, 10.42), [x1, z1] = lanceChaletAt(11.75, 10.42), [x2, z2] = lanceChaletAt(15.17, 8.42), [x3, z3] = lanceChaletAt(15.17, 9.87);
  flight({ from: [x0, z0, LANDING], to: [x1, z1, YARD], width: 1.04, count: 10, base: YARD - 0.4 }, STONES, "masonry", "aged");
  flight({ from: [x2, z2, TERRACE + 0.02], to: [x3, z3, LANDING], width: 0.92, count: 5, base: LANDING - 0.4, flanks: false }, STONES, "masonry", "aged");
  // Rails of planks with a wavy edge, on four posts.
  const v = EDGE - 0.03, posts = [[12.15, v, 32.95], [13.65, v, 33.82], [14.72, v, LANDING], [15.6, v, LANDING], [15.6, 9.78, LANDING]];
  for (const [u, s, foot] of posts) beam("timber", point(u, s, foot - 0.1), point(u, s, foot + 0.95), 0.1, RAIL);
  for (let k = 1; k < posts.length; k++) {
    const [a, b] = [posts[k - 1], posts[k]], at = (h) => (t) => point(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) + h);
    scalloped(at(0.97), wood(RAIL, k));
    scalloped(at(0.52), wood(RAIL, k + 2));
    beam("timber", at(0.98)(0), at(0.98)(1), 0.13, RAIL, false, 0.045);
  }
}

function roofs() {
  const plan = (...points) => points.map((p) => lanceChaletAt(...p)), across = (x, z) => 0.40674 * (x - 154.9) + 0.91355 * (z - 199.9), on = (g) => (x, z) => g(across(x, z)), [W, E, N, S] = [-0.08, 13.28, -0.1, 11.06];
  roofing([[plan([W, N], [RIDGE, N], [RIDGE, S], [W, S]), on(north), "tiles", TILES], [plan([RIDGE, N], [E, N], [E, S], [RIDGE, S]), on(south), "tiles", TILES]],
    ([x, , z]) => [(0.40674 * (z - 199.9) - 0.91355 * (x - 154.9)) / 1.6, across(x, z) / 1.6], { fascia: 0x6b7176, timber: 0x98664a });
  snowStops((v, u, y) => point(u, v, y), (u) => roof(u), RIDGE, [0.2, 10.8], [0.9, 2, 9.2, 10.6, 12]);
  roofStack(lanceChaletAt(8.1, 1.75), 40.1, 41.75, 0.8, Math.atan2(-0.91355, 0.40674), 0x96918a);
  roofWindow(lanceChaletAt, 11, 5, (u) => roof(u), 1.05, 1.15);
  // Purlins and their braces under both verges; the one of the terrace rests on the pillar.
  for (const u of [0.55, NORTH + 0.1, 3, RIDGE, 7.3, 9.7, SOUTH - 0.1]) {
    const y = roof(u) - 0.3;
    beam("timber", point(u, FRONT - 0.1, y), point(u, 10.92, y), 0.17, BEAMS, false, 0.23);
    beam("timber", point(u, BACK + 0.1, y), point(u, 0.04, y), 0.17, BEAMS, false, 0.23);
    if (u > NORTH) beam("timber", point(u, FRONT + 0.02, y - 0.72), point(u, FRONT + 0.78, y - 0.1), 0.12, BEAMS, false, 0.14);
  }
  beam("timber", point(12.92, 0.04, roof(12.92) - 0.22), point(12.92, 10.92, roof(12.92) - 0.22), 0.16, 0xb97a4e, false, 0.2);
  pipe(point(-0.14, 0.3, 39.7), point(0, 0.45, 39.5), point(NORTH - 0.08, BACK + 0.12, 38.9), point(NORTH - 0.08, BACK + 0.12, 34.7));
  pipe(point(13.34, 0.3, 37.95), point(13.2, 0.45, 37.8), point(SOUTH + 0.08, BACK + 0.12, 37.3), point(SOUTH + 0.08, BACK + 0.12, TERRACE));
}

export function addLanceChalet() {
  const f = walls();
  balcony(f, 1.82, 12.48, EDGE, FLOOR, 5);
  balcony(f, 2.4, 7.25, LOFT, UPPER, 2);
  terrace();
  roofs();
  addMeadowShed();
}
