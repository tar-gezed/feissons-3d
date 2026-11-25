import { clamp, mix, smooth, vector, inBox, edgeDist } from "../core/utils.js";
import { chargement } from "../ui/loading.js";

export const FRAME = { x: 978100, north: 6492000, datum: 1200 };
export const sunDirection = vector(-0.77, 0.60, 0.50).normalize();

// Extent of the photo-traced surface mask (asphalt, gravel, earth track and concrete at 0.25 m per
// pixel). It reaches further south than the IGN reference orthophoto so that the lower Villard is
// drawn at the same resolution as the village. tools/review/surfaces.py rebuilds the texture and
// checks this box.
export const villageSurfaceBox=[-480,-360,410,450];

export const terrainGrids = new Map();

let currentGeo = null;
// Box around the 59 roadside patches: points outside it skip their loop (labels and the free
// camera call ground() thousands of times per frame).
let roadsideBounds = null;

export function setGridContext(geo) {
  currentGeo = geo;
  roadsideBounds = null;
}

export function resetRoadsideBounds() {
  roadsideBounds = null;
}

export function base64Bytes(base64) {
  if (typeof Uint8Array.fromBase64 === "function") return Uint8Array.fromBase64(base64);
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function decompressed(base64) {
  const bytes = base64Bytes(base64);
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")));
}

export async function decompressedUrl(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return new Response(res.body.pipeThrough(new DecompressionStream("gzip")));
}

async function fetchGzipJson(url) {
  const response = await decompressedUrl(url);
  return response.json();
}

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

const BASE_URL = import.meta.env.BASE_URL.endsWith("/")
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

export function assetUrl(path) {
  if (!path || /^(?:[a-z]+:|\/\/)/i.test(path) || path.startsWith(BASE_URL)) return path;
  return `${BASE_URL}${path.replace(/^\/+/, "")}`;
}

export async function loadScenePayloads() {
  const dataPromise = Promise.all([
    fetchGzipJson(assetUrl("assets/data/geography.json.gz")),
    fetchGzipJson(assetUrl("assets/data/reconstructed-roofs.json.gz")),
  ]).then((res) => {
    chargement.jalon(0.8);
    return res;
  });

  const texPromise = Promise.all([
    fetchJson(assetUrl("assets/data/orthophotos.json")),
    fetchJson(assetUrl("assets/data/road-detail.json")),
  ]).then((res) => {
    chargement.jalon(0.98);
    return res;
  });

  const [[geo, roofData], [rawOrthophotos, rawRoadDetail]] = await Promise.all([dataPromise, texPromise]);
  const orthophotos = {
    ...rawOrthophotos,
    landCore: assetUrl(rawOrthophotos.landCore),
    landVillage: assetUrl(rawOrthophotos.landVillage),
    landMid: assetUrl(rawOrthophotos.landMid),
    ignRoadCore: assetUrl(rawOrthophotos.ignRoadCore),
    ignRoadVillage: assetUrl(rawOrthophotos.ignRoadVillage),
    forestFar: assetUrl(rawOrthophotos.forestFar),
    meadowTone: rawOrthophotos.meadowTone
      ? { ...rawOrthophotos.meadowTone, url: assetUrl(rawOrthophotos.meadowTone.url) }
      : rawOrthophotos.meadowTone,
  };
  const roadDetail = {
    ...rawRoadDetail,
    atlas: assetUrl(rawRoadDetail.atlas),
    index: assetUrl(rawRoadDetail.index),
  };
  return { geo, roofData, orthophotos, roadDetail };
}

export async function decodeGrid(key, entry) {
  const encoded = entry.b64;
  entry.b64 = null; // geo.terrain keeps the metadata; the decoded heights live in terrainGrids.
  const bytes = new Uint8Array(await decompressed(encoded).arrayBuffer());
  const { w, h } = entry;
  const heights = new Float32Array(w * h);
  if (entry.codec === "grad") {
    // Lossless "grad" codec of tools/perf/pack_payload.py: each 16-bit sample is predicted by
    // west + north - north-west and the zigzag residual (mod 65536) is stored as a plane of low
    // bytes followed by a plane of high bytes, which gzip packs about 30 % tighter than row deltas.
    const n = w * h;
    const values = new Int32Array(n);
    for (let j = 0, i = 0; j < h; j++) {
      for (let c = 0; c < w; c++, i++) {
        const z = bytes[i] | (bytes[n + i] << 8);
        const residual = (z >>> 1) ^ -(z & 1);
        const predicted =
          j === 0
            ? c === 0
              ? 0
              : values[i - 1]
            : c === 0
              ? values[i - w]
              : values[i - 1] + values[i - w] - values[i - w - 1];
        const value = (predicted + residual) & 65535;
        values[i] = value;
        heights[i] = value / (entry.scale || 10) - (entry.offset ?? 1250);
      }
    }
  } else {
    const delta = new Uint16Array(bytes.buffer, 0, w * h);
    for (let row = 0; row < h; row++) {
      let value = 0;
      const start = row * w;
      for (let i = start; i < start + w; i++) {
        value = (value + delta[i]) & 65535;
        heights[i] = value / (entry.scale || 10) - (entry.offset ?? 1250);
      }
    }
  }
  terrainGrids.set(key, { ...entry, b64: null, heights });
}

export function sampleGrid(grid, x, z) {
  const [x0, z0, x1, z1] = grid.box;
  const gx = clamp((x - x0) / (x1 - x0)) * (grid.w - 1);
  const gz = clamp((z - z0) / (z1 - z0)) * (grid.h - 1);
  const i = Math.min(grid.w - 2, Math.floor(gx));
  const j = Math.min(grid.h - 2, Math.floor(gz));
  const k = i + j * grid.w;
  const f = gx - i;
  const g = gz - j;
  return mix(
    mix(grid.heights[k], grid.heights[k + 1], f),
    mix(grid.heights[k + grid.w], grid.heights[k + grid.w + 1], f),
    g
  );
}

export const detailAreas = ["village", "cross", "stone", "chapel"];

export function edgeSmoothing(inner, spacing, x, z, sample, outerSample) {
  const edge = edgeDist(inner, x, z);
  if (edge > spacing * 1.4) return sample(x, z);
  const [a, b, c, d] = inner;
  const sides = [Math.abs(x - a), Math.abs(z - b), Math.abs(x - c), Math.abs(z - d)];
  const side = sides.indexOf(Math.min(...sides));
  const along = side % 2 === 0 ? z : x;
  const lo = side % 2 === 0 ? b : a;
  const hi = side % 2 === 0 ? d : c;
  const l = clamp(lo + Math.floor((along - lo) / spacing) * spacing, lo, hi);
  const r = Math.min(l + spacing, hi);
  const f = r > l ? (along - l) / (r - l) : 0;
  const p = side % 2 === 0 ? (side === 0 ? a : c) : side === 1 ? b : d;
  const value =
    side % 2 === 0
      ? mix(outerSample(p, l), outerSample(p, r), f)
      : mix(outerSample(l, p), outerSample(r, p), f);
  return mix(value, sample(x, z), smooth(0, spacing * 1.4, edge));
}

export function villageGround(x, z) {
  const village = terrainGrids.get("village");
  const home = terrainGrids.get("home");
  const broad = (a, b) => sampleGrid(village, a, b);
  if (home && inBox(home.box, x, z)) {
    return edgeSmoothing(home.box, 2, x, z, (a, b) => sampleGrid(home, a, b), broad);
  }
  return broad(x, z);
}

export function roadsideGround(patch, x, z) {
  // The roadside LiDAR grids differ from the 2 m village grid by up to 1.4 m along their edges: a 2 m
  // blend made a visible crease along every straight patch border. Blend over up to 7 m instead
  // (at most a quarter of the patch's short side), so the road detail in the middle is kept.
  const [x0, z0, x1, z1] = patch.box;
  const blend = Math.min(7, Math.max(2, 0.25 * Math.min(x1 - x0, z1 - z0)));
  return mix(villageGround(x, z), sampleGrid(patch, x, z), smooth(0, blend, edgeDist(patch.box, x, z)));
}

// Floors cut into the surveyed ground: inside each oriented rectangle the ground never rises above
// `level`, and recovers the survey over `feather` metres outside it. Applied in ground() itself, so
// that the 0.5 m roadside patches (meshed through ground()) follow it across their blended borders,
// where a grid edit alone is pulled back up by the border interpolation.
export const groundFloors = [
  // Lavoir on the D89B: the shelter straddles the southern border of the roadside7 patch (z = 18).
  { a: [-71.5, 23.7], along: [0.69048, -0.72336], u: [-0.05, 6.13], d: [-2.5, 0.25], level: 54.3, feather: 0.15 },
  // East patio of the Maison du Villard (slab top 7.93): the slope rose through the pavers (owner's review).
  { a: [-62.55, 201.65], along: [0.98499, -0.17263], u: [6.1, 11.75], d: [-5.5, -1.45], level: 7.78, feather: 0.25 },
  // Woodshed 44 next to it, dug into the bank: earth floor of the open bay, floor of the closed bay.
  // The cut reaches half a metre past the walls (one patch cell) so no slope crosses inside; the roof
  // overhangs cover that strip.
  { a: [-56.55, 262.45], along: [0.9947, -0.1024], u: [-0.45, 3.55], d: [-3.15, 0.05], level: -16.95, feather: 0.15 },
  { a: [-56.55, 262.45], along: [0.9947, -0.1024], u: [3.55, 7.0], d: [-3.15, 0.05], level: -17.35, feather: 0.15 },
  // Bread oven shelter of Le Villard: its floor slab is level; the slope rose 1 m inside it.
  { a: [-47.52, 263.48], along: [0.898, -0.439], u: [0, 7.13], d: [-2.79, 1.37], level: -17.48, feather: 0.3 },
].map((f) => {
  const n = [f.along[1], -f.along[0]].map((v) => -v);
  const corners = [
    [f.u[0], f.d[0]],
    [f.u[1], f.d[0]],
    [f.u[1], f.d[1]],
    [f.u[0], f.d[1]],
  ].map(([u, d]) => [f.a[0] + f.along[0] * u + n[0] * d, f.a[1] + f.along[1] * u + n[1] * d]);
  const xs = corners.map((p) => p[0]);
  const zs = corners.map((p) => p[1]);
  const r = f.feather;
  return { ...f, n, box: [Math.min(...xs) - r, Math.min(...zs) - r, Math.max(...xs) + r, Math.max(...zs) + r] };
});

export function ground(x, z) {
  const h = surveyGround(x, z);
  for (const f of groundFloors) {
    if (h <= f.level || !inBox(f.box, x, z)) continue;
    const dx = x - f.a[0];
    const dz = z - f.a[1];
    const u = dx * f.along[0] + dz * f.along[1];
    const d = dx * f.n[0] + dz * f.n[1];
    const out = Math.hypot(Math.max(f.u[0] - u, 0, u - f.u[1]), Math.max(f.d[0] - d, 0, d - f.d[1]));
    if (out < f.feather) return mix(f.level, h, smooth(0, f.feather, out));
  }
  return h;
}

export function surveyGround(x, z) {
  if (!roadsideBounds && currentGeo) {
    roadsideBounds = [Infinity, Infinity, -Infinity, -Infinity];
    for (const key of currentGeo.roadsideTerrain || []) {
      const [x0, z0, x1, z1] = terrainGrids.get(key).box;
      roadsideBounds = [
        Math.min(roadsideBounds[0], x0),
        Math.min(roadsideBounds[1], z0),
        Math.max(roadsideBounds[2], x1),
        Math.max(roadsideBounds[3], z1),
      ];
    }
  }
  if (!roadsideBounds || inBox(roadsideBounds, x, z)) {
    for (const key of currentGeo?.roadsideTerrain || []) {
      const patch = terrainGrids.get(key);
      if (inBox(patch.box, x, z)) {
        return edgeSmoothing(patch.box, 2, x, z, (a, b) => roadsideGround(patch, a, b), villageGround);
      }
    }
  }
  const cross = terrainGrids.get("crossDetail");
  if (cross && inBox(cross.box, x, z)) {
    const broad = terrainGrids.get("cross");
    return mix(sampleGrid(broad, x, z), sampleGrid(cross, x, z), smooth(0, 1.2, edgeDist(cross.box, x, z)));
  }
  const home = terrainGrids.get("home");
  if (home && inBox(home.box, x, z)) return villageGround(x, z);
  for (const key of detailAreas) {
    const patch = terrainGrids.get(key);
    if (inBox(patch.box, x, z)) return sampleGrid(patch, x, z);
  }
  for (const key of ["core", "mid"]) {
    const tile = terrainGrids.get(key);
    const dist = edgeDist(tile.box, x, z);
    if (dist >= 0) {
      const outer = terrainGrids.get(key === "core" ? "mid" : "far");
      return mix(sampleGrid(outer, x, z), sampleGrid(tile, x, z), smooth(0, key === "core" ? 25 : 100, dist));
    }
  }
  return sampleGrid(terrainGrids.get("far"), x, z);
}
