// Run in the page (?debug): upright cuts of a wall where its baked shade jumps from one piece to the next: a pale or
// dark column under a window, a diagonal across a panel. Same material and same tint on both sides, other brightness; slivers under 5 cm do not count.
// Returns [material, length of the edge, jump, x, y, z], the longest first.
(() => {
  const walls = /^(plaster|aged|limed|masonry|block|boards|stone|cleanPlaster)/, faces = [], cells = new Map(), v = new alpine.THREE.Vector3();
  const ground = alpine.ground;
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !o.castShadow) return;
    const name = (o.material.name || o.material.customProgramCacheKey?.() || "").replace("surface detail ", "").split(" ")[0];
    if (!walls.test(name)) return;
    const p = g.attributes.position, c = g.attributes.color, ix = g.index;
    const from = Math.max(0, g.drawRange.start), to = Math.min(ix.count, from + g.drawRange.count);
    for (let i = from; i + 2 < to; i += 3) {
      const q = [0, 1, 2].map((k) => v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld).toArray());
      if (Math.abs(q[0][0]) > 420 || Math.abs(q[0][2]) > 420) continue;
      const a = q[1].map((s, k) => s - q[0][k]), b = q[2].map((s, k) => s - q[0][k]);
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n);
      if (l < 0.02 || Math.abs(n[1]) / l > 0.1) continue;
      const nx = n[0] / l, nz = n[2] / l, h = Math.hypot(nx, nz), along = [nz / h, -nx / h];
      const face = {
        name, nx, nz, d: q[0][0] * nx + q[0][2] * nz, along, q,
        flat: q.map((s) => [s[0] * along[0] + s[2] * along[1], s[1]]),
        shade: [0, 1, 2].map((k) => {
          const at = ix.getX(i + k), sky = c.itemSize === 4 ? c.getW(at) : 1;
          return [c.getX(at) * sky, c.getY(at) * sky, c.getZ(at) * sky];
        }),
      };
      // The near-black lining behind the boards of a wall is never seen.
      if (Math.max(...[0, 1, 2].map((k) => c.getX(ix.getX(i + k)))) < 0.09) continue;
      face.width = l / Math.max(...[0, 1, 2].map((k) => Math.hypot(...[0, 1, 2].map((m) => q[k][m] - q[(k + 1) % 3][m]))));
      faces.push(face);
      const xs = q.map((s) => s[0]), zs = q.map((s) => s[2]);
      for (let x = Math.floor(Math.min(...xs) - 0.05); x <= Math.max(...xs) + 0.05; x++) for (let z = Math.floor(Math.min(...zs) - 0.05); z <= Math.max(...zs) + 0.05; z++) {
        const key = `${x},${z}`, cell = cells.get(key);
        if (cell) cell.push(face);
        else cells.set(key, [face]);
      }
    }
  });
  const sample = ({ flat: [a, b, c], shade }, x, y, slack) => {
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const i = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det, j = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det, k = 1 - i - j;
    return Math.min(i, j, k) < -slack ? null : [0, 1, 2].map((m) => shade[0][m] * i + shade[1][m] * j + shade[2][m] * k);
  };
  const seams = [];
  for (const face of faces) {
    for (let e = 0; e < 3; e++) {
      const a = face.flat[e], b = face.flat[(e + 1) % 3], c = face.flat[(e + 2) % 3], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
      if (l < 0.6 || Math.abs(dy) < 0.5 * l || face.width < 0.05) continue;
      let px = -dy / l, py = dx / l;
      if ((c[0] - a[0]) * px + (c[1] - a[1]) * py > 0) [px, py] = [-px, -py];
      let worst = 0;
      for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) {
        const x = a[0] + dx * t, y = a[1] + dy * t, w = [0, 2].map((k) => face.q[e][k] + (face.q[(e + 1) % 3][k] - face.q[e][k]) * t);
        if (ground(w[0], w[1]) > y - 0.02) continue;
        const own = sample(face, x - px * 0.004, y - py * 0.004, 1e9);
        for (const other of cells.get(`${Math.floor(w[0])},${Math.floor(w[1])}`) ?? []) {
          if (other === face || other.width < 0.05 || other.name !== face.name || other.nx * face.nx + other.nz * face.nz < 0.9995 || Math.abs(other.d - face.d) > 0.006) continue;
          const s = sample(other, x + px * 0.004, y + py * 0.004, 0);
          if (!s) continue;
          const r = s.map((m, k) => m / Math.max(own[k], 1e-4));
          if (Math.max(...r) - Math.min(...r) < 0.02) worst = Math.max(worst, Math.abs(r[0] - 1));
          break;
        }
      }
      if (worst > 0.035) seams.push([face.name, +l.toFixed(2), +worst.toFixed(3), ...face.q[e].map((s, k) => +((s + face.q[(e + 1) % 3][k]) / 2).toFixed(1))]);
    }
  }
  return JSON.stringify(seams.sort((a, b) => b[1] * b[2] - a[1] * a[2]));
})()
