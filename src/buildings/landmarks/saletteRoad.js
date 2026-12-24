// Road front of the row « Montée de la Salette » (plan and sources in world/saletteRow.js): old house with its two galleries and its
// turret, annexe under stone slabs, terrace and its stair, white house on the garden side with its balcony.
import { mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ENDS, laneOf } from "../../world/saletteRow.js";
import { openShutters } from "../facades/helpers.js";
import { flight, roofing } from "../houseKit.js";
import { beam, shapedBaluster } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { castSlab } from "../trough.js";
import { glazing } from "./rowHouse.js";
import { framed, GABLE, GALLERY, OLD, planks, surround } from "./saletteLane.js";
import { barRail, boardRail, meshRail } from "./saletteRails.js";
import { EAST, east, GARDEN, greenRoof, lowRust, map, oldRoof, OLD_EAST, pinkRoof, planking, RIDGE, ROAD, rustRoof, SOUTH_WALL, tones, whiteRoof } from "./saletteRoofs.js";

const WEST = -103.153, CEMENT = 0x8f8d87, RUST = 0x8d5a4c, PALE = 0xcfcdc6, TERRACE = 73.45, LOW = 72.65;
const foot = (z) => (x) => ground(x, z) - 0.3, inLane = (x, z) => laneOf(x, z)[0];
const place = (x, z, y) => [x, y, z];

function roadFront() {
  const f = map.south(ROAD), roof = (x) => oldRoof(inLane(x, ROAD)) - 0.06, peak = -103.47 + (RIDGE.old + 0.1639) / 0.9898, STONE = 75.75, BOARDS = 77.55, BASE = 72.55;
  const lintel = { a: -100.9, b: -98.15, y0: 74.5, y1: 74.97, depth: 0 }, bay = { a: -100.65, b: -98.4, y0: LOW + 0.03, y1: 74.5, depth: 0.3, solid: true }, slit = { a: -101.62, b: -101.4, y0: 71.45, y1: 71.88, depth: 0.25, solid: true, reveal: 0x4a433b };
  f.panel("aged", WEST, -101.15, foot(ROAD + 0.1), BASE, 0xc4bcad, [slit]);
  f.panel("limed", -101.15, OLD_EAST, foot(ROAD + 0.1), BASE, 0xb9b0a0);
  f.put("paint", -101.51, 71.665, -0.2, 0.24, 0.45, 0.02, 0x1d1b19);
  signBoard("rueCarroz", f.e, f.map(-102.7), 72.18, 0.012, { thick: 0.015 });
  f.panel("aged", WEST, OLD_EAST, BASE, STONE, 0xcac3b5, [bay, lintel]);
  const [A, B] = [{ a: -100.96, b: -100.15, y0: GALLERY + 0.02, y1: 77.0, depth: 0.32, reveal: CEMENT }, { a: -99.16, b: -98.44, y0: 76.1, y1: 77.0, depth: 0.32, reveal: CEMENT }];
  const rim = (h) => [0.13, 0.13, h === A ? 0.01 : 0.13, 0.13];
  f.panel("stone", WEST, OLD_EAST, STONE, BOARDS, 0xb0a693, [A, B].map((h) => framed(h, rim(h))));
  f.panel("timber", WEST, OLD_EAST, BOARDS, roof, GABLE, [], [peak]);
  // Joints of the gable boards, one of them renewed.
  for (let k = 0, n = 34; k < n; k++) {
    const x = mix(WEST + 0.1, OLD_EAST - 0.1, k / (n - 1));
    f.put("timber", x, (BOARDS - 0.04 + roof(x)) / 2, 0.012, k === 21 ? 0.17 : 0.045, roof(x) - BOARDS + 0.02, 0.024, k === 21 ? 0xb58c62 : tones(GABLE, k));
  }
  for (const h of [A, B]) { glazing(f, h.a, h.b, h.y0, h.y1, { wood: 0x3a3d3f, depth: 0.28, bar: 0.05 }); surround(f, h, rim(h)); }
  glazing(f, bay.a, bay.b, bay.y0, bay.y1, { wood: 0x33383c, bars: [-99.52], depth: 0.26, bar: 0.06 });
  f.panel("plaster", lintel.a, lintel.b, lintel.y0, lintel.y1, CEMENT);

  // Lower balcony on its squared beams, upper gallery on raking ones.
  planking(f, -102.9, -97.84, LOW, 0.9, 0xb5a288, { boards: 5 });
  for (const [k, x] of [-102.35, -100.55, -98.6].entries()) { f.put("timber", x, LOW - 0.16, 0.42, 0.2, 0.22, 0.84, tones(0xa88c6c, k)); f.put("timber", x, LOW - 0.36, 0.2, 0.2, 0.18, 0.4, tones(0x9a7f62, k + 4)); }
  f.put("timber", -100.37, LOW - 0.1, 0.915, 5.06, 0.2, 0.03, 0xcdb89a);
  const line = ROAD + 0.84;
  barRail(place(-102.86, line, LOW), place(-97.9, line, LOW), 0x5f4a3b, { height: 0.92 });
  barRail(place(-102.86, ROAD, LOW), place(-102.86, line, LOW), 0x5f4a3b, { height: 0.92 });
  const END = -96.45, edge = ROAD + 0.63, start = -103.76;
  planking(f, start, END, GALLERY, 0.7, OLD, { boards: 3, thick: 0.05 });
  for (const [k, x] of [-102.6, -100.6, -98.3].entries()) beam("timber", f.point(x + 0.06, GALLERY - 0.17, -0.02), f.point(x - 0.05, GALLERY - 0.13, 0.8), 0.13, tones(0x8a6f56, k), false, 0.16);
  barRail(place(-103.73, edge, GALLERY), place(END + 0.05, edge, GALLERY), 0x6e5644);
  barRail(place(END + 0.05, edge, GALLERY), place(END + 0.05, ROAD, GALLERY), 0x6e5644);
  for (const x of [-103.73, END + 0.05]) beam("timber", place(x, edge, GALLERY - 0.1), place(x, edge, oldRoof(inLane(x, edge)) - 0.2), 0.06, 0x66503f, true);

  // Turret of the old privies, below the gallery.
  const [a, b, z, top, ledge] = [-97.83, -96.57, -51.85, 75.6, 72.95], t = map.south(z), side = map.west(a), door = { a: ROAD + 0.12, b: z - 0.12, y0: LOW + 0.02, y1: 74.5, depth: 0.1, solid: true };
  t.panel("aged", a, b, foot(z + 0.1), ledge, 0xa9a69c);
  t.panel("aged", a, b, ledge, top, 0xcfc9bc, [{ a: -97.35, b: -97.13, y0: 74.5, y1: 74.87, depth: 0.15 }]);
  glazing(t, -97.35, -97.13, 74.5, 74.87, { wood: 0x4a3b31, depth: 0.12, bar: 0.035 });
  t.put("plaster", (a + b) / 2, ledge, 0.02, b - a + 0.08, 0.07, 0.06, CEMENT);
  side.panel("aged", ROAD, z, () => ground(a, z) - 0.3, LOW - 0.05, 0xa9a69c);
  side.panel("aged", ROAD, z, LOW - 0.05, top, 0xcfc9bc, [door]);
  planks(side, door.a, door.b, door.y0, door.y1, -0.07, 0x7a5a45);
  map.east(b).panel("aged", ROAD, z, () => ground(b, z) - 0.3, top, 0xc4beb1);
  castSlab((x, w, y) => [x, y, w], [[a - 0.05, ROAD], [b + 0.05, ROAD], [b + 0.05, z + 0.05], [a - 0.05, z + 0.05]], () => top + 0.06, top, 0x9c9a94);
}

/** Small wing on the road under its lean-to of stone slabs; wall of the old house above it. */
function annexe() {
  const [a, b, z] = [OLD_EAST, -94.42, -52.7], f = map.south(z), roof = (x) => 76.86 - 0.37 * (x + 96.33), side = map.east(b);
  f.panel("aged", a, b, foot(z + 0.1), (x) => roof(x) - 0.06, 0xc6bfae);
  const small = [{ a: -56.2, b: -55.7, y0: 74.7, y1: 75.4, depth: 0.2 }, { a: -54.5, b: -54.0, y0: 74.7, y1: 75.4, depth: 0.2 }];
  side.panel("stone", SOUTH_WALL, z, TERRACE - 0.1, roof(b) - 0.06, 0xb5ac9c, small);
  for (const h of small) glazing(side, h.a, h.b, h.y0, h.y1, { wood: 0x6b4a38, depth: 0.17, bar: 0.045 });
  roofing([[[[a, SOUTH_WALL], [b + 0.22, SOUTH_WALL], [b + 0.22, z + 0.2], [a, z + 0.2]], roof, "rock", 0x9a978d]], ([x, , w]) => [w * 0.5, x * 0.5], { fascia: 0x8a877e, timber: 0x7a5a45, overhang: false, gutters: false });
  east(6.9).panel("timber", -2.16, 2.48, 76.6, () => oldRoof(6.9) - 0.08, GABLE);
  f.put("paint", -95.68, ground(-95.68, z + 0.2) + 0.42, 0.14, 0.56, 0.9, 0.28, 0xb9b7ae);
  f.put("paint", -95.68, ground(-95.68, z + 0.2) + 0.42, 0.284, 0.5, 0.82, 0.012, 0xaaa89f);
}

function terrace() {
  const [a, b, z] = [-94.42, GARDEN + 0.02, -52.76], OUT = -90.86, LAND = -56.55, f = map.south(z), axis = (b + OUT) / 2, start = [axis, -52.1], low = ground(...start);
  f.panel("aged", a, b, foot(z + 0.1), TERRACE - 0.16, 0xbdb6a7);
  map.east(b).panel("aged", SOUTH_WALL, z, (w) => ground(b + 0.1, w) - 0.3, TERRACE - 0.16, 0xbdb6a7);
  castSlab((x, w, y) => [x, y, w], [[a, SOUTH_WALL], [b, SOUTH_WALL], [b, z + 0.06], [a, z + 0.06]], () => TERRACE, TERRACE - 0.17, 0xaeaca4);
  castSlab((x, w, y) => [x, y, w], [[b, SOUTH_WALL], [OUT, SOUTH_WALL], [OUT, LAND], [b, LAND]], () => TERRACE, TERRACE - 0.17, 0xaeaca4);
  const outer = map.east(OUT);
  outer.panel("plaster", SOUTH_WALL, LAND, (w) => ground(OUT, w) - 0.3, TERRACE - 0.16, 0xa9a69d);
  map.north(SOUTH_WALL).panel("plaster", b, OUT, (x) => ground(x, SOUTH_WALL - 0.1) - 0.3, TERRACE - 0.16, 0xa9a69d);
  flight({ from: [axis, LAND, TERRACE], to: [...start, low], width: OUT - b, count: 19, base: (s) => ground(axis, LAND + s) - 0.3 }, 0xa9a69d, "plaster", "plaster");
  meshRail(place(a + 0.04, z, TERRACE), place(b - 0.04, z, TERRACE), RUST);
  meshRail(place(b - 0.04, z, TERRACE), place(b - 0.04, LAND, TERRACE), RUST);
  meshRail(place(OUT - 0.05, start[1] - 0.12, low), place(OUT - 0.05, LAND, TERRACE), RUST);
  meshRail(place(OUT - 0.05, LAND, TERRACE), place(OUT - 0.05, SOUTH_WALL + 0.05, TERRACE), RUST);
  meshRail(place(OUT - 0.05, SOUTH_WALL + 0.05, TERRACE), place(GARDEN + 0.03, SOUTH_WALL + 0.05, TERRACE), RUST);
}

function gardenSide(board) {
  const f = map.south(SOUTH_WALL), HONEY = 0xc8925c, BLUE = 0xa9bcc8;
  const window = { a: -94.1, b: -93.2, y0: 76.25, y1: 77.5, depth: 0.2 }, door = { a: -93.3, b: -92.35, y0: TERRACE + 0.02, y1: 75.5, depth: 0.2, solid: true };
  f.panel("plaster", -96.95, GARDEN, TERRACE - 0.2, (x) => lowRust(x, SOUTH_WALL) - 0.06, PALE, [window, door]);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: HONEY, bars: [-93.65], depth: 0.16 });
  openShutters(f.e, f.map(window.a), f.map(window.b), window.y0, window.y1, BLUE);
  glazing(f, door.a, door.b, door.y0, door.y1, { wood: HONEY, bars: [], depth: 0.16, bar: 0.1 });
  // Garden wall under the three slopes.
  const e = map.east(GARDEN), [N, SPLIT, STEP] = [-71.95, -67.98, -61.6], FLOOR = 75.9, roof = (z) => (z < SPLIT ? greenRoof(GARDEN, z) : z < STEP ? rustRoof(GARDEN, z) : lowRust(GARDEN, z)) - 0.06;
  const windows = [[-70.9, -69.9, 76.3, 77.6], [-66.7, -65.7, 76.3, 77.6], [-64.2, -63.2, 76.3, 77.6], [-70.9, -69.9, 73.2, 74.4], [-64.2, -63.2, 73.0, 74.2]].map(([a, b, y0, y1]) => ({ a, b, y0, y1, depth: 0.2 }));
  const doors = [{ a: -60.4, b: -59.3, y0: FLOOR + 0.02, y1: 77.95, depth: 0.2, solid: true }, { a: -67.0, b: -66.0, y0: ground(GARDEN + 0.5, -66.5) + 0.02, y1: ground(GARDEN + 0.5, -66.5) + 2.1, depth: 0.2, solid: true }];
  e.panel("plaster", N, SOUTH_WALL, (z) => ground(GARDEN + 0.1, z) - 0.3, roof, PALE, [...windows, ...doors], [SPLIT - 0.01, SPLIT + 0.01, STEP - 0.01, STEP + 0.01]);
  for (const h of windows) { glazing(e, h.a, h.b, h.y0, h.y1, { wood: HONEY, bars: [(h.a + h.b) / 2], depth: 0.16 }); openShutters(e.e, ...[e.map(h.a), e.map(h.b)].sort((p, q) => p - q), h.y0, h.y1, BLUE); }
  glazing(e, doors[0].a, doors[0].b, doors[0].y0, doors[0].y1, { wood: HONEY, bars: [(doors[0].a + doors[0].b) / 2], depth: 0.16 });
  planks(e, doors[1].a, doors[1].b, doors[1].y0, doors[1].y1, -0.17, 0x9c6b46);
  planking(e, STEP + 0.1, SOUTH_WALL - 0.08, FLOOR, 1.0, 0x9c5f48, { boards: 5, joists: [-61.3, -59.9, -58.7, -57.6] });
  const out = GARDEN + 0.93, [z0, z1] = [STEP + 0.15, SOUTH_WALL - 0.13];
  boardRail(board, place(GARDEN, z0, FLOOR), place(out, z0, FLOOR), 0x8f4f3c);
  boardRail(board, place(out, z0, FLOOR), place(out, z1, FLOOR), 0x8f4f3c, { seed: 4 });
  boardRail(board, place(out, z1, FLOOR), place(GARDEN, z1, FLOOR), 0x8f4f3c);
  for (const z of [z0, z1]) beam("timber", place(out, z, FLOOR - 0.15), place(out, z, FLOOR + 1.02), 0.1, 0x6d3f30);
  map.north(N).panel("plaster", -95.62, GARDEN, (x) => ground(x, N - 0.1) - 0.3, (x) => greenRoof(x, N) - 0.06, PALE);
}

/** Back of the white and pink houses, on the track. */
function trackSide() {
  const f = east(EAST), { white: S, north: N } = ENDS, SPLIT = 21.95, BASE = 79.4, HONEY = 0x9a6243, roof = (t) => (t < SPLIT ? whiteRoof(EAST) : pinkRoof(EAST)) - 0.06, [z0] = [-0.06];
  const windows = [[18.4, 19.4, 77.0, 78.2], [23.2, 24.2, 77.4, 78.6], [27.6, 28.6, 77.6, 78.8]].map(([a, b, y0, y1]) => ({ a, b, y0, y1, depth: 0.25 })), upper = [[24.6, 25.6], [28.8, 29.8]].map(([a, b]) => ({ a, b, y0: 80.6, y1: 81.7, depth: 0.14 }));
  const level = ground(...[-103.47 + 0.9898 * 10.9 - 0.1425 * 21, -53.95 - 0.1425 * 10.9 - 0.9898 * 21]), door = { a: 20.5, b: 21.5, y0: level + 0.02, y1: level + 2.08, depth: 0.25, solid: true };
  const low = (t) => ground(-103.47 + 0.9898 * 10.45 - 0.1425 * t, -53.95 - 0.1425 * 10.45 - 0.9898 * t) - 0.3;
  f.panel("aged", S + z0, N, low, BASE, 0xb9b0a0, [...windows, door]);
  f.panel("timber", S + z0, N, BASE, roof, 0x7d5a48, upper, [SPLIT - 0.01, SPLIT + 0.01]);
  for (const h of [...windows, ...upper]) glazing(f, h.a, h.b, h.y0, h.y1, { wood: HONEY, bars: [(h.a + h.b) / 2], depth: h.depth - 0.04 });
  planks(f, door.a, door.b, door.y0, door.y1, -0.2, 0x7d5a45);
}

export function addSaletteRoad() {
  const board = shapedBaluster();
  roadFront();
  annexe();
  terrace();
  gardenSide(board);
  trackSide();
  board.dispose();
}
