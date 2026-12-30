// Uphill front of 171 and 46, one stone house under a single roof of flat grey tiles: porch with its two leaves,
// pier, walled niche, buttress and boarded loft. Positions measured on Street View 46:0-2 and 148:0-2 (Oct. 2024).
import { color } from "../../core/utils.js";
import { letterBox } from "../boxes.js";
import { archFace, beam, facadePanel, fixtureBox, segment } from "../primitives.js";
import { boardWall, sheet } from "../facades/helpers.js";
import { getBuildingContext } from "../context.js";
import { boulder } from "../stonework.js";
import { pierceWall } from "../openings.js";
import { GABLE_46, gableRoof, STONE_HOUSE_VERGES } from "./stoneHouse.js";

const MASONRY = 0xd8c8b0, LARCH = 0xd29a6c, RED_LARCH = 0xc97a50, OAK = 0x8a5f42, TILE = 0x82868a;

/** Verge of the tiled roof: overhanging strip, plank soffit, barge board and the turned-down edge tiles. */
function tiledVerge(e, from, to, height, inner, outer) {
  const { batches } = getBuildingContext();
  const at = (u, d, drop = 0) => e.at(u, height(u) - drop, d);
  sheet(batches, "tiles", at(from, inner), at(to, inner), at(to, outer), at(from, outer), TILE);
  sheet(batches, "timber", at(from, inner, 0.13), at(to, inner, 0.13), at(to, outer, 0.13), at(from, outer, 0.13), 0x9a7452, "bottom");
  beam("timber", at(from, outer - 0.03, 0.2), at(to, outer - 0.03, 0.2), 0.06, color(0xb08a64).multiplyScalar(1.7), false, 0.3);
  const n = Math.round(Math.abs(to - from) / 0.36);
  for (let k = 0; k < n; k++) {
    const a = from + ((to - from) * k) / n, b = from + ((to - from) * (k + 1)) / n;
    beam("tiles", at(a, outer + 0.03, 0.02), at(b, outer + 0.03, -0.02), 0.17, color(TILE).multiplyScalar(1.15 + 0.3 * ((k * 5) % 3) / 2), false, 0.11);
  }
}

/** Purlin end with its diagonal brace against the wall. */
function bracedPurlin(e, u, y, reach, wall = 0.05) {
  fixtureBox(e, "timber", u, y, reach / 2 + wall, 0.3, 0.3, reach, OAK);
  beam("timber", e.at(u, y - 0.85, wall + 0.06), e.at(u, y - 0.12, reach * 0.85), 0.15, OAK);
}

/** The porch side: `e` runs from the low corner (0) to the wall of 46, over 7.9 m. */
export function addSharedStonePorch(e, ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  const len = e.len, roof = (u) => 71.76 + 0.3576 * u;
  const from = e.len * 0.385, to = e.len * 0.6;
  const floor = (u) => 70.3 - 0.022 * u;
  const deep = (u) => { const [x, , z] = e.at(u, 0, 0.1); return Math.min(ground(x, z), floor(u)) - 0.3; };
  // Concrete apron in front of the porch.
  const edge = (u) => e.at(u, floor(u), Math.max(0.7, 2.2 - u * 0.17));
  const steps = 8;
  for (let k = 0; k < steps; k++) {
    const a = (len * k) / steps, b = (len * (k + 1)) / steps;
    batches.aged.quad(e.at(b, floor(b), -0.05), e.at(a, floor(a), -0.05), edge(a), edge(b), color(0xa9a59b), [[b, 0], [a, 0], [a, 1.6], [b, 1.6]]);
    const A = edge(a), B = edge(b);
    batches.aged.quad([A[0], A[1] - 0.6, A[2]], [B[0], B[1] - 0.6, B[2]], B, A, color(0x97938a), [[a, 0], [b, 0], [b, 0.4], [a, 0.4]]);
  }
  // Low wall and larch boards beside the opening.
  facadePanel(e, "stone", 0, from, deep(0), deep(from), 71.5, 71.5, color(MASONRY), 0.05);
  fixtureBox(e, "stone", from / 2, 71.5, 0.02, from, 0.07, 0.2, 0xa9a49a);
  boardWall(e, 0.02, from, () => 71.54, (u) => roof(u) - 0.16, color(LARCH).multiplyScalar(1.5), { width: 0.21, depth: 0.03, spread: 0.36, seed: 2 });
  for (const u of [0.75, from - 0.22]) fixtureBox(e, "timber", u, roof(u) - 0.3, 0.24, 0.42, 0.34, 0.62, 0x9d7a5e);
  // Opening: dark passage, larch gate and lattice towards the valley, door, window in the return of the pier.
  const y0 = floor(from) - 0.05, back = -1.35, high = roof(from) - 0.2;
  facadePanel(e, "paint", from - 0.05, to + 0.05, y0, y0, roof(from) - 0.25, roof(to) - 0.25, color(0x2d2925), back);
  boardWall(e, from + 0.02, from + 0.72, () => y0, () => 72.05, RED_LARCH, { width: 0.17, depth: back + 0.05, seed: 4, back: null });
  fixtureBox(e, "paint", from + 0.37, 72.3, back + 0.05, 0.7, 0.56, 0.02, 0x9fb4cc);
  for (let k = -4; k < 6; k++) {
    for (const lean of [-1, 1]) {
      const clampU = (v) => Math.min(from + 0.72, Math.max(from + 0.02, v)), c = from + 0.14 + k * 0.14;
      const a = clampU(c), b = clampU(c + 0.54);
      if (b - a < 0.05) continue;
      const h = (v) => (lean > 0 ? 72.03 + (v - c) : 72.57 - (v - c));
      beam("timber", e.at(a, h(a), back + 0.08), e.at(b, h(b), back + 0.08), 0.022, 0x7d5a40);
    }
  }
  fixtureBox(e, "timber", from + 0.74, (y0 + high) / 2, back + 0.08, 0.1, high - y0, 0.1, OAK);
  fixtureBox(e, "timber", from + 1.22, y0 + 1.02, back + 0.05, 0.78, 2.04, 0.06, 0x3b2a20);
  fixtureBox(e, "stone", from + 0.03, (y0 + 71.5) / 2, back / 2, 0.24, 71.5 - y0, -back, MASONRY);
  fixtureBox(e, "stone", to + 0.1, (y0 + 73.2) / 2, back / 2, 0.24, 73.2 - y0, -back, MASONRY);
  fixtureBox(e, "timber", to - 0.05, 72.05, -0.62, 0.07, 1.12, 0.72, 0xb07b4e);
  fixtureBox(e, "glass", to - 0.1, 72.05, -0.62, 0.02, 0.96, 0.56, 0x8f8b7d);
  // Pier.
  fixtureBox(e, "stone", to + 0.26, (deep(to) + 73.05) / 2, 0.02, 0.56, 73.05 - deep(to), 0.56, MASONRY);
  fixtureBox(e, "timber", to + 0.3, 73.27, 0.2, 0.5, 0.42, 0.95, 0x8d6a50);
  fixtureBox(e, "paint", to + 0.3, 72.5, 0.312, 0.17, 0.12, 0.02, 0x7a4630);
  fixtureBox(e, "aged", (from + to) / 2, y0 - 0.2, back / 2, to - from, 0.46, -back + 0.1, 0x8d8981);
  // Two bleached leaves with a scooped top, the right one open.
  const leaf = 0.8;
  for (let k = 0; k < 5; k++) {
    const t = (k + 0.5) / 5, h = 0.72 + 0.3 * (1 - t) ** 2, tone = color([0xc4b39e, 0xb5a48f, 0xcebda8][k % 3]).multiplyScalar(1.7);
    fixtureBox(e, "timber", from + 0.12 + leaf * t, y0 + 0.08 + h / 2, 0.02, leaf / 5 - 0.008, h, 0.035, tone);
    fixtureBox(e, "timber", to - 0.09, y0 + 0.08 + h / 2, -0.05 - leaf * t, 0.035, h, leaf / 5 - 0.008, tone);
  }
  for (const h of [0.25, 0.66]) fixtureBox(e, "iron", from + 0.38, y0 + h, 0.045, 0.46, 0.035, 0.015, 0x37332f);
  // Wall between the pier and 46: rubble with a niche, red boards above.
  const right = to + 0.54;
  facadePanel(e, "stone", right, len, deep(right), deep(len), 73.1, 73.1, color(MASONRY), 0.05);
  boardWall(e, right, len, () => 73.08, (u) => roof(u) - 0.16, color(RED_LARCH).multiplyScalar(1.45), { width: 0.2, depth: 0.05, spread: 0.3, seed: 6 });
  archFace(e, right + 0.82, 71.95, 0.36, 0.62, "darkPaint", 0xd8c8b0, 0.07);
  const jug = e.at(right + 0.82, 0, 0.1);
  beam("plaster", [jug[0], 71.97, jug[2]], [jug[0], 72.2, jug[2]], 0.095, 0x9c7152, true);
  beam("plaster", [jug[0], 72.2, jug[2]], [jug[0], 72.34, jug[2]], 0.055, 0xa87c5b, true);
  bracedPurlin(e, right + 1.35, roof(right + 1.35) - 0.32, 0.85);
  // Letter box on its post.
  fixtureBox(e, "paint", right + 1.62, floor(7) + 0.45, 0.4, 0.06, 0.9, 0.06, 0x5e6062);
  letterBox(e, right + 1.62, floor(7) + 1.02, 0.25, { wide: 0.42, high: 0.3, deep: 0.34, shade: 0x8f7f69 });
  // Palisade of silver planks in front of 144.
  const pale = segment([-115.7, -46.95], [-113.3, -47.75], 1), side = e.normal[0] * pale.normal[0] + e.normal[1] * pale.normal[1] < 0 ? -1 : 1;
  for (let k = 0; k < 15; k++) {
    const u = (pale.len * (k + 0.5)) / 15, [x, , z] = pale.at(u, 0), g = ground(x, z), h = 1.28 + 0.07 * Math.sin(k * 2.3) + 0.05 * ((k * 7) % 3);
    fixtureBox(pale, "timber", u, g + h / 2 - 0.05, side * 0.012 * (k % 2), pale.len / 15 - 0.012, h + 0.1, 0.035, color(0xa8a49c).multiplyScalar(0.82 + 0.09 * ((k * 5) % 4)));
  }
  for (const h of [0.35, 1.0]) {
    const a = pale.at(0, 0, -side * 0.05), b = pale.at(pale.len, 0, -side * 0.05);
    beam("timber", [a[0], ground(a[0], a[2]) + h, a[2]], [b[0], ground(b[0], b[2]) + h, b[2]], 0.07, 0x8b867c);
  }
}

/** The gable of 46: `turn` is the orientation of its ring. */
export function addStoneGable46(turn, ctx = null) {
  const { ground } = getBuildingContext(ctx);
  const e = segment(GABLE_46[0], GABLE_46[1], -turn), len = e.len, roof = gableRoof;
  const foot = (u) => { const [x, , z] = e.at(u, 0, 0.1); return ground(x, z) - 0.3; };
  const top = 73.1, LOFT = 8;
  boardWall(e, 0, 0.95, () => top, (u) => roof(u) - 0.14, color(RED_LARCH).multiplyScalar(1.45), { width: 0.2, depth: 0.03, spread: 0.3, seed: 1 });
  for (let k = 0; k < 4; k++) {
    const a = (len * k) / 4, b = (len * (k + 1)) / 4;
    facadePanel(e, "stone", a, b, foot(a), foot(b), top, top, color(MASONRY));
  }
  // Boards of the loft: still red near the buttress, bleached grey where the rain reaches them.
  for (const [a, b, shade, spread] of [[1.95, 3.2, 0xce8154, 0.3], [3.2, 4.4, 0xc79a76, 0.5], [4.4, 6.6, 0xbdb4a9, 0.42], [6.6, LOFT, 0xc29a7c, 0.6]]) {
    boardWall(e, a, b, () => top - 0.04, (u) => roof(u) - 0.14, color(shade).multiplyScalar(1.45), { width: 0.2, depth: 0.03, spread, seed: Math.round(a * 3) });
  }
  // Buttress up to the roof, corner of rubble at the other end, kerb along the lane.
  fixtureBox(e, "stone", 1.45, (foot(1.45) + roof(1.45) - 0.2) / 2, 0.02, 1.0, roof(1.45) - 0.2 - foot(1.45), 0.52, MASONRY);
  facadePanel(e, "stone", LOFT, len, top, top, roof(LOFT) - 0.12, roof(len) - 0.12, color(MASONRY));
  for (let k = 0; k < 8; k++) {
    const a = 2 + ((len - 2) * k) / 8, b = 2 + ((len - 2) * (k + 1)) / 8;
    beam("aged", e.at(a, foot(a) + 0.33, 0.12), e.at(b, foot(b) + 0.33, 0.12), 0.24, 0xa19d94);
  }
  // Two windows with thick sills.
  for (const [u, y, w, h] of [[3.1, 73.95, 0.36, 0.78], [5.3, 74.3, 0.62, 1.12]]) {
    fixtureBox(e, "timber", u, y, 0.075, w + 0.16, h + 0.16, 0.06, 0xb58a5f);
    fixtureBox(e, "glass", u, y, 0.1, w, h, 0.03, 0x6f7069);
    fixtureBox(e, "timber", u, y - h / 2 - 0.13, 0.13, w + 0.6, 0.12, 0.2, 0x9c9184);
    fixtureBox(e, "timber", u, y + h / 2 + 0.13, 0.11, w + 0.44, 0.12, 0.14, 0x9c8a76);
  }
  for (const u of [1.45, 4.4, 8.75]) fixtureBox(e, "timber", u, roof(u) - 0.3, 0.5, 0.32, 0.32, 0.96, OAK);
  // Cupboard of the meters under two slates, against the foot of the wall.
  const g = Math.max(foot(0.5) + 0.3, 70.13);
  fixtureBox(e, "block", 0.45, g - 0.4, 0.33, 1.0, 0.86, 0.54, 0xa5a198);
  fixtureBox(e, "timber", 0.45, g + 0.52, 0.34, 1.05, 1.0, 0.56, 0xb7a896);
  for (let k = 0; k < 6; k++) fixtureBox(e, "timber", 0.45 + (k - 2.5) * 0.172, g + 0.5, 0.635, 0.162, 0.94, 0.02, color([0xc9a886, 0xbb9a78, 0xd2b392][k % 3]).multiplyScalar(1.8));
  for (const [u, h] of [[0.16, 0.25], [0.16, 0.8], [0.74, 0.25], [0.74, 0.8]]) fixtureBox(e, "iron", u, g + h, 0.65, 0.34, 0.035, 0.014, 0x37332f);
  for (const [u, d] of [[0.2, 0.36], [0.76, 0.38]]) fixtureBox(e, "slate", u, g + 1.06 + (u - 0.2) * 0.05, d, 0.68, 0.045, 0.72, 0x74797c);

  gardenSide(ground);
  const corner = e.at(len + 0.09, 0, -0.12);
  beam("zinc", [corner[0], 73.87, corner[2]], [corner[0], ground(corner[0], corner[2]), corner[2]], 0.05, 0xa7acac, true);

  for (const [a, b, ya, yb] of STONE_HOUSE_VERGES) {
    const v = segment(a, b, 1), out = v.normal[0] * e.normal[0] + v.normal[1] * e.normal[1] > 0 ? v : segment(a, b, -1);
    tiledVerge(out, 0, out.len, (u) => ya + ((yb - ya) * u) / out.len, 0, 0.35);
  }
}

/** Bare stones of the garden side, in trails [from s, level, to s, level, number]: s from the corner of the lane (pnQHj0). */
const BARE = [
  [0.1, 71.95, 0.85, 71.8, 5], [0.6, 71.6, 2.1, 71.2, 11], [2.7, 70.9, 5.6, 72.15, 17], [4.1, 71.5, 4.5, 71.45, 2], [2.4, 71.1, 2.9, 71.2, 2], [3.4, 70.8, 3.6, 70.9, 1], [5.2, 71.1, 5.4, 71.5, 3],
  [6.5, 71.9, 7.6, 72.1, 7], [6.9, 69.0, 7.6, 70.7, 12], [2.6, 70.3, 2.9, 70.1, 2], [4.4, 70.3, 4.9, 70.6, 4], [3.6, 69.6, 5.6, 69.2, 5], [0.7, 70.6, 1.0, 70.2, 3], [0.15, 71.1, 0.35, 70.2, 5], [5.7, 69.9, 6.0, 69.0, 3],
];

/** Side of 46 towards the garden: smooth white render that leaves the big stones bare, two deep openings, boarded loft. */
function gardenSide(ground) {
  const [, corner, garden] = GABLE_46, face = segment(garden, corner, segment(garden, corner, 1).normal[0] < 0 ? 1 : -1), L = face.len, TOP = 72.35;
  const low = (u) => { const [x, , z] = face.at(u, 0, 0.1); return ground(x, z) - 0.3; };
  const holes = [[1.2, 2.3, 69.85, 71.05], [6.1, 6.9, 69.85, 71.05]].map(([a, b, y0, y1]) => ({ u0: L - b, u1: L - a, y0, y1, depth: 0.34, reveal: color(0xd9d3c6) }));
  pierceWall(face, "plaster", { low, high: TOP, openings: holes, shade: color(0xe4dfd2) });
  for (const { u0, u1, y0, y1 } of holes) {
    const m = (u0 + u1) / 2, y = (y0 + y1) / 2;
    fixtureBox(face, "glass", m, y, -0.32, u1 - u0, y1 - y0, 0.02, 0x4a4844);
    for (const u of [u0 + 0.04, m, u1 - 0.04]) fixtureBox(face, "timber", u, y, -0.29, 0.07, y1 - y0, 0.05, 0x8a4f3e);
    for (const v of [y0 + 0.04, y1 - 0.04]) fixtureBox(face, "timber", m, v, -0.29, u1 - u0, 0.07, 0.05, 0x8a4f3e);
  }
  BARE.forEach(([s0, y0, s1, y1, n], i) => {
    for (let k = 0; k < n * 1.6; k++) {
      const h = (q) => { const v = Math.sin((i * 17 + k * 5 + q) * 12.9898) * 43758.5453; return v - Math.floor(v); }, t = (k + 0.5) / (n * 1.6);
      const u = L - (s0 + (s1 - s0) * t + 0.12 * (h(1) - 0.5)), y = y0 + (y1 - y0) * t + 0.3 * (h(2) - 0.5), size = 0.1 + 0.13 * h(3) ** 2;
      if (y < low(u) + 0.45 || holes.some((o) => u > o.u0 - 0.2 && u < o.u1 + 0.2 && y > o.y0 - 0.15 && y < o.y1 + 0.15)) continue;
      const [x, , z] = face.at(u, 0, -0.012);
      boulder(x, y, z, size * (0.9 + 0.5 * h(4)), size * (0.65 + 0.5 * h(5)), 0.03, face.yaw, 0xa9a297);
    }
  });
  boardWall(face, 0.05, L - 0.1, () => TOP - 0.03, () => 74.05, 0xbd6d4b, { width: 0.19, depth: 0.05, spread: 0.3, seed: 8 });
  for (const s of [1.3, 6.2]) {
    fixtureBox(face, "timber", L - s, 73.25, 0.1, 0.9, 1.22, 0.06, 0xa9805c);
    fixtureBox(face, "glass", L - s, 73.25, 0.135, 0.72, 1.04, 0.025, 0x7c796e);
    fixtureBox(face, "timber", L - s, 72.6, 0.15, 1.15, 0.1, 0.2, 0x9b8f80);
  }
}
