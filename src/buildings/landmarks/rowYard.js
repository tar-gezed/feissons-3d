// House 49, in front of it: steel terrace on its two posts over the firewood, stairs from the balcony to the terrace and from
// the terrace to the yard, fence on its low wall, gate, stone border of the garden.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BORDER, DECK, rowAt as plan, YARD_WALL } from "../../world/laneHouses.js";
import { getBuildingContext } from "../context.js";
import { flight } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, fixtureBox, polygonSurface, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { rubbleWall } from "../stonework.js";
import { at, south } from "./rowHouse.js";

const RAIL = 0x332c29, STAIR = [5.44, 6.2];
const ring = (...points) => points.map((p) => plan(...p));

/** Railing of the terrace along (u, v) points: posts, three bars, perforated sheets stood off the floor. */
function railing(points) {
  for (let i = 1; i < points.length; i++) {
    const e = segment(plan(...points[i - 1]), plan(...points[i]), -1), n = Math.max(1, Math.round(e.len / 1.95));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("paint", e.at((e.len * k) / n, DECK - 0.2, 0), e.at((e.len * k) / n, DECK + 1.08, 0), 0.05, RAIL);
    for (const [h, size] of [[1.1, 0.055], [0.96, 0.028], [0.82, 0.028], [0.12, 0.028]]) beam("paint", e.at(0, DECK + h, 0), e.at(e.len, DECK + h, 0), size, RAIL, true);
    // Holes of 5 mm read as a grey veil from a metre on: a see-through sheet between its folded edges.
    for (let k = 0; k < n; k++) {
      const a = (e.len * k) / n + 0.05, b = (e.len * (k + 1)) / n - 0.05;
      fixtureBox(e, "balustradeGlass", (a + b) / 2, DECK + 0.47, 0.035, b - a, 0.62, 0.004, 0x8a8c8a);
      for (const h of [0.16, 0.78]) fixtureBox(e, "paint", (a + b) / 2, DECK + h, 0.035, b - a, 0.02, 0.014, 0x7a7976);
    }
  }
}

function deck() {
  const { batches } = getBuildingContext(), [W, E, B, F] = [1.4, 5.55, -0.82, 2.1], S1 = STAIR[1], NOTCH = [0.62, 1.4];
  const floor = [[W, B], [E, B], [E, NOTCH[0]], [S1, NOTCH[0]], [S1, NOTCH[1]], [E, NOTCH[1]], [E, F], [W, F]];
  polygonSurface(ring(...floor), batches.timber, color(0x8d7058), () => DECK);
  polygonSurface(ring(...floor), batches.timber, color(0xb08a5c), () => DECK - 0.27, true);
  // Steel channel all round, square posts, straps of the railing.
  const band = (a, b) => { const e = segment(plan(...a), plan(...b), -1); beam("paint", e.at(0, DECK - 0.14, 0.02), e.at(e.len, DECK - 0.14, 0.02), 0.05, 0x4b3d36, false, 0.27); };
  band([W, B], [W, F]);
  band([W, F], [E, F]);
  band([E, F], [E, NOTCH[1]]);
  band([E, NOTCH[1]], [S1, NOTCH[1]]);
  band([S1, NOTCH[1]], [S1, NOTCH[0]]);
  band([S1, NOTCH[0]], [E, NOTCH[0]]);
  band([E, NOTCH[0]], [E, B]);
  for (const u of [1.95, 5.2]) beam("paint", at(u, 1.7, ground(...plan(u, 1.7)) - 0.1), at(u, 1.7, DECK - 0.27), 0.15, 0x4b3d36);
  for (let k = 0; k < 5; k++) south(F).put("paint", mix(W + 0.28, E - 0.28, k / 4), DECK - 0.1, 0.075, 0.075, 0.2, 0.05, 0x3a332f);
  railing([[W, B + 0.04], [W, F], [E, F], [E, NOTCH[1]], [S1 + 0.02, NOTCH[1]]]);
  // Light frame of the awning, folded up.
  const mast = 67.4, bar = 0x4a3d37;
  for (const u of [1.62, E - 0.03]) {
    beam("paint", at(u, F - 0.08, DECK), at(u, F - 0.08, mast), 0.05, bar);
    beam("paint", at(u, F - 0.08, mast), at(u, -0.6, 67.5), 0.05, bar, false, 0.07);
  }
  beam("paint", at(1.6, F - 0.08, mast), at(E, F - 0.08, mast), 0.05, bar, false, 0.06);
}

function stairs() {
  // Red-brown stair of the balcony: a winding corner against the block, then straight down to the terrace.
  const [S0, S1] = STAIR, wood = 0x8a5a42, top = 67.45, corner = 66.65, foot = 0.62, back = -1.76, turn = -0.98, { batches } = getBuildingContext();
  const level = (k) => top - ((top - corner) * k) / 4, side = color(0x84583f);
  // Winders closed down to the next one, so that the flight reads as one box of boards.
  const tread = (outline, y) => {
    const shape = ring(...outline), drop = (top - corner) / 4 + 0.05;
    polygonSurface(shape, batches.timber, color(0x9a7050), () => y);
    polygonSurface(shape, batches.timber, color(0x7a5744), () => y - drop, true);
    shape.forEach(([x, z], k) => {
      const [p, q] = shape[(k + 1) % shape.length], run = Math.hypot(p - x, q - z), uv = [[5, 0], [5 + run, 0], [5 + run, drop], [5, drop]];
      batches.timber.quad([x, y - drop, z], [p, y - drop, q], [p, y, q], [x, y, z], side, uv);
    });
  };
  tread([[S1, back], [6.46, back], [6.46, turn], [S1, turn]], level(1));
  tread([[S1, turn], [S1, back], [5.72, back]], level(2));
  tread([[S1, turn], [5.72, back], [S0, back], [S0, -1.36]], level(3));
  tread([[S1, turn], [S0, -1.36], [S0, turn]], level(4));
  flight({ from: [...plan((S0 + S1) / 2, turn), corner], to: [...plan((S0 + S1) / 2, foot), DECK], width: S1 - S0, count: 11 }, 0x9a7050, "timber");
  const guard = (a, b, y0, y1, n) => {
    const p = (t, h) => at(mix(a[0], b[0], t), mix(a[1], b[1], t), mix(y0, y1, t) + h);
    for (const [h, size, high] of [[-0.12, 0.05, 0.22], [0.14, 0.045, 0.08], [0.78, 0.045, 0.08], [0.92, 0.1, 0.05]]) beam("timber", p(0, h), p(1, h), size, wood, false, high);
    for (let k = 0; k < n; k++) beam("timber", p((k + 0.5) / n, 0.02), p((k + 0.5) / n, 0.86), 0.028, color(0x9a5a42).multiplyScalar(0.85 + 0.3 * noise(k * 6.1)), false, 0.1);
    for (const t of [0, 1]) beam("timber", p(t, -0.2), p(t, 0.98), 0.09, wood);
  };
  guard([6.46, -0.93], [S1 + 0.03, -0.93], top, level(3), 2);
  guard([S1 + 0.03, -0.93], [S1 + 0.03, foot], level(3), DECK + 0.1, 10);
  // Steel stair from the terrace to the yard, in front of the round tower.
  const v = 1.01, end = 8.95, low = ground(...plan(end + 0.1, v)) + 0.02, metal = 0x40352f, count = Math.round((DECK - low) / 0.185);
  for (let k = 1; k < count; k++) {
    const u = mix(S1, end, (k - 0.5) / (count - 1)), y = mix(DECK, low, k / count);
    box("paint", ...at(u, v, y - 0.02), (end - S1) / (count - 1) + 0.02, 0.04, 0.68, 0.23, 0x5a5049);
  }
  for (const s of [-1, 1]) {
    const d = v + s * 0.37, p = (t, h) => at(mix(S1, end, t), d, mix(DECK, low, t) + h);
    beam("paint", p(0, -0.13), p(1, -0.1), 0.02, metal, false, 0.2);
    for (const [h, size] of [[0.98, 0.045], [0.55, 0.022]]) beam("paint", p(0, h), p(1, h), size, metal, true);
    for (const t of [0.01, 0.5, 0.99]) beam("paint", p(t, -0.05), p(t, 0.98), 0.035, metal);
  }
}

/** Firewood sheltered under the terrace against the wall, split logs in three stacks. */
function firewood() {
  const f = south(-0.82), level = (u) => ground(f.e.at(u, 0, 0.3)[0], f.e.at(u, 0, 0.3)[2]) + 0.06;
  logPile(f.e, f.map(1.5), f.map(3.3), level, (u) => level(u) + 1.25 + 0.05 * Math.sin(u * 5), 0.42, 49, 0xb0a190, 0.4);
  for (const u of [1.44, 3.36]) f.put("timber", u, level(f.map(u)) + 0.6, 0.22, 0.08, 1.35, 0.4, 0x7d6b58);
}

function yard() {
  // Low wall of pale stones, three grey rails over it.
  const top = (x, z) => mix(62.72, 62.35, Math.min(1, Math.hypot(x - YARD_WALL[0][0], z - YARD_WALL[0][1]) / 7));
  rubbleWall(YARD_WALL, { width: 0.34, shade: 0xb9b6ab, cap: 0xaeaba0, seed: 49, topAt: top });
  for (let i = 1; i < YARD_WALL.length; i++) {
    const e = segment(YARD_WALL[i - 1], YARD_WALL[i], -1), n = Math.round(e.len / 1.8), y = (u) => { const [x, , z] = e.at(u, 0, 0); return top(x, z); };
    for (let k = i > 1 ? 1 : 0; k <= n; k++) { const u = (e.len * k) / n; beam("timber", e.at(u, y(u) - 0.1, 0), e.at(u, y(u) + 1.12, 0), 0.1, 0x8a8176); }
    for (const [h, tone] of [[0.24, 0x9a9084], [0.62, 0xa39889], [1.02, 0x948a7e]]) beam("timber", e.at(0, y(0) + h, 0.065), e.at(e.len, y(e.len) + h, 0.065), 0.045, tone, false, 0.15);
    if (i === 2) signBoard("number44", e, 0.35, y(0.35) + 1.02, 0.092, { thick: 0.012 });
  }
  // Gate of brown steel bars between two capped posts.
  const [a, b] = [[-83.2, -7.05], [-81.75, -1.85]], e = segment(a, b, -1), floor = (u) => { const [x, , z] = e.at(u, 0, 0); return ground(x, z); }, brown = 0x43362f;
  const high = Math.max(floor(0), floor(e.len)), low = high + 0.08;
  for (const u of [0, e.len]) {
    const [x, , z] = e.at(u, 0, 0);
    box("paint", x, floor(u) + 0.78, z, 0.3, 1.75, 0.3, e.yaw, brown);
    const c = floor(u) + 1.655, { paint } = getBuildingContext().batches, h = 0.17, p = (i, j) => { const q = e.at(u + i * h, c, j * h); return q; }, tip = [x, c + 0.14, z];
    for (const [i, j, k, l] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) {
      const [q, r] = [p(i, j), p(k, l)], up = (r[0] - q[0]) * (tip[2] - q[2]) - (r[2] - q[2]) * (tip[0] - q[0]) < 0;
      paint.tri(...(up ? [q, r, tip] : [r, q, tip]), color(0x4d3f37), [[0, 0], [1, 0], [0.5, 1]]);
    }
  }
  const middle = e.len / 2;
  for (const [p, q] of [[0.19, middle - 0.012], [middle + 0.012, e.len - 0.19]]) {
    for (const u of [p + 0.03, q - 0.03]) beam("paint", e.at(u, low, 0), e.at(u, low + 1.42, 0), 0.06, brown);
    for (const h of [0.04, 0.42, 1.4]) beam("paint", e.at(p, low + h, 0), e.at(q, low + h, 0), 0.045, brown);
    beam("paint", e.at(p + 0.05, low + 0.23, 0), e.at(q - 0.05, low + 0.23, 0), 0.012, 0x382d28, false, 0.36);
    const n = Math.round((q - p) / 0.13);
    for (let k = 1; k < n; k++) beam("paint", e.at(mix(p, q, k / n), low + 0.42, 0), e.at(mix(p, q, k / n), low + 1.39, 0), 0.024, brown);
  }
  // Stones round the garden.
  rubbleWall(BORDER, { width: 0.3, shade: 0xaaa69b, cap: 0xa5a196, seed: 18, topAt: (x, z) => ground(x, z) + 0.2 });
}

export function addRowYard() {
  deck();
  stairs();
  firewood();
  yard();
}
