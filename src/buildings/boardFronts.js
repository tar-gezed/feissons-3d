// Timber fronts made of whole boards: lying boards cut round the openings, half-round logs laid on each other, frames of the openings. For the sides of planSides.js.
import { color, noise } from "../core/utils.js";
import { beam } from "./primitives.js";

export const worn = (shade, k, spread = 0.3) => color(shade).multiplyScalar(1 - spread / 2 + spread * noise(k * 3.7 + 1.3));

/** What the openings `holes` leave of a course from `a` to `b` at the level `y`. */
function free(a, b, y, holes) {
  const parts = [];
  let from = a;
  for (const h of [...holes.filter((o) => y > o.y0 && y < o.y1 && o.b > a && o.a < b).sort((p, q) => p.a - q.a), { a: b }]) {
    if (h.a - from > 0.015) parts.push([from, h.a]);
    from = Math.max(from, h.b ?? b);
  }
  return parts;
}

/** Lying boards of the side `f` from `a` to `b`, about `high` each, left out in the holes { a, b, y0, y1 }; a course where a window starts is cut in two.
 * `y1` may be a function of the place, under a slope of the roof: each course then stops where its middle meets it. */
export function lying(f, a, b, y0, y1, holes, shade, { high = 0.23, seed = 0, out = 0.012, batch = "timber" } = {}) {
  const slope = typeof y1 === "function" ? y1 : null, places = Array.from({ length: 161 }, (_, i) => a + ((b - a) * i) / 160), top = slope ? Math.max(...places.map(slope)) : y1;
  const rows = Math.max(1, Math.round((top - y0) / high)), step = (top - y0) / rows;
  for (let k = 0; k < rows; k++) {
    const [low, over] = [y0 + step * k, y0 + step * (k + 1)], under = slope ? places.filter((t) => slope(t) >= (low + over) / 2) : [a, b], cuts = [low, ...holes.flatMap((h) => [h.y0, h.y1]).filter((y) => y > low + 0.006 && y < over - 0.006).sort((p, q) => p - q), over];
    if (under.length < 2) continue;
    for (let i = 1; i < cuts.length; i++) for (const [p, q] of free(under[0], under[under.length - 1], (cuts[i - 1] + cuts[i]) / 2, holes)) {
      const gap = i === cuts.length - 1 ? 0.008 : 0;
      f.put(batch, (p + q) / 2, (cuts[i - 1] + cuts[i] - gap) / 2, out + 0.013, q - p, cuts[i] - cuts[i - 1] - gap, 0.026, worn(shade, k * 5.3 + seed + (p > a + 0.01 ? 2.9 : 0)));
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
