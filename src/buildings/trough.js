// Trough of a fountain in one block: leaning faces, rounded rim and corners, hollow with its floor and its water.
import * as T from "three";
import { color } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { ground } from "../world/grids.js";
import { beam, box, plank, segment } from "./primitives.js";

const TURN = 3; // facets of a corner
// The one water of all basins: never a tint of its own (materials.js, `basinWater`).
const STILL = [0.04, 0.044, 0.032], FALLING = [0.62, 0.66, 0.66], AWAY = 60;

/** Level water in the outline `points` of the scene; `spout`: [x, z] where water falls into it, for its rings. */
export function stillWater(points, spout = null) {
  const { basin } = getBuildingContext().batches, tone = new T.Color(...STILL), uv = (p) => (spout ? [p[0] - spout[0], p[2] - spout[1]] : [AWAY, AWAY]);
  for (let k = 1; k + 1 < points.length; k++) {
    let three = [points[0], points[k], points[k + 1]];
    const [a, b, c] = three;
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) three = [a, c, b];
    basin.tri(...three, tone, three.map(uv));
  }
}

/** Water falling from a spout to the surface. */
export function waterJet(from, to, radius = 0.009) {
  beam("basin", from, to, radius, new T.Color(...FALLING), true);
}

/**
 * `at(u, v, y)`: point of the scene from the length, the depth and the level. Outer size of the rim: `length` x `width`.
 * `lean`: how much narrower the foot is on each side. `water`: level of the water, null for a dry one. `corner`: radius.
 * `spout`: [x, z] of the scene where water falls into it.
 * `joined`: ends set against another trough, square and upright.
 */
export function trough(at, { length, width, top, foot, wall = 0.12, lean = 0.05, floor = null, water = null, corner = 0.05, joined = [false, false], material = "plaster", shade, inside = shade, spout = null }) {
  const { batches } = getBuildingContext(), low = floor ?? top - 0.45, soft = Math.min(0.035, wall * 0.3);
  /** Outline of the block, `inset` metres inside the rim, at the level `y`. */
  const ring = (inset, y) => {
    const r = Math.max(0.012, corner - inset), out = [], foot = inset === lean && y < top - 0.1, [a0, b0] = joined.map((flush) => (flush && foot ? 0 : inset));
    for (const [cu, cv, start] of [[a0 + r, inset + r, Math.PI], [length - b0 - r, inset + r, 1.5 * Math.PI], [length - b0 - r, width - inset - r, 0], [a0 + r, width - inset - r, 0.5 * Math.PI]]) {
      for (let k = 0; k <= TURN; k++) {
        const a = start + (k / TURN) * Math.PI * 0.5;
        out.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r, y]);
      }
    }
    return out;
  };
  const point = ([u, v, y]) => at(u, v, y);
  // Is the frame of `at` right-handed? It decides which side of each facet is out.
  const [o, a, b] = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)], direct = (a[2] - o[2]) * (b[0] - o[0]) - (a[0] - o[0]) * (b[2] - o[2]) > 0;
  const band = (lower, upper, tone) => {
    let run = 0;
    for (let k = 0; k < lower.length; k++) {
      const n = (k + 1) % lower.length, step = Math.hypot(lower[n][0] - lower[k][0], lower[n][1] - lower[k][1]), rise = Math.hypot(upper[k][0] - lower[k][0], upper[k][1] - lower[k][1], upper[k][2] - lower[k][2]);
      const corners = [lower[k], lower[n], upper[n], upper[k]].map(point), uv = [[run, 0], [run + step, 0], [run + step, rise], [run, rise]];
      if (direct) batches[material].quad(...corners, tone, uv);
      else batches[material].quad(...corners.reverse(), tone, uv.reverse());
      run += step;
    }
  };
  const lid = (points, batch, tone) => {
    for (let k = 1; k + 1 < points.length; k++) {
      const three = [points[0], points[k], points[k + 1]], uv = three.map(([u, v]) => [u, v]);
      if (direct) batch.tri(...three.map(point), tone, uv);
      else batch.tri(...three.reverse().map(point), tone, uv.reverse());
    }
  };
  const outer = color(shade), inner = color(inside);
  const rim = [[-lean, foot], [0, top - soft * 1.6], [soft * 0.35, top - soft * 0.5], [soft, top], [wall - soft, top], [wall - soft * 0.35, top - soft * 0.5], [wall, top - soft * 1.6]].map(([d, y]) => ring(d < 0 ? lean : d, y));
  for (let k = 1; k < rim.length; k++) band(rim[k - 1], rim[k], k === 1 ? outer : k > 5 ? inner : outer);
  const hollow = ring(wall + 0.03, low);
  band(rim.at(-1), hollow, inner);
  lid(hollow, batches[material], inner);
  if (water !== null) stillWater(ring(wall + 0.03 * (top - water) / (top - low), water).map(point), spout);
}

/** Slab cast on the ground: `at(u, v, y)`, its outline in (u, v), the level of its top `level(u, v)` and `low` under its open edges; no `lid`: edges alone, round a paving. */
export function castSlab(at, outline, level, low, shade, open = outline.length, lid = true) {
  const { plaster } = getBuildingContext().batches, tone = color(shade), top = ([u, v]) => at(u, v, level(u, v));
  const [o, a, b] = [at(0, 0, 0), at(1, 0, 0), at(0, 1, 0)], direct = (a[2] - o[2]) * (b[0] - o[0]) - (a[0] - o[0]) * (b[2] - o[2]) > 0;
  const area = outline.reduce((sum, p, k) => { const q = outline[(k + 1) % outline.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) > 0, up = area === direct;
  for (let k = 1; lid && k + 1 < outline.length; k++) {
    const three = [outline[0], outline[k], outline[k + 1]];
    if (!up) three.reverse();
    plaster.tri(...three.map(top), tone, three);
  }
  for (let k = 0; k < open; k++) {
    const [p, q] = [outline[k], outline[(k + 1) % outline.length]], long = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const four = [at(p[0], p[1], low), at(q[0], q[1], low), top(q), top(p)], uv = [[0, 0], [long, 0], [long, 0.3], [0, 0.3]];
    if (!up) { four.reverse(); uv.reverse(); }
    plaster.quad(...four, tone, uv);
  }
}

/** Cast grating of a drain, flush with the slab. */
export function drainGrate(x, y, z, yaw) {
  const across = [Math.sin(yaw), Math.cos(yaw)];
  for (let k = 0; k < 7; k++) {
    const d = -0.135 + k * 0.045;
    box("paint", x + across[0] * d, y + 0.006, z + across[1] * d, 0.42, 0.02, 0.024, yaw, 0x4a3b32);
  }
}

/** Channel across a lane between two points [x, z]: galvanised grating in its frame, over the dark of its gutter, following the ground. */
export function channelDrain([a, b], { wide = 0.2, pitch = 0.045 } = {}) {
  const e = segment(a, b, 1), at = (u, d, h) => { const [x, , z] = e.at(u, 0, 0); return e.at(u, ground(x, z) + h, d); };
  const n = Math.round(e.len / pitch), bays = Math.ceil(e.len / 0.5), half = wide / 2;
  for (let k = 0; k < bays; k++) {
    const [p, q] = [k / bays, (k + 1) / bays].map((t) => t * e.len);
    plank("paint", at(p, 0, 0.004), at(q, 0, 0.004), wide, 0.012, 0x17191a);
    for (const d of [-half, half]) plank("paint", at(p, d, 0.012), at(q, d, 0.012), 0.024, 0.03, 0x7a8285);
  }
  for (let k = 0; k < n; k++) { const u = (k + 0.5) * (e.len / n); plank("paint", at(u, 0.012 - half, 0.016), at(u, half - 0.012, 0.016), 0.016, 0.016, 0x868e91); }
}
