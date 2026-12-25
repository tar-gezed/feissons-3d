// Everything that stands around the Maison du Villard, from the photos of the owner and the drone views (see
// world/villardYard.js for how they were measured): what is useful to the place, and none of the clutter of the day.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BANK_TIERS, bankAt, homeAt, LAWN_WALL, LOG_ROWS, PARKING, PAVED, PAVING, STEPS, TERRACE } from "../../world/villardYard.js";
import { getBuildingContext } from "../context.js";
import { climber } from "../facades/helpers.js";
import { flowerBed } from "../flowerBeds.js";
import { logPile } from "../logPile.js";
import { beam, box, facadePanel, fixtureBox, plank, polygonSurface, pottedFlowers, profile, segment } from "../primitives.js";
import { plantFlower } from "../planting.js";
import { rock, rubbleWall } from "../stonework.js";

const YAW = Math.atan2(0.17263, 0.98499), WEST = -3.51, EAST = 6.29, WHITE = 0xe4e4df;
const DARK = 0x6b4b33, GREY = 0x9c8c70, FRESH = 0xb86f35, STEEL = 0x6e706e;
const p3 = (u, v, h) => { const [x, z] = homeAt(u, v); return [x, h, z]; };
const part = (mat, u, v, h, w, d, high, shade, yaw = 0) => { const [x, z] = homeAt(u, v); box(mat, x, h, z, w, high, d, YAW + yaw, shade); };
const rod = (mat, a, b, r, shade, round = false, thick = r) => beam(mat, p3(...a), p3(...b), r, shade, round, thick);
/** Board from a to b: its width level, its height upright. */
const board = (mat, a, b, w, h, shade) => plank(mat, p3(...a), p3(...b), w, h, shade);
const level = (u, v) => ground(...homeAt(u, v));
/** Edge between two points of the frame, its outside towards (du, dv). */
function edge(a, b, du, dv) {
  const p = homeAt(...a), q = homeAt(...b), o = [0.98499 * du - 0.17263 * dv, -0.17263 * du - 0.98499 * dv], e = segment(p, q, 1);
  return e.normal[0] * o[0] + e.normal[1] * o[1] > 0 ? e : segment(p, q, -1);
}

/** Guard of three rough planks screwed outside posts, as all around this house. `out`: side of the planks. */
export function guard(from, to, floor, out, { shade = DARK, heights = [0.18, 0.5, 0.84], post = 0.94, posts = null, fresh = [], round = false, shoe = true, pitch = 1.14, toFloor = floor } = {}) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), n = posts ?? Math.max(1, Math.round(len / pitch)), along = [(to[0] - from[0]) / len, (to[1] - from[1]) / len], side = [along[1] * out, -along[0] * out];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = mix(from[0], to[0], t), v = mix(from[1], to[1], t), low = mix(floor, toFloor, t), tone = color(fresh.includes(i) ? FRESH : shade).multiplyScalar(0.86 + 0.24 * noise(i * 4.1 + from[0]));
    if (round) rod("timber", [u, v, low - 0.1], [u, v, low + post], 0.055, tone, true, 0.055);
    else part("timber", u, v, low + post / 2 + 0.04, 0.085, 0.085, post - 0.08, tone, Math.atan2(along[1], along[0]));
    if (shoe) part("iron", u, v, low + 0.05, 0.1, 0.06, 0.1, STEEL, Math.atan2(along[1], along[0]));
  }
  // Planks as long as three bays, laid end to end.
  for (const [k, h] of heights.entries()) {
    for (let i = (k % 2) * -1; i < n; i += 3) {
      const a = Math.max(0, i) / n, b = Math.min(n, i + 3) / n, lap = 0.06 / len, ends = [Math.max(a === 0 ? -lap : a + 0.004 / len, -lap), Math.min(b === 1 ? 1 + lap : b - 0.004 / len, 1 + lap)];
      const at = (t) => [mix(from[0], to[0], t) + side[0] * 0.065, mix(from[1], to[1], t) + side[1] * 0.065, mix(floor, toFloor, t) + h];
      board("timber", at(ends[0]), at(ends[1]), 0.042, 0.145, color(shade).multiplyScalar(0.82 + 0.34 * noise(i * 3.3 + k * 7.9 + from[1])));
    }
  }
}

/** Slabs of washed gravel, half a metre each, from (u0, v0): their top at `h`. */
function slabs(u0, v0, nu, nv, h, shade, skip = () => false) {
  const { batches } = getBuildingContext(), S = 0.5, G = 0.006;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    if (skip(i, j)) continue;
    const u = u0 + i * S, v = v0 + j * S, c = [[u + G, v + G], [u + S - G, v + G], [u + S - G, v + S - G], [u + G, v + S - G]].map(([a, b]) => homeAt(a, b));
    const shift = 7 * noise(i * 3.1 + j * 7.7);
    polygonSurface(c.map(([x, z]) => [x, z]), batches.plaster, color(shade).multiplyScalar(0.9 + 0.16 * noise(i * 5.3 + j * 2.9 + shift)), () => h);
  }
}

function pavedYard(f) {
  const { batches } = getBuildingContext();
  polygonSurface(PAVED.map(([u, v]) => homeAt(u, v)), batches.pavers ?? batches.stone, color(0xb9ab9c), () => PAVING);
  // Threshold and grating in front of the garage.
  polygonSurface([[-3.95, 0.3], [WEST, 0.3], [WEST, 2.38], [-3.95, 2.38]].map(([u, v]) => homeAt(u, v)), batches.aged, color(0xb9b6ad), () => PAVING);
  for (let k = 0; k < 26; k++) part("iron", -3.87, 0.36 + k * 0.077, PAVING + 0.004, 0.13, 0.05, 0.01, 0x7d8182);
  // Firewood, a passage behind it along the wall.
  const FRONT = 1.3, top = (u) => PAVING + 1.17 + 0.09 * noise(u * 1.7) + 0.06 * Math.sin(u * 0.9);
  for (const [k, [a, b]] of [[0.14, 4.02], [4.12, 5.78], [5.88, 8.5]].entries()) logPile(f, a, b, () => PAVING, top, FRONT, 6228 + k, 0xc4b6a6, 0.48);
  for (const u of [4.07, 5.83]) part("timber", u + WEST, -FRONT + 0.22, PAVING + 0.62, 0.035, 0.5, 1.24, 0x7a5a3e);
  // Planters of washed gravel in front of it.
  for (const [u, v] of [[-1.7, -2.0], [1.3, -2.05]]) planter(u, v, PAVING, 0.46, 0xcfcac0);
}

/** Square planter with its geraniums. */
function planter(u, v, h, w, shade, tints) {
  const high = w * 0.82, t = 0.05;
  for (const s of [-1, 1]) {
    part("stone", u + s * (w - t) / 2, v, h + high / 2, t, w, high, shade);
    part("stone", u, v + s * (w - t) / 2, h + high / 2, w - 2 * t, t, high, shade);
  }
  part("aged", u, v, h + high * 0.44, w - 2 * t, w - 2 * t, high * 0.88, 0x4c3f33);
  for (const [i, [a, b]] of [[-0.1, -0.07], [0.11, -0.04], [0, 0.1]].entries()) {
    const [x, z] = homeAt(u + a, v + b);
    pottedFlowers(x, h + high * 0.87, z, w * (0.42 + 0.03 * i), tints, { seed: Math.round(u * 5) + i });
  }
}

/** Garage door of upright planks between `u0` and `u1`, on its frame. */
export function plankGarage(e, u0, u1, foot, top, n, wood, frame) {
  const mid = (u0 + u1) / 2, high = top - foot, w = (u1 - u0) / n;
  fixtureBox(e, "iron", mid, foot + high / 2, 0.02, u1 - u0, high, 0.05, 0x2b211b);
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", u0 + (k + 0.5) * w, foot + high / 2 + 0.01, 0.055, w - 0.012, high - 0.06, 0.03, color(wood).multiplyScalar(0.88 + 0.22 * noise(k * 6.1)));
  for (const u of [u0 - 0.06, u1 + 0.06]) fixtureBox(e, "timber", u, foot + high / 2 + 0.05, 0.045, 0.12, high + 0.1, 0.1, frame);
  fixtureBox(e, "timber", mid, top + 0.05, 0.045, u1 - u0 + 0.24, 0.1, 0.1, frame);
}

/** Orange plank door of the garage under the terrace, with the cat's door. */
function garageDoor(west) {
  const w = 9.24, mid = w - 1.39;
  plankGarage(west, w - 2.36, w - 0.42, PAVING, 7.24, 18, 0xbd7f49, 0x8a5a33);
  fixtureBox(west, "iron", mid, PAVING + 1.02, 0.08, 0.03, 0.16, 0.04, 0x2c2a28);
  fixtureBox(west, "paint", mid + 0.5, PAVING + 0.24, 0.074, 0.22, 0.24, 0.012, 0xe2e0d8);
  fixtureBox(west, "glass", mid + 0.5, PAVING + 0.23, 0.082, 0.15, 0.16, 0.01, 0x2b2f31);
}

/** Concrete terrace on three sides of the house, its guard, and what holds it. */
function terrace() {
  const { batches } = getBuildingContext(), W = -5.86, E = 7.34, S = -1.85, BACK = 3.05, SIDE = 1.92, UNDER = TERRACE - 0.22;
  const ring = [[W, BACK], [W, S], [E, S], [E, SIDE], [EAST, SIDE], [EAST, 0], [WEST, 0], [WEST, BACK]], world = ring.map(([u, v]) => homeAt(u, v));
  polygonSurface(world, batches.aged, color(0xc9c5bb), () => TERRACE);
  polygonSurface(world, batches.aged, color(0xb9b5ab), () => UNDER, true);
  for (const [a, b, du, dv] of [[[W, BACK], [W, S], -1, 0], [[W, S], [E, S], 0, -1], [[E, S], [E, SIDE], 1, 0]]) { const e = edge(a, b, du, dv); facadePanel(e, "aged", 0, e.len, UNDER, UNDER, TERRACE, TERRACE, color(0xc4c0b5)); }
  guard([W + 0.07, S + 0.1], [E - 0.07, S + 0.1], TERRACE, 1, { posts: 11 });
  guard([W + 0.07, S + 0.1], [W + 0.07, 2.72], TERRACE, -1, { posts: 4, fresh: [2, 3] });
  guard([E - 0.07, S + 0.1], [E - 0.07, SIDE - 0.1], TERRACE, 1, { posts: 3, fresh: [1, 3] });
  rod("iron", [W + 0.12, S + 0.14, PAVING - 0.3], [W + 0.12, S + 0.14, UNDER], 0.03, STEEL, true);
  for (const v of [S + 0.25, 0.9]) part("timber", E - 0.2, v, (level(E - 0.2, v) - 0.15 + UNDER) / 2, 0.16, 0.16, UNDER - level(E - 0.2, v) + 0.15, 0x6e553f);
  // Rendered wall that closes the space under the west side, then rough stone.
  part("homePlaster", WEST - 0.62, 2.5, (PAVING - 0.3 + UNDER) / 2, 1.24, 0.24, UNDER - PAVING + 0.3, 0xf3efe6);
}

/** White chair of moulded plastic: arms, curved back in slats. */
function chair(u, v, h, yaw, shade = WHITE) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, y) => [u + a * c - b * s, v + a * s + b * c, h + y];
  for (const [a, b] of [[-0.23, 0.2], [0.23, 0.2]]) rod("paint", at(a * 1.12, b * 1.2, 0), at(a, b * 0.95, 0.64), 0.042, shade, false, 0.03);
  for (const [a, b] of [[-0.21, -0.2], [0.21, -0.2]]) rod("paint", at(a * 1.12, b * 1.35, 0), at(a, b, 0.42), 0.042, shade, false, 0.03);
  board("paint", at(0, -0.2, 0.425), at(0, 0.23, 0.44), 0.45, 0.028, shade);
  for (const a of [-0.24, 0.24]) board("paint", at(a, 0.26, 0.655), at(a, -0.24, 0.67), 0.05, 0.025, shade);
  for (let k = -2; k <= 2; k++) board("paint", at(k * 0.082, -0.2 + 0.012 * k * k, 0.43), at(k * 0.09, -0.31 + 0.016 * k * k, 0.88 - 0.012 * k * k), 0.062, 0.018, shade);
  board("paint", at(-0.2, -0.31, 0.87), at(0.2, -0.31, 0.87), 0.03, 0.06, shade);
}

/** Deck chair: white tube frame, sagging canvas. */
function deckChair(u, v, h, yaw, cloth) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, y) => [u + a * c - b * s, v + a * s + b * c, h + y];
  for (const a of [-0.28, 0.28]) {
    rod("paint", at(a, 0.62, 0.02), at(a, -0.52, 0.92), 0.014, WHITE, true);
    rod("paint", at(a, -0.5, 0.02), at(a, 0.56, 0.42), 0.014, WHITE, true);
  }
  for (const [b, y] of [[0.62, 0.02], [-0.52, 0.92], [-0.5, 0.02], [0.56, 0.42]]) rod("paint", at(-0.28, b, y), at(0.28, b, y), 0.014, WHITE, true);
  const sag = [[0.56, 0.41], [0.34, 0.27], [0.1, 0.23], [-0.12, 0.34], [-0.34, 0.6], [-0.51, 0.9]];
  for (let i = 1; i < sag.length; i++) board("paint", at(0, ...sag[i - 1]), at(0, ...sag[i]), 0.52, 0.008, cloth);
}

function lawn() {
  const h = 7.93;
  slabs(-5.51, 3.07, 4, 12, h, 0xa8937c);
  const { batches } = getBuildingContext(), foot = edge([-5.51, 3.07], [-5.51, 9.07], -1, 0);
  facadePanel(foot, "stone", 0, foot.len, h - 0.14, h - 0.14, h, h, color(0xb3a38f));
  // Joints between the slabs: the sand they lie on.
  polygonSurface([[-5.51, 3.05], [WEST, 3.05], [WEST, 9.07], [-5.51, 9.07]].map(([u, v]) => homeAt(u, v)), batches.aged, color(0x6f675b), () => h - 0.012);
  // Wall of the garden, its fence, then the vines on their frame.
  const top = LAWN_WALL.map(([u, v, , y]) => [...homeAt(u, v), y]);
  const topAt = (x, z) => {
    let best = Infinity, y = 0;
    for (let i = 1; i < top.length; i++) {
      const a = top[i - 1], b = top[i], dx = b[0] - a[0], dz = b[1] - a[1], k = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * k - x, a[1] + dz * k - z);
      if (d < best) { best = d; y = mix(a[2], b[2], k); }
    }
    return y + 0.03;
  };
  rubbleWall([homeAt(-4.7, 2.5), ...top.map(([x, z]) => [x, z])], { width: 0.42, shade: 0x9d9b95, cap: 0x9a978f, seed: 6228, topAt });
  for (const [a, b, n] of [[0, 1, 1], [1, 3, 3], [3, 5, 2]]) {
    const back = (i) => [LAWN_WALL[i][0] + 0.12, LAWN_WALL[i][1] + 0.28];
    guard(back(a), back(b), 7.84, -1, { shade: GREY, posts: n, heights: [0.2, 0.55, 0.92], post: 1.0, shoe: false });
  }
  const frame = [[-5.95, 2.1], [-7.9, 2.95], [-10.3, 4.1]], high = 8.95;
  for (const [i, [u, v]] of frame.entries()) {
    rod("timber", [u, v, level(u, v) - 0.1], [u, v, high], 0.04, 0xb59a6c, false, 0.04);
    if (i) board("timber", [...frame[i - 1], high], [u, v, high], 0.045, 0.03, 0xc9b48c);
  }
  const vine = edge([LAWN_WALL[0][0], LAWN_WALL[0][1] - 0.24], [LAWN_WALL[2][0], LAWN_WALL[2][1] - 0.26], 0.45, -0.9), stems = [];
  for (let k = 0; k < 7; k++) {
    const u = 0.2 + vine.len * noise(k * 5.71 + 2) * 0.94, lean = 0.7 * (noise(k * 2.3) - 0.5), head = 7.3 + 1.3 * noise(k * 3.3);
    stems.push([[u, 5.35], [u + lean * 0.5, 6.4], [u + lean, head]]);
    for (const y of [6.1, 6.9, 7.6]) if (y < head) { const side = noise(k * 7.1 + y) - 0.5; stems.push([[u + lean * (y - 5.35) / 2, y], [Math.min(vine.len, Math.max(0, u + side * 2.4)), y + 0.25 + 0.4 * noise(k + y)]]); }
  }
  climber(vine, stems, { tones: [0x3f5a2c, 0x4c6a34, 0x5a7038, 0x6a6a36], size: 0.09, perMetre: 85, spread: 0.85, seed: 43 });
  // Rows of concrete logs that hold the bank under the hedge.
  const { line, step, rise, rows, foot: base } = LOG_ROWS;
  for (let r = 0; r < rows; r++) for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.135);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5 + (r % 2) * 0.4) / n, u = mix(a[0], b[0], t), v = mix(a[1], b[1], t) + r * step, y = base + r * rise, up = rise + 0.03 + 0.035 * (k % 2);
      rod("aged", [u, v, y - 0.12], [u, v, y + up], 0.068, color(0xb9b1a0).multiplyScalar(0.86 + 0.22 * noise(k * 3.7 + r * 11 + i * 5)), true);
    }
  }
  // Long table of old planks on the lawn, and its chairs.
  const tu = -8.75, tv = 7.35, th = level(tu, tv) + 0.01;
  for (let k = 0; k < 14; k++) part("timber", tu - 0.95 + (k * 1.9) / 13, tv, th + 0.74, 0.138, 0.82, 0.032, color(0x8b8378).multiplyScalar(0.84 + 0.28 * noise(k * 4.9)));
  for (const s of [-1, 1]) {
    for (const d of [-0.3, 0.3]) rod("timber", [tu + s * 0.78, tv + d, th], [tu + s * 0.78, tv + d, th + 0.72], 0.06, 0x7b6c58);
    rod("timber", [tu + s * 0.78, tv - 0.3, th + 0.68], [tu + s * 0.78, tv + 0.3, th + 0.68], 0.05, 0x7b6c58);
    rod("timber", [tu + s * 0.78, tv, th + 0.22], [tu + s * 0.25, tv, th + 0.7], 0.05, 0x7b6c58);
  }
  chair(-8.3, 8.25, level(-8.3, 8.25), Math.PI - Math.PI + 0.12 + Math.PI);
  chair(-9.15, 8.22, level(-9.15, 8.22), Math.PI - 0.1);
  chair(-8.95, 6.5, level(-8.95, 6.5), 0.08);
  chair(-7.35, 7.4, level(-7.35, 7.4), Math.PI / 2 + 0.1);
  // Bench between the window and the bay, parasol folded, deck chairs on the concrete.
  for (const v of [4.75, 5.75]) for (const u of [WEST - 0.4, WEST - 0.1]) rod("iron", [u, v, h], [u, v, h + 0.42], 0.014, 0x6a4a34, true);
  for (const u of [-0.37, -0.25, -0.13]) part("timber", WEST + u, 5.25, h + 0.435, 0.105, 1.3, 0.03, 0x9b8c78);
  const [px, pz] = homeAt(-4.95, 5.6);
  profile(px, h, pz, [[0, 0], [0.24, 0], [0.24, 0.07], [0.03, 0.08], [0.022, 1.1], [0.022, 2.3], [0, 2.32]], 0, "stone", 0xb9b4aa, 16);
  profile(px, h + 0.95, pz, [[0.03, 0], [0.12, 0.05], [0.13, 0.4], [0.08, 0.95], [0.03, 1.28], [0, 1.3]], 0, "paint", 0x464b57, 12);
  deckChair(-4.5, 2.0, TERRACE, 0.35, 0xe6e3da);
  deckChair(-4.45, 0.75, TERRACE, 0.3, 0xe6e3da);
}

/** Patio on the east side, held by the concrete wall of the parking. */
function patio() {
  const { batches } = getBuildingContext(), h = 7.93, END = 11.79;
  slabs(EAST, 1.94, 11, 7, h, 0xb8a48f);
  polygonSurface([[EAST, 1.92], [END, 1.92], [END, 5.5], [EAST, 5.5]].map(([u, v]) => homeAt(u, v)), batches.aged, color(0x81776a), () => h - 0.012);
  const front = edge([7.34, 1.92], [END, 1.92], 0, -1);
  facadePanel(front, "aged", 0, front.len, h - 0.3, h - 0.3, h - 0.012, h - 0.012, color(0xb7b3a9));
  part("aged", END + 0.07, 3.71, h - 0.06, 0.13, 3.58, 0.2, 0xc2bdb1);
  // Brick landing at the foot of the steps, flower bed edged with white stones.
  const landing = [[END + 0.14, 3.32], [12.3, 3.42], [13.35, 4.1], [13.2, 4.78], [12.6, 5.12], [END + 0.14, 5.36]].map(([u, v]) => homeAt(u, v));
  polygonSurface(landing, batches.pavers ?? batches.stone, color(0xc07f72), () => h + 0.02);
  for (let i = 0; i < landing.length; i++) { const a = landing[i], b = landing[(i + 1) % landing.length], e = segment(a, b, -1); facadePanel(e, "aged", 0, e.len, h - 0.25, h - 0.25, h + 0.02, h + 0.02, color(0x9f8478)); }
  for (let k = 0; k < 15; k++) { const [u, v] = k < 8 ? [END + 0.26, 2.0 + k * 0.17] : [END + 0.3 + (k - 7) * 0.15, 3.24 + (k - 7) * 0.02], [x, z] = homeAt(u, v); rock(x, h + 0.03, z, 0.075, 0.055, 0.06, k * 1.7, color(0xe9e6de), k); }
  const [bx, bz] = homeAt(12.75, 2.75);
  for (const [i, [a, b]] of [[-0.22, 0.02], [0.05, -0.16], [0.24, 0.1], [0, 0.18]].entries()) pottedFlowers(bx + a, h + 0.02, bz + b, 0.2, [0xe9a3b4, 0xf3cdd2], { seed: i });
  const [gx, gz] = homeAt(11.35, 2.25);
  profile(gx, h, gz, [[0, 0], [0.13, 0], [0.19, 0.3], [0.17, 0.3], [0, 0.27]], 0, "tiles", 0xb06a4c, 14);
  pottedFlowers(gx, h + 0.26, gz, 0.24, [0xcc1a1c, 0xdc3a2c]);
  // Two oleanders in pots, on either side of the foot of the steps: pink on terracotta, white on ivory (photos of the owner).
  for (const [k, [u, v, pot, tints]] of [[12.15, 4.86, 0xb56a55, [0xe8688a, 0xf4a3b4]], [13.3, 3.48, 0xd6cfc0, [0xf3e6e6, 0xfaf4f0]]].entries()) {
    const [x, z] = homeAt(u, v);
    profile(x, h + 0.02, z, [[0, 0], [0.245, 0], [0.255, 0.03], [0.22, 0.035], [0.28, 0.36], [0.33, 0.37], [0.335, 0.45], [0.30, 0.46], [0.285, 0.38]], 0, "paint", pot, 20);
    profile(x, h + 0.40, z, [[0.292, 0], [0.18, 0.02], [0, 0.025]], 0, "dirt", 0x4a3b2c, 20);
    plantFlower("oleander", x, h + 0.40, z, { size: 0.92 + 0.08 * k, yaw: 1.1 + k * 2.2, tints, seed: k, high: 0.9 });
  }
  // Oval table and chairs.
  const [tx, tz] = homeAt(8.95, 2.95);
  const oval = Array.from({ length: 28 }, (_, i) => homeAt(8.95 + 0.86 * Math.cos((i * Math.PI) / 14), 2.95 + 0.55 * Math.sin((i * Math.PI) / 14)));
  polygonSurface(oval, batches.paint, color(WHITE), () => h + 0.735);
  polygonSurface(oval, batches.paint, color(0xc9c9c4), () => h + 0.69, true);
  for (let i = 0; i < 28; i++) { const e = segment(oval[i], oval[(i + 1) % 28], -1), out = e.normal[0] * (oval[i][0] - tx) + e.normal[1] * (oval[i][1] - tz) > 0 ? e : segment(oval[i], oval[(i + 1) % 28], 1); facadePanel(out, "paint", 0, out.len, h + 0.69, h + 0.69, h + 0.735, h + 0.735, color(WHITE)); }
  for (const s of [-1, 1]) for (const d of [-1, 1]) rod("paint", [8.95 + s * 0.6, 2.95 + d * 0.34, h], [8.95 + s * 0.5, 2.95 + d * 0.28, h + 0.7], 0.06, WHITE, false, 0.05);
  chair(8.75, 3.95, h, Math.PI + 0.1);
  chair(10.2, 3.0, h, Math.PI / 2);
  chair(7.7, 2.9, h, -Math.PI / 2 + 0.15);
  // Slatted bench against the wall, nesting box above it.
  for (const u of [8.4, 9.5]) { rod("iron", [u, 5.1, h], [u, 5.12, h + 0.42], 0.03, 0x2e2b2a); rod("iron", [u, 5.36, h], [u, 5.44, h + 0.82], 0.03, 0x2e2b2a); }
  for (const v of [5.08, 5.19, 5.3]) part("timber", 8.95, v, h + 0.43, 1.35, 0.085, 0.028, 0x4d4039);
  for (const y of [0.58, 0.7, 0.81]) part("timber", 8.95, 5.41, h + y, 1.35, 0.026, 0.085, 0x4d4039);
}

/** Parking in front of the garage: its bare concrete wall, the fence on it. */
function parking() {
  const V = 5.5, T = 0.36, END = 12.06, e = edge([EAST, V], [END, V], 0, -1), n = 6, grey = color(0xbfc1c4);
  for (let k = 0; k < n; k++) facadePanel(e, "plaster", (e.len * k) / n, (e.len * (k + 1)) / n, 7.7, 7.7, PARKING, PARKING, grey);
  const end = edge([END, V], [END, V + T], 1, 0);
  facadePanel(end, "plaster", 0, end.len, 7.6, 7.6, PARKING, PARKING, grey);
  part("aged", (EAST + END) / 2, V + T / 2, PARKING + 0.035, END - EAST + 0.04, T + 0.04, 0.07, 0xb3b0a7);
  guard([8.75, V + 0.17], [END - 0.18, V + 0.17], PARKING + 0.07, 1, { shade: GREY, round: true, heights: [0.16, 0.45, 0.75], post: 0.88, posts: 3 });
  guard([12.4, 6.3], [14.75, 9.0], level(12.6, 6.6), 1, { shade: GREY, round: true, heights: [0.22, 0.5], post: 0.62, posts: 3, shoe: false, toFloor: level(14.7, 9.1) });
  const box9 = edge([8.7, V], [9.3, V], 0, -1);
  fixtureBox(box9, "timber", box9.len / 2, 9.42, 0.1, 0.24, 0.22, 0.17, 0xb07a44);
  fixtureBox(box9, "timber", box9.len / 2, 9.545, 0.12, 0.34, 0.03, 0.26, 0x39332e);
  fixtureBox(box9, "iron", box9.len / 2, 9.43, 0.187, 0.045, 0.045, 0.006, 0x15110d);
}

/** Slate steps up to the road: two slabs each, held on the downhill side by a peeled log. */
function steps() {
  STEPS.forEach(([u, v, h], k) => {
    const a = STEPS[Math.max(0, k - 1)], b = STEPS[Math.min(STEPS.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], turn = Math.atan2(t[1], t[0]);
    for (const s of [-1, 1]) part("plaster", u - t[1] * s * 0.268, v + t[0] * s * 0.268, h - 0.03 + 0.004 * s * (noise(k * 2.3) - 0.5), 0.42, 0.52, 0.05, [0x6d717b, 0x60646d, 0x767a83][(k * 2 + (s > 0)) % 3], turn);
    const n = [u - t[0] * 0.27, v - t[1] * 0.27], wide = 0.60 + 0.06 * noise(k * 5.1), at = (s) => [n[0] - t[1] * s * wide, n[1] + t[0] * s * wide, h - 0.088 + 0.008 * s * (noise(k * 3.9) - 0.5)];
    rod("freshTimber", at(1), at(-1), 0.088, [0x7f7a70, 0x6f6b62, 0x777266][k % 3], true, 0.088);
  });
}

/** Plan of a fluted concrete pale, 17 cm wide: two rounded ribs and a groove; along the row, towards the steps. */
const PALE = [[-0.082, -0.05], [-0.082, 0.018], [-0.07, 0.042], [-0.045, 0.054], [-0.022, 0.044], [-0.011, 0.016], [0.011, 0.016], [0.022, 0.044], [0.045, 0.054], [0.07, 0.042], [0.082, 0.018], [0.082, -0.05]];
function pale(u, v, along, out, low, high, shade) {
  const { batches } = getBuildingContext(), turned = along[0] * out[1] - along[1] * out[0] > 0 ? [...PALE].reverse() : PALE;
  const plan = turned.map(([a, o]) => homeAt(u + along[0] * a + out[0] * o, v + along[1] * a + out[1] * o)), n = plan.length, slide = 7 * noise(u * 9.1 + v * 5.3);
  for (let i = 0; i < n; i++) {
    const p = plan[i], q = plan[(i + 1) % n], s = slide + i * 0.02;
    batches.aged.quad([p[0], low, p[1]], [q[0], low, q[1]], [q[0], high, q[1]], [p[0], high, p[1]], shade, [[s, low * 0.5], [s + 0.02, low * 0.5], [s + 0.02, high * 0.5], [s, high * 0.5]]);
  }
  polygonSurface(plan, batches.aged, color(shade).multiplyScalar(0.94), () => high);
}

/** Tiers of fluted concrete pales between the parking wall and the steps, the earth behind each row (photos of the owner). */
function bankTiers() {
  const { batches } = getBuildingContext();
  BANK_TIERS.forEach(({ base, top, points }, k) => {
    let owed = 0;
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const along = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], foot = bankAt(b[2], 0), far = bankAt(b[2], 1), side = along[0] * (foot.v - far.v) - along[1] * (foot.u - far.u) > 0 ? 1 : -1, out = [-along[1] * side, along[0] * side];
      for (owed += l; owed >= 0.17; owed -= 0.17) {
        const t = Math.min(1, 1 - (owed - 0.17) / l), row = i * 3.7 + k * 11;
        pale(mix(a[0], b[0], t), mix(a[1], b[1], t), along, out, base - 0.3, top + 0.01 + 0.035 * Math.floor(3 * noise(row)), color(0xe0d2bb).multiplyScalar(0.86 + 0.2 * noise(row * 2.1)));
      }
      // Earth from this row back to the next one, or to where the bank is no wider.
      const next = BANK_TIERS[k + 1]?.points;
      if (!next) continue;
      const back = (p) => { const r = next[Math.min(next.length - 1, Math.round(p[2] * 90))]; return homeAt(r[0], r[1]); };
      polygonSurface([homeAt(a[0], a[1]), homeAt(b[0], b[1]), back(b), back(a)], batches.dirt, color(0x9a8a6c), () => top - 0.03);
    }
  });
}

/**
 * Lavenders of the bank and of the steps (photos of the owner): violet mounds that spill over the upper tiers, cushions cut back along the steps,
 * and on the other side one long hedge of lavandin, faded towards the top.
 */
function lavenders() {
  const VIOLET = [0xa874dc, 0xc79cec], MAUVE = [0xab92da, 0xcfbce8], FADED = [0xc2b4d2, 0xd8d0d0], CUT = [0x9aa58a, 0xb4bda0];
  const plant = (kind, u, v, h, size, tints, lean, k) => {
    const [x, z] = homeAt(u, v), [x1, z1] = homeAt(u + lean[0], v + lean[1]);
    plantFlower(kind, x, h, z, { size, tints, yaw: k * 2.4, seed: k, up: [x1 - x, 1, z1 - z], high: 0.5 });
  };
  // [tier, place along the bank, size, kind]
  for (const [k, [tier, s, size, kind]] of [
    [6, 0.07, 1.25, "lavender"], [6, 0.18, 1.35, "lavender"], [6, 0.29, 1.4, "lavender"], [6, 0.40, 1.35, "lavender"], [6, 0.51, 1.3, "lavender"], [6, 0.62, 1.25, "lavender"], [6, 0.74, 1.2, "lavandin"], [6, 0.86, 1.1, "lavandin"],
    [5, 0.13, 0.9, "lavandin"], [5, 0.28, 1.15, "lavender"], [5, 0.44, 1.15, "lavender"], [5, 0.58, 1.05, "lavender"], [5, 0.72, 0.7, "lavender"], [4, 0.34, 1.1, "lavender"], [4, 0.50, 1.0, "lavender"], [4, 0.18, 0.7, "lavandin"],
    [3, 0.24, 1.3, "lavenderball"], [3, 0.41, 1.15, "lavender"], [2, 0.34, 1.15, "lavenderball"], [1, 0.27, 0.75, "lavandin"], [1, 0.14, 0.6, "lavenderball"],
  ].entries()) {
    const { points, top } = BANK_TIERS[tier], [u, v, at] = points[Math.min(points.length - 1, Math.round(s * 90))], f = bankAt(at, 0), g = bankAt(at, 1), l = Math.hypot(f.u - g.u, f.v - g.v), out = [(f.u - g.u) / l, (f.v - g.v) / l];
    plant(kind, u - out[0] * 0.13, v - out[1] * 0.13, top - 0.04, size, { lavender: VIOLET, lavandin: MAUVE, lavenderball: CUT }[kind], [out[0] * 0.42, out[1] * 0.42], k + 3);
  }
  const HEDGE = 40;
  for (let k = 0; k < HEDGE; k++) {
    const t = 0.7 + (k / (HEDGE - 1)) * 13.8, i = Math.floor(t), [a, b] = [STEPS[i], STEPS[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    const n = noise(k * 4.3), d = (k % 2 ? 1.55 : 1.06) + 0.12 * (n - 0.5), u = mix(a[0], b[0], t - i) + out[0] * d, v = mix(a[1], b[1], t - i) + out[1] * d, low = k < 9 && k % 4 !== 3;
    plant(low ? "lavender" : "lavandin", u, v, level(u, v) - 0.03, (low ? 1.12 : 1.18) * (0.88 + 0.24 * noise(k * 2.9)), low ? VIOLET : k / HEDGE + 0.25 * n > 0.82 ? FADED : MAUVE, [out[0] * 0.14, out[1] * 0.14], k + 20);
  }
  // Weeds between the logs and the lavenders.
  const weeds = [];
  for (let k = 0; k < 22; k++) {
    const i = Math.min(15, Math.floor(k * 0.72)), [a, b] = [STEPS[i], STEPS[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), side = k % 3 ? 0.72 : -0.66, t = noise(k * 7.7);
    weeds.push([...homeAt(mix(a[0], b[0], t) + ((b[1] - a[1]) / l) * side, mix(a[1], b[1], t) - ((b[0] - a[0]) / l) * side), 0.22 + 0.2 * noise(k * 3.1)]);
  }
  flowerBed("greens", weeds, [0xffffff, 0xffffff], { seed: 9 });
}

/** `front` and `west`: façades of surveyHouse.js. */
export function addVillardYard(front, west) {
  pavedYard(front);
  garageDoor(west);
  terrace();
  lawn();
  patio();
  parking();
  steps();
  bankTiers();
  lavenders();
  for (const u of [6.75, 7.3]) planter(u, 13.05, level(u, 13.05), 0.42, 0xdedbd2, [0xcc1a1c, 0xdc3a2c]);
}
