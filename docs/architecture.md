# Architecture Overview

Feissons-3D is a modular ES module + Vite web application built on **Three.js `0.179.1`**. It replaces the legacy single-file prototype (`Feissons-sur-Salins.html`) with cleanly separated data loaders, Web Workers, GLSL shaders, procedural Alpine architecture generators, instanced foliage, and a custom post-processing pipeline.

## Directory Layout

| Directory / File | Responsibility |
|---|---|
| `index.html`, `vite.config.js`, `package.json` | Vite entrypoint, `VITE_BASE` static base path configuration, `__METADATA_HASH__` define, asset copying plugin, and optional `VITE_PRECOMPRESS=1` sidecar compression |
| `src/main.js` | Application bootstrap: quality resolution, two-stage asset payload streaming, worker orchestration, scene assembly, `#loading` updates, and `window.alpine` API |
| `src/core/` | Quality profile definitions (`quality.js`), WebGL2 reversed-Z renderer setup (`renderer.js`), render loop & `ResizeObserver` management (`loop.js`), post-processing & `aoFade` settle (`postprocessing.js`), camera presets & C2 B-spline drone flights (`camera.js`, `flights.js`), input controls (`controls.js`), and utilities (`utils.js`: `smooth`, `smoother`, `softPlus`) |
| `src/world/` | Terrain chunk meshing (`terrain.js`), `grad` grid decoding & height queries (`terrainMath.js`), binary `.bin.gz` / `DecompressionStream('gzip')` fetch & parsers (`fetchBinary.js`, `grids.js`), local terrain edits (`edits.js`), roads/rivers (`transport.js`), sky/lighting/IBL (`sky.js`, `lighting.js`, `environment.js`), ground sun-visibility bake (`sunBake.js`), and `#geographic-labels` anchors (`labels.js`) |
| `src/buildings/` | Static batching & analytic vertex AO (`batch.js`), shared builder context (`context.js`), architectural primitives (`primitives.js`), building builder (`builder.js`), reconstructed roof/step repair (`roofs.js`), heritage/landmark modules (`landmarks/`), and bespoke building facades (`facades/`) |
| `src/foliage/` | Instanced tree rendering (`trees.js`), cutout/detailed geometry & spherical crown normals (`treeGeometry.js`), and `InstancedMesh` LOD batching |
| `src/materials/` | Procedural/baked PBR material setup (`materials.js`), tangent-space normal/roughness/albedo WebP bindings, and Fresnel `glass` |
| `src/shaders/` | Custom GLSL vertex/fragment shaders and shader chunks (`terrainDecl.glsl`, `terrainFrag.glsl`, `terrainFar.glsl`, `skyHorizon.glsl`, `sky.vert.glsl`, `sky.frag.glsl`, `haze.glsl`, `asphalt.glsl`, `treeFade.glsl`, `gtao.frag.glsl`, `aoBlur.frag.glsl`, `post*.glsl`) |
| `src/workers/` | Web Worker pool (`workerPool.js`), `terrainWorker.js`, and `forestWorker.js` for non-blocking binary parsing |
| `src/ui/` | Loading progress UI (`loading.js`: `#loading` ridge SVG, altimeter, steps/quips), `#chrome` HUD (`chrome.js`), and `#credits` dialog (`credits.js`) |
| `assets/` | Single source of truth data: `.bin.gz` terrain chunks (`assets/terrain/`), `buildings.bin.gz` / `roofs.bin.gz` / `trees.bin.gz` / `tree-canopy.bin.gz` / `metadata.json` (`assets/data/`), and `.webp` surface textures (`assets/textures/`) |
| `scripts/` | Offline Python asset baking, `.bin.gz` packing, SHA-256 `assetHashes` generation, roof reconstruction, and size/wire audit tools (`build_assets.py`) |
| `tools/` | Performance benchmarking (`tools/perf/`) and visual/surface review scripts (`tools/review/`) |

## Scene Graph Contract

The root `stageGroup` (`scene.children[0]`, with `matrixWorldAutoUpdate = false`) maintains four stable child groups inspected by benchmarks and diagnostics:

1. `stageGroup.children[0]` — **landscape:** multi-LOD `terrain` chunks, alpine backdrop shells (`alpine_core`, `alpine_mid`, `alpine_far`), and `road` surfaces (`renderOrder = 1`)
2. `stageGroup.children[1]` — **architecture:** merged static `building`, `facade`, wall, and `roof` batches (`buildings/batch.js`, `renderOrder = 0`)
3. `stageGroup.children[2]` — **foliage:** instanced Alpine `tree` and shrub meshes (`foliage/trees.js`, `renderOrder = 0`)
4. `stageGroup.children[3]` — **groundCover:** boulders, grass tufts, roadside props, and fine ground clutter (`renderOrder = 2`)

Sky (`renderOrder = 3` under reversed depth, `-1` otherwise) and dynamic objects are attached directly under `scene` after `stageGroup`.

## Runtime Bootstrap and World Modules

1. **Quality Resolution ([`src/core/quality.js`](../src/core/quality.js)):** Parses `?quality=` (`pc-ultra`, `pc-high`, `pc-mid`, `pc-office`, `pc-low`, `phone-ultra`, `phone-high`, `phone-mid`, `phone-low`, plus `desktop` -> `pc-high` and `mobile` -> `phone-low` aliases) or runs WebGL GPU/device auto-detection via `resolveAutoQuality()` (GPU score from [`src/core/gpuTier.js`](../src/core/gpuTier.js), corrected for screen pixels on desktops, or measured by [`src/core/gpuProbe.js`](../src/core/gpuProbe.js) when the renderer string names no GPU, plus a tier remembered from earlier governor fallbacks) to configure pixel ratio caps, `lod` distances, shadow/AO parameters, and `post` passes.
2. **Parallel Worker Streaming & Cache Busting (`src/workers/`, `src/world/fetchBinary.js`):** `loadMetadata()` fetches `metadata.json?v=__METADATA_HASH__`, registers SHA-256 `assetHashes` so every `.bin.gz` and `.webp` fetch carries `?v=<hash>`, and `loadScenePayloads()` streams Stage 1 core village data (`ready`) followed by Stage 2 surrounding terrain/forest/context buildings (`stage2Ready`, resolved via `window.alpine.whenFullReady()`), decompressing `.bin.gz` natively via `DecompressionStream('gzip')` across main thread and `terrainWorker.js` / `forestWorker.js` using `Transferable` `ArrayBuffer`s alongside `createStage2Slicer(cameraState, 4)` and `*Async` Stage 2 helpers (`parseBuildingsNear0Async`, `addRoadsideTerrainStage2`, `ingestWorkerMegasAsync`) that pause during active camera flights.
3. **Architecture & Roof Repair (`src/buildings/`):** Parses `buildings.bin.gz` (176 `near=1` detailed + 8,453 `near=0` context buildings) and `roofs.bin.gz`, runs `repairReconstructedRoofs()` in `src/buildings/roofs.js`, builds bespoke landmarks (`landmarks/`) and `facade` panels (`facades/`), bakes analytic vertex ambient occlusion (`bakeArchitectureAO`), and packs static tile batches (`splitIntoTiles`).
4. **Custom Shaders & Post-Processing (`src/shaders/`, `src/core/postprocessing.js`):** Injects custom GLSL `shader` chunks for pure alpine blue valley haze (`haze.glsl`) blending across `25..44 km` into luminous `skyHorizonBase` (`skyHorizon.glsl`, `sky.frag.glsl`), per-vertex `tAlpineShade` with the baked ground sun visibility (`sunBake.js`) and sunlit-meadow-safe `tMicroAO` (`terrainDecl.glsl`, `terrain.js`), fixed-sun shadow cascades with hardware PCF and no shadow varyings (`threeCompat.installSunShadowCascades`), triplanar/asphalt road blending (`asphalt.glsl`), tree distance fade (`treeFade.glsl`), zero-recompilation `alphaTestChunk` + `uA2c` (`setAlphaToCoverage()`), still-frame crease-only GTAO/Contact Shadows (`gtao.frag.glsl`, `aoBlur.frag.glsl`) with `~140 ms` `aoFade` settle (`aoImmediate` on `pose`/`capture`/`render`), adaptive AA (motion `fxaa`/`smaa`; still `msaa4` with `alphaToCoverage` on foliage), and bloom + calibrated `AgXToneMapping` (`agxLook` Punchy look + sunlit-attenuated AO) (`postFinal.frag.glsl`) with reversed-Z `float32` depth buffer support.
5. **Render Loop & Diagnostics (`src/core/loop.js`, `src/main.js`):** Clamps resize dimensions (`Math.max(1, ...)`), gates `ResizeObserver` invalidations via `stageResized || !cameraState.cameraFlight` (`layoutObserver`), runs `dt`-clamped (`0..40 ms`) C2-continuous drone flights (`smoother` + cubic B-spline `splineFloor` + deferred `placeSun()` at `t >= 0.94`), enforces per-frame `updateTreeLevels` build budgets (`1` in flight, `2` idle, `0` on `placeSun()` frames) plus `stepTreePrewarm()`, continues `MOTION_HOLD = 180 ms` + `post.isSettling()` refinement, updates bearing/labels, renders via `post`, and serves the `window.alpine` API (`ready`, `stage2Ready`, `whenFullReady`, `setView`, `pose`, `capture`, `render`, `ground`, `camera`, `renderer`, `scene`, `geo`, `diagnostics`).

## Fixed Sun, Precomputed Shadows

The sun never moves, so its shadows are computed once rather than every frame ([`src/world/lighting.js`](../src/world/lighting.js)):

- **Three fixed-direction cascades** (directional lights 0–2): `sun` covers the whole village and is rendered once; `detail` follows the camera focus (texel-snapped, re-rendered only when the focus moves; phones wait for the camera to stop); `wide` covers the surrounding slopes and is rendered once. Receivers take the finest cascade covering each fragment, sample the depth textures with hardware comparison (`sampler2DShadow`) and rebuild their shadow coordinates from `vViewPosition` (no shadow varyings, which cost ~3 ms a frame on an Adreno 642L).
- **Ground sun-visibility bake** ([`src/world/sunBake.js`](../src/world/sunBake.js)): at load the detail light renders 2048 shadow-map tiles over each bake page (village, wide surroundings, La Salette, Croix de Feissons, pierre à cupules) and projects them onto the terrain into one R8 atlas; the terrain reads it with a single texture fetch per pixel.
- **Offline alpine maps** (`alpine_{core,mid,far}.webp`, `scripts/build_assets.py --bake-alpine`): terrain self-shadowing and valley AO at the mountain scale.
- **Offline sky on the buildings** (`wall-shade-*.bin.gz`, `scripts/bake_wall_shade.py`): one byte per vertex. On the profiles with the rich materials, the share of the sky seen from the vertex past the eaves, balconies and houses around, traced with 128 rays ([`src/bake/recordShade.js`](../src/bake/recordShade.js), never loaded by visitors); it is the alpha of the vertex colour (`USE_COLOR_ALPHA`) and `alpineMaterial` applies it to the ambient light alone, never to the sun. On the others, an estimate from the ground, the eaves and the corners ([`src/buildings/architectureAO.js`](../src/buildings/architectureAO.js)) multiplied into the colour. Both come with the division of the large walls that it needs: a side of a triangle is halved until the shade is straight along it, so that two neighbouring pieces always agree. [`shadeStore.js`](../src/buildings/shadeStore.js) compares sums of the vertices and of the ground with those of the file and falls back to the live computation when they differ.

All of this is only valid for the geometry it was computed from: see the mandatory checklist in [Maintenance → Precomputed Lighting & Shadows](maintenance.md#precomputed-lighting--shadows--mandatory-check).

- **Offline fine relief, clouds and trees** (`scripts/bake_relief.py`, `scripts/bake_sky.py`, `tools/foliage/`): light too costly for a frame (ray-marched clouds, path-traced trees) is baked for the fixed sun; `scripts/light-bake-stamp.json` records what each bake was made from.

For authoring and workflow commands, see [Maintenance & Tooling](maintenance.md) and [User Guide](user-guide.md).
