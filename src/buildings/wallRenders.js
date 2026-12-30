// Walls that carry several renders, boards or an opening: each stretch is cut out of the wall itself, so that
// no panel ever lies on another.
import { color, mix } from "../core/utils.js";
import { facadePanel } from "./primitives.js";

/** Adds a panel, or lengthens the one before it when the same render simply runs on: no upright cut for nothing. */
function join(panels, next) {
  const before = panels.find((p) => p.material === next.material && p.shade === next.shade && Boolean(p.flat) === Boolean(next.flat)
    && Math.abs(p.u1 - next.u0) < 1e-4 && Math.abs(p.low1 - next.low0) < 1e-3 && Math.abs(p.y1 - next.y0) < 1e-3
    && Math.abs((p.low1 - p.low0) * (next.u1 - next.u0) - (next.low1 - next.low0) * (p.u1 - p.u0)) < 1e-3
    && Math.abs((p.y1 - p.y0) * (next.u1 - next.u0) - (next.y1 - next.y0) * (p.u1 - p.u0)) < 1e-3);
  if (before) Object.assign(before, { u1: next.u1, low1: next.low1, y1: next.y1 });
  else panels.push(next);
}

/**
 * Cuts wall spans at the ends of the stretches. `stretches`: [{ to, bands }] in metres along the edge, each band
 * [top level, material, shade, boards laid flat] from the ground up, the level as [at a, at b] for a joint that slopes along the edge;
 * a null material leaves the wall open.
 */
export function drawStretches(e, spans, stretches, footA, footB) {
  // Every stretch is cut at the levels of its neighbours too: the baked occlusion lives on the vertices, and a wall
  // whose sides are not cut at the same heights shows a seam between two tones.
  const levels = [...new Set(stretches.flatMap((s) => s.bands.map((band) => band[0])))].filter((v) => Array.isArray(v) || v < 99);
  const height = (level, t) => (Array.isArray(level) ? mix(level[0], level[1], t) : level);
  for (const [a, b, ha, hb] of spans) {
    const cuts = [a, ...stretches.map((s) => s.to / e.len).filter((t) => t > a + 0.0001 && t < b - 0.0001), b];
    const top = (t) => mix(ha, hb, (t - a) / (b - a));
    const panels = [];
    for (let k = 1; k < cuts.length; k++) {
      const [t0, t1] = [cuts[k - 1], cuts[k]], middle = ((t0 + t1) / 2) * e.len;
      const stretch = stretches.find((s) => middle < s.to) ?? stretches.at(-1);
      const u0 = t0 * e.len, u1 = t1 * e.len;
      let low0 = mix(footA, footB, t0), low1 = mix(footA, footB, t1);
      const bands = [...new Set([...levels, ...stretch.bands.map((band) => band[0])])].sort((p, q) => height(p, 0.5) - height(q, 0.5))
        .filter((v) => height(v, 0.5) <= height(stretch.bands.at(-1)[0], 0.5)).map((v) => [v, ...stretch.bands.find((band) => height(band[0], 0.5) >= height(v, 0.5)).slice(1)]);
      for (const [level, material, shade, flat] of bands) {
        const y0 = Math.max(low0, Math.min(top(t0), height(level, t0))), y1 = Math.max(low1, Math.min(top(t1), height(level, t1)));
        if (material && (y0 > low0 + 0.01 || y1 > low1 + 0.01)) join(panels, { material, shade, flat, u0, u1, low0, low1, y0, y1 });
        low0 = y0;
        low1 = y1;
      }
    }
    for (const p of panels) facadePanel(e, p.material, p.u0, p.u1, p.low0, p.low1, p.y0, p.y1, color(p.shade), 0, p.flat);
  }
}
