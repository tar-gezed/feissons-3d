// Run in the page (?debug): window panes hidden behind a wall drawn in front of them (only the frame shows).
(() => {
  const T = alpine.THREE, glass = [], cells = new Map(), v = new T.Vector3(), inWall = /plaster|aged|limed|masonry|block|boards|stone|timber/i;
  // Triangles of the walls by square metre, seen from above.
  const addWall = (o) => {
    const p = o.geometry.attributes.position, ix = o.geometry.index, code = (o.material.customProgramCacheKey?.() ?? "").replace("surface detail ", "").slice(0, 12);
    for (let i = Math.max(0, o.geometry.drawRange.start); i + 2 < Math.min(ix.count, o.geometry.drawRange.start + o.geometry.drawRange.count); i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld).toArray());
      if (Math.abs(a[0]) > 440 || Math.abs(a[2]) > 440) continue;
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], face = { a, u, w, code, side: o.material.side };
      for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++) for (let z = Math.floor(Math.min(a[2], b[2], c[2])); z <= Math.max(a[2], b[2], c[2]); z++) {
        const key = (x + 1024) * 2048 + z + 1024, cell = cells.get(key);
        if (cell) cell.push(face);
        else cells.set(key, [face]);
      }
    }
  };
  /** Faces met by a ray over `far` metres, the nearest first; the back of a one-sided face lets it through. */
  const meet = (o, d, far) => {
    const met = new Set(), hits = [];
    const visit = (x, z) => {
      for (const f of cells.get((x + 1024) * 2048 + z + 1024) ?? []) {
        if (met.has(f)) continue;
        met.add(f);
        const { a, u, w } = f, px = d.y * w[2] - d.z * w[1], py = d.z * w[0] - d.x * w[2], pz = d.x * w[1] - d.y * w[0], det = u[0] * px + u[1] * py + u[2] * pz;
        if (Math.abs(det) < 1e-12 || (f.side === T.FrontSide && det < 0) || (f.side === T.BackSide && det > 0)) continue;
        const sx = o.x - a[0], sy = o.y - a[1], sz = o.z - a[2], s = (sx * px + sy * py + sz * pz) / det;
        if (s < 0 || s > 1) continue;
        const qx = sy * u[2] - sz * u[1], qy = sz * u[0] - sx * u[2], qz = sx * u[1] - sy * u[0], t = (d.x * qx + d.y * qy + d.z * qz) / det;
        if (t < 0 || s + t > 1) continue;
        const distance = (w[0] * qx + w[1] * qy + w[2] * qz) / det;
        if (distance >= 0 && distance <= far) hits.push({ distance, f });
      }
    };
    for (let s = 0, done = ""; s <= far + 0.05; s += 0.05) {
      const x = Math.floor(o.x + d.x * Math.min(s, far)), z = Math.floor(o.z + d.z * Math.min(s, far));
      if (`${x},${z}` !== done) visit(x, z);
      done = `${x},${z}`;
    }
    return hits.sort((a, b) => a.distance - b.distance);
  };
  const facing = ({ u, w }, n) => new T.Vector3(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]).normalize().dot(n);
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    const name = o.material.name || o.material.customProgramCacheKey?.() || "";
    if (inWall.test(name)) addWall(o);
    if (!/glass/i.test(name)) return;
    const p = g.attributes.position, ix = g.index;
    for (let i = Math.max(0, g.drawRange.start); i + 2 < Math.min(ix.count, g.drawRange.start + g.drawRange.count); i += 3) {
      const f = [0, 1, 2].map((k) => v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld).clone());
      const n = f[1].clone().sub(f[0]).cross(f[2].clone().sub(f[0])), area = n.length() / 2;
      n.normalize();
      if (area < 0.05 || Math.abs(n.y) > 0.2 || Math.abs(f[0].x) > 420 || Math.abs(f[0].z) > 420) continue;
      // Off the centre of the pane: the glazing bars pass there.
      glass.push([f[0].clone().multiplyScalar(0.6).addScaledVector(f[1], 0.25).addScaledVector(f[2], 0.15), n, area]);
    }
  });
  const found = [];
  for (const [p, n] of glass) {
    // From outside: a wall that looks the same way, less than 25 cm in front of the pane.
    const hit = meet(p.clone().addScaledVector(n, 0.25), n.clone().negate(), 0.25).find((h) => h.distance < 0.249 && facing(h.f, n) > 0.9);
    if (!hit) continue;
    // The other face of the pane looks into the house: more walls stand on that side.
    const count = (side) => meet(p.clone().addScaledVector(n, side * 0.3), n.clone().multiplyScalar(side), 9).length;
    if (count(1) > count(-1)) continue;
    found.push([hit.f.code, 1, +(0.25 - hit.distance).toFixed(3), ...p.toArray().map((q) => +q.toFixed(2)), +n.x.toFixed(2), +n.z.toFixed(2)]);
  }
  return JSON.stringify(found);
})()
