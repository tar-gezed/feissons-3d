// Run in the page (?debug): steps, slabs and blocks close to the ground whose underside shows daylight.
// Returns [name, open m2, x, y, z, height above the ground] by place. See also hanging_walls.js.
(() => {
  const CELL = 1, cells = new Map(), faces = [], walls = [];
  const ground = alpine.ground;
  const structural = /plaster|aged|limed|masonry|block|dressed|stone|gravel|paver/i;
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
      if (face.area > 0.06 && face.n[1] < -0.9 && structural.test(name)) walls.push(face);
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
  for (const { f, n, name, area } of walls) for (const w of [[0.8, 0.1, 0.1], [0.1, 0.8, 0.1], [0.1, 0.1, 0.8], [0.34, 0.33, 0.33]]) {
    const p = [0, 1, 2].map((k) => f[0][k] * w[0] + f[1][k] * w[1] + f[2][k] * w[2]), gap = p[1] - ground(p[0], p[2]);
    if (gap < 0.05 || gap > 0.7) continue;
    if (touches([p[0], p[1] - 0.05, p[2]], 0.045)) continue;
    const key = [Math.round(p[0] / 3) * 3, Math.round(p[2] / 3) * 3, name.replace(/surface detail |alpine-/g, "").slice(0, 20)].join();
    const e = (places[key] ??= [0, 0, 0, 0, 0]);
    [1, ...p, gap].forEach((q, j) => (e[j] += (q * area) / 4));
  }
  return JSON.stringify(Object.entries(places).filter(([, e]) => e[0] > 0.1).map(([k, [m, ...e]]) => [k, +m.toFixed(2), ...e.map((q) => +(q / m).toFixed(2))]).sort((a, b) => b[1] - a[1]));
})()
