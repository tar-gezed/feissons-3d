// Upright panels of the merged geometries, read back as polygons, cut and written again (wallCuts.js,
// architectureAO.js).

import { noteVertex } from "./shadeStore.js";

export const area2 = (points) => points.reduce((s, [x, y], i) => {
  const [u, v] = points[(i + 1) % points.length];
  return s + x * v - u * y;
}, 0);

/** Part of a convex polygon on the left (side 1) or on the right (side -1) of the line from p to q. */
export function clip(points, p, q, side) {
  const dx = q[0] - p[0], dy = q[1] - p[1], away = (v) => side * (dx * (v[1] - p[1]) - dy * (v[0] - p[0]));
  const kept = [];
  points.forEach((a, i) => {
    const b = points[(i + 1) % points.length], da = away(a), db = away(b);
    if (da >= 0) kept.push(a);
    if ((da > 0 && db < 0) || (da < 0 && db > 0)) kept.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)]);
  });
  return kept;
}

/** Unit normal and area of the triangle whose corners start at a, b and c in `pos`, or null when it is flat. */
export function normalOf(pos, a, b, c) {
  const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
  const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
  const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z);
  return l > 1e-9 ? [x / l, y / l, z / l, l / 2] : null;
}

/**
 * Upright panels of a geometry: pairs of neighbouring triangles of one colour make one quad. A plinth and the wall that stands on
 * it may be of the same material: read as one panel, the wall would take the colour of the plinth along their joint.
 */
export function readPanels(key, geometry, panels, minArea) {
  const pos = geometry.attributes.position.array, tint = geometry.attributes.color?.array, ix = geometry.index.array;
  const near = (list, a, b) => Math.abs(list[a] - list[b]) + Math.abs(list[a + 1] - list[b + 1]) + Math.abs(list[a + 2] - list[b + 2]);
  const same = (a, b) => a === b || (near(pos, a, b) < 0.002 && !(tint && near(tint, a, b) > 0.01));
  const normal = (a, b, c) => normalOf(pos, a, b, c);
  for (let t = 0; t < ix.length; t += 3) {
    const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], n = normal(a, b, c);
    if (!n || Math.abs(n[1]) > 0.2) continue;
    const panel = { key, geometry, first: t, count: 3, n, corners: [a, b, c], area: n[3] };
    if (t + 5 < ix.length) {
      const next = [ix[t + 3] * 3, ix[t + 4] * 3, ix[t + 5] * 3], m = normal(...next);
      if (m && m[0] * n[0] + m[1] * n[1] + m[2] * n[2] > 0.9999) {
        const free = next.filter((v) => ![a, b, c].some((w) => same(v, w)));
        const shared = panel.corners.map((v) => next.some((w) => same(v, w)));
        const alone = shared.indexOf(false);
        if (free.length === 1 && shared.filter(Boolean).length === 2) {
          // The fourth corner goes between the two shared ones, opposite the third.
          const ring = [panel.corners[alone], panel.corners[(alone + 1) % 3], free[0], panel.corners[(alone + 2) % 3]];
          if (ring.every((v, i) => (normal(v, ring[(i + 1) % 4], ring[(i + 2) % 4]) ?? n).slice(0, 3).reduce((s, q, k) => s + q * n[k], 0) > 0.99)) {
            Object.assign(panel, { corners: ring, count: 6, area: n[3] + m[3] });
            t += 3;
          }
        }
      }
    }
    if (panel.area >= minArea) panels.push(panel);
  }
}

/**
 * Weights of the first three corners of a panel at any place on it, from which every attribute is read; null when one
 * of them is not linear over the quad.
 */
export function surfaceOf(panel, flat) {
  const [p, q, r, s] = flat, det = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
  if (Math.abs(det) < 1e-9) return null;
  const weights = (x, y) => {
    const j = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / det;
    const k = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / det;
    return [1 - j - k, j, k];
  };
  if (s) {
    const w = weights(s[0], s[1]), [a, b, c, d] = panel.corners.map((v) => v / 3);
    for (const { array, itemSize: size } of Object.values(panel.geometry.attributes)) {
      for (let k = 0; k < size; k++) {
        if (Math.abs(w[0] * array[a * size + k] + w[1] * array[b * size + k] + w[2] * array[c * size + k] - array[d * size + k]) > 0.01) return null;
      }
    }
  }
  return weights;
}

/**
 * Adds to the outlines of panels the corners of their neighbours that fall in the middle of one of their sides. Both
 * panels then have the same points along the side they share: a shade stored at the points cannot jump from one to the
 * other. Returns `outline(panel, frame)`, a convex polygon with points along its sides.
 */
export function sharedOutlines(panels) {
  const CELL = 1, NEAR = 0.0015, INSIDE = 0.02, THIN = 0.005, cells = new Map();
  const cell = (x, y, z) => ((Math.floor(x / CELL) + 1024) * 2048 + Math.floor(z / CELL) + 1024) * 1024 + Math.floor(y / CELL) + 512;
  for (const { geometry, corners, n } of panels) {
    const p = geometry.attributes.position.array;
    for (const v of corners) {
      const key = cell(p[v], p[v + 1], p[v + 2]), corner = [p[v], p[v + 1], p[v + 2], n];
      if (cells.has(key)) cells.get(key).push(corner);
      else cells.set(key, [corner]);
    }
  }
  return ({ geometry, corners, n, area }, { outline }) => {
    const p = geometry.attributes.position.array;
    // A hairline strip divided again would be too thin to have a direction, and the openings are cut by direction.
    if (area < THIN * Math.max(...corners.map((a, i) => { const b = corners[(i + 1) % corners.length]; return Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]); }))) return outline;
    return corners.flatMap((a, i) => {
      const b = corners[(i + 1) % corners.length], along = [0, 1, 2].map((k) => p[b + k] - p[a + k]), l = Math.hypot(...along), found = [];
      if (l < 2 * INSIDE) return [outline[i]];
      const [low, high] = [Math.min, Math.max].map((pick) => [0, 1, 2].map((k) => Math.floor((pick(p[a + k], p[b + k]) + (pick === Math.min ? -NEAR : NEAR)) / CELL)));
      for (let x = low[0]; x <= high[0]; x++) for (let y = low[1]; y <= high[1]; y++) for (let z = low[2]; z <= high[2]; z++) {
        for (const c of cells.get(cell(x * CELL, y * CELL, z * CELL)) ?? []) {
          if (c[3][0] * n[0] + c[3][1] * n[1] + c[3][2] * n[2] < 0.9995) continue;
          const t = [0, 1, 2].reduce((s, k) => s + (c[k] - p[a + k]) * along[k], 0) / l;
          if (t < INSIDE || t > l - INSIDE || Math.hypot(...[0, 1, 2].map((k) => c[k] - p[a + k] - (along[k] * t) / l)) > NEAR) continue;
          if (!found.some((s) => Math.abs(s - t) < INSIDE)) found.push(t);
        }
      }
      const [q, r] = [outline[i], outline[(i + 1) % outline.length]];
      return [q, ...found.sort((s, t) => s - t).map((t) => [q[0] + ((r[0] - q[0]) * t) / l, q[1] + ((r[1] - q[1]) * t) / l])];
    });
  };
}

/** The polygon started at the corner from which its fan of triangles has no flat one (points in the middle of a side). */
function fanned(piece) {
  if (piece.length < 4) return piece;
  let best = piece, widest = -1;
  for (let s = 0; s < piece.length; s++) {
    const turned = [...piece.slice(s), ...piece.slice(0, s)];
    let least = Infinity;
    for (let i = 2; i < turned.length; i++) least = Math.min(least, area2([turned[0], turned[i - 1], turned[i]]));
    if (least > widest) [best, widest] = [turned, least];
  }
  return best;
}

/** Points and triangles of convex polygons drawn on one panel; the corners they share are written once. */
export function meshOf(pieces) {
  const points = [], triangles = [], known = new Map();
  const vertex = (p) => {
    const key = Math.round(p[0] * 2000) * 4194304 + Math.round(p[1] * 2000);
    let id = known.get(key);
    if (id === undefined) known.set(key, (id = points.push(p) - 1));
    return id;
  };
  for (const piece of pieces) {
    const ids = fanned(piece).map(vertex);
    for (let i = 2; i < ids.length; i++) if (ids[0] !== ids[i - 1] && ids[i - 1] !== ids[i] && ids[i] !== ids[0]) triangles.push(ids[0], ids[i - 1], ids[i]);
  }
  return { points, triangles };
}

/** Plane of a panel: its outline in metres, across and up from its first corner, and the way back to space. */
export function frameOf({ geometry, corners, n }) {
  const pos = geometry.attributes.position.array, [o] = corners, l = Math.hypot(n[0], n[2]);
  const across = [n[2] / l, 0, -n[0] / l];
  const up = [n[1] * across[2] - n[2] * across[1], n[2] * across[0] - n[0] * across[2], n[0] * across[1] - n[1] * across[0]];
  const flatten = (p, v) => {
    const x = p[v] - pos[o], y = p[v + 1] - pos[o + 1], z = p[v + 2] - pos[o + 2];
    return [x * across[0] + z * across[2], x * up[0] + y * up[1] + z * up[2]];
  };
  const place = (x, y) => [0, 1, 2].map((k) => pos[o + k] + across[k] * x + up[k] * y);
  return { flatten, place, outline: corners.map((v) => flatten(pos, v)) };
}

/** Replaces the triangles of the walls that were cut: `edits` are { wall, surface, points, triangles } (surfaceOf, meshOf). */
export function rebuild(geometry, edits) {
  const old = geometry.index.array, gone = new Uint8Array(old.length / 3), start = geometry.attributes.position.count;
  let points = 0, corners = 0;
  for (const edit of edits) {
    for (let t = edit.wall.first; t < edit.wall.first + edit.wall.count; t += 3) gone[t / 3] = 1;
    points += edit.points.length;
    corners += edit.triangles.length;
  }
  const attributes = Object.values(geometry.attributes).map((attribute) => {
    const size = attribute.itemSize, from = attribute.array, array = new from.constructor((start + points) * size);
    array.set(from.subarray(0, start * size));
    return { attribute, size, from, array };
  });
  const index = new Uint32Array(old.length + corners);
  let kept = 0, vertex = start;
  for (let t = 0; t < old.length; t += 3) {
    if (gone[t / 3]) continue;
    index[kept++] = old[t];
    index[kept++] = old[t + 1];
    index[kept++] = old[t + 2];
  }
  for (const { wall, surface, points: places, triangles } of edits) {
    const a = wall.corners[0] / 3, b = wall.corners[1] / 3, c = wall.corners[2] / 3;
    for (const id of triangles) index[kept++] = vertex + id;
    for (const [x, y] of places) {
      const weights = surface(x, y), [u, v, w] = weights;
      noteVertex(geometry, a, b, c, weights);
      for (const { size, from, array } of attributes) {
        for (let k = 0; k < size; k++) array[vertex * size + k] = u * from[a * size + k] + v * from[b * size + k] + w * from[c * size + k];
      }
      vertex++;
    }
  }
  for (const { attribute, array } of attributes) {
    attribute.array = array;
    attribute.count = vertex;
  }
  geometry.index.array = index.slice(0, kept);
  geometry.index.count = kept;
}
