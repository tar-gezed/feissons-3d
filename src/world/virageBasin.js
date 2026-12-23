/**
 * Corner of the "bassin du virage", between the road of the Condamines and the lane that climbs along 92: masonry wall
 * under a concrete coping, holding an overgrown garden, set back behind the trough. The LiDAR melts it into a slope.
 * Plan from the Savoie PCRS (5 cm), levels from the LiDAR of the road, heights from the panoramas OwuV7a, qK-6YK and
 * C7anFV (October 2024), whose cameras were solved on that plan. Drawn by buildings/landmarks/virageBasin.js.
 */
/** Face of the wall seen from the road: x, z, ground at its foot, top of the coping. */
export const WALL_FACE = [
  [75.3, -37.9, 66.62, 66.98], [77.2, -36.2, 66.58, 67.2], [79.0, -34.3, 66.5, 67.5], [81.32, -32.87, 66.4, 67.74],
  [82.22, -33.92, 66.38, 67.7], [86.45, -30.3, 66.34, 67.6], [86.95, -30.12, 66.4, 67.61], [87.35, -30.45, 66.52, 67.66],
  [88.9, -33.0, 67.5, 68.1], [89.6, -35.2, 67.66, 68.32], [90.5, -37.4, 67.95, 68.5],
];
export const WALL_WIDTH = 0.42;

/** The line moved by `d` metres (positive: towards the road), with one of its columns as level. */
export function beside(d, column = 2, lift = 0, from = 0, to = WALL_FACE.length) {
  const L = WALL_FACE;
  return L.map((p, i) => {
    const a = L[Math.max(0, i - 1)], c = L[Math.min(L.length - 1, i + 1)];
    const unit = (q, r) => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return l ? [-(r[1] - q[1]) / l, (r[0] - q[0]) / l] : null; };
    const u = unit(a, p) ?? unit(p, c), v = unit(p, c) ?? u, m = [u[0] + v[0], u[1] + v[1]], k = (2 * d) / (m[0] ** 2 + m[1] ** 2);
    return [p[0] + m[0] * k, p[1] + m[1] * k, p[column] + lift];
  }).slice(from, to);
}

export const virageBasinEdits = [
  // The garden, a hand below the coping, then its strip against the wall.
  { width: 1.6, feather: 1.6, points: [[79.6, -36.4, 67.45], [82.4, -35.7, 67.66], [86, -32.6, 67.56], [87.2, -33.4, 67.8], [88.2, -35.6, 68.2]] },
  { width: 0.9, feather: 0.1, points: beside(-0.92, 3, -0.1) },
  // Shoulder of the road, floor under the trough and its slab, foot of the lane wall.
  { width: 1.5, feather: 0.5, points: [[75.6, -36.9, 66.6], [77.7, -35.0, 66.56], [79.6, -33.2, 66.48], [81.4, -32.0, 66.38], [83.9, -30.0, 66.26], [85.6, -28.9, 66.18]] },
  { width: 1.5, feather: 0.1, points: [[82.1, -33.0, 66.38], [86.0, -29.7, 66.32]] },
  { width: 0.9, feather: 0.05, points: beside(0.3, 2, 0, 0, 7) },
  { width: 0.9, feather: 0.6, points: beside(0.5, 2, 0, 7) },
];
export const virageBasinPatches = [["roadsideVirageBasin", [74, -40, 92, -28], 0.2]];
