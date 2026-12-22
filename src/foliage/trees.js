import * as T from "three";
import { clamp, smooth, seedRandom, vector } from "../core/utils.js";
import { indexedGeometry } from "../buildings/batch.js";
import { physical, lambert } from "../materials/materials.js";
import { absAssetUrl, assetUrl, terrainGrids } from "../world/grids.js";
import { treeGeometry } from "./treeGeometry.js";
import treeFadeGLSL from "../shaders/treeFade.glsl?raw";

// Tree tiles are 230 m squares. Close tiles (< treeNear) show the detailed LOD1 and cast
// shadows; further tiles show the cutout LOD0 up to treeFar. LOD0 is also merged into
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
  // Shown trees never cast: their shadows come from the casters of buildShadowCasters(), which do
  // not depend on the level of detail shown when a shadow map is rendered.
  mesh.castShadow = false;
  mesh.receiveShadow = detailed;
  mesh.computeBoundingSphere();
  return mesh;
}

export function treeGroup(tile, qualityLevel, { treeGeometries, foliageMaterials, foliageMaterialsLow, foliage }) {
  const group = new T.Group();
  const mats = qualityLevel === 0 ? foliageMaterialsLow : foliageMaterials;
  for (const { type, variant, matrices, colors } of tile.instances) {
    group.add(
      treeMesh(treeGeometries[type][qualityLevel][variant], mats[type][variant], matrices, colors, qualityLevel === 1)
    );
  }
  freezeMatrices(group);
  foliage.add(group);
  group.updateMatrixWorld(true);
  return group;
}

// Fallback main-thread masked forest helper (used only if called directly outside worker pipeline).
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

export function preloadFoliageImages() {
  const promises = [];
  for (let type = 0; type < 3; type++) {
    for (let variant = 0; variant < 2; variant++) {
      const url = assetUrl(`assets/textures/foliage_${type}_${variant}.webp`);
      promises.push(
        (async () => {
          const img = new Image();
          img.decoding = "async";
          img.src = url;
          await img.decode();
          return { type, variant, img };
        })()
      );
    }
  }
  return Promise.all(promises);
}

export function createTreeSystem({
  quality,
  anisotropy,
  foliage,
  geo,
  textureURLs,
  pool,
  renderer = null,
  foliageImagesPromise = null,
  surveyedPromise = null,
  maskedForestPromise = null,
}) {
  // Trees shrink to nothing between quality.treeFade[0] and [1] (camera distance to the trunk),
  // so the far limit is a gradient. Below the first distance the scale factor is exactly 1.
  const treeFadeUniform = { value: new T.Vector2(...quality.treeFade) };
  const foliageEnvUniforms = {
    uFoliageEnv0: { value: new T.Vector3(0.102, 0.098, 0.144) },
    uFoliageEnvY: { value: new T.Vector3(0.028, 0.028, 0.042) },
    uFoliageEnvS: { value: new T.Vector3(-0.044, -0.036, -0.050) },
    uFoliageEnvC: { value: new T.Vector3(0.060, 0.058, 0.048) },
    uFoliageSpecC: { value: new T.Vector3(0.0056, 0.0048, 0.0032) },
    uFoliageSpecS: { value: new T.Vector3(0.081, 0.071, 0.046) },
  };
  const maxSamples = renderer?.capabilities?.maxSamples ?? 0;
  let currentAlphaToCoverage = quality.aaMode === "msaa4" && maxSamples >= 2;
  const a2cUniform = { value: currentAlphaToCoverage ? 1.0 : 0.0 };
  const foliageAlphaTestChunk = [
    "#ifdef USE_ALPHATEST",
    "  if ( uA2c > 0.5 ) {",
    "    diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );",
    "    if ( diffuseColor.a == 0.0 ) discard;",
    "  } else {",
    "    if ( diffuseColor.a < alphaTest ) discard;",
    "  }",
    "#endif",
  ].join("\n");
  const treeMegas = [];
  const treeFrustum = new T.Frustum();
  const treeViewProjection = new T.Matrix4();
  let prewarmQueue = [];
  // Card trees of the light profiles: their leaf photos are dark, which the contrast of the final grade deepens.
  const foliageGain = "diffuseColor.rgb=pow(diffuseColor.rgb,vec3(.86))*1.62;";
  let foliageMaterials = null;
  let foliageMaterialsLow = null;
  let treeGeometries = null;
  let assetsPromise = null;

  function setAlphaToCoverage(enabled) {
    const next = Boolean(enabled);
    if (next === currentAlphaToCoverage) return;
    currentAlphaToCoverage = next;
    a2cUniform.value = next ? 1.0 : 0.0;
    for (const group of [foliageMaterials, foliageMaterialsLow]) {
      if (!group) continue;
      for (const pair of group) {
        for (const mat of pair) {
          if (!mat) continue;
          mat.alphaToCoverage = next;
        }
      }
    }
  }

  function ensureFoliageAssets() {
    if (assetsPromise) return assetsPromise;
    assetsPromise = (async () => {
      if (foliageMaterials && foliageMaterialsLow && treeGeometries) return;
      const loadedImgs = await (foliageImagesPromise ?? preloadFoliageImages());
      const loaded = loadedImgs.map(({ type, variant, img }) => {
        const map = new T.Texture(img);
        map.needsUpdate = true;
        map.flipY = true;
        map.colorSpace = T.SRGBColorSpace;
        map.anisotropy = anisotropy(8);
        if (quality.releaseCpuCopies) {
          map.onUpdate = () => {
            map.image = null;
          };
        }
        renderer?.initTexture(map);
        return { type, variant, map };
      });
      foliageMaterials = Array.from({ length: 3 }, () => [null, null]);
      foliageMaterialsLow = Array.from({ length: 3 }, () => [null, null]);
      for (const { type, variant, map } of loaded) {
        foliageMaterials[type][variant] = physical(
          {
            map,
            alphaTest: 0.38,
            alphaToCoverage: currentAlphaToCoverage,
            roughness: 0.99,
            vertexColors: true,
            side: T.DoubleSide,
          },
          {
            key: "foliage " + type + " " + variant,
            // One hardware shadow fetch per foliage fragment (threeCompat): the soft filter is lost
            // in the leaf cut-outs and costs four times as much over many overdrawn layers.
            declarations: "#define ALPINE_SHADOW_HARD\nuniform float uA2c;",
            fragment: foliageGain,
            alphaTestChunk: foliageAlphaTestChunk,
            vertex: "uniform vec2 uTreeFade;\n",
            transform: treeFadeGLSL,
            uniforms: { uTreeFade: treeFadeUniform, uA2c: a2cUniform },
          }
        );
        foliageMaterialsLow[type][variant] = lambert(
          {
            map,
            alphaTest: 0.38,
            alphaToCoverage: currentAlphaToCoverage,
            vertexColors: true,
            side: T.DoubleSide,
          },
          {
            key: "foliage-lod0 " + type + " " + variant,
            declarations:
              "uniform float uA2c;\nuniform vec3 uFoliageEnv0,uFoliageEnvY,uFoliageEnvS,uFoliageEnvC,uFoliageSpecC,uFoliageSpecS;",
            fragment: foliageGain,
            alphaTestChunk: foliageAlphaTestChunk,
            vertex: "uniform vec2 uTreeFade;\n",
            transform: treeFadeGLSL,
            lightsEnd: [
              "vec3 wN=inverseTransformDirection(geometryNormal,viewMatrix);",
              "vec3 wV=inverseTransformDirection(geometryViewDir,viewMatrix);",
              "float backCos=dot(-wV,uSun);",
              "float fSpec=1.0-saturate(dot(geometryNormal,geometryViewDir));",
              "float tCross=smoothstep(-0.78,0.05,backCos);",
              "float tBack=pow(saturate(backCos+0.04)/1.04,2.8);",
              "float viewElev=0.80+0.40*saturate(wV.y);",
              "vec3 envIBL=uFoliageEnv0+uFoliageEnvY*wN.y+uFoliageEnvS*dot(wN,uSun)+uFoliageEnvC*tCross;",
              "vec3 skySpec=uFoliageSpecC*(tCross*viewElev)+uFoliageSpecS*(tBack*viewElev*(0.75+0.45*fSpec));",
              "reflectedLight.indirectDiffuse+=diffuseColor.rgb*max(envIBL,vec3(0.02))+skySpec;",
            ].join("\n"),
            uniforms: {
              uTreeFade: treeFadeUniform,
              uA2c: a2cUniform,
              ...foliageEnvUniforms,
            },
          }
        );
        foliageMaterialsLow[type][variant].userData.envUniforms = foliageEnvUniforms;
      }
      // Indexed like the batches: the same triangles in the same order, a third fewer vertices to
      // transform (each quad of a tree shares two corners), which counts with 100 k instances in view.
      // Levels: 0 cutout LOD0, 1 detailed LOD1, 2 distant (treeLiteDistance).
      treeGeometries = Array.from({ length: 3 }, (_, type) =>
        Array.from({ length: 3 }, (_, qLevel) =>
          Array.from({ length: 2 }, (_, variant) => indexedGeometry(treeGeometry(type, qLevel, variant)))
        )
      );
    })();
    return assetsPromise;
  }

  // LOD0 mesh of a mega tile. It switches to the distant geometry (same instances, same material)
  // beyond quality.treeLiteDistance, see setMegaLite().
  function megaTreeMesh(entry) {
    const mesh = treeMesh(
      treeGeometries[entry.type][0][entry.variant],
      foliageMaterialsLow[entry.type][entry.variant],
      entry.matrices,
      entry.colors,
      false
    );
    mesh.userData.lod0Geometry = mesh.geometry;
    mesh.userData.liteGeometry = treeGeometries[entry.type][2][entry.variant];
    return mesh;
  }

  function setMegaLite(mega, lite) {
    if (Boolean(mega.lite) === lite) return;
    mega.lite = lite;
    for (const mesh of mega.group.children) {
      mesh.geometry = lite ? mesh.userData.liteGeometry : mesh.userData.lod0Geometry;
    }
  }

  function ingestWorkerMegas(workerMegas, buildSurveyedHigh = true) {
    const ctx = {
      treeGeometries,
      foliageMaterials,
      foliageMaterialsLow,
      foliage,
    };
    for (const wm of workerMegas) {
      const megaGroup = new T.Group();
      megaGroup.visible = false;
      for (const entry of wm.lod0) megaGroup.add(megaTreeMesh(entry));
      freezeMatrices(megaGroup);
      foliage.add(megaGroup);
      megaGroup.updateMatrixWorld(true);

      const tiles = wm.tiles.map((wt) => {
        const instances = wt.parts.map((p) => {
          const lodEntry = wm.lod0[p.lodIdx];
          return {
            type: p.type,
            variant: p.variant,
            matrices: lodEntry.matrices.subarray(p.offset * 16, (p.offset + p.count) * 16),
            colors: lodEntry.colors.subarray(p.offset * 3, (p.offset + p.count) * 3),
          };
        });
        const tile = {
          tx: wt.tx,
          tz: wt.tz,
          center: vector(wt.cx, 0, wt.cz),
          sphere: new T.Sphere(vector(...wt.sphereCenter), wt.sphereRadius ?? 260),
          instances,
          surveyed: wt.surveyed,
          low: null,
          high: null,
        };
        if (buildSurveyedHigh && tile.surveyed) {
          tile.high = treeGroup(tile, 1, ctx);
        }
        return tile;
      });

      treeMegas.push({
        x: wm.x,
        z: wm.z,
        reach: wm.reach,
        group: megaGroup,
        state: null,
        tiles,
      });
    }
  }

  async function ingestWorkerMegasAsync(workerMegas, buildSurveyedHigh = true, slice = null) {
    const ctx = {
      treeGeometries,
      foliageMaterials,
      foliageMaterialsLow,
      foliage,
    };
    for (const wm of workerMegas) {
      if (slice) await slice();
      const megaGroup = new T.Group();
      megaGroup.visible = false;
      for (const entry of wm.lod0) megaGroup.add(megaTreeMesh(entry));
      freezeMatrices(megaGroup);
      foliage.add(megaGroup);
      megaGroup.updateMatrixWorld(true);

      const tiles = wm.tiles.map((wt) => {
        const instances = wt.parts.map((p) => {
          const lodEntry = wm.lod0[p.lodIdx];
          return {
            type: p.type,
            variant: p.variant,
            matrices: lodEntry.matrices.subarray(p.offset * 16, (p.offset + p.count) * 16),
            colors: lodEntry.colors.subarray(p.offset * 3, (p.offset + p.count) * 3),
          };
        });
        const tile = {
          tx: wt.tx,
          tz: wt.tz,
          center: vector(wt.cx, 0, wt.cz),
          sphere: new T.Sphere(vector(...wt.sphereCenter), wt.sphereRadius ?? 260),
          instances,
          surveyed: wt.surveyed,
          low: null,
          high: null,
        };
        if (buildSurveyedHigh && tile.surveyed) {
          tile.high = treeGroup(tile, 1, ctx);
        }
        return tile;
      });

      treeMegas.push({
        x: wm.x,
        z: wm.z,
        reach: wm.reach,
        group: megaGroup,
        state: null,
        tiles,
      });
    }
  }

  // Shadow casters, drawn only into the sun shadow maps (see world/lighting.js), so that tree
  // shadows never depend on the level of detail shown when a shadow map is rendered. Two sets:
  // "coarse" casters (cutout LOD0 trees) for the fixed village and wide cascades, built for every
  // tile they cover; "detailed" casters for the detail cascade, built on demand around it wherever
  // the camera goes (LOD1 for the surveyed trees of the village, meadows and groves, LOD0 for the
  // forest).
  //
  // The group stays out of the scene graph (lighting attaches it only while a shadow map renders):
  // a thousand caster meshes traversed for nothing every frame cost ~8 % CPU on a phone.
  const shadowCasters = new T.Group();
  shadowCasters.name = "tree shadow casters";
  shadowCasters.matrixAutoUpdate = false;
  const castersBuilt = { coarse: new WeakSet(), detailed: new WeakSet() };
  function buildTileCasters(tile, set, layer) {
    castersBuilt[set].add(tile);
    const level = set === "detailed" && tile.surveyed ? 1 : 0;
    const mats = level === 1 ? foliageMaterials : foliageMaterialsLow;
    for (const { type, variant, matrices } of tile.instances) {
      const count = matrices.length / 16;
      if (!count) continue;
      const mesh = new T.InstancedMesh(treeGeometries[type][level][variant], mats[type][variant], count);
      mesh.instanceMatrix = new T.InstancedBufferAttribute(matrices, 16);
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.layers.set(layer);
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      shadowCasters.add(mesh);
      mesh.updateMatrixWorld(true);
    }
  }
  // Builds the casters of `set` ("coarse" | "detailed") on `layer` for every tile overlapping the
  // x/z rectangle; returns how many tiles were added.
  function ensureShadowCasters({ minX, maxX, minZ, maxZ }, set, layer) {
    if (!treeGeometries) return 0;
    const h = TREE_TILE / 2;
    let built = 0;
    for (const mega of treeMegas) {
      if (Math.abs(mega.x - (minX + maxX) / 2) > (maxX - minX) / 2 + mega.reach + TREE_TILE) continue;
      if (Math.abs(mega.z - (minZ + maxZ) / 2) > (maxZ - minZ) / 2 + mega.reach + TREE_TILE) continue;
      for (const tile of mega.tiles) {
        if (castersBuilt[set].has(tile)) continue;
        const { x, z } = tile.center;
        if (x + h < minX || x - h > maxX || z + h < minZ || z - h > maxZ) continue;
        buildTileCasters(tile, set, layer);
        built++;
      }
    }
    return built;
  }

  async function addTrees() {
    const [, res] = await Promise.all([
      ensureFoliageAssets(),
      surveyedPromise ??
        pool.runForest("buildSurveyed", {
          lowCanopy: geo.lowCanopy,
          cupules: geo.landmarks.cupules,
        }),
    ]);
    ingestWorkerMegas(res.megas, true);
  }

  let maskedForestIngested = false;
  let maskedForestInFlight = null;

  function addMaskedForestStage2(overridePromise = null, slice = null) {
    if (maskedForestIngested) return Promise.resolve();
    if (maskedForestInFlight) return maskedForestInFlight;
    const promise = (async () => {
      await ensureFoliageAssets();
      const forestFarPath = textureURLs?.forestFar || geo.orthophotos?.forestFar;
      const res = await (overridePromise ??
        maskedForestPromise ??
        pool.runForest("buildMaskedForest", {
          forestFarUrl: absAssetUrl(forestFarPath),
          forestRadius: quality.forestRadius,
        }));
      await ingestWorkerMegasAsync(res.megas, false, slice);
      maskedForestIngested = true;
    })().finally(() => {
      if (maskedForestInFlight === promise) maskedForestInFlight = null;
    });
    maskedForestInFlight = promise;
    return promise;
  }

  function collectPrewarmCandidates(points, radius = quality.treeNear) {
    const candidates = [];
    const seen = new Set();
    for (const mega of treeMegas) {
      for (const tile of mega.tiles) {
        if (tile.high || seen.has(tile)) continue;
        let minD = Infinity;
        for (const p of points) {
          const d = Math.hypot(p.x - tile.center.x, p.z - tile.center.z);
          if (d < minD) minD = d;
        }
        if (minD < radius) {
          seen.add(tile);
          candidates.push({ tile, dist: minD });
        }
      }
    }
    candidates.sort((a, b) => a.dist - b.dist);
    return candidates;
  }

  function queuePrewarm(points, radius = quality.treeNear) {
    prewarmQueue = collectPrewarmCandidates(points, radius);
  }

  function stepPrewarm(maxBuilds = 1) {
    if (!foliageMaterials || !treeGeometries || maxBuilds <= 0 || !prewarmQueue.length) return 0;
    const ctx = {
      treeGeometries,
      foliageMaterials,
      foliageMaterialsLow,
      foliage,
    };
    let builds = 0;
    while (builds < maxBuilds && prewarmQueue.length) {
      const { tile } = prewarmQueue.shift();
      if (tile.high) continue;
      tile.high = treeGroup(tile, 1, ctx);
      tile.high.visible = false;
      builds++;
    }
    return builds;
  }

  async function prewarmTreeTilesAround(points, slice = null) {
    if (!foliageMaterials || !treeGeometries) return;
    const ctx = {
      treeGeometries,
      foliageMaterials,
      foliageMaterialsLow,
      foliage,
    };
    const candidates = collectPrewarmCandidates(points, quality.treeNear);
    for (const { tile } of candidates) {
      if (slice) await slice();
      if (tile.high) continue;
      tile.high = treeGroup(tile, 1, ctx);
      tile.high.visible = false;
    }
  }

  function updateTreeLevels(camera, maxBuilds = Infinity) {
    const { treeNear, treeFar, coarseTreeFar } = quality;
    // Mega tiles beyond treeLiteDistance (centre distance, ±60 m of hysteresis) draw their trees with
    // the 8-triangle distant geometry. Profiles without it (pc-high) never switch.
    const liteFrom = Number.isFinite(quality.treeLiteDistance) ? quality.treeLiteDistance : Infinity;
    treeViewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    treeFrustum.setFromProjectionMatrix(treeViewProjection, camera.coordinateSystem, camera.reversedDepth);
    const cx = camera.position.x;
    const cz = camera.position.z;
    const ctx = {
      treeGeometries,
      foliageMaterials,
      foliageMaterialsLow,
      foliage,
    };
    const pending = [];
    const holdingMegas = [];
    for (const mega of treeMegas) {
      const distance = Math.hypot(cx - mega.x, cz - mega.z);
      const prevState = mega.state;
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
      if (state === "far" || mega.lite) {
        setMegaLite(mega, state === "far" && distance > liteFrom + (mega.lite ? -60 : 60));
      }
      if (state !== "mixed") {
        mega.group.visible = state === "far";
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
      const wasShowingMega = prevState === null || prevState === "far" || mega.group.visible;
      const evals = [];
      let allVisibleReady = true;
      for (const tile of mega.tiles) {
        const tileDistance = Math.hypot(cx - tile.center.x, cz - tile.center.z);
        const visible = tileDistance < treeFar && treeFrustum.intersectsSphere(tile.sphere);
        const high = tileDistance < treeNear;
        if (visible && !tile.high && !tile.low) {
          if (wasShowingMega) {
            allVisibleReady = false;
          } else {
            tile.low = treeGroup(tile, 0, ctx);
            tile.low.visible = true;
          }
        }
        evals.push({ tile, tileDistance, visible, high });
      }
      if (wasShowingMega && !allVisibleReady) {
        mega.group.visible = true;
        for (const { tile, tileDistance, visible, high } of evals) {
          if (tile.high) tile.high.visible = false;
          if (tile.low) tile.low.visible = false;
          if (visible) {
            const wantLevel = high ? 1 : 0;
            if ((wantLevel === 1 && !tile.high) || (wantLevel === 0 && !tile.low)) {
              pending.push({
                tile,
                level: wantLevel,
                dist: tileDistance,
                hold: true,
              });
            }
          }
        }
        holdingMegas.push({ mega, evals });
        continue;
      }
      mega.group.visible = false;
      for (const { tile, tileDistance, visible, high } of evals) {
        if (visible && high) {
          if (tile.high) {
            tile.high.visible = true;
            if (tile.low) tile.low.visible = false;
          } else {
            if (tile.low) tile.low.visible = true;
            pending.push({ tile, level: 1, dist: tileDistance, hold: false });
          }
        } else if (visible && !high) {
          if (tile.low) {
            tile.low.visible = true;
            if (tile.high) tile.high.visible = false;
          } else {
            if (tile.high) tile.high.visible = true;
            pending.push({ tile, level: 0, dist: tileDistance, hold: false });
          }
        } else {
          if (tile.high) tile.high.visible = false;
          if (tile.low) tile.low.visible = false;
        }
      }
    }
    let builds = 0;
    if (pending.length && maxBuilds > 0) {
      pending.sort((a, b) => (b.hold - a.hold) || (a.dist - b.dist));
      for (const item of pending) {
        if (builds >= maxBuilds) break;
        if (item.level === 1) {
          item.tile.high ??= treeGroup(item.tile, 1, ctx);
          if (item.hold) {
            item.tile.high.visible = false;
          } else {
            item.tile.high.visible = true;
            if (item.tile.low) item.tile.low.visible = false;
          }
        } else {
          item.tile.low ??= treeGroup(item.tile, 0, ctx);
          if (item.hold) {
            item.tile.low.visible = false;
          } else {
            item.tile.low.visible = true;
            if (item.tile.high) item.tile.high.visible = false;
          }
        }
        builds++;
      }
      for (const { mega, evals } of holdingMegas) {
        let ready = true;
        for (const { tile, visible } of evals) {
          if (visible && !tile.high && !tile.low) {
            ready = false;
            break;
          }
        }
        if (ready) {
          mega.group.visible = false;
          for (const { tile, visible, high } of evals) {
            if (!visible) {
              if (tile.high) tile.high.visible = false;
              if (tile.low) tile.low.visible = false;
            } else if (high) {
              if (tile.high) {
                tile.high.visible = true;
                if (tile.low) tile.low.visible = false;
              } else if (tile.low) {
                tile.low.visible = true;
              }
            } else {
              if (tile.low) {
                tile.low.visible = true;
                if (tile.high) tile.high.visible = false;
              } else if (tile.high) {
                tile.high.visible = true;
              }
            }
          }
        }
      }
    }
    return { built: builds, pending: Math.max(0, pending.length - builds) };
  }

  function syncQuality(nextQuality = quality) {
    if (!nextQuality) return;
    if (Array.isArray(nextQuality.treeFade) && nextQuality.treeFade.length >= 2) {
      treeFadeUniform.value.set(nextQuality.treeFade[0], nextQuality.treeFade[1]);
    }
    setAlphaToCoverage(nextQuality.aaMode === "msaa4" && maxSamples >= 2);
  }

  return {
    ensureFoliageAssets,
    getMaterials: () => ({ foliageMaterials, foliageMaterialsLow }),
    setAlphaToCoverage,
    syncQuality,
    foliageEnvUniforms,
    addTrees,
    addMaskedForestStage2,
    queuePrewarm,
    stepPrewarm,
    prewarmTreeTilesAround,
    updateTreeLevels,
    treeMegas,
    ensureShadowCasters,
    shadowCasters,
    getTreeInstanceCount: () =>
      treeMegas.reduce((n, m) => n + m.group.children.reduce((c, mesh) => c + mesh.count, 0), 0),
  };
}
