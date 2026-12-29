// House 125 and barn 36 under one roof, garage 114: see world/gardenHouse.js for the sources. Lintels, floors and shutters
// were read on two or three panoramas each and agree within 10 cm; the cadastre is 1.5 m too far down the lane here.
// Valley front: drone photographs DJI_0118 and DJI_0134, half hip of the roof on the IGN LiDAR HD.
import { color, mix } from "../../core/utils.js";
import { GARAGE, garageAt, GARDEN_WALL, TERRACE, YARD } from "../../world/gardenHouse.js";
import { ground } from "../../world/grids.js";
import { asphaltShingles } from "../asphaltShingles.js";
import { getBuildingContext } from "../context.js";
import { glazedShutters, lattice } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { archFace, beam, box, chimneyHead, facadePanel, fixtureBox, object, openGlazing, plank, polygonSurface, segment, setDoor, shapedBaluster, windowFrame } from "../primitives.js";
import { rubbleWall } from "../stonework.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { vegetableRow } from "./kitchenGardens.js";
import { barRail, slab } from "./boardedValley.js";
import { crib } from "./logShelters.js";
import { DRAINS } from "../../world/roadIron.js";

const CREAM = 0xddd5c5, CEMENT = 0xaaa396, LOFT = 0x7c5440, BROWN = 0x6d4330, SHUTTER = 0x8c6a50, IRON = 0x7e3b30, DARK = 0x2c251f, GREY_WOOD = [0x98938a, 0xae937b], FELT = 0x8a7a72, TILE = 0xb27f64, SHEET = 0xb8c8d0, RED_PLANK = color(0xa05a3c).multiplyScalar(1.7);
const { side, wall } = houseKit((x, z) => [x, z]);
const RIDGE = -10.8, FRONT = -3.75, W = -18.2, N = 83, S = 92.3, S2 = 93.2, NOTCH = -6.6, OUT = -2.6, SILL = 40.95;
const BARN = { w: -17.8, e: -10.9, n: 77.3, door: 39.3 }, SHED = { e: -6.1, n: 77.4, s: 79.75 };

const west = (x) => 46.1 + 0.465 * (x + 10.7), roof = (x) => (x > RIDGE ? 46 - 0.49 * (x + 10.7) : west(x)), slope = (z) => 42.25 + 0.4 * (z - 76);
/** Half hip over the valley front. */
const HIP = 93.9, hip = (z) => 46.05 - 0.66 * (z - HIP), covered = (x, z) => Math.min(roof(x), hip(z));
const barnRoof = (x, z) => Math.min(west(x), slope(z));
/** Sheets and tiles follow the slope of their own side of the roof. */
const uv = ([x, y, z], _k, [a, b, c]) => {
  const p = b.map((v, i) => v - a[i]), q = c.map((v, i) => v - a[i]), nx = p[1] * q[2] - p[2] * q[1], nz = p[0] * q[1] - p[1] * q[0];
  return Math.abs(nx) > Math.abs(nz) ? [z * 0.28, x * 0.25 + y * 0.14] : [x * 0.28, z * 0.25 + y * 0.14];
};

function roofs() {
  const at = (z, s) => [s > 0 ? -10.7 + (46 - hip(z)) / 0.49 : -10.7 - (46.1 - hip(z)) / 0.465, z], EAST_HIP = at(95.35, 1), WEST_HIP = at(95.5, -1);
  roofing([
    [[[RIDGE, 82.2], [-1.4, 82.15], [-0.85, 93.8], EAST_HIP, [RIDGE, HIP]], roof, "zinc", SHEET],
    [[[RIDGE, HIP], EAST_HIP, WEST_HIP], (_x, z) => hip(z), "zinc", SHEET],
    [[[-19.5, 95.2], WEST_HIP, [RIDGE, HIP], [RIDGE, 82.25], [-13.6, 82.25], [-18.72, 76.3], [-19.5, 76.3]], west, "tiles", TILE],
    [[[-18.72, 76.3], [-10.35, 76.3], [-10.35, N], [-12.96, N], [-13.6, 82.25]], (_x, z) => slope(z), "tiles", TILE],
  ], uv, { fascia: 0x8b969b, timber: LOFT });
  // White flashing on the hip and on the ridge.
  plank("paint", [-18.65, 42.42, 76.35], [-13.6, slope(82.25) + 0.02, 82.25], 0.34, 0.03, 0x8a9294);
  plank("paint", [RIDGE, 46.02, 82.25], [RIDGE, 46.02, HIP], 0.4, 0.03, 0x8a9294);
  for (const [x, z, top, width] of [[-13, 89, 46.25, 0.75], [-18, 90, 44.1, 0.7], [-7, 88, 45.35, 0.6], [-9, 92, 46.3, 0.7]]) {
    const low = roof(x) - 0.5;
    box("plaster", x, (low + top - 0.32) / 2, z, width, top - 0.32 - low, width, 0, 0xc3b7a4);
    chimneyHead(x, top, z, width, 0, 0xc3b7a4);
  }
}

/** Balusters between two levels along an edge, with their rail and sill. */
function balusters(e, a, b, low, high, tone) {
  const shape = shapedBaluster(), n = Math.max(2, Math.round((b - a) / 0.16));
  for (let k = 0; k < n; k++) { const [x, , z] = e.at(mix(a, b, (k + 0.5) / n), 0, 0); object(shape, "timber", x, (low + high) / 2, z, ((b - a) / n) * 0.96, high - low, 0.035, e.yaw, color(tone).multiplyScalar(0.85 + 0.25 * (((k * 5) % 7) / 6))); }
  for (const y of [low, high]) fixtureBox(e, "timber", (a + b) / 2, y, 0, b - a + 0.08, 0.09, 0.1, tone);
}

/** Iron guard: straight bars, or bars bent in waves that meet two by two. */
function ironGuard(e, a, b, floor, shade, waves = false) {
  for (const h of [0.1, 0.95]) fixtureBox(e, "paint", (a + b) / 2, floor + h, 0, b - a, 0.035, 0.035, shade);
  const n = Math.max(2, Math.round((b - a) / 0.13));
  for (let k = 0; k <= n; k++) {
    const u = mix(a, b, k / n);
    if (!waves || k % 8 === 0) { fixtureBox(e, "paint", u, floor + 0.48, 0, k % 8 ? 0.016 : 0.032, 0.95, 0.02, shade); continue; }
    const s = k % 2 ? 0.035 : -0.035, at = (j) => e.at(u + (j % 2 ? s : -s), floor + 0.1 + j * 0.2125, 0);
    for (let j = 0; j < 4; j++) beam("paint", at(j), at(j + 1), 0.015, shade);
  }
}

function house() {
  const { batches } = getBuildingContext(), render = (level) => [level, "plaster", CREAM], boards = (level = 99) => [level, "timber", LOFT];
  const east = wall([FRONT, N], [FRONT, S], 1, () => SILL + 0.05, [[8.15, [render(SILL)]], [99, [render(38.25), boards()]]]);
  const north = wall([BARN.e, N], [FRONT, N], 1, roof, all(render(41.1), boards()));
  wall([W, N], [BARN.w, N], 1, roof, all([41, "aged", CEMENT], boards()));
  wall([BARN.w, N], [BARN.e, N], 1, roof, all(boards()), { foot: 42, ridge: RIDGE });
  wall([NOTCH, S], [FRONT, S], -1, roof, all(render(40), boards()));
  wall([NOTCH, S], [NOTCH, S2], 1, roof, all(render(40), boards()));
  const south = wall([W, S2], [NOTCH, S2], -1, roof, all(render(41.1), boards()), { ridge: RIDGE });
  const lane = wall([W, N], [W, S2], -1, roof, all([41, "aged", CEMENT], boards()));
  // Loft that overhangs the front, its floor and both cheeks.
  wall([OUT, N], [OUT, S + 0.25], 1, roof, all(boards()), { foot: SILL });
  wall([FRONT, N], [OUT, N], 1, roof, all(boards()), { foot: SILL });
  wall([FRONT, S + 0.25], [OUT, S + 0.25], -1, roof, all(boards()), { foot: SILL });
  polygonSurface([[FRONT, N], [OUT, N], [OUT, S + 0.25], [FRONT, S + 0.25]], batches.timber, color(LOFT), () => SILL, true);
  for (let k = 0; k < 6; k++) { const z = mix(N + 0.2, S, k / 5); plank("timber", [FRONT, SILL - 0.09, z], [OUT - 0.02, SILL - 0.09, z], 0.14, 0.16, BROWN); }

  // First floor: window, glazed door behind its half-closed shutter, cream blind; all lintels on one line.
  openGlazing(east, 6.56, 40.0, 1.02, 1.62, IRON);
  fixtureBox(east, "plaster", 6.56, 39.12, 0.09, 1.25, 0.09, 0.22, 0xe4ddcd);
  glazedShutters(east, 6.56, 40, 1.02, 1.62, SHUTTER);
  openGlazing(east, 2.79, 39.6, 1.16, 2.26, IRON, true);
  glazedShutters(east, 2.79, 39.6, 1.16, 2.26, SHUTTER);
  fixtureBox(east, "paint", 0.9, 39.6, 0.04, 1.12, 2.28, 0.05, 0xb5aa8d);
  for (let k = 0; k < 8; k++) fixtureBox(east, "paint", 0.41 + k * 0.14, 39.6, 0.075, 0.018, 2.24, 0.02, 0xa1967b);
  const [b0, b1] = [0.05, 4.15], DECK = 38.42;
  fixtureBox(east, "paint", (b0 + b1) / 2, DECK - 0.06, 0.57, b1 - b0, 0.12, 1.14, IRON);
  for (const p of [0.5, 2.1, 3.7]) plank("paint", east.at(p, DECK - 0.17, 0), east.at(p, DECK - 0.17, 1), 0.08, 0.12, IRON);
  const outer = side([FRONT + 1.1, N + b0], [FRONT + 1.1, N + b1], 1);
  ironGuard(outer, 0, b1 - b0, DECK, IRON);
  for (const p of [b0 + 0.02, b1 - 0.02]) ironGuard(side([FRONT, N + p], [FRONT + 1.1, N + p], 1), 0.03, 1.08, DECK, IRON);

  // Ground floor, on the terrace.
  for (const [c, w] of [[2.78, 1.16], [6.53, 1.02]]) {
    openGlazing(east, c, TERRACE + 0.07 + 1.18, w, 2.32, IRON, true);
    glazedShutters(east, c, TERRACE + 1.25, w, 2.32, SHUTTER);
  }
  terrace();

  // Covered gallery of the upper floor and closed lean-to of the lower one, on the valley side.
  const F = 38.3, G = 40.05, [g0, g1] = [NOTCH + 0.05, FRONT - 0.02], deep = S + 1.55, [low, high] = [39.15, 39.95];
  polygonSurface([[g0, S], [g1, S], [g1, deep], [g0, deep]], batches.timber, color(BROWN), () => F, true);
  const front = wall([g0, deep], [g1, deep], -1, () => low + 0.05, all([F + 0.12, "timber", BROWN], [low - 0.02, null], [99, "timber", BROWN]), { foot: F });
  for (let k = 0; k < 3; k++) fixtureBox(front, "glass", (front.len * (k + 0.5)) / 3, (F + low) / 2 + 0.05, -0.02, front.len / 3, low - F - 0.14, 0.02, 0x39444b);
  for (let k = 0; k <= 3; k++) fixtureBox(front, "paint", 0.03 + ((front.len - 0.06) * k) / 3, (F + low) / 2, 0, 0.055, low - F, 0.06, 0x5d6468);
  for (const [x, turn] of [[g1, 1], [g0, -1]]) wall([x, S], [x, deep], turn, (_x, z) => mix(high, low, (z - S) / (deep - S)) + 0.05, all([99, "timber", BROWN]), { foot: F });
  roofing([[[[g0 - 0.12, S], [g1 + 0.12, S], [g1 + 0.12, deep + 0.18], [g0 - 0.12, deep + 0.18]], (_x, z) => mix(high, low, (z - S) / (deep - S)) + 0.04, "zinc", 0x9aa3a6]], uv, { fascia: 0x8b8f8e, timber: BROWN, overhang: false });
  const gallery = side([g0, S + 0.85], [g1, S + 0.85], -1), end = side([g1, S], [g1, S + 0.85], 1);
  fixtureBox(gallery, "timber", gallery.len / 2, G - 0.06, -0.42, gallery.len, 0.12, 0.86, BROWN);
  balusters(gallery, 0.05, gallery.len - 0.05, G + 0.06, G + 0.92, BROWN);
  balusters(end, 0.02, 0.8, G + 0.06, G + 0.92, BROWN);
  for (const x of [g0 + 0.07, g1 - 0.07]) beam("timber", [x, G - 0.1, S + 0.85], [x, roof(x) - 0.15, S + 0.85], 0.12, BROWN);
  const back = side([NOTCH, S], [FRONT, S], -1);
  openGlazing(back, 1.45, G + 1.0, 0.8, 1.9, IRON, true);
  // Other openings of the valley side and of the lane.
  valleyFront(south);
  const gate = lane.at(4.3, 0, 0.15), foot = ground(gate[0], gate[2]) + 0.03;
  archFace(lane, 4.3, foot, 1.55, 2.1, "timber", 0xac9f8c, 0.075);
  for (let k = 0; k < 9; k++) fixtureBox(lane, "timber", 4.3 + (k - 4) * 0.142, foot + 0.72, 0.103, 0.13, 1.44, 0.036, 0x756253);
  windowFrame(lane, 7.4, 39.9, 0.52, 0.75, 0x77604a);

  // Little closed balcony over the yard, under its tiles.
  const [x0, x1, z0] = [-8.95, NOTCH, N - 1.3], H = 38.12, face = side([x0, z0], [x1, z0], 1), cheek = side([x1, z0], [x1, N], 1), other = side([x0, z0], [x0, N], -1);
  polygonSurface([[x0, z0], [x1, z0], [x1, N], [x0, N]], batches.timber, color(0x8a6048), () => H);
  polygonSurface([[x0, z0], [x1, z0], [x1, N], [x0, N]], batches.timber, color(BROWN), () => H - 0.14, true);
  for (const e of [face, cheek, other]) { fixtureBox(e, "timber", e.len / 2, H - 0.06, -0.03, e.len, 0.16, 0.06, IRON); balusters(e, 0.05, e.len - 0.05, H + 0.08, H + 0.92, IRON); }
  for (const x of [x0 + 0.06, x1 - 0.06]) { beam("timber", [x, H - 0.1, z0 + 0.05], [x, 40.72, z0 + 0.05], 0.12, BROWN); beam("timber", [x, H - 0.16, z0 + 0.25], [x, H - 1.05, N], 0.13, BROWN); }
  roofing([[[[x0 - 0.2, z0 - 0.3], [x1 + 0.22, z0 - 0.3], [x1 + 0.22, N], [x0 - 0.2, N]], (_x, z) => mix(40.68, 41.22, (z - z0 + 0.3) / (N - z0 + 0.3)), "tiles", 0x8f6a58]], uv, { fascia: BROWN, timber: BROWN });
  setDoor(north, x1 - BARN.e - 1.4, H + 0.02, 0.85, 1.95, BROWN);
  // Rain pipe from the corner of the gutter back to the wall.
  const pipe = [[-1.27, 41.32, 83.37], [-1.25, 41.1, 83.36], [FRONT + 0.1, 39.7, N + 0.1], [FRONT + 0.1, ground(FRONT + 0.1, N) + 0.1, N + 0.1]];
  for (let k = 1; k < pipe.length; k++) beam("zinc", pipe[k - 1], pipe[k], 0.05, 0xc4c8c6, true);
}

/** Openings of the valley front, its concrete balcony and the gallery of the loft under the half hip. */
function valleyFront(e) {
  const u = (x) => x - W, red = 0x9a4a40, MIDDLE = 38.05, LOFT_FLOOR = 41.1;
  const shuttered = (x, low, high, w, options) => { openGlazing(e, u(x), (low + high) / 2, w, high - low, IRON, low < MIDDLE + 0.1 && high > MIDDLE + 1.9); glazedShutters(e, u(x), (low + high) / 2, w, high - low, SHUTTER, options); };
  openGlazing(e, u(-17.1), 39.7, 0.45, 0.85, IRON);
  shuttered(-13.8, 39.05, 40.3, 0.85);
  shuttered(-8.7, MIDDLE + 0.09, 40.3, 0.95);
  shuttered(-11.4, 39.05, 40.3, 0.85);
  slab(e, u(-16.2), e.len, 1.05, MIDDLE, 0.16);
  barRail([[u(-16.15), 0.03], [u(-16.15), 1], [e.len - 0.05, 1], [e.len - 0.05, 0.03]].map(([a, d]) => e.at(a, MIDDLE, d)), 0xc9ccc8);
  openGlazing(e, u(-17.2), 36.85, 0.65, 1.1, IRON);
  glazedShutters(e, u(-17.2), 36.85, 0.65, 1.1, SHUTTER, { sides: "right" });
  shuttered(-14.4, 36.3, 37.45, 0.9);
  shuttered(-11.7, 36.3, 37.45, 0.9);
  // The terrace goes on in front of the last window door, on a cast slab.
  openGlazing(e, u(-8.6), TERRACE + 1.13, 1, 2.1, IRON, true);
  glazedShutters(e, u(-8.6), TERRACE + 1.13, 1, 2.1, SHUTTER);
  slab(e, u(-10), e.len, 0.55, TERRACE, 0.2);
  barRail([[u(-9.95), 0.03], [u(-9.95), 0.5], [e.len, 0.5]].map(([a, d]) => e.at(a, TERRACE, d)), IRON);
  const cellar = (x, w, h) => { const [a, , c] = e.at(u(x), 0, 0.5); setDoor(e, u(x), ground(a, c) + 0.02, w, h, BROWN); };
  cellar(-12.6, 1.9, 1.95);
  cellar(-8.4, 0.9, 1.9);

  // Loft: deep floor on joists, posts up to the hip, glazed doors between lattices.
  const [a, b, deep] = [u(-16.4), u(-5.05), 1.35], wood = color(0x8a5843), posts = [a + 0.08, u(-12.1), u(-8.4), b - 0.08], y = LOFT_FLOOR;
  const roofAt = (t, d) => { const [x, , z] = e.at(t, 0, d); return covered(x, z) - 0.14; };
  for (let k = 0; k < 8; k++) fixtureBox(e, "timber", (a + b) / 2, y - 0.025, 0.09 + k * 0.17, b - a, 0.05, 0.16, color(0xa08468).multiplyScalar(0.9 + 0.05 * ((k * 3) % 4)));
  for (let k = 0; k <= 9; k++) fixtureBox(e, "timber", a + 0.12 + ((b - a - 0.24) * k) / 9, y - 0.15, deep / 2, 0.13, 0.2, deep, wood);
  fixtureBox(e, "timber", (a + b) / 2, y - 0.14, deep + 0.02, b - a, 0.26, 0.05, wood);
  for (const p of posts) beam("timber", e.at(p, y - 0.05, deep - 0.08), e.at(p, roofAt(p, deep - 0.08), deep - 0.08), 0.12, wood);
  for (let k = 1; k < posts.length; k++) for (const h of [0.22, 0.46, 0.7, 0.95]) fixtureBox(e, "timber", (posts[k - 1] + posts[k]) / 2, y + h, deep - 0.08, posts[k] - posts[k - 1] - 0.1, h > 0.9 ? 0.08 : 0.06, 0.04, k === 2 ? 0xb06a5c : 0x8a5843);
  for (const p of [posts[0], posts[3]]) for (const h of [0.22, 0.46, 0.7, 0.95]) beam("timber", e.at(p, y + h, 0.02), e.at(p, y + h, deep - 0.08), 0.06, wood, false, 0.04);
  for (const [x0, x1] of [[-15.1, -12.4], [-9.2, -6.75]]) {
    const [l, r, top] = [u(x0), u(x1), Math.min(roofAt(u(x0), 0), roofAt(u(x1), 0), y + 2.6) - 0.1];
    fixtureBox(e, "glass", (l + r) / 2, y + 0.06 + (top - y) / 2, 0.02, r - l, top - y - 0.06, 0.02, 0x515e68);
    lattice(e, l, r, y + 0.06, top, 0.06, 0xa88a78, 0.21);
    fixtureBox(e, "timber", (l + r) / 2, y + 1.45, 0.08, r - l, 0.08, 0.05, wood);
  }
  for (const x of [-11.5, -10.05]) {
    setDoor(e, u(x), y + 0.02, 0.95, 2.05, color(red));
    for (const s of [-1, 1]) for (const h of [1.3, 1.7]) fixtureBox(e, "paint", u(x) + s * 0.21, y + h, 0.118, 0.3, 0.3, 0.02, 0xe0cf9a);
  }
}

function terrace() {
  const { batches } = getBuildingContext(), slab = batches.aged ?? batches.plaster, edge = -1.9, n = 84.5, s = 93.75, step = -2.95;
  polygonSurface([[FRONT, n], [edge, n], [edge, s], [NOTCH, s], [NOTCH, S], [FRONT, S]], slab, color(0xa9a094), () => TERRACE);
  const flat = () => TERRACE + 0.05, rendered = all([99, "plaster", CREAM]);
  const front = wall([edge, n], [edge, s], 1, flat, rendered), end = wall([NOTCH, s], [edge, s], -1, flat, rendered);
  wall([FRONT, n], [edge, n], 1, flat, rendered);
  wall([NOTCH, S2], [NOTCH, s], -1, flat, rendered);
  for (const [e, a, b] of [[front, 0.03, front.len - 0.03], [end, 0.03, end.len - 0.03], [side([FRONT, n], [step, n], 1), 0.03, step - FRONT - 0.03], [side([NOTCH, S2], [NOTCH, s], -1), 0.03, s - S2 - 0.03]]) ironGuard({ ...e, at: (u, y, d) => e.at(u, y, d - 0.05) }, a, b, TERRACE, IRON, true);
  const x = (step + edge) / 2, foot = ground(x, n - 1.4);
  flight({ from: [x, n, TERRACE], to: [x, n - 1.12, foot], width: edge - step, count: Math.max(3, Math.round((TERRACE - foot) / 0.18)) }, 0xa39b8f);
}

function barn() {
  const { batches } = getBuildingContext(), { w, e, n, door } = BARN, dark = [99, "paint", DARK], base = [door - 0.12, "plaster", CEMENT], STAIR = 4.35, HEAD = 39.55;
  const north = wall([w, n], [e, n], 1, (x) => barnRoof(x, n), [[STAIR, [[37.55, "stone", 0xa59d90], dark]], [99, [base, dark]]], { ridge: -16.3 });
  const lane = wall([w, n], [w, N], -1, (_x, z) => barnRoof(w, z), [[4, [dark]], [99, [[41, "aged", CEMENT], dark]]]);
  const yard = wall([e, n], [e, N], 1, (_x, z) => barnRoof(e, z), all([99, "timber", LOFT]), { foot: HEAD });
  const under = (edge, x, z) => (u) => barnRoof(x + edge.along[0] * u, z + edge.along[1] * u) - 0.06, floorOf = (edge) => (u) => { const [x, , z] = edge.at(u, 0, 0.15); return ground(x, z) + 0.12; };
  const opening = [3.02, 3.58, 41.45, 42.6];
  weatheredBoards(north, 0, STAIR, () => 37.55, under(north, w, n), GREY_WOOD, { seed: 36, width: 0.17 });
  weatheredBoards(north, STAIR, north.len, () => door - 0.12, under(north, w, n), GREY_WOOD, { seed: 61, width: 0.17 });
  weatheredBoards(lane, 0, 4, floorOf(lane), under(lane, w, n), GREY_WOOD, { seed: 17, width: 0.19, holes: [opening] });
  weatheredBoards(lane, 4, lane.len, () => 41, under(lane, w, n), GREY_WOOD, { seed: 29, width: 0.19 });
  windowFrame(lane, 3.3, 42.02, 0.44, 1.05, 0x9c927e);
  fixtureBox(yard, "paint", 3.3, 43.1, 0.03, 0.26, 0.62, 0.03, DARK);
  for (const s of [-1, 1]) fixtureBox(yard, "timber", 3.3 + s * 0.17, 43.1, 0.05, 0.08, 0.74, 0.06, BROWN);

  // Yard under the barn: beams, rubble at the back, the walls seen from inside.
  const deep = -15.1, inside = segment([deep, n + 0.28], [deep, N], 1), street = segment([deep, n + 0.28], [SHED.e, n + 0.28], -1), house = segment([deep, N], [e, N], 1);
  polygonSurface([[deep, n], [e, n], [e, N], [deep, N]], batches.timber, color(BROWN), () => HEAD, true);
  facadePanel(inside, "stone", 0, inside.len, YARD - 0.4, YARD - 0.4, HEAD, HEAD, color(0xa59d90));
  facadePanel(street, "stone", 0, e - deep, YARD - 0.4, YARD - 0.4, HEAD, HEAD, color(0xa59d90));
  facadePanel(house, "plaster", 0, house.len, YARD - 0.4, YARD - 0.4, HEAD, HEAD, color(CREAM));
  for (const x of [e - 0.12, -12.9]) plank("timber", [x, HEAD - 0.14, n + 0.3], [x, HEAD - 0.14, N], 0.2, 0.28, BROWN);

  // Orange door at the head of the metal stair along the street.
  const u = (x) => x - w, [d0, d1] = [-12.45, -11.15], iron = 0xaeb2b0, back = n - 0.14, out = n - 0.95, landing = side([-12.55, out], [-11, out], 1);
  setDoor(north, u((d0 + d1) / 2), door, d1 - d0 + 0.14, 1.98, 0xc58f56);
  fixtureBox(north, "timber", u((d0 + d1) / 2), door - 0.1, 0.06, 1.75, 0.2, 0.12, 0x9b8a74);
  fixtureBox(landing, "paint", landing.len / 2, door - 0.05, -0.4, landing.len, 0.06, 0.82, iron);
  const foot = [-14.35, ground(-14.35, (out + back) / 2)], steps = Math.max(5, Math.round((door - foot[1]) / 0.21));
  for (let k = 1; k < steps; k++) box("paint", mix(-12.55, foot[0], (k - 0.5) / (steps - 1)), mix(door, foot[1], k / steps) - 0.02, (out + back) / 2, 0.27, 0.035, back - out - 0.08, 0, iron);
  for (const z of [out + 0.02, back]) plank("paint", [-12.5, door - 0.1, z], [foot[0] - 0.1, foot[1] + 0.02, z], 0.04, 0.2, 0xc6c9c6);
  const post = (x, y, z) => beam("paint", [x, y - 0.12, z], [x, y + 1.02, z], 0.045, iron), rail = (a, b) => { for (const h of [0.55, 1]) beam("paint", [a[0], a[1] + h, a[2]], [b[0], b[1] + h, b[2]], 0.04, iron); };
  for (const p of [[-12.55, door], [-11.02, door], [foot[0], foot[1] + 0.1]]) post(p[0], p[1], out);
  rail([-12.55, door, out], [-11.02, door, out]); rail([-12.55, door, out], [foot[0], foot[1] + 0.1, out]); rail([-11.02, door, out], [-11.02, door, back]);
  // Poles that carry the eave, rusty rain pipe at the corner.
  for (const x of [-17.35, -15.05]) beam("timber", [x, ground(x, 76.45) - 0.2, 76.45], [x, slope(76.45) - 0.12, 76.45], 0.13, 0xa99a86, true);
  beam("timber", [-17.6, 41.55, 76.42], [-14.6, 41.6, 76.42], 0.1, 0xa99a86, true);
  beam("paint", [w - 0.08, barnRoof(w, n) - 0.2, n - 0.06], [w - 0.08, ground(w, n) + 0.1, n - 0.06], 0.1, 0x8a4a38, true);
}

/** Low shed against the barn: one slope falling to the yard, open below, boards above, masonry on the street. */
function shed() {
  const { batches } = getBuildingContext(), { e, n, s } = SHED, w = BARN.e, LEDGE = 37.55, height = (_x, z) => mix(39.55, 37.95, (z - n) / (s - n)), brown = 0x7b5642;
  roofing([[[[w, n - 0.25], [e + 0.3, n - 0.25], [e + 0.3, s + 0.3], [w, s + 0.3]], height, "tiles", TILE]], uv, { fascia: 0x9aa4a8, timber: brown });
  const street = wall([w, n], [e, n], 1, height, all([LEDGE, "stone", 0xb9b09e], [99, "paint", DARK]));
  weatheredBoards(street, 0, street.len, () => LEDGE, () => height(0, n) - 0.06, [0x7d6b5c, 0x9a6c50], { seed: 8, width: 0.16 });
  fixtureBox(street, "aged", street.len / 2, LEDGE, 0.06, street.len, 0.09, 0.3, 0x9d9484);
  const front = wall([e, n], [e, s], 1, height, all([99, "timber", brown]), { foot: LEDGE });
  fixtureBox(front, "timber", front.len / 2, LEDGE - 0.02, 0.03, front.len + 0.1, 0.2, 0.2, 0x7b5f4c);
  // Pier on the street side, board leaf on the other, dark store behind.
  facadePanel(front, "stone", 0, 0.42, YARD - 0.4, YARD - 0.4, LEDGE - 0.1, LEDGE - 0.1, color(0xcac2b0));
  weatheredBoards(front, 1.72, front.len, () => YARD + 0.06, () => LEDGE - 0.1, [0x8a7a69, 0x9c7355], { seed: 4, width: 0.16 });
  const pier = segment([e - 0.5, n + 0.42], [e, n + 0.42], -1), rear = segment([e - 2.4, n], [e - 2.4, s], 1);
  facadePanel(pier, "stone", 0, 0.5, YARD - 0.4, YARD - 0.4, LEDGE - 0.1, LEDGE - 0.1, color(0xb9b09e));
  facadePanel(rear, "timber", 0, rear.len, YARD - 0.4, YARD - 0.4, LEDGE, LEDGE, color(0x4d3b30));
  polygonSurface([[w, n], [e, n], [e, s], [w, s]], batches.timber, color(BROWN), () => LEDGE - 0.12, true);
  wall([w, s], [e, s], -1, height, all([99, "timber", brown]));
  facadePanel(segment([e - 2.4, s - 0.04], [e, s - 0.04], 1), "timber", 0, 2.4, YARD - 0.4, YARD - 0.4, LEDGE, LEDGE, color(brown));
}

/** Garage 114: planks with crossed corners on a rubble base, red sheets on one slope, brown felt on the other. */
function garage() {
  const kit = houseKit(garageAt), [w, e, s] = [-2.5, 2.25, 6.5], height = (x) => 35.87 - (x > 0 ? 0.245 : 0.165) * Math.abs(x), plan = (list) => list.map((p) => garageAt(...p));
  const across = (x, z) => (x - 6.7) * 0.997 + (z - 93.6) * 0.074, roofAt = (x, z) => height(across(x, z));
  // Half hips at both gables: a low triangle of felt between the two slopes.
  const [n0, n1, cut, apex] = [-0.75, s + 0.45, 0.8, 1.55], [a, b] = [height(-cut), height(cut)], hip = (from, sign) => (x, z) => mix((a + b) / 2, 35.87, (sign * ((z - 93.6) * 0.997 - (x - 6.7) * 0.074 - from)) / apex) + ((b - a) / 2 / cut) * across(x, z);
  const felt = [
    [plan([[0, n0 + apex], [cut, n0], [2.8, n0], [2.8, n1], [cut, n1], [0, n1 - apex]]), roofAt],
    [plan([[-cut, n0], [cut, n0], [0, n0 + apex]]), hip(n0, 1)],
    [plan([[cut, n1], [-cut, n1], [0, n1 - apex]]), hip(n1, -1)],
  ];
  roofing([
    [plan([[-3.1, n0], [-cut, n0], [0, n0 + apex], [0, n1 - apex], [-cut, n1], [-3.1, n1]]), roofAt, "zinc", 0x7e4540],
    ...felt.map(([outline, plane]) => [outline, plane, "asphalt", 0x3a3230]),
  ], ([x, y, z]) => [z * 0.28, x * 0.25 + y * 0.14], { fascia: 0x5b4238, timber: 0x7a5845, skip: (p, q) => Math.abs(p[2] - q[2]) < 1 });
  felt.forEach(([outline, plane], k) => asphaltShingles(outline, plane, FELT, { seed: 114 + k }));
  const FOOT = 32.95, planks = [99, "timber", RED_PLANK, true], stone = [FOOT, "stone", 0xb5ac9b], [o0, o1, HEAD] = [-1.45, 1.15, 34.65];
  const flat = (x) => height(x), cap = mix((a + b) / 2, 35.87, -n0 / apex) - 0.02, gable = (x) => mix(height(x < 0 ? w : e), cap, 1 - x / (x < 0 ? w : e)), door = kit.side([w, 0], [e, 0], 1), u = (x) => x - w;
  kit.wall([w, 0], [o0, 0], 1, gable, all(planks));
  kit.wall([o1, 0], [e, 0], 1, gable, all(planks));
  kit.wall([o0, 0], [o1, 0], 1, gable, all(planks), { foot: HEAD, ridge: 0 });
  kit.wall([e, 0], [e, s], 1, flat, all([FOOT, "stone", 0xb5ac9b], planks));
  kit.wall([w, 0], [w, s], -1, flat, all(stone, planks));
  kit.wall([w, s], [e, s], -1, gable, all(stone, planks), { ridge: 0 });
  // Inside: floor, three walls and the boards under the roof, in the dark.
  const { batches } = getBuildingContext(), inner = [[[w + 0.08, 0], [w + 0.08, s - 0.08], 1], [[e - 0.08, 0], [e - 0.08, s - 0.08], -1], [[w, s - 0.08], [e, s - 0.08], 1]];
  polygonSurface(plan([[w, 0], [e, 0], [e, s], [w, s]]), batches.aged ?? batches.plaster, color(0x8d8a84), () => GARAGE);
  for (const [a, b, turn] of inner) { const edge = kit.side(a, b, turn); facadePanel(edge, "timber", 0, edge.len, GARAGE - 0.1, GARAGE - 0.1, 35.3, 35.3, color(0x5d4537), 0, true); }
  // White steel frame of the sliding door.
  for (const x of [o0, o1]) fixtureBox(door, "paint", u(x), (GARAGE + HEAD) / 2, 0.02, 0.09, HEAD - GARAGE, 0.12, 0xb3afa4);
  fixtureBox(door, "paint", u((o0 + o1) / 2), HEAD, 0.04, o1 - o0 + 0.25, 0.12, 0.14, 0xb3afa4);
  // Crossed ends of the planks at the corners.
  for (const [x, v] of [[w, 0], [e, 0], [w, s], [e, s]]) for (let k = 0; ; k++) {
    const y = FOOT + 0.1 + k * 0.2, sx = Math.sign(x), sv = v ? 1 : -1;
    if (y > height(x) - 0.15) break;
    const [a, b] = k % 2 ? [[x + sx * 0.2, v - sv * 0.02], [x - sx * 0.05, v - sv * 0.02]] : [[x - sx * 0.02, v + sv * 0.2], [x - sx * 0.02, v - sv * 0.05]], [p, q] = [garageAt(...a), garageAt(...b)];
    plank("timber", [p[0], y, p[1]], [q[0], y, q[1]], 0.07, 0.17, RED_PLANK.clone().multiplyScalar(0.8 + 0.1 * (k % 3)));
  }
  // Old wooden plough and long saw hung on the planks (Wn6ca1, TYTQfj).
  const hung = kit.side([e, 0], [e, s], 1), OAK = color(0xa89272).multiplyScalar(1.5), IRONWORK = 0x4a3c34, p = (t, y, d = 0.1) => hung.at(t, y, d);
  for (const [a, b, size, thick] of [[[3.7, 34.52], [4.35, 34.24], 0.07, 0.09], [[4.35, 34.24], [5.12, 33.82], 0.075, 0.12], [[5.0, 33.86], [5.32, 33.98], 0.05, 0.06], [[5.32, 33.98], [5.58, 34.16], 0.045, 0.05], [[5.05, 33.92], [5.3, 34.14], 0.045, 0.055], [[5.3, 34.14], [5.5, 34.34], 0.04, 0.045]]) beam("timber", p(...a), p(...b), size, OAK, false, thick);
  for (const [a, b, size] of [[[3.68, 34.56], [5.14, 34.42], 0.022], [[5.14, 34.42], [5.1, 33.86], 0.022], [[3.72, 34.86], [3.74, 34.5], 0.016]]) beam("paint", p(...a, 0.07), p(...b, 0.07), size, IRONWORK, true);
  beam("paint", p(4.62, 33.82), p(5.12, 33.68), 0.03, IRONWORK, false, 0.14);
  beam("paint", p(0.75, 33.72, 0.05), p(2.4, 33.94, 0.05), 0.008, 0x5a4a40, false, 0.13);
  for (const [t, y] of [[0.75, 33.72], [2.4, 33.94]]) beam("timber", p(t, y - 0.06, 0.06), p(t, y + 0.2, 0.06), 0.035, OAK, true);
  // Rubble ledge along the drive.
  rubbleWall([garageAt(e + 0.3, -0.15), garageAt(e + 0.3, s)], { width: 0.6, topAt: () => FOOT + 0.02, height: 1, shade: 0xb5ac9b, cap: 0xa39a8b, seed: 114 });
}

/** Whitewashed wall and rows of the kitchen garden, firewood by the drive, drain across it. */
function garden() {
  const topAt = (x, z) => {
    let best = [Infinity, 0];
    for (let k = 1; k < GARDEN_WALL.length; k++) {
      const [a, b] = [GARDEN_WALL[k - 1], GARDEN_WALL[k]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (d < best[0]) best = [d, mix(a[2], b[2], t)];
    }
    return best[1];
  };
  rubbleWall(GARDEN_WALL.map(([x, z]) => [x, z]), { width: 0.4, topAt, height: 1, shade: 0xe6e2d8, cap: 0xc9c4b8, seed: 125 });
  for (const [i, crop] of ["leek", "leek", "cabbage", "beet", "leek", "cabbage"].entries()) vegetableRow(crop, [2.1 + i * 0.62, 82.3], [2.3 + i * 0.62, 86.6], 1250 + i);
  // Pile of split logs, both faces and a crib at the road end.
  const [n, s] = [[14.65, 95.7], [14.35, 99.7]], drive = [[13.45, 95.6], [13.15, 99.6]];
  for (const [line, turn, seed] of [[[n, s], 1, 1141], [drive, -1, 1142]]) {
    const e = segment(...line, turn), base = (u) => { const [x, , z] = e.at(u, 0, 0.1); return ground(x, z) + 0.05; }, top = (u) => ground(14, mix(95.6, 99.7, u / e.len)) + 1.62 + 0.07 * Math.sin(u * 2.3);
    logPile(e, turn > 0 ? 0.62 : 0, e.len, base, top, 0, seed, 0xa8a09a, turn > 0 ? 0.6 : 0.62);
    if (turn > 0) crib(e, 0.33, base(0.3), top(0.3), 0, 1.15, 1143);
  }
  // Slotted channel that takes the water of the lane.
  const channel = segment(...DRAINS.gardenDrive, 1), level = (u) => { const [x, , z] = channel.at(u, 0, 0); return ground(x, z); };
  for (let k = 0; k < 40; k++) { const u = ((k + 0.5) / 40) * channel.len; fixtureBox(channel, "paint", u, level(u) + 0.012, 0, 0.055, 0.02, 0.24, 0x8c9092); }
  for (const d of [-0.13, 0.13]) for (let k = 0; k < 6; k++) { const [a, b] = [k / 6, (k + 1) / 6].map((t) => t * channel.len); plank("paint", channel.at(a, level(a) + 0.01, d), channel.at(b, level(b) + 0.01, d), 0.03, 0.03, 0x8c9092); }
}

export function addGardenHouse() { roofs(); house(); barn(); shed(); garden(); }
export function addPlankGarage() { garage(); }
