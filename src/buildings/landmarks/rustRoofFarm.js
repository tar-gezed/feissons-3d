// Farm 160: see world/rustRoofFarm.js for the sources. Four buildings in a row under rusted sheets: a garage tower of blocks and render, a white
// house with blue shutters on the road and a boarded gallery over the lane, a low house of dark boards with a carved balcony, a barn of blocks.
import * as T from "three";
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARAGE, SLAB, YARD, YARD_EDGE, lower, upper } from "../../world/rustRoofFarm.js";
import { getBuildingContext } from "../context.js";
import { boardSkirt, boardWall, closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, fixtureBox, object, openGlazing, paneWindow, sawnBoard, setDoor } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { renderedWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { slab } from "./boardedValley.js";

const WHITE = 0xe9e3d4, GREY = 0xa9a498, BLOCK = 0xcfccc0, CEMENT = 0xa8a49a, LEDGE = 0xa7a296, STONE = 0xc4bba9;
const BOARDS = 0x856457, DARK = 0x745a4c, BLEACHED = 0xd6cbbd, OAK = 0xa06b4e, BARN_DOOR = 0x7d5a49, TERRACOTTA = 0xc98a6c, SHUTTER = 0xb9713a;
const SKY = 0x5b90bd, FADED = 0x8ba6b6, GLASS = 0x46525a, DUSK = 0x3d444a;
const STEEL = 0x8b9397;
/** Pale blue paint on wood: past white, the grain of the material is brown. */
const PALE = color(0x94c0d4).multiplyScalar(1.45), BLUE_FRAME = color(0x6fa9cc).multiplyScalar(1.4);

const linear = (points) => (x) => {
  let k = 1;
  while (k < points.length - 1 && x > points[k][0]) k++;
  const [[a, p], [b, q]] = [points[k - 1], points[k]];
  return p + ((q - p) * (x - a)) / (b - a);
};
// Roofs: tower and white house across the row, low house and barn along it.
const towerRoof = (v) => -2.8 - 0.19 * Math.abs(v - 2.1), houseRoof = (v) => Math.min(-3.2 + 0.69 * v, 1.24 - 0.66 * v);
const lowRoof = linear([[10.4, -7.25], [13.55, -6.27], [15, -5.8], [18.1, -4.5], [21, -5.7], [27, -6.9]]), barnRoof = (u) => -3.65 - 0.235 * Math.abs(u - 32.95);
const under = 0.1;

// Plan. In the upper frame: tower, white house; in the lower one: low house, its lean-to, barn.
const TOWER = [-0.5, 4.1, 0.3, 3.85], HOUSE = [4.1, 21, 0.3, 6.06], GALLERY = { floor: -6.3, out: -0.65 };
const LOW = [14.2, 27, 0.35, 10.25], LEAN = [10.7, 14.2, 8.27], BARN = [27, 37.2, 0, 9.9];
/** Road wall of the white house in the lower frame. */
const joint = (u) => 6.055 - 0.0401 * u;

const up = houseKit(upper), low = houseKit(lower);
const soil = (e, u, d = 0.5) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
const downpipe = (points, shade = STEEL) => { for (let k = 1; k < points.length; k++) beam("zinc", points[k - 1], points[k], 0.05, shade, true); };

function tower() {
  const [W, E, N, S] = TOWER, roof = (_u, v) => towerRoof(v) - under, ledge = -8.5;
  const west = up.wall([W, N], [W, S], -1, roof, [[1.05, [[-5.5, "plaster", GREY], [99, "block", BLOCK]]], [99, [[-5.95, "plaster", GREY], [99, "block", BLOCK]]]], { ridge: 2.1 });
  const road = up.wall([W, S], [E, S], -1, roof, [[2.75, [[-6.3, "plaster", GREY], [99, "block", BLOCK]]], [99, [[ledge, "plaster", GREY], [99, "block", BLOCK]]]]);
  const lane = up.wall([W, N], [E, N], 1, roof, [[3.6, [[-5.5, "plaster", GREY], [99, "block", BLOCK]]], [99, [[99, "block", BLOCK]]]]);
  // Concrete ledges: right round over the garage, short one under the blocks of the lane corner.
  fixtureBox(west, "plaster", west.len / 2, ledge, 0.1, west.len + 0.36, 0.13, 0.24, LEDGE);
  fixtureBox(road, "plaster", road.len / 2, ledge, 0.07, road.len, 0.13, 0.18, LEDGE);
  fixtureBox(lane, "plaster", 1.8, ledge, 0.07, 3.6, 0.13, 0.18, LEDGE);
  fixtureBox(west, "plaster", 0.44, -5.5, 0.08, 1.2, 0.12, 0.2, LEDGE);
  fixtureBox(lane, "plaster", 1.8, -5.5, 0.06, 3.6, 0.12, 0.16, LEDGE);
  setDoor(west, 1.72, GARAGE, 2.6, 2.36, PALE);
  for (const y of [GARAGE + 0.3, GARAGE + 2.05]) for (const s of [-1, 1]) fixtureBox(west, "paint", 1.72 + s * 0.83, y, 0.125, 0.8, 0.045, 0.02, 0xc9cfcd);
  hatch(west, 1.65, -6.85, 0.45, 0.32);
  fixtureBox(west, "plaster", 1.75, -4.3, 0.07, 1.3, 0.09, 0.2, 0xc5bfb0);
  closedShutters(west, 1.75, -4.02, 1, 0.46, 0xa9664c, { leaves: 1 });
  for (const u of [0.5, 1.42, 2.25]) hatch(road, u, -6.98, 0.45, 0.28);
  closedShutters(road, 3.55, -6.42, 1, 1.3, DARK);
  fixtureBox(road, "plaster", 3.55, -7.13, 0.07, 1.25, 0.1, 0.2, 0xc5bfb0);
  paneWindow(road, 2.35, -10.05, 1.05, 0.52, { columns: 2, frame: BLUE_FRAME, pane: DUSK });
  hatch(lane, 3.05, -4.5, 0.42, 0.9);
}

/** Opening without a window, in the shade. */
const hatch = (e, u, y, w, h) => paneWindow(e, u, y, w, h, { columns: 1, frame: 0x6f665b, pane: 0x23262a });

function whiteHouse() {
  const [W, E, N, S] = HOUSE, roof = (_u, v) => houseRoof(v) - under, white = all([99, "plaster", WHITE]);
  const road = up.wall([W, S], [E, S], -1, roof, white, { foot: SLAB - 0.6 }), x = (u) => u - W;
  up.wall([W, N], [W, S], -1, roof, white, { ridge: 3.29 });
  up.wall([E, N], [E, 1.25], 1, roof, white);
  const east = up.wall([E, 1.25], [E, S], 1, roof, white, { ridge: 3.29, foot: -6.3 });
  hatch(east, 3.9, -3.7, 0.6, 0.75);
  // Road: two rows of windows, the blue shutters folded edge to edge.
  for (const [k, u] of [5.9, 8.88, 12.45].entries()) {
    const [foot, high] = [-4.9, 1.35];
    paneWindow(road, x(u), foot + high / 2, 1.5, high, { columns: 3, frame: BLUE_FRAME, pane: GLASS, sill: 0xd8d0bd });
    openShutters(road, x(u) - 0.75, x(u) + 0.75, foot, foot + high, SKY, { panels: true });
    if (k === 2) continue;
    paneWindow(road, x(u), -8.5 + 0.7, 1.42, 1.4, { columns: 3, frame: BLUE_FRAME, pane: 0x8b9296, sill: 0xd8d0bd });
    openShutters(road, x(u) - 0.71, x(u) + 0.71, -8.5, -7.1, FADED, { panels: true });
  }
  paneWindow(road, x(15.6), -4.2, 1, 0.95, { columns: 2, frame: 0xa87a58, pane: GLASS });
  const door = 5.85, sill = SLAB + 0.36, plan = (u, v, y) => { const [px, pz] = upper(u, v); return [px, y, pz]; };
  setDoor(road, x(door), sill, 0.85, 1.92, PALE);
  castSlab(plan, [[5, S], [5, 7.35], [10.3, 7.35], [10.6, S]], () => SLAB, SLAB - 0.5, 0xc2bcac);
  castSlab(plan, [[5.35, S], [5.35, S + 0.36], [6.5, S + 0.36], [6.5, S]], () => SLAB + 0.18, SLAB - 0.02, 0xbdb6a6);
  downpipe([road.at(0.16, -3.6, 0.1), road.at(0.16, SLAB - 0.05, 0.1)], 0xb9c4c0);

  // Lane: white wall under the gallery, terracotta doors and shutters.
  const lane = up.wall([W, N], [E, N], 1, () => GALLERY.floor + 0.05, white);
  setDoor(lane, x(4.85), soil(lane, x(4.85)) + 0.05, 0.75, 1.9, color(0x8d7a69));
  for (const u of [7.6, 12]) setDoor(lane, x(u), soil(lane, x(u)) + 0.05, 0.95, 2.1, color(TERRACOTTA));
  paneWindow(lane, x(9.4), soil(lane, x(9.4)) + 1.62, 0.6, 0.62, { columns: 2, frame: TERRACOTTA, pane: DUSK, sill: 0xd8d0bd });
  for (const u of [16.6, 19.4]) closedShutters(lane, x(u), soil(lane, x(u)) + 1.5, 1.3, 1.25, 0xa87058, { panels: true });
  gallery();
}

/** Gallery of bleached boards the whole length of the lane, on brackets, right up to the eave. */
function gallery() {
  const [W, E, N] = HOUSE, { floor, out } = GALLERY, front = up.side([W, out], [E, out], 1), wood = color(OAK), { batches } = getBuildingContext();
  const boards = (e, high) => { boardWall(e, 0, e.len, () => floor - 0.16, high, BLEACHED, { width: 0.19, spread: 0.36, seed: 7 }); boardSkirt(e, [[0, e.len, floor - 0.12]], BLEACHED, { drop: 0.12, width: 0.19, depth: 0.03 }); };
  boards(front, () => houseRoof(out) - under);
  for (const [u, orient] of [[W, -1], [E, 1]]) boards(up.side([u, out], [u, N], orient), (v) => houseRoof(out + v) - under);
  const at = (u, v, y) => { const [x, z] = upper(u, v); return [x, y, z]; };
  // Floor boards seen from the lane.
  batches.timber.quad(at(W, out, floor), at(E, out, floor), at(E, N, floor), at(W, N, floor), color(0xa86f52), [[0, 0], [4, 0], [4, 1], [0, 1]]);
  beam("timber", at(W, out + 0.12, floor - 0.09), at(E, out + 0.12, floor - 0.09), 0.16, wood);
  beam("timber", at(W, N - 0.06, floor - 0.07), at(E, N - 0.06, floor - 0.07), 0.12, wood);
  for (let k = 0; k < 8; k++) {
    const u = W + 1.2 + k * 2.13;
    beam("timber", at(u, N - 0.07, floor - 0.12), at(u, N - 0.07, floor - 1.05), 0.14, wood);
    beam("timber", at(u, N - 0.02, floor - 0.24), at(u, out + 0.04, floor - 0.24), 0.13, wood);
    beam("timber", at(u, N - 0.09, floor - 0.98), at(u, out + 0.2, floor - 0.28), 0.11, wood);
  }
}

/** Board of the balcony: hearts, lozenges and drops cut out of the joints. */
const half = [[0.32, -0.5], [0.5, -0.44], [0.5, -0.38], [0.3, -0.33], [0.5, -0.27], [0.5, -0.2], [0.15, -0.03], [0.42, 0.1], [0.5, 0.14], [0.5, 0.2], [0.27, 0.26], [0.5, 0.33], [0.5, 0.5]];
const carved = sawnBoard(new T.Shape([...half, ...half.slice().reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new T.Vector2(x, y))));

function guard(e, floor, d = 0) {
  const n = Math.round(e.len / 0.165), wide = e.len / n;
  for (let k = 0; k < n; k++) { const [x, , z] = e.at(wide * (k + 0.5), 0, d); object(carved, "timber", x, floor + 0.42, z, wide - 0.004, 1.12, 0.028, e.yaw, color(BOARDS).multiplyScalar(0.88 + 0.06 * ((k * 3) % 5))); }
  fixtureBox(e, "timber", e.len / 2, floor + 1.0, d, e.len + 0.1, 0.06, 0.13, DARK);
  fixtureBox(e, "timber", e.len / 2, floor + 0.16, d - 0.05, e.len, 0.06, 0.05, DARK);
}

function lowHouse() {
  const [W, E, N, S] = LOW, roof = (u) => lowRoof(u) - under, x = (u) => u - W, line = -9.6, split = -10.12;
  const e = low.wall([W, S], [E, S], -1, roof, [
    [x(18.1), [[line, "plaster", WHITE], [99, "timber", BOARDS]]], [x(20.15), [[line, "plaster", WHITE], [99, "timber", BOARDS]]],
    [x(21), [[split, "plaster", WHITE], [99, "timber", BOARDS]]], [x(21.75), [[split, "block", BLOCK], [99, "timber", BOARDS]]], [99, [[split, "plaster", CEMENT], [99, "timber", BOARDS]]],
  ]);
  // Cover strips of the boards.
  for (let u = 0.12, k = 0; u < e.len; u += 0.2, k++) {
    const foot = u < x(20.15) ? line : split, blind = [[15.5, 16.7, -9.4, -7.05], [18.1, 19.3, -9.4, -7.05], [23.35, 24.95, -8.95, -7.6]].find(([a, b]) => u > x(a) - 0.04 && u < x(b) + 0.04), top = roof(u + W);
    for (const [a, b] of blind ? [[foot, blind[2]], [blind[3], top]] : [[foot, top]]) if (b - a > 0.1) fixtureBox(e, "timber", u, (a + b) / 2, 0.03, 0.05, b - a, 0.035, color(BOARDS).multiplyScalar(0.8 + 0.06 * ((k * 3) % 4)));
  }
  fixtureBox(e, "timber", x(17.2), -6.93, 0.05, 6, 0.16, 0.09, DARK);
  fixtureBox(e, "timber", x(23.7), -7.45, 0.05, 3.1, 0.16, 0.09, DARK);
  // Balcony and its two window doors.
  const floor = -9.4, [a, b, deep] = [15, 20.1, 1.05];
  slab(e, x(a), x(b), deep, floor, 0.19);
  guard(low.side([a, S + deep - 0.05], [b, S + deep - 0.05], -1), floor);
  guard(low.side([a + 0.04, S + 0.05], [a + 0.04, S + deep - 0.1], -1), floor);
  guard(low.side([b - 0.04, S + 0.05], [b - 0.04, S + deep - 0.1], 1), floor);
  for (const u of [16.1, 18.7]) {
    openGlazing(e, x(u), floor + 1.16, 1, 2.2, OAK, true);
    openShutters(e, x(u) - 0.565, x(u) + 0.565, floor + 0.05, floor + 2.32, SHUTTER, { panels: true });
  }
  hatch(e, x(16.7), -5.85, 0.3, 0.3);
  hatch(e, x(22.7), -7.85, 0.35, 0.5);
  paneWindow(e, x(24.15), -8.27, 1.5, 1.15, { columns: 3, frame: 0xb7a895, pane: 0xb9beba });
  // Cellar: small windows over their pale blue doors, workshop with its strip of panes.
  for (const u of [15.25, 19.7]) paneWindow(e, x(u), -10.36, 0.58, 0.36, { columns: 1, frame: BLUE_FRAME, pane: DUSK });
  for (const [u, w] of [[15.3, 0.78], [19.7, 1.5]]) setDoor(e, x(u), soil(e, x(u)) + 0.06, w, -10.87 - soil(e, x(u)) - 0.06, PALE);
  const shop = soil(e, x(22.85)) + 0.05;
  setDoor(e, x(22.85), shop, 2.15, -10.95 - shop, PALE.clone().multiplyScalar(0.8));
  for (const h of [0.28, 0.98, 1.72]) for (const s of [-1, 1]) fixtureBox(e, "paint", x(22.85) + s * 0.72, shop + h, 0.125, 0.62, 0.04, 0.02, 0xd9dad3);
  paneWindow(e, x(22.85), -10.56, 2.1, 0.62, { columns: 5, frame: OAK, pane: 0x5d6d76 });
  paneWindow(e, x(25.15), -10.72, 1.25, 0.86, { columns: 2, frame: OAK, pane: GLASS });
  downpipe([e.at(e.len - 0.05, -7.07, 0.95), e.at(e.len - 0.06, -7.75, 0.1), e.at(e.len - 0.06, soil(e, e.len - 0.1), 0.1)], 0xc3cac6);
  downpipe([e.at(-0.7, -6.36, 0.6), e.at(0.1, -7.2, 0.1), e.at(0.1, soil(e, 0.1), 0.1)], 0xb9c4c0);

  low.wall([W, LEAN[2]], [W, S], -1, roof, all([line, "plaster", WHITE], [99, "timber", DARK]));
  low.wall([E, BARN[3]], [E, S], 1, roof, all([split, "plaster", CEMENT], [99, "timber", BOARDS]));
  const lane = low.wall([21.05, N], [E, N], 1, roof, all([99, "block", 0xd4d1c6]));
  setDoor(lane, 2.15, soil(lane, 2.15) + 0.05, 2.3, 2.3, color(BARN_DOOR));
  leanTo();
}

/** Lean-to between the two houses: boards over a rubble wall, glazed corner under its own strip of roof. */
function leanTo() {
  const [W, E, S] = LEAN, roof = (u) => lowRoof(u) - under, band = all([-9.95, "stone", STONE], [99, "timber", DARK]);
  const west = low.wall([W, joint(W) - 0.05], [W, S], -1, roof, band), e = low.wall([W, S], [E, S], -1, roof, band);
  openGlazing(west, 1.5, -8.2, 0.75, 0.95, OAK);
  openGlazing(e, 2.25, -7.8, 0.85, 0.95, OAK);
  // Glazed corner.
  const [a, out, foot, head] = [12.55, 9.4, -11.6, -9.75], cover = linear([[11.9, -9.35], [14.2, -8.35]]), bay = (u) => cover(u) - 0.09;
  const front = low.wall([a, out], [E, out], -1, bay, all([foot, "stone", STONE], [head + 0.1, null], [99, "timber", OAK])), side = low.wall([a, S], [a, out], -1, bay, all([foot, "stone", STONE], [head + 0.1, null], [99, "timber", OAK]));
  for (const [edge, posts] of [[front, [0.08, 0.42, front.len - 0.08]], [side, [0.1]]]) {
    fixtureBox(edge, "glass", edge.len / 2, (foot + head) / 2, -0.06, edge.len, head - foot, 0.03, 0x39434a);
    for (const u of posts) fixtureBox(edge, "timber", u, (foot + head) / 2, 0, 0.16, head - foot, 0.14, OAK);
    for (const y of [foot + 0.05, head]) fixtureBox(edge, "timber", edge.len / 2, y, 0.01, edge.len + 0.04, y > foot + 1 ? 0.2 : 0.09, 0.16, OAK);
    const [from, to] = edge === front ? [0.5, front.len - 0.16] : [0.18, side.len];
    for (const t of [0.5]) fixtureBox(edge, "timber", from + (to - from) * t, (foot + head) / 2, -0.03, 0.06, head - foot, 0.05, OAK);
    for (const t of [1 / 3, 2 / 3]) fixtureBox(edge, "timber", (from + to) / 2, foot + (head - foot) * t, -0.03, to - from, 0.05, 0.05, OAK);
  }
  const height = (px, pz) => cover(along(px, pz));
  roofing([[[[11.9, S - 0.02], [E, S - 0.02], [E, out + 0.4], [11.9, out + 0.4]].map(([u, v]) => lower(u, v)), height, "zinc", 0xa4b9c4]], sheets, { fascia: 0xb7c5ca, timber: OAK, gutters: false });
}

function barn() {
  const [W, E, N, S] = BARN, roof = (u) => barnRoof(u) - under, ridge = 32.95, x = (u) => u - W, level = -9.2, walls = all([level, "plaster", CEMENT], [99, "block", 0xd0cdc2]), blocks = all([99, "block", 0xd0cdc2]);
  const road = low.wall([W, S], [E, S], -1, roof, walls, { ridge });
  low.wall([W, N], [W, S], -1, roof, blocks, { foot: -7.3 });
  const east = low.wall([E, N], [E, S], 1, roof, walls), lane = low.wall([W, N], [E, N], 1, roof, blocks, { ridge });
  for (const u of [29.95, 34.2]) openGlazing(road, x(u), -7.72, 1.18, 1.35, OAK);
  openGlazing(road, x(33), -5.15, 0.68, 0.85, OAK);
  const strap = (e, u, y, w) => fixtureBox(e, "paint", u, y, 0.128, w, 0.055, 0.02, 0x2f2d2b), foot = YARD + 0.05;
  for (const u of [31.1, 34.95]) {
    setDoor(road, x(u), foot, 2.85, -11.25 - foot, color(BARN_DOOR));
    for (const y of [foot + 0.3, foot + 1.25, foot + 2.2]) for (const s of [-1, 1]) strap(road, x(u) + s * 0.9, y, 0.95);
  }
  const sill = soil(lane, x(29.7)) + 0.05;
  setDoor(lane, x(29.7), sill, 2.7, 2.35, color(0xa56f52));
  for (const y of [sill + 0.35, sill + 1.25, sill + 2.1]) for (const s of [-1, 1]) strap(lane, x(29.7) + s * 0.88, y, 0.85);
  openGlazing(lane, x(31.85), -6.05, 0.85, 0.65, OAK);
  // Firewood split and stacked under the eave.
  logPile(lane, x(33), x(37), (u) => soil(lane, u, 0.4) - 0.02, (u) => barnRoof(u + W) - 0.32, 0.45, 1601, 0xf4eadc, 0.42);
  closedShutters(east, 5.4, -8.6, 0.85, 0.95, DARK);
  downpipe([road.at(road.len + 1.2, -5.22, 0.7), road.at(road.len + 0.06, -6.1, 0.08), road.at(road.len + 0.06, soil(road, road.len), 0.08)], 0xc3cac6);
}

/** Yard of the barn: stub of block wall that holds the garden behind the corner, old planks along the bank. */
function yard() {
  const [, E, , S] = BARN, stub = [lower(E - 0.05, S - 1), lower(E + 1.9, S - 0.7)];
  renderedWall(stub, { width: 0.22, topAt: () => -11.35, shade: 0xd0cdc2, material: "block" });
  for (let k = 1; k < YARD_EDGE.length; k++) {
    const [a, b] = [YARD_EDGE[k - 1], YARD_EDGE[k]].map(([u, v]) => lower(u, v)), point = (t, y) => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
    const top = (t) => { const [x, , z] = point(t, 0); return Math.min(YARD + 0.62, ground(x, z) + 0.75); };
    for (const [h, tone] of [[0.12, 0x9a8c7d], [0.36, 0xa89a89], [0.58, 0x93867a]]) beam("timber", point(0, top(0) - h), point(1, top(1) - h), 0.05, tone, false, 0.2);
    for (const t of [0.04, 0.96]) beam("timber", point(t, YARD - 0.3), point(t, top(t) + 0.12), 0.1, 0x9a8c7d);
  }
}

const cos = Math.cos(43.5 * Math.PI / 180), sin = Math.sin(43.5 * Math.PI / 180), cosUp = Math.cos(41.2 * Math.PI / 180), sinUp = Math.sin(41.2 * Math.PI / 180);
const along = (x, z) => (x + 146.2) * cos + (z - 198.1) * sin, across = (x, z) => (z - 198.1) * cosUp - (x + 146.2) * sinUp;
/** Sheets folded along the slope: across the row on the white house, along it on the other roofs. */
const sheets = ([x, y, z]) => [((z - 198.1) * cos - (x + 146.2) * sin) * 0.25, along(x, z) * 0.25 + y * 0.1];
const steep = ([x, y, z]) => [((x + 146.2) * cosUp + (z - 198.1) * sinUp) * 0.25, across(x, z) * 0.25 + y * 0.1];

function roofs() {
  const plan = (at) => (ring) => ring.map(([u, v]) => at(u, v)), a = plan(upper), b = plan(lower), h = (x, z) => houseRoof(across(x, z)), l = (x, z) => lowRoof(along(x, z)), g = (x, z) => barnRoof(along(x, z)), t = (x, z) => towerRoof(across(x, z));
  const RUST = 0xb7aba1, RUST_PALE = 0xcac1b7, OLD = 0x8d9698, trim = { fascia: 0xb3b4ae, timber: 0x8d6a56 };
  // Tower: grey corrugated sheets, almost flat.
  const TW = TOWER[1], end = TW - 0.05;
  roofing([[a([[-1.5, 2.1], [end, 2.1], [end, 4.85], [-1.5, 4.85]]), t, "zinc", 0xaaa398], [a([[-1.5, -0.65], [end, -0.65], [end, 2.1], [-1.5, 2.1]]), t, "zinc", 0xa29b91]], steep, { ...trim, skip: ([x], [y]) => x > upper(TW, 4.9)[0] - 0.3 && y > upper(TW, 4.9)[0] - 0.3 });
  // White house: rust all over the road side, grey left along the lane; its verge stops at the tower where the tower is higher.
  const [r, e, w] = [3.29, 21.45, 3.35];
  roofing([
    [a([[w, r], [12, r], [12, 6.88], [w, 6.88]]), h, "rustedZinc", RUST_PALE], [a([[12, r], [e, r], [e, 6.88], [12, 6.88]]), h, "rustedZinc", RUST],
    [a([[w, 1.3], [12, 1.3], [12, r], [w, r]]), h, "rustedZinc", 0xb9b2aa], [a([[12, 1.3], [e, 1.3], [e, r], [12, r]]), h, "rustedZinc", 0xc0b8af],
    [a([[TW, -0.8], [12, -0.8], [12, 0.5], [TW, 0.5]]), h, "streakedZinc", OLD], [a([[w, 0.5], [12, 0.5], [12, 1.3], [w, 1.3]]), h, "streakedZinc", OLD], [a([[12, -0.8], [e, -0.8], [e, 1.3], [12, 1.3]]), h, "streakedZinc", OLD],
  ], steep, { ...trim, skip: (p, q) => [p, q].every(([x, , z]) => along(x, z) < 4.4 && across(x, z) > 0.4 && across(x, z) < 1.4) });
  // Low house and lean-to, up against the white house and the barn.
  const s = 11.25, n = -0.72, j = joint, walled = ([x0, , z0], [x1, , z1]) => { const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2], u = along(mx, mz), v = (mz - 198.1) * cos - (mx + 146.2) * sin; return u > 26.8 || (u < 21.2 && v < j(u) + 0.3) || (u > 20.8 && u < 21.2 && v < 5.3); };
  roofing([
    [b([[10.66, j(10.66)], [13.55, j(13.55)], [13.55, 9.2], [10.66, 9.2]]), l, "zinc", 0xa9bcc6],
    [b([[13.55, j(13.55)], [15, j(15)], [15, s], [13.55, s], [13.55, 9.2]]), l, "rustedZinc", RUST_PALE],
    [b([[15, j(15)], [18.1, j(18.1)], [18.1, s], [15, s]]), l, "rustedZinc", RUST],
    [b([[18.1, j(18.1)], [21, j(21)], [21, s], [18.1, s]]), l, "rustedZinc", 0xbeb2a8],
    [b([[21, n], [22.6, n], [22.6, s], [21, s], [21, j(21)]]), l, "rustedZinc", RUST_PALE],
    [b([[22.6, n], [27, n], [27, s], [22.6, s]]), l, "rustedZinc", RUST],
  ], sheets, { ...trim, skip: walled });
  // Barn: rust to the west, a white band at the ridge, white and rusted sheets in turn to the east.
  const [bn, bs] = [-0.95, 10.75], strip = (u0, u1, material, shade) => [b([[u0, bn], [u1, bn], [u1, bs], [u0, bs]]), g, material, shade];
  roofing([strip(25.65, 32.2, "rustedZinc", 0xb1a499), strip(32.2, 32.95, "zinc", 0xcfd3d2), strip(32.95, 34.6, "streakedZinc", 0xd0d2cf), strip(34.6, 38.5, "rustedZinc", 0xbcb0a6)], sheets, trim);
  roofStack(lower(15, 9.5), -6.2, -4.25, 0.6, -0.759, 0xddd0b8);
  for (const [u, v, top] of [[5.2, 4.3, -0.65], [15.6, 3.5, -0.15]]) {
    const [x, z] = upper(u, v);
    beam("paint", [x, houseRoof(v) - 0.2, z], [x, top, z], 0.17, 0x4c4a48, true);
    beam("paint", [x, top + 0.1, z], [x, top + 0.15, z], 0.27, 0x4c4a48, true);
    for (const s of [-0.12, 0.12]) beam("paint", [x + s, top - 0.02, z], [x + s, top + 0.12, z], 0.02, 0x4c4a48);
  }
}

export function addRustRoofFarm() {
  tower();
  whiteHouse();
  lowHouse();
  barn();
  yard();
  roofs();
}
