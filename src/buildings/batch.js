import * as T from "three";
import { dropArray } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { joinCorners } from "./stoneCorners.js";

export const groundCoverBatches = new Set(["asphaltGround", "gravelGround", "washedGravel", "sandGround", "asphalt", "dirt"]);

// Static geometry: compute the culling sphere now, and on phones drop the JavaScript copy of each
// buffer once it has been uploaded (quality.releaseCpuCopies).
export function releaseOnUpload(geometry) {
  if (!quality.releaseCpuCopies) return geometry;
  if (!geometry.boundingSphere) geometry.computeBoundingSphere();
  for (const attribute of [...Object.values(geometry.attributes), geometry.index]) {
    (attribute?.data ?? attribute)?.onUpload(dropArray);
  }
  return geometry;
}

// Large static meshes are drawn as tiles. A tile is a geometry that shares the vertex buffers of the
// original mesh and draws part of its index: every triangle once, in its original order within the
// tile, so what is drawn does not change. The camera frustum (and the shadow camera's) can then skip
// the tiles out of view: the 5 m village-core terrain (764 k triangles) and the largest batches
// (455 k) were drawn whole even behind the camera. The tiles are the leaves of a quadtree over the
// triangle centres, split while a node holds more than TILE_TRIANGLES triangles and is wider than
// TILE_MIN metres.
export const TILE_TRIANGLES = 32768;
export const TILE_MIN = 96;

function buildTileFromLeaf(mesh, group, g, p, ix, ids, from, to) {
  const tri = ids.subarray(from, to);
  const out = new ix.constructor(tri.length * 3);
  let bx0 = Infinity;
  let by0 = Infinity;
  let bz0 = Infinity;
  let bx1 = -Infinity;
  let by1 = -Infinity;
  let bz1 = -Infinity;
  for (let k = 0; k < tri.length; k++) {
    const t3 = 3 * tri[k];
    const o3 = 3 * k;
    const i0 = ix[t3];
    const i1 = ix[t3 + 1];
    const i2 = ix[t3 + 2];
    out[o3] = i0;
    out[o3 + 1] = i1;
    out[o3 + 2] = i2;
    const q0 = 3 * i0;
    const q1 = 3 * i1;
    const q2 = 3 * i2;
    const x0v = p[q0];
    const y0v = p[q0 + 1];
    const z0v = p[q0 + 2];
    const x1v = p[q1];
    const y1v = p[q1 + 1];
    const z1v = p[q1 + 2];
    const x2v = p[q2];
    const y2v = p[q2 + 1];
    const z2v = p[q2 + 2];
    if (x0v < bx0) bx0 = x0v;
    if (x0v > bx1) bx1 = x0v;
    if (y0v < by0) by0 = y0v;
    if (y0v > by1) by1 = y0v;
    if (z0v < bz0) bz0 = z0v;
    if (z0v > bz1) bz1 = z0v;
    if (x1v < bx0) bx0 = x1v;
    if (x1v > bx1) bx1 = x1v;
    if (y1v < by0) by0 = y1v;
    if (y1v > by1) by1 = y1v;
    if (z1v < bz0) bz0 = z1v;
    if (z1v > bz1) bz1 = z1v;
    if (x2v < bx0) bx0 = x2v;
    if (x2v > bx1) bx1 = x2v;
    if (y2v < by0) by0 = y2v;
    if (y2v > by1) by1 = y2v;
    if (z2v < bz0) bz0 = z2v;
    if (z2v > bz1) bz1 = z2v;
  }
  const center = new T.Vector3((bx0 + bx1) / 2, (by0 + by1) / 2, (bz0 + bz1) / 2);
  const cx0 = center.x;
  const cy0 = center.y;
  const cz0 = center.z;
  let r2 = 0;
  for (let k = 0; k < out.length; k++) {
    const q = 3 * out[k];
    const dx = p[q] - cx0;
    const dy = p[q + 1] - cy0;
    const dz = p[q + 2] - cz0;
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 > r2) r2 = d2;
  }
  const geometry = new T.BufferGeometry();
  for (const [name, attribute] of Object.entries(g.attributes)) geometry.setAttribute(name, attribute);
  geometry.setIndex(new T.BufferAttribute(out, 1));
  geometry.boundingSphere = new T.Sphere(center, Math.sqrt(r2));
  if (quality.releaseCpuCopies) geometry.index.onUpload(dropArray);
  const tile = new T.Mesh(geometry, mesh.material);
  tile.castShadow = mesh.castShadow;
  tile.receiveShadow = mesh.receiveShadow;
  tile.renderOrder = mesh.renderOrder;
  tile.frustumCulled = mesh.frustumCulled;
  tile.name = mesh.name;
  tile.userData = { ...mesh.userData };
  tile.parent = group;
  return tile;
}

function partitionMeshLeaves(p, ix, n) {
  const cx = new Float32Array(n);
  const cz = new Float32Array(n);
  let x0 = Infinity;
  let z0 = Infinity;
  let x1 = -Infinity;
  let z1 = -Infinity;
  for (let t = 0; t < n; t++) {
    const a = 3 * ix[3 * t];
    const b = 3 * ix[3 * t + 1];
    const c = 3 * ix[3 * t + 2];
    const x = (p[a] + p[b] + p[c]) / 3;
    const z = (p[a + 2] + p[b + 2] + p[c + 2]) / 3;
    cx[t] = x;
    cz[t] = z;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    z0 = Math.min(z0, z);
    z1 = Math.max(z1, z);
  }
  const ids = new Int32Array(n);
  const scratch = new Int32Array(n);
  const leaves = [];
  for (let t = 0; t < n; t++) ids[t] = t;
  const split = (from, to, ax, az, size) => {
    if (to - from <= TILE_TRIANGLES || size <= TILE_MIN) {
      if (to > from) leaves.push([from, to]);
      return;
    }
    const h = size / 2;
    const mx = ax + h;
    const mz = az + h;
    let c0 = 0;
    let c1 = 0;
    let c2 = 0;
    for (let k = from; k < to; k++) {
      const t = ids[k];
      if (cx[t] >= mx) {
        if (cz[t] < mz) c1++;
      } else if (cz[t] >= mz) {
        c2++;
      } else {
        c0++;
      }
    }
    const s0 = from;
    const s1 = s0 + c0;
    const s2 = s1 + c1;
    const s3 = s2 + c2;
    let w0 = s0;
    let w1 = s1;
    let w2 = s2;
    let w3 = s3;
    for (let k = from; k < to; k++) {
      const t = ids[k];
      if (cx[t] >= mx) {
        if (cz[t] >= mz) scratch[w3++] = t;
        else scratch[w1++] = t;
      } else if (cz[t] >= mz) {
        scratch[w2++] = t;
      } else {
        scratch[w0++] = t;
      }
    }
    ids.set(scratch.subarray(from, to), from);
    split(s0, w0, ax, az, h);
    split(s1, w1, mx, az, h);
    split(s2, w2, ax, mz, h);
    split(s3, w3, mx, mz, h);
  };
  split(0, n, x0, z0, Math.max(x1 - x0, z1 - z0) * 1.0001 + 1e-3);
  return { ids, leaves };
}

export function splitIntoTiles(group) {
  for (const mesh of [...group.children]) {
    const g = mesh.geometry;
    const index = g?.index;
    if (!mesh.isMesh || mesh.isInstancedMesh || !index || index.count / 3 <= TILE_TRIANGLES) continue;
    const p = g.attributes.position.array;
    const ix = index.array;
    const n = index.count / 3;
    const { ids, leaves } = partitionMeshLeaves(p, ix, n);
    if (leaves.length < 2) continue;
    const tiles = leaves.map(([from, to]) => buildTileFromLeaf(mesh, group, g, p, ix, ids, from, to));
    group.children.splice(group.children.indexOf(mesh), 1, ...tiles);
    mesh.parent = null;
  }
}

export async function splitIntoTilesAsync(group, slice = null) {
  for (const mesh of [...group.children]) {
    if (slice) await slice();
    const g = mesh.geometry;
    const index = g?.index;
    if (!mesh.isMesh || mesh.isInstancedMesh || !index || index.count / 3 <= TILE_TRIANGLES) continue;
    const p = g.attributes.position.array;
    const ix = index.array;
    const n = index.count / 3;
    const { ids, leaves } = partitionMeshLeaves(p, ix, n);
    if (leaves.length < 2) continue;
    const tiles = [];
    for (const [from, to] of leaves) {
      if (slice) await slice();
      tiles.push(buildTileFromLeaf(mesh, group, g, p, ix, ids, from, to));
    }
    group.children.splice(group.children.indexOf(mesh), 1, ...tiles);
    mesh.parent = null;
  }
}

// The batches hold separate triangles with flat normals. Vertices with the same position, uv and colour and, to a
// quarter of a degree, the same normal are stored once and drawn through an index: the same triangles in the same
// order, with a third fewer vertices to store and transform. The two triangles of a flat quad never have quite the
// same normal once rounded: compared bit by bit, most of their common corners were kept twice.
const SAME_NORMAL = 0.004;
// Twins come one after the other: a small table of the latest vertices finds them and stays in the cache of the processor.
const RECENT = 1 << 14, WAYS = 4;

class Welder {
  constructor(g) {
    const bits = ({ array }) => new Uint32Array(array.buffer, array.byteOffset, array.length);
    this.sources = ["position", "normal", "uv", "color"].map((name) => g.attributes[name]);
    const [position, , uv, tone] = this.sources;
    this.position = bits(position);
    this.uv = bits(uv);
    this.tone = bits(tone);
    this.normal = this.sources[1].array;
    this.count = position.count;
    this.remap = new Uint32Array(this.count);
    this.first = new Uint32Array(this.count);
    this.table = new Int32Array(RECENT + WAYS).fill(-1);
    this.unique = 0;
  }
  /** Finds the twins of the vertices `from` to `to`. */
  weld(from, to) {
    const { position: p, uv: t, tone: c, normal: n, remap, first, table } = this;
    let unique = this.unique;
    for (let v = from; v < to; v++) {
      const a = v * 3, b = v * 2;
      let hash = Math.imul(p[a] ^ 2166136261, 16777619);
      hash = Math.imul(hash ^ p[a + 1], 16777619);
      hash = Math.imul(hash ^ p[a + 2], 16777619);
      hash = Math.imul(hash ^ t[b], 16777619);
      hash = Math.imul(hash ^ t[b + 1], 16777619);
      const slot = (hash ^ (hash >>> 15)) & (RECENT - 1);
      let found = -1, free = -1;
      for (let way = slot; way < slot + WAYS; way++) {
        const e = table[way];
        if (e < 0) { free = way; break; }
        const f = first[e] * 3, h = first[e] * 2;
        if (
          p[f] === p[a] && p[f + 1] === p[a + 1] && p[f + 2] === p[a + 2] && t[h] === t[b] && t[h + 1] === t[b + 1] &&
          c[f] === c[a] && c[f + 1] === c[a + 1] && c[f + 2] === c[a + 2] &&
          Math.abs(n[f] - n[a]) < SAME_NORMAL && Math.abs(n[f + 1] - n[a + 1]) < SAME_NORMAL && Math.abs(n[f + 2] - n[a + 2]) < SAME_NORMAL
        ) { found = e; break; }
      }
      if (found < 0) {
        found = unique++;
        first[found] = v;
        table[free < 0 ? slot + (found % WAYS) : free] = found;
      }
      remap[v] = found;
    }
    this.unique = unique;
  }
  geometry() {
    const { unique, first, remap } = this, out = new T.BufferGeometry();
    ["position", "normal", "uv", "color"].forEach((name, k) => {
      const { array, itemSize } = this.sources[k], kept = new Float32Array(unique * itemSize);
      for (let e = 0, to = 0; e < unique; e++) for (let q = 0, at = first[e] * itemSize; q < itemSize; q++) kept[to++] = array[at++];
      out.setAttribute(name, new T.BufferAttribute(kept, itemSize));
    });
    out.setIndex(new T.BufferAttribute(unique < 65536 ? new Uint16Array(remap) : remap, 1));
    return out;
  }
}

export async function indexedGeometryAsync(g, slice = null) {
  const welder = new Welder(g), step = 32768;
  for (let v = 0; v < welder.count; v += step) {
    welder.weld(v, Math.min(v + step, welder.count));
    if (slice) await slice();
  }
  return welder.geometry();
}

export function indexedGeometry(g) {
  const welder = new Welder(g);
  welder.weld(0, welder.count);
  return welder.geometry();
}

// Smallest height of a triangle, metres.
function altitude(a, b, c) {
  const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const area = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]);
  return area / Math.max(Math.hypot(...e), Math.hypot(...f), Math.hypot(f[0] - e[0], f[1] - e[1], f[2] - e[2]), 1e-6);
}

/**
 * One normal per roof slope. The courses and seams of the coverings are drawn down the slope, from its normal: a
 * slope surveyed as several triangles a few degrees apart, or made of several pieces, broke them at every edge.
 * Triangles that touch and face the same way within 8 degrees take the mean normal of the group.
 */
function alignSlopes(g) {
  const pos = g.attributes.position.array, nor = g.attributes.normal.array;
  const CELL = 2, REACH = 0.12, cells = new Map(), faces = [];
  for (let i = 0; i + 9 <= pos.length; i += 9) {
    const ux = pos[i + 3] - pos[i], uy = pos[i + 4] - pos[i + 1], uz = pos[i + 5] - pos[i + 2];
    const vx = pos[i + 6] - pos[i], vy = pos[i + 7] - pos[i + 1], vz = pos[i + 8] - pos[i + 2];
    const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], area = Math.hypot(...n);
    if (area < 1e-5 || Math.abs(n[1]) < 0.3 * area || Math.abs(n[1]) > 0.997 * area) continue;
    const low = [0, 1, 2].map((k) => Math.min(pos[i + k], pos[i + 3 + k], pos[i + 6 + k]) - REACH);
    const high = [0, 1, 2].map((k) => Math.max(pos[i + k], pos[i + 3 + k], pos[i + 6 + k]) + REACH);
    const face = { i, n, area, low, high, slope: null };
    faces.push(face);
    for (let x = Math.floor(low[0] / CELL); x <= Math.floor(high[0] / CELL); x++)
      for (let z = Math.floor(low[2] / CELL); z <= Math.floor(high[2] / CELL); z++) {
        const key = (x + 32768) * 65536 + z + 32768, cell = cells.get(key);
        if (cell) cell.push(face);
        else cells.set(key, [face]);
      }
  }
  for (const seed of [...faces].sort((a, b) => b.area - a.area)) {
    if (seed.slope) continue;
    const slope = [...seed.n], queue = [seed];
    seed.slope = slope;
    while (queue.length) {
      const { low, high } = queue.pop();
      for (let x = Math.floor(low[0] / CELL); x <= Math.floor(high[0] / CELL); x++)
        for (let z = Math.floor(low[2] / CELL); z <= Math.floor(high[2] / CELL); z++)
          for (const face of cells.get((x + 32768) * 65536 + z + 32768) ?? []) {
            if (face.slope) continue;
            const dot = seed.n[0] * face.n[0] + seed.n[1] * face.n[1] + seed.n[2] * face.n[2];
            if (dot < 0.99 * seed.area * face.area) continue;
            if ([0, 1, 2].some((k) => face.low[k] > high[k] || face.high[k] < low[k])) continue;
            for (let k = 0; k < 3; k++) slope[k] += face.n[k];
            face.slope = slope;
            queue.push(face);
          }
    }
  }
  for (const { i, slope } of faces) {
    const length = Math.hypot(...slope);
    for (let k = 0; k < 9; k++) nor[i + k] = slope[k % 3] / length;
  }
}

const roofCoverings = ["zinc", "slate", "rustedZinc", "streakedZinc", "tiles"];

/** Hedges and boulders: one normal for the faces that meet at a point, unless they turn by more than the angle whose cosine is `edge`. Broken stone (`crisp`: [first, last corner]) keeps the edges it was split along. */
function roundNormals(g, soft, crisp) {
  const p = g.attributes.position.array, normal = g.attributes.normal.array, flat = normal.slice(), n = flat.length / 3;
  // Corners within 2 mm share a cell; the corners of one cell are chained in a table of heads.
  const mask = (1 << Math.ceil(Math.log2(n * 1.5 + 2))) - 1, head = new Int32Array(mask + 1).fill(-1), next = new Int32Array(n), cell = new Int32Array(n * 3);
  const slot = new Int32Array(n);
  for (let i = 0, k = 0; i < n; i++, k += 3) {
    const x = (cell[k] = Math.round(p[k] * 500)), y = (cell[k + 1] = Math.round(p[k + 1] * 500)), z = (cell[k + 2] = Math.round(p[k + 2] * 500));
    let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791);
    h = (h ^ (h >>> 15)) & mask;
    slot[i] = h;
    next[i] = head[h];
    head[h] = i;
  }
  let range = 0;
  for (let i = 0, k = 0; i < n; i++, k += 3) {
    while (range < crisp.length && i >= crisp[range][1]) range++;
    const a = flat[k], b = flat[k + 1], c = flat[k + 2], edge = range < crisp.length && i >= crisp[range][0] ? 0.93 : soft;
    let x = 0, y = 0, z = 0;
    for (let j = head[slot[i]]; j >= 0; j = next[j]) {
      const q = j * 3;
      if (cell[q] !== cell[k] || cell[q + 1] !== cell[k + 1] || cell[q + 2] !== cell[k + 2] || a * flat[q] + b * flat[q + 1] + c * flat[q + 2] <= edge) continue;
      x += flat[q]; y += flat[q + 1]; z += flat[q + 2];
    }
    const long = Math.hypot(x, y, z) || 1;
    normal[k] = x / long; normal[k + 1] = y / long; normal[k + 2] = z / long;
  }
}

/** Pipes, logs, poles and balls keep the normals of their model: `turned` holds [first corner, model, matrix] of each. */
function turnedNormals(g, turned) {
  const normal = g.attributes.normal.array, turn = new T.Matrix3();
  for (const [first, model, matrix] of turned) {
    const m = turn.getNormalMatrix(matrix).elements, from = model.attributes.normal.array, index = model.index.array;
    for (let i = 0, k = first * 3; i < index.length; i++, k += 3) {
      const q = index[i] * 3, a = from[q], b = from[q + 1], c = from[q + 2];
      const x = m[0] * a + m[3] * b + m[6] * c, y = m[1] * a + m[4] * b + m[7] * c, z = m[2] * a + m[5] * b + m[8] * c;
      // On the side of the drawn face, whatever the turn of the matrix.
      const long = (x * normal[k] + y * normal[k + 1] + z * normal[k + 2] < 0 ? -1 : 1) * (Math.hypot(x, y, z) || 1);
      normal[k] = x / long; normal[k + 1] = y / long; normal[k + 2] = z / long;
    }
  }
}

/** Normals on 16 bits. Four numbers, not three: attributes start on multiples of four bytes. */
export function shortNormals(from) {
  const n = new Int16Array((from.length / 3) * 4);
  for (let a = 0, b = 0; a < from.length; a += 3, b += 4) {
    n[b] = Math.round(from[a] * 32767);
    n[b + 1] = Math.round(from[a + 1] * 32767);
    n[b + 2] = Math.round(from[a + 2] * 32767);
  }
  return new T.BufferAttribute(n, 4, true);
}

/** Normals on 16 bits and colours in half floats for the graphics card: a quarter less to store, send and read per vertex. */
function packed(geometry) {
  const { normal, color } = geometry.attributes;
  geometry.setAttribute("normal", shortNormals(normal.array));
  let tones = color.array;
  if (color.itemSize === 3) {
    tones = new Float32Array(color.count * 4);
    for (let a = 0, b = 0; a < color.array.length; a += 3, b += 4) {
      tones[b] = color.array[a];
      tones[b + 1] = color.array[a + 1];
      tones[b + 2] = color.array[a + 2];
    }
  }
  const half = globalThis.Float16Array ? new Uint16Array(new Float16Array(tones).buffer) : Uint16Array.from(tones, T.DataUtils.toHalfFloat);
  if (color.itemSize === 4) geometry.setAttribute("color", new T.Float16BufferAttribute(half, 4));
  else {
    // Three numbers read out of four: a colour of four would turn on the transparency of three.js.
    const buffer = new T.InterleavedBuffer(half, 4);
    buffer.isFloat16BufferAttribute = true;
    geometry.setAttribute("color", new T.InterleavedBufferAttribute(buffer, 3, 0));
  }
  return geometry;
}

export class Batch {
  constructor(material, parent) {
    this.material = material;
    this.parent = parent;
    this.reset();
  }
  // Growable Float32 storage: the former number[] filled with push(...spread) boxed several hundred
  // MB of doubles while the village was built. Float32Array stores the same rounded values that
  // Float32BufferAttribute made of them.
  reset() {
    this.n = 0;
    this.turned = [];
    this.crisp = [];
    this.p = new Float32Array(9 * 256);
    this.u = new Float32Array(6 * 256);
    this.c = new Float32Array(9 * 256);
  }
  ensureCapacity(extraVerts) {
    const needed = this.n + extraVerts;
    if (3 * needed <= this.p.length) return;
    let vertices = this.p.length / 3;
    while (vertices < needed) vertices *= 2;
    const grow = (old, size) => {
      const next = new Float32Array(size);
      next.set(old);
      return next;
    };
    this.p = grow(this.p, 3 * vertices);
    this.u = grow(this.u, 2 * vertices);
    this.c = grow(this.c, 3 * vertices);
  }
  tri(a, b, c, shade, uv) {
    // Large faces may have their own material: a stone wall is rubble, a stone sill is not.
    if (this.wall && altitude(a, b, c) > 0.3) return this.wall.tri(a, b, c, shade, uv);
    const k = this.n;
    if (3 * (k + 3) > this.p.length) this.ensureCapacity(3);
    const p = this.p;
    const u = this.u;
    const col = this.c;
    const i = 3 * k;
    const j = 2 * k;
    p[i] = a[0];
    p[i + 1] = a[1];
    p[i + 2] = a[2];
    p[i + 3] = b[0];
    p[i + 4] = b[1];
    p[i + 5] = b[2];
    p[i + 6] = c[0];
    p[i + 7] = c[1];
    p[i + 8] = c[2];
    u[j] = uv[0][0];
    u[j + 1] = uv[0][1];
    u[j + 2] = uv[1][0];
    u[j + 3] = uv[1][1];
    u[j + 4] = uv[2][0];
    u[j + 5] = uv[2][1];
    for (let v = i; v < i + 9; v += 3) {
      col[v] = shade.r;
      col[v + 1] = shade.g;
      col[v + 2] = shade.b;
    }
    this.n = k + 3;
  }
  quad(a, b, c, d, shade, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    this.tri(a, b, c, shade, [uv[0], uv[1], uv[2]]);
    this.tri(a, c, d, shade, [uv[0], uv[2], uv[3]]);
  }
  /** Triangle or quad whose colour runs from one corner to the next: `shades` in the order of the corners. */
  blend(corners, shades, uv) {
    for (const [i, j, k] of corners.length === 3 ? [[0, 1, 2]] : [[0, 1, 2], [0, 2, 3]]) {
      this.tri(corners[i], corners[j], corners[k], shades[i], [uv[i], uv[j], uv[k]]);
      [j, k].forEach((v, q) => this.c.set([shades[v].r, shades[v].g, shades[v].b], 3 * (this.n - 2 + q)));
    }
  }
  geometry(g, m, shade) {
    const pAttr = g.attributes.position;
    // Same rule for boxes: upright ones are walls, flat ones are slabs and steps.
    if (this.wall && pAttr.count === 24) {
      const e = m.elements;
      const sx = Math.hypot(e[0], e[1], e[2]);
      const sz = Math.hypot(e[8], e[9], e[10]);
      // Thin ones are the dressed surrounds of doors and windows.
      if (Math.hypot(e[4], e[5], e[6]) > 0.45 && Math.max(sx, sz) > 0.45 && Math.min(sx, sz) > 0.19)
        return this.wall.geometry(g, m, shade);
    }
    const uAttr = g.attributes.uv;
    const index = g.index;
    const count = index ? index.count : pAttr.count;
    if (!count) return;
    if (pAttr.isInterleavedBufferAttribute || (uAttr && uAttr.isInterleavedBufferAttribute) || (index && index.isInterleavedBufferAttribute)) {
      const v = new T.Vector3();
      const get = (i) => v.fromBufferAttribute(pAttr, i).applyMatrix4(m).toArray();
      for (let i = 0; i < count; i += 3) {
        const a = index ? index.getX(i) : i;
        const b = index ? index.getX(i + 1) : i + 1;
        const c = index ? index.getX(i + 2) : i + 2;
        this.tri(
          get(a),
          get(b),
          get(c),
          shade,
          uAttr
            ? [
                [uAttr.getX(a), uAttr.getY(a)],
                [uAttr.getX(b), uAttr.getY(b)],
                [uAttr.getX(c), uAttr.getY(c)],
              ]
            : [
                [0, 0],
                [1, 0],
                [1, 1],
              ]
        );
      }
      return;
    }
    const usable = count - (count % 3);
    if (!usable) return;
    this.ensureCapacity(usable);
    if (g.userData.turned) this.turned.push([this.n, g, m.clone()]);
    const e = m.elements;
    const e0 = e[0], e1 = e[1], e2 = e[2], e3 = e[3];
    const e4 = e[4], e5 = e[5], e6 = e[6], e7 = e[7];
    const e8 = e[8], e9 = e[9], e10 = e[10], e11 = e[11];
    const e12 = e[12], e13 = e[13], e14 = e[14], e15 = e[15];
    const pa = pAttr.array;
    const ua = uAttr ? uAttr.array : null;
    const ix = index ? index.array : null;
    const dstP = this.p;
    const dstU = this.u;
    const dstC = this.c;
    const sr = shade.r;
    const sg = shade.g;
    const sb = shade.b;
    let pOut = this.n * 3;
    let uOut = this.n * 2;
    for (let i = 0; i < usable; i += 3) {
      const a = ix ? ix[i] : i;
      const b = ix ? ix[i + 1] : i + 1;
      const c = ix ? ix[i + 2] : i + 2;

      let s = a * 3;
      let x = pa[s], y = pa[s + 1], z = pa[s + 2];
      let w = 1 / (e3 * x + e7 * y + e11 * z + e15);
      dstP[pOut] = (e0 * x + e4 * y + e8 * z + e12) * w;
      dstP[pOut + 1] = (e1 * x + e5 * y + e9 * z + e13) * w;
      dstP[pOut + 2] = (e2 * x + e6 * y + e10 * z + e14) * w;

      s = b * 3;
      x = pa[s]; y = pa[s + 1]; z = pa[s + 2];
      w = 1 / (e3 * x + e7 * y + e11 * z + e15);
      dstP[pOut + 3] = (e0 * x + e4 * y + e8 * z + e12) * w;
      dstP[pOut + 4] = (e1 * x + e5 * y + e9 * z + e13) * w;
      dstP[pOut + 5] = (e2 * x + e6 * y + e10 * z + e14) * w;

      s = c * 3;
      x = pa[s]; y = pa[s + 1]; z = pa[s + 2];
      w = 1 / (e3 * x + e7 * y + e11 * z + e15);
      dstP[pOut + 6] = (e0 * x + e4 * y + e8 * z + e12) * w;
      dstP[pOut + 7] = (e1 * x + e5 * y + e9 * z + e13) * w;
      dstP[pOut + 8] = (e2 * x + e6 * y + e10 * z + e14) * w;

      if (ua) {
        const ua0 = a * 2, ua1 = b * 2, ua2 = c * 2;
        dstU[uOut] = ua[ua0];
        dstU[uOut + 1] = ua[ua0 + 1];
        dstU[uOut + 2] = ua[ua1];
        dstU[uOut + 3] = ua[ua1 + 1];
        dstU[uOut + 4] = ua[ua2];
        dstU[uOut + 5] = ua[ua2 + 1];
      } else {
        dstU[uOut] = 0;
        dstU[uOut + 1] = 0;
        dstU[uOut + 2] = 1;
        dstU[uOut + 3] = 0;
        dstU[uOut + 4] = 1;
        dstU[uOut + 5] = 1;
      }

      dstC[pOut] = sr; dstC[pOut + 1] = sg; dstC[pOut + 2] = sb;
      dstC[pOut + 3] = sr; dstC[pOut + 4] = sg; dstC[pOut + 5] = sb;
      dstC[pOut + 6] = sr; dstC[pOut + 7] = sg; dstC[pOut + 8] = sb;

      pOut += 9;
      uOut += 6;
    }
    this.n += usable;
  }
  buildIndexedGeometry() {
    if (!this.n) return null;
    const n = this.n;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(this.p.subarray(0, 3 * n), 3));
    g.setAttribute("uv", new T.BufferAttribute(this.u.subarray(0, 2 * n), 2));
    g.setAttribute("color", new T.BufferAttribute(this.c.subarray(0, 3 * n), 3));
    g.computeVertexNormals();
    if (this.roof) alignSlopes(g);
    if (this.soft) roundNormals(g, this.soft, this.crisp);
    else if (this.turned.length) turnedNormals(g, this.turned);
    if (this.joined) joinCorners(g);
    const indexed = indexedGeometry(g);
    this.reset();
    return indexed;
  }
  async buildIndexedGeometryAsync(slice = null) {
    if (!this.n) return null;
    const n = this.n;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(this.p.subarray(0, 3 * n), 3));
    g.setAttribute("uv", new T.BufferAttribute(this.u.subarray(0, 2 * n), 2));
    g.setAttribute("color", new T.BufferAttribute(this.c.subarray(0, 3 * n), 3));
    if (slice) await slice();
    g.computeVertexNormals();
    if (this.roof) alignSlopes(g);
    if (this.soft) roundNormals(g, this.soft, this.crisp);
    else if (this.turned.length) turnedNormals(g, this.turned);
    if (this.joined) joinCorners(g);
    if (slice) await slice();
    const indexed = await indexedGeometryAsync(g, slice);
    this.reset();
    return indexed;
  }
  commitGeometry(geometry, shadow = true, receiveShadow = true) {
    if (!geometry) return null;
    const m = new T.Mesh(releaseOnUpload(packed(geometry)), this.material);
    m.castShadow = shadow;
    m.receiveShadow = receiveShadow;
    this.parent.add(m);
    return m;
  }
  bake(shadow = true, receiveShadow = true) {
    return this.commitGeometry(this.buildIndexedGeometry(), shadow, receiveShadow);
  }
}

export function createArchitectureState(mats, architecture) {
  const batches = Object.fromEntries(Object.entries(mats).map(([k, m]) => [k, new Batch(m, architecture)]));
  if (batches.masonry) batches.stone.wall = batches.masonry;
  for (const key of roofCoverings) if (batches[key]) batches[key].roof = true;
  if (batches.hedge) batches.hedge.soft = 0.5;
  (batches.rock ?? batches.sandstone).soft = 0.74;
  for (const key of ["masonry", "limed"]) if (batches[key]) batches[key].joined = true;
  // The light profiles have neither weathered render nor rough rock: both go to the plain materials (not
  // enumerable, each batch is built once).
  if (!batches.aged) Object.defineProperty(batches, "aged", { value: batches.plaster });
  if (!batches.limed) Object.defineProperty(batches, "limed", { value: batches.plaster });
  if (!batches.roughcast) Object.defineProperty(batches, "roughcast", { value: batches.plaster });
  if (!batches.masonry) Object.defineProperty(batches, "masonry", { value: batches.stone });
  if (!batches.tiles) Object.defineProperty(batches, "tiles", { value: batches.slate });
  if (!batches.rock) Object.defineProperty(batches, "rock", { value: batches.sandstone });
  return batches;
}
