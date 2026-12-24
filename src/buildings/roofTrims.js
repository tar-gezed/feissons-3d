// A rafter, a board or a wall top that comes out through the covering of a roof is cut level with it, as a roofer
// would: the part above is removed from the piece itself. Chimneys, dormers and walls that climb to a higher roof
// are meant to pass and stay whole.

import { noteVertex } from "./shadeStore.js";

const OUT = 0.7;       // a piece that rises higher than this above the covering is meant to pass
const MIN_OUT = -0.005; // a piece shows from here: level with the covering it would draw a hairline
const LEVEL = 0.02;    // the cut is made just under the covering
const RESTING = -0.09; // a piece that does not go deeper than this lies on the roof (snow logs, panels)
const CHIMNEY = 1.6;   // widest stack
const REACH = 0.6;     // a wall stops at most this far under the roof it carries
const CELL = 1;
const coverings = new Set(["zinc", "slate", "tiles", "rustedZinc", "streakedZinc", "copperShingles"]);
const walls = new Set(["plaster", "aged", "limed", "roughcast", "masonry", "block", "stone", "homePlaster", "fresco"]);
const wood = new Set(["timber", "boards", "homeTimber"]);

const cellKey = (x, z) => (x + 4096) * 8192 + z + 4096;

/** Sloping faces of the coverings, filed by square metre. */
function readRoofs(entries) {
  const cells = new Map();
  for (const { key, geometry } of entries) {
    if (!coverings.has(key) || !geometry?.index) continue;
    const p = geometry.attributes.position.array, ix = geometry.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3].map((v) => [p[v], p[v + 1], p[v + 2]]);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
      // Ridge pieces, gutters and folded edges are made of the same sheets.
      if (l < 0.8 || Math.abs(n[1]) / l < 0.35 || Math.abs(n[1]) / l > 0.995) continue;
      const side = Math.sign(n[1]) / l, normal = n.map((v) => v * side), sides = [];
      const ring = n[1] > 0 ? [a, c, b] : [a, b, c]; // counter-clockwise in (x, z)
      for (let k = 0; k < 3; k++) {
        const [q, r] = [ring[k], ring[(k + 1) % 3]], m = Math.hypot(r[0] - q[0], r[2] - q[2]);
        const nx = -(r[2] - q[2]) / m, nz = (r[0] - q[0]) / m;
        sides.push([nx, 0, nz, -(nx * q[0] + nz * q[2])]);
      }
      const roof = { plane: [...normal, -(normal[0] * a[0] + normal[1] * a[1] + normal[2] * a[2])], sides };
      for (let x = Math.floor(Math.min(a[0], b[0], c[0]) / CELL); x <= Math.floor(Math.max(a[0], b[0], c[0]) / CELL); x++) {
        for (let z = Math.floor(Math.min(a[2], b[2], c[2]) / CELL); z <= Math.floor(Math.max(a[2], b[2], c[2]) / CELL); z++) {
          const k = cellKey(x, z), cell = cells.get(k);
          if (cell) cell.push(roof);
          else cells.set(k, [roof]);
        }
      }
    }
  }
  return cells;
}

const height = (plane, x, y, z) => plane[0] * x + plane[1] * y + plane[2] * z + plane[3];

/** Splits a convex polygon of points [x, y, z, …] by a plane: [part in front, part behind]. */
export function split(points, plane, offset = 0) {
  const front = [], back = [];
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    const dp = height(plane, p[0], p[1], p[2]) + offset, dq = height(plane, q[0], q[1], q[2]) + offset;
    if (dp >= 0) front.push(p);
    if (dp <= 0) back.push(p);
    if (dp * dq < 0) {
      const t = dp / (dp - dq), m = p.map((v, k) => v + (q[k] - v) * t);
      front.push(m);
      back.push(m);
    }
  });
  return [front.length >= 3 ? front : null, back.length >= 3 ? back : null];
}

/** What remains of a polygon once the part above `roof`, within its outline, is taken away; null when untouched. */
function below(polygon, roof) {
  const kept = [];
  let inside = polygon;
  for (const side of roof.sides) {
    const [front, back] = split(inside, side);
    if (back && front) kept.push(back);
    if (!front) return null;
    inside = front;
  }
  const [above, under] = split(inside, roof.plane, LEVEL);
  if (!above) return null;
  if (under) kept.push(under);
  return kept;
}

/** Pieces of a geometry: triangles that share a corner position, as a root number by triangle. */
function readPieces(geometry) {
  const p = geometry.attributes.position.array, ix = geometry.index.array, n = p.length / 3;
  const parent = new Int32Array(n), at = new Int32Array(p.length);
  for (let i = 0; i < p.length; i++) at[i] = Math.round(p[i] * 500);
  const root = (v) => {
    while (parent[v] !== v) v = parent[v] = parent[parent[v]];
    return v;
  };
  // Open addressing: the first vertex met at each position.
  const mask = 2 ** Math.ceil(Math.log2(n * 2)) - 1, first = new Int32Array(mask + 1).fill(-1);
  for (let v = 0; v < n; v++) {
    const x = at[v * 3], y = at[v * 3 + 1], z = at[v * 3 + 2];
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & mask;
    for (let o = first[h]; o >= 0 && (at[o * 3] !== x || at[o * 3 + 1] !== y || at[o * 3 + 2] !== z); o = first[h]) h = (h + 1) & mask;
    if (first[h] < 0) first[h] = v;
    parent[v] = first[h];
  }
  for (let i = 0; i < ix.length; i += 3) {
    const a = root(ix[i]);
    parent[root(ix[i + 1])] = a;
    parent[root(ix[i + 2])] = a;
  }
  return root;
}

/** Whether the point (x, z) is within the outline of a roof face. */
const over = (roof, x, z) => roof.sides.every(([a, , c, d]) => a * x + c * z + d > -1e-4);

/**
 * Chimney stacks whose foot stopped above the slope are carried down through the covering. Their caps, which rest on
 * them, are too low to be taken for stacks.
 */
function standStacks(geometry, roofs) {
  const p = geometry.attributes.position.array, ix = geometry.index.array, root = readPieces(geometry), pieces = new Map();
  for (let i = 0; i < ix.length; i++) {
    const v = ix[i], r = root(v), y = p[v * 3 + 1];
    let e = pieces.get(r);
    if (e === null) continue;
    if (!e) pieces.set(r, (e = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity, y0: Infinity, y1: -Infinity, corners: new Set() }));
    e.x0 = Math.min(e.x0, p[v * 3]);
    e.x1 = Math.max(e.x1, p[v * 3]);
    e.z0 = Math.min(e.z0, p[v * 3 + 2]);
    e.z1 = Math.max(e.z1, p[v * 3 + 2]);
    e.y0 = Math.min(e.y0, y);
    e.y1 = Math.max(e.y1, y);
    e.corners.add(v);
    if (Math.max(e.x1 - e.x0, e.z1 - e.z0) > CHIMNEY || e.corners.size > 40) pieces.set(r, null);
  }
  let count = 0;
  for (const e of pieces.values()) {
    if (!e || e.y1 - e.y0 < 0.3 || Math.min(e.x1 - e.x0, e.z1 - e.z0) < 0.25) continue;
    let gap = -Infinity, deep = Infinity, foot = Infinity;
    const feet = [...e.corners].filter((v) => p[v * 3 + 1] < e.y0 + 0.02);
    for (const v of feet) {
      const x = p[v * 3], z = p[v * 3 + 2];
      let best = null;
      for (const roof of roofs.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
        if (!over(roof, x, z)) continue;
        const y = -(roof.plane[0] * x + roof.plane[2] * z + roof.plane[3]) / roof.plane[1];
        if (y < e.y1 && (best === null || y > best)) best = y;
      }
      if (best === null) continue;
      gap = Math.max(gap, e.y0 - best);
      deep = Math.min(deep, e.y0 - best);
      foot = Math.min(foot, best);
    }
    if (gap < 0.005 || gap > 1.2 || deep < -OUT) continue;
    for (const v of feet) p[v * 3 + 1] = foot - 0.1;
    count++;
  }
  return count;
}

const cornerKey = (x, y, z) => (Math.round(x * 50) * 40009 + Math.round(y * 50)) * 40009 + Math.round(z * 50);

/** Corners from which a wall goes on upwards. */
function risingCorners(entries) {
  const corners = new Set();
  for (const { key, geometry } of entries) {
    if (!(walls.has(key) || key === "boards") || !geometry?.index) continue;
    const p = geometry.attributes.position.array, ix = geometry.index.array;
    for (let i = 0; i < ix.length; i += 3) {
      const v = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3], top = Math.max(p[v[0] + 1], p[v[1] + 1], p[v[2] + 1]);
      for (const o of v) if (p[o + 1] < top - 0.15) corners.add(cornerKey(p[o], p[o + 1], p[o + 2]));
    }
  }
  return corners;
}

/** Cuts the pieces of the façades level with the coverings they pierce. */
export function trimAtRoofs(entries) {
  const roofs = readRoofs(entries), places = [];
  let count = 0, stacks = 0, rising = null;
  const carriesOn = () => (rising ??= risingCorners(entries));
  for (const { key, geometry } of entries) if (walls.has(key) && geometry?.index) stacks += standStacks(geometry, roofs);
  for (const { key, geometry } of entries) {
    if (!(walls.has(key) || wood.has(key)) || !geometry?.index) continue;
    const p = geometry.attributes.position.array, ix = geometry.index.array;
    // Triangles over a roof, close to it; `cross` stops at the first one the triangle goes through.
    const roofsNear = (i, cross) => {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, close = cross ? null : [];
      const x1 = Math.floor(Math.max(p[a], p[b], p[c]) / CELL), z1 = Math.floor(Math.max(p[a + 2], p[b + 2], p[c + 2]) / CELL);
      const z0 = Math.floor(Math.min(p[a + 2], p[b + 2], p[c + 2]) / CELL);
      for (let x = Math.floor(Math.min(p[a], p[b], p[c]) / CELL); x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const cell = roofs.get(cellKey(x, z));
        if (!cell) continue;
        for (const roof of cell) {
          const { plane } = roof, da = height(plane, p[a], p[a + 1], p[a + 2]), db = height(plane, p[b], p[b + 1], p[b + 2]), dc = height(plane, p[c], p[c + 1], p[c + 2]);
          const top = Math.max(da, db, dc), low = Math.min(da, db, dc);
          if (cross) {
            if (top > MIN_OUT && low < 0) return true;
          } else if (top >= -LEVEL && low <= OUT && !close.includes(roof)) close.push(roof);
        }
      }
      return cross ? false : close;
    };
    const crossing = [];
    for (let i = 0; i < ix.length; i += 3) if (roofsNear(i, true)) crossing.push(i);
    if (!crossing.length) continue;
    const root = readPieces(geometry), pieces = new Map(), suspects = new Set(crossing.map((i) => root(ix[i])));
    const near = [];
    for (let i = 0; i < ix.length; i++) {
      const r = root(ix[i]);
      if (!suspects.has(r)) continue;
      if (i % 3 === 0) {
        const close = roofsNear(i, false);
        if (close.length) near.push([i, close]);
      }
      let e = pieces.get(r);
      if (!e) pieces.set(r, (e = { box: [Infinity, -Infinity, Infinity, -Infinity], out: 0, deep: 0, top: null }));
      const v = ix[i] * 3, x = p[v], z = p[v + 2];
      e.box = [Math.min(e.box[0], x), Math.max(e.box[1], x), Math.min(e.box[2], z), Math.max(e.box[3], z)];
    }
    // How far each piece comes out of the roofs it is under, and whether another roof covers it.
    const seen = new Set();
    for (const [i] of near) for (let k = 0; k < 3; k++) {
      const v = ix[i + k], e = pieces.get(root(v));
      if (!e || seen.has(v)) continue;
      seen.add(v);
      const x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2];
      for (const roof of roofs.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
        if (!over(roof, x, z)) continue;
        const d = height(roof.plane, x, y, z);
        e.deep = Math.min(e.deep, d);
        if (d > e.out) {
          e.out = d;
          e.top = [x, y, z];
        }
      }
    }
    // Under another roof the piece stays whole when it reaches that roof, or when a wall carries on above it.
    const covered = ([x, y, z], roof) => {
      for (const other of roofs.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
        if (other === roof || !over(other, x, z)) continue;
        const d = height(other.plane, x, y, z);
        if (d < -LEVEL && (d > -REACH || carriesOn().has(cornerKey(x, y, z)))) return true;
      }
      return false;
    };
    const edits = [];
    for (const [i, list] of near) {
      const e = pieces.get(root(ix[i]));
      if (!e || e.deep > RESTING) continue;
      const width = Math.max(e.box[1] - e.box[0], e.box[3] - e.box[2]);
      if (walls.has(key) && width < CHIMNEY) continue;
      const whole = e.out <= OUT;
      const v = [ix[i], ix[i + 1], ix[i + 2]], corners = v.map((o) => [p[o * 3], p[o * 3 + 1], p[o * 3 + 2]]);
      let parts = [corners.map((q, k) => [...q, k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0])], changed = false;
      for (const roof of list) {
        const d = corners.map((q) => height(roof.plane, ...q)), top = Math.max(...d);
        if (top > OUT || (!whole && (top < MIN_OUT || Math.min(...d) >= 0)) || corners.every((q, k) => d[k] <= MIN_OUT || covered(q, roof))) continue;
        parts = parts.flatMap((part) => {
          const rest = below(part, roof);
          if (rest) changed = true;
          return rest ?? [part];
        });
      }
      if (!changed) continue;
      edits.push([i, v, parts]);
      places.push(e.top ?? corners[0]);
    }
    if (!edits.length) continue;
    write(geometry, edits);
    count += edits.length;
  }
  return { count, stacks, places };
}

/** Replaces triangles by their remaining parts, whose points end with the weights of the three corners. */
export function write(geometry, edits) {
  const gone = new Set(edits.map(([i]) => i)), index = [], attributes = Object.values(geometry.attributes), added = attributes.map(() => []);
  let vertex = geometry.attributes.position.count;
  for (const [, v, parts] of edits) for (const part of parts) {
    for (const point of part) {
      const weights = point.slice(3);
      noteVertex(geometry, ...v, weights);
      attributes.forEach(({ array, itemSize }, a) => {
        for (let k = 0; k < itemSize; k++) added[a].push(weights.reduce((sum, w, j) => sum + w * array[v[j] * itemSize + k], 0));
      });
    }
    for (let k = 2; k < part.length; k++) index.push(vertex, vertex + k - 1, vertex + k);
    vertex += part.length;
  }
  attributes.forEach((attribute, a) => {
    const array = new attribute.array.constructor(attribute.array.length + added[a].length);
    array.set(attribute.array);
    array.set(added[a], attribute.array.length);
    attribute.array = array;
    attribute.count = vertex;
  });
  const old = geometry.index.array, kept = [];
  for (let i = 0; i < old.length; i += 3) if (!gone.has(i)) kept.push(old[i], old[i + 1], old[i + 2]);
  geometry.index.array = Uint32Array.from(kept.concat(index));
  geometry.index.count = geometry.index.array.length;
}
