import {
  terrainGrids,
  setGridContext,
  decodeGradBytes,
  resolveTerrainSampler,
  terrainMeshRaw,
  mergedTerrainRaw,
  ground,
} from "../world/terrainMath.js";
import { fetchArrayBuffer } from "../world/fetchBinary.js";

self.onmessage = async (event) => {
  const { id, type, payload } = event.data;
  try {
    if (type === "ping") {
      self.postMessage({ id, ok: true });
      return;
    }
    if (type === "decodeStandalone") {
      const results = await Promise.all(
        payload.jobs.map(async ({ key, url, entry }) => {
          const buf = await fetchArrayBuffer(url);
          const bytes = new Uint8Array(buf, entry.byteOffset ?? 0, entry.byteLength ?? buf.byteLength);
          const heights = decodeGradBytes(bytes, entry);
          return { key, entry, heights };
        })
      );
      const transfer = results.map((r) => r.heights.buffer);
      self.postMessage({ id, ok: true, result: { grids: results } }, transfer);
      return;
    }

    if (type === "decodePacked") {
      const buf = await fetchArrayBuffer(payload.url);
      const results = [];
      const transfer = [];
      for (const { key, entry } of payload.entries) {
        const bytes = new Uint8Array(buf, entry.byteOffset, entry.byteLength);
        const heights = decodeGradBytes(bytes, entry);
        results.push({ key, entry, heights });
        transfer.push(heights.buffer);
      }
      self.postMessage({ id, ok: true, result: { grids: results } }, transfer);
      return;
    }

    if (type === "setGrids") {
      terrainGrids.clear();
      for (const g of payload.grids) {
        terrainGrids.set(g.key, g.grid);
      }
      setGridContext({ roadsideTerrain: payload.roadsideTerrain });
      self.postMessage({ id, ok: true, result: true });
      return;
    }

    if (type === "buildMeshJobs") {
      const out = [];
      const transfer = [];
      for (const job of payload.jobs) {
        if (job.kind === "mesh") {
          const sampler = resolveTerrainSampler(job.sampler);
          const meshes = terrainMeshRaw(job.box, job.steps, sampler, job.holes || [], job.options || {});
          for (const m of meshes) {
            transfer.push(m.positions.buffer, m.normals.buffer, m.indices.buffer);
          }
          out.push({ id: job.id, tag: job.tag || null, meshes });
        } else if (job.kind === "roadsideCluster") {
          const parts = job.patches.map(({ box, step, holes, beside }) =>
            terrainMeshRaw(box, step, ground, holes, { detached: true, skirt: 0.4, beside })
          );
          const merged = mergedTerrainRaw(parts);
          transfer.push(merged.positions.buffer, merged.normals.buffer, merged.indices.buffer);
          out.push({
            id: job.id,
            tag: job.tag || null,
            meshes: [{ ...merged, receiveShadow: true, castShadow: true }],
          });
        }
      }
      self.postMessage({ id, ok: true, result: { jobs: out } }, transfer);
      return;
    }

    if (type === "clearGrids") {
      terrainGrids.clear();
      setGridContext(null);
      self.postMessage({ id, ok: true, result: true });
      return;
    }

    throw new Error(`Unknown terrainWorker message type: ${type}`);
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err?.stack || err?.message || err) });
  }
};
