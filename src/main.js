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
  sunDirection,
  terrainGrids,
  decodeGrid,
  ground,
  setGridContext,
  loadScenePayloads,
} from "./world/grids.js";
import { addDerivedTerrainPatches, applyTerrainEdits } from "./world/edits.js";
import { addTerrain } from "./world/terrain.js";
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
import { chargement } from "./ui/loading.js";
import { showViewDetails } from "./ui/chrome.js";
import { updateCreditsStatistics } from "./ui/credits.js";

async function init() {
  try {
    await chargement.phase("decompression");
    const support = probeWebGL();
    if (!support) {
      throw Object.assign(
        new Error("Ce navigateur doit prendre en charge WebGL 2 pour afficher la scène 3D."),
        { lisible: true }
      );
    }
    const { geo, roofData, orthophotos: textureURLs, roadDetail } = await loadScenePayloads();
    setGridContext(geo);
    geo.reconstructedRoofs = roofData.roofs ?? {};
    const workshop = geo.buildings.find((building) => building[8] === carpentryWorkshopId);
    if (workshop) geo.reconstructedRoofs[carpentryWorkshopId] = carpentryWorkshopRoof(workshop[0][0]);
    for (const [id, triangles] of Object.entries(roofData.patches ?? {})) {
      const scan = geo.roofScans[id];
      scan.fill = (scan.fill ?? []).concat(triangles);
    }

    await chargement.phase("grilles");
    await Promise.all(Object.entries(geo.terrain).map(([k, g]) => decodeGrid(k, g)));
    applyTerrainEdits();
    addDerivedTerrainPatches(geo);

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
      // Use the reversed projection from the first frame on, for the tree and label culling too.
      camera._reversedDepth = true;
      camera.updateProjectionMatrix();
    }
    const cameraState = createCameraState(camera);
    const sky = makeSky({ scene, renderer, sunDirection, terrainGrids });
    lighting = makeLighting({ scene, renderer, sunDirection });

    await chargement.phase("textures");
    const { forestFarTexture, groundDetail, roadDetailUniforms } = await addTerrain({
      geo,
      textureURLs,
      roadDetail,
      anisotropy,
      landscape,
    });

    await chargement.phase("batiments");
    const mats = materials({ anisotropy, groundDetail, roadDetailUniforms });
    const batches = createArchitectureState(mats, architecture);
    addHouseMaterials({ mats, batches, architecture, Batch });
    bindPrimitives({ batches, architecture, ground, anisotropy, physical });
    const buildingCtx = { geo, batches, architecture, ground, anisotropy, physical, terrainGrids, slice: timeSlicer() };
    bindBuildings(buildingCtx);
    bindFacades({ batches, geo });
    const sites = await addBuildings(buildingCtx);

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
    // The terrain and the baked batches never move: their (identity) matrices are set once.
    for (const group of [landscape, architecture, groundCover]) {
      for (const mesh of group.children) {
        mesh.updateMatrix();
        mesh.matrixAutoUpdate = false;
      }
    }

    await chargement.phase("arbres");
    const treeSystem = createTreeSystem({ quality, anisotropy, foliage, geo, forestFarTexture });
    await treeSystem.addTrees();
    freezeMatrices(foliage);
    for (const obj of [scene, stageGroup, landscape, architecture, groundCover]) {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
    // Even with every matrix frozen, scene.updateMatrixWorld() still walked the 8,000 objects of the
    // stage on every frame (about 2 ms on a phone). Compute their world matrices once and leave the
    // stage out of that walk; tree groups built later on demand compute theirs when they are added.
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

    // controlsReady stays false until the first frame: a frame requested by resize() or setView()
    // would otherwise render during the asynchronous compilation and compile every program
    // synchronously.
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
    // With KHR_parallel_shader_compile, compileAsync lets the driver link the programs in the
    // background instead of blocking the main thread on each one.
    // The scene is drawn into post.image: compile the programs for that target.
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

    window.alpine = {
      ready: true,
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
      // The drawing buffer is not preserved: render and read it in the same task.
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
        trees: geo.trees.length,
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
