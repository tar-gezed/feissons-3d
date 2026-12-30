// Strips of asphalt shingles, laid from the eave up on a slope that roofing() has already closed.
import { color, seedRandom } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

/** Part of a convex outline where `inside(p)` is positive or zero; `inside` is linear. */
function clip(outline, inside) {
  const kept = [];
  outline.forEach((p, k) => {
    const q = outline[(k + 1) % outline.length], [a, b] = [inside(p), inside(q)];
    if (a >= 0) kept.push(p);
    if (a * b < 0) kept.push(p.map((v, i) => v + ((q[i] - v) * a) / (a - b)));
  });
  return kept;
}

/**
 * `outline`: convex plan of one slope, [x, z]; `height(x, z)`: its plane. Each tab is one face, thicker at its foot, with the edge
 * that throws the thin shadow of the course; joints shift by half a tab from one course to the next.
 */
export function asphaltShingles(outline, height, shade, { tab = 0.32, gauge = 0.14, thick = 0.011, seed = 1 } = {}) {
  const { batches } = getBuildingContext(), random = seedRandom(900 + seed), base = color(shade), [ox, oz] = outline[0];
  const [gx, gz] = [height(ox, oz) - height(ox + 1, oz), height(ox, oz) - height(ox, oz + 1)], fall = Math.hypot(gx, gz), [dx, dz] = [gx / fall, gz / fall], stretch = Math.hypot(1, fall);
  // On the slope: u along the courses, s down it, in metres of roof.
  const flat = outline.map(([x, z]) => [(z - oz) * dx - (x - ox) * dz, ((x - ox) * dx + (z - oz) * dz) * stretch]);
  const at = ([u, s], lift) => { const t = s / stretch, [x, z] = [ox + t * dx - u * dz, oz + t * dz + u * dx]; return [x, height(x, z) + lift, z]; };
  const [low, high] = [Math.max(...flat.map((p) => p[1])), Math.min(...flat.map((p) => p[1]))];
  for (let row = 0; low - row * gauge > high; row++) {
    const [foot, top] = [low - row * gauge, low - (row + 1) * gauge], strip = clip(clip(flat, (p) => foot - p[1]), (p) => p[1] - top);
    if (strip.length < 3) continue;
    const [left, right] = [Math.min(...strip.map((p) => p[0])), Math.max(...strip.map((p) => p[0]))];
    for (let k = Math.floor(left / tab - 0.5); (k + (row % 2) / 2) * tab < right; k++) {
      const from = (k + (row % 2) / 2) * tab, piece = clip(clip(strip, (p) => p[0] - from), (p) => from + tab - p[0]);
      if (piece.length < 3) continue;
      const tone = base.clone().multiplyScalar(0.84 + 0.32 * random()), lift = (p) => 0.003 + (thick * (p[1] - top)) / gauge, points = piece.map((p) => at(p, lift(p)));
      const up = (points[1][2] - points[0][2]) * (points[2][0] - points[0][0]) - (points[1][0] - points[0][0]) * (points[2][2] - points[0][2]) > 0, uv = piece.map(([u, s]) => [u * 0.7, s * 0.7]);
      for (let i = 1; i < points.length - 1; i++) { const fan = up ? [0, i, i + 1] : [0, i + 1, i]; batches.asphalt.tri(...fan.map((n) => points[n]), tone, fan.map((n) => uv[n])); }
      const edge = piece.filter((p) => foot - p[1] < 1e-4).sort((p, q) => p[0] - q[0]);
      if (edge.length === 2 && edge[1][0] - edge[0][0] > 0.02) batches.asphalt.quad(at(edge[0], 0), at(edge[1], 0), at(edge[1], lift(edge[1])), at(edge[0], lift(edge[0])), tone.clone().multiplyScalar(0.6));
    }
  }
}
