// Run in the page (?debug): signs, plates and notices crossed by a piece that stands out of their face (post not square with its board, frame, wall).
(() => {
  const T = alpine.THREE, v = new T.Vector3(), signs = alpine.scene.getObjectByName("signs"), samples = [], found = new Map(), REACH = 0.1;
  const p = signs.geometry.attributes.position, ix = signs.geometry.index, uv = signs.geometry.attributes.uv, at = (i) => v.fromBufferAttribute(p, i).applyMatrix4(signs.matrixWorld).clone();
  const total = ix ? ix.count : p.count, corner = (i) => (ix ? ix.getX(i) : i);
  for (let i = 0; i + 2 < total; i += 3) {
    const k = [0, 1, 2].map((j) => corner(i + j)), f = k.map(at), n = f[1].clone().sub(f[0]).cross(f[2].clone().sub(f[0]));
    const longest = Math.max(f[0].distanceTo(f[1]), f[1].distanceTo(f[2]), f[2].distanceTo(f[0]));
    // Not the edges of the boards.
    if (n.length() / longest < 0.045 || Math.abs(n.y) > 0.5 * n.length()) continue;
    n.normalize();
    const steps = Math.min(24, Math.max(6, Math.ceil(longest / 0.04)));
    for (let a = 0.5; a < steps; a++) for (let b = 0.5; a + b < steps; b++) {
      const [s, t] = [a / steps, b / steps];
      samples.push({ o: f[0].clone().multiplyScalar(1 - s - t).addScaledVector(f[1], s).addScaledVector(f[2], t), n, uv: [uv.getX(k[0]), uv.getY(k[0])] });
    }
  }
  const cells = new Map(), key = (x, z) => (Math.floor(x) + 1024) * 2048 + Math.floor(z) + 1024;
  for (const s of samples) { const c = key(s.o.x, s.o.z); cells.set(c, [...(cells.get(c) ?? []), s]); }
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || o === signs || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    const q = g.attributes.position, jx = g.index, end = Math.min(jx.count, g.drawRange.start + g.drawRange.count), name = (o.material.name || o.material.customProgramCacheKey?.() || "?").replace("surface detail ", "").slice(0, 12);
    for (let i = Math.max(0, g.drawRange.start); i + 2 < end; i += 3) {
      const [a, b, c] = [0, 1, 2].map((j) => v.fromBufferAttribute(q, jx.getX(i + j)).applyMatrix4(o.matrixWorld).toArray());
      const x0 = Math.min(a[0], b[0], c[0]) - REACH, x1 = Math.max(a[0], b[0], c[0]) + REACH, z0 = Math.min(a[2], b[2], c[2]) - REACH, z1 = Math.max(a[2], b[2], c[2]) + REACH;
      if (x1 - x0 > 60 || z1 - z0 > 60) continue;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      for (let x = Math.floor(x0); x <= x1; x++) for (let z = Math.floor(z0); z <= z1; z++) for (const sample of cells.get(key(x, z)) ?? []) {
        const { o: e, n: d } = sample, px = d.y * w[2] - d.z * w[1], py = d.z * w[0] - d.x * w[2], pz = d.x * w[1] - d.y * w[0], det = u[0] * px + u[1] * py + u[2] * pz;
        if (Math.abs(det) < 1e-12) continue;
        const sx = e.x - a[0], sy = e.y - a[1], sz = e.z - a[2], s = (sx * px + sy * py + sz * pz) / det;
        if (s < 0 || s > 1) continue;
        const qx = sy * u[2] - sz * u[1], qy = sz * u[0] - sx * u[2], qz = sx * u[1] - sy * u[0], t = (d.x * qx + d.y * qy + d.z * qz) / det;
        if (t < 0 || s + t > 1) continue;
        const far = (w[0] * qx + w[1] * qy + w[2] * qz) / det;
        if (far < 0.0005 || far > REACH) continue;
        const place = [e.x, e.y, e.z].map((m) => m.toFixed(0)).join(",") + name, seen = found.get(place);
        if (seen) { seen[1]++; seen[2] = Math.max(seen[2], +far.toFixed(3)); }
        else found.set(place, [name, 1, +far.toFixed(3), ...[e.x, e.y, e.z, d.x, d.z].map((m) => +m.toFixed(2)), ...sample.uv.map((m) => +m.toFixed(3))]);
      }
    }
  });
  return JSON.stringify([...found.values()].filter((f) => f[1] > 1).sort((a, b) => b[1] - a[1]));
})()
