import { color, mix, noise } from "../../core/utils.js";
import { CAR_PARK_WALL, STAIR } from "../../world/carPark.js";
import { getBuildingContext } from "../context.js";
import { pinned } from "../signBoards.js";
import { limeWall } from "../stonework.js";
import { beam, facadePanel, fixtureBox, groundPolygon, plank, segment, topTri } from "../primitives.js";

const GREEN = 0x5d7568;

/** Guard of thin bars along a line that climbs from `a` to `b` (each x, y, z of its foot). */
function barRail(a, b, height = 0.98) {
  const at = (t, h) => [mix(a[0], b[0], t), mix(a[1], b[1], t) + h, mix(a[2], b[2], t)];
  const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
  for (const [h, r] of [[height, 0.045], [0.12, 0.03]]) beam("iron", at(0, h), at(1, h), r, GREEN);
  const bars = Math.round(len / 0.13);
  for (let i = 0; i <= bars; i++) {
    const post = i % 11 === 0 || i === bars;
    beam("iron", at(i / bars, post ? -0.05 : 0.12), at(i / bars, height), post ? 0.04 : 0.016, GREEN, true);
  }
}

/** Line of white paint on the asphalt, worn unevenly by the wheels, `wide` metres; `bar`: with the cross-stroke that closes a bay on the lane. */
function painted(a, b, wide = 0.1, bar = 0) {
  const { batches } = getBuildingContext(), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], parts = Math.ceil(l / 0.35), at = (t, w) => [mix(a[0], b[0], t) + n[0] * w, mix(a[1], b[1], t) + n[1] * w];
  const half = Array.from({ length: parts + 1 }, (_, k) => [0, 1].map((side) => (wide / 2) * (0.86 + 0.2 * noise(a[0] * 3 + k * 1.7 + side * 9.1))));
  for (let k = 0; k < parts; k++) {
    const [p, q] = [k / parts, (k + 1) / parts];
    groundPolygon([at(p, half[k][0]), at(q, half[k + 1][0]), at(q, -half[k + 1][1]), at(p, -half[k][1])], batches.paint, color(0xb0aea6).multiplyScalar(0.8 + 0.26 * noise(b[0] * 5 + k * 2.9)), 0.008);
  }
  // The stroke starts at the side of the line: the two never lie on each other.
  if (bar) for (const s of [-1, 1]) painted(at(1, s * half[parts][0]), at(1, s * bar), wide);
}

/** Car park below 129: stone stair and its green guard, notice board, white lines. */
export function addCarPark(ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  const { road, bank, foot, top } = STAIR;
  const STEPS = 13;
  // Each step is a block that goes down to the ground.
  for (let i = 0; i < STEPS; i++) {
    const point = (line, t) => [mix(line[0][0], line[1][0], t), mix(line[0][1], line[1][1], t)];
    const [a, b, c, d] = [point(road, i / STEPS), point(road, (i + 1) / STEPS), point(bank, (i + 1) / STEPS), point(bank, i / STEPS)];
    const y = mix(foot, top, (i + 1) / STEPS);
    const lift = ([x, z]) => [x, y, z];
    const tone = color(0xbdb9ae).multiplyScalar(0.94 + 0.12 * noise(i * 2.3));
    topTri(batches.aged, lift(a), lift(b), lift(c), tone, [[0, 0], [0.13, 0], [0.13, 0.5]]);
    topTri(batches.aged, lift(a), lift(c), lift(d), tone, [[0, 0], [0.13, 0.5], [0, 0.5]]);
    facadePanel(segment(a, d, -1), "aged", 0, Math.hypot(a[0] - d[0], a[1] - d[1]), y - (top - foot) / STEPS - 0.02, y - (top - foot) / STEPS - 0.02, y, y, tone.clone().multiplyScalar(0.92));
  }
  // Landing at the top, on the lawn.
  const slab = [road[1], [road[1][0] - 1.05, road[1][1] + 0.32], [bank[1][0] - 1.0, bank[1][1] + 0.3], bank[1]].map(([x, z]) => [x, top + 0.005, z]);
  topTri(batches.aged, slab[0], slab[1], slab[2], color(0xbdb9ae), [[0, 0], [0.4, 0], [0.4, 0.5]]);
  topTri(batches.aged, slab[0], slab[2], slab[3], color(0xbdb9ae), [[0, 0], [0.4, 0.5], [0, 0.5]]);
  // Stone face under the stair, on the car park.
  const face = segment(road[1], road[0], -1);
  const under = (u) => { const [x, , z] = face.at(u, 0, 0.3); return ground(x, z) - 0.2; };
  facadePanel(face, "stone", 0, face.len, under(0), under(face.len), top + 0.02, foot + 0.12, color(0xe6e1d6), 0.02);
  barRail([road[0][0], foot + 0.12, road[0][1] - 0.12], [road[1][0], top + 0.05, road[1][1] - 0.12]);

  // Notice board of the commune, under its small roof.
  const board = segment([-47.45, 36.85], [-46.35, 36.5], -1), yard = ground(-46.9, 36.9), red = 0xa9563c;
  for (const u of [0.06, board.len - 0.06]) fixtureBox(board, "timber", u, yard + 1.02, 0.02, 0.09, 2.14, 0.09, red);
  fixtureBox(board, "timber", board.len / 2, yard + 1.42, 0.02, board.len - 0.1, 1.12, 0.05, red);
  for (const [k, [u, y, wide]] of [[0.32, 1.75, 0.21], [0.62, 1.78, 0.2], [0.3, 1.2, 0.21], [0.86, 1.2, 0.21], [0.88, 1.7, 0.16]].entries()) pinned(k, board, u, yard + y, 0.046, wide);
  for (const side of [-1, 1]) {
    const m = board.len / 2, end = m + side * 0.76;
    for (const [k, d] of [-0.09, 0.14].entries()) plank("timber", board.at(m - side * 0.012, yard + 2.47, d), board.at(end, yard + 2.09, d), 0.225, 0.028, color(red).multiplyScalar(k ? 1 : 0.88));
    beam("timber", board.at(m, yard + 2.42, 0.235), board.at(end - side * 0.06, yard + 2.07, 0.235), 0.022, red, false, 0.06);
  }

  limeWall([[-48.85, 35.35, 52.7], [-43.45, 33.85, 51.95], [-43.6, 34.95, 51.9], ...CAR_PARK_WALL.slice(1)], { seed: 61, shade: 0xeae7e0, mortar: 0xb3ada0 });

  // Bays traced on the orthophoto of 5 cm: each line ends in a stroke along the lane; the way of the stair is hatched.
  painted([-52.58, 39.75], [-51.58, 41.62], 0.1, 0.42);
  for (const [a, b] of [[[-47.88, 36.95], [-45.93, 40.42]], [[-46.62, 36.5], [-45.82, 40.33]]]) painted(a, b);
  painted([-45.88, 40.5], [-45.1, 40.36]);
  for (const [a, b] of [[[-44.25, 35.55], [-43.42, 40.07]], [[-43.3, 35.4], [-42.47, 39.9]]]) painted(a, b);
  painted([-43.6, 40.15], [-42.05, 39.88]);
  for (let k = 0; k < 5; k++) painted([-44.0 + 0.15 * k, 36.35 + 0.8 * k], [-43.2 + 0.15 * k, 35.95 + 0.8 * k], 0.08);
  for (const [a, b] of [[[-40.92, 34.95], [-40.03, 39.58]], [[-38.47, 34.5], [-37.63, 39.17]], [[-36, 34.1], [-35.17, 38.78]], [[-33.5, 33.75], [-32.67, 38.38]], [[-30.95, 33.45], [-30.17, 38]]]) painted(a, b, 0.1, 0.48);
  barRail([-51.1, 52.72, 38.0], [-48.45, 52.62, 36.35]);
}
