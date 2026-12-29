// Chalet 105 above the bend of the road: small gable of rubble and old boards before the big one, three concrete balconies behind boards
// sawn to tulips and hearts, two garages, log store, and the small chalet of its garden. Frame, walls and roofs from the IGN LiDAR and four
// Street View panoramas of October 2024 set on its eaves: (-148.6, 194.3), (-141.1, 201.7), (-153.7, 199.4) and (-157.9, 188.5).
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { CABIN, COURT, FORECOURT, chaletAt } from "../../world/chaletDrive.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { boardWall, closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, fixtureBox, object, openGlazing, paneWindow, panelDoor, plank, sawnBoard, setDoor } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { renderedWall } from "../stonework.js";
import { slab } from "./boardedValley.js";
import { wallLantern } from "../wallLantern.js";

const STONE = 0xd2c6ae, WHITE = 0xe6e0d2, OLD = 0x7d5647, SUNNY = color(0xe39a6c).multiplyScalar(1.8), SUN = 0xe9a26c, BEAM = 0x6b4a3b, ORANGE = 0xd58f5e, SHUTTER = 0xa65f45, SLATE = 0x3a424a, FRAME = 0xb9744a, PIPE = 0xd3d8d6;
/** Road front and flanks: small house, big house, back. */
const LEFT = 1.05, SMALL = { right: 5.95, front: 1.45, ridge: 3.42 }, BIG = { right: 10.4, front: 4.25, ridge: 5.66, back: 11.65 };
/** Top of the masonry, floor, rail and foot of the boards of the lower balconies. */
const BASE = -4.58, DECK = -4.35, RAIL = -3.44, FOOT = -4.68;
const under = 0.1;

const kit = houseKit((u, v) => chaletAt(u, -v));
const frontRoof = (x, z) => Math.min(0.4741 + 0.3212 * (x + 138) + 0.3479 * (z - 187), -0.9997 - 0.3226 * (x + 138) - 0.3376 * (z - 187));
const mainRoof = (x, z) => Math.min(2.3258 + 0.3075 * (x + 138) + 0.3381 * (z - 187), 3.0616 - 0.3093 * (x + 138) - 0.3427 * (z - 187));
const below = (roof) => (t, v) => roof(...chaletAt(t, -v)) - under;
const point = (t, w, y) => { const [x, z] = chaletAt(t, w); return [x, y, z]; };

/** Half of a pair of boards, [share of the height from the top, depth of the cut in widths]: the joint of the hearts, that of the round holes. */
const HEARTS = [[0, 0], [0.238, 0], [0.252, 0.14], [0.226, 0.42], [0.285, 0.44], [0.322, 0.3], [0.344, 0.07], [0.35, 0], [0.505, 0], [0.5, 0.16], [0.482, 0.26], [0.458, 0.27], [0.446, 0.19], [0.42, 0.24], [0.409, 0.42], [0.422, 0.6], [0.455, 0.69], [0.497, 0.66], [0.55, 0.42], [0.612, 0.1], [0.635, 0], [0.7, 0], [0.738, 0.14], [0.78, 0], [0.965, 0], [1, 0.12]];
const HOLES = [[0, 0], [0.19, 0], [0.21, 0.06], [0.232, 0], [0.246, 0], [0.268, 0.2], [0.295, 0.27], [0.322, 0.2], [0.35, 0], [0.585, 0], [0.605, 0.055], [0.626, 0], [0.636, 0], [0.657, 0.2], [0.684, 0.27], [0.711, 0.2], [0.74, 0], [0.965, 0], [1, 0.12]];
const sawn = (left, right) => sawnBoard(new T.Shape([...right.map(([y, d]) => [0.5 - d, 0.5 - y]), ...left.slice().reverse().map(([y, d]) => [d - 0.5, 0.5 - y])].map(([x, y]) => new T.Vector2(x, y))));
const heartBoards = [sawn(HOLES, HEARTS), sawn(HEARTS, HOLES)];
const scallops = sawnBoard(new T.Shape([[-0.5, 0.5], ...[0, 1, 2].flatMap((k) => Array.from({ length: 6 }, (_, i) => [-0.5 + (k + i / 6) / 3, 0.1 - 0.6 * Math.sin((Math.PI * i) / 6)])), [0.5, 0.1], [0.5, 0.5]].map(([x, y]) => new T.Vector2(x, y))));

/** Runs `change(batch, i)` on every vertex that `draw` adds to the woodwork, upright faces included: they are kept apart. */
export function reshape(draw, change) {
  const { timber } = getBuildingContext().batches, parts = [timber, timber.wall].filter(Boolean), first = parts.map((batch) => batch.n);
  draw();
  parts.forEach((batch, k) => { for (let i = first[k]; i < batch.n; i++) change(batch, i); });
}

/** Carved boards along an edge, from the rail down over the side of the slab: bare wood under the rail, black with rain below. */
function carvedGuard(e, rail, foot, start = 0) {
  const n = Math.max(2, Math.round(e.len / 0.187)), wide = e.len / n, high = rail - 0.03 - foot, dark = [0.085, 0.1, 0.13];
  for (let k = 0; k < n; k++) {
    const [x, , z] = e.at(wide * (k + 0.5), 0, 0), i = k + start, drip = 0.13 + 0.05 * Math.sin(i * 2.3), tone = color(0xe0a274).multiplyScalar(0.86 + 0.07 * ((i * 3) % 5));
    reshape(() => object(heartBoards[i % 2], "timber", x, foot + high / 2, z, wide - 0.004, high, 0.03, e.yaw, tone), ({ p, c }, v) => {
      const worn = Math.min(1, Math.max(0, ((rail - p[3 * v + 1]) / high - drip) / 0.12));
      for (let q = 0; q < 3; q++) c[3 * v + q] *= mix(1, dark[q], worn);
    });
  }
  // Rail with its zinc cover, board that holds the heads of the planks.
  fixtureBox(e, "paint", e.len / 2, rail, 0, e.len + 0.08, 0.055, 0.13, 0x8d958f);
  fixtureBox(e, "timber", e.len / 2, rail - 0.12, -0.045, e.len, 0.11, 0.05, BEAM);
}

/** Concrete balcony on a wall that faces the road at `w`, from t `a` to `b`. */
function balcony(wall, a, b, w, out, floor, rail, foot, { start = null } = {}) {
  slab(wall, a - start, b - start, w - out - 0.03, floor, 0.2);
  carvedGuard(kit.side([a, -out], [b, -out], -1), rail, foot);
}

/** Cover strips over the joints of upright boards, kept clear of the `gaps` [from, to, low, high]. */
function strips(e, from, to, low, high, shade, gaps = []) {
  for (let u = from + 0.12, k = 0; u < to; u += 0.21, k++) {
    const gap = gaps.find(([a, b]) => u > a - 0.03 && u < b + 0.03), [foot, top] = [low(u), high(u)];
    for (const [a, b] of gap ? [[foot, gap[2]], [gap[3], top]] : [[foot, top]]) if (b - a > 0.1) fixtureBox(e, "timber", u, (a + b) / 2, 0.028, 0.055, b - a, 0.034, color(shade).multiplyScalar(0.82 + 0.06 * ((k * 3) % 5)));
  }
}

const lintel = (e, a, b, low, high, shade = BEAM) => fixtureBox(e, "timber", (a + b) / 2, (low + high) / 2, 0.06, b - a, high - low, 0.13, shade);

/** Leaf of a garage: orange boards, two small windows. The two doors of the house are twins. */
function garage(e, u, top) {
  const wide = 2.15, foot = FORECOURT + 0.03;
  setDoor(e, u, foot, wide, top - foot, ORANGE);
  for (const s of [-1, 1]) {
    const c = u + s * 0.665, y = top - 0.44;
    fixtureBox(e, "glass", c, y, 0.121, 0.26, 0.34, 0.02, 0x343c42);
    for (const k of [-1, 1]) { fixtureBox(e, "timber", c + k * 0.152, y, 0.13, 0.045, 0.43, 0.045, BEAM); fixtureBox(e, "timber", c, y + k * 0.192, 0.13, 0.26, 0.045, 0.045, BEAM); }
  }
}

/** Purlins of a gable from the wall out to the verge, their ends dark with rain; `reach`: how far they run. */
function purlins(roof, places, wall, reach) {
  for (const t of places) beam("timber", point(t, wall + 0.12, roof(...chaletAt(t, wall)) - 0.33), point(t, wall - reach, roof(...chaletAt(t, wall - reach)) - 0.33), 0.19, 0x7a5646, false, 0.27);
}

/** Scalloped board under an edge of the roof, `at(s)` from 0 to 1. */
export function scalloped(at, shade) {
  const [a, b] = [at(0), at(1)], run = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(run / 0.55)), yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]), slope = (b[1] - a[1]) / run;
  for (let k = 0; k < n; k++) {
    const [x, y, z] = at((k + 0.5) / n), tone = color(shade).multiplyScalar(0.9 + 0.05 * ((k * 3) % 5));
    // The board follows the slope: its teeth stay upright, as sawn on site.
    reshape(() => object(scallops, "timber", x, y - 0.14, z, run / n, 0.2, 0.032, yaw, tone), ({ p }, i) => { p[3 * i + 1] += slope * ((p[3 * i] - x) * Math.cos(yaw) - (p[3 * i + 2] - z) * Math.sin(yaw)); });
  }
}

/** Rain pipe through these points. */
export const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.046, PIPE, true); };
const soil = (t, w) => ground(...chaletAt(t, w)) - 0.05;

function smallHouse() {
  const roof = below(frontRoof), { right, front, ridge } = SMALL, x = (t) => t - LEFT, top = (u) => roof(u + LEFT, -front);
  const road = kit.wall([LEFT, -front], [right, -front], -1, roof, all([BASE, "stone", STONE], [99, "timber", OLD]), { ridge });
  strips(road, 0, road.len, () => BASE, top, OLD, [[x(2.3), x(4.68), -4.4, -1.86]]);
  // Beam over the door with the ends of the joists.
  fixtureBox(road, "timber", x(3.5), -1.74, 0.07, 4.5, 0.19, 0.12, BEAM);
  for (let k = 0; k < 6; k++) fixtureBox(road, "timber", x(1.87 + 0.64 * k), -1.57, 0.16, 0.12, 0.14, 0.3, BEAM);
  // Window of the ground floor: two leaves of six panes.
  paneWindow(road, x(3.44), -5.6, 0.98, 0.9, { columns: 4, frame: FRAME, pane: 0x59656c, sill: 0xcfc8b8 });
  openShutters(road, x(2.95), x(3.93), -6.07, -5.1, SHUTTER, { gap: 0.09 });
  lintel(road, x(2.75), x(4.2), -5.08, -4.88);
  // Window door and its balcony.
  openGlazing(road, x(3.48), -3.24, 1.15, 2.12, FRAME, true);
  openShutters(road, x(2.87), x(4.1), DECK + 0.05, -2.12, OLD, { gap: 0.03 });
  lintel(road, x(2.62), x(4.3), -2.05, -1.88, 0xb98463);
  balcony(road, 1.98, 4.97, front, 0.2, DECK, RAIL, FOOT, { start: LEFT });
  carvedGuard(kit.side([2, -0.23], [2, -front], -1), RAIL, FOOT, 1);
  carvedGuard(kit.side([4.95, -0.23], [4.95, -front], 1), RAIL, FOOT, 1);
  purlins(frontRoof, [1.15, 2.3, ridge, 4.6, 5.8], front, 0.98);

  // West flank, one plane with the big house behind it.
  const west = kit.wall([LEFT, -BIG.front], [LEFT, -front], -1, roof, all([BASE, "stone", STONE], [-4.4, "plaster", WHITE], [99, "timber", SUNNY])), h = (w) => BIG.front - w;
  strips(west, 0, west.len, () => -4.4, () => roof(LEFT, -front), SUNNY, [[h(4.22), h(2.9), -3.45, -2.16]]);
  closedShutters(west, h(3.55), -2.8, 1.28, 1.26, SUN);
  // Garage door in the flank on the drive.
  const drive = kit.wall([right, -BIG.front], [right, -front], 1, roof, all([-4.8, "stone", STONE], [BASE, "plaster", WHITE], [99, "timber", SUNNY]), { foot: FORECOURT - 0.3 });
  strips(drive, 0, drive.len, () => BASE, () => roof(right, -front), SUNNY);
  garage(drive, 1.42, -5.16);
  lintel(drive, 0.14, 2.7, -5.06, -4.86);
}

function bigHouse() {
  const roof = below(mainRoof), low = below(frontRoof), { right, front, ridge, back } = BIG, x = (t) => t - SMALL.right, boards = -2.22;
  const x0 = (t) => t - LEFT, gable = [[x0(SMALL.ridge), [[99, "timber", OLD]]], [99, [[99, "timber", OLD]]]];
  const over = kit.wall([LEFT, -front], [SMALL.right, -front], -1, roof, gable, { foot: (t, v) => low(t, v) - 0.06, ridge });
  strips(over, 0, over.len, (u) => low(u + LEFT, -front) + 0.1, (u) => roof(u + LEFT, -front), OLD);
  const road = kit.wall([SMALL.right, -front], [right, -front], -1, roof, all([BASE, "stone", STONE], [boards, "plaster", WHITE], [99, "timber", OLD]), { foot: FORECOURT - 0.3 });
  strips(road, 0, road.len, () => boards, (u) => roof(u + SMALL.right, -front), OLD, [[x(7.2), x(9.4), -2.3, 0.62]]);
  garage(road, x(8.65), -5.16);
  lintel(road, x(7.22), x(9.94), -5.06, -4.86);
  panelDoor(road, x(6.54), FORECOURT + 0.03, 0.7, 2.11, ORANGE);
  lintel(road, x(6.0), x(7.08), -5.06, -4.86);
  // First floor: window door between two leaves, long balcony round the corner.
  openGlazing(road, x(8.45), -3.28, 1.12, 2.02, FRAME, true);
  openShutters(road, x(7.86), x(9.04), DECK + 0.05, -2.21, SUN, { gap: 0.03 });
  lintel(road, x(7.62), x(9.28), -2.15, -1.98, 0xb98463);
  const [out, side, end] = [3.05, 11.6, 5.75];
  balcony(road, SMALL.right, side, front, out, DECK, RAIL, FOOT, { start: SMALL.right });
  carvedGuard(kit.side([side - 0.02, -end], [side - 0.02, -out - 0.03], 1), RAIL, FOOT);
  // Second floor, under the ridge.
  openGlazing(road, x(8.35), -0.6, 0.98, 1.9, FRAME, true);
  openShutters(road, x(7.83), x(8.87), -1.55, 0.38, OLD, { gap: 0.03 });
  lintel(road, x(7.6), x(9.1), 0.42, 0.6, 0xb98463);
  balcony(road, 7.14, 9.72, front, 3.05, -1.6, -0.71, -1.92, { start: SMALL.right });
  carvedGuard(kit.side([7.16, -3.08], [7.16, -front], -1), -0.71, -1.92, 1);
  carvedGuard(kit.side([9.7, -3.08], [9.7, -front], 1), -0.71, -1.92, 1);
  purlins(mainRoof, [1.15, 2.7, 4.2, ridge, 7.1, 8.75, 10.25], front, 0.98);
  // Lantern over the lower door.
  wallLantern(road, x(9.45), -2.12, { reach: 0.2, drop: 0.05, high: 0.17, sides: 4 });

  // Garden side: return of the balcony, window behind its leaf, boards over a white base.
  const strip = 5.1, garden = kit.wall([right, -back], [right, -front], 1, roof, [[back - strip, [[-3.05, "plaster", WHITE], [99, "timber", SUNNY]]], [99, [[boards, "plaster", WHITE], [99, "timber", SUNNY]]]]), g = (w) => back - w;
  strips(garden, 0, garden.len, (u) => (u < g(strip) ? -3.05 : boards), () => roof(right, -front), SUNNY, [[g(6.62), g(5.12), -3.1, -1.95]]);
  slab(garden, g(end), g(front), side - right - 0.03, DECK, 0.2);
  paneWindow(garden, g(6.1), -2.5, 0.88, 0.95, { columns: 2, frame: 0xc99a72, pane: 0x4c565c, sill: 0xe4dfd3 });
  openShutters(garden, g(6.1) - 0.46, g(6.1) + 0.46, -3.02, -2, SUN, { sides: "right", gap: 0.03 });
  lintel(garden, g(6.65), g(5.55), -1.98, -1.84, 0xb98463);
  setDoor(garden, g(9.3), COURT + 0.04, 0.92, 2.02, FRAME);

  const west = kit.wall([LEFT, -back], [LEFT, -front], -1, roof, all([99, "timber", SUNNY]), { foot: -4.4 }), h = (w) => back - w, belt = -1.92;
  strips(west, 0, west.len, () => -4.4, () => roof(LEFT, -front), SUNNY, [[h(10.05), h(8.7), -1.82, -0.42]]);
  fixtureBox(west, "timber", (h(4.5) + h(back)) / 2, belt, 0.075, back - 4.5, 0.19, 0.09, BEAM);
  closedShutters(west, h(9.38), -1.22, 1.3, 1.16, SUN);
  lintel(west, h(10.22), h(8.5), -0.6, -0.43);
  const north = kit.wall([LEFT, -back], [right, -back], 1, roof, all([-2.6, "plaster", WHITE], [99, "timber", OLD]), { ridge });
  for (const t of [3.3, 7.9]) {
    paneWindow(north, x0(t), -0.9, 0.95, 1, { columns: 2, frame: FRAME, pane: 0x4c565c, sill: 0xb98463 });
    openShutters(north, x0(t) - 0.49, x0(t) + 0.49, -1.44, -0.36, SHUTTER, { gap: 0.03 });
  }
  purlins(mainRoof, [1.15, 3.2, ridge, 8.1, 10.25], back - 0.24, -1.05);
}

/** Chimney of pale stones under a small pitched slab on four legs. */
function chimney(x, z, foot, top) {
  const yaw = -Math.atan2(0.7409, 0.6716), wide = 0.56, c = Math.cos(yaw), s = Math.sin(yaw);
  box("stone", x, (foot + top) / 2, z, wide, top - foot, wide, yaw, 0xd9cfbd);
  box("plaster", x, top + 0.03, z, wide + 0.12, 0.06, wide + 0.12, yaw, 0xb8b0a2);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [a, b] = [i * 0.23, j * 0.23]; box("stone", x + a * c + b * s, top + 0.17, z + b * c - a * s, 0.1, 0.24, 0.1, yaw, 0xcfc6b5); }
  const at = (a, b, y) => [x + a * c + b * s, y, z + b * c - a * s];
  for (const k of [-1, 1]) plank("paint", at(k * 0.21, -0.4, top + 0.39), at(k * 0.21, 0.4, top + 0.39), 0.045, 0.045, 0x5d5a55);
  const { paint } = getBuildingContext().batches, shade = color(0x7b7a75), square = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const k of [-1, 1]) for (const lift of [0, 0.05]) {
    const quad = [at(0, -0.42, top + 0.52 + lift), at(0, 0.42, top + 0.52 + lift), at(k * 0.42, 0.42, top + 0.33 + lift), at(k * 0.42, -0.42, top + 0.33 + lift)];
    paint.quad(...((k > 0) === (lift > 0) ? quad : quad.reverse()), shade, square);
  }
}

/** Edges of both roofs on the LiDAR: eaves, verge on the road, back. */
const F = { left: 0, right: 7.05, near: 0.4, far: BIG.front + 0.05 }, M = { left: -0.25, right: 11.75, near: 3.2, far: 12.75 };

function roofs() {
  const rect = (t0, t1, w0, w1) => [[t0, w0], [t1, w0], [t1, w1], [t0, w1]].map(([t, w]) => chaletAt(t, w));
  const sheets = (x, z) => [(0.7409 * x - 0.6716 * z) / 1.6, (0.6716 * x + 0.7409 * z) / 1.6], wood = { fascia: 0xaeb8bb, timber: 0xa8785c };
  const across = (x, z) => 0.7409 * (x + 146.4) - 0.6716 * (z - 188);
  roofing([
    [rect(M.left, BIG.ridge, M.near, M.far), mainRoof, "paint", SLATE], [rect(BIG.ridge, M.right, M.near, M.far), mainRoof, "paint", SLATE],
  ], sheets, wood);
  roofing([[rect(F.left, SMALL.ridge, F.near, F.far), frontRoof, "paint", SLATE], [rect(SMALL.ridge, F.right, F.near, F.far), frontRoof, "paint", SLATE]], sheets, { ...wood, skip: ([x0, , z0], [x1, , z1]) => across((x0 + x1) / 2, (z0 + z1) / 2) > F.far - 0.15 });
  // Dark sheets and their ribs (duNlDw).
  for (const [f, slope, ridge, box4] of [["main", mainRoof, BIG.ridge, M], ["front", frontRoof, SMALL.ridge, F]]) for (const side of [-1, 1]) {
    const t = (d) => ridge + side * d, edge = side < 0 ? ridge - box4.left : box4.right - ridge;
    const ribs = { cap: 0x49525b, stops: Infinity, turned: side < 0 };
    steelSheets((d, w, h) => point(t(d), w, slope(...chaletAt(t(d), w)) + h), () => edge, box4.near, f === "front" ? Math.min(box4.far, M.near) : box4.far, ribs);
  }
  const stops = (a, l, y) => point(l, a, y);
  snowStops(stops, (t, w) => mainRoof(...chaletAt(t, w)), BIG.ridge, [3.5, 12.5], [0.9, 2.6, 8.9, 10.5]);
  snowStops(stops, (t, w) => frontRoof(...chaletAt(t, w)), SMALL.ridge, [0.6, 3.9], [0.8, 2.0, 4.9, 6.2]);
  // Scalloped boards along verges and eaves.
  const edge = (roof, from, to, shade) => scalloped((s) => { const [t, w] = [mix(from[0], to[0], s), mix(from[1], to[1], s)]; return point(t, w, roof(...chaletAt(t, w)) - 0.02); }, shade);
  const grey = 0x9c8676, brown = 0x86604c;
  for (const [a, b] of [[F.left + 0.02, SMALL.ridge], [SMALL.ridge, F.right - 0.02]]) edge(frontRoof, [a, F.near + 0.04], [b, F.near + 0.04], grey);
  for (const [a, b] of [[M.left + 0.02, BIG.ridge], [BIG.ridge, M.right - 0.02]]) edge(mainRoof, [a, M.near + 0.04], [b, M.near + 0.04], grey);
  for (const t of [F.left + 0.06, F.right - 0.06]) edge(frontRoof, [t, F.near + 0.04], [t, F.far - 0.05], brown);
  for (const t of [M.left + 0.06, M.right - 0.06]) edge(mainRoof, [t, M.near + 0.04], [t, M.far - 0.04], brown);
  chimney(-135.94, 188.18, 1.75, 3.05);
  chimney(-138.05, 185.83, 1.65, 2.95);
  // Rain pipes: elbow under the eave, then down the corner.
  for (const [t, w, eave, wall, corner] of [[F.left - 0.02, 1.6, -2.12, LEFT - 0.07, 1.8], [F.right + 0.02, 1.25, -1.98, SMALL.right + 0.07, 1.62], [M.left - 0.02, 12, -0.1, LEFT - 0.07, BIG.back - 0.12], [M.right + 0.02, 12, -0.28, BIG.right + 0.07, BIG.back - 0.12]]) {
    const inward = Math.sign(wall - t);
    pipe(point(t, w, eave), point(t + inward * 0.16, w, eave - 0.14), point(wall, corner, eave - 0.72), point(wall, corner, soil(wall, corner)));
  }
}

/** Log store under old sheets against the west flank, and the palisade of rough trunks along the boundary behind it. */
function logStore() {
  const [a, b, front, back] = [-3.2, 0.98, 1.72, 3.5], e = kit.side([a, -front], [b, -front], -1), x = (t) => t - a, top = (w) => -5.24 + 0.13 * (w - front);
  const foot = (u) => { const [px, , pz] = e.at(u, 0, 0); return ground(px, pz) - 0.05; };
  logPile(e, 0.12, x(-0.35), foot, () => top(front) - 0.12, -0.05, 1051, 0xcf9a78, 0.6);
  boardWall(e, x(-0.27), e.len - 0.02, foot, () => top(front) - 0.1, 0x9c8a78, { width: 0.17, depth: -0.1, seed: 3 });
  for (const t of [a + 0.05, -0.31, b - 0.06]) for (const w of [front + 0.05, back - 0.08]) { const [px, pz] = chaletAt(t, w); beam("timber", [px, ground(px, pz) - 0.2, pz], [px, top(w) - 0.04, pz], 0.055, 0x8c7766, true); }
  const rect = [[a - 0.18, front - 0.22], [b, front - 0.22], [b, back + 0.1], [a - 0.18, back + 0.1]].map(([t, w]) => chaletAt(t, w));
  const height = (px, pz) => top(0.7409 * (px + 146.4) - 0.6716 * (pz - 188));
  roofing([[rect, height, "rustedZinc", 0x9d8d80]], (px, pz) => [(0.6716 * px + 0.7409 * pz) / 1.6, (0.7409 * px - 0.6716 * pz) / 1.6], { fascia: 0x6d6058, timber: 0x7f6656, overhang: false });
  fixtureBox(e, "timber", e.len / 2, top(front) - 0.09, 0.02, e.len, 0.12, 0.07, 0x7f6656);
  // Back and end of the store in upright boards.
  boardWall(kit.side([a, -back], [a, -front], -1), 0, back - front, (u) => { const [px, pz] = chaletAt(a, back - u); return ground(px, pz) - 0.08; }, (u) => top(back - u) - 0.05, 0x8a7a6c, { width: 0.16, depth: 0, seed: 5 });
  for (let w = 5.2, k = 0; w < 12; w += 0.3, k++) {
    if (Math.abs(w - 7.15) < 0.4) continue; // the ash that grows in the row
    const n = (k * 7919) % 17 / 17, [px, pz] = chaletAt(-2.75 + 0.07 * (w - 5.2) + 0.12 * Math.sin(k * 2.1), w), y = ground(px, pz), high = k < 2 ? 2.1 - 0.5 * k : 1.05 + 0.5 * n;
    beam("timber", [px, y - 0.3, pz], [px + 0.05 * (n - 0.5), y + high, pz + 0.06 * (0.5 - n)], 0.095 + 0.04 * n, [0xb3a28f, 0xa08f80, 0xc0ad98][k % 3], true);
  }
}

/** Small chalet of the garden: red boards, stone slabs on one slope and grey sheets on the other, two white chimneys. */
function cabin() {
  const [W, E, N, S] = [17.3, 20.9, 12.3, 8.5], ridge = 19.1, top = (t) => -1 - 0.38 * Math.abs(t - ridge), roof = (t) => top(t) - under, RED = 0xb8765c;
  const bands = all([CABIN + 0.45, "plaster", 0xcfc6b4], [99, "timber", RED]), foot = { foot: CABIN - 0.6 };
  const court = kit.wall([W, -N], [W, -S], -1, roof, bands, foot), road = kit.wall([W, -S], [E, -S], -1, roof, bands, { ...foot, ridge });
  kit.wall([E, -N], [E, -S], 1, roof, bands, foot);
  kit.wall([W, -N], [E, -N], 1, roof, bands, { ...foot, ridge });
  setDoor(court, 1.2, CABIN + 0.02, 0.92, 2.0, FRAME);
  paneWindow(court, 2.75, CABIN + 1.45, 0.8, 0.85, { columns: 2, frame: 0xe4ded0, pane: 0x4c565c, sill: 0xa9a294 });
  paneWindow(road, 1.85, CABIN + 1.5, 0.95, 0.95, { columns: 2, frame: 0xe4ded0, pane: 0x4c565c, sill: 0xa9a294 });
  openShutters(road, 1.85 - 0.49, 1.85 + 0.49, CABIN + 0.98, CABIN + 2.02, SHUTTER, { gap: 0.03 });
  strips(road, 0, road.len, () => CABIN + 0.45, (u) => roof(u + W), RED, [[0.8, 2.9, CABIN + 0.9, CABIN + 2.1]]);
  const rect = (t0, t1) => [[t0, 7.75], [t1, 7.75], [t1, 12.9], [t0, 12.9]].map(([t, w]) => chaletAt(t, w)), height = (x, z) => top(0.6716 * (x + 146.4) + 0.7409 * (z - 188));
  roofing([[rect(16.8, ridge), height, "tiles", 0x9d9b94], [rect(ridge, 21.4), height, "zinc", 0xb9b3aa]], ([x, , z]) => [(0.7409 * x - 0.6716 * z) / 1.6, (0.6716 * x + 0.7409 * z) / 1.6], { fascia: 0x7d6a5e, timber: 0x8d6650 });
  for (const [a, b] of [[16.82, ridge], [ridge, 21.38]]) scalloped((s) => { const t = mix(a, b, s); return point(t, 7.79, top(t) - 0.02); }, 0x86604c);
  for (const [t, w] of [[18.3, 11.9], [19.75, 11.6]]) roofStack(chaletAt(t, w), top(t) - 0.4, -0.2, 0.42, -0.834, 0xe3ddd0);
}

/** Firewood on the start of the garden wall, under the balcony; low white wall that holds the bank behind the yard. */
function yard() {
  const e = kit.side([BIG.right + 0.03, -5.01], [11.42, -5.01], -1);
  logPile(e, 0, e.len - 0.1, () => -5.42, () => -4.6, 0, 1057, 0xd6a07a, 0.34);
  fixtureBox(e, "timber", e.len - 0.05, -5.0, -0.12, 0.09, 0.84, 0.1, 0x9b7c66);
  renderedWall([chaletAt(10.6, 11.35), chaletAt(16.6, 11.35)], { width: 0.24, topAt: () => COURT + 0.55, shade: 0xe4dfd3, material: "plaster" });
}

export function addHeartChalet() {
  smallHouse();
  bigHouse();
  roofs();
  logStore();
  cabin();
  yard();
}
