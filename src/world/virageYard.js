/**
 * Yard of the larch chalet at the bend (BD TOPO 216583868): a gravel court level with the garage, held by a white
 * stone wall above the concrete drive that goes down to the lower floor. The LiDAR melts the wall into a mound of
 * gravel. Plan from the PCRS orthophoto (5 cm, at the level of the ground), levels from the LiDAR away from the wall
 * and from the panoramas 74tMXR, cW2s4R and OA9K5Q (Oct. 2024).
 */
export const COURT = 63.1;
export const WALL_TOP = 63.36;
export const WALL_WIDTH = 0.42;
/** Outer face of the wall, from the corner of the house to the pier by the road, and the drive at its foot. */
export const WALL_FACE = [
  [141.7, 24.62, 59.72], [146, 26.0, 60.02], [150, 26.75, 60.55], [154.5, 28.35, 61.2], [157, 28.35, 61.6], [159.4, 27.75, 62.05], [161.1, 24.5, 62.85],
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

export const virageYardEdits = [
  // Gravel court, then its strip against the wall.
  { width: 3.4, feather: 1.0, points: besideWall(-2.6, COURT) },
  { width: 1.5, feather: 0.4, points: [[145.9, 17.6, 63.16], [143.6, 22.7, COURT]] },
  { width: 1.6, feather: 0.14, points: besideWall(-1.26, COURT) },
  // Under the walkway and at the door of the lower floor.
  { width: 2.0, feather: 0.3, points: [[141.6, 26.0, 59.7], [140.2, 29.2, 59.62]] },
  // Concrete drive: level yard under the terrace, ramp up to the road.
  { width: 3.4, feather: 0.9, points: [[140.8, 30.4, 59.6], [142.8, 27.6, 59.7], [145.6, 28.3, 59.98], [149.6, 29.3, 60.55], [153.6, 30.6, 61.1], [157.2, 30.6, 61.6], [160.6, 29.4, 62.1], [162.9, 25.4, 62.85]] },
  { width: 1.6, feather: 0.08, points: [[139.6, 24.4, 59.7], ...besideWall(0.62)] },
];
