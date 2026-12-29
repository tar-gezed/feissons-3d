import { color } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

/** Bent rod through `points`, 6 sides, closed at both ends. */
export function rod(points, size, iron = 0x23262a, key = "iron") {
  const batch = getBuildingContext().batches[key], shade = color(iron), n = points.length, r = size / 2, unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let side = null;
  const rings = points.map((p, i) => {
    const t = unit(points[Math.min(n - 1, i + 1)].map((c, k) => c - points[Math.max(0, i - 1)][k]));
    const dot = side ? side[0] * t[0] + side[1] * t[1] + side[2] * t[2] : 0;
    side = unit(side ? side.map((c, k) => c - dot * t[k]) : cross(t, Math.abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(t, side);
    return Array.from({ length: 6 }, (_, k) => { const a = (k * Math.PI) / 3; return p.map((c, m) => c + r * (Math.cos(a) * side[m] + Math.sin(a) * up[m])); });
  });
  for (let i = 1; i < n; i++) for (let k = 0; k < 6; k++) batch.quad(rings[i - 1][k], rings[i - 1][(k + 1) % 6], rings[i][(k + 1) % 6], rings[i][k], shade);
  for (const [ring, order] of [[rings[0], [0, 3, 2, 1, 5, 4]], [rings[n - 1], [0, 1, 2, 3, 4, 5]]]) {
    if (order[1] === 1) { batch.quad(ring[0], ring[1], ring[2], ring[3], shade); batch.quad(ring[0], ring[3], ring[4], ring[5], shade); }
    else { batch.quad(ring[0], ring[3], ring[2], ring[1], shade); batch.quad(ring[0], ring[5], ring[4], ring[3], shade); }
  }
}
