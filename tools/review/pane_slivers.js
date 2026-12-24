// Run in the page (?debug): pieces of wall, however thin, left across a window pane when its opening was cut. A ray
// passes beside a sliver of half a millimetre, the eye sees a pale line: here every triangle of a wall is compared
// with the panes behind it.
(() => {
  const T = alpine.THREE, v = new T.Vector3(), CELL = 2, REACH = 0.4, MARGIN = 0.05, THIN = 0.006, SHORT = 0.03;
  const inWall = /^surface detail (plaster|aged|limed|roughcast|masonry|block|boards|cleanPlaster|dressed)/, panes = new Map();
  const triangles = (o, see) => {
    const p = o.geometry.attributes.position, ix = o.geometry.index, { start, count } = o.geometry.drawRange;
    for (let i = Math.max(0, start); i + 2 < Math.min(ix.count, start + count); i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld).clone());
      if (Math.abs(a.x) < 440 && Math.abs(a.z) < 440) see(a, b, c);
    }
  };
  const meshes = [];
  alpine.scene.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && o.geometry?.index && o.geometry.attributes.position) meshes.push([o, o.material.customProgramCacheKey?.() ?? ""]);
  });
  for (const [o, code] of meshes) if (/glass|glazing/i.test(code)) triangles(o, (a, b, c) => {
    const n = b.clone().sub(a).cross(c.clone().sub(a)), area = n.length() / 2;
    n.normalize();
    if (area < 0.04 || Math.abs(n.y) > 0.2) return;
    const pane = { a, b, c, n };
    for (let x = Math.floor((Math.min(a.x, b.x, c.x) - REACH) / CELL); x <= (Math.max(a.x, b.x, c.x) + REACH) / CELL; x++) for (let z = Math.floor((Math.min(a.z, b.z, c.z) - REACH) / CELL); z <= (Math.max(a.z, b.z, c.z) + REACH) / CELL; z++) {
      const key = (x + 512) * 1024 + z + 512, cell = panes.get(key);
      if (cell) cell.push(pane);
      else panes.set(key, [pane]);
    }
  });
  // A wall behind the pane shows its back to the inner face of the glass: only walls turned like the pane count.
  const side = new T.Vector3(), away = new T.Vector3();
  /** Metres between the point and the nearest side of the pane, seen from the front; negative outside. */
  const within = (q, { a, b, c, n }) => {
    let least = Infinity;
    for (const [s, e, diagonal] of [[a, b], [b, c], [c, a]].map(([s, e]) => [s, e, Math.abs(s.y - e.y) > 0.05 && Math.hypot(s.x - e.x, s.z - e.z) > 0.05])) {
      side.subVectors(e, s).normalize().cross(n).negate();
      // The other half of the pane goes on past the diagonal.
      least = Math.min(least, away.subVectors(q, s).dot(side) + (diagonal ? MARGIN + 0.0005 : 0));
    }
    return least;
  };
  /** The point of a face turned to `n` stands in front of the pane, away from its sides (the wall laps the frame there). */
  const inFront = (q, n, pane) => {
    const depth = away.subVectors(q, pane.a).dot(pane.n);
    return pane.n.dot(n) > 0.7 && depth > 0.002 && depth < REACH && within(q, pane) > MARGIN;
  };
  const found = [];
  for (const [o, code] of meshes) {
    const kind = inWall.exec(code)?.[1];
    if (!kind) continue;
    triangles(o, (a, b, c) => {
      const long = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), n = b.clone().sub(a).cross(c.clone().sub(a)), area = n.length() / 2;
      n.normalize();
      if (long < SHORT || 2 * area > THIN * long) return;
      const points = [a.clone().add(b).add(c).divideScalar(3)];
      for (const [s, e] of [[a, b], [b, c], [c, a]]) for (let k = 1; k < 8; k++) points.push(s.clone().lerp(e, k / 8));
      const seen = new Set(points.map((q) => {
        const near = panes.get((Math.floor(q.x / CELL) + 512) * 1024 + Math.floor(q.z / CELL) + 512);
        return near?.some((pane) => inFront(q, n, pane)) ? q : null;
      }).filter(Boolean));
      if (!seen.size) return;
      const [q] = seen;
      found.push([kind, +long.toFixed(2), +((2000 * area) / long).toFixed(2), +q.x.toFixed(1), +q.y.toFixed(1), +q.z.toFixed(1)]);
    });
  }
  return JSON.stringify(found);
})();
