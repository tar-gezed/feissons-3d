import * as T from "three";
import { byId, inSlices, vector, timeSlicer, createStage2Slicer } from "./core/utils.js";
import {
  quality,
  resolveAutoQuality,
  createAnisotropy,
  isQualityLocked,
  createQualityGovernor,
  applyQualityProfile,
  qualityDetection,
  recordFallback,
} from "./core/quality.js";
import { isSoftwareRenderer } from "./core/gpuTier.js";
import {
  stage,
  scene,
  stageGroup,
  landscape,
  architecture,
  foliage,
  groundCover,
  createSceneRenderer,
  watchContextLoss,
} from "./core/renderer.js";
import { enableCameraReversedDepth, isReversedDepth } from "./core/threeCompat.js";
import { viewpoints, createCameraState, cameraPose, framedFov } from "./core/camera.js";
import { createFlightController } from "./core/flights.js";
import { createControls } from "./core/controls.js";
import { createLoop } from "./core/loop.js";
import { makePostProcessing } from "./core/postprocessing.js";
import {
  absAssetUrl,
  assetUrl,
  fetchArrayBuffer,
  sunDirection,
  terrainGrids,
  ground,
  setGridContext,
  loadMetadata,
  loadScenePayloads,
  parseBuildingsNear0Async,
} from "./world/grids.js";
import { addDerivedTerrainPatches, addFineTerrainPatches, applyTerrainEdits } from "./world/edits.js";
import { addTerrain, addRoadsideTerrainStage2, loadGroundSky } from "./world/terrain.js";
import { coverWithLeaves } from "./foliage/leafCover.js";
import { createGrass } from "./foliage/grass.js";
import { createFlowers, flowerWarmup, loadFlowers } from "./foliage/flowers.js";
import { createScree } from "./world/scree.js";
import { createLeafLitter } from "./foliage/leafLitter.js";
import { takePlants } from "./buildings/planting.js";
import { sunBakePages } from "./world/sunBake.js";
import { createBounceBaker } from "./world/bounceBake.js";
import { makeSky } from "./world/sky.js";
import {
  makeLighting,
  placeSun,
  resizeShadowMap,
  SHADOW_CASTER_LAYERS,
  VILLAGE_REGION,
  WIDE_REGION,
} from "./world/lighting.js";
import { captureEnvironment } from "./world/environment.js";
import { loadOrientationTable } from "./buildings/landmarks/belvedere.js";
import { createCupuleStone } from "./buildings/cupuleStone.js";
import { addTransport } from "./world/transport.js";
import { updateBearing, setupGeographicLabels } from "./world/labels.js";
import { physical, materials, addHouseMaterials } from "./materials/materials.js";
import {
  Batch,
  groundCoverBatches,
  splitIntoTiles,
  createArchitectureState,
} from "./buildings/batch.js";
import { removeCoveredFaces } from "./buildings/coveredFaces.js";
import { bakeArchitectureAOAsync } from "./buildings/architectureAO.js";
import { applyShade, shadeFile } from "./buildings/shadeStore.js";
import { openingSteps, replacedWallSteps } from "./buildings/wallCuts.js";
import { trimAtRoofs } from "./buildings/roofTrims.js";
import { assignPaneViews, loadPaneViews, MIRRORS } from "./world/paneViews.js";
import { trimUnderGround } from "./buildings/buriedParts.js";
import { groundWalls } from "./buildings/wallFeet.js";
import { bindPrimitives, takeWindows } from "./buildings/primitives.js";
import { setWindowsBack } from "./buildings/windowRecess.js";
import { bindBuildings } from "./buildings/context.js";
import { addBuildings, createContextBuildingSystem, loadLandmarks } from "./buildings/builder.js";
import { extendRoofEaves } from "./buildings/roofEaves.js";
import { insetWalls } from "./buildings/wallInsets.js";
import { carpentryWorkshopId, carpentryWorkshopRoof, repairReconstructedRoofs, repairRoofScans } from "./buildings/roofs.js";
import { commitSigns, loadSignSheet } from "./buildings/signBoards.js";
import { bindFacades, preloadFacades } from "./buildings/facades/index.js";
import { createBakedTreeSystem, freezeMatrices } from "./foliage/bakedTrees.js";
import { getWorkerPool } from "./workers/workerPool.js";
import { loadPlantModels } from "./foliage/plantLoader.js";
import { chargement } from "./ui/loading.js";
import { ensureGround, groundProbe } from "./world/groundCheck.js";
import { showViewDetails, showViewText, viewLightingParams } from "./ui/chrome.js";
import { updateCreditsStatistics } from "./ui/credits.js";
import { createStage2Toast } from "./ui/stage2Toast.js";

function startShaderWarmup({ renderer, scene, camera, post, terrainMat, farMat, mats, treeSystem, litter, flowerModels }) {
  // Programs differ with the attributes of the geometry: colours with a fourth value, the shade, on the buildings.
  const triGeo = new T.BufferGeometry(), ground = new T.BufferGeometry();
  triGeo.setAttribute("position", new T.BufferAttribute(new Float32Array([0, 0, 0, 0.01, 0, 0, 0, 0.01, 0]), 3));
  triGeo.setAttribute("normal", new T.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]), 3));
  triGeo.setAttribute("uv", new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1]), 2));
  triGeo.setAttribute("color", new T.BufferAttribute(new Float32Array(12).fill(1), 4));
  for (const name of ["position", "normal"]) ground.setAttribute(name, triGeo.attributes[name]);
  const warmupGroup = new T.Group();
  const foliageGroup = new T.Group();
  const addMesh = (mat, receiveShadow, geometry = triGeo) => {
    if (!mat) return;
    const m = new T.Mesh(geometry, mat);
    m.receiveShadow = receiveShadow;
    m.frustumCulled = false;
    warmupGroup.add(m);
  };
  addMesh(terrainMat, true, ground);
  addMesh(farMat, false, ground);
  for (const mat of Object.values(mats)) addMesh(mat, true);
  for (const mesh of treeSystem.warmupMeshes()) {
    mesh.frustumCulled = false;
    foliageGroup.add(mesh);
  }
  const leaf = new T.InstancedMesh(litter.geometry, litter.material, 1);
  leaf.setColorAt(0, new T.Color(1, 1, 1));
  leaf.receiveShadow = true;
  foliageGroup.add(leaf, ...flowerWarmup(flowerModels));
  warmupGroup.add(foliageGroup);
  renderer.setRenderTarget(post.imageMsaa ?? post.image);
  const ready = renderer.compileAsync
    ? renderer.compileAsync(warmupGroup, camera, scene)
    : Promise.resolve(renderer.compile(warmupGroup, camera, scene));
  renderer.setRenderTarget(null);
  return {
    ready,
    group: warmupGroup,
    dispose: () => {
      warmupGroup.traverse((o) => {
        if (o.isInstancedMesh) o.dispose();
      });
      triGeo.dispose();
      ground.dispose();
    },
  };
}

async function decodeAllGridsInWorkers(pool, terrainMeta) {
  const standaloneBuckets = Array.from({ length: pool.terrainWorkers.length }, () => []);
  const packedEntries = [];
  let cursor = 0;
  for (const [key, entry] of Object.entries(terrainMeta)) {
    if (entry.file === "terrain.roadside.bin.gz" || entry.file === "terrain.roadside.bin") {
      packedEntries.push({ key, entry });
    } else {
      standaloneBuckets[cursor++ % standaloneBuckets.length].push({
        key,
        url: absAssetUrl("assets/terrain/" + entry.file),
        entry,
      });
    }
  }
  const tasks = standaloneBuckets.map((jobs, idx) =>
    jobs.length ? pool.runTerrain("decodeStandalone", { jobs }, [], idx) : Promise.resolve({ grids: [] })
  );
  if (packedEntries.length) {
    const roadsideFile = packedEntries[0].entry.file || "terrain.roadside.bin.gz";
    tasks.push(
      pool.runTerrain(
        "decodePacked",
        {
          url: absAssetUrl("assets/terrain/" + roadsideFile),
          entries: packedEntries,
        },
        [],
        pool.terrainWorkers.length - 1
      )
    );
  }
  const results = await Promise.all(tasks);
  for (const res of results) {
    for (const { key, entry, heights } of res.grids) {
      terrainGrids.set(key, { ...entry, heights });
    }
  }
}

async function init() {
  try {
    let activePool = getWorkerPool();
    let lastPhaseYield = performance.now();
    const phaseStep = async (id, forceYield = false) => {
      const pending = chargement.phase(id);
      const now = performance.now();
      if (forceYield || now - lastPhaseYield >= 48) {
        await pending;
        lastPhaseYield = performance.now();
      }
    };

    // Fetch metadata.json?v=__METADATA_HASH__ first so assetHashes populate before binary & foliage fetches.
    const metadataPromise = loadMetadata();
    const payloadsPromise = loadScenePayloads();
    const archChunksPromise = Promise.all([preloadFacades(), loadLandmarks()]);
    const signsPromise = metadataPromise.then(() => loadSignSheet(quality.groundLayers ? 4096 : 2048));
    await phaseStep("decompression", true);
    const {
      geo,
      roofData,
      orthophotos: textureURLs,
      roadDetail,
      buildingsBuf,
      buildingsHeader,
      treesBuf,
      canopyBuf,
    } = await payloadsPromise;

    setGridContext(geo);
    geo.reconstructedRoofs = roofData.roofs ?? {};
    repairReconstructedRoofs(geo.reconstructedRoofs);
    const workshop = geo.buildings.find((building) => building[8] === carpentryWorkshopId);
    if (workshop) geo.reconstructedRoofs[carpentryWorkshopId] = carpentryWorkshopRoof(workshop[0][0]);
    for (const [id, triangles] of Object.entries(roofData.patches ?? {})) {
      const scan = geo.roofScans[id];
      scan.fill = (scan.fill ?? []).concat(triangles);
    }
    repairRoofScans(geo.roofScans, geo.reconstructedRoofs);
    extendRoofEaves(geo.reconstructedRoofs, geo.roofScans);
    insetWalls(geo);

    // Transfer trees.bin & tree-canopy.bin zero-copy to forestWorker while grids decode.
    const treesLoadPromise = activePool.runForest(
      "loadTrees",
      {
        treesBuf,
        treesHeader: geo.treesHeader,
        canopyBuf,
        treeCanopyHeader: geo.treeCanopyHeader,
      },
      [treesBuf, canopyBuf]
    );

    await phaseStep("grilles");
    await decodeAllGridsInWorkers(activePool, geo.terrain);
    addFineTerrainPatches(geo);
    applyTerrainEdits();
    addDerivedTerrainPatches(geo);
    const gridsSyncedPromise = Promise.all([activePool.syncGrids(terrainGrids, geo.roadsideTerrain), treesLoadPromise]);
    await phaseStep("moteur");
    const renderer = createSceneRenderer();
    resolveAutoQuality(renderer.getContext());
    const plantModels = loadPlantModels(quality);
    const forestOptions = { sun: sunDirection.toArray(), forestStep: quality.bakedTrees.forestStep };
    // `?debug&shade=live` leaves the stored shade of the walls aside and keeps a new one for scripts/bake_wall_shade.py;
    // `shade=none` leaves the walls whole and unshaded (tools/review/check_walls.py).
    const query = new URLSearchParams(location.search), debug = query.has("debug"), shadeMode = debug ? query.get("shade") : null;
    const storedShade = shadeMode ? null : fetchArrayBuffer(assetUrl(shadeFile(Boolean(quality.groundLayers)))).catch(() => null);
    const groundSkyPromise = quality.groundLayers ? loadGroundSky() : null;
    const viewsLive = debug && query.get("views") === "live", paneViews = quality.groundLayers && !viewsLive ? loadPaneViews() : null;
    let wallShade = null, recordGround = null, recordViews = null;
    // Kick off forestWorker surveyed tree generation immediately so it overlaps Stage 1 CPU work.
    const surveyedPromise = gridsSyncedPromise.then(() =>
      activePool.runForest("buildSurveyed", {
        lowCanopy: geo.lowCanopy,
        cupules: geo.landmarks.cupules,
        ...forestOptions,
      })
    );
    // WebGL drawn on the CPU (hardware acceleration off, blocklisted driver, VM): no profile makes the
    // scene usable there, so say how to fix it, on the loading screen and then in a dismissible note.
    const softwareRendering = isSoftwareRenderer(qualityDetection().renderer);
    if (softwareRendering) {
      console.warn("[quality] software WebGL renderer:", qualityDetection().renderer);
      document.getElementById("loading-software")?.removeAttribute("hidden");
    }
    const forestFarPath = textureURLs?.forestFar || geo.orthophotos?.forestFar;
    const maskedForestPromise = surveyedPromise.then(() =>
      activePool.runForest("buildMaskedForest", {
        forestFarUrl: absAssetUrl(forestFarPath),
        forestRadius: quality.forestRadius,
        ...forestOptions,
      })
    );
    // Prevent an early Stage 2 worker failure from emitting an unhandledrejection before Stage 2 awaits it.
    maskedForestPromise.catch(() => {});

    const anisotropy = createAnisotropy(renderer);
    let lighting = null;
    let loop = null;
    let post = null;
    let treeSystem = null;
    let contextBuildings = null;
    watchContextLoss(
      renderer,
      () => lighting,
      () => loop?.invalidate()
    );
    const camera = new T.PerspectiveCamera(47, 1, 0.1, 120000);
    if (isReversedDepth(renderer)) {
      enableCameraReversedDepth(camera, true);
    }
    const cameraState = createCameraState(camera);
    const sky = await makeSky({ scene, renderer, sunDirection, terrainGrids });
    lighting = makeLighting({
      scene,
      renderer,
      sunDirection,
      ground,
      shadowMapSize: quality.shadowMapSize,
      detailShadowMapSize: quality.detailShadowMapSize,
      wideShadowMapSize: quality.wideShadowMapSize,
    });
    post = makePostProcessing({
      renderer,
      scene,
      camera,
      sky,
      quality,
      onMsaaChange: (useMsaa) => treeSystem?.setAlphaToCoverage(useMsaa),
      onTemporalFrame: (index) => treeSystem?.setDither?.(index),
    });
    const postWarmupPromise = post.warmup();

    let steppedDown = 0;
    const governor = createQualityGovernor({
      initialProfile: quality.name,
      locked: isQualityLocked(),
      onTierChange: (nextProfile) => {
        applyQualityProfile(nextProfile);
        // Only a tier that lasts is remembered: the GPU may have been busy elsewhere for a moment.
        clearTimeout(steppedDown);
        if (nextProfile.name !== governor.getStatus().baseQuality) {
          steppedDown = setTimeout(() => recordFallback({ renderer: qualityDetection().renderer, tier: nextProfile.name }), 60000);
        }
        post?.syncQuality(quality);
        treeSystem?.syncQuality(quality);
        resizeShadowMap(
          lighting,
          quality.shadowMapSize,
          quality.detailShadowMapSize,
          quality.wideShadowMapSize,
          quality.midShadowMapSize,
          quality.fineShadowMapSize
        );
        contextBuildings?.updateContextBuildings(camera);
        loop?.resize();
      },
    });

    await gridsSyncedPromise;
    await phaseStep("textures");
    const {
      material: terrainMat,
      simplerGrounds,
      farMaterial: farMat,
      groundDetail,
      roadDetailUniforms,
      grassGround,
    } = await addTerrain({
      geo,
      textureURLs,
      roadDetail,
      anisotropy,
      landscape,
      pool: activePool,
      renderer,
    });
    splitIntoTiles(landscape);
    for (const mesh of landscape.children) {
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
    }
    // The terrain meshes that read the baked ground sun visibility (Stage 2 swaps some of them).
    lighting.setBakeSource({
      sky: await groundSkyPromise,
      pages: sunBakePages({
        villageRegion: VILLAGE_REGION,
        wideRegion: WIDE_REGION,
        landmarks: geo.landmarks,
      }),
      receivers: () => {
        const meshes = [];
        landscape.traverse((mesh) => {
          if (mesh.isMesh && mesh.receiveShadow && mesh.material === terrainMat) meshes.push(mesh);
        });
        return meshes;
      },
      onBaked: quality.groundLayers
        ? createBounceBaker({ renderer, region: VILLAGE_REGION, makeAlbedoMaterial: grassGround.makeAlbedoMaterial })
        : null,
    });
    const environmentPromise = captureEnvironment({ renderer, scene, sky, lighting, stageGroup });
    await phaseStep("batiments");
    treeSystem = createBakedTreeSystem({
      terrainUniforms: grassGround.uniforms,
      quality,
      anisotropy,
      foliage,
      renderer,
      surveyedPromise,
      plantModels,
    });
    // Images are decoded and sent while the driver builds the programs of the capture.
    const [mats, [stone, litter], flowerModels] = await Promise.all([
      materials({ anisotropy, groundDetail, roadDetailUniforms, renderer }),
      createCupuleStone({ geo, grid: terrainGrids.get("stone"), quality, anisotropy }).then(async (made) => [made, await createLeafLitter({ stone: made, quality, anisotropy })]),
      loadFlowers({ anisotropy, renderer, plantModels }),
      loadOrientationTable({ quality, anisotropy }),
      treeSystem.ensureFoliageAssets(),
    ]);
    foliage.add(litter, createScree({ ground, quality }));
    architecture.add(stone.group);
    const batches = createArchitectureState(mats, architecture);
    addHouseMaterials({ mats, batches, architecture, Batch, renderer });
    batches.plantSky = new Batch(null, null);
    // The programs of the scene, once its surroundings are known: the driver builds them while the village is put together.
    const shaderWarmupPromise = environmentPromise.then(() => startShaderWarmup({
      renderer,
      scene,
      camera,
      post,
      terrainMat,
      farMat,
      mats,
      treeSystem,
      litter,
      flowerModels,
    }));
    shaderWarmupPromise.catch(() => {}); // awaited below

    bindPrimitives({ batches, architecture, ground, anisotropy, physical });
    const buildingCtx = {
      geo,
      batches,
      architecture,
      ground,
      anisotropy,
      physical,
      terrainGrids,
      slice: timeSlicer(),
    };
    bindBuildings(buildingCtx);
    bindFacades({ batches, geo });
    const sites = await addBuildings(buildingCtx, geo.buildings);

    await phaseStep("patrimoine");
    const [, landmarks] = await archChunksPromise;
    const slice = timeSlicer();
    for (const step of [
      () => addTransport({ geo, batches }),
      () => landmarks.addRoadsideWalls(buildingCtx),
      () => landmarks.addCarPark(buildingCtx),
      () => landmarks.addMainRoadEdges(buildingCtx),
      () => landmarks.addFixtures(sites, buildingCtx),
      () => landmarks.addSurveyHouse(buildingCtx),
      () => landmarks.addVillardComplex(buildingCtx),
      () => landmarks.addJosephBarn(buildingCtx),
      () => landmarks.addFarmAboveVillard(buildingCtx),
    ]) {
      await slice();
      step();
    }

    await phaseStep("assemblage");
    await signsPromise;
    commitSigns();
    const { windows, fixtures } = takeWindows();
    const { openings, alone } = setWindowsBack(batches, windows, fixtures);
    if (batches.leafCards) coverWithLeaves(batches.hedge, batches.leafCards);
    const builtEntries = [];
    for (const [k, batch] of Object.entries(batches)) {
      await slice();
      if (groundCoverBatches.has(k)) batch.parent = groundCover;
      const geometry = batch.buildIndexedGeometry();
      if (geometry) builtEntries.push({ key: k, batch, geometry });
    }
    await slice();
    const planted = takePlants(builtEntries.find(({ key }) => key === "plantSky")?.geometry);
    // From here to the panes, everything comes from the stored file when it was made from these buildings and this ground.
    const started = performance.now(), upToDate = applyShade(await storedShade, builtEntries, ground);
    await slice();
    if (!upToDate) {
      const record = shadeMode === "live" ? (await import("./bake/recordWalls.js")).recordWalls(builtEntries, ground) : null;
      const grounded = groundWalls(builtEntries, ground);
      await slice();
      const buried = trimUnderGround(builtEntries, ground);
      await slice();
      const trimmed = trimAtRoofs(builtEntries);
      await slice();
      const replaced = removeCoveredFaces(builtEntries);
      await slice();
      const cut = await inSlices(replacedWallSteps(builtEntries), slice);
      if (debug) {
        console.info(`[walls] ${Math.round(grounded.length)} m carried down to the ground, ${Math.round(buried.area)} m2 taken away under it, ${trimmed.count} faces cut level with the roofs, ${trimmed.stacks} stacks set down, ${Math.round(replaced.area)} m2 of covered faces removed, ` +
          `${Math.round(cut.area)} m2 cut out behind panels, ${openings.length} of ${windows.length} windows set in masonry, ${alone} without a wall`);
      }
      await slice();
      const traced = shadeMode === "live" && Boolean(quality.groundLayers);
      if (traced) {
        const [{ recordShade }, bake] = await Promise.all([import("./bake/recordShade.js"), import("./bake/recordGround.js")]);
        const solid = await recordShade(builtEntries, ground);
        // Once every tree stands (Stage 2).
        recordGround = (width, height) => bake.recordGround({ solid, megas: treeSystem.treeMegas, ground, region: VILLAGE_REGION, width, height });
      } else if (shadeMode !== "none") await bakeArchitectureAOAsync(builtEntries, ground, slice, { walls: true, record: Boolean(record) });
      await slice();
      await inSlices(openingSteps(builtEntries, openings), slice);
      wallShade = record?.pack(traced) ?? null;
    }
    if (debug) console.info(`[wall shade] ${upToDate ? "stored" : "computed (scripts/bake_wall_shade.py stores it)"}, ${Math.round(performance.now() - started)} ms`);
    const mirrored = quality.groundLayers ? assignPaneViews(builtEntries, await paneViews) : 0;
    if (debug) console.info(`[pane views] ${mirrored} faces`);
    if (viewsLive) {
      const { recordViews: take } = await import("./bake/recordViews.js"), panes = builtEntries.filter(({ key }) => MIRRORS.includes(key));
      recordViews = () => take({ entries: panes, renderer, scene, sky, lighting, trees: { updateTreeLevels: updatePlantLevels, uniforms: treeSystem.uniforms }, grass: window.alpine.grass });
    }
    const flowers = createFlowers({ models: flowerModels, plants: planted.plants, skies: planted.skies() });
    foliage.add(flowers.group);
    const updatePlantLevels = (view) => {
      treeSystem.updateTreeLevels(view);
      flowers.update(view);
    };
    for (const { key, batch, geometry } of builtEntries) {
      if (key === "plantSky") continue;
      await slice();
      const shadow = !["water", "basin", "asphaltGround", "gravelGround", "sandGround", "asphalt", "dirt", "balustradeGlass", "leafCards"].includes(key);
      batch.commitGeometry(geometry, shadow, true);
    }
    for (const group of [architecture, groundCover]) {
      await slice();
      splitIntoTiles(group);
    }
    for (const group of [architecture, groundCover]) {
      for (const mesh of group.children) {
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
      }
    }

    await phaseStep("arbres");
    await treeSystem.addTrees();
    treeSystem.ensureShadowCasters(WIDE_REGION, "coarse", SHADOW_CASTER_LAYERS.coarse);
    lighting.addShadowCasterRoot(treeSystem.shadowCasters);
    lighting.addShadowCasterRoot(flowers.casters);
    const { coarse, detailed } = SHADOW_CASTER_LAYERS;
    lighting.setDetailHook(
      (region, pass) =>
        pass === "near"
          ? treeSystem.ensureShadowCasters(region, "detailed", detailed)
          : treeSystem.ensureShadowCasters(region, "coarse", coarse),
      { bake: coarse, mid: coarse }
    );
    freezeMatrices(foliage);
    const restoreStageBindings = () => {
      bindPrimitives({ batches, architecture, ground, anisotropy, physical });
      bindBuildings(buildingCtx);
      bindFacades({ batches, geo });
    };
    // 3D grass blades near the ground (profiles with `grassBlades`); not shadow casters.
    const grass = createGrass({
      renderer,
      quality,
      grassGround,
      landscape,
      terrainMaterial: terrainMat,
      blockers: [architecture, groundCover],
      parent: stageGroup,
    });
    contextBuildings = createContextBuildingSystem({
      quality,
      architecture,
      onBuilt: () => {
        restoreStageBindings();
        stageGroup.updateMatrixWorld(true);
        lighting.invalidateShadows();
        grass.invalidate();
        loop?.invalidate();
      },
    });
    for (const obj of [scene, stageGroup, landscape, architecture, groundCover]) {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
    stageGroup.updateMatrixWorld(true);
    stageGroup.matrixWorldAutoUpdate = false;

    await phaseStep("shaders");
    loop = createLoop({
      stage,
      renderer,
      cameraState,
      post,
      quality,
      geo,
      updateTreeLevels: updatePlantLevels,
      updateContextBuildings: contextBuildings.updateContextBuildings,
      updateBearing,
      framedFov,
      cameraPose,
      viewpoints,
      governor,
      beforeRender: (moving) => {
        grass.update(camera);
        lighting.updateShadows(camera, cameraState.viewTarget, { moving });
      },
      // The wind in the grass: frames keep coming while the blades are drawn.
      keepAnimating: () => grass.active,
    });
    let controls = null;
    const flights = createFlightController({
      state: cameraState,
      geo,
      stage,
      viewsDock: byId("views"),
      lighting,
      sunDirection,
      placeSun,
      viewLightingParams,
      showViewText,
      showViewDetails: (view, target) => showViewDetails(view, target, lighting, sunDirection),
      updateBearing,
      onPoseApplied: contextBuildings.updateContextBuildings,
      invalidate: loop.invalidate,
      onFinishExploration: () => controls?.finishExploration(),
    });
    controls = createControls({
      state: cameraState,
      loop,
      renderer,
      stage,
      views: byId("views"),
      creditsDialog: byId("credits"),
      updateBearing,
      showViewDetails: (view, target) => showViewDetails(view, target, lighting, sunDirection),
      stopCameraFlight: flights.stopCameraFlight,
      setView: flights.setView,
    });
    loop.setAdvanceExploration(controls.advanceExploration);
    loop.setStopCameraFlight(flights.stopCameraFlight);

    controls.interaction();
    const drawGeographicLabels = setupGeographicLabels({
      geo,
      camera,
      stage,
      stageLayout: loop.stageLayout,
    });
    loop.setDrawGeographicLabels(drawGeographicLabels);
    loop.resize();
    flights.setView(new URLSearchParams(location.search).get("view") || "panorama");
    const shaderWarmup = await shaderWarmupPromise;
    await Promise.all([postWarmupPromise, shaderWarmup.ready]);
    renderer.setRenderTarget(post.imageMsaa ?? post.image);
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
    renderer.setRenderTarget(null);

    await phaseStep("image");
    {
      const warmupDir = new T.Vector3();
      camera.getWorldDirection(warmupDir);
      shaderWarmup.group.position.copy(camera.position).addScaledVector(warmupDir, 2);
      shaderWarmup.group.updateMatrixWorld(true);
      scene.add(shaderWarmup.group);
      try {
        // Pre-warm both motion (SMAA/FXAA + non-MSAA + uA2c=0) and still (MSAA4 + GTAO/CS + uA2c=1)
        // rendering paths & FBOs during #loading so Flight #01 Frame 0 has zero cold GPU stalls.
        // Shadows first: a receiver drawn before its cascade exists samples a placeholder texture
        // through its sampler2DShadow, which WebGL rejects.
        lighting.updateShadows(camera, cameraState.viewTarget);
        await slice();
        post.moving = true;
        post.scale = 1;
        post.render();
        await slice();
        post.moving = false;
        post.scale = 1;
        post.aoImmediate = true;
        post.render();
      } finally {
        scene.remove(shaderWarmup.group);
        shaderWarmup.dispose();
      }
    }
    await slice();
    // A browser or a driver may refuse the longest shader of the scene.
    const groundPlace = { x: 0, z: 100, y: ground(0, 100) };
    const probeGround = groundProbe({ renderer, scene, stageGroup, landscape, material: terrainMat, ...groundPlace });
    const groundLevel = ensureGround({ probe: probeGround, material: terrainMat, simpler: simplerGrounds });
    if (groundLevel) console.warn(`The graphics driver draws nothing with the full ground shader: simpler ground ${groundLevel}.`);
    if (query.get("debug") === "ground") {
      const { showGroundReport } = await import("./world/groundReport.js");
      showGroundReport({ renderer, scene, stageGroup, landscape, material: terrainMat, simplerGrounds, albedo: grassGround.makeAlbedoMaterial, place: groundPlace, level: groundLevel });
    }
    post.moving = false;
    post.scale = 1;
    post.aoImmediate = true;
    post.render();
    loop.setControlsReady(true);
    loop.invalidate();
    chargement.terminer();
    if (softwareRendering) {
      const note = document.getElementById("software-toast");
      if (note) {
        note.hidden = false;
        document.getElementById("software-dismiss")?.addEventListener("click", () => (note.hidden = true), { once: true });
      }
    }
    updateCreditsStatistics(geo);

    const stage2Done = {
      roadside: false,
      context: false,
      forest: false,
    };
    const stage2InFlight = { roadside: null, context: null, forest: null };
    let stage2RunningPromise = null;
    let initialMaskedForestPromise = maskedForestPromise;
    let gridsSyncedInPool = true;
    let treesLoadedInPool = true;
    let near0BuildingsCache = null;
    let near0Pushed = false;

    const runStage2Subtask = (key, fn) => {
      if (stage2Done[key]) return Promise.resolve();
      if (stage2InFlight[key]) return stage2InFlight[key];
      const p = Promise.resolve()
        .then(fn)
        .then(() => {
          stage2Done[key] = true;
        })
        .finally(() => {
          if (stage2InFlight[key] === p) stage2InFlight[key] = null;
        });
      stage2InFlight[key] = p;
      return p;
    };

    const stage2Toast = createStage2Toast({
      onRetry: () => {
        activeStage2Promise = runStage2({ retry: true });
      },
    });

    function runStage2({ retry = false } = {}) {
      if (stage2RunningPromise) return stage2RunningPromise;
      const p = (async () => {
        try {
          if (window.alpine?.stage2Ready) return;
          const stage2Slice = createStage2Slicer(cameraState, 4);

          if (retry && (!stage2Done.roadside || !stage2Done.forest)) {
            if (!activePool || !activePool.isHealthy()) {
              activePool?.terminate();
              activePool = getWorkerPool();
              gridsSyncedInPool = false;
              treesLoadedInPool = false;
            }
            if (!gridsSyncedInPool) {
              await activePool.syncGrids(terrainGrids, geo.roadsideTerrain);
              gridsSyncedInPool = true;
            }
            if (!stage2Done.forest && !treesLoadedInPool) {
              const [retryTreesBuf, retryCanopyBuf] = await Promise.all([
                fetchArrayBuffer(assetUrl("assets/data/trees.bin.gz")),
                fetchArrayBuffer(assetUrl("assets/data/tree-canopy.bin.gz")),
              ]);
              await activePool.runForest(
                "loadTrees",
                {
                  treesBuf: retryTreesBuf,
                  treesHeader: geo.treesHeader,
                  canopyBuf: retryCanopyBuf,
                  treeCanopyHeader: geo.treeCanopyHeader,
                },
                [retryTreesBuf, retryCanopyBuf]
              );
              await activePool.runForest("buildSurveyed", {
                lowCanopy: geo.lowCanopy,
                cupules: geo.landmarks.cupules,
                ...forestOptions,
              });
              treesLoadedInPool = true;
            }
          }

          // A resting camera averages its frames: without a restart it kept a ghost of the first, coarser terrain.
          const redraw = () => {
            post.restart();
            loop.invalidate();
          };
          const buildContextBuildingsStage2 = async () => {
            if (!near0BuildingsCache) {
              near0BuildingsCache = await parseBuildingsNear0Async(
                buildingsBuf,
                buildingsHeader,
                geo.buildingsHeader?.near0CoordScale ?? 0.01,
                stage2Slice
              );
            }
            if (!near0Pushed) {
              near0Pushed = true;
              geo.buildings.push(...near0BuildingsCache);
            }
            await contextBuildings.build({
              near0Buildings: near0BuildingsCache,
              geo,
              mats,
              ground,
              anisotropy,
              physical,
              terrainGrids,
              slice: stage2Slice,
            });
            restoreStageBindings();
          };

          const buildRoadsideStage2 = async () => {
            await addRoadsideTerrainStage2({
              geo,
              mat: terrainMat,
              landscape,
              pool: activePool,
              slice: stage2Slice,
            });
          };

          const buildForestStage2 = async () => {
            const seedPromise = initialMaskedForestPromise;
            initialMaskedForestPromise = null;
            const overridePromise =
              seedPromise ??
              activePool.runForest("buildMaskedForest", {
                forestFarUrl: absAssetUrl(forestFarPath),
                forestRadius: quality.forestRadius,
                ...forestOptions,
              });
            await treeSystem.addMaskedForestStage2(overridePromise, stage2Slice);
          };

          const results = await Promise.allSettled([
            runStage2Subtask("roadside", buildRoadsideStage2),
            runStage2Subtask("context", buildContextBuildingsStage2),
            runStage2Subtask("forest", buildForestStage2),
          ]);
          const firstFailure = results.find((r) => r.status === "rejected");
          if (firstFailure) throw firstFailure.reason;

          await stage2Slice();
          treeSystem.ensureShadowCasters(WIDE_REGION, "coarse", SHADOW_CASTER_LAYERS.coarse);
          freezeMatrices(foliage);
          stageGroup.updateMatrixWorld(true);
          lighting.invalidateShadows();
          grass.invalidate();
          grass
            .prewarm()
            .then(redraw)
            .catch(() => {});
          updatePlantLevels(camera);
          contextBuildings.updateContextBuildings(camera);
          activePool?.terminate();
          activePool = null;
          window.alpine.stage2Ready = true;
          stage2Toast.hide();
          redraw();
        } catch (err) {
          console.error("Stage 2 streaming failed:", err);
          stage2Toast.show("Détails lointains indisponibles.");
          throw err;
        }
      })().finally(() => {
        if (stage2RunningPromise === p) stage2RunningPromise = null;
      });
      stage2RunningPromise = p;
      // Ensure no unhandledrejection escapes if no caller awaits whenFullReady().
      p.catch(() => {});
      return p;
    }

    const debugHandles = import.meta.env.DEV || new URLSearchParams(location.search).has("debug");
    let activeStage2Promise = null;

    const alpineApi = {
      ready: true,
      stage2Ready: false,
      whenFullReady: () => activeStage2Promise,
      setView: flights.setView,
      view: () => cameraState.activeView?.id ?? null,
      views: () => viewpoints.map((v) => v.id),
      ground,
      render: () => {
        camera.updateMatrixWorld();
        updatePlantLevels(camera);
        contextBuildings.updateContextBuildings(camera);
        grass.update(camera);
        lighting.updateShadows(camera, cameraState.viewTarget);
        post.moving = false;
        post.scale = 1;
        post.aoImmediate = true;
        post.render();
      },
      capture: () => {
        camera.updateMatrixWorld();
        updatePlantLevels(camera);
        contextBuildings.updateContextBuildings(camera);
        grass.update(camera);
        lighting.updateShadows(camera, cameraState.viewTarget);
        post.moving = false;
        post.scale = 1;
        post.settle();
        return renderer.domElement.toDataURL("image/png");
      },
      pose: (position, target, fov = 50, cameraUp = [0, 1, 0]) => {
        flights.stopCameraFlight();
        controls.clearCameraKeys();
        camera.position.set(...position);
        cameraState.viewTarget = vector(...target);
        camera.up.set(...cameraUp);
        camera.fov = fov;
        camera.updateProjectionMatrix();
        camera.lookAt(cameraState.viewTarget);
        camera.updateMatrixWorld();
        updateBearing(camera);
        updatePlantLevels(camera);
        contextBuildings.updateContextBuildings(camera);
        grass.update(camera);
        lighting.updateShadows(camera, cameraState.viewTarget);
        post.moving = false;
        post.scale = 1;
        post.aoImmediate = true;
        post.render();
        drawGeographicLabels();
      },
      diagnostics: () => ({
        buildings: geo.buildings.length,
        trees: geo.treeCount ?? geo.trees.length,
        architecture: (() => {
          let batchCount = 0;
          let triangles = 0;
          for (const root of [architecture, groundCover]) {
            root.traverse((o) => {
              if (!o.isMesh) return;
              batchCount++;
              triangles += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
            });
          }
          return { batches: batchCount, triangles };
        })(),
        draw: renderer.info.render,
        memory: renderer.info.memory,
        quality: quality.name,
        detection: qualityDetection(),
        ...governor.getStatus(),
        pixelRatio: renderer.getPixelRatio(),
        motionScale: +loop.resolution.scale.toFixed(2),
        treeInstances: treeSystem.getTreeInstanceCount(),
        depth: isReversedDepth(renderer) ? "reversed float32" : "logarithmic",
      }),
    };

    if (debugHandles) {
      Object.assign(alpineApi, {
        renderer,
        scene,
        camera: () => camera,
        geo,
        treeMegas: treeSystem.treeMegas,
        lighting,
        grass,
        // Performance tooling (tools/perf/profile_bench.py): motion state, governor, post passes.
        post,
        loop,
        governor,
        cameraState,
        THREE: T,
        wallShade,
        recordGround,
        recordViews,
      });
    }

    window.alpine = alpineApi;

    const applyPoseFromUrl = () => {
      const poseStr =
        new URLSearchParams(location.search).get("pose") ??
        new URLSearchParams(location.hash.replace(/^#/, "")).get("pose");
      if (!poseStr) return;
      const parts = poseStr.split(",").map(Number);
      if (parts.length >= 6 && parts.every(Number.isFinite)) {
        window.alpine.pose(
          parts.slice(0, 3),
          parts.slice(3, 6),
          parts.length >= 7 && Number.isFinite(parts[6]) ? parts[6] : 50
        );
      }
    };
    window.addEventListener("hashchange", applyPoseFromUrl);
    applyPoseFromUrl();

    // Stage 2: stream roadside meshes + holed village/home swap, 8,453 near=0 context buildings,
    // and masked distant forest asynchronously without blocking Stage 1 interaction.
    activeStage2Promise = runStage2();

    // ?bench: in-app benchmark of the desktop profiles (core/bench.js), loaded only on demand.
    if (new URLSearchParams(location.search).has("bench")) {
      activeStage2Promise
        .then(() => import("./core/bench.js"))
        .then(({ runBench }) =>
          runBench({
            renderer,
            post,
            quality,
            governor,
            cameraState,
            setView: flights.setView,
            pose: alpineApi.pose,
            walk: controls.walkForward,
            ground,
            detection: qualityDetection(),
          })
        )
        .catch((error) => console.error("bench failed:", error));
    }
  } catch (error) {
    console.error(error);
    chargement.erreur(
      (error?.lisible ? error.message : "Une erreur inattendue a interrompu la construction de la scène.") +
        " Rechargez la page pour réessayer.",
      error?.lisible ? "" : String(error?.message ?? error)
    );
  }
}

// ?bench: the first page (no benchStep) only sets the run up and the last one only shows the
// results, both without loading the scene; each step in between loads it with its own ?quality=.
if (new URLSearchParams(location.search).has("bench")) {
  import("./core/bench.js")
    .then(({ benchPage }) => {
      if (!benchPage()) init();
    })
    .catch((error) => {
      console.error("bench failed:", error);
      init();
    });
} else {
  init();
}
