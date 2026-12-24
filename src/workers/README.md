# Web Workers (`src/workers/`)

This directory offloads CPU-heavy terrain meshing, `grad` grid decompression, and forest placement/matrix generation off the main UI thread so `#loading` remains responsive across both desktop and mobile profiles.

## Modules

- **`workerPool.js`** — Exports `getWorkerPool()`, spawning `2–3` `terrainWorker.js` instances (`cores >= 6 ? 3 : 2`) plus `1` dedicated `forestWorker.js` instance. Exposes `call`, `runTerrain`, `broadcastTerrain`, `runForest`, `syncGrids`, `clearTerrainWorkerGrids`, and `terminate`, using `Transferable` `ArrayBuffer` objects for zero-copy geometry and instance buffer transfers.
- **`terrainWorker.js`** — Fetches and decompresses gzipped binary terrain patches (`assets/terrain/terrain.*.bin.gz` and packed `terrain.roadside.bin.gz` via `DecompressionStream('gzip')`), decodes `grad` grids, builds vertex buffers, and returns `Transferable` typed arrays consumed by `src/world/terrain.js` and `src/world/terrainMath.js`.
- **`forestWorker.js`** — Decodes binary tree placement and canopy crown data (`assets/data/trees.bin.gz`, `assets/data/tree-canopy.bin.gz`) and generates the packed instances (place, traits) of the surveyed trees and of the forest beyond, drawn by `src/foliage/bakedTrees.js`.

- **`plantWorker.js`** — Opens the models of the trees and of the flowers (`assets/data/tree-models*.bin.gz`, `flower-models*.bin.gz`) with `src/foliage/plantModels.js`: steps summed, normals computed, wood sorted. Started and dismissed by `src/foliage/plantLoader.js`, apart from the pool so that the relief does not wait for it.

## Build Integration & Error Handling

`vite.config.js` bundles worker modules automatically into `dist/assets/` (with optional `.gz`/`.br` precompression when `VITE_PRECOMPRESS=1`). If a worker fails to load or throws an unhandled worker error (`worker.onerror`), `workerPool.js` records `fatalError`, rejects all pending promises, and rejects subsequent `call()` requests so initialization surfaces a structured load error rather than hanging silently.
