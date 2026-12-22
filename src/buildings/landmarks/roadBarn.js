// Barn 38 below the bend of the D89B, from the panoramas taBQjS, 49FxC9, hFeHvl, btpzFr and mMI_6t (October 2024): a
// boarded storey carried out over the lane by posts and braces, over a ground storey of rubble set back under it.
import { color, mix, noise, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { ball, beam, box, facadePanel, fixtureBox, polygonSurface, segment } from "../primitives.js";
import { boulder } from "../stonework.js";
import { boardWall, closedShutters } from "../facades/helpers.js";

/** Underside of the boarded storey. */
const FLOOR = 52.2;
const GREY = 0xb3ad9f, RED = 0x7a4a38, OAK = 0xaf9d84, RUBBLE = 0xa8a39a, OLD_DOOR = 0x6b4c38;
/** Corners of the boarded storey, and lines of the ground storey under it. */
const NORTH_WEST = [-74.1, 51.75], NORTH_EAST = [-61.95, 50.41], SOUTH_EAST = [-61.75, 55.3];
const CORE_EAST = -64.2, STONE_END = [-62.45, 53.2], STONE_JOIN = [-62.2, 55.35];
const CORE_NORTH = [[CORE_EAST, 51.62], [-73.97, 52.7]];

/** Walls drawn by builder.js, edge by edge (see wallRenders.js): the storey floats, the rest is drawn below. */
export function roadBarnWalls(e, i) {
  const open = (shade) => [[FLOOR, null], [99, "timber", shade]];
  if (i === 0) return [{ to: 1.42, bands: [[FLOOR, "stone", RUBBLE], [99, "timber", GREY]] }, { to: e.len, bands: open(GREY) }];
  if (i < 3) return [{ to: e.len, bands: open(GREY) }];
  if (i < 5) return [{ to: e.len, bands: open(RED) }];
  if (i === 5) return [
    { to: 0.75, bands: [[FLOOR, "stone", RUBBLE], [99, "block", 0xb5b1a8]] },
    { to: e.len, bands: [[FLOOR, "stone", RUBBLE], [99, "stone", RUBBLE]] },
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

/** Floor of the storey seen from below: planks, joists, edge beams, posts and braces. */
function carpentry() {
  const { batches } = getBuildingContext(), planks = color(0xc0a684);
  const [w, n, s] = [NORTH_WEST, NORTH_EAST, SOUTH_EAST], along = (x) => mix(n[1], w[1], (x - n[0]) / (w[0] - n[0]));
  const under = (points, y) => polygonSurface(points, batches.timber, planks, () => y, true);
  under([n, w, [-73.97, 52.7], [CORE_EAST, 51.62]], FLOOR);
  under([n, [CORE_EAST, 51.62], [CORE_EAST, 53.45], STONE_END, [-61.84, 53.15]], FLOOR);
  under([[-61.84, 53.15], STONE_END, STONE_JOIN, s], FLOOR);
  const north = edge(n, w, 0, -1), east = edge(n, s, 1, 0);
  beam("timber", north.at(0, FLOOR - 0.12, -0.12), north.at(north.len, FLOOR - 0.12, -0.12), 0.22, OAK);
  beam("timber", east.at(0.1, FLOOR - 0.12, -0.12), east.at(east.len - 0.1, FLOOR - 0.12, -0.12), 0.22, 0xa58463);
  beam("timber", [-63.2, FLOOR - 0.12, along(-63.2) + 0.1], [-63.2, FLOOR - 0.12, 53.4], 0.2, OAK);
  for (let k = 0; k < 9; k++) {
    const u = 2.3 + k * 1.18, p = north.at(u, FLOOR - 0.08, -0.1), core = 51.62 + ((p[0] - CORE_EAST) / (-73.97 - CORE_EAST)) * 1.08;
    beam("timber", p, [p[0], FLOOR - 0.08, core], 0.14, [OAK, 0x9c8566, 0xc2a883][k % 3]);
  }
  // Braces from the piers of the wall to the edge beam, clear of the two doors.
  for (const x of [-64.5, -67, -69.95, -71.9]) {
    const core = 51.62 + ((x - CORE_EAST) / (-73.97 - CORE_EAST)) * 1.08;
    beam("timber", [x, FLOOR - 0.95, core - 0.03], [x, FLOOR - 0.16, along(x) + 0.12], 0.12, 0xb9a283);
  }
  for (const z of [51.7, 52.5]) beam("timber", [CORE_EAST + 0.03, FLOOR - 0.07, z], [-61.98, FLOOR - 0.07, z], 0.14, 0x9c8566);
  const post = (x, z, size, shade, top = FLOOR - 0.22) => { const g = ground(x, z); box("timber", x, (g - 0.15 + top) / 2, z, size, top - g + 0.15, size, 0.12, shade); return g; };
  const corner = post(-62.12, 51.05, 0.23, 0xc6b9a4);
  post(-64.05, 51.35, 0.18, 0xc9ad85);
  // Long brace from the foot of the stone wall to the head of the corner post.
  beam("timber", [-62.32, corner + 0.12, 53.05], [-62.14, FLOOR - 0.35, 51.45], 0.16, 0xc79f74);
  beam("timber", [-62.2, FLOOR - 1.15, 51.05], [-63.1, FLOOR - 0.2, 50.75], 0.13, OAK);
}

/** The bay at the corner: plank floor, big doors on two sides, rubble pier. */
function cornerBay() {
  const deck = ground(-62.5, 52.4) + 0.32, back = edge([CORE_EAST, 51.62], [CORE_EAST, 53.45], 1, 0), side = edge([-62.42, 53.3], [CORE_EAST, 53.45], 0, -1);
  const pier = 0.72;
  masonry(back, 0, pier);
  plankDoor(back, pier + 0.05, back.len - 0.06, deck, 51.45, OLD_DOOR, -0.1, true);
  facadePanel(back, "timber", pier, back.len, 51.6, 51.6, FLOOR, FLOOR, color(0x7a614a), -0.05, true);
  plankDoor(side, 0.1, side.len - 0.1, deck, 51.2, 0x84684e, -0.06);
  facadePanel(side, "timber", 0, side.len, 51.36, 51.36, FLOOR, FLOOR, color(0x8a7258), -0.02, true);
  // Platform: loose planks on a low stone foot.
  const front = edge([-62.52, 51.7], [-62.4, 53.2], 1, 0), north = edge([-62.52, 51.7], [CORE_EAST, 51.75], 0, -1);
  for (const e of [front, north]) facadePanel(e, "stone", 0, e.len, footOf(e, 0) - 0.25, footOf(e, e.len) - 0.25, deck - 0.05, deck - 0.05, color(RUBBLE));
  for (let k = 0; k < 7; k++) box("timber", -63.33 + 0.03 * noise(k * 3), deck - 0.025, 51.83 + k * 0.232, 1.76 + 0.08 * noise(k * 5), 0.05, 0.222, 0.05, color(0xa3998a).multiplyScalar(0.85 + 0.25 * noise(k * 7)));
}

/** Rubble ground storey towards the road: pier, plank door, garage in its steel frame, beehives on a shelf. */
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
  // Three hives on a plank.
  const shelf = footOf(e, 7.4, 0.3) + 0.75;
  fixtureBox(e, "timber", 7.4, shelf, 0.3, 2.9, 0.05, 0.42, 0x8e7b62);
  for (const u of [6.15, 7.4, 8.65]) fixtureBox(e, "timber", u, shelf - 0.45, 0.3, 0.1, 0.9, 0.34, 0x7c6a55);
  for (const [k, u] of [6.35, 7.15, 8.3].entries()) {
    const [x, , z] = e.at(u, 0, 0.3), h = 0.4 + 0.08 * (k % 2);
    box("timber", x, shelf + 0.025 + h / 2, z, 0.42, h, 0.4, e.yaw, 0xc7ab7c);
    box("zinc", x, shelf + 0.05 + h, z, 0.48, 0.045, 0.46, e.yaw, 0xa9adaa);
  }
  // Flat stones piled beside the platform.
  const random = seedRandom(3811);
  for (let k = 0; k < 9; k++) {
    const [x, , z] = e.at(0.2 + random() * 0.9, 0, 0.35 + random() * 0.35);
    boulder(x, ground(x, z) + 0.06 + 0.05 * (k % 4), z, 0.62 + random() * 0.3, 0.09, 0.42, random() * 3, 0x9c978d);
  }
}

/** Rubble wall on the lane: low door, shuttered window in its cement surround, hay stuffed in the niche. */
function laneWall(edges) {
  const e = edge(STONE_END, STONE_JOIN, 1, 0), low = footOf(e, 1.15, 0.2) + 0.04;
  masonry(e, 0, e.len);
  closedShutters(e, 1.2, low + 0.85, 0.78, 1.7, 0x6d5442, { leaves: 1, lintel: 0x7d6a55 });
  const lane = edges[5], u = 2.55;
  const [w, y, h] = [1.02, 49.35, 1.55];
  for (const s of [-1, 1]) fixtureBox(lane, "plaster", u + s * (w / 2 + 0.09), y, 0.012, 0.18, h + 0.36, 0.05, 0xb9b4aa);
  for (const s of [-1, 1]) fixtureBox(lane, "plaster", u, y + s * (h / 2 + 0.09), 0.012, w, 0.18, 0.05, 0xb9b4aa);
  closedShutters(lane, u, y, w, h, 0x4f382c);
  // Niche under the floor, straw spilling out of it.
  const random = seedRandom(77), at = (s, v, d) => e.at(0.75 + s, 51.62 + v, d);
  for (let k = 0; k < 12; k++) { const a = (k / 11) * Math.PI, p = at(Math.cos(a) * 0.46, Math.sin(a) * 0.3 + 0.06, 0.02); beam("stone", p, at(Math.cos(a) * 0.46, Math.sin(a) * 0.3 + 0.06, 0.05), 0.12, 0xb3a893); }
  const [bx, , bz] = at(0, 0, 0.02);
  ball("timber", bx, 51.55, bz, 0.4, 0.32, 0.22, e.yaw, 0x9c8656);
  for (let k = 0; k < 260; k++) {
    const s = (random() - 0.5) * 0.76, v = 0.26 - random() * 0.5, bulge = 0.2 * Math.sqrt(Math.max(0, 1 - (s / 0.42) ** 2)) + 0.02, turn = (random() - 0.5) * 2.4, l = 0.12 + random() * 0.16;
    beam("timber", at(s, v, bulge), at(s + Math.sin(turn) * l, v - Math.abs(Math.cos(turn)) * l, bulge + (random() - 0.4) * 0.07), 0.012, [0xc4ab74, 0xd6bd86, 0xa08a5c, 0xb3965e][k % 4]);
  }
}

/** Loft door of the gable towards the road, its slanting batten and the second tier of boards beside it. */
function gable() {
  const e = edge(NORTH_EAST, NORTH_WEST, 0, -1), u0 = 3.62, u1 = 5.42, low = FLOOR + 0.12, high = 55.5;
  boardWall(e, u0, u1, () => low, () => high, 0xa69a8b, { width: 0.26, depth: 0.02, seed: 5, spread: 0.25, back: null });
  for (const u of [u0, u1]) fixtureBox(e, "timber", u, (low + high) / 2, 0.02, 0.09, high - low, 0.06, 0x9d9486);
  fixtureBox(e, "timber", (u0 + u1) / 2, high + 0.05, 0.03, u1 - u0 + 0.2, 0.12, 0.08, 0x6f675b);
  beam("timber", e.at(u0 - 0.06, 55.15, 0.045), e.at(u0 - 1.75, 53.75, 0.045), 0.03, 0xa59b8a, false, 0.1);
  fixtureBox(e, "timber", (u1 + 9.35) / 2, high + 0.03, 0.025, 9.35 - u1, 0.05, 0.05, 0x857c6e);
}

export function addRoadBarn({ edges }) {
  carpentry();
  cornerBay();
  northStorey();
  laneWall(edges);
  gable();
}
