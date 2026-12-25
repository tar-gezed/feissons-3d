// Terraced garden below house 46: pale walls with an arched niche, kitchen garden plots, table on the lawn, parasol, and shed 896 with
// its lean-to (DJI_0114, DJI_0118, Savoie PCRS 5 cm, IGN LiDAR HD for the roofs).
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ANNEX_WALL, BED_WALL, LAWN_WALL_46, TABLE_46, TERRACE_WALL } from "../../world/stoneGarden.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import { boardWall } from "../facades/helpers.js";
import { flowerBed } from "../flowerBeds.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { archFace, beam, box, fixtureBox, paneWindow, segment } from "../primitives.js";
import { rubbleWall } from "../stonework.js";
import { picnicTable } from "./churchYard.js";
import { plantFlower } from "../planting.js";
import { vegetableRow } from "./kitchenGardens.js";

const LIME = 0xe6dccb, CEMENT = 0xc9c1b3;

export function addStoneGarden() {
  walls();
  beds();
  parasol(-135.5, -43.0);
  picnicTable(-141.9, -37.1, -0.72);
  table();
  shed();
}

function walls() {
  const wall = (line, options) => rubbleWall(line.map(([x, z]) => [x, z]), { topAt: (x, z) => wallTop(line, x, z), width: 0.36, material: "limed", shade: LIME, flat: CEMENT, ...options });
  wall(TERRACE_WALL, { seed: 46 });
  wall(LAWN_WALL_46, { seed: 47, width: 0.24 });
  wall(ANNEX_WALL, { seed: 48 });
  wall(BED_WALL, { seed: 49, material: "stone", shade: 0xb9b1a2, flat: null, cap: 0xa8a194 });
  // Niche in a thicker piece of the terrace wall, higher than the rest.
  const [a, b] = [[-134.55, -39.22], [-133.1, -38.35]], e = segment(a, b, -1), [x, , z] = e.at(e.len / 2, 0, -0.3), foot = ground(...[0, 2].map((k) => e.at(e.len / 2, 0, 0.3)[k]));
  box("limed", x, (foot - 0.4 + 65.2) / 2, z, e.len, 65.2 - foot + 0.4, 0.62, e.yaw, LIME);
  fixtureBox(e, "aged", e.len / 2, 65.24, -0.3, e.len + 0.1, 0.09, 0.74, CEMENT);
  archFace(e, e.len / 2, foot + 0.12, 0.66, 1.3, "paint", 0x1b1814, 0.02, "stone");
  // Edge of the lawn above the plots, line of stones between them and the shed.
  rubbleWall([[-137.5, -35.75], [-134.8, -33.75], [-132.6, -32.55]], { topAt: (px, pz) => ground(px + 0.25, pz - 0.35) + 0.16, width: 0.3, material: "limed", shade: LIME, flat: CEMENT, seed: 51 });
  rubbleWall([[-129.6, -31.75], [-131.9, -27.8]], { height: 0.3, width: 0.4, shade: 0xc9bea8, cap: 0xc2b79f, seed: 50 });
}

/** Rows of October in the two plots, frame of the raised bed, climbing plants of the terrace. */
function beds() {
  const row = (crop, a, b, seed) => vegetableRow(crop, a, b, seed);
  const at = (u, v) => [-136.7 + 0.84 * u - 0.55 * v, -34.0 + 0.54 * u + 0.84 * v];
  for (const [i, crop] of ["leek", "leek", "cabbage", "beet", "leek", "cabbage"].entries()) row(crop, at(0.5 + 0.7 * noise(i * 3.1), 0.45 + i * 0.52), at(4.9 + 0.8 * noise(i * 1.9), 0.45 + i * 0.52), 460 + i);
  for (const [i, crop] of ["cabbage", "leek", "beet"].entries()) row(crop, [-132.3 + i * 0.5, -34.35 + i * -0.45], [-130.6 + i * 0.4, -33.35 + i * -0.5], 470 + i);
  const frame = [[-121.25, -28.85], [-119.3, -27.75], [-119.85, -26.75], [-121.75, -27.85]].map(([x, z]) => [x, ground(x, z), z]), top = Math.max(...frame.map((p) => p[1])) + 0.24;
  frame.forEach((p, k) => { const q = frame[(k + 1) % 4]; beam("timber", [p[0], top - 0.2, p[2]], [q[0], top - 0.2, q[2]], 0.045, 0xb39a7e, false, 0.4); });
  const { batches } = getBuildingContext();
  batches.dirt.quad(...[...frame].reverse().map(([x, , z]) => [x, top - 0.06, z]), color(0x6b5a48));
  for (let k = 0; k < 6; k++) plantFlower(k % 3 ? "lettuce" : "cabbage", -121.0 + (k % 3) * 0.5 - (k > 2 ? 0.22 : 0), top - 0.07, -28.25 + (k % 3) * 0.29 + (k > 2 ? 0.42 : 0), { yaw: k * 2.4, seed: k });
  // What hangs over the terrace wall.
  const spots = Array.from({ length: 22 }, (_, k) => { const t = k / 21; return [-138.6 + 10.4 * t + 0.4 * noise(k * 3.3), -42.4 + 5.6 * t + 0.13 * Math.sin(t * Math.PI) - 0.55 * noise(k * 1.7), 0.8 + 0.6 * noise(k * 2.3)]; });
  flowerBed("greens", spots.filter((_, k) => k % 2), undefined, { seed: 46 });
  flowerBed("blades", spots.filter((_, k) => k % 4 === 0), undefined, { seed: 48 });
  flowerBed("aster", spots.filter((_, k) => k % 4 === 2), undefined, { seed: 49 });
}

/** Garden table and its benches on flags, below the annex. */
function table() {
  const [x, z] = TABLE_46, yaw = -0.535, c = 0.86, s = 0.51, y = ground(x, z), at = (u, v) => [x + c * u - s * v, z + s * u + c * v], grey = 0xb5ada0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
    const [px, pz] = at(-1.6 + i * 0.8, -1.12 + j * 0.75);
    box("aged", px, y - 0.02, pz, 0.77, 0.09, 0.72, yaw, color(0xb9b2a4).multiplyScalar(0.88 + 0.2 * noise(i * 5.1 + j * 2.3)));
  }
  const slab = (u, v, w, d, h) => { for (let k = 0; k < Math.round(d / 0.15); k++) { const [px, pz] = at(u, v - d / 2 + 0.075 + k * 0.15); box("timber", px, y + h, pz, w, 0.04, 0.138, yaw, color(grey).multiplyScalar(0.9 + 0.2 * noise(k * 3.7 + u))); } };
  const legs = (u, v, w, d, h) => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [px, pz] = at(u + (i * w) / 2, v + (j * d) / 2); box("timber", px, y + h / 2 + 0.02, pz, 0.08, h, 0.08, yaw, 0x968c7f); } };
  slab(0, 0, 1.7, 0.9, 0.74);
  legs(0, 0, 1.45, 0.7, 0.7);
  for (const v of [-0.85, 0.85]) { slab(0, v, 1.6, 0.3, 0.45); legs(0, v, 1.3, 0.18, 0.41); }
}

/** Red parasol over a small table, seen on every aerial view. */
function parasol(x, z) {
  const { batches } = getBuildingContext(), y = ground(x, z), n = 8, rim = (k) => [x + 1.0 * Math.cos((k * 2 * Math.PI) / n), y + 2.02, z + 1.0 * Math.sin((k * 2 * Math.PI) / n)], tip = [x, y + 2.42, z], red = 0xc9463a;
  beam("paint", [x, y, z], [x, y + 2.46, z], 0.022, 0xd9d4c8, true);
  for (let k = 0; k < n; k++) {
    const [a, b] = [rim(k), rim(k + 1)], shade = color(red).multiplyScalar(k % 2 ? 1 : 0.94), low = (p) => [p[0], p[1] - 0.13, p[2]];
    batches.paint.tri(a, tip, b, shade, [[0, 0], [0.5, 1], [1, 0]]);
    batches.paint.tri(b, [tip[0], tip[1] - 0.02, tip[2]], a, shade, [[0, 0], [0.5, 1], [1, 0]]);
    batches.paint.quad(low(b), low(a), a, b, shade);
    batches.paint.quad(low(a), low(b), b, a, shade);
  }
  box("paint", x, y + 0.72, z, 0.8, 0.04, 0.8, 0.4, 0xe4e0d6);
  box("aged", x, y + 0.05, z, 0.42, 0.1, 0.42, 0.4, 0x8d8a83);
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) beam("paint", [x + i * 0.3, y, z + j * 0.3], [x + i * 0.3, y + 0.7, z + j * 0.3], 0.016, 0xd6d1c6, true);
}

/** Shed 896: u along its long side, eastwards, v towards the valley. */
function shed() {
  const C = 0.832, D = 0.554, plan = (u, v) => [-128.83 + C * u - D * v, -30.9 + D * u + C * v], { side, wall } = houseKit(plan);
  const U = (x, z) => C * (x + 128.83) + D * (z + 30.9), V = (x, z) => -D * (x + 128.83) + C * (z + 30.9), roof = (u) => 63.3 + 0.145 * u, low = (v) => 63.12 - 0.28 * (v - 4.3), p = plan;
  const uv = ([x, , z]) => [V(x, z) * 0.28, U(x, z) * 0.26], h = (x, z) => roof(U(x, z));
  roofing([
    [[p(0, 0), p(3.4, 0), p(3.4, 4.3), p(0.1, 4.3)], h, "zinc", 0x66727a],
    [[p(3.4, 0), p(7.35, 0), p(7.35, 4.3), p(3.4, 4.3)], h, "zinc", 0x74828a],
    [[p(7.35, 0), p(8.2, 0), p(8.2, 4.3), p(7.35, 4.3)], h, "zinc", 0x9aa1a1],
  ], uv, { fascia: 0x6b625a, timber: 0x7a6858, gutters: false });
  roofing([[[p(0.45, 4.02), p(4.1, 4.02), p(4.2, 6.45), p(0.6, 6.45)], (x, z) => low(V(x, z)), "zinc", 0x4d545c]], ([x, , z]) => [U(x, z) * 0.28, V(x, z) * 0.26], { fascia: 0x5a534d, timber: 0x7a6858, gutters: false });
  const [W, E, N, S, X, OUT] = [0.35, 7.85, 0.3, 4.0, 3.95, 6.15], ORANGE = 0xf0c9b0, BROWN = 0x8d6f5c, foot = (e) => (s) => { const [x, , z] = e.at(s, 0, 0.15); return ground(x, z) - 0.1; };
  const boards = (e, a, b, top, shade, seed) => boardWall(e, a, b, foot(e), top, shade, { width: 0.17, seed, spread: 0.36 });
  const front = side([W, S], [E, S], -1), east = side([E, N], [E, S], 1), back = side([W, N], [E, N], 1), west = side([W, N], [W, S], -1), t = (s) => roof(s + W) - 0.05;
  boards(front, X - W, front.len, t, ORANGE, 3);
  boards(front, 0, X - W, t, BROWN, 1);
  boards(east, 0, east.len, () => roof(E) - 0.05, BROWN, 5);
  boards(back, 0, back.len, t, 0x93877a, 2);
  boards(west, 0, west.len, () => roof(W) - 0.05, 0x93877a, 4);
  paneWindow(front, X - W + 2.05, 63.05, 2.1, 0.72, { columns: 4, frame: 0x7a5442, pane: 0x23211f });
  // Pale door between two brown leaves.
  const [dx, , dz] = east.at(2.55, 0, 0.2), step = ground(dx, dz) + 0.03;
  fixtureBox(east, "timber", 2.55, step + 0.96, 0.08, 0.98, 1.94, 0.05, 0x6d5444);
  for (let k = 0; k < 5; k++) fixtureBox(east, "paint", 2.55 + (k - 2) * 0.16, step + 0.95, 0.11, 0.152, 1.8, 0.03, color(0xc3c8c6).multiplyScalar(0.94 + 0.1 * noise(k * 4.3)));
  for (const y of [0.35, 1.55]) fixtureBox(east, "paint", 2.55, step + y, 0.135, 0.76, 0.1, 0.025, 0xb9bebc);
  fixtureBox(east, "iron", 2.84, step + 0.98, 0.15, 0.03, 0.14, 0.04, 0x35322f);
  const sheets = all([99, "zinc", 0xd3dfe6]), under = (_u, v) => low(v);
  wall([0.65, S], [0.65, OUT], -1, under, sheets);
  wall([0.65, OUT], [X, OUT], -1, under, [[1.9, [[99, "zinc", 0xd3dfe6]]], [99, [[99, "zinc", 0xb9c9d3]]]]);
  wall([X, S], [X, OUT], 1, under, sheets);
}
