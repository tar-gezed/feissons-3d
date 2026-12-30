// Steel roof of the Maison du Villard, read on the drone view DJI_0050 and on the panoramas wOhI7n, Upavv7 and IibQbZ:
// a rib every 30 cm, a folded snow stop in one sheet out of three, moved by 80 cm from one sheet to the next, a flat
// galvanised ridge, two concrete chimneys under their cowls, half-round gutters with their pipes.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { homeAt } from "../../world/villardYard.js";
import { getBuildingContext } from "../context.js";
import { facing } from "../paving.js";
import { beam, box, groundPolygon } from "../primitives.js";

const YAW = Math.atan2(0.17263, 0.98499), SHEET = 0.3;
const p3 = (u, v, h) => { const [x, z] = homeAt(u, v); return [x, h, z]; };

/**
 * Ribs and snow stops of one slope. `down`: its steepest way down in the frame of the house; `height(u, v)`: the sheet;
 * `inside(u, v)`: whether the slope is there; `row`: from a stop to the next on a sheet. The sheets are counted from the origin of the scene, as the material does.
 */
export function ribbedSlope(box4, down, height, inside, shade, row = 2.4) {
  const { batches } = getBuildingContext(), [u0, u1, v0, v1] = box4, l = Math.hypot(...down);
  const [ox, oz] = homeAt(0, 0), scene = (u, v) => { const [x, z] = homeAt(u, v); return [x - ox, z - oz]; };
  const D = scene(down[0] / l, down[1] / l), A = [-D[1], D[0]];
  const E = scene(1, 0), N = scene(0, 1), home = (x, z) => [(x - ox) * E[0] + (z - oz) * E[1], (x - ox) * N[0] + (z - oz) * N[1]];
  const corners = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => homeAt(u, v));
  const range = (d) => { const all = corners.map(([x, z]) => x * d[0] + z * d[1]); return [Math.min(...all), Math.max(...all)]; };
  const [a0, a1] = range(A), [r0, r1] = range(D);
  const at = (a, r) => home(A[0] * a + D[0] * r, A[1] * a + D[1] * r), there = (a, r) => { const [u, v] = at(a, r); return u > u0 && u < u1 && v > v0 && v < v1 && inside(u, v); };
  const point = (a, r, lift) => { const [u, v] = at(a, r); return p3(u, v, height(u, v) + lift); };
  const steel = color(shade), lip = color(shade).multiplyScalar(0.8);
  for (let id = Math.floor(a0 / SHEET); id * SHEET < a1; id++) {
    const seam = (id + 0.5) * SHEET;
    let from = null;
    for (let r = r0; r <= r1 + 0.03; r += 0.03) {
      const on = r <= r1 && there(seam, r);
      if (on && from === null) from = r;
      if (!on && from !== null) {
        if (r - from > 0.2) beam("zinc", point(seam, from, 0.012), point(seam, r - 0.03, 0.012), 0.042, steel, false, 0.036);
        from = null;
      }
    }
    // The stop: the sheet is folded up across the pan, then comes back down to it.
    const shift = (((id % 3) + 3) % 3) * (row / 3), half = 0.118, mid = id * SHEET;
    for (let r = Math.floor(r0 / row) * row + shift; r < r1; r += row) {
      if (![-0.3, 0.32].every((d) => there(mid - half, r + d) && there(mid + half, r + d))) continue;
      const q = (d, lift) => [point(mid - half, r + d, lift), point(mid + half, r + d, lift)], [foot, top, end] = [q(-0.045, 0.003), q(0, 0.05), q(0.15, 0.004)];
      facing(batches.zinc, [foot[0], foot[1], top[1], top[0]], [-D[0], 0.6, -D[1]], lip);
      facing(batches.zinc, [top[0], top[1], end[1], end[0]], [0, 1, 0], steel);
    }
  }
}

/** Flat galvanised cover of a ridge from (u, v) to (u, v): two wings on the ribs, turned down at their edge. `side`: across it. */
export function ridgeCover(a, b, side, height, width, shade) {
  const { batches } = getBuildingContext(), tone = color(shade), edge = color(shade).multiplyScalar(0.72);
  const at = ([u, v], s, lift) => { const U = u + side[0] * s, V = v + side[1] * s; return p3(U, V, height(U, V) + lift); };
  for (const s of [-1, 1]) {
    const out = homeAt(side[0] * s, side[1] * s).map((c, k) => c - homeAt(0, 0)[k]);
    facing(batches.paint, [at(a, 0, 0.05), at(b, 0, 0.05), at(b, s * width, 0.045), at(a, s * width, 0.045)], [0, 1, 0], tone);
    facing(batches.paint, [at(a, s * width, 0.045), at(b, s * width, 0.045), at(b, s * width, 0.002), at(a, s * width, 0.002)], [out[0], 0, out[1]], edge);
  }
}

/** Concrete chimney: shaft, slab that sheds the rain, then the cowl on its four feet. */
export function concreteChimney(u, v, foot, top, wide, deep) {
  const { batches } = getBuildingContext(), [x, z] = homeAt(u, v), part = (mat, a, b, h, w, d, high, shade, turn = 0) => { const [px, pz] = homeAt(u + a, v + b); box(mat, px, h, pz, w, high, d, YAW + turn, shade); };
  const shaft = top - 0.46, grey = 0xc6c0b2, dark = 0x95918a;
  part("aged", 0, 0, (foot + shaft) / 2, wide, deep, shaft - foot, grey);
  part("aged", 0, 0, shaft + 0.03, wide + 0.2, deep + 0.2, 0.06, 0xaaa498);
  part("aged", 0, 0, shaft + 0.12, wide - 0.06, deep - 0.06, 0.12, dark);
  for (const a of [-1, 1]) for (const b of [-1, 1]) part("aged", a * (wide / 2 - 0.09), b * (deep / 2 - 0.09), shaft + 0.24, 0.085, 0.085, 0.13, dark);
  // Low pyramid that overhangs the feet.
  const w = wide / 2 + 0.04, d = deep / 2 + 0.04, low = shaft + 0.3, c = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([a, b]) => homeAt(u + a, v + b)), tip = [x, top, z], tone = color(0xb4b0a6);
  for (let i = 0; i < 4; i++) {
    const p = c[i], q = c[(i + 1) % 4], out = [(p[0] + q[0]) / 2 - x, 0, (p[1] + q[1]) / 2 - z];
    facing(batches.aged, [[p[0], low, p[1]], [q[0], low, q[1]], [q[0], low + 0.05, q[1]], [p[0], low + 0.05, p[1]]], out, tone);
    const a = [p[0], low + 0.05, p[1]], b = [q[0], low + 0.05, q[1]], up = (b[2] - a[2]) * (tip[0] - a[0]) - (b[0] - a[0]) * (tip[2] - a[2]) > 0;
    batches.aged.tri(...(up ? [a, b] : [b, a]), tip, tone, [[0, 0], [0.4, 0], [0.2, 0.3]]);
  }
  facing(batches.aged, c.map(([a, b]) => [a, low, b]), [0, -1, 0], color(0x55524d));
}

/** Half-round gutter hung under an eave from a to b ([u, v, h] of its inner rim), `out`: away from the roof. Its hooks, bead and ends. */
export function eavesGutter(a, b, out, { r = 0.072, shade = 0xa6aeaf } = {}) {
  const { batches } = getBuildingContext(), l = Math.hypot(b[0] - a[0], b[1] - a[1]), N = 8, tone = color(shade), dark = color(shade).multiplyScalar(0.82);
  const origin = p3(0, 0, 0), side = p3(out[0], out[1], 0).map((x, i) => x - origin[i]), way = p3((b[0] - a[0]) / l, (b[1] - a[1]) / l, 0).map((x, i) => x - origin[i]);
  const at = (t, k, q = r) => { const w = (k / N) * Math.PI, d = r - q * Math.cos(w); return p3(a[0] + (b[0] - a[0]) * t + out[0] * d, a[1] + (b[1] - a[1]) * t + out[1] * d, a[2] + (b[2] - a[2]) * t - q * Math.sin(w)); };
  const skin = (t0, t1, q, shadeOf) => { for (let k = 0; k < N; k++) { const w = ((k + 0.5) / N) * Math.PI; facing(batches.paint, [at(t0, k, q), at(t1, k, q), at(t1, k + 1, q), at(t0, k + 1, q)], [-side[0] * Math.cos(w), -Math.sin(w), -side[2] * Math.cos(w)], shadeOf); } };
  skin(0, 1, r, tone);
  beam("paint", at(0, N), at(1, N), 0.011, dark, true);
  const n = Math.max(2, Math.round(l / 0.75));
  for (let i = 0; i <= n; i++) { const t = Math.min(1 - 0.03 / l, Math.max(0, (i / n) * (1 - 0.03 / l))); skin(t, t + 0.026 / l, r + 0.005, dark); }
  for (const [t, s] of [[0, -1], [1, 1]]) for (let k = 0; k < N - 1; k++) facing(batches.paint, [at(t, 0), at(t, k + 1), at(t, k + 2), at(t, 0)], way.map((x) => x * s), dark);
}

/** Zinc pipe through `points` [u, v, h], its collars, then straight down to the ground. */
export function downpipe(points, shade = 0xa9b0b1) {
  const last = points[points.length - 1], low = ground(...homeAt(last[0], last[1])) + 0.05, all = [...points, [last[0], last[1], low]];
  for (let i = 1; i < all.length; i++) beam("paint", p3(...all[i - 1]), p3(...all[i]), 0.045, shade, true);
  for (const t of [0.12, 0.55, 0.93]) { const h = last[2] + (low - last[2]) * t; beam("paint", p3(last[0], last[1], h - 0.02), p3(last[0], last[1], h + 0.02), 0.052, 0x9a9f9d, true); }
}

/** Mossy interlocking pavers along the wall on the road side, their concrete edge, and the pile kept at the end of the hedge. */
export function roadSidePavers(rear) {
  const { batches } = getBuildingContext(), strip = [[-0.9, 9.24], [6.3, 9.24], [6.3, 9.5], [8.62, 9.5], [8.58, 10.02], [6.4, 10.2], [3, 10.26], [-0.55, 10.2], [-0.95, 9.9]];
  groundPolygon(strip.map(([u, v]) => homeAt(u, v)), batches.pavers ?? batches.aged, color(0x8d8a72), 0.03);
  for (let i = 0; i < 6; i++) {
    const s0 = (rear.len * i) / 6, s1 = (rear.len * (i + 1)) / 6, g = (s) => { const p = rear.at(s, 0, 0.1); return ground(p[0], p[2]) + 0.035; };
    beam("aged", rear.at(s0, g(s0), 0.045), rear.at(s1, g(s1), 0.045), 0.09, 0x8d8b82, false, 0.09);
  }
  for (let row = 0; row < 5; row++) for (let k = 0; k < 7; k++) {
    const t = (k + (row % 2) * 0.5) / 7, u = -0.62 - 0.32 * Math.sin(t * 2.2), v = 9.62 + 0.86 * t, [x, z] = homeAt(u, v);
    box("aged", x, ground(...homeAt(-0.7, 10)) + 0.035 + row * 0.078, z, 0.2, 0.07, 0.115, YAW + 0.5 - t * 1.6 + 0.1 * (noise(k * 3.1 + row) - 0.5), color(0xa98473).multiplyScalar(0.8 + 0.3 * noise(k * 5.7 + row * 2.3)));
  }
}
