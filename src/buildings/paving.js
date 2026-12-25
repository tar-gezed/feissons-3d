// Small pavers and cast kerbs laid one by one: real pieces with their joints, the same at every distance.
import { color, noise } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { getBuildingContext } from "./context.js";
import { polygonSurface } from "./primitives.js";
import { cutBy } from "./stonework.js";

const area = (ring) => ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** Quad turned so that it looks towards `out` ([x, y, z]). */
export function facing(batch, corners, out, shade, uv = null) {
  const [a, b, c] = corners, p = b.map((x, i) => x - a[i]), q = c.map((x, i) => x - a[i]);
  const along = (p[1] * q[2] - p[2] * q[1]) * out[0] + (p[2] * q[0] - p[0] * q[2]) * out[1] + (p[0] * q[1] - p[1] * q[0]) * out[2];
  const order = along > 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
  const turned = order.map((i) => corners[i]);
  if (uv) batch.quad(...turned, shade, order.map((i) => uv[i]));
  else batch.quad(...turned, shade);
}

/**
 * Pavers of about `size` metres inside a convex `outline` ([x, z]), in rows that start at `from` and follow `along`: tumbled edges, joints of sand.
 */
export function setts(outline, level, { size = 0.135, joint = 0.002, from = outline[0], along = [1, 0], tones, sand = 0x8f897c, material = "stone", seed = 0, shift = 0.5 }) {
  const { batches } = getBuildingContext(), batch = (quality.groundLayers && batches[material]) || batches.plaster, ring = area(outline) > 0 ? outline : [...outline].reverse(), side = [-along[1], along[0]];
  const soft = quality.groundLayers, worn = soft ? 0.0035 : 0, deep = 0.005, whole = size * size;
  polygonSurface(ring, batches.aged, color(sand), () => level - deep);
  const local = ring.map(([x, z]) => [(x - from[0]) * along[0] + (z - from[1]) * along[1], (x - from[0]) * side[0] + (z - from[1]) * side[1]]);
  const low = (k) => Math.floor(Math.min(...local.map((p) => p[k])) / size) - 1, high = (k) => Math.ceil(Math.max(...local.map((p) => p[k])) / size) + 1;
  for (let j = low(1); j <= high(1); j++) for (let i = low(0); i <= high(0); i++) {
    const n = i * 5.17 + j * 11.3 + seed * 3.7, wide = joint / 2 + 0.0015 * noise(n), cut = (k) => (k + (j & 1) * shift + 0.3 * (noise(k * 3.9 + j * 8.7 + seed) - 0.5)) * size, a0 = cut(i) + wide, b0 = j * size + wide, a1 = cut(i + 1) - wide, b1 = b0 + size - 2 * wide;
    let cell = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => [from[0] + along[0] * a + side[0] * b, from[1] + along[1] * a + side[1] * b]);
    for (let k = 0; k < ring.length && cell.length > 2; k++) { const p = ring[k], q = ring[(k + 1) % ring.length]; cell = cutBy(cell, p[0], p[1], q[1] - p[1], p[0] - q[0]); }
    if (cell.length < 3 || Math.abs(area(cell)) < whole * 0.12) continue;
    const tone = color(tones[Math.floor(noise(n + 1.3) * tones.length) % tones.length]).multiplyScalar(0.88 + 0.22 * noise(n + 7.9)), y = level + 0.004 * (noise(n + 4.1) - 0.5);
    // Tumbled: the corners are worn off too.
    if (soft) cell = cell.flatMap((p, k) => { const o = cell[(k + cell.length - 1) % cell.length], q = cell[(k + 1) % cell.length]; return [o, q].map((r) => { const l = Math.hypot(r[0] - p[0], r[1] - p[1]), t = Math.min(0.3, (0.004 + 0.006 * noise(n + k * 2.3)) / l); return [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]; }); });
    const cx = cell.reduce((sum, p) => sum + p[0], 0) / cell.length, cz = cell.reduce((sum, p) => sum + p[1], 0) / cell.length;
    const top = cell.map(([x, z]) => { const l = Math.hypot(x - cx, z - cz) || 1, t = Math.min(0.5, (worn * 1.3) / l); return [x + (cx - x) * t, z + (cz - z) * t]; });
    polygonSurface(top, batch, tone, () => y);
    if (soft) cell.forEach((p, k) => {
      const q = cell[(k + 1) % cell.length], s = top[(k + 1) % cell.length], t = top[k];
      facing(batch, [[p[0], level - deep, p[1]], [q[0], level - deep, q[1]], [s[0], y, s[1]], [t[0], y, t[1]]], [(p[0] + q[0]) / 2 - cx, 0.05, (p[1] + q[1]) / 2 - cz], tone);
    });
  }
}

/** Rounded back of a cast kerb: distance behind its front face, height under its top. */
const KERB = [[0, 0.2], [0, 0.03], [0.007, 0.012], [0.024, 0], [0.066, 0], [0.08, 0.012]];

/** Cast concrete kerb from `a` to `b` ([x, z]), its front face on that line and its body on the `back` side, in lengths of a metre. */
export function castStep(a, b, level, back, { shade = 0xb4babd, length = 1, foot = 0.2, seed = 0 } = {}) {
  const { batches } = getBuildingContext(), l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = Math.max(1, Math.round(l / length)), front = [-back[0], 0.02, -back[1]];
  for (let k = 0; k < n; k++) {
    const s0 = (l * k) / n + (k ? 0.003 : 0), s1 = (l * (k + 1)) / n - (k < n - 1 ? 0.003 : 0), tone = color(shade).multiplyScalar(0.93 + 0.12 * noise(k * 3.7 + seed * 5.1));
    const at = (s, [d, under]) => [a[0] + t[0] * s + back[0] * d, level - (under === 0.2 ? foot : under), a[1] + t[1] * s + back[1] * d], slide = 3 * noise(seed + k * 1.7);
    for (let i = 1; i < KERB.length; i++) facing(batches.plaster, [at(s0, KERB[i - 1]), at(s1, KERB[i - 1]), at(s1, KERB[i]), at(s0, KERB[i])], i < 3 ? front : [0, 1, 0], tone, [[s0 * 0.44 + slide, i * 0.03], [s1 * 0.44 + slide, i * 0.03], [s1 * 0.44 + slide, i * 0.03 + 0.03], [s0 * 0.44 + slide, i * 0.03 + 0.03]]);
    for (const [s, w] of [[s0, -1], [s1, 1]]) facing(batches.plaster, [at(s, [0, foot]), at(s, [0.08, foot]), at(s, [0.066, 0.003]), at(s, [0.016, 0.003])], [t[0] * w, 0, t[1] * w], tone);
  }
}
