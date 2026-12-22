import { color, mix, noise } from "../../core/utils.js";
import { STAIR } from "../../world/carPark.js";
import { getBuildingContext } from "../context.js";
import { ball, beam, bottomTri, facadePanel, fixtureBox, groundPolygon, segment, topTri } from "../primitives.js";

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

/** Car park below 129: stone stair and its green guard, notice board, lamp, white lines. */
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
  for (const [u, y, w, h, tone] of [[0.32, 1.75, 0.2, 0.28, 0xf2f1ea], [0.62, 1.78, 0.2, 0.26, 0xe9ecef], [0.3, 1.2, 0.21, 0.3, 0xf4f3ee], [0.86, 1.2, 0.2, 0.28, 0xf0eee4], [0.88, 1.68, 0.15, 0.2, 0xdfe6ec]]) {
    fixtureBox(board, "plaster", u, yard + y, 0.048, w, h, 0.008, tone);
  }
  for (const side of [-1, 1]) {
    const end = board.len / 2 + side * 0.76;
    const slope = (lift) => [[board.len / 2, 2.46, -0.2], [end, 2.08, -0.2], [end, 2.08, 0.26], [board.len / 2, 2.46, 0.26]].map(([u, y, d]) => board.at(u, yard + y + lift, d));
    for (const [emit, lift] of [[topTri, 0.02], [bottomTri, -0.02]]) {
      const [p, q, r, s] = slope(lift);
      emit(batches.timber, p, q, r, color(red));
      emit(batches.timber, p, r, s, color(red));
    }
    beam("timber", board.at(board.len / 2, yard + 2.45, 0.27), board.at(end, yard + 2.07, 0.27), 0.05, red);
  }

  // Street lamp with its globe.
  const [lx, lz] = [-43.7, 33.35], ly = ground(lx, lz);
  beam("iron", [lx, ly - 0.2, lz], [lx, ly + 3.7, lz], 0.07, 0x9aa09f, true);
  ball("plaster", lx, ly + 3.92, lz, 0.23, 0.23, 0.23, 0, 0xf4f3ee);

  // Bays of the car park, read on the orthophoto.
  for (const [ax, az, bx, bz] of [
    [-47.8, 36.95, -45.95, 40.5], [-44.1, 36.25, -43.5, 39.6], [-43.2, 35.7, -42.55, 39.75], [-40.85, 35.2, -40.1, 39.5], [-38.4, 34.8, -37.6, 39.1],
    [-36.0, 34.4, -35.1, 38.75], [-33.5, 34.0, -32.7, 38.4], [-30.75, 34.4, -30.2, 38], [-45.9, 40.45, -39.6, 39.55], [-52.55, 39.75, -51.5, 41.6],
  ]) {
    const l = Math.hypot(bx - ax, bz - az), n = [(-(bz - az) / l) * 0.05, ((bx - ax) / l) * 0.05];
    groundPolygon([[ax + n[0], az + n[1]], [bx + n[0], bz + n[1]], [bx - n[0], bz - n[1]], [ax - n[0], az - n[1]]], batches.paint, color(0xb9b8b1), 0.012);
  }
  groundPolygon(Array.from({ length: 14 }, (_, i) => [-43.7 + 0.34 * Math.cos(i * 0.4488), 41.7 + 0.34 * Math.sin(i * 0.4488)]), batches.iron, color(0x4a4b4a), 0.012);
  barRail([-51.1, 52.72, 38.0], [-48.45, 52.62, 36.35]);
}
