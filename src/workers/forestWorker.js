import { clamp, smooth, terrainGrids, setGridContext, ground } from "../world/terrainMath.js";
import { fetchWithRetry } from "../world/fetchBinary.js";
import { FIELD_TREE, createCanopyMap, describeShrub, describeTree, packForest } from "../foliage/forestLayout.js";
import { GARDEN_TREES, SHRUBS, recognizedTree, shrubTone } from "../foliage/gardenShrubs.js";
import { PHOTOGRAPHED_TREES } from "../foliage/photographedTrees.js";
import { CANOPY_CROWNS, CANOPY_SHRUBS, CANOPY_TREES } from "../foliage/surveyedCanopy.js";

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

// Records of unknown kind (2) are a mix of larch, spruce and broadleaf. Larch is rare below 1300 m, common near the treeline.
const treeType = (x, z, rawType) => {
  if (rawType !== 2) return rawType;
  const pick = noise(x * 0.753 + z * 1.261);
  if (pick >= 0.35) return pick < 0.68 ? 0 : 1;
  const altitude = ground(x, z) + 1200;
  if (noise(x * 1.31 - z * 0.87) < 0.12 + 0.8 * smooth(1300, 1800, altitude)) return 2;
  return noise(x * 0.31 + z * 0.47) < 0.3 + 0.5 * smooth(900, 1400, altitude) ? 0 : 1;
};

/** Records of `width` decimetres (foliage/surveyedCanopy.js), in metres. The last field of a tree is a type. */
function* rowsOf(list, width) {
  for (let k = 0; k < list.length; k += width) yield list.slice(k, k + width).map((v) => v / 10);
}
const measuredCrown = (x, z) => {
  for (let k = 0; k < CANOPY_CROWNS.length; k += 3) {
    if (Math.abs(CANOPY_CROWNS[k] / 10 - x) < 0.11 && Math.abs(CANOPY_CROWNS[k + 1] / 10 - z) < 0.11) return CANOPY_CROWNS[k + 2] / 10;
  }
  return 0;
};
const placeKey = (x, z) => Math.round(x * 10) * 65536 + Math.round(z * 10);
let photographed = null;
/** What the drone photograph tells of a surveyed tree: type, hue, brightness. */
const photographedTree = (x, z) => {
  if (!photographed) {
    photographed = new Map();
    const list = PHOTOGRAPHED_TREES;
    for (let k = 0; k < list.length; k += 5) photographed.set(placeKey(list[k] / 10, list[k + 1] / 10), { type: list[k + 2], hue: list[k + 3] / 100, bright: list[k + 4] / 100 });
  }
  return photographed.get(placeKey(x, z));
};
/**
 * That photograph is of the fourth of October, the panoramas of the end of the month: by then the ashes have turned, and
 * one field tree in three stands nearly bare.
 */
const threeWeeksLater = (tree, x, z) => {
  if (!tree || (tree.type !== 1 && tree.type !== FIELD_TREE)) return tree;
  const own = noise(x * 0.731 + z * 1.373);
  if (own < 0.3) return { type: 3, hue: 0.55 + own, bright: tree.bright };
  return { ...tree, hue: clamp(0.27 + tree.hue * 0.62 + (own - 0.65) * 0.3), bright: Math.min(1.1, tree.bright * 1.12) };
};
/** Hedges and thickets at the end of October: mostly green, some yellow, a few red ones. Neighbours share a tone. */
const wildTone = (x, z) => {
  const stand = noise(Math.floor(x / 7) * 0.37 + Math.floor(z / 7) * 1.91), own = noise(x * 1.7 + z * 0.9);
  const shade = stand < 0.5 ? 0.12 : stand < 0.8 ? 0.42 : stand < 0.94 ? 0.68 : 0.93;
  return [clamp(shade + own * 0.22 - 0.11), 0.2 + 0.45 * noise(x * 0.7 - z * 2.3)];
};

let workerTrees = null;
// Canopy of the surveyed trees, kept for the masked forest that surrounds them.
let workerCanopy = null;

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

if (typeof self !== "undefined") self.onmessage = async (event) => {
  const { id, type, payload } = event.data;
  try {
    if (type === "ping") {
      self.postMessage({ id, ok: true });
      return;
    }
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
      const { lowCanopy, cupules, sun } = payload;
      const planted = [];

      // At the end of October one garden tree in six has shed nearly all its leaves.
      const late = (x, z, type) => (type === 1 && Math.hypot(x + 36, z - 35) < 700 && noise(x * 0.613 + z * 2.137) < 0.16 ? 3 : type);
      const [rockX, rockZ] = cupules;
      // The cupule stone lies in a beech wood.
      const wooded = (x, z, type) => (Math.hypot(x - rockX, z - rockZ) < (type ? 45 : 26) ? 8 : type);
      const place = (x, z, h, rawType, major, minor) => {
        const known = recognizedTree(x, z) ?? threeWeeksLater(photographedTree(x, z), x, z);
        if (known?.type < 0) return;
        const wide = known?.crown ? 0 : measuredCrown(x, z);
        if (wide) major = minor = wide;
        // The survey cuts the crowns where they touch: those of the meadows are domes, wider than its circle.
        if (known?.type === FIELD_TREE) major = minor = Math.max(((major + (minor || major)) / 2) * 1.12, h * 0.72);
        const tree = describeTree(x, z, ground(x, z) - 0.12, h * 1.035, known ? known.type : wooded(x, z, late(x, z, treeType(x, z, rawType))), known?.crown ?? major, known?.crown ?? minor);
        planted.push(known ? { ...tree, hue: known.hue, bright: known.bright, bole: known.bole } : tree);
      };

      const crownOccupancy = new Set();
      const treesLen = workerTrees.length;
      const records = workerTrees.slice().sort((a, b) => b[2] - a[2]);
      records.push(...lowCanopy);
      // The survey tells a height and a crown, hardly ever a species. The panoramas show fruit trees,
      // ashes and walnuts in the village, with a fir here and there: a lone conifer of the records that
      // is small, or too wide for one, becomes a broadleaf.
      const stands = new Map();
      const standKey = (x, z) => Math.floor(x / 16) * 4096 + Math.floor(z / 16);
      for (const [x, z] of records) stands.set(standKey(x, z), (stands.get(standKey(x, z)) ?? 0) + 1);
      const crowded = (x, z) => {
        let n = 0;
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) n += stands.get(standKey(x + i * 16, z + j * 16)) ?? 0;
        return n > 9;
      };
      const villageType = (x, z, h, type, crown) => {
        if (type === 1 || Math.hypot(x + 36, z - 35) > 700 || crowded(x, z)) return type;
        return noise(x * 0.917 + z * 1.713) < (h < 12 || crown > h * 0.5 ? 0.84 : 0.4) ? 1 : type;
      };
      for (let i = 0; i < records.length; i++) {
        const [x, z, h, surveyedType, major = 0, minor = 0] = records[i];
        const rawType = villageType(x, z, h, surveyedType, (major + (minor || major)) / 2);
        const shrub = i >= treesLen;
        if (Math.hypot(x - rockX, z - rockZ) < 2.3 || Math.hypot(x + 487.6, z + 677.5) < 8.6) continue;
        const near = Math.hypot(x + 36, z - 35) < 1000;
        const cell = shrub ? 2.8 : near ? 3.6 : 4.6;
        const key = cell + ":" + Math.floor(x / cell) + "," + Math.floor(z / cell);
        if (crownOccupancy.has(key)) continue;
        crownOccupancy.add(key);
        place(x, z, h, rawType, major, minor);
      }

      for (const [x, z, radius, h, shade] of SHRUBS) {
        const tone = shrubTone(shade);
        planted.push(describeShrub(x, z, ground(x, z) - 0.06, radius, h, tone));
        // Two or three lower shoots around the main one: a single model reads as a clipped ball.
        for (let k = 0; radius >= 0.55 && k < 3; k++) {
          const turn = noise(x * 3.1 + z + k) * 2 + k * 2.1, reach = radius * (0.55 + 0.35 * noise(z * 2.3 + k));
          const sx = x + Math.cos(turn) * reach, sz = z + Math.sin(turn) * reach, size = 0.42 + 0.3 * noise(x + z * 1.7 + k * 5);
          planted.push(describeShrub(sx, sz, ground(sx, sz) - 0.08, radius * (size + 0.08), h * size, [clamp(tone[0] + noise(k + x) * 0.24 - 0.12), clamp(tone[1] + noise(k + z) * 0.4 - 0.2)]));
        }
      }
      for (const [x, z, h, crown, hue, bright, type = 1, bole = 0] of GARDEN_TREES) {
        planted.push({ ...describeTree(x, z, ground(x, z) - 0.12, h, type, crown, crown), hue, bright, bole });
      }
      for (const [x, z, h, crown, type] of rowsOf(CANOPY_TREES, 5)) {
        const known = recognizedTree(x, z);
        if (known?.type < 0) continue;
        const wide = known?.crown ?? crown, tree = describeTree(x, z, ground(x, z) - 0.12, h * 1.035, known?.type ?? late(x, z, type * 10), wide, wide);
        planted.push(known ? { ...tree, hue: known.hue, bright: known.bright, bole: known.bole } : tree);
      }
      for (const [x, z, radius, h] of rowsOf(CANOPY_SHRUBS, 4)) {
        const known = recognizedTree(x, z);
        if (known?.type < 0) continue;
        // The survey also counts young trees among the bushes: a species seen on a panorama wins.
        planted.push(known ? { ...describeTree(x, z, ground(x, z) - 0.12, h * 1.035, known.type, known.crown ?? radius * 2.2, known.crown ?? radius * 2.2), hue: known.hue, bright: known.bright } : describeShrub(x, z, ground(x, z) - 0.1, radius * 1.12, h * 1.05, wildTone(x, z)));
      }
      workerCanopy = createCanopyMap();
      for (const tree of planted) workerCanopy.add(tree);
      const { megas, transfer } = packForest(planted, workerCanopy, sun);
      self.postMessage({ id, ok: true, result: { megas } }, transfer);
      return;
    }

    if (type === "buildMaskedForest") {
      if (!workerTrees) throw new Error("Trees not loaded in forestWorker");
      const { forestFarUrl, forestRadius, forestStep, sun } = payload;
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
      const step = forestStep;
      const random = seedRandom(5150);
      const planted = [];

      const place = (x, z, h, rawType) => {
        // Broadleaf in the valley, conifers higher up, in stands; trees shrink towards the treeline.
        const y = ground(x, z);
        const altitude = y + 1200;
        const stand = Math.sin(x * 0.0061 + Math.sin(z * 0.0047) * 1.7) * Math.cos(z * 0.0072 - x * 0.0023);
        const conifer = clamp((altitude - 760) / 620 + stand * 0.35 + (rawType === 1 ? -0.12 : 0.12));
        const pick = noise(x * 0.753 + z * 1.261);
        const type = pick < conifer ? (noise(x * 1.7 + z * 0.61) < 0.02 + 0.3 * smooth(1300, 1900, altitude) ? 2 : 0) : 1;
        planted.push(describeTree(x, z, y - 0.15, h * 1.035 * (1 - 0.45 * smooth(1650, 2150, altitude)), type, 0, 0));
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

      for (const tree of planted) workerCanopy.add(tree);
      const { megas, transfer } = packForest(planted, workerCanopy, sun);
      // Free cached trees & grids in forestWorker now that Stage 2 forest is built.
      workerTrees = null;
      workerCanopy = null;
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
