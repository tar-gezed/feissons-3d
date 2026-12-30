// Placement of the baked trees (foliage/bakedTrees.js), computed in the forest worker: which model
// stands where, and how much its neighbours hide the sun and the sky from it. The impostors were lit
// alone in a meadow (tools/foliage/bake_trees.py); these two numbers put them back inside a forest.

export const TREE_TILE = 230;
export const TREE_MEGA = 4;
// Order of tools/foliage/tree_models.py SPECIES. `width`: crown diameter over height. `gain`: light added to the leaves of the
// views, so that they match the meshes in the sun (measured one against the other).
export const TREE_SPECIES = [
  { kind: "spruce", width: 0.411, gain: 2.2, reach: 0.5 },
  { kind: "spruce", width: 0.292, gain: 2.05, reach: 0.5 },
  { kind: "spruce", width: 0.506, gain: 2.6, reach: 0.5 },
  // Broadleaves of the lanes, tinted by `hue`.
  { kind: "ash", width: 0.683, gain: 1.75 },
  { kind: "birch", width: 0.461, gain: 1.55 },
  { kind: "ash", width: 0.898, gain: 1.75 }, // walnut
  { kind: "maple", width: 0.615, gain: 1.95 },
  { kind: "larch", width: 0.362, gain: 1.65, reach: 0.5 },
  { kind: "larch", width: 0.414, gain: 1.65, reach: 0.5 },
  { kind: "maple", width: 0.959, gain: 1.32 }, // bush: hazel
  { kind: "ash", width: 0.664, gain: 1.12 }, // ash with its last leaves
  // From here on, the real colours of their leaves too.
  { kind: "willow", width: 0.843, gain: 1.4 }, // tools/foliage/wild_models.py
  // Old fruit trees (tools/foliage/orchard_models.py).
  { kind: "cherry", width: 0.896 },
  { kind: "cherry", width: 0.946 },
  { kind: "apple", width: 0.966 },
  { kind: "apple", width: 0.979 },
  // Scots pines, beech and young beech of a wood (tools/foliage/wild_models.py).
  { kind: "pine", width: 0.591, gain: 1.95, reach: 0.5 },
  { kind: "pine", width: 0.769, gain: 1.95, reach: 0.5 },
  { kind: "beech", width: 0.488, gain: 1.25, reach: 0.55 },
  { kind: "beech", width: 0.469 },
  { kind: "goldcherry", width: 0.96 }, // orchard_models.py
  // Domes of the meadows, leafy down to the hay.
  { kind: "ash", width: 0.863, gain: 1.75 },
  { kind: "maple", width: 0.906, gain: 1.95 },
];
export const BY_TYPE = [
  [0, 1, 2], // spruce, fir
  [3, 4, 5, 6], // broadleaf
  [7, 8], // larch
  [10], // almost leafless
  [11], // weeping willow
  [12, 13], // cherry tree, nearly bare
  [14, 15], // apple tree, nearly bare
  [16, 17], // Scots pine
  [18, 19], // beech, copper leaves
  [20], // cherry tree in its golden leaves
  [3, 5], // ash
  [21, 22], // old broadleaf alone in a meadow
  [4], // birch
];
export const FIELD_TREE = 11; // of BY_TYPE
const BUSH = 9;
const TALLEST_BUSH = 4.2;
// Bytes 0-7 of an instance: species, width ratio, yaw, brightness, hue, sun height, crowding, mirror.
export const INSTANCE_BYTES = 8;
export const SPECIES_STEP = 8; // also in shaders/treeMesh.vert.glsl and impostor.vert.glsl
// What is left of the first byte: 0 to 3 tenths of the height without a branch, for the trees that stand over a lane.
const BOLE_STEP = 0.1; // also in shaders/treeMesh.vert.glsl
export const WIDTH_RANGE = 2.55;

const hash = (x, z, k) => {
  const n = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));

// Height of the top of the canopy on a 3 m grid, in sparse square chunks.
const CELL = 3;
const CHUNK = 64;
export function createCanopyMap() {
  const chunks = new Map();
  let lastKey = NaN;
  let last = null;
  const chunkAt = (i, j, create) => {
    const key = (Math.floor(i / CHUNK) + 4096) * 8192 + Math.floor(j / CHUNK) + 4096;
    if (key === lastKey) return last;
    let chunk = chunks.get(key);
    if (!chunk) {
      if (!create) return null;
      chunk = new Float32Array(CHUNK * CHUNK).fill(-1e6);
      chunks.set(key, chunk);
    }
    lastKey = key;
    last = chunk;
    return chunk;
  };
  const at = (i, j) => (((j % CHUNK) + CHUNK) % CHUNK) * CHUNK + (((i % CHUNK) + CHUNK) % CHUNK);
  return {
    add({ x, z, y, h, crown, pointed }) {
      const r = crown / 2;
      const i0 = Math.floor((x - r) / CELL);
      const i1 = Math.floor((x + r) / CELL);
      const j0 = Math.floor((z - r) / CELL);
      const j1 = Math.floor((z + r) / CELL);
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const d = Math.hypot((i + 0.5) * CELL - x, (j + 0.5) * CELL - z) / Math.max(r, CELL * 0.7);
          if (d > 1.05) continue;
          const top = y + h * (pointed ? 1 - 0.85 * d : 1 - 0.45 * d * d);
          const chunk = chunkAt(i, j, true);
          const k = at(i, j);
          if (chunk[k] < top) chunk[k] = top;
        }
      }
    },
    top(x, z) {
      const i = Math.floor(x / CELL);
      const j = Math.floor(z / CELL);
      const chunk = chunkAt(i, j, false);
      return chunk ? chunk[at(i, j)] : -1e6;
    },
  };
}

/** The model, size and tint of a tree. `major`, `minor`: surveyed crown diameters, 0 if unknown. */
export function describeTree(x, z, y, h, type, major, minor) {
  const crownSurvey = major ? (major + (minor || major)) / 2 : 0;
  // A small bare tree is one of the orchards, unless its crown is that of a young ash or a birch.
  if (type === 3 && h < 9.5 && (!crownSurvey || crownSurvey > h * 0.74)) type = hash(x, z, 7) < 0.45 ? 5 : 6;
  const list = BY_TYPE[type];
  let species = list[Math.floor(hash(x, z, 1) * list.length) % list.length];
  let ratio = 0.86 + hash(x, z, 2) * 0.3;
  if (crownSurvey) {
    // The model whose proportions are closest to the surveyed crown, then stretched to fit it.
    const wanted = crownSurvey / h;
    let best = Infinity;
    for (const s of list) {
      const score = Math.abs(Math.log(wanted / TREE_SPECIES[s].width)) + hash(x, z, 3 + s) * 0.35;
      if (score < best) {
        best = score;
        species = s;
      }
    }
    ratio = Math.max(0.6, Math.min(1.75, wanted / TREE_SPECIES[species].width));
  }
  return {
    x,
    z,
    y,
    h,
    species,
    ratio,
    crown: TREE_SPECIES[species].width * ratio * h,
    pointed: type === 0 || type === 2,
    kind: type === 2 ? 2 : type ? 1 : 0,
  };
}

/** A garden shrub: x, z, radius, height, tone [hue, brightness] (foliage/gardenShrubs.js). */
export function describeShrub(x, z, y, radius, h, [hue, bright]) {
  // The leaves grow with the model: above the height of a hazel, the thicket is a young tree.
  if (h > TALLEST_BUSH) return { ...describeTree(x, z, y, h, 1, radius * 2, radius * 2), hue, bright };
  const width = TREE_SPECIES[BUSH].width;
  const ratio = Math.max(0.5, Math.min(2.2, (radius * 2) / h / width));
  return { x, z, y, h, species: BUSH, ratio, crown: width * ratio * h, pointed: false, kind: 1, hue, bright };
}

/**
 * Packs trees into 920 m "mega" tiles of 230 m tiles. Returns transferable buffers: `place` (x and z
 * relative to the mega's centre, y, height) and `traits` (INSTANCE_BYTES per tree).
 */
export function packForest(trees, canopy, sun) {
  const flat = Math.hypot(sun[0], sun[2]);
  const sx = sun[0] / flat;
  const sz = sun[2] / flat;
  const climb = sun[1] / flat;
  const RING = Array.from({ length: 6 }, (_, k) => [Math.cos((k * Math.PI) / 3), Math.sin((k * Math.PI) / 3)]);

  const tiles = new Map();
  for (const tree of trees) {
    const tx = Math.floor(tree.x / TREE_TILE);
    const tz = Math.floor(tree.z / TREE_TILE);
    const key = (tx + 2048) * 4096 + tz + 2048;
    let tile = tiles.get(key);
    if (!tile) tiles.set(key, (tile = { tx, tz, trees: [] }));
    tile.trees.push(tree);
  }
  const megas = new Map();
  for (const tile of tiles.values()) {
    const mx = Math.floor(tile.tx / TREE_MEGA);
    const mz = Math.floor(tile.tz / TREE_MEGA);
    const key = (mx + 2048) * 4096 + mz + 2048;
    let mega = megas.get(key);
    if (!mega) megas.set(key, (mega = { mx, mz, tiles: [], count: 0 }));
    mega.tiles.push(tile);
    mega.count += tile.trees.length;
  }

  const out = [];
  const transfer = [];
  for (const mega of megas.values()) {
    const cx = (mega.mx + 0.5) * TREE_MEGA * TREE_TILE;
    const cz = (mega.mz + 0.5) * TREE_MEGA * TREE_TILE;
    const place = new Float32Array(mega.count * 4);
    const traits = new Uint8Array(mega.count * INSTANCE_BYTES);
    let o = 0;
    let minY = Infinity;
    let maxY = -Infinity;
    const tileList = [];
    for (const tile of mega.tiles) {
      const start = o;
      let y0 = Infinity;
      let y1 = -Infinity;
      for (const t of tile.trees) {
        const { x, z, y, h, crown, species, kind } = t;
        // Height (share of the tree) under which the neighbours towards the sun hide it.
        let hidden = 0;
        for (const side of [-0.3, 0, 0.3]) {
          const ox = x - sz * side * crown;
          const oz = z + sx * side * crown;
          let top = 0;
          for (let s = crown * 0.5 + 2; s < 62; s += 3.2) {
            const v = (canopy.top(ox + sx * s, oz + sz * s) - s * climb - y) / h;
            if (v > top) top = v;
          }
          hidden += Math.min(1.15, top) / 3;
        }
        // Mean height of the surrounding crowns.
        let crowd = 0;
        for (const [dx, dz] of RING) {
          const r = crown * 0.5 + 3;
          const v = Math.max(canopy.top(x + dx * r, z + dz * r), canopy.top(x + dx * (r + 5), z + dz * (r + 5)) - 2.5);
          crowd += Math.max(0, Math.min(1.1, (v - y) / h)) / 6;
        }
        place[o * 4] = x - cx;
        place[o * 4 + 1] = y;
        place[o * 4 + 2] = z - cz;
        place[o * 4 + 3] = h;
        const b = o * INSTANCE_BYTES;
        traits[b] = species * SPECIES_STEP + Math.min(3, Math.round((t.bole ?? 0) / h / BOLE_STEP));
        traits[b + 1] = byte(t.ratio / WIDTH_RANGE);
        traits[b + 2] = byte(hash(x, z, 11));
        // Stands share a tone: half of the variation is a slow one.
        const stand = 0.5 + 0.5 * Math.sin(x * 0.021 + Math.sin(z * 0.017) * 2.1) * Math.cos(z * 0.024 + x * 0.006);
        traits[b + 3] = byte(t.bright ?? 0.55 * hash(x, z, 12) + 0.45 * stand);
        traits[b + 4] = byte(t.hue !== undefined ? t.hue : kind === 1 ? 0.12 + hash(x, z, 13) ** 1.5 * 0.72 + (1 - stand) * 0.16 : hash(x, z, 13));
        traits[b + 5] = byte(hidden / 1.2);
        traits[b + 6] = byte(crowd / 1.2);
        traits[b + 7] = byte(hash(x, z, 14));
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y + h);
        o++;
      }
      minY = Math.min(minY, y0);
      maxY = Math.max(maxY, y1);
      tileList.push({
        cx: (tile.tx + 0.5) * TREE_TILE,
        cz: (tile.tz + 0.5) * TREE_TILE,
        minY: y0,
        maxY: y1,
        start,
        count: o - start,
      });
    }
    out.push({ x: cx, z: cz, minY, maxY, count: o, place, traits, tiles: tileList });
    transfer.push(place.buffer, traits.buffer);
  }
  return { megas: out, transfer };
}
