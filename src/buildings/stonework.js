import * as T from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { color, mix, seedRandom } from "../core/utils.js";
import { ground } from "../world/grids.js";
import { getBuildingContext } from "./context.js";
import { facadePanel, object } from "./primitives.js";

const BLOCKS = 9;
const blocks = [];
const COOL = new T.Color(0.86, 0.93, 1.0);
const NEUTRAL = new T.Color(0.98, 0.99, 0.98);
const RUST = new T.Color(1.0, 0.91, 0.78);

/** Quarried block, unit half size: the hull of a few points on a rounded box, so large flat faces and blunt edges. */
function blockGeometry(index) {
  if (blocks[index]) return blocks[index];
  const random = seedRandom(7100 + index * 37);
  const points = [];
  for (let i = 0; i < 19; i++) {
    const v = new T.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
    for (const k of ["x", "y", "z"]) v[k] = Math.sign(v[k]) * Math.pow(Math.abs(v[k]), 0.55);
    points.push(v.multiplyScalar(0.84 + random() * 0.24));
  }
  const geometry = new ConvexGeometry(points);
  const { position } = geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) * 0.4 + position.getZ(i) * 0.3;
    uv[i * 2 + 1] = position.getY(i) * 0.4;
  }
  geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
  blocks[index] = geometry;
  return geometry;
}

/** One block of rock, half sizes sx, sy, sz. */
export function rock(x, y, z, sx, sy, sz, yaw, shade, pick = Math.abs(x * 7.3 + y * 11.1 + z * 5.7)) {
  // Gneiss, schist and quartzite: from blue grey to rust-stained beige.
  const hue = Math.abs(Math.sin(pick * 91.7));
  shade = color(shade).multiply(hue < 0.4 ? COOL : hue > 0.78 ? RUST : NEUTRAL);
  object(blockGeometry(Math.floor(pick * 13.7) % BLOCKS), "stone", x, y, z, sx, sy, sz, yaw, shade);
}

/** Uneven flat stones laid on top of a wall: `top(u)` is the level of the wall, `d` the middle of its thickness. */
export function copingStones(e, from, to, top, d, width, shade, seed) {
  const random = seedRandom(seed);
  let u = from;
  while (u < to - 0.08) {
    const length = Math.min(mix(0.24, 0.62, random()), to - u);
    const high = mix(0.05, 0.10, random());
    const at = u + length / 2;
    const [x, y, z] = e.at(at, top(at) + high * 0.45, d + (random() - 0.5) * 0.05);
    rock(x, y, z, length * 0.54, high, width * mix(0.46, 0.60, random()), e.yaw + (random() - 0.5) * 0.16,
      color(shade).multiplyScalar(mix(0.74, 1.16, random())), random() * 50);
    u += length;
  }
}

/** Free-standing dry-stone wall along a line, both faces and an uneven coping. */
export function rubbleWall(line, { height, width = 0.42, shade = 0xa49f93, cap = 0xaaa598, seed = 1, topAt = null }) {
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const [bx, bz] = line[i];
    const len = Math.hypot(bx - ax, bz - az);
    const along = [(bx - ax) / len, (bz - az) / len];
    const edge = (sign) => ({
      len, along,
      normal: [along[1] * sign, -along[0] * sign],
      yaw: -Math.atan2(along[1], along[0]),
      at(w, h, d = 0) { return [ax + along[0] * w + this.normal[0] * d, h, az + along[1] * w + this.normal[1] * d]; },
    });
    const front = edge(1);
    const back = edge(-1);
    const level = (u) => { const [x, , z] = front.at(u, 0); return ground(x, z); };
    const top = topAt ? (u) => { const [x, , z] = front.at(u, 0); return topAt(x, z); } : (u) => level(u) + height;
    const n = Math.max(1, Math.ceil(len / 0.8));
    for (let j = 0; j < n; j++) {
      const a = (len * j) / n;
      const b = (len * (j + 1)) / n;
      for (const e of [front, back]) {
        const foot = (u) => { const [x, , z] = e.at(u, 0, width / 2); return Math.min(ground(x, z), top(u) - 0.1) - 0.2; };
        facadePanel(e, "stone", a, b, foot(a), foot(b), top(a), top(b), color(shade), width / 2);
      }
    }
    for (const [u, sign] of [[0, -1], [len, 1]]) {
      const p = front.at(u, 0, width / 2);
      const q = front.at(u, 0, -width / 2);
      const { batches } = getBuildingContext();
      const low = Math.min(ground(p[0], p[2]), ground(q[0], q[2])) - 0.2;
      const quad = [[p[0], low, p[2]], [q[0], low, q[2]], [q[0], top(u), q[2]], [p[0], top(u), p[2]]];
      if (sign > 0) quad.reverse();
      (batches.masonry ?? batches.stone).quad(...quad, color(shade));
    }
    copingStones(front, -0.05, len + 0.05, top, 0, width, cap, seed * 101 + i);
  }
}

/**
 * Pitched roof slope in interlocking concrete tiles: a, b along the ridge, d, c along the eave (a above d).
 * Each tile is a flat pan and a roll, a little proud of the course below.
 */
export function tiledSlope(a, b, c, d, shade, { width = 0.3, gauge = 0.345, seed = 5 } = {}) {
  const { batches } = getBuildingContext();
  const random = seedRandom(seed);
  const A = new T.Vector3(...a), B = new T.Vector3(...b), C = new T.Vector3(...c), D = new T.Vector3(...d);
  const across = B.clone().sub(A);
  const normal = across.clone().cross(D.clone().sub(A)).normalize();
  if (normal.y < 0) normal.negate();
  const columns = Math.max(1, Math.round(across.length() / width));
  const rows = Math.max(1, Math.round(D.distanceTo(A) / gauge));
  const flip = across.clone().cross(D.clone().sub(A)).y < 0;
  const at = (s, t, lift) => {
    const top = A.clone().lerp(B, s);
    return top.lerp(D.clone().lerp(C, s), t).addScaledVector(normal, lift).toArray();
  };
  // Section of one tile: place across its width, height over the roof plane.
  const section = [[0, 0.012], [0.56, 0.012], [0.66, 0.042], [0.80, 0.055], [0.93, 0.040], [1, 0.012]];
  const quad = (p, q, r, s, c4) => (flip ? batches.stone.quad(p, q, r, s, c4) : batches.stone.quad(q, p, s, r, c4));
  for (let row = 0; row < rows; row++) {
    for (let k = 0; k < columns; k++) {
      const tone = color(shade).multiplyScalar(mix(0.82, 1.12, random()));
      const t0 = row / rows, t1 = (row + 1.04) / rows;
      for (let j = 1; j < section.length; j++) {
        const [u0, h0] = section[j - 1], [u1, h1] = section[j];
        const s0 = (k + u0) / columns, s1 = (k + u1) / columns;
        const high = at(s0, t0, h0 - 0.004), high1 = at(s1, t0, h1 - 0.004);
        const low = at(s0, t1, h0 + 0.022), low1 = at(s1, t1, h1 + 0.022);
        quad(high, high1, low1, low, tone);
        // Butt of the tile, over the course below.
        quad(low, low1, at(s1, t1, h1 - 0.012), at(s0, t1, h0 - 0.012), tone);
      }
    }
  }
}
