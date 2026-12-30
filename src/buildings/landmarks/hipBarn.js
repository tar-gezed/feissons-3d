// House 61: see world/hipBarn.js for the sources. Barn of rubble and boards under a pale metal roof with a half hip; on the valley
// side, a rendered dwelling with its terrace and its timber balcony at the west end of the boards.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { LAWN_WALL, PLATFORM } from "../../world/hipBarn.js";
import { wallTop } from "../../world/wallBanks.js";
import { boardWall, closedShutters, openShutters, plankGuard } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { archedPane, pierceWall } from "../openings.js";
import { beam, facadePanel, fixtureBox, paneWindow, setDoor } from "../primitives.js";
import { roofStack, snowStops, solarPanels } from "../roofFittings.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { barRail, slab } from "./boardedValley.js";
import { castSlab } from "../trough.js";

const { side, wall } = houseKit((x, z) => [x, z]);

const ridge = (z) => -33.35 + 0.075 * (z - 76.5);
const main = (x, z) => { const d = x - ridge(z); return 51.02 - (d < 0 ? -0.378 : 0.432 - 0.002 * (z - 76)) * d; };
const hip = (_x, z) => 51.02 - 0.62 * (z - 84.4);
const level = (x, z) => Math.min(main(x, z), hip(x, z)), under = (x, z) => level(x, z) - 0.1;
const NW = [-47.3, 76.05], NORTH = [ridge(76.4), 76.4], NE = [-22, 76.15], SE = [-21.3, 84], SW = [-48.1, 85.4], APEX = [ridge(84.4), 84.4];

const STONE = 0xb3a48c, RENDER = 0xe7dac2, OLD_BOARDS = 0x9b948e, RED_BOARDS = 0x8f5f49, FRONT_BOARDS = 0x9c6a52, FRAME = 0x8a5f45, PALE = 0xd9d3c6, GLASS = 0x4b555a, CONCRETE = 0xc1bbae, METAL = 0xdae3e4;
const TERRACE = 41.05, BALCONY = 43.5;

function laneFront() {
  // The boards come lower over the east half, down to the hay door.
  const e = wall([-47.1, 77], [-24.7, 77.3], 1, under, [[13.29, [[46.3, "stone", STONE], [99, "timber", OLD_BOARDS]]], [99, [[44.8, "stone", STONE], [99, "timber", OLD_BOARDS]]]], { ridge: ridge(77.1) });
  const [a, b, sill] = [47.1 - 32.14, 47.1 - 30.2, 42.5], middle = (a + b) / 2;
  setDoor(e, middle, sill, b - a, 44.8 - sill, color(0x8a837e));
  fixtureBox(e, "aged", middle, sill - 0.17, 0.03, b - a + 0.3, 0.33, 0.14, CONCRETE);
  // Leaf of the upper half on its two battens.
  for (const y of [43.62, 44.5]) fixtureBox(e, "timber", b - 0.5, y, 0.13, 0.95, 0.07, 0.04, 0x77706b);
  // Three flue tiles bedded in the wall near its high end.
  for (const [u, y] of [[1.75, 45.95], [1.61, 45.72], [1.88, 45.7]]) beam("plaster", e.at(u, y, -0.02), e.at(u, y, 0.03), 0.1, 0xb9b0a2, true), beam("paint", e.at(u, y, 0.02), e.at(u, y, 0.034), 0.07, 0x1f1d1b, true);
}

function eastSide() {
  const e = side([-24.7, 77.3], [-23.9, 83.7], 1), foot = (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; }, top = (u) => { const [x, , z] = e.at(u, 0, 0); return under(x, z) - 0.05; };
  const hole = { u0: 0.85, u1: 3.05, y0: PLATFORM.level, y1: 41.5, arch: "flat", rise: 0.5, depth: 0.3, reveal: color(RENDER), solid: true };
  const boards = (u) => (u < 1.02 ? 45.3 : 44.3);
  pierceWall(e, "stone", { low: foot, high: 44.3, openings: [hole], shade: color(STONE) });
  facadePanel(e, "stone", 0, 1.02, 44.3, 44.3, 45.3, 45.3, color(STONE));
  for (const [a, b] of [[0, 1.02], [1.02, e.len]]) facadePanel(e, "timber", a, b, boards(a), boards(a), top(a), top(b), color(RED_BOARDS));
  archedPane(e, hole, color(FRAME), color(0x565047));
  // Two leaves of red-brown boards under the glazed arch.
  for (const s of [0, 1]) for (let k = 0; k < 7; k++) fixtureBox(e, "timber", 0.92 + s * 1.04 + (k + 0.5) * 0.146, (PLATFORM.level + 40.95) / 2, -0.16, 0.139, 40.95 - PLATFORM.level, 0.05, color(0xa05a42).multiplyScalar(0.9 + 0.05 * ((k * 3 + s) % 5)));
  for (const y of [39.25, 40.5]) fixtureBox(e, "iron", 1.95, y, -0.12, 1.9, 0.05, 0.02, 0x4a4440);
  fixtureBox(e, "timber", 1.95, 41, -0.13, 2.18, 0.12, 0.1, FRAME);
  paneWindow(e, 2.45, 45.1, 0.95, 1.2, { columns: 1, frame: FRAME, pane: GLASS });
  openShutters(e, 2.45 - 0.475, 2.45 + 0.475, 44.5, 45.7, RED_BOARDS);
  paneWindow(e, 5.3, 45, 0.6, 0.6, { columns: 1, frame: 0xb08a68, pane: GLASS });
  for (const u of [0.12, 3.6]) beam("paint", e.at(u, foot(u) + 0.2, 0.1), e.at(u, 45.6, 0.1), 0.05, 0xd5d3cc, true);
}

/** Window with a pale frame in the boards. */
function paleWindow(e, u, foot, top, wide) {
  paneWindow(e, u, (foot + top) / 2, wide, top - foot, { columns: wide > 1 ? 2 : 1, frame: PALE, pane: GLASS });
}

function valleyFront() {
  const home = wall([-48.1, 84], [-35.05, 83.85], -1, under, all([46.2, "plaster", RENDER], [99, "timber", FRONT_BOARDS])), at = (x) => x + 48.1;
  const yard = (u) => { const [x, , z] = home.at(u, 0, 0.8); return ground(x, z); };
  // Terrace of the lower floor behind its rendered parapet, screened from the barn by a wall.
  const [from, to, deep] = [at(-40.2), at(-35), 1.65];
  slab(home, from, to, deep, TERRACE, 0.24);
  for (const u of [from + 0.2, (from + to) / 2, to - 0.2]) fixtureBox(home, "plaster", u, (yard(u) + TERRACE - 0.5) / 2, deep - 0.2, 0.26, TERRACE - 0.1 - yard(u), 0.26, CONCRETE);
  const line = [[from + 0.07, 0.02], [from + 0.07, deep - 0.07], [to - 0.22, deep - 0.07]].map(([u, d]) => { const p = home.at(u, 0, d); return [p[0], p[2]]; });
  renderedWall(line, { width: 0.13, topAt: () => TERRACE + 0.98, base: () => TERRACE - 0.02, shade: RENDER, material: "plaster" });
  const screen = [0.02, deep].map((d) => { const p = home.at(to - 0.12, 0, d); return [p[0], p[2]]; });
  renderedWall(screen, { width: 0.2, topAt: () => 45.2, base: () => TERRACE - 0.02, shade: RENDER, material: "plaster" });
  setDoor(home, at(-35.95), TERRACE + 0.02, 0.95, 2.15, color(0xc57a4c));
  paneWindow(home, at(-37.6), TERRACE + 1.1, 1.5, 2.12, { columns: 2, frame: FRAME, pane: GLASS });
  paneWindow(home, at(-39.35), 42.65, 0.9, 1.1, { columns: 2, frame: FRAME, pane: GLASS, sill: CONCRETE });
  // Timber balcony of the upper floor.
  const [left, right] = [at(-39.6), at(-36.25)], wood = color(0x9a6a4c);
  for (let k = 0; k < 6; k++) fixtureBox(home, "timber", (left + right) / 2, BALCONY - 0.025, 0.1 + k * 0.17, right - left, 0.05, 0.16, color(0xa08468).multiplyScalar(0.92 + 0.05 * ((k * 3) % 4)));
  for (let k = 0; k < 4; k++) fixtureBox(home, "timber", left + 0.15 + ((right - left - 0.3) * k) / 3, BALCONY - 0.14, 0.5, 0.13, 0.18, 1, wood);
  plankGuard(home, left, right, BALCONY, 1.02, 0x9a6a4c, { seed: 61 });
  for (const u of [left + 0.03, right - 0.03]) for (const h of [0.2, 0.85, 1.03]) beam("timber", home.at(u, BALCONY + h, 0.02), home.at(u, BALCONY + h, 1), 0.06, wood, false, 0.05);
  setDoor(home, at(-38.65), BALCONY + 0.02, 0.85, 2.1, color(0x8a5a42));
  paneWindow(home, at(-37.1), BALCONY + 1.07, 0.95, 2.08, { columns: 2, frame: PALE, pane: GLASS });
  paneWindow(home, at(-35.65), 44.95, 0.7, 1.1, { columns: 1, frame: FRAME, pane: GLASS, sill: CONCRETE });
  // Living rooms at the low end of the roof, cellar under the terrace.
  for (const [x, y] of [[-43, 43.9], [-45.6, 43.7]]) { paneWindow(home, at(x), y, 0.95, 1.15, { columns: 2, frame: FRAME, pane: GLASS, sill: CONCRETE }); openShutters(home, at(x) - 0.475, at(x) + 0.475, y - 0.575, y + 0.575, 0x9a6a4c); }
  setDoor(home, at(-37.6), yard(at(-37.6)) + 0.02, 2.4, 2.15, color(0x7d5a45));
  setDoor(home, at(-43.4), yard(at(-43.4)) + 0.02, 0.95, 2.05, color(0x7d5a45));
  paleWindow(home, at(-36.4), 47.1, 48, 1.35);

  // Barn: boards down to the rubble of the byre, a stone pier at the corner of the lane.
  const barn = wall([-35.05, 84.5], [-23.9, 83.7], -1, under, [[9.5, [[40.6, "stone", STONE], [99, "timber", FRONT_BOARDS]]], [99, [[44.9, "stone", STONE], [99, "timber", FRONT_BOARDS]]]], { ridge: ridge(84.4) }), on = (x) => x + 35.05;
  wall([-35.05, 83.85], [-35.05, 84.5], -1, under, all([40.6, "stone", STONE], [99, "timber", FRONT_BOARDS]));
  paleWindow(barn, on(-32), 46.2, 47.6, 0.62);
  paleWindow(barn, on(-27.7), 46, 47.4, 0.62);
  boardWall(barn, on(-34.2), on(-31.3), () => 48.85, () => 48.98, 0xa98468, { depth: 0.05, back: null });
  paneWindow(barn, on(-32.8), 49.4, 1.9, 0.75, { columns: 3, frame: 0xa06a4a, pane: 0x2f2a26 });
  const passage = (u) => { const [x, , z] = barn.at(u, 0, 0.8); return ground(x, z); };
  setDoor(barn, on(-33.4), passage(on(-33.4)) + 0.02, 1.3, 2.1, color(0x7d5a45));
  closedShutters(barn, on(-29.4), 38.6, 0.8, 0.7, 0x8a6a52);
}

function westSide() {
  const e = wall([-47.1, 77], [-48.1, 84], -1, under, all([99, "stone", STONE]));
  paneWindow(e, 1.35, 45.02, 0.75, 1, { columns: 1, frame: 0x6f5442, pane: GLASS, sill: 0x6f5442 });
  rubbleWall(LAWN_WALL.map(([x, z]) => [x, z]), { width: 0.4, topAt: (x, z) => wallTop(LAWN_WALL, x, z) + 0.12, shade: STONE, seed: 61 });
  // Rustic fence on the wall: posts, two rails and wide pales.
  const line = LAWN_WALL.slice(1).map(([x, z, y]) => [x - 0.05, y + 0.1, z]), wood = color(0xa8988a);
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], p = (t, h) => a.map((v, k) => v + (b[k] - v) * t + (k === 1 ? h : 0)), n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.42);
    for (const h of [0.22, 0.8]) beam("timber", p(0, h), p(1, h), 0.09, wood, false, 0.05);
    for (let k = 0; k <= n; k++) beam("timber", p(k / n, k % 4 ? 0.12 : -0.05), p(k / n, k % 4 ? 0.88 : 1), k % 4 ? 0.1 : 0.12, wood.clone().multiplyScalar(0.88 + 0.08 * ((k * 3) % 4)), false, k % 4 ? 0.03 : 0.12);
  }
}

export function addHipBarn() {
  laneFront();
  eastSide();
  valleyFront();
  westSide();
  const at = (x, z, y) => [x, y, z], sheet = (outline) => [outline, level, "zinc", METAL];
  const eave = (z, s) => { let x = ridge(z); while (main(x, z) > hip(x, z)) x += s * 0.01; return [x, z]; };
  const [HW, HE] = [eave(86, -1), eave(85.7, 1)];
  roofing([sheet([NORTH, APEX, HW, SW, NW]), sheet([NE, SE, HE, APEX, NORTH]), sheet([APEX, HE, HW])], ([x, y, z]) => [z * 0.25, x * 0.25 + y * 0.1], { fascia: 0xa9b1b5, timber: 0x8a6248 });
  // Rows of snow stops down both slopes; the panels keep their rectangle free.
  const slope = (x, z) => main(x, z);
  snowStops((a, x, y) => at(x, a, y), slope, ridge(80), [76.5, 79], [-46.6, -45.6, -44.6, -43.6, -42.6, -41.4, -40.4, -39.4, -38.4, -37.4, -36.4, -35.4]);
  snowStops((a, x, y) => at(x, a, y), slope, ridge(80), [79, 85], [-46.6, -45.6, -44.6, -43.6, -42.6, -36.4]);
  snowStops((a, x, y) => at(x, a, y), slope, ridge(80), [76.5, 83.7], [-30.6, -29.6, -28.6, -27.6, -26.6, -25.6, -24.6, -23.6, -22.6]);
  const lie = 1 / Math.hypot(1, 0.378), black = { cell: 0x14181f, frame: 0x23272d };
  const panels = (x, z, rows) => solarPanels((u, v, lift) => at(x - v * lie, z + u, main(x - v * lie, z + u) + lift), rows, 2, [0.985, 1.04], black);
  panels(-37.4, 79.3, 6);
  panels(-39.4, 80.35, 5);
  roofStack([-41.7, 79.85], 47.4, 49.75, 0.6, 0, 0xd6ccba);
  castSlab(at, PLATFORM.ring, () => PLATFORM.level, 36, CONCRETE);
  barRail([[-24.2, 80.12], [-19.42, 79.9], [-19.45, 78.2]].map(([x, z]) => [x, PLATFORM.level, z]), 0x8f9694);
}
