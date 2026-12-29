// Chalet 72 (BD TOPO 334738770): white cellar storey, long red-brown boards lying on two floors, loggia hung in the south gable, wing with its own small
// balcony, deck round the south-east corner, low annex on the garden, raw concrete garage of 2025 set in the bank under its black felt, second garage of
// larch and glass under a long lean-to against the west side. East and south sides from three photographs of December 2026 (2 pixels of residual), north
// side and lean-to from the bend of the road at Christmas 2026 (photographs 131 and 132), roofs from the IGN LiDAR, plan from the PCRS.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { boulderAt, GARAGE, GARDEN, YARD } from "../../world/boulderYard.js";
import { getBuildingContext } from "../context.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, fixtureBox, flowerBox, object, openGlazing, plank, sawnBoard, setDoor, setWindow } from "../primitives.js";
import { roofWindow, skyward } from "../roofFittings.js";
import { PAN, snowStop, steelSheets } from "../steelSheets.js";
import { castSlab } from "../trough.js";
import { boarded, wood } from "./bendFarm.js";
import { addBoulderYard } from "./boulderYard.js";

const RENDER = 0xebe5d8, STEEL = 0x454d53, RIB = 0x525b61, RIDGE = 0x62686c, GUTTER = 0x3d4447, CONCRETE = 0xd6d2c6, BACKING = 0x33221a, TUBE = 0xc9cbc6;
const LYING = color(0xb8743a).multiplyScalar(1.95), UPRIGHT = color(0xa87a55).multiplyScalar(1.6), FRESH = color(0xe0a868).multiplyScalar(1.5), OLD = color(0x885a3a).multiplyScalar(1.75);
const FRAME = color(0xb87a45).multiplyScalar(1.45), GUARD = color(0xaa9c88).multiplyScalar(1.5), RAIL = color(0xa8683f).multiplyScalar(1.55), BEAM = color(0xcf9455).multiplyScalar(1.55), FASCIA = color(0xe0a864).multiplyScalar(1.5), VERGE = color(0x9c948c).multiplyScalar(2.1), NORTH = color(0xb8764a).multiplyScalar(2.2), FELT = 0x867b6c;

/** Main walls, front of the hung loggia, its opening and its back; annex on the garden; wing. */
const W = 0.9, E = 9.4, N = 1.2, S = 8.45, FRONT = 9.35, OPEN = [2.35, 7.6], BACK = 7.35, ANNEX = { w: 2.36, e: 7.83, n: -1.93 }, WING = { w: 0.75, e: 6.65, s: 11.5 };
/** Lean-to of the west garage: outer wall, eave, south wall, both ends of its roof. */
const SHELTER = { w: -2.27, eave: -2.45, s: 3.2, ends: [-2.15, 3.5] };
/** Levels: deck and first floor, loggia, balcony of the wing, top of the render. */
const DECK = 53.24, LOFT = 56.3, BALCONY = 51.6, BELT = 55.41, HANG = 56.05;

const main = (u) => 59.84 - (u < 5.1 ? 0.422 * (5.1 - u) : 0.439 * (u - 5.1)), annex = (u) => 59.01 - (u < 5.04 ? 0.404 * (5.04 - u) : 0.399 * (u - 5.04)), wing = (u) => 56 - (u < 3.82 ? 0.453 * (3.82 - u) : 0.446 * (u - 3.82));
const shelter = (u) => 55.55 + 0.371 * (u - SHELTER.eave), low = (u) => 52.75 - 0.515 * (W - u);
const under = (roof) => (u) => roof(u) - 0.12;
const kit = houseKit(boulderAt), point = (u, v, y) => { const [x, z] = boulderAt(u, v); return [x, y, z]; }, YAW = -Math.atan2(0.192, 0.981);
const white = [99, "plaster", RENDER], boards = [99, "timber", LYING, true];

/** Dark casing of a window or a door on its wall: head and two sides, thicker than the boards. */
function casing(e, u, foot, top, w, shade = OLD, { head = 0.17, side = 0.12, wide = 0.1 } = {}) {
  fixtureBox(e, "timber", u, top + head / 2, 0.035, w + 2 * side + 2 * wide, head, 0.07, shade);
  for (const s of [-1, 1]) fixtureBox(e, "timber", u + s * (w / 2 + side / 2), (foot + top) / 2, 0.03, side, top - foot, 0.06, shade);
}
/** Window from `foot` to `top`, `w` wide between the casings. */
function lights(e, u, foot, top, w, { door = false, frame = FRAME, cased = true } = {}) {
  openGlazing(e, u, (foot + top) / 2 - (door ? 0.03 : 0), w - 0.13, top - foot - (door ? 0.06 : 0.13), frame, door);
  if (cased) casing(e, u, door ? foot : foot - 0.06, top, w);
}
/** Roller shutter down in its reveal. */
function roller(e, u, foot, top, w, shade = 0xb9a888, batch = "timber") {
  const n = Math.round((top - foot) / 0.07);
  setWindow(e, u, (foot + top) / 2, w, top - foot, 0, 0.17, [() => {
    for (let k = 0; k < n; k++) fixtureBox(e, batch, u, foot + ((top - foot) * (k + 0.5)) / n, (batch === "timber" ? 0.04 : -0.06) + 0.008 * (k % 2), w, (top - foot) / n - 0.008, 0.03, batch === "timber" ? wood(shade, k) : shade);
  }, null]);
}

/** Dark pane with nothing hung behind it, from its corners [along the wall, level], `d` before the wall. */
function pane(e, corners, d, shade = 0x323b42) {
  const p = corners.map(([t, y]) => e.at(t, y, d)), uv = [[1.1, 0], [1.9, 0], [1.9, 0.8], [1.1, 0.8]], turn = e.normal[0] * e.along[1] - e.normal[1] * e.along[0] < 0;
  getBuildingContext().batches.glass.quad(...(turn ? p : p.reverse()), color(shade), turn ? uv : uv.reverse());
}

/**
 * Guard of the deck and of the balconies along `e`: three wide boards lying, two steel tubes, handrail on square posts. `posts`: their places; `shade`:
 * boards in the sun or weathered grey.
 */
function guard(e, a, b, floor, posts, shade, high = 0.98) {
  const u = (a + b) / 2, w = b - a;
  for (const [k, h] of [0.1, 0.275, 0.45].entries()) {
    // Boards butt on a post, one length or two.
    const joint = w > 4.5 ? [a, a + w * (k % 2 ? 0.62 : 0.38), b] : [a, b];
    for (let i = 1; i < joint.length; i++) fixtureBox(e, "timber", (joint[i - 1] + joint[i]) / 2, floor + h, 0.03, joint[i] - joint[i - 1] - 0.006, 0.15, 0.03, wood(shade, k * 2 + i));
  }
  for (const h of [0.64, 0.78]) beam("paint", e.at(a, floor + h, -0.02), e.at(b, floor + h, -0.02), 0.021, TUBE, true);
  fixtureBox(e, "timber", u, floor + high - 0.02, -0.01, w + 0.08, 0.04, 0.12, RAIL);
  for (const [k, p] of posts.entries()) fixtureBox(e, "timber", p, floor + (high - 0.04) / 2 - 0.1, -0.028, 0.08, high - 0.04 + 0.2, 0.08, wood(RAIL, k));
}

/** End of a purlin sawn to a swan's neck, 1 by 1, towards +x. */
function carved() {
  const ring = [[-0.5, 0.5], [0.5, 0.5], [0.46, 0.24], [0.24, 0.12], [0.1, -0.1], [0.02, -0.38], [-0.2, -0.5], [-0.5, -0.5]];
  return sawnBoard(new T.Shape(ring.map((p) => new T.Vector2(...p))));
}

function walls() {
  // East side: render to the deck and round the north windows, long boards beyond and above.
  const east = kit.wall([E, N], [E, S], 1, under(main), [[5.03 - N, [[BELT, "plaster", RENDER], boards]], [99, [[DECK - 0.02, "plaster", RENDER], boards]]], { foot: YARD - 0.4 }), v = (t) => t - N;
  lights(east, v(3.29), 54.42, 55.34, 1.65);
  lights(east, v(6.68), 54.27, 55.34, 1.08);
  // Sill board and its trough.
  fixtureBox(east, "timber", v(3.29), 54.3, 0.09, 2.03, 0.09, 0.18, OLD);
  flowerBox(east, v(3.32), 54.42, 0.1, 0.8, [0xd8d2c4, 0xe9e2d2], { box: 0x8b9298, kind: "heather", seed: 5 });
  fixtureBox(east, "timber", v(2.42), BELT + 0.07, 0.025, 2 * 2.6 - 0.02, 0.14, 0.05, OLD);
  // Front door: planks and a pane set on its corner, wide lintel.
  const [dv, sill, head] = [v(6.68), 50.56, 52.62];
  setWindow(east, dv, (sill + head) / 2, 0.92, head - sill, 0, 0.17, [() => {
    for (const s of [-1, 1]) fixtureBox(east, "timber", dv + s * 0.42, (sill + head) / 2, 0.1, 0.08, head - sill, 0.14, wood(OLD, s + 2));
    fixtureBox(east, "timber", dv, head - 0.04, 0.1, 0.76, 0.08, 0.14, OLD);
    for (let k = 0; k < 7; k++) fixtureBox(east, "timber", dv - 0.326 + 0.1087 * k, (sill + head) / 2 - 0.04, 0.06 + 0.004 * (k % 2), 0.106, head - sill - 0.08, 0.04, wood(OLD, k));
    fixtureBox(east, "timber", dv, sill + 0.14, 0.09, 0.72, 0.18, 0.02, OLD);
    const [x, , z] = east.at(dv, 0, 0.092);
    for (const [size, d, shade] of [[0.27, 0, OLD], [0.19, 0.008, 0x20262a]]) object(diamond(), size > 0.2 ? "timber" : "paint", x + d * east.normal[0], sill + 1.5, z + d * east.normal[1], size, size, 0.02, east.yaw, shade);
    beam("iron", east.at(dv + 0.3, sill + 0.92, 0.11), east.at(dv + 0.3, sill + 1.06, 0.11), 0.014, 0x8b8f90, true);
  }, null]);
  fixtureBox(east, "timber", dv, head + 0.08, 0.05, 1.14, 0.16, 0.1, OLD);

  // South: cellar storey, then the recess on the deck in fresh boards, under the hung loggia.
  const south = kit.wall([W, S], [E, S], -1, () => HANG + 0.1, all([DECK - 0.02, "plaster", RENDER], [99, "timber", FRESH, true]), { foot: YARD - 0.4 });
  lights(south, 8.08 - W, DECK + 0.03, 55.5, 1.4, { door: true, cased: false });
  casing(south, 8.08 - W, DECK, 55.5, 1.4, FRAME, { head: 0.14, side: 0.14, wide: 0 });

  // West side, over the low roof and the terrace.
  const west = kit.wall([W, N], [W, S], -1, under(main), all([BELT, "plaster", RENDER], boards));
  for (const t of [5.1, 7.3]) lights(west, t - N, 54.3, 55.3, 0.95);

  // North gable above and beside the annex.
  const north = kit.wall([W, N], [E, N], 1, under(main), all([BELT, "plaster", RENDER], [99, "timber", NORTH, true]), { ridge: 5.1, foot: YARD - 0.4 });
  fixtureBox(north, "timber", (ANNEX.e + E) / 2 - W, BELT + 0.07, 0.025, E - ANNEX.e - 0.02, 0.14, 0.05, OLD);

  annexWalls();
  wingWalls();
  loggia();
}

let lozenge = null;
const diamond = () => (lozenge ??= sawnBoard(new T.Shape([[0, -0.7], [0.7, 0], [0, 0.7], [-0.7, 0]].map((p) => new T.Vector2(...p)))));

/** Low annex on the garden. */
function annexWalls() {
  const skin = all([BELT, "plaster", RENDER], [99, "timber", NORTH, true]), level = { foot: GARDEN - 0.3 };
  const n = kit.wall([ANNEX.w, ANNEX.n], [ANNEX.e, ANNEX.n], 1, under(annex), skin, { ...level, ridge: 5.04 }), u = (s) => s - ANNEX.w;
  const e = kit.wall([ANNEX.e, ANNEX.n], [ANNEX.e, N], 1, under(annex), skin, level), w = kit.wall([ANNEX.w, ANNEX.n], [ANNEX.w, N], -1, under(annex), skin, level);
  for (const side of [n, e, w]) fixtureBox(side, "timber", side.len / 2, BELT + 0.12, 0.03, side.len + 0.05, 0.2, 0.06, wood(OLD, side === n ? 1 : 3));
  // Glazed door in dark joinery, white panel at its foot, its head under the beam.
  setWindow(n, u(3.41), 54.3, 0.62, 2.1, 0, 0.12, [() => {
    for (const s of [-1, 1]) fixtureBox(n, "timber", u(3.41) + s * 0.275, 54.3, 0.02, 0.07, 2.1, 0.06, 0x3a3d40);
    for (const y of [53.29, 53.76, 55.31]) fixtureBox(n, "timber", u(3.41), y, 0.02, 0.48, 0.07, 0.06, 0x3a3d40);
    pane(n, [[3.17, 53.79], [3.65, 53.79], [3.65, 55.28], [3.17, 55.28]].map(([t, y]) => [u(t), y]), 0.015);
  }, null]);
  fixtureBox(n, "paint", u(3.41), 53.52, -0.09, 0.48, 0.42, 0.02, 0xe6e3dc);
  for (const s of [-1, 1]) fixtureBox(n, "paint", u(3.41) + s * 0.36, 54.3, 0.012, 0.07, 2.2, 0.03, 0x34373a);
  fixtureBox(n, "timber", u(3.41), BELT + 0.02, 0.085, 1.06, 0.2, 0.05, wood(LYING, 4));
  fixtureBox(n, "paint", u(3.45), 55.86, 0.09, 0.2, 0.1, 0.06, 0xdedbd2);
  lights(e, 0.24 - ANNEX.n, 54.12, 55.35, 0.9);
}

/** Wing: cellar with the garage door on the yard, room and balcony above. */
function wingWalls() {
  const { w, e, s } = WING, skin = all(white), top = under(wing), level = { foot: YARD - 0.4 };
  const side = kit.wall([e, S], [e, s], 1, top, skin, level);
  // Wide door of red-brown planks under a heavy lintel.
  const [u, foot, head, wide] = [9.9 - S, YARD + 0.02, 51.44, 2.46];
  setWindow(side, u, (foot + head) / 2, wide, head - foot, 0, 0.24, [() => {
    for (const q of [-1, 1]) fixtureBox(side, "timber", u + q * (wide / 2 - 0.06), (foot + head) / 2, 0.14, 0.12, head - foot, 0.18, wood(OLD, q + 2));
    fixtureBox(side, "timber", u, head - 0.05, 0.14, wide - 0.24, 0.1, 0.18, OLD);
    const n = 16, step = (wide - 0.25) / n;
    for (let k = 0; k < n; k++) fixtureBox(side, "timber", u - (wide - 0.25) / 2 + step * (k + 0.5), (foot + head) / 2 - 0.05, 0.07 + 0.005 * (k % 2), step - 0.004, head - foot - 0.1, 0.04, wood(color(0x7a3f2c).multiplyScalar(1.3), k));
    for (const y of [foot + 0.4, head - 0.5]) for (const q of [-1, 1]) fixtureBox(side, "timber", u + q * wide * 0.225, y, 0.105, wide * 0.4, 0.12, 0.03, wood(0x7a3f2c, q + 3));
  }, null]);
  fixtureBox(side, "timber", u, head + 0.09, 0.05, wide + 0.36, 0.17, 0.1, OLD);

  const south = kit.wall([w, s], [e, s], -1, top, skin, { ...level, ridge: 3.82 }), at = (q) => q - w, floor = BALCONY + 0.03;
  // Two wide bays on the balcony: fixed panel and roller shutter, then the glazed door; painted lintel over both.
  roller(south, at(2.82), floor, 54.2, 1.22);
  setWindow(south, at(1.84), (floor + 54.2) / 2, 0.66, 54.2 - floor, 0, 0.17, [() => {
    for (let k = 0; k < 5; k++) fixtureBox(south, "timber", at(1.84) - 0.264 + 0.132 * k, (floor + 54.2) / 2, 0.05, 0.13, 54.2 - floor, 0.04, wood(RAIL, k));
  }, null]);
  openGlazing(south, at(5.1), (floor + 54.12) / 2, 1.6, 54.12 - floor - 0.05, color(0x8e5136).multiplyScalar(1.35), true);
  fixtureBox(south, "timber", at(5.1), (floor + 54.12) / 2, 0.02, 0.09, 54.12 - floor - 0.1, 0.05, color(0x8e5136).multiplyScalar(1.35));
  fixtureBox(south, "plaster", at(3.7), 54.33, 0.025, e - w - 0.02, 0.2, 0.05, RENDER);
  // Cellar: plank door and a window.
  setDoor(south, at(2.5), YARD + 0.02, 1.5, 2.1, wood(OLD, 2));
  openGlazing(south, at(4.9), 50.4, 0.8, 0.7, OLD);
  kit.wall([w, S], [w, s], -1, top, skin, level);

  // Balcony under the eaves, on joists.
  const [a, b, out] = [0.15, 6.3, 12.55], planks = 7;
  for (let k = 0; k < planks; k++) { const q = mix(s, out, (k + 0.5) / planks); plank("timber", point(a, q, BALCONY - 0.02), point(b, q, BALCONY - 0.02), (out - s) / planks - 0.008, 0.035, wood(GUARD, k)); }
  for (const t of [0.35, 1.5, 2.65, 3.8, 4.95, 6.1]) beam("timber", point(t, s - 0.1, BALCONY - 0.14), point(t, out - 0.03, BALCONY - 0.14), 0.1, wood(BEAM, t * 4 | 0), false, 0.18);
  const f = kit.side([a, out], [b, out], -1), l = kit.side([a, s], [a, out], -1), r = kit.side([b, s], [b, out], 1), sun = color(0xdcc090).multiplyScalar(1.4);
  fixtureBox(f, "timber", f.len / 2, BALCONY - 0.12, 0.015, f.len + 0.04, 0.2, 0.03, wood(FASCIA, 1));
  guard(f, 0, f.len, BALCONY, [0.05, 1.55, 3.05, 4.55, f.len - 0.05], sun);
  guard(l, 0.02, l.len - 0.04, BALCONY, [0.05], sun);
  guard(r, 0.02, r.len - 0.04, BALCONY, [0.05], GUARD);
}

/** Loggia hung in the south gable, upright boards on both sides of its opening. */
function loggia() {
  const top = under(main), [a, b] = OPEN, foot = HANG, high = (e0, dir) => (q) => main(e0 + dir * q) - 0.13, planks = { width: 0.17, spread: 0.34 }, upper = all([99, "paint", BACKING]);
  for (const [from, to, seed] of [[W, a, 3], [b, E, 9]]) {
    const f = kit.wall([from, FRONT], [to, FRONT], -1, top, upper, { foot });
    boarded(f, 0, f.len, () => foot - 0.04, high(from, 1), UPRIGHT, { ...planks, seed });
  }
  for (const [u, orient, seed] of [[W, -1, 15], [E, 1, 21]]) {
    const s = kit.wall([u, S], [u, FRONT], orient, top, upper, { foot });
    boarded(s, 0.02, s.len, () => foot - 0.04, high(u, 0), color(0x7f5842).multiplyScalar(1.6), { ...planks, seed });
  }
  // Inside: lying boards, glazed door to the attic, floor.
  const inner = all([99, "timber", FRESH, true]), floor = { foot: LOFT - 0.1 };
  kit.wall([a, BACK], [a, FRONT], 1, top, inner, floor);
  kit.wall([b, BACK], [b, FRONT], -1, top, inner, floor);
  const back = kit.wall([a, BACK], [b, BACK], -1, top, inner, { ...floor, ridge: 5.1 });
  lights(back, 5.1 - a, LOFT + 0.02, 58.35, 1.7, { door: true });
  for (let k = 0; k < 12; k++) { const q = mix(BACK, FRONT + 0.02, (k + 0.5) / 12); plank("timber", point(a, q, LOFT - 0.02), point(b, q, LOFT - 0.02), 0.162, 0.035, wood(GUARD, k)); }
  const f = kit.side([a, FRONT], [b, FRONT], -1), sun = color(0xdcc090).multiplyScalar(1.4);
  guard(f, 0, f.len, LOFT, [0.05, 1.75, 3.5, f.len - 0.05], sun, 1.05);
  // Edge beam and carved joists carrying the box.
  beam("timber", point(W, FRONT - 0.08, HANG - 0.02), point(E, FRONT - 0.08, HANG - 0.02), 0.16, wood(FASCIA, 2), false, 0.2);
  for (const [k, u] of [1.05, 2.3, 3.6, 4.9, 6.2, 7.5, 8.35, 9.25].entries()) beam("timber", point(u, S - 0.05, HANG - 0.21), point(u, FRONT + 0.12, HANG - 0.21), 0.14, wood(BEAM, k), false, 0.18);
  castUnder();
}

/** Boards under the box between its joists. */
function castUnder() {
  for (let k = 0; k < 5; k++) { const q = mix(S, FRONT - 0.16, (k + 0.5) / 5); plank("timber", point(W, q, HANG - 0.09), point(E, q, HANG - 0.09), 0.15, 0.03, wood(BEAM, k + 2)); }
}

/** Deck along the east side and round the corner to the wing. */
function deck() {
  const [north, out, end] = [2.67, 10.88, 11.4], sum = 0.145;
  for (let u = E + sum / 2, k = 0; u < out; u += sum, k++) plank("timber", point(u, north, DECK - 0.02), point(u, end, DECK - 0.02), sum - 0.008, 0.035, wood(GUARD, k * 3));
  for (let v = S + sum / 2, k = 0; v < end; v += sum, k++) plank("timber", point(WING.e, v, DECK - 0.02), point(E - 0.004, v, DECK - 0.02), sum - 0.008, 0.035, wood(GUARD, k * 3 + 1));
  const e = kit.side([out, north], [out, end], 1), s = kit.side([WING.e, end], [out, end], -1);
  guard(e, 0, e.len, DECK, [0.05, 1.9, 3.75, 5.55, 7.2, e.len - 0.05], GUARD);
  guard(s, 0.02, s.len - 0.04, DECK, [0.06, 1.45, 2.85], color(0xdcc090).multiplyScalar(1.4));
  // Fascia, gutter under the boards, joists seen from the yard, two brackets on the wall and a braced post.
  fixtureBox(e, "timber", (GARAGE.south - north + e.len) / 2 + 0.02, DECK - 0.18, 0.01, e.len - (GARAGE.south - north) - 0.05, 0.2, 0.04, FASCIA);
  fixtureBox(s, "timber", s.len / 2, DECK - 0.18, 0.01, s.len, 0.2, 0.04, wood(FASCIA, 3));
  for (const [a, b] of [[point(out + 0.09, GARAGE.south + 0.05, DECK - 0.11), point(out + 0.09, end + 0.1, DECK - 0.13)], [point(out + 0.09, end + 0.09, DECK - 0.13), point(WING.e, end + 0.09, DECK - 0.15)]]) beam("paint", a, b, 0.11, GUTTER, false, 0.09);
  for (let v = 6.6, k = 0; v < end; v += 0.6, k++) beam("timber", point(v < S ? E - 0.05 : WING.e - 0.05, v, DECK - 0.13), point(out - 0.03, v, DECK - 0.13), 0.09, wood(BEAM, k), false, 0.17);
  beam("timber", point(out - 0.35, GARAGE.south + 0.02, DECK - 0.31), point(out - 0.35, end - 0.34, DECK - 0.31), 0.16, BEAM, false, 0.18);
  const v = 8.05;
  plank("timber", point(E + 0.08, v, 51.88), point(E + 0.08, v, 52.84), 0.14, 0.14, BEAM);
  beam("timber", point(E + 0.08, v, 51.88), point(E + 0.08, v, DECK - 0.4), 0.15, BEAM, false, 0.15);
  beam("timber", point(E + 0.12, v, 52.02), point(out - 0.35, v, DECK - 0.42), 0.15, BEAM, false, 0.17);
  const [pu, pv, soil] = [out - 1.7, end - 0.25, YARD - 0.1];
  beam("timber", point(pu, pv, soil), point(pu, pv, DECK - 0.4), 0.17, wood(BEAM, 1), false, 0.17);
  for (const q of [-1, 1]) beam("timber", point(pu + 0.05 * q, pv, 51.95), point(pu + 0.85 * q, pv, DECK - 0.4), 0.13, wood(BEAM, q + 4), false, 0.13);
  beam("timber", point(WING.e, pv, DECK - 0.31), point(out - 0.04, pv, DECK - 0.31), 0.16, wood(BEAM, 2), false, 0.18);

  // Landing before the front door, steel treads down to the yard along the concrete wall.
  const g = GARAGE.south, [edge, foot] = [E + 0.95, E + 2.25], level = 50.54, n = 6;
  castSlab(point, [[E, S - 0.05], [edge, S - 0.05], [edge, g + 0.02], [E, g + 0.02]], () => level, level - 0.16, CONCRETE, 2);
  for (const q of [S - 0.12]) beam("timber", point(edge - 0.1, q, YARD - 0.1), point(edge - 0.1, q, level - 0.1), 0.12, OLD, false, 0.12);
  for (let k = 1; k < n; k++) { const u = mix(edge, foot, (k - 0.5) / (n - 1)), y = mix(level, YARD, k / n), [x, z] = boulderAt(u, g + 0.52); box("paint", x, y - 0.02, z, 0.27, 0.04, 0.88, YAW, 0xa9aca8); }
  for (const q of [g + 0.07, g + 0.97]) plank("paint", point(edge - 0.02, q, level - 0.16), point(foot + 0.12, q, YARD + 0.02), 0.04, 0.2, 0x565c5e);
  const rail = (u, y) => point(u, g + 0.99, y);
  beam("iron", rail(edge, level + 0.92), rail(foot, YARD + 0.98), 0.02, 0x4d5355, true);
  for (const t of [0, 0.5, 1]) beam("iron", rail(mix(edge, foot, t), mix(level, YARD + 0.05, t) - 0.05), rail(mix(edge, foot, t), mix(level + 0.92, YARD + 0.98, t)), 0.018, 0x4d5355, true);
  beam("iron", rail(edge, level + 0.92), point(edge, S - 0.12, level + 0.92), 0.02, 0x4d5355, true);
  for (const h of [0.35, 0.63]) beam("iron", rail(edge, level + h), point(edge, S - 0.12, level + h), 0.012, 0x4d5355, true);
  beam("iron", point(edge, S - 0.12, level - 0.05), point(edge, S - 0.12, level + 0.92), 0.018, 0x4d5355, true);
}

/** Garage of raw concrete in the bank: joints of the formwork, sectional door at the back of its reveal, black felt level with the garden. */
function garage() {
  const { south, east } = GARAGE, top = 53.22, face = [99, "aged", CONCRETE], cast = () => top + 0.05;
  const [u, foot, head, w] = [13.1 - E, YARD + 0.02, 52.3, 2.72], deep = 0.42, sides = [E + u - w / 2, E + u + w / 2];
  const s = kit.wall([E, south], [east, south], -1, cast, [[u - w / 2, [face]], [u + w / 2, [[head, null], face]], [99, [face]]], { foot: YARD - 0.5 }), e = kit.wall([east, -5.42], [east, south], 1, cast, all(face), { foot: (_u, v) => (v > 3 ? 48.7 : 50.2) });
  // Reveal: two sides and a soffit, the panels of the door behind.
  const inner = all([head + 0.02, "aged", CONCRETE]), rows = 5, tall = (head - foot) / rows, [x, z] = boulderAt(E + u, south - deep - 0.02);
  kit.wall([sides[0], south - deep], [sides[0], south], 1, () => head + 0.05, inner, { foot: YARD - 0.3 });
  kit.wall([sides[1], south - deep], [sides[1], south], -1, () => head + 0.05, inner, { foot: YARD - 0.3 });
  plank("aged", point(sides[0], south - deep / 2, head + 0.02), point(sides[1], south - deep / 2, head + 0.02), deep, 0.04, CONCRETE);
  for (let k = 0; k < rows; k++) box("paint", x, foot + tall * (k + 0.5), z, w, tall - 0.012, 0.04, YAW, wood(0xaea48f, 3 + (k % 2)));
  box("paint", x, (foot + head) / 2, z, w, head - foot, 0.02, YAW, 0x5c574c);
  for (const q of [-1, 1]) { const [a, b] = boulderAt(E + u + q * (w / 2 - 0.03), south - deep + 0.02); box("paint", a, (foot + head) / 2, b, 0.06, head - foot, 0.04, YAW, 0x4a4e4e); }
  const joint = (edge, a, b, y0, y1) => fixtureBox(edge, "paint", (a + b) / 2, (y0 + y1) / 2, 0.001, Math.max(0.014, b - a), Math.max(0.014, y1 - y0), 0.006, 0x86857e);
  for (const y of [50.55, 51.85]) { joint(e, 0.4, e.len, y, y); joint(s, 0, u - w / 2, y, y); joint(s, u + w / 2, s.len, y, y); }
  for (const t of [2.4, 5.1, 7.8]) joint(e, t, t, 50.5, top - 0.05);
  joint(s, 1.15, 1.15, YARD, top - 0.05);
  // Black felt on the slab, laid in strips along the garden as far as both walls of the house, turned up at the edge; the wall goes on under it.
  const felt = top + 0.06, start = -5.42, strips = 12, joints = Array.from({ length: strips + 1 }, (_, k) => mix(start, south + 0.02, k / strips));
  for (let k = 0; k < strips; k++) for (const [v0, v1] of joints[k] < N && joints[k + 1] > N ? [[joints[k], N], [N, joints[k + 1]]] : [[joints[k], joints[k + 1]]]) {
    const from = v1 <= N ? (v0 >= ANNEX.n - 0.3 ? ANNEX.e : 8.05) : E, tone = color(FELT).multiplyScalar(0.86 + 0.3 * (((k * 5) % 7) / 6));
    // Each strip lies on the next one down: a lap of half a centimetre.
    const a = point(from, v0, felt + 0.005), b = point(east + 0.05, v0, felt + 0.005), c = point(east + 0.05, v1, felt), d = point(from, v1, felt);
    getBuildingContext().batches.asphalt.quad(...skyward([a, b, c, d]), tone);
  }
  for (const [a, b] of [[[8.05, start], [east + 0.05, start]], [[east + 0.05, start], [east + 0.05, south + 0.02]], [[E, south + 0.02], [east + 0.05, south + 0.02]]]) plank("paint", point(...a, felt - 0.1), point(...b, felt - 0.1), 0.03, 0.22, 0x2a2b2c);
  beam("paint", point(12.4, 2.6, felt), point(12.4, 2.6, felt + 0.42), 0.035, 0x2a2b2c, true);
}

/** Garage of larch under the lean-to: door of lying boards and roller shutter side by side below a beam, dark panes up to the rafters above it. */
function westSide() {
  const { w, s } = SHELTER, n = ANNEX.n, sill = GARDEN + 0.08, top = (u) => shelter(u) - 0.13, larch = color(0xb4783e).multiplyScalar(2.05), sunny = color(0xb8743a).multiplyScalar(1.45), beamed = (k) => wood(larch, k);
  const [low0, head] = [54.97, 55.2], f = kit.wall([w, n], [ANNEX.w, n], 1, top, all([sill, "aged", CONCRETE], [head - 0.05, "timber", larch, true], [99, null]), { foot: GARDEN - 0.4 }), at = (u) => u - w;
  // Uprights, beam and rafter; both panes behind them.
  const bays = [[at(-2.02), at(0.86)], [at(1.12), at(2.06)]];
  for (const [k, [a, b]] of [[0, at(-2.02)], [at(0.86), at(1.12)], [at(2.06), f.len]].entries()) fixtureBox(f, "timber", (a + b) / 2, (sill + top(w + (a + b) / 2) - 0.1) / 2, 0.02, b - a, top(w + (a + b) / 2) - 0.1 - sill, 0.16, beamed(k));
  fixtureBox(f, "timber", f.len / 2, (low0 + head) / 2, 0.035, f.len, head - low0, 0.17, beamed(4));
  for (const [a, b] of [[-0.08, f.len / 2], [f.len / 2, f.len]]) beam("timber", f.at(a, top(w + a) - 0.12, 0.03), f.at(b, top(w + b) - 0.12, 0.03), 0.15, beamed(6), false, 0.22);
  for (const [a, b] of bays) pane(f, [[a, head], [b, head], [b, top(w + b) - 0.2], [a, Math.max(head + 0.01, top(w + a) - 0.2)]], -0.04);
  const [du, wide] = [at(1.64), 0.84];
  setWindow(f, du, (sill + low0) / 2, wide, low0 - sill, 0, 0.12, [() => {
    const rows = 9, step = (low0 - 0.04 - sill) / rows;
    for (const q of [-1, 1]) fixtureBox(f, "timber", du + q * (wide / 2 - 0.03), (sill + low0) / 2, 0.08, 0.06, low0 - sill, 0.1, beamed(q + 2));
    for (let k = 0; k < rows; k++) fixtureBox(f, "timber", du, sill + step * (k + 0.5), 0.055 + 0.004 * (k % 2), wide - 0.12, step - 0.004, 0.035, wood(color(0xc67c3e).multiplyScalar(2.15), k * 3));
    fixtureBox(f, "iron", du - 0.33, sill + 0.98, 0.1, 0.05, 0.2, 0.03, 0x2c2e30);
  }, null]);
  roller(f, (bays[0][0] + bays[0][1]) / 2, sill, low0, bays[0][1] - bays[0][0], 0x46565f, "paint");

  // Outer side and valley side: lying boards on a low sill of concrete, a window in the long wall.
  const skin = all([sill, "aged", CONCRETE], [99, "timber", sunny, true]), side = kit.wall([w, n], [w, s], -1, top, skin, { foot: (_u, v) => (v > 3 ? 51.3 : 51.6) });
  kit.wall([w, s], [W, s], -1, top, skin, { foot: (u) => low(u) - 0.12 });
  lights(side, side.len / 2, 54.05, 54.85, 1.3);
  for (const t of [0.09, side.len - 0.09]) fixtureBox(side, "timber", t, (sill + top(w)) / 2 - 0.03, 0.02, 0.18, top(w) - sill - 0.06, 0.06, wood(sunny, t > 1 ? 2 : 5));
  // Low pickets across the passage between the palisade and the meadow.
  const g = kit.side([-1.98, -4.45], [-0.42, -6.1], 1), pales = 9;
  const level = (u) => { const [x, , z] = g.at(u, 0, 0); return ground(x, z); };
  for (const h of [0.2, 0.66]) beam("timber", g.at(0, level(0) + h, -0.03), g.at(g.len, level(g.len) + h, -0.03), 0.035, wood(OLD, 3), false, 0.08);
  for (let k = 0; k < pales; k++) { const u = g.len * ((k + 0.5) / pales); fixtureBox(g, "timber", u, level(u) + 0.46, 0.005, 0.14, 0.86, 0.022, wood(color(0x9c948a).multiplyScalar(2.2), k)); }

  // Store: weathered boards from the ground to the roof, door on the yard.
  const a = 3.32, b = 11.05, eave = under(low), old = color(0x7c6a58).multiplyScalar(1.3), backing = all([99, "paint", BACKING]);
  const long = kit.wall([-2.2, a], [-2.2, b], -1, eave, backing), end = kit.wall([-2.2, b], [WING.w, b], -1, eave, backing);
  const soil = (edge) => (q) => { const [x, , z] = edge.at(q, 0, 0.1); return ground(x, z) + 0.03; };
  boarded(long, 0, long.len, soil(long), () => low(-2.2) - 0.13, old, { width: 0.19, seed: 33 });
  const door = [1.05, 1.98];
  boarded(end, 0, end.len, soil(end), (q) => low(-2.2 + q) - 0.13, old, { width: 0.19, seed: 37 }, [[...door, YARD - 0.2, 51.05]]);
  setDoor(end, (door[0] + door[1]) / 2, YARD + 0.02, door[1] - door[0], 1.95, wood(old, 2));
}

function roofs() {
  const plan = (points) => points.map((p) => boulderAt(...p)), across = (x, z) => 0.981 * (x - 92) + 0.192 * (z - 40), depth = (x, z) => 0.981 * (z - 40) - 0.192 * (x - 92), on = (g) => (x, z) => g(across(x, z));
  const down = ([x, , z]) => [depth(x, z) / 1.6, across(x, z) / 1.6], look = { fascia: 0xa38a6a, timber: 0xb5834f, gutters: GUTTER }, near = (value, target) => Math.abs(value - target) < 0.03;
  const [w, e, n, s] = [-0.28, 10.43, -0.05, 9.75];
  const slopes = (g, west, crest, east, a, b) => [[plan([[west, a], [crest, a], [crest, b], [west, b]]), on(g), "paint", STEEL], [plan([[crest, a], [east, a], [east, b], [crest, b]]), on(g), "paint", STEEL]];
  roofing(slopes(main, w, 5.1, e, n, s), down, look);
  const against = (v) => (p, q) => near(depth(p[0], p[2]), v) && near(depth(q[0], q[2]), v);
  roofing(slopes(annex, 1.25, 5.04, 9, -3.24, N - 0.01), down, { ...look, skip: against(N - 0.01) });
  // Wing: its east slope stops at the wall above the deck, then runs out to the eave.
  roofing([[plan([[-0.33, S + 0.01], [3.82, S + 0.01], [3.82, 12.65], [-0.33, 12.65]]), on(wing), "paint", STEEL], [plan([[3.82, S + 0.01], [6.95, S + 0.01], [6.95, 11.05], [3.82, 11.05]]), on(wing), "paint", STEEL], [plan([[3.82, 11.05], [6.95, 11.05], [7.54, 11.05], [7.54, 12.65], [3.82, 12.65]]), on(wing), "paint", STEEL]], down, { ...look, skip: against(S + 0.01) });
const [g0, g1] = SHELTER.ends, wall = [ANNEX.w - 0.01, W - 0.01];
  roofing([[plan([[SHELTER.eave, g0], [wall[0], g0], [wall[0], N - 0.01], [SHELTER.eave, N - 0.01]]), on(shelter), "paint", STEEL], [plan([[SHELTER.eave, N - 0.01], [wall[1], N - 0.01], [wall[1], g1], [SHELTER.eave, g1]]), on(shelter), "paint", STEEL]], down, { ...look, skip: (p, q) => against(N - 0.01)(p, q) || wall.some((u) => near(across(p[0], p[2]), u) && near(across(q[0], q[2]), u)) });
  roofing([[plan([[-2.42, s2()], [WING.w - 0.01, s2()], [WING.w - 0.01, 11.25], [-2.42, 11.25]]), on(low), "paint", STEEL]], down, { ...look, skip: (p, q) => near(across(p[0], p[2]), WING.w - 0.01) && near(across(q[0], q[2]), WING.w - 0.01) });

  // Ribs of the sheets, slope by slope from the ridge down.
  const ribs = { cap: RIB, stops: Infinity };
  for (const [g, crest, west, east, from, to] of [[main, 5.1, w, () => e, n, s], [annex, 5.04, 1.25, () => 9, -3.24, N - 0.04], [wing, 3.82, -0.33, (v) => (v < 11.05 ? 6.95 : 7.54), S + 0.04, 12.65]]) {
    steelSheets((d, v, h) => point(crest - d, v, g(crest - d) + h), () => crest - west, from, to, { ...ribs, turned: true });
    steelSheets((d, v, h) => point(crest + d, v, g(crest + d) + h), (v) => east(v) - crest, from, to, ribs);
  }
  for (const [g, crest, eave, from, to] of [[shelter, wall[0], SHELTER.eave, g0, N - 0.04], [shelter, wall[1], SHELTER.eave, N, g1], [low, WING.w, -2.42, 3.24, 11.25]]) steelSheets((d, v, h) => point(crest - d, v, g(crest - d) + h), () => crest - eave, from, to, { ...ribs, turned: true });

  // Verges: a folded black edge over two boards, grey in the north, pale in the south; ridges.
  const verge = (g, v, a, b, out, larch = null) => {
    plank("paint", point(a, v + out * 0.025, g(a) + 0.005), point(b, v + out * 0.025, g(b) + 0.005), 0.06, 0.1, larch ? 0x59636a : out > 0 ? 0xb9bcb2 : 0x3a4146);
    if (out > 0 || larch) plank("timber", point(a, v + out * 0.014, g(a) - 0.14), point(b, v + out * 0.014, g(b) - 0.14), 0.035, 0.2, larch ?? FASCIA);
    else for (const [k, h] of [0.115, 0.262].entries()) plank("timber", point(a, v + out * (0.022 - 0.012 * k), g(a) - h), point(b, v + out * (0.022 - 0.012 * k), g(b) - h), 0.032, 0.14, wood(VERGE, k * 3 + (a > b ? 1 : 0)));
  };
  for (const [g, crest, west, east, ends] of [[main, 5.1, w, e, [[n, -1], [s, 1]]], [annex, 5.04, 1.25, 9, [[-3.24, -1]]], [wing, 3.82, -0.33, 7.54, [[12.65, 1]]]]) for (const [v, out] of ends) { verge(g, v, west, crest, out); verge(g, v, east, crest, out); }
  verge(shelter, g0, SHELTER.eave, 1.32, -1, color(0xb4783e).multiplyScalar(2.05));
  verge(shelter, g1, SHELTER.eave, wall[1], 1, color(0xb8743a).multiplyScalar(1.45));
  for (const [g, u, a, b] of [[main, 5.1, n, s], [annex, 5.04, -3.24, N - 0.02], [wing, 3.82, S + 0.02, 12.65]]) for (const q of [-1, 1]) plank("paint", point(u + 0.085 * q, a, g(u) - 0.012), point(u + 0.085 * q, b, g(u) - 0.012), 0.19, 0.012, RIDGE);

  // Purlins, their south ends carved.
  const swan = carved(), yaw = -Math.atan2(0.981, -0.192);
  const purlin = (g, u, a, b, k) => {
    const y = g(u) - 0.29, [x, z] = boulderAt(u, b + 0.17);
    beam("timber", point(u, a, y), point(u, b, y), 0.17, wood(BEAM, k), false, 0.24);
    object(swan, "timber", x, y, z, 0.34, 0.24, 0.17, yaw, wood(BEAM, k));
  };
  for (const [k, u] of [2.55, 5.1, 7.7].entries()) purlin(main, u, BACK - 0.05, s - 0.42, k);
  for (const [k, u] of [1.55, 3.82, 5.95].entries()) purlin(wing, u, WING.s - 0.1, 12.24, k + 2);
  for (const u of [2.5, 5.04, 7.65]) beam("timber", point(u, ANNEX.n + 0.05, annex(u) - 0.29), point(u, -3.1, annex(u) - 0.29), 0.17, wood(BEAM, 3), false, 0.24);
  swan.dispose();
  // Rafters seen from below in the two south gables.
  for (const [g, crest, west, east, rows] of [[main, 5.1, w, e, [7.75, 8.35, 8.95, 9.55]], [wing, 3.82, -0.33, 7.54, [11.65, 12.1, 12.5]]]) for (const [k, v] of rows.entries()) for (const end of [west, east]) plank("timber", point(end + 0.1 * Math.sign(crest - end), v, g(end) - 0.13), point(crest, v, g(crest) - 0.13), 0.08, 0.09, wood(BEAM, k + 1));

  const place = (v, u, y) => point(u, v, y), stops = (g, crest, ends, lines) => {
    // One stop in every pan, a hand higher in every other one.
    for (const line of lines) for (let k = Math.ceil(ends[0] / PAN), s = Math.sign(line - crest); (k + 1) * PAN < ends[1]; k++) snowStop((d, v, h) => place(v, crest + s * d, g(crest + s * d) + h), k * PAN + 0.05, (k + 1) * PAN - 0.05, Math.abs(line - crest) - 0.12 * Math.abs(k % 2), color(0x7d878c), color(0x23272a), s < 0);
  };
  stops(main, 5.1, [n + 0.3, s - 0.4], [0.15, 1.25, 2.4, 3.6, 6.35, 7.15, 7.95, 8.75, 9.5, 10.1]);
  stops(annex, 5.04, [-3, N - 0.4], [1.65, 2.8, 7.4, 8.55]);
  stops(wing, 3.82, [S + 0.3, 12.35], [0.1, 1.3, 5.2, 6.35]);
  stops(shelter, 5, [g0 + 0.2, N - 0.4], [-2.05, -1.05, -0.05, 0.95]);
  stops(shelter, 5, [N + 0.2, g1 - 0.4], [-2.05, -1.05, -0.05]);

  // Chimneys rendered grey, three flags spaced one above the other.
  for (const [u, v] of [[6.2, 7.55], [6.1, 1.5]]) {
    const [x, z] = boulderAt(u, v);
    box("plaster", x, 59.8, z, 0.5, 1.5, 0.5, YAW, 0x8f887c);
    box("paint", x, 60.6, z, 0.74, 0.1, 0.74, YAW, 0xa39b8c);
    for (const [k, y] of [60.73, 60.83, 60.93].entries()) box("paint", x, y, z, 0.6 - 0.04 * k, 0.045, 0.6 - 0.04 * k, YAW, 0x8d8577);
    box("paint", x, 60.79, z, 0.4, 0.28, 0.4, YAW, 0x2e2b28);
  }
  for (const [u, v] of [[8.25, 3], [8.25, 6.1], [1.65, 6]]) roofWindow(boulderAt, u, v, main, 0.95, 0.8);
  roofWindow(boulderAt, 3.45, -0.55, annex, 0.8, 0.8);

  // Rain pipes: gutter to wall, then down to the lower roof or the ground.
  const pipe = (shade, ...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.043, shade, true); };
  const soil = (u, v) => { const [x, z] = boulderAt(u, v); return ground(x, z) - 0.05; };
  pipe(GUTTER, point(e, 0.9, main(e) - 0.15), point(E + 0.09, 1.8, 57.05), point(E + 0.09, 1.8, DECK));
  pipe(GUTTER, point(9, -1.85, annex(9) - 0.15), point(ANNEX.e + 0.09, -1.85, 56.9), point(ANNEX.e + 0.09, -1.85, soil(ANNEX.e + 0.09, -1.85)));
  // West gutters: short bends on to the lean-to, whose own pipe goes down its corner.
  pipe(GUTTER, point(w - 0.05, 0.35, main(w) - 0.15), point(w - 0.05, 0.35, main(w) - 0.34), point(w - 0.32, 0.35, main(w) - 0.55), point(w - 0.32, 0.35, shelter(w - 0.32) + 0.05));
  pipe(GUTTER, point(1.2, -1.6, annex(1.25) - 0.15), point(1.2, -1.6, shelter(1.2) + 0.05));
  pipe(GUTTER, point(SHELTER.eave - 0.05, 3.1, 55.4), point(SHELTER.w - 0.08, 3.1, 55.05), point(SHELTER.w - 0.08, 3.1, soil(SHELTER.w - 0.08, 3.1)));
  pipe(0xd9cfb9, point(-0.33, 11.42, wing(-0.33) - 0.15), point(WING.w - 0.09, 11.42, 53.6), point(WING.w - 0.09, 11.42, soil(WING.w - 0.09, 11.42)));
  pipe(0xd9cfb9, point(7.5, 11.46, wing(7.5) - 0.15), point(WING.e + 0.09, 11.47, 53.75), point(WING.e + 0.09, 11.47, soil(WING.e + 0.09, 11.47)));
}
const s2 = () => 3.22;

export function addBoulderChalet() {
  walls();
  deck();
  garage();
  westSide();
  roofs();
  addBoulderYard();
}
