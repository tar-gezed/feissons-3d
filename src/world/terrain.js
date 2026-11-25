import * as T from "three";
import { clamp, mix, smooth, seedRandom, inBox, edgeDist, timeSlicer } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { chargement } from "../ui/loading.js";
import { releaseOnUpload } from "../buildings/batch.js";
import { physical } from "../materials/materials.js";
import glslNoise from "../shaders/noise.glsl?raw";
import asphaltGLSL from "../shaders/asphalt.glsl?raw";
import terrainDeclGLSL from "../shaders/terrainDecl.glsl?raw";
import terrainFragGLSL from "../shaders/terrainFrag.glsl?raw";
import {
  assetUrl,
  terrainGrids,
  sampleGrid,
  detailAreas,
  edgeSmoothing,
  ground,
  decompressed,
  decompressedUrl,
  villageSurfaceBox,
} from "./grids.js";

export async function loadLandCover(url, anisotropy) {
  // <img> decoding is kept: an ImageBitmap decode (off the main thread) gave texels a few 1/255
  // steps apart from the <img> upload, which showed in the rendered image.
  const texture = await new T.TextureLoader().loadAsync(assetUrl(url));
  texture.anisotropy = anisotropy(6);
  // Phones: once on the GPU the decoded image (up to 46 MB for the 3560 x 3240 road mask) is
  // let go. Every land-cover raster is read by the terrain material, uploaded at the first frame;
  // the forest mask is read by addMaskedForest() before that.
  if (quality.releaseCpuCopies) {
    texture.onUpdate = () => {
      texture.image = null;
    };
  }
  return texture;
}

export function groundDetailTexture(anisotropy) {
  // Four seamless monochrome materials packed into one linear texture.
  const size = 256;
  const random = seedRandom(620849);
  const bytes = new Uint8Array(size * size * 4);
  const noiseTile = (n) => {
    const grid = Float32Array.from({ length: n * n }, random);
    const mask = n - 1;
    return (x, y) => {
      const u = (x * n) / size;
      const v = (y * n) / size;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const s = smooth(0, 1, u - i);
      const t = smooth(0, 1, v - j);
      const a = i & mask;
      const b = (i + 1) & mask;
      const c = (j & mask) * n;
      const d = ((j + 1) & mask) * n;
      return mix(mix(grid[c + a], grid[c + b], s), mix(grid[d + a], grid[d + b], s), t) - 0.5;
    };
  };
  const broad = noiseTile(8);
  const mid = noiseTile(32);
  const fine = noiseTile(128);
  for (let y = 0, k = 0; y < size; y++) {
    for (let x = 0; x < size; x++, k += 4) {
      const n = broad(x, y);
      const m = mid(x, y);
      const f = fine(x, y);
      const g = random() - 0.5;
      bytes[k] = 128 + 20 * n + 24 * m + 49 * f + 32 * g;
      bytes[k + 1] = 128 + 42 * n + 58 * m + 33 * f + 18 * g;
      bytes[k + 2] = 128 + 21 * n + 30 * m + 35 * f + 15 * g;
      bytes[k + 3] = 128 + 24 * n + 24 * m + 19 * f + 12 * g;
    }
  }
  // A dark contact rim and a lighter centre suggest embedded aggregate at ground level.
  const stone = (channel, count, lo, hi, strength) => {
    for (let i = 0; i < count; i++) {
      const x = random() * size;
      const y = random() * size;
      const r = mix(lo, hi, random());
      const ry = r * mix(0.54, 1, random());
      const value = mix(0.25, 1, random()) * strength;
      for (let v = Math.floor(y - ry); v <= y + ry; v++) {
        for (let u = Math.floor(x - r); u <= x + r; u++) {
          const dx = (u - x) / r;
          const dy = (v - y) / ry;
          const d = dx * dx + dy * dy;
          if (d >= 1) continue;
          const k = ((v & (size - 1)) * size + (u & (size - 1))) * 4 + channel;
          const light = smooth(1, 0.2, d) * (0.55 - 0.28 * dx + 0.19 * dy) - smooth(0.29, 0.92, d) * 0.31;
          bytes[k] = clamp(bytes[k] + value * light, 0, 255);
        }
      }
    }
  };
  stone(0, 4600, 0.65, 2, 80);
  stone(1, 1300, 0.9, 3, 111);
  stone(2, 2180, 1.2, 4.8, 162);
  const tex = new T.DataTexture(bytes, size, size, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  tex.needsUpdate = true;
  return tex;
}

export async function meadowToneTexture(meadowMeta, anisotropy) {
  // Keep grass tones and mowing patterns from the IGN reference, without stamping roofs
  // or shadows onto the model. This is a colour hint; the land-cover mask still owns the layout.
  // R holds the blurred ground luminance and G the dryness of grass, 128 elsewhere. The texture is
  // baked from the 0.25 m reference orthophoto by tools/perf/bake_meadow_tone.py (formerly at every load).
  const { w, h, b64, url } = meadowMeta;
  const response = url ? await decompressedUrl(assetUrl(url)) : decompressed(b64);
  const data = new Uint8Array(await response.arrayBuffer());
  const tex = new T.DataTexture(data, w, h, T.RGFormat);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  tex.needsUpdate = true;
  return tex;
}

export async function terrainMaterial({ geo, textureURLs, roadDetail, anisotropy }) {
  const [wearAtlas, wearIndex] = await Promise.all(
    [roadDetail.atlas, roadDetail.index].map((url) => new T.TextureLoader().loadAsync(assetUrl(url)))
  );
  wearAtlas.anisotropy = anisotropy(4);
  wearIndex.minFilter = wearIndex.magFilter = T.NearestFilter;
  wearIndex.generateMipmaps = false;
  const names = ["landMid", "landCore", "landVillage"];
  const [textures, roadCore, roadVillage, meadowTone, forestFar] = await Promise.all([
    Promise.all(names.map((key) => loadLandCover(textureURLs[key], anisotropy))),
    loadLandCover(textureURLs.ignRoadCore, anisotropy),
    loadLandCover(textureURLs.ignRoadVillage, anisotropy),
    meadowToneTexture(textureURLs.meadowTone, anisotropy),
    loadLandCover(textureURLs.forestFar, anisotropy),
  ]);
  const forestFarTexture = forestFar;
  const groundDetail = groundDetailTexture(anisotropy);
  const roadDetailUniforms = {
    uWearAtlas: { value: wearAtlas },
    uWearIndex: { value: wearIndex },
    uWearGrid: { value: new T.Vector2(...roadDetail.grid) },
    uWearSize: { value: new T.Vector2(...roadDetail.size) },
    uGroundDetail: { value: groundDetail },
  };
  const uniforms = {
    ...roadDetailUniforms,
    uRockXz: { value: new T.Vector2(...geo.landmarks.cupules.slice(0, 2)) },
    uMeadowTone: { value: meadowTone },
    uMeadowBox: { value: new T.Vector4(...geo.texturesBox.village) },
    uRoadCore: { value: roadCore },
    uRoadCoreBox: { value: new T.Vector4(...geo.texturesBox.ignRoadCore) },
    uRoadVillage: { value: roadVillage },
    uRoadVillageBox: { value: new T.Vector4(...villageSurfaceBox) },
    uLandFar: { value: forestFar },
    uBoxFar: { value: new T.Vector4(...terrainGrids.get("far").box) },
  };
  for (let i = 0; i < names.length; i++) {
    uniforms["uLand" + i] = { value: textures[i] };
    uniforms["uBox" + i] = { value: new T.Vector4(...geo.texturesBox[names[i]]) };
  }
  const declarations = glslNoise + asphaltGLSL + terrainDeclGLSL;
  const material = physical(
    { color: 0xffffff, roughness: 0.98 },
    { key: "procedural geographical terrain", uniforms, declarations, fragment: terrainFragGLSL }
  );
  return { material, forestFarTexture, groundDetail, roadDetailUniforms };
}

export function terrainMesh(box, steps, terrain, material, holes = [], options = {}, landscape = null) {
  const [x0, z0, x1, z1] = box;
  const w = Math.ceil((x1 - x0) / steps) + 1;
  const h = Math.ceil((z1 - z0) / steps) + 1;
  if (w < 2 || h < 2) return;
  const pos = new Float32Array(w * h * 3);
  const idx = new Uint32Array((w - 1) * (h - 1) * 6);
  let index = 0;
  let face = 0;
  for (let j = 0; j < h; j++) {
    const z = mix(z0, z1, j / (h - 1));
    for (let i = 0; i < w; i++) {
      const x = mix(x0, x1, i / (w - 1));
      pos[index++] = x;
      pos[index++] = terrain(x, z);
      pos[index++] = z;
    }
  }
  for (let j = 0; j < h - 1; j++) {
    for (let i = 0; i < w - 1; i++) {
      const x = mix(x0, x1, i / (w - 1));
      const z = mix(z0, z1, j / (h - 1));
      if (holes.some((b) => inBox(b, x + ((x1 - x0) / (w - 1)) * 0.5, z + ((z1 - z0) / (h - 1)) * 0.5))) {
        continue;
      }
      const a = j * w + i;
      const b = a + w;
      if (Math.abs(pos[a * 3 + 1] - pos[(b + 1) * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[(a + 1) * 3 + 1])) {
        idx[face++] = a;
        idx[face++] = b;
        idx[face++] = b + 1;
        idx[face++] = a;
        idx[face++] = b + 1;
        idx[face++] = a + 1;
      } else {
        idx[face++] = a;
        idx[face++] = b;
        idx[face++] = a + 1;
        idx[face++] = a + 1;
        idx[face++] = b;
        idx[face++] = b + 1;
      }
    }
  }
  const g = new T.BufferGeometry();
  if (options.skirt) {
    // Vertical skirt hanging under the border: it hides the T-junction cracks where a 0.5 m patch
    // meets the 2 m grid around it.
    const ring = [];
    for (let i = 0; i < w; i++) ring.push(i);
    for (let j = 1; j < h; j++) ring.push(j * w + w - 1);
    for (let i = w - 2; i >= 0; i--) ring.push((h - 1) * w + i);
    for (let j = h - 2; j > 0; j--) ring.push(j * w);
    const base = w * h;
    const all = new Float32Array((base + ring.length) * 3);
    const more = new Uint32Array(face + ring.length * 6);
    all.set(pos);
    more.set(idx.subarray(0, face));
    ring.forEach((v, k) => {
      all[(base + k) * 3] = pos[v * 3];
      all[(base + k) * 3 + 1] = pos[v * 3 + 1] - options.skirt;
      all[(base + k) * 3 + 2] = pos[v * 3 + 2];
    });
    let f = face;
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k];
      const b = ring[(k + 1) % ring.length];
      const c = base + k;
      const d = base + ((k + 1) % ring.length);
      more[f++] = a;
      more[f++] = c;
      more[f++] = b;
      more[f++] = b;
      more[f++] = c;
      more[f++] = d;
    }
    g.setAttribute("position", new T.BufferAttribute(all, 3));
    g.setIndex(new T.BufferAttribute(more, 1));
  } else {
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setIndex(new T.BufferAttribute(idx.subarray(0, face), 1));
  }
  g.computeVertexNormals();
  {
    // Grid normals from central differences over at least 2 m, reading the terrain function past the
    // border: neighbouring meshes (0.25-0.5 m patches, 2 m village grid, outer rings) then agree on
    // the normal along their shared edge. Per-mesh computeVertexNormals() saw one side only at the
    // borders and resolved finer relief in the patches, which drew a light/dark line along every
    // patch boundary.
    const n = g.attributes.normal.array;
    const dx = (x1 - x0) / (w - 1);
    const dz = (z1 - z0) / (h - 1);
    const kx = Math.max(1, Math.round(Math.max(2, steps) / dx));
    const kz = Math.max(1, Math.round(Math.max(2, steps) / dz));
    const Y = (i, j) =>
      i >= 0 && i < w && j >= 0 && j < h ? pos[(j * w + i) * 3 + 1] : terrain(x0 + i * dx, z0 + j * dz);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const gx = (Y(i + kx, j) - Y(i - kx, j)) / (2 * kx * dx);
        const gz = (Y(i, j + kz) - Y(i, j - kz)) / (2 * kz * dz);
        const l = Math.hypot(gx, 1, gz);
        const v = (j * w + i) * 3;
        n[v] = -gx / l;
        n[v + 1] = 1 / l;
        n[v + 2] = -gz / l;
      }
    }
  }
  if (options.skirt) {
    // Skirt vertices take the normal of the edge vertex above them, so lighting stays continuous.
    const n = g.attributes.normal.array;
    const base = w * h;
    const count = g.attributes.position.count - base;
    const ringIdx = [];
    for (let i = 0; i < w; i++) ringIdx.push(i);
    for (let j = 1; j < h; j++) ringIdx.push(j * w + w - 1);
    for (let i = w - 2; i >= 0; i--) ringIdx.push((h - 1) * w + i);
    for (let j = h - 2; j > 0; j--) ringIdx.push(j * w);
    for (let k = 0; k < count; k++) {
      for (let c = 0; c < 3; c++) n[(base + k) * 3 + c] = n[ringIdx[k] * 3 + c];
    }
  }
  if (options.detached) return g;
  const meshes = options.chunk ? terrainChunks(g, w, h, options.chunk) : [g];
  for (const geometry of meshes) {
    const mesh = new T.Mesh(releaseOnUpload(geometry), material);
    mesh.receiveShadow = steps <= 12;
    mesh.castShadow = steps <= 5;
    if (landscape) landscape.add(mesh);
  }
  return meshes;
}

// Split a hole-free terrain grid into blocks of `cells` x `cells` quads so that the camera
// frustum can cull the parts of the 88 km and 11 km rings that are out of view. Normals come
// from the complete grid and each quad keeps its diagonal, so the surface is unchanged.
export function terrainChunks(g, w, h, cells) {
  const pos = g.attributes.position.array;
  const nor = g.attributes.normal.array;
  const chunks = [];
  for (let cj = 0; cj < h - 1; cj += cells) {
    for (let ci = 0; ci < w - 1; ci += cells) {
      const i1 = Math.min(ci + cells, w - 1);
      const j1 = Math.min(cj + cells, h - 1);
      const cw = i1 - ci + 1;
      const ch = j1 - cj + 1;
      const p = new Float32Array(cw * ch * 3);
      const n = new Float32Array(cw * ch * 3);
      for (let j = 0; j < ch; j++) {
        const from = ((cj + j) * w + ci) * 3;
        p.set(pos.subarray(from, from + cw * 3), j * cw * 3);
        n.set(nor.subarray(from, from + cw * 3), j * cw * 3);
      }
      const idx =
        cw * ch < 65536
          ? new Uint16Array((cw - 1) * (ch - 1) * 6)
          : new Uint32Array((cw - 1) * (ch - 1) * 6);
      let face = 0;
      for (let j = 0; j < ch - 1; j++) {
        for (let i = 0; i < cw - 1; i++) {
          const a = j * cw + i;
          const b = a + cw;
          if (Math.abs(p[a * 3 + 1] - p[(b + 1) * 3 + 1]) < Math.abs(p[b * 3 + 1] - p[(a + 1) * 3 + 1])) {
            idx[face++] = a;
            idx[face++] = b;
            idx[face++] = b + 1;
            idx[face++] = a;
            idx[face++] = b + 1;
            idx[face++] = a + 1;
          } else {
            idx[face++] = a;
            idx[face++] = b;
            idx[face++] = a + 1;
            idx[face++] = a + 1;
            idx[face++] = b;
            idx[face++] = b + 1;
          }
        }
      }
      const chunk = new T.BufferGeometry();
      chunk.setAttribute("position", new T.BufferAttribute(p, 3));
      chunk.setAttribute("normal", new T.BufferAttribute(n, 3));
      chunk.setIndex(new T.BufferAttribute(idx, 1));
      chunks.push(chunk);
    }
  }
  return chunks;
}

// Concatenate terrain patches that share the material and shadow flags into one geometry.
export function mergedTerrain(geometries) {
  const count = geometries.reduce((s, g) => s + g.attributes.position.count, 0);
  const faces = geometries.reduce((s, g) => s + g.index.count, 0);
  const p = new Float32Array(count * 3);
  const n = new Float32Array(count * 3);
  const idx = count < 65536 ? new Uint16Array(faces) : new Uint32Array(faces);
  let vertex = 0;
  let face = 0;
  for (const g of geometries) {
    p.set(g.attributes.position.array, vertex * 3);
    n.set(g.attributes.normal.array, vertex * 3);
    const source = g.index.array;
    for (let i = 0; i < source.length; i++) idx[face + i] = source[i] + vertex;
    vertex += g.attributes.position.count;
    face += source.length;
  }
  const merged = new T.BufferGeometry();
  merged.setAttribute("position", new T.BufferAttribute(p, 3));
  merged.setAttribute("normal", new T.BufferAttribute(n, 3));
  merged.setIndex(new T.BufferAttribute(idx, 1));
  return merged;
}

export async function addTerrain({ geo, textureURLs, roadDetail, anisotropy, landscape }) {
  const { material: mat, forestFarTexture, groundDetail, roadDetailUniforms } = await terrainMaterial({
    geo,
    textureURLs,
    roadDetail,
    anisotropy,
  });
  await chargement.phase("terrain");
  const slice = timeSlicer();
  const far = terrainGrids.get("far");
  const mid = terrainGrids.get("mid");
  const core = terrainGrids.get("core");
  const box = (entry) => entry.box;
  const coreGround = (x, z) => {
    const d = edgeDist(box(core), x, z);
    return mix(sampleGrid(mid, x, z), sampleGrid(core, x, z), smooth(0, 25, d));
  };
  const midGround = (x, z) => {
    const d = edgeDist(box(mid), x, z);
    return mix(sampleGrid(far, x, z), sampleGrid(mid, x, z), smooth(0, 100, d));
  };
  // Shared edges use the coarse profile at the boundary and ease into the local LiDAR.
  function ring(outer, inner, resolution, sample) {
    const [x0, z0, x1, z1] = outer;
    const [a, b, c, d] = inner;
    for (const area of [
      [x0, z0, x1, b],
      [x0, d, x1, z1],
      [x0, b, a, d],
      [c, b, x1, d],
    ]) {
      terrainMesh(area, resolution, sample, mat, [], { chunk: 160 }, landscape);
    }
  }
  ring(box(far), box(mid), 90, (x, z) => sampleGrid(far, x, z));
  await slice();
  ring(box(mid), box(core), 14, (x, z) => edgeSmoothing(box(mid), 90, x, z, midGround, (a, b) => sampleGrid(far, a, b)));
  await slice();
  const patches = detailAreas.map((k) => terrainGrids.get(k));
  terrainMesh(box(core), 5, (x, z) => edgeSmoothing(box(core), 14, x, z, coreGround, midGround), mat, patches.map((p) => p.box), {}, landscape);
  for (const p of patches) {
    await slice();
    const step =
      p === terrainGrids.get("village") ? 2 : p === terrainGrids.get("stone") || p === terrainGrids.get("cross") ? 0.5 : 1;
    const housePatch = terrainGrids.get("home");
    const crossPatch = terrainGrids.get("crossDetail");
    const nested = p === terrainGrids.get("village") ? housePatch : p === terrainGrids.get("cross") ? crossPatch : null;
    const holes = nested ? [nested.box] : [];
    if (p === terrainGrids.get("village")) {
      for (const key of geo.roadsideTerrain || []) holes.push(terrainGrids.get(key).box);
    }
    terrainMesh(p.box, step, (x, z) => edgeSmoothing(p.box, 5, x, z, (a, b) => sampleGrid(p, a, b), coreGround), mat, holes, {}, landscape);
  }
  await slice();
  const housePatch = terrainGrids.get("home");
  if (housePatch) {
    terrainMesh(
      housePatch.box,
      0.25,
      ground,
      mat,
      (geo.roadsideTerrain || []).map((key) => terrainGrids.get(key).box),
      {},
      landscape
    );
  }
  const crossPatch = terrainGrids.get("crossDetail");
  if (crossPatch) terrainMesh(crossPatch.box, 0.2, ground, mat, [], {}, landscape);
  // The 59 roadside patches share the material and shadow flags: merge them by 160 m cell,
  // which keeps culling local but replaces 59 draw calls (and 59 shadow draws) by a few.
  const clusters = new Map();
  const village = terrainGrids.get("village");
  const cutBox = (b, grid, s) => {
    const lo = (v, o) => o + s * Math.ceil((v - o - s / 2) / s);
    const hi = (v, o) => o + s + s * Math.floor((v - o - s / 2) / s);
    return [lo(b[0], grid.box[0]), lo(b[1], grid.box[1]), hi(b[2], grid.box[0]), hi(b[3], grid.box[1])];
  };
  for (const key of geo.roadsideTerrain || []) {
    await slice();
    const patch = terrainGrids.get(key);
    const [x0, z0, x1, z1] = patch.box;
    const inHome = housePatch && inBox(housePatch.box, (x0 + x1) / 2, (z0 + z1) / 2);
    const drawBox = inHome ? cutBox(patch.box, housePatch, 0.25) : village ? cutBox(patch.box, village, 2) : patch.box;
    const cell = Math.floor((x0 + x1) / 320) + "," + Math.floor((z0 + z1) / 320);
    if (!clusters.has(cell)) clusters.set(cell, []);
    clusters.get(cell).push(terrainMesh(drawBox, 0.5, ground, mat, [], { detached: true, skirt: 0.4 }, landscape));
  }
  for (const geometries of clusters.values()) {
    const mesh = new T.Mesh(releaseOnUpload(mergedTerrain(geometries)), mat);
    mesh.receiveShadow = mesh.castShadow = true;
    landscape.add(mesh);
  }
  return { forestFarTexture, groundDetail, roadDetailUniforms };
}
