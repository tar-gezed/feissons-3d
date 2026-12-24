// The façades drawn from the photographs replace parts of the walls raised from the cadastre. A piece of wall or roof
// that has another surface right in front of it over its whole extent is taken out of the model: it could only cost
// triangles and overdraw, and flicker through the surface that replaces it.

const CELL = 1;
const NEAR = 0.0015, REACH = 0.085; // how far in front the replacing surface may be
const COVER_AREA = 0.12; // smaller faces (boards, frames, stones) never replace a wall
const FACE_AREA = 0.015;
const opaque = new Set([
  "plaster", "aged", "limed", "roughcast", "stone", "masonry", "block", "rock", "timber", "boards", "paint", "iron",
  "zinc", "slate", "rustedZinc", "streakedZinc", "tiles", "homeTimber", "homePlaster", "fresco",
]);

const cellKey = (x, y, z) => ((x + 4096) * 1024 + (y + 512)) * 8192 + z + 4096;

/** Triangle `t` of an indexed geometry: corner, edges, unit normal and area. */
function readFace(pos, ix, t) {
  const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
  const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
  const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz);
  return { x: pos[a], y: pos[a + 1], z: pos[a + 2], ux, uy, uz, vx, vy, vz, nx: nx / l, ny: ny / l, nz: nz / l, area: l / 2 };
}

/** Whether face `f` stands right in front of the point, seen along the normal of face `g`. */
function covers(f, g, x, y, z) {
  const d = f.nx * g.nx + f.ny * g.ny + f.nz * g.nz;
  if (d < 0.97) return false;
  const t = ((f.x - x) * f.nx + (f.y - y) * f.ny + (f.z - z) * f.nz) / d;
  if (t < NEAR || t > REACH) return false;
  const qx = x + g.nx * t - f.x, qy = y + g.ny * t - f.y, qz = z + g.nz * t - f.z;
  const uu = f.ux * f.ux + f.uy * f.uy + f.uz * f.uz, vv = f.vx * f.vx + f.vy * f.vy + f.vz * f.vz;
  const uv = f.ux * f.vx + f.uy * f.vy + f.uz * f.vz, det = uu * vv - uv * uv;
  const qu = qx * f.ux + qy * f.uy + qz * f.uz, qv = qx * f.vx + qy * f.vy + qz * f.vz;
  const s = (vv * qu - uv * qv) / det, r = (uu * qv - uv * qu) / det;
  return s >= -0.002 && r >= -0.002 && s + r <= 1.002;
}

/** Points spread over a face, its corners included, 30 cm apart at most. */
function isCovered(g, cells) {
  const n = Math.min(24, Math.max(2, Math.ceil(Math.max(Math.hypot(g.ux, g.uy, g.uz), Math.hypot(g.vx, g.vy, g.vz)) / 0.3)));
  let last = null;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
    // Slightly inside: the replacing panel often shares the edge.
    const s = 0.01 + (0.97 * i) / n, r = 0.01 + (0.97 * j) / n;
    const x = g.x + g.ux * s + g.vx * r, y = g.y + g.uy * s + g.vy * r, z = g.z + g.uz * s + g.vz * r;
    if (last && covers(last, g, x, y, z)) continue;
    const cell = cells.get(cellKey(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL)));
    last = cell?.find((f) => covers(f, g, x, y, z)) ?? null;
    if (!last) return false;
  }
  return true;
}

/** Removes the replaced faces from the index of each geometry; returns their number and area. */
export function removeCoveredFaces(entries) {
  const cells = new Map(), faces = [];
  for (const { key, geometry } of entries) {
    if (!opaque.has(key)) continue;
    const pos = geometry.attributes.position.array, ix = geometry.index.array;
    for (let t = 0; t < ix.length; t += 3) {
      const f = readFace(pos, ix, t);
      if (!(f.area > FACE_AREA)) continue;
      f.geometry = geometry;
      f.t = t;
      faces.push(f);
      if (f.area < COVER_AREA) continue;
      const low = [f.x + Math.min(0, f.ux, f.vx), f.y + Math.min(0, f.uy, f.vy), f.z + Math.min(0, f.uz, f.vz)];
      const high = [f.x + Math.max(0, f.ux, f.vx), f.y + Math.max(0, f.uy, f.vy), f.z + Math.max(0, f.uz, f.vz)];
      const [x0, y0, z0] = low.map((v) => Math.floor((v - REACH) / CELL)), [x1, y1, z1] = high.map((v) => Math.floor((v + REACH) / CELL));
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
        const off = f.nx * ((x + 0.5) * CELL - f.x) + f.ny * ((y + 0.5) * CELL - f.y) + f.nz * ((z + 0.5) * CELL - f.z);
        if (Math.abs(off) > 0.88 * CELL + REACH) continue;
        const k = cellKey(x, y, z), cell = cells.get(k);
        if (cell) cell.push(f);
        else cells.set(k, [f]);
      }
    }
  }
  const removed = new Map();
  let area = 0, count = 0;
  for (const g of faces) {
    if (!isCovered(g, cells)) continue;
    if (!removed.has(g.geometry)) removed.set(g.geometry, new Set());
    removed.get(g.geometry).add(g.t);
    area += g.area;
    count++;
  }
  for (const [geometry, gone] of removed) {
    const ix = geometry.index.array, kept = new ix.constructor(ix.length - 3 * gone.size);
    let n = 0;
    for (let t = 0; t < ix.length; t += 3) {
      if (gone.has(t)) continue;
      kept.set(ix.subarray(t, t + 3), n);
      n += 3;
    }
    geometry.index.array = kept;
    geometry.index.count = kept.length;
  }
  return { count, area };
}
