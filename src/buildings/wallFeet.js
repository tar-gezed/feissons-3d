// Walls stand on the ground. A façade is drawn between two corners, each at the level of its own ground: where the
// slope dips in between, or under a wall started from the floor above, its lower edge ended in the air. The wall
// itself is carried down to the ground here; no piece is added in front of it.

const GAP_MIN = 0.08, GAP_MAX = 1.6; // higher edges belong to jetties, passages and porches
const BURIED = 0.16, UNDER = 0.09; // how far below an edge a piece that holds it is looked for
const DOOR = 1.1; // least height of the head of a door
const REACH = 450; // the visited village; the hamlets across the valley are seen from kilometres away
const OFFSETS = [0, 0.1, -0.1, 0.2, -0.2]; // a piece as thick as a wall may stand a little in front or behind
const walls = new Set(["plaster", "aged", "limed", "roughcast", "stone", "masonry", "block", "boards", "homePlaster", "fresco"]);
const cellKey = (x, y, z) => ((x + 4096) * 1024 + (y + 512)) * 8192 + z + 4096;

/** Squared distance from a point to the triangle (a, b, c), corners given as offsets in `pos`. */
function distance2(pos, a, b, c, x, y, z) {
  const abx = pos[b] - pos[a], aby = pos[b + 1] - pos[a + 1], abz = pos[b + 2] - pos[a + 2];
  const acx = pos[c] - pos[a], acy = pos[c + 1] - pos[a + 1], acz = pos[c + 2] - pos[a + 2];
  const px = x - pos[a], py = y - pos[a + 1], pz = z - pos[a + 2];
  const bb = abx * abx + aby * aby + abz * abz, cc = acx * acx + acy * acy + acz * acz, bc = abx * acx + aby * acy + abz * acz;
  const pb = px * abx + py * aby + pz * abz, pc = px * acx + py * acy + pz * acz, det = bb * cc - bc * bc;
  const to = (s, t) => (px - abx * s - acx * t) ** 2 + (py - aby * s - acy * t) ** 2 + (pz - abz * s - acz * t) ** 2;
  if (det > 1e-12) {
    const s = (cc * pb - bc * pc) / det, t = (bb * pc - bc * pb) / det;
    if (s >= 0 && t >= 0 && s + t <= 1) return to(s, t);
  }
  const unit = (v) => Math.max(0, Math.min(1, v));
  const e = unit((bb - bc - pb + pc) / Math.max(bb + cc - 2 * bc, 1e-12));
  return Math.min(to(unit(pb / Math.max(bb, 1e-12)), 0), to(0, unit(pc / Math.max(cc, 1e-12))), to(1 - e, e));
}

/** Lower edges of the walls that have air under them: corners, height of the gap and points to check. */
function lowEdges(entries, ground) {
  const edges = [];
  for (const { key, geometry } of entries) {
    if (!walls.has(key)) continue;
    const pos = geometry.attributes.position.array, ix = geometry.index.array;
    for (let t = 0; t < ix.length; t += 3) for (let k = 0; k < 3; k++) {
      const a = ix[t + k] * 3, b = ix[t + ((k + 1) % 3)] * 3, c = ix[t + ((k + 2) % 3)] * 3;
      const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], flat = Math.hypot(dx, dz);
      if (flat < 0.1 || Math.abs(dy) > flat || Math.abs(pos[a]) > REACH || Math.abs(pos[a + 2]) > REACH) continue;
      const cx = pos[c] - pos[a], cz = pos[c + 2] - pos[a + 2], along = (cx * dx + cz * dz) / (flat * flat);
      const side = (cx * dz - cz * dx) / flat, rise = pos[c + 1] - pos[a + 1] - dy * along;
      // A wall: the third corner stands right above the edge, 60 cm at least.
      if (rise < 0.6 || Math.abs(side) > 0.1 * rise) continue;
      const steps = Math.max(1, Math.ceil(flat / 0.4)), points = [];
      let gap = 0;
      for (let i = 0; i < steps; i++) {
        const s = (i + 0.5) / steps, x = pos[a] + dx * s, y = pos[a + 1] + dy * s, z = pos[a + 2] + dz * s;
        const h = y - ground(x, z);
        if (h > GAP_MIN) points.push(x, y, z);
        gap = Math.max(gap, h);
      }
      if (points.length && gap < GAP_MAX) edges.push({ geometry, a, b, c, gap, points, nx: dz / flat, nz: -dx / flat });
    }
  }
  return edges;
}

/** Marks the probes that touch another piece: base, terrace, step or sill right under the edge. */
function holdProbes(entries, probes, cells) {
  let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity;
  for (const p of probes) {
    west = Math.min(west, p.x - 0.3);
    east = Math.max(east, p.x + 0.3);
    north = Math.min(north, p.z - 0.3);
    south = Math.max(south, p.z + 0.3);
  }
  // One byte per square metre of the village: most faces stop here.
  const size = 2 * REACH + 4, busy = new Uint8Array(size * size), slot = (v) => Math.max(0, Math.min(size - 1, v + REACH + 2));
  for (const p of probes) for (const dx of [-0.3, 0.3]) for (const dz of [-0.3, 0.3]) busy[slot(Math.floor(p.x + dx)) * size + slot(Math.floor(p.z + dz))] = 1;
  const check = (list, pos, a, b, c, low, high, head) => {
    for (const p of list) {
      if (p.held || p.y < low - (head ? 0.1 : 0) || p.y > high) continue;
      // Head of a low doorway: its reveal goes back into the wall from the edge itself.
      if (head && p.door && [-0.06, 0.06].some((d) => distance2(pos, a, b, c, p.x + p.nx * d, p.y + UNDER, p.z + p.nz * d) < 1e-4)) p.held = true;
      for (let k = 0; k < 5 && !p.held; k++) {
        const d = OFFSETS[k];
        if (distance2(pos, a, b, c, p.x + p.nx * d, p.y, p.z + p.nz * d) < 0.0056) p.held = true;
      }
    }
  };
  for (const { key, geometry } of entries) {
    const pos = geometry.attributes.position.array, nor = geometry.attributes.normal.array, ix = geometry.index.array;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, head = key === "plaster" && nor[a + 1] < -0.5;
      const minX = Math.min(pos[a], pos[b], pos[c]) - 0.08, maxX = Math.max(pos[a], pos[b], pos[c]) + 0.08;
      const minZ = Math.min(pos[a + 2], pos[b + 2], pos[c + 2]) - 0.08, maxZ = Math.max(pos[a + 2], pos[b + 2], pos[c + 2]) + 0.08;
      if (maxX < west || minX > east || maxZ < north || minZ > south) continue;
      const low = Math.min(pos[a + 1], pos[b + 1], pos[c + 1]) - 0.08, high = Math.max(pos[a + 1], pos[b + 1], pos[c + 1]) + 0.08;
      const x0 = Math.floor(minX), x1 = Math.floor(maxX), z0 = Math.floor(minZ), z1 = Math.floor(maxZ);
      // There are fewer probes than cells under the very large faces.
      if ((x1 - x0 + 1) * (z1 - z0 + 1) > 256) check(probes, pos, a, b, c, low, high, head);
      else for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const list = busy[slot(x) * size + slot(z)] && cells.get(cellKey(x, 0, z));
        if (list) check(list, pos, a, b, c, low, high, head);
      }
    }
  }
}

/** Carries the hanging walls down to the ground; returns the number of edges and their length. */
export function groundWalls(entries, ground) {
  const edges = lowEdges(entries, ground), wanted = new Map();
  for (const e of edges) {
    e.open = [];
    for (let i = 0; i < e.points.length; i += 3) {
      const probe = { x: e.points[i], y: e.points[i + 1] - UNDER, z: e.points[i + 2], held: false, door: e.gap > DOOR, nx: e.nx, nz: e.nz };
      e.open.push(probe);
      for (let x = Math.floor(probe.x - 0.3); x <= Math.floor(probe.x + 0.3); x++) for (let z = Math.floor(probe.z - 0.3); z <= Math.floor(probe.z + 0.3); z++) {
        const k = cellKey(x, 0, z), list = wanted.get(k);
        if (list) list.push(probe);
        else wanted.set(k, [probe]);
      }
    }
  }
  holdProbes(entries, edges.flatMap((e) => e.open), wanted);
  const drops = new Map();
  let count = 0, length = 0;
  for (const { geometry, a, b, c, gap, open } of edges) {
    const free = open.filter((p) => !p.held).length;
    if (free < Math.max(1, open.length * 0.3)) continue;
    const pos = geometry.attributes.position.array, uv = geometry.attributes.uv.array;
    const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2], flat = Math.hypot(dx, dz);
    const along = ((pos[c] - pos[a]) * dx + (pos[c + 2] - pos[a + 2]) * dz) / (flat * flat), rise = pos[c + 1] - pos[a + 1] - dy * along;
    // Texture per metre of height on this face.
    const slope = [0, 1].map((k) => {
      const [ua, ub, uc] = [a, b, c].map((v) => uv[(v / 3) * 2 + k]);
      return (uc - ua - (ub - ua) * along) / rise;
    });
    if (!drops.has(geometry)) drops.set(geometry, new Map());
    for (const v of [a, b]) {
      const known = drops.get(geometry).get(v);
      if (!known || known.drop < gap + BURIED) drops.get(geometry).set(v, { drop: gap + BURIED, slope });
    }
    count++;
    length += flat;
  }
  for (const [geometry, moved] of drops) {
    const pos = geometry.attributes.position.array, nor = geometry.attributes.normal.array, uv = geometry.attributes.uv.array;
    // The two triangles of a panel do not always share their corners: every vertex of the face at that place moves.
    const at = (v) => `${Math.round(pos[v] * 500)},${Math.round(pos[v + 1] * 500)},${Math.round(pos[v + 2] * 500)}`;
    const corners = new Map();
    for (const [v, move] of moved) {
      const k = at(v), list = corners.get(k);
      const corner = { v, nx: nor[v], nz: nor[v + 2], ...move };
      if (list) list.push(corner);
      else corners.set(k, [corner]);
    }
    let low = Infinity, high = -Infinity;
    for (const v of moved.keys()) {
      low = Math.min(low, pos[v]);
      high = Math.max(high, pos[v]);
    }
    for (let v = 0; v < pos.length; v += 3) {
      if (pos[v] < low - 0.01 || pos[v] > high + 0.01) continue;
      const found = corners.get(at(v))?.filter((c) => c.nx * nor[v] + c.nz * nor[v + 2] > 0.99);
      if (!found?.length) continue;
      const { drop, slope } = found.reduce((p, q) => (q.drop > p.drop ? q : p));
      pos[v + 1] -= drop;
      for (const k of [0, 1]) uv[(v / 3) * 2 + k] -= slope[k] * drop;
    }
  }
  return { count, length };
}
