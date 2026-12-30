// House 157: two roofs of folded sheet one above the other, between two lanes. The lane front with its projecting part,
// the terrace over the garage and the glazed entry come from Street View (yUX9ug, zhV1Ej, MMMds5, KVqp8K, LazO7P, 2024), the
// garden front, which no panorama sees, from the aerial panorama DJI_0114, the roofs from the IGN LiDAR HD and the Savoie PCRS.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { COURT, LOFT_FLAGS, LOFT_WALL, flagLevel } from "../../world/loftYard.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, glazedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, facadePanel, fixtureBox, openGlazing, paneWindow, polygonSurface, segment, setDoor, topTri } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { crazyPaving } from "../stonework.js";
import { castSlab } from "../trough.js";
import { deck, guard } from "./timberDecks.js";

const RENDER = 0xddd1b9, BOARDS = 0xa8603f, DARK = 0x4d382d, GREY = 0x9b9184, WEATHERED = 0x8c7b69, SHEET = 0x9aa8a8, CONCRETE = 0x8f8a80, STONE = 0x959592;

/** Corner of the house on the lane. */
const CORNER = 0.2;
/** Lane side: u along the front from its east corner, westwards, v out of it. */
const lane = (u, v) => [-88.3 - 0.907 * u + 0.421 * v, 0.4 - 0.421 * u - 0.907 * v];
const across = (x, z) => -0.907 * (x + 88.3) - 0.421 * (z - 0.4);
/** Garden side: u along the front from its west corner, v out of it. */
const garden = (u, v) => [-109.2 + 0.8886 * u - 0.4586 * v, 6.3 + 0.4586 * u + 0.8886 * v];

// Heights across the ridges: upper roof, small roof of the projecting part, lower roof.
const upper = (u) => (u < 8.1 ? 69.75 - 0.47 * (8.1 - u) : u < 15.5 ? 69.75 - 0.485 * (u - 8.1) : 66.16 - 0.25 * (u - 15.5));
const small = (u) => 66.85 - 0.43 * Math.abs(u - 8.3);
const lower = (u) => (u < 9.8 ? 67.75 - 0.415 * (9.8 - u) : 67.75 - 0.44 * (u - 9.8));
const plaster = (level) => [level, "plaster", RENDER], boarded = [99, "timber", BOARDS];

export function addLoftHouse() {
  roofs();
  laneFront();
  roadTerrace();
  glazedEntry();
  gardenFront();
}

function roofs() {
  const by = (height) => (x, z) => height(across(x, z)), at = (points) => points.map(([x, z]) => lane(x, z)), front = (u) => garden(u, 0.45);
  const uv = ([x, y, z]) => { const v = 0.421 * (x + 88.3) - 0.907 * (z - 0.4); return [v * 0.28, across(x, z) * 0.25 + y * 0.14]; };
  const edge = -6.98, trim = { fascia: 0x7a7f80, timber: 0x6a4a3a };
  roofing([
    [at([[8.1, 0.05], [8.1, edge], [-1.6, edge], [-1.9, -0.9], [-0.2, 0.05]]), by(upper), "zinc", SHEET],
    [at([[8.1, 0.05], [15.5, 0.05], [15.5, edge], [8.1, edge]]), by(upper), "zinc", SHEET],
    [at([[15.5, -4.35], [18, -4.35], [18, edge], [15.5, edge]]), by(upper), "zinc", SHEET],
  ], uv, trim);
  roofing([
    [at([[8.3, 1.7], [8.3, -0.58], [6.5, -0.58], [6.5, 1.7]]), by(small), "zinc", SHEET],
    [at([[8.3, 1.7], [11.8, 1.7], [11.8, -0.58], [8.3, -0.58]]), by(small), "zinc", SHEET],
  ], uv, trim);
  const ridge = [lane(9.8, -6.6), front(7.15)], seam = [lane(3.4, -6.6), lane(3.95, -12.15)];
  roofing([
    [[ridge[0], ridge[1], front(12.95), seam[1], seam[0]], by(lower), "zinc", 0x767c7e],
    [[seam[0], seam[1], lane(0.05, -12.15), lane(-0.95, -9.75), lane(-0.8, -6.98), lane(-0.12, -6.6)], by(lower), "zinc", SHEET],
    [[ridge[0], lane(16.5, -6.6), front(0), ridge[1]], by(lower), "zinc", 0xa9aba6],
  ], uv, trim);
  roofStack(lane(11, -1.4), upper(11) - 0.2, 69.75, 0.5, 0.43, 0xa39a8c);
  roofStack(lane(14, -9.5), lower(14) - 0.2, 66.95, 0.5, 0.43, 0xa39a8c);
}

/** Front on the upper lane: render under boards, projecting part under its own roof, two balconies. */
function laneFront() {
  const { side, wall } = houseKit(lane), at = (u, v, y) => { const [x, z] = lane(u, v); return [x, y, z]; };
  const FRONT = -0.6, OUT = 1.25, E = 7.35, W = 11, FAR = 14.2, DECK = 64.1;
  const main = wall([CORNER, -0.85], [E, FRONT], -1, upper, all(plaster(DECK), boarded)), u = (s) => s - CORNER, foot = (s, v = FRONT) => ground(...lane(s, v + 0.3));
  const high = wall([E, FRONT], [W, FRONT], -1, upper, all(boarded), { foot: (s) => small(s) - 0.12, ridge: 8.1 });
  const right = wall([W, FRONT], [FAR, FRONT], -1, upper, [[1.97, [plaster(63.65), boarded]], [99, [plaster(64.05), boarded]]]);
  setDoor(main, u(3.5), DECK + 0.04, 0.85, 2.1, color(0x7a5038));
  paneWindow(main, u(4.42), 66.06, 0.68, 0.74, { columns: 1, frame: 0x8a5a3c, pane: 0x39444b });
  paneWindow(main, u(5.95), 65.96, 0.95, 1.3, { columns: 2, frame: 0x8a5a3c, pane: 0x39444b });
  paneWindow(main, u(6.45), 63.2, 1.12, 1.24, { columns: 2, frame: 0x5e4234, pane: 0x4c565b });
  openShutters(main, u(5.89), u(7.01), 62.58, 63.82, 0x5a3c30, { sides: "left", fold: 2 });
  closedShutters(high, 0.25, 67.75, 1.0, 1.18, 0xc2b8a6, { leaves: 2 });
  paneWindow(high, 1.7, 67.75, 1.04, 1.18, { columns: 2, frame: 0x8a5a3c, pane: 0x5b5a58 });
  paneWindow(right, 1.45, 65.68, 1.38, 1.46, { columns: 2, frame: 0x9a5f3a, pane: 0x39444b });
  setDoor(right, 0.95, foot(11.95), 1.15, 63.6 - foot(11.95), color(0x5f4030));
  // Balcony on a rendered slab, between the corner and the projecting part.
  const slab = side([2.95, 0.95], [E, 0.95], -1);
  fixtureBox(slab, "plaster", slab.len / 2, DECK - 0.07, -0.775, slab.len, 0.16, 1.55, 0xbdb5a6);
  guard(at(2.99, 0.89, DECK), at(E - 0.02, 0.89, DECK), WEATHERED, { width: 0.13, step: 0.2 });
  guard(at(2.99, FRONT + 0.02, DECK), at(2.99, 0.89, DECK), WEATHERED, { width: 0.13, step: 0.2 });
  // Projecting part, its door on the side of the balcony, on a concrete step.
  const bands = all(plaster(64.73), boarded), body = wall([E, OUT], [W, OUT], -1, small, bands, { ridge: 8.3 });
  const entry = wall([E, FRONT], [E, OUT], -1, small, bands);
  wall([W, FRONT], [W, OUT], 1, small, bands);
  const pad = foot(6.7, 0.2) + 0.09;
  polygonSurface([[5.3, FRONT], [E, FRONT], [E, OUT], [5.3, OUT]].map((p) => lane(...p)), getBuildingContext().batches.concrete ?? getBuildingContext().batches.plaster, color(0xa29d93), () => pad);
  for (const [a, b, o] of [[[5.3, OUT], [E, OUT], -1], [[5.3, FRONT], [5.3, OUT], -1]]) wall(a, b, o, () => pad + 0.05, all([99, "plaster", 0xa29d93]));
  setDoor(entry, 0.75, pad, 0.95, 2.08, color(0x3f342d));
  paneWindow(body, 9.25 - E, 63.03, 0.72, 0.96, { columns: 1, frame: 0x4d382d, pane: 0x4b5350 });
  paneWindow(body, 9.18 - E, 65.22, 0.76, 0.94, { columns: 1, frame: 0x8a5a3c, pane: 0x39444b });
  for (const y of [62.95, 63.22]) fixtureBox(main, "paint", u(7.17), y, 0.13, 0.3, 0.25, 0.26, 0xcfc3a4);
  // West end: balcony on a low storey of rubble, then the narrow part under the prolonged roof.
  const WING = 16.25, BACK = -4.7, FLOOR = 64, SOUTH = -6.6, END = 17.6, storey = () => FLOOR - 0.22;
  wall([FAR, BACK], [FAR, -1.15], 1, upper, all(boarded), { foot: FLOOR });
  const gallery = side([FAR, BACK], [FAR, -1.15], 1);
  setDoor(gallery, 1.7, FLOOR + 0.02, 0.9, 2.0, color(0x7a5038));
  wall([FAR, -1.15], [FAR, FRONT], 1, upper, all(plaster(64.05), boarded));
  wall([FAR, -1.15], [WING, -1.15], -1, storey, [[1.75, [plaster(99)]], [99, [[99, "masonry", STONE]]]]);
  wall([WING, BACK], [WING, -1.15], 1, storey, all([99, "masonry", STONE]));
  deck(at, [FAR, WING + 0.15], [BACK, -1], FLOOR, GREY);
  beam("timber", at(FAR, -0.97, FLOOR - 0.13), at(WING + 0.2, -0.97, FLOOR - 0.13), 0.05, 0x5f4137, false, 0.3);
  guard(at(FAR + 0.04, -1.05, FLOOR), at(WING + 0.1, -1.05, FLOOR), WEATHERED, { width: 0.13, step: 0.2 });
  guard(at(WING + 0.1, BACK, FLOOR), at(WING + 0.1, -1.05, FLOOR), WEATHERED, { width: 0.13, step: 0.2 });
  wall([FAR, BACK], [WING, BACK], -1, upper, all(boarded), { foot: FLOOR });
  wall([WING, BACK], [END, BACK], -1, upper, all([FLOOR - 0.2, "masonry", STONE], boarded));
  wall([END, SOUTH], [END, BACK], 1, upper, all([FLOOR - 0.2, "masonry", STONE], boarded));
  // Gable of the upper roof above the lower one.
  const over = (s) => lower(s) - 0.06, step = all([99, "timber", 0x8a5038]);
  wall([-0.07, SOUTH], [9.8, SOUTH], 1, upper, step, { foot: over, ridge: 8.1 });
  wall([9.8, SOUTH], [16.45, SOUTH], 1, upper, [[5.7, step[0][1]], [99, step[0][1]]], { foot: over });
  wall([16.45, SOUTH], [END, SOUTH], 1, upper, all([FLOOR - 0.2, "masonry", STONE], boarded));
}

/** Terrace on the road over the garage and an open bay, under the east eave (places: world/loftYard.js). */
function roadTerrace() {
  const { wall } = houseKit(lane), at = (u, v, y) => { const [x, z] = lane(u, v); return [x, y, z]; }, { batches } = getBuildingContext();
  const FLOOR = 61.35, NE = [CORNER, -0.85], SE = [-0.07, -6.6], N = [-1.85, -1.45], S = [-1.65, -6.55], POST = 0x9c8a74;
  const front = wall(NE, SE, 1, upper, [[4.75, [plaster(64.06), boarded]], [99, [[63.6, "masonry", STONE], boarded]]]);
  openGlazing(front, 2.12, FLOOR + 1.08, 1.68, 2.14, 0x8a4a2c, true);
  glazedShutters(front, 2.12, FLOOR + 1.08, 1.68, 2.1, 0x5a3c30);
  polygonSurface([NE, N, S, SE].map((p) => lane(...p)), batches.timber, color(0x8f7d69), () => FLOOR);
  const rail = (a, b) => {
    beam("timber", at(...a, FLOOR - 0.09), at(...b, FLOOR - 0.09), 0.13, 0x9a8a76, false, 0.2);
    guard(at(...a, FLOOR), at(...b, FLOOR), 0xc4a67e, { height: 1.08, width: 0.13, step: 0.2 });
  };
  rail(N, S);
  rail(NE, N);
  const eave = upper(N[0]) - 0.24, posts = [[[N[0] + 0.12, N[1] - 0.12], -1], [[S[0] + 0.12, S[1] + 0.2], 1]];
  for (const [p, turn] of posts) {
    beam("timber", at(...p, turn > 0 ? COURT - 0.05 : FLOOR), at(...p, eave), 0.17, POST);
    beam("timber", at(p[0], p[1] + turn * 0.05, eave - 0.95), at(p[0], p[1] + turn * 0.95, eave - 0.05), 0.12, POST);
  }
  beam("timber", at(N[0] + 0.12, N[1] + 0.2, eave + 0.02), at(S[0] + 0.12, S[1] - 0.12, eave + 0.02), 0.2, POST);
  for (let k = 1; k < 7; k++) { const t = k / 7, v = mix(N[1], S[1], t); beam("timber", at(mix(N[0], S[0], t) + 0.08, v, FLOOR - 0.1), at(0, v, FLOOR - 0.1), 0.09, 0x6b5a49, false, 0.16); }
  // Rain pipe of the east eave, before the corner post, down to the grate of the lane.
  const pipe = (v, y) => at(N[0] - 0.06, v, y);
  beam("paint", pipe(N[1] + 0.06, eave + 0.12), pipe(N[1] + 0.06, ground(...lane(N[0] - 0.06, N[1] + 0.06)) - 0.03), 0.045, 0xa2a9a9, true);
  for (const y of [FLOOR + 0.35, eave - 0.6]) beam("paint", pipe(N[1] + 0.06, y - 0.02), pipe(N[1] + 0.06, y + 0.02), 0.053, 0x868d8e, true);
  // Garage: concrete front set back under the joists, white door of ribbed sheet in its steel frame; an open bay beside it.
  const under = () => FLOOR - 0.03, concrete = all([99, "plaster", CONCRETE]), FACE = -0.3, SIDE = -2.9, END = -6.5, low = { foot: COURT - 0.15 };
  const garage = wall([FACE, SIDE], [FACE, END], 1, under, concrete, low);
  wall([0.1, SIDE], [FACE, SIDE], 1, under, concrete, low);
  wall([FACE, END], [-0.07, END], 1, under, concrete, low);
  wall([CORNER, -0.95], [N[0] + 0.3, N[1] - 0.06], 1, under, concrete, low);
  const wide = 2.5, high = 1.92, middle = 1.41, sill = COURT + 0.02;
  for (const s of [-1, 1]) fixtureBox(garage, "paint", middle + (s * (wide + 0.05)) / 2, sill + high / 2, 0.03, 0.05, high, 0.07, 0x9a9b96);
  fixtureBox(garage, "paint", middle, sill + high + 0.025, 0.03, wide + 0.1, 0.05, 0.07, 0x9a9b96);
  fixtureBox(garage, "paint", middle, sill + high / 2, 0.012, wide, high, 0.02, 0xcfcdc4);
  for (let k = 0; k < 28; k++) fixtureBox(garage, "paint", middle + ((k + 0.5) / 28 - 0.5) * wide, sill + high / 2, 0.026, wide / 28 - 0.022, high - 0.03, 0.012, 0xd9d7ce);
  fixtureBox(garage, "paint", middle, sill + 0.86, 0.04, 0.045, 0.1, 0.02, 0x2b2b2a);
  beam("paint", garage.at(middle, sill + 0.82, 0.075), garage.at(middle, sill + 0.9, 0.075), 0.014, 0x232323, true);
  laneWall();
}

/** Low wall of old limed rubble that holds the lane beside the court, its cast top, and the rough pier on which the terrace rests. */
function laneWall() {
  const { batches } = getBuildingContext(), [near, , far] = LOFT_WALL.line, [inner, outer] = LOFT_WALL.court;
  const ring = [[near[0], near[1]], [far[0], far[1]], outer, inner], tops = [LOFT_WALL.top[0], LOFT_WALL.top[1], LOFT_WALL.top[1] - 0.01, LOFT_WALL.top[0] - 0.05];
  for (const [i, material, shade] of [[0, "limed", 0xe6dfd0], [1, "aged", 0xb9ae9a], [2, "aged", 0xa9a08f]]) {
    const [a, b] = [ring[i], ring[(i + 1) % 4]], e = segment(a, b, -1), n = i === 1 ? 1 : 4, y = (p) => ground(...p) - 0.25;
    for (let k = 0; k < n; k++) {
      const [s, t] = [k / n, (k + 1) / n], p = [mix(a[0], b[0], s), mix(a[1], b[1], s)], q = [mix(a[0], b[0], t), mix(a[1], b[1], t)], j = (i + 1) % 4;
      facadePanel(e, material, e.len * s, e.len * t, y(p), y(q), mix(tops[i], tops[j], s), mix(tops[i], tops[j], t), color(shade));
    }
  }
  // Top cast with a trowel, a finger wider than the stones on the lane.
  const [dx, dz] = [near[0] - inner[0], near[1] - inner[1]], l = Math.hypot(dx, dz), crest = ring.map(([x, z], k) => [x + (k < 2 ? (0.02 * dx) / l : 0), tops[k], z]);
  const lid = color(0xcbbfa6), uv = crest.map(([x, , z]) => [x, z]);
  topTri(batches.aged, crest[0], crest[1], crest[2], lid, [uv[0], uv[1], uv[2]]); topTri(batches.aged, crest[0], crest[2], crest[3], lid, [uv[0], uv[2], uv[3]]);
  const pier = lane(-1.78, -1.62), foot = ground(...pier) - 0.4;
  box("roughcast", pier[0], (foot + 61.16) / 2, pier[1], 0.46, 61.16 - foot, 0.4, Math.atan2(0.421, -0.907), 0xd6cdbb);
}

/** Entry between the two houses: dark boards and panes under the lower roof, flagstones up to it. */
function glazedEntry() {
  const { wall } = houseKit(lane), A = [-0.75, -9.6], B = [-0.38, -6.85];
  const foot = flagLevel(-90.6) + 0.17, e = wall(A, B, -1, lower, all([99, "timber", DARK]));
  wall(B, [-0.07, -6.6], -1, lower, all([99, "timber", DARK]));
  const frame = { frame: 0x57402f, pane: 0x4a4f4e };
  for (const [c, w] of [[0.56, 0.72], [2.28, 0.62]]) {
    paneWindow(e, c, 61.37, w, 1.08, { columns: 1, ...frame });
    paneWindow(e, c, 62.45, w, 0.72, { columns: 1, ...frame });
  }
  setDoor(e, 1.44, foot, 0.8, 61.95 - foot, color(0x5a3f30));
  paneWindow(e, 1.44, 61.4, 0.52, 0.8, { columns: 2, ...frame });
  paneWindow(e, 1.44, 62.45, 0.76, 0.72, { columns: 1, ...frame });
  fixtureBox(e, "timber", 1.05, 62.05, 0.2, 1.7, 0.05, 0.36, 0x8a7a68);
  for (const s of [0.35, 1.75]) beam("timber", e.at(s, 61.75, 0.03), e.at(s, 62.02, 0.32), 0.05, 0x6d5a4a);
  // Dark slate flags in broad joints, on a bed of stones that shows towards the court.
  castSlab((u, v, y) => [u, y, v], LOFT_FLAGS, flagLevel, COURT - 0.15, 0x77716a, 2, false);
  crazyPaving(LOFT_FLAGS, flagLevel, { size: 0.5, joint: 0.05, tones: [0x67635e, 0x595650, 0x706b64, 0x53504c, 0x635d57], mortar: 0xa39a8a, material: "aged", seed: 157 });
  for (const v of [-9.0, -7.35]) fixtureBox(e, "aged", v < -8 ? 0.62 : 2.1, foot - 0.09, 0.16, 1.25, 0.2, 0.36, 0x8d877c);
}

/** Garden front: loggia between two rendered piers under the gable, covered corner on the west, long timber terrace in front. */
function gardenFront() {
  const { wall } = houseKit(garden), at = (u, v, y) => { const [x, z] = garden(u, v); return [x, y, z]; };
  const roof = (u, v) => lower(across(...garden(u, v))), { batches } = getBuildingContext(), RIDGE = 7.12;
  const FLOOR = 60.3, LOFT = 63.2, HEAD = 65.1;
  const FRONT = -0.9, PORCH = 2.6, EAST = 11.9, BACK = -3.4, [P0, P1] = [3.9, 10.2], WEST = -0.15, OUT = 1.65;
  const lime = (level) => [level, "plaster", RENDER], levels = [lime(FLOOR), lime(LOFT)];
  // The loft stays open between the piers.
  const front = wall([PORCH, FRONT], [EAST, FRONT], -1, roof, [[P0 - PORCH, [...levels, lime(99)]], [P1 - PORCH, [...levels, [HEAD, null], [99, "timber", 0x7c4a38]]], [99, [...levels, lime(99)]]], { ridge: RIDGE });
  const u = (s) => s - PORCH;
  for (const s of [5.7, 8.5]) openGlazing(front, u(s), FLOOR + 1.08, 1.7, 2.08, 0x8a5236, true);
  wall([PORCH, BACK], [PORCH, FRONT], -1, roof, [[99, [...levels, lime(99)]]]);
  wall([EAST, FRONT], [EAST, -2.44], -1, roof, [[99, [...levels, lime(99)]]]);
  wall([EAST, -2.44], [12.75, -2.44], -1, roof, [[99, [lime(FLOOR), [99, "timber", BOARDS]]]]);
  wall([-0.31, -7.38], [WEST, BACK], -1, roof, [[99, [lime(FLOOR), [99, "timber", BOARDS]]]]);
  const porch = wall([WEST, BACK], [PORCH, BACK], -1, roof, [[99, [lime(FLOOR), [99, "timber", BOARDS]]]]);
  setDoor(porch, 1.5, FLOOR + 0.02, 0.95, 2.02, color(0x7a4a34));
  // Loggia: floor, inner sides of the piers, boards at the back with a door and two windows, guard between posts.
  const loft = -2.7, inside = (a, b, o) => wall(a, b, o, roof, [[99, [[99, "plaster", RENDER]]]], { foot: LOFT });
  polygonSurface([[P0, FRONT], [P1, FRONT], [P1, loft], [P0, loft]].map((p) => garden(...p)), batches.timber, color(0x86705c), () => LOFT);
  inside([P0, loft], [P0, FRONT], 1);
  inside([P1, loft], [P1, FRONT], -1);
  const rear = wall([P0, loft], [P1, loft], -1, roof, [[99, [[99, "timber", 0x7c4a38]]]], { foot: LOFT, ridge: RIDGE });
  setDoor(rear, 3.1, LOFT + 0.02, 0.85, 1.95, color(0x5c3c2e));
  for (const s of [1.5, 4.7]) paneWindow(rear, s, LOFT + 1.35, 0.95, 1.05, { columns: 2, frame: 0x6b4433, pane: 0x39444b });
  for (const s of [P0 + 1.05, (P0 + P1) / 2, P1 - 0.95]) beam("timber", at(s, FRONT - 0.09, LOFT), at(s, FRONT - 0.09, HEAD), 0.15, 0xa8a094);
  beam("timber", at(P0, FRONT - 0.09, HEAD + 0.06), at(P1, FRONT - 0.09, HEAD + 0.06), 0.16, 0xa8a094, false, 0.18);
  guard(at(P0, FRONT - 0.09, LOFT), at(P1, FRONT - 0.09, LOFT), 0x7d4d3a, { height: 0.98 });
  // Terrace on posts, under the eave in the west corner.
  deck(at, [WEST, 10.9], [FRONT, OUT], FLOOR, GREY);
  deck(at, [WEST, PORCH], [BACK, FRONT], FLOOR, GREY);
  const shade = 0xa39a8d, rail = (a, b) => guard(at(...a, FLOOR), at(...b, FLOOR), shade);
  rail([WEST, OUT - 0.06], [10.9, OUT - 0.06]);
  rail([10.86, OUT - 0.06], [10.86, FRONT + 0.03]);
  rail([WEST + 0.04, BACK + 0.03], [WEST + 0.04, OUT - 0.06]);
  for (const s of [WEST + 0.1, 3.5, 7.1, 10.8]) { const [x, z] = garden(s, OUT - 0.1); beam("timber", at(s, OUT - 0.1, ground(x, z) - 0.2), at(s, OUT - 0.1, FLOOR - 0.2), 0.17, 0x7a6554); }
  beam("timber", at(WEST + 0.12, FRONT + 0.7, FLOOR), at(WEST + 0.12, FRONT + 0.7, roof(WEST + 0.12, FRONT + 0.7) - 0.1), 0.17, 0x7a6554);
}
