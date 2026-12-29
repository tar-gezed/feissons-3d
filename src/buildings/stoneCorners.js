// The shader of the stone walls maps each face along its own direction. Here every stretch of wall receives the shift that makes the drawing run on where two
// faces meet: the stone at an angle shows on both sides of it, as a real corner stone does. The shift, in metres, goes into the first texture coordinate.
const TURN = 2.5465;

/** Direction of the mapping of a face, as in `surfaceUV` (materials.js): steps of a sixteenth of a turn. */
const step = (nx, nz) => Math.floor(Math.atan2(nx, -nz) * TURN + 0.5);
const along = (k) => [Math.cos(k / TURN), Math.sin(k / TURN)];
/** Shift of a wall that meets no other: as different as possible from one direction to the next. */
const alone = ([x, z]) => 4.3 * (Math.floor(x * 3 + 0.5) * 0.37 + Math.floor(z * 3 + 0.5) * 0.61);

class Groups {
  constructor(n) {
    this.parent = Int32Array.from({ length: n }, (_, i) => i);
  }
  root(i) {
    while (this.parent[i] !== i) i = this.parent[i] = this.parent[this.parent[i]];
    return i;
  }
  join(a, b) {
    const [p, q] = [this.root(a), this.root(b)];
    if (p === q) return false;
    this.parent[Math.max(p, q)] = Math.min(p, q);
    return true;
  }
}

/** `g`: triangles that share no vertex, normals computed. */
export function joinCorners(g) {
  const pos = g.attributes.position.array, normal = g.attributes.normal.array, uv = g.attributes.uv.array, faces = [];
  for (let t = 0; t < pos.length; t += 9) {
    const [nx, ny, nz] = [normal[t], normal[t + 1], normal[t + 2]];
    if (Math.abs(ny) > 0.35) continue;
    const k = step(nx, nz), l = Math.hypot(nx, nz) || 1, [sx, sz] = along(k), us = [0, 3, 6].map((i) => pos[t + i] * sx + pos[t + i + 2] * sz);
    faces.push({ t, k, d: (pos[t] * nx + pos[t + 2] * nz) / l, a: Math.atan2(nz, nx), u0: Math.min(...us), u1: Math.max(...us), y0: Math.min(pos[t + 1], pos[t + 4], pos[t + 7]), y1: Math.max(pos[t + 1], pos[t + 4], pos[t + 7]) });
  }
  // Faces of one wall: same direction, same plane, no gap between them.
  const walls = new Groups(faces.length), order = faces.map((_, i) => i).sort((i, j) => faces[i].k - faces[j].k || faces[i].u0 - faces[j].u0);
  let open = [];
  for (const [n, i] of order.entries()) {
    const f = faces[i];
    if (n && faces[order[n - 1]].k !== f.k) open = [];
    open = open.filter((j) => faces[j].u1 > f.u0 - 0.4);
    for (const j of open) {
      const o = faces[j];
      if (Math.abs(o.d - f.d) < 0.1 && Math.abs(o.a - f.a) < 0.06 && o.y0 < f.y1 + 0.4 && f.y0 < o.y1 + 0.4) walls.join(i, j);
    }
    open.push(i);
  }
  // Upright edges, by place: 5 cm cells, each edge in its own and the next ones.
  const cells = new Map(), key = (x, z) => Math.round(x * 20) * 100003 + Math.round(z * 20);
  for (const [i, f] of faces.entries()) {
    for (const [p, q] of [[0, 3], [3, 6], [6, 0]]) {
      const [x, z] = [pos[f.t + p], pos[f.t + p + 2]], rise = Math.abs(pos[f.t + p + 1] - pos[f.t + q + 1]);
      if (rise < 0.03 || Math.hypot(x - pos[f.t + q], z - pos[f.t + q + 2]) > 0.02 + rise * 0.06) continue;
      const edge = { i, x, z, y0: Math.min(pos[f.t + p + 1], pos[f.t + q + 1]), y1: Math.max(pos[f.t + p + 1], pos[f.t + q + 1]) }, at = key(x, z);
      if (!cells.has(at)) cells.set(at, []);
      cells.get(at).push(edge);
    }
  }
  const links = [];
  for (const edges of cells.values()) {
    const { x, z } = edges[0], near = [];
    for (const dx of [-0.05, 0, 0.05]) for (const dz of [-0.05, 0, 0.05]) near.push(...(cells.get(key(x + dx, z + dz)) ?? []));
    for (const a of edges) {
      for (const b of near) {
        const high = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        if (b.i <= a.i || high < 0.03) continue;
        if (faces[a.i].k === faces[b.i].k) walls.join(a.i, b.i);
        else links.push([high, a, b]);
      }
    }
  }
  // The tallest angles first; an angle that would close a ring already joined keeps what the others give it.
  const size = new Float64Array(faces.length), shift = new Float64Array(faces.length), rings = new Groups(faces.length), members = new Map();
  for (const [i, f] of faces.entries()) {
    const w = walls.root(i);
    size[w] += (f.u1 - f.u0) * (f.y1 - f.y0);
    if (!members.has(w)) { members.set(w, [w]); shift[w] = alone(along(f.k)); }
  }
  const total = size.slice();
  for (const [, a, b] of links.sort((p, q) => q[0] - p[0])) {
    const [v, w] = [walls.root(a.i), walls.root(b.i)], [p, q] = [rings.root(v), rings.root(w)];
    if (p === q) continue;
    const at = (e) => { const [sx, sz] = along(faces[e.i].k); return e.x * sx + e.z * sz; };
    // The larger group stays where it is.
    const [keep, move, gap] = total[p] >= total[q] ? [p, q, at(a) + shift[v] - at(b) - shift[w]] : [q, p, at(b) + shift[w] - at(a) - shift[v]];
    for (const m of members.get(move)) shift[m] += gap;
    const all = members.get(keep).concat(members.get(move)), sum = total[keep] + total[move];
    rings.join(p, q);
    const r = rings.root(p);
    members.delete(keep); members.delete(move);
    members.set(r, all);
    total[r] = sum;
  }
  for (const [i, f] of faces.entries()) {
    const s = shift[walls.root(i)];
    for (let v = 0; v < 3; v++) { uv[((f.t / 3) + v) * 2] = s; uv[((f.t / 3) + v) * 2 + 1] = 0; }
  }
}
