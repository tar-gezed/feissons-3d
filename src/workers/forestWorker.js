import { clamp, smooth, terrainGrids, setGridContext, ground } from "../world/terrainMath.js";
import { fetchWithRetry } from "../world/fetchBinary.js";

const TREE_TILE = 230;
const TREE_MEGA = 4;

const seedRandom = (initial) => {
  let state = initial >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const noise = (x) => {
  const n = Math.sin(x * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};

const srgbToLinear = (c) =>
  c <= 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4);

const hexLinear = (hex) => [
  srgbToLinear(((hex >> 16) & 255) / 255),
  srgbToLinear(((hex >> 8) & 255) / 255),
  srgbToLinear((hex & 255) / 255),
];

const TINT_OAK = hexLinear(0xffe5a6);
const TINT_WARM = hexLinear(0xffce83);
const TINT_DECID = hexLinear(0xe8e3ba);
const TINT_SPRUCE = hexLinear(0xdae8cf);

let workerTrees = null;
const surveyedTileCounts = new Map();

export function decodeTreesAndCanopy(treesBuf, treesHeader, canopyBuf, treeCanopyHeader) {
  const count = treesHeader.count;
  const xOffset = treesHeader.xOffset;
  const zOffset = treesHeader.zOffset;
  const xzScale = treesHeader.xzScale;
  const hMin = treesHeader.hMin;
  const hScale = treesHeader.hScale;

  const tView = new DataView(treesBuf);
  const tBytes = new Uint8Array(treesBuf);
  const trees = new Array(count);
  for (let i = 0; i < count; i++) {
    const off = i * 6;
    const qx = tView.getInt16(off, true);
    const qz = tView.getInt16(off + 2, true);
    const qh = tBytes[off + 4];
    const type = tBytes[off + 5];
    trees[i] = [xOffset + qx * xzScale, zOffset + qz * xzScale, hMin + qh * hScale, type];
  }

  if (canopyBuf && treeCanopyHeader?.count) {
    const cCount = treeCanopyHeader.count;
    const dScale = treeCanopyHeader.diameterScale;
    const bScale = treeCanopyHeader.bearingScale;
    const cView = new DataView(canopyBuf);
    const cBytes = new Uint8Array(canopyBuf);
    for (let i = 0; i < cCount; i++) {
      const off = i * 8;
      const idx = cView.getUint32(off, true);
      const major = cBytes[off + 4] * dScale;
      const minor = cBytes[off + 5] * dScale;
      const bearing = cView.getInt16(off + 6, true) * bScale;
      trees[idx].push(major, minor, bearing);
    }
  }
  return trees;
}

function buildMegasFromTiles(tiles, surveyed) {
  const megas = new Map();

  for (const tile of tiles.values()) {
    const baseIdx = tile.baseCount || 0;
    const instanceGroups = [];
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let type = 0; type < 3; type++) {
      for (let variant = 0; variant < 2; variant++) {
        const recs = tile.items.filter((t, i) => t[3] === type && (baseIdx + i) % 2 === variant);
        if (!recs.length) continue;
        const matrices = new Float32Array(recs.length * 16);
        const colors = new Float32Array(recs.length * 3);
        for (let i = 0; i < recs.length; i++) {
          const [x, z, height, , major, minor, bearing] = recs[i];
          const h = height * 1.035;
          const defaultWidth = h * (type === 1 ? 0.86 + noise(x + z) * 0.38 : 0.83 + noise(x - z) * 0.31);
          const atlasWidth = type === 1 ? 0.54 : 0.46;
          const yaw = major ? -bearing : noise(x * 9 + z * 3) * Math.PI * 2;
          const py = ground(x, z) - 0.1;
          const sx = major ? major / atlasWidth : defaultWidth;
          const sz = minor ? minor / atlasWidth : defaultWidth;
          const rXZ = 0.5 * Math.max(sx, sz);
          if (x - rXZ < minX) minX = x - rXZ;
          if (x + rXZ > maxX) maxX = x + rXZ;
          if (py < minY) minY = py;
          if (py + h > maxY) maxY = py + h;
          if (z - rXZ < minZ) minZ = z - rXZ;
          if (z + rXZ > maxZ) maxZ = z + rXZ;
          const cy = Math.cos(yaw);
          const sy = Math.sin(yaw);
          const mo = i * 16;
          matrices[mo] = cy * sx;
          matrices[mo + 2] = -sy * sx;
          matrices[mo + 5] = h;
          matrices[mo + 8] = sy * sz;
          matrices[mo + 10] = cy * sz;
          matrices[mo + 12] = x;
          matrices[mo + 13] = py;
          matrices[mo + 14] = z;
          matrices[mo + 15] = 1;
          const warm = type === 1 && noise(x * 3.41 + z * 12.6) < 0.28;
          const base = type === 2 ? TINT_OAK : warm ? TINT_WARM : type === 1 ? TINT_DECID : TINT_SPRUCE;
          const k = 0.77 + noise(x * 0.7 + z * 0.3) * 0.35;
          const co = i * 3;
          colors[co] = base[0] * k;
          colors[co + 1] = base[1] * k;
          colors[co + 2] = base[2] * k;
        }
        instanceGroups.push({ type, variant, matrices, colors });
      }
    }
    tile.instanceGroups = instanceGroups;
    delete tile.items;
    const cx = tile.cx;
    const cz = tile.cz;
    if (minX < Infinity) {
      tile.sphereCenter = [(minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5];
      tile.sphereRadius = Math.ceil(Math.hypot(maxX - minX, maxY - minY, maxZ - minZ) * 0.5) + 8;
    } else {
      tile.sphereCenter = [cx, ground(cx, cz), cz];
      tile.sphereRadius = 260;
    }
    const megaKey = Math.floor(tile.tx / TREE_MEGA) + "," + Math.floor(tile.tz / TREE_MEGA);
    if (!megas.has(megaKey)) megas.set(megaKey, { tiles: [] });
    megas.get(megaKey).tiles.push(tile);
  }

  const outMegas = [];
  const transfer = [];
  for (const mega of megas.values()) {
    const mx = mega.tiles.reduce((s, t) => s + t.cx, 0) / mega.tiles.length;
    const mz = mega.tiles.reduce((s, t) => s + t.cz, 0) / mega.tiles.length;
    const reach = Math.max(...mega.tiles.map((t) => Math.hypot(t.cx - mx, t.cz - mz)));
    const lod0 = [];
    const tileEntries = mega.tiles.map((t) => ({
      tx: t.tx,
      tz: t.tz,
      cx: t.cx,
      cz: t.cz,
      sphereCenter: t.sphereCenter,
      sphereRadius: t.sphereRadius,
      surveyed: Boolean(t.surveyed),
      parts: [],
    }));
    const tileIndexMap = new Map(mega.tiles.map((t, idx) => [t, idx]));

    for (let type = 0; type < 3; type++) {
      for (let variant = 0; variant < 2; variant++) {
        const parts = [];
        for (const t of mega.tiles) {
          const found = t.instanceGroups.find((g) => g.type === type && g.variant === variant);
          if (found) parts.push({ tileIdx: tileIndexMap.get(t), group: found });
        }
        if (!parts.length) continue;
        const totalCount = parts.reduce((s, p) => s + p.group.colors.length / 3, 0);
        const matrices = new Float32Array(totalCount * 16);
        const colors = new Float32Array(totalCount * 3);
        let offset = 0;
        for (const { tileIdx, group } of parts) {
          const n = group.colors.length / 3;
          matrices.set(group.matrices, offset * 16);
          colors.set(group.colors, offset * 3);
          tileEntries[tileIdx].parts.push({ type, variant, offset, count: n });
          offset += n;
        }
        const lodIdx = lod0.length;
        for (const { tileIdx } of parts) {
          const tileParts = tileEntries[tileIdx].parts;
          tileParts[tileParts.length - 1].lodIdx = lodIdx;
        }
        lod0.push({ type, variant, matrices, colors });
        transfer.push(matrices.buffer, colors.buffer);
      }
    }
    outMegas.push({ x: mx, z: mz, reach, surveyed, lod0, tiles: tileEntries });
  }
  return { megas: outMegas, transfer };
}

if (typeof self !== "undefined") self.onmessage = async (event) => {
  const { id, type, payload } = event.data;
  try {
    if (type === "loadTrees") {
      workerTrees = decodeTreesAndCanopy(
        payload.treesBuf,
        payload.treesHeader,
        payload.canopyBuf,
        payload.treeCanopyHeader
      );
      self.postMessage({ id, ok: true, result: { count: workerTrees.length } });
      return;
    }

    if (type === "setGrids") {
      terrainGrids.clear();
      for (const g of payload.grids) {
        terrainGrids.set(g.key, g.grid);
      }
      setGridContext({ roadsideTerrain: payload.roadsideTerrain });
      self.postMessage({ id, ok: true, result: true });
      return;
    }

    if (type === "buildSurveyed") {
      if (!workerTrees) throw new Error("Trees not loaded in forestWorker");
      const { lowCanopy, cupules } = payload;
      const tiles = new Map();
      surveyedTileCounts.clear();

      const place = (x, z, h, rawType, major, minor, bearing) => {
        const tx = Math.floor(x / TREE_TILE);
        const tz = Math.floor(z / TREE_TILE);
        const tileKey = tx + "," + tz;
        let tile = tiles.get(tileKey);
        if (!tile) {
          tile = {
            tx,
            tz,
            cx: (tx + 0.5) * TREE_TILE,
            cz: (tz + 0.5) * TREE_TILE,
            items: [],
            surveyed: true,
            baseCount: 0,
          };
          tiles.set(tileKey, tile);
        }
        const mixVal = noise(x * 0.753 + z * 1.261);
        const t = rawType === 2 ? (mixVal < 0.35 ? 2 : mixVal < 0.68 ? 0 : 1) : rawType;
        tile.items.push([x, z, h, t, major, minor, bearing]);
      };

      const crownOccupancy = new Set();
      const [rockX, rockZ] = cupules;
      const treesLen = workerTrees.length;
      const records = workerTrees.slice().sort((a, b) => b[2] - a[2]);
      records.push(...lowCanopy);
      for (let i = 0; i < records.length; i++) {
        const [x, z, h, rawType, major = 0, minor = 0, bearing = 0] = records[i];
        const shrub = i >= treesLen;
        if (Math.hypot(x - rockX, z - rockZ) < 2.3 || Math.hypot(x + 487.6, z + 677.5) < 8.6) continue;
        const near = Math.hypot(x + 36, z - 35) < 1000;
        const cell = shrub ? 2.8 : near ? (major ? 4 : 6) : 10.5;
        const key = cell + ":" + Math.floor(x / cell) + "," + Math.floor(z / cell);
        if (crownOccupancy.has(key)) continue;
        crownOccupancy.add(key);
        place(x, z, h, rawType, major, minor, bearing);
      }

      for (const [tileKey, tile] of tiles) {
        surveyedTileCounts.set(tileKey, tile.items.length);
      }

      const { megas, transfer } = buildMegasFromTiles(tiles, true);
      self.postMessage({ id, ok: true, result: { megas } }, transfer);
      return;
    }

    if (type === "buildMaskedForest") {
      if (!workerTrees) throw new Error("Trees not loaded in forestWorker");
      const { forestFarUrl, forestRadius } = payload;
      if (!forestFarUrl || !forestRadius) {
        self.postMessage({ id, ok: true, result: { megas: [] } });
        return;
      }

      const trees = workerTrees;
      let x0 = Infinity;
      let x1 = -Infinity;
      let z0 = Infinity;
      let z1 = -Infinity;
      for (const [x, z] of trees) {
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        z0 = Math.min(z0, z);
        z1 = Math.max(z1, z);
      }
      const cx = (x0 + x1) / 2;
      const cz = (z0 + z1) / 2;
      const SECTORS = 180;
      const sector = (x, z) => Math.floor(((Math.atan2(z - cz, x - cx) / Math.PI + 1) / 2) * SECTORS) % SECTORS;
      const reach = new Float32Array(SECTORS);
      for (const [x, z] of trees) {
        const k = sector(x, z);
        reach[k] = Math.max(reach[k], Math.hypot(x - cx, z - cz));
      }
      const edge = Float32Array.from(reach, (_, k) =>
        Math.max(...[-2, -1, 0, 1, 2].map((d) => reach[(k + d + SECTORS) % SECTORS]))
      );
      const pool = trees.filter(([x, z]) => Math.hypot(x - cx, z - cz) > edge[sector(x, z)] - 1200);

      const blob = await fetchWithRetry(forestFarUrl, { parse: (res) => res.blob() });
      const bitmap = await createImageBitmap(blob, { colorSpaceConversion: "none" });
      const W = bitmap.width;
      const H = bitmap.height;
      const canvas = new OffscreenCanvas(W, H);
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      const mask = context.getImageData(0, 0, W, H).data;

      const [bx0, bz0, bx1, bz1] = terrainGrids.get("far").box;
      const R = forestRadius;
      const step = 24;
      const random = seedRandom(5150);
      const tiles = new Map();

      const place = (x, z, h, rawType) => {
        const tx = Math.floor(x / TREE_TILE);
        const tz = Math.floor(z / TREE_TILE);
        const tileKey = tx + "," + tz;
        let tile = tiles.get(tileKey);
        if (!tile) {
          tile = {
            tx,
            tz,
            cx: (tx + 0.5) * TREE_TILE,
            cz: (tz + 0.5) * TREE_TILE,
            items: [],
            surveyed: false,
            baseCount: surveyedTileCounts.get(tileKey) || 0,
          };
          tiles.set(tileKey, tile);
        }
        const mixVal = noise(x * 0.753 + z * 1.261);
        const t = rawType === 2 ? (mixVal < 0.35 ? 2 : mixVal < 0.68 ? 0 : 1) : rawType;
        tile.items.push([x, z, h, t, 0, 0, 0]);
      };

      for (let z = cz - R; z < cz + R; z += step) {
        for (let x = cx - R; x < cx + R; x += step) {
          const u = random();
          const v = random();
          const pick = random();
          const take = random();
          const px = x + u * step;
          const pz = z + v * step;
          const r = Math.hypot(px - cx, pz - cz);
          if (r > R) continue;
          const ramp = smooth(edge[sector(px, pz)] - 60, edge[sector(px, pz)] + 140, r);
          if (ramp <= 0) continue;
          const i = Math.floor(((px - bx0) / (bx1 - bx0)) * W);
          const j = Math.floor(((pz - bz0) / (bz1 - bz0)) * H);
          if (i < 0 || j < 0 || i >= W || j >= H) continue;
          const density = clamp((mask[(j * W + i) * 4] - 27) / 182);
          if (take >= density * ramp) continue;
          const [, , h, rawType] = pool[Math.floor(pick * pool.length)];
          place(px, pz, h, rawType);
        }
      }

      const { megas, transfer } = buildMegasFromTiles(tiles, false);
      // Free cached trees & grids in forestWorker now that Stage 2 forest is built.
      workerTrees = null;
      terrainGrids.clear();
      setGridContext(null);
      self.postMessage({ id, ok: true, result: { megas } }, transfer);
      return;
    }

    throw new Error(`Unknown forestWorker message type: ${type}`);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.stack || err?.message || err) });
  }
};
