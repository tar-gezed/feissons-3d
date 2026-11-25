import * as T from "three";
import { mix, color } from "../core/utils.js";
import { ground } from "./grids.js";
import { topTri } from "../buildings/primitives.js";

export function stripSegments(points, width, batch, shade, elevation, offset = 0) {
  if (points.length < 2) return;
  const densified = [];
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(len / 2.5));
    for (let j = 0; j < n; j++) {
      const f = j / n;
      densified.push([mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2] || 0, b[2] || 0, f)]);
    }
  }
  densified.push(points.at(-1));
  let last = null;
  let u = 0;
  for (let i = 0; i < densified.length; i++) {
    const p = densified[i];
    const a = densified[Math.max(0, i - 1)];
    const b = densified[Math.min(densified.length - 1, i + 1)];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (length < 0.02) continue;
    const nx = (b[1] - a[1]) / length;
    const nz = (a[0] - b[0]) / length;
    const at = (d) => [p[0] + nx * d, elevation(p[0] + nx * d, p[1] + nz * d, p[2]), p[1] + nz * d];
    const side = [at(-width * 0.5 + offset), at(width * 0.5 + offset)];
    if (last) {
      const v = u + Math.hypot(last[0][0] - side[0][0], last[0][2] - side[0][2]) * 0.31;
      topTri(batch, last[0], side[0], last[1], shade, [
        [0, u],
        [0, v],
        [1, u],
      ]);
      topTri(batch, last[1], side[0], side[1], shade, [
        [1, u],
        [0, v],
        [1, v],
      ]);
      u = v;
    }
    last = side;
  }
}

export function addTransport({ geo, batches }) {
  // Hydrographic centerlines use the surveyed channel; larger reaches use BD TOPO water polygons.
  for (const points of geo.water) {
    if (points.every((p) => Math.hypot(p[0], p[1]) > 1720)) continue;
    stripSegments(points, 0.9, batches.water, color(0xb8c9c6), (x, z) => ground(x, z) + 0.13);
  }
  for (const rings of geo.rivers) {
    const base = rings[0];
    if (base.length < 3) continue;
    const to2D = (r) => r.map(([x, z]) => new T.Vector2(x, z));
    const contours = T.ShapeUtils.triangulateShape(to2D(base), rings.slice(1).map(to2D));
    const vertices = rings.flat().map(([x, z]) => [x, ground(x, z) + 0.43, z]);
    for (const [a, b, c] of contours) {
      topTri(batches.water, vertices[a], vertices[b], vertices[c], color(0xdce5d7), [
        [0, 0],
        [1, 0],
        [0, 1],
      ]);
    }
  }
}
