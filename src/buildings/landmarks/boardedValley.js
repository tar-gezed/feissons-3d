// Valley front of house 130 (see world/boardedHouse.js for the sources): white render over two galleries on the west part, one roof
// further the barn whose boards have lost a panel, on rubble and rough mortar.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { TERRACE, TERRACE_EDGE } from "../../world/boardedHouse.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import { closedShutters } from "../facades/helpers.js";
import { flight, roofing } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, openGlazing, paneWindow, segment, setDoor } from "../primitives.js";
import { satelliteDish } from "../roofFittings.js";
import { rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { weatheredBoards } from "../weatheredBoards.js";

const WHITE = 0xddd6c8, BARE = 0xcbab95, MORTAR = 0xb3a996, RUBBLE = 0xaca08c, PALE = 0xd2c8b6, DARK = 0x2c251f;
const WOOD = 0xb8704f, FRAME = 0x9a6b4c, LEAF = 0xa97c55, RAIL = 0xd6c0a8, CONCRETE = 0xb9b1a0;
/** Levels: foot of the boards, upper galleries, lower gallery, foot of the boards of the barn, its lower panels, rough mortar. */
const LOFT = -3.55, UPPER = -6, LOWER = -8.35, BARN = -4.32, PANEL = -6.15, ROUGH = -6.25;

/** Bands of the three edges of the front, for `stretches` (wallRenders.js); the boards are nailed on the dark ones. */
export function boardedValleyWalls(i) {
  const clean = [[LOFT - 0.27, "plaster", WHITE], [LOFT, "plaster", BARE], [99, "paint", DARK]];
  if (i === 5) return [{ to: 3.82, bands: [[LOFT, getBuildingContext().batches.limed ? "limed" : "plaster", 0xf0eadc], [99, "paint", DARK]] }, { to: 99, bands: clean }];
  if (i === 6) return [{ to: 99, bands: clean }];
  const pier = [[ROUGH, "limed", MORTAR], [-2.75, "stone", RUBBLE], [99, "paint", DARK]].map(([y, m, c]) => [y, m === "limed" && !getBuildingContext().batches.limed ? "plaster" : m, c]);
  const middle = [pier[0], [BARN, "stone", PALE], [99, "paint", DARK]];
  return [{ to: 0.55, bands: clean }, { to: 5.15, bands: [[-2.55, "plaster", WHITE], [99, "plaster", 0x9b968c]] }, { to: 6.5, bands: pier }, { to: 13.5, bands: middle }, { to: 99, bands: [pier[0], [99, ...pier[1].slice(1)]] }];
}

/** Rail of bars that belly outwards, along points [x, floor, z]; `side`: 1 or -1, the outside. */
function belliedRail(points, side) {
  const tone = color(RAIL), curve = [[0.07, 0], [0.26, 0.07], [0.5, 0.06], [0.88, 0]];
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], [dx, dy, dz] = a.map((v, k) => b[k] - v), long = Math.hypot(dx, dz), n = Math.round(long / 0.135), out = [(-dz / long) * side, (dx / long) * side];
    const p = (t, h, d = 0) => [a[0] + dx * t + out[0] * d, a[1] + dy * t + h, a[2] + dz * t + out[1] * d];
    for (const h of [0.07, 0.88]) beam("paint", p(0, h), p(1, h), 0.035, tone, false, 0.022);
    beam("paint", p(0, 0.95), p(1, 0.95), 0.045, tone, false, 0.03);
    for (let k = 1; k < n; k++) for (let j = 1; j < curve.length; j++) beam("paint", p(k / n, ...curve[j - 1]), p(k / n, ...curve[j]), 0.014, tone);
    for (const t of i > 1 ? [1] : [0, 1]) beam("paint", p(t, -0.04), p(t, 0.96), 0.035, tone);
  }
}

/** Timber gallery on carved corbels: square bars over a broad board. */
function timberGallery(e, from, to, depth) {
  const tone = color(WOOD), d = depth - 0.05;
  fixtureBox(e, "timber", (from + to) / 2, UPPER - 0.03, depth / 2, to - from, 0.06, depth, 0x9d8672);
  for (const out of [0.12, depth * 0.55, depth - 0.07]) fixtureBox(e, "timber", (from + to) / 2, UPPER - 0.13, out, to - from, 0.14, 0.12, tone);
  for (const u of [from + 0.55, to - 0.12]) for (const [k, [w, h]] of [[0.86, 0.17], [0.6, 0.2], [0.36, 0.24], [0.18, 0.28]].entries()) {
    const y = UPPER - 0.2 - [0, 0.17, 0.37, 0.61][k] - h / 2;
    fixtureBox(e, "timber", u, y, (w * depth) / 2, 0.15, h, w * depth, tone);
  }
  const runs = [[e.at(from, 0, 0.02), e.at(from, 0, d)], [e.at(from, 0, d), e.at((from + to) / 2, 0, d)], [e.at((from + to) / 2, 0, d), e.at(to, 0, d)], [e.at(to, 0, d), e.at(to, 0, 0.02)]];
  for (const [i, [a, b]] of runs.entries()) {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(long / 0.115), p = (t, h) => [a[0] + (b[0] - a[0]) * t, UPPER + h, a[2] + (b[2] - a[2]) * t];
    beam("timber", p(0, 0.98), p(1, 0.98), 0.1, tone, false, 0.05);
    beam("timber", p(0, 0.41), p(1, 0.41), 0.06, tone, false, 0.05);
    beam("timber", p(0, 0.22), p(1, 0.22), 0.028, tone, false, 0.27);
    for (let k = 1; k < n; k++) beam("timber", p(k / n, 0.42), p(k / n, 0.97), 0.035, color(WOOD).multiplyScalar(0.85 + 0.06 * ((k * 3) % 5)));
    if (i < 3) beam("timber", p(1, -0.05), p(1, 1.05), 0.085, tone);
  }
}

/** Rail of upright bars along points [x, floor, z]. */
export function barRail(points, shade, { height = 0.95, spacing = 0.125 } = {}) {
  const tone = color(shade);
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / spacing)), p = (t, h) => a.map((v, k) => v + (b[k] - v) * t + (k === 1 ? h : 0));
    for (const h of [0.09, height]) beam("paint", p(0, h), p(1, h), 0.04, tone, false, 0.03);
    for (let k = 1; k < n; k++) beam("paint", p(k / n, 0.09), p(k / n, height), 0.016, tone);
    for (const t of i > 1 ? [1] : [0, 1]) beam("paint", p(t, -0.04), p(t, height), 0.04, tone);
  }
}

/** Concrete floor in front of a wall. */
export function slab(e, from, to, depth, top, thick) {
  const at = (u, v, y) => e.at(u, y, v), ring = [[from, 0], [to, 0], [to, depth], [from, depth]], { plaster } = getBuildingContext().batches;
  castSlab(at, ring, () => top, top - thick, CONCRETE);
  const [a, b, c, d] = ring.map(([u, v]) => at(u, v, top - thick)), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
  plaster.quad(...(up ? [d, c, b, a] : [a, b, c, d]), color(CONCRETE));
}

function house(e, under) {
  // Loft: old boards, a plank under the eave on the left, the hatch with its half door.
  const roof = (u) => under(e, u);
  weatheredBoards(e, 0.52, 2.05, () => -3.16, roof, [0x7d6556, 0x6d5648], { seed: 57, width: 0.24 });
  weatheredBoards(e, 2.05, e.len, () => LOFT, roof, [0xc39a88, 0xcf8d6c], { seed: 31, width: 0.19, holes: [[3.95, 4.95, -2.45, -1.72]] });
  fixtureBox(e, "timber", 1.28, -3.36, 0.03, 1.55, 0.36, 0.05, 0xc07458);
  fixtureBox(e, "timber", 4.45, -2.42, 0.05, 1.05, 0.08, 0.06, 0xbca48c);
  fixtureBox(e, "timber", 3.9, (LOFT + roof(3.9)) / 2, 0.05, 0.14, roof(3.9) - LOFT, 0.05, 0xe6dccb);
  satelliteDish(e, 3.05, -3.35, 0.42, 0.36, [3.05, -3.5, 0.03]);
  // Upper floor: glazed door under its roller box on the timber gallery, French window on the concrete one.
  openGlazing(e, 2.95, -4.96, 1.05, 1.98, 0x3a4241, true);
  fixtureBox(e, "paint", 2.95, -3.83, 0.09, 1.25, 0.2, 0.18, 0x43403c);
  paneWindow(e, 8.22, -5.07, 0.85, 1.84, { columns: 2, frame: FRAME, pane: 0x8a9192 });
  timberGallery(e, 0.55, 4.58, 1.05);
  slab(e, 4.64, 9.9, 1.05, UPPER, 0.16);
  belliedRail([[4.67, 1], [9.86, 1], [9.86, 0.03]].map(([u, d]) => { const [x, y, z] = e.at(u, UPPER, d); return [x, y, z]; }), 1);
  // Ground floor on its own gallery: the front door, a wide window, the meter box; a screen of boards on the left.
  setDoor(e, 9.38, LOWER + 0.02, 0.82, 1.98, color(LEAF));
  paneWindow(e, 7.18, -6.95, 1.15, 1.15, { columns: 2, frame: FRAME, pane: 0x9aa0a0, sill: WHITE });
  fixtureBox(e, "paint", 5.45, -6.45, 0.09, 0.66, 0.6, 0.18, 0xd9cdb0);
  slab(e, 4.64, 10.3, 1.05, LOWER, 0.15);
  belliedRail([[4.67, 1], [10.26, 1]].map(([u, d]) => e.at(u, LOWER, d)), 1);
  for (let k = 0; k < 7; k++) fixtureBox(e, "freshTimber", 4.62, (LOWER + UPPER) / 2 - 0.05, 0.08 + k * 0.145, 0.03, UPPER - LOWER - 0.24, 0.138, color(0xc9b083).multiplyScalar(0.94 + 0.04 * ((k * 3) % 4)));
  for (const u of [4.78, 7, 9.2]) { const [x, , z] = e.at(u, 0, 0.93); beam("timber", [x, ground(x, z) - 0.15, z], [x, LOWER - 0.15, z], 0.13, 0x9a6a50); }
  // Benches.
  for (const [u, y] of [[6.2, UPPER], [5.3, LOWER]]) {
    for (const [h, d, w, t] of [[0.42, 0.33, 0.1, 0.03], [0.42, 0.45, 0.1, 0.03], [0.42, 0.57, 0.1, 0.03], [0.62, 0.22, 0.03, 0.1], [0.78, 0.19, 0.03, 0.1]]) fixtureBox(e, "timber", u, y + h, d, 1.35, t, w, 0xcda778);
    for (const s of [-0.55, 0.55]) for (const d of [0.24, 0.55]) fixtureBox(e, "timber", u + s, y + 0.2, d, 0.05, 0.4, 0.05, 0xb48f68);
  }
  // Small window, and the doors of the cellar under the gallery.
  paneWindow(e, 2.87, -7.08, 0.45, 0.65, { columns: 1, frame: 0x8d8a82, pane: 0x7e8a90 });
  setDoor(e, 5.75, TERRACE + 0.02, 0.85, 1.92, color(0x96705a));
  setDoor(e, 7.55, TERRACE + 0.02, 1.3, 1.95, color(0x6e5445));
}

function barn(e, under) {
  const roof = (u) => under(e, u);
  weatheredBoards(e, 0, 0.6, () => LOFT, roof, [0xc39a88, 0xcf8d6c], { seed: 77, width: 0.19 });
  weatheredBoards(e, 5.25, 6.55, () => -2.72, roof, [0xc08064, 0xcf8d6c], { seed: 83, width: 0.18 });
  weatheredBoards(e, 6.55, 13.5, () => BARN, roof, [0xc07d60, 0xd28860], { seed: 91, width: 0.18, depth: 0.05 });
  // Lower tier: planks on two battens, a gap where they fell, the ones on the right washed grey.
  weatheredBoards(e, 6.55, 9.25, () => PANEL, () => BARN - 0.08, [0xc47d5e, 0xcd8059], { seed: 12, width: 0.15 });
  weatheredBoards(e, 10.35, 13.5, () => PANEL, () => BARN - 0.08, [0xb7a596, 0xb39480], { seed: 47, width: 0.15 });
  fixtureBox(e, "timber", 9.95, BARN - 0.02, 0.06, 7.1, 0.11, 0.1, 0x9c7762);
  fixtureBox(e, "timber", 9.8, BARN - 0.3, 0.04, 1.3, 0.12, 0.07, 0xa87c66);
  // White part: closed shutters, the French window on its small balcony, the garage under it.
  closedShutters(e, 2.2, -5.62, 1.05, 1.25, LEAF);
  fixtureBox(e, "plaster", 2.2, -6.29, 0.07, 1.25, 0.08, 0.16, WHITE);
  closedShutters(e, 3.9, -5.95, 0.76, 1.95, LEAF);
  slab(e, 2.8, 4.95, 0.95, -6.97, 0.14);
  belliedRail([[2.84, 0.03], [2.84, 0.9], [4.91, 0.9], [4.91, 0.03]].map(([u, d]) => e.at(u, -6.97, d)), 1);
  setDoor(e, 3.7, TERRACE + 0.02, 2.2, 2.65, color(0x7d6350));
  fixtureBox(e, "timber", 3.7, -7.82, 0.04, 2.6, 0.16, 0.08, 0x9c8069);
  for (const [u, w] of [[7.35, 1.15], [11.95, 0.85]]) {
    paneWindow(e, u, -8.5, w, 1.25, { columns: 2, frame: 0x6d5a4b, pane: 0x4a5054 });
    fixtureBox(e, "timber", u, -7.8, 0.02, w + 0.4, 0.15, 0.06, 0x94796a);
  }
  // Rain pipe from the valley between the two roofs.
  const pipe = [[2.35, -2.75, 0.75], [4.95, -3.1, 0.09], [4.95, -7.2, 0.09]].map(([u, y, d]) => e.at(u, y, d));
  for (let k = 1; k < pipe.length; k++) beam("paint", pipe[k - 1], pipe[k], 0.045, 0xa9aca4, true);
  const [x, , z] = pipe[2];
  beam("paint", pipe[2], [x, ground(x, z) - 0.05, z], 0.045, 0xa9aca4, true);
  beam("paint", e.at(15.22, -2.9, 0.1), e.at(15.22, TERRACE - 0.05, 0.1), 0.05, 0xc9c6c0, true);
  // Stair from the lower gallery to the terrace, against the wall.
  const [top, low] = [e.at(0.12, 0, 0.5), e.at(2.4, 0, 0.5)];
  flight({ from: [top[0], top[2], LOWER], to: [low[0], low[2], TERRACE], width: 0.95, count: 12, base: TERRACE - 0.1 }, CONCRETE);
  belliedRail([e.at(0.12, LOWER, 0.93), e.at(2.4, TERRACE + 0.12, 0.93)], 1);
}

/** Lean-to against the east wall of the barn (7DNfy9, fabnS8): four white panels in dark frames, one low slope of metal sheets. */
export function addBarnLeanTo() {
  const front = segment([-47.3, 242], [-43, 238.95], -1), back = segment([-44.05, 234.9], [-49.05, 236.45], -1), foot = -10.55;
  const level = (x, z) => -7.57 - 0.212 * (0.32 * (x + 47.1) + 0.947 * (z - 242.7));
  const top = (e, u, out = 0) => { const [x, , z] = e.at(u, 0, out); return level(x, z) - 0.06; };
  roofing([[[[-48.95, 237], [-49.2, 235.9], [-43.5, 234.65], [-43.4, 235.1], [-43, 237], [-42.9, 239.3], [-42.54, 239.83], [-45.97, 242.42], [-46.8, 242.45], [-47.28, 242.15]], level, "zinc", 0x9aaab2]], ([x, y, z]) => [x * 0.25, z * 0.25 + y * 0.1], { fascia: 0x8d979c, timber: 0x6d5240, gutters: false });
  const HEAD = -8.2, KERB = -10.2, PANELS = 4.12, pitch = (PANELS - 0.1) / 4;
  facadePanel(front, "timber", 0, front.len, HEAD, HEAD, top(front, 0), top(front, front.len), color(0x9a705a));
  facadePanel(front, "paint", 0, PANELS, foot, foot, KERB, KERB, color(0x86898b));
  facadePanel(front, "block", PANELS, front.len, foot, foot, HEAD, HEAD, color(0xb5b2a9));
  facadePanel(front, "paint", 0, PANELS, KERB, KERB, HEAD, HEAD, color(0xd3cfc9));
  for (let k = 0; k <= 4; k++) fixtureBox(front, "paint", 0.05 + k * pitch, (foot + HEAD) / 2, 0.02, 0.05, HEAD - foot, 0.04, 0x55504b);
  fixtureBox(front, "timber", front.len / 2, HEAD, 0.04, front.len, 0.09, 0.08, 0x7d5a48);
  facadePanel(back, "block", 0, back.len, -8.6, -8.6, top(back, 0), top(back, back.len), color(0xaeaaa0));
}

/** `west`, `middle`, `east`: walls of the front as they are drawn; `under(e, u)`: level just below the roof. */
export function addBoardedValley([west, middle, east], under) {
  // The front was measured from a point half a metre west of the corner.
  const from = west.at(-0.49, 0), to = middle.at(middle.len, 0);
  house(segment([from[0], from[2]], [to[0], to[2]], -1), under);
  barn(east, under);
  rubbleWall(TERRACE_EDGE.map(([x, z]) => [x, z]), { topAt: (x, z) => wallTop(TERRACE_EDGE, x, z) + 0.05, width: 0.4, shade: 0xaaa190, seed: 1300 });
}
