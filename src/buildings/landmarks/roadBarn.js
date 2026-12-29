// Barn 38 below the bend of the D89B, from the panoramas taBQjS, 49FxC9, hFeHvl, btpzFr and mMI_6t (October 2024): a
// boarded storey carried out over the lane by posts and braces, over a ground storey of rubble set back under it.
import { color, mix, noise, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { ball, beam, box, facadePanel, fixtureBox, polygonSurface, segment } from "../primitives.js";
import { boulder } from "../stonework.js";
import { boardWall } from "../facades/helpers.js";
import { pierceWall } from "../openings.js";
import { weatheredBoards } from "../weatheredBoards.js";

/** Underside of the boarded storey. */
const FLOOR = 52.3;
const GREY = color(0xb3ad9f).multiplyScalar(1.15), RED = color(0x8a4c34).multiplyScalar(1.85), OAK = color(0xbba486).multiplyScalar(1.9), RUSSET = color(0xa67a52).multiplyScalar(1.8), RUBBLE = 0xd6cdb9, OLD_DOOR = color(0x6b4c38).multiplyScalar(1.4);
/** Corners of the boarded storey, and lines of the ground storey under it (hFeHvl, btpzFr, mMI_6t and o9W1sf solved together with the LiDAR eave). */
const NORTH_WEST = [-74.1, 51.75], NORTH_EAST = [-61.1, 50.4], SOUTH_EAST = [-60.55, 55.6];
const CORE_EAST = -63, STONE_END = [-61.1, 53.7], STONE_JOIN = [-60.9, 55.64], BAY = 53.95;
const CORE_NORTH = [[CORE_EAST, 52.2], [-73.97, 52.7]];
/** Boards of the platform before the doors of the corner. */
const DECK = 49.68;

/** Walls drawn by builder.js, edge by edge (see wallRenders.js): the storey floats, the rest is drawn below. */
export function roadBarnWalls(e, i) {
  const open = (shade) => [[FLOOR, null], [99, "timber", shade]];
  if (i === 0) return [{ to: 1.42, bands: [[FLOOR, "stone", RUBBLE], [99, "timber", GREY]] }, { to: e.len, bands: open(GREY) }];
  // Behind the boards of the gable, nailed one by one in gable().
  if (i < 3) return [{ to: e.len, bands: [[FLOOR, null], [99, "plaster", 0x3a342d]] }];
  if (i < 5) return [{ to: e.len, bands: open(RED) }];
  if (i === 5) return [
    { to: 1.35, bands: [[FLOOR, null], [99, "block", 0xe0dcd0]] },
    { to: e.len, bands: [[FLOOR, null], [99, "stone", RUBBLE]] },
  ];
  if (i < 8) return [{ to: e.len, bands: [[FLOOR, "stone", RUBBLE], [99, "timber", GREY]] }];
  return [{ to: e.len, bands: [[FLOOR, "stone", RUBBLE], [99, "timber", GREY]] }];
}

const footOf = (e, u, d = 0.1) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
/** Edge from a to b whose outside looks towards (x, z). */
function edge(a, b, x, z) {
  const e = segment(a, b, 1);
  return e.normal[0] * x + e.normal[1] * z > 0 ? e : segment(a, b, -1);
}
function masonry(e, u0, u1, low = null, high = FLOOR) {
  if (u1 - u0 < 0.02) return;
  facadePanel(e, "stone", u0, u1, low ?? footOf(e, u0) - 0.3, low ?? footOf(e, u1) - 0.3, high, high, color(RUBBLE));
}
/** Door of wide old planks filling an opening, with its two rails; `lean` adds the pole that holds it shut. */
function plankDoor(e, u0, u1, low, high, shade, back = -0.12, lean = false) {
  boardWall(e, u0, u1, () => low, () => high, shade, { width: 0.27, depth: back, seed: Math.round(u0 * 7), spread: 0.35 });
  for (const f of [0.22, 0.8]) fixtureBox(e, "timber", (u0 + u1) / 2, mix(low, high, f), back + 0.05, u1 - u0 - 0.08, 0.1, 0.035, color(shade).multiplyScalar(0.8));
  for (const u of [u0, u1]) fixtureBox(e, "timber", u, (low + high) / 2, back + 0.05, 0.12, high - low, 0.16, OAK);
  fixtureBox(e, "timber", (u0 + u1) / 2, high + 0.08, back + 0.05, u1 - u0 + 0.12, 0.17, 0.18, OAK);
  if (lean) beam("timber", e.at(mix(u0, u1, 0.8), low, 0.5), e.at(mix(u0, u1, 0.25), mix(low, high, 0.72), back + 0.09), 0.055, OAK, true);
}

/** Floor of the storey seen from below: whitish planks, logs along the lane, joists, posts and braces. */
function carpentry() {
  const { batches } = getBuildingContext(), planks = color(0xd0bd9c).multiplyScalar(2.7);
  const [n, w, s] = [NORTH_EAST, NORTH_WEST, SOUTH_EAST], along = (x) => mix(n[1], w[1], (x - n[0]) / (w[0] - n[0])), core = (x) => mix(CORE_NORTH[0][1], CORE_NORTH[1][1], (x - CORE_EAST) / (CORE_NORTH[1][0] - CORE_EAST));
  const lane = (z) => mix(n[0], s[0], (z - n[1]) / (s[1] - n[1]));
  const under = (points) => polygonSurface(points, batches.timber, planks, () => FLOOR, true);
  under([n, w, CORE_NORTH[1], CORE_NORTH[0]]);
  under([n, CORE_NORTH[0], [CORE_EAST, BAY], STONE_END, [lane(STONE_END[1]), STONE_END[1]]]);
  under([[lane(STONE_END[1]), STONE_END[1]], STONE_END, STONE_JOIN, s]);
  // Logs along the lane: the long one under the boards, a shorter one below it, two more under the floor.
  const north = edge(n, w, 0, -1);
  beam("timber", [lane(50.15) + 0.02, FLOOR - 0.14, 50.15], [lane(55.75) + 0.02, FLOOR - 0.1, 55.75], 0.13, RUSSET, true);
  beam("timber", [lane(51.75) - 0.1, FLOOR - 0.4, 51.75], [lane(53.9) - 0.1, FLOOR - 0.36, 53.9], 0.085, RUSSET, true);
  beam("timber", [-61.95, FLOOR - 0.1, 50.6], [-61.75, FLOOR - 0.1, 53.8], 0.1, OAK, true);
  beam("timber", [-62.75, FLOOR - 0.1, along(-62.75) + 0.15], [-62.6, FLOOR - 0.1, BAY], 0.1, RUSSET, true);
  // Two square joists come out over the lower log.
  for (const z of [51.62, 52.5]) beam("timber", [CORE_EAST, FLOOR - 0.25, z + 0.1], [lane(z) + 0.24, FLOOR - 0.27, z], 0.14, OAK);
  beam("timber", north.at(0.1, FLOOR - 0.12, -0.12), north.at(north.len, FLOOR - 0.12, -0.12), 0.22, OAK);
  for (let k = 0; k < 9; k++) {
    const p = north.at(3.1 + k * 1.18, FLOOR - 0.08, -0.1);
    beam("timber", p, [p[0], FLOOR - 0.08, core(p[0])], 0.14, color([0xaf9d84, 0x9c8566, 0xc2a883][k % 3]).multiplyScalar(1.5));
  }
  // Braces from the piers of the wall to the edge beam, clear of the two doors.
  for (const x of [-63.35, -66.2, -69.95, -71.9]) beam("timber", [x, FLOOR - 0.95, core(x) - 0.03], [x, FLOOR - 0.16, along(x) + 0.12], 0.12, OAK);
  // Pale verge plank along the foot of the boards at the corner.
  beam("timber", [lane(50.5) + 0.06, FLOOR + 0.1, 50.5], [lane(52) + 0.08, FLOOR + 0.13, 52], 0.035, OAK, false, 0.2);
  // Tall pole up to the purlin, prop from the corner of the stone wall, post beside the pier.
  const pole = [-60.86, 52.1], base = ground(...pole);
  beam("timber", [pole[0], base - 0.15, pole[1]], [lane(52.25) + 0.14, 54.2, 52.25], 0.1, color(0xb0937a).multiplyScalar(1.85), true);
  beam("timber", [-60.98, DECK - 0.2, 53.55], [lane(52.7) - 0.04, FLOOR - 0.3, 52.7], 0.08, OAK, true);
  beam("timber", [-62.72, DECK - 0.5, 52], [-62.75, FLOOR - 0.18, 52.05], 0.085, OAK, true);
  beam("timber", [-62.92, FLOOR - 0.95, 52.25], [-62.1, FLOOR - 0.2, 51.6], 0.07, OAK);
  // Purlin outside the boards on two stubs, gutter under the tiles and its pipe.
  const top = (z) => 54.28 + (z - 50.4) * 0.018;
  beam("timber", [lane(50.05) + 0.14, top(50.05), 50.05], [lane(56.8) + 0.14, top(56.8), 56.8], 0.17, RUSSET);
  for (const z of [52.25, 55]) beam("timber", [lane(z) - 0.1, top(z) - 0.2, z], [lane(z) + 0.52, top(z) - 0.17, z], 0.17, RUSSET);
  const eave = (z) => [mix(-60.35, -59.35, (z - 49.92) / 9.28) + 0.03, 54.52 + (z - 49.92) * 0.017, z];
  beam("paint", eave(49.95), eave(58.5), 0.07, 0x6f7676, true);
  beam("paint", eave(58.3), [-60.5, 53.75, 58.45], 0.045, 0x6f7676, true);
  beam("paint", [-60.5, 53.75, 58.45], [-60.5, ground(-60.4, 58.45), 58.45], 0.045, 0x6f7676, true);
}

/** The bay at the corner: platform on a stone foot, big doors on two sides, rubble pier. */
function cornerBay() {
  const back = edge([CORE_EAST, CORE_NORTH[0][1]], [CORE_EAST, BAY], 1, 0), side = edge([STONE_END[0], STONE_END[1] + 0.05], [CORE_EAST, BAY], 0, -1);
  const pier = 0.75, sideAt = (u) => (Math.hypot(side.at(0, 0)[0] - STONE_END[0], 0) < 0.2 ? u : side.len - u);
  masonry(back, 0, pier);
  plankDoor(back, pier + 0.05, back.len - 0.06, DECK, 51.8, OLD_DOOR, -0.1, true);
  facadePanel(back, "timber", pier, back.len, 51.95, 51.95, FLOOR, FLOOR, color(0x7a614a).multiplyScalar(1.4), -0.05, true);
  // End of the stone wall, then the door behind it.
  const [a, b] = [sideAt(0), sideAt(0.5)].sort((p, q) => p - q), [c, d] = [sideAt(0.55), sideAt(side.len - 0.05)].sort((p, q) => p - q);
  masonry(side, a, b);
  plankDoor(side, c, d, DECK, 51.55, color(0x9a7a5a).multiplyScalar(1.45), -0.06);
  facadePanel(side, "timber", Math.min(c, d) - 0.05, Math.max(c, d) + 0.05, 51.7, 51.7, FLOOR, FLOOR, color(0x9a805e).multiplyScalar(1.45), -0.02, true);
  const corner = [-61.12, 52.3], front = edge(corner, STONE_END, 1, 0), north = edge(corner, [CORE_EAST, 52.25], 0, -1);
  for (const e of [front, north]) facadePanel(e, "stone", 0, e.len, footOf(e, 0) - 0.25, footOf(e, e.len) - 0.25, DECK - 0.05, DECK - 0.05, color(RUBBLE));
  for (let k = 0; k < 7; k++) box("timber", -62.05 + 0.03 * noise(k * 3), DECK - 0.025, 52.36 + k * 0.222, 1.9 + 0.08 * noise(k * 5), 0.05, 0.212, 0.03, color(0xb5ac9c).multiplyScalar(1.3 + 0.35 * noise(k * 7)));
}

/** Rubble ground storey towards the road: pier, plank door, garage in its steel frame. */
function northStorey() {
  const e = edge(...CORE_NORTH, 0, -1), door = [0.62, 2.55], garage = [3.05, 5.45], base = footOf(e, 4.2, 0.4) + 0.02, head = base + 2.12;
  masonry(e, 0, door[0]);
  masonry(e, door[1], garage[0]);
  masonry(e, garage[1], e.len);
  masonry(e, garage[0], garage[1], head);
  const sill = footOf(e, 1.6, 0.3) + 0.03;
  masonry(e, door[0], door[1], sill + 2.25);
  plankDoor(e, door[0] + 0.05, door[1] - 0.05, sill, sill + 2.1, 0x74503c, -0.14);
  const [a, b] = garage, middle = (a + b) / 2;
  fixtureBox(e, "zinc", middle, (base + head) / 2, -0.12, b - a, head - base, 0.05, 0x3c4446);
  for (let k = 1; k < 12; k++) fixtureBox(e, "zinc", mix(a, b, k / 12), (base + head) / 2, -0.09, 0.03, head - base - 0.1, 0.02, 0x4a5355);
  for (const u of [a + 0.05, b - 0.05]) fixtureBox(e, "paint", u, (base + head) / 2, -0.02, 0.13, head - base, 0.18, 0x9b9a92);
  fixtureBox(e, "paint", middle, head - 0.05, -0.02, b - a, 0.13, 0.18, 0x9b9a92);
  // Flat stones piled beside the platform.
  const random = seedRandom(3811);
  for (let k = 0; k < 9; k++) {
    const [x, , z] = e.at(0.2 + random() * 0.9, 0, 0.35 + random() * 0.35);
    boulder(x, ground(x, z) + 0.06 + 0.05 * (k % 4), z, 0.62 + random() * 0.3, 0.09, 0.42, random() * 3, 0x9c978d);
  }
}

/** Rubble wall on the lane: low door, shuttered window in its cement surround, hay stuffed in the niche. */
function laneWall(edges) {
  const e = edge(STONE_END, STONE_JOIN, 1, 0), spot = (z) => Math.abs(z - e.at(0, 0)[2]) / Math.abs(e.along[1]), low = footOf(e, spot(54.55), 0.2) + 0.04;
  const white = color(0xe9e4d8), wood = color(0x5c4032).multiplyScalar(1.5);
  /** Opening set deep in the wall between limed reveals, its leaves at the back. */
  const recess = (f, u, y0, y1, w, leaves, shade, slats, limed) => {
    pierceWall(f, limed ? "limed" : "stone", { from: 0, to: f.len, low: (s) => footOf(f, s) - 0.3, high: FLOOR, shade: color(limed ? 0xc9c2b2 : RUBBLE), openings: [{ u0: u - w / 2, u1: u + w / 2, y0, y1, depth: 0.32, reveal: white }] });
    for (let k = 0; k < leaves; k++) {
      const wide = w / leaves, m = u - w / 2 + wide * (k + 0.5);
      fixtureBox(f, "timber", m, (y0 + y1) / 2, -0.29, wide - 0.012, y1 - y0, 0.035, shade);
      if (slats) for (let j = 0; j < 4; j++) fixtureBox(f, "timber", m, y1 - 0.17 - j * 0.09, -0.262, wide - 0.16, 0.05, 0.02, color(shade).multiplyScalar(0.72));
    }
  };
  recess(e, spot(54.55), low, 49.45, 0.8, 2, color(0xa07850).multiplyScalar(1.4), false);
  fixtureBox(e, "plaster", spot(54.55), 49.53, 0.012, 1.1, 0.15, 0.05, 0xb5afa2);
  const lane = edges[5], u = Math.abs(57.2 - lane.at(0, 0)[2]) / Math.abs(lane.along[1]);
  const [w, y, h] = [0.95, 49.75, 1.6];
  for (const s of [-1, 1]) fixtureBox(lane, "plaster", u + s * (w / 2 + 0.09), y, 0.012, 0.18, h + 0.36, 0.05, 0xb9b4aa);
  for (const s of [-1, 1]) fixtureBox(lane, "plaster", u, y + s * (h / 2 + 0.09), 0.012, w, 0.18, 0.05, 0xb9b4aa);
  recess(lane, u, y - h / 2, y + h / 2, w, 2, wood, true, true);
  // Niche under the floor, straw spilling out of it.
  const random = seedRandom(77), hay = spot(55.1), at = (s, v, d) => e.at(hay + s, 51.88 + v, d);
  for (let k = 0; k < 12; k++) { const a = (k / 11) * Math.PI, p = at(Math.cos(a) * 0.58, Math.sin(a) * 0.32 + 0.04, 0.02); beam("stone", p, at(Math.cos(a) * 0.58, Math.sin(a) * 0.32 + 0.04, 0.05), 0.12, 0xb3a893); }
  const [bx, , bz] = at(0, 0, 0.02);
  ball("timber", bx, 51.84, bz, 0.5, 0.36, 0.24, e.yaw, color(0xa48c58).multiplyScalar(1.9));
  for (let k = 0; k < 260; k++) {
    const s = (random() - 0.5) * 0.98, v = 0.28 - random() * 0.55, bulge = 0.22 * Math.sqrt(Math.max(0, 1 - (s / 0.53) ** 2)) + 0.02, turn = (random() - 0.5) * 2.4, l = 0.12 + random() * 0.16;
    beam("timber", at(s, v, bulge), at(s + Math.sin(turn) * l, v - Math.abs(Math.cos(turn)) * l, bulge + (random() - 0.4) * 0.07), 0.012, color([0xc4ab74, 0xd6bd86, 0xa08a5c, 0xb3965e][k % 4]).multiplyScalar(1.7));
  }
}

/** Loft door of the gable towards the road, its slanting batten and the second tier of boards beside it. */
function gable() {
  const e = edge(NORTH_EAST, NORTH_WEST, 0, -1), u0 = 3.5, u1 = 5.15, low = FLOOR - 0.03, high = 55.35;
  const roof = (u) => 57.32 - 0.418 * Math.abs(e.at(u, 0)[0] + 67.25), grey = (k) => color(0xb3a89c).multiplyScalar(k), D = 0.09;
  // Narrow boards, silver at the foot, blackened under the roof and on the uphill half; the upper tier laps over them.
  const tier = (a, b, foot, top, tones, depth, seed) => { if (b - a > 0.1) weatheredBoards(e, a, b, () => foot, top, tones, { width: 0.135, depth, seed }); };
  const dark = [grey(1.5), color(0x8f8a78).multiplyScalar(1.3)], pale = [grey(2.1), grey(1.75)];
  const low2 = (a, b, tones, seed) => tier(a, b, FLOOR - 0.06, (u) => Math.min(roof(u), high), tones, D, seed);
  low2(0.02, u0, pale, 1);
  low2(u1, e.len - 0.02, dark, 40);
  tier(0.02, e.len - 0.02, high + 0.02, roof, [grey(1.35), color(0x8a8474).multiplyScalar(1.15)], D + 0.025, 80);
  boardWall(e, u0, u1, () => low, () => high - 0.12, grey(2), { width: 0.26, depth: D - 0.01, seed: 5, spread: 0.25, back: null });
  for (const u of [u0, u1]) fixtureBox(e, "timber", u, (low + high) / 2, D + 0.02, 0.09, high - low, 0.06, grey(1.8));
  fixtureBox(e, "timber", (u0 + u1) / 2, high - 0.05, D + 0.02, u1 - u0 + 0.2, 0.12, 0.08, grey(1.1));
  beam("timber", e.at(u0 - 0.06, 55.1, D + 0.05), e.at(u0 - 1.7, 53.4, D + 0.05), 0.03, grey(2), false, 0.1);
}

export function addRoadBarn({ edges }) {
  carpentry();
  cornerBay();
  northStorey();
  laneWall(edges);
  gable();
}
