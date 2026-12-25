// Run in the page (?debug): chimneys, vents and other small pieces above a roof that do not reach its covering.
// A piece fixed to a wall that goes on above it (bracket, balcony or sill over a porch) is left out. Returns, by piece, how far the highest of its lower corners is above the roof and where.
(() => {
  const cells = new Map(), boxes = [], walls = [], v = new alpine.THREE.Vector3();
  const covering = /zinc|slate|tiles|sheet|shingles/i, solid = /plaster|aged|limed|masonry|block|dressed|stone|painted/i;
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    const p = g.attributes.position, ix = g.index, name = (o.material.name || o.material.customProgramCacheKey?.() || "").replace("surface detail ", "").slice(0, 20);
    if (!covering.test(name) && !solid.test(name)) return;
    const from = Math.max(0, g.drawRange.start), to = Math.min(ix.count, from + g.drawRange.count);
    const parent = new Map(), points = new Map(), upright = [], large = new Set();
    const root = (k) => {
      while (parent.get(k) !== k) k = parent.get(k);
      return k;
    };
    for (let i = from; i + 2 < to; i += 3) {
      const f = [0, 1, 2].map((k) => v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld).toArray());
      if (Math.abs(f[0][0]) > 420 || Math.abs(f[0][2]) > 420) continue;
      if (covering.test(name)) {
        const u = f[1].map((q, k) => q - f[0][k]), w = f[2].map((q, k) => q - f[0][k]);
        const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
        if (l < 0.8 || Math.abs(n[1]) / l < 0.35) continue;
        for (let x = Math.floor(Math.min(f[0][0], f[1][0], f[2][0])); x <= Math.max(f[0][0], f[1][0], f[2][0]); x++) for (let z = Math.floor(Math.min(f[0][2], f[1][2], f[2][2])); z <= Math.max(f[0][2], f[1][2], f[2][2]); z++) {
          const k = `${x},${z}`, cell = cells.get(k);
          if (cell) cell.push(f);
          else cells.set(k, [f]);
        }
        continue;
      }
      const keys = f.map((q) => q.map((c) => Math.round(c * 200)).join());
      keys.forEach((k, j) => {
        if (!parent.has(k)) parent.set(k, k);
        points.set(k, f[j]);
      });
      parent.set(root(keys[1]), root(keys[0]));
      parent.set(root(keys[2]), root(keys[0]));
      const u = f[1].map((q, k) => q - f[0][k]), w = f[2].map((q, k) => q - f[0][k]);
      const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n);
      if (l > 0.3 && Math.abs(n[1]) < 0.1 * l) upright.push({ f, key: keys[0], n: n.map((c) => c / l), d: (n[0] * f[0][0] + n[1] * f[0][1] + n[2] * f[0][2]) / l });
    }
    const groups = new Map();
    for (const [k, q] of points) {
      const r = root(k), e = groups.get(r);
      if (e) e.push(q);
      else groups.set(r, [q]);
    }
    for (const q of groups.values()) {
      const lo = [0, 1, 2].map((k) => Math.min(...q.slice(0, 200).map((c) => c[k]))), hi = [0, 1, 2].map((k) => Math.max(...q.slice(0, 200).map((c) => c[k])));
      if (q.length < 200 && Math.max(hi[0] - lo[0], hi[2] - lo[2]) < 1.7 && hi[1] - lo[1] < 4) boxes.push({ name, lo, hi, q });
      else for (const c of q) large.add(c);
    }
    for (const { f, key, n, d } of upright) {
      if (large.has(points.get(key))) walls.push({ n, d, lo: [0, 1, 2].map((k) => Math.min(f[0][k], f[1][k], f[2][k])), hi: [0, 1, 2].map((k) => Math.max(f[0][k], f[1][k], f[2][k])) });
    }
  });
  const held = (b) => walls.some(({ lo, hi, n, d }) => [0, 1, 2].every((k) => lo[k] < b.hi[k] + 0.03 && hi[k] > b.lo[k] - 0.03) && hi[1] > b.hi[1] + 0.3 && b.q.some((c) => Math.abs(c[0] * n[0] + c[1] * n[1] + c[2] * n[2] - d) < 0.08));
  const under = (x, y, z) => {
    let best = null;
    for (const [a, b, c] of cells.get(`${Math.floor(x)},${Math.floor(z)}`) ?? []) {
      const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      const l = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den, m = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
      if (l < 0 || m < 0 || l + m > 1) continue;
      const gap = y - (l * a[1] + m * b[1] + (1 - l - m) * c[1]);
      if (gap > -1.5 && gap < 2 && (best === null || Math.abs(gap) < Math.abs(best))) best = gap;
    }
    return best;
  };
  const found = [];
  for (const b of boxes) {
    if (b.hi[1] - b.lo[1] < 0.02) continue; // paving of a terrace or a balcony over a lower roof
    if (/dressed|stone/i.test(b.name) && b.hi[1] - b.lo[1] < 0.12) continue; // sill of a window in an upper wall
    const feet = b.q.filter((c) => c[1] < b.lo[1] + 0.05), gaps = feet.map((c) => under(...c));
    const on = gaps.filter((g) => g !== null);
    if (!on.length || (Math.max(...on) < 0.02 && on.length === gaps.length)) continue;
    if (Math.min(...on) < -0.6) continue; // stands on something lower
    if (boxes.some((o) => o !== b && o.lo[1] < b.lo[1] - 0.02 && o.hi[1] > b.lo[1] - 0.06 && o.lo[0] < b.hi[0] && o.hi[0] > b.lo[0] && o.lo[2] < b.hi[2] && o.hi[2] > b.lo[2])) continue;
    if (held(b)) continue;
    found.push([b.name, on.length < gaps.length ? 1 : 0, +Math.max(...on).toFixed(2), ...[0, 1, 2].map((k) => +((b.lo[k] + b.hi[k]) / 2).toFixed(2))]);
  }
  return JSON.stringify(found.sort((a, b) => b[2] - a[2]));
})()
