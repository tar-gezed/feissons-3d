# Maintenance, Tooling & Deployment

Operational and developer guide for building, extending, auditing, tuning, and deploying **Feissons-3D** without regressions.

## Build Commands

All Node scripts are defined in `package.json`:

```sh
npm run dev      # Start Vite dev server with HMR (http://localhost:5173/)
npm run build    # Bundle client + workers + compressed assets into dist/
npm run preview  # Serve dist/ locally (http://localhost:4173/)
```

`vite.config.js` reads `VITE_BASE` (defaulting to `"./"` for portable relative `./chunks/...` output in `dist/index.html`), injects `__METADATA_HASH__` (10-char SHA-256 of `assets/data/metadata.json`) so all runtime asset fetches carry `?v=<hash>` cache-busting query parameters, and keeps `dist/` lean on disk (~11.6 MB) with `.bin.gz` payloads decoded natively via `DecompressionStream('gzip')`. Set `VITE_PRECOMPRESS=1` if you also need `.gz`/`.br` sidecar files for custom static servers.

## GitHub Pages Deployment

The repository includes [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml) to publish `dist/` automatically on pushes to `master` or `main` (or manual `workflow_dispatch`):

- Builds with `VITE_BASE="/${{ github.event.repository.name }}/"` so all chunk and asset URLs resolve cleanly under the repository subpath on **GitHub Pages** (`https://<owner>.github.io/<repo>/`).
- Uploads `dist` via `actions/upload-pages-artifact@v3` and deploys via `actions/deploy-pages@v4`.
- To wire up a GitHub repository and trigger deployment:
  ```sh
  git remote add origin https://github.com/<owner>/<repo>.git
  git push -u origin master   # or: git push -u origin main
  ```
  Then set **Settings -> Pages -> Build and deployment -> Source** to **GitHub Actions**.

If testing a subpath build locally, use a temporary `--outDir` (and remove it afterward) so `dist/index.html` retains `./chunks/...` relative paths:

```sh
# POSIX (bash/zsh)
VITE_BASE=/Feissons-3D/ npx vite build --outDir /tmp/feissons-pages-check
```

```powershell
# Windows PowerShell
$tmp = New-Item -ItemType Directory -Path (Join-Path $env:TEMP "feissons-pages-check") -Force
$env:VITE_BASE="/Feissons-3D/"; npx vite build --outDir $tmp.FullName; Remove-Item Env:VITE_BASE
# ...verify subpath output, then clean up:
Remove-Item $tmp.FullName -Recurse -Force
```

## Adding New Features

1. **Module Wiring (`src/main.js`):** Register new scene subsystems inside `init()` after `loadScenePayloads()` and `decodeAllGridsInWorkers()` complete. Yield periodically using `timeSlicer()` (`src/core/utils.js`) and `phaseStep()` during Stage 1 so `#loading` animations remain smooth on low-end devices; for post-`#loading` Stage 2 work, use `createStage2Slicer(cameraState, 4)` and the `*Async` Stage 2 helpers (`parseBuildingsNear0Async`, `addRoadsideTerrainStage2`, `ingestWorkerMegasAsync`) so background streaming pauses cleanly during active camera flights.
2. **Scene Graph Placement (`stageGroup` vs `scene`):**
   - Static geometry MUST live inside one of the four `stageGroup.children[0..3]` groups (`landscape`, `architecture`, `foliage`, `groundCover`) because `stageGroup.matrixWorldAutoUpdate = false`. Any child added after `init` (such as Stage 2 trees/roads) must call `updateMatrixWorld(true)` explicitly (see `treeGroup()` in `src/foliage/trees.js`).
   - Dynamic/animated or sky meshes belong directly under `scene` after `stageGroup`.
3. **Shader Warmup & `window.alpine`:** If a feature introduces a new material or shader, register it in `startShaderWarmup()` (`src/main.js`) to prevent first-frame stalls — `phaseStep("image")` pre-warms `warmupGroup` across both motion (`post.moving = true`) and still (`post.moving = false`) passes before `#loading` closes — and preserve all `window.alpine` properties/methods (`ready`, `stage2Ready`, `whenFullReady`, `setView`, `pose`, `capture`, `render`, `ground`, `camera`, `renderer`, `scene`, `geo`, `diagnostics`) and `stageGroup` child ordering.

## Updating the 3D World

### Buildings & Facades (`src/buildings/`)

- **Static Batching & Winding (`src/buildings/batch.js`):** Add building geometry exclusively via `Batch` methods (`tri`, `quad`, `geometry`) followed by `bake()`. Detailed architectural materials in `src/materials/materials.js` use `T.DoubleSide` (`shadowSide: T.DoubleSide`) to guarantee zero see-through faces, while `asphaltGround`/`gravelGround` and distant context buildings in `src/buildings/builder.js` use `T.FrontSide`. Always verify outward face winding (`segment(a, b, orientation)` in `primitives.js` and `signedArea(ring)`) so lighting, normal maps, and vertex AO shade outward.
- **Ground Cover & Tiling:** Flat ground-level aprons/slabs must target a batch listed in `groundCoverBatches` (`asphaltGround`, `gravelGround`, `asphalt`, `dirt`) or be raised above terrain, because `landscape` (`renderOrder = 1`) renders after `architecture` (`renderOrder = 0`). Large batches (> `32768` triangles) are automatically partitioned into spatial quadtree leaves by `splitIntoTiles()`.
- **Near vs Context Split (`src/buildings/builder.js`):** `assets/data/buildings.bin.gz` stores `176` `near=1` detailed village buildings before `8,453` `near=0` context buildings (`createContextBuildingSystem`). Context buildings are gated by `quality.contextBuildingsEnabled`, `contextBuildingsDistance`, and `contextBuildingsShadow`.
- **Sector Facades (`src/buildings/facades/`):** Per-building wall splits, materials, and fixtures live in `streetFacadesData.js`, `couvent.js`, `villageCore.js`, `villard.js`, and shared helpers in `helpers.js` + `primitives.js` (`box`, `ball`, `beam`, `topTri`, `bottomTri`, `facadePanel`, `fixtureBox`, `windowFrame`, `balcony`, `fittedBalcony`).

### Reconstructed Roofs (`src/buildings/roofs.js`, `assets/data/roofs.bin.gz`)

- `addReconstructedRoof()` emits top roof triangles, `0.12 m` underside soffits, `eaves` fascia boards, optional gable purlins, and `emitOrientedStep()` vertical transition quads (`renderedStepWalls` controls plaster vs timber step walls). `pcrsRoofTint` and `pcrsRoofMaterial` override tints/materials from 5 cm PCRS measurements.
- For targeted geometry/step/eave/wallJoin repairs on `roofs.bin.gz` buildings (`#27`, `#29`, `#126`), update `repairReconstructedRoofs()` in `src/buildings/roofs.js` rather than hand-patching binary payloads.
- For full LiDAR/photo roof pipeline regeneration, run `scripts/reconstruct_roofs.py`, `scripts/refine_surveyed_roofs.py`, `scripts/photographed_roofs.py`, and re-pack `assets/data/roofs.bin.gz` + SHA-256 hashes via `scripts/build_assets.py`. Verify roof geometry with `tools/review/audit_steps.py`, `audit_roofs.py`, and `audit_walls.py`.

### Trees & Forests (`src/foliage/`, `assets/data/trees.bin.gz`)

- `assets/data/trees.bin.gz` encodes `137,346` trees at 6 bytes/record (`Int16 x, z`, `Uint8 h, type`), paired with `assets/data/tree-canopy.bin.gz` and 6 pre-baked `1536x1024` `foliage_{0..2}_{0..1}.webp` atlases.
- `src/foliage/treeGeometry.js` builds cutout-trimmed LOD0 billboards + octagon crown caps and detailed LOD1 branch/cluster meshes, blending `75%` radial spherical crown normals (`CROWN_BLEND = 0.75`) for volumetric sunset shading.
- `src/foliage/trees.js` groups trees into `230 m` tiles (`TREE_TILE = 230`) and `4x4` `920 m` LOD0 mega-tiles (`TREE_MEGA = 4`), using `lambert` (`MeshLambertMaterial`, `uFoliageEnv0 = (0.102, 0.098, 0.144)`) on LOD0 and shadow-casting `physical` (`MeshStandardMaterial`) on LOD1 (`updateTreeLevels(camera, maxBuilds)`). Distant masked trees beyond surveyed bounds are built off-thread in `forestWorker.js` and streamed in Stage 2 via `addMaskedForestStage2()` -> `ingestWorkerMegasAsync()` (`addMaskedForest` remains as a main-thread fallback), followed by `prewarmTreeTilesAround()` around viewpoints (notably `stone`). During flights `loop.js` caps `updateTreeLevels` to `1` build/frame (`0` on `placeSun()` shadow-update frames), keeps `tile.low` visible while `tile.high` is deferred, and steps destination pre-warming via `queuePrewarm()`/`stepPrewarm()`. `setAlphaToCoverage()` toggles `mat.alphaToCoverage` alongside the `uA2c` uniform (via `alphaTestChunk`) without setting `mat.needsUpdate = true`, preventing runtime shader recompilation during flights.

### Mountains, Terrain & Snowy Peaks (`src/world/`, `src/shaders/`)

- **Grids & Math:** `assets/terrain/terrain.*.bin.gz` stores 11 Stage 1 grids (`far` at ~90 m step, `mid`, `core`, `village`, `surfaceVillage`, `surfaceCore`, `cross`, `stone`, `chapel`, `home`, `crossDetail`) and Stage 2 `terrain.roadside.bin.gz` in gzipped lossless 2-plane `grad` encoding (decompressed via native `DecompressionStream('gzip')` in `src/world/fetchBinary.js`); `surfaceCore` and `surfaceVillage` carry `pooledFrom` flight ceiling metadata (rebuilt 1:1 from frozen `Feissons-sur-Salins.html` via `--rebuild-surfaces`). `src/world/terrainMath.js` (`decodeGradBytes`, `sampleGrid`, `ground`, `villageGround`, `roadsideGround`) evaluates elevations; `src/world/edits.js` (`applyTerrainEdits`, `addDerivedTerrainPatches`) applies survey grading.
- **Terrain Meshes & Shaders:** `src/world/terrain.js` (`addTerrain`, `addRoadsideTerrainStage2`) builds nested terrain patches and uploads `wide_patches.webp`, `meadowTone.webp`, `land*.webp`, `terrain_micro_relief.webp`, and `alpine_{core,mid,far}.webp`. Snowy peaks (elevation/slope snow accumulation), alpine rock/scree, valley AO, and pre-raymarched fixed-sun mountain shadows are shaded in `src/shaders/terrainDecl.glsl`, `src/shaders/terrainFrag.glsl`, and `src/shaders/terrainFar.glsl`. `terrainMaterial()` binds `sunShadowBox` (`uSunShadowBox` from `src/world/lighting.js`) to fade `tAlpineShade` smoothly to `1.0` inside real-time shadow coverage and remaps `tMicroAO` (`smoothstep(0.66, 0.86, ...)`) so sunlit village meadows never double-shade, while `terrainFarMaterial()` matches `tValleyAo` on outer rings.
- **Re-baking Alpine Maps:** Run `python scripts/build_assets.py --bake-alpine` after modifying distant elevation grids or sun parameters (keep `alpine_*.webp` at `q=88`), and `python tools/perf/bake_meadow_tone.py` after updating orthophoto meadow tones.

### Roads & Surfaces (`tools/review/surfaces.py`, `src/world/transport.js`)

- Road surfaces and wear masks are authored in `tools/review/surfaces.json` and baked into `assets/textures/ignRoadCore.webp`, `ignRoadVillage.webp`, `roadDetailAtlas.webp`, and `roadDetailIndex.webp` over `villageSurfaceBox = [-480, -360, 410, 450]`.
- After editing surface masks or `src/shaders/asphalt.glsl`, run `python tools/review/surfaces.py --check --target dist/` (or rebuild textures with `surfaces.py` and re-pack). Road markings, paths, water channels, and bridges are instantiated in `src/world/transport.js` (`addTransport`).

### Heritage, Landmarks & Geographic Labels (`src/buildings/landmarks/`, `src/world/labels.js`)

- Iconic landmarks are modularized under `src/buildings/landmarks/`: `church.js`, `chapels.js`, `civic.js`, `villardComplex.js`, `josephBarn.js`, `surveyHouse.js`, `lodging.js`, `roadside.js`, `heritage.js` (Croix de Feissons, Pierre à Cupules, covered basins, oven), and `houses.js`.
- To add or adjust geographic toponyms (`places` and `peaks`), update `toponyms` in `assets/data/metadata.json`; `setupGeographicLabels()` (`src/world/labels.js`) projects coordinates onto `#geographic-labels` with terrain line-of-sight occlusion (`terrainVisible()`).

## Tuning Performance

### Quality Profiles (`src/core/quality.js`)

Edit `qualityProfiles` (`pc-high`, `pc-office`, `phone-high`, `phone-mid`, `phone-low`, with `desktop -> pc-high` and `mobile -> phone-low` aliases) to tune per-tier budgets:

- **Resolution & Motion Scaling:** `pixelRatio` (DPR cap), `motionScale` (`[start, lowest, highest]` dynamic viewport scaling bounds), `motionFloor` (`0.9` `pc-high`, `0.85` `pc-office`, `0.75` mobile), and `MOTION_HOLD = 180 ms` in `src/core/loop.js` (on-demand `rAF` + `adaptResolution`).
- **Shadows & Filtering:** `shadowMapSize` (`1024`–`2048`) and `anisotropy` (`2`–`16`).
- **LOD & Culling Thresholds:** `treeNear` (`200`–`370`), `treeFade` (`[min, max]`), `treeFar` (`5000`–`10000`), `coarseTreeFar`, `forestRadius`, `contextBuildingsEnabled`, `contextBuildingsDistance`, and `contextBuildingsShadow`.
- **Shader, AA & Memory Flags:** `terrainShaderMode` (`"full"` vs `"fast"` using `wide_patches.webp`), `aaMode` (`"msaa4"` / `"smaa"` / `"fxaa"`), `motionAaMode` (`"smaa"` / `"fxaa"` / `"none"`), `gtaoEnabled`, `contactShadowsEnabled`, and `releaseCpuCopies` (`true` on mobile to drop JS geometry/image arrays after GPU upload).

### Workers & Asset Baking (`src/workers/workerPool.js`, `scripts/build_assets.py`)

- `getWorkerPool()` spawns `2–3` `terrainWorker.js` instances (`cores >= 6 ? 3 : 2`) plus `1` dedicated `forestWorker.js` and transfers vertex/matrix `ArrayBuffer`s zero-copy via `Transferable` lists.
- `scripts/build_assets.py` controls WebP compression (`FOLIAGE_WEBP_QUALITY = 85`, `ALBEDO_WEBP_QUALITY = 87`, `MEADOW_WEBP_QUALITY = 90`, `alpine_*.webp` `q=88`), deterministic `.bin.gz` packing, SHA-256 `assetHashes` generation in `assets/data/metadata.json`, and enforces lean `dist/` disk (`<= 12 MB`) & GitHub Pages wire (`<= 11 MB`) budgets via `--audit-dist`.

## Tuning Graphics & Visuals

### Custom Shaders & `alpineMaterial()` (`src/shaders/`, `src/materials/materials.js`)

- `alpineMaterial(MaterialCtor, options, customization)` injects `skyHorizon.glsl` + `haze.glsl` atmospheric scattering (`atmosphere(outgoingLight)`) and world-space `vWorld` coordinates via `onBeforeCompile`. Use its extension hooks (`vertex`, `transform`, `declarations`, `normalMaps`, `fragment`, `colorFragment`, `alphaTestChunk`, `lightsEnd`, `uniforms`, `key`) rather than editing Three.js shader source directly.
- Modify `src/shaders/skyHorizon.glsl`, `src/shaders/haze.glsl`, and `src/shaders/sky.frag.glsl` together: `hazeColor()` renders pure alpine blue valley haze (`vec3(0.285, 0.408, 0.558)` + `pow(sundot, 5.0) * 0.64`) for `r < 25 km` and blends across `max(distRamp, farEdge)` (`25..44 km`) into `skyHorizonBase()` (`lavender = (0.285, 0.365, 0.62)`, `zenith = (0.065, 0.215, 0.485)`, `peach` solar glow) for a seamless sky-to-terrain horizon.

### PBR Materials & Analytic Vertex AO (`src/materials/materials.js`, `src/buildings/batch.js`)

- All 10 architectural `ALBEDO_TYPES` (`plaster`, `stone`, `block`, `timber`, `freshTimber`, `zinc`, `slate`, `asphalt`, `dirt`, `sandstone`) load `{type}_albedo.webp` (`SRGBColorSpace`), `{type}_normal.webp` (`NoColorSpace`), and `{type}_roughness.webp` (`NoColorSpace`). Adjust `normalScale` and `roughness` in `materials()`.
- `glass`, `balustradeGlass`, and `homeGlass` use `MeshPhysicalMaterial` (`roughness: 0.06`, `ior: 1.52`) plus `glassFragment` / `glassLightsEnd` Fresnel sunset reflections.
- `bakeArchitectureAO()` (`src/buildings/batch.js`) pre-bakes ground contact (`0–0.5 m`), under-eave/balcony/loggia (`0–0.7 m`), and re-entrant corner ambient occlusion directly into `Batch` vertex colors.

### Environment IBL, Lighting, Sky & Post-Processing

- **IBL (`src/world/environment.js`):** `captureEnvironment()` renders the sky and distant alpine terrain into a `256` cubemap via `CubeCamera` + `PMREMGenerator` and sets `scene.environment` (`environmentIntensity: 0.38`).
- **Lighting, Flights & Sky (`src/world/lighting.js`, `src/world/sky.js`, `src/core/flights.js`, `src/ui/chrome.js`):** `makeLighting()` configures `HemisphereLight`, `DirectionalLight` sun (`PCFSoftShadowMap`, reversed-depth shadow bias `+0.00019`, `normalBias: 0.14`, `radius: 2.1`), `AmbientLight`, and the shared `sunShadowBox` uniform updated by `placeSun()`. `createFlightController()` drives a single C2-continuous drone arc (`smoother` quintic ease, `sin(pi * u)` lift, 1D cubic B-spline `splineFloor` + `softPlus` canopy clearance), splits `showViewText()` (`t >= 0.80`) from `viewLightingParams()` (smoothly lerped over `u`), and defers `placeSun()` to `t >= 0.94` (or `stopCameraFlight()` on early interrupt). `makeSky()` drives the `97 km` sky dome (`late()` depth-test optimization under reversed-Z).
- **Post-Processing (`src/core/postprocessing.js`, `src/shaders/post*.glsl`, `src/shaders/gtao.frag.glsl`):**
  - `makePostProcessing()` renders into HDR `HalfFloatType` targets (`image` / 4x MSAA `imageMsaa`), resolves `alphaToCoverage` on foliage during still `msaa4` frames, runs threshold + separable blur bloom (`postThreshold.frag.glsl`, `postBlur.frag.glsl`), optional still-frame crease-only depth-based GTAO (`dist <= 110 m`, `radius <= 0.95 m`) + Contact Shadows (`dist < 75 m`, `marchLen <= 1.4 m`) via `image.depthTexture` (never invalidating `DEPTH_ATTACHMENT` when `runAo` is active) with a `~140 ms` `aoFade` settle fade (`aoImmediate = true` for synchronous `pose`/`capture`/`render`), and applies `exposure * 1.14`, subtle DoF, chromatic aberration, sunlit-attenuated AO, calibrated `AgXToneMapping` (`agxLook()` Punchy curve: `slope=1.15, offset=-0.023, power=1.24, sat=1.26`), vignette, and grain in `postFinal.frag.glsl`.

## Asset Pipeline (`scripts/`)

- **`python scripts/build_assets.py`** (or **`--repack-gz`** / **`--hash-assets`**) — Packs binary terrain grids (`grad`) and entity binaries into deterministic `.bin.gz` files, verifies lossless round-trips, and refreshes SHA-256 `assetHashes` across all 66 runtime assets in `assets/data/metadata.json` (run `npm run build` afterward so `__METADATA_HASH__` updates).
- **`python scripts/build_assets.py --rebuild-surfaces`** — Losslessly extracts 1:1 `surfaceCore` and `surfaceVillage` flight ceiling grids (`pooledFrom`) from frozen `Feissons-sur-Salins.html` into `.bin.gz` and refreshes `metadata.json`.
- **`python scripts/build_assets.py --bake-wide-patches`** — Re-bakes `assets/textures/wide_patches.webp` terrain/asphalt detail noise and refreshes `assetHashes`.
- **`python scripts/build_assets.py --bake-normals`** — Re-bakes hybrid tangent-space `*_normal.webp` and `*_roughness.webp` material maps and refreshes `assetHashes`.
- **`python scripts/build_assets.py --bake-alpine`** — Recomputes raymarched alpine shadow/horizon and valley AO textures (`alpine_*.webp` at `q=88`) and refreshes `assetHashes`.
- **`python scripts/build_assets.py --audit-dist`** — Audits `dist/` disk footprint (`<= 12 MB`), GitHub Pages wire transfer (`<= 11 MB` with zero `Content-Encoding` on `.bin.gz` / `.webp`), and SHA-256 `assetHashes` integrity.

## QA and Review Tooling

All active tools in `tools/review/` and `tools/perf/` target the modular `src/` + `assets/` + `dist/` application by default (`Feissons-sur-Salins.html` is a frozen historical archive; legacy archive inspection requires explicit `--target Feissons-sur-Salins.html` / `--legacy-html`).

### Performance & Fingerprinting (`tools/perf/`)

- **`python tools/perf/fingerprint.py [dist/]`** — Captures scene graph counts (`stageGroup.children[0..3]`), batch/triangle totals, and draw call metrics (defaults to `dist/`).
- **`python tools/perf/ab_compare.py Feissons-sur-Salins.html dist/ desktop 1920x1080 1.65`** — Side-by-side frame-time, pixel-diff, and diagnostics comparison against the frozen archive reference on desktop (`pc-high`) or mobile (`mobile 393x873 2.75`).
- **`python tools/perf/phone_flights.py --device IP:PORT dist/`** — Automated camera-flight stress runs for mobile quality profiles (`phone-high`, `phone-mid`, `phone-low`).

### Visual & Surface Review (`tools/review/`)

- **`python tools/review/surfaces.py --check`** — Verifies calibrated material/albedo surfaces against `src/world/grids.js` and `assets/` by default (`--target dist/` checks the built bundle).
- **`python tools/review/probe.py "alpine.diagnostics()"`** — Evaluates expressions against `window.alpine` in headless Chromium (defaults to `dist/`).
- **`python tools/review/shoot.py`**, **`tools/review/compare.py`**, **`tools/review/drone.py`**, **`tools/review/inspect_building.py`**, **`tools/review/audit_steps.py`**, **`tools/review/audit_walls.py`**, **`tools/review/audit_roofs.py`**, **`tools/review/roof_colors.py`** — Street View / drone comparisons (defaulting to `dist/`), ortho/LiDAR inspection sheets (`assets/`), and structural geometry audits (`assets/`).

## Quality & Architecture Guardrails

1. **`src/` + `assets/` is the Single Source of Truth:** Keep `Feissons-sur-Salins.html` untouched as a frozen historical archive (never edit it for new fixes; create `git tag archive/monolith-v1` when merging to `master`/`main`), and keep `package.json` and `tests/e2e/` unmodified unless explicitly requested; never commit `/street-view2/` or temporary caches.
2. Keep `three` pinned at `0.179.1` (`PCFSoftShadowMap`, manual reversed-depth sorting `setOpaqueSort`).
3. Keep `stageGroup.children[0..3]` ordering intact (`landscape`, `architecture`, `foliage`, `groundCover`) and preserve all 6 `window.alpine` methods.
4. Keep `alpine_core.webp`, `alpine_mid.webp`, and `alpine_far.webp` baked at `q=88` to preserve telephoto visual quality while staying within the lean `dist/` & wire budgets.
5. Verify all five `?quality=` profiles (`pc-high`, `pc-office`, `phone-high`, `phone-mid`, `phone-low`) load with zero console, page, or WebGL errors after shader, `lod`, or `post` edits.
