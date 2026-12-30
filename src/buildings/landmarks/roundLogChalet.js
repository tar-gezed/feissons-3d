// Chalet 113, highest of the three over the red gate: dark half-round logs crossed at the corners over a cream base, two balconies of uneven slats, the lower
// one on concrete struts, firewood under it. South front from the photograph p106 of December 2026, east side from the panoramas xo8p and VZtc of 2024;
// the west side and the back follow the plan and the floors.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { roundLogAt } from "../../world/roundLogChalet.js";
import { casing, logs, worn } from "../boardFronts.js";
import { boardGuard } from "../chaletJoinery.js";
import { closedShutters } from "../facades/helpers.js";
import { roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { beam, box, plank } from "../primitives.js";
import { thuja } from "../thuja.js";
import { steelSheets } from "../steelSheets.js";
import { rubbleWall } from "../stonework.js";

const JUNIPER = [0x56651f, 0x4a5a1c, 0x616c24, 0x40501a];

const W = -4.75, E = 4.35, S = 1.15, N = 8.45, FIRST = 93.24, LOFT = 95.2, PITCH = 0.415, HIGH = 0.175, ROOF = { w: -6.2, e: 6.55, n: 9.25 };
const slope = (u) => 98.93 - PITCH * Math.abs(u), under = (u) => slope(u) - 0.17, uOf = (x, z) => 0.9996 * (x + 212.65) - 0.029 * (z + 127.1), vOf = (x, z) => -0.029 * (x + 212.65) - 0.9996 * (z + 127.1);
const LOG = color(0x744c34).multiplyScalar(1.65), SLAT = color(0x7c5a44).multiplyScalar(1.65), SHUTTER = color(0x927054).multiplyScalar(1.35), BOARD = color(0xa45c2c).multiplyScalar(1.3), CREAM = 0xe6d6b8, CONCRETE = 0xa49c8e, BACKING = 0x1c120c, SHEET = 0x5d625e, CAP = 0x767b76;
const f = planSides(roundLogAt, { across: [W, E], along: [N, S] }), at = (u, v, y) => { const [x, z] = roundLogAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...roundLogAt(u, v)) - 0.3;
const opening = (a, b, y0, y1) => ({ a, b, y0, y1, depth: 0.12 }), slant = (y) => (98.76 - y) / PITCH;

/** Wall of logs on a dark core, each course run past the corners; shutters closed in its openings. */
function logWall(s, a, b, high, holes, { gable = false, half = 0 } = {}) {
  s.panel("paint", a, b, FIRST - 0.12, high, BACKING, [], gable ? [0] : []);
  const cut = holes.map((h) => ({ ...h, a: h.a - 0.04, b: h.b + 0.04, y0: h.y0 - 0.04, y1: h.y1 + 0.04 })), eave = 98.76 - PITCH * 4.9, foot0 = FIRST - 0.12 + half * HIGH, rows = Math.floor((eave - foot0) / HIGH);
  logs(s, a - 0.2, b + 0.2, foot0, foot0 + rows * HIGH, cut, LOG, { high: HIGH, seed: a });
  if (gable) logs(s, (y) => Math.max(a - 0.2, -slant(y)), (y) => Math.min(b + 0.2, slant(y)), foot0 + rows * HIGH, 98.6, cut, LOG, { high: HIGH, seed: b });
  for (const h of holes) {
    casing(s, h, LOG, { wide: 0.09, out: 0.095 });
    closedShutters(s.e, s.map((h.a + h.b) / 2), (h.y0 + h.y1) / 2, h.b - h.a, h.y1 - h.y0, SHUTTER, { leaves: h.b - h.a > 0.9 ? 2 : 1, off: 0.01 });
  }
}

function walls() {
  const south = f.south(S), north = f.north(N), east = f.east(E), west = f.west(W), top = FIRST - 0.12;
  const door = { ...opening(-3.7, -2.75, foot(-3.2, S - 0.1) + 0.32, 92.55), solid: true, depth: 0.2 }, vent = { ...opening(2.95, 3.62, 91.82, 92.62), depth: 0.1 };
  south.panel("plaster", W, E, (u) => foot(u, S - 0.2), top, CREAM, [door, vent]);
  for (let k = 0; k < 6; k++) south.put("timber", door.a + (0.95 * (k + 0.5)) / 6, (door.y0 + door.y1) / 2, -0.12, 0.95 / 6 - 0.006, door.y1 - door.y0, 0.05, worn(0x4a3a2e, k));
  closedShutters(south.e, south.map(3.285), 92.22, 0.67, 0.8, 0x8b8a86, { leaves: 1, off: -0.07 });
  east.panel("plaster", S, N, (v) => Math.min(foot(E + 0.2, v), top - 0.1), top, CREAM);
  west.panel("plaster", S, N, (v) => Math.min(foot(W - 0.2, v), top - 0.1), top, CREAM);
  north.panel("plaster", W, E, (u) => Math.min(foot(u, N + 0.2), top - 0.1), top, CREAM);

  logWall(south, W, E, under, [opening(-2.35, -0.35, FIRST, 95.1), opening(2.1, 3.7, FIRST, 95.1), opening(-1.95, -1.2, LOFT + 0.02, 97.3), opening(1.6, 2.4, LOFT + 0.02, 97.3)], { gable: true });
  logWall(north, W, E, under, [opening(-0.4, 0.6, FIRST + 0.02, 95.2), opening(-3.3, -2.4, 94.2, 95.2), opening(2.3, 3.2, 94.2, 95.2)], { gable: true });
  logWall(east, S, N, under(E), [opening(3.6, 4.6, 94.2, 95.25)], { half: 0.5 });
  logWall(west, S, N, under(W), [opening(3.6, 4.6, 94.2, 95.25), opening(6.2, 7.0, 94.2, 95.25)], { half: 0.5 });
  // Partition of the loft, seen as crossed ends in the middle of the front; posts beside the doors.
  for (let k = 0; k < 12; k++) { const y = LOFT + 0.1 + k * HIGH * 1.42; if (y < 98.4) beam("timber", at(0, S - 0.24, y), at(0, S + 0.05, y), HIGH * 0.5, worn(LOG, k + 60), true); }
  for (const u of [0.75, 1.9]) south.put("timber", u, 94.2, 0.12, 0.11, 1.9, 0.09, worn(LOG, u));
}

function balconies() {
  const low = 0.02, high = 0.15, slats = { wide: 0.108, pitch: 0.158, shade: SLAT, rail: worn(LOG, 3), post: LOG };
  const boards = (u0, v0, u1, v1, y, seed) => { const n = Math.round((v1 - v0) / 0.19), w = (v1 - v0) / n; for (let k = 0; k < n; k++) plank("timber", at(u0, v0 + w * (k + 0.5), y - 0.025), at(u1, v0 + w * (k + 0.5), y - 0.025), w - 0.008, 0.05, worn(LOG, k + seed)); };
  // Lower one, past the west corner as far as the eave, on struts of old concrete.
  const [w, e] = [-5.95, 5.5], front = f.side([w, low], [e, low], -1);
  boards(w, low + 0.03, e, S - 0.08, FIRST, 1);
  boards(w, S - 0.08, W - 0.12, 4.2, FIRST, 21);
  for (const v of [0.12, 0.62]) plank("timber", at(w + 0.03, v, FIRST - 0.12), at(e - 0.03, v, FIRST - 0.12), 0.1, 0.13, worn(LOG, v));
  for (const u of [-5.7, -4.55, -1.6, 1.3, 4.2]) {
    plank("aged", at(u, S + 0.05, FIRST - 0.28), at(u, low + 0.03, FIRST - 0.28), 0.18, 0.18, CONCRETE);
    if (u > W) beam("aged", at(u, S + 0.05, FIRST - 1.12), at(u, low + 0.22, FIRST - 0.34), 0.17, CONCRETE, false, 0.17);
  }
  for (const v of [2.6, 4.05]) { plank("timber", at(W + 0.05, v, FIRST - 0.12), at(w + 0.03, v, FIRST - 0.12), 0.14, 0.16, worn(LOG, v)); beam("timber", at(W + 0.02, v, FIRST - 1), at(w + 0.2, v, FIRST - 0.2), 0.12, worn(LOG, v + 3)); }
  boardGuard(front, { ...slats, top: FIRST + 1.0, foot: FIRST - 0.06, rails: [FIRST + 0.12, FIRST + 0.86], posts: [0.06, 2.9, 5.7, 8.5, front.len - 0.06] });
  boardGuard(f.side([w, 4.2], [w, low + 0.06], -1), { ...slats, top: FIRST + 1.0, foot: FIRST - 0.06, rails: [FIRST + 0.12, FIRST + 0.86], posts: [0.06, 2.1] });
  boardGuard(f.side([w, 4.2], [W - 0.14, 4.2], 1), { ...slats, top: FIRST + 1.0, foot: FIRST - 0.06, rails: [FIRST + 0.12, FIRST + 0.86], posts: [] });
  boardGuard(f.side([e, S - 0.05], [e, low + 0.06], 1), { ...slats, top: FIRST + 1.0, foot: FIRST - 0.06, rails: [FIRST + 0.12, FIRST + 0.86], posts: [] });
  boards(E + 0.12, S - 0.08, e, S + 0.02, FIRST, 31);

  // Upper one, hung from the roof by its posts.
  const [a, b] = [-2.55, 3.55], upper = f.side([a, high], [b, high], -1), guard = { ...slats, top: LOFT + 0.98, foot: LOFT - 0.05, rails: [LOFT + 0.12, LOFT + 0.84] };
  boards(a, high + 0.03, b, S - 0.08, LOFT, 41);
  for (const u of [a + 0.08, 0.5, b - 0.08]) plank("timber", at(u, S + 0.05, LOFT - 0.12), at(u, high - 0.02, LOFT - 0.12), 0.13, 0.15, worn(LOG, u + 9));
  boardGuard(upper, { ...guard, posts: [] });
  boardGuard(f.side([a, high + 0.05], [a, S - 0.1], -1), { ...guard, posts: [] });
  boardGuard(f.side([b, high + 0.05], [b, S - 0.1], 1), { ...guard, posts: [] });
  for (const u of [a + 0.08, 0.52, b - 0.08]) plank("timber", at(u, high + 0.075, LOFT - 0.05), at(u + 0.001, high + 0.075, LOFT - 0.05), 0.1, 0.1, LOG);
  for (const u of [a + 0.08, 0.52, b - 0.08]) beam("timber", at(u, high + 0.075, LOFT - 0.06), at(u, high + 0.075, under(u) - 0.1), 0.095, worn(LOG, u + 4));
}

function roof() {
  const ring = (points) => points.map(([u, v]) => roundLogAt(u, v)), high = (x, z) => slope(uOf(x, z)), { w, e, n } = ROOF;
  roofing([[ring([[w, 0], [0, 0], [0, n], [w, n]]), high, "zinc", SHEET], [ring([[0, 0], [e, 0], [e, n], [0, n]]), high, "zinc", SHEET]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: 0x5a3622, timber: 0x4a3022, gutters: 0x596062 });
  for (const [eave, s] of [[w, -1], [e, 1]]) steelSheets((d, v, h) => at(s * d, v, slope(d) + h), () => Math.abs(eave), 0, n, { cap: CAP, dark: 0x2c302e, turned: s > 0, stops: 1.9 });
  for (const s of [-1, 1]) {
    plank("paint", at(0.1 * s, 0, slope(0.1) + 0.045), at(0.1 * s, n, slope(0.1) + 0.045), 0.22, 0.014, CAP);
    const eave = s < 0 ? w : e;
    for (const [v, out] of [[0, -1], [n, 1]]) {
      plank("paint", at(0, v + 0.03 * out, slope(0) - 0.05), at(eave, v + 0.03 * out, slope(eave) - 0.05), 0.045, 0.2, 0x777970);
      plank("timber", at(0, v, slope(0) - 0.24), at(eave, v, slope(eave) - 0.24), 0.035, 0.19, worn(BOARD, s + v));
      plank("timber", at(0, v - 0.05 * out, slope(0) - 0.36), at(eave, v - 0.05 * out, slope(eave) - 0.36), 0.035, 0.12, worn(LOG, s + v));
    }
    // Purlins in round logs, a strut under the last one.
    for (const [k, d] of [0.02, 1.7, 3.35, 4.7, 5.75].entries()) {
      if (!k && s > 0) continue;
      const u = d * s, y = slope(u) - 0.29;
      for (const [p, q] of [[0.1, S + 0.05], [N - 0.05, n - 0.1]]) beam("timber", at(u, p, y), at(u, q, y), 0.095, worn(LOG, k * 3 + s), true);
      if (k === 4) for (const v of [S - 0.02, N + 0.02]) beam("timber", at((s < 0 ? W : E) + 0.02 * s, v, y - 0.95), at(u - 0.05 * s, v, y - 0.05), 0.1, worn(LOG, k + v), false, 0.1);
    }
  }
  // Rendered stack, its open head under a little saddle of slabs.
  const [x, y, z] = at(0.75, 2.75, slope(0.75)), pale = 0xe4dccb;
  box("paint", x, y + 0.4, z, 0.62, 1.4, 0.75, 0.029, pale);
  for (const i of [-1, 1]) {
    for (const k of [-1, 1]) box("paint", x + i * 0.25, y + 1.24, z + k * 0.31, 0.12, 0.3, 0.13, 0.029, pale);
    beam("paint", [x + i * 0.44, y + 1.4, z - 0.5], [x + i * 0.44, y + 1.4, z - 0.499], 0.02, pale);
    plank("aged", [x + i * 0.22, y + 1.5, z - 0.5], [x + i * 0.22, y + 1.5, z + 0.5], 0.5, 0.05, 0x9b978c);
  }
  box("paint", x, y + 1.22, z, 0.36, 0.24, 0.48, 0.029, 0x191816);
}

/** Firewood under the balcony on its low wall. */
function firewood() {
  const line = [[-0.4, 0.45], [2.2, 0.35], [5.3, 0.4]].map(([u, v]) => roundLogAt(u, v)), pile = f.side([-1.55, 0.72], [3.95, 0.72], -1), level = (u) => ground(...roundLogAt(-1.55 + u, 0.5)) + 0.04;
  rubbleWall(line, { height: 0.42, width: 0.36, material: "masonry", shade: 0xb8b0a0, cap: 0xaaa494, seed: 113 });
  logPile(pile, 0, pile.len, level, (u) => level(u) + 1.2 - 0.14 * Math.sin(u * 1.7) - 0.35 * Math.max(0, 1 - u) - 0.25 * Math.max(0, u - 4.7), 0, 1131, 0xe8c090, 0.42);
}

export function addRoundLogChalet() {
  walls();
  balconies();
  roof();
  firewood();
  // Junipers left to grow on the bank, golden at the end of the season (8XNttiz9, VZtcjbLa).
  thuja([-211.25, -122.4], 3.9, 1.45, { tones: JUNIPER, seed: 113, tip: 0.45, wild: 0.42 });
  thuja([-204.15, -124.0], 5.5, 1.75, { tones: JUNIPER, seed: 1130, tip: 0.8, wild: 0.42 });
}
