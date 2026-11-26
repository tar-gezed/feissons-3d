function wrapWorker(worker) {
  let nextId = 1;
  let fatalError = null;
  const pending = new Map();
  worker.onmessage = (event) => {
    const { id, ok, result, error } = event.data;
    const entry = pending.get(id);
    if (!entry) return;
    pending.delete(id);
    if (ok) entry.resolve(result);
    else entry.reject(new Error(error || "Worker task failed"));
  };
  worker.onerror = (event) => {
    const err = new Error(event.message || "Worker failed to load or execute");
    fatalError = err;
    for (const entry of pending.values()) entry.reject(err);
    pending.clear();
  };
  return {
    worker,
    call(type, payload, transfer = []) {
      if (fatalError) return Promise.reject(fatalError);
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        worker.postMessage({ id, type, payload }, transfer);
      });
    },
    terminate() {
      worker.terminate();
      for (const entry of pending.values()) entry.reject(new Error("Worker terminated"));
      pending.clear();
    },
  };
}

let pool = null;

export function getWorkerPool() {
  if (pool) return pool;
  const cores = typeof navigator !== "undefined" ? navigator.hardwareConcurrency || 4 : 4;
  // Spawn 2-3 terrainWorkers + 1 dedicated forestWorker (always 3-4 workers total, within [2, 4]).
  const terrainCount = cores >= 6 ? 3 : 2;
  const terrainWorkers = Array.from({ length: terrainCount }, () =>
    wrapWorker(new Worker(new URL("./terrainWorker.js", import.meta.url), { type: "module" }))
  );
  const forestWorker = wrapWorker(new Worker(new URL("./forestWorker.js", import.meta.url), { type: "module" }));
  let cursor = 0;

  pool = {
    size: terrainCount + 1,
    terrainWorkers,
    forestWorker,
    runTerrain(type, payload, transfer = [], index = null) {
      const idx = index != null ? index % terrainWorkers.length : cursor++ % terrainWorkers.length;
      return terrainWorkers[idx].call(type, payload, transfer);
    },
    broadcastTerrain(type, payload) {
      return Promise.all(terrainWorkers.map((w) => w.call(type, payload)));
    },
    runForest(type, payload, transfer = []) {
      return forestWorker.call(type, payload, transfer);
    },
    async syncGrids(terrainGrids, roadsideTerrain) {
      const grids = Array.from(terrainGrids.entries(), ([key, grid]) => ({ key, grid }));
      await Promise.all([
        ...terrainWorkers.map((w) => w.call("setGrids", { grids, roadsideTerrain })),
        forestWorker.call("setGrids", { grids, roadsideTerrain }),
      ]);
    },
    clearTerrainWorkerGrids() {
      return Promise.all(terrainWorkers.map((w) => w.call("clearGrids", {})));
    },
    terminate() {
      for (const w of terrainWorkers) w.terminate();
      forestWorker.terminate();
      pool = null;
    },
  };
  return pool;
}
