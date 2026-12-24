import { plantBuffers, readPlantModels } from "../foliage/plantModels.js";
import { fetchArrayBuffer } from "../world/fetchBinary.js";

// Opens the models of the trees and of the flowers, one file per call, and is then dismissed (foliage/plantLoader.js).
self.onmessage = async ({ data: { id, type, payload } }) => {
  if (type === "ping") {
    self.postMessage({ id, ok: true });
    return;
  }
  try {
    const models = readPlantModels(payload.kind, await fetchArrayBuffer(payload.url), payload.levels);
    self.postMessage({ id, ok: true, result: models }, plantBuffers(models));
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.stack || err?.message || err) });
  }
};
