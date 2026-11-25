import * as T from "three";
import { clamp, smooth, noise, seedRandom, vector, up, timeSlicer } from "../core/utils.js";
import { indexedGeometry } from "../buildings/batch.js";
import { physical } from "../materials/materials.js";
import { ground, terrainGrids } from "../world/grids.js";
import { foliageAtlas, treeGeometry } from "./treeGeometry.js";
import treeFadeGLSL from "../shaders/treeFade.glsl?raw";

// Tree tiles are 230 m squares. Close tiles (< treeNear) show the detailed LOD1 and cast
// shadows; further tiles show the 12-triangle LOD0 up to treeFar. LOD0 is also merged into
// 920 m "mega tiles" (4 x 4 tiles): when every tile of a mega tile would show LOD0, a single
// mesh per species/variant replaces up to 16 per-tile meshes. Tiles of a mega tile that
// straddles a threshold keep their individual meshes, so the result is identical per tile.
export const TREE_TILE = 230;
export const TREE_MEGA = 4;

// Nothing under the stage moves. With matrixAutoUpdate on, the scene root marked its world matrix
// dirty every frame, which forced every descendant (about 8,000 tree meshes and groups) to rebuild
// and multiply its matrix: 4-5 ms of each frame on a mid-range phone. The matrices are computed once.
export function freezeMatrices(root) {
  root.traverse((o) => {
    o.updateMatrix();
    o.matrixAutoUpdate = false;
  });
}

export function treeMesh(geometry, material, matrices, colors, detailed) {
  const mesh = new T.InstancedMesh(geometry, material, colors.length / 3);
  mesh.instanceMatrix = new T.InstancedBufferAttribute(matrices, 16);
  mesh.instanceColor = new T.InstancedBufferAttribute(colors, 3);
  mesh.castShadow = detailed;
  mesh.receiveShadow = detailed;
  mesh.computeBoundingSphere();
  return mesh;
}

export function treeGroup(tile, qualityLevel, { treeGeometries, foliageMaterials, foliage }) {
  const group = new T.Group();
  for (const { type, variant, matrices, colors } of tile.instances) {
    group.add(
      treeMesh(treeGeometries[type][qualityLevel][variant], foliageMaterials[type][variant], matrices, colors, qualityLevel === 1)
    );
  }
  freezeMatrices(group);
  foliage.add(group);
  group.updateMatrixWorld(true);
  return group;
}

// The embedded canopy is a LiDAR survey of a disc of about 4.9 km around the village. Beyond it,
// fill the forests of the IGN forest mask (2021-2023, 50 m) out to quality.forestRadius so that
// woods do not stop at the survey edge. One candidate per 24 m cell, accepted with the mask's
// forest level: 1,736 trees per km² of dense forest, as measured on the survey near its edge.
// Heights and species are drawn from the surveyed trees of that outer ring.
export async function addMaskedForest(place, { geo, forestFarTexture, quality, slice = async () => {} }) {
  if (!forestFarTexture || !quality.forestRadius) return;
  const trees = geo.trees;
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
  // Smooth the survey edge over five sectors (about 0.9 km of arc at 5 km).
  const edge = Float32Array.from(reach, (_, k) =>
    Math.max(...[-2, -1, 0, 1, 2].map((d) => reach[(k + d + SECTORS) % SECTORS]))
  );
  const pool = trees.filter(([x, z]) => Math.hypot(x - cx, z - cz) > edge[sector(x, z)] - 1200);
  const image = forestFarTexture.image;
  const W = image.width;
  const H = image.height;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0);
  const mask = context.getImageData(0, 0, W, H).data;
  const [bx0, bz0, bx1, bz1] = terrainGrids.get("far").box;
  const R = quality.forestRadius;
  const step = 24;
  const random = seedRandom(5150);
  for (let z = cz - R; z < cz + R; z += step) {
    await slice();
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
      place(px, pz, h, rawType, 0, 0, 0, false);
    }
  }
}

export function createTreeSystem({ quality, anisotropy, foliage, geo, forestFarTexture }) {
  // Trees shrink to nothing between quality.treeFade[0] and [1] (camera distance to the trunk),
  // so the far limit is a gradient. Below the first distance the scale factor is exactly 1.
  const treeFadeUniform = { value: new T.Vector2(...quality.treeFade) };
  const treeMegas = [];
  const treeFrustum = new T.Frustum();
  const treeViewProjection = new T.Matrix4();
  const placeQuat = new T.Quaternion();
  const placeMatrix = new T.Matrix4();
  let foliageMaterials = null;
  let treeGeometries = null;

  async function addTrees() {
    const slice = timeSlicer();
    // Each painted foliage atlas takes a few hundred milliseconds: let the page paint between them.
    foliageMaterials = [];
    for (let type = 0; type < 3; type++) {
      foliageMaterials.push([]);
      for (let variant = 0; variant < 2; variant++) {
        await slice();
        const map = await foliageAtlas(type, variant, { anisotropy, slice });
        foliageMaterials[type].push(
          physical(
            { map, alphaTest: 0.38, alphaToCoverage: true, roughness: 0.99, vertexColors: true, side: T.DoubleSide },
            {
              key: "foliage " + type + " " + variant,
              fragment: "diffuseColor.rgb*=1.27;",
              vertex: "uniform vec2 uTreeFade;\n",
              transform: treeFadeGLSL,
              uniforms: { uTreeFade: treeFadeUniform },
            }
          )
        );
      }
    }
    // Indexed like the batches: the same triangles in the same order, a third fewer vertices to
    // transform (each quad of a tree shares two corners), which counts with 100 k instances in view.
    treeGeometries = Array.from({ length: 3 }, (_, type) =>
      Array.from({ length: 2 }, (_, qLevel) =>
        Array.from({ length: 2 }, (_, variant) => indexedGeometry(treeGeometry(type, qLevel, variant)))
      )
    );
    const tiles = new Map();
    const place = (x, z, h, rawType, major, minor, bearing, surveyed) => {
      const tx = Math.floor(x / TREE_TILE);
      const tz = Math.floor(z / TREE_TILE);
      const tileKey = tx + "," + tz;
      if (!tiles.has(tileKey)) {
        tiles.set(tileKey, { tx, tz, center: vector((tx + 0.5) * TREE_TILE, 0, (tz + 0.5) * TREE_TILE), items: [], surveyed: false });
      }
      const mixVal = noise(x * 0.753 + z * 1.261);
      const type = rawType === 2 ? (mixVal < 0.35 ? 2 : mixVal < 0.68 ? 0 : 1) : rawType;
      const tile = tiles.get(tileKey);
      tile.items.push([x, z, h, type, major, minor, bearing]);
      tile.surveyed ||= surveyed;
    };
    const crownOccupancy = new Set();
    const [rockX, rockZ] = geo.landmarks.cupules;
    const records = geo.trees.slice().sort((a, b) => b[2] - a[2]);
    records.push(...geo.lowCanopy);
    for (let i = 0; i < records.length; i++) {
      if ((i & 2047) === 0) await slice();
      const [x, z, h, rawType, major, minor, bearing] = records[i];
      const shrub = i >= geo.trees.length;
      if (Math.hypot(x - rockX, z - rockZ) < 2.3 || Math.hypot(x + 487.6, z + 677.5) < 8.6) continue;
      const near = Math.hypot(x + 36, z - 35) < 1000;
      const cell = shrub ? 2.8 : near ? (major ? 4 : 6) : 10.5;
      const key = cell + ":" + Math.floor(x / cell) + "," + Math.floor(z / cell);
      if (crownOccupancy.has(key)) continue;
      crownOccupancy.add(key);
      place(x, z, h, rawType, major, minor, bearing, true);
    }
    await slice();
    await addMaskedForest(place, { geo, forestFarTexture, quality, slice });
    const tint = new T.Color();
    const megas = new Map();
    for (const tile of tiles.values()) {
      await slice();
      // Instance transforms and colours are computed once and shared by both levels of detail.
      tile.instances = [];
      for (let type = 0; type < 3; type++) {
        for (let variant = 0; variant < 2; variant++) {
          const recs = tile.items.filter((t, i) => t[3] === type && i % 2 === variant);
          if (!recs.length) continue;
          const matrices = new Float32Array(recs.length * 16);
          const colors = new Float32Array(recs.length * 3);
          for (let i = 0; i < recs.length; i++) {
            const [x, z, height, , major, minor, bearing] = recs[i];
            const h = height * 1.035;
            const defaultWidth = h * (type === 1 ? 0.86 + noise(x + z) * 0.38 : 0.83 + noise(x - z) * 0.31);
            const atlasWidth = type === 1 ? 0.54 : 0.46;
            placeQuat.setFromAxisAngle(up, major ? -bearing : noise(x * 9 + z * 3) * Math.PI * 2);
            placeMatrix.compose(
              vector(x, ground(x, z) - 0.1, z),
              placeQuat,
              vector(major ? major / atlasWidth : defaultWidth, h, minor ? minor / atlasWidth : defaultWidth)
            );
            placeMatrix.toArray(matrices, i * 16);
            const warm = type === 1 && noise(x * 3.41 + z * 12.6) < 0.28;
            tint.set(type === 2 ? 0xffe5a6 : warm ? 0xffce83 : type === 1 ? 0xe8e3ba : 0xdae8cf);
            tint.multiplyScalar(0.77 + noise(x * 0.7 + z * 0.3) * 0.35).toArray(colors, i * 3);
          }
          tile.instances.push({ type, variant, matrices, colors });
        }
      }
      delete tile.items;
      const { x, z } = tile.center;
      tile.sphere = new T.Sphere(vector(x, ground(x, z), z), 260);
      tile.low = null; // built on demand, only where a mega tile straddles a threshold
      const megaKey = Math.floor(tile.tx / TREE_MEGA) + "," + Math.floor(tile.tz / TREE_MEGA);
      if (!megas.has(megaKey)) megas.set(megaKey, { tiles: [] });
      megas.get(megaKey).tiles.push(tile);
    }
    for (const mega of megas.values()) {
      await slice();
      mega.x = mega.tiles.reduce((s, t) => s + t.center.x, 0) / mega.tiles.length;
      mega.z = mega.tiles.reduce((s, t) => s + t.center.z, 0) / mega.tiles.length;
      mega.reach = Math.max(...mega.tiles.map((t) => Math.hypot(t.center.x - mega.x, t.center.z - mega.z)));
      mega.group = new T.Group();
      mega.state = null;
      for (let type = 0; type < 3; type++) {
        for (let variant = 0; variant < 2; variant++) {
          const parts = mega.tiles.flatMap((t) => t.instances.filter((s) => s.type === type && s.variant === variant));
          if (!parts.length) continue;
          const count = parts.reduce((s, p) => s + p.colors.length / 3, 0);
          const matrices = new Float32Array(count * 16);
          const colors = new Float32Array(count * 3);
          let offset = 0;
          for (const part of parts) {
            const n = part.colors.length / 3;
            matrices.set(part.matrices, offset * 16);
            colors.set(part.colors, offset * 3);
            // Tiles keep views into the merged arrays: one copy of the instance data in memory.
            part.matrices = matrices.subarray(offset * 16, (offset + n) * 16);
            part.colors = colors.subarray(offset * 3, (offset + n) * 3);
            offset += n;
          }
          mega.group.add(treeMesh(treeGeometries[type][0][variant], foliageMaterials[type][variant], matrices, colors, false));
        }
      }
      // Surveyed tiles build their detailed level up front, which also compiles the foliage and
      // shadow programs during the warm-up frame. Tiles filled from the forest mask build it
      // when the camera first comes within treeNear; they reuse the same programs.
      const ctx = { treeGeometries, foliageMaterials, foliage };
      for (const tile of mega.tiles) tile.high = tile.surveyed ? treeGroup(tile, 1, ctx) : null;
      foliage.add(mega.group);
      treeMegas.push(mega);
    }
  }

  function updateTreeLevels(camera) {
    const { treeNear, treeFar, coarseTreeFar } = quality;
    treeViewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    treeFrustum.setFromProjectionMatrix(treeViewProjection, camera.coordinateSystem, camera.reversedDepth);
    const cx = camera.position.x;
    const cz = camera.position.z;
    const ctx = { treeGeometries, foliageMaterials, foliage };
    for (const mega of treeMegas) {
      const distance = Math.hypot(cx - mega.x, cz - mega.z);
      // Bounds on the distance of every tile centre decide whether the whole mega tile agrees.
      const state = coarseTreeFar
        ? distance >= treeFar
          ? "hidden"
          : distance - mega.reach >= treeNear
            ? "far"
            : "mixed"
        : distance - mega.reach >= treeFar
          ? "hidden"
          : distance + mega.reach < treeFar && distance - mega.reach >= treeNear
            ? "far"
            : "mixed";
      mega.group.visible = state === "far";
      if (state !== "mixed") {
        if (mega.state !== state) {
          for (const tile of mega.tiles) {
            if (tile.high) tile.high.visible = false;
            if (tile.low) tile.low.visible = false;
          }
        }
        mega.state = state;
        continue;
      }
      mega.state = state;
      for (const tile of mega.tiles) {
        const tileDistance = Math.hypot(cx - tile.center.x, cz - tile.center.z);
        const visible = tileDistance < treeFar && treeFrustum.intersectsSphere(tile.sphere);
        const high = tileDistance < treeNear;
        if (visible && high) (tile.high ??= treeGroup(tile, 1, ctx)).visible = true;
        else if (tile.high) tile.high.visible = false;
        if (visible && !high) (tile.low ??= treeGroup(tile, 0, ctx)).visible = true;
        else if (tile.low) tile.low.visible = false;
      }
    }
  }

  return {
    addTrees,
    updateTreeLevels,
    treeMegas,
    getTreeInstanceCount: () =>
      treeMegas.reduce((n, m) => n + m.group.children.reduce((c, mesh) => c + mesh.count, 0), 0),
  };
}
