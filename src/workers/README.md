# Web Workers (`src/workers/`)

This directory offloads CPU-heavy terrain meshing, `grad` grid decompression, and forest placement/matrix generation off the main UI thread so `#loading` remains responsive across both desktop and mobile profiles.

## Modules

- **`workerPool.js`** — Exports `getWorkerPool()`, spawning `2–3` `terrainWorker.js` instances (`cores >= 6 ? 3 : 2`) plus `1` dedicated `forestWorker.js` instance. Exposes `call`, `runTerrain`, `broadcastTerrain`, `runForest`, `syncGrids`, `clearTerrainWorkerGrids`, and `terminate`, using `Transferable` `ArrayBuffer` objects for zero-copy geometry and instance buffer transfers.
- **`terrainWorker.js`** — Decodes compressed binary terrain patches (`assets/terrain/terrain.*.bin` and packed `terrain.roadside.bin`), builds vertex buffers, and returns `Transferable` typed arrays consumed by `src/world/terrain.js` and `src/world/terrainMath.js`.
- **`forestWorker.js`** — Decodes binary tree placement and canopy crown data (`assets/data/trees.bin`, `assets/data/tree-canopy.bin`) and generates surveyed and masked forest `instanceMatrix` / `instanceColor` buffers consumed by `src/foliage/trees.js`.

## Build Integration & Error Handling

`vite.config.js` bundles worker modules automatically into `dist/assets/` with `.gz` and `.br` precompression alongside the main chunks. If a worker fails to load or throws an unhandled worker error (`worker.onerror`), `workerPool.js` records `fatalError`, rejects all pending promises, and rejects subsequent `call()` requests so initialization surfaces a structured load error rather than hanging silently.
