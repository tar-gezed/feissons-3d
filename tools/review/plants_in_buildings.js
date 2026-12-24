// Run in the page (?debug): trees and shrubs that go through a building. Returns [what, size, height, x, y, z]:
//   trunk  a built piece less than 25 cm from the foot, between 30 cm above the ground and the lower crown
//   roof   a roof or a floor above the foot, lower than the top of the plant
//   crown  the share of the core of the crown (half its radius) that a roof cuts
(() => {
  const WIDTH = [0.48, 0.41, 0.56, 0.66, 0.5, 0.86, 0.68, 0.44, 0.5, 1.02, 0.8, 0.92, 0.896, 0.946, 0.966, 0.979], BUSH = 9; // foliage/forestLayout.js
  const BOX = 420, cells = new Map(), v = new alpine.THREE.Vector3(), green = /hedge|leaf|foliage|grass|fog|painted|water/i;
  alpine.scene.traverse((o) => {
    const g = o.geometry, name = o.material?.name || o.material?.customProgramCacheKey?.() || "";
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow || green.test(name)) return;
    const p = g.attributes.position, ix = g.index, from = Math.max(0, g.drawRange.start), to = Math.min(ix.count, from + g.drawRange.count);
    const at = (i) => v.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld).toArray();
    for (let i = from; i + 2 < to; i += 3) {
      const f = [at(i), at(i + 1), at(i + 2)];
      if (Math.abs(f[0][0]) > BOX || Math.abs(f[0][2]) > BOX) continue;
      const lo = [0, 2].map((k) => Math.floor(Math.min(f[0][k], f[1][k], f[2][k]) - 0.3)), hi = [0, 2].map((k) => Math.floor(Math.max(f[0][k], f[1][k], f[2][k]) + 0.3));
      if ((hi[0] - lo[0]) * (hi[1] - lo[1]) > 4000) continue;
      for (let x = lo[0]; x <= hi[0]; x++) for (let z = lo[1]; z <= hi[1]; z++) {
        const key = x * 4096 + z, cell = cells.get(key);
        if (cell) cell.push(f);
        else cells.set(key, [f]);
      }
    }
  });
  /** Heights where the upright line through (x, z) meets a built face. */
  const crossed = (x, z) => {
    const out = [];
    for (const [a, b, c] of cells.get(Math.floor(x) * 4096 + Math.floor(z)) ?? []) {
      const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(d) < 1e-6) continue;
      const p = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, q = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
      if (p >= 0 && q >= 0 && p + q <= 1) out.push(p * a[1] + q * b[1] + (1 - p - q) * c[1]);
    }
    return out;
  };
  const tri = new alpine.THREE.Triangle(), near = new alpine.THREE.Vector3(), point = new alpine.THREE.Vector3();
  const touches = (x, y, z, reach) => (cells.get(Math.floor(x) * 4096 + Math.floor(z)) ?? []).some((f) => {
    tri.a.fromArray(f[0]); tri.b.fromArray(f[1]); tri.c.fromArray(f[2]);
    return tri.closestPointToPoint(point.set(x, y, z), near).distanceTo(point) < reach;
  });
  const found = [];
  for (const mega of alpine.treeMegas) for (let i = 0; i < mega.count; i++) {
    const x = mega.place[i * 4] + mega.x, z = mega.place[i * 4 + 2] + mega.z, y = mega.place[i * 4 + 1], h = mega.place[i * 4 + 3];
    if (Math.abs(x) > BOX - 5 || Math.abs(z) > BOX - 5) continue;
    const species = Math.round(mega.traits[i * 8] / 17), radius = (WIDTH[species] * (mega.traits[i * 8 + 1] / 100) * h) / 2, bush = species === BUSH;
    const add = (what, size) => found.push([what, size, h, x, y, z]);
    if (crossed(x, z).some((q) => q > y + 0.45 && q < y + h)) { add("roof", 1); continue; }
    const levels = bush ? [0.4] : [0.4, 0.9, Math.min(1.6, h * 0.3)];
    if (levels.some((e) => touches(x, y + e, z, bush ? 0.08 : 0.25))) { add("trunk", 1); continue; }
    if (bush || h < 3) continue;
    let cut = 0;
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8, r = radius * (k % 2 ? 0.5 : 0.28);
      if (crossed(x + Math.cos(a) * r, z + Math.sin(a) * r).some((q) => q > y + h * 0.35 && q < y + h * 0.9)) cut++;
    }
    if (cut > 3) add("crown", cut / 16);
  }
  return found;
})()
