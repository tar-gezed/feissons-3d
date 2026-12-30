// Farm at the bend above the prairie, valley half: the long west slope over its balcony, loggia, terrace and garage, and the white house beside it with its
// concrete landing. Roofs from the IGN LiDAR; storeys and openings of the valley front from the owner's aerial photographs (0114 and DJI_0118), solved on
// the corners of these roofs; the west side and the lane side are seen on no photo and follow the front.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { boardWall, metalRail, openShutters, plankGuard } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, openGlazing, polygonSurface, setDoor } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";
import { BEAMS, boarded, BOARDS, DARK, farmAt, hole, JOINERY, PLANES, ridgeOf, SHEETS, wood } from "./bendFarm.js";

const WHITE = 0xefe9dc, ORANGE = 0xd8783e, RUST = 0x9c5636, SLAB = 0xcfc9bc;
const kit = houseKit((x, z) => [x, z]), { annexWest, annexEast, long } = PLANES;
/** Roofs of the white house, of its lean-to and of the small room at its corner. */
const white = (x, z) => 0.0555 * x - 0.3959 * z + 85.403, lean = (x, z) => 0.0403 * x - 0.4915 * z + 85.96, corner = (_x, z) => 50.85 - 0.36 * (z - 69.2);
const under = (roof) => (x, z) => roof(x, z) - 0.12;
/** Lines of the west part from (−92.9, …) to the white house: wall of the upper storey, balcony, lower storey, terrace. */
const L = -92.9, R = -84.4, line = (z0, z1) => (x) => mix(z0, z1, (x - L) / (R - L)), UP = line(64.9, 66.05), RAIL = line(66.65, 67.8), LOW = line(66.2, 67.35), TERRACE = line(67.7, 68.85);
const DECK = 50.55, FLOOR = 47.85, LANDING = 50.12, STOREY = 47.2;
/** East wall of the west part above the roof of the white house. */
const cheek = (z) => -82.75 - 0.155 * (z - 62.6);

const surface = (outline, material, shade, level, down = false) => polygonSurface(outline, getBuildingContext().batches[material], color(shade), () => level, down);
/** Slab with its open edges: `edges` = [a, b, orient]. */
function slab(outline, top, thick, edges, shade = SLAB) {
  surface(outline, "plaster", shade, top);
  surface(outline, "plaster", shade, top - thick, true);
  for (const [a, b, orient] of edges) { const e = kit.side(a, b, orient); facadePanel(e, "plaster", 0, e.len, top - thick, top - thick, top, top, color(shade)); }
}

function westPart() {
  const high = under(long), upper = all([99, "paint", DARK]), s = kit.wall([L, UP(L)], [cheek(66.2), UP(cheek(66.2))], -1, high, upper, { foot: DECK - 0.1 }), u = (x) => x - L;
  const lights = [[-90.55, DECK + 1.07, 0.95, 2.05, JOINERY, true], [-88.45, DECK + 1.07, 1.65, 2.05, JOINERY, true], [-86.05, 52.1, 1.3, 1.15, JOINERY], [-85.95, 53.95, 1.15, 0.42, 0xd9d2c4]];
  for (const [x, ...rest] of lights) openGlazing(s, u(x), ...rest);
  boarded(s, 0.02, s.len, () => DECK, (k) => high(L + k, UP(L + k)) - 0.03, RUST, { width: 0.18, seed: 5 }, lights.map(([x, y, w, h]) => hole(u(x), y, w, h)));
  // West and north walls; the cheek over the lower roof.
  const cream = all([51.6, "plaster", WHITE], [99, "timber", BOARDS]), w = kit.wall([-91, 57.4], [L, UP(L)], -1, high, cream), v = (z) => ((z - 57.4) / (UP(L) - 57.4)) * w.len;
  for (const z of [59.4, 62.2]) { openGlazing(w, v(z), 52.45, 0.8, 0.9, JOINERY); openShutters(w, v(z) - 0.463, v(z) + 0.463, 51.98, 52.96, RUST); }
  for (const z of [60, 63]) openGlazing(w, v(z), 49.1, 0.75, 0.85, JOINERY);
  kit.wall([-91, 57.4], farmAt(3.9, 10.72), 1, high, all([99, "plaster", WHITE]));
  kit.wall([cheek(62.6), 62.6], [cheek(66.2), UP(cheek(66.2))], 1, high, all([99, "timber", RUST]), { foot: (x, z) => white(x, z) - 0.3 });
  // Lower storey under the balcony: white pier, then boards, shutters and glazed doors on the terrace.
  const pier = -90.9, plinth = (x, z) => ground(x, z) - 0.3;
  kit.wall([L, LOW(L)], [pier, LOW(pier)], -1, () => DECK - 0.18, all([99, "plaster", WHITE]), { foot: plinth });
  kit.wall([L, UP(L)], [L, LOW(L)], -1, () => DECK - 0.18, all([99, "plaster", WHITE]), { foot: plinth });
  const g = kit.wall([pier, LOW(pier)], [R, LOW(R)], -1, () => DECK - 0.18, all([99, "timber", color(ORANGE)]), { foot: FLOOR - 0.1 }), b = (x) => (x - pier) * (g.len / (R - pier));
  openGlazing(g, b(-88.95), FLOOR + 1.12, 1.3, 2.1, 0xc87a44, true);
  openShutters(g, b(-88.95) - 0.713, b(-88.95) + 0.713, FLOOR + 0.06, FLOOR + 2.24, color(ORANGE).multiplyScalar(1.15), { gap: 0.03 });
  openGlazing(g, b(-86.15), FLOOR + 1.45, 1.5, 1.3, 0xc87a44);
  balconyWest();
  terrace();
}

function balconyWest() {
  const out = -94.1, north = 61.6, wall = (z) => mix(-91, L, (z - 57.4) / (UP(L) - 57.4));
  const south = kit.side([out, RAIL(out)], [R, RAIL(R)], -1), west = kit.side([out, north], [out, RAIL(out)], -1), end = kit.side([out, north], [wall(north), north], 1);
  // Boards of the floor, joists under them, edge beams.
  for (let k = 0; k < 13; k++) { const d = 0.075 + 0.15 * k, front = Math.min(1.72, 1.75); if (d < front) fixtureBox(south, "timber", south.len / 2, DECK - 0.025, -d, south.len, 0.05, 0.143, wood(0x9a7c60, k)); }
  for (let k = 0; k < 9; k++) fixtureBox(west, "timber", (west.len - 1.75) / 2, DECK - 0.025, -0.075 - 0.15 * k, west.len - 1.75, 0.05, 0.143, wood(0x9a7c60, k + 3));
  for (let k = 0; k <= 12; k++) { const x = mix(L + 0.1, R - 0.1, k / 12); beam("timber", [x, DECK - 0.14, UP(x)], [x, DECK - 0.14, RAIL(x) - 0.03], 0.09, wood(BEAMS, k), false, 0.16); }
  for (let k = 0; k <= 4; k++) { const z = mix(north + 0.1, UP(L) - 0.2, k / 4); beam("timber", [wall(z), DECK - 0.14, z], [out + 0.03, DECK - 0.14, z], 0.09, wood(BEAMS, k), false, 0.16); beam("timber", [wall(z) - 0.02, DECK - 1.0, z], [out + 0.3, DECK - 0.2, z], 0.1, wood(BEAMS, k + 1), false, 0.12); }
  fixtureBox(south, "timber", south.len / 2, DECK - 0.13, -0.01, south.len, 0.2, 0.05, BEAMS);
  fixtureBox(west, "timber", west.len / 2, DECK - 0.13, -0.01, west.len, 0.2, 0.05, BEAMS);
  plankGuard(south, 0, south.len, DECK, 0.02, 0x9a5a40, { pitch: 0.15, width: 0.125, seed: 1 });
  plankGuard(west, 0, west.len, DECK, 0.02, 0x8f5840, { pitch: 0.15, width: 0.125, seed: 3 });
  plankGuard(end, 0, end.len, DECK, 0.02, 0x8f5840, { pitch: 0.15, width: 0.125, seed: 6 });
}

function terrace() {
  // Terrace over the garage; its stair runs up along the white pier.
  const a = -90.9, front = kit.side([a, TERRACE(a)], [R, TERRACE(R)], -1);
  slab([[a, LOW(a)], [a, TERRACE(a)], [R, TERRACE(R)], [R, LOW(R)]], FLOOR, 0.24, [[[a, TERRACE(a)], [R, TERRACE(R)], -1], [[a, LOW(a)], [a, TERRACE(a)], -1]], 0xe0dacb);
  plankGuard(front, 0, front.len, FLOOR, -0.06, color(ORANGE), { pitch: 0.14, width: 0.12, height: 0.98, seed: 2 });
  const back = (z) => (x) => z(x) - 0.12, wall = back(TERRACE), g = kit.wall([a, wall(a)], [R, wall(R)], -1, () => FLOOR - 0.19, all([99, "plaster", WHITE]), { foot: (x, z) => ground(x, z) - 0.3 });
  kit.wall([a, LOW(a)], [a, wall(a)], -1, () => FLOOR - 0.19, all([99, "plaster", WHITE]), { foot: (x, z) => ground(x, z) - 0.3 });
  const u = (x) => ((x - a) / (R - a)) * g.len, foot = (x) => ground(x, wall(x) + 0.35) - 0.01;
  setDoor(g, u(-89.45), foot(-89.45), 0.9, 1.98, 0x6d4632);
  setDoor(g, u(-87.2), foot(-87.2), 2.15, 2.12, color(ORANGE).multiplyScalar(1.12));
  const middle = (x) => mix(LOW(x), TERRACE(x), 0.52), start = -94.35, low = ground(start - 0.2, middle(start)), count = Math.round((FLOOR - low) / 0.185);
  flight({ from: [a, middle(a), FLOOR], to: [start, middle(start), low], width: 1.05, count, base: null }, SLAB, "plaster");
  for (const d of [0.5]) {
    const p = (t, h) => { const x = mix(a, start, t); return [x, mix(FLOOR, low + 0.12, t) + h, middle(x) + d]; };
    beam("timber", p(0, 0.95), p(1, 0.95), 0.06, 0xc48a5c, false, 0.1);
    beam("timber", p(0, 0.5), p(1, 0.5), 0.04, 0xc48a5c, false, 0.1);
    for (let k = 0; k <= 4; k++) beam("timber", p(k / 4, -0.1), p(k / 4, 0.95), 0.09, wood(0xb87c50, k), false, 0.09);
  }
}

function whiteHouse() {
  const high = under(white), P = -84.35, Q = -74.75, F = (x) => mix(69.5, 70.25, (x - P) / (Q - P)), M = (x) => F(x) + 0.72;
  const s = kit.wall([P, F(P)], [Q, F(Q)], -1, high, all([99, "plaster", WHITE]), { foot: LANDING - 0.1 }), u = (x) => ((x - P) / (Q - P)) * s.len;
  boardWall(s, u(-83.45), u(-82.55), () => LANDING, (k) => high(P + k, 69.6) - 0.05, 0x9c8a78, { width: 0.15, spread: 0.3, seed: 4 });
  for (const x of [-81.2, -76.15]) { openGlazing(s, u(x), 51.55, 0.8, 0.85, 0x8a5a40); openShutters(s, u(x) - 0.463, u(x) + 0.463, 51.11, 52.04, 0x94523c); }
  setDoor(s, u(-78), LANDING + 0.01, 0.86, 2.0, 0x6a4030);
  // Lane side, west side, back above the red annex.
  const e = kit.wall([Q, 58.66], [Q, F(Q)], 1, (x, z) => (z < 62.9 ? annexEast(x, z) : white(x, z)) - 0.12, [[4.24, [[54, "plaster", WHITE], [99, "timber", BOARDS]]], [99, [[99, "plaster", WHITE]]]]);
  for (const [z, y] of [[64.6, 52.2], [67.6, 52.2], [66.2, 49]]) openGlazing(e, z - 58.66, y, 0.75, 0.95, 0x8a5a40);
  kit.wall(farmAt(15.4, 12.2), [Q, 58.66], 1, under(annexEast), all([99, "plaster", WHITE]));
  kit.wall([-79.2, 62.9], [Q, 62.9], 1, high, all([99, "timber", BOARDS]), { foot: (x, z) => annexEast(x, z) - 0.3 });
  kit.wall([-81.65, 62.55], [-79, 62.55], -1, under(annexEast), all([99, "timber", BOARDS]), { foot: (x, z) => white(x, z) - 0.25 });
  const w = kit.wall([P, 66.2], [P, F(P)], -1, high, all([FLOOR, "plaster", WHITE], [99, "paint", DARK]));
  boardWall(w, 0, w.len, () => FLOOR, (k) => high(P, 66.2 + k) - 0.03, RUST, { width: 0.18, spread: 0.32, seed: 14, back: null });
  // Middle storey, out to the edge of the landing.
  const m = kit.wall([P, M(P)], [Q, M(Q)], -1, () => LANDING - 0.24, all([99, "plaster", WHITE]), { foot: (x, z) => ground(x, z) - 0.3 }), v = (x) => ((x - P) / (Q - P)) * m.len;
  kit.wall([P, F(P)], [P, M(P)], -1, () => LANDING - 0.24, all([99, "plaster", WHITE]), { foot: (x, z) => ground(x, z) - 0.3 });
  const edge = (x) => M(x) + 0.2, [p, q] = [P - 0.05, Q + 0.05];
  slab([[p, F(p)], [p, edge(p)], [q, edge(q)], [q, F(q)]], LANDING, 0.27, [[[p, edge(p)], [q, edge(q)], -1], [[p, F(p)], [p, edge(p)], -1], [[q, F(q)], [q, edge(q)], 1]]);
  metalRail(kit.side([p, edge(p)], [q, edge(q)], -1), 0.04, m.len, LANDING, -0.05, 0x5b5148);
  for (const x of [p, q]) metalRail(kit.side([x, F(x)], [x, edge(x)], x === p ? -1 : 1), 0.1, 0.88, LANDING, -0.05, 0x5b5148);
  boardWall(m, v(-83.95), v(-83.15), () => 48.15, () => 49.75, 0xd29a68, { width: 0.16, spread: 0.2, seed: 7 });
  openGlazing(m, v(-82), 48.98, 1.25, 1.5, 0x7c5a48, true);
  openGlazing(m, v(-79.6), 48.98, 1.4, 1.5, 0xe4dccb, true);
  setDoor(m, v(-77.7), STOREY + 0.01, 0.84, 2.1, 0xc98650);
  openGlazing(m, v(-76.3), 49.0, 0.76, 0.85, 0x8a5a40);
  openShutters(m, v(-76.3) - 0.443, v(-76.3) + 0.443, 48.56, 49.49, 0xa05a3c);
  setDoor(m, v(-75.45), ground(-75.45, M(-75.45) + 0.4) - 0.01, 1.25, 2.05, color(0xd89860).multiplyScalar(1.05));
  cornerRoom(M);
  leanTo(M, P);
}

/** Small room at the east corner, and the wooden balcony of the middle storey. */
function cornerRoom(M) {
  const [a, b, back, front] = [-74.75, -73.15, 69.35, 71.05], high = under(corner), foot = (x, z) => ground(x, z) - 0.3, walls = all([STOREY - 0.1, "plaster", 0xd8cdbb], [99, "plaster", WHITE]);
  const s = kit.wall([a, front], [b, front], -1, high, walls, { foot });
  kit.wall([b, back], [b, front], 1, high, walls, { foot });
  kit.wall([a, back], [b, back], 1, high, walls, { foot });
  openGlazing(s, 1.05, 49.3, 0.32, 0.34, 0x6d5444);
  const from = -78.1, to = b + 0.05, e = kit.side([from, M(from)], [to, M(to)], -1), deep = 1.0;
  for (let k = 0; k < 6; k++) fixtureBox(e, "timber", e.len / 2, STOREY - 0.03, (deep * (k + 0.5)) / 6 + 0.02, e.len, 0.05, deep / 6 - 0.008, wood(0xb08058, k));
  for (let k = 0; k <= 6; k++) { const u = mix(0.08, e.len - 0.08, k / 6); beam("timber", e.at(u, STOREY - 0.14, 0), e.at(u, STOREY - 0.14, deep), 0.09, wood(BEAMS, k), false, 0.16); if (k % 2 === 0) beam("timber", e.at(u, STOREY - 0.95, 0.03), e.at(u, STOREY - 0.2, deep - 0.25), 0.1, wood(BEAMS, k), false, 0.12); }
  plankGuard(e, 0, e.len, STOREY, deep, 0xc88452, { pitch: 0.15, width: 0.13, height: 0.95, seed: 9 });
  for (const [x, orient] of [[from, -1], [to, 1]]) plankGuard(kit.side([x, M(x)], [x, M(x) + deep], orient), 0.04, deep, STOREY, -0.02, 0xc88452, { pitch: 0.15, width: 0.13, height: 0.95, seed: 4 });
}

function leanTo(M, P) {
  const [w, e, front] = [-84.7, -78.45, 73.25], high = under(lean), wall = all([99, "plaster", WHITE]), foot = (x, z) => ground(x, z) - 0.3;
  const s = kit.wall([w, front], [e, front], -1, high, wall, { foot }), door = (x, z) => ground(x, z) - 0.01;
  kit.wall([w, M(P)], [w, front], -1, high, wall, { foot });
  const side = kit.wall([e, M(e)], [e, front], 1, high, wall, { foot });
  setDoor(s, 3.1, door(-81.6, front + 0.3), 0.95, 1.85, 0x7a4c36);
  openGlazing(s, 1.3, 45.35, 0.7, 0.6, 0x8a5a40);
  openGlazing(s, 5.1, 45.35, 0.7, 0.6, 0x8a5a40);
  setDoor(side, 1.15, door(e + 0.3, M(e) + 1.15), 0.95, 1.9, 0x7a4c36);
}

function roofs() {
  const look = { fascia: 0x9aa29c, timber: BEAMS }, along = ([x, , z]) => [z / 1.6, x / 1.6], down = ([x, , z]) => [x / 1.6, z / 1.6], eave = (z) => mix(-91.35, -93.35, (z - 56) / 10.1);
  const step = 58.4, wall = farmAt(3.9, 10.72)[0], meet = (z) => ridgeOf(long, annexEast, z), knee = 62.6;
  roofing([
    [[[eave(56), 56], [wall, 56], [wall, step], [eave(step), step]], long, "zinc", SHEETS],
    [[[eave(step), step], [wall, step], [meet(step), step], [meet(knee), knee], [-82.4, knee]], long, "zinc", SHEETS],
    [[[eave(step), step], [-82.4, knee], [-83.3, 68.5], [-93.35, 66.1]], long, "zinc", SHEETS],
  ], along, { ...look, skip: (a, b) => (Math.abs(a[0] - wall) < 0.02 && Math.abs(b[0] - wall) < 0.02) || (Math.abs(a[2] - step) < 0.02 && Math.abs(b[2] - step) < 0.02) || (Math.max(a[2], b[2]) < knee + 0.01 && Math.min(a[0], b[0]) > -82.6) });
  kit.wall([wall, step], [meet(step) + 0.02, step], -1, (x, z) => Math.min(annexWest(x, z), annexEast(x, z)) - 0.12, all([99, "timber", BOARDS]), { foot: (x, z) => long(x, z) - 0.2, ridge: ridgeOf(annexWest, annexEast, step) });
  const hidden = (p) => p[0] < cheek(p[2]) + 0.05 && p[2] < 66.3;
  roofing([[[[cheek(knee), knee], [-73.75, knee], [-73.75, 71], [-84.6, 70.2], [-84.6, 66.2]], white, "zinc", 0x6a695c]], down, { ...look, skip: (a, b) => (hidden(a) && hidden(b)) || (Math.abs(a[2] - knee) < 0.02 && Math.abs(b[2] - knee) < 0.02) });
  roofing([[[[-85, 70.05], [-78.2, 70.65], [-78.2, 73.8], [-85, 73.8]], lean, "zinc", 0x6a695c]], down, { ...look, skip: (a, b) => a[2] < 70.7 && b[2] < 70.7 });
  roofing([[[[-74.7, 69.1], [-72.85, 69.1], [-72.85, 71.3], [-74.7, 71.3]], corner, "slate", 0x6d7278]], down, { ...look, gutters: false, skip: (a, b) => a[0] < -74.6 && b[0] < -74.6 });
  // Purlins under the verge of the balcony.
  for (const [k, x] of [-92.6, -90.2, -87.8, -85.4, -83.75].entries()) { const [z0, z1] = [UP(x) - 0.05, mix(66.1, 68.5, (x + 93.35) / 10.05) - 0.1]; beam("timber", [x, long(x, z0) - 0.32, z0], [x, long(x, z1) - 0.32, z1], 0.19, wood(BEAMS, k), false, 0.25); }
  snowStops((z, x, y) => [x, y, z], (x, z) => long(x, z), -80, [58.8, 66], [-90.4, -88.2, -86.0, -83.9]);
  snowStops((z, x, y) => [x, y, z], (x, z) => long(x, z), -80, [63.2, 66], [-92.6]);
  roofStack([-87.6, 61.2], long(-87.6, 61.2) - 0.3, 56.9, 0.85, 0.03, 0xe2d9c6);
  roofStack([-76, 64.3], white(-76, 64.3) - 0.3, 57.9, 0.62, 0.07, 0xe2d9c6);
}

export function addBendFarmValley() {
  westPart();
  whiteHouse();
  roofs();
}
