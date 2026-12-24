// Run in the page (?debug): pieces of buildings that go far under the ground, seen from below the map and drawn for
// nothing. Returns, by place and material, the deepest point under the ground and the area buried deeper than LIMIT.
(() => {
  const LIMIT = 1.5, ground = alpine.ground, places = {}, v = new alpine.THREE.Vector3();
  let buried = 0;
  // Most pieces stand well above the ground around them: one reading per square metre, and a margin, settles those.
  const level = new Map(), near = (x, z) => {
    const i = Math.round(x), j = Math.round(z), key = (i + 1024) * 2048 + j + 1024;
    if (!level.has(key)) level.set(key, Math.max(...[-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => ground(i + a * 0.5, j + b * 0.5)))) + 1);
    return level.get(key);
  };
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    const p = g.attributes.position, ix = g.index, name = (o.material.name || o.material.customProgramCacheKey?.() || "").replace(/surface detail |alpine-/g, "").slice(0, 20);
    const from = Math.max(0, g.drawRange.start), to = Math.min(ix.count, from + g.drawRange.count);
    const at = (i) => v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld).toArray();
    for (let i = from; i + 2 < to; i += 3) {
      const f = [at(i), at(i + 1), at(i + 2)];
      if (f.some((q) => Math.abs(q[0]) > 420 || Math.abs(q[2]) > 420)) continue;
      if (f.every((q) => near(q[0], q[2]) - q[1] < LIMIT)) continue;
      const depth = f.map((q) => ground(q[0], q[2]) - q[1]), deep = Math.max(...depth);
      if (deep < LIMIT) continue;
      const u = f[1].map((q, k) => q - f[0][k]), w = f[2].map((q, k) => q - f[0][k]);
      const area = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
      let under = 0;
      for (let a = 0; a < 6; a++) for (let b = 0; a + b < 6; b++) {
        const s = (a + 1 / 3) / 6, t = (b + 1 / 3) / 6, q = f[0].map((x, k) => x + u[k] * s + w[k] * t);
        if (ground(q[0], q[2]) - q[1] > LIMIT) under++;
      }
      const share = (area * under) / 21, q = f[depth.indexOf(deep)];
      buried += share;
      const e = (places[[Math.round(q[0] / 6) * 6, Math.round(q[2] / 6) * 6, name].join()] ??= { deep: 0, area: 0, n: 0 });
      e.area += share;
      e.n++;
      if (deep > e.deep) Object.assign(e, { deep, at: q.map((x) => +x.toFixed(2)) });
    }
  });
  const list = Object.entries(places).map(([k, e]) => ({ place: k, deep: +e.deep.toFixed(2), area: +e.area.toFixed(1), triangles: e.n, at: e.at })).sort((a, b) => b.deep - a.deep);
  return { buried: +buried.toFixed(1), deepest: list[0]?.deep ?? 0, list };
})()
