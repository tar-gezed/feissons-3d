# Web Workers (M2 Placeholder)

In Milestone M1, grid decoding (`decodeGrid`), terrain mesh generation (`terrainMesh`),
masked forest placement (`addMaskedForest`), and tree instance matrix/color building
remain on the main thread for 1:1 parity with `Feissons-sur-Salins.html`.

In Milestone M2, this directory will host:
- `terrainWorker.js` — binary `.bin`/`grad` grid decoding and terrain geometry generation
- `forestWorker.js` — masked forest sampling and `Float32Array` instance matrix/color builds
- `workerPool.js` — 2–4 ES Web Workers (`worker: { format: "es" }`) using zero-copy `Transferable ArrayBuffer` messages
