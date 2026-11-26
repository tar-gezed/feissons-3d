import * as T from "three";
import { dropArray } from "../core/utils.js";
import { quality } from "../core/quality.js";

export const groundCoverBatches = new Set(["asphaltGround", "gravelGround", "asphalt", "dirt"]);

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

export function splitIntoTiles(group) {
  for (const mesh of [...group.children]) {
    const g = mesh.geometry;
    const index = g?.index;
    if (!mesh.isMesh || mesh.isInstancedMesh || !index || index.count / 3 <= TILE_TRIANGLES) continue;
    const p = g.attributes.position.array;
    const ix = index.array;
    const n = index.count / 3;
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
    // Stable in-place partition of the triangle ids, quadrant by quadrant.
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
      const quadrant = (t) => (cx[t] >= ax + h ? 1 : 0) + (cz[t] >= az + h ? 2 : 0);
      const start = [0, 0, 0, 0];
      for (let k = from; k < to; k++) start[quadrant(ids[k])]++;
      for (let q = 0, s = from; q < 4; q++) {
        const c = start[q];
        start[q] = s;
        s += c;
      }
      const ends = start.slice();
      for (let k = from; k < to; k++) {
        const t = ids[k];
        scratch[ends[quadrant(t)]++] = t;
      }
      ids.set(scratch.subarray(from, to), from);
      for (let q = 0; q < 4; q++) split(start[q], ends[q], ax + (q & 1 ? h : 0), az + (q & 2 ? h : 0), h);
    };
    split(0, n, x0, z0, Math.max(x1 - x0, z1 - z0) * 1.0001 + 1e-3);
    if (leaves.length < 2) continue;
    const tiles = leaves.map(([from, to]) => {
      const tri = ids.subarray(from, to);
      const out = new ix.constructor(tri.length * 3);
      let bx0 = Infinity;
      let by0 = Infinity;
      let bz0 = Infinity;
      let bx1 = -Infinity;
      let by1 = -Infinity;
      let bz1 = -Infinity;
      for (let k = 0; k < tri.length; k++) {
        for (let v = 0; v < 3; v++) {
          const i = ix[3 * tri[k] + v];
          const q = 3 * i;
          out[3 * k + v] = i;
          bx0 = Math.min(bx0, p[q]);
          bx1 = Math.max(bx1, p[q]);
          by0 = Math.min(by0, p[q + 1]);
          by1 = Math.max(by1, p[q + 1]);
          bz0 = Math.min(bz0, p[q + 2]);
          bz1 = Math.max(bz1, p[q + 2]);
        }
      }
      const center = new T.Vector3((bx0 + bx1) / 2, (by0 + by1) / 2, (bz0 + bz1) / 2);
      let r2 = 0;
      for (let k = 0; k < out.length; k++) {
        const q = 3 * out[k];
        r2 = Math.max(r2, (p[q] - center.x) ** 2 + (p[q + 1] - center.y) ** 2 + (p[q + 2] - center.z) ** 2);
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
    });
    group.children.splice(group.children.indexOf(mesh), 1, ...tiles);
    mesh.parent = null;
  }
}

// The batches hold separate triangles with flat normals. Vertices whose position, normal, uv and
// colour are bitwise equal (mostly the two corners each quad shares) are stored once and drawn
// through an index: the same triangles in the same order, with about 40 % fewer vertices to store
// and transform.
export function indexedGeometry(g) {
  const names = ["position", "normal", "uv", "color"];
  const sizes = [3, 3, 2, 3];
  const n = g.attributes.position.count;
  const views = names.map((k) => {
    const a = g.attributes[k].array;
    return new Uint32Array(a.buffer, a.byteOffset, a.length);
  });
  let size = 1;
  while (size < n * 2) size <<= 1;
  const table = new Int32Array(size).fill(-1);
  const mask = size - 1;
  const remap = new Uint32Array(n);
  const first = new Uint32Array(n);
  const key = new Uint32Array(11);
  let unique = 0;
  for (let v = 0; v < n; v++) {
    let hash = 2166136261;
    let o = 0;
    for (let a = 0; a < 4; a++) {
      const s = sizes[a];
      const view = views[a];
      for (let q = 0; q < s; q++) {
        const bits = view[v * s + q];
        key[o++] = bits;
        hash = Math.imul(hash ^ bits, 16777619);
      }
    }
    for (let slot = (hash ^ (hash >>> 15)) & mask; ; slot = (slot + 1) & mask) {
      const e = table[slot];
      if (e < 0) {
        table[slot] = unique;
        first[unique] = v;
        remap[v] = unique++;
        break;
      }
      const w = first[e];
      let same = true;
      for (let a = 0, o2 = 0; a < 4 && same; a++) {
        const s = sizes[a];
        const view = views[a];
        for (let q = 0; q < s; q++, o2++) {
          if (view[w * s + q] !== key[o2]) {
            same = false;
            break;
          }
        }
      }
      if (same) {
        remap[v] = e;
        break;
      }
    }
  }
  const out = new T.BufferGeometry();
  names.forEach((k, a) => {
    const s = sizes[a];
    const from = g.attributes[k].array;
    const to = new Float32Array(unique * s);
    for (let e = 0; e < unique; e++) {
      for (let q = 0; q < s; q++) to[e * s + q] = from[first[e] * s + q];
    }
    out.setAttribute(k, new T.BufferAttribute(to, s));
  });
  out.setIndex(new T.BufferAttribute(unique < 65536 ? Uint16Array.from(remap) : remap, 1));
  return out;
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
  tri(a, b, c, shade, uv) {
    const k = this.n;
    if (3 * (k + 3) > this.p.length) {
      const vertices = Math.max((2 * this.p.length) / 3, k + 3);
      const grow = (old, size) => {
        const next = new Float32Array(size);
        next.set(old);
        return next;
      };
      this.p = grow(this.p, 3 * vertices);
      this.u = grow(this.u, 2 * vertices);
      this.c = grow(this.c, 3 * vertices);
    }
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
  geometry(g, m, shade) {
    const p = g.attributes.position;
    const u = g.attributes.uv;
    const index = g.index;
    const v = new T.Vector3();
    const get = (i) => v.fromBufferAttribute(p, i).applyMatrix4(m).toArray();
    for (let i = 0, n = index ? index.count : p.count; i < n; i += 3) {
      const a = index ? index.getX(i) : i;
      const b = index ? index.getX(i + 1) : i + 1;
      const c = index ? index.getX(i + 2) : i + 2;
      this.tri(
        get(a),
        get(b),
        get(c),
        shade,
        u
          ? [
              [u.getX(a), u.getY(a)],
              [u.getX(b), u.getY(b)],
              [u.getX(c), u.getY(c)],
            ]
          : [
              [0, 0],
              [1, 0],
              [1, 1],
            ]
      );
    }
  }
  bake(shadow = true) {
    if (!this.n) return;
    const n = this.n;
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(this.p.slice(0, 3 * n), 3));
    g.setAttribute("uv", new T.BufferAttribute(this.u.slice(0, 2 * n), 2));
    g.setAttribute("color", new T.BufferAttribute(this.c.slice(0, 3 * n), 3));
    g.computeVertexNormals();
    const m = new T.Mesh(releaseOnUpload(indexedGeometry(g)), this.material);
    m.castShadow = shadow;
    m.receiveShadow = true;
    this.parent.add(m);
    this.reset();
    return m;
  }
}

export function createArchitectureState(mats, architecture) {
  return Object.fromEntries(Object.entries(mats).map(([k, m]) => [k, new Batch(m, architecture)]));
}
