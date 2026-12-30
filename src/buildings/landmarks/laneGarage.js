// Garage 90 below the lower lane: weathered boards on a timber frame, two leaves of slanting boards, floor carried over a rendered
// basement on the valley side, sheets patched with rust. Rectified from pnQHj0, gJ0ncB, 0NAm4D and CdxSmu (October 2024) set on the LiDAR
// roof; valley side from DJI_0118 and DJI_0114.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARAGE_FLOOR as FLOOR, LANE_RAILS, laneGarageAt as plan } from "../../world/laneGarage.js";
import { getBuildingContext } from "../context.js";
import { boardWall, sheet } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { beam, box, fixtureBox, paneWindow, profile } from "../primitives.js";
import { rubbleWall } from "../stonework.js";

const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const roof = (u) => 74.25 - (u < 0 ? -0.397 : 0.386) * u;
const W = -3.95, E = 3.8, N = 0.45, S = 5.4, DECK = 70.42, HEAD = 72.42;
const GREY = 0xcbc4ba, BROWN = 0xb8a596, WARM = 0xcf9068, OAK = 0x6f6259;

export function addLaneGarage() {
  const kit = houseKit(plan);
  const h = (x, z) => roof(0.5916 * (x + 135) + 0.8062 * (z + 58.4)), uv = ([x, y, z]) => [(-0.8062 * (x + 135) + 0.5916 * (z + 58.4)) * 0.27, (0.5916 * (x + 135) + 0.8062 * (z + 58.4)) * 0.25 + y * 0.13];
  const [a, b, out] = [-0.2, 6, [-4.35, 4.65]], p = plan;
  roofing([
    [[p(out[0], a), p(0, a), p(0, b), p(out[0], b)], h, "zinc", 0xb5b8ad],
    [[p(0, a), p(2.2, a), p(2.2, 1.7), p(0, 1.7)], h, "zinc", 0xcdd0ca],
    [[p(0, 1.7), p(2.2, 1.7), p(2.2, 3.4), p(0, 3.4)], h, "rustedZinc", 0xe6d6ca],
    [[p(0, 3.4), p(2.2, 3.4), p(2.2, b), p(0, b)], h, "zinc", 0xcdd0ca],
    [[p(2.2, a), p(out[1], a), p(out[1], b), p(2.2, b), p(2.2, 3.4), p(2.2, 1.7)], h, "zinc", 0xc6cac4],
  ], uv, { fascia: 0x5f6462, timber: 0x857a70 });
  front(kit);
  sides(kit);
  rails();
}

function front({ side }) {
  const e = side([W, N], [E, N], 1), t = (u) => u - W, top = (s) => roof(s + W) - 0.05, foot = () => FLOOR + 0.04;
  boardWall(e, 0, t(-2.15), foot, () => HEAD + 0.1, GREY, { width: 0.17, seed: 2, spread: 0.5 });
  boardWall(e, t(1.9), e.len, foot, () => HEAD + 0.1, GREY, { width: 0.17, seed: 6, spread: 0.5 });
  boardWall(e, 0, t(0), () => HEAD + 0.1, top, BROWN, { width: 0.16, seed: 1, spread: 0.55 });
  boardWall(e, t(0), e.len, () => HEAD + 0.1, top, BROWN, { width: 0.16, seed: 4, spread: 0.55 });
  fixtureBox(e, "timber", e.len / 2, HEAD + 0.05, 0.07, e.len - 0.3, 0.11, 0.1, 0xb5a798);
  doors(e, t(-1.8), t(1.9));
  boardWall(e, t(-2.15), t(-1.8), foot, () => HEAD, 0x8f7a6c, { width: 0.17, seed: 3, spread: 0.2, depth: -0.05 });
  for (const u of [-2.15, 1.9]) fixtureBox(e, "timber", t(u), (FLOOR + HEAD) / 2, 0.02, 0.09, HEAD - FLOOR, 0.1, OAK);
  fixtureBox(e, "aged", t(-0.1), FLOOR + 0.03, 0.08, 4.3, 0.1, 0.26, 0xa8937f);
  // Hoop of the children and mirror of the lane.
  const hoop = t(-0.1), y = 73.32, white = 0xe9e9e4, ring = [[-0.31, -0.05], [-0.31, 0.14], [-0.2, 0.25], [0.2, 0.25], [0.31, 0.14], [0.31, -0.05], [0.16, -0.22], [-0.16, -0.22]];
  ring.forEach(([u, v], k) => { const [q, r] = ring[(k + 1) % ring.length]; beam("paint", e.at(hoop + u, y + v, 0.1), e.at(hoop + q, y + r, 0.1), 0.014, white, true); });
  for (const u of [-0.16, 0, 0.16]) beam("paint", e.at(hoop + u, y - 0.2, 0.1), e.at(hoop + u, y + 0.24, 0.1), 0.008, white, true);
  for (let k = 0; k < 14; k++) { const q = (i) => { const w = (i * Math.PI) / 7; return e.at(hoop + 0.2 * Math.cos(w), y - 0.12, 0.33 + 0.2 * Math.sin(w)); }; beam("paint", q(k), q(k + 1), 0.011, 0xb5674a, true); }
  const [mx, , mz] = e.at(t(-2.4), 0, 0.42);
  profile(mx, 72.83, mz, [[0.02, 0], [0.17, 0.02], [0.25, 0.08], [0.24, 0.13], [0.14, 0.2], [0.001, 0.24]], 0, "chrome", 0xdfe3e6, 18);
  beam("iron", e.at(t(-2.4), 73.02, 0), e.at(t(-2.4), 73.02, 0.4), 0.02, 0x55585a, true);
}

/** Leaves of slanting boards, red where the eave keeps them dry and grey below. */
function doors(e, u0, u1) {
  const { batches } = getBuildingContext(), batch = batches.timber, flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0, wide = 0.165, low = FLOOR + 0.08, slope = -1.05;
  const cut = (poly, f) => poly.flatMap((p, i) => {
    const q = poly[(i + 1) % poly.length], a = f(p), b = f(q), out = a >= 0 ? [p] : [];
    if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([mix(p[0], q[0], t), mix(p[1], q[1], t)]); }
    return out;
  });
  const joints = [u0, u0 + 1.4, u0 + 1.82, u1], levels = [low, 71.15, 71.55, 71.9, 72.2, HEAD], tones = [0xc2bbb0, 0xaaa196, 0x94857a, 0xa06f55, 0xab6a4c], gap = 0.012, l = Math.hypot(1, slope);
  for (let d = 1; d < joints.length; d++) for (let j = 1; j < levels.length; j++) {
    const cell = [[joints[d - 1] + 0.012, levels[j - 1]], [joints[d] - 0.012, levels[j - 1]], [joints[d] - 0.012, levels[j]], [joints[d - 1] + 0.012, levels[j]]];
    const run = ([u, y]) => (y - slope * u) / l, first = Math.floor(Math.min(...cell.map(run)) / wide), last = Math.ceil(Math.max(...cell.map(run)) / wide);
    for (let k = first; k < last; k++) {
      const poly = cut(cut(cell, (p) => run(p) - k * wide - gap / 2), (p) => (k + 1) * wide - gap / 2 - run(p));
      if (poly.length < 3) continue;
      const tone = color(tones[j - 1]).multiplyScalar(0.8 + 0.4 * (((k * 11 + 50) % 7) / 6)), P = ([u, y]) => e.at(u, y, 0.035), T = ([u, y]) => [run([u, y]) * 0.44 + k * 0.137, ((u + slope * y) / l) * 0.39];
      for (let i = 1; i < poly.length - 1; i++) { const tri = flip ? [poly[0], poly[i + 1], poly[i]] : [poly[0], poly[i], poly[i + 1]]; batch.tri(...tri.map(P), tone, tri.map(T)); }
    }
  }
  const back = [[u0, low], [u1, low], [u1, HEAD], [u0, HEAD]].map(([u, y]) => e.at(u, y, 0.012));
  batches.paint.quad(...(flip ? back.reverse() : back), color(0x241d18));
  fixtureBox(e, "iron", u0 + 1.72, 71.45, 0.06, 0.03, 0.16, 0.03, 0x3c3936);
}

function sides({ side, wall }) {
  const { batches } = getBuildingContext(), flat = (y) => () => y;
  // Upper floor: north-west, south-east and valley sides.
  const west = side([W, N], [W, S], -1), east = side([E, N], [E, S], 1), valley = side([W, S], [E, S], -1);
  boardWall(west, 0, west.len, flat(DECK), flat(roof(W) - 0.06), BROWN, { width: 0.19, seed: 3, spread: 0.6 });
  boardWall(east, 0, east.len, flat(DECK - 0.1), flat(roof(E) - 0.06), 0xb98a72, { width: 0.18, seed: 5, spread: 0.6 });
  // The boards stop round the window.
  const [left, right, foot, head] = [1.55 - 0.375, 1.55 + 0.375, 71.75 - 0.475, 71.75 + 0.475], high = (s) => roof(s + W) - 0.05;
  for (const [k, [from, to, low, top]] of [[0, left, DECK - 0.05, high], [right, -W, DECK - 0.05, high], [left, right, DECK - 0.05, flat(foot)], [left, right, head, high]].entries())
    boardWall(valley, from, to, flat(low), top, WARM, { width: 0.18, seed: 7 + k, spread: 0.45, tight: k > 1 });
  boardWall(valley, -W, valley.len, flat(DECK - 0.05), (s) => roof(s + W) - 0.05, WARM, { width: 0.18, seed: 2, spread: 0.45 });
  paneWindow(valley, 1.55, 71.75, 0.75, 0.95, { columns: 2, frame: 0xe3dfd4, pane: 0x5a6468 });
  // Floor of the garage seen from below, rendered basement set back under it.
  sheet(batches, "timber", at(W, N, DECK), at(E, N, DECK), at(E, S, DECK), at(W, S, DECK), 0x7d6a5b, "bottom");
  const under = flat(DECK + 0.04), lime = [[99, [[99, "limed", 0xf1ebdf]]]], [w, x, s] = [W + 0.12, E - 0.12, S - 0.45];
  const base = wall([w, s], [x, s], -1, under, lime);
  wall([x, N], [x, s], 1, under, lime);
  const box0 = wall([w, 3.6], [w, s], -1, under, [[99, [[68.9, "stone", 0xb5ada0], [99, null]]]]);
  boardWall(box0, 0, box0.len, flat(68.88), flat(DECK - 0.02), 0xd2a67c, { width: 0.21, seed: 1, spread: 0.24 });
  wall([w, 3.6], [w + 1.5, 3.6], 1, under, [[99, [[99, "timber", 0x5a4a3f]]]]);
  wall([w + 1.5, N], [w + 1.5, 3.6], -1, under, [[99, [[99, "timber", 0x4a3d34]]]]);
  for (const v of [1.4, 3.1, S - 0.2]) beam("timber", at(W - 0.05, v, DECK - 0.14), at(E, v, DECK - 0.14), 0.18, OAK, false, 0.24);
  // Low door of the basement, towards the garden.
  const u = 5.4, step = (() => { const [a, , b] = base.at(u, 0, 0.15); return ground(a, b); })();
  fixtureBox(base, "timber", u, step + 0.98, 0.02, 1.05, 1.96, 0.07, 0x9a6f55);
  // Gutter pipe of the south-east side, back to the wall and down to the slope.
  const y0 = roof(4.65) - 0.12, pipe = at(E + 0.12, N + 0.28, 0), toe = ground(pipe[0], pipe[2]);
  beam("zinc", at(4.72, N + 0.2, y0), at(4.6, N + 0.24, y0 - 0.2), 0.05, 0xaab0b0, true);
  beam("zinc", at(4.6, N + 0.24, y0 - 0.2), [pipe[0], y0 - 0.55, pipe[2]], 0.05, 0xaab0b0, true);
  beam("zinc", [pipe[0], y0 - 0.55, pipe[2]], [pipe[0], toe, pipe[2]], 0.05, 0xaab0b0, true);
}

/** Green railings of the lane, between square posts on the kerb. */
function rails() {
  const green = 0x2f5c4a;
  // Wall that holds the lane between the garage and house 46.
  rubbleWall([[-130.25, -51.75], ...LANE_RAILS[0].map(([x, z]) => [x - 0.3, z + 0.14])], { topAt: () => 70.52, width: 0.3, material: "masonry", shade: 0xb9ae9c, flat: 0xc3bfb4, seed: 90 });
  for (const line of LANE_RAILS) {
    const points = line.map(([x, z]) => [x, ground(x, z), z]);
    points.forEach((p, k) => {
      box("paint", p[0], p[1] + 0.42, p[2], 0.075, 1.0, 0.075, -0.95, green);
      if (!k) return;
      const q = points[k - 1];
      for (const y of [0.32, 0.86]) beam("paint", [q[0], q[1] + y, q[2]], [p[0], p[1] + y, p[2]], 0.021, green, true);
    });
    // The rails end in a bend at both ends.
    for (const [i, j] of [[0, 1], [points.length - 1, points.length - 2]]) {
      const [p, q] = [points[i], points[j]], l = Math.hypot(p[0] - q[0], p[2] - q[2]), d = [(p[0] - q[0]) / l, (p[2] - q[2]) / l], bend = [[0, 0.86], [0.13, 0.85], [0.18, 0.78], [0.16, 0.7], [0.04, 0.68]].map(([s, y]) => [p[0] + d[0] * s, p[1] + y, p[2] + d[1] * s]);
      for (let k = 1; k < bend.length; k++) beam("paint", bend[k - 1], bend[k], 0.021, green, true);
    }
  }
}
