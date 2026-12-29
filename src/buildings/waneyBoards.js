import { color, noise } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

/**
 * Upright boards sawn with the edge of the tree left on them, one in two nailed over its neighbours: wavy edges, uneven widths,
 * feet that stop where the board ended. `low` and `high` give the levels at u; `holes` are windows, [left, right, bottom, top].
 * `wave` is the swing of the edges, `jag` how far the feet differ, `foot` the colour the rain gives their lower end.
 */
export function waneyBoards(e, from, to, low, high, shade, { pitch = 0.17, depth = 0.016, wave = 0.012, jag = 0.12, seed = 0, holes = [], foot = null, batch = "freshTimber" } = {}) {
  const timber = getBuildingContext().batches[batch], mirrored = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
  const top = color(shade), wet = foot === null ? top : color(foot), put = (points, tones, uv) => {
    if (mirrored) for (const list of [points, tones, uv]) list.reverse();
    timber.blend(points, tones, uv);
  };
  const joints = [from];
  while (joints.at(-1) < to - pitch * 0.7) joints.push(joints.at(-1) + pitch * (0.72 + 0.56 * noise(joints.length * 5.3 + seed)));
  joints[joints.length - 1] = to;
  for (let k = 1; k < joints.length; k++) {
    const over = k % 2, d = depth + 0.028 * over, lap = over ? 0.016 : 0, [a, b] = [Math.max(from, joints[k - 1] - lap), Math.min(to, joints[k] + lap)], m = (a + b) / 2;
    const chance = (s) => noise(k * 3.71 + s * 17.3 + seed), y = low(m) - jag * chance(1) * (over ? 1 : 0.6), end = Math.min(high(a), high(b)) - 0.01, long = end - y, tone = 0.78 + 0.42 * chance(2);
    const cuts = holes.filter((h) => h[1] > a && h[0] < b), n = Math.max(1, Math.round(long / 0.45));
    const levels = [...Array.from({ length: n + 1 }, (_v, i) => y + (long * i) / n), ...cuts.flatMap((h) => [h[2], h[3]])].filter((v) => v >= y && v <= end).sort((p, q) => p - q);
    // Low waves along the board, still where it ends against a corner or a window.
    const swing = (v, s) => wave * (Math.sin(v * (2.1 + chance(3 + s)) + chance(5 + s) * 6.3) + 0.5 * Math.sin(v * 6.7 + chance(7 + s) * 6.3));
    const left = (v) => (a <= from ? from : a + swing(v, 0)), right = (v) => (b >= to ? to : b + swing(v, 1));
    const tint = (v) => wet.clone().lerp(top, Math.min(1, ((v - y) / Math.min(long, 1.6)) * (0.8 + 0.5 * chance(9)))).multiplyScalar(tone);
    for (let j = 1; j < levels.length; j++) {
      const [y0, y1] = [levels[j - 1], levels[j]], hole = cuts.find((h) => (y0 + y1) / 2 > h[2] && (y0 + y1) / 2 < h[3]);
      if (y1 - y0 < 0.004) continue;
      let sides = [[left(y0), left(y1)], [right(y0), right(y1)]];
      if (hole) {
        if (hole[0] <= a + 0.02 && hole[1] >= b - 0.02) continue;
        sides = hole[0] > a + 0.02 ? [sides[0], [hole[0], hole[0]]] : [[hole[1], hole[1]], sides[1]];
      }
      const [[a0, a1], [b0, b1]] = sides, [t0, t1] = [tint(y0), tint(y1)], [v0, v1] = [(y0 - y) / long, (y1 - y) / long];
      put([e.at(a0, y0, d), e.at(b0, y0, d), e.at(b1, y1, d), e.at(a1, y1, d)], [t0, t0, t1, t1], [[0, v0], [1, v0], [1, v1], [0, v1]]);
      if (!over) continue;
      const edge = tint(y0).multiplyScalar(0.8), inner = d - 0.028;
      put([e.at(a0, y0, inner), e.at(a0, y0, d), e.at(a1, y1, d), e.at(a1, y1, inner)], [edge, edge, edge, edge], [[0, v0], [0.12, v0], [0.12, v1], [0, v1]]);
      put([e.at(b0, y0, d), e.at(b0, y0, inner), e.at(b1, y1, inner), e.at(b1, y1, d)], [edge, edge, edge, edge], [[0.88, v0], [1, v0], [1, v1], [0.88, v1]]);
    }
  }
}
