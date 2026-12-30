// Barn 29 (plan and sources in world/barnRow.js): a broad roof over grey boards and rubble, its lower wing on the yard, the shed
// between it and the annexe.
import { color, mix, noise } from "../../core/utils.js";
import { barnAt as plan, TERRACE } from "../../world/barnRow.js";
import { ground } from "../../world/grids.js";
import { roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { beam } from "../primitives.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { annexeLocal, annexeRoof, SHEET } from "./boardAnnexe.js";
import { glazing } from "./rowHouse.js";

const { south, north, east, west } = planSides(plan, { across: [-3, 19], along: [-20, 2] });
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const local = (x, z) => [0.971 * (x + 67) - 0.239 * z, 0.239 * (x + 67) + 0.971 * z];
const ring = (...points) => points.map((p) => plan(...p)), foot = (u, v) => ground(...plan(u, v)) - 0.25;

const RIDGE = 9.42, WING = -0.15, W = 2.9, E = 16.9, N = -17.2, S = -9.0, FRONT = -1.55, STEP = -6.3, CHEEK = 4.2, MIDDLE = 11.0, END = 10.0;
const main = (u, v = 0) => (u < RIDGE ? 68.49 + 0.4104 * u : 75.897 - 0.3975 * u - 0.023 * v), wing = (u, v = 0) => 66.886 + 0.4208 * u - 0.007 * v, shed = (u) => 71.6 - 0.6385 * u;
const LIME = 0xc4bcab, RUBBLE = 0xb4ada0, BACKING = 0x5c4d42, OLD = [0x8c857b, 0x85654f], BROWN = [0x86695a, 0x925f48], SILVER = [0xc4b8a4, 0xb08a64];
const tones = (shade, k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 4.3));

/** Old boards on a dark backing, `low` and `high` levels of the plan coordinate; `holes` { a, b, y0, y1 }. */
function boards(f, a, b, low, high, tone, seed, { holes = [], cuts = [], depth = 0.02, width = 0.19 } = {}) {
  const level = (h) => (typeof h === "function" ? h : () => h), top = level(high), bottom = level(low);
  // Back from a place along the side to the plan: the map is a shift, either way.
  const way = Math.sign(f.map(1) - f.map(0)), back = (t) => way * (t - f.map(0));
  f.panel("timber", a, b, bottom, top, BACKING, holes, cuts);
  weatheredBoards(f.e, Math.min(f.map(a), f.map(b)), Math.max(f.map(a), f.map(b)), (t) => bottom(back(t)) - 0.03, (t) => top(back(t)) - 0.01, tone, {
    seed, width, depth, dry: 0.35, holes: holes.map((h) => [Math.min(f.map(h.a), f.map(h.b)), Math.max(f.map(h.a), f.map(h.b)), h.y0, h.y1]),
  });
}

function yardSide() {
  const f = west(WING), roof = (v) => wing(WING, v) - 0.06, door = { a: -8.75, b: -6.1, y0: 61.55, y1: 64.95, depth: 0.18, solid: true };
  f.panel("timber", S, -5.98, (v) => foot(WING - 0.3, v), 65.12, BACKING, [door]);
  boards(f, S, -5.98, 65.12, roof, BROWN, 29);
  // Two old leaves on their strap hinges, under a squared beam.
  const n = 14;
  for (let k = 0; k < n; k++) f.put("timber", mix(door.a, door.b, (k + 0.5) / n), 63.33 + 0.02 * noise(k * 9.1), -0.12, (door.b - door.a) / n - 0.008, 3.2, 0.045, tones(k % 5 ? 0x8a604b : 0x7d6a5c, k));
  for (const s of [-1, 1]) for (const y of [62.35, 64.35]) f.put("iron", (door.a + door.b) / 2 + s * 0.78, y, -0.09, 1.0, 0.05, 0.012, 0x2f2a26);
  f.put("timber", (door.a + door.b) / 2, 65.04, 0.03, 3.05, 0.2, 0.16, 0x9a9084);
  // Rubble pier, then stone under the boards as far as the corner.
  f.panel("stone", -5.98, -4.65, (v) => foot(WING - 0.3, v), 66.1, RUBBLE);
  boards(f, -5.98, -4.65, 66.1, roof, BROWN, 7);
  f.panel("stone", -4.65, FRONT, (v) => foot(WING - 0.3, v), 64.4, RUBBLE);
  boards(f, -4.65, FRONT, 64.4, roof, BROWN, 13);
  const g = north(S);
  g.panel("stone", WING, W, (u) => foot(u, S - 0.3), 64.4, RUBBLE);
  boards(g, WING, W, 64.4, (u) => wing(u, S) - 0.06, BROWN, 21);
}

/** Gable on the garden: fallen render at the foot, two tiers of boards, the hayloft left open on its beams. */
function gardenSide() {
  const f = south(FRONT), roof = (u) => wing(u, FRONT) - 0.06, SILL = 65.2, seam = (u) => 66.62 + 0.05 * u, loft = { a: 1.4, b: 3.2 };
  const window = { a: 0.85, b: 2.0, y0: 63.4, y1: 64.8, depth: 0.22 };
  f.panel("limed", WING, END, (u) => foot(u, FRONT + 0.3), SILL, LIME, [window]);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0xb9b3a4, bars: [1.42], depth: 0.18 });
  f.put("aged", 1.42, 63.36, 0.05, 1.35, 0.08, 0.14, 0xb5b0a4);
  boards(f, WING, END, SILL, seam, SILVER, 5, { depth: 0.05 });
  const head = (u) => wing(u, FRONT) - 0.3;
  boards(f, WING, loft.a, seam, roof, SILVER, 41);
  f.panel("timber", loft.a, loft.b, head, roof, 0x6b5648);
  // From here on the boards stand on the roof of the annexe.
  const JOINT = 8.26, annexe = (u) => annexeRoof(...annexeLocal(...plan(u, FRONT)));
  boards(f, loft.b, JOINT, seam, roof, SILVER, 57);
  boards(f, JOINT, END, annexe, roof, SILVER, 83);
  // The dark of the loft behind its opening, a rail and a raking strut across.
  south(FRONT - 1.6).panel("timber", loft.a - 0.6, loft.b + 0.6, seam, (u) => wing(u) - 0.1, 0x2b241f);
  for (const u of [loft.a, loft.b]) (u < 2 ? east(u) : west(u)).panel("timber", FRONT - 1.6, FRONT, seam(u), wing(u) - 0.12, 0x3a3029);
  f.put("timber", 2.3, seam(2.3) + 0.03, -0.75, 1.8, 0.05, 1.6, 0x3a3029);
  beam("timber", f.point(loft.a, 66.95, -0.1), f.point(loft.b, 67.6, -0.1), 0.13, 0x7d6656);
  for (const [k, u] of [0.1, 1.9, 4.2, 6.3].entries()) beam("timber", at(u, FRONT, wing(u) - 0.27), at(u, -0.62 - 0.08 * u, wing(u) - 0.27), 0.17, tones(0x6d5646, k), false, 0.2);
}

function mainWalls() {
  const under = (v) => (u) => main(u, v) - 0.06, stone = 66.4;
  // Behind the wing, on the yard.
  const f = west(W);
  f.panel("stone", N, S, (v) => foot(W - 0.3, v), stone, RUBBLE);
  boards(f, N, S, stone, main(W) - 0.06, BROWN, 3);
  // The big roof over the lower one: its front and its cheek.
  boards(south(-9.28), W, CHEEK, (u) => wing(u) - 0.01, under(-9.28), BROWN, 11);
  boards(west(CHEEK), -9.28, STEP, wing(CHEEK) - 0.01, main(CHEEK) - 0.06, BROWN, 15);
  boards(south(STEP), CHEEK, END, (u) => wing(u) - 0.01, under(STEP), BROWN, 19, { cuts: [RIDGE] });
  boards(south(STEP), END, MIDDLE, (u) => shed(u) - 0.01, under(STEP), BROWN, 23);
  boards(east(END), STEP, FRONT, shed(END) - 0.01, (v) => wing(END, v) - 0.06, BROWN, 27);
  boards(east(MIDDLE), S, STEP, shed(MIDDLE) - 0.01, (v) => main(MIDDLE, v) - 0.06, BROWN, 31);
  // North gable, east side over the roof of 149.
  const g = north(N);
  g.panel("stone", W, E, (u) => foot(u, N - 0.3), 67.6, RUBBLE);
  boards(g, W, E, 67.6, under(N), OLD, 37, { cuts: [RIDGE] });
  const e = east(E);
  e.panel("stone", N, S, (v) => foot(E + 0.3, v), 67.2, RUBBLE);
  boards(e, N, S, 67.2, (v) => main(E, v) - 0.06, BROWN, 43);
}

/** Wall on the paved terrace: rubble, a panel of old boards, a vent closed with a lattice. */
function terraceSide() {
  const f = south(S), roof = (u) => main(u, S) - 0.06, BOARDS = 15.24, SILL = 66.2, vent = { a: 13.74, b: BOARDS, y0: 64.45, y1: 66.05, depth: 0.45, reveal: 0x9b9486 };
  f.panel("stone", MIDDLE, BOARDS, (u) => foot(u, S + 0.3), SILL, 0xc0bbae, [vent]);
  f.panel("stone", BOARDS, E, (u) => foot(u, S + 0.3), roof, 0xc0bbae);
  boards(f, MIDDLE, BOARDS, SILL, roof, BROWN, 47, { depth: 0.05 });
  f.put("paint", (vent.a + vent.b) / 2, 65.25, -0.42, 1.5, 1.6, 0.012, 0x211d1a);
  f.put("timber", (vent.a + vent.b) / 2, 66.0, -0.14, 1.5, 0.2, 0.2, 0x4d3c32);
  const [w, h] = [vent.b - vent.a, 1.45], step = 0.15;
  for (const s of [-1, 1]) for (let k = 1; k * step < w + h; k++) {
    // Laths at 45 degrees, clipped to the opening.
    const t = k * step, p = t < h ? [0, t] : [t - h, h], q = t < w ? [t, 0] : [w, t - w], place = ([x, y]) => f.point(s > 0 ? vent.a + x : vent.b - x, vent.y0 + y, -0.06 - 0.012 * s);
    beam("timber", place(p), place(q), 0.012, 0x8f6d58, false, 0.032);
  }
  const zinc = 0x858a8c, pipe = [16.25, S + 0.09];
  beam("paint", at(...pipe, roof(16.25) - 0.1), at(...pipe, TERRACE + 0.02), 0.045, zinc, true);
}

/** Low roof between the barn and the annexe, its gable on the garden, its door on the terrace. */
function lowShed() {
  const E2 = 13.0, S2 = -2.9, WALL = 0xc3bcac, e = east(E2), s = south(S2), door = { a: -8.1, b: -7.2, y0: TERRACE, y1: 62.75, depth: 0.14, solid: true }, window = { a: 11.85, b: 12.4, y0: 62.45, y1: 63.1, depth: 0.15 };
  e.panel("plaster", S, S2, (v) => foot(E2 + 0.3, v), shed(E2) - 0.06, WALL, [door]);
  for (let k = 0; k < 7; k++) e.put("timber", mix(door.a, door.b, (k + 0.5) / 7), (door.y0 + door.y1) / 2, -0.11, 0.124, door.y1 - door.y0, 0.04, tones(0x8f6248, k));
  s.panel("plaster", END, E2, (u) => foot(u, S2 + 0.3), (u) => shed(u) - 0.06, WALL, [window]);
  glazing(s, window.a, window.b, window.y0, window.y1, { wood: 0xa8744c, bar: 0.05 });
  for (const [k, u] of [10.4, 11.6, E2 - 0.08].entries()) beam("timber", at(u, S2, shed(u) - 0.23), at(u, -2.5, shed(u) - 0.23), 0.12, tones(0xa8744c, k), false, 0.16);
  for (let k = 0; k <= 7; k++) { const v = mix(S + 0.4, -2.6, k / 7); beam("timber", at(E2, v, shed(E2) - 0.17), at(13.36, v, shed(13.36) - 0.17), 0.08, tones(0xa8744c, k + 5), false, 0.1); }
}

function roofs() {
  const uv = ([x, , z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.27]; }, wood = { fascia: 0x6b4d3c, timber: 0x6d5140, overhang: false };
  const piece = (height, ...points) => [ring(...points), (x, z) => height(...local(x, z)), "slate", SHEET], NORTH = -18.55, A = 3.9, B = 11.6, C = 17.7, P = -9.35, Q = -8.6;
  const south1 = (u) => -5.7 - 0.07 * (u - A);
  roofing([
    piece(main, [2.25, NORTH], [A, NORTH], [A, P], [1.35, P]),
    piece(main, [A, NORTH], [RIDGE, NORTH], [RIDGE, P], [A, P]),
    piece(main, [A, P], [RIDGE, P], [RIDGE, Q], [A, Q]),
    piece(main, [A, Q], [RIDGE, Q], [RIDGE, south1(RIDGE)], [A, south1(A)]),
    piece(main, [RIDGE, NORTH], [B, NORTH], [B, P], [RIDGE, P]),
    piece(main, [RIDGE, P], [B, P], [B, Q], [RIDGE, Q]),
    piece(main, [RIDGE, Q], [B, Q], [B, south1(B)], [RIDGE, south1(RIDGE)]),
    piece(main, [B, NORTH], [C, NORTH], [C, P], [B, P]),
    piece(main, [B, P], [C, P], [C, Q], [B, Q]),
  ], uv, wood);
  const verge = (u) => -0.53 - 0.082 * u, T = 4.3, H = -5.95;
  roofing([
    piece(wing, [-1.2, -9.55], [T, -9.55], [T, H], [-1.2, H]),
    piece(wing, [-1.2, H], [T, H], [T, verge(T)], [-1.2, verge(-1.2)]),
    piece(wing, [T, H], [END + 0.2, H], [END + 0.2, verge(END + 0.2)], [T, verge(T)]),
  ], uv, wood);
  roofing([piece(shed, [END, S], [13.4, S], [13.4, -2.45], [END, -2.45])], uv, { ...wood, fascia: 0xb0784c });
  beam("paint", at(RIDGE, NORTH, main(RIDGE) + 0.016), at(RIDGE, south1(RIDGE), main(RIDGE) + 0.016), 0.34, 0x596269, false, 0.03);
  // Rafters under the eaves of the yard, gutter and pipe.
  const tone = (k) => tones(0x6d5140, k), zinc = 0x858a8c, y = wing(-1.2) - 0.06;
  for (let k = 0; k <= 10; k++) { const v = mix(-9.25, -0.75, k / 10); beam("timber", at(WING, v, wing(WING) - 0.18), at(-1.15, v, wing(-1.15) - 0.18), 0.1, tone(k), false, 0.12); }
  for (let k = 0; k <= 9; k++) { const v = mix(NORTH + 0.15, -9.6, k / 9), end = mix(2.3, 1.42, k / 9); beam("timber", at(W, v, main(W) - 0.18), at(end, v, main(end) - 0.18), 0.1, tone(k + 20), false, 0.12); }
  for (let k = 0; k <= 10; k++) { const v = mix(NORTH + 0.15, S - 0.1, k / 10); beam("timber", at(E, v, main(E, v) - 0.18), at(C - 0.05, v, main(C - 0.05, v) - 0.18), 0.1, tone(k + 40), false, 0.12); }
  for (const [k, u] of [3.1, 6.2, RIDGE, 12.6, 16.7].entries()) beam("timber", at(u, N, main(u, N) - 0.25), at(u, NORTH + 0.05, main(u, NORTH) - 0.25), 0.18, tone(k + 60), false, 0.22);
  beam("paint", at(-1.26, -9.35, y), at(-1.26, verge(-1.2) - 0.05, y), 0.068, zinc, true);
  beam("paint", at(-1.24, -9.15, y - 0.05), at(WING - 0.1, -8.92, y - 0.75), 0.045, zinc, true);
  beam("paint", at(WING - 0.1, -8.92, y - 0.75), at(WING - 0.1, -8.92, ground(...plan(WING - 0.2, -8.92)) - 0.05), 0.045, zinc, true);
  beam("paint", at(1.29, -9.4, main(1.35) - 0.06), at(2.19, NORTH + 0.05, main(2.25) - 0.06), 0.068, zinc, true);
  beam("paint", at(C + 0.06, NORTH + 0.05, main(C, NORTH) - 0.06), at(C + 0.06, Q - 0.05, main(C, Q) - 0.06), 0.068, zinc, true);
}

export function addOldBarn() {
  yardSide();
  gardenSide();
  mainWalls();
  terraceSide();
  lowShed();
  roofs();
}
