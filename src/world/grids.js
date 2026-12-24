import { vector } from "../core/utils.js";
import { chargement } from "../ui/loading.js";
import { fetchArrayBuffer, fetchWithRetry } from "./fetchBinary.js";
import { terrainGrids, decodeGradBytes } from "./terrainMath.js";

export { fetchArrayBuffer, fetchWithRetry };

export {
  terrainGrids,
  setGridContext,
  getGridContext,
  resetRoadsideBounds,
  decodeGradBytes,
  sampleGrid,
  detailAreas,
  nestedGrids,
  edgeSmoothing,
  villageGround,
  roadsideGround,
  groundFloors,
  ground,
  surveyGround,
} from "./terrainMath.js";

export const FRAME = { x: 978100, north: 6492000, datum: 1200 };
export const sunDirection = vector(-0.77, 0.60, 0.50).normalize();

// Extent of the photo-traced surface mask (asphalt, gravel, earth track and concrete at 0.25 m per
// pixel). It reaches further south than the IGN reference orthophoto so that the lower Villard is
// drawn at the same resolution as the village. tools/review/surfaces.py rebuilds the texture and
// checks this box.
export const villageSurfaceBox=[-480,-360,410,450];

const RAW_BASE_URL = import.meta.env?.BASE_URL ?? "/";
const BASE_URL = RAW_BASE_URL.endsWith("/") ? RAW_BASE_URL : `${RAW_BASE_URL}/`;
const METADATA_HASH = typeof __METADATA_HASH__ !== "undefined" ? __METADATA_HASH__ : "";
let assetHashes = {};

export function setAssetHashes(hashes) {
  assetHashes = hashes && typeof hashes === "object" ? hashes : {};
}

function normalizeAssetRelKey(cleanPath) {
  let p = cleanPath;
  if (p.startsWith(BASE_URL)) p = p.slice(BASE_URL.length);
  p = p.replace(/^(?:\.\/|\/)+/, "");
  if (p.startsWith("assets/")) return p.slice("assets/".length);
  return null;
}

function appendVersionParam(url, hash) {
  if (!hash || /[?&]v=/.test(url)) return url;
  const [beforeHash, frag] = url.split("#", 2);
  const sep = beforeHash.includes("?") ? "&" : "?";
  return `${beforeHash}${sep}v=${encodeURIComponent(hash)}${frag != null ? `#${frag}` : ""}`;
}

export function assetUrl(path) {
  if (!path) return path;
  if (/^(?:[a-z]+:|\/\/)/i.test(path)) return path;
  let resolved = path;
  if (!resolved.startsWith(BASE_URL)) {
    resolved = `${BASE_URL}${resolved.replace(/^\/+/, "")}`;
  }
  const cleanNoQuery = resolved.split(/[?#]/, 1)[0];
  const relKey = normalizeAssetRelKey(cleanNoQuery);
  if (relKey === "data/metadata.json") {
    return appendVersionParam(resolved, METADATA_HASH);
  }
  const hash = relKey ? assetHashes[relKey] : "";
  return appendVersionParam(resolved, hash);
}

export function absAssetUrl(path) {
  return new URL(assetUrl(path), document.baseURI).href;
}

export function fetchJson(url, opts = {}) {
  return fetchWithRetry(url, { ...opts, parse: (res) => res.json() });
}

const asciiDecoder = new TextDecoder("ascii");
const LANDMARKS = ["", "church", "chapel", "mairie"];
const ROOF_MAT_ENUM = [null, "zinc", "rustedZinc", "streakedZinc", "slate", "timber", "plaster"];

export function parseBuildingsHeader(buffer) {
  if (buffer.byteLength < 24) throw new Error(`buildings.bin too small: ${buffer.byteLength}`);
  const bytes = new Uint8Array(buffer);
  if (bytes[0] !== 0x46 || bytes[1] !== 0x42 || bytes[2] !== 0x4c || bytes[3] !== 0x44) {
    throw new Error("Invalid buildings.bin magic");
  }
  const view = new DataView(buffer);
  const version = view.getUint32(4, true);
  if (version !== 2) throw new Error(`Unsupported buildings.bin version: ${version}`);
  const near1Count = view.getUint32(8, true);
  const near0Count = view.getUint32(12, true);
  const near1ByteLength = view.getUint32(16, true);
  const near0ByteLength = view.getUint32(20, true);
  if (24 + near1ByteLength + near0ByteLength !== buffer.byteLength) {
    throw new Error(
      `buildings.bin length mismatch: 24 + ${near1ByteLength} + ${near0ByteLength} !== ${buffer.byteLength}`
    );
  }
  return { version, near1Count, near0Count, near1ByteLength, near0ByteLength };
}

export function parseBuildingsNear1(buffer, header) {
  const { near1Count, near1ByteLength } = header;
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const out = new Array(near1Count);
  let pos = 24;
  for (let b = 0; b < near1Count; b++) {
    const flags = bytes[pos];
    const r = bytes[pos + 1];
    const g = bytes[pos + 2];
    const bl = bytes[pos + 3];
    const near = flags & 1;
    const style = (flags >> 1) & 3;
    const landmark = LANDMARKS[(flags >> 3) & 3] || "";
    const base = view.getFloat32(pos + 4, true);
    const axisX = view.getFloat32(pos + 8, true);
    const axisZ = view.getFloat32(pos + 12, true);
    const ringCount = bytes[pos + 16];
    const fidLen = bytes[pos + 17];
    pos += 18;
    const fid = fidLen ? asciiDecoder.decode(bytes.subarray(pos, pos + fidLen)) : "";
    pos += fidLen;
    const rings = new Array(ringCount);
    for (let ri = 0; ri < ringCount; ri++) {
      const nPts = view.getUint16(pos, true);
      pos += 2;
      const ring = new Array(nPts);
      for (let pi = 0; pi < nPts; pi++) {
        ring[pi] = [
          view.getFloat32(pos, true),
          view.getFloat32(pos + 4, true),
          view.getFloat32(pos + 8, true),
        ];
        pos += 12;
      }
      rings[ri] = ring;
    }
    const nVerts = view.getUint16(pos, true);
    const nTris = view.getUint16(pos + 2, true);
    pos += 4;
    const vertsPos = pos;
    pos += nVerts * 12;
    const roof = new Array(nTris * 9);
    for (let ti = 0; ti < nTris * 3; ti++) {
      const vi = view.getUint16(pos, true);
      pos += 2;
      const vo = vertsPos + vi * 12;
      const ro = ti * 3;
      roof[ro] = view.getFloat32(vo, true);
      roof[ro + 1] = view.getFloat32(vo + 4, true);
      roof[ro + 2] = view.getFloat32(vo + 8, true);
    }
    out[b] = [rings, roof, base, [r, g, bl], style, near, landmark, [axisX, axisZ], fid];
  }
  if (pos !== 24 + near1ByteLength) {
    throw new Error(`buildings.bin near=1 end offset ${pos} !== ${24 + near1ByteLength}`);
  }
  return out;
}

export function parseBuildingsNear0(buffer, header, coordScale = 0.01) {
  const { near0Count, near1ByteLength, near0ByteLength } = header;
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const out = new Array(near0Count);
  const startPos = 24 + near1ByteLength;
  let pos = startPos;
  for (let b = 0; b < near0Count; b++) {
    const flags = bytes[pos];
    const r = bytes[pos + 1];
    const g = bytes[pos + 2];
    const bl = bytes[pos + 3];
    const style = (flags >> 1) & 3;
    const base = view.getFloat32(pos + 4, true);
    const ox = view.getFloat32(pos + 8, true);
    const oz = view.getFloat32(pos + 12, true);
    const axisX = view.getInt16(pos + 16, true) / 32767.0;
    const axisZ = view.getInt16(pos + 18, true) / 32767.0;
    const ringCount = bytes[pos + 20];
    pos += 21;
    const rings = new Array(ringCount);
    for (let ri = 0; ri < ringCount; ri++) {
      const nPts = view.getUint16(pos, true);
      pos += 2;
      const ring = new Array(nPts);
      for (let pi = 0; pi < nPts; pi++) {
        ring[pi] = [
          ox + view.getInt16(pos, true) * coordScale,
          oz + view.getInt16(pos + 2, true) * coordScale,
          base + view.getInt16(pos + 4, true) * coordScale,
        ];
        pos += 6;
      }
      rings[ri] = ring;
    }
    const nVerts = view.getUint16(pos, true);
    const nTris = view.getUint16(pos + 2, true);
    pos += 4;
    const vertsPos = pos;
    pos += nVerts * 6;
    const roof = new Array(nTris * 9);
    for (let ti = 0; ti < nTris * 3; ti++) {
      const vi = view.getUint16(pos, true);
      pos += 2;
      const vo = vertsPos + vi * 6;
      const ro = ti * 3;
      roof[ro] = ox + view.getInt16(vo, true) * coordScale;
      roof[ro + 1] = oz + view.getInt16(vo + 2, true) * coordScale;
      roof[ro + 2] = base + view.getInt16(vo + 4, true) * coordScale;
    }
    out[b] = [rings, roof, base, [r, g, bl], style, 0, "", [axisX, axisZ], ""];
  }
  if (pos !== startPos + near0ByteLength) {
    throw new Error(`buildings.bin near=0 end offset ${pos} !== ${startPos + near0ByteLength}`);
  }
  return out;
}

export async function parseBuildingsNear0Async(buffer, header, coordScale = 0.01, slice = null) {
  const { near0Count, near1ByteLength, near0ByteLength } = header;
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const out = new Array(near0Count);
  const startPos = 24 + near1ByteLength;
  let pos = startPos;
  for (let b = 0; b < near0Count; b++) {
    if (slice && (b & 63) === 0) await slice();
    const flags = bytes[pos];
    const r = bytes[pos + 1];
    const g = bytes[pos + 2];
    const bl = bytes[pos + 3];
    const style = (flags >> 1) & 3;
    const base = view.getFloat32(pos + 4, true);
    const ox = view.getFloat32(pos + 8, true);
    const oz = view.getFloat32(pos + 12, true);
    const axisX = view.getInt16(pos + 16, true) / 32767.0;
    const axisZ = view.getInt16(pos + 18, true) / 32767.0;
    const ringCount = bytes[pos + 20];
    pos += 21;
    const rings = new Array(ringCount);
    for (let ri = 0; ri < ringCount; ri++) {
      const nPts = view.getUint16(pos, true);
      pos += 2;
      const ring = new Array(nPts);
      for (let pi = 0; pi < nPts; pi++) {
        ring[pi] = [
          ox + view.getInt16(pos, true) * coordScale,
          oz + view.getInt16(pos + 2, true) * coordScale,
          base + view.getInt16(pos + 4, true) * coordScale,
        ];
        pos += 6;
      }
      rings[ri] = ring;
    }
    const nVerts = view.getUint16(pos, true);
    const nTris = view.getUint16(pos + 2, true);
    pos += 4;
    const vertsPos = pos;
    pos += nVerts * 6;
    const roof = new Array(nTris * 9);
    for (let ti = 0; ti < nTris * 3; ti++) {
      const vi = view.getUint16(pos, true);
      pos += 2;
      const vo = vertsPos + vi * 6;
      const ro = ti * 3;
      roof[ro] = ox + view.getInt16(vo, true) * coordScale;
      roof[ro + 1] = oz + view.getInt16(vo + 2, true) * coordScale;
      roof[ro + 2] = base + view.getInt16(vo + 4, true) * coordScale;
    }
    out[b] = [rings, roof, base, [r, g, bl], style, 0, "", [axisX, axisZ], ""];
  }
  if (pos !== startPos + near0ByteLength) {
    throw new Error(`buildings.bin near=0 end offset ${pos} !== ${startPos + near0ByteLength}`);
  }
  return out;
}

export function parseRoofsBin(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const roofCount = view.getUint16(0, true);
  const patchCount = view.getUint16(2, true);
  let pos = 4;
  const roofs = {};
  for (let r = 0; r < roofCount; r++) {
    const fidLen = bytes[pos];
    const flags = bytes[pos + 1];
    pos += 2;
    const fid = asciiDecoder.decode(bytes.subarray(pos, pos + fidLen));
    pos += fidLen;
    const hasMinMax = Boolean(flags & 1);
    const hasColor = Boolean(flags & 2);
    const material = ROOF_MAT_ENUM[(flags >> 2) & 7];
    const roof = {};
    if (material != null) roof.material = material;
    if (hasMinMax) {
      roof.minHeight = view.getFloat32(pos, true);
      roof.maxHeight = view.getFloat32(pos + 4, true);
      pos += 8;
    }
    if (hasColor) {
      roof.color = view.getUint32(pos, true);
      pos += 4;
    }
    const meshCount = view.getUint32(pos, true);
    pos += 4;
    const mesh = new Array(meshCount);
    for (let i = 0; i < meshCount; i++) {
      mesh[i] = view.getFloat32(pos, true);
      pos += 4;
    }
    roof.mesh = mesh;

    const eavesCount = view.getUint32(pos, true);
    pos += 4;
    const eaves = new Array(eavesCount);
    for (let i = 0; i < eavesCount; i++) {
      eaves[i] = view.getFloat32(pos, true);
      pos += 4;
    }
    if (eavesCount) roof.eaves = eaves;

    const stepCount = view.getUint16(pos, true);
    pos += 2;
    const steps = new Array(stepCount);
    for (let s = 0; s < stepCount; s++) {
      const ptCount = bytes[pos++];
      const face = new Array(ptCount);
      for (let p = 0; p < ptCount; p++) {
        face[p] = [
          view.getFloat32(pos, true),
          view.getFloat32(pos + 4, true),
          view.getFloat32(pos + 8, true),
        ];
        pos += 12;
      }
      steps[s] = face;
    }
    if (stepCount) roof.steps = steps;

    const runCount = view.getUint16(pos, true);
    pos += 2;
    const materialRuns = new Array(runCount);
    for (let i = 0; i < runCount; i++) {
      const triIdx = view.getUint16(pos, true);
      const matEnum = bytes[pos + 2];
      const col = view.getUint32(pos + 3, true);
      pos += 7;
      materialRuns[i] = [triIdx, ROOF_MAT_ENUM[matEnum], col];
    }
    if (runCount) roof.materialRuns = materialRuns;

    const ringCount = bytes[pos++];
    const rings = new Array(ringCount);
    for (let ri = 0; ri < ringCount; ri++) {
      const ptCount = view.getUint16(pos, true);
      pos += 2;
      const ring = new Array(ptCount);
      for (let pi = 0; pi < ptCount; pi++) {
        ring[pi] = [
          view.getFloat32(pos, true),
          view.getFloat32(pos + 4, true),
          view.getFloat32(pos + 8, true),
        ];
        pos += 12;
      }
      rings[ri] = ring;
    }
    if (ringCount) roof.rings = rings;

    const wjRingCount = bytes[pos++];
    const wallJoins = new Array(wjRingCount);
    for (let ri = 0; ri < wjRingCount; ri++) {
      const edgeCount = view.getUint16(pos, true);
      pos += 2;
      const ring = new Array(edgeCount);
      for (let ei = 0; ei < edgeCount; ei++) {
        const spanCount = bytes[pos++];
        const edge = new Array(spanCount);
        for (let si = 0; si < spanCount; si++) {
          edge[si] = [
            view.getFloat32(pos, true),
            view.getFloat32(pos + 4, true),
            view.getFloat32(pos + 8, true),
            view.getFloat32(pos + 12, true),
          ];
          pos += 16;
        }
        ring[ei] = edge;
      }
      wallJoins[ri] = ring;
    }
    if (wjRingCount) roof.wallJoins = wallJoins;
    roofs[fid] = roof;
  }

  const patches = {};
  for (let p = 0; p < patchCount; p++) {
    const fidLen = bytes[pos];
    const floatCount = view.getUint32(pos + 1, true);
    pos += 5;
    const fid = asciiDecoder.decode(bytes.subarray(pos, pos + fidLen));
    pos += fidLen;
    const floats = new Array(floatCount);
    for (let i = 0; i < floatCount; i++) {
      floats[i] = view.getFloat32(pos, true);
      pos += 4;
    }
    patches[fid] = floats;
  }
  if (pos !== buffer.byteLength) {
    throw new Error(`roofs.bin end offset ${pos} !== ${buffer.byteLength}`);
  }
  return { roofs, patches };
}

let metadataPromise = null;

export function loadMetadata() {
  if (!metadataPromise) {
    metadataPromise = fetchJson(assetUrl("assets/data/metadata.json")).then((m) => {
      setAssetHashes(m.assetHashes);
      chargement.jalon(0.35);
      return m;
    });
  }
  return metadataPromise;
}

export async function loadScenePayloads() {
  const meta = await loadMetadata();
  const [roofsBuf, buildingsBuf, treesBuf, canopyBuf] = await Promise.all([
    fetchArrayBuffer(assetUrl("assets/data/roofs.bin.gz")).then((b) => {
      chargement.jalon(0.55);
      return b;
    }),
    fetchArrayBuffer(assetUrl("assets/data/buildings.bin.gz")).then((b) => {
      chargement.jalon(0.75);
      return b;
    }),
    fetchArrayBuffer(assetUrl("assets/data/trees.bin.gz")).then((b) => {
      chargement.jalon(0.88);
      return b;
    }),
    fetchArrayBuffer(assetUrl("assets/data/tree-canopy.bin.gz")).then((b) => {
      chargement.jalon(0.98);
      return b;
    }),
  ]);

  const roofData = parseRoofsBin(roofsBuf);
  const buildingsHeader = parseBuildingsHeader(buildingsBuf);
  const near1Buildings = parseBuildingsNear1(buildingsBuf, buildingsHeader);

  const geo = {
    ...meta,
    buildings: near1Buildings,
    trees: [],
    treeCount: meta.treesHeader?.count ?? 0,
  };

  const rawOrthophotos = meta.orthophotos;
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
  const rawRoadDetail = meta.roadDetail;
  const roadDetail = {
    ...rawRoadDetail,
    atlas: assetUrl(rawRoadDetail.atlas),
    index: assetUrl(rawRoadDetail.index),
  };

  return {
    geo,
    roofData,
    orthophotos,
    roadDetail,
    buildingsBuf,
    buildingsHeader,
    treesBuf,
    canopyBuf,
  };
}

export async function decodeGrid(key, entry, bytes = null) {
  let rawBytes = bytes;
  if (!rawBytes) {
    const buf = await fetchArrayBuffer(assetUrl("assets/terrain/" + entry.file));
    const offset = entry.byteOffset ?? 0;
    const length = entry.byteLength ?? buf.byteLength - offset;
    rawBytes = new Uint8Array(buf, offset, length);
  }
  const heights = decodeGradBytes(rawBytes, entry);
  terrainGrids.set(key, { ...entry, heights });
}
