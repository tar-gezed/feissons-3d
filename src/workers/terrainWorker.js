import {
  terrainGrids,
  setGridContext,
  decodeGradBytes,
  resolveTerrainSampler,
  terrainMeshRaw,
  mergedTerrainRaw,
  ground,
} from "../world/terrainMath.js";

async function fetchBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Worker failed to fetch ${url}: ${res.status}`);
  return res.arrayBuffer();
}

self.onmessage = async (event) => {
  const { id, type, payload } = event.data;
  try {
    if (type === "decodeStandalone") {
      const results = await Promise.all(
        payload.jobs.map(async ({ key, url, entry }) => {
          const buf = await fetchBytes(url);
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
      const buf = await fetchBytes(payload.url);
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
          const parts = job.patches.map((drawBox) =>
            terrainMeshRaw(drawBox, 0.5, ground, [], { detached: true, skirt: 0.4 })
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
