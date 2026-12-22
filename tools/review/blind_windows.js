// Run in the page (?debug): window panes hidden behind a wall drawn in front of them (only the frame shows).
(() => {
  const T = alpine.THREE, glass = [], walls = [], v = new T.Vector3(), inWall = /plaster|aged|limed|masonry|block|boards|stone|timber/i;
  alpine.scene.traverse((o) => {
    const g = o.geometry;
    if (!o.isMesh || o.isInstancedMesh || !g?.index || !g.attributes.color || !g.attributes.position || !o.castShadow) return;
    const name = o.material.name || o.material.customProgramCacheKey?.() || "";
    if (inWall.test(name)) walls.push(o);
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
  const ray = new T.Raycaster(), found = [];
  ray.far = 0.25;
  for (const [p, n, area] of glass) {
    // From outside: a wall that looks the same way, less than 25 cm in front of the pane.
    ray.set(p.clone().addScaledVector(n, 0.25), n.clone().negate());
    const near = walls.filter((o) => (o.geometry.boundingSphere ?? (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)).center.distanceTo(p) < o.geometry.boundingSphere.radius + 1);
    const hit = ray.intersectObjects(near, false).find((h) => h.distance < 0.249 && h.face.normal.dot(n) > 0.9);
    if (!hit) continue;
    // The other face of the pane looks into the house: more walls stand on that side.
    const count = (side) => {
      const far = new T.Raycaster(p.clone().addScaledVector(n, side * 0.3), n.clone().multiplyScalar(side), 0, 9);
      return far.intersectObjects(walls, false).length;
    };
    if (count(1) > count(-1)) continue;
    found.push([(hit.object.material.customProgramCacheKey?.() ?? "").replace("surface detail ", "").slice(0, 12), 1, +(0.25 - hit.distance).toFixed(3), ...p.toArray().map((q) => +q.toFixed(2)), +n.x.toFixed(2), +n.z.toFixed(2)]);
  }
  return JSON.stringify(found);
})()
