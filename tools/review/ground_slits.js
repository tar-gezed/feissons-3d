// Run in the page (?debug): slits between two meshes of the ground, through which the sky shows: along the free edges of
// each of them, the ground beside the edge is higher or lower than the edge. An edge under another mesh does not count.
// Returns [gap in metres, x, y, z, meshes on the edge's own side: more than one, and it hangs over another], one per place of 4 m, the widest first.
(() => {
  const LIMIT = 0.02, OUT = 0.004, CELL = 2, box = [-551, -261, 451, 401];
  const corners = [], cells = new Map(), edges = new Map(), seen = new Set();
  const id = (x, z) => Math.floor(x / CELL) * 1e5 + Math.floor(z / CELL);
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || g.attributes.color || seen.has(g) || !(g.attributes.position?.count >= 900)) return;
    seen.add(g);
    o.updateMatrixWorld();
    const p = g.attributes.position.array, ix = g.index.array, m = o.matrixWorld.elements;
    for (let t = 0; t < ix.length; t += 3) {
      const v = [];
      for (let k = 0; k < 3; k++) { const i = ix[t + k] * 3; v.push(p[i] + m[12], p[i + 1] + m[13], p[i + 2] + m[14]); }
      const x0 = Math.min(v[0], v[3], v[6]), x1 = Math.max(v[0], v[3], v[6]), z0 = Math.min(v[2], v[5], v[8]), z1 = Math.max(v[2], v[5], v[8]);
      const area = (v[3] - v[0]) * (v[8] - v[2]) - (v[6] - v[0]) * (v[5] - v[2]);
      if (x1 < box[0] || x0 > box[2] || z1 < box[1] || z0 > box[3] || x1 - x0 > 20 || Math.abs(area) < 1e-5) continue;
      const n = corners.push([v, area]) - 1;
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
        const key = i * 1e5 + j, list = cells.get(key);
        if (list) list.push(n); else cells.set(key, [n]);
      }
      for (let k = 0; k < 3; k++) {
        const a = k * 3, b = ((k + 1) % 3) * 3, c = ((k + 2) % 3) * 3, [s, e] = v[a] + v[a + 2] * 7.13 < v[b] + v[b + 2] * 7.13 ? [a, b] : [b, a];
        const key = `${Math.round(v[s] * 100)},${Math.round(v[s + 1] * 50)},${Math.round(v[s + 2] * 100)},${Math.round(v[e] * 100)},${Math.round(v[e + 2] * 100)}`;
        if (edges.has(key)) edges.set(key, null);
        else edges.set(key, [n, a, b, c]);
      }
    }
  });
  const heights = (x, z) => {
    const found = [];
    for (const n of cells.get(id(x, z)) ?? []) {
      const [v, area] = corners[n];
      const b = ((x - v[0]) * (v[8] - v[2]) - (v[6] - v[0]) * (z - v[2])) / area, c = ((v[3] - v[0]) * (z - v[2]) - (x - v[0]) * (v[5] - v[2])) / area;
      if (b > -1e-4 && c > -1e-4 && b + c < 1.0001) found.push(v[1] * (1 - b - c) + v[4] * b + v[7] * c);
    }
    return found;
  };
  const places = new Map();
  for (const edge of edges.values()) {
    if (!edge) continue;
    const [v] = corners[edge[0]], [, a, b, c] = edge, dx = v[b] - v[a], dz = v[b + 2] - v[a + 2], l = Math.hypot(dx, dz);
    if (l < 0.02) continue;
    const side = Math.sign((v[c] - v[a]) * dz - (v[c + 2] - v[a + 2]) * dx) || 1;
    for (const f of [0.2, 0.5, 0.8]) {
      const x = v[a] + dx * f, y = v[a + 1] + (v[b + 1] - v[a + 1]) * f, z = v[a + 2] + dz * f;
      if (x < box[0] + 2 || x > box[2] - 2 || z < box[1] + 2 || z > box[3] - 2 || heights(x, z).some((h) => h > y + 0.005)) continue;
      const beside = heights(x - (dz / l) * side * OUT, z + (dx / l) * side * OUT), gap = beside.length ? Math.min(...beside.map((h) => Math.abs(h - y))) : 9;
      const key = `${Math.round(x / 4)},${Math.round(z / 4)}`;
      // The slope itself over those 4 mm.
      if (gap > LIMIT + OUT && gap > (places.get(key)?.[0] ?? 0)) places.set(key, [gap, x, y, z, heights(x + (dz / l) * side * OUT, z - (dx / l) * side * OUT).length]);
    }
  }
  return JSON.stringify([...places.values()].sort((a, b) => b[0] - a[0]));
})()
