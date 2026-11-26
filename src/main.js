import * as T from "three";
import { byId, vector, timeSlicer } from "./core/utils.js";
import { quality, createAnisotropy } from "./core/quality.js";
import {
  stage,
  scene,
  stageGroup,
  landscape,
  architecture,
  foliage,
  groundCover,
  probeWebGL,
  createSceneRenderer,
  watchContextLoss,
} from "./core/renderer.js";
import { viewpoints, createCameraState, cameraPose, framedFov } from "./core/camera.js";
import { createFlightController } from "./core/flights.js";
import { createControls } from "./core/controls.js";
import { createLoop } from "./core/loop.js";
import { makePostProcessing } from "./core/postprocessing.js";
import {
  absAssetUrl,
  sunDirection,
  terrainGrids,
  ground,
  setGridContext,
  loadScenePayloads,
  parseBuildingsNear0,
} from "./world/grids.js";
import { addDerivedTerrainPatches, applyTerrainEdits } from "./world/edits.js";
import { addTerrain, addRoadsideTerrainStage2 } from "./world/terrain.js";
import { makeSky } from "./world/sky.js";
import { makeLighting, placeSun } from "./world/lighting.js";
import { addTransport } from "./world/transport.js";
import { updateBearing, setupGeographicLabels } from "./world/labels.js";
import { physical, materials, addHouseMaterials } from "./materials/materials.js";
import {
  Batch,
  groundCoverBatches,
  splitIntoTiles,
  createArchitectureState,
} from "./buildings/batch.js";
import { bindPrimitives } from "./buildings/primitives.js";
import { bindBuildings } from "./buildings/context.js";
import { addBuildings } from "./buildings/builder.js";
import { carpentryWorkshopId, carpentryWorkshopRoof } from "./buildings/roofs.js";
import {
  addRoadsideWalls,
  addMainRoadEdges,
  addFixtures,
  addSurveyHouse,
  addVillardComplex,
  addJosephBarn,
  addFarmAboveVillard,
} from "./buildings/landmarks/index.js";
import { bindFacades } from "./buildings/facades/index.js";
import { freezeMatrices, createTreeSystem } from "./foliage/trees.js";
import { getWorkerPool } from "./workers/workerPool.js";
import { chargement } from "./ui/loading.js";
import { showViewDetails } from "./ui/chrome.js";
import { updateCreditsStatistics } from "./ui/credits.js";

async function decodeAllGridsInWorkers(pool, terrainMeta) {
  const standaloneBuckets = Array.from({ length: pool.terrainWorkers.length }, () => []);
  const packedEntries = [];
  let cursor = 0;
  for (const [key, entry] of Object.entries(terrainMeta)) {
    if (entry.file === "terrain.roadside.bin") {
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
    tasks.push(
      pool.runTerrain(
        "decodePacked",
        { url: absAssetUrl("assets/terrain/terrain.roadside.bin"), entries: packedEntries },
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
    const pool = getWorkerPool();

    await chargement.phase("decompression");
    const support = probeWebGL();
    if (!support) {
      throw Object.assign(
        new Error("Ce navigateur doit prendre en charge WebGL 2 pour afficher la scène 3D."),
        { lisible: true }
      );
    }
    const {
      geo,
      roofData,
      orthophotos: textureURLs,
      roadDetail,
      buildingsBuf,
      buildingsHeader,
      treesBuf,
      canopyBuf,
    } = await loadScenePayloads();

    setGridContext(geo);
    geo.reconstructedRoofs = roofData.roofs ?? {};
    const workshop = geo.buildings.find((building) => building[8] === carpentryWorkshopId);
    if (workshop) geo.reconstructedRoofs[carpentryWorkshopId] = carpentryWorkshopRoof(workshop[0][0]);
    for (const [id, triangles] of Object.entries(roofData.patches ?? {})) {
      const scan = geo.roofScans[id];
      scan.fill = (scan.fill ?? []).concat(triangles);
    }

    // Transfer trees.bin & tree-canopy.bin zero-copy to forestWorker while grids decode.
    const treesLoadPromise = pool.runForest(
      "loadTrees",
      {
        treesBuf,
        treesHeader: geo.treesHeader,
        canopyBuf,
        treeCanopyHeader: geo.treeCanopyHeader,
      },
      [treesBuf, canopyBuf]
    );

    await chargement.phase("grilles");
    await decodeAllGridsInWorkers(pool, geo.terrain);
    applyTerrainEdits();
    addDerivedTerrainPatches(geo);
    await Promise.all([pool.syncGrids(terrainGrids, geo.roadsideTerrain), treesLoadPromise]);

    await chargement.phase("moteur");
    const renderer = createSceneRenderer(support);
    const anisotropy = createAnisotropy(renderer);
    let lighting = null;
    let loop = null;
    watchContextLoss(
      renderer,
      () => lighting,
      () => loop?.invalidate()
    );
    const camera = new T.PerspectiveCamera(47, 1, 0.1, 120000);
    if (renderer.state.buffers.depth.getReversed()) {
      camera._reversedDepth = true;
      camera.updateProjectionMatrix();
    }
    const cameraState = createCameraState(camera);
    const sky = makeSky({ scene, renderer, sunDirection, terrainGrids });
    lighting = makeLighting({ scene, renderer, sunDirection });

    await chargement.phase("textures");
    const { material: terrainMat, groundDetail, roadDetailUniforms } = await addTerrain({
      geo,
      textureURLs,
      roadDetail,
      anisotropy,
      landscape,
      pool,
    });

    await chargement.phase("batiments");
    const mats = await materials({ anisotropy, groundDetail, roadDetailUniforms });
    const batches = createArchitectureState(mats, architecture);
    addHouseMaterials({ mats, batches, architecture, Batch });
    bindPrimitives({ batches, architecture, ground, anisotropy, physical });
    const buildingCtx = { geo, batches, architecture, ground, anisotropy, physical, terrainGrids, slice: timeSlicer() };
    bindBuildings(buildingCtx);
    bindFacades({ batches, geo });
    const sites = await addBuildings(buildingCtx, geo.buildings);

    await chargement.phase("patrimoine");
    const slice = timeSlicer();
    for (const step of [
      () => addTransport({ geo, batches }),
      () => addRoadsideWalls(buildingCtx),
      () => addMainRoadEdges(buildingCtx),
      () => addFixtures(sites, buildingCtx),
      () => addSurveyHouse(buildingCtx),
      () => addVillardComplex(buildingCtx),
      () => addJosephBarn(buildingCtx),
      () => addFarmAboveVillard(buildingCtx),
    ]) {
      await slice();
      step();
    }

    await chargement.phase("assemblage");
    for (const [k, batch] of Object.entries(batches)) {
      await slice();
      if (groundCoverBatches.has(k)) batch.parent = groundCover;
      batch.bake(!["water", "asphaltGround", "gravelGround", "asphalt", "dirt", "balustradeGlass"].includes(k));
    }
    for (const group of [landscape, architecture, groundCover]) splitIntoTiles(group);
    for (const group of [landscape, architecture, groundCover]) {
      for (const mesh of group.children) {
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
      }
    }

    await chargement.phase("arbres");
    const treeSystem = createTreeSystem({ quality, anisotropy, foliage, geo, textureURLs, pool });
    await treeSystem.addTrees();
    freezeMatrices(foliage);
    for (const obj of [scene, stageGroup, landscape, architecture, groundCover]) {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
    stageGroup.updateMatrixWorld(true);
    stageGroup.matrixWorldAutoUpdate = false;

    await chargement.phase("shaders");
    const post = makePostProcessing({ renderer, scene, camera, sky });
    loop = createLoop({
      stage,
      renderer,
      cameraState,
      post,
      quality,
      geo,
      updateTreeLevels: treeSystem.updateTreeLevels,
      updateBearing,
      framedFov,
      cameraPose,
      viewpoints,
    });
    let controls = null;
    const flights = createFlightController({
      state: cameraState,
      geo,
      stage,
      viewsDock: byId("views"),
      showViewDetails: (view, target) => showViewDetails(view, target, lighting, sunDirection),
      updateBearing,
      invalidate: loop.invalidate,
      onFinishExploration: () => controls?.finishExploration(),
    });
    controls = createControls({
      state: cameraState,
      loop,
      renderer,
      stage,
      lighting,
      views: byId("views"),
      creditsDialog: byId("credits"),
      updateBearing,
      showViewDetails: (view, target) => showViewDetails(view, target, lighting, sunDirection),
      stopCameraFlight: flights.stopCameraFlight,
      setView: flights.setView,
      placeSun,
      sunDirection,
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
    renderer.setRenderTarget(post.image);
    if (renderer.compileAsync) await renderer.compileAsync(scene, camera);
    else renderer.compile(scene, camera);
    renderer.setRenderTarget(null);

    await chargement.phase("image");
    post.render();
    loop.setControlsReady(true);
    loop.invalidate();
    chargement.terminer();
    updateCreditsStatistics(geo);

    let stage2Resolve = null;
    let stage2Reject = null;
    const stage2Promise = new Promise((resolve, reject) => {
      stage2Resolve = resolve;
      stage2Reject = reject;
    });

    window.alpine = {
      ready: true,
      stage2Ready: false,
      whenFullReady: () => stage2Promise,
      setView: flights.setView,
      renderer,
      scene,
      camera: () => camera,
      ground,
      geo,
      render: () => {
        camera.updateMatrixWorld();
        treeSystem.updateTreeLevels(camera);
        post.scale = 1;
        post.render();
      },
      capture: () => {
        camera.updateMatrixWorld();
        treeSystem.updateTreeLevels(camera);
        post.scale = 1;
        post.render();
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
        treeSystem.updateTreeLevels(camera);
        post.scale = 1;
        post.render();
        drawGeographicLabels();
      },
      diagnostics: () => ({
        buildings: geo.buildings.length,
        trees: geo.treeCount ?? geo.trees.length,
        architecture: {
          batches: architecture.children.length + groundCover.children.length,
          triangles: [...architecture.children, ...groundCover.children].reduce(
            (total, mesh) => total + (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3,
            0
          ),
        },
        draw: renderer.info.render,
        memory: renderer.info.memory,
        quality: quality.name,
        pixelRatio: renderer.getPixelRatio(),
        motionScale: +loop.resolution.scale.toFixed(2),
        treeInstances: treeSystem.getTreeInstanceCount(),
        depth: renderer.state.buffers.depth.getReversed() ? "reversed float32" : "logarithmic",
      }),
    };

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
    (async () => {
      try {
        const buildContextBuildingsStage2 = async () => {
          const near0Buildings = parseBuildingsNear0(
            buildingsBuf,
            buildingsHeader,
            geo.buildingsHeader?.near0CoordScale ?? 0.01
          );
          geo.buildings.push(...near0Buildings);
          const stage2ArchGroup = new T.Group();
          const stage2Batches = {
            plaster: new Batch(mats.plaster, stage2ArchGroup),
            zinc: new Batch(mats.zinc, stage2ArchGroup),
            slate: new Batch(mats.slate, stage2ArchGroup),
          };
          bindPrimitives({ batches: stage2Batches, architecture: stage2ArchGroup, ground, anisotropy, physical });
          const stage2Ctx = {
            geo,
            batches: stage2Batches,
            architecture: stage2ArchGroup,
            ground,
            anisotropy,
            physical,
            terrainGrids,
            slice: timeSlicer(16),
          };
          await addBuildings(stage2Ctx, near0Buildings);
          const s2Slice = timeSlicer(16);
          for (const batch of Object.values(stage2Batches)) {
            await s2Slice();
            batch.bake(true);
          }
          splitIntoTiles(stage2ArchGroup);
          for (const mesh of [...stage2ArchGroup.children]) {
            mesh.updateMatrix();
            mesh.matrixAutoUpdate = false;
            architecture.add(mesh);
          }
        };

        await Promise.all([
          addRoadsideTerrainStage2({ geo, mat: terrainMat, landscape, pool }),
          buildContextBuildingsStage2(),
          treeSystem.addMaskedForestStage2(),
        ]);

        freezeMatrices(foliage);
        stageGroup.updateMatrixWorld(true);
        lighting.sun.shadow.needsUpdate = true;
        treeSystem.updateTreeLevels(camera);
        await pool.clearTerrainWorkerGrids();
        window.alpine.stage2Ready = true;
        loop.invalidate();
        stage2Resolve();
      } catch (err) {
        console.error("Stage 2 streaming failed:", err);
        stage2Reject(err);
      }
    })();
  } catch (error) {
    console.error(error);
    chargement.erreur(
      (error?.lisible ? error.message : "Une erreur inattendue a interrompu la construction de la scène.") +
        " Rechargez la page pour réessayer.",
      error?.lisible ? "" : String(error?.message ?? error)
    );
  }
}

init();
