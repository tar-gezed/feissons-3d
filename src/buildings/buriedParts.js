// What a wall has under the ground is never seen, yet it was drawn, lit and shaded: foundations several metres deep on
// the slopes, plinths started from a level far below. Here the pieces end a little under the ground.

import { split, write } from "./roofTrims.js";

const DEEP = 1.3;    // pieces that go no deeper than this stay whole
const FOOT = 0.9;    // what is left under the ground: the far terrain is a little coarser
const REACH = 450;   // the visited village
const STEP = 2;      // the ground is read every two metres under a large face

/** Plane that follows the slope along the longest side of a triangle and stays FOOT under the ground everywhere below it. */
function footPlane(p, a, b, c, ground) {
  const flat = (v, w) => Math.hypot(p[w] - p[v], p[w + 2] - p[v + 2]);
  const [from, to] = [[a, b], [b, c], [c, a]].reduce((best, side) => (flat(...side) > flat(...best) ? side : best));
  const size = flat(from, to), n = Math.min(24, Math.max(1, Math.ceil(size / STEP)));
  const start = ground(p[from], p[from + 2]), rise = size > 0.01 ? (ground(p[to], p[to + 2]) - start) / (size * size) : 0;
  const sx = rise * (p[to] - p[from]), sz = rise * (p[to + 2] - p[from + 2]);
  let under = Infinity;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) {
    const s = i / n, t = j / n, r = 1 - s - t, x = p[a] * r + p[b] * s + p[c] * t, z = p[a + 2] * r + p[b + 2] * s + p[c + 2] * t;
    under = Math.min(under, ground(x, z) - sx * x - sz * z);
  }
  return [-sx, 1, -sz, FOOT - under];
}

const CELL = 8, SAMPLES = 4, SURE = 0.9; // metres; readings along a cell; what may stand up between two readings
/** Height that the ground does not pass around a place, from one reading every two metres: nearly every piece stands
 *  above it, and the exact ground, a slow question, is asked for the others only. */
function ceilingOf(ground) {
  const size = Math.ceil((2 * REACH) / CELL) + 2, tops = new Float32Array(size * size).fill(-Infinity), step = CELL / SAMPLES, at = (v) => (v + REACH) / CELL + 1;
  for (let j = 0; j <= (size - 2) * SAMPLES; j++) for (let i = 0; i <= (size - 2) * SAMPLES; i++) {
    const height = ground(i * step - REACH, j * step - REACH) + SURE;
    // On the side of a cell, a reading belongs to both.
    for (let r = Math.floor((j - 1) / SAMPLES) + 1; r <= Math.floor(j / SAMPLES) + 1; r++) for (let c = Math.floor((i - 1) / SAMPLES) + 1; c <= Math.floor(i / SAMPLES) + 1; c++) tops[r * size + c] = Math.max(tops[r * size + c], height);
  }
  return (x, z) => tops[Math.floor(at(z)) * size + Math.floor(at(x))] ?? Infinity;
}

/** Ends the pieces of the buildings a little under the ground; returns the number of faces cut and the area taken away. */
export function trimUnderGround(entries, ground) {
  let count = 0, area = 0;
  const ceiling = ceilingOf(ground);
  for (const { geometry } of entries) {
    const p = geometry.attributes.position.array, ix = geometry.index.array, edits = [];
    for (let i = 0; i < ix.length; i += 3) {
      const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3;
      if (Math.abs(p[a]) > REACH || Math.abs(p[a + 2]) > REACH) continue;
      let deep = -Infinity;
      for (let k = 0; k < 3; k++) {
        const v = ix[i + k] * 3;
        if (ceiling(p[v], p[v + 2]) - p[v + 1] >= DEEP) deep = Math.max(deep, ground(p[v], p[v + 2]) - p[v + 1]);
      }
      if (deep < DEEP) continue;
      const plane = footPlane(p, a, b, c, ground);
      if ([a, b, c].every((v) => plane[0] * p[v] + p[v + 1] + plane[2] * p[v + 2] + plane[3] > -0.05)) continue;
      const corners = [a, b, c].map((v, k) => [p[v], p[v + 1], p[v + 2], k === 0 ? 1 : 0, k === 1 ? 1 : 0, k === 2 ? 1 : 0]);
      const [above, under] = split(corners, plane);
      edits.push([i, [ix[i], ix[i + 1], ix[i + 2]], above ? [above] : []]);
      area += under ? polygonArea(under) : 0;
    }
    if (!edits.length) continue;
    write(geometry, edits);
    count += edits.length;
  }
  return { count, area };
}

function polygonArea(points) {
  const sum = [0, 0, 0], o = points[0];
  for (let k = 2; k < points.length; k++) {
    const u = [0, 1, 2].map((j) => points[k - 1][j] - o[j]), v = [0, 1, 2].map((j) => points[k][j] - o[j]);
    sum[0] += u[1] * v[2] - u[2] * v[1];
    sum[1] += u[2] * v[0] - u[0] * v[2];
    sum[2] += u[0] * v[1] - u[1] * v[0];
  }
  return Math.hypot(...sum) / 2;
}
