# Maintenance, Tooling & Deployment

Operational and developer guide for building, extending, auditing, tuning, and deploying **Feissons-3D** without regressions.

## Build Commands

All Node scripts are defined in `package.json`:

```sh
npm run dev          # Start Vite dev server with HMR (http://localhost:5173/)
npm run build        # Bundle client + workers + compressed assets into dist/
npm run preview      # Serve dist/ locally (http://localhost:4173/)
npm run lint         # Run ESLint across src/, tests/unit/, scripts/*.mjs, tools/, configs
npm test             # Run Vitest unit tests (tests/unit/)
npm run audit:assets # Verify dist/ disk <= 150 MB, download <= 125 MB (rich) / 45 MB (light) & assetHashes
python tools/review/check_all.py --bake   # Everything to pass before a commit, bakes included (see below)
```

`vite.config.js` reads `VITE_BASE` (defaulting to `"./"` for portable relative `./chunks/...` output in `dist/index.html`), injects `__METADATA_HASH__` (10-char SHA-256 of `assets/data/metadata.json`) so all runtime asset fetches carry `?v=<hash>` cache-busting query parameters, and keeps `dist/` on disk about 80 MB, of which a phone downloads only its own part, with `.bin.gz` payloads decoded natively via `DecompressionStream('gzip')`. Set `VITE_PRECOMPRESS=1` if you also need `.gz`/`.br` sidecar files for custom static servers.

## GitHub Pages Deployment

The repository includes [`.github/workflows/deploy-pages.yml`](../.github/workflows/deploy-pages.yml) to publish the site automatically on pushes to `master`, `main` or a feature branch `feat/*` (or manual `workflow_dispatch`):

- Builds with `VITE_BASE="/${{ github.event.repository.name }}/"` so all chunk and asset URLs resolve cleanly under the repository subpath on **GitHub Pages** (`https://tar-gezed.github.io/feissons-3d/`).
- Every feature branch gets its own address, to try it on several devices: `feat/photoreal` is at `https://tar-gezed.github.io/feissons-3d/preview/photoreal/`, and `…/preview/` lists them. The main site at the root does not change. `?quality=phone-low` (or any profile) and `?debug` work there too.
- Pages replaces the whole site at each deployment: `scripts/build-pages.mjs` builds `master` at the root and the five latest `feat/*` branches under `preview/<name>/` (about 100 MB each, Pages accepts 1 GB). A preview is marked `noindex`; it is still public to anyone who has the address. A deleted branch leaves the site at the next deployment.
- **Settings -> Environments -> github-pages -> Deployment branches** allows `main`, `master` and `feat/*` (set on 24 December 2026). A branch with another prefix builds nothing; without its rule here the build passes and the deployment is refused.
- **Releases:** `1.0.0` is the first public version, `2.0.0` the photoreal one. A release is `package.json`, a merge into `master`, an annotated tag on the merge and a look at the root address. The tag `2.0.0` was moved on 31 December 2026, at the owner's request, to take in the last corrections of the same version.
- Uploads `site` via `actions/upload-pages-artifact@v3` and deploys via `actions/deploy-pages@v4`.
- To wire up the GitHub repository and trigger deployment:
  ```sh
  git remote add origin https://github.com/tar-gezed/feissons-3d.git
  git push -u origin master   # or: git push -u origin main
  ```
  Then set **Settings -> Pages -> Build and deployment -> Source** to **GitHub Actions**.

If testing a subpath build locally, use a temporary `--outDir` (and remove it afterward) so `dist/index.html` retains `./chunks/...` relative paths:

```sh
# POSIX (bash/zsh)
VITE_BASE=/feissons-3d/ npx vite build --outDir /tmp/feissons-pages-check
```

```powershell
# Windows PowerShell
$tmp = New-Item -ItemType Directory -Path (Join-Path $env:TEMP "feissons-pages-check") -Force
$env:VITE_BASE="/feissons-3d/"; npx vite build --outDir $tmp.FullName; Remove-Item Env:VITE_BASE
# ...verify subpath output, then clean up:
Remove-Item $tmp.FullName -Recurse -Force
```

## Adding New Features

1. **Module Wiring (`src/main.js`):** Register new scene subsystems inside `init()` after `loadScenePayloads()` and `decodeAllGridsInWorkers()` complete. Yield periodically using `timeSlicer()` (`src/core/utils.js`) and `phaseStep()` during Stage 1 so `#loading` animations remain smooth on low-end devices; for post-`#loading` Stage 2 work, use `createStage2Slicer(cameraState, 4)` and the `*Async` Stage 2 helpers (`parseBuildingsNear0Async`, `addRoadsideTerrainStage2`, `ingestWorkerMegasAsync`) so background streaming pauses cleanly during active camera flights.
2. **Scene Graph Placement (`stageGroup` vs `scene`):**
   - Static geometry MUST live inside one of the four `stageGroup.children[0..3]` groups (`landscape`, `architecture`, `foliage`, `groundCover`) because `stageGroup.matrixWorldAutoUpdate = false`. Any child added after `init` (such as Stage 2 trees/roads) must call `updateMatrixWorld(true)` explicitly (as `ingest()` of `src/foliage/bakedTrees.js`).
   - Dynamic/animated or sky meshes belong directly under `scene` after `stageGroup`.
3. **Shader Warmup & `window.alpine`:** If a feature introduces a new material or shader, register it in `startShaderWarmup()` (`src/main.js`) to prevent first-frame stalls — `phaseStep("image")` pre-warms `warmupGroup` across both motion (`post.moving = true`) and still (`post.moving = false`) passes before `#loading` closes. Preserve all public `window.alpine` methods/helpers (`ready`, `stage2Ready`, `whenFullReady`, `setView`, `view`, `views`, `pose`, `capture`, `render`, `ground`, `diagnostics`) and `stageGroup` child ordering. Raw internal handles (`renderer`, `scene`, `camera`, `geo`, `treeMegas`) are exposed ONLY in `DEV` mode or when `?debug` is present in the URL (`tools/perf/` passes `?debug=1`, while `tools/review/` uses the public API only). The triangle that asks for a program must have the same attributes as the real geometry (four values per colour on the buildings), or the program is built a second time. Images go through `loadDecodedTexture()` (`src/core/textureArray.js`), never through an `<img>`, which is decoded again on the main thread during its upload.
   **Nothing appears for the first time during a flight.** A material compiled in the middle of a descent stops the page while the driver works: the two materials of the grass blades did, 0.7 s, on the first flight to every place. A material whose meshes come later, or are hidden from the first view, needs one mesh from the start (so that `renderer.compileAsync(scene, camera)` finds it) and one image under the loading screen (`grass.showOne()`). The interface counts too: a small element scaled at each frame, such as the progress line of the dock, takes `will-change: transform`, otherwise Chrome builds a drawing program for it at the first click (85 ms). Check with `python tools/perf/first_flight.py`.
4. **Stage 2 Resilience & Chunk Splitting:** Background Stage 2 streaming (`addRoadsideTerrainStage2`, `contextBuildings`, `addMaskedForestStage2`) attaches an internal `.catch()` to `stage2Promise`, shows a non-blocking French HUD retry toast (`#stage2-toast` via `src/ui/stage2Toast.js`) on failure with idempotent subtask retry, and terminates all Web Workers (`activePool.terminate()`) once Stage 2 finishes. Network binary/JSON/mask fetches use `fetchWithRetry` (`src/world/fetchBinary.js`) with `AbortController` timeouts and exponential backoff on network/408/429/5xx errors. Heavy sector facades (`src/buildings/facades/{couvent,villageCore,villard}.js`) and landmarks (`src/buildings/landmarks/index.js`) are code-split via dynamic `import()` and prefetched right after `loadScenePayloads()` starts, keeping `dist/chunks/index-*.js` well under 500 kB while keeping `three` in its own `three-*.js` vendor chunk.

## Updating the 3D World

### Buildings & Facades (`src/buildings/`)

- **Static Batching & Winding (`src/buildings/batch.js`):** Add building geometry exclusively via `Batch` methods (`tri`, `quad`, `geometry`) followed by `bake()`. Detailed architectural materials in `src/materials/materials.js` use `T.DoubleSide` (`shadowSide: T.DoubleSide`) to guarantee zero see-through faces, while `asphaltGround`/`gravelGround` and distant context buildings in `src/buildings/builder.js` use `T.FrontSide`. Always verify outward face winding (`segment(a, b, orientation)` in `primitives.js` and `signedArea(ring)`) so lighting, normal maps, and vertex AO shade outward.
- **Ground Cover & Tiling:** Flat ground-level aprons/slabs must target a batch listed in `groundCoverBatches` (`asphaltGround`, `gravelGround`, `asphalt`, `dirt`) or be raised above terrain, because `landscape` (`renderOrder = 1`) renders after `architecture` (`renderOrder = 0`). Large batches (> `32768` triangles) are automatically partitioned into spatial quadtree leaves by `splitIntoTiles()`.
- **Near vs Context Split (`src/buildings/builder.js`):** `assets/data/buildings.bin.gz` stores `176` `near=1` detailed village buildings before `8,453` `near=0` context buildings (`createContextBuildingSystem`). Context buildings are gated by `quality.contextBuildingsEnabled`, `contextBuildingsDistance`, and `contextBuildingsShadow`.
- **Sector Facades (`src/buildings/facades/`):** Per-building wall splits, materials, and fixtures live in `streetFacadesData.js`, `couvent.js`, `villageCore.js`, `villard.js`, and shared helpers in `helpers.js` + `primitives.js` (`box`, `ball`, `beam`, `topTri`, `bottomTri`, `facadePanel`, `fixtureBox`, `windowFrame`, `balcony`, `fittedBalcony`).

### Redrawing a House From Its Photographs

A house whose photographs differ too much from `streetFacadesData.js` gets its own module in `src/buildings/landmarks/`, with the levels of its yard in `src/world/`. Good examples: `saletteRow.js` + `saletteLane.js` + `saletteRoofs.js`, `cartPorch.js`, `oldBarn.js`, `basinHouse.js`.

1. **Measure.** Roofs, eaves and ground from the IGN LiDAR HD, plan from the PCRS picture, façades from the street panoramas. Solve the position of the panoramas together with the LiDAR eaves and the ground at the foot of the walls: a solution from the panoramas alone was 0.6 to 0.7 m too low twice.
   Before drawing details, check the place of the whole front on two panoramas: the outline of the IGN can be a metre off. Three panoramas or more solved together, closed with points of the PCRS and the roof of the LiDAR, agree within 3 cm.
   A panorama gives shapes, places and materials, **never a brightness**: some are burnt out, others too dark.
2. **Draw.** `planSides(at, { across, along })` gives `south/north/east/west(v)`, each with `panel(material, a, b, low, high, shade, holes, cuts)` and `put()`. `low` and `high` may be functions; they are only read at the ends and at `cuts`. A `solid` hole has no back: draw the door, the glazing or a rear wall, or one sees through the house.
3. **Wire it.** In `builder.js`: `if (fid === …) { landmarks.addX(); continue; }`; then delete the old entry, its `case`, its insets and its roof tints. Buildings unknown to the IGN go in `addWayside()`.
4. **Ground.** Edits and fine patches are spread into `terrainMath.js`. The box of a patch sits on lines of 2 m, never on the edge of a survey grid nor over another patch. A later edit wins; `feather: 0` switches an edit off (use `0.01`).
5. **A painted wall** (fresco, lettering, measured stones) gets one sheet drawn by a script from measures, never a photograph: `python scripts/bake_salette.py [preview folder]` paints the front, the side and the foot paths of the chapel of La Salette; `PAINTED` in `src/world/salette.js` holds the plan of its sheet, read by `pierceWall()` through the material `fresco`. Save normals at quality 100: below, their blocks show on smooth lime.
6. **Check** as above, bake, then `python tools/foliage/survey_canopy.py` when a building or a yard is new.

Traps met on the way:

- **Winding:** quads turn counter-clockwise seen from outside. `removeCoveredFaces()` drops a face whose neighbour of the same direction stands 1.5 mm to 8.5 cm in front of it, so a panel drawn inside out disappears.
- **Colours are not what the photograph shows:** `timber` comes out darker and redder than its hex, undersides nearly black (take light tones); sunlit `paint` comes out paler; `iron` is almost black; `slate` is folded steel sheet, `rock`/`stone` are for stone slabs. `stone` turns any face more than 0.3 m high into rubble masonry.
- **Roofs:** a roof whose first piece is `tiles` is drawn whole in tiles by `addReconstructedRoof`: call `roofing()` once per covering. One flat ridge cap, never two half plates sunk in the slopes.
- **Glass:** coordinates within 0..1 draw a room behind the pane and, at random, net curtains; roof windows use 2..3, and a clearly blue pane never has curtains. Both triangles of a pane share one mapping.
- **Louvred shutters:** `closedShutters` and `openShutters` take `louvres: true`. **Paving:** `crazyPaving(outline, level | level(x, z), …)` accepts a slope.
- **`beam(…, round)`:** with `round` the size is a radius, without it a width.
- The review tools recognise materials by `customProgramCacheKey()`: when a key changes, align `floating_stacks.js`, `plants_in_buildings.js` and `check_walls.py`.

### Clean Buildings — MANDATORY CHECK

One surface per wall and per slope, nothing laid over a wrong piece to hide it: change the piece itself. When the village has been drawn, these steps run on its geometry, in this order (`src/main.js`):

| Step | What it does |
|---|---|
| `setWindowsBack()` (`windowRecess.js`) | Every `windowFrame()`, `openGlazing()` and `setDoor()` finds the wall people see, goes behind its face (11–17 cm in masonry, frame 4.5 cm out of boards) and gets reveals of the same material |
| `groundWalls()` (`wallFeet.js`) | Carries the feet of the walls down to the ground |
| `trimUnderGround()` (`buriedParts.js`) | Ends everything about a metre under the ground: no foundation box or beam hanging under the map |
| `trimAtRoofs()` (`roofTrims.js`) | Cuts timber, boards and wall tops level with the coverings they pierce; sets down chimneys whose foot is in the air |
| `removeCoveredFaces()`, `cutReplacedWalls()` (`coveredFaces.js`, `wallCuts.js`) | Take out what stands right behind another panel |
| `bakeArchitectureAO()` (`architectureAO.js`) | Stores the shade; large walls are divided where it ends, or it would look like dirt from top to bottom |
| `cutOpenings()` (`wallCuts.js`) | Cuts the walls round the windows and doors, after the shade so that their corners do not darken whole panels |

**None of the steps from `groundWalls()` on runs at load:** the page applies their stored result (`wall-shade-*.bin.gz`, `shadeStore.js`). A house that moves is noticed and everything is computed on the spot, but a change in the code of these steps is not: look at it with `?debug&shade=live`, then bake. `bake_wall_shade.py --check` and `check_all.py --bake` tell when the files are older than the code. A new step may move vertices up or down, drop triangles, or add vertices between three others (`rebuild()`, `write()`, or `noteVertex()` in your own code); anything else would be lost in the file.

### Everything at once: `check_all.py`

`python tools/review/check_all.py --bake` is the check to pass before a commit: lint, unit tests and build side by side, then the bakes whose sources have changed, then the built page on pc-high, pc-low and phone-low (console, stored shade up to date, sun bake), the walls, the plants and the size of `dist/`. It exits with 1 when something fails.

- **Time** (16 threads, RTX 4060 Ti): 76 s when no source of a bake has changed, about 2 min 40 s after a change to a building. The same steps took 14 min one after the other.
- **What makes it fast, to be kept:** one Chrome per check, all at once (`pages.py`); the rays of the sky on the graphics card (`skyTrace.wgsl`); gzip on every core (`bake_tools.pack()`); a grid of the triangles in the scripts that shoot rays (`blind_windows.js`: 75 s to 2 s) instead of `THREE.Raycaster` on whole meshes; WebP `method=5` (the last step of effort took 50 s for 2 % of the size).
- **Skipped bakes:** `scripts/village-bake-stamp.json` holds the hash of the files that each bake was made from, `--if-needed` compares it. Commit it with the baked files.
- A check that becomes slow is a fault to correct, like any other: time each script before adding to it.

After any change to a building:

1. `python tools/review/check_walls.py` on the built page: stacked walls, walls that end in the air, pieces through a roof, chimneys above theirs, windows behind a wall, slits between two meshes of the ground (`ground_slits.js`), signs crossed or covered by a post, a frame, a small roof or a creeper (`pierced_signs.js`: a post must be square with its board, a roof board lies on its broad face), slivers of wall left across a pane by a badly cut opening (thinner than 6 mm, seen as a pale line on the glass), shade that jumps in the middle of a wall (pale or dark columns under the windows, diagonals), pieces that go on far under the ground. The limits are the reviewed present state: lower them, never raise them. The two on the shade are metres of upright cuts where the brightness of one wall jumps: from 3.5 %, an early warning that is hardly ever visible, and from 10 %, the jumps an eye could catch (even the largest of them were looked at in December 2026: none shows). When they grow, refine the division of the walls (`FINEST` in `src/bake/recordShade.js`, tighter on dark walls) and bake again. Two rules keep the walls clean: panels side by side share the points of their common side (`sharedOutlines()` in `wallPanels.js`), and a point hidden behind a lintel, a beam or another wall takes the light measured round it on the plane of its face (`lookRound()`), never the black it would get there: that black would run over the wall that is seen.
2. Look at it from at least three directions, more at the least doubt: one from above, one at eye height, one framed like the reference photograph. This holds for everything that is added or corrected (stairs, fences, signs, plants, ground), not only for buildings. Check which way round the pieces are: boards on their edge or lying flat (`plank()` states the upright side, `beam()` only squares the section to the horizon), texts not mirrored, treads and shutters on the right side.
3. Plaster stays clean: the wear of the materials has a ceiling (`WEAR`, `tests/unit/wear.test.js`). No streaks, no stains, no dark panel beside a light one.
4. Windows, doors: use the functions above rather than boxes laid on the wall, otherwise they are not set in it.
5. No tree through a building: `python tools/review/check_plants.py` must find none (trunk in a room, in a wall or under a roof, crown cut by a roof). The canopy survey was computed on the buildings of its day: after a building, a garage or a shelter is added or moved, take the plant out where it is listed (`SHRUBS`, `GARDEN_TREES`, `RECOGNIZED` with type −1 in `src/foliage/gardenShrubs.js`) or run `tools/foliage/survey_canopy.py` again.

### Plausible First — MANDATORY CHECK

A visitor must believe in the place. Every piece has a function that can be seen, and does it:

| Piece | What makes it believable |
|---|---|
| Rockery, retaining wall, boulder | It holds earth: jointed blocks, crossed courses, buried foot, leaning into the bank, earth up to its crest (`ripRap()`, `schistFace()`, `limeWall()` in `stonework.js`, `wallBanks()` in `src/world/wallBanks.js`). No stone scattered at random |
| Rain pipe | Starts in a gutter or an eave, held to the wall, ends in the ground or on a surface; never before a door |
| Little roof (notice board, letter box, shelter) | Falls outwards, its boards lying flat: `plank()` |
| Fence, railing | One kind from end to end of a run |
| Letter box, meter cabinet | `letterBox()`, `meterBox()` (`src/buildings/boxes.js`); no blank plate, no blank paper (`pinned()` in `signBoards.js`) |
| Stones | A textured material (`stone`, `masonry`, `limed`) or flat stones in courses (`squaredRubble()`). No rounded polygons side by side: they read as a tortoise shell |
| Sign with an arrow | Points to what it announces in the real village: read both faces on two panoramas. Never a post or a sign on a road |
| Hydrant, drain, waste container | The shared model: `coatedHydrant()`, `channelDrain()`, `sunkContainer()` |

**What the photographs show stays**, in its real shape. A rectangle of bare stones cut straight in the cement is straight; a stone lying in a real yard lies there too, set in the ground in a believable way. Remove only what no photograph shows, and never "improve" a shape that is real.

### Shutters, Doors and Twins — sizes that agree

- Closed shutters cover their window exactly: the leaves share its width and have its height. Never type the width of a leaf: call `openShutters(e, a, b, foot, top, shade, { sides, fold })`, `glazedShutters()` for a window of `openGlazing()` (both in `src/buildings/facades/helpers.js`) or `windowFrame(…, shutters)` with `true`, `"left"` or `"right"`. `fold: 2` folds two leaves on each other, for a wide bay or where only one side of the window is free.
- Folded back, a leaf stays on its own wall and clear of the next window, door and shutter.
- Garage doors, windows or bays that stand side by side in the same wall have one size, unless a photo shows both in full and different. A door half hidden by a car is not a measurement.

### Stone Corners, Renders and Fixtures on the Walls

- **The same stones turn round a corner.** `joinCorners()` (`src/buildings/stoneCorners.js`) shifts the drawing of each stone wall so that it runs on past the angle. It works only when both walls have the same material and the same shade: two walls, or two joined houses, that are one rubble wall in the photographs get one material and one colour.
- **Renders** (`plaster`, `cleanPlaster`, `roughcast`) read layers 10 (pressed with the float) and 11 (left as thrown) of the ground layers, twice each through `renderCoat()`, so that no tile shows. They are made by `python scripts/bake_relief.py --layers`.
- **Wooden reveals**: `pierceWall()` draws the sides of an opening as wood when their tint is that of wood. Do not line them with a render painted brown.
- **Lanterns** go through `wallLantern()` / `hungLantern()` (`src/buildings/wallLantern.js`): plate, arm, cage and glass in one piece. Look at them from the side: the plate touches the wall.
- **Pipes, boards, lanterns, posts**: nothing hangs in the air. Look along the wall, with the sky behind: no gap between the piece and what carries it. A pipe follows the corner of the wall, held by collars.
- **Lettering**: no comic typeface. Hand-painted or burnt boards use the strokes of `written()` (`scripts/build_signs.py`), joined handwriting its own drawn strokes (`lePariou`).

### Balustrades, Railings and Fences — MANDATORY CHECK

Rows of thin, evenly spaced pieces are what flickers first when the camera moves, and what looks wrong first from close up. Whenever one is drawn, redrawn or corrected:

1. **The shape comes from the photographs of that building**: sawn balusters, hearts cut in boards, plain bars, wires. Count the pieces between two posts on the photo, keep their real width, pitch and thickness. No generic pattern on a house that has another one.
2. **One geometry at every distance.** No panel, texture or simplified row that takes over from afar: it was tried in December 2026 and withdrawn (bars that vanished, visible switch). The temporal anti-aliasing does better on the same geometry: keep it on every profile, in motion too.
3. **Sawn boards go through `sawnBoard(shape)`** (`primitives.js`), never `ExtrudeGeometry` alone. Its texture coordinates run from 0 to 1 over the board, as on a box. With the raw coordinates of the shape, the timber material drew the edge of a board across the upper right quarter of each baluster: the dark cuts seen from close up, dots and dashes from afar.
4. **Nothing coplanar and nothing doubled**: the rails pass above and below the balusters, not through them; no baluster inside a post. A bar thinner than 18 mm is drawn at 18 mm.
5. **Look at it from 2 m, 15 m and 60 m, at rest and while moving**, from the front and at a slant, on pc-high and on a phone profile, then measure the frame time (`tools/perf/profile_bench.py`): a balustrade must not cost more than what it replaces.

The temporal anti-aliasing (`src/shaders/taa.frag.glsl`) relies on two conventions: a material that sways in the wind writes alpha 0 (`sways: true`), everything opaque writes 1; the alpha of its history holds the distance to the camera.

### Reflections of the Panes and Basins

**One water for every basin, fountain, trough and wash-house.** Level water is poured by `stillWater()` (or `trough({ water, spout })`), falling water by `waterJet()`, both in `src/buildings/trough.js`, material `basin`. Never `box("water", …)`, never a tint of its own: a basin that needs another colour has the wrong bottom (`inside`), not the wrong water. The material shows the bottom through dark clear water, faint moving ripples, foam and rings where the jet falls (`spout`: the point of fall, the same as the end of the jet), and mirrors its surroundings. Light computers and phones get the same colours without mirror or ripples. Streams and rivers follow the slope of the ground: they keep the material `water`, a fixed view cannot suit them.

After adding, moving or removing a basin, or changing what stands around one:

1. shade first (`bake_wall_shade.py`), then the views (`bake_pane_views.py`), then `npm run build`: a basin without a view mirrors open sky, even under a roof;
2. look at it from three sides, one low against the light, one from above: the bottom shows, the rings are centred on the jet, no blue sheet, no line across the water;
3. compare it with the other basins side by side, on pc-high and on a phone profile.

On the desktop profiles with `groundLayers`, the windows and the basins mirror small views taken in front of them once and for all: `assets/textures/pane_views.webp` (about 660 views: 256 x 128 in front of the 250 large panes and basins, more than 2 m², 128 x 64 for the others) and `assets/data/pane-views.json` (their places). `assets/textures/pane_depths.webp` holds their distances, smoothed and eight times smaller: it slides the view with the eye without bending it like rubber. Phones and light computers download nothing of it.

- Take them again after a change that shows from the windows (building, tree, ground, sun): `npm run build && python scripts/bake_pane_views.py && npm run build`, about a minute. Always **last**, after the shade: the views show the shaded walls. Old views are not wrong, only old: a pane without a view in front of it mirrors the sky and the mountains.
- **Curtains** are drawn by the shader of the panes (`curtain` in `src/materials/materials.js`), never as geometry behind the glass: nets, tied-back or half curtains, openwork, drapes, or none. Each window draws its style once and its leaves share it (`drawCurtains()` in `src/world/paneViews.js`, stored in `aView.w`). When a photograph shows a net curtain, give the pane the colour `NET_PANE`; coordinates above 1 mean no curtain at all.
- The views are taken with the profile pc-ultra, each image 1024 pixels wide before it is reduced. `recordViews()` sets the levels of the trees, the grass and the shadow maps for each pane, as the loop does for the camera of a visitor: without that the trees were those of the starting camera, dark blurs, and the ground had no grass.
- What stands behind a pane (`roomFragment`) takes little of the sun: a dark room lit like a wall showed the shadow of the eaves as a line across the glass, and a brown band under it. The curtains keep the full light.
- Files: `src/bake/recordViews.js` (views, in the page), `src/world/paneViews.js` (loading, choice of a view per face, shader), `mirrorLightsEnd` and `basinWater` in `src/materials/materials.js`.
- Cost, measured on and off in turn in one page at 2560 x 1440 (RTX 4060 Ti): 0 to 0.04 ms per frame, a pane filling the screen included; 3.8 MB to download (the distance channel is stored without loss: its steps drew lines on the water), 47 MB of video memory. The small views stay small: enlarged, they looked the same behind a window of one metre.

## Photographs over LiDAR — the ground follows what is seen

The LiDAR grid turns steps, low walls and terraces into slopes, swells against the façades and lets a yard run down into the meadow. When a photograph (drone, owner, street panorama, PCRS orthophoto) shows a level floor, a sharp edge or another height, the photograph is right and the ground is corrected:

- `terrainEdits` (`src/world/terrainMath.js`, or one module per place such as `villardYard.js`, `terraceHouseYard.js`, `fountainCorner.js`): polylines `{ width, feather, points: [x, z, height] }`, applied in order, that raise or lower the ground;
- `groundFloors`: level floors that only lower it; `finePatches`: 0.2 m cells where a wall needs a sharp foot. Several patches side by side along a road take the
  same name in the 4th place (a row, see `southRoadPatches`): they then join without blending into the 2 m mesh along the
  sides they share. Their cells must divide 2 m exactly (0.25);
- `tools/review/surfaces.json`: outline of the surface; a paving, a terrace, a parking or a landing stops where it really stops. No path where there are only steps in the grass.

**Where a step of the ground ends.** A wall holds a step only along its own length: at its end, or beside it, the raised ground stands alone as a stretched column, or shows as teeth through the face of the wall. After any edit that raises the ground:

- the border of a raised area runs under the middle of its wall, never along its face, and goes on past the last post as far as the wall does (`yellowLaneHouse.js`);
- at the free end of a wall the ground comes down as a bank: short strips, each a little lower, or a feather of 1.5 m and more on a lawn (`josephGarden.js`, `diamondChalet.js`, `peachChalet.js`), with a grass polygon in `surfaces.json` so that no gravel climbs it;
- look at both ends of the wall at eye height. A column inside a house is not a fault.

A paved floor is level: give it one height, and set the ground a few centimetres under it. Heights and outlines are measured by matching the camera of the photo on known corners of the house. Then regenerate what depends on the ground (surfaces, wall and ground shade, see [mandatory check](#precomputed-lighting--shadows--mandatory-check)).

Things of the day (tyres, cans, bins, crates, tarpaulins, leaning boards, cars) are not modelled: only what makes the place.

**Car parks and other even tarmac.** Lines painted on the ground follow `ground()`; the village mesh has triangles of 2 m, and the survey grids are rounded to 10 cm: over such ground the lines float or sink. Give the tarmac one even surface (`src/world/evenGrounds.js`): outline from the PCRS, terms from `python tools/review/fit_ground.py "x,z x,z ..."`, and a fine patch under all of it. The border of a patch must stay 2 m away from a wall or a step, and never lie on the border of a `roadside*` grid of `metadata.json` (light cracks in the grass).

A terrain edit is either a strip (`{ width, feather, points: [[x, z, level]] }`) or an area (`{ area: [[x, z]], level: (x, z) => y, feather }`).

### Reconstructed Roofs (`src/buildings/roofs.js`, `assets/data/roofs.bin.gz`)

- `addReconstructedRoof()` emits top roof triangles, `0.12 m` underside soffits, `eaves` fascia boards, optional gable purlins, and `emitOrientedStep()` vertical transition quads (`renderedStepWalls` controls plaster vs timber step walls). `pcrsRoofTint` and `pcrsRoofMaterial` override tints/materials from 5 cm PCRS measurements.
- For targeted geometry/step/eave/wallJoin repairs on `roofs.bin.gz` buildings (`#27`, `#29`, `#126`), update `repairReconstructedRoofs()` in `src/buildings/roofs.js` rather than hand-patching binary payloads.
- For full LiDAR/photo roof pipeline regeneration, run `scripts/reconstruct_roofs.py`, `scripts/refine_surveyed_roofs.py`, `scripts/photographed_roofs.py`, and re-pack `assets/data/roofs.bin.gz` + SHA-256 hashes via `scripts/build_assets.py`. Verify roof geometry with `tools/review/audit_steps.py`, `audit_roofs.py`, and `audit_walls.py`.

### Clouds and Their Shadows

`python scripts/bake_sky.py` draws the clouds once (`sky_clouds*.webp`) and the sunlight that passes them (`scripts/cloud-shadow.png`). The shadows are part of the baked sun visibility of the relief, so after any change of the clouds run, in this order: `bake_sky.py`, `build_assets.py --bake-alpine`, `bake_relief.py --relief`, then `check_all.py --bake` (the panes mirror the sky). Keep the quality of the files: below 95 the smooth undersides break up into squares. No cloud may shade the village, whose walls and ground have their own bake: `heap()` leaves 7 km free around it.

### Trees & Forests (`src/foliage/`, `assets/data/trees.bin.gz`)

- `assets/data/trees.bin.gz` encodes `137,346` trees at 6 bytes/record (`Int16 x, z`, `Uint8 h, type`), with their measured crowns in `assets/data/tree-canopy.bin.gz`. `src/workers/forestWorker.js` turns them into species, sizes and tints (`src/foliage/forestLayout.js`), adds the shrubs and garden trees, and fills the forest beyond the survey.
- One tree system for every profile, `src/foliage/bakedTrees.js`: models and views path-traced in Blender (`tools/foliage/`). `quality.bakedTrees` sets the reach of the full models (`near`) and of the light ones (`mid`), impostors beyond, and `half: true` takes images of half the size. `light`, optional, hands the far part of the light models over to the lightest ones (`cast`, those of the shadows): five times bigger on the screen, the two can hardly be told apart. Each level melts into the next pixel by pixel. With `near: 0` the light models come up to the camera and `tree-models-near.bin.gz` is not downloaded: phones, `pc-office` and `pc-low`.
- Wood is drawn from the thickest to the thinnest (`sortWood()`): the trees of a species are drawn by bands of distance, and each band stops at the twigs that cover less than `WOOD_LOST` of a pixel, after they have faded out.
- After `pack_trees.py`, run `python tools/foliage/half_sheets.py` (the `*_half.webp` copies, the stamp of the light bake and the hashes).
- One fruit tree again, 10 minutes: `orchard_textures.py`, `python tools/foliage/orchard_models.py MESHES apple_a apple_b` (**name the trees**, or all are computed), `blender -b --factory-startup -P tools/foliage/bake_trees.py -- impostors VIEWS --meshes MESHES --only 14,15 --spp 64`, `pack_trees.py VIEWS MESHES apple_a apple_b`, `half_sheets.py`. `LIMB` of `bake_trees.py` and `limb` of `bakedTrees.js` move together.
- `RECOGNIZED` and `GARDEN_TREES` take a last number, the height of trunk without a branch. A tree of the survey that is also a garden tree is drawn twice: remove it with type −1. Golden trees of October are types 10 and 11 with a hue of .70 to .78; type 9 is salmon.
- KTX2 was measured on these images and left aside: UASTC weighs 1.2 to 7 times the WebP for 33 to 40 dB, ETC1S weighs the same but falls to 27 to 31 dB. Half-size WebP gives the phones the same saving of video memory for a third of the download.

### Flowers (`src/foliage/flowers.js`, `src/buildings/planting.js`)

- **Planting one:** `plantFlower(kind, x, y, z, { size, yaw, tints, seed, up })` (`up`: the way it grows on a steep bank), or through `pottedFlowers()` and `flowerBox()` (`primitives.js`), `flowerBed()`, `trailingBank()` and `groundCover()` (`flowerBeds.js`). Never a ball, a lozenge or a flat card for a flower. Kinds: `geranium`, `trailing`, `green`, `mum`, `dahlia`, `dahlias` (small heads), `zinnia`, `hollyhock`, `aster`, `daisies`, `heather`, `blades`, `dry`, `rose`, `lavender` (violet, thin arched stems), `lavenderfall` (the same over a wall or out of a planter: it hangs towards its +z, `yaw: Math.atan2(dx, dz)` of the way out; keep its foot 0.7 m from a wall it must not cross), `lavandin` (tall, slender, paler), `lavenderball` (cut back, leaves only), `oleander` (1.5 m, for a pot), `cotoneaster`, `russet`, `greens`, and the vegetables `cabbage`, `leek`, `beet`, `lettuce` (rows: `vegetableRow()` of `kitchenGardens.js`). `y` is the level of the earth, not of the rim of the pot. `tints` are the two colours between which the flowers of the plant vary; leaves keep their own.
- **Which flower where:** read it on the panoramas and the photographs of the owner; a bed is a mass of plants that touch, half a metre apart (lavenders 1 m wide are planted 40 to 50 cm apart, in two rows, alternating with `lavandin` and in uneven sizes: further apart they read as separate fans). No flowers scattered in the lawns.
- **Fallen leaves.** On a road or a terrace, a drift of leaves is made of real curled leaves: `fallenLeaves()` (`src/buildings/fallenLeaves.js`), dense in the angle of a wall, ragged towards the street, half of them brown (`leafDrift()` of `lawnWall.js`). They look the same from any distance. The carpet of `leafFall.glsl` is for the grass and the gravel under a tree: `deadLeaves()` draws its leaves one by one as far as about 30 m, then their mean in mottled drifts. Never an even coloured band, which reads as an orange stain from 10 m; look at it from 10, 20 and 40 m at eye height.
- **Changing a model:** `flower_textures.py` (leaves and petals, painted) → `blender -b --factory-startup -P tools/foliage/bake_flowers.py -- look OUT --textures DIR` to judge it → `… -- bake OUT` (light inside the plant; `--only 3,4` for some models) → `pack_flowers.py OUT` → `half_sheets.py`. Inside a model, take random numbers per flower with `own()`: the three levels must hold the same flowers.
- **`quality.flowers`:** `near`, metres up to which petals are curved (the curve is smaller than a pixel beyond); `mid`, up to which each petal is drawn; `half`, images of half the size. `near: 0` does not download `flower-models-near.bin.gz`.
- After adding or moving plants: `python tools/review/check_all.py --bake` (their share of the sky and their shadows come from the bakes).

### Mountains, Terrain & Snowy Peaks (`src/world/`, `src/shaders/`)

- **Grids & Math:** `assets/terrain/terrain.*.bin.gz` stores 11 Stage 1 grids (`far` at ~90 m step, `mid`, `core`, `village`, `surfaceVillage`, `surfaceCore`, `cross`, `stone`, `chapel`, `home`, `crossDetail`) and Stage 2 `terrain.roadside.bin.gz` in gzipped lossless 2-plane `grad` encoding (decompressed via native `DecompressionStream('gzip')` in `src/world/fetchBinary.js`); `surfaceCore` and `surfaceVillage` carry `pooledFrom` flight ceiling metadata (rebuilt 1:1 from frozen `Feissons-sur-Salins.html` via `--rebuild-surfaces`). `src/world/terrainMath.js` (`decodeGradBytes`, `sampleGrid`, `ground`, `villageGround`, `roadsideGround`) evaluates elevations; `src/world/edits.js` (`applyTerrainEdits`, `addDerivedTerrainPatches`) applies survey grading.
- **Terrain Meshes & Shaders:** `src/world/terrain.js` (`addTerrain`, `addRoadsideTerrainStage2`) builds nested terrain patches and uploads `wide_patches.webp`, `meadowTone.webp`, `land*.webp`, `terrain_micro_relief.webp`, and `alpine_{core,mid,far}.webp`. Snowy peaks (elevation/slope snow accumulation), alpine rock/scree, valley AO, and pre-raymarched fixed-sun mountain shadows are shaded in `src/shaders/terrainDecl.glsl`, `src/shaders/terrainFrag.glsl`, and `src/shaders/terrainFar.glsl`. `terrainMaterial()` samples `tAlpineShade` per vertex (`vAlpineShade`), reads the ground sun-visibility atlas (`alpineBakedSun()`, [`src/world/sunBake.js`](../src/world/sunBake.js)) with one fetch per pixel, lets the fine bake pages replace `tAlpineShade` (desktops add the `near` and `mid` shadow clipmap levels around the camera), and remaps `tMicroAO` (`smoothstep(0.66, 0.86, ...)`) so sunlit village meadows never double-shade, while `terrainFarMaterial()` matches `tValleyAo` on outer rings.
- **Meadows, Grass & Roads:** colours are matched to the Street View panoramas (ground level) and the drone photos (from above): `tools/review/pairs.py` and `tools/review/drone.py` render the same views, and the median grass/road colours of both should stay close. The near terrain packs four 2.38 m detail layers into one runtime texture (`groundDetailTexture()`, read by `groundGrains()` in `src/shaders/asphalt.glsl`): R asphalt grain, G meadow blades from `assets/textures/grass_blades.webp`, B gravel pebbles, A dead-blade patches. `terrainFrag.glsl` samples it once more 9x coarser for tussocks, tints the sward by view angle (green at grazing angles, olive and paler from above, as on the photos; `terrainFar.glsl` matches it) and thresholds the 0.25-1 m road masks into crisp carriageway edges frayed by the tussocks. The near terrain fragment shader is at the 16-texture-unit limit (the `near`/`mid` shadow maps, IBL, sun bake): add a layer to an existing texture rather than a new sampler.
- **Forest floor & 3D grass blades:** the IGN forest polygons (land mask R) also take in clearings, edges and open woods (La Salette sits on one), so the forest floor in `terrainFrag.glsl` / `terrainFar.glsl` is a mossier, darker sward of the local meadow green with needle-litter patches, darkening with distance (`woodsAway`, 120–900 m) to the deep green of forests seen from the drone; there is no brown band between meadow and forest. On profiles with `grassBlades` (pc-high), [`src/foliage/grass.js`](../src/foliage/grass.js) draws 3D blades around a camera less than 32 m above the ground (they shrink from 22 m up). A bake around the camera (terrain colour and blade cover from the terrain's `TERRAIN_ALBEDO_BAKE` variant, height and normal, blockers seen from below; at most 1536²) is redone every 12 m; the baked cover thins the blades (forest floor ≈ 45 %, none on roads, rock, snow, the cupule grove or under buildings). The blades hold no memory: [`src/shaders/grassBlade.vert.glsl`](../src/shaders/grassBlade.vert.glsl) draws each one from its number, in sectors of 10 m fixed in the world and culled against the camera's side planes. All of them stand up to `full` metres, then as 1/distance while they widen, to about two pixels, up to `radius` (130 m on pc-ultra, 90 m on pc-high, 45 m on pc-mid): seven vertices within 26 m, one triangle beyond. **The blades must stay visible to the far end of a meadow, seen from 1 m above the ground: never go back to a lawn that is only a texture beyond a few metres.** Before changing a height, a width or a density, compare the old and the new version at 1 m, 2 m and 6 m above the ground as well as with the panoramas, taken at 2.5 m. Blades do not cast shadows (the precomputed shadows do not change) and are lit like the ground (sun bake, clipmap levels, valley shade). While they are drawn the render loop keeps producing frames for the wind (`keepAnimating` in `src/core/loop.js`). Whole frames measured at 2560x1440 on an RTX 4060 Ti: median 7.6 ms on pc-high (99 % of the frames under 9.5), 10.0 ms on pc-ultra (99 % under 11.7). On `phone-ultra` the blades are fewer but 1.5 times broader (`broad`), over a ground that takes their green within 70 m; all the light profiles get the tussocks and parcels of the meadows from `terrainFrag.glsl` (`tufts`, `parcel`) without any extra texture: phones have no unit to spare, see `tools/review/shader_faults.js`.
- **Steep banks between the houses are turf.** `terrainFrag.glsl` paints rock on steep ground only outside the village (`cliffs`, `villageBanks`): inside, it was a pale grey haze over the grass. A real outcrop there is geometry (`schistFace()`), not a tint of the ground. The tall unmown grass of the banks (`unmown`) follows the same `villageBanks`, as the coarse map of the ground leaves the grass out along the roads.
- **Clearings:** `python scripts/clear_forest_mask.py` takes the forest out of `landCore.webp` and `landVillage.webp` where the IGN LiDAR HD sees no canopy over 2 m, otherwise the dark forest floor shows as a plate without a tree in the meadows. Run it again after replacing one of these masks.
- **What grows in the meadows (`src/foliage/grass.js`), read on the panoramas of October 2024:** dense grass of uneven height (5 to 25 cm), most of it in tufts that share their height, tone and lean, dandelions, plantains and clover as rosettes of broad leaves, tall grass mixed with straw only along roads, tracks and thickets, dead leaves lying in drifts. No flowers, and nothing tall on the lawns of the Maison du Villard (`away`). All of it is the same seven-vertex blade, reshaped in the vertex shader: a new plant costs no geometry. The verge is read in the smaller levels of the baked cover (`verge`). Compare with the panoramas at the same place before changing a height or a colour.
- **Mountains (37 km around the village):** their crests, colours and fine relief come from the IGN (RGE ALTI, BD ORTHO, Licence Ouverte 2.0), kept in `../Feissons-3D-external-data/ortho-ign/`. To rebuild everything: `fetch_ortho.py`, `refine_far_grid.py` (crests of the `far` grid), `build_assets.py --bake-alpine`, `bake_relief.py --relief`, `bake_ortho.py`. The photographs were taken on a summer morning: their light is divided out and October put in (tan pastures, russet woods), measured on the panoramas.
- **Re-baking Alpine Maps:** Run `python scripts/build_assets.py --bake-alpine` after modifying the `far`/`mid`/`core` elevation grids or the sun (keep `alpine_*.webp` at `q=88`; mandatory, enforced by `npm test`, see [Precomputed Lighting & Shadows](#precomputed-lighting--shadows--mandatory-check)), and `python scripts/bake_meadow_photo.py` for the tone of the village meadows (brightness, dryness, share of the drone photograph; needs `../Feissons-3D-external-data/`). The species, hue and brightness of the meadow trees come from the same photograph: `python tools/foliage/photo_trees.py`.

### Roads & Surfaces (`tools/review/surfaces.py`, `src/world/transport.js`)

- Road surfaces and wear masks are authored in `tools/review/surfaces.json` and baked into `assets/textures/ignRoadCore.webp`, `ignRoadVillage.webp`, `roadDetailAtlas.webp`, and `roadDetailIndex.webp` over `villageSurfaceBox = [-480, -360, 410, 450]`.
- `surfaces.py` ends by fitting the traces to the Savoie PCRS 5 cm photo (`tools/review/fit_surfaces.py`): it moves the road edges onto the photographed ones, adds the driveways that touch the network and opens the grass strip between the wheel tracks. The photo is only measured, never shipped: its licence is not stated. The trace is kept under tree crowns and for vegetable gardens.
- `surfaces.py` takes roads and gravel off the banks (slope above 0.5, wider than 1.2 m) read in `tools/review/steep_ground.webp`. After any change of the relief: `npm run build`, `python tools/review/steep_ground.py`, then `surfaces.py`. A polygon that really lies on a slope (broken stone) carries `"steep": true`.
- `python tools/review/road_lanes.py` (after `surfaces.py`, on a fresh `dist/`) writes `assets/textures/road_lanes.webp`: place across and along each lane, and the slope of the coat without the waves that the LiDAR leaves every 4 m. `alongLane()` in `src/shaders/asphalt.glsl` draws wheel tracks, streaks and lengthwise cracks with it on the rich profiles. Run it again when a lane has moved or the relief under one has changed.
- `surfaces.py` lays bare earth where `ground_sky.webp` sees hardly any sky. After a building was moved or removed, bake first (`check_all.py --bake`), then run `surfaces.py` again: a stale sky map leaves a patch of earth where the old wall stood.
- After editing surface masks or `src/shaders/asphalt.glsl`, run `python tools/review/surfaces.py --check --target dist/` (or rebuild textures with `surfaces.py` and re-pack). Road markings, paths, water channels, and bridges are instantiated in `src/world/transport.js` (`addTransport`).

### Heritage, Landmarks & Geographic Labels (`src/buildings/landmarks/`, `src/world/labels.js`)

- Iconic landmarks are modularized under `src/buildings/landmarks/`: `church.js`, `villardChapel.js`, `civic.js`, `longFarm.js`, `josephBarn.js`, `surveyHouse.js`, `lodging.js`, `roadside.js`, `heritage.js` (covered basins, oven, sign of the cupule stone), `belvedere.js` (Croix de Feissons, its orientation table and guard), and `houses.js`. The Pierre à Cupules is `src/buildings/cupuleStone.js`.
- Pictures drawn offline for them: `python scripts/bake_cupules.py` (relief and skin of the stone) and `python scripts/bake_orientation_table.py` (enamelled plate, its panorama and map computed from the terrain model). Run them again only when their script or the relief changes.
- Chain-link or crimped mesh: `wireMesh()` (`src/buildings/wireMesh.js`), one ribbon whose wires are computed per pixel. Ground laid inside an outline: `groundPolygon()`.
- To add or adjust geographic toponyms (`places` and `peaks`), update `toponyms` in `assets/data/metadata.json`; `setupGeographicLabels()` (`src/world/labels.js`) projects coordinates onto `#geographic-labels` with terrain line-of-sight occlusion (`terrainVisible()`).

## Tuning Performance

### Quality Profiles & Adaptive Governor (`src/core/quality.js`, `src/core/loop.js`)

Edit `qualityProfiles` (`pc-ultra`, `pc-high`, `pc-mid`, `pc-office`, `pc-low`, `phone-ultra`, `phone-high`, `phone-mid`, `phone-low`, with `desktop -> pc-high` and `mobile -> phone-low` aliases), `QUALITY_LADDERS` and `GOVERNOR_BUDGETS` to tune per-tier budgets. `pc-high` is the reference look: its values must not change when other tiers are tuned. `pc-ultra` spreads it further (full tree models to 76 m and light ones to 280 m, a denser forest, grass out to 130 m). `phone-ultra` is independent of `pc-high`: its values are written out, and it takes none of the desktop-only `groundLayers`, and its trees use the images of half the size (`bakedTrees.half`), so phones download none of the desktop textures. `?qset={"treeFar":6000}` overrides individual profile fields for experiments (unlocked tier, no persistence).

- **GPU Classification & Runtime Governor:** on desktops `classifyDesktop()` scores the WebGL `UNMASKED_RENDERER` string with `gpuScore()` ([`src/core/gpuTier.js`](../src/core/gpuTier.js): regex tables per vendor, laptop parts before desktop parts, ≈ 3DMark Time Spy Graphics / 1000, Firefox `", or similar"` buckets, masked `Apple GPU`, software renderers), divides it by a pixel factor `clamp((screen px × min(dpr, 1.65)² / 1920×1080)^0.75, 0.6, 2.2)` and maps the result to `pc-ultra` (≥ 12), `pc-high` (≥ 5.5), `pc-mid` (≥ 2.4), `pc-office` (≥ 0.9) or `pc-low`; an unknown string gets `pc-office` and lets the governor correct it. A software rasteriser (`isSoftwareRenderer()`: SwiftShader, WARP / Microsoft Basic Render Driver, llvmpipe) gets `pc-low` and a notice on the loading screen and in a dismissible toast asking to turn hardware acceleration on: the scene runs at about 0.5 fps there whatever the profile (≈ 4 M triangles, 3.8 M of them terrain). Phones keep the family regexes of `classifyMobile()` (`Adreno <= 649`, `Mali-G5x/G68/T*`, `Xclipse 5xx`, older PowerVR → `phone-low`; `Adreno 65x–73x`, `Mali-G77/78/610/710`, `Xclipse 920` → `phone-mid`; `Adreno 74x+`, Immortalis, `Mali-G715+`, `Xclipse 940/950` → `phone-high`), and `deviceMemory <= 4` → `phone-low` (ignored under Brave, which randomises `deviceMemory` and `hardwareConcurrency` per site: a 16 GB Find X9 Ultra reads 4 GB and 4 cores on one site). `gpuScore()` also scores phone GPUs (3DMark Wild Life Extreme peak / 2600, the M1/M2 ratio between the two benchmarks): from `MOBILE_TIER_SCORES` 2.5 (Adreno 830/840, Immortalis-G925, Mali-G1-Ultra) a `phone-high` GPU gets `phone-ultra` when `deviceMemory` is 8 (the most Chrome reports) or unknown, and GPUs no regex names (Mali-G1, PowerVR DXT) are placed by score (`phone-high` ≥ 1, `phone-mid` ≥ 0.4). Calibration: an Adreno 840 (Find X9 Ultra) runs `pc-high` flights at the 60 fps cap with the dynamic resolution at 0.98. **Masked GPUs:** when the renderer string names no GPU (`rendererNeedsProbe()`: Brave since 1.93 reports `Brave` and empties the WebGPU adapter info, Firefox with resistFingerprinting, an unknown string, and on phones Safari's `Apple GPU`), `resolveAutoQuality()` runs `probeGpu()` ([`src/core/gpuProbe.js`](../src/core/gpuProbe.js)) on the scene's context before choosing: one instanced draw of ≈ 73 k-triangle grids and one of blended full-screen layers of a 4-texture shader, each grown until a batch takes ≥ 14 ms and timed with a 1-pixel `readPixels`, then 600 ms of warm-up load (phone GPUs raise their clock under load: an Adreno 840 measured 0.9 then 2.6 Gtri/s in successive cold runs) and two alternating rounds, best batch counting (≈ 0.8 s); `probeScore()` maps `geometry^0.7 × fill^0.3` (the scene is geometry-bound on phones, and the Adreno's fill rate jumps between two levels from one load to another) to the `gpuTier` scale by log interpolation between `PROBE_REFERENCES` (median of five Adreno 642L loads → 0.27, Adreno 840 / Find X9 Ultra in Brave → 3.0, RTX 4060 Ti → 13.4). The first three visits each measure and the best result counts, then it is reused for 30 days (`localStorage["feissons-gpu-probe"]`, key: renderer, user agent, screen; the score is recomputed from the kept rates, so a new calibration applies at once) and shown in `diagnostics().detection.probe`; the probe saves and restores the WebGL state it changes (three.js's `renderer.resetState()` would also drop the reversed depth set up at creation and fog the whole scene). `?bench` records `machine.probe` on every device, to recalibrate `PROBE_REFERENCES` against named GPUs. `createQualityGovernor()` tracks a rolling EMA of continuous frame intervals and heavy still `renderCpuMs` (ignoring warmup, idle gaps, and hidden-tab pauses), stepping down once the EMA passes its tier's budget (`GOVERNOR_BUDGETS`: 26 ms ≈ 38 fps for `pc-ultra`, `pc-high` and `phone-ultra`; 35 ms ≈ 29 fps for `phone-high` and `phone-mid`, which aim for 30 fps or more), along `QUALITY_LADDERS` (`pc-ultra -> pc-high -> pc-mid -> pc-office -> pc-low`, `phone-ultra -> phone-high -> phone-mid -> phone-low`, skipping tiers whose settings are identical) via `applyQualityProfile()` (which also removes fields the new tier lacks, such as `fineShadowMapSize`), `post.syncQuality()`, `treeSystem.syncQuality()`, `resizeShadowMap()`, and `loop.resize()`. Each step is recorded in `localStorage["feissons-quality-fallback"]` for the same renderer string; once two separate sessions have stepped down, later visits start at the higher of the two tiers reached (two-day expiry; only a tier that lasted a minute is recorded). The governor climbs back, one tier at a time and never above the profile of the page, after 8 s of movement under 19 ms per frame; a climb that fails doubles the wait. Without that, another program using the GPU for a second or two (a bake, for one) left a fast PC in `pc-mid`, without grass blades, for a month. Explicit `?quality=` locks the tier (`qualityLocked: true` in `diagnostics()`), and `diagnostics().detection` shows the score, pixel factor and remembered tier.
- **Measuring:** `python tools/perf/profile_bench.py dist/ --profiles pc-high,pc-mid,pc-office,pc-low` (headless, GPU timer queries per pass, `--angle swiftshader`, `--cpu-throttle 2`, still captures with `--out`) and, on the target machine itself, the in-app `?bench` (see the [User Guide](user-guide.md)). On a fast desktop GPU the frame is bound by the page's draw submission, so timer queries include idle gaps: compare profiles with each other, do not read the iGPU estimate as a frame rate.
- **Dynamic DPR & Motion Scaling:** `loop.js` watches `matchMedia(\`(resolution: ${window.devicePixelRatio}dppx)\`)` (re-arming on change) to call `resize()` when monitor DPI changes, alongside `pixelRatio` (DPR cap), `motionScale` (`[start, lowest, highest]`), `motionFloor`, and `MOTION_HOLD = 180 ms`.
- **Shadows & Filtering:** `shadowMapSize` (village cascade, `2048`–`4096`), the shadow clipmap levels `detailShadowMapSize` + `nearShadowHalf` (`1024`–`4096`, ±24–40 m), `midShadowMapSize` + `midShadowHalf` (`1024`–`4096`, ±96–160 m) and, on pc-ultra / pc-high, `fineShadowMapSize` + `fineShadowHalf` (`2048`, ±12 m), `wideShadowMapSize` (`2048`), `detailShadowFollow` (`"continuous"` on pc-ultra / pc-high / pc-mid, `"still"` on pc-office, pc-low and phones: the clipmap levels are only re-rendered once the camera stops, and the shadow lookups use a single PCF tap during motion), `sunBakeSize` (ground sun-visibility atlas, `[8192, 4096]` or `[4096, 4096]`), and `anisotropy` (`2`–`16`). See [Precomputed Lighting & Shadows](#precomputed-lighting--shadows--mandatory-check).
- **LOD & Culling Thresholds:** `bakedTrees` (`near`, `light`, `mid`, `forestStep`, `half`), `leafTufts` (`density`, `size`, `plain`), `treeFade` (`[min, max]`), `treeFar` (`5000`–`10000`), `forestRadius`, `contextBuildingsEnabled`, `contextBuildingsDistance`, and `contextBuildingsShadow`.
- **Shader, AA & Memory Flags:** `terrainShaderMode` (`"full"` vs `"fast"` using `wide_patches.webp`), `groundLayers` (tiling layers and carved relief on the ground, walls and roofs), `grassBlades` (`{ radius, density, full, height, fall }`), `leafLitter` (how many fallen beech leaves lie around the cupule stone, `src/foliage/leafLitter.js`), `aaMode` (`"taa"` / `"msaa4"` / `"smaa"` / `"fxaa"`), `motionAaMode` (`"taa"` / `"smaa"` / `"fxaa"` / `"none"`), `gtaoEnabled`, `contactShadowsEnabled`, and `releaseCpuCopies` (`true` on mobile to drop JS geometry/image arrays after GPU upload).

### What a Vertex Hands Over

Measured on the RTX 4060 Ti (24 December 2026): the trees around the camera cost 5 to 7 ms of a 12 ms frame, and neither their pixels (a sixteenth of the pixels only saved a fifth) nor the arithmetic of the vertex shader (no change without the wind, the tints and the light of the valley) made that cost. The varyings did: thirty numbers per vertex, half of them the same for the whole tree. Sent as three packed integers, the same picture costs half as much. So, in any shader with many vertices:

- what belongs to a whole instance goes in `flat` integers, eight bits per value (`treePack()` in `bakedTree.glsl`, `treeUnpack()` in the fragment shader);
- what can be found again from another varying is not sent: `vWorld` is a macro over `vViewPosition` in every `alpineMaterial()`, and the three maps of a surface share `vMapUv` (`leanVaryings()`);
- count triangles smaller than a pixel before anything else: they are paid in full and show nothing.

To find where a frame goes, hide one family of meshes at a time and compare the GPU timer frame by frame, then do it again at a quarter of the resolution: what does not get cheaper is vertex work.

### Fewer Vertices, Same Picture

- **Ground** (`src/world/groundThinning.js`): the grids of the village keep their small triangles only where the ground
  bends. Limits: 4 mm of height, 0.014 on the normal, 8 m at most per triangle. Borders and holes keep every point, so
  neighbouring meshes still meet. `tests/unit/groundThinning.test.js` checks area, cracks and distance to the surface.
- **Buildings** (`Welder` in `src/buildings/batch.js`): corners with the same place, uv and colour, and the same normal to
  a quarter of a degree, are one vertex. Never compare normals bit by bit: the two halves of a flat quad differ by a rounding.
- **On the card** (`packed()`): normals on 16 bits, colours in half floats, put in place by `commitGeometry()`. Before
  that call the attributes are plain `Float32Array`s; after it, read them with `getX()` only.
- The stored shade is one value per vertex: any change here needs `check_all.py --bake`.
- Measure with `tools/perf/ab_compare.py`, whose last columns tell the change of the picture from its own noise
  (grass moves with the wind from one frame to the next).

### Proof That the Ground Is Drawn (`src/world/groundCheck.js`)

The shader of the ground is the longest of the scene and reads 14 textures out of the 16 a stage may have. **Since version
161, Chrome counts the textures a shader declares, whether it reads them or not**, and refuses the shader above 16: "total
sampler count is above the per-stage limit". The ground declared 18, four of them unused; from 24 December 2026 it was missing
on an up-to-date phone, for this version and for 1.0.0 alike, while older browsers went on drawing it.

- **Declare only what the variant reads** (`terrainDecl.glsl`): a `uniform sampler2D` goes inside the `#ifdef` of the code that
  uses it. `check_all.py` counts them on six profiles as Chrome 161 does (`tools/review/shader_faults.js`) and fails above 16,
  whatever the version of the browser of the machine. The three shadow maps and the environment map count too. The same script
  reports any program that does not compile: Three.js keeps silent about them (`checkShaderErrors` is off).
- **Safety net**: at the end of the loading, `groundProbe()` draws the ground in a 16 x 16 target with the lights of the scene
  and reads it back; if it is empty, `ensureGround()` tries `simplerGrounds` (`terrain.js`) in turn: without the shadow maps that
  follow the camera, the light shader of the other phones, the shader of the far relief (blurred roads, no detail).
- **On the device**: open the page with `?debug=ground`. It draws the ground with one part of its shader removed at a time and
  writes the result and the messages of the driver on the page; a screenshot tells what is refused.

### Workers & Asset Baking (`src/workers/workerPool.js`, `scripts/build_assets.py`)

- `getWorkerPool()` spawns `2–3` `terrainWorker.js` instances (`cores >= 6 ? 3 : 2`) plus `1` dedicated `forestWorker.js` and transfers vertex/matrix `ArrayBuffer`s zero-copy via `Transferable` lists.
- `scripts/build_assets.py` controls WebP compression (`ALBEDO_WEBP_QUALITY = 87`, `MEADOW_WEBP_QUALITY = 90`, `alpine_*.webp` `q=88`), deterministic `.bin.gz` packing, SHA-256 `assetHashes` generation in `assets/data/metadata.json`, and enforces lean `dist/` disk (`<= 150 MB`) and download budgets (`WIRE_BUDGETS`: 125 MB for the desktop profiles with `groundLayers`, 45 MB for the others) via `--audit-dist`.

## Tuning Graphics & Visuals

### Custom Shaders & `alpineMaterial()` (`src/shaders/`, `src/materials/materials.js`)

- `alpineMaterial(MaterialCtor, options, customization)` injects `skyHorizon.glsl` + `haze.glsl` atmospheric scattering (`atmosphere(outgoingLight)`) and world-space `vWorld` coordinates via `onBeforeCompile`. Use its extension hooks (`vertex`, `transform`, `declarations`, `normalMaps`, `fragment`, `colorFragment`, `alphaTestChunk`, `lightsEnd`, `uniforms`, `key`) rather than editing Three.js shader source directly.
- Modify `src/shaders/skyHorizon.glsl`, `src/shaders/haze.glsl`, and `src/shaders/sky.frag.glsl` together: `hazeColor()` renders pure alpine blue valley haze (`vec3(0.285, 0.408, 0.558)` + `pow(sundot, 5.0) * 0.64`) for `r < 25 km` and blends across `max(distRamp, farEdge)` (`25..44 km`) into `skyHorizonBase()` (`lavender = (0.285, 0.365, 0.62)`, `zenith = (0.065, 0.215, 0.485)`, `peach` solar glow) for a seamless sky-to-terrain horizon.

### Photoreal Desktop Tier (`pc-mid` and up)

- **Ground layers (`src/core/textureArray.js`, `src/shaders/groundTones.glsl`):** six 1024² tiling layers in one `DataArrayTexture` (a single texture unit): micro relief, large-scale tones, rock, canopy, painted sward, roughcast wall. The far terrain also reads `relief_{far,mid}.webp` (relief finer than the mesh, with its sun visibility).
- **Walls, wood and roofs:** `surfaceDetail(kind)` in `materials.js` maps those layers on buildings (`plaster`, `cleanPlaster`, `timber`, `mineral`, `roof`) and adds the warm light bounced by the sunlit meadows (`surfaceBounce`), without which shaded walls turn blue. The colours of the Villard house are measured on the drone photos (`DJI_0134`: sunlit plaster 226 217 211, shaded 148 136 132, sunlit wood 111 52 35, sRGB). Its plaster is clean: no stains or drips.
- **Trees (`src/foliage/bakedTrees.js`):** meshes with path-traced foliage cards near the camera, hemi-octahedral impostors beyond.
- **Fruit trees (`tools/foliage/orchard_models.py`, `orchard_textures.py`):** two cherry and two apple trees of late October, grown year after year (light, shedding, pipe model, bending under load), with painted bark and leaves. They are species 12 to 15 of `TREE_SPECIES`, types 5 (cherry) and 6 (apple) in `gardenShrubs.js`; a bare tree (type 3) under 9.5 m with a wide crown becomes one of them, slender and taller ones an ash with its last leaves (species 10). Their wood is dark on the trunk and silver only on top of the limbs (`tone`): white patches read as birch. Shoots thinner than a pixel are widened to one pixel and dithered by their real share (`treeMesh.vert.glsl`). To redo them (about 6 minutes, Blender with an OptiX GPU): `python tools/foliage/orchard_textures.py`, `python tools/foliage/orchard_models.py MESH_DIR`, `blender -b --factory-startup -P tools/foliage/bake_trees.py -- impostors IMP_DIR --meshes MESH_DIR --only 12,13,14,15 --spp 64`, `python tools/foliage/pack_trees.py IMP_DIR MESH_DIR cherry_a cherry_b apple_a apple_b`, `python tools/foliage/half_sheets.py`, then `npm run build`. `bake_trees.py -- look OUT_DIR --meshes MESH_DIR --only 12` renders close views to judge a model. `tree-models.bin.gz` stores every tree as the steps from one value to the next (`steps()` / `readSteps()`), and the page finds the normals of the trees from their surface (`surfaceNormals()`).
- **Hedges, bushes, creepers (`src/foliage/leafCover.js`, `tools/foliage/hedge_leaves.py`):** volumes of the batch `hedge`, clothed with tufts of leaves on every profile: 190 per square metre on the desktop ones, 78 larger ones without relief, from a sheet of half the size, on the light ones (`quality.leafTufts`). Their normals are rounded (`roundNormals()` in `batch.js`): flat faces lit one by one drew squares. The sheet of leaves holds data, not a colour (light, share turned to autumn, wood): `leafMaterial()` mixes it with the colour given to the volume, and a colour with more red than about .62 of its green turns, leaf by leaf, to the yellow and copper of October. The volume stays underneath, lighter than its leaves, and casts the shadow. To redo the sheet: `python tools/foliage/hedge_leaves.py`.
- **Moss (batch `moss`, `src/materials/materials.js`):** on old walls, sheets, posts and crosses, in its vertex colour. Cushions of a few centimetres drawn by the shader, on every profile, without a texture. A vertex colour that runs to black at the border of a mat lets the material eat it away, cushion by cushion: no straight edge (`mossyCrest()` in `josephSurroundings.js`, `mossMat()` in `bendFarm.js`). Never use the batch `hedge` for moss: it draws leaves.
- **Trees of sprays (`tools/foliage/wild_models.py`, `wild_textures.py`):** Scots pine (type 7), beech in its copper leaves (type 8) and weeping willow (type 4), species 11 and 16 to 19; the broadleaves of the lanes and hedges (type 1), ash, silver birch, walnut and sycamore maple, species 3 to 6; hazel, the bush of every thicket (species 9); ash with its last leaves (type 3, species 10); spruces (type 0, species 0 to 2) and larches (species 7, 8), built by `conifer()`: whorls of boughs, each with its comb of side branches. `tree_models.py` only lists the species. The wood grows as that of the fruit trees; the last shoots carry cards painted with a whole spray (needles, a twig with its leaves, a length of hanging willow). Their colours are the real ones, bark apart from leaves: the leaves of species 3 to 10 are painted light and take their autumn tone from `hue`, their bark never does. Needles have three rules of their own: a low specular in Blender (a flat card would mirror the sun in whole white plates), no widening of their alpha in the mips (`needles: true` in `GROWN`: closed, a spray looks like a holly leaf), and small shoots kept at their size in the light levels of a spire (`fine`). `gain` of `TREE_SPECIES` brings the leaves of the impostors to the light of the meshes: measure it again after a bake (same tree, `uTreeLod` set to mesh then impostor, mean of the crown within 10 %, over a dozen trees of each species: one tree alone varies by a factor of two). `reach` shortens the near and light meshes of the heavy species. A shrub taller than 4.2 m is drawn as a young tree: a stretched hazel would have leaves as long as a hand. `SPECIES_STEP` leaves room for 32 species. To redo them: the steps of the fruit trees with `wild_textures.py OUT_DIR [kinds]` for the pictures (`--textures OUT_DIR` makes Blender read them there) and `--only` with the numbers of the species. No tree is built by hand in `src/buildings`: a tree of a landmark goes to `GARDEN_TREES` with its type.
- **Temporal AA (`src/shaders/taa.frag.glsl`):** jittered frames reprojected by depth, 48 of them accumulated once the camera stops. On every profile, at rest and in motion (without half-float targets: MSAA or SMAA, then FXAA); it costs 0.1 to 0.2 ms more than none on a RTX 4060 Ti and halves the shimmer of balusters and edges on the light profiles. What sways in the wind writes alpha 0 (`sways: true`); `post.settle()` gives the final image at once (captures).
- **Colour (`src/shaders/postFinal.frag.glsl`, exposure in `postprocessing.js`):** the AgX look is fitted on the drone photos' luminance percentiles. It applies to every profile: check a phone tier too after touching it.

### Shade: the same on walls, wood and ground

A wall in the shade and the ground at its foot must lose the same share of light, or the picture looks fake. Ratios of
displayed luminance (sRGB decoded), read on the owner's drone photos and on those of the church:

| Pair | Photos | Village (26 views, `pc-high`) |
| :--- | :--- | :--- |
| Pale render, sun ÷ shade | 4 to 8 | 4.9 |
| Boards, sun ÷ shade | 5 to 12 | 8.0 |
| Grass, sun ÷ shade | 6 to 16 | 8.9 |
| Pale wall ÷ grass, both in the shade | 4.7 to 9 | 5.1 |

- `wallShade` and `surfaceBounce` (`materials.js`) set the light of the walls in the shade; `toe` (`postFinal.frag.glsl`) sets how
  deep the darkest tones go, on every material at once. To lighten or darken the shade, change `toe`, never the walls alone.
- What eaves and balconies send back is already in the baked share of the sky (`recordShade.js`). Adding light under them
  counts it twice.
- After a change: the Maison du Villard framed as on the owner's photo, the house below it from above, the church and the town
  hall, then the light profiles, whose walls have their own path (`plainUnderside`). Then bake the pane views again.
- Reference for the sun against the shade: the owner's sunny photographs of Christmas 2026 (one render, two sides: 4.9 and 5.0),
  not the street panoramas, whose exposure wanders.

### PBR Materials & Analytic Vertex AO (`src/materials/materials.js`, `src/buildings/architectureAO.js`)

- All 10 architectural `ALBEDO_TYPES` (`plaster`, `stone`, `block`, `timber`, `freshTimber`, `zinc`, `slate`, `asphalt`, `dirt`, `sandstone`) load `{type}_albedo.webp` (`SRGBColorSpace`), `{type}_normal.webp` (`NoColorSpace`), and `{type}_roughness.webp` (`NoColorSpace`). Adjust `normalScale` and `roughness` in `materials()`.
- `glass`, `balustradeGlass`, and `homeGlass` use `MeshPhysicalMaterial` (`roughness: 0.06`, `ior: 1.52`) plus `glassFragment` / `glassLightsEnd` Fresnel sunset reflections.
- `bakeArchitectureAO()` (`src/buildings/architectureAO.js`) pre-bakes ground contact (`0–0.5 m`), under-eave/balcony/loggia (`0–0.7 m`), and re-entrant corner ambient occlusion directly into `Batch` vertex colors.

### Environment IBL, Lighting, Sky & Post-Processing

- **IBL (`src/world/environment.js`):** `captureEnvironment()` renders the sky and distant alpine terrain into a `256` cubemap via `CubeCamera` + `PMREMGenerator` and sets `scene.environment` (`environmentIntensity: 0.86`).
- **Lighting, Flights & Sky (`src/world/lighting.js`, `src/world/sunBake.js`, `src/world/sky.js`, `src/core/flights.js`, `src/ui/chrome.js`):** `makeLighting()` configures `HemisphereLight` (`0.16`), the `DirectionalLight` sun (`3.35`), `AmbientLight` (`0.03`) and the fixed-direction shadow cascades (village, wide, and the camera-centred clipmap levels; see [Precomputed Lighting & Shadows](#precomputed-lighting--shadows--mandatory-check)); `placeSun()` only asks the clipmap levels to be placed on the next frame, and `viewLightingParams()` (`chrome.js`) only sets the sky fill per view. `createFlightController()` drives a single C2-continuous drone arc (`smoother` quintic ease, `sin(pi * u)` lift, 1D cubic B-spline `splineFloor` + `softPlus` canopy clearance), splits `showViewText()` (`t >= 0.80`) from `viewLightingParams()` (smoothly lerped over `u`), and defers `placeSun()` to `t >= 0.94` (or `stopCameraFlight()` on early interrupt). `makeSky()` drives the `97 km` sky dome (`late()` depth-test optimization under reversed-Z).
- **Post-Processing (`src/core/postprocessing.js`, `src/shaders/post*.glsl`, `src/shaders/gtao.frag.glsl`):**
  - `makePostProcessing()` renders into HDR `HalfFloatType` targets (`image` / 4x MSAA `imageMsaa`), resolves `alphaToCoverage` on foliage during still `msaa4` frames, runs threshold + separable blur bloom (`postThreshold.frag.glsl`, `postBlur.frag.glsl`), optional still-frame crease-only depth-based GTAO (`dist <= 110 m`, `radius <= 0.95 m`) + Contact Shadows (`dist < 75 m`, `marchLen <= 1.4 m`) via `image.depthTexture` (never invalidating `DEPTH_ATTACHMENT` when `runAo` is active) with a `~140 ms` `aoFade` settle fade (`aoImmediate = true` for synchronous `pose`/`capture`/`render`), and applies `exposure * 1.14`, subtle DoF, chromatic aberration, sunlit-attenuated AO, calibrated `AgXToneMapping` (`agxLook()` Punchy curve: `slope=1.15, offset=-0.023, power=1.24, sat=1.26`), vignette, and grain in `postFinal.frag.glsl`.

## Precomputed Lighting & Shadows — MANDATORY CHECK

The sun never moves (`sunDirection` in [`src/world/grids.js`](../src/world/grids.js)) and nothing in the scene moves, so sun shadows and sun light are computed once instead of every frame. **They are only correct for the geometry they were computed from: every change to the terrain, buildings, trees, landmarks or the sun MUST be followed by the checklist below. A change that skips it is not finished.**

| Precomputed data | When / where | Computed from | How it is regenerated |
|---|---|---|---|
| `alpine_{core,mid,far}.webp` (terrain self-shadow horizon + valley AO, 8–90 m texels) | Offline, `scripts/build_assets.py` | `far`/`mid`/`core` terrain grids + `SUN_DIRECTION` | **By hand:** `python scripts/build_assets.py --bake-alpine`, then commit the maps, `scripts/alpine-bake-stamp.json` and `assets/data/metadata.json`, and run `npm run build` |
| Ground bounce map (`src/world/bounceBake.js`, profiles with `groundLayers`): terrain colour × baked sun, read by the walls | At load, right after the ground sun atlas and again whenever `invalidateShadows()` runs |
| `relief_{far,mid}.webp` (real fine relief of the mountains and its sun visibility) and `ground_layer_*.webp` | Offline, `scripts/bake_relief.py` (about 5 min; `--layers` for the tiling layers only) | Terrain grids + `SUN_DIRECTION` | **By hand,** with the alpine maps |
| `ortho_{mid,far}.webp` (real colours of the mountains, 4096 px) and `ortho_{mid,far}_light.webp` (1024 px, light profiles, sun on the fine relief painted in) | Offline, `scripts/bake_ortho.py` (1 min) | IGN photographs and heights of `scripts/fetch_ortho.py`, `far`/`mid` grids, `SUN_DIRECTION` |
| `sky_clouds*.webp` (ray-marched clouds) | Offline, `scripts/bake_sky.py` (headless Chrome) | `SUN_DIRECTION` | **By hand** when the sun changes |
| `tree_impostor_*.webp`, `tree_<kind>_{leaf,bark}*.webp`, `tree-models.bin.gz` (path-traced trees) | Offline, Blender: `tools/foliage/bake_trees.py`, then `pack_trees.py` | Tree models + `SUN_DIRECTION` | **By hand** when the sun, `tools/foliage/tree_models.py`, `orchard_models.py` or `wild_models.py` (the last two: `pack_trees.py --grown [names]`) changes |
| Ground sun-visibility atlas ([`src/world/sunBake.js`](../src/world/sunBake.js), R8, 0.20–0.30 m texels in the village, 0.08–0.13 m at the remote sites) | At load on the GPU (`bakeSunVisibility()` in `lighting.js`), again after Stage 2 and after a WebGL context restore | The shadow casters and terrain meshes actually loaded | Automatic, **if** the rules below are followed |
| Fixed `sun` (village) and `wide` shadow cascades | Rendered once (`flushShadows()`), re-rendered on `invalidateShadows()` | Shadow casters | Automatic, same rules |
| Shadow clipmap levels `fine` / `near` (`detail`) / `mid` | Rendered when the camera has moved far enough for a level to step (`updateShadows()`), and on `invalidateShadows()` | Shadow casters | Automatic, same rules |
| Building vertex AO (`bakeArchitectureAO()`) | When batches are built | Building geometry | Automatic |

Walls, roofs, trees and props get their sun shadows from the shadow maps (the ground atlas only describes the ground seen from above). Fine detail (railings, eaves, balconies, dappled light) needs texels of a few centimetres, which one map cannot give over the whole village, so the camera carries a **clipmap**: squares of **fixed size and resolution** (`quality.fineShadowHalf` / `nearShadowHalf` / `midShadowHalf` and the matching `*ShadowMapSize`; pc-high: fine 2048 over ±12 m ≈ 1.2 cm, near 4096 over ±40 m ≈ 2 cm, mid 4096 over ±160 m ≈ 7.8 cm, then the village 25 cm and wide maps), centred on the ground under the camera and led towards what it looks at. Each level moves in whole steps of a global light-space grid, so a point always gets exactly the same shadow from a level whenever its map was rendered: navigating never changes a shadow's sharpness (no popping), it only moves the cross-faded borders between levels. A level is re-rendered only when its square steps (desktops at most every other frame, phones once the camera stops). Do not go back to a cascade that resizes with the camera distance: that was the source of the shadow popping in free camera. The ground reads the `near` and `mid` levels through the named samplers `alpineNearShadowMap` / `alpineMidShadowMap` (`sunBakeUniforms`), not the cascade array, to stay within 16 texture units.

**Checklist (required for every geometry or sun change):**

1. **Terrain relief changed** (`terrain.far/mid/core` grids): run `python scripts/build_assets.py --bake-alpine` and commit its outputs. Run `python scripts/bake_relief.py --relief` and `python scripts/bake_ortho.py` too. `npm test` (`tests/unit/sunBake.test.js`) fails until both stamps (`scripts/alpine-bake-stamp.json`, `scripts/light-bake-stamp.json`) match the terrain.
2. **Sun direction changed:** change both `sunDirection` (`src/world/grids.js`) and `SUN_DIRECTION` (`scripts/build_assets.py`), then re-run `--bake-alpine`, `bake_relief.py`, `bake_ortho.py`, `bake_sky.py` and the Blender tree bake. `npm test` fails if they disagree or if one of these bakes was made for another sun.
3. **New or moved shadow casters** (buildings, landmarks, props, trees): `castShadow = true`, placed under `stageGroup`, and visible whatever the camera position (shadow maps and the bake only see visible objects; trees use LOD-independent casters from `treeSystem.ensureShadowCasters()`). Add them before the first frame (Stage 1) or call `lighting.invalidateShadows()` afterwards, as Stage 2 and `contextBuildings.onBuilt` do; otherwise the bake and the fixed cascades keep the old shadows.
4. **Coverage:** every detailed building must lie in `VILLAGE_REGION` ([`src/world/lighting.js`](../src/world/lighting.js)) or a site page of `sunBakePages()` (`npm test` checks the 176 `near=1` buildings). A new remote site needing fine ground shadows gets its own page (at most `SUN_BAKE_MAX_PAGES = 5`, the shader's loop bound); the test also checks that every profile's atlas still holds all pages with a village texel ≤ 0.31 m.
5. **Buildings, or the ground beside them, changed:** `npm run build && python scripts/bake_wall_shade.py && npm run build`, then commit `assets/data/wall-shade-{rich,light}.bin.gz`, `assets/textures/ground_sky.webp` and `metadata.json` (80 s, needs a browser with WebGPU; `rich` after the script redoes the desktop files only). Do the same after trees or shrubs moved: they dim the sky of the ground. `?debug` says `[wall shade] stored` when the files match the geometry; otherwise the page computes the shade itself, correct but 7 s longer on a desktop and far more on a phone (`--check` tests both files).
6. **New ground receivers:** only the terrain meshes (`material === terrainMat`, `setBakeSource()` in `src/main.js`) read the bake; any other receiver uses the realtime cascades.
7. **Verify:** `npm test`; open `?debug` and read the console line `[sun bake] N tiles, village texel X m, T ms`; take before/after captures on `pc-high` and `phone-low` of at least the village, house, church, chapel (La Salette), cross and cupule-stone views, and check there are no missing, floating or misplaced shadows.

## Asset Pipeline (`scripts/`)

- **`python scripts/build_assets.py`** (or **`--repack-gz`** / **`--hash-assets`**) — Packs binary terrain grids (`grad`) and entity binaries into deterministic `.bin.gz` files, verifies lossless round-trips, and refreshes SHA-256 `assetHashes` across all 66 runtime assets in `assets/data/metadata.json` (run `npm run build` afterward so `__METADATA_HASH__` updates).
- **`python scripts/build_assets.py --rebuild-surfaces`** — Losslessly extracts 1:1 `surfaceCore` and `surfaceVillage` flight ceiling grids (`pooledFrom`) from frozen `Feissons-sur-Salins.html` into `.bin.gz` and refreshes `metadata.json`.
- **`python scripts/build_assets.py --bake-grass-blades`** — Re-bakes `assets/textures/grass_blades.webp` (tileable top-down meadow sward, 512 px grey, one 2.38 m tile) and refreshes `assetHashes`.
- **`python scripts/build_assets.py --bake-wide-patches`** — Re-bakes `assets/textures/wide_patches.webp` terrain/asphalt detail noise and refreshes `assetHashes`.
- **`python scripts/build_assets.py --bake-normals`** — Re-bakes hybrid tangent-space `*_normal.webp` and `*_roughness.webp` material maps and refreshes `assetHashes`.
- **`python scripts/build_assets.py --bake-alpine`** — Recomputes raymarched alpine shadow/horizon and valley AO textures (`alpine_*.webp` at `q=88`) for `SUN_DIRECTION`, writes `scripts/alpine-bake-stamp.json` (hashes of the terrain grids and maps, checked by `npm test`) and refreshes `assetHashes`. **Mandatory after any terrain relief or sun change** (see [Precomputed Lighting & Shadows](#precomputed-lighting--shadows--mandatory-check)). The bake is deterministic: unchanged inputs give byte-identical maps.
- **`python scripts/bake_wall_shade.py`** — Stores the finished walls: every cut (ground, roofs, covered faces, windows), the shade of the buildings on themselves (contact with the ground, eaves, corners) and the way the large walls are divided for it, for the two sets of materials of the profiles (`src/buildings/shadeStore.js`). Reads the built page, so it runs between two `npm run build`.
- **`python scripts/build_assets.py --audit-dist`** — Audits `dist/` disk footprint (`<= 150 MB`; about 21 MB of it is only fetched by pc-mid and up), download of each family of profiles (`<= 125 MB` rich, `<= 45 MB` light, with zero `Content-Encoding` on `.bin.gz` / `.webp`), and SHA-256 `assetHashes` integrity.

## QA and Review Tooling

All active tools in `tools/review/` and `tools/perf/` target the modular `src/` + `assets/` + `dist/` application by default (`Feissons-sur-Salins.html` is a frozen historical archive; legacy archive inspection requires explicit `--target Feissons-sur-Salins.html` / `--legacy-html`).

### Performance & Fingerprinting (`tools/perf/`)

- **`python tools/perf/fingerprint.py [dist/]`** — Captures scene graph counts (`stageGroup.children[0..3]`), batch/triangle totals, and draw call metrics (defaults to `dist/`).
- **`python tools/perf/ab_compare.py Feissons-sur-Salins.html dist/ desktop 1920x1080 1.65`** — Side-by-side frame-time, pixel-diff, and diagnostics comparison against the frozen archive reference on desktop (`pc-high`) or mobile (`mobile 393x873 2.75`).
- **`python tools/perf/first_flight.py [dist/ or URL] --profiles all --places house`** — First flight to each place on a page just loaded: longest frame, programs built on the way (must be 0), console. Works on the published address too.
- **`python tools/perf/phone_flights.py --device IP:PORT dist/`** — Automated camera-flight stress runs for mobile quality profiles (`phone-ultra`, `phone-high`, `phone-mid`, `phone-low`).

### Visual & Surface Review (`tools/review/`)

- **`python tools/review/surfaces.py --check`** — Verifies calibrated material/albedo surfaces against `src/world/grids.js` and `assets/` by default (`--target dist/` checks the built bundle).
- **`python tools/review/probe.py "alpine.diagnostics()"`** — Evaluates expressions against `window.alpine` in headless Chromium (defaults to `dist/`).
- **`python tools/review/shoot.py`**, **`tools/review/compare.py`**, **`tools/review/drone.py`**, **`tools/review/inspect_building.py`**, **`tools/review/audit_steps.py`**, **`tools/review/audit_walls.py`**, **`tools/review/audit_roofs.py`**, **`tools/review/roof_colors.py`** — Street View / drone comparisons (reading `street-view2/` and `drone-feissons-et-maison/` from sibling `../Feissons-3D-external-data/` or `$FEISSONS_EXTERNAL_DATA`, and defaulting app target to `dist/`), ortho/LiDAR inspection sheets (`assets/`), and structural geometry audits (`assets/`).

## Three.js Upgrade Plan (`0.179.1 -> r185+`)

`three` is currently pinned at `0.179.1`, and all r179 private APIs and shader `.replace(...)` hooks are isolated in [`src/core/threeCompat.js`](../src/core/threeCompat.js) (`isReversedDepth`, `enableCameraReversedDepth`, `installReversedDepthOpaqueSort`, `getSmaaLookupUrls`, `disableMultisampledRTT`, `patchShaderSource`). When upgrading beyond `0.179.1`, execute this staged verification checklist:

1. **r181–r182 Material & Lighting Calibration:** Re-benchmark `MeshStandardMaterial` / IBL / sky contrast (`environmentIntensity: 0.86`, `postFinal.frag.glsl` AgX exposure `1.98`) side-by-side against `Feissons-sur-Salins.html` using `tools/perf/ab_compare.py`.
2. **r182 Shadow Map Type:** Replace `T.PCFSoftShadowMap` in [`src/core/renderer.js`](../src/core/renderer.js) with `T.PCFShadowMap` (`PCFSoftShadowMap` is deprecated in r182 and emits a warning).
3. **r183 Reversed-Depth Shadow Bias:** Re-tune the cascade and bake biases (`biasSign * 2e-5` / `3e-5` and texel-based `normalBias` in `fitCascade()` / `bakeSunVisibility()`, [`src/world/lighting.js`](../src/world/lighting.js)), as r183 changed reversed-depth shadow bias handling; verify whether `enableCameraReversedDepth()` is still required before `shadow.updateMatrices()`. `installSunShadowCascades()` ([`src/core/threeCompat.js`](../src/core/threeCompat.js)) patches `lights_fragment_begin`, `shadowmap_vertex`, `shadowmap_pars_vertex` and `shadowmap_pars_fragment` and disables the cascades with a `[threeCompat]` warning if those chunks changed.
4. **r185 Native Reversed-Z Opaque Sort:** Remove `installReversedDepthOpaqueSort(renderer)` once upgrading to `>= r185`, where `WebGLRenderer` natively sorts opaque objects near-to-far under reversed depth.
5. **Post-Processing & Shader Patch Anchors:** Run `npm run build` + `node scripts/smoke-ci.mjs` and inspect browser console for any `[threeCompat]` warnings from `patchShaderSource()` (all 7 `#include` anchors in `src/materials/materials.js`, `FXAAShader`, `SMAABlendShader`), `getSmaaLookupUrls(SMAAPass)`, or `disableMultisampledRTT(renderer, imageMsaa)`.

## Quality & Architecture Guardrails

1. **`src/` + `assets/` is the Single Source of Truth:** Keep `Feissons-sur-Salins.html` untouched as a frozen historical archive (never edit it for new fixes; create `git tag archive/monolith-v1` when merging to `master`/`main`), and keep `tests/e2e/` unmodified unless explicitly requested. All external reference media (`street-view2/`, `drone-feissons-et-maison/`, `comparatifs-surfaces/`, `autres-images/`) live outside Git in the sibling directory `../Feissons-3D-external-data/` (`$FEISSONS_EXTERNAL_DATA`) and must never be committed.
2. Keep `three` pinned at `0.179.1` (`PCFSoftShadowMap`, manual reversed-depth sorting via `threeCompat.installReversedDepthOpaqueSort`).
3. Keep `stageGroup.children[0..3]` ordering intact (`landscape`, `architecture`, `foliage`, `groundCover`), preserve the public `window.alpine` API (`ready`, `stage2Ready`, `whenFullReady`, `setView`, `view`, `views`, `pose`, `capture`, `render`, `ground`, `diagnostics`), and keep raw internals (`renderer`, `scene`, `camera`, `geo`, `treeMegas`) gated behind `DEV || ?debug`.
4. Keep `alpine_core.webp`, `alpine_mid.webp`, and `alpine_far.webp` baked at `q=88` to preserve telephoto visual quality while staying within the lean `dist/` & wire budgets, and re-bake them after any terrain or sun change ([mandatory check](#precomputed-lighting--shadows--mandatory-check)).
5. Verify all nine `?quality=` profiles (`pc-ultra`, `pc-high`, `pc-mid`, `pc-office`, `pc-low`, `phone-ultra`, `phone-high`, `phone-mid`, `phone-low`) load with zero console, page, or WebGL errors after shader, `lod`, or `post` edits.
6. After any change to the terrain, buildings, trees, landmarks or the sun, run the [Precomputed Lighting & Shadows checklist](#precomputed-lighting--shadows--mandatory-check): precomputed shadows that no longer match the geometry are a bug.
7. **Photographs prevail over the LiDAR**, everything is checked from at least three viewpoints, and passing clutter is not modelled, nor street lamps, poles or overhead lines ([details](#photographs-over-lidar--the-ground-follows-what-is-seen)).
8. **Commit every stable step.** Before moving on, and after each significant step, commit the state that passes lint, `npm test` and `npm run build` and that was checked on screen: one topic per commit, a [Conventional Commits](https://www.conventionalcommits.org/) header (`type(scope): summary`) and a full body (what, why, systems touched, checks run, known limits). Follow [Commits](#commits).

### Commits

1. **When:** as soon as a building, a yard, a fix or a tool is finished and checked, not at the end of the day. A finished state never waits for the next task; long work is cut into finished pieces.
2. **Read the whole diff first** (`git status`, `git diff --stat`, then the hunks): nothing half done, no leftover or wrong comment, no file of somebody else, no reference photograph, no secret.
3. **Cut it by topic:** shared code first (`refactor`), then each feature or place (`feat`), each correction on its own (`fix`), documentation (`docs`). Every commit builds, passes lint and `npm test` by itself. Files that change together stay together: a place, its ground, its surfaces and its baked shade are one commit.
4. **Baked files** (`wall-shade-*`, `pane_views.webp`, `ground_sky.webp`, `metadata.json`) are computed again before the commit of the geometry they describe, never left for later.
5. **Message:** `type(scope): summary` in the imperative or as a plain statement, then a full body: what changed place by place, why, how (sources, method), systems and files touched, checks run with their figures, known limits.
6. **Other branches:** say so when shared files moved. The branch that comes in is rebased on this one, its baked files are computed again, and it is merged only once the checks pass.
