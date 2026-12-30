const START_RETRIES = 2;

/**
 * Promise calls over a worker. The script is asked for a sign of life first and the calls wait for it: a
 * script whose download failed (`onerror` before any answer) is started again, and no buffer is lost.
 */
export function wrapWorker(create, { retries = START_RETRIES, delayMs = 350 } = {}) {
  let nextId = 1;
  let fatalError = null;
  let workerTerminated = false;
  let started = false;
  let attempt = 0;
  let worker = null;
  let timer = 0;
  const pending = new Map();
  const waiting = [];

  function start() {
    worker = create();
    worker.onmessage = (event) => {
      if (!started) {
        started = true;
        for (const [message, transfer] of waiting.splice(0)) worker.postMessage(message, transfer);
      }
      const { id, ok, result, error } = event.data;
      const entry = pending.get(id);
      if (!entry) return;
      pending.delete(id);
      if (ok) entry.resolve(result);
      else entry.reject(new Error(error || "Worker task failed"));
    };
    worker.onerror = (event) => {
      if (!started && attempt < retries) {
        worker.terminate();
        timer = setTimeout(start, delayMs * 2 ** attempt++);
        return;
      }
      const err = new Error(event.message || "Worker failed to load or execute");
      fatalError = err;
      waiting.length = 0;
      for (const entry of pending.values()) entry.reject(err);
      pending.clear();
    };
    worker.postMessage({ id: 0, type: "ping" });
  }
  start();

  return {
    isHealthy() {
      return !workerTerminated && !fatalError;
    },
    call(type, payload, transfer = []) {
      if (workerTerminated) return Promise.reject(new Error("Worker terminated"));
      if (fatalError) return Promise.reject(fatalError);
      const id = nextId++;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        const message = { id, type, payload };
        if (started) worker.postMessage(message, transfer);
        else waiting.push([message, transfer]);
      });
    },
    terminate() {
      if (workerTerminated) return;
      workerTerminated = true;
      clearTimeout(timer);
      worker.terminate();
      waiting.length = 0;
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
    wrapWorker(() => new Worker(new URL("./terrainWorker.js", import.meta.url), { type: "module" }))
  );
  const forestWorker = wrapWorker(() => new Worker(new URL("./forestWorker.js", import.meta.url), { type: "module" }));
  let cursor = 0;
  let terminated = false;

  pool = {
    size: terrainCount + 1,
    terrainWorkers,
    forestWorker,
    isTerminated() {
      return terminated;
    },
    isHealthy() {
      return !terminated && terrainWorkers.every((w) => w.isHealthy()) && forestWorker.isHealthy();
    },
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
      if (terminated) return;
      terminated = true;
      for (const w of terrainWorkers) w.terminate();
      forestWorker.terminate();
      pool = null;
    },
  };
  return pool;
}
