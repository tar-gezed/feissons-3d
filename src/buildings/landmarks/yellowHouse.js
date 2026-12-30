// Big yellow house of Le Couvent: rendered street front with its stepped concrete balconies and a gallery of sawn fir trees under the boarded eave, old
// farm behind it (red boards, rough render, weathered balcony, workshop), garage under a slab in the bank. Roof from the IGN LiDAR; walls and openings
// from Street View panoramas (October 2024) solved on it: V9nlIK, DOLXK2, sDH9N- and Jor1NF on the front, fjIb4o, NyFLvc, lXp490 and S1Rk1U on the west side. The meadow side is in yellowHouseMeadow.js.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { DRIVE, SLAB, SLAB_TOP } from "../../world/yellowHouse.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, benchAt, box, fixtureBox, object, openGlazing, profile, sawnBoard, setDoor, setWindow, topTri } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { pipe, scalloped } from "./heartChalet.js";
import { corrugated } from "./logShelters.js";
import { meadowSide } from "./yellowHouseMeadow.js";

const YELLOW = 0xd6b06c, CREAM = 0xe9dfc6, PLINTH = 0x7d7e70, ROUGH = 0xa4987f, STONES = 0x9a9184, BLOCKS = 0xbdb7a8, CAST = 0x9d9a90;
const JOINERY = 0x8c4f30, LEAF = 0xd58a58, SLATS = 0xd0c79c, RAIL = 0x7c4c34, FIR = 0x93a887, HONEY = 0xd08f48, OLD = 0xc48f4e, RED = 0x64362f, GREY = 0x5f5852, WHITE = 0xe8e5dc, DARK = 0x35302c;
/** Corners of the walls; floors of the front; levels. */
const W = -91.05, E = -74.55, FRONT = -127.95, SEAM = -79.5, WING = -134.35, BACK = [[-93.3, -146], [-81.3, -148.15]], COURT = 83.78, FLOORS = [86.8, 89.2, 91.9], BOARDED = 91.8;

// Planes of the roof; knees of both half hips, ridge ends, valley between the great roof and the wing.
const west = (x, z) => 0.4366 * x - 0.0697 * z + 124.41, east = (x, z) => -0.4395 * x + 0.0626 * z + 67.198;
const south = (x, z) => 0.0057 * x - 0.5463 * z + 24.088, north = (x, z) => 0.0003 * x + 0.5889 * z + 172.817;
const through = (a, b, c) => { const [p, q] = [[b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]], n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]]; return (x, z) => a[1] - (n[0] * (x - a[0]) + n[2] * (z - a[2])) / n[1]; };
const top = (plane, [x, z]) => [x, plane(x, z), z];
const EAVE = -127.15, APEX = [[-85.08, -131], [-87.26, -145.4], [-74.9, -131.39]], KNEES = [[-87.72, EAVE], [-81.3, EAVE], [-90.9, -147.02], [-84, -148.27]], VALLEY = [[-77.07, EAVE], [-82.93, -131.39], [-78.1, -135.4]];
const front = through(top(west, APEX[0]), top(west, KNEES[0]), top(east, KNEES[1])), rear = through(top(west, APEX[1]), top(west, KNEES[2]), top(east, KNEES[3])), gable = (x) => 95.42 - 0.547 * (x - APEX[2][0]);
const great = (x, z) => Math.min(west(x, z), east(x, z), front(x, z), rear(x, z)), roof = (x, z) => (x > -84 && z > -135.5 ? Math.max(great(x, z), Math.min(south(x, z), north(x, z), gable(x))) : great(x, z));
const under = (x, z) => roof(x, z) - 0.1;

const kit = houseKit((x, z) => [x, z]), wood = (shade, k) => color(shade).multiplyScalar(0.86 + 0.06 * ((k * 7) % 5));
const facing = (e) => Math.atan2(e.normal[0], e.normal[1]);
const outline = (points) => new T.Shape(points.map((p) => new T.Vector2(...p)));
const mirrored = (half) => sawnBoard(outline([...half, ...half.map(([x, y]) => [-x, y]).reverse()]));

/** Fir tree sawn in a board, 1 by 1. */
const TREE = mirrored([[0.02, 0.5], [0.2, 0.3], [0.1, 0.3], [0.32, 0.08], [0.16, 0.08], [0.42, -0.14], [0.22, -0.14], [0.5, -0.36], [0.12, -0.36], [0.12, -0.5]]);
/** Parapet of 1.8 m: steps down to the middle, and the slot for the rain above the floor. */
const parapet = outline([[-0.9, 0], [0.9, 0], [0.9, 0.98], [0.52, 0.98], [0.52, 0.83], [0.36, 0.83], [0.36, 0.69], [0.21, 0.69], [0.21, 0.55], [-0.21, 0.55], [-0.21, 0.69], [-0.36, 0.69], [-0.36, 0.83], [-0.52, 0.83], [-0.52, 0.98], [-0.9, 0.98]]);
parapet.holes.push(new T.Path([[-0.5, 0.1], [0.5, 0.1], [0.5, 0.19], [-0.5, 0.19]].map((p) => new T.Vector2(...p))));
const PARAPET = sawnBoard(parapet);
/** Brackets, `x` away from the wall and `y` from the slab down: stepped concrete, and curved wood under the gallery. */
const STEPPED = sawnBoard(outline([[0, 0], [0.62, 0], [0.62, -0.09], [0.47, -0.12], [0.47, -0.2], [0.31, -0.24], [0.31, -0.32], [0.16, -0.36], [0.13, -0.46], [0, -0.46]]));
const CURVED = sawnBoard(outline([[0, 0], [0.78, 0], [0.78, -0.12], [0.6, -0.14], [0.42, -0.22], [0.27, -0.36], [0.17, -0.52], [0.16, -0.68], [0.09, -0.74], [0, -0.7]]));
/** Goblet sawn through an old board. */
const board = outline([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]), cup = [[0.1, 0.36], [0.28, 0.4], [0.3, 0.2], [0.08, 0.1], [0.08, -0.02], [0.24, -0.12], [0.2, -0.26], [0.02, -0.32]];
board.holes.push(new T.Path([...cup, ...cup.map(([x, y]) => [-x, y]).reverse()].map((p) => new T.Vector2(...p))));
const GOBLET = sawnBoard(board);

const bracket = (e, geometry, material, u, y, thick, shade) => { const [x, , z] = e.at(u, 0, 0); object(geometry, material, x, y, z, 1, 1, thick, facing(e) - Math.PI / 2, shade); };

/** White moulding round an opening, leaves folded on both sides of it. `door`: down to the floor. */
function opening(e, u, low, high, width, { door = false, folded = true, joinery = JOINERY } = {}) {
  const y = (low + high) / 2, h = high - low, side = width / 2 + 0.063;
  openGlazing(e, u, y, width, h, joinery, door);
  for (const s of [-1, 1]) {
    if (folded) for (const [k, shade] of [LEAF, SLATS, LEAF].entries()) fixtureBox(e, k === 1 ? "paint" : "timber", u + s * (side + 0.022 + 0.034 * k), y, 0.075, 0.03, h + 0.04, 0.15, wood(shade, k));
    fixtureBox(e, "plaster", u + s * (side + (folded ? 0.17 : 0.05)), y + (door ? 0.045 : 0.03), 0.02, 0.1, h + (door ? 0.09 : 0.06), 0.04, WHITE);
  }
  fixtureBox(e, "plaster", u, high + 0.12, 0.02, 2 * side + (folded ? 0.44 : 0.2), 0.1, 0.04, WHITE);
}
/** Moulded sill on two small consoles. */
function sill(e, u, y, width) {
  fixtureBox(e, "plaster", u, y - 0.045, 0.09, width, 0.09, 0.18, WHITE);
  for (const s of [-1, 1]) fixtureBox(e, "plaster", u + s * (width / 2 - 0.14), y - 0.19, 0.045, 0.13, 0.2, 0.09, WHITE);
}
/** Closed leaves of the doors: brown frames and a column of cream slats in each. */
function striped(e, u, low, high, width) {
  const leaf = width / 4, y = (low + high) / 2, h = high - low;
  setWindow(e, u, y, width, h, 0, 0.12, [() => {
    for (let k = 0; k < 4; k++) {
      const c = u - width / 2 + leaf * (k + 0.5), bar = leaf * 0.31, n = Math.round((h - 0.3) / 0.085);
      for (const s of [-1, 1]) fixtureBox(e, "timber", c + (s * (leaf - bar - 0.008)) / 2, y, 0.05, bar, h, 0.045, wood(LEAF, k));
      for (const end of [-1, 1]) fixtureBox(e, "timber", c, y + (end * (h - 0.15)) / 2, 0.05, leaf - 2 * bar, 0.15, 0.04, wood(LEAF, k));
      for (let i = 0; i < n; i++) fixtureBox(e, "paint", c, low + 0.15 + ((h - 0.3) * (i + 0.5)) / n, 0.044 + 0.006 * (i % 2), leaf - 2 * bar, (h - 0.3) / n - 0.008, 0.03, SLATS);
    }
  }, null]);
  for (const s of [-1, 1]) fixtureBox(e, "plaster", u + s * (width / 2 + 0.07), y + 0.045, 0.02, 0.12, h + 0.09, 0.04, WHITE);
  fixtureBox(e, "plaster", u, high + 0.12, 0.02, width + 0.26, 0.1, 0.04, WHITE);
}

/** Small concrete balcony, its parapet stepped down to three steel bars. */
function stepped(e, u, floor) {
  const d = 0.84, yaw = facing(e), [x, , z] = e.at(u, 0, d - 0.05);
  slabOf(e, u - 0.96, u + 0.96, d + 0.05, floor, 0.17);
  object(PARAPET, "plaster", x, floor, z, 1, 1, 0.1, yaw, YELLOW);
  for (const s of [-1, 1]) {
    fixtureBox(e, "plaster", u + s * 0.85, floor + 0.49, (d - 0.1) / 2, 0.1, 0.98, d - 0.1, YELLOW);
    bracket(e, STEPPED, "plaster", u + s * 0.68, floor - 0.17, 0.17, CREAM);
  }
  for (const [h, half] of [[0.94, 0.53], [0.8, 0.37], [0.66, 0.22]]) beam("paint", e.at(u - half, floor + h, d - 0.05), e.at(u + half, floor + h, d - 0.05), 0.012, 0x6b6660, true);
}
const slabOf = (e, a, b, depth, level, thick) => {
  const at = (u, v, y) => e.at(u, y, v), ring = [[a, 0], [b, 0], [b, depth], [a, depth]], { plaster } = getBuildingContext().batches, [p, q, r, s] = ring.map(([u, v]) => at(u, v, level - thick));
  castSlab(at, ring, () => level, level - thick, CREAM);
  plaster.quad(...((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0 ? [s, r, q, p] : [p, q, r, s]), color(CREAM));
};

/** Long balcony of the first floor: slab on four brackets, white railing with an arch before each door. */
function railing(e, a, b, floor, doors) {
  const d = 0.84, high = 0.96, out = d - 0.05, paint = (p, q, r) => beam("paint", p, q, r, 0xefeee9, true);
  slabOf(e, a, b, d, floor, 0.17);
  for (const u of [a + 0.35, mix(a, b, 0.36), mix(a, b, 0.66), b - 0.35]) bracket(e, STEPPED, "plaster", u, floor - 0.17, 0.17, CREAM);
  const corners = [[a + 0.05, 0.02], [a + 0.05, out], [b - 0.05, out], [b - 0.05, 0.02]];
  for (let k = 1; k < 4; k++) {
    const [p, q] = [corners[k - 1], corners[k]], at = (t, h) => e.at(mix(p[0], q[0], t), floor + h, mix(p[1], q[1], t)), run = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(run / 0.145);
    for (const [h, r] of [[high, 0.02], [0.1, 0.013]]) paint(at(0, h), at(1, h), r);
    for (let i = k === 1 ? 0 : 1; i <= n; i++) {
      const u = mix(p[0], q[0], i / n), short = k === 2 && doors.some((c) => Math.abs(u - c) < 0.36);
      paint(at(i / n, i === n || i === 0 ? 0 : 0.1), at(i / n, short ? high - 0.24 : high), i === n || i === 0 ? 0.016 : 0.009);
    }
  }
  for (const c of doors) {
    paint(e.at(c - 0.42, floor + high - 0.24, out), e.at(c + 0.42, floor + high - 0.24, out), 0.01);
    for (const [m, r] of [[0, 0.2], [-0.29, 0.1], [0.29, 0.1]]) for (let i = 0; i < 6; i++) {
      const p = (t) => e.at(c + m - r * Math.cos((Math.PI * t) / 6), floor + high - 0.24 + r * Math.sin((Math.PI * t) / 6), out);
      paint(p(i), p(i + 1), 0.008);
    }
  }
}

/** Wooden gallery of the attic: fir trees sawn in green boards between brown rails, on curved brackets. */
function gallery(e, a, b, floor) {
  const d = 0.86, n = 11, [low, high] = [floor + 0.12, floor + 0.82];
  for (let k = 0; k < 6; k++) fixtureBox(e, "timber", (a + b) / 2, floor - 0.02, 0.07 + 0.14 * k, b - a, 0.04, 0.134, wood(RAIL, k));
  fixtureBox(e, "timber", (a + b) / 2, floor - 0.06, d - 0.02, b - a + 0.06, 0.15, 0.04, wood(RAIL, 4));
  for (const u of [a + 0.08, a + 1.85, a + 3.1, a + 4.8, a + 6.1, b - 0.08]) bracket(e, CURVED, "timber", u, floor - 0.04, 0.1, wood(RAIL, Math.round(u)));
  const sides = [[kit.side([W + a + 0.03, FRONT + 0.02], [W + a + 0.03, FRONT + d - 0.05], -1), 0], [e, d - 0.05], [kit.side([W + b - 0.03, FRONT + 0.02], [W + b - 0.03, FRONT + d - 0.05], 1), 0]];
  sides.forEach(([g, off], side) => {
    const [from, to] = side === 1 ? [a + 0.03, b - 0.03] : [0, g.len], run = to - from, bays = side === 1 ? 5 : 1, trees = side === 1 ? 36 : 3, yaw = facing(g);
    fixtureBox(g, "timber", (from + to) / 2, high + 0.03, off, run + 0.08, 0.06, 0.1, wood(RAIL, 1));
    fixtureBox(g, "timber", (from + to) / 2, low - 0.03, off, run, 0.06, 0.06, wood(RAIL, 3));
    for (let k = side === 1 ? 0 : 1; k <= (side === 1 ? bays : 0); k++) fixtureBox(g, "timber", mix(from, to, k / bays), (floor + high) / 2, off, 0.07, high - floor, 0.07, wood(RAIL, k));
    for (let k = 0; k < trees; k++) { const [x, , z] = g.at(from + (run * (k + 0.5)) / trees, 0, off); object(TREE, "timber", x, (low + high) / 2, z, Math.min(0.2, (run / trees) * 0.94), high - low, 0.024, yaw, wood(FIR, k + n)); }
  });
}

/** Small hipped roof of slates over the entrance, on two carved brackets. */
function porch(e, u) {
  const { batches } = getBuildingContext(), [half, out, low, high] = [1.1, 1.15, 86.52, 87.38], L = e.at(u - half, low, 0), R = e.at(u + half, low, 0), l = e.at(u - half, low, out), r = e.at(u + half, low, out), peak = e.at(u, high, 0.02), tone = color(0xa3a4a0);
  topTri(batches.tiles, l, r, peak, tone, [[0, 0], [1.4, 0], [0.7, 0.9]]);
  topTri(batches.tiles, L, l, peak, tone, [[0, 0], [0.75, 0], [0, 0.9]]);
  topTri(batches.tiles, r, R, peak, tone, [[0, 0], [0.75, 0], [0.75, 0.9]]);
  for (let k = 0; k < 8; k++) fixtureBox(e, "timber", u, low - 0.03, 0.07 + 0.135 * k, 2 * half - 0.06, 0.04, 0.128, wood(HONEY, k));
  fixtureBox(e, "plaster", u, low - 0.03, out - 0.02, 2 * half, 0.1, 0.06, CREAM);
  for (const s of [-1, 1]) {
    fixtureBox(e, "plaster", u + s * (half - 0.08), low - 0.05, 0.56, 0.06, 0.1, 1.06, CREAM);
    const [x, , z] = e.at(u + s * 0.88, 0, 0);
    object(CURVED, "plaster", x, low - 0.08, z, 1.25, 1, 0.16, facing(e) - Math.PI / 2, CREAM);
  }
  openGlazing(e, u, COURT + 1.08, 0.92, 2.1, 0x5a3a2a, true);
  for (const s of [-1, 1]) fixtureBox(e, "plaster", u + s * 0.7, COURT + 1.2, 0.04, 0.22, 2.4, 0.08, CREAM);
  fixtureBox(e, "plaster", u, COURT + 2.32, 0.04, 1.18, 0.16, 0.08, CREAM);
}

function streetFront() {
  const plaster = [[84.22, "plaster", PLINTH], [99, "plaster", YELLOW]], end = (x) => x - W;
  const e = kit.wall([W, FRONT], [E, FRONT], -1, under, [[end(-87.2), plaster], [end(-82.07), plaster], [end(SEAM), plaster], [end(-78.2), [[84.22, "plaster", PLINTH], [BOARDED, "plaster", YELLOW], [99, "timber", 0xe2ab74]]], [99, [[84.22, "plaster", PLINTH], [BOARDED, "plaster", YELLOW], [99, "timber", 0xe2ab74]]]], { foot: 82.7 });
  const [first, second, attic] = FLOORS, columns = [3.6, 6.53, 9.7, 14.35], narrow = 1.62;
  for (const [low, high] of [[87.62, 88.88], [90.05, 91.38]]) { opening(e, narrow, low, high, 0.62); sill(e, narrow, low - 0.08, 1.2); }
  columns.forEach((u, k) => {
    opening(e, u, first + 0.03, 88.85, 0.78, { door: true });
    if (k < 2) striped(e, u, second + 0.03, 91.35, 0.92); else opening(e, u, second + 0.03, 91.35, 0.78, { door: true });
    stepped(e, u, second);
    if (k === 0 || k === 3) stepped(e, u, first);
  });
  railing(e, 5.55, 10.65, first, [6.53, 9.7]);
  opening(e, 6.9, attic + 0.03, 93.95, 0.72, { door: true, folded: false });
  openShutters(e, 6.9 - 0.43, 6.9 + 0.43, attic + 0.05, 93.98, LEAF, { gap: 0.02, louvres: true });
  gallery(e, 2.55, 10.55, attic);
  // Ground floor: porch, glazed door of the living room, two windows.
  porch(e, 1.7);
  opening(e, 5.5, COURT + 0.04, 85.85, 1.85, { door: true, folded: false });
  opening(e, 8.05, 84.75, 85.8, 1.85, { folded: false });
  sill(e, 8.05, 84.7, 2.25);
  opening(e, 13.65, 85, 85.98, 1.1, { folded: false });
  sill(e, 13.65, 84.95, 1.45);
  const [x, , z] = e.at(8.05, 0, 0.42);
  benchAt(x, z, Math.PI, COURT);
}

/** Guard of old upright boards from `a` to `b`, goblets sawn through those of `cups`. */
function oldGuard(e, a, b, low, high, d, shade, cups, wide = 0.15) {
  const n = Math.round((b - a) / wide), w = (b - a) / n, yaw = facing(e);
  for (let k = 0; k < n; k++) {
    const u = a + w * (k + 0.5), y = (low + high) / 2 + 0.012 * (((k * 5) % 7) - 3);
    if (!cups(k)) { fixtureBox(e, "timber", u, y, d, w - 0.008, high - low, 0.028, wood(shade, k)); continue; }
    const [x, , z] = e.at(u, 0, d);
    object(GOBLET, "timber", x, y, z, w - 0.008, high - low, 0.028, yaw, wood(shade, k));
  }
}

function farm() {
  const stone = [87.6, "masonry", STONES], rough = [91.7, "limed", ROUGH], red = [99, "timber", RED];
  const e = kit.wall([W, FRONT], BACK[0], 1, under, [[5.55, [[84.22, "plaster", PLINTH], [91.88, "plaster", YELLOW], [99, "timber", OLD]]], [6.95, [stone, rough, red]], [16.85, [[87.05, "masonry", STONES], rough, red]], [17.6, [[87.9, "masonry", STONES], rough, red]], [99, [[87.9, "masonry", STONES], rough, [99, "block", BLOCKS]]]], { foot: 83.4 });
  // Doors of the upper floor in their cement surrounds.
  for (const [a, b] of [[6.6, 7.65], [9.4, 10.45], [11.5, 12.55], [14.85, 15.9]]) {
    openGlazing(e, (a + b) / 2, 90.56, b - a - 0.12, 1.72, 0x7a4430, true);
    fixtureBox(e, "plaster", (a + b) / 2, 91.59, 0.02, b - a + 0.5, 0.18, 0.05, 0x9a968c);
  }
  // Long weathered balcony, with its scalloped fascia and joists.
  const [a, b, floor, d] = [5.6, 13.4, 89.6, 0.9];
  for (let k = 0; k < 6; k++) fixtureBox(e, "timber", (a + b) / 2, floor - 0.025, 0.08 + 0.15 * k, b - a, 0.05, 0.144, wood(GREY, k));
  for (const u of [6.1, 8.9, 12.9]) fixtureBox(e, "timber", u, floor - 0.17, 0.44, 0.2, 0.2, 0.86, wood(0x5c4a40, 2));
  scalloped((t) => e.at(mix(a, b, t), floor + 0.04, d + 0.02), 0x6f645c);
  oldGuard(e, a, b, floor - 0.02, floor + 0.88, d, GREY, (k) => [3, 5, 6, 16, 18, 19, 30, 32, 33, 41, 43, 45].includes(k));
  for (const u of [a + 0.015, b - 0.015]) { const s = kit.side(e.at(u, 0, 0.02).filter((_, k) => k !== 1), e.at(u, 0, d - 0.03).filter((_, k) => k !== 1), u < 9 ? 1 : -1); oldGuard(s, 0, s.len, floor - 0.02, floor + 0.88, 0, GREY, () => false); }
  for (const [p, q] of [[[a, 0], [a, d]], [[a, d], [b, d]], [[b, d], [b, 0]]]) beam("paint", e.at(p[0], floor + 0.95, p[1]), e.at(q[0], floor + 0.95, q[1]), 0.017, DARK, true);
  for (let k = 0; k <= 4; k++) beam("paint", e.at(mix(a, b, k / 4), floor, d - 0.035), e.at(mix(a, b, k / 4), floor + 0.95, d - 0.035), 0.014, DARK, true);
  // Small guard of newer boards before the last door, steel joist above the workshop.
  oldGuard(e, 14.5, 16.25, 89.58, 90.5, 0.1, 0x9a5c40, (k) => k % 3 === 1, 0.146);
  beam("paint", e.at(14.4, 90.56, 0.1), e.at(16.35, 90.56, 0.1), 0.016, DARK, true);
  fixtureBox(e, "paint", 15.75, 89.44, 0.05, 4.7, 0.12, 0.1, 0x4a413c);
  // Barn door with its low arch, workshop glazed over boards.
  setWindow(e, 8.62, 88.4, 0.95, 1.55, 0, 0.12, [() => {
    for (const s of [-1, 1]) for (const y of [87.99, 88.84]) fixtureBox(e, "paint", 8.62 + s * 0.235, y, 0.025, 0.36, y < 88.5 ? 0.62 : 0.86, 0.02, 0x40484a);
    for (const [u, y, w, h] of [[8.17, 88.4, 0.05, 1.55], [9.07, 88.4, 0.05, 1.55], [8.62, 88.4, 0.1, 1.55], [8.62, 87.65, 0.95, 0.06], [8.62, 88.36, 0.95, 0.07], [8.62, 89.2, 0.95, 0.12]]) fixtureBox(e, "paint", u, y, 0.05, w, h, 0.05, DARK);
  }, null]);
  const [l, r] = [14.25, 16.75], mid = (l + r) / 2;
  setWindow(e, mid, 88.15, r - l, 2.3, 0, 0.12, [() => {
    fixtureBox(e, "paint", mid, 88.55, 0.02, r - l, 1.5, 0.03, 0x4c5659);
    for (let k = 0; k <= 4; k++) fixtureBox(e, "paint", mix(l + 0.03, r - 0.03, k / 4), 88.55, 0.05, 0.05, 1.5, 0.05, DARK);
    for (const y of [87.82, 88.62, 89.27]) fixtureBox(e, "paint", mid, y, 0.048, r - l, 0.05, 0.04, DARK);
    for (let k = 0; k < 17; k++) fixtureBox(e, "timber", l + ((r - l) * (k + 0.5)) / 17, 87.4, 0.04, (r - l) / 17 - 0.008, 0.8, 0.03, wood(0x6d5246, k));
  }, null]);
  // Drive: cellar door under its stone arch, small shuttered window, row of stones at the foot of the wall.
  setDoor(e, 6.22, COURT + 0.2, 0.95, 1.92, 0x8a4c30);
  fixtureBox(e, "glass", 6.22, 85.5, 0.13, 0.42, 0.42, 0.02, 0x6d8480);
  for (let k = 0; k < 9; k++) {
    const t = -0.62 + (1.24 * k) / 8, [x, y, z] = e.at(6.22 + 0.98 * Math.sin(t), 85.42 + 0.98 * Math.cos(t), 0.05);
    box("stone", x, y, z, 0.13, 0.3, 0.16, facing(e), wood(0xa79c8c, k));
  }
  setWindow(e, 4.87, 85.1, 0.5, 0.66, 0, 0.1, [() => closedShutters(e, 4.87, 85.1, 0.5, 0.66, 0x8d8474), null]);
  for (const s of [-1, 1]) fixtureBox(e, "plaster", 4.87 + s * 0.3, 85.1, 0.02, 0.1, 0.66, 0.05, WHITE);
  fixtureBox(e, "plaster", 4.87, 85.48, 0.02, 0.7, 0.1, 0.05, WHITE);
  fixtureBox(e, "plaster", 4.87, 84.71, 0.05, 0.84, 0.09, 0.14, WHITE);
  rubbleWall([[2.9, 0.22], [5.4, 0.22]].map(([u, out]) => { const [x, , z] = e.at(u, 0, out); return [x, z]; }), { height: 0.42, width: 0.36, shade: STONES, seed: 511 });
  const gutter = [[-92.19, 92.94, -127.54], [-91.6, 92.4, -127.85]], [x, , z] = e.at(0.35, 0, 0.08);
  pipe(...gutter, [x, 92.05, z], [x, 84, z]);
}

/** Back and east side, seen from the meadow: boards over rough render as on the drive; lean-to of sheets along the back. */
function backs() {
  const skin = all([87.6, "masonry", STONES], [91.7, "roughcast", ROUGH], [99, "timber", RED]);
  const [nw, ne] = BACK, reach = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]), along = (x) => ((x - nw[0]) / (ne[0] - nw[0])) * reach, list = skin[0][1];
  const n = kit.wall(nw, ne, 1, under, [[along(-90.6), list], [along(-84.1), list], [99, list]], { foot: 86.6 });
  const door = (u, w, h) => { setDoor(n, u, 87.55, w, h, 0x6a4c3c); };
  door(3.4, 2.3, 2.1);
  door(8.6, 0.95, 1.95);
  for (const u of [4.2, 7.6]) openGlazing(n, u, 91.0, 0.85, 1.05, 0x7a4430);
  meadowSide({ E, SEAM, WING, FRONT, end: ne, under });
  // Lean-to: sheets from the wall to a beam on posts.
  const lie = kit.side([-93.05, -146.05], [-81.7, -148.1], 1), deep = 2.45, level = (d) => 90.5 - 0.28 * d;
  for (let k = 0; k < 6; k++) { const [p, q] = [(lie.len * k) / 6, (lie.len * (k + 1)) / 6 + 0.04], y = 0.012 * (k % 2), at = (u, d) => lie.at(u, level(d) + y, d); corrugated([at(p, deep), at(q, deep), at(q, 0.04), at(p, 0.04)], [0x8f9391, 0x9a9b97, 0x7d8280][k % 3], { rust: 0.3, seed: 510 + k }); }
  for (const d of [0.12, 1.2, deep - 0.2]) beam("timber", lie.at(0.05, level(d) - 0.09, d), lie.at(lie.len - 0.05, level(d) - 0.09, d), 0.12, wood(0x7a6250, Math.round(d * 3)), false, 0.13);
  for (let k = 0; k <= 4; k++) { const u = mix(0.15, lie.len - 0.15, k / 4); beam("timber", lie.at(u, 86.9, deep - 0.2), lie.at(u, level(deep - 0.2) - 0.14, deep - 0.2), 0.15, wood(0x7a6250, k), false, 0.15); }
  // East end closed by grey boards, brown under the sheets, with an old white door.
  const [p, q] = [lie.at(lie.len - 0.12, 0, 0.04), lie.at(lie.len - 0.12, 0, deep - 0.12)], close = kit.side([p[0], p[2]], [q[0], q[2]], p[0] < q[0] ? 1 : -1), gable = close.normal[0] > 0 ? close : kit.side([p[0], p[2]], [q[0], q[2]], p[0] < q[0] ? -1 : 1), n2 = 14;
  for (let i = 0; i < n2; i++) {
    const u = (gable.len * (i + 0.5)) / n2, w = gable.len / n2 - 0.006, head = level(0.04 + u) - 0.05, split = head - 0.35 - 0.12 * ((i * 5) % 4), low = u > 0.4 && u < 1.24 ? 89.62 : 87.2;
    if (split > low) fixtureBox(gable, "timber", u, (low + split) / 2, 0, w, split - low, 0.03, wood(0xa39c94, i));
    fixtureBox(gable, "timber", u, (Math.max(split, low) + head) / 2, 0, w, head - Math.max(split, low), 0.03, wood(0xa8734a, i));
  }
  fixtureBox(gable, "paint", 0.82, 88.6, 0.01, 0.82, 2.0, 0.045, 0xd9d8d2);
  for (const u of [0.63, 1.01]) for (let i = 0; i < 5; i++) fixtureBox(gable, "paint", u, 87.86 + 0.38 * i, 0.036, 0.3, 0.3, 0.012, 0xc6c6c2);
}

/** Garage open on the drive: slab level with the yard of the workshop, retaining walls on the bank side. */
function garage() {
  const [a, , c, d] = SLAB, at = (x, z, y) => [x, y, z], low = SLAB_TOP - 0.45;
  castSlab(at, SLAB, () => SLAB_TOP, low, CAST);
  const { plaster } = getBuildingContext().batches, ring = SLAB.map(([x, z]) => at(x, z, low));
  plaster.quad(...((ring[1][2] - ring[0][2]) * (ring[2][0] - ring[0][0]) - (ring[1][0] - ring[0][0]) * (ring[2][2] - ring[0][2]) > 0 ? ring.slice().reverse() : ring), color(CAST));
  const wall = { width: 0.34, shade: 0xaaa79d, base: () => DRIVE - 0.4, material: "block" };
  renderedWall([[a[0] + 0.12, a[1] - 0.06], [d[0] + 0.19, d[1] + 0.2]], { ...wall, topAt: () => low });
  renderedWall([[d[0] + 0.36, d[1] + 0.21], [c[0] + 0.02, c[1] + 0.19]], { ...wall, topAt: () => low });
}

function roofs() {
  const [F, B, G] = APEX, [kfw, kfe, kbw, kbe] = KNEES, [low, meet, corner] = VALLEY, moss = 0x68705c, orange = 0xa07a62, dark = 0x56544e;
  const nw = [-94.3, -146.4], ne = [-80.55, -148.85], hip = [[-73.4, -129.84], [-73.4, -132.77]];
  const uv = ([x, , z]) => [z / 1.6, x / 1.6];
  roofing([
    [[kfw, kfe, F], front, "tiles", orange], [[[-92.1, EAVE], kfw, F, B, kbw, nw], west, "tiles", moss],
    [[F, kfe, low, meet], east, "tiles", moss], [[F, meet, B], east, "tiles", moss], [[meet, corner, ne, kbe, B], east, "tiles", moss], [[kbw, B, kbe], rear, "tiles", 0x5c6058],
    [[low, [-73.4, EAVE], hip[0], G, meet], south, "tiles", orange], [[G, hip[1], [-73.4, -135.4], corner, meet], north, "tiles", dark], [[hip[0], hip[1], G], gable, "tiles", orange],
  ], uv, { fascia: 0xd3cbbb, timber: HONEY });
  const eave = (z) => -92.1 + 0.1143 * (z - EAVE);
  snowStops((z, u, y) => [eave(z) + u, y, z], (u, z) => west(eave(z) + u, z), 9, [-145.6, -127.8], [0.7, 1.9]);
  for (const [x, z, w, rise, shade] of [[-85.75, -135.75, 0.92, 1.5, 0x8e867a], [-87.3, -135.4, 0.5, 2.1, 0x7e756b], [-84.55, -140.6, 0.52, 1.4, 0xa39a8c], [-75.2, -132.7, 0.5, 1.3, 0xb9ae9c]]) roofStack([x, z], roof(x, z) - 0.4, roof(x, z) + rise, w, -0.125, shade);
  const rim = (z) => -78.1 + 0.1822 * (z + 135.4);
  snowStops((z, u, y) => [rim(z) - u, y, z], (u, z) => east(rim(z) - u, z), 9, [-148, -136.4], [0.8, 2.3]);
  // Finials of glazed clay on the ends of the ridges.
  for (const [[x, z], shade] of [[F, 0x8a8a80], [B, 0xa89084], [G, 0xa89084]]) profile(x, roof(x, z) - 0.02, z, [[0.09, 0], [0.1, 0.12], [0.04, 0.16], [0.045, 0.22], [0.1, 0.32], [0.085, 0.42], [0.03, 0.55], [0, 0.6]], 0, "tiles", shade, 14);
  // Purlins under the front half hip and the eaves of the wing.
  for (const x of [-90.2, -78.9]) beam("timber", [x, roof(x, FRONT) - 0.27, FRONT - 0.1], [x, roof(x, EAVE + -0.1) - 0.27, EAVE - 0.1], 0.14, HONEY, false, 0.18);
}

export function addYellowHouse() {
  streetFront();
  farm();
  backs();
  garage();
  roofs();
  // Mound of earth before the workshop, under dead grass and weeds gone to seed (fjIb4oYf).
  dryGrass(getBuildingContext().batches.standingGrass, 3200, (random) => {
    const [a, r] = [2 * Math.PI * random(), Math.sqrt(random())], x = -101.8 + 3 * r * Math.cos(a), z = -136.6 + 4.4 * r * Math.sin(a);
    return [x, ground(x, z), z];
  }, 51, 1.05, [0xac966e, 0x86804d, 0x646e34, 0x717a3e, 0xa0895e, 0x57622c]);
}
