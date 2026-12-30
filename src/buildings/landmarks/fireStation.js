// Rescue centre of the village (151), drawn from its own measures: roof fitted on the IGN LiDAR HD, front and sides solved
// on five panoramas (KS8TqF, leQIab, WLxfRa, p-w0as, hBUe91, October 2024). Frame: u along the front from its west
// corner, v out to the road.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, fixtureBox, plank, polygonSurface, windowFrame } from "../primitives.js";
import { signBoard, signFace } from "../signBoards.js";
import { rubbleWall } from "../stonework.js";

const WIDE = 10.56, BACK = -5.31, RIDGE = 5.12, TOP = 63.65, WEST = -0.5, EAST = 11.12, FRONT = 0.8, REAR = -6.2;
const plan = (u, v) => [51.45 + 0.9885 * u - 0.1513 * v, -3.55 + 0.1513 * u + 0.9885 * v];
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const roof = (u) => TOP - (u < RIDGE ? 0.4025 * (RIDGE - u) : 0.391 * (u - RIDGE));
const across = (x, z) => 0.9885 * (x - 51.45) + 0.1513 * (z + 3.55);
const { wall } = houseKit(plan);
const WHITE = 0xdedbd3, RED = 0x9c6a48, STEEL = 0x5f5246, CONCRETE = 0x9d978b;
const RECESS = [0.62, 2.85], LEAF = [3.58, 9.82], BOX = [3.4, 9.98], LINTEL = 60.7;

export function addFireStation() {
  covering();
  shell();
  doors();
  shutter();
  sides();
  rainwater();
  rubbleWall([[62.95, -7.3], [63.75, -8.1], [64.2, -9.4]], { width: 0.45, shade: 0x959592, seed: 51, topAt: () => 60.95 });
}

/** Two slopes of steel sheet, the upper half of the east one older; log purlins carry the front overhang. */
function covering() {
  const ring = (...points) => points.map(([u, v]) => plan(u, v)), height = (x, z) => roof(across(x, z)), JOINT = 8.05;
  const uv = ([x, , z]) => { const u = across(x, z), v = -0.1513 * (x - 51.45) + 0.9885 * (z + 3.55); return [v * 0.28, u * 0.27]; };
  roofing([
    [ring([RIDGE, FRONT], [RIDGE, REAR], [WEST, REAR], [WEST, FRONT]), height, "zinc", 0xb5c0c1],
    [ring([RIDGE, REAR], [RIDGE, FRONT], [JOINT, FRONT], [JOINT, REAR]), height, "zinc", 0xa9a4a6],
    [ring([JOINT, REAR], [JOINT, FRONT], [EAST, FRONT], [EAST, REAR]), height, "zinc", 0xb9c4c4],
  ], uv, { fascia: 0xc9c7bf, timber: 0x6b4633 });
  for (const side of [-1, 1]) plank("zinc", at(RIDGE + side * 0.09, REAR, roof(RIDGE + side * 0.09) + 0.03), at(RIDGE + side * 0.09, FRONT, roof(RIDGE + side * 0.09) + 0.03), 0.19, 0.012, 0xb9c6cc);
  // Snow hooks, in staggered rows.
  for (const u of [0.3, 1.5, 2.7, 3.9, 6.3, 7.4, 8.6, 9.6, 10.5]) for (let k = 0; k < 11; k++) {
    const v = mix(REAR + 0.35, FRONT - 0.3, (k + (Math.round(u * 10) % 2 ? 0.5 : 0)) / 11), y = roof(u);
    box("paint", ...at(u, v, y + 0.035), 0.045, 0.05, 0.03, -0.152, 0x7f8583);
  }
  for (const u of [0.14, 1.78, 3.42, RIDGE, 6.68, 8.45, 10.25]) {
    const y = roof(u) - (u === RIDGE ? 0.4 : 0.35);
    beam("timber", at(u, -0.2, y), at(u, 0.7, y), 0.15, 0xa86b45, true);
    beam("timber", at(u, 0.7, y), at(u, 0.704, y), 0.138, 0xd9a571, true);
  }
}

function shell() {
  const render = (level) => [level, "plaster", WHITE], boards = [99, "timber", RED], height = (u) => roof(u), split = LINTEL + 0.08;
  const front = wall([0, 0], [WIDE, 0], -1, height, [
    [RECESS[0], [render(split), boards]], [RECESS[1], [[LINTEL, null], render(split), boards]], [LEAF[0] - 0.08, [render(split), boards]],
    [LEAF[1] + 0.08, [[61.2, null], boards]], [99, [render(61.2), boards]],
  ], { ridge: RIDGE });
  wall([0, BACK], [0, 0], -1, height, all(render(99)));
  wall([WIDE, BACK], [WIDE, 0], 1, height, all(render(99)));
  wall([0, BACK], [WIDE, BACK], 1, height, all(render(99)), { ridge: RIDGE });
  windowFrame(front, 5.02, 62.72, 0.58, 0.56, color(0xd58b4e), false);
  signBoard("number127", front, 3.25, 60.88, 0.02, { thick: 0.012 });
  fixtureBox(front, "paint", 3.22, 59.98, 0.02, 0.1, 0.15, 0.035, 0xd9d9d4);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) fixtureBox(front, "paint", 3.195 + c * 0.025, 60.0 - r * 0.028, 0.04, 0.016, 0.018, 0.006, 0x4a4c50);
  fixtureBox(front, "paint", 3.05, 60.3, 0.012, 0.1, 0.24, 0.02, 0x8e9292);
  // On its bracket, clear of the frame of the door.
  signBoard("noParking", front, 10.27, 60.45, 0.135, { rear: 0x8f9596 });
  fixtureBox(front, "zinc", 10.3, 60.45, 0.065, 0.2, 0.05, 0.13, 0x9ba0a1);
}

/** White steel doors at the back of their recess, one step up; the extinguisher hangs on the right jamb. */
function doors() {
  const { batches } = getBuildingContext(), DEEP = -0.48, [a, b] = RECESS, step = Math.max(58.2, ground(...plan(b, 0.1)) + 0.05), white = all([99, "plaster", WHITE]), lid = () => LINTEL + 0.05;
  const back = wall([a, DEEP], [b, DEEP], -1, lid, white, { foot: step - 0.02 });
  wall([a, DEEP], [a, 0], 1, lid, white);
  const jamb = wall([b, DEEP], [b, 0], -1, lid, white), s = (u) => u - a;
  const soffit = [[a, 0], [b, 0], [b, DEEP], [a, DEEP]].map(([u, v]) => plan(u, v)), tread = [[a, -0.03], [b, -0.03], [b, DEEP], [a, DEEP]].map(([u, v]) => plan(u, v));
  polygonSurface(soffit, batches.plaster, color(WHITE), () => LINTEL, true);
  polygonSurface(tread, batches.plaster, color(CONCRETE), () => step);
  wall([a, -0.03], [b, -0.03], -1, () => step + 0.05, all([99, "plaster", CONCRETE]));
  const low = step + 0.01, high = 60.6, tall = high - low, leaf = 0xd3d2cb;
  for (const [u0, u1] of [[a + 0.06, 1.42], [1.43, b - 0.06]]) fixtureBox(back, "paint", s((u0 + u1) / 2), low + tall / 2, 0.035, u1 - u0, tall, 0.05, leaf);
  for (const u of [a + 0.03, b - 0.03]) fixtureBox(back, "paint", s(u), low + tall / 2, 0.04, 0.05, tall, 0.07, 0xb8b3a4);
  fixtureBox(back, "paint", s((a + b) / 2), high + 0.03, 0.04, b - a - 0.02, 0.06, 0.07, 0xb8b3a4);
  // Bar of the narrow leaf, handle and hinges of the wide one, louvred vent low on it.
  beam("paint", back.at(s(0.85), 59.55, 0.1), back.at(s(1.28), 59.55, 0.1), 0.014, 0x8f928f, true);
  for (const u of [0.85, 1.28]) beam("paint", back.at(s(u), 59.55, 0.05), back.at(s(u), 59.55, 0.1), 0.012, 0x8f928f, true);
  fixtureBox(back, "paint", s(1.55), 59.52, 0.068, 0.05, 0.2, 0.016, 0x8f928f);
  beam("paint", back.at(s(1.55), 59.55, 0.105), back.at(s(1.68), 59.55, 0.105), 0.011, 0x4a4c4d, true);
  for (const y of [58.6, 59.5, 60.35]) fixtureBox(back, "paint", s(b - 0.075), y, 0.066, 0.03, 0.12, 0.02, 0x9b9c98);
  fixtureBox(back, "paint", s(2.32), 58.87, 0.063, 0.48, 0.58, 0.012, 0x8c8879);
  for (let k = 0; k < 14; k++) plank("paint", back.at(s(2.1), 58.62 + k * 0.038, 0.077), back.at(s(2.54), 58.62 + k * 0.038, 0.077), 0.018, 0.02, 0xb5b0a0);
  signBoard("keepClear", back, s(2.36), 60.23, 0.0625);
  signBoard("emergencyCalls", back, s(2.36), 59.88, 0.0625);
  // Extinguisher: bracket, bottle, valve, hose.
  const place = (v, d) => { const [x, , z] = jamb.at(jamb.len + v, 0, d); return (y) => [x, y, z]; }, bottle = place(-0.17, 0.1), foot = 59.2;
  fixtureBox(jamb, "paint", jamb.len - 0.17, foot + 0.4, 0.012, 0.05, 0.16, 0.024, 0x4a4c4d);
  beam("paint", bottle(foot), bottle(foot + 0.05), 0.079, 0x2b2c2e, true);
  beam("paint", bottle(foot + 0.05), bottle(foot + 0.43), 0.078, 0x9c1d20, true);
  beam("paint", bottle(foot + 0.43), bottle(foot + 0.48), 0.05, 0x9c1d20, true);
  beam("paint", bottle(foot + 0.48), bottle(foot + 0.55), 0.02, 0x2b2c2e, true);
  plank("paint", place(-0.2, 0.1)(foot + 0.56), place(-0.06, 0.1)(foot + 0.6), 0.025, 0.018, 0x2b2c2e);
  const loop = Array.from({ length: 9 }, (_v, k) => { const t = (Math.PI * k) / 8; return place(-0.17 - 0.095 * (1 - Math.cos(t)) * 0.62, 0.1)(foot + 0.54 + 0.17 * Math.sin(t) - 0.02 * k); });
  for (let k = 1; k < loop.length; k++) beam("paint", loop[k - 1], loop[k], 0.011, 0x222325, true);
  signBoard("extinguisher", jamb, jamb.len - 0.17, foot + 0.24, 0.1795);
}

/** Roller shutter between its guides, under a folded box that carries the name between two shields. */
function shutter() {
  const { batches } = getBuildingContext(), [a, b] = LEAF, head = 61.16, low = Math.min(ground(...plan(a, 0.1)), ground(...plan(b, 0.1))) - 0.06, count = 32, tall = (head - low) / count, tone = color(0x8d8072);
  // Curved slats: each one swells between two grooves.
  const profile = [[0, 0.004], [0.14, 0.022], [0.62, 0.026], [0.9, 0.014], [1, 0.004]];
  for (let k = 0; k < count; k++) for (let i = 1; i < profile.length; i++) {
    const [[h0, d0], [h1, d1]] = [profile[i - 1], profile[i]], y0 = low + tall * (k + h0), y1 = low + tall * (k + h1);
    batches.paint.quad(at(a, d0, y0), at(b, d0, y0), at(b, d1, y1), at(a, d1, y1), tone.clone().multiplyScalar(i === 1 || i === 4 ? 0.62 : 1));
  }
  for (const [u, s] of [[a, -1], [b, 1]]) {
    const middle = u + s * 0.055, foot = ground(...plan(middle, 0.1)) - 0.05;
    beam("paint", at(middle, 0.05, foot), at(middle, 0.05, 61.3), 0.17, STEEL);
    beam("paint", at(u - s * 0.02, 0.09, foot), at(u - s * 0.02, 0.09, 61.2), 0.05, 0x463c33);
  }
  // Box: sloping top, front leaning out a little, folded back under.
  const [u0, u1] = BOX, section = [[0, 61.68], [0.38, 61.53], [0.41, 61.5], [0.445, 61.205], [0.28, 61.12], [0.06, 61.12]], shades = [0x6f6153, 0x6f6153, 0x7b6d5c, 0x574b40, 0x4a4037];
  for (let k = 1; k < section.length; k++) {
    const [[d0, y0], [d1, y1]] = [section[k - 1], section[k]];
    batches.paint.quad(at(u0, d1, y1), at(u1, d1, y1), at(u1, d0, y0), at(u0, d0, y0), color(shades[k - 1]));
  }
  for (const [u, turn] of [[u0, false], [u1, true]]) for (let k = 1; k < section.length - 1; k++) {
    const tri = [section[0], section[k], section[k + 1]].map(([d, y]) => at(u, d, y));
    batches.paint.tri(...(turn ? tri.reverse() : tri), color(STEEL), [[0, 0], [1, 0], [1, 1]]);
  }
  const edge = (u, t) => at(u, mix(0.445, 0.41, t) + 0.004, mix(61.205, 61.5, t)), from = (u0 + u1) / 2 - 3.1, to = from + 6.2;
  signFace("rescueCentre", [edge(from, 0.01), edge(to, 0.01), edge(to, 0.99), edge(from, 0.99)]);
  // Lamp at the west end.
  beam("paint", at(3.32, 0, 61.58), at(3.32, 0.1, 61.6), 0.015, 0x8f928f, true);
  beam("paint", at(3.32, 0.08, 61.6), at(3.32, 0.22, 61.55), 0.055, 0xd3d2cb, true);
}

/** Meter cupboard, glass bricks and louvres of the two sides. */
function sides() {
  const east = houseKit(plan).side([WIDE, BACK], [WIDE, 0], 1), west = houseKit(plan).side([0, BACK], [0, 0], -1), s = (v) => v - BACK;
  fixtureBox(east, "paint", s(-0.55), 60.1, 0.09, 0.3, 0.82, 0.18, 0x6d5746);
  fixtureBox(east, "paint", s(-0.55), 60.1, 0.186, 0.25, 0.76, 0.012, 0x7a634f);
  fixtureBox(east, "paint", s(-0.52), 60.12, 0.2, 0.035, 0.16, 0.02, 0x9da0a0);
  for (const y of [59.8, 60.4]) fixtureBox(east, "paint", s(-0.64), y, 0.196, 0.1, 0.02, 0.01, 0x4b3c31);
  for (const [e, v, y, w, h, columns, rows] of [[east, -3.6, 60.5, 1.0, 0.8, 5, 4], [west, -3.85, 60.62, 0.68, 0.68, 3, 4]]) glassBricks(e, s(v), y, w, h, columns, rows);
  const u = s(-1.5), y = 60.52;
  fixtureBox(west, "paint", u, y, -0.02, 0.84, 0.62, 0.05, 0x8d8876);
  for (let k = 0; k < 12; k++) plank("paint", west.at(u - 0.4, y - 0.27 + k * 0.049, 0.018), west.at(u + 0.4, y - 0.27 + k * 0.049, 0.018), 0.035, 0.014, 0xa39e8c);
  for (const t of [-1, 1]) { fixtureBox(west, "paint", u + t * 0.43, y, 0.012, 0.05, 0.7, 0.05, 0xb1ac9b); fixtureBox(west, "paint", u, y + t * 0.325, 0.012, 0.9, 0.05, 0.05, 0xb1ac9b); }
}

function glassBricks(e, u, y, w, h, columns, rows) {
  fixtureBox(e, "plaster", u, y, -0.01, w, h, 0.03, 0xb9b8b1);
  for (let c = 0; c < columns; c++) for (let r = 0; r < rows; r++) {
    fixtureBox(e, "glass", u - w / 2 + (w * (c + 0.5)) / columns, y - h / 2 + (h * (r + 0.5)) / rows, 0.004, w / columns - 0.022, h / rows - 0.022, 0.024, (c * 3 + r * 5) % 4 ? 0x7f8b8a : 0x6c7877);
  }
}

/** Gutters of both eaves, their swan necks and the downpipes held on the walls, with ochre feet; whip aerial on the east eave. */
function rainwater() {
  const pipe = (points, r, shade) => { for (let k = 1; k < points.length; k++) beam("zinc", at(...points[k - 1]), at(...points[k]), r, shade, true); };
  for (const [side, u, corner] of [[-1, WEST, 0], [1, EAST, WIDE]]) {
    const eave = roof(u) - 0.09, wallSide = corner + side * 0.075, foot = ground(...plan(wallSide, -0.14));
    beam("zinc", at(u + side * 0.05, REAR + 0.05, eave), at(u + side * 0.05, FRONT - 0.03, eave), 0.07, 0x9ba5a7, true);
    pipe([[u + side * 0.05, -0.1, eave - 0.05], [u + side * 0.03, -0.12, eave - 0.2], [wallSide + side * 0.08, -0.14, eave - 0.42], [wallSide, -0.14, eave - 0.56], [wallSide, -0.14, foot + 0.72]], 0.042, 0xa3abac);
    beam("paint", at(wallSide, -0.14, foot - 0.1), at(wallSide, -0.14, foot + 0.7), 0.05, 0xa97532, true);
    beam("paint", at(wallSide, -0.14, foot + 0.68), at(wallSide, -0.14, foot + 0.78), 0.062, 0xa97532, true);
    for (const y of [eave - 0.75, foot + 1.3]) beam("zinc", at(wallSide, -0.14, y), at(wallSide, -0.14, y + 0.03), 0.055, 0x868d8e, true);
  }
  const eave = roof(EAST);
  beam("paint", at(EAST + 0.02, 0.62, eave - 0.18), at(EAST + 0.16, 0.62, eave - 0.05), 0.014, 0x8f9596, true);
  beam("paint", at(EAST + 0.16, 0.62, eave - 0.2), at(EAST + 0.16, 0.62, eave + 0.45), 0.022, 0xa9a597, true);
  beam("paint", at(EAST + 0.16, 0.62, eave + 0.45), at(EAST + 0.16, 0.62, eave + 1.7), 0.007, 0xc9c9c4, true);
}
