// Run in the page (?debug): walls whose lower edge ends in the air, with neither ground nor any other piece under it.
// Returns the length of hanging edges by place. See also hidden_surfaces.js.
(() => {
  const CELL = 1, cells = new Map(), faces = [], walls = [];
  const ground = alpine.ground;
  const structural = /plaster|aged|limed|masonry|block|boards|stone/i;
  const v = new alpine.THREE.Vector3();
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    const p = g.attributes.position, ix = g.index, name = o.material.name || o.material.customProgramCacheKey?.() || "";
    const from = Math.max(0, g.drawRange.start), to = Math.min(ix.count, from + g.drawRange.count);
    const at = (i) => v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld).toArray();
    for (let i = from; i + 2 < to; i += 3) {
      const f = [at(i), at(i + 1), at(i + 2)];
      if (Math.abs(f[0][0]) > 420 || Math.abs(f[0][2]) > 420) continue;
      const u = f[1].map((q, k) => q - f[0][k]), w = f[2].map((q, k) => q - f[0][k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
      if (l < 1e-5) continue;
      const face = { f, u, w, n: n.map((q) => q / l), area: l / 2, name };
      const id = faces.push(face) - 1;
      const lo = [0, 1, 2].map((k) => Math.floor((Math.min(f[0][k], f[1][k], f[2][k]) - 0.06) / CELL));
      const hi = [0, 1, 2].map((k) => Math.floor((Math.max(f[0][k], f[1][k], f[2][k]) + 0.06) / CELL));
      for (let x = lo[0]; x <= hi[0]; x++) for (let y = lo[1]; y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) {
        const k = `${x},${y},${z}`, cell = cells.get(k);
        if (cell) cell.push(id);
        else cells.set(k, [id]);
      }
      if (face.area > 0.25 && Math.abs(face.n[1]) < 0.1 && structural.test(name)) walls.push(face);
    }
  });
  const tri = new alpine.THREE.Triangle(), near = new alpine.THREE.Vector3(), point = new alpine.THREE.Vector3();
  const touches = (p, reach) => {
    point.set(...p);
    for (const id of cells.get(p.map((q) => Math.floor(q / CELL)).join()) ?? []) {
      const { f } = faces[id];
      tri.a.fromArray(f[0]); tri.b.fromArray(f[1]); tri.c.fromArray(f[2]);
      if (tri.closestPointToPoint(point, near).distanceTo(point) < reach) return true;
    }
    return false;
  };
  const places = {};
  for (const { f, n, name } of walls) for (let k = 0; k < 3; k++) {
    const a = f[k], b = f[(k + 1) % 3], c = f[(k + 2) % 3];
    const flat = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (flat < 0.3 || Math.abs(b[1] - a[1]) > flat) continue;
    // Slabs, sills and copings are not walls.
    if (Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]) < 0.6) continue;
    // Lower edge of the face: the third corner is above it.
    const t = ((c[0] - a[0]) * (b[0] - a[0]) + (c[2] - a[2]) * (b[2] - a[2])) / (flat * flat);
    if (c[1] < a[1] + (b[1] - a[1]) * t + 0.05) continue;
    const steps = Math.ceil(flat / 0.4);
    for (let i = 0; i < steps; i++) {
      const s = (i + 0.5) / steps, p = a.map((q, j) => q + (b[j] - q) * s);
      const gap = p[1] - ground(p[0], p[2]);
      if (gap < 0.1 || gap > 1.6) continue;
      if ([0, 0.1, -0.1, 0.2, -0.2].some((d) => touches([p[0] + n[0] * d, p[1] - 0.09, p[2] + n[2] * d], 0.075))) continue;
      const key = [Math.round(p[0] / 4) * 4, Math.round(p[2] / 4) * 4, name.replace(/surface detail |alpine-/g, "").slice(0, 20)].join();
      const e = (places[key] ??= [0, 0, 0, 0, 0, 0, 0]), share = flat / steps;
      [1, ...p, n[0], n[2], p[1] - ground(p[0], p[2])].forEach((q, j) => (e[j] += q * share));
    }
  }
  return JSON.stringify(Object.entries(places).map(([k, e]) => [k, ...e.map((q, j) => +(j ? q / e[0] : q).toFixed(2))]).sort((a, b) => b[1] - a[1]));
})()
