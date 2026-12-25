/**
 * Yard of the larch chalet at the bend (BD TOPO 216583868): an asphalt court level with the garage, held by a rubble
 * wall above the concrete drive that goes down to the lower floor. The LiDAR melts the wall into a mound of
 * gravel. Plan from the PCRS orthophoto (5 cm, at the level of the ground), levels from the LiDAR away from the wall
 * and from the panoramas 74tMXR, cW2s4R and OA9K5Q (Oct. 2024);
 * asphalt, steel guard and pots from two photographs of December 2026.
 */
/** Frame of the house: u along the road towards the court, v down to the meadow. */
export const virageAt = (u, v) => [130.68 + 0.913 * u - 0.408 * v, 15 + 0.408 * u + 0.913 * v];

export const COURT = 63.1;
export const WALL_TOP = 63.36;
export const WALL_WIDTH = 0.42;
/** Outer face of the wall, from the corner of the house to the pier by the road, and the drive at its foot. */
export const WALL_FACE = [
  [142.16, 24.73, 59.71], [146, 26.0, 60.02], [150, 26.75, 60.55], [154.5, 28.35, 61.2], [157, 28.35, 61.6], [158.85, 27.95, 61.94], [159.28, 27.74, 62.04], [159.55, 27.36, 62.14], [161.1, 24.5, 62.85],
];

/** The line moved sideways by `d` (positive: towards the drive), at its own levels or at one. */
export function besideWall(d, level = null) {
  const L = WALL_FACE, out = [];
  for (let i = 0; i < L.length; i++) {
    const a = L[Math.max(0, i - 1)], b = L[i], c = L[Math.min(L.length - 1, i + 1)];
    const p = [b[0] - a[0], b[1] - a[1]], q = [c[0] - b[0], c[1] - b[1]];
    const n = [p, q].map(([x, z]) => { const l = Math.hypot(x, z) || 1; return l === 1 && !x && !z ? null : [-z / l, x / l]; });
    const u = n[0] ?? n[1], v = n[1] ?? n[0], m = [u[0] + v[0], u[1] + v[1]], k = (2 * d) / (m[0] ** 2 + m[1] ** 2);
    out.push([b[0] + m[0] * k, b[1] + m[1] * k, level ?? b[2]]);
  }
  return out;
}

/** Cast edge of the terrace under the house: u, v and level, the meadow below it. */
export const TERRACE_EDGE = [[13.95, 13.3, 59.84], [11.3, 13.85, 59.86], [9, 14.85, 59.88], [5.6, 14.95, 59.78]];

const area = (points) => points.map(([u, v]) => virageAt(u, v));
export const virageYardPatches = [["virageYard", [120, 6, 147, 36], 0.2]];
export const virageYardEdits = [
  // Court, then its strip against the wall.
  { width: 3.4, feather: 1.0, points: besideWall(-2.6, COURT) },
  { width: 1.5, feather: 0.4, points: [[145.9, 17.6, 63.02], [143.6, 22.7, 63.0]] },
  { width: 1.6, feather: 0.14, points: besideWall(-1.26, COURT) },
  // Under the walkway and at the door of the lower floor.
  { width: 2.0, feather: 0.3, points: [[141.6, 26.0, 59.7], [140.2, 29.2, 59.62]] },
  // Concrete drive: level yard under the terrace, ramp up to the road.
  { width: 3.4, feather: 0.9, points: [[140.8, 30.4, 59.6], [142.8, 27.6, 59.7], [145.6, 28.3, 59.98], [149.6, 29.3, 60.55], [153.6, 30.6, 61.1], [157.2, 30.6, 61.6], [160.6, 29.4, 62.1], [162.9, 25.4, 62.85]] },
  { width: 1.6, feather: 0.08, points: [[139.6, 24.4, 59.7], ...besideWall(0.62)] },
  // Under the slab of the porch.
  { area: area([[12, 0.8], [13.6, 0.8], [13.6, 2.85], [12, 2.85]]), feather: 0.15, level: () => 62.92 },
  // Terrace under the house, level up to its cast edge; the bank of the meadow starts under it.
  { area: area([[-1.9, 9.4], [3, 8.4], [5, 14.6], [1.2, 15.2], [-1.6, 14.2]]), feather: 1.3, level: () => 59.72 },
  { area: area([[-1, 7.6], [14.4, 7.6], [14.5, 13.1], [11.3, 13.8], [9, 14.8], [5.6, 14.9], [3.4, 15.2], [2, 15.4], [0.4, 15], [-1, 12]]), feather: 0.25, level: () => 59.7 },
  { width: 0.7, feather: 0.5, points: [[14.4, 13.75, 59.45], [11.4, 14.4, 59.4], [9.1, 15.4, 59.2], [5.6, 15.5, 58.95], [4, 15.8, 58.8], [2.7, 16, 58.9], [1.2, 16.3, 59.15]].map(([u, v, y]) => [...virageAt(u, v), y]) },
];
