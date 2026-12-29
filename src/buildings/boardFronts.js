// Timber fronts made of whole boards: lying boards cut round the openings, half-round logs laid on each other, frames of the openings. For the sides of planSides.js.
import { color, noise } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { wallQuad } from "./openings.js";
import { beam } from "./primitives.js";

export const worn = (shade, k, spread = 0.3) => color(shade).multiplyScalar(1 - spread / 2 + spread * noise(k * 3.7 + 1.3));

/** Ends of the opening `o` at the level `y`; `arch`: the two ends [place, level] of a sloping lintel. */
function reach(o, y) {
  if (!o.arch) return o;
  const [[a, p], [b, q]] = o.arch, t = a + ((b - a) * (y - p)) / (q - p);
  return y <= Math.min(p, q) ? o : { a: p < q ? t : o.a, b: p < q ? o.b : t };
}

/** What the openings `holes` leave of a course from `a` to `b` at the level `y`. */
function free(a, b, y, holes) {
  const parts = [];
  let from = a;
  for (const h of [...holes.filter((o) => y > o.y0 && y < o.y1 && o.b > a && o.a < b).map((o) => reach(o, y)).sort((p, q) => p.a - q.a), { a: b }]) {
    if (h.a - from > 0.015) parts.push([from, h.a]);
    from = Math.max(from, h.b ?? b);
  }
  return parts;
}

/** End of a lying board cut along a slope: triangle from the square end `t` to the place `tip`, reached at the level `reach`, with its thin edge. */
function mitre(f, batch, t, tip, low, over, reach, d, thick, shade) {
  if (Math.abs(tip - t) < 0.004) return;
  const { batches } = getBuildingContext(), front = [f.point(t, low, d), f.point(tip, reach, d), f.point(t, over, d)], [a, b, c] = front, out = [f.point(t, low, d + 1), a].reduce((p, q) => p.map((v, k) => v - q[k]));
  const n = (b[0] - a[0]) * (c[1] - a[1]) * out[2] - (b[2] - a[2]) * (c[1] - a[1]) * out[0] + ((b[1] - a[1]) * (c[2] - a[2]) * out[0] - (b[1] - a[1]) * (c[0] - a[0]) * out[2]);
  const uv = [[0, 0], [0.5, 0], [0, 0.1]];
  if (n > 0) batches[batch].tri(a, b, c, shade, uv);
  else batches[batch].tri(a, c, b, shade, [uv[0], uv[2], uv[1]]);
  wallQuad(f.e, batch, [[t, low], [tip, reach]].flatMap(([p, y], k) => (k ? [[p, y, d - thick], [p, y, d]] : [[p, y, d], [p, y, d - thick]])).map(([p, y, q]) => [f.map(p), y, q]), [f.map(t), low - 1, d], shade);
}

/** Lying boards of the side `f` from `a` to `b`, about `high` each, left out in the holes { a, b, y0, y1, arch }; a course where a window starts is cut in two.
 * `y1` may be a function of the place, under a slope of the roof: the ends of the boards are then cut along it, as they are along a sloping lintel (`arch`: its
 * two ends). `shade` may be a function of the level. */
export function lying(f, a, b, y0, y1, holes, shade, { high = 0.23, seed = 0, out = 0.012, batch = "timber", spread = 0.3 } = {}) {
  const slope = typeof y1 === "function" ? y1 : null, places = Array.from({ length: 161 }, (_, i) => a + ((b - a) * i) / 160), top = slope ? Math.max(...places.map(slope)) : y1;
  const rows = Math.max(1, Math.round((top - y0) / high)), step = (top - y0) / rows, thick = 0.026;
  // Reach of the course under the roof at the level `y`, null above it.
  const reachOf = (y) => {
    if (!slope) return [a, b];
    const i = places.findIndex((t) => slope(t) >= y), j = places.findLastIndex((t) => slope(t) >= y), cross = (p, q) => p + ((q - p) * (y - slope(p))) / (slope(q) - slope(p));
    return i < 0 || i === j ? null : [i ? cross(places[i - 1], places[i]) : a, j < 160 ? cross(places[j + 1], places[j]) : b];
  };
  const parts = (y) => { const reached = reachOf(y); return reached ? free(...reached, y, holes) : []; };
  for (let k = 0; k < rows; k++) {
    const [low, over] = [y0 + step * k, y0 + step * (k + 1)], levels = holes.flatMap((h) => [h.y0, h.y1, ...(h.arch ? [Math.min(h.arch[0][1], h.arch[1][1])] : [])]);
    const cuts = [low, ...levels.filter((y) => y > low + 0.006 && y < over - 0.006).sort((p, q) => p - q), over];
    for (let i = 1; i < cuts.length; i++) {
      const [foot, head] = [cuts[i - 1], cuts[i] - (i === cuts.length - 1 ? 0.008 : 0)], middle = parts((foot + head) / 2), [under, above] = [parts(foot + 0.001), parts(head - 0.001)], mitred = under.length === middle.length && above.length === middle.length;
      for (const [n, [p, q]] of middle.entries()) {
        const [l0, r0] = mitred ? under[n] : [p, q], [l1, r1] = mitred ? above[n] : [p, q], [left, right] = [Math.max(l0, l1), Math.min(r0, r1)], tone = worn(typeof shade === "function" ? shade(low) : shade, k * 5.3 + seed + (p > a + 0.01 ? 2.9 : 0), spread);
        if (right - left < 0.01) continue;
        f.put(batch, (left + right) / 2, (foot + head) / 2, out + thick / 2, right - left, head - foot, thick, tone);
        mitre(f, batch, left, Math.min(l0, l1), foot, head, l0 < l1 ? foot : head, out + thick, thick, tone);
        mitre(f, batch, right, Math.max(r0, r1), foot, head, r0 > r1 ? foot : head, out + thick, thick, tone);
      }
    }
  }
}

/**
 * Upright boards that the weather has coloured along their length, one in two in front and lapping its neighbours. `tint(k, t)`: colour of board `k`, standing at
 * `t`, as { shade(y), levels }, the levels between which it changes. `low`, `high`: levels or functions of the place; `ragged`: how uneven the feet are.
 */
export function weathered(f, a, b, low, high, tint, { pitch = 0.185, lap = 0.012, out = 0.03, holes = [], ragged = 0.035, batch = "timber" } = {}) {
  const target = getBuildingContext().batches[batch], n = Math.round((b - a) / pitch), w = (b - a) / n, level = (l, t) => (typeof l === "function" ? l(t) : l);
  const [o, e, d] = [f.point(a, 0, 0), f.point(b, 0, 0), f.point(a, 0, 1)], turned = (e[2] - o[2]) * (d[0] - o[0]) - (e[0] - o[0]) * (d[2] - o[2]) < 0;
  const draw = (face, tints, grain, flip) => { if (flip) for (const list of [face, tints, grain]) list.reverse(); target.blend(face, tints, grain); };
  for (let k = 0; k < n; k++) {
    const over = k % 2, p = a + w * k - (over ? lap : 0), q = a + w * (k + 1) + (over ? lap : 0), t = (p + q) / 2, front = out + (over ? 0.022 : 0);
    const { shade, levels = [] } = tint(k, t), top = level(high, t);
    let y = level(low, t) - ragged * noise(k * 5.3 + a * 2.1);
    for (const h of [...holes.filter((h) => t > h.a - 0.01 && t < h.b + 0.01), { y0: top }]) {
      const cuts = [y, ...levels.filter((l) => l > y + 0.05 && l < h.y0 - 0.05), h.y0], uv = (x, l) => [k * 0.31 + x, l];
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [l, m] = [cuts[i], cuts[i + 1]], [c, g] = [shade(l), shade(m)];
        draw([f.point(q, l, front), f.point(p, l, front), f.point(p, m, front), f.point(q, m, front)], [c, c, g, g], [uv(w, l), uv(0, l), uv(0, m), uv(w, m)], turned);
        // Its two edges.
        if (over) for (const [x, way] of [[p, 1], [q, -1]]) draw([f.point(x, l, front), f.point(x, l, out - 0.01), f.point(x, m, out - 0.01), f.point(x, m, front)], [c, c, g, g].map((s) => s.clone().multiplyScalar(0.8)), [[0, l], [0.03, l], [0.03, m], [0, m]], way > 0 === turned);
      }
      y = h.y1;
    }
  }
}

/** Half-round logs laid on each other from `a` to `b` (functions of the level under a slope), each `high`; `out`: how far their axis stands before the wall. */
export function logs(f, a, b, y0, y1, holes, shade, { high = 0.17, out = 0, seed = 0 } = {}) {
  const at = (side, y) => (typeof side === "function" ? side(y) : side), rows = Math.floor((y1 - y0) / high + 0.01);
  for (let k = 0; k < rows; k++) {
    const y = y0 + high * (k + 0.5), [p0, q0] = [at(a, y + high / 2), at(b, y + high / 2)];
    if (q0 - p0 < 0.1) continue;
    for (const [p, q] of free(p0, q0, y, holes)) beam("timber", f.point(p, y, out), f.point(q, y, out), high * 0.53, worn(shade, k * 2.7 + seed + p), true);
  }
}

/** Boards that frame an opening: jambs, head a little longer, foot unless it is a door. */
export function casing(f, h, shade, { wide = 0.07, out = 0.05, ears = 0.05, foot = true } = {}) {
  const m = (h.a + h.b) / 2, w = h.b - h.a;
  for (const [k, t] of [h.a - wide / 2, h.b + wide / 2].entries()) f.put("timber", t, (h.y0 + h.y1) / 2, out, wide, h.y1 - h.y0, 0.03, worn(shade, k + h.a));
  f.put("timber", m, h.y1 + wide / 2, out + 0.004, w + 2 * wide + ears, wide, 0.038, worn(shade, h.y1));
  if (foot) f.put("timber", m, h.y0 - wide / 2, out + 0.006, w + 2 * wide, wide, 0.044, worn(shade, h.y0));
}
