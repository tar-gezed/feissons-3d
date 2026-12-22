// Upright panels of the merged geometries, read back as polygons, cut and written again (wallCuts.js,
// architectureAO.js).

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

/** Upright panels of a geometry: pairs of neighbouring triangles make one quad. */
export function readPanels(key, geometry, panels, minArea) {
  const pos = geometry.attributes.position.array, ix = geometry.index.array;
  const same = (a, b) => Math.abs(pos[a] - pos[b]) + Math.abs(pos[a + 1] - pos[b + 1]) + Math.abs(pos[a + 2] - pos[b + 2]) < 0.002;
  const normal = (a, b, c) => {
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n);
    return l > 1e-9 ? [n[0] / l, n[1] / l, n[2] / l, l / 2] : null;
  };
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

/** Every attribute of a panel as a function of the place on it, or null when it is not linear over the quad. */
export function surfaceOf(panel, flat) {
  const [p, q, r, s] = flat, det = (q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]);
  if (Math.abs(det) < 1e-6) return null;
  const weights = ([x, y]) => {
    const j = ((x - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (y - p[1])) / det;
    const k = ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / det;
    return [1 - j - k, j, k];
  };
  const read = (attribute, w) => Array.from({ length: attribute.itemSize }, (_, k) =>
    w.reduce((sum, v, i) => sum + v * attribute.array[(panel.corners[i] / 3) * attribute.itemSize + k], 0));
  const attributes = Object.entries(panel.geometry.attributes);
  if (s) {
    const w = weights(s);
    for (const [, attribute] of attributes) {
      const value = read(attribute, w);
      if (value.some((v, k) => Math.abs(v - attribute.array[(panel.corners[3] / 3) * attribute.itemSize + k]) > 0.01)) return null;
    }
  }
  return (point) => {
    const w = weights(point);
    return attributes.map(([name, attribute]) => [name, read(attribute, w)]);
  };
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

/** Replaces the triangles of the walls that were cut by those of their remaining pieces. */
export function rebuild(geometry, edits) {
  const gone = new Uint8Array(geometry.index.array.length / 3), added = {}, index = [];
  let vertex = geometry.attributes.position.count;
  for (const name of Object.keys(geometry.attributes)) added[name] = [];
  for (const { wall, pieces } of edits) {
    for (let t = wall.first; t < wall.first + wall.count; t += 3) gone[t / 3] = 1;
    for (const piece of pieces) {
      for (const corner of piece) for (const [name, values] of corner) added[name].push(...values);
      for (let i = 2; i < piece.length; i++) index.push(vertex, vertex + i - 1, vertex + i);
      vertex += piece.length;
    }
  }
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const array = new attribute.array.constructor(attribute.array.length + added[name].length);
    array.set(attribute.array);
    array.set(added[name], attribute.array.length);
    attribute.array = array;
    attribute.count = vertex;
  }
  const old = geometry.index.array, kept = [];
  for (let t = 0; t < old.length; t += 3) if (!gone[t / 3]) kept.push(old[t], old[t + 1], old[t + 2]);
  const array = new Uint32Array(kept.length + index.length);
  array.set(kept);
  array.set(index, kept.length);
  geometry.index.array = array;
  geometry.index.count = array.length;
}
