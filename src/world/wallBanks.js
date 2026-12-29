// Ground on both sides of a retaining wall that the LiDAR smoothed into a slope: level with its top behind it, with its foot before it.
/** `line`: [x, z, top, foot] of each point, the lower side on the right hand of the way; points of `skip` get no edit (sharp turns);
    `feathers`: how far each level fades, short ones for a wall in a fine patch of ground. */
export function wallBanks(line, { behind = 0.72, before = 0.6, skip = [], feathers = [0.9, 0.7] } = {}) {
  const beside = (d, level, lift) => line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, p[level] + lift];
  }).filter((_, i) => !skip.includes(i));
  return [{ width: 0.9, feather: feathers[0], points: beside(-behind, 2, 0.02) }, { width: 0.8, feather: feathers[1], points: beside(before, 3, 0) }];
}

/** Height of the top along the line, at the place nearest to (x, z). */
export function wallTop(line, x, z) {
  let best = Infinity, y = 0;
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) [best, y] = [d, a[2] + (b[2] - a[2]) * t];
  }
  return y;
}
