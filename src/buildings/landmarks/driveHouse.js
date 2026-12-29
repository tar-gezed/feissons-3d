// House 81, above the road to the Villard: see world/driveHouse.js for the sources and the plan. Its front is set back by
// 1.1 m west of the kitchen, on three storeys: garages, living room on the long balcony, loft under a small hip.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { BANK_WALL, DRIVE_CAP, DRIVE_WALL, driveHouseAt as plan, FLOOR, LOFT, PATH } from "../../world/driveHouse.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, facadePanel, fixtureBox, flowerBox, object, paneWindow, plank, polygonSurface, pottedFlowers, profile, ribbedDoor, sawnBoard, segment, setDoor } from "../primitives.js";
import { plantFlower } from "../planting.js";
import { steelSheets } from "../steelSheets.js";
import { rock, rubbleWall, squaredRubble } from "../stonework.js";
import { castSlab } from "../trough.js";
import { wallLantern } from "../wallLantern.js";

const { wall } = houseKit(plan);
const local = (x, z) => { const dx = x + 12.11, dz = z - 139.2; return [0.9961 * dx - 0.0886 * dz, 0.0886 * dx + 0.9961 * dz]; };
const RIDGE = 30.18, SLOPE = 0.6, EAVE_W = -7.05, EAVE_E = 7.1, BACK = -11, HIP = 2.1, HIP_HALF = 2.03;
const slope = (u) => RIDGE - SLOPE * Math.abs(u), hip = (v) => RIDGE - (SLOPE * HIP_HALF * (v + HIP)) / HIP;
/** Outer faces: west, corner of the kitchen, east; front of the kitchen, front set back, north gable. */
const W = -5.72, C = 1.47, E = 5.75, F = -1, R = -2.1, N = -10.2;
const CEILING = 28.62, JOINT = 25.8, POST = -1.92;
const RENDER = 0xe6e0d2, BOARDS = 0xc19272, BEAM = 0xad7048, SHUTTER = 0xb5794f, FRAME = 0x9b5535, OLD = 0x5a4636, SILL = 0xc9c2b2, GARAGE = 0x8f7864;

const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };

/** Glazed opening in its red-brown frame, dark lintel, plank shutters folded back (see openShutters). */
function opening(e, a, b, foot, top, { shutters = null, fold = 1, columns = 2, pane = 0x4b565c, lintel = 0.3 } = {}) {
  const y = (foot + top) / 2, h = top - foot;
  paneWindow(e, (a + b) / 2, y, b - a, h, { columns, frame: FRAME, pane });
  if (lintel) fixtureBox(e, "timber", (a + b) / 2, top + 0.07, 0.03, b - a + 2 * lintel, 0.13, 0.12, OLD);
  if (shutters) openShutters(e, a, b, foot, top, SHUTTER, { sides: shutters, fold });
}

/** Lower ends of the boards over the render, sawn into tongues. */
function tongues(e, from, to, shade) {
  const n = Math.round((to - from) / 0.125);
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", from + ((to - from) * (k + 0.5)) / n, JOINT - 0.03, 0.02, (to - from) / n - 0.028, 0.13, 0.035, shade);
  fixtureBox(e, "timber", (from + to) / 2, JOINT + 0.075, 0.02, to - from, 0.09, 0.035, shade);
}

function walls() {
  const under = (u) => slope(u) - 0.09, boarded = all([JOINT, "plaster", RENDER], [99, "timber", BOARDS]), plain = all([99, "plaster", RENDER]);
  // Kitchen, flush with the balcony of the loft.
  const kitchen = wall([C, F], [E, F], -1, under, boarded), k = (u) => u - C;
  tongues(kitchen, 0, kitchen.len, BOARDS);
  opening(kitchen, k(3.05), k(4.25), 24.05, 25.28, { shutters: "both", pane: 0xb9bcb8 });
  fixtureBox(kitchen, "plaster", k(3.65), 24, 0.09, 1.34, 0.07, 0.2, SILL);
  flowerBox(kitchen, k(3.65), 23.78, 0.21, 1.3, undefined, { box: 0x8a5a3c, seed: 5 });
  opening(kitchen, k(3.05), k(4.25), 20.88, 22.42, { shutters: "both", pane: 0x3b4347 });
  // Opening closed by a white panel, in the boards.
  fixtureBox(kitchen, "paint", k(2.83), 26.6, 0.02, 0.62, 0.68, 0.03, 0xc9c6bb);
  for (const s of [-1, 1]) {
    fixtureBox(kitchen, "timber", k(2.83) + s * 0.335, 26.6, 0.025, 0.05, 0.78, 0.05, BEAM);
    fixtureBox(kitchen, "timber", k(2.83), 26.6 + s * 0.365, 0.025, 0.62, 0.05, 0.05, BEAM);
  }
  // Side of the kitchen on the balconies: glazed door below, its shutter folded back against the living room.
  const cheek = wall([C, R], [C, F], -1, () => CEILING + 0.05, boarded, { foot: 20.1 });
  opening(cheek, 0.1, 0.98, FLOOR + 0.02, 25.2, { columns: 1, pane: 0x2c3236, lintel: 0.06 });
  // Front set back.
  // Its top bends where the roof meets the ceiling of the loft balcony.
  const f = (u) => u - W, bend = -(RIDGE - 0.09 - CEILING - 0.05) / SLOPE, front = wall([W, R], [C, R], -1, (u) => Math.min(under(u), CEILING + 0.05), [[f(bend), plain[0][1]], ...plain], { foot: 20.1 });
  opening(front, f(-3.18), f(-0.7), FLOOR + 0.02, 25.12, { shutters: "both", fold: 2, columns: 4 });
  closedShutters(front, f(C) - 0.46, (FLOOR + 25.22) / 2, 0.88, 25.18 - FLOOR, SHUTTER, { leaves: 1 });
  opening(front, f(-1), f(0.04), LOFT + 0.02, 27.92, { shutters: "both" });
  // Two garage doors of the same size, the lantern between them.
  for (const u of [-3.45, -0.12]) ribbedDoor(front, f(u), 20.34, 2.4, 1.78, GARAGE);
  wallLantern(front, f(-1.785), 22.18, { reach: 0.17, drop: 0.05, high: 0.18, sides: 4 });
  // East front, rough render: window of the kitchen, front door, two windows.
  const east = wall([E, N], [E, F], 1, under, plain), g = (v) => v - N;
  opening(east, g(-4.02), g(-3), 24.1, 25.25, { shutters: "both", pane: 0x3c4549, lintel: 0.22 });
  flowerBox(east, g(-3.5), 23.9, 0.21, 1.15, [0xde4a68, 0xea8a9c], { box: 0x9a5a3c, seed: 31 });
  setDoor(east, g(-6), FLOOR + 0.04, 0.92, 2.12, color(FRAME));
  for (const [a, b, sides] of [[-8.02, -7.3, {}], [-9.62, -8.75, { shutters: "both" }]]) {
    opening(east, g(a), g(b), 24.1, 25.22, { pane: 0x3c4549, lintel: 0.16, ...sides });
    flowerBox(east, g((a + b) / 2), 23.9, 0.21, b - a + 0.1, undefined, { box: 0x9a5a3c, seed: Math.round(-a * 9) });
  }
  // West front: glazed door at the end of the balcony, level with the lawn. North gable, unseen: plain, boards under the ridge.
  const west = wall([W, N], [W, R], -1, under, plain);
  opening(west, g(-7.7), g(-6.5), FLOOR + 0.12, 25.2, { shutters: "both" });
  const north = wall([W, N], [E, N], 1, under, boarded, { ridge: 0 });
  tongues(north, 0, north.len, BOARDS);
  for (const u of [-3.1, 2.9]) opening(north, u - W - 0.5, u - W + 0.5, 24.05, 25.15, { shutters: "both" });
  opening(north, -W - 0.45, -W + 0.45, 26.75, 27.85, { shutters: "both", lintel: 0 });
}

/** Main timbers: truss in front of the living room, purlins, brackets under the eaves, ceiling of the loft balcony. */
function carpentry() {
  const { batches } = getBuildingContext(), T0 = -5.63, tone = (k) => color(BEAM).multiplyScalar(0.92 + 0.16 * (((k * 5) % 7) / 6));
  const chord = (u) => 28.05 + 0.585 * (u - POST);
  beam("timber", at(T0, F, FLOOR), at(T0, F, chord(T0)), 0.18, BEAM);
  beam("timber", at(POST, F, LOFT), at(POST, F, CEILING), 0.18, tone(1));
  beam("timber", at(T0 - 0.09, F, 25.9), at(-2.2, F, 25.9), 0.17, tone(2), false, 0.19);
  beam("timber", at(T0 - 0.15, F, chord(T0 - 0.15)), at(POST - 0.09, F, chord(POST - 0.09)), 0.16, tone(3), false, 0.18);
  beam("timber", at(-3.42, F, chord(-3.42) - 0.08), at(-2.2, F, 26.32), 0.13, tone(4));
  // Bare rafters in front of the living room, on the purlins of that side.
  const RAFTER = 0.13;
  for (const [i, v] of [-0.32, -0.83, -1.34, -1.85].entries()) {
    const low = -6.98, high = POST - 0.09, y = (u) => slope(u) - 0.115 - RAFTER / 2;
    plank("timber", at(low, v, y(low)), at(high, v, y(high)), 0.09, RAFTER, tone(i * 2 + 1).multiplyScalar(1.25));
  }
  // Purlins from the walls to just behind the verges.
  for (const [u, from] of [[-6.5, R], [-4.4, R], [4.4, F], [6.5, F]]) {
    const y = slope(Math.abs(u) + 0.1) - 0.125 - 0.12 - (u < 0 ? RAFTER : 0);
    beam("timber", at(u, Math.abs(u) > 6 ? N : from, y), at(u, -0.14, y), 0.19, tone(u + 9), false, 0.24);
    beam("timber", at(u, N, y), at(u, BACK + 0.14, y), 0.19, tone(u + 9), false, 0.24);
  }
  for (const u of [POST, 1.95]) beam("timber", at(u, u < 0 ? R : F, CEILING + 0.02), at(u, -0.16, CEILING + 0.02), 0.19, tone(u + 5), false, 0.22);
  beam("timber", at(0, N, RIDGE - 0.32), at(0, BACK + 0.14, RIDGE - 0.32), 0.2, tone(6), false, 0.24);
  const deck = [[POST, R], [C, R], [C, F], [HIP_HALF - 0.1, F], [HIP_HALF - 0.1, -0.06], [POST, -0.06]].map(([u, v]) => plan(u, v));
  polygonSurface(deck, batches.timber, color(0xa86c48), () => CEILING, true);
  // Brackets: an arm under the eaves purlin, a strut down to the wall.
  for (const [s, face, spots] of [[-1, W, [F, -6.2, -8, N + 0.12]], [1, E, [F - 0.1, -5.35, -6.65, N + 0.12]]]) {
    for (const [i, v] of spots.entries()) {
      const y = slope(6.6) - 0.125 - 0.24 - 0.08 - (s < 0 ? RAFTER : 0);
      beam("timber", at(face, v, y), at(s * 6.66, v, y), 0.14, tone(i + 2), false, 0.16);
      beam("timber", at(s * 6.5, v, y - 0.06), at(face + s * 0.03, v, y - 0.86), 0.12, tone(i + 4), false, 0.13);
      if (i) beam("timber", at(face + s * 0.055, v, y - 1), at(face + s * 0.055, v, y + 0.1), 0.12, tone(i), false, 0.11);
    }
  }
}

function roof() {
  const uv = ([x, y, z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.25 + y * 0.14]; }, sheet = 0x4a5760;
  const ring = (...points) => points.map(([u, v]) => plan(u, v)), on = (x, z) => slope(local(x, z)[0]), look = { fascia: 0x6c7672, timber: 0xa86c48, overhang: false };
  roofing([
    [ring([EAVE_W, 0], [EAVE_W, BACK], [0, BACK], [0, -HIP], [-HIP_HALF, 0]), on, "paint", sheet],
    [ring([HIP_HALF, 0], [0, -HIP], [0, BACK], [EAVE_E, BACK], [EAVE_E, 0]), on, "paint", sheet],
    [ring([-HIP_HALF, 0], [0, -HIP], [HIP_HALF, 0]), (x, z) => hip(local(x, z)[1]), "paint", sheet],
  ], uv, look);
  // Ribs of the sheets, down from the ridge and from both edges of the hip, with their small snow stops.
  const from = (v) => Math.max(0, HIP_HALF * (1 + v / HIP)), top = (q) => (HIP * Math.abs(q)) / HIP_HALF, ribs = { cap: 0x66726e, dark: 0x23292c, stops: 1.6 };
  for (const [s, eave] of [[-1, -EAVE_W], [1, EAVE_E]]) steelSheets((d, v, h) => at(s * (from(v) + d), v, slope(from(v) + d) + h), (v) => eave - from(v), BACK, 0, { ...ribs, turned: s < 0 });
  steelSheets((d, q, h) => at(q, top(q) + d - HIP, hip(top(q) + d - HIP) + h), (q) => HIP - top(q), -HIP_HALF, HIP_HALF, { ...ribs, stops: Infinity });
  for (const [u, s] of [[EAVE_W, -1], [EAVE_E, 1]]) {
    const y = slope(u) - 0.09;
    beam("paint", at(u + s * 0.06, -0.03, y), at(u + s * 0.06, BACK + 0.03, y), 0.065, 0x59625f, true);
    beam("paint", at(u + s * 0.05, BACK + 0.35, y - 0.05), at(s > 0 ? E + 0.07 : W - 0.07, N + 0.3, y - 0.6), 0.04, 0x59625f, true);
    beam("paint", at(s > 0 ? E + 0.07 : W - 0.07, N + 0.3, y - 0.6), at(s > 0 ? E + 0.07 : W - 0.07, N + 0.3, FLOOR), 0.04, 0x59625f, true);
  }
  // Chimney with its steel hood, aerial on it; weather vane on the point of the hip.
  const [x, z] = plan(-0.71, -6.6), foot = slope(0.71) - 0.45, yaw = 0.0888;
  box("plaster", x, (foot + 30.72) / 2, z, 0.52, 30.72 - foot, 0.52, yaw, 0xd2ccbe);
  for (const i of [-1, 1]) for (const j of [-1, 1]) box("paint", x + i * 0.2, 30.8, z + j * 0.2, 0.04, 0.18, 0.04, yaw, 0x3d4041);
  box("paint", x, 30.91, z, 0.62, 0.05, 0.62, yaw, 0x3d4041);
  const mast = [x + 0.3, 30.5, z + 0.05];
  beam("paint", mast, [mast[0], 32, mast[2]], 0.02, 0x9a9d9c, true);
  beam("paint", [mast[0] - 0.42, 31.9, mast[2] + 0.2], [mast[0] + 0.42, 31.9, mast[2] - 0.2], 0.012, 0x9a9d9c, true);
  for (let k = 0; k < 6; k++) { const t = -0.4 + k * 0.16, l = 0.22 - k * 0.018; beam("paint", [mast[0] + t - l * 0.43, 31.9, mast[2] - t * 0.476 - l * 0.9], [mast[0] + t + l * 0.43, 31.9, mast[2] - t * 0.476 + l * 0.9], 0.006, 0x9a9d9c, true); }
  vane(plan(0, -HIP + 0.02), RIDGE);
}

/** Cock cut out of sheet iron, on its rod. */
function vane([x, z], y) {
  const s = new T.Shape();
  [[-0.5, 0.1], [-0.42, 0.42], [-0.2, 0.2], [0.08, 0.08], [0.22, 0.34], [0.34, 0.5], [0.42, 0.34], [0.5, 0.26], [0.36, 0.18], [0.28, -0.12], [0.06, -0.3], [0.04, -0.5], [-0.04, -0.5], [-0.06, -0.3], [-0.3, -0.14]].forEach(([a, b], k) => (k ? s.lineTo(a, b) : s.moveTo(a, b)));
  const cock = sawnBoard(s);
  beam("iron", [x, y - 0.05, z], [x, y + 0.42, z], 0.014, 0x55524d, true);
  object(cock, "iron", x, y + 0.6, z, 0.42, 0.4, 0.012, 0.5, 0x55524d);
  cock.dispose();
}

/** Board sawn on both sides: straight ends, two waists, a belly between them. */
function sawnBaluster() {
  const s = new T.Shape(), right = [[0.5, -0.5], [0.5, -0.36], [0.2, -0.2], [0.5, 0.02], [0.2, 0.24], [0.5, 0.38], [0.5, 0.5]];
  const side = (points, k) => {
    for (let i = 1; i < points.length; i++) {
      const [x0, y0] = points[i - 1], [x, y] = points[i], middle = (y0 + y) / 2;
      if (x0 === x) s.lineTo(k * x, y);
      else s.bezierCurveTo(k * x0, middle, k * x, middle, k * x, y);
    }
  };
  s.moveTo(0.5, -0.5);
  side(right, 1);
  s.lineTo(-0.5, 0.5);
  side(right.slice().reverse(), -1);
  s.closePath();
  return sawnBoard(s, 3);
}

/** Rail along (u, v) points: sawn boards outside two rails, a flat hand rail on them. */
function guard(points, foot, top, board, tones, openEnds) {
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]], e = segment(plan(...p), plan(...q), 1), n = Math.round(e.len / 0.176), wood = color(tones[0]);
    for (let k = 0; k < n; k++) {
      const [x, , z] = e.at((e.len * (k + 0.5)) / n, 0, 0.03);
      object(board, "timber", x, (foot + top) / 2 - 0.02, z, (e.len / n) * 0.76, top - foot - 0.04, 0.028, e.yaw, color(tones[1]).multiplyScalar(0.86 + 0.28 * (((k * 7 + i * 3) % 11) / 10)));
    }
    for (const y of [foot + 0.14, top - 0.13]) beam("timber", e.at(0.02, y, -0.012), e.at(e.len - 0.02, y, -0.012), 0.05, wood, false, 0.08);
    // The hand rails meet on the corner: each one stops at the inner side of the next.
    const last = i === points.length - 1;
    beam("timber", e.at(i > 1 ? 0.06 : 0, top, 0), e.at(e.len + (last ? 0 : 0.06), top, 0), 0.12, wood, false, 0.04);
  }
  const ends = openEnds.map((k) => points[k]);
  for (const [u, v] of [...points.slice(1, -1), ...ends]) beam("timber", at(u, v, foot), at(u, v, top - 0.02), 0.09, tones[0]);
}

function balconies() {
  const { batches } = getBuildingContext(), board = sawnBaluster(), pale = color(0xc9c1b1), out = -6.9, right = 1.64, edge = -0.32, end = -4.6;
  const slab = (ring, top, low, open) => {
    const outline = ring.map(([u, v]) => plan(u, v));
    polygonSurface(outline, batches.plaster, pale, () => top);
    polygonSurface(outline, batches.plaster, color(RENDER), () => low, true);
    for (const k of open) { const e = segment(outline[k], outline[(k + 1) % outline.length], 1); facadePanel(e, "plaster", 0, e.len, low, low, top, top, color(RENDER)); }
  };
  // Long balcony, turned along the west front as far as the lawn.
  slab([[out, end], [out, edge], [right, edge], [right, F], [C, F], [C, R], [W, R], [W, end]], FLOOR, FLOOR - 0.16, [0, 1, 2, 7]);
  guard([[out, end + 0.05], [out, edge + 0.01], [right, edge + 0.01], [right, F + 0.03]], FLOOR - 0.06, 23.92, board, [0x8f6b50, 0xa88468], [0]);
  const [px, pz] = plan(-5.55, F), foot = ground(px, pz) - 0.1;
  box("plaster", px, (foot + FLOOR - 0.16) / 2, pz, 0.26, FLOOR - 0.16 - foot, 0.26, 0.0888, RENDER);
  // Balcony of the loft: rendered slab behind a beam.
  const left = -2.22, face = -0.94;
  slab([[left, R], [left, face], [C, face], [C, R]], LOFT, LOFT - 0.16, [0]);
  beam("timber", at(left - 0.04, face + 0.06, LOFT - 0.13), at(C, face + 0.06, LOFT - 0.13), 0.12, 0xa06d4e, false, 0.25);
  for (const u of [left + 0.1, -0.4]) beam("timber", at(u, R, LOFT - 0.24), at(u, face, LOFT - 0.24), 0.15, 0x9c6545, false, 0.16);
  guard([[left, R + 0.02], [left, face + 0.08], [C - 0.02, face + 0.08]], LOFT - 0.02, 26.78, board, [0xa9795a, 0xc49a78], []);
  board.dispose();
}

/** Doorstep, stepping stones and slabs of the path down to the corner of the drive; stones at the foot of the east front. */
function paths() {
  const flat = (x, z, y) => [x, y, z], pale = 0xa19a8e;
  castSlab(at, [[E, -6.75], [E, -5.3], [E + 1.05, -5.3], [E + 1.05, -6.75]], () => FLOOR + 0.02, FLOOR - 0.35, 0xbdb7aa);
  const [bx, bz] = plan(E + 0.35, -5.45);
  profile(bx, FLOOR + 0.02, bz, [[0.085, 0], [0.12, 0.17], [0.13, 0.17], [0.13, 0.2], [0.112, 0.19]], 0, "paint", 0x9a5a42, 14);
  pottedFlowers(bx, FLOOR + 0.19, bz, 0.17);
  for (let k = 0; k < 6; k++) box("rock", -4.45 + k * 0.4, 22.975, 133.2 - k * 0.055 + 0.04 * (k % 2), 0.33, 0.07, 0.52 - 0.05 * (k % 3), 0.1 + 0.12 * ((k * 3) % 4 - 1.5), 0x9c978b);
  castSlab(flat, [[-2.35, 132.75], [-0.95, 132.72], [-0.92, 134.3], [-2.38, 134.32]], () => 23.0, 22.5, pale);
  for (let k = 0; k + 1 < PATH.length; k++) {
    const [p, q] = [PATH[k], PATH[k + 1]], normal = (i) => { const [a, b] = [PATH[Math.max(0, i - 1)], PATH[Math.min(PATH.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l * 0.62, -(b[0] - a[0]) / l * 0.62]; };
    const [n, m] = [normal(k), normal(k + 1)], l2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, fall = (k + 2 < PATH.length ? 0.4 : 0.8) * (p[2] - q[2]);
    const level = (x, z) => p[2] - fall * (((x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1])) / l2);
    castSlab(flat, [[p[0] + n[0], p[1] + n[1]], [q[0] + m[0], q[1] + m[1]], [q[0] - m[0], q[1] - m[1]], [p[0] - n[0], p[1] - n[1]]], level, q[2] - 0.3, color(pale).multiplyScalar(0.96 + 0.08 * ((k * 3) % 4) / 3));
  }
  for (let k = 0; k < 7; k++) {
    const v = -1.8 - k * 0.47 - 0.2 * ((k * 3) % 2), [x, z] = plan(E + 0.05 + 0.16 * ((k * 5) % 3), v), size = 0.17 + 0.15 * (((k * 7) % 5) / 4);
    rock(x, ground(x, z) - size * 0.1, z, size * 1.5, size * 0.75, size * 1.15, k * 2.3, 0x9a9182);
  }
}

/** Bank of the lawn under the end of the balcony, held by a few boulders. */
function bank() {
  for (let k = 0; k < 7; k++) {
    const [x, z] = plan(-7.15 + 0.5 * ((k * 3) % 4) / 3 + 0.12 * k, -3.6 + 0.52 * k), size = 0.24 + 0.2 * (((k * 5) % 6) / 5);
    rock(x, ground(x, z) + size * 0.05, z, size * 1.4, size * 0.8, size * 1.1, k * 1.9, 0x9a9182);
  }
}

/** Pillar of the letter box at the end of the drive wall, whitewashed bricks under two small tiled slopes. */
function letterPillar() {
  const e = segment([-31.86, 149.18], [-32.36, 149.6], 1), out = e.normal[0] * 0.64 + e.normal[1] * 0.77 > 0 ? e : segment([-32.36, 149.6], [-31.86, 149.18], 1), u = out.len / 2;
  const foot = ground(-31.9, 149.7) - 0.25, top = 19.66;
  fixtureBox(out, "masonry", u, (foot + top) / 2, -0.26, 0.62, top - foot, 0.52, 0xe2dccd);
  fixtureBox(out, "paint", u, top - 0.32, 0.02, 0.38, 0.28, 0.04, 0xf1eee6);
  fixtureBox(out, "paint", u, top - 0.24, 0.045, 0.27, 0.035, 0.012, 0x6d6a64);
  // Two slopes with their thickness, gables closed.
  const { batches } = getBuildingContext(), tone = color(0x8d7f74), [front, back, half, ridge] = [0.12, -0.64, 0.44, top + 0.27], p = (s, y, d) => out.at(u + s * half, y, d);
  for (const [lift, turn] of [[0, false], [-0.05, true]]) for (const s of [-1, 1]) {
    const slope = [p(s, top + lift, front), p(s, top + lift, back), p(0, ridge + lift, back), p(0, ridge + lift, front)];
    batches[turn ? "timber" : "tiles"].quad(...((s > 0) === turn ? slope.reverse() : slope), tone, [[0, 0], [0.76, 0], [0.76, 0.5], [0, 0.5]]);
  }
  for (const [d, turn] of [[front, false], [back, true]]) for (const s of [-1, 1]) {
    const edge = [p(s, top - 0.05, d), p(0, ridge - 0.05, d), p(0, ridge, d), p(s, top, d)];
    batches.timber.quad(...((s > 0) === turn ? edge.reverse() : edge), tone);
  }
  for (const d of [front - 0.12, back + 0.12]) batches.plaster.tri(p(-0.7, top, d), p(0.7, top, d), p(0, ridge - 0.06, d), color(0xe9e4d8), [[0, 0], [0.6, 0], [0.3, 0.25]]);
}

/** Wall of rounded pale stones along the drive (photograph 4 of Christmas 2026, J7e8LR): one skin for its face, one for its top. */
function driveWall(level) {
  const line = DRIVE_WALL.toReversed(), run = [0], width = 0.34, tones = [0xb4ae9c, 0xc4bca6, 0xa3a094, 0xcdc3ab, 0x989790, 0xb8ab92, 0xc6c0b0].map((c) => color(c).multiplyScalar(1.95)), mortar = color(0x9a9282).multiplyScalar(1.35);
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  // Point at the distance s from the pillar, d metres in front of the face, h above the top of the wall.
  const point = (s, h, d) => {
    let i = 1;
    while (i < run.length - 1 && s > run[i]) i++;
    const [a, b] = [line[i - 1], line[i]], l = run[i] - run[i - 1], t = (s - run[i - 1]) / l, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return [x + n[0] * d, level(x) + h, z + n[1] * d];
  };
  const length = run.at(-1), look = { length, high: 0, tones, mortar, joint: 0.032, proud: 0.034 };
  squaredRubble({ ...look, low: (s) => { const [x, y, z] = point(s, 0, 0.12); return Math.min(ground(x, z) - y, 0) - 0.2; }, place: (s, y, out) => point(s, y, out), module: [0.24, 0.19], seed: 81 });
  squaredRubble({ ...look, low: () => -width, place: (s, y, out) => point(length - s, out, y), module: [0.24, 0.17], seed: 83 });
}

/** Low walls: split stones along the drive, dry stones above the gravel lane. */
function surroundings() {
  const drive = (x) => { const i = Math.max(1, DRIVE_WALL.findIndex((p) => p[0] <= x)), [p, q] = [DRIVE_WALL[i - 1], DRIVE_WALL[i]]; return mix(DRIVE_CAP[i - 1], DRIVE_CAP[i], Math.min(1, (x - p[0]) / (q[0] - p[0]))); };
  driveWall(drive);
  letterPillar();
  for (const [x, z, size] of [[-31.3, 149.35, 1.05], [-31.0, 149.05, 0.85]]) plantFlower("lavenderball", x, ground(x, z) - 0.03, z, { size, yaw: x * 7, seed: 3 });
  const bank = (_x, z) => { const i = Math.max(1, BANK_WALL.findIndex((p) => p[1] <= z)), [p, q] = [BANK_WALL[i - 1], BANK_WALL[i]]; return mix(p[2], q[2], (z - p[1]) / (q[1] - p[1])) + 0.07; };
  rubbleWall(BANK_WALL.map(([x, z]) => [x, z]), { topAt: bank, width: 0.42, shade: 0xa39a88, cap: 0x9b9282, seed: 82 });
}

export function addDriveHouse() {
  walls();
  carpentry();
  roof();
  balconies();
  paths();
  bank();
  surroundings();
}
