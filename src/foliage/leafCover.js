// Clothes the volumes of the "hedge" batch (clipped hedges, bushes, creepers) with tufts of leaves
// (tools/foliage/hedge_leaves.py): the volume stays underneath as the dark inside of the plant, and still casts the shadow.

const MIN_AREA = 0.012; // smaller faces belong to stems, wires and posts

/** Deterministic random numbers: the same hedge at every load. */
function sequence(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Random points spread over the triangles of a batch: `visit(x, y, z, normal, colour index)`. */
function scatter(batch, density, random, visit) {
  const { p, n } = batch;
  let owed = 0;
  for (let i = 0; i + 2 < n; i += 3) {
    const o = i * 3;
    const ax = p[o], ay = p[o + 1], az = p[o + 2];
    const ux = p[o + 3] - ax, uy = p[o + 4] - ay, uz = p[o + 5] - az;
    const vx = p[o + 6] - ax, vy = p[o + 7] - ay, vz = p[o + 8] - az;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const double = Math.hypot(nx, ny, nz);
    const area = double / 2;
    const longest = Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz));
    // Thin parts (height over the longest side) keep their bare surface.
    if (area < MIN_AREA || double / longest < 0.07) continue;
    owed += area * density;
    for (; owed >= 1; owed--) {
      let s = random(), t = random();
      if (s + t > 1) [s, t] = [1 - s, 1 - t];
      visit(ax + ux * s + vx * t, ay + uy * s + vy * t, az + uz * s + vz * t, [nx / double, ny / double, nz / double], o);
    }
  }
}

/** Fills `target` (material "leafCards") from the volumes of `hedge`, `density` tufts per square metre of half size `size`. Returns their number. */
export function coverWithLeaves(hedge, target, { density, size: half }) {
  const random = sequence(20231);
  const tint = { r: 0, g: 0, b: 0 };
  let count = 0;
  const colours = hedge.c.slice(0, hedge.n * 3);
  scatter(hedge, density, random, (x, y, z, n, colour) => {
    // Two axes in the plane of the clump, tilted at random away from the face.
    const tilt = 0.55;
    let nx = n[0] + (random() - 0.5) * 2 * tilt;
    let ny = n[1] + (random() - 0.5) * 2 * tilt;
    let nz = n[2] + (random() - 0.5) * 2 * tilt;
    const nl = Math.hypot(nx, ny, nz) || 1;
    nx /= nl; ny /= nl; nz /= nl;
    const rx = random() - 0.5, ry = random() - 0.5, rz = random() - 0.5;
    let ax = ny * rz - nz * ry, ay = nz * rx - nx * rz, az = nx * ry - ny * rx;
    const al = Math.hypot(ax, ay, az) || 1;
    const size = half * (0.78 + 0.44 * random());
    ax *= size / al; ay *= size / al; az *= size / al;
    // Set forward by a third of its size: the tufts stand out of the volume instead of half sinking into it.
    x += n[0] * size * 0.35; y += n[1] * size * 0.35; z += n[2] * size * 0.35;
    const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax;
    const light = 0.9 + 0.2 * random();
    tint.r = colours[colour] * light;
    tint.g = colours[colour + 1] * light;
    tint.b = colours[colour + 2] * light;
    const cell = Math.floor(random() * 16);
    const u0 = (cell % 4) * 0.25, v0 = (cell >> 2) * 0.25, u1 = u0 + 0.25, v1 = v0 + 0.25;
    target.quad(
      [x - ax - bx, y - ay - by, z - az - bz],
      [x + ax - bx, y + ay - by, z + az - bz],
      [x + ax + bx, y + ay + by, z + az + bz],
      [x - ax + bx, y - ay + by, z - az + bz],
      tint,
      [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]
    );
    count++;
  });
  return count;
}
