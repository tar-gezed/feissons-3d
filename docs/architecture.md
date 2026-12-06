# Architecture Overview

Feissons-3D is a modular ES module + Vite web application built on **Three.js `0.179.1`**. It replaces the legacy single-file prototype (`Feissons-sur-Salins.html`) with cleanly separated data loaders, Web Workers, GLSL shaders, procedural Alpine architecture generators, instanced foliage, and a custom post-processing pipeline.

## Directory Layout

| Directory / File | Responsibility |
|---|---|
| `index.html`, `vite.config.js`, `package.json` | Vite entrypoint, `VITE_BASE` static base path configuration, asset copying plugin, and `.gz`/`.br` precompression via `vite-plugin-compression2` |
| `src/main.js` | Application bootstrap: quality resolution, two-stage asset payload streaming, worker orchestration, scene assembly, `#loading` updates, and `window.alpine` API |
| `src/core/` | Quality profile definitions (`quality.js`), WebGL2 reversed-Z renderer setup (`renderer.js`), render loop & `ResizeObserver` aspect management (`loop.js`), post-processing passes (`postprocessing.js`), camera presets & flights (`camera.js`, `flights.js`), input controls (`controls.js`), and utilities (`utils.js`) |
| `src/world/` | Terrain chunk meshing (`terrain.js`), `grad` grid decoding & height queries (`terrainMath.js`), binary payload parsers (`grids.js`), local terrain edits (`edits.js`), roads/rivers (`transport.js`), sky/lighting/IBL (`sky.js`, `lighting.js`, `environment.js`), and `#geographic-labels` anchors (`labels.js`) |
| `src/buildings/` | Static batching & analytic vertex AO (`batch.js`), architectural primitives (`primitives.js`), building builder (`builder.js`), reconstructed roof/step repair (`roofs.js`), heritage/landmark modules (`landmarks/`), and bespoke building facades (`facades/`) |
| `src/foliage/` | Instanced tree rendering (`trees.js`), cutout/detailed geometry & spherical crown normals (`treeGeometry.js`), and `InstancedMesh` LOD batching |
| `src/materials/` | Procedural/baked PBR material setup (`materials.js`), tangent-space normal/roughness/albedo WebP bindings, and Fresnel `glass` |
| `src/shaders/` | Custom GLSL vertex/fragment shaders and shader chunks (`terrainDecl.glsl`, `terrainFrag.glsl`, `terrainFar.glsl`, `skyHorizon.glsl`, `sky.vert.glsl`, `sky.frag.glsl`, `haze.glsl`, `asphalt.glsl`, `treeFade.glsl`, `gtao.frag.glsl`, `aoBlur.frag.glsl`, `post*.glsl`) |
| `src/workers/` | Web Worker pool (`workerPool.js`), `terrainWorker.js`, and `forestWorker.js` for non-blocking binary parsing |
| `src/ui/` | Loading progress UI (`loading.js`: `#loading` ridge SVG, altimeter, steps/quips), `#chrome` HUD (`chrome.js`), and `#credits` dialog (`credits.js`) |
| `assets/` | Pre-baked binary terrain chunks (`assets/terrain/`), `buildings.bin` / `roofs.bin` / `trees.bin` / `tree-canopy.bin` / `metadata.json` (`assets/data/`), and `.webp` surface textures (`assets/textures/`) |
| `scripts/` | Offline Python asset baking, roof reconstruction, and Brotli size audit tools (`build_assets.py`) |
| `tools/` | Performance benchmarking (`tools/perf/`) and visual/surface review scripts (`tools/review/`) |

## Scene Graph Contract

The root `stageGroup` (`scene.children[0]`, with `matrixWorldAutoUpdate = false`) maintains four stable child groups inspected by benchmarks and diagnostics:

1. `stageGroup.children[0]` — **landscape:** multi-LOD `terrain` chunks, alpine backdrop shells (`alpine_core`, `alpine_mid`, `alpine_far`), and `road` surfaces (`renderOrder = 1`)
2. `stageGroup.children[1]` — **architecture:** merged static `building`, `facade`, wall, and `roof` batches (`buildings/batch.js`, `renderOrder = 0`)
3. `stageGroup.children[2]` — **foliage:** instanced Alpine `tree` and shrub meshes (`foliage/trees.js`, `renderOrder = 0`)
4. `stageGroup.children[3]` — **groundCover:** boulders, grass tufts, roadside props, and fine ground clutter (`renderOrder = 2`)

Sky (`renderOrder = 3` under reversed depth, `-1` otherwise) and dynamic objects are attached directly under `scene` after `stageGroup`.

## Runtime Bootstrap and World Modules

1. **Quality Resolution ([`src/core/quality.js`](../src/core/quality.js)):** Parses `?quality=` (`pc-high`, `pc-office`, `phone-high`, `phone-mid`, `phone-low`, plus `desktop` -> `pc-high` and `mobile` -> `phone-low` aliases) or runs WebGL GPU/device auto-detection via `resolveAutoQuality()` to configure pixel ratio caps, `lod` distances, shadow/AO parameters, and `post` passes.
2. **Parallel Worker Streaming (`src/workers/`):** `loadScenePayloads()` fetches Stage 1 core village data first (`ready`) and streams Stage 2 surrounding terrain/forest (`stage2Ready`) through `terrainWorker.js` and `forestWorker.js` using `Transferable` `ArrayBuffer`s.
3. **Architecture & Roof Repair (`src/buildings/`):** Parses `buildings.bin` (176 `near=1` detailed + 8,453 `near=0` context buildings) and `roofs.bin`, runs `repairReconstructedRoofs()` in `src/buildings/roofs.js`, builds bespoke landmarks (`landmarks/`) and `facade` panels (`facades/`), bakes analytic vertex ambient occlusion (`bakeArchitectureAO`), and packs static tile batches (`splitIntoTiles`).
4. **Custom Shaders & Post-Processing (`src/shaders/`, `src/core/postprocessing.js`):** Injects custom GLSL `shader` chunks for distance fog/haze (`skyHorizon.glsl`, `haze.glsl`), triplanar/asphalt road blending (`asphalt.glsl`), tree distance fade (`treeFade.glsl`), still-frame GTAO/Contact Shadows (`gtao.frag.glsl`, `aoBlur.frag.glsl`), adaptive AA (motion `fxaa`/`smaa`; still `msaa4` with `alphaToCoverage` on foliage), and bloom + `AgXToneMapping` (`AgX`) (`postFinal.frag.glsl`) with reversed-Z `float32` depth buffer support.
5. **Render Loop & Diagnostics (`src/core/loop.js`, `src/main.js`):** Clamps resize dimensions (`Math.max(1, ...)`), runs `MOTION_HOLD = 180 ms` still-frame refinement, updates bearing/labels, renders via `post`, and serves the `window.alpine` API (`setView`, `pose`, `capture`, `render`, `ground`, `diagnostics`).

For authoring and workflow commands, see [Maintenance & Tooling](maintenance.md) and [User Guide](user-guide.md).
