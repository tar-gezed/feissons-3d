// House n° 40 above the D89B: garages of rubble under a deep terrace, white floor, larch gable that stands on two posts over the terrace, loggia with
// its truss and its narrow balcony. Every guard is sawn: spindles above, boards pierced with stars below. Roof from the IGN LiDAR; walls, openings and
// timbers measured on five photographs of December 2026 solved on it (a few centimetres). The south wall, hidden, follows the plan.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { diamondAt, TERRACE, YARD } from "../../world/diamondChalet.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { boardWall, openShutters } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, chimneyHead, fixtureBox, object, openGlazing, paneWindow, profile, sawnBoard, setWindow } from "../primitives.js";
import { snowStops, solarPanels } from "../roofFittings.js";
import { slab } from "./boardedValley.js";
import { boarded, hole, wood } from "./bendFarm.js";
import { scalloped } from "./heartChalet.js";

const RENDER = 0xecdccd, STONES = 0xa59f92, TILES = 0x5e5d50, VERGE = 0x6e6d60;
/** Larch of the gable in full light, boards of the north wall, timbers, guards gone grey, garage doors, joinery, old dark oak. */
const LARCH = color(0xc98440).multiplyScalar(1.32), OLD = color(0x97683e).multiplyScalar(1.5), TIMBER = color(0xc08446).multiplyScalar(1.35), BROWN = color(0x97704a).multiplyScalar(1.4), GUARD = color(0x7e6550);
const PLANKS = color(0x8c7050), ORANGE = color(0xcb7436).multiplyScalar(1.25), JOINERY = color(0xd08a50).multiplyScalar(1.35), OAK = color(0x7c6350).multiplyScalar(1.15);
/** North and south walls, end of the white block, front, recess, back wall; end of the loggia; floors. */
const BACKING = 0x3a2a22, N = 1.2, S = 12.5, BLOCK = 5.28, F = 1.62, RECESS = 2.93, B = 11, LOGGIA = 8.5, WAIST = 47.42, UPPER = 47.62;
const EDGE = 0.12, STONE_FACE = 0.92, BALCONY = 0.45;

const plane = (a, b, c) => (x, z) => c + a * (x - 161) + b * (z - 130), north = plane(0.23365, 0.38632, 52.17833), south = plane(-0.23192, -0.3896, 51.77125);
const roof = (u, v) => { const p = diamondAt(u, v); return Math.min(north(...p), south(...p)); }, under = (u, v) => roof(u, v) - 0.12;
const ridge = (v) => { const p = diamondAt(0, v); return (south(...p) - north(...p)) / (0.46557 * 0.506 + 0.77592 * 0.8625); };
/** Dark rain pipe through these points. */
const drain = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.046, 0x3f4643, true); };
const kit = houseKit(diamondAt), point = (u, v, y) => { const [x, z] = diamondAt(u, v); return [x, y, z]; };

/** Four-pointed star with hollow sides, sawn through a board: `y` in the unit board, half width and half height. */
const star = (y, w, h) => [[0, h], [0.3 * w, 0.3 * h], [w, 0], [0.3 * w, -0.3 * h], [0, -h], [-0.3 * w, -0.3 * h], [-w, 0], [-0.3 * w, 0.3 * h]].map(([a, b]) => [a, y + b]);
const boards = new Map();
/** Unit board whose ends follow a slope (`lean`, rise over its width in heights of board), pierced with stars at the levels `ys`. */
function piercedBoard(lean, ys) {
  const key = `${lean.toFixed(3)}|${ys}`;
  if (!boards.has(key)) {
    const path = (points) => points.map(([a, b]) => new T.Vector2(a, b + a * lean)), shape = new T.Shape(path([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]));
    for (const y of ys) shape.holes.push(new T.Path(path(star(y, 0.47, 0.105))));
    boards.set(key, sawnBoard(shape));
  }
  return boards.get(key);
}
const half = [[0.2, -0.5], [0.24, -0.4], [0.16, -0.34], [0.38, -0.16], [0.5, 0], [0.38, 0.16], [0.16, 0.34], [0.24, 0.4], [0.2, 0.5]];
/** Flat spindle, swollen in the middle. */
const SPINDLE = sawnBoard(new T.Shape([...half, ...half.slice().reverse().map(([x, y]) => [-x, y])].map((p) => new T.Vector2(...p))));

/**
 * One bay of the lower guard from `a` to `b` along `e`; `foot(u)`: level of the floor. `stars`: 2 for two groups of four, 1 for two single stars.
 */
function bay(e, a, b, foot, stars, d = 0) {
  const run = b - a, slope = (foot(b) - foot(a)) / run, n = Math.round(run / 0.135), w = run / n, yaw = Math.atan2(e.normal[0], e.normal[1]);
  const mirror = e.along[0] * Math.cos(yaw) - e.along[1] * Math.sin(yaw) > 0 ? 1 : -1, high = 0.58, groups = [Math.round(n * 0.27), Math.round(n * 0.73) - 1];
  for (let k = 0; k < n; k++) {
    const u = a + w * (k + 0.5), beside = groups.some((g) => Math.abs(g - k) === 1), centre = groups.includes(k);
    const holes = stars === 2 ? (centre ? [-0.17, 0.17] : beside ? [0] : []) : stars === 1 && centre ? [0] : [], [x, y, z] = e.at(u, foot(u) + 0.27, d);
    object(piercedBoard((mirror * slope * w) / high, holes), "timber", x, y, z, w - 0.006, high, 0.026, yaw, wood(GUARD, k * 3 + Math.round(a * 5)));
  }
  const line = (lift, wide, thick, shade, out = 0) => beam("timber", e.at(a, foot(a) + lift, d + out), e.at(b, foot(b) + lift, d + out), wide, shade, false, thick);
  line(0.6, 0.075, 0.055, wood(GUARD, 4));
  line(0.95, 0.06, 0.05, wood(GUARD, 2));
  line(1.02, 0.12, 0.05, wood(GUARD, 6));
  const m = Math.round(run / 0.172);
  for (let k = 0; k < m; k++) {
    const u = a + (run * (k + 0.5)) / m, [x, y, z] = e.at(u, foot(u) + 0.777, d);
    object(SPINDLE, "timber", x, y, z, 0.075, 0.31, 0.03, yaw, wood(GUARD, k + 2));
  }
}
/** Square post with its sawn cap. */
function post(e, u, low, top, d, shade, size = 0.115) {
  fixtureBox(e, "timber", u, (low + top) / 2, d, size, top - low, size, shade);
  fixtureBox(e, "timber", u, top + 0.012, d, size + 0.04, 0.03, size + 0.04, wood(shade, 5));
}

/** Terrace of concrete over the garages, its stair along the front, guards with stars. */
function terrace() {
  const e = kit.side([0, EDGE], [13.6, EDGE], -1), places = [5.21, 6.87, 8.52, 10.18, 11.84, 13.52], flat = () => TERRACE, end = 3.15;
  slab(kit.side([0, RECESS], [13.6, RECESS], -1), 5.22, 13.6, RECESS - EDGE + 0.02, TERRACE - 0.02, 0.25);
  slab(kit.side([0, end], [13.6, end], -1), S, 13.6, end - RECESS, TERRACE - 0.02, 0.25);
  beam("timber", e.at(5.15, TERRACE - 0.12, 0.05), e.at(13.62, TERRACE - 0.12, 0.05), 0.062, wood(GUARD, 6), true);
  places.slice(1).forEach((u, k) => bay(e, places[k] + 0.06, u - 0.06, flat, k % 2 ? 1 : 2));
  for (const [k, u] of places.entries()) post(e, u, TERRACE - 0.22, TERRACE + 1.13, -0.01, wood(GUARD, k * 2));
  const s = kit.side([13.52, EDGE], [13.52, end], -1);
  beam("timber", s.at(0, TERRACE - 0.12, 0.09), s.at(s.len, TERRACE - 0.12, 0.09), 0.062, wood(GUARD, 1), true);
  bay(s, 0.06, s.len / 2 - 0.05, flat, 1);
  bay(s, s.len / 2 + 0.05, s.len - 0.06, flat, 1);
  for (const [k, u] of [s.len / 2, s.len].entries()) post(s, u, TERRACE - 0.22, TERRACE + 1.13, 0, wood(GUARD, k * 3 + 1));

  // Stair: solid steps at the foot, then a sloping slab over the wood pile.
  const steps = [diamondAt(5.24, 0.93), diamondAt(1.3, 0.93)], rise = (TERRACE - YARD) / 16, slope = (TERRACE - YARD) / 3.94, floor = (u) => TERRACE - slope * (5.24 - u);
  flight({ from: [...steps[0], TERRACE], to: [...steps[1], YARD], width: 1.3, count: 16, base: (s0) => Math.max(YARD - 0.25, 3.94 - s0 < 1.5 ? YARD - 0.25 : floor(5.24 - s0) - 0.34) }, 0xb5aea0, "aged", "plaster");
  const line = (u) => floor(u) + rise / 2;
  beam("timber", e.at(1.95, line(1.95) - 0.1, 0.06), e.at(5.2, line(5.2) - 0.1, 0.06), 0.058, wood(GUARD, 3), true);
  bay(e, 2.06, 3.54, line, 2);
  bay(e, 3.66, 5.15, line, 1);
  post(e, 2, YARD - 0.05, line(2) + 1.13, -0.01, wood(GUARD, 3));
  post(e, 3.6, line(3.6) - 0.2, line(3.6) + 1.13, -0.01, wood(GUARD, 1));
  const pile = kit.side([0, 0.35], [6, 0.35], -1);
  logPile(pile, 2.9, 4.4, () => YARD, (u) => Math.min(floor(u) - 0.42, YARD + 0.95), 0, 40, 0xb39a7c, 0.4);
}

/** Rubble front with its two garages. */
function garages() {
  const stones = all([99, "masonry", STONES]), low = { foot: YARD - 0.3 }, top = () => TERRACE - 0.18, under40 = (u) => Math.min(TERRACE - 0.18, TERRACE - 0.7 * (5.24 - u) - 0.24), door = 44.24, back = 1.5;
  kit.wall([2.75, STONE_FACE], [5.5, STONE_FACE], -1, (u) => under40(u), stones, low);
  kit.wall([8.07, STONE_FACE], [8.69, STONE_FACE], -1, top, stones, low);
  for (const [u, orient] of [[5.5, -1], [8.07, 1], [8.69, -1], [11.55, 1]]) kit.wall([u, STONE_FACE], [u, back + 0.12], orient, () => 44.45, stones, low);
  const e = kit.side([0, back], [13, back], -1);
  for (const [a, b, wa, wb] of [[5.5, 8.07, 5.92, 7.15], [8.69, 11.55, 9.3, 10.52]]) {
    const wide = b - a, m = (a + b) / 2, lights = [wa, wb].map((x) => [x + 0.25, 43.85]), n = Math.round(wide / 0.13), w = wide / n;
    fixtureBox(e, "timber", m, (YARD + door) / 2, -0.05, wide, door - YARD, 0.05, color(PLANKS).multiplyScalar(0.55));
    for (let k = 0; k < n; k++) {
      const u = a + w * (k + 0.5), light = lights.find(([x]) => Math.abs(x - u) < 0.29 + w / 2);
      const put = (y0, y1) => fixtureBox(e, "freshTimber", u, (y0 + y1) / 2, -0.012, w - 0.007, y1 - y0, 0.026, wood(PLANKS, k * 3));
      if (light) { put(YARD + 0.02, 43.58); put(44.12, door); } else put(YARD + 0.02, door);
    }
    for (const [x, y] of lights) {
      fixtureBox(e, "glass", x, y, -0.012, 0.52, 0.46, 0.02, 0x6d7674);
      for (const s of [-1, 1]) { fixtureBox(e, "timber", x + s * 0.285, y, 0.012, 0.075, 0.62, 0.05, ORANGE); fixtureBox(e, "timber", x, y + s * 0.27, 0.012, 0.5, 0.08, 0.05, ORANGE); }
    }
    for (const x of [a + 0.045, b - 0.045]) fixtureBox(e, "timber", x, (YARD + door) / 2, 0.02, 0.09, door - YARD, 0.07, ORANGE);
    fixtureBox(e, "timber", m, door + 0.03, 0.02, wide, 0.08, 0.07, ORANGE);
    fixtureBox(e, "iron", m - 0.05, YARD + 0.85, 0.02, 0.05, 0.12, 0.04, 0x3a3a38);
    // Heavy lintel level with the stones, ceiling of the opening behind it.
    beam("timber", point(a - 0.2, STONE_FACE + 0.13, 44.41), point(b + 0.2, STONE_FACE + 0.13, 44.41), 0.3, wood(ORANGE, 2), false, 0.24);
    beam("timber", point(a, 1.35, 44.36), point(b, 1.35, 44.36), 0.35, BROWN, false, 0.12);
  }
}

/** Glazed bay of the loft behind its sloping boards, under the truss. */
function sunBay(e, u) {
  const { batches } = getBuildingContext(), low = 47.86, brace = (x) => 48.9 + 0.436 * (x - 1.67), [a, b] = [1.95, 5.08], at = (x, y, d) => e.at(u(x), y, d);
  const corners = [at(a, low, -0.1), at(b, low, -0.1), at(b, brace(b) - 0.06, -0.1), at(a, brace(a) - 0.06, -0.1)];
  // Coordinates past 1: plain panes, no curtain drawn on them (materials.js, roomFragment).
  const flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0, uv = [[2, 2], [3, 2], [3, 3], [2, 3]];
  batches.glass.quad(...(flip ? corners.slice().reverse() : corners), color(0x62717c), flip ? uv.slice().reverse() : uv);
  for (let k = 0; k < 7; k++) {
    const y = 48 + k * 0.325, from = Math.max(a, 1.67 + (y + 0.1 - 48.9) / 0.436);
    if (b - from > 0.3) fixtureBox(e, "timber", u((from + b) / 2), y, 0.02, b - from, 0.125, 0.05, wood(ORANGE, k * 3));
  }
  for (const x of [a - 0.05, b + 0.05]) fixtureBox(e, "timber", u(x), (low + brace(x)) / 2, 0.02, 0.11, brace(x) - low, 0.09, wood(TIMBER, 2));
  return { low, brace, a, b };
}

function front() {
  const render = [WAIST, "plaster", RENDER], u = (x) => x - N;
  const e = kit.wall([N, F], [BLOCK, F], -1, under, all(render), { foot: YARD - 0.3 });
  boardWall(e, 0.01, u(BLOCK), () => WAIST - 0.02, () => 47.84, LARCH, { width: 0.17, seed: 2, spread: 0.2, back: BACKING });
  const { brace, a, b } = sunBay(e, u), high = (s) => under(s + N, F) - 0.02;
  // Boards between the truss and the roof, and on both sides of the glass.
  boardWall(e, 0.01, u(a - 0.1), () => 47.84, high, LARCH, { width: 0.17, seed: 4, spread: 0.2, back: BACKING });
  boardWall(e, u(a - 0.1), u(b + 0.1), (s) => brace(s + N) - 0.03, high, LARCH, { width: 0.17, seed: 9, spread: 0.2, back: BACKING });
  boardWall(e, u(b + 0.1), u(BLOCK) - 0.005, () => 47.84, high, LARCH, { width: 0.17, seed: 7, spread: 0.2, back: BACKING });
  openGlazing(e, u(3.34), 46.45, 1.08, 1.12, JOINERY);
  for (const [x, w, y, h] of [[2.7, 0.08, 46.45, 1.38], [3.98, 0.08, 46.45, 1.38], [3.34, 1.36, 47.12, 0.08]]) fixtureBox(e, "timber", u(x), y, 0.015, w, h, 0.04, BROWN);
  paneWindow(e, u(2.87), 44.03, 0.84, 0.38, { columns: 1, frame: 0x6b4a38, pane: 0x4a5155 });

  // Recess of the white floor, loggia above it.
  const wall = [[WAIST, "plaster", RENDER], [99, "paint", BACKING]], side = kit.wall([BLOCK, F], [BLOCK, RECESS], -1, under, all(wall[0]), { foot: TERRACE - 0.3 });
  const r = kit.wall([BLOCK, RECESS], [S, RECESS], -1, under, all(...wall), { foot: TERRACE - 0.3, ridge: ridge(RECESS) }), w = (x) => x - BLOCK;
  openGlazing(r, w(6.88), TERRACE + 1.12, 0.68, 2.14, JOINERY, true);
  openGlazing(r, w(10.52), TERRACE + 1.17, 1.05, 2.24, JOINERY, true);
  for (const [x, half0, top] of [[6.88, 0.46, 47.06], [10.52, 0.65, 47.16]]) { for (const s of [-1, 1]) fixtureBox(r, "timber", w(x) + s * half0, (TERRACE + top) / 2, 0.02, 0.07, top - TERRACE, 0.05, BROWN); fixtureBox(r, "timber", w(x), top + 0.03, 0.02, 2 * half0 + 0.07, 0.07, 0.05, BROWN); }
  const roofLine = (s) => under(BLOCK + s, RECESS) - 0.02, glazed = hole(w(6.83), UPPER + 0.98, 0.66, 1.9);
  boarded(r, 0.01, w(LOGGIA), () => WAIST, roofLine, LARCH, { width: 0.17, seed: 11, spread: 0.2 }, [glazed]);
  openGlazing(r, w(6.83), UPPER + 0.98, 0.66, 1.9, JOINERY, true);
  boardWall(side, 0.01, side.len, () => WAIST, (s) => under(BLOCK, F + s) - 0.02, LARCH, { width: 0.16, seed: 5, spread: 0.2, back: BACKING });
  const inner = kit.side([LOGGIA, F], [LOGGIA, RECESS], 1);
  boardWall(inner, 0.01, inner.len, () => WAIST, (s) => under(LOGGIA, F + s) - 0.02, LARCH, { width: 0.16, seed: 8, spread: 0.2, back: BACKING });
  // Lamp of the terrace.
  const lamp = r.at(w(8.62), 46.88, 0.1);
  profile(...lamp, [[0.05, -0.16], [0.085, -0.1], [0.085, 0.06], [0.06, 0.12], [0.02, 0.17]], 0, "paint", 0x5c6152, 8);

  // Upper room in larch over the terrace, on its beam and two braced posts.
  const g = kit.wall([LOGGIA, F], [S - 0.1, F], -1, under, all([47.6, null], [99, "paint", BACKING]), { foot: 47.5 }), t = (x) => x - LOGGIA, sash = [9.78, 49.02, 0.82, 0.94];
  boarded(g, 0, g.len, () => 47.6, (s) => under(LOGGIA + s, F) - 0.02, color(LARCH).multiplyScalar(0.94), { width: 0.15, seed: 21, spread: 0.22 }, [[t(sash[0]) - sash[2] / 2 + 0.01, t(sash[0]) + sash[2] / 2 - 0.01, sash[1] - sash[3] / 2 + 0.01, sash[1] + sash[3] / 2 - 0.01]]);
  {
    fixtureBox(g, "paint", t(sash[0]), sash[1], 0.02, sash[2], sash[3], 0.03, 0x8a877d);
    for (const s of [-1, 0, 1]) fixtureBox(g, "paint", t(sash[0]) + s * (sash[2] / 2 - 0.02), sash[1], 0.045, 0.04, sash[3], 0.03, 0x96938a);
    for (const s of [-1, 1]) fixtureBox(g, "paint", t(sash[0]), sash[1] + s * (sash[3] / 2 - 0.02), 0.045, sash[2], 0.04, 0.03, 0x96938a);
    for (let k = 1; k < 16; k++) if (k !== 8) fixtureBox(g, "paint", t(sash[0]) + (k / 16 - 0.5) * sash[2], sash[1], 0.036, 0.018, sash[3] - 0.08, 0.02, 0x77746b);
  }
  beam("timber", point(LOGGIA - 0.25, F - 0.02, 47.51), point(S + 0.12, F - 0.02, 47.51), 0.2, wood(BROWN, 5), false, 0.2);
  for (const [x, way] of [[8.38, 1], [12.26, -1]]) {
    beam("timber", point(x, F + 0.03, TERRACE - 0.02), point(x, F + 0.03, 47.42), 0.18, wood(TIMBER, 1), false, 0.18);
    // Curved brace, in three lengths.
    const arc = [[0.05, 46.55], [0.3, 46.92], [0.6, 47.22], [0.95, 47.44]].map(([d, y]) => point(x + way * d, F + 0.03, y));
    for (let k = 1; k < arc.length; k++) beam("timber", arc[k - 1], arc[k], 0.1, wood(TIMBER, 3), false, 0.15);
  }
  // Ceiling of pale boards over the terrace.
  const ceiling = kit.side([LOGGIA, RECESS], [S, RECESS], -1), rows = 10, wide = (RECESS - F) / rows;
  for (let k = 0; k < rows; k++) fixtureBox(ceiling, "timber", ceiling.len / 2, 47.4, wide * (k + 0.5), ceiling.len, 0.025, wide - 0.006, wood(color(0xdcae72).multiplyScalar(1.3), k));
  return e;
}

/** King-post truss on the gable, purlins with rounded ends and their struts. */
function carpentry() {
  const d = F - 0.09, apex = [6.8, 51.13], rafter = (u) => apex[1] - 0.436 * Math.abs(u - apex[0]);
  for (const end of [1.45, 12.75]) beam("timber", point(end, d, rafter(end)), point(apex[0], d, apex[1]), 0.12, wood(TIMBER, end > 5 ? 1 : 4), false, 0.2);
  beam("timber", point(5.1, d, 50.12), point(8.62, d, 50.12), 0.14, wood(BROWN, 5), false, 0.19);
  beam("timber", point(apex[0], d - 0.01, 50.03), point(apex[0], d - 0.01, 51.06), 0.17, wood(TIMBER, 2), false, 0.15);
  for (const u of [BLOCK - 0.02, LOGGIA]) beam("timber", point(u, d + 0.02, WAIST), point(u, d + 0.02, rafter(u)), 0.17, wood(BROWN, 4), false, 0.13);
  for (const [k, u] of [1.5, 3.38, 5.24, 6.8, 8.38, 10.29, 12.2].entries()) {
    const y = (v) => roof(u, v) - 0.31, foot = [48.12, 48.95, 49.74, 50.5, 49.77, 48.95, 48.1][k];
    beam("timber", point(u, 0.24, y(0.24)), point(u, B - 0.05, y(B)), 0.17, wood(BROWN, k * 2), false, 0.24);
    // The end is sawn in a curve under the beam.
    beam("timber", point(u, 0.07, y(0.1) + 0.05), point(u, 0.25, y(0.2) + 0.035), 0.17, wood(BROWN, k * 2 + 1), false, 0.15);
    beam("timber", point(u, F - 0.05, Math.min(foot, y(F) - 0.7)), point(u, 0.62, y(0.62) - 0.08), 0.12, wood(BROWN, k + 3), false, 0.15);
    beam("timber", point(u, B - 0.1, y(B)), point(u, 11.9, y(11.9)), 0.17, wood(BROWN, k), false, 0.24);
  }
}

/** Narrow balcony of the loft on three carved brackets. */
function loftBalcony() {
  const e = kit.side([0, BALCONY], [9, BALCONY], -1), places = [1.62, 3.36, 5.1, 6.85, 8.6], shade = GUARD;
  const rail = (a, b, y, d, wide, thick, k, s = e) => fixtureBox(s, "timber", (a + b) / 2, y, d, b - a, thick, wide, wood(shade, k));
  const lath = (s, u) => { const [x, y, z] = s.at(u, UPPER + 0.52, 0); object(SPINDLE, "timber", x, y, z, 0.06, 0.62, 0.032, Math.atan2(s.normal[0], s.normal[1]), wood(shade, Math.round(u * 9))); };
  // Deck: boards along the front with open joints on the brackets; it runs on into the loggia.
  for (let k = 0; k < 8; k++) fixtureBox(e, "timber", 5.12, UPPER - 0.02, -0.07 - 0.15 * k, 7.0, 0.04, 0.138, wood(BROWN, k));
  const inside = kit.side([BLOCK, RECESS], [LOGGIA, RECESS], -1);
  for (let k = 0; k < 9; k++) fixtureBox(inside, "timber", inside.len / 2, UPPER - 0.02, 0.075 + 0.146 * k, inside.len, 0.04, 0.136, wood(BROWN, k + 2));
  for (let k = 0; k < 4; k++) fixtureBox(inside, "timber", inside.len / 2, UPPER - 0.12, 0.2 + 0.32 * k, inside.len, 0.15, 0.08, wood(BROWN, k));
  fixtureBox(e, "timber", 5.11, UPPER - 0.1, 0.02, 7.1, 0.19, 0.08, wood(color(0xb98a5c).multiplyScalar(1.25), 1));
  for (let k = 1; k < places.length; k++) {
    const [a, b] = [places[k - 1] + 0.05, places[k] - 0.05];
    rail(a, b, UPPER + 1.04, 0, 0.12, 0.05, k); rail(a, b, UPPER + 0.88, 0, 0.055, 0.05, k + 2); rail(a, b, UPPER + 0.3, 0, 0.05, 0.05, k + 1); rail(a, b, UPPER + 0.16, 0, 0.055, 0.05, k + 3);
    const n = 11;
    for (let i = 0; i < n; i++) lath(e, a + ((b - a) * (i + 0.5)) / n);
  }
  for (const [k, u] of places.entries()) post(e, u, UPPER - 0.24, UPPER + 1.1, 0.015, wood(shade, k * 3), 0.105);
  for (const [u, orient] of [[places[0], 1], [places[4], -1]]) {
    const s = kit.side([u, BALCONY], [u, F], orient);
    rail(0.05, s.len, UPPER + 1.04, 0, 0.12, 0.05, 1, s); rail(0.05, s.len, UPPER + 0.88, 0, 0.055, 0.05, 3, s); rail(0.05, s.len, UPPER + 0.3, 0, 0.05, 0.05, 2, s); rail(0.05, s.len, UPPER + 0.16, 0, 0.055, 0.05, 4, s);
    for (let i = 0; i < 6; i++) lath(s, 0.14 + (i * (s.len - 0.24)) / 5.4);
  }
  for (const u of [1.57, 4.95, 8.36]) {
    beam("timber", point(u, F + 0.03, UPPER - 0.33), point(u, 0.62, UPPER - 0.33), 0.15, wood(BROWN, 3), false, 0.24);
    beam("timber", point(u, 0.64, UPPER - 0.29), point(u, 0.42, UPPER - 0.25), 0.15, wood(BROWN, 5), false, 0.15);
    beam("timber", point(u, F - 0.06, 46.5), point(u, F - 0.06, UPPER - 0.42), 0.15, wood(BROWN, 4), false, 0.12);
    beam("timber", point(u, F - 0.06, 46.62), point(u, 0.78, UPPER - 0.42), 0.13, wood(BROWN, 2), false, 0.15);
  }
}

/** North wall on the yard: stepped boards, garage, old door with its window under one lintel. */
function northWall() {
  const v = (y) => B - (F + (y - 1.35) * 0.9738), high = (s) => under(N, B - s) - 0.02;
  const skirt = [[9.6, 7.28, 47.45], [7.28, 2.48, 45.87], [2.48, 1.42, 47.47]], boards = (level) => [[level, "plaster", RENDER], [99, "paint", BACKING]];
  const e = kit.wall([N, B], [N, F], -1, under, [[v(9.6), [[99, "plaster", RENDER]]], ...skirt.map(([, b, low], k) => [k < 2 ? v(b) : 99, boards(low)])], { foot: YARD - 0.3 });
  for (const [k, [a, b, low]] of skirt.entries()) {
    boardWall(e, v(a), Math.min(v(b), e.len - 0.01), () => low, high, OLD, { width: 0.2, seed: 31 + k * 5, spread: 0.34, back: null });
    fixtureBox(e, "timber", (v(a) + Math.min(v(b), e.len)) / 2, low - 0.03, 0.045, Math.min(v(b), e.len) - v(a) + 0.08, 0.07, 0.09, wood(OLD, 1));
  }
  for (const [x, low] of [[9.55, 47.42], [7.23, 45.84], [2.53, 45.84]]) fixtureBox(e, "timber", v(x), (low + (x > 9 ? high(v(x)) : 47.44)) / 2, 0.05, 0.1, (x > 9 ? high(v(x)) : 47.44) - low, 0.08, wood(OLD, 1));
  openGlazing(e, v(8.92), 46.52, 1.2, 1.24, 0x7a5238);
  // Garage: white sections between two posts under a beam.
  const [a, b, top] = [v(10.2), v(7.33), 44.2], m = (a + b) / 2, white = 0xc9c7bf;
  fixtureBox(e, "paint", m, (YARD + top) / 2, 0.005, b - a, top - YARD, 0.02, 0x7d7a73);
  for (let k = 0; k < 8; k++) { const h = (top - YARD) / 8; fixtureBox(e, "paint", m, YARD + h * (k + 0.5), 0.022, b - a, h - 0.014, 0.03, white); }
  for (const x of [a - 0.12, b + 0.12]) fixtureBox(e, "timber", x, (YARD + top) / 2, 0.03, 0.24, top - YARD, 0.12, wood(OAK, 3));
  fixtureBox(e, "timber", m + 0.1, top + 0.12, 0.04, b - a + 0.75, 0.24, 0.15, wood(OAK, 4));
  // Door of planks and its window.
  const [p, q] = [v(3.96), v(2.98)], door = [(p + q) / 2, (YARD + 44.2) / 2, q - p, 44.2 - YARD];
  setWindow(e, ...door, 0, 0.14, [() => {
    fixtureBox(e, "timber", door[0], door[1], 0.01, door[2], door[3], 0.02, 0x241b16);
    for (let k = 0; k < 5; k++) fixtureBox(e, "timber", p + (door[2] * (k + 0.5)) / 5, door[1] - 0.02, 0.035, door[2] / 5 - 0.01, door[3] - 0.06, 0.025, wood(OAK, k * 2));
    beam("timber", e.at(p + 0.12, 44, 0.06), e.at(q - 0.12, 42.45, 0.06), 0.09, wood(0x8d8175, 2), false, 0.03);
    fixtureBox(e, "iron", p + 0.1, 43.35, 0.07, 0.05, 0.16, 0.04, 0x9a958a);
  }, null]);
  paneWindow(e, v(4.5), 43.76, 0.76, 0.84, { columns: 1, frame: 0x7a5238, pane: 0x565c5c });
  for (const [x, w0, y0, y1] of [[v(2.86), 0.27, YARD, 44.2], [v(4.06), 0.2, YARD, 44.2], [v(5.02), 0.2, 43.32, 44.2]]) fixtureBox(e, "timber", x, (y0 + y1) / 2, 0.03, w0, y1 - y0, 0.1, wood(OAK, Math.round(x * 7)));
  fixtureBox(e, "timber", v(3.92), 44.31, 0.045, 2.6, 0.21, 0.14, wood(OAK, 2));
  fixtureBox(e, "timber", v(4.55), 43.21, 0.05, 1.2, 0.2, 0.15, wood(OAK, 5));
  fixtureBox(e, "paint", v(1.56), 44.36, 0.012, 0.15, 0.1, 0.014, 0x2e2a28);
  scalloped((t) => { const y = mix(0.05, 11.95, t), [x, z] = diamondAt(0.06, y); return [x, roof(0.06, y) - 0.1, z]; }, BROWN);
}

/** South wall on the garden and back wall: boards over the render. */
function gardenSides() {
  const s = kit.wall([S, RECESS], [S, B], -1, under, all([WAIST, "plaster", RENDER]), { foot: 44 }), v = (y) => y - RECESS;
  const g = kit.wall([S - 0.04, F], [S - 0.04, B], -1, under, all([WAIST, null], [99, "paint", BACKING]), { foot: WAIST - 0.1 }), u = (x) => x - N, [from, to, low] = [u(3.29), u(10.73), 47.34];
  const h = kit.wall([N, B], [S, B], 1, under, [[from, [[99, "plaster", RENDER]]], [to, [[low, "plaster", RENDER], [99, "paint", BACKING]]], [99, [[99, "plaster", RENDER]]]], { foot: 43.8, ridge: ridge(B) });
  const lights = [[4.6, 48.35], [7.9, 48.35]];
  boarded(g, 0.02, g.len, () => WAIST, (y) => under(S, F + y) - 0.02, LARCH, { width: 0.17, seed: 41, spread: 0.24 }, lights.map(([y, l]) => hole(y - F, l, 0.8, 0.8)));
  for (const [y, l] of lights) openGlazing(g, y - F, l, 0.8, 0.8, JOINERY);
  openGlazing(s, v(7.9), 45.95, 1.3, 2.1, JOINERY, true);
  openGlazing(s, v(4.9), 46.2, 1, 1.1, JOINERY);
  openShutters(s, v(4.9) - 0.56, v(4.9) + 0.56, 45.62, 46.8, BROWN);
  // Back gable: panel of old boards on its sill, three openings behind plain shutters, two slits in the render below.
  const shut = [[4.72, 49.2, 0.98, 1.14], [7.07, 49.42, 0.66, 0.77], [9.44, 49.18, 1.06, 1.14]];
  boarded(h, from, to, () => low, (x) => under(N + x, B) - 0.02, OLD, { width: 0.17, seed: 51, spread: 0.34 }, shut.map(([x, y, w, t]) => hole(u(x), y, w, t)));
  fixtureBox(h, "timber", (from + to) / 2, low - 0.04, 0.05, to - from + 0.14, 0.09, 0.1, wood(OLD, 1));
  for (const x of [from + 0.05, to - 0.05]) fixtureBox(h, "timber", x, (low + under(N + x, B)) / 2, 0.05, 0.1, under(N + x, B) - low - 0.04, 0.08, wood(OLD, 3));
  for (const [k, [x, y, w, t]] of shut.entries()) {
    const n = Math.round(w / 0.16), leaf = color(0x7c4f3a).multiplyScalar(1.3);
    for (let i = 0; i < n; i++) fixtureBox(h, "timber", u(x) + ((i + 0.5) / n - 0.5) * w, y, 0.028, w / n - 0.006, t - 0.02, 0.03, wood(leaf, k * 3 + i));
    for (const side of [-1, 1]) fixtureBox(h, "timber", u(x) + side * (w / 2 + 0.03), y, 0.05, 0.07, t + 0.08, 0.06, wood(OLD, 2));
    for (const side of [-1, 1]) fixtureBox(h, "timber", u(x), y + side * (t / 2 + 0.03), 0.05, w + 0.13, 0.07, side < 0 ? 0.11 : 0.06, wood(OLD, 4));
  }
  for (const [x, y, w, t] of [[7.65, 46.73, 0.62, 0.74], [6.07, 46.8, 0.4, 0.58]]) paneWindow(h, u(x), y, w, t, { columns: 1, frame: 0x6b4a38, pane: 0x3f4649 });
}

function roofs() {
  const plan = (...points) => points.map((p) => diamondAt(...p)), [L, D] = [13.64, 12.04], [r, s] = [ridge(0), ridge(D)];
  roofing([[plan([0, 0], [0, D], [s, D], [r, 0]), north, "tiles", TILES], [plan([r, 0], [s, D], [L, D], [L, 0]), south, "tiles", TILES]],
    ([x, , z]) => [(0.8625 * (x - 152.81) - 0.506 * (z - 126.04)) / 1.6, (0.506 * (x - 152.81) + 0.8625 * (z - 126.04)) / 1.6], { fascia: 0x6e4c38, timber: 0x8d5a3c, gutters: 0x34383a });
  snowStops((v, u, y) => point(u, v, y), (u, v) => roof(u, v), 6.8, [0.25, 11.8], [0.7, 1.5, 2.3, 3.1, 3.9, 9.6, 10.4, 11.2, 12, 12.8]);
  // Tiles folded over both verges, scalloped board under them.
  for (const [v, out] of [[0, -0.035], [D, 0.035]]) for (const [a, b] of [[0, ridge(v)], [L, ridge(v)]]) {
    const n = Math.round(Math.abs(b - a) / 0.34);
    for (let k = 0; k < n; k++) { const p = (t) => { const u = mix(a, b, t / n); return point(u, v + out, roof(u, v) - 0.045 + 0.016 * (k + 1 - t)); }; beam("tiles", p(k), p(k + 1), 0.05, wood(VERGE, k), false, 0.19); }
    scalloped((t) => { const u = mix(a, b, t), y = v + (v ? -0.02 : 0.02), [x, z] = diamondAt(u, y); return [x, roof(u, v) - 0.1, z]; }, color(0x7a5740));
  }
  for (let k = 0; k < 30; k++) { const t = (q) => { const v = (D * q) / 30; return point(ridge(v), v, roof(ridge(v), v) + 0.035 + 0.01 * (q - k)); }; beam("tiles", t(k), t(k + 1), 0.11, wood(0x55544a, k), true); }
  solarPanels((a, b, lift) => { const [u, v] = [8.58 + b, 4.56 + a]; return point(u, v, roof(u, v) + lift); }, 2, 2, [1.08, 1.15], { cell: 0x33453f, frame: 0x59605f });
  // Brick chimney, black flue of the stove, television aerial.
  const [cu, cv] = [8.1, 10.05], [cx, cz] = diamondAt(cu, cv), foot = roof(cu, cv) - 0.4, top = roof(cu, cv) + 1.15, yaw = Math.atan2(-0.8625, 0.506);
  box("plaster", cx, (foot + top) / 2, cz, 0.5, top - foot, 0.5, yaw, 0xb79f86);
  chimneyHead(cx, top + 0.26, cz, 0.5, yaw, 0x8a8078);
  const flue = [1.45, 4.05], base = roof(...flue);
  beam("paint", point(...flue, base - 0.2), point(...flue, base + 1.75), 0.115, 0x2a2b2c, true);
  beam("paint", point(...flue, base + 0.02), point(...flue, base + 0.1), 0.17, 0x35373a, true);
  beam("paint", point(...flue, base + 1.75), point(...flue, base + 1.8), 0.14, 0x2a2b2c, true);
  const mast = [ridge(11.95) + 0.04, 11.95], tip = roof(...mast) + 1.6;
  beam("iron", point(...mast, tip - 1.75), point(...mast, tip), 0.018, 0xa7aaab, true);
  beam("iron", point(mast[0] - 0.55, mast[1], tip - 0.1), point(mast[0] + 0.55, mast[1], tip - 0.1), 0.011, 0xa7aaab, true);
  for (let k = 0; k < 8; k++) beam("iron", point(mast[0] - 0.5 + 0.14 * k, mast[1] - 0.17, tip - 0.09), point(mast[0] - 0.5 + 0.14 * k, mast[1] + 0.17, tip - 0.09), 0.006, 0xa7aaab, true);
  // Rain pipes, dark like the gutters.
  drain(point(L + 0.1, 10.6, roof(L, 10.6) - 0.16), point(L + 0.1, 10.6, roof(L, 10.6) - 0.35), point(S + 0.07, 10.6, roof(S, 10.6) - 0.55), point(S + 0.07, 10.6, ground(...diamondAt(S + 0.07, 10.6)) - 0.05));
  drain(point(-0.1, 10.75, roof(0, 10.75) - 0.16), point(-0.1, 10.8, roof(0, 10.8) - 0.32), point(1.38, B + 0.08, 47.92), point(1.38, B + 0.08, ground(...diamondAt(1.38, B + 0.08)) - 0.05));
}

export function addDiamondChalet() {
  terrace();
  garages();
  front();
  northWall();
  gardenSides();
  loftBalcony();
  carpentry();
  roofs();
}
