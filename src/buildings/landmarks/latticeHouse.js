// House 8: see world/latticeHouse.js for the sources. Cream render over a cellar, a terrace on posts, a concrete balcony and, under the
// half hip of the tiled roof, a timber gallery closed by lattices; rubble and boards towards the lane.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARDEN_WALL, YARD_EDGE, YARD_KERB } from "../../world/latticeHouse.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, fixtureBox, paneWindow, polygonSurface, setDoor } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { renderedWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { barRail, slab } from "./boardedValley.js";
import { vegetableRow } from "./kitchenGardens.js";

const { wall } = houseKit((x, z) => [x, z]);

/** Two slopes on a ridge a little askew, cut by a half hip over the valley front. */
const main = (x, z) => 45.42 + 0.02 * (z - 93) - 0.55 * Math.abs(x + 27.65 - 0.14 * (z - 93));
const hip = (x, z) => 45.56 - (((x + 33.7) * 0.156 + (z - 102.5) * 0.988 + 1.474) / 1.474) * 1.4;
const level = (x, z) => Math.min(main(x, z), hip(x, z)), under = (x, z) => level(x, z) - 0.1;
const NW = [-34.2, 88.2], NORTH = [-28.5, 86.8], NE = [-21.15, 86.6], SE = [-20.4, 100.4], SW = [-33.7, 102.5], HIP = [[-29.03, 101.763], [-26.684, 99.9], [-23.96, 100.962]];

const RENDER = 0xe6d8bd, CEMENT = 0xb5ac9c, STONE = 0xafa390, BOARDS = 0x9c6a4c, DARK_BOARDS = 0x8a5c43, TILES = 0xbf8a76, SHUTTER = color(0xfffaf0).multiplyScalar(1.7), FRAME = 0x8d6a50, GLASS = 0x4d575c, RAIL = 0xcfd2cf, CONCRETE = 0xc6c0b4;
/** Floors: terrace, balcony, gallery; foot of the boards on the other sides. */
const TERRACE = 34.3, BALCONY = 37.05, GALLERY = 39.65, LOFT = 40.45;

function shuttered(e, u, foot, top, wide) {
  paneWindow(e, u, (foot + top) / 2, wide, top - foot, { columns: 2, frame: FRAME, pane: GLASS, sill: CONCRETE });
  openShutters(e, u - wide / 2, u + wide / 2, foot, top, SHUTTER);
}

/** Crossed laths in a frame, between two distances along the wall `e` and two levels. */
function lattice(e, from, to, low, high, d) {
  const step = 0.17, tone = color(BOARDS), wide = to - from, tall = high - low;
  for (const y of [low, high]) fixtureBox(e, "timber", (from + to) / 2, y, d, wide, 0.06, 0.05, tone);
  for (const u of [from, to]) fixtureBox(e, "timber", u, (low + high) / 2, d, 0.05, tall, 0.05, tone);
  for (const s of [1, -1]) {
    for (let k = step * 0.5; k < wide + tall; k += step) {
      const [a, b] = [Math.max(0, k - tall), Math.min(wide, k)], x = (t) => (s > 0 ? from + t : to - t);
      beam("timber", e.at(x(a), low + k - a, d + s * 0.008), e.at(x(b), low + k - b, d + s * 0.008), 0.028, tone, false, 0.012);
    }
  }
}

function valleyFront() {
  const cream = [[33.95, "plaster", CEMENT], [GALLERY, "plaster", RENDER], [99, "timber", DARK_BOARDS]];
  const e = wall([-32.7, 101.6], [-21.3, 99.3], -1, under, [[10.35, cream], [99, [[34.75, "stone", STONE], ...cream.slice(1)]]], { ridge: -26.5 });
  const yard = (u) => { const [x, , z] = e.at(u, 0, 0.6); return ground(x, z); };
  // Terrace on posts, round the corner of the garden, its stair along the wall down to the yard.
  const out = 1.15, [corner, far, edge] = [e.at(0, 0, 0), e.at(7.62, 0, 0), e.at(7.62, 0, out)], turn = e.at(-1.6, 0, out), back = [[-34.65, 99.4], [-32.95, 99.4]];
  const ring = [[corner[0], corner[2]], [far[0], far[2]], [edge[0], edge[2]], [turn[0], turn[2]], ...back], { batches } = getBuildingContext();
  castSlab((x, z, y) => [x, y, z], ring, () => TERRACE, TERRACE - 0.28, CONCRETE);
  polygonSurface(ring, batches.plaster, color(CONCRETE), () => TERRACE - 0.28, true);
  for (const u of [-1.4, 3, 7.4]) fixtureBox(e, "plaster", u, (31.8 + TERRACE - 0.28) / 2, 1, 0.24, TERRACE - 0.28 - 31.8, 0.24, CONCRETE);
  barRail([[-33.1, TERRACE, 99.45], [-34.6, TERRACE, 99.45], e.at(-1.53, TERRACE, 1.1), e.at(7.57, TERRACE, 1.1)], RAIL);
  const [top, low] = [e.at(7.62, 0, 0.55), e.at(10.35, 0, 0.55)];
  flight({ from: [top[0], top[2], TERRACE], to: [low[0], low[2], yard(10.35)], width: 1, count: 12, base: 31.8 }, CONCRETE);
  barRail([e.at(7.62, TERRACE, 1.02), e.at(10.2, yard(10.35) + 0.12, 1.02)], RAIL);
  setDoor(e, 2.3, yard(2.3) + 0.02, 2.3, 1.72, color(0x8b6a50));
  setDoor(e, 5.1, yard(5.1) + 0.02, 0.85, 1.7, color(0x7d5c47));
  logPile(e, 5.75, 7.2, yard, (u) => 33.45 - 0.12 * Math.abs(Math.sin(u * 2.1)), 0.5, 801, 0xaea399, 0.45);
  // First floor.
  setDoor(e, 0.75, TERRACE + 0.02, 0.72, 1.9, color(0x6d5243));
  shuttered(e, 2.95, 35.15, 36.45, 0.86);
  shuttered(e, 6.1, TERRACE + 0.03, 36.45, 0.92);
  shuttered(e, 8.75, 35.15, 36.45, 0.86);
  // Second floor on its balcony.
  slab(e, 2.3, 9.75, 1, BALCONY, 0.16);
  barRail([[2.35, 0.03], [2.35, 0.95], [9.7, 0.95], [9.7, 0.03]].map(([u, d]) => e.at(u, BALCONY, d)), RAIL);
  shuttered(e, 2.95 + 0.35, 37.95, 39.2, 0.8);
  shuttered(e, 5.85, BALCONY + 0.03, 39.2, 1.1);
  shuttered(e, 8.45, 37.95, 39.2, 0.8);
  gallery(e);
}

/** Gallery of the loft: joists out of the wall, posts up to the roof, lattices for a guard and between the posts. */
function gallery(e) {
  const [from, to, depth] = [0.85, 10.85, 0.92], wood = color(BOARDS), posts = [0.95, 3.4, 6.3, 8.75, 10.75];
  const roof = (u, d) => { const [x, , z] = e.at(u, 0, d); return under(x, z) - 0.12; };
  for (let k = 0; k < 6; k++) fixtureBox(e, "timber", (from + to) / 2, GALLERY - 0.025, 0.08 + k * 0.155, to - from, 0.05, 0.148, color(0xa98a70).multiplyScalar(0.92 + 0.05 * ((k * 3) % 4)));
  for (let k = 0; k <= 8; k++) fixtureBox(e, "timber", from + 0.12 + ((to - from - 0.24) * k) / 8, GALLERY - 0.14, depth / 2, 0.13, 0.18, depth, wood);
  fixtureBox(e, "timber", (from + to) / 2, GALLERY - 0.13, depth - 0.04, to - from, 0.2, 0.05, wood);
  for (const u of posts) beam("timber", e.at(u, GALLERY - 0.05, depth - 0.06), e.at(u, roof(u, depth - 0.06), depth - 0.06), 0.11, wood);
  for (let k = 1; k < posts.length; k++) lattice(e, posts[k - 1] + 0.07, posts[k] - 0.07, GALLERY + 0.1, GALLERY + 1.02, depth - 0.06);
  for (const u of [posts[0], posts.at(-1)]) for (const h of [0.35, 0.68, 1.02]) beam("timber", e.at(u, GALLERY + h, 0.02), e.at(u, GALLERY + h, depth - 0.06), 0.06, wood, false, 0.05);
  // Upper lattices, short of the roof.
  for (const [a, b] of [[2.35, 2.95], [3.85, 4.4], [4.75, 5.75]]) lattice(e, a, b, GALLERY + 1.32, Math.min(roof(a, depth), roof(b, depth)) - 0.12, depth - 0.06);
  paneWindow(e, 5.4, GALLERY + 1.03, 0.95, 2, { columns: 2, frame: FRAME, pane: GLASS });
  openShutters(e, 5.4 - 0.475, 5.4 + 0.475, GALLERY + 0.03, GALLERY + 2.03, 0xa9785a, { sides: "right" });
  closedShutters(e, 8, GALLERY + 1.35, 0.8, 1, 0xa9785a);
}

function laneSides() {
  const rubble = [[LOFT, "stone", STONE], [99, "timber", BOARDS]], cream = [[LOFT, "plaster", RENDER], [99, "timber", BOARDS]];
  const east = wall([-22.7, 89.1], [-21.3, 99.3], 1, under, [[5.05, rubble], [99, cream]]);
  closedShutters(east, 2.5, 38.95, 0.55, 2.3, 0x9a5f48, { leaves: 1 });
  paneWindow(east, 7.75, 36.2, 0.75, 0.95, { columns: 1, frame: 0x8f8a80, pane: GLASS, sill: CONCRETE });
  paneWindow(east, 8.3, 41.05, 0.6, 0.95, { columns: 2, frame: FRAME, pane: GLASS });
  // Barn door under its concrete lintel, facing the back of house 61.
  const north = wall([-24.9, 88.1], [-22.7, 89.1], 1, under, all([38.95, "stone", STONE], [39.17, "plaster", CEMENT], ...rubble)), foot = (e, u) => { const [x, , z] = e.at(u, 0, 0.5); return ground(x, z); };
  setDoor(north, 1.2, foot(north, 1.2) + 0.03, 1.95, 38.95 - foot(north, 1.2) - 0.03, color(0x8f5f49));
  wall([-28.12, 88.8], [-24.9, 88.1], 1, under, all(...rubble));
  const back = wall([-32.7, 89.8], [-28.12, 88.8], 1, under, all(...rubble), { ridge: -28.3 });
  setDoor(back, 2.4, foot(back, 2.4) + 0.03, 0.95, 1.95, color(0x7d5a46));
  closedShutters(back, 2.4, 42.1, 0.9, 1.2, 0xa07458);
  // Towards the garden.
  wall([-32.7, 89.8], [-32, 96.6], -1, under, all(...rubble));
  wall([-33.2, 96.9], [-32, 96.6], 1, under, all(...cream));
  const west = wall([-33.2, 96.9], [-32.7, 101.6], -1, under, all(...cream));
  shuttered(west, 3, 37.95, 39.2, 0.8);
}

export function addLatticeHouse() {
  valleyFront();
  laneSides();
  const tiles = (outline) => [outline, level, "tiles", TILES];
  roofing([tiles([SW, NW, NORTH, HIP[1], HIP[0]]), tiles([NORTH, NE, SE, HIP[2], HIP[1]]), tiles(HIP)], ([x, , z]) => [x * 0.25, z * 0.25], { fascia: 0x7d5a45, timber: 0x9a6f52 });
  roofStack([-27.75, 98.3], 44.6, 46.55, 0.62, 0.14, 0xb9ab9c);
  roofStack([-22.05, 97.6], 41.9, 44.85, 0.62, 0.14, 0xe2d8c8);
  // Rain pipe from the corner of the roof to the corner of the wall.
  const pipe = [[-20.5, level(-20.5, 100.2) - 0.22, 100.2], [-21.22, 40.7, 99.42], [-21.22, 32.1, 99.42]];
  for (let k = 1; k < pipe.length; k++) beam("paint", pipe[k - 1], pipe[k], 0.045, 0xd8d8d2, true);
  renderedWall(YARD_EDGE.map(([x, z]) => [x, z]), { width: 0.3, topAt: (x, z) => wallTop(YARD_EDGE, x, z) + 0.12, shade: 0xe3dccd, material: "plaster", foot: 2.4 });
  // Edge of the yard under its rail, over a strip of kitchen garden.
  renderedWall(YARD_KERB, { width: 0.2, topAt: () => 32.12, shade: 0xb9b1a3, material: "plaster" });
  const wood = color(0xa3968a);
  for (let i = 1; i < YARD_KERB.length; i++) {
    const [a, b] = [YARD_KERB[i - 1], YARD_KERB[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.1), p = (t, h) => [a[0] + (b[0] - a[0]) * t, 32.12 + h, a[1] + (b[1] - a[1]) * t];
    for (const h of [0.45, 0.88]) beam("timber", p(0, h), p(1, h), 0.12, wood, false, 0.05);
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("timber", p(k / n, -0.02), p(k / n, 0.98), 0.1, wood);
  }
  vegetableRow("leek", [-28, 111.55], [-25.2, 111.65], 81);
  vegetableRow("cabbage", [-28, 112.1], [-25.2, 112.2], 82);
  vegetableRow("tuft", [-33.6, 111.7], [-29.4, 111.85], 83);
  renderedWall(GARDEN_WALL.map(([x, z]) => [x, z]), { width: 0.32, topAt: (x, z) => wallTop(GARDEN_WALL, x, z) + 0.1, shade: 0xcfc4b2, material: "plaster", foot: 4 });
}
