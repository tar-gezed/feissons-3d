import * as T from "three";
import { wrapWorker } from "../workers/workerPool.js";
import { absAssetUrl } from "../world/grids.js";

/**
 * Has the models of the trees and of the flowers read (plantModels.js) while the relief is built. They have a worker of
 * their own, dismissed afterwards: in the pool they would hold up the relief. `near: 0`: the profile does without the full
 * models and does not download them.
 */
export function loadPlantModels({ bakedTrees, flowers }) {
  const worker = wrapWorker(() => new Worker(new URL("../workers/plantWorker.js", import.meta.url), { type: "module" }));
  const read = (kind, file, levels) => {
    const models = worker.call("readPlants", { kind, url: absAssetUrl(`assets/data/${file}.bin.gz`), levels });
    models.catch(() => {}); // reported by the one who waits for it
    return models;
  };
  const models = {
    trees: read("trees", "tree-models", ["mid", "cast"]),
    fullTrees: bakedTrees.near ? read("trees", "tree-models-near", ["near"]) : null,
    flowers: read("flowers", "flower-models", ["mid", "far"]),
    fullFlowers: flowers.near ? read("flowers", "flower-models-near", ["near"]) : null,
  };
  Promise.allSettled(Object.values(models)).then(() => worker.terminate());
  return models;
}

/** Vertex data of a model given to a geometry; its instances are never culled as one. */
export function plantGeometry(geometry, attributes, index) {
  for (const [name, [array, size]] of Object.entries(attributes)) geometry.setAttribute(name, new T.BufferAttribute(array, size, true));
  geometry.setIndex(new T.BufferAttribute(index, 1));
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
  return geometry;
}
