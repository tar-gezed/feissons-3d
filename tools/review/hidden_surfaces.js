// Run in the page (?debug): surfaces of the village covered by another one a few centimetres in front of them.
// Stacked pieces cost triangles and overdraw, and flicker when they are too close. Returns the covered area by pair
// of materials and by place. See hidden_surfaces.py.
(reach => {
  const CELL = 1, cells = new Map(), faces = [];
  const names = new Map();
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    if (!names.has(o.material)) names.set(o.material, o.material.name || o.material.customProgramCacheKey?.().slice(0, 40) || `m${names.size}`);
    const p = g.attributes.position, ix = g.index, m = o.matrixWorld;
    const from = Math.max(0, g.drawRange.start), to = Math.min(ix.count, from + g.drawRange.count);
    const v = new alpine.THREE.Vector3(), at = (i) => v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(m).toArray();
    for (let i = from; i + 2 < to; i += 3) {
      const a = at(i), b = at(i + 1), c = at(i + 2);
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
      if (l < 0.06) continue;
      faces.push({ a, u, w, n: n.map((q) => q / l), area: l / 2, name: names.get(o.material) });
    }
  });
  const key = (x, y, z) => ((x + 2048) * 1024 + (y + 512)) * 4096 + z + 2048;
  faces.forEach((f, id) => {
    const lo = [0, 1, 2].map((k) => Math.floor(Math.min(f.a[k], f.a[k] + f.u[k], f.a[k] + f.w[k]) / CELL));
    const hi = [0, 1, 2].map((k) => Math.floor(Math.max(f.a[k], f.a[k] + f.u[k], f.a[k] + f.w[k]) / CELL));
    for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
      if (Math.abs(f.n[0] * (x + 0.5 - f.a[0]) + f.n[1] * (y + 0.5 - f.a[1]) + f.n[2] * (z + 0.5 - f.a[2])) > 0.9 * CELL) continue;
      const k = key(x, y, z), cell = cells.get(k);
      if (cell) cell.push(id);
      else cells.set(k, [id]);
    }
  });
  // Distance to face `f` along `n`, when it looks the same way (side 1) or the opposite way (side -1).
  const hit = (p, n, f, side = 1) => {
    if (side * (n[0] * f.n[0] + n[1] * f.n[1] + n[2] * f.n[2]) < 0.94) return null;
    const d = f.n[0] * n[0] + f.n[1] * n[1] + f.n[2] * n[2];
    const t = ((f.a[0] - p[0]) * f.n[0] + (f.a[1] - p[1]) * f.n[1] + (f.a[2] - p[2]) * f.n[2]) / d;
    if (t < 0.0015 || t > reach) return null;
    const { u, w } = f, x = p[0] + n[0] * t - f.a[0], y = p[1] + n[1] * t - f.a[1], z = p[2] + n[2] * t - f.a[2];
    const uu = u[0] * u[0] + u[1] * u[1] + u[2] * u[2], ww = w[0] * w[0] + w[1] * w[1] + w[2] * w[2], uw = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
    const qu = x * u[0] + y * u[1] + z * u[2], qw = x * w[0] + y * w[1] + z * w[2], det = uu * ww - uw * uw;
    const s1 = (ww * qu - uw * qw) / det, s2 = (uu * qw - uw * qu) / det;
    return s1 >= 0 && s2 >= 0 && s1 + s2 <= 1 ? t : null;
  };
  const pairs = {}, places = {};
  let total = 0, covered = 0;
  faces.forEach((f, id) => {
    total += f.area;
    const n = Math.min(12, Math.max(1, Math.round(Math.sqrt(f.area) / 0.35))), share = f.area / (n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2 * i + 1; j++) {
      const up = j % 2, r = (j >> 1), s = (i - r - up + (up ? 2 / 3 : 1 / 3) + (up ? 0 : 0)) / n, t = (r + (up ? 2 / 3 : 1 / 3)) / n;
      if (s < 0 || s + t > 1) continue;
      const p = f.a.map((v, k) => v + f.u[k] * s + f.w[k] * t);
      let best = null;
      for (const other of cells.get(key(...p.map((v) => Math.floor(v / CELL)))) ?? []) {
        if (other === id) continue;
        const d = hit(p, f.n, faces[other]);
        if (d != null && (!best || d < best[0])) best = [d, faces[other].name];
      }
      if (!best) continue;
      // Beyond 9 cm a solid piece (step, pillar, thick wall) shows its own back in between: only bare plates count.
      if (best[0] > 0.09 && [p, p.map((v, k) => v + f.n[k] * best[0])].some((q) => (cells.get(key(...q.map((v) => Math.floor(v / CELL)))) ?? []).some((other) => {
        const d = hit(p, f.n, faces[other], -1);
        return d != null && d < best[0] - 0.004;
      }))) continue;
      covered += share;
      const slope = f.n[1] > 0.35 ? "top" : f.n[1] < -0.35 ? "under" : "wall";
      const pair = `${slope} ${f.name} < ${best[1]}`;
      pairs[pair] = (pairs[pair] ?? 0) + share;
      const place = `${Math.round(p[0] / 4) * 4},${Math.round(p[2] / 4) * 4}`;
      const e = (places[`${pair} @ ${place},${Math.round(Math.atan2(f.n[0], f.n[2]) * 4 / Math.PI)}`] ??= [0, 0, 0, 0, 0, 0, 0]);
      e[0] += share; e[1] += best[0] * share; e[2] += p[1] * share;
      e[3] += p[0] * share; e[4] += p[2] * share; e[5] += f.n[0] * share; e[6] += f.n[2] * share;
    }
  });
  const sort = (o, f) => Object.entries(o).sort((a, b) => f(b[1]) - f(a[1]));
  return JSON.stringify({
    faces: faces.length, total: Math.round(total), covered: Math.round(covered),
    pairs: sort(pairs, (v) => v).slice(0, 40).map(([k, v]) => [k, Math.round(v)]),
    places: sort(places, (v) => v[0]).slice(0, 4000).filter(([, v]) => v[0] > 0.5).map(([k, v]) => [k, +v[0].toFixed(1), +(v[1] / v[0]).toFixed(3), +(v[2] / v[0]).toFixed(1), ...v.slice(3).map((q) => +(q / v[0]).toFixed(2))]),
  });
})(REACH)
