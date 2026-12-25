// Run in the page (?debug): pieces of the façades that come out through the covering of a roof, by a few centimetres to
// 0.7 m (wall tops, frames, shutters, rafters…). Taller things (chimneys, dormers, higher walls) are meant to, and so is
// what hangs right under a higher roof: its soffit, its boards, the top of the wall that carries it.
// Returns, by place, the number of edges that cross, how far they come out and where.
(() => {
  const MIN = 0.025, MAX = 0.7, CELL = 1, cells = new Map(), edges = [];
  const covering = /zinc|slate|tiles|sheet|shingles/i, v = new alpine.THREE.Vector3();
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    const p = g.attributes.position, ix = g.index, name = (o.material.name || o.material.customProgramCacheKey?.() || "").replace("surface detail ", "").slice(0, 24);
    const from = Math.max(0, g.drawRange.start), to = Math.min(ix.count, from + g.drawRange.count);
    const at = (i) => v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld).toArray();
    for (let i = from; i + 2 < to; i += 3) {
      const f = [at(i), at(i + 1), at(i + 2)];
      if (Math.abs(f[0][0]) > 420 || Math.abs(f[0][2]) > 420) continue;
      const u = f[1].map((q, k) => q - f[0][k]), w = f[2].map((q, k) => q - f[0][k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
      if (l < 1e-5) continue;
      if (covering.test(name)) {
        // Sheets and tiles only: gutters, ridge pieces and snow stops are made of the same materials.
        if (Math.abs(n[1]) / l < 0.35 || Math.abs(n[1]) / l > 0.995 || l / 2 < 0.4) continue;
        const face = { a: f[0], u, w, n: n.map((q) => (q / l) * Math.sign(n[1])) };
        const lo = [0, 2].map((k) => Math.floor(Math.min(f[0][k], f[1][k], f[2][k]) / CELL)), hi = [0, 2].map((k) => Math.floor(Math.max(f[0][k], f[1][k], f[2][k]) / CELL));
        for (let x = lo[0]; x <= hi[0]; x++) for (let z = lo[1]; z <= hi[1]; z++) {
          const k = `${x},${z}`, cell = cells.get(k);
          if (cell) cell.push(face);
          else cells.set(k, [face]);
        }
      } else for (let k = 0; k < 3; k++) edges.push([f[k], f[(k + 1) % 3], name]);
    }
  });
  const underRoof = (p) => (cells.get(`${Math.floor(p[0] / CELL)},${Math.floor(p[2] / CELL)}`) ?? []).some(({ a, u, w, n }) => {
    const h = a[1] - (n[0] * (p[0] - a[0]) + n[2] * (p[2] - a[2])) / n[1] - p[1], x = p[0] - a[0], z = p[2] - a[2], d = u[0] * w[2] - u[2] * w[0];
    const s = (x * w[2] - z * w[0]) / d, t = (u[0] * z - u[2] * x) / d;
    return h > -0.01 && h < 0.35 && s > -0.01 && t > -0.01 && s + t < 1.01;
  });
  const places = {};
  for (const [a, b, name] of edges) {
    const flat = Math.max(Math.abs(a[0] - b[0]), Math.abs(a[2] - b[2])), seen = new Set();
    for (let s = 0, steps = Math.ceil(flat / 0.5) + 1; s <= steps; s++) {
      const t = s / steps, cell = cells.get(`${Math.floor((a[0] + (b[0] - a[0]) * t) / CELL)},${Math.floor((a[2] + (b[2] - a[2]) * t) / CELL)}`);
      for (const face of cell ?? []) {
        if (seen.has(face)) continue;
        seen.add(face);
        const side = (p) => face.n.reduce((m, q, k) => m + q * (p[k] - face.a[k]), 0), da = side(a), db = side(b);
        if (da * db >= 0 || Math.min(da, db) > -0.02) continue;
        const out = Math.max(da, db);
        if (out < MIN || out > MAX) continue;
        const r = da / (da - db), q = a.map((c, k) => c + (b[k] - c) * r - face.a[k]);
        const dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2], uu = dot(face.u, face.u), ww = dot(face.w, face.w), uw = dot(face.u, face.w), qu = dot(q, face.u), qw = dot(q, face.w), det = uu * ww - uw * uw;
        const s1 = (ww * qu - uw * qw) / det, s2 = (uu * qw - uw * qu) / det;
        if (s1 < 0.002 || s2 < 0.002 || s1 + s2 > 0.998) continue;
        const top = da > db ? a : b;
        if (underRoof(top)) continue;
        const key = `${name},${Math.round(top[0] / 3)},${Math.round(top[2] / 3)}`;
        const e = (places[key] ??= [0, 0, 0, 0, 0]);
        e[0]++;
        if (out > e[1]) places[key] = [e[0], out, ...top];
      }
    }
  }
  return JSON.stringify(Object.entries(places).map(([k, e]) => [k.split(",")[0], ...e.map((q) => +q.toFixed(2))]).sort((a, b) => b[1] - a[1]));
})()
