// Saint-Joseph chapel of the Villard with the hut of old planks on its west side, the wood shed on its east one and the wall of the meadow along the lane
// (BD TOPO 334738825). Roofs from the IGN LiDAR; fronts measured on the panoramas okPx8e, RhUU0z, K6VuW5, duNlDw and _gWUoN (October 2024). The strings of
// lights and the cabinets of the networks are left out; the north side stands against barn 57.
import { color, mix, noise, smooth } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { CHAPEL_LANE_WALL, villardChapelAt } from "../../world/villardChapel.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { climber } from "../facades/helpers.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { ball, beam, plank, profile, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets } from "../rustySheets.js";
import { signBoard } from "../signBoards.js";
import { rock, squaredRubble } from "../stonework.js";
import { castSlab } from "../trough.js";
import { oldPlanks } from "./oldPlanks.js";

const W = 0.75, E = 5.55, RIDGE = 3.2, FRONT = 0.78, EAVES = [-0.1, 6.34], PITCH = [0.325, 0.365], DOOR = { a: 2.63, b: 3.57 }, SILL = -8.54, HEAD = -6.71;
const LIME = 0xf5e8c9, GALVANISED = 0x9fa6a4, OLD = color(0x5e3a28).multiplyScalar(1.45);
const at = (u, v, y) => { const [x, z] = villardChapelAt(u, v); return [x, y, z]; };
/** South front of barn 57, against which the three roofs stop. */
const barn = (u) => -5.86 + 0.228 * u;
const roof = (u, v) => -4.2 - 0.02 * (v + 2.9) - (u < RIDGE ? PITCH[0] * (RIDGE - u) : PITCH[1] * (u - RIDGE));
const soil = (u, v) => ground(...villardChapelAt(u, v));
const f = planSides(villardChapelAt, { across: [W, E], along: [-6, 0] });
const tone = (hex, k) => color(hex).multiplyScalar(k);

/** Lime render, worn off the cement along the ground. */
const lime = (foot) => (t, y) => {
  const bare = smooth(0.42, 0.06, y - foot(t) + 0.16 * Math.sin(t * 5.3) * Math.sin(t * 2.1 + 1));
  return color(LIME).lerp(color(0xa79c86), 0.75 * bare).multiplyScalar(0.96 + 0.05 * Math.sin(t * 1.7 + y * 1.1));
};

function walls() {
  const front = f.south(0), foot = (u) => soil(u, 0.15) - 0.3, under = (u, v) => roof(u, v) - 0.09, dark = 0x2a2621;
  const fan = Array.from({ length: 13 }, (_, k) => { const t = k / 6 - 1; return [3.1 + 0.46 * t, HEAD + 0.36 + 0.39 * Math.sqrt(Math.max(0, 1 - t * t))]; });
  const door = { ...DOOR, y0: SILL, y1: HEAD, depth: 0.16, solid: true }, light = { a: 2.64, b: 3.56, y0: HEAD + 0.36, y1: HEAD + 0.75, arch: fan, depth: 0.2 };
  const slits = [[1.62, 1.94], [4.38, 4.7]].map(([a, b]) => ({ a, b, y0: HEAD - 0.62, y1: HEAD - 0.03, depth: 0.2 }));
  front.panel("plaster", W, E, foot, (u) => under(u, 0), LIME, [door, light, ...slits], [RIDGE], lime((u) => soil(u, 0.15)));
  for (const [side, u, n] of [[f.west(W), W, barn(W)], [f.east(E), E, barn(E)]]) side.panel("plaster", n, 0, (v) => soil(u, v) - 0.35, (v) => under(u, v), LIME, [], [], lime((v) => soil(u + (u > 3 ? 0.2 : -0.2), v)));

  // Door of level planks, pale with age, one handle, its little notice.
  const rows = 9, high = (HEAD - SILL) / rows;
  front.put("paint", 3.1, (SILL + HEAD) / 2, -0.17, 0.94, HEAD - SILL, 0.02, 0x3b342a);
  for (let k = 0; k < rows; k++) front.put("timber", 3.1, SILL + high * (k + 0.5), -0.138 + 0.004 * (k % 2), 0.935, high - 0.008, 0.045, tone(0xe6d6b2, 1.45 + 0.35 * noise(k * 4.7)));
  front.put("iron", 2.8, SILL + 0.92, -0.1, 0.025, 0.15, 0.03, 0x4a453c);
  front.put("paint", 3.1, SILL + 1.13, -0.112, 0.13, 0.08, 0.008, 0x2c2b28);
  // Fanlight: laths and netting before the dark nave.
  for (const h of [light, ...slits]) front.put("paint", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, -0.21, h.b - h.a + 0.02, h.y1 - h.y0 + 0.02, 0.012, dark);
  for (const [u, y] of [[2.76, HEAD + 0.6], [3.1, HEAD + 0.74], [3.44, HEAD + 0.6]]) beam("timber", front.point(3.1, HEAD + 0.37, -0.17), front.point(u, y, -0.17), 0.026, tone(0x9b8a6c, 1.3));
  // Slits: iron bars; an old brace stands across the right one.
  for (const { a, b, y0, y1 } of slits) {
    for (const t of [1 / 3, 2 / 3]) front.put("iron", mix(a, b, t), (y0 + y1) / 2, -0.17, 0.014, y1 - y0, 0.014, 0x55504a);
    for (const t of [1 / 3, 2 / 3]) front.put("iron", (a + b) / 2, mix(y0, y1, t), -0.165, b - a, 0.012, 0.012, 0x55504a);
  }
  beam("timber", front.point(4.4, HEAD - 0.6, -0.13), front.point(4.68, HEAD - 0.1, -0.13), 0.04, tone(0x8a4a30, 1.3));
  front.put("iron", 2.27, HEAD - 0.32, 0.008, 0.14, 0.25, 0.016, 0x5f5c52);
  // Letter box in cream paint.
  front.put("paint", 5.28, HEAD - 0.78, 0.075, 0.27, 0.36, 0.15, 0xd8c9a0);
  front.put("paint", 5.28, HEAD - 0.61, 0.085, 0.29, 0.03, 0.18, 0xcbbb90);
  front.put("paint", 5.28, HEAD - 0.68, 0.152, 0.19, 0.03, 0.006, 0x6f6650);
  signBoard("stJoseph", front.e, front.map(3.1), HEAD + 0.235, 0.045, { thick: 0.035, rear: 0x6b3a26 });
  // Thick slab before the door, a lower one that runs on to the east.
  for (const [a, b, out, top, shade] of [[2.38, 4.05, 0.42, SILL, 0xa6a194], [2.3, 4.55, 0.72, SILL - 0.17, 0x9d998d]]) castSlab((u, v, y) => at(u, v, y), [[a, 0], [b, 0], [b - 0.02, out], [a + 0.03, out - 0.02]], () => top, -9.2, color(shade));

  // Saint Joseph in his case of old boards under the ridge.
  const [low, top] = [HEAD + 1.12, HEAD + 1.98];
  front.put("timber", 3.1, (low + top) / 2, 0.012, 0.42, top - low, 0.024, tone(0x6d5a45, 1.2));
  for (const s of [-1, 1]) front.put("timber", 3.1 + s * 0.2, (low + top) / 2, 0.09, 0.03, top - low, 0.18, tone(0x7a634a, 1.35));
  for (const y of [low, top]) front.put("timber", 3.1, y, 0.095, 0.46, 0.035, 0.2, tone(0x7a634a, 1.35));
  const [x, y, z] = front.point(3.1, low + 0.02, 0.1);
  profile(x, y, z, [[0.085, 0], [0.098, 0.05], [0.088, 0.24], [0.076, 0.4], [0.088, 0.49], [0.062, 0.56], [0.032, 0.59]], 0, "paint", 0x85827a, 14);
  ball("paint", x, y + 0.655, z, 0.047, 0.06, 0.048, 0, 0x949189);
}

/** Corrugated sheets, zinc on some and rust on others, under a bent edge of galvanised steel; purlins and old boards below. */
function covering() {
  const sheet = (t) => Math.floor(t / 0.84), streak = (d, t) => 0.34 * Math.sin(t * 7.1 + 2 * Math.sin(d * 1.6)) + 0.22 * Math.sin(t * 17.3);
  for (const [side, eave] of EAVES.entries()) {
    const way = side ? 1 : -1, run = Math.abs(eave - RIDGE), long = FRONT - barn(RIDGE);
    const place = (d, t, h) => { const u = RIDGE + way * d, v = mix(FRONT, barn(u) + 0.02, t / long); return at(u, v, roof(u, v) + h); };
    // The sheets near the barn kept their zinc, those of the front went orange.
    const bare = (d, t) => 0.02 + 0.75 * smooth(2.6, 5.2, t + (side ? 0.9 : 0)) * (0.5 + noise(sheet(t) * 5.3 + side)) + 0.7 * (noise(sheet(t) * 3.1 + side * 7) - 0.35) + streak(d, t) * 0.6;
    rustySheets(place, run, long, { seed: 79 + side * 5, zinc: 0x9aa0a0, bare, cap: 0.17, capBare: 0.55 });
    const c = [[0, 0.02], [0, long - 0.02], [run - 0.02, long - 0.02], [run - 0.02, 0.02]].map(([d, t]) => place(d, t, -0.035));
    getBuildingContext().batches.timber.quad(...skyward(c).reverse(), OLD, [[0, 0], [long * 0.6, 0], [long * 0.6, run * 0.6], [0, run * 0.6]]);
    plank("paint", place(0, -0.016, -0.045), place(run + 0.02, -0.016, -0.045), 0.03, 0.16, GALVANISED);
    plank("paint", place(0, 0.055, 0.022), place(run + 0.02, 0.055, 0.022), 0.13, 0.012, GALVANISED);
    for (let k = 0; k < 7; k++) { const t = mix(0.35, long - 0.25, k / 6), v = mix(FRONT, barn(RIDGE), t / long); beam("timber", at(side ? E - 0.05 : W + 0.05, v, roof(side ? E : W, v) - 0.085), at(eave - way * 0.05, v, roof(eave, v) - 0.085), 0.09, tone(0x64402c, 1.2 + 0.4 * noise(k + side * 9))); }
    // Purlin of the eave and the one half-way, out to the edge of the roof.
    for (const u of [side ? E - 0.06 : W + 0.06, RIDGE + way * 1.25]) plank("timber", at(u, 0.7, roof(u, 0.7) - 0.17), at(u, -0.05, roof(u, 0) - 0.17), 0.13, 0.16, OLD);
  }
  plank("timber", at(RIDGE, 0.7, roof(RIDGE, 0.7) - 0.19), at(RIDGE, -0.05, roof(RIDGE, 0) - 0.19), 0.15, 0.2, OLD);
  // Pole that holds the snow of the lane side, dark one on the west eave.
  const log = (u, from, to, r, shade) => beam("timber", at(u, from, roof(u, from) + r + 0.012), at(u, to, roof(u, to) + r + 0.012), r * 2, shade, true);
  log(5.3, 0.2, -4.3, 0.048, tone(0xb48f6a, 1.5));
  for (const v of [0, -1.4, -2.8, -4.1]) beam("iron", at(5.36, v, roof(5.36, v) + 0.01), at(5.36, v, roof(5.36, v) + 0.12), 0.016, 0x7a5a45);
  log(EAVES[0] + 0.12, 0.5, -5.6, 0.045, tone(0x4c4038, 1.2));
}

/** Bell gable on the front of the ridge, its west side stained by the rust of its own little roof. */
function bellTower() {
  const [a, b, n, s] = [2.68, 3.52, -1.06, -0.36], eaves = -2.98, peak = -2.5, foot = (u, v) => roof(u, v) - 0.05, t = planSides(villardChapelAt, { across: [a, b], along: [n, s] });
  const top = (u) => peak - 0.05 - Math.abs(u - (a + b) / 2) * ((peak - eaves) / ((b - a) / 2 + 0.12)), hole = { a: 2.88, b: 3.32, y0: -3.95, y1: -3.18, depth: 0.55, solid: false };
  const stained = (strength) => (p, y) => color(LIME).lerp(color(0xa0694a), Math.max(0, strength * (0.35 + 0.65 * noise(Math.round(p * 23) * 1.7 + Math.round(y * 19) * 0.9)) * smooth(-2.9, -3.6, y)));
  t.south(s).panel("plaster", a, b, (u) => foot(u, s), top, LIME, [hole], [(a + b) / 2], stained(0));
  t.north(n).panel("plaster", a, b, (u) => foot(u, n), top, LIME, [], [(a + b) / 2], stained(0.25));
  t.west(a).panel("plaster", n, s, (v) => foot(a, v), top(a), LIME, [], [], stained(0.6));
  t.east(b).panel("plaster", n, s, (v) => foot(b, v), top(b), LIME, [], [], stained(0.35));
  t.south(s).put("paint", 3.1, -3.565, -0.56, 0.46, 0.79, 0.02, 0x8d8068);
  // Zinc flashing where it leaves the sheets.
  for (const [p, q] of [[[a, n], [a, s]], [[b, s], [b, n]], [[a, s], [b, s]], [[b, n], [a, n]]]) {
    const mid = (p[0] - RIDGE) * (q[0] - RIDGE) < 0 ? [RIDGE, p[1]] : null, stops = mid ? [p, mid, q] : [p, q];
    for (let k = 1; k < stops.length; k++) plank("paint", at(...stops[k - 1], foot(...stops[k - 1]) + 0.1), at(...stops[k], foot(...stops[k]) + 0.1), 0.03, 0.12, 0x8d9290);
  }
  const middle = (a + b) / 2, reach = (b - a) / 2 + 0.12, fall = (peak - eaves) / reach;
  for (const way of [-1, 1]) {
    const place = (d, k, h) => at(middle + way * d, mix(s + 0.14, n - 0.1, k / 0.94), peak - fall * d + h);
    rustySheets(place, reach, 0.94, { seed: 12 + way, zinc: 0x9aa0a0, bare: (d, k) => 0.55 + 0.4 * Math.sin(k * 9 + way), cap: 0.09, capBare: 0.6 });
    getBuildingContext().batches.timber.quad(...skyward([place(0, 0.01, -0.03), place(0, 0.93, -0.03), place(reach - 0.01, 0.93, -0.03), place(reach - 0.01, 0.01, -0.03)]).reverse(), OLD, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  const [x, , z] = at(3.1, s - 0.2, 0), low = -3.72;
  profile(x, low, z, [[0, 0.25], [0.055, 0.24], [0.08, 0.16], [0.115, 0.08], [0.14, 0.04], [0.142, 0], [0.162, 0], [0.165, 0.043], [0.139, 0.079], [0.105, 0.166], [0.084, 0.258], [0.064, 0.299], [0, 0.299]], 0, "iron", 0x6d6a55, 18);
  ball("iron", x, low - 0.012, z, 0.029, 0.055, 0.026, 0, 0x52483e);
  beam("timber", at(2.88, s - 0.2, low + 0.35), at(3.32, s - 0.2, low + 0.35), 0.075, tone(0x7c5a40, 1.3));
}

/** Hut of level planks between the chapel and the lane, under pale sheets that rust in the middle; a vine climbs round its corner. */
function plankHut() {
  const w = -1.85, s = -2.0, n = barn(w), over = (u) => -5.48 + 0.17 * u, OUT = -2.32, SOUTH = -1.62, silver = [0xa99f90, 0x8d8478, 0x978a7a, 0x7a7066], brown = [0x5e4c3f, 0x4c4038, 0x6e5a4a, 0x574a42], red = [0x8e4a2c, 0x7a3c26, 0x9a5a38, 0x6b4a3a];
  const edge = (p, q, orient) => segment(villardChapelAt(...p), villardChapelAt(...q), orient), door = [-4.3, -3.56], base = (e, d = 0.12) => (u) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
  for (const [p, q, tones, seed] of [[n, door[0], silver, 3], [door[1], s, brown, 21]]) { const e = edge([w, p], [w, q], -1); oldPlanks(e, (u) => base(e)(u) - 0.2, () => over(w) - 0.06, seed, tones.map((hex) => tone(hex, seed === 3 ? 1.7 : 1.5))); }
  const front = edge([w, s], [W, s], -1);
  oldPlanks(front, (u) => base(front)(u) + 0.16, (u) => over(w + u) - 0.06, 34, red.map((hex) => tone(hex, 1.25)));
  f.south(s).put("aged", (w + W) / 2, soil((w + W) / 2, s + 0.2) - 0.06, -0.02, W - w, 0.5, 0.16, 0xb3aa98);
  // Door of upright planks, dark; its lintel, the corner posts.
  const west = f.west(w), low = soil(w - 0.15, -3.93) + 0.04, mid = (door[0] + door[1]) / 2, head = over(w) - 0.1;
  for (let k = 0; k < 5; k++) west.put("timber", mix(door[0], door[1], (k + 0.5) / 5), (low + head) / 2, 0.004 + 0.006 * (k % 2), 0.142, head - low, 0.03, tone(0x4a3630, 0.95 + 0.4 * noise(k * 5.1)));
  for (const y of [low + 0.3, head - 0.3]) west.put("iron", mid - 0.1, y, 0.03, 0.5, 0.035, 0.01, 0x3a3029);
  for (const v of door) west.put("timber", v, (low + head) / 2, 0.015, 0.07, head - low + 0.05, 0.08, tone(0x5a4a3e, 1.35));
  west.put("rock", mid, low - 0.07, 0.13, 0.86, 0.12, 0.3, 0x9a968a);
  for (const [u, v] of [[w, s], [w, n + 0.06]]) plank("timber", at(u, v, soil(u, v) - 0.2), at(u, v, over(u) - 0.1), 0.15, 0.15, tone(0x5a4a3e, 1.05));
  west.put("paint", -4.68, low + 1.13, 0.075, 0.32, 0.3, 0.12, 0xd9d2bb);
  west.put("paint", -4.68, low + 1.22, 0.137, 0.24, 0.03, 0.006, 0x8a836c);
  signBoard("ruelleChapelle", front, 0.42, over(w + 0.42) - 0.75, 0.05, { thick: 0.017, rear: 0x6b3a26 });

  // Sheets: plane, a little bent, four lengths one over the other.
  const { paint, timber } = getBuildingContext().batches, pale = color(0x7c807d), rust = color(0x7d4a34);
  const skin = (u, v) => { const x = smooth(-3.0, -3.6, v) * smooth(-5.1, -4.5, v), run = 0.5 + 0.3 * Math.sin(v * 7.3 + 0.9 * Math.sin(u * 1.7)) + 0.24 * Math.sin(v * 17.9 + 0.6 * Math.sin(u * 2.3 + v)), k = (0.25 + 0.75 * x) * smooth(0.52, 0.95, run + 0.12 * Math.sin(u * 3.1)); return pale.clone().lerp(rust, Math.min(0.9, k)).multiplyScalar(0.92 + 0.1 * noise(Math.floor(v / 1.05) * 3.3)); };
  const point = (u, v, lift) => at(u, v, over(u) + lift + 0.012 * Math.sin(v * 2.9 + u)), rows = 6, count = 60, North = (u) => barn(u) + 0.02;
  for (let i = 0; i < rows; i++) for (let j = 0; j < count; j++) {
    const [u0, u1] = [mix(0.72, OUT, i / rows), mix(0.72, OUT, (i + 1) / rows)], v = (u, k) => mix(SOUTH, North(u), k / count);
    const list = [[u0, v(u0, j)], [u1, v(u1, j)], [u1, v(u1, j + 1)], [u0, v(u0, j + 1)]], lift = 0.004 * (Math.floor(j / 15) % 2), corners = list.map(([p, q]) => point(p, q, lift)), shades = list.map(([p, q]) => skin(p, q));
    if (skyward(corners)[0][0] !== corners[0][0]) { corners.reverse(); shades.reverse(); }
    paint.blend(corners, shades, [[0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3]]);
  }
  timber.quad(...skyward([[0.72, SOUTH + -0.02], [OUT + 0.02, SOUTH - 0.02], [OUT + 0.02, North(OUT)], [0.72, North(0.72)]].map(([u, v]) => at(u, v, over(u) - 0.035))).reverse(), OLD, [[0, 0], [1.8, 0], [1.8, 2.4], [0, 2.4]]);
  plank("timber", at(0.7, SOUTH, over(0.7) - 0.09), at(OUT, SOUTH, over(OUT) - 0.09), 0.035, 0.13, tone(0x6a4a38, 1.4));
  for (let k = 0; k < 6; k++) { const v = mix(SOUTH - 0.2, North(w) + 0.2, k / 5); beam("timber", at(w + 0.02, v, over(w) - 0.09), at(OUT + 0.03, v, over(OUT) - 0.08), 0.085, tone(0x5a4536, 1.3)); }
  beam("paint", at(OUT - 0.045, SOUTH + 0.1, over(OUT) - 0.07), at(OUT - 0.045, North(OUT) + 0.1, over(OUT) - 0.05), 0.075, 0x35302c, true);

  const gold = { tones: [0xc98f28, 0xb87a24, 0xd6a53a, 0xa86624, 0x94792e], size: 0.12, perMetre: 26, spread: 0.36, deep: 0.13 }, len = front.len, y0 = base(front)(0.4), side = edge([w, s - 1.5], [w, s], -1), g = base(side)(1.2);
  climber(front, [[[0.32, y0], [0.4, y0 + 0.6], [0.62, y0 + 1.15]], [[0.36, y0 + 0.3], [0.85, y0 + 0.7], [1.15, y0 + 1.1], [Math.min(len - 0.6, 1.5), y0 + 1.25]], [[0.8, y0 + 0.65], [1.1, y0 + 0.5]]], { ...gold, seed: 11 });
  climber(side, [[[1.42, g], [1.38, g + 0.6], [1.15, g + 1.0], [0.7, g + 1.12]], [[1.4, g + 0.5], [1.44, g + 1.25]], [[1.1, g + 0.95], [0.5, g + 0.75], [0.2, g + 0.85]]], { ...gold, perMetre: 20, seed: 47 });
}

/** Shed for the firewood of the winter against the barn: rusty sheets down to the lane, a door of worn boards, split logs in the open bay. */
function woodShed() {
  const over = (x, z) => -6.13 - 0.34 * (z - 236), [q0, q1, q2, q3] = [[-87.68, 233.8], [-83.45, 234.32], [-83.95, 236.72], [-87.12, 237.42]];
  const spot = (d, t) => { const a = [mix(q0[0], q1[0], t), mix(q0[1], q1[1], t)], b = [mix(q3[0], q2[0], t), mix(q3[1], q2[1], t)]; return [mix(a[0], b[0], d), mix(a[1], b[1], d)]; };
  const RUN = 3.2, LONG = 3.75, place = (d, t, h) => { const [x, z] = spot(d / RUN, t / LONG); return [x, over(x, z) + h + 0.012 * Math.sin(t * 2.2), z]; };
  // Dark rust, but for the last sheets over the lane.
  rustySheets(place, RUN, LONG, { seed: 57, zinc: 0xa39c8e, bare: (d, t) => 0.72 * smooth(2.45, 2.75, d + 0.12 * Math.sin(t * 5)) + 0.12 * Math.sin(t * 9 + d) });
  const { timber } = getBuildingContext().batches;
  timber.quad(...skyward([place(0, 0.01, -0.03), place(0, LONG - 0.01, -0.03), place(RUN - 0.01, LONG - 0.01, -0.03), place(RUN - 0.01, 0.01, -0.03)]).reverse(), OLD, [[0, 0], [2, 0], [2, 1.8], [0, 1.8]]);
  const e = segment([-87.32, 237.02], [-84.25, 236.42], -1), foot = (u) => { const [x, , z] = e.at(u, 0, 0.1); return ground(x, z); }, top = (u, d = 0) => { const [x, , z] = e.at(u, 0, d); return over(x, z) - 0.12; };
  const DOOR_END = 1.62, WOOD_END = e.len - 0.12, wood = (hex, k) => tone(hex, k);
  for (let k = 0; k < 5; k++) { const u = mix(0.1, e.len - 0.1, k / 4); beam("timber", e.at(u, top(u, 0.3) + 0.02, 0.3), e.at(u, top(u, -2) + 0.02, -2), 0.09, wood(0x7a5a45, 1.3)); }
  plank("timber", e.at(0, top(0) - 0.07, 0), e.at(e.len, top(e.len) - 0.07, 0), 0.13, 0.15, wood(0x8a6a50, 1.5));
  for (const u of [0.06, DOOR_END, WOOD_END]) plank("timber", e.at(u, foot(u) - 0.15, 0), e.at(u, top(u) - 0.1, 0), 0.13, 0.13, wood(0x7c5c46, 1.45));
  const { paint } = getBuildingContext().batches;
  const n = 9, step = (DOOR_END - 0.12) / n;
  for (let k = 0; k < n; k++) {
    const u = 0.12 + step * (k + 0.5), low = foot(u) + 0.03 + 0.07 * noise(k * 7.7), high = top(u) - 0.17, y = mix(low, high, 0.45), own = noise(k * 3.9);
    // Rain has bleached the feet of the boards; the heads under the eave stay red-brown.
    for (const [a, b, shade] of [[low, y, wood(0xb8aa98, 2.6 + 0.6 * own)], [y, high, wood(0x8c5a42, 2.2 + 0.6 * own)]]) {
      const c = [[u - step / 2 + 0.006, a], [u + step / 2 - 0.006, a], [u + step / 2 - 0.006, b], [u - step / 2 + 0.006, b]], middle = wood(0xa08674, 2.4 + 0.5 * own), list = c.map(([p, h]) => e.at(p, h, 0.05 + 0.008 * (k % 2)));
      const shades = a === low ? [shade, shade, middle, middle] : [middle, middle, shade, shade], uv = c.map(([p, h]) => [p * 0.9 + own * 3, h * 0.7]), turned = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
      if (turned) for (const l of [list, shades, uv]) l.reverse();
      timber.blend(list, shades, uv);
    }
  }
  paint.quad(...[[0.08, foot(0.08)], [DOOR_END, foot(DOOR_END)], [DOOR_END, top(DOOR_END) - 0.1], [0.08, top(0.08) - 0.1]].map(([u, y]) => e.at(u, y, 0.02)), color(0x1d1713));
  for (const y of [0.35, 1.25]) beam("iron", e.at(DOOR_END - 0.08, foot(DOOR_END) + y, 0.066), e.at(DOOR_END - 0.6, foot(DOOR_END) + y, 0.066), 0.03, 0x4a3a30, false, 0.02);
  logPile(e, DOOR_END + 0.08, WOOD_END + 0.02, (u) => foot(u) + 0.02, (u) => top(u) - 0.3, -0.05, 573, tone(0xecd0a8, 1.75), 1.15);
  // Side towards the wall of the meadow: boards behind the pile.
  const back = segment([-84.3, 236.3], [-83.6, 234.4], -1), across = (u) => { const [x, , z] = back.at(u, 0); return over(x, z) - 0.05; };
  oldPlanks(back, (u) => { const [x, , z] = back.at(u, 0, 0.1); return Math.min(ground(x, z), -7) - 0.3; }, across, 61, [0x7a5140, 0x6b4a3a, 0x8a6a50].map((hex) => tone(hex, 1.3)));
}

/** Rubble in much lime along the lane, two boulders at its end, the name of the lane; grass and dry iris on the meadow above. */
function laneWall() {
  const line = CHAPEL_LANE_WALL, WIDE = 0.44, FACE = 0.22, marks = [0];
  for (let k = 1; k < line.length; k++) marks.push(marks[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  const heading = (k) => { const a = line[Math.max(0, k - 1)], b = line[Math.min(line.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  /** Point `s` metres along the face on the lane, `h` over the top of the wall, `d` in front of it. */
  const point = (s, h, d) => {
    const k = Math.min(line.length - 1, Math.max(1, marks.findIndex((m) => m >= s))), t = (s - marks[k - 1]) / (marks[k] - marks[k - 1]), [a, b, p, q] = [line[k - 1], line[k], heading(k - 1), heading(k)], way = [mix(p[0], q[0], t), mix(p[1], q[1], t)];
    return [mix(a[0], b[0], t) - way[1] * (d + FACE), mix(a[2], b[2], t) + h, mix(a[1], b[1], t) + way[0] * (d + FACE)];
  };
  const length = marks.at(-1), look = { high: 0, tones: [0xe4d8c0, 0xcfc3ac, 0xb9b0a0, 0xefe2c8, 0xa9a89c, 0xd9c6a6, 0xc4ae92].map((hex) => tone(hex, 1.7)), mortar: tone(0xcfc1a6, 1.35), joint: 0.03, proud: 0.034 };
  squaredRubble({ ...look, length, low: (s) => { const [x, y, z] = point(s, 0, 0.16); return Math.min(ground(x, z) - y, 0) - 0.3; }, place: (s, y, out) => point(s, y, out), module: [0.13, 0.085], seed: 571 });
  squaredRubble({ ...look, length, low: () => -WIDE, place: (s, y, out) => point(length - s, out, y), module: [0.2, 0.15], seed: 573 });
  const [ex, ez] = heading(0);
  squaredRubble({ ...look, length: WIDE, low: () => line[0][3] - line[0][2] - 0.2, place: (s, y, out) => { const [x, h, z] = point(0, y, s - WIDE); return [x - ex * out, h, z - ez * out]; }, module: [0.15, 0.12], seed: 577 });
  const e = segment([line[1][0], line[1][1]], [line[0][0], line[0][1]], 1);
  signBoard("monteiller", e, e.len - 0.75, -6.75, 0.285, { thick: 0.017, rear: 0x6b3a26 });
  for (const [x, z, s, sink] of [[-83.55, 236.55, 0.52, 0.12], [-82.75, 236.2, 0.34, 0.1], [-84.0, 236.95, 0.28, 0.08]]) rock(x, ground(x, z) + s * 0.3 - sink * 0.5, z, s, s * 0.72, s * 0.7, x * 3.1, 0xb9b2a4);
}

/** Tufts at the foot of the hut and of the shed door. */
function weeds() {
  const { batches } = getBuildingContext(), green = [0x5f7a34, 0x6f8a3c, 0x4e6a2e, 0x93994a];
  for (const [u, v, r, count, seed, tall] of [[-1.7, -1.72, 0.3, 160, 91, 0.3], [-0.6, -1.8, 0.5, 120, 92, 0.18], [0.5, -1.7, 0.22, 220, 93, 0.46], [6.05, -0.95, 0.35, 90, 94, 0.2]]) {
    dryGrass(batches.paint, count, (random) => { const p = u + (random() - 0.5) * 2 * r, q = v + (random() - 0.5) * 0.36, [x, z] = villardChapelAt(p, q); return [x, ground(x, z), z]; }, seed, tall, green);
  }
}

export function addVillardChapel() {
  walls();
  covering();
  bellTower();
  plankHut();
  woodShed();
  laneWall();
  weeds();
}
