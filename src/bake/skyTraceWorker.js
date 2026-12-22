// Share of the open sky seen from points of the buildings (skyTrace.js): rays against a tree of boxes.
let solid, veil = null, through = 1;
const sets = new Map();

/** Directions of a half-sphere around +z, denser near its axis: each weighs the same in the light of a surface. */
function hemisphere(count) {
  const list = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count, turn = 2 * Math.PI * ((i * 0.6180339887498949) % 1), r = Math.sqrt(u);
    list.set([r * Math.cos(turn), r * Math.sin(turn), Math.sqrt(1 - u)], i * 3);
  }
  return list;
}

const ASIDE = 0.035; // metres
const stack = new Int32Array(128);

/** Whether a triangle stands on the way, nearer than `reach`. */
function blocked({ boxes, links, triangles }, ox, oy, oz, dx, dy, dz, reach) {
  const ix = 1 / dx, iy = 1 / dy, iz = 1 / dz;
  let top = 0;
  stack[top++] = 0;
  while (top) {
    const node = stack[--top], b = node * 6;
    let near = 0, far = reach;
    let a = (boxes[b] - ox) * ix, c = (boxes[b + 3] - ox) * ix;
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
    a = (boxes[b + 1] - oy) * iy;
    c = (boxes[b + 4] - oy) * iy;
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
    a = (boxes[b + 2] - oz) * iz;
    c = (boxes[b + 5] - oz) * iz;
    near = Math.max(near, Math.min(a, c));
    far = Math.min(far, Math.max(a, c));
    if (near > far) continue;
    const first = links[node * 2], count = links[node * 2 + 1];
    if (!count) {
      stack[top++] = first;
      stack[top++] = node + 1;
      continue;
    }
    for (let t = first * 9, end = t + count * 9; t < end; t += 9) {
      const ax = triangles[t], ay = triangles[t + 1], az = triangles[t + 2];
      const ux = triangles[t + 3], uy = triangles[t + 4], uz = triangles[t + 5], vx = triangles[t + 6], vy = triangles[t + 7], vz = triangles[t + 8];
      const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx, det = ux * px + uy * py + uz * pz;
      if (Math.abs(det) < 1e-9) continue;
      const inv = 1 / det, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const d = (vx * qx + vy * qy + vz * qz) * inv;
      if (d > 1e-4 && d < reach) return true;
    }
  }
  return false;
}

/** `points`: place and normal, six numbers each. */
function open(points, reach, rays) {
  if (!sets.has(rays)) sets.set(rays, hemisphere(rays));
  const directions = sets.get(rays), count = points.length / 6, shares = new Float32Array(count);
  const freeRays = (x, y, z, tx, tz, bx, by, bz, nx, ny, nz) => {
    let free = 0;
    for (let k = 0; k < rays; k++) {
      const a = directions[k * 3], b = directions[k * 3 + 1], c = directions[k * 3 + 2];
      const dx = tx * a + bx * b + nx * c || 1e-9, dy = by * b + ny * c || 1e-9, dz = tz * a + bz * b + nz * c || 1e-9;
      if (!blocked(solid, x, y, z, dx, dy, dz, reach)) free += veil && blocked(veil, x, y, z, dx, dy, dz, reach) ? through : 1;
    }
    return free;
  };
  for (let i = 0; i < count; i++) {
    const p = i * 6, x = points[p], y = points[p + 1], z = points[p + 2], nx = points[p + 3], ny = points[p + 4], nz = points[p + 5];
    // Any frame around the normal, the same for all points of a plane.
    const flat = Math.hypot(nx, nz), tx = flat > 0.01 ? nz / flat : 1, tz = flat > 0.01 ? -nx / flat : 0;
    const bx = ny * tz, by = nz * tx - nx * tz, bz = -ny * tx;
    // Does something touch the face right here (another wall in a corner, a soffit, a frame)? Then the point may be
    // just inside it: the clearest place around counts, as long as nothing stands between it and the point. This only
    // depends on the place, so that all the pieces of a wall agree.
    const ways = [];
    let touched = false;
    for (let k = 0; k < 8; k++) {
      const c = Math.cos(k * Math.PI / 4 + 0.1), s = Math.sin(k * Math.PI / 4 + 0.1);
      ways.push([tx * c + bx * s || 1e-9, by * s || 1e-9, tz * c + bz * s || 1e-9]);
    }
    for (let k = 0; k < 4 && !touched; k++) {
      const [dx, dy, dz] = ways[k];
      touched = blocked(solid, x - dx * ASIDE, y - dy * ASIDE, z - dz * ASIDE, dx, dy, dz, 2 * ASIDE);
    }
    let free = 0;
    if (!touched) free = freeRays(x, y, z, tx, tz, bx, by, bz, nx, ny, nz);
    else for (const [dx, dy, dz] of ways) {
      const cx = x + dx * ASIDE, cy = y + dy * ASIDE, cz = z + dz * ASIDE;
      if (!blocked(solid, cx, cy, cz, -dx, -dy, -dz, ASIDE * 0.9)) free = Math.max(free, freeRays(cx, cy, cz, tx, tz, bx, by, bz, nx, ny, nz));
    }
    shares[i] = free / rays;
  }
  return shares;
}

self.onmessage = ({ data }) => {
  if (data.solid) {
    ({ solid, veil, through } = data);
    return;
  }
  const shares = open(data.points, data.reach, data.rays);
  self.postMessage({ id: data.id, shares }, [shares.buffer]);
};
