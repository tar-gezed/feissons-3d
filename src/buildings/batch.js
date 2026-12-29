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
    attribute?.onUpload(dropArray);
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

// The batches hold separate triangles with flat normals. Vertices whose position, normal, uv and
// colour are bitwise equal (mostly the two corners each quad shares) are stored once and drawn
// through an index: the same triangles in the same order, with about 40 % fewer vertices to store
// and transform.
export async function indexedGeometryAsync(g, slice = null) {
  const posAttr = g.attributes.position.array;
  const norAttr = g.attributes.normal.array;
  const uvAttr = g.attributes.uv.array;
  const colAttr = g.attributes.color.array;
  const n = g.attributes.position.count;
  const pv = new Uint32Array(posAttr.buffer, posAttr.byteOffset, posAttr.length);
  const nv = new Uint32Array(norAttr.buffer, norAttr.byteOffset, norAttr.length);
  const uv = new Uint32Array(uvAttr.buffer, uvAttr.byteOffset, uvAttr.length);
  const cv = new Uint32Array(colAttr.buffer, colAttr.byteOffset, colAttr.length);
  let size = 1;
  while (size < n * 2) size <<= 1;
  const table = new Int32Array(size).fill(-1);
  const mask = size - 1;
  const remap = new Uint32Array(n);
  const first = new Uint32Array(n);
  let unique = 0;
  for (let v = 0; v < n; v++) {
    if (slice && (v & 4095) === 4095) await slice();
    const v3 = v * 3;
    const v2 = v * 2;
    const p0 = pv[v3];
    const p1 = pv[v3 + 1];
    const p2 = pv[v3 + 2];
    const n0 = nv[v3];
    const n1 = nv[v3 + 1];
    const n2 = nv[v3 + 2];
    const u0 = uv[v2];
    const u1 = uv[v2 + 1];
    const c0 = cv[v3];
    const c1 = cv[v3 + 1];
    const c2 = cv[v3 + 2];
    let hash = 2166136261;
    hash = Math.imul(hash ^ p0, 16777619);
    hash = Math.imul(hash ^ p1, 16777619);
    hash = Math.imul(hash ^ p2, 16777619);
    hash = Math.imul(hash ^ n0, 16777619);
    hash = Math.imul(hash ^ n1, 16777619);
    hash = Math.imul(hash ^ n2, 16777619);
    hash = Math.imul(hash ^ u0, 16777619);
    hash = Math.imul(hash ^ u1, 16777619);
    hash = Math.imul(hash ^ c0, 16777619);
    hash = Math.imul(hash ^ c1, 16777619);
    hash = Math.imul(hash ^ c2, 16777619);
    for (let slot = (hash ^ (hash >>> 15)) & mask; ; slot = (slot + 1) & mask) {
      const e = table[slot];
      if (e < 0) {
        table[slot] = unique;
        first[unique] = v;
        remap[v] = unique++;
        break;
      }
      const w = first[e];
      const w3 = w * 3;
      const w2 = w * 2;
      if (
        pv[w3] === p0 &&
        pv[w3 + 1] === p1 &&
        pv[w3 + 2] === p2 &&
        nv[w3] === n0 &&
        nv[w3 + 1] === n1 &&
        nv[w3 + 2] === n2 &&
        uv[w2] === u0 &&
        uv[w2 + 1] === u1 &&
        cv[w3] === c0 &&
        cv[w3 + 1] === c1 &&
        cv[w3 + 2] === c2
      ) {
        remap[v] = e;
        break;
      }
    }
  }
  const toP = new Float32Array(unique * 3);
  const toN = new Float32Array(unique * 3);
  const toU = new Float32Array(unique * 2);
  const toC = new Float32Array(unique * 3);
  for (let e = 0; e < unique; e++) {
    if (slice && (e & 4095) === 4095) await slice();
    const src3 = first[e] * 3;
    const src2 = first[e] * 2;
    const dst3 = e * 3;
    const dst2 = e * 2;
    toP[dst3] = posAttr[src3];
    toP[dst3 + 1] = posAttr[src3 + 1];
    toP[dst3 + 2] = posAttr[src3 + 2];
    toN[dst3] = norAttr[src3];
    toN[dst3 + 1] = norAttr[src3 + 1];
    toN[dst3 + 2] = norAttr[src3 + 2];
    toU[dst2] = uvAttr[src2];
    toU[dst2 + 1] = uvAttr[src2 + 1];
    toC[dst3] = colAttr[src3];
    toC[dst3 + 1] = colAttr[src3 + 1];
    toC[dst3 + 2] = colAttr[src3 + 2];
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.BufferAttribute(toP, 3));
  out.setAttribute("normal", new T.BufferAttribute(toN, 3));
  out.setAttribute("uv", new T.BufferAttribute(toU, 2));
  out.setAttribute("color", new T.BufferAttribute(toC, 3));
  out.setIndex(new T.BufferAttribute(unique < 65536 ? new Uint16Array(remap) : remap, 1));
  return out;
}

export function indexedGeometry(g) {
  const posAttr = g.attributes.position.array;
  const norAttr = g.attributes.normal.array;
  const uvAttr = g.attributes.uv.array;
  const colAttr = g.attributes.color.array;
  const n = g.attributes.position.count;
  const pv = new Uint32Array(posAttr.buffer, posAttr.byteOffset, posAttr.length);
  const nv = new Uint32Array(norAttr.buffer, norAttr.byteOffset, norAttr.length);
  const uv = new Uint32Array(uvAttr.buffer, uvAttr.byteOffset, uvAttr.length);
  const cv = new Uint32Array(colAttr.buffer, colAttr.byteOffset, colAttr.length);
  let size = 1;
  while (size < n * 2) size <<= 1;
  const table = new Int32Array(size).fill(-1);
  const mask = size - 1;
  const remap = new Uint32Array(n);
  const first = new Uint32Array(n);
  let unique = 0;
  for (let v = 0; v < n; v++) {
    const v3 = v * 3;
    const v2 = v * 2;
    const p0 = pv[v3];
    const p1 = pv[v3 + 1];
    const p2 = pv[v3 + 2];
    const n0 = nv[v3];
    const n1 = nv[v3 + 1];
    const n2 = nv[v3 + 2];
    const u0 = uv[v2];
    const u1 = uv[v2 + 1];
    const c0 = cv[v3];
    const c1 = cv[v3 + 1];
    const c2 = cv[v3 + 2];
    let hash = 2166136261;
    hash = Math.imul(hash ^ p0, 16777619);
    hash = Math.imul(hash ^ p1, 16777619);
    hash = Math.imul(hash ^ p2, 16777619);
    hash = Math.imul(hash ^ n0, 16777619);
    hash = Math.imul(hash ^ n1, 16777619);
    hash = Math.imul(hash ^ n2, 16777619);
    hash = Math.imul(hash ^ u0, 16777619);
    hash = Math.imul(hash ^ u1, 16777619);
    hash = Math.imul(hash ^ c0, 16777619);
    hash = Math.imul(hash ^ c1, 16777619);
    hash = Math.imul(hash ^ c2, 16777619);
    for (let slot = (hash ^ (hash >>> 15)) & mask; ; slot = (slot + 1) & mask) {
      const e = table[slot];
      if (e < 0) {
        table[slot] = unique;
        first[unique] = v;
        remap[v] = unique++;
        break;
      }
      const w = first[e];
      const w3 = w * 3;
      const w2 = w * 2;
      if (
        pv[w3] === p0 &&
        pv[w3 + 1] === p1 &&
        pv[w3 + 2] === p2 &&
        nv[w3] === n0 &&
        nv[w3 + 1] === n1 &&
        nv[w3 + 2] === n2 &&
        uv[w2] === u0 &&
        uv[w2 + 1] === u1 &&
        cv[w3] === c0 &&
        cv[w3 + 1] === c1 &&
        cv[w3 + 2] === c2
      ) {
        remap[v] = e;
        break;
      }
    }
  }
  const toP = new Float32Array(unique * 3);
  const toN = new Float32Array(unique * 3);
  const toU = new Float32Array(unique * 2);
  const toC = new Float32Array(unique * 3);
  for (let e = 0; e < unique; e++) {
    const src3 = first[e] * 3;
    const src2 = first[e] * 2;
    const dst3 = e * 3;
    const dst2 = e * 2;
    toP[dst3] = posAttr[src3];
    toP[dst3 + 1] = posAttr[src3 + 1];
    toP[dst3 + 2] = posAttr[src3 + 2];
    toN[dst3] = norAttr[src3];
    toN[dst3 + 1] = norAttr[src3 + 1];
    toN[dst3 + 2] = norAttr[src3 + 2];
    toU[dst2] = uvAttr[src2];
    toU[dst2 + 1] = uvAttr[src2 + 1];
    toC[dst3] = colAttr[src3];
    toC[dst3 + 1] = colAttr[src3 + 1];
    toC[dst3 + 2] = colAttr[src3 + 2];
  }
  const out = new T.BufferGeometry();
  out.setAttribute("position", new T.BufferAttribute(toP, 3));
  out.setAttribute("normal", new T.BufferAttribute(toN, 3));
  out.setAttribute("uv", new T.BufferAttribute(toU, 2));
  out.setAttribute("color", new T.BufferAttribute(toC, 3));
  out.setIndex(new T.BufferAttribute(unique < 65536 ? new Uint16Array(remap) : remap, 1));
  return out;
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

/** Clipped hedges and bushes: one normal for the faces that meet at a point, unless they turn by more than about 60°. */
function roundNormals(g) {
  const p = g.attributes.position.array, normal = g.attributes.normal, flat = normal.array.slice(), n = flat.length / 3, near = new Map();
  for (let i = 0; i < n; i++) {
    const key = `${Math.round(p[3 * i] * 500)},${Math.round(p[3 * i + 1] * 500)},${Math.round(p[3 * i + 2] * 500)}`, list = near.get(key);
    if (list) list.push(i);
    else near.set(key, [i]);
  }
  for (const list of near.values()) {
    for (const i of list) {
      const [a, b, c] = [flat[3 * i], flat[3 * i + 1], flat[3 * i + 2]];
      let x = 0, y = 0, z = 0;
      for (const j of list) if (a * flat[3 * j] + b * flat[3 * j + 1] + c * flat[3 * j + 2] > 0.5) (x += flat[3 * j]), (y += flat[3 * j + 1]), (z += flat[3 * j + 2]);
      const long = Math.hypot(x, y, z) || 1;
      normal.setXYZ(i, x / long, y / long, z / long);
    }
  }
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
  /** Quad whose colour runs from one corner to the next: `shades` in the order of the corners. */
  blend(corners, shades, uv) {
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) {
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
    g.setAttribute("position", new T.BufferAttribute(this.p.slice(0, 3 * n), 3));
    g.setAttribute("uv", new T.BufferAttribute(this.u.slice(0, 2 * n), 2));
    g.setAttribute("color", new T.BufferAttribute(this.c.slice(0, 3 * n), 3));
    g.computeVertexNormals();
    if (this.roof) alignSlopes(g);
    if (this.soft) roundNormals(g);
    if (this.joined) joinCorners(g);
    const indexed = indexedGeometry(g);
    this.reset();
    return indexed;
  }
  async buildIndexedGeometryAsync(slice = null) {
    if (!this.n) return null;
    const n = this.n;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(this.p.slice(0, 3 * n), 3));
    g.setAttribute("uv", new T.BufferAttribute(this.u.slice(0, 2 * n), 2));
    g.setAttribute("color", new T.BufferAttribute(this.c.slice(0, 3 * n), 3));
    if (slice) await slice();
    g.computeVertexNormals();
    if (this.roof) alignSlopes(g);
    if (this.soft) roundNormals(g);
    if (this.joined) joinCorners(g);
    if (slice) await slice();
    const indexed = await indexedGeometryAsync(g, slice);
    this.reset();
    return indexed;
  }
  commitGeometry(geometry, shadow = true, receiveShadow = true) {
    if (!geometry) return null;
    const m = new T.Mesh(releaseOnUpload(geometry), this.material);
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
  if (batches.hedge) batches.hedge.soft = true;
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
