// Fewer triangles for the ground, same surface. The meshes of the village are regular grids of 25 cm to 2 m: most of
// their triangles lie flat in a meadow or on a road. A right-triangle bisection (as in RTIN / "Martini" meshes) keeps
// the small ones only where the ground bends, and never leaves a crack: a point dropped by one triangle is dropped by
// its neighbour too. Borders and holes keep every point, so the seams with the other meshes do not change.
const HEIGHT = 0.004; // m, how far the surface may move
const SLOPE = 0.014; // on the normal, under one level of brightness out of a hundred
const LONGEST = 8; // m

// `cells` marks the cells of the (w − 1) × (h − 1) grid that are drawn, `flips` those cut along their other diagonal.
export function thinGrid(pos, nor, w, h, cells, flips, step) {
  let size = 1;
  while (size < Math.max(w, h) - 1) size *= 2;
  const m = size + 1;
  const errors = new Float32Array(m * m);
  const drawn = (i, j) => i >= 0 && j >= 0 && i < w - 1 && j < h - 1 && cells[j * (w - 1) + i];
  let longest = 1;
  while (longest * 2 * step <= LONGEST) longest *= 2;
  for (let j = 0; j < m; j++) {
    for (let i = 0; i < m; i++) {
      const inside = drawn(i, j) && drawn(i - 1, j) && drawn(i, j - 1) && drawn(i - 1, j - 1);
      if (!inside || (i % longest === 0 && j % longest === 0 && longest < size)) errors[j * m + i] = 2;
    }
  }
  // Error of the point in the middle of a long side, that of its two halves included: from the smallest up.
  const measure = (i, j, ai, aj, bi, bj, below) => {
    const mid = j * m + i;
    let e = errors[mid];
    if (e > 1) return;
    // A side that leaves the grid crosses its border: always cut.
    if (Math.max(ai, bi) >= w || Math.max(aj, bj) >= h) { errors[mid] = 2; return; }
    const a = (aj * w + ai) * 3, b = (bj * w + bi) * 3, c = (j * w + i) * 3;
    e = Math.max(
      Math.abs((pos[a + 1] + pos[b + 1]) / 2 - pos[c + 1]) / HEIGHT,
      Math.abs((nor[a] + nor[b]) / 2 - nor[c]) / SLOPE,
      Math.abs((nor[a + 2] + nor[b + 2]) / 2 - nor[c + 2]) / SLOPE
    );
    for (const [di, dj] of below) {
      const y = j + dj, x = i + di;
      if (x >= 0 && y >= 0 && x < m && y < m) e = Math.max(e, errors[y * m + x]);
    }
    errors[mid] = e;
  };
  for (let s = 1; s < size; s *= 2) {
    const q = s / 2;
    const diagonal = s > 1 ? [[-q, -q], [q, -q], [-q, q], [q, q]] : [];
    const across = [[-s, 0], [s, 0], [0, -s], [0, s]];
    for (let j = 0; j < m; j += s) {
      for (let i = (j / s) % 2 ? 0 : s; i < m; i += 2 * s) {
        if ((i / s) % 2) measure(i, j, i - s, j, i + s, j, diagonal);
        else measure(i, j, i, j - s, i, j + s, diagonal);
      }
    }
    // The diagonal of a square goes through the middle of the square twice as large.
    for (let j = s; j < m; j += 2 * s) {
      for (let i = s; i < m; i += 2 * s) {
        const x = ((i + s) / (2 * s)) % 2 ? s : -s, y = ((j + s) / (2 * s)) % 2 ? s : -s;
        measure(i, j, i + x, j + y, i - x, j - y, across);
      }
    }
  }
  const out = [];
  const halves = new Uint8Array(cells.length);
  const pending = new Map();
  const cut = (ax, ay, bx, by, cx, cy) => {
    if (Math.abs(ax - cx) + Math.abs(ay - cy) > 1) {
      const mx = (ax + bx) >> 1, my = (ay + by) >> 1;
      if (errors[my * m + mx] > 1) {
        cut(cx, cy, ax, ay, mx, my);
        cut(bx, by, cx, cy, mx, my);
        return;
      }
      out.push(ay * w + ax, by * w + bx, cy * w + cx);
      return;
    }
    const i = Math.min(ax, bx), j = Math.min(ay, by);
    if (!drawn(i, j)) return;
    const cell = j * (w - 1) + i;
    if (!halves[cell]) {
      halves[cell] = 1;
      pending.set(cell, [ay * w + ax, by * w + bx, cy * w + cx]);
      return;
    }
    pending.delete(cell);
    const a = j * w + i, b = a + w;
    if (flips[cell]) out.push(a, b, a + 1, a + 1, b, b + 1);
    else out.push(a, b, b + 1, a, b + 1, a + 1);
  };
  cut(0, 0, size, size, size, 0);
  cut(size, size, 0, 0, 0, size);
  for (const half of pending.values()) out.push(...half);
  return out;
}

// Points no triangle uses any more leave the buffers.
export function compacted({ positions, normals, indices }) {
  const place = new Int32Array(positions.length / 3).fill(-1);
  let count = 0;
  for (const v of indices) if (place[v] < 0) place[v] = count++;
  const p = new Float32Array(count * 3), n = new Float32Array(count * 3);
  for (let v = 0; v < place.length; v++) {
    const to = place[v] * 3;
    if (to < 0) continue;
    for (let k = 0; k < 3; k++) { p[to + k] = positions[v * 3 + k]; n[to + k] = normals[v * 3 + k]; }
  }
  const idx = count < 65536 ? new Uint16Array(indices.length) : new Uint32Array(indices.length);
  for (let i = 0; i < indices.length; i++) idx[i] = place[indices[i]];
  return { positions: p, normals: n, indices: idx };
}
