// Walls of a house drawn from its own measures in a local frame: `at(u, v)` gives the ground plan. North, south, west and
// east are those of the frame: a wall from west to east faces north with `orient` 1 and south with -1, a wall from north
// to south faces west with -1 and east with 1.
import { color, mix } from "../core/utils.js";
import { ground } from "../world/grids.js";
import { getBuildingContext } from "./context.js";
import { facadePanel, segment } from "./primitives.js";
import { eaveCarpentry } from "./roofEaves.js";
import { addReconstructedRoof, meshOutline } from "./roofs.js";

export function houseKit(at) {
  const side = (a, b, orient) => segment(at(...a), at(...b), orient);

  /**
   * Wall from the ground (or `foot`, a level or a function of the place) to the roof height `roof(u, v)`. `bands`: [end along the wall, [[level, material,
   * shade, level boards], ...]], open where there is no material; `ridge`: where the roof breaks, on the axis of the wall.
   */
  function wall(a, b, orient, roof, bands, { foot = null, ridge = null } = {}) {
    const e = side(a, b, orient), axis = a[1] === b[1] ? 0 : 1;
    const roofAt = (t) => roof(mix(a[0], b[0], t), mix(a[1], b[1], t)) - 0.05;
    const low = (t) => { if (foot !== null) return typeof foot === "function" ? foot(mix(a[0], b[0], t), mix(a[1], b[1], t)) : foot; const [x, , z] = e.at(e.len * t, 0, 0.15); return ground(x, z) - 0.25; };
    const cuts = [0, ...bands.map(([end]) => end / e.len), ...(ridge !== null ? [(ridge - a[axis]) / (b[axis] - a[axis])] : []), 1].filter((t) => t >= 0 && t <= 1).sort((p, q) => p - q);
    for (let k = 1; k < cuts.length; k++) {
      const [s, t] = [cuts[k - 1], cuts[k]];
      if (t - s < 0.002) continue;
      const list = (bands.find(([end]) => ((s + t) / 2) * e.len < end) ?? bands.at(-1))[1];
      let [y0, y1] = [low(s), low(t)];
      for (const [level, material, shade, lying] of list) {
        const [h0, h1] = [Math.max(y0, Math.min(level, roofAt(s))), Math.max(y1, Math.min(level, roofAt(t)))];
        if (material && (h0 > y0 + 0.01 || h1 > y1 + 0.01)) facadePanel(e, material, e.len * s, e.len * t, y0, y1, h0, h1, color(shade), 0, Boolean(lying));
        [y0, y1] = [h0, h1];
      }
    }
    return e;
  }
  return { side, wall };
}

/** The same bands along the whole wall. */
export const all = (...bands) => [[99, bands]];

/** Roof covering from outlines in plan, each with its height, material and shade, its eaves and gutters under it (`gutters`: false, or the colour of painted ones); none on the edges where
 * `skip(a, b)` is true, against a wall. */
export function roofing(pieces, uv, { fascia, timber, overhang = true, gutters = true, skip = () => false }) {
  const { batches } = getBuildingContext(), mesh = [], materialRuns = [], wood = color(timber);
  for (const [outline, height, material, shade] of pieces) {
    for (let k = 1; k < outline.length - 1; k++) for (const [x, z] of [outline[0], outline[k], outline[k + 1]]) mesh.push(x, z, height(x, z));
    materialRuns.push([mesh.length / 9, material, shade]);
  }
  addReconstructedRoof({ mesh, materialRuns }, pieces[0][2], color(pieces[0][3]), color(fascia), wood, uv);
  if (overhang) eaveCarpentry(batches, mesh, meshOutline(mesh), wood, gutters, (_a, _b, level) => level, skip);
}

/** Straight flight going down: treads, risers and both flanks in one skin, nothing hidden between two steps. Both flanks keep one tone.
 * With `base`, a level or a function of the distance from the top, the stair is solid down to it; no `flanks` between a wall and a parapet. */
export function flight({ from, to, width, count, base = null, flanks = true }, shade, material = "aged", tread = material) {
  const run = Math.hypot(to[0] - from[0], to[1] - from[1]), e = segment(from, to, 1), { batches } = getBuildingContext(), [side, step] = [material, tread].map((name) => batches[name] ?? batches.plaster);
  const turned = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0, half = width / 2, wide = run / (count - 1);
  const flank = color(shade), quad = (points, tone, batch = side) => batch.quad(...(turned ? points : points.slice().reverse()), tone);
  for (let k = 0; k < count - 1; k++) {
    const y = mix(from[2], to[2], (k + 1) / count), next = mix(from[2], to[2], (k + 2) / count), [u, v] = [k * wide, (k + 1) * wide], low = (s) => (base === null ? Math.max(to[2] - 0.3, y - 0.75) : typeof base === "function" ? base(s) : base);
    const tone = color(shade).multiplyScalar(0.94 + 0.1 * (((k * 5) % 7) / 6)), at = (s, h, d) => e.at(s, h, d);
    quad([at(u, y, half), at(u, y, -half), at(v, y, -half), at(v, y, half)], tone, step);
    quad([at(v, y, half), at(v, y, -half), at(v, next - (k === count - 2 ? 0.25 : 0), -half), at(v, next - (k === count - 2 ? 0.25 : 0), half)], tone, step);
    if (!flanks) continue;
    quad([at(u, low(u), half), at(u, y, half), at(v, y, half), at(v, low(v), half)], flank);
    quad([at(u, low(u), -half), at(v, low(v), -half), at(v, y, -half), at(u, y, -half)], flank);
  }
}
