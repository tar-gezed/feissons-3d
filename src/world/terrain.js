import * as T from "three";
import { clamp, mix, smooth, seedRandom, inBox } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { chargement } from "../ui/loading.js";
import { releaseOnUpload, splitIntoTiles } from "../buildings/batch.js";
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
  villageSurfaceBox,
} from "./grids.js";
import { cutBox } from "./terrainMath.js";

export async function loadLandCover(url, anisotropy) {
  // <img> decoding is kept: an ImageBitmap decode (off the main thread) gave texels a few 1/255
  // steps apart from the <img> upload, which showed in the rendered image.
  const texture = await new T.TextureLoader().loadAsync(assetUrl(url));
  texture.flipY = true;
  texture.colorSpace = T.NoColorSpace;
  texture.anisotropy = anisotropy(6);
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
  const url = typeof meadowMeta === "string" ? meadowMeta : meadowMeta?.url;
  const tex = await new T.TextureLoader().loadAsync(assetUrl(url));
  // CRITICAL: terrainFrag.glsl samples uMeadowTone directly with north-to-south fieldUV (no V-flip).
  tex.flipY = false;
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  if (quality.releaseCpuCopies) {
    tex.onUpdate = () => {
      tex.image = null;
    };
  }
  return tex;
}

export async function terrainMaterial({ geo, textureURLs, roadDetail, anisotropy }) {
  const loader = new T.TextureLoader();
  const [wearAtlas, wearIndex, textures, roadCore, roadVillage, meadowTone, forestFar] = await Promise.all([
    loader.loadAsync(assetUrl(roadDetail.atlas)),
    loader.loadAsync(assetUrl(roadDetail.index)),
    Promise.all(["landMid", "landCore", "landVillage"].map((key) => loadLandCover(textureURLs[key], anisotropy))),
    loadLandCover(textureURLs.ignRoadCore, anisotropy),
    loadLandCover(textureURLs.ignRoadVillage, anisotropy),
    meadowToneTexture(textureURLs.meadowTone, anisotropy),
    loadLandCover(textureURLs.forestFar, anisotropy),
  ]);
  wearAtlas.flipY = true;
  wearAtlas.colorSpace = T.NoColorSpace;
  wearAtlas.anisotropy = anisotropy(4);
  wearIndex.flipY = true;
  wearIndex.colorSpace = T.NoColorSpace;
  wearIndex.minFilter = wearIndex.magFilter = T.NearestFilter;
  wearIndex.generateMipmaps = false;
  if (quality.releaseCpuCopies) {
    wearAtlas.onUpdate = () => {
      wearAtlas.image = null;
    };
    wearIndex.onUpdate = () => {
      wearIndex.image = null;
    };
  }

  const names = ["landMid", "landCore", "landVillage"];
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

function geometryFromRaw(raw) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(raw.positions, 3));
  g.setAttribute("normal", new T.BufferAttribute(raw.normals, 3));
  g.setIndex(new T.BufferAttribute(raw.indices, 1));
  return g;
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

function ringAreas(outer, inner) {
  const [x0, z0, x1, z1] = outer;
  const [a, b, c, d] = inner;
  return [
    [x0, z0, x1, b],
    [x0, d, x1, z1],
    [x0, b, a, d],
    [c, b, x1, d],
  ];
}

async function runWorkerMeshJobs(pool, jobs) {
  const workerCount = pool.terrainWorkers.length;
  const buckets = Array.from({ length: workerCount }, () => []);
  jobs.forEach((job, i) => {
    buckets[i % workerCount].push(job);
  });
  const responses = await Promise.all(
    buckets.map((bucket, idx) =>
      bucket.length ? pool.runTerrain("buildMeshJobs", { jobs: bucket }, [], idx) : Promise.resolve({ jobs: [] })
    )
  );
  return responses.flatMap((r) => r.jobs);
}

export async function addTerrain({ geo, textureURLs, roadDetail, anisotropy, landscape, pool }) {
  const far = terrainGrids.get("far");
  const mid = terrainGrids.get("mid");
  const core = terrainGrids.get("core");
  const housePatch = terrainGrids.get("home");
  const crossPatch = terrainGrids.get("crossDetail");
  const patches = detailAreas.map((k) => terrainGrids.get(k));

  const jobs = [];
  let jobId = 0;
  for (const area of ringAreas(far.box, mid.box)) {
    jobs.push({ id: jobId++, kind: "mesh", box: area, steps: 90, sampler: "far", holes: [], options: { chunk: 160 } });
  }
  for (const area of ringAreas(mid.box, core.box)) {
    jobs.push({ id: jobId++, kind: "mesh", box: area, steps: 14, sampler: "midRing", holes: [], options: { chunk: 160 } });
  }
  jobs.push({
    id: jobId++,
    kind: "mesh",
    box: core.box,
    steps: 5,
    sampler: "coreRing",
    holes: patches.map((p) => p.box),
    options: {},
  });
  for (const key of detailAreas) {
    const p = terrainGrids.get(key);
    const step = key === "village" ? 2 : key === "stone" || key === "cross" ? 0.5 : 1;
    const nested = key === "village" ? housePatch : key === "cross" ? crossPatch : null;
    const holes = nested ? [nested.box] : [];
    // Keep Stage 1 village unholed for roadside patches; Stage 2 swaps to holed village + roadside meshes.
    const tag = key === "village" ? "swappable" : null;
    jobs.push({ id: jobId++, kind: "mesh", box: p.box, steps: step, sampler: { kind: "detail", key }, holes, options: {}, tag });
  }
  if (housePatch) {
    jobs.push({
      id: jobId++,
      kind: "mesh",
      box: housePatch.box,
      steps: 0.25,
      sampler: "ground",
      holes: [],
      options: {},
      tag: "swappable",
    });
  }
  if (crossPatch) {
    jobs.push({
      id: jobId++,
      kind: "mesh",
      box: crossPatch.box,
      steps: 0.2,
      sampler: "ground",
      holes: [],
      options: {},
    });
  }

  // Load WebP textures on main thread while terrainWorkers compute Stage 1 terrain meshes in parallel.
  const matPromise = terrainMaterial({ geo, textureURLs, roadDetail, anisotropy });
  await chargement.phase("terrain");
  const [{ material: mat, forestFarTexture, groundDetail, roadDetailUniforms }, meshResults] = await Promise.all([
    matPromise,
    runWorkerMeshJobs(pool, jobs),
  ]);
  meshResults.sort((a, b) => a.id - b.id);
  for (const res of meshResults) {
    for (const raw of res.meshes) {
      const mesh = new T.Mesh(releaseOnUpload(geometryFromRaw(raw)), mat);
      mesh.receiveShadow = raw.receiveShadow;
      mesh.castShadow = raw.castShadow;
      if (res.tag === "swappable") {
        mesh.name = "swappable";
        mesh.userData.swappable = true;
      }
      landscape.add(mesh);
    }
  }
  return { material: mat, forestFarTexture, groundDetail, roadDetailUniforms };
}

export async function addRoadsideTerrainStage2({ geo, mat, landscape, pool }) {
  const village = terrainGrids.get("village");
  const housePatch = terrainGrids.get("home");
  const roadsideBoxes = (geo.roadsideTerrain || []).map((key) => terrainGrids.get(key).box);

  const jobs = [];
  let jobId = 0;
  if (village) {
    const holes = housePatch ? [housePatch.box, ...roadsideBoxes] : roadsideBoxes;
    jobs.push({
      id: jobId++,
      kind: "mesh",
      box: village.box,
      steps: 2,
      sampler: { kind: "detail", key: "village" },
      holes,
      options: {},
    });
  }
  if (housePatch) {
    jobs.push({
      id: jobId++,
      kind: "mesh",
      box: housePatch.box,
      steps: 0.25,
      sampler: "ground",
      holes: roadsideBoxes,
      options: {},
    });
  }

  const clusters = new Map();
  for (const key of geo.roadsideTerrain || []) {
    const patch = terrainGrids.get(key);
    const [x0, z0, x1, z1] = patch.box;
    const inHome = housePatch && inBox(housePatch.box, (x0 + x1) / 2, (z0 + z1) / 2);
    const drawBox = inHome ? cutBox(patch.box, housePatch, 0.25) : village ? cutBox(patch.box, village, 2) : patch.box;
    const cell = Math.floor((x0 + x1) / 320) + "," + Math.floor((z0 + z1) / 320);
    if (!clusters.has(cell)) clusters.set(cell, []);
    clusters.get(cell).push(drawBox);
  }
  for (const patches of clusters.values()) {
    jobs.push({ id: jobId++, kind: "roadsideCluster", patches });
  }

  const meshResults = await runWorkerMeshJobs(pool, jobs);
  meshResults.sort((a, b) => a.id - b.id);

  // Build new meshes inside a temporary group so splitIntoTiles never touches already-uploaded Stage 1 meshes.
  const tempGroup = new T.Group();
  for (const res of meshResults) {
    for (const raw of res.meshes) {
      const mesh = new T.Mesh(releaseOnUpload(geometryFromRaw(raw)), mat);
      mesh.receiveShadow = raw.receiveShadow;
      mesh.castShadow = raw.castShadow;
      tempGroup.add(mesh);
    }
  }
  splitIntoTiles(tempGroup);

  // Swap out temporary Stage 1 unholed village/home tiles cleanly.
  for (const oldMesh of [...landscape.children]) {
    if (oldMesh.name !== "swappable" && !oldMesh.userData?.swappable) continue;
    landscape.remove(oldMesh);
    oldMesh.geometry.dispose();
  }

  for (const mesh of [...tempGroup.children]) {
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    landscape.add(mesh);
  }
}
