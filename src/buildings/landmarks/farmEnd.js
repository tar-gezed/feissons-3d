// Last farm of the village, 2 and 119, below the willow: white house set at an angle, low wing under a single slope with
// its porch, chalet with a glazed veranda and a long balcony, workshop with its terrace. Panoramas hHiPD7, e5RyDr, acqEMY,
// i7LLT1 and F1sfrJ (October 2024) solved on the corners of the LiDAR roofs, plan of the roofs from the Savoie PCRS.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { PLANTER_WALL, PORCH_FLOOR, VERANDA_FLOOR, WORKSHOP_FLOOR } from "../../world/farmEnd.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { climber, closedShutters, plankGuard } from "../facades/helpers.js";
import { all, houseKit } from "../houseKit.js";
import { beam, box, chimneyHead, facadePanel, fittedBalcony, fixtureBox, flowerBox, object, openGlazing, plank, polygonSurface, segment, setDoor, topTri, windowFrame } from "../primitives.js";
import { rubbleWall } from "../stonework.js";
import { eaveCarpentry } from "../roofEaves.js";
import { addReconstructedRoof, meshOutline } from "../roofs.js";

const CREAM = 0xd8ccb3, ROUGH = 0xe3d9c3, RENDER = 0xc4b9a4, WASH = 0xe6e0d2, BOARDS = 0x8a5644, OLD = 0x7a5140, BROWN = 0x6a4230, DARK = 0x54402f, STONE = 0xc6bba5, METAL = 0x5c6b70;
const plan = (x, z) => [x, z], { side, wall } = houseKit(plan);
/** Roofs: single slope of the wing, chalet, workshop. */
const wing = (x, z) => 80.05 + 0.56 * (x - 259) - 0.022 * z;
const chalet = (_x, z) => 84.05 - (z > 2.6 ? 0.555 * (z - 2.6) : 0.525 * (2.6 - z));
const workshop = (_x, z) => 81.6 - (z > 2.35 ? 0.36 * (z - 2.35) : 0.42 * (2.35 - z));
// White house: u along its ridge, v across towards the valley.
const turned = (u, v) => [248 + 0.719 * u - 0.695 * v, -10 + 0.695 * u + 0.719 * v], white = houseKit(turned), tall = (_u, v) => 84.97 - 0.325 * Math.abs(v - 1.15);
const DECK = 77.95, WEST = 253.7, PARTY = 261, EAST = 269.1, FRONT = 7.1;

/** Flat roof covering from outlines in plan, each with its height, material and shade. */
function roofing(pieces, uv, overhang = true) {
  const { batches } = getBuildingContext(), mesh = [], materialRuns = [], timber = color(OLD);
  for (const [outline, height, material, shade] of pieces) {
    for (let k = 1; k < outline.length - 1; k++) for (const [x, z] of [outline[0], outline[k], outline[k + 1]]) mesh.push(x, z, height(x, z));
    materialRuns.push([mesh.length / 9, material, shade]);
  }
  addReconstructedRoof({ mesh, materialRuns }, pieces[0][2], color(pieces[0][3]), color(METAL), timber, uv);
  if (overhang) eaveCarpentry(batches, mesh, meshOutline(mesh), timber, true, (_a, _b, level) => level, () => false);
}

/** Window lying in a roof: raised frame and pane, sides along the slope. */
function roofWindow(at, u, v, height, along = 0.78, down = 1) {
  const p = (du, dv, lift) => { const [x, z] = at(u + du, v + dv); return [x, height(u + du, v + dv) + lift, z]; }, [a, b] = [along / 2, down / 2], c = [[-a, -b], [a, -b], [a, b], [-a, b]];
  for (let k = 0; k < 4; k++) beam("paint", p(...c[k], 0.05), p(...c[(k + 1) % 4], 0.05), 0.09, 0x5d6468);
  const q = c.map(([du, dv]) => p(du, dv, 0.08)), { batches } = getBuildingContext();
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) topTri(batches.glass, q[i], q[j], q[k], color(0x4d5f6d));
}

function stack([x, z], foot, top, width, yaw = 0) {
  box("plaster", x, (foot + top - 0.3) / 2, z, width, top - foot - 0.3, width, yaw, 0xcac3b4);
  chimneyHead(x, top, z, width, yaw, 0xcac3b4);
}

function roofs() {
  const flat = ([x, y, z]) => [x * 0.28, z * 0.25 + y * 0.14], west = ([x, y, z]) => [z * 0.28, x * 0.25 + y * 0.14];
  roofing([[[[253.1, 8.75], [261, 8.4], [261, -2.6], [258, -5.4], [256.4, -5.95], [253.1, -2.55]], wing, "slate", 0xa9aeab]], west);
  roofing([[[[260.86, 2.6], [269.55, 2.6], [269.55, 8.15], [260.86, 8.15]], chalet, "zinc", 0xb4b2ab], [[[260.86, -3.1], [269.55, -3.1], [269.55, 2.6], [260.86, 2.6]], chalet, "zinc", 0x8b8781]], flat);
  roofing([[[[EAST, 2.35], [277.5, 2.35], [277.5, 7.5], [EAST, 7.6]], workshop, "slate", 0x828b88], [[[EAST, -0.35], [276, -0.35], [277.5, 2.35], [EAST, 2.35]], workshop, "slate", 0x7a8380]], flat);
  const own = ([x, y, z]) => { const a = x - 248, b = z + 10; return [(0.719 * a + 0.695 * b) * 0.28, (0.719 * b - 0.695 * a) * 0.25 + y * 0.14]; };
  const quad = (v0, v1) => [turned(0.5, v0), turned(9.2, v0), turned(9.2, v1), turned(0.5, v1)], high = (x, z) => tall(0, (z + 10) * 0.719 - (x - 248) * 0.695);
  roofing([[quad(1.15, 7.2), high, "slate", 0x565e65], [quad(-3.6, 1.15), high, "slate", 0x50585f]], own);

  // Barge boards of the wing and of the chalet, folded sheet over old wood.
  for (const [a, b, z, roof] of [[253.15, PARTY - 0.1, 8.62, wing]]) {
    plank("paint", [a, roof(a, z) - 0.03, z + 0.12], [b, roof(b, z) - 0.03, z - 0.18], 0.04, 0.1, METAL);
    plank("timber", [a, roof(a, z) - 0.2, z + 0.08], [b, roof(b, z) - 0.2, z - 0.22], 0.05, 0.2, 0x7b5a4b);
  }
  for (const [z0, z1] of [[-3.05, 2.6], [2.6, 8.1]]) for (const x of [269.5]) plank("timber", [x, chalet(x, z0) - 0.2, z0], [x, chalet(x, z1) - 0.2, z1], 0.05, 0.2, 0x6d5546);
  for (const [x, z] of [[257.4, -2.6], [257.6, 0.5]]) roofWindow(plan, x, z, wing, 0.95, 0.85);
  for (const [x, z] of [[263, 0.6], [265.1, -0.8], [263, 3.6], [266.5, 4.7]]) roofWindow(plan, x, z, chalet, 0.65, 0.8);
  for (const [u, v] of [[3.1, -1.3], [6.8, -1.2]]) roofWindow(turned, u, v, tall, 0.9, 0.9);
  stack([259.7, -2.7], wing(259.7, -2.7) - 0.4, 82.35, 0.6);
  stack([266.1, -1.7], chalet(0, -1.7) - 0.4, 83.6, 0.55);
  stack(turned(0.95, 1.5), 84.4, 86.2, 0.6, -0.768);
  stack(turned(4.3, -3), 83.2, 85.1, 0.6, -0.768);
}

/** Plank with two holes sawn in it: diamond over a clover for the balcony, spades for the porch. */
function sawnPlank(kind) {
  const panel = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([x, y]) => new T.Vector2(x, y)));
  const hole = (points) => panel.holes.push(new T.Path(points.map(([x, y]) => new T.Vector2(x, y))));
  const round = (x, y, rx, ry) => hole(Array.from({ length: 7 }, (_, k) => [x + rx * Math.cos((k * Math.PI * 2) / 7), y + ry * Math.sin((k * Math.PI * 2) / 7)]));
  const spade = (y) => hole([[0, y + 0.17], [-0.3, y - 0.01], [-0.3, y - 0.08], [-0.1, y - 0.06], [-0.14, y - 0.15], [0.14, y - 0.15], [0.1, y - 0.06], [0.3, y - 0.08], [0.3, y - 0.01]]);
  if (kind === "spade") for (const y of [-0.22, 0.22]) spade(y);
  else {
    hole([[0, 0.38], [-0.3, 0.24], [0, 0.1], [0.3, 0.24]]);
    round(0, -0.1, 0.15, 0.055);
    round(-0.2, -0.2, 0.15, 0.055);
    round(0.2, -0.2, 0.15, 0.055);
    hole([[-0.04, -0.17], [-0.09, -0.33], [0.09, -0.33], [0.04, -0.17]]);
  }
  const geometry = new T.ExtrudeGeometry(panel, { depth: 1, bevelEnabled: false });
  geometry.translate(0, 0, -0.5);
  return geometry;
}

/** Slab with its front, the ground or `low` under it. */
function slab(points, level, shade, material = "aged") {
  const { batches } = getBuildingContext();
  polygonSurface(points, batches[material] ?? batches.plaster, color(shade), () => level);
}

/** Canopy of split slates in two uneven courses, from `high` at the wall to `low` at its edge. */
function slateCanopy(e, from, to, high, low, depth, shade = 0x8f8f86) {
  const n = Math.max(2, Math.round((to - from) / 0.34));
  for (const [a, b, lift] of [[0.42, 1.04, 0], [-0.02, 0.56, 0.035]]) for (let k = 0; k < n; k++) {
    const u = from + ((to - from) * (k + 0.5)) / n, play = ((k * 7 + (lift ? 3 : 0)) % 5) / 4 - 0.5, p = (t) => e.at(u, mix(high, low, t) + lift + play * 0.02, depth * (t + play * 0.05));
    beam("rock", p(a), p(b), (to - from) / n - 0.01, color(shade).multiplyScalar(0.82 + 0.36 * (((k * 11 + (lift ? 4 : 0)) % 7) / 6)), false, 0.03);
  }
}

/** Low wing: cream render below, boards over the porch, trapezoid and double windows under the slope. */
function wingWalls() {
  const S = 7.5, upper = 7.95, cross = 255.45, cut = [cross - WEST, [[78, "plaster", CREAM]]];
  const front = wall([WEST, S], [PARTY, S], -1, wing, [cut, [99, [[78, "plaster", CREAM]]]]);
  wall([WEST, upper], [PARTY, upper], -1, wing, [[cross - WEST, [[99, "timber", BOARDS]]], [99, [[99, "timber", BOARDS]]]], { foot: 78 });
  wall([PARTY, FRONT], [PARTY, upper], 1, wing, all([99, "timber", BOARDS]), { foot: DECK });
  fixtureBox(front, "timber", (cross + PARTY) / 2 - WEST, 77.99, 0.23, PARTY - cross, 0.06, 0.5, OLD);
  const west = wall([WEST, -3.24], [WEST, S], -1, wing, all([99, "plaster", CREAM]));
  windowFrame(west, 5.2, 75.75, 0.8, 0.85, BROWN);
  const back = wall([256.45, -5.95], [PARTY, -2.1], 1, wing, all([99, "plaster", CREAM]));
  windowFrame(back, 3.2, 78.4, 0.75, 0.9, BROWN);
  const boards = side([WEST, upper], [PARTY, upper], -1), u = (x) => x - WEST;
  openGlazing(boards, u(260), 79.38, 1.5, 0.74, 0x9a7262);
  // Pane that follows the slope, in its frame.
  const pane = [[257.75, 78.72], [258.95, 78.72], [258.95, wing(258.95, upper) - 0.42], [257.75, wing(257.75, upper) - 0.4]], { batches } = getBuildingContext();
  const [p, q, r, s] = pane.map(([x, y]) => boards.at(u(x), y, 0.03));
  batches.glass.quad(p, q, r, s, color(0x768c92));
  for (let k = 0; k < 4; k++) { const a = pane[k], b = pane[(k + 1) % 4]; beam("timber", boards.at(u(a[0]), a[1], 0.04), boards.at(u(b[0]), b[1], 0.04), 0.09, 0x9a7262); }
  // Three tall windows on the porch.
  openGlazing(front, u(256.98), PORCH_FLOOR + 1.02, 0.78, 2, BROWN, true);
  openGlazing(front, u(257.83), PORCH_FLOOR + 1.02, 0.78, 2, BROWN, true);
  openGlazing(front, u(258.68), PORCH_FLOOR + 1.02, 0.78, 2, BROWN, true);
  for (const x of [256.55, 257.4, 258.26, 259.12]) fixtureBox(front, "timber", u(x), PORCH_FLOOR + 1.1, 0.03, 0.12, 2.2, 0.1, BROWN);
  fixtureBox(front, "timber", u(257.83), PORCH_FLOOR + 2.24, 0.05, 2.75, 0.2, 0.14, DARK);
}

/** Porch: floor on a rubble base, sawn guard, posts, slate canopy with its scalloped valance, steps at the west end. */
function porch() {
  const E = side([254.9, 9.25], [259.6, 9.25], -1), w = E.len, u = (x) => x - 254.9;
  const base = (a, b, orient) => wall(a, b, orient, () => PORCH_FLOOR + 0.05, all([99, "stone", STONE]));
  base([254.9, 9.25], [259.6, 9.25], -1);
  base([259.6, 7.5], [259.6, 9.25], 1);
  base([254.9, 7.5], [254.9, 9.25], -1);
  slab([[254.9, 7.5], [259.6, 7.5], [259.6, 9.25], [254.9, 9.25]], PORCH_FLOOR, 0xa49b8b);
  const spade = sawnPlank("spade"), planks = Math.round((w - 0.1) / 0.24);
  for (const h of [0.1, 0.84]) beam("timber", E.at(0.05, PORCH_FLOOR + h, -0.12), E.at(w - 0.05, PORCH_FLOOR + h, -0.12), 0.085, BROWN);
  for (let k = 0; k < planks; k++) {
    const [x, , z] = E.at(0.05 + ((w - 0.1) * (k + 0.5)) / planks, 0, -0.12);
    object(spade, "timber", x, PORCH_FLOOR + 0.47, z, 0.232, 0.68, 0.035, E.yaw, color(DARK).multiplyScalar(0.9 + 0.25 * (((k * 5) % 7) / 6)));
  }
  spade.dispose();
  plankGuard(side([259.55, 7.6], [259.55, 9.2], 1), 0.02, 1.55, PORCH_FLOOR, -0.05, DARK, { height: 0.88 });
  for (const x of [255.05, 256.5, 257.55, 258.6, 259.5]) {
    beam("timber", E.at(u(x), PORCH_FLOOR, -0.12), E.at(u(x), 77.6, -0.12), 0.13, BROWN);
    beam("timber", E.at(u(x), 77.15, -0.12), E.at(u(x), 77.72, -0.75), 0.09, BROWN);
  }
  beam("timber", E.at(-0.15, 77.62, -0.12), E.at(w + 0.2, 77.62, -0.12), 0.15, BROWN);
  const canopy = side([WEST, 7.96], [PARTY, 7.96], -1), [a, b] = [255 - WEST, 259.95 - WEST];
  slateCanopy(canopy, a, b, 78.24, 77.76, 1.5);
  const under = [canopy.at(a, 78.16, 0), canopy.at(b, 78.16, 0), canopy.at(b, 77.7, 1.48), canopy.at(a, 77.7, 1.48)];
  getBuildingContext().batches.timber.quad(under[3], under[2], under[1], under[0], color(DARK), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  plank("paint", canopy.at(a, 77.72, 1.52), canopy.at(b, 77.72, 1.52), 0.03, 0.11, METAL);
  plank("timber", canopy.at(a, 77.6, 1.5), canopy.at(b, 77.6, 1.5), 0.03, 0.12, 0x8a6b58);
  const scallops = Math.round((b - a) / 0.3), edge = new T.Shape(Array.from({ length: 9 }, (_, k) => new T.Vector2(-0.5 * Math.cos((k * Math.PI) / 8), -Math.sin((k * Math.PI) / 8))));
  const scallop = new T.ExtrudeGeometry(edge, { depth: 1, bevelEnabled: false });
  for (let k = 0; k < scallops; k++) {
    const [x, , z] = canopy.at(mix(a, b, (k + 0.5) / scallops), 0, 1.485);
    object(scallop, "timber", x, 77.545, z, (b - a) / scallops, 0.085, 0.03, canopy.yaw, 0x8a6b58);
  }
  scallop.dispose();
  // Six steps down to the landing west of the house.
  const steps = side([254.9, 8.75], [253.2, 8.75], -1), count = 6, going = 0.27, low = ground(253.3, 8.8);
  for (let k = 1; k < count; k++) {
    const y = mix(PORCH_FLOOR, low, k / count);
    fixtureBox(steps, "aged", going * (k - 0.5), (y + low - 0.25) / 2, 0, going + 0.01, y - low + 0.25, 1, 0xa59d8f);
  }
}

/** Chalet: veranda and whitewashed wall below, long balcony, old render and brown shutters above, boards in the gable. */
function chaletWalls() {
  const { batches } = getBuildingContext(), limed = batches.limed ? "limed" : "plaster", Z = 7.55, corner = 265.05;
  const ground0 = wall([corner, FRONT], [EAST, FRONT], -1, () => DECK, all([99, "plaster", WASH]));
  const south = wall([PARTY, FRONT], [EAST, FRONT], -1, chalet, all([99, "aged" in batches ? "aged" : "plaster", 0xc8bda6]), { foot: DECK - 0.1 });
  const east = wall([EAST, -2.6], [EAST, FRONT], 1, chalet, all([81.55, limed, ROUGH], [99, "timber", OLD]), { ridge: 2.6 });
  wall([PARTY, -2.6], [PARTY, FRONT], -1, chalet, all([99, "timber", OLD]), { foot: 80.7, ridge: 2.6 });
  const north = wall([PARTY, -2.6], [EAST, -2.6], 1, chalet, all([99, limed, ROUGH]));
  for (const [u, y] of [[2.2, 79.8], [5.6, 80]]) windowFrame(north, u, y, 0.75, 0.9, BROWN);
  // Gable: hatch of paler boards, small window.
  const v = (z) => z + 2.6;
  fixtureBox(east, "timber", v(4), 82.1, 0.03, 0.6, 0.95, 0.04, 0xa8694c);
  openGlazing(east, v(2.1), 82.2, 0.5, 0.6, BROWN);
  // Doors on the terrace of the workshop, under the eave.
  openGlazing(east, v(6.45), WORKSHOP_FLOOR + 1.02, 0.85, 2, 0xa8623c, true);
  closedShutters(east, v(5.5), WORKSHOP_FLOOR + 0.99, 0.72, 1.96, 0x6b4030, { leaves: 1 });

  // Veranda, half a metre in front of the wall.
  const glass = side([PARTY, Z], [corner, Z], -1), u = (x) => x - PARTY, foot = (x) => ground(x, Z + 0.2) - 0.25, head = 77.72;
  const panes = [[261.35, 263.02, 76.2], [264.12, 264.9, 76.62]];
  for (const [a, b, sill] of panes) {
    facadePanel(glass, "plaster", u(a) - 0.1, u(b) + 0.1, foot(a), foot(b), sill, sill, color(WASH));
    openGlazing(glass, u((a + b) / 2), (sill + head) / 2, b - a, head - sill, 0x7d4a36);
  }
  facadePanel(side([corner, FRONT], [corner, Z], 1), "plaster", 0, Z - FRONT, foot(corner), foot(corner), DECK, DECK, color(WASH));
  openGlazing(glass, u(263.57), VERANDA_FLOOR + 1.62, 0.78, 1.95, 0x7d4a36, true);
  closedShutters(glass, u(263.57), VERANDA_FLOOR + 0.36, 0.78, 0.68, 0x8a4f39, { leaves: 1 });
  for (const x of [261.12, 263.12, 264.02, 264.98]) fixtureBox(glass, "timber", u(x), (foot(x) + DECK) / 2, 0.04, 0.17, DECK - foot(x) - 0.02, 0.16, 0x7d4a36);
  fixtureBox(glass, "timber", glass.len / 2, 77.8, 0.04, glass.len, 0.17, 0.15, 0x7d4a36);
  openGlazing(ground0, 266.95 - corner, 76.95, 0.66, 0.38, BROWN);
  balconyFront(south);
  workshopFront(east);
}

function balconyFront(south) {
  const u = (x) => x - PARTY, depth = 0.98, sawn = sawnPlank("clover"), end = 268.65;
  fittedBalcony(south, u((PARTY + end) / 2), DECK, end - PARTY, depth, 0x7d6b59, sawn, false, "timber", false);
  sawn.dispose();
  // White painted edge over the bench, row of slates over the veranda.
  fixtureBox(south, "plaster", u(266.9), DECK - 0.1, depth + 0.02, 3.5, 0.17, 0.04, 0xe4e1d8);
  slateCanopy(side([PARTY, 7.98], [EAST, 7.98], -1), 0.1, 4.1, DECK - 0.02, DECK - 0.26, 0.6, 0x9a978e);
  for (const [x, w] of [[261.9, 1], [263.2, 0.85], [265.4, 1], [267.1, 1.35]]) flowerBox(south, u(x), DECK + 0.86, depth + 0.08, w, [0xc98a96, 0xd8b0b4], { box: 0x8a4a38, seed: x * 7 | 0 });
  for (const x of [264.7, 268.55]) {
    beam("timber", south.at(u(x), DECK, depth - 0.06), south.at(u(x), chalet(0, 8.02) - 0.22, depth - 0.06), 0.17, BROWN);
    beam("timber", south.at(u(x), 80.35, depth - 0.06), south.at(u(x), 80.95, 0.1), 0.12, BROWN);
  }
  beam("timber", south.at(-0.05, chalet(0, 8.02) - 0.3, depth - 0.06), south.at(u(EAST) + 0.3, chalet(0, 8.02) - 0.3, depth - 0.06), 0.19, OLD);
  beam("timber", south.at(u(261.12), DECK, depth - 0.1), south.at(u(261.12), chalet(0, 8) - 0.3, depth - 0.1), 0.2, BROWN);
  // From west to east: door of new wood, shutters, narrow window, wide window with its shutters.
  openGlazing(south, u(261.85), DECK + 1.02, 0.8, 2, 0xb0673d, true);
  closedShutters(south, u(263), DECK + 1.2, 0.95, 1.5, 0x5e3a2c);
  openGlazing(south, u(264.25), DECK + 1.25, 0.75, 1.35, 0xb07a4e);
  closedShutters(south, u(265.1), DECK + 1.25, 0.72, 1.45, 0x5e3a2c, { leaves: 1 });
  openGlazing(south, u(266.45), DECK + 1.3, 1.4, 1.3, 0xb07a4e);
  closedShutters(south, u(267.65), DECK + 1.3, 0.8, 1.4, 0x5e3a2c, { leaves: 1 });
  // Whitewashed planter with the vine that climbs to the balcony.
  const planter = [[267.55, FRONT], [267.7, 7.75], [268.5, 8.05], [269.15, 7.75], [269.15, FRONT]], top = 76.6;
  for (let k = 1; k < planter.length; k++) wall(planter[k - 1], planter[k], -1, () => top, all([99, "limed" in getBuildingContext().batches ? "limed" : "plaster", 0xefe8da]));
  const { batches } = getBuildingContext();
  polygonSurface(planter, batches.dirt ?? batches.plaster, color(0x5a4a38), () => top - 0.12);
  climber(south, [[[u(268.4), top - 0.1], [u(268.3), 77.6], [u(268.5), 78.4]], [[u(268.6), top - 0.1], [u(268.8), 77.5], [u(268.9), 79.2], [u(268.75), 80.2]]], { size: 0.09, perMetre: 120, spread: 0.45, seed: 40, tones: [0x6c8a3f, 0x7f9648, 0x94984c, 0x5f7a38] });
}

/** Workshop: rendered wall behind the open eave, open bay at the end, terrace held by a rubble wall with its steps. */
function workshopFront() {
  const back = 4.9, bay = 273.6, end = 277.1, S = wall([EAST, back], [bay, back], -1, workshop, all([99, "plaster", RENDER]));
  openGlazing(S, 271.55 - EAST, WORKSHOP_FLOOR + 2.15, 0.95, 0.72, BROWN);
  wall([bay, 0.2], [bay, back], 1, workshop, all([99, "plaster", RENDER]), { ridge: 2.35 });
  wall([bay, 0.2], [end, 0.2], -1, workshop, all([99, "timber", OLD]));
  wall([EAST, 0.1], [end - 1.1, 0.1], 1, workshop, all([99, "timber", OLD]));
  wall([end - 1.1, 0.1], [end, 2.35], 1, workshop, all([99, "timber", OLD]));
  wall([end, 2.35], [end, back], 1, workshop, all([99, "timber", OLD]));
  wall([end - 0.04, 0.2], [end - 0.04, back], -1, workshop, all([99, "timber", OLD]), { ridge: 2.35 });
  const eave = (x, z) => workshop(x, z) - 0.2;
  for (const x of [273.65, end]) beam("timber", [x, WORKSHOP_FLOOR - 0.1, 6.95], [x, eave(x, 6.95), 6.95], 0.17, BROWN);
  beam("timber", [EAST, eave(0, 6.95), 6.95], [end + 0.2, eave(0, 6.95), 6.95], 0.17, OLD);
  // Terrace and its edge.
  const edge = 7.0, e = side([EAST, edge], [end, edge], -1);
  slab([[EAST, back], [bay, back], [bay, 0.25], [end - 0.05, 0.25], [end - 0.05, edge], [EAST, edge]], WORKSHOP_FLOOR, 0xa8a090);
  wall([EAST, edge], [end, edge], -1, () => WORKSHOP_FLOOR + 0.05, all([99, "stone", STONE]));
  fixtureBox(e, "aged", e.len / 2, WORKSHOP_FLOOR - 0.03, -0.1, e.len, 0.1, 0.34, 0xaaa292);
  const low = ground(270.1, 8.6), count = 5, going = 0.29;
  for (let k = 1; k < count; k++) {
    const y = mix(WORKSHOP_FLOOR, low, k / count);
    fixtureBox(e, "aged", 270.1 - EAST, (y + low - 0.3) / 2, going * (k - 0.5), 1.15, y - low + 0.3, going + 0.01, 0xa59d8f);
  }
  // Rain pipe from the gutter of the chalet to that of the workshop.
  beam("zinc", [269.55, 80.75, 8.1], [269.75, 80.3, 7.9], 0.09, 0x8b9294, true);
  beam("zinc", [269.75, 80.3, 7.9], [269.8, 79.75, 7.75], 0.09, 0x8b9294, true);
}

/** White house: plain gable towards the wing, two storeys of balconies over the garage roof. */
function whiteHouse() {
  const W = { w: 1, e: 8.8, n: -3, s: 5.4 }, render = all([99, "plaster", 0xe2dfd6]), { batches } = getBuildingContext();
  const north = white.wall([W.w, W.n], [W.e, W.n], 1, tall, render), south = white.wall([W.w, W.s], [W.e, W.s], -1, tall, render);
  const west = white.wall([W.w, W.n], [W.w, W.s], -1, tall, render, { ridge: 1.15 });
  white.wall([W.e, W.n], [W.e, W.s], 1, tall, render, { ridge: 1.15 });
  const floors = [78.5, 81.15], shades = 0x8a6f5b;
  for (const y of floors) for (const u of [1.5, 3.9, 6.3]) openGlazing(south, u, y + 1.05, 1.25, 2.05, BROWN, true);
  fittedBalcony(south, 3.95, floors[1], 7.6, 1.35, shades, null, false, "timber", true);
  for (const u of [0.2, 7.65]) beam("timber", south.at(u, floors[1], 1.28), south.at(u, tall(0, 6.7) - 0.2, 1.28), 0.13, BROWN);
  for (const [e, list] of [[north, [[2, 79.4], [5.6, 79.4], [2, 82.1], [5.6, 82.1]]], [west, [[2.2, 79.6], [5.6, 79.6], [4.2, 82.3]]]]) for (const [u, y] of list) windowFrame(e, u, y, 0.85, 1.1, BROWN, true);
  // Garage under the terrace.
  const G = { w: 1.5, e: W.e, s: 9.05 }, level = () => floors[0] + 0.05, plain = all([99, "plaster", 0xcfc8b8]);
  white.wall([G.w, W.s], [G.w, G.s], -1, level, plain);
  white.wall([G.e, W.s], [G.e, G.s], 1, level, plain);
  const front = white.wall([G.w, G.s], [G.e, G.s], -1, level, plain);
  polygonSurface([[G.w, W.s], [G.e, W.s], [G.e, G.s], [G.w, G.s]].map((p) => turned(...p)), batches.aged ?? batches.plaster, color(0x97928a), () => floors[0]);
  const [gx, , gz] = front.at(5.6, 0, 0.4);
  setDoor(front, 5.6, ground(gx, gz) + 0.03, 0.9, 2, 0x6f4b39);
  for (const u of [1.6, 3.6]) windowFrame(front, u, 77.35, 0.9, 0.6, BROWN);
  for (const [e, a, b] of [[front, 0, front.len], [white.side([G.w, W.s], [G.w, G.s], -1), 0, G.s - W.s], [white.side([G.e, W.s], [G.e, G.s], 1), 0, G.s - W.s]]) plankGuard(e, a + 0.03, b - 0.03, floors[0], -0.08, shades, { height: 0.98, seed: 3 });
}

export function addFarmEnd() {
  roofs();
  wingWalls();
  porch();
  chaletWalls();
  whiteHouse();
  furniture();
  // Rubble in the bank west of the house, edge of the planter in front of the porch.
  rubbleWall([[246.4, 10.9], [248.6, 11.2], [250.4, 11]], { height: 0.75, width: 0.45, shade: 0xb2aa9b, cap: 0xa8a193, seed: 119 });
  rubbleWall([[252.1, 7.6], [251.6, 6], [250.8, 3.6]], { height: 1.3, width: 0.5, shade: 0xa59d8f, cap: 0x9c9587, seed: 120 });
  rubbleWall(PLANTER_WALL.map(([x, z]) => [x, z]), { topAt: (x) => { let k = 1; while (k < PLANTER_WALL.length - 1 && x > PLANTER_WALL[k][0]) k++; const [a, b] = [PLANTER_WALL[k - 1], PLANTER_WALL[k]]; return mix(a[2], b[2], (x - a[0]) / (b[0] - a[0])); }, width: 0.3, shade: 0xc4bcab, cap: 0xb8b0a0, seed: 121 });
}

/** Garden bench, chair and round table of grey wood on the flagstones. */
function furniture() {
  const GREY = 0xa89c8b, e = segment([265.1, FRONT], [EAST, FRONT], -1);
  const place = (u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
  const seat = (u, d, w) => {
    const y = place(u, d);
    for (let k = 0; k < 3; k++) fixtureBox(e, "timber", u, y + 0.44, d - 0.14 + k * 0.14, w, 0.035, 0.12, GREY);
    for (const h of [0.62, 0.76, 0.9]) fixtureBox(e, "timber", u, y + h, d - 0.24 - (h - 0.5) * 0.2, w, 0.1, 0.03, GREY);
    for (const s of [-0.42, 0.42]) {
      fixtureBox(e, "timber", u + w * s, y + 0.22, d, 0.07, 0.44, 0.36, GREY);
      beam("timber", e.at(u + w * s, y + 0.42, d - 0.2), e.at(u + w * s, y + 0.95, d - 0.33), 0.06, GREY);
    }
  };
  seat(0.35, 0.95, 1.05);
  seat(1.95, 0.75, 0.55);
  const y = place(1.2, 0.95), [x, , z] = e.at(1.2, 0, 0.95);
  for (let k = 0; k < 5; k++) box("timber", x - 0.24 + k * 0.12, y + 0.7, z, 0.11, 0.03, 0.58 - 0.09 * Math.abs(k - 2), 0, GREY);
  for (const [a, b] of [[-0.2, 0.2], [0.2, -0.2]]) beam("timber", [x + a, y, z - 0.15], [x + b, y + 0.68, z + 0.15], 0.045, GREY);
}
