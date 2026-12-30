import * as T from "three";
import { ConvexGeometry } from "three/addons/geometries/ConvexGeometry.js";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { color, mix, noise, seedRandom } from "../core/utils.js";
import { ground } from "../world/grids.js";
import { getBuildingContext } from "./context.js";
import { facadePanel, object, segment, topTri } from "./primitives.js";

const BLOCKS = 9;
const blocks = [];
const COOL = new T.Color(0.86, 0.93, 1.0);
const NEUTRAL = new T.Color(0.98, 0.99, 0.98);
const RUST = new T.Color(1.0, 0.91, 0.78);
const OCHRE = new T.Color(1.04, 0.96, 0.83);
const IDENTITY = new T.Matrix4();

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

const boulders = [];
/** Riprap boulder: a lump whose sides broke off along a few planes, the edges blunted by frost, the faces uneven. */
function boulderGeometry(index) {
  if (boulders[index]) return boulders[index];
  const random = seedRandom(9300 + index * 53), way = () => new T.Vector3(random() * 2 - 1, random() * 2 - 1, random() * 2 - 1).normalize();
  const cuts = Array.from({ length: 11 }, () => [way(), 0.66 + random() * 0.24]), swells = Array.from({ length: 9 }, (_, k) => [way(), 2.2 + k * 0.9, random() * 6, 0.05 / (1 + k * 0.42)]);
  const lump = new T.IcosahedronGeometry(1, 3), v = new T.Vector3();
  for (let i = 0; i < lump.attributes.position.count; i++) {
    v.fromBufferAttribute(lump.attributes.position, i).normalize();
    // Smooth minimum of the distances to the planes: edges with a radius of a few centimetres.
    let sum = Math.exp(-10);
    for (const [n, d] of cuts) { const c = v.dot(n); if (c > 0.05) sum += Math.exp((-10 * d) / c); }
    let r = -Math.log(sum) / 10;
    for (const [n, turns, phase, high] of swells) r += high * Math.sin(v.dot(n) * turns * 2 + phase);
    v.multiplyScalar(r * 1.05);
    lump.attributes.position.setXYZ(i, v.x, v.y, v.z);
  }
  const geometry = toCreasedNormals(lump, 0.8);
  const { position } = geometry.attributes;
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i++) {
    uv[i * 2] = position.getX(i) * 0.4 + position.getZ(i) * 0.3;
    uv[i * 2 + 1] = position.getY(i) * 0.4;
  }
  geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
  boulders[index] = geometry;
  return geometry;
}

/** One riprap boulder, half sizes sx, sy, sz: grey gneiss, some stones browner. */
export function boulder(x, y, z, sx, sy, sz, yaw, shade, pick = Math.abs(x * 7.3 + y * 11.1 + z * 5.7)) {
  const hue = Math.abs(Math.sin(pick * 91.7));
  object(boulderGeometry(Math.floor(pick * 13.7) % BLOCKS), "rock", x, y, z, sx, sy, sz, yaw, color(shade).multiply(hue < 0.6 ? COOL : hue > 0.86 ? RUST : NEUTRAL));
}

/** Part of a convex polygon [[u, v], ...] where nu * u + nv * v <= limit. */
function clipCell(polygon, nu, nv, limit) {
  const out = [];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const dp = nu * p[0] + nv * p[1] - limit;
    const dq = nu * q[0] + nv * q[1] - limit;
    if (dp <= 0) out.push(p);
    if (dp * dq < 0) out.push([mix(p[0], q[0], dp / (dp - dq)), mix(p[1], q[1], dp / (dp - dq))]);
  });
  return out;
}

/** Line of several segments read as one edge: `at` follows it with a normal that turns smoothly. */
export function curvedEdge(points, side) {
  const marks = [0];
  for (let i = 1; i < points.length; i++) marks.push(marks[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const normals = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [((b[1] - a[1]) / l) * side, (-(b[0] - a[0]) / l) * side];
  });
  const find = (u) => {
    let i = 1;
    while (i < marks.length - 1 && u > marks[i]) i++;
    return [i, (u - marks[i - 1]) / (marks[i] - marks[i - 1])];
  };
  return {
    len: marks[marks.length - 1],
    /** Value at u of a list given point by point. */
    value(list, u) {
      const [i, f] = find(u);
      return mix(list[i - 1], list[i], Math.max(0, Math.min(1, f)));
    },
    at(u, h, d = 0) {
      const [i, f] = find(u);
      const [p, q, m, n] = [points[i - 1], points[i], normals[i - 1], normals[i]];
      const nx = mix(m[0], n[0], f);
      const nz = mix(m[1], n[1], f);
      const l = Math.hypot(nx, nz);
      return [mix(p[0], q[0], f) + (nx / l) * d, h, mix(p[1], q[1], f) + (nz / l) * d];
    },
  };
}

/**
 * Retaining wall of boulders set one against the other, as the photos show: big ones first, smaller ones in what
 * they leave, each cut to the room it has, over a dark bed of earth. `low` and `top` give the levels at u; the face
 * leans back by `batter` metres per metre; the stones go `thick` metres into the bank; under `least` metres of mean
 * radius a gap stays a gap. `rows`: blocks set by a digger in that many courses, the lowest one half buried, each block
 * across the joint of the two under it.
 */
export function ripRap(e, low, top, { shade, seed, largest = 0.5, batter = 0.1, thick = 0.55, least = 0.1, rows = 0 }) {
  const { batches } = getBuildingContext();
  const random = seedRandom(seed);
  const WIDE = 1.35; // stones lie flat
  const stones = [], span = 4.8 * largest, bins = Array.from({ length: Math.ceil(e.len / span) + 1 }, () => []);
  /** Stones of the same stretch of the wall and of the two beside it: a long wall costs no more per metre than a short one. */
  const near = (u) => { const k = Math.floor(u / span); return [bins[k - 1], bins[k], bins[k + 1]]; };
  const set = (u, v, radius) => {
    const stone = { u, v, r: radius };
    stones.push(stone);
    bins[Math.floor(u / span)].push(stone);
  };
  for (let row = 0; row < rows; row++) for (let u = -largest * random(), k = 0; u < e.len; k++) {
    const wide = largest * 2 * WIDE * mix(0.62, 1.12, random()), middle = u + wide / 2, tall = (top(Math.min(e.len, Math.max(0, middle))) - low(Math.min(e.len, Math.max(0, middle)))) / rows;
    // Where the bank runs out there is room for fewer courses.
    if (middle > 0 && middle < e.len && tall * (row + 0.5) > largest * 0.5 * row) set(middle, low(middle) + tall * (row + 0.5 + 0.12 * (random() - 0.5)), wide / 2 / WIDE);
    u += wide;
  }
  for (const [size, share] of rows ? [[0.42, 24], [0.24, 40]] : [[1, 7], [0.68, 16], [0.42, 24], [0.24, 40]]) {
    const r = size * largest;
    for (let k = 0; k < Math.ceil((e.len / r) * share); k++) {
      const u = random() * e.len;
      const v = mix(low(u), top(u), random());
      const radius = r * mix(0.8, 1.2, random());
      if (rows && v > top(u) - 0.8 * largest) continue; // the crest is made of big blocks only
      if (near(u).some((bin) => bin?.some((s) => Math.hypot((s.u - u) / WIDE, s.v - v) <= (s.r + radius) * 0.86))) continue;
      set(u, v, radius);
    }
  }
  const from = e.at(0, 0);
  const to = e.at(0.1, 0);
  const out = e.at(0, 0, 0.1);
  const flip = (to[2] - from[2]) * (out[0] - from[0]) - (to[0] - from[0]) * (out[2] - from[2]) > 0;
  const place = (u, v, d) => e.at(Math.max(0, Math.min(e.len, u)), v, d - (v - low(Math.max(0, Math.min(e.len, u)))) * batter);
  const bed = color(0x4a4437);
  const steps = Math.max(2, Math.ceil(e.len / 0.7));
  for (let i = 0; i < steps; i++) {
    const u0 = (e.len * i) / steps;
    const u1 = (e.len * (i + 1)) / steps;
    const quad = [place(u0, low(u0), -0.2), place(u1, low(u1), -0.2), place(u1, top(u1) - 0.12, -0.2), place(u0, top(u0) - 0.12, -0.2)];
    batches.rock.quad(...(flip ? quad.reverse() : quad), bed);
  }
  for (const s of stones) {
    const slope = (top(Math.min(e.len, s.u + 0.2)) - top(Math.max(0, s.u - 0.2))) / 0.4;
    const crest = top(s.u) - slope * s.u + (random() - (rows ? 0.6 : 0.35)) * 0.2;
    const reach = 2.4 * largest;
    let cell = [[Math.max(0, s.u - reach), low(s.u)], [Math.min(e.len, s.u + reach), low(s.u)], [Math.min(e.len, s.u + reach), s.v + reach], [Math.max(0, s.u - reach), s.v + reach]];
    cell = clipCell(cell, -slope, 1, crest);
    for (const o of near(s.u).flatMap((bin) => bin ?? [])) {
      if (o === s || Math.abs(o.u - s.u) > reach * 2 || Math.abs(o.v - s.v) > reach * 2 || cell.length < 3) continue;
      const du = (o.u - s.u) / WIDE / WIDE;
      const dv = o.v - s.v;
      const length = du * (o.u - s.u) + dv * dv;
      const share = (length + s.r * s.r - o.r * o.r) / 2;
      cell = clipCell(cell, du, dv, share + du * s.u + dv * s.v);
    }
    if (cell.length < 3) continue;
    const cu = cell.reduce((sum, p) => sum + p[0], 0) / cell.length;
    const cv = cell.reduce((sum, p) => sum + p[1], 0) / cell.length;
    const mean = cell.reduce((sum, p) => sum + Math.hypot(p[0] - cu, p[1] - cv), 0) / cell.length;
    if (mean < least) continue;
    // Corners knocked off, joints open by a few centimetres.
    const shrink = 1 - (rows ? mix(0.008, 0.025, random()) : mix(0.015, 0.05, random())) / mean;
    const ring = cell.flatMap((p, i) => {
      const before = cell[(i + cell.length - 1) % cell.length];
      const after = cell[(i + 1) % cell.length];
      const cut = rows ? mix(0.05, 0.17, random()) : mix(0.1, 0.26, random());
      return [before, after].map((q) => [mix(p[0], q[0], cut) - cu, mix(p[1], q[1], cut) - cv].map((x) => x * shrink));
    });
    const bulge = 0.05 + mean * mix(0.18, 0.34, random());
    const tilt = [(random() - 0.5) * 0.24, (random() - 0.5) * 0.24];
    const heart = [(random() - 0.5) * mean * 0.4, (random() - 0.5) * mean * 0.4];
    const depth = (random() - 0.5) * 0.12;
    const point = ([u, v], d) => place(cu + u, cv + v, depth + d);
    const rings = [
      ring.map((p) => point([p[0] * 0.92, p[1] * 0.92], -thick)),
      ring.map((p) => point(p, -0.04)),
      ring.map((p) => {
        const k = rows ? mix(0.84, 0.94, random()) : mix(0.76, 0.88, random());
        return point([p[0] * k, p[1] * k], bulge * mix(0.9, 1, random()) + p[0] * tilt[0] + p[1] * tilt[1]);
      }),
    ];
    const centre = point(heart, bulge * 1.04 + heart[0] * tilt[0] + heart[1] * tilt[1]);
    const vertices = [];
    const add = (...corners) => vertices.push(...(flip ? corners.reverse() : corners).flat());
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      for (let k = 0; k < 2; k++) {
        add(rings[k][i], rings[k][j], rings[k + 1][j]);
        add(rings[k][i], rings[k + 1][j], rings[k + 1][i]);
      }
      add(rings[2][i], rings[2][j], centre);
    }
    let geometry = new T.BufferGeometry();
    geometry.setAttribute("position", new T.BufferAttribute(new Float32Array(vertices), 3));
    geometry = toCreasedNormals(geometry, 0.5);
    const { position } = geometry.attributes;
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      uv[i * 2] = position.getX(i) * 0.4 + position.getZ(i) * 0.3;
      uv[i * 2 + 1] = position.getY(i) * 0.4;
    }
    geometry.setAttribute("uv", new T.BufferAttribute(uv, 2));
    const hue = random();
    batches.rock.geometry(geometry, IDENTITY, color(shade).multiplyScalar(mix(0.72, 1.12, random())).multiply(hue < 0.55 ? COOL : hue > 0.76 ? OCHRE : NEUTRAL));
  }
}

/**
 * Schist laid bare where a road was cut into the bank: one broken surface, whose facets lie along oblique beds and stand
 * out by their own depth. `low` and `top` give the levels at u; the face starts `out` metres before the line and leans
 * back by `batter` metres per metre; it dives under the soil at its ragged crest, at its ends and in the hollows.
 */
export function schistFace(e, low, top, { shade = 0xa8a294, seed = 1, dip = 0.5, batter = 0.34, out = 0.1, proud = 0.2, cell = 0.075 } = {}) {
  const { batches } = getBuildingContext(), hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + (k + seed) * 74.7) * 43758.5453; return s - Math.floor(s); };
  const cos = Math.cos(dip), sin = Math.sin(dip);
  /** Facet that holds (u, v): the nearest of scattered hearts, the beds being `long` times longer than thick. */
  const facet = (u, v, size, long, k) => {
    const x = (u * cos + v * sin) / (size * long), y = (v * cos - u * sin) / size;
    let best = null, near = Infinity;
    for (let i = Math.floor(x) - 1; i <= Math.floor(x) + 1; i++) for (let j = Math.floor(y) - 1; j <= Math.floor(y) + 1; j++) {
      const dx = x - i - 0.15 - 0.7 * hash(i, j, k), dy = y - j - 0.15 - 0.7 * hash(i, j, k + 1), d = dx * dx + dy * dy;
      if (d < near) [near, best] = [d, [i, j, dx, dy]];
    }
    const [i, j, dx, dy] = best;
    return { depth: hash(i, j, k + 2) - 0.5 + (hash(i, j, k + 3) - 0.5) * dx * 0.9 + (hash(i, j, k + 4) - 0.75) * dy * 0.9, tone: hash(i, j, k + 5) };
  };
  const soft = (u, v, k) => { const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g); return mix(mix(hash(i, j, k), hash(i + 1, j, k), a), mix(hash(i, j + 1, k), hash(i + 1, j + 1, k), a), b); };
  const high = Math.max(...Array.from({ length: 17 }, (_, i) => top((e.len * i) / 16) - low((e.len * i) / 16)));
  const n = Math.round(e.len / cell), m = Math.round(high / cell), grid = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const at = (e.len * i) / n, foot = low(at), tall = top(at) - foot, u = Math.min(e.len, Math.max(0, at + cell * 0.5 * (hash(i, j, 20) - 0.5) * (i % n ? 1 : 0))), h = (tall * (j + 0.5 * (hash(i, j, 21) - 0.5))) / m;
    const big = facet(u, h, 0.24, 2.4, 30), small = facet(u, h, 0.1, 1.9, 40), shown = soft(u * 1.1, h * 1.7, 50) * 0.6 + soft(u * 3.1, h * 3.7, 51) * 0.4;
    const crest = tall * (0.72 + 0.28 * soft(u * 1.6, 0, 52)) - h, cover = Math.min((shown - 0.3) * 1.6, crest * 1.1, Math.min(u, e.len - u) * 0.5 - 0.05);
    const depth = Math.min(0.08 + proud * big.depth + proud * 0.42 * small.depth, cover);
    grid.push({ at: e.at(u, foot + h, out + depth - h * batter), buried: cover < -0.12, tone: 0.65 * big.tone + 0.35 * small.tone, hue: big.tone });
  }
  const a = e.at(0, 0), ahead = e.at(0.1, 0), seen = e.at(0, 0, 0.1), flip = (ahead[2] - a[2]) * (seen[0] - a[0]) - (ahead[0] - a[0]) * (seen[2] - a[2]) > 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [p, q, r, s] = [grid[i * (m + 1) + j], grid[(i + 1) * (m + 1) + j], grid[(i + 1) * (m + 1) + j + 1], grid[i * (m + 1) + j + 1]];
    for (const three of (i + j) % 2 ? [[p, q, r], [p, r, s]] : [[p, q, s], [q, r, s]]) {
      if (three.every((v) => v.buried)) continue;
      const tint = color(shade).multiplyScalar(mix(0.66, 1.16, three[0].tone)).multiply(three[0].hue < 0.45 ? COOL : three[0].hue > 0.8 ? OCHRE : NEUTRAL);
      const corners = (flip ? [...three].reverse() : three).map((v) => v.at);
      batches.rock.tri(...corners, tint, corners.map((v) => [(v[0] + v[2]) * 0.7, v[1] * 0.9 + (v[2] - v[0]) * 0.2]));
    }
  }
}

/** One block of rock, half sizes sx, sy, sz. */
export function rock(x, y, z, sx, sy, sz, yaw, shade, pick = Math.abs(x * 7.3 + y * 11.1 + z * 5.7)) {
  // Gneiss, schist and quartzite: from blue grey to rust-stained beige.
  const hue = Math.abs(Math.sin(pick * 91.7));
  shade = color(shade).multiply(hue < 0.4 ? COOL : hue > 0.78 ? RUST : NEUTRAL);
  const geometry = Math.min(sx, sy, sz) > 0.13 ? boulderGeometry : blockGeometry;
  object(geometry(Math.floor(pick * 13.7) % BLOCKS), "rock", x, y, z, sx, sy, sz, yaw, shade);
}

/** Uneven flat stones laid on top of a wall: `top(u)` is the level of the wall, `d` the middle of its thickness. */
export function copingStones(e, from, to, top, d, width, shade, seed) {
  const random = seedRandom(seed);
  let u = from;
  while (u < to - 0.08) {
    const length = Math.min(mix(0.24, 0.62, random()), to - u);
    const high = mix(0.035, 0.075, random());
    const at = u + length / 2;
    const [x, y, z] = e.at(at, top(at) + high * 0.45, d + (random() - 0.5) * 0.05);
    rock(x, y, z, length * 0.54, high, width * mix(0.46, 0.60, random()), e.yaw + (random() - 0.5) * 0.16,
      color(shade).multiplyScalar(mix(0.74, 1.16, random())), random() * 50);
    u += length;
  }
}

/** Low wall along a line, corners mitred: two faces, a flat top, both ends; from `foot` under the ground or from `base`. */
export function renderedWall(line, { width, topAt, shade, foot = 0.35, material = "aged", base = null }) {
  const { batches } = getBuildingContext(), batch = batches[material] ?? batches.plaster, tone = color(shade);
  const unit = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  let run = 0;
  const cuts = line.map((p, k) => {
    const before = unit(line[Math.max(0, k - 1)], line[Math.max(1, k)]), after = unit(line[Math.min(k, line.length - 2)], line[Math.min(k + 1, line.length - 1)]);
    const n = [-(before[1] + after[1]), before[0] + after[0]], s = width / (n[0] * n[0] + n[1] * n[1]), top = topAt(...p), low = base ? base(...p) : ground(...p) - foot;
    if (k) run += Math.hypot(p[0] - line[k - 1][0], p[1] - line[k - 1][1]);
    const side = (d) => [p[0] + n[0] * s * d, p[1] + n[1] * s * d];
    return { left: side(1), right: side(-1), top, low, run };
  });
  // Turned outwards: the shadows of the light profiles are read along the normal, a face turned inwards stays in the shade.
  const face = (p, q, a, b, u0, u1) => batch.quad([q[0], b.low, q[1]], [p[0], a.low, p[1]], [p[0], a.top, p[1]], [q[0], b.top, q[1]], tone, [[u1, b.low], [u0, a.low], [u0, a.top], [u1, b.top]]);
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]];
    face(b.left, a.left, b, a, -b.run, -a.run);
    face(a.right, b.right, a, b, a.run, b.run);
    const at = ([x, z], y) => [x, y, z];
    batch.quad(at(a.left, a.top), at(b.left, b.top), at(b.right, b.top), at(a.right, a.top), tone, [[a.run, 0], [b.run, 0], [b.run, width], [a.run, width]]);
  }
  const [first, last] = [cuts[0], cuts.at(-1)];
  face(first.left, first.right, first, first, 0, width);
  face(last.right, last.left, last, last, 0, width);
}

/** Free-standing stone wall along a line: both faces and an uneven coping, or a flat mortar top in the colour `flat`. */
export function rubbleWall(line, { height, width = 0.42, material = "stone", shade = 0xa49f93, cap = 0xaaa598, seed = 1, topAt = null, flat = null }) {
  // Both faces run up to the line that halves the angle of each bend: no gap outside it, no overlap inside.
  const heading = (i) => Math.atan2(line[i][1] - line[i - 1][1], line[i][0] - line[i - 1][0]);
  const mitre = (i) => {
    if (i < 2 || i >= line.length + 1) return 0;
    const turn = heading(i) - heading(i - 1);
    return Math.tan(Math.atan2(Math.sin(turn), Math.cos(turn)) / 2) * (width / 2);
  };
  for (let i = 1; i < line.length; i++) {
    const m0 = mitre(i), m1 = i + 1 < line.length ? mitre(i + 1) : 0;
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
        const s = e === front ? 1 : -1, a1 = j ? a : -s * m0, b1 = j < n - 1 ? b : len + s * m1;
        facadePanel(e, material, a1, b1, foot(a), foot(b), top(a), top(b), color(shade), width / 2);
      }
      if (flat !== null) {
        const { batches } = getBuildingContext(), first = j ? 0 : m0, last = j < n - 1 ? 0 : m1, half = width / 2;
        batches.aged.quad(front.at(a + first, top(a), -half), front.at(b - last, top(b), -half), front.at(b + last, top(b), half), front.at(a - first, top(a), half), color(flat), [[a, 0], [b, 0], [b, width], [a, width]]);
      }
    }
    for (const [u, sign] of [[0, -1], [len, 1]]) {
      if (sign < 0 ? i > 1 : i < line.length - 1) continue;
      const p = front.at(u, 0, width / 2);
      const q = front.at(u, 0, -width / 2);
      const { batches } = getBuildingContext();
      const low = Math.min(ground(p[0], p[2]), ground(q[0], q[2])) - 0.2;
      const quad = [[p[0], low, p[2]], [q[0], low, q[2]], [q[0], top(u), q[2]], [p[0], top(u), p[2]]];
      if (sign > 0) quad.reverse();
      (batches.masonry ?? batches.stone).quad(...quad, color(shade));
    }
    if (flat === null) copingStones(front, -0.05, len + 0.05, top, 0, width, cap, seed * 101 + i);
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
  const quad = (p, q, r, s, c4) => (flip ? batches.stone.quad(q, p, s, r, c4) : batches.stone.quad(p, q, r, s, c4));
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

/** Part of a polygon on the side of `middle` of the line through (mx, mz) square to (nx, nz). */
export const cutBy = (polygon, mx, mz, nx, nz) => polygon.flatMap((p, k) => {
  const q = polygon[(k + 1) % polygon.length], a = (p[0] - mx) * nx + (p[1] - mz) * nz, b = (q[0] - mx) * nx + (q[1] - mz) * nz;
  const cross = a * b < 0 ? [[p[0] + ((q[0] - p[0]) * a) / (a - b), p[1] + ((q[1] - p[1]) * a) / (a - b)]] : [];
  return a <= 0 ? [p, ...cross] : cross;
});

/**
 * Flagstones of any shape laid inside an outline, at one `level` or on a slope given as level(x, z): every stone is a cell of the nearest of its scattered centres,
 * its joint the ring between that cell and the stone. One skin, nothing laid over anything. `place`: where a point (x, level, z) of the paving goes, for a facing on
 * a wall; `frame`: outline whose stones are shared by the pieces of one facing cut round its openings.
 */
export function crazyPaving(outline, level, { size = 0.6, joint = 0.018, tones, mortar, material = "aged", seed = 1, place = (x, y, z) => [x, y, z], frame = outline }) {
  const { batches } = getBuildingContext(), batch = batches[material] ?? batches.plaster, random = seedRandom(9100 + seed * 17), grout = color(mortar), height = typeof level === "function" ? level : () => level;
  const xs = frame.map((p) => p[0]), zs = frame.map((p) => p[1]), x0 = Math.min(...xs) - size, z0 = Math.min(...zs) - size, columns = Math.ceil((Math.max(...xs) - x0) / size) + 2, rows = Math.ceil((Math.max(...zs) - z0) / size) + 2;
  const centres = Array.from({ length: columns * rows }, (_, k) => [x0 + ((k % columns) + 0.08 + 0.84 * random()) * size, z0 + (Math.floor(k / columns) + 0.08 + 0.84 * random()) * size]);
  const area = (polygon) => polygon.reduce((sum, p, k) => { const q = polygon[(k + 1) % polygon.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
  const lay = (contour, holes, tone, turn, sunk = 0) => {
    const flat = [...contour, ...holes.flat()], c = Math.cos(turn), s = Math.sin(turn);
    for (const face of T.ShapeUtils.triangulateShape(contour.map((p) => new T.Vector2(...p)), holes.map((hole) => hole.map((p) => new T.Vector2(...p))))) {
      const [a, b, d] = face.map((k) => flat[k]), up = (b[1] - a[1]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[1] - a[1]) > 0, order = up ? [a, b, d] : [a, d, b];
      batch.tri(...order.map(([x, z]) => place(x, height(x, z) - sunk, z)), tone, order.map(([x, z]) => [(x * c - z * s) * 0.44 + turn, (x * s + z * c) * 0.44]));
    }
  };
  centres.forEach(([x, z], k) => {
    const column = k % columns, row = Math.floor(k / columns), far = size * 2;
    let cell = [[x - far, z - far], [x + far, z - far], [x + far, z + far], [x - far, z + far]], stone = cell;
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      if ((!i && !j) || column + i < 0 || column + i >= columns || row + j < 0 || row + j >= rows) continue;
      const other = centres[(row + j) * columns + column + i], nx = other[0] - x, nz = other[1] - z, l = Math.hypot(nx, nz), inset = joint / 2 / l;
      cell = cutBy(cell, (x + other[0]) / 2, (z + other[1]) / 2, nx, nz);
      stone = cutBy(stone, (x + other[0]) / 2 - nx * inset, (z + other[1]) / 2 - nz * inset, nx, nz);
    }
    const clip = (polygon) => T.ShapeUtils.isClockWise(polygon.map((p) => new T.Vector2(...p))) ? polygon.slice().reverse() : polygon;
    const within = (region) => clip(region).reduce((left, p, n, ring) => { const q = ring[(n + 1) % ring.length]; return cutBy(left, p[0], p[1], q[1] - p[1], p[0] - q[0]); }, outline);
    const whole = cell.every(([px, pz]) => inside(outline, px, pz)), slab = whole ? stone : within(stone);
    if (slab.length < 3 || Math.abs(area(slab)) < 0.004) return;
    const tone = color(tones[Math.floor(random() * tones.length)]).multiplyScalar(0.9 + 0.2 * random());
    lay(slab, [], tone, random() * 6);
    // Along the edge the mortar is a bed a little lower, for lack of a ring.
    if (whole) lay(cell, [stone], grout, 0);
    else lay(within(cell), [], grout, 0, 0.012);
  });
}

function inside(polygon, x, z) {
  let odd = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [a, b] = [polygon[i], polygon[j]];
    if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) odd = !odd;
  }
  return odd;
}

/**
 * Roof slope of rough stone slabs laid in overlapping courses, from the eave `a`-`b` to its upper edge `d`-`c`: each slab has its own width, its broken lower edge
 * and its thickness.
 */
export function stoneSlabs([a, b, c, d], shade, { gauge = 0.16, thick = 0.035, seed = 1 } = {}) {
  const { batches } = getBuildingContext(), batch = batches.rock, random = seedRandom(7300 + seed * 31), V = (p) => new T.Vector3(...p), [A, B, C, D] = [a, b, c, d].map(V);
  const up = B.clone().sub(A).cross(D.clone().sub(A)).normalize(), long = A.distanceTo(B), deep = A.distanceTo(D), courses = Math.ceil(deep / gauge);
  if (up.y < 0) up.negate();
  const at = (s, t, h) => { const k = Math.min(1, t / deep); return A.clone().lerp(B, s / long).lerp(D.clone().lerp(C, s / long), k).addScaledVector(up, h).toArray(); };
  const facet = (points, tone, out) => { const [p, q, r] = points.map(V), n = q.clone().sub(p).cross(r.clone().sub(p)), list = n.dot(out) < 0 ? points.slice().reverse() : points, uv = list.map(([x, y, z]) => [(x + y) * 0.6, z * 0.6]); for (let k = 1; k + 1 < list.length; k++) batch.tri(list[0], list[k], list[k + 1], tone, [uv[0], uv[k], uv[k + 1]]); };
  const down = A.clone().sub(D).normalize(), along = B.clone().sub(A).normalize();
  for (let k = 0; k < courses; k++) {
    for (let s = -0.03 - 0.2 * random(); s < long; ) {
      const wide = 0.26 + 0.42 * random(), s0 = Math.max(-0.03, s) + 0.004, s1 = Math.min(long + 0.03, s + wide), t = k * gauge - 0.03 * random(), top = Math.min(deep, t + gauge * 1.7), h = thick * (1.55 + 0.5 * random()), tone = color(shade).multiplyScalar(0.72 + 0.5 * random());
      s += wide;
      if (s1 - s0 < 0.05 || top - t < 0.04) continue;
      const lower = [[s0, t + 0.045 * random()], [mix(s0, s1, 0.3 + 0.4 * random()), t], [s1, t + 0.045 * random()]], high = lower.map(([x, y]) => at(x, y, h)), low = lower.map(([x, y]) => at(x, y, h - thick)), rear = [at(s1, top, thick * 0.6), at(s0, top, thick * 0.6)];
      facet([...high, ...rear], tone, up);
      for (const i of [0, 1]) facet([low[i], low[i + 1], high[i + 1], high[i]], tone, down);
      facet([low[2], rear[0], high[2]], tone, along);
      facet([low[0], rear[1], high[0]], tone, along.clone().negate());
    }
  }
}

/**
 * Facing of squared rubble, as masons lay it: stones of every size fitted together in a skin without overlap, a little proud of their mortar. The face is
 * `length` long, from `low(s)` to `high`; `place(s, y, out)` gives the point at the distance s along it, `out` in front of the mortar. `module`: smallest stone.
 * `holes`: openings { s0, s1, y0, y1 }, set here to the nearest joints; `crest(s)`: top of a face that does not end level.
 */
export function squaredRubble({ length, low, high, place, tones, mortar, module = [0.14, 0.11], joint = 0.02, proud = 0.022, material = "rock", seed = 1, holes = [], crest = null }) {
  const { batches } = getBuildingContext(), batch = batches[material] ?? batches.plaster, random = seedRandom(7300 + seed * 31), grout = color(mortar);
  const columns = Math.max(1, Math.round(length / module[0])), wide = length / columns, depths = Array.from({ length: columns + 1 }, (_, k) => low(k * wide)), rows = Math.ceil((high - Math.min(...depths)) / module[1]);
  // Nodes shared by the stones round them: the skin has no gap, the joints wander.
  const nodes = Array.from({ length: (columns + 1) * (rows + 1) }, (_, n) => {
    const c = n % (columns + 1), r = Math.floor(n / (columns + 1)), dx = (random() - 0.5) * 0.36, dy = (random() - 0.5) * 0.4;
    return [(c + (c && c < columns ? dx : 0)) * wide, high - (r + (r ? dy : 0)) * module[1]];
  }), node = (c, r) => nodes[r * (columns + 1) + c], taken = new Uint8Array(columns * rows), free = (c, r) => c < columns && r < rows && !taken[r * columns + c];
  const buried = (c, r) => high - r * module[1] < Math.min(depths[c], depths[c + 1]);
  for (const hole of holes) {
    const c0 = Math.round(hole.s0 / wide), c1 = Math.max(c0 + 1, Math.round(hole.s1 / wide)), r0 = Math.max(0, Math.round((high - hole.y1) / module[1])), r1 = Math.min(rows, Math.max(r0 + 1, Math.round((high - hole.y0) / module[1])));
    Object.assign(hole, { s0: c0 * wide, s1: c1 * wide, y1: high - r0 * module[1], y0: high - r1 * module[1] });
    for (let r = r0; r <= r1; r++) for (const c of [c0, c1]) node(c, r)[0] = c * wide;
    for (let c = c0; c <= c1; c++) for (const r of [r0, r1]) node(c, r)[1] = high - r * module[1];
    for (let r = r0; r < r1; r++) for (let c = c0; c < c1; c++) taken[r * columns + c] = 1;
  }
  if (crest) {
    for (const p of nodes) p[1] = Math.min(p[1], crest(p[0]));
    for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) if (Math.max(crest(c * wide), crest((c + 1) * wide)) < high - (r + 0.94) * module[1]) taken[r * columns + c] = 1;
  }
  for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) {
    if (!free(c, r) || buried(c, r)) continue;
    const pick = random(), most = pick < 0.12 ? [5, 4] : pick < 0.5 ? [4, 2] : pick < 0.8 ? [3, 1] : [2, 2], want = [1 + Math.ceil(random() * (most[0] - 1)), 1 + Math.floor(random() * most[1])];
    let w = 1, h = 1;
    while (w < want[0] && free(c + w, r)) w++;
    while (h < want[1] && r + h < rows) h++;
    for (let i = 0; i < h; i++) for (let k = 0; k < w; k++) taken[(r + i) * columns + c + k] = 1;
    const edge = [];
    for (let k = 0; k < w; k++) edge.push([c + k, r, 0, -1, !k]);
    for (let k = 0; k < h; k++) edge.push([c + w, r + k, -1, 0, !k]);
    for (let k = w; k > 0; k--) edge.push([c + k, r + h, 0, 1, k === w]);
    for (let k = h; k > 0; k--) edge.push([c, r + k, 1, 0, k === h]);
    const outer = edge.map(([i, j]) => node(i, j)), centre = [0, 1].map((a) => outer.reduce((sum, p) => sum + p[a], 0) / outer.length), half = joint / 2;
    // Corners knocked off, sides set back by half a joint.
    const inner = edge.map(([, , nx, ny, corner], k) => {
      const [x, y] = outer[k];
      if (!corner) return [x + nx * half, y + ny * half];
      const d = [centre[0] - x, centre[1] - y], l = Math.hypot(...d), cut = half * 1.5 + 0.022 * random();
      return [x + Math.sign(d[0]) * half + (d[0] / l) * cut * 0.5, y + Math.sign(d[1]) * half + (d[1] / l) * cut * 0.5];
    });
    const tone = color(tones[Math.floor(random() * tones.length)]).multiplyScalar(0.86 + 0.28 * random()), turn = random() * 6, [cs, sn] = [Math.cos(turn), Math.sin(turn)], front = proud * (0.6 + 0.8 * random());
    const uv = ([x, y]) => [(x * cs - y * sn) * 0.44 + turn, (x * sn + y * cs) * 0.44], face = (a, b, d, shade) => batch.tri(place(...a), place(...b), place(...d), shade, [a, b, d].map(uv));
    for (let k = 0; k < outer.length; k++) {
      const n = (k + 1) % outer.length, [a, b, p, q] = [[...outer[k], 0], [...outer[n], 0], [...inner[k], front], [...inner[n], front]];
      face(a, q, b, grout);
      face(a, p, q, grout);
      // A stone cut by the crest may fold on itself: the turned side is left out.
      if ((p[0] - centre[0]) * (q[1] - centre[1]) - (p[1] - centre[1]) * (q[0] - centre[0]) < 0) face([...centre, front * 1.35], q, p, tone);
    }
  }
}

/** Part of the convex outline `ring` on the side of the point [px, py] towards which [nx, ny] looks. */
function clipped(ring, px, py, nx, ny) {
  const out = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny;
    if (da >= 0) out.push(a);
    if (da >= 0 !== db >= 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
}

/** Outline with its corners worn round: each side keeps its middle, two chords replace each corner. */
function worn(ring, random) {
  return ring.flatMap((p, i) => {
    const a = ring[(i + ring.length - 1) % ring.length], b = ring[(i + 1) % ring.length], cut = 0.1 + 0.2 * random();
    const from = [mix(p[0], a[0], cut), mix(p[1], a[1], cut)], to = [mix(p[0], b[0], cut), mix(p[1], b[1], cut)], tip = [(from[0] + to[0]) / 4 + p[0] / 2, (from[1] + to[1]) / 4 + p[1] / 2];
    return [from, tip, to];
  });
}

/**
 * Retaining wall of rubble in lime along `line` ([x, z, top], its face on the right hand of the way): `material` and `shade` of its stones. Its crest is
 * bedded in the same lime, uneven by `worn` metres; the earth behind is brought up to it by `wallBanks` (world/wallBanks.js).
 */
export function limeWall(line, { seed = 1, thick = 0.36, material = "stone", shade = 0xe0d8c6, mortar = 0xcfc8b8, worn: loss = 0.012 } = {}) {
  const { batches } = getBuildingContext(), legs = line.slice(1).map((b, i) => ({ a: line[i], b, len: Math.hypot(b[0] - line[i][0], b[1] - line[i][1]) }));
  let from = 0;
  for (const leg of legs) { leg.from = from; from += leg.len; leg.d = [(leg.b[0] - leg.a[0]) / leg.len, (leg.b[1] - leg.a[1]) / leg.len]; }
  const legAt = (s) => legs.find((leg) => s <= leg.from + leg.len + 1e-6) ?? legs.at(-1);
  // At an angle both legs meet on its bisector: no gap opens in the crest.
  const mitre = (k) => { const [p, q] = [legs[k - 1].d, legs[k].d], m = [-p[1] - q[1], p[0] + q[0]], f = 1 + p[0] * q[0] + p[1] * q[1]; return [m[0] / f, m[1] / f]; };
  const point = (s, out) => { const g = legAt(s), t = s - g.from, k = legs.findIndex((leg, n) => n > 0 && Math.abs(leg.from - s) < 1e-6); if (k > 0) { const [x, z] = mitre(k), a = legs[k].a; return [a[0] + x * out, a[1] + z * out]; } return [g.a[0] + g.d[0] * t - g.d[1] * out, g.a[1] + g.d[1] * t + g.d[0] * out]; };
  const top = (s) => { const g = legAt(s); return mix(g.a[2], g.b[2], (s - g.from) / g.len) + loss * (Math.sin(s * 3.1 + seed) + 0.6 * Math.sin(s * 7.3 + 2 * seed)); };
  for (const leg of legs) {
    const face = segment(leg.a, leg.b, -1), n = Math.max(1, Math.ceil(leg.len / 0.6)), foot = (u) => ground(...point(leg.from + u, 0.25)) - 0.12, edge = (u) => top(leg.from + Math.min(u, leg.len - 1e-3));
    for (let k = 0; k < n; k++) { const [u, v] = [(leg.len * k) / n, (leg.len * (k + 1)) / n]; facadePanel(face, material, u, v, foot(u), foot(v), edge(u), edge(v), color(shade)); }
  }
  // Past an angle the first joint waits for the inner corner, or the crest would fold back on itself.
  const reach = (k, way) => { if (k < 1 || k >= legs.length) return 0; const [x, z] = mitre(k), { d } = legs[way > 0 ? k : k - 1]; return Math.max(0, -way * thick * (x * d[0] + z * d[1])); };
  const cuts = legs.flatMap((leg, k) => {
    const a = reach(k, 1), b = leg.len - reach(k + 1, -1), n = Math.max(1, Math.round((b - a) / 0.3));
    return b - a < 0.05 ? [leg.from] : [leg.from, ...Array.from({ length: n + 1 }, (_, i) => leg.from + mix(a, b, i / n))].filter((s, i, all) => (!i || s - all[i - 1] > 0.02) && s < leg.from + leg.len - 0.02);
  });
  for (const [k, s] of cuts.entries()) {
    const q = cuts[k + 1] ?? from, corners = [[s, 0.012], [q, 0.012], [q, -thick], [s, -thick]].map(([t, out]) => { const [x, z] = point(t, out); return [x, top(t) + (out < 0 ? 0.015 : 0), z]; });
    const tone = color(mortar).multiplyScalar(0.84 + 0.1 * noise(s * 3.3)), uv = [[s, 0], [q, 0], [q, thick], [s, thick]];
    topTri(batches.aged, corners[0], corners[1], corners[2], tone, [uv[0], uv[1], uv[2]]);
    topTri(batches.aged, corners[0], corners[2], corners[3], tone, [uv[0], uv[2], uv[3]]);
  }
  for (const [s, side] of [[0, 1], [from, -1]]) {
    const p = point(s, 0), low = ground(...p) - 0.3;
    facadePanel(segment(p, point(s, -thick), side), "aged", 0, thick, low, low, top(s), top(s), color(mortar));
  }
}

/**
 * Rubble laid in mortar, stone by stone: irregular blocks wider than high, each a little proud of a wide joint. The face is `length` long, from `low(s)` to
 * `high(s)`; `place(s, y, out)` gives the point at the distance s along it, `out` in front of the mortar. A stone met by one of the `corners` (distances
 * along the face) turns round it: the two sides of an angle show the same stone, as in a real wall. `size`: mean width and height of a stone.
 */
export function mortaredRubble({ length, low, high, place, tones, mortar, corners = [], size = [0.3, 0.19], joint = 0.034, proud = 0.026, material = "rock", seed = 1 }) {
  const { batches } = getBuildingContext(), batch = batches[material] ?? batches.plaster, random = seedRandom(8100 + seed * 53), [w, h] = size;
  const steps = Math.max(2, Math.ceil(length / 0.12)), levels = Array.from({ length: steps + 1 }, (_, k) => (length * k) / steps), base = Math.min(...levels.map(low)), top = Math.max(...levels.map(high));
  const cuts = [0, ...corners, length].filter((s, i, all) => i === 0 || s - all[i - 1] > 0.01);
  const flat = (a, b, c, shade, uv) => batch.tri(a, b, c, shade, uv);
  // Bed of mortar, bent at each corner.
  const bed = mortar === undefined ? null : color(mortar), marks = [...new Set([...cuts, ...levels])].sort((p, q) => p - q);
  if (bed) for (let k = 1; k < marks.length; k++) {
    const [p, q] = [marks[k - 1], marks[k]], ring = [[p, low(p)], [q, low(q)], [q, high(q)], [p, high(p)]], points = ring.map(([s, y]) => place(s, y, 0)), uv = ring.map(([s, y]) => [s * 0.44, y * 0.44]);
    (batches.aged ?? batch).quad(...points, bed, uv);
  }
  // Courses of unequal stones, each shifted against the one below.
  const seeds = [], rows = Math.max(1, Math.round((top - base) / h)), thick = Array.from({ length: rows }, () => (rows > 2 ? 0.6 + 0.9 * random() : 1)), all = thick.reduce((sum, v) => sum + v, 0) / (top - base), levelsUp = thick.reduce((list, v) => [...list, list.at(-1) + v / all], [base]);
  for (let r = -1; r <= rows; r++) for (let s = -w * random(), y0 = levelsUp[r] ?? (r < 0 ? base - h : top), tall = (levelsUp[r + 1] ?? top + h) - y0; s < length + w; ) {
    const wide = w * (0.45 + 1.15 * random());
    seeds.push([s + wide / 2, y0 + tall * (0.5 + 0.42 * (random() - 0.5)), wide]);
    s += wide;
  }
  const squash = w / h;
  for (const [i, [s, y, wide]] of seeds.entries()) {
    if (s < -0.02 || s > length + 0.02) continue;
    let ring = [[s - w, y - h * 1.5], [s + w, y - h * 1.5], [s + w, y + h * 1.5], [s - w, y + h * 1.5]];
    for (const [j, [t, v, other]] of seeds.entries()) {
      if (j === i || Math.abs(t - s) > 2.6 * w || Math.abs(v - y) > 3 * h) continue;
      // Halfway in a space where stones are as high as wide; a wider neighbour takes more room.
      const dx = t - s, dy = (v - y) * squash, l = Math.hypot(dx, dy) || 1, share = 0.5 + 0.18 * ((wide - other) / (wide + other)), back = joint / 2;
      ring = clipped(ring, s + dx * share - (dx / l) * back, y + (v - y) * share - (dy / l) * back, -dx, -dy * squash);
      if (ring.length < 3) break;
    }
    if (ring.length < 3) continue;
    const under = low(Math.max(0, Math.min(length, s))) - 0.06, over = high(Math.max(0, Math.min(length, s))) - joint * 0.3;
    ring = clipped(clipped(clipped(clipped(ring, 0, over, 0, -1), 0, under, 0, 1), joint * 0.2, 0, 1, 0), length - joint * 0.2, 0, -1, 0);
    if (ring.length < 3) continue;
    const area = Math.abs(ring.reduce((sum, p, k) => { const q = ring[(k + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    if (area < 0.0035) continue;
    const round = worn(ring, random), tone = color(tones[Math.floor(random() * tones.length)]).multiplyScalar(0.84 + 0.32 * random()), turn = random() * 6, [cs, sn] = [Math.cos(turn), Math.sin(turn)], out = proud * (0.55 + 0.9 * random()), tilt = [(random() - 0.5) * 0.09, (random() - 0.5) * 0.09];
    const middle = [0, 1].map((a) => round.reduce((sum, p) => sum + p[a], 0) / round.length), face = ([a, b]) => out + (a - middle[0]) * tilt[0] + (b - middle[1]) * tilt[1];
    // The part of the stone on each side of a corner.
    for (let c = 1; c < cuts.length; c++) {
      let part = round;
      if (c > 1) part = clipped(part, cuts[c - 1], 0, 1, 0);
      if (c < cuts.length - 1) part = clipped(part, cuts[c], 0, -1, 0);
      if (part.length < 3) continue;
      const heart = [0, 1].map((a) => part.reduce((sum, p) => sum + p[a], 0) / part.length), onCut = (p) => cuts.slice(1, -1).some((v) => Math.abs(p[0] - v) < 1e-6), uv = ([a, b]) => [(a * cs - b * sn) * 0.44 + turn, (a * sn + b * cs) * 0.44];
      const inner = part.map((p) => { const d = [heart[0] - p[0], heart[1] - p[1]], l = Math.hypot(...d) || 1, k = Math.min(0.016, l * 0.4); return onCut(p) ? [p[0], p[1] + Math.sign(d[1]) * k * Math.min(1, Math.abs(d[1]) * 40)] : [p[0] + (d[0] / l) * k, p[1] + (d[1] / l) * k]; });
      for (let k = 0; k < part.length; k++) {
        const n = (k + 1) % part.length, [a, b, p, q] = [part[k], part[n], inner[k], inner[n]];
        flat(place(...inner[k], face(p)), place(...inner[n], face(q)), place(...heart, face(heart) + 0.004), tone, [p, q, heart].map(uv));
        if (onCut(a) && onCut(b)) continue;
        flat(place(...a, 0), place(...b, 0), place(...q, face(q)), tone, [a, b, q].map(uv));
        flat(place(...a, 0), place(...q, face(q)), place(...p, face(p)), tone, [a, q, p].map(uv));
      }
    }
  }
}
