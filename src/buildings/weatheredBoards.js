import { color } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

/**
 * Upright boards whose colour runs from the foot to the eaves: rain reaches the foot, the roof keeps the top dry.
 * `low` and `high` give the levels at u; `holes` are windows, [left, right, bottom, top];
 * `batch`: "freshTimber" shows the colours as they are;
 * `ragged`: how far the feet differ; 0 for boards sawn on one line;
 * `dry` is the share of the upper colour already reached where the splashes end: at the share `wet` of the height, [least, spread].
 */
export function weatheredBoards(e, from, to, low, high, [foot, top], { width = 0.2, depth = 0.02, seed = 0, holes = [], dry = 0.22, batch = "timber", ragged = 0.05, wet: [least, more] = [0.3, 0.35] } = {}) {
  const timber = getBuildingContext().batches[batch], n = Math.max(1, Math.round((to - from) / width)), pitch = (to - from) / n;
  // The faces must look outwards: the shadow of the sun is read a little in front of them.
  const mirrored = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
  for (let k = 0; k < n; k++) {
    const chance = (s) => (Math.abs(Math.sin((k + seed) * 127.1 + s * 311.7) * 4375.85)) % 1;
    const a = from + pitch * k + 0.006, b = a + pitch - 0.012, d = depth + 0.012 * (k % 2), y = low((a + b) / 2) - ragged * chance(1);
    const tone = 0.82 + 0.34 * chance(2), wet = least + more * chance(3);
    const middle = (a + b) / 2, end = high(middle), knee = y + (end - y) * wet, half = dry + 0.3 * chance(4), hole = holes.find((h) => middle > h[0] && middle < h[1]);
    const at = (v) => (v < knee ? (half * (v - y)) / (knee - y) : half + ((1 - half) * (v - knee)) / (end - knee));
    const shade = (t) => color(foot).lerp(color(top), t).multiplyScalar(tone);
    const levels = [y, knee, end, ...(hole ? hole.slice(2) : [])].sort((p, q) => p - q);
    for (let j = 1; j < levels.length; j++) {
      const [y0, y1] = [levels[j - 1], levels[j]], [t0, t1] = [at(y0), at(y1)];
      if (y1 - y0 < 0.02 || (hole && (y0 + y1) / 2 > hole[2] && (y0 + y1) / 2 < hole[3])) continue;
      const [ya, yb] = y1 === end ? [high(a), high(b)] : [y1, y1];
      const corners = [e.at(a, y0, d), e.at(b, y0, d), e.at(b, yb, d), e.at(a, ya, d)], tones = [shade(t0), shade(t0), shade(t1), shade(t1)];
      // From 0 to 1 over the whole board: the fibres run along it (material "timber").
      const uv = [[0, y0], [1, y0], [1, y1], [0, y1]].map(([u, v]) => [u, (v - y) / (end - y)]);
      if (mirrored) timber.blend(corners.reverse(), tones.reverse(), uv.reverse());
      else timber.blend(corners, tones, uv);
    }
  }
}
