// Everything that stands around the Maison du Villard, from the photos of the owner and the drone views (see
// world/villardYard.js for how they were measured): what is useful to the place, and none of the clutter of the day.
import { color, mix, noise } from "../../core/utils.js";
import { homeAt, LAWN_WALL, LOG_ROWS, PAVED, PAVING, TERRACE } from "../../world/villardYard.js";
import { getBuildingContext } from "../context.js";
import { climber } from "../facades/helpers.js";
import { logPile } from "../logPile.js";
import { beam, facadePanel, fixtureBox, polygonSurface, pottedFlowers, profile } from "../primitives.js";
import { rubbleWall } from "../stonework.js";
import { board, EAST, edge, GREY, guard, level, part, rod, STEEL, WEST, WHITE } from "./villardFrame.js";
import { addVillardPatio } from "./villardPatio.js";
import { addVillardSteps } from "./villardSteps.js";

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
  const { batches } = getBuildingContext(), W = -5.86, E = EAST, S = -1.85, BACK = 3.05, UNDER = TERRACE - 0.22;
  const ring = [[W, BACK], [W, S], [E, S], [E, 0], [WEST, 0], [WEST, BACK]], world = ring.map(([u, v]) => homeAt(u, v));
  polygonSurface(world, batches.aged, color(0xc9c5bb), () => TERRACE);
  polygonSurface(world, batches.aged, color(0xb9b5ab), () => UNDER, true);
  for (const [a, b, du, dv] of [[[W, BACK], [W, S], -1, 0], [[W, S], [E, S], 0, -1], [[E, S], [E, 0], 1, 0]]) { const e = edge(a, b, du, dv); facadePanel(e, "aged", 0, e.len, UNDER, UNDER, TERRACE, TERRACE, color(0xc4c0b5)); }
  guard([W + 0.07, S + 0.1], [7.48, S + 0.1], TERRACE, 1, { posts: 11 });
  guard([W + 0.07, S + 0.1], [W + 0.07, 2.72], TERRACE, -1, { posts: 4, fresh: [2, 3] });
  rod("iron", [W + 0.12, S + 0.14, PAVING - 0.3], [W + 0.12, S + 0.14, UNDER], 0.03, STEEL, true);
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
  foldedParasol(px, h, pz);
  deckChair(-4.5, 2.0, TERRACE, 0.35, 0xe6e3da);
  deckChair(-4.45, 0.75, TERRACE, 0.3, 0xe6e3da);
}

/** Parasol folded round its pole: eight deep pleats held by a strap, the ends of the ribs showing under the cloth. */
function foldedParasol(x, foot, z) {
  const { batches } = getBuildingContext(), low = foot + 0.98, tall = 1.28, around = 48, cloth = color(0x515664).multiplyScalar(1.25);
  const wide = (t) => (0.028 + 0.1 * Math.pow(1 - t, 0.75)) * (1 - 0.42 * Math.exp(-(((t - 0.36) / 0.07) ** 2))) * (0.86 + 0.14 * Math.min(1, t / 0.06));
  const at = (k, t) => {
    const a = (k / around) * 2 * Math.PI + 0.25 * t, fold = Math.cos((k / around) * 2 * Math.PI * 8), r = wide(t) * (0.78 + 0.27 * fold);
    return [x + r * Math.cos(a), low + tall * t + (t === 0 ? 0.03 * (0.5 - 0.5 * fold) : 0), z + r * Math.sin(a)];
  };
  const levels = [0, 0.06, 0.16, 0.27, 0.32, 0.36, 0.4, 0.46, 0.58, 0.72, 0.86, 0.96, 1];
  for (let i = 1; i < levels.length; i++) for (let k = 0; k < around; k++) {
    const shade = cloth.clone().multiplyScalar(0.72 + 0.3 * (0.5 + 0.5 * Math.cos(((k + 0.5) / around) * 2 * Math.PI * 8)));
    batches.paint.quad(at(k, levels[i - 1]), at(k, levels[i]), at(k + 1, levels[i]), at(k + 1, levels[i - 1]), shade, [[0, 0], [0, 1], [1, 1], [1, 0]]);
  }
  profile(x, low + tall * 0.345, z, [[0.063, 0], [0.066, 0.005], [0.066, 0.03], [0.063, 0.035]], 0, "paint", 0x3a3d47, 20);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * Math.PI, r = 0.095; beam("paint", [x + r * Math.cos(a), low + 0.02, z + r * Math.sin(a)], [x + r * 0.95 * Math.cos(a), low - 0.03, z + r * 0.95 * Math.sin(a)], 0.004, 0xb9b8b2, true); }
  profile(x, low + tall - 0.01, z, [[0.03, 0], [0.026, 0.03], [0.008, 0.06], [0, 0.062]], 0, "paint", 0x3a3d47, 12);
}

/** `front` and `west`: façades of surveyHouse.js. */
export function addVillardYard(front, west) {
  pavedYard(front);
  garageDoor(west);
  terrace();
  lawn();
  addVillardPatio();
  addVillardSteps();
  for (const u of [6.75, 7.3]) planter(u, 13.05, level(u, 13.05), 0.42, 0xdedbd2, [0xcc1a1c, 0xdc3a2c]);
}
