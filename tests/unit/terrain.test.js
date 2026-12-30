import fs from "node:fs";
import * as T from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { detailAreas, terrainGrids } from "../../src/world/grids.js";
import {
  addRoadsideTerrainStage2,
  buildStage1TerrainJobs,
  buildStage2RoadsideJobs,
} from "../../src/world/terrain.js";
import { terrainMeshRaw } from "../../src/world/terrainMath.js";

function makeGrid(box, scale = 1) {
  return {
    box,
    w: 2,
    h: 2,
    scale,
    offset: 0,
    heights: new Uint16Array(4),
  };
}

function makeMockPool({ onRun } = {}) {
  return {
    terrainWorkers: [{}],
    runTerrain: vi.fn(async (_type, payload) => {
      if (onRun) await onRun(payload);
      return {
        jobs: payload.jobs.map((job) => ({
          id: job.id,
          tag: job.tag || null,
          meshes: [
            {
              positions: new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1]),
              normals: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]),
              indices: new Uint16Array([0, 1, 2]),
              receiveShadow: true,
              castShadow: true,
            },
          ],
        })),
      };
    }),
  };
}

describe("terrain job builders", () => {
  it("buildStage1TerrainJobs assigns unique sequential job ids and marks only far/mid rings as far material", () => {
    const grids = new Map([
      ["far", makeGrid([-10000, -10000, 10000, 10000], 90)],
      ["mid", makeGrid([-4000, -4000, 4000, 4000], 14)],
      ["core", makeGrid([-1500, -1500, 1500, 1500], 5)],
      ["village", makeGrid([-400, -300, 400, 400], 2)],
      ["stone", makeGrid([-600, -600, -500, -500], 0.5)],
      ["cross", makeGrid([500, -600, 600, -500], 0.5)],
      ["home", makeGrid([-150, 150, -50, 250], 0.25)],
      ["crossDetail", makeGrid([530, -570, 570, -530], 0.2)],
    ]);
    const areas = ["village", "stone", "cross"];

    const jobs = buildStage1TerrainJobs({ grids, areas });

    // 4 far ring + 4 mid ring + 1 core + 3 areas + 1 home + 1 crossDetail = 14
    expect(jobs).toHaveLength(14);
    expect(jobs.map((j) => j.id)).toEqual(jobs.map((_, idx) => idx));

    const farJobs = jobs.filter((j) => j.materialKey === "far");
    const innerJobs = jobs.filter((j) => j.materialKey !== "far");
    expect(farJobs).toHaveLength(8);
    expect(innerJobs).toHaveLength(6);

    const coreJob = innerJobs.find((j) => j.sampler === "coreRing");
    expect(coreJob).toBeDefined();
    expect(coreJob.materialKey).toBeUndefined();
    expect(coreJob.holes).toEqual([
      [-400, -300, 400, 400],
      [-600, -600, -500, -500],
      [500, -600, 600, -500],
    ]);

    const swappableSamplers = innerJobs.filter((j) => j.tag === "swappable").map((j) => j.sampler);
    expect(swappableSamplers).toEqual([{ kind: "detail", key: "village" }, "ground"]);
  });

  it("buildStage2RoadsideJobs assigns unique sequential job ids and includes roadside holes", () => {
    const grids = new Map([
      ["village", makeGrid([-400, -300, 400, 400], 2)],
      ["home", makeGrid([-150, 150, -50, 250], 0.25)],
      ["rs0", makeGrid([-100, 160, -80, 180], 0.5)],
      ["rs1", makeGrid([50, 50, 70, 70], 0.5)],
    ]);
    const geo = { roadsideTerrain: ["rs0", "rs1"] };

    const jobs = buildStage2RoadsideJobs({ geo, grids });

    expect(jobs.map((j) => j.id)).toEqual(jobs.map((_, idx) => idx));
    expect(jobs[0].sampler).toEqual({ kind: "detail", key: "village" });
    expect(jobs[0].holes).toEqual([
      [-150, 150, -50, 250],
      [-100, 160, -80, 180],
      [50, 50, 70, 70],
    ]);
    expect(jobs[1].sampler).toBe("ground");
    expect(jobs[1].holes).toEqual([
      [-100, 160, -80, 180],
      [50, 50, 70, 70],
    ]);
    expect(jobs.slice(2).every((j) => j.kind === "roadsideCluster")).toBe(true);
  });

  it("draws a fine grid once: at its own cell, with a hole in the 50 cm grid, which goes on for one cell under it", () => {
    const grids = new Map([
      ["village", makeGrid([-400, -300, 400, 400], 2)],
      ["fine", { ...makeGrid([4, 4, 8, 8]), fine: 0.2 }],
      ["rs0", makeGrid([0, 0, 20, 20], 0.5)],
    ]);
    const jobs = buildStage2RoadsideJobs({ geo: { roadsideTerrain: ["fine", "rs0"] }, grids });
    const patches = jobs.filter((j) => j.kind === "roadsideCluster").flatMap((j) => j.patches);
    expect(patches).toHaveLength(2);
    // Each grid is told which meshes lie beside it, the one drawn on top first.
    expect(patches[0]).toEqual({ box: [4, 4, 8, 8], step: 0.2, holes: [], beside: [[[0, 0, 20, 20], 0.5], [[-400, -300, 400, 400], 2]] });
    expect(patches[1].step).toBe(0.5);
    expect(patches[1].holes).toEqual([[4.5, 4.5, 7.5, 7.5]]);
  });

  it("sets the border of a fine grid on the straight sides of the coarser mesh beside it", () => {
    const hollow = (x, z) => 0.1 * x * x + 0.05 * z * z, coarse = (s, other, across) => {
      const a = 2 * Math.floor(s / 2), t = (s - a) / 2, at = (v) => (across ? hollow(other, v) : hollow(v, other));
      return at(a) * (1 - t) + at(a + 2) * t;
    };
    const { positions } = terrainMeshRaw([4, 4, 8, 8], 0.5, hollow, [], { detached: true, beside: [[[-20, -20, 20, 20], 2]] });
    let border = 0;
    for (let i = 0; i < 81; i++) {
      const [x, y, z] = positions.subarray(i * 3, i * 3 + 3), edge = x === 4 || x === 8, side = z === 4 || z === 8;
      if (edge || side) border++;
      expect(y).toBeCloseTo(edge ? coarse(z, x, true) : side ? coarse(x, z, false) : hollow(x, z), 4);
    }
    expect(border).toBe(32);
  });

  it("draws a fine grid over whole cells of the village mesh, whatever its own edges: no hole along them", () => {
    const grids = new Map([
      ["village", makeGrid([-400, -300, 400, 400], 2)],
      ["fine", { ...makeGrid([-105, 254, -91, 267]), fine: 0.2 }],
    ]);
    const jobs = buildStage2RoadsideJobs({ geo: { roadsideTerrain: ["fine"] }, grids });
    expect(jobs[0].holes).toEqual([[-106, 254, -90, 268]]);
    expect(jobs.find((j) => j.kind === "roadsideCluster").patches[0].box).toEqual([-106, 254, -90, 268]);
  });
});

describe("addRoadsideTerrainStage2 WeakMap single-flight & retry guard", () => {
  afterEach(() => {
    terrainGrids.clear();
  });

  function setupStage2Fixtures() {
    terrainGrids.set("village", makeGrid([-400, -300, 400, 400], 2));
    terrainGrids.set("home", makeGrid([-150, 150, -50, 250], 0.25));
    terrainGrids.set("rs0", makeGrid([0, 0, 10, 10], 0.5));

    const landscape = new T.Group();
    const coreMesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial());
    coreMesh.name = "core";
    const swappableMesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial());
    swappableMesh.name = "swappable";
    swappableMesh.userData.swappable = true;
    landscape.add(coreMesh, swappableMesh);

    return {
      geo: { roadsideTerrain: ["rs0"] },
      mat: new T.MeshBasicMaterial(),
      landscape,
      coreMesh,
      swappableMesh,
    };
  }

  it("coalesces concurrent calls and makes subsequent calls idempotent no-ops", async () => {
    const { geo, mat, landscape, coreMesh, swappableMesh } = setupStage2Fixtures();
    let releaseGate;
    const gate = new Promise((resolve) => {
      releaseGate = resolve;
    });
    const pool = makeMockPool({ onRun: () => gate });

    const p1 = addRoadsideTerrainStage2({ geo, mat, landscape, pool });
    const p2 = addRoadsideTerrainStage2({ geo, mat, landscape, pool });
    expect(p1).toBe(p2);

    releaseGate();
    await Promise.all([p1, p2]);

    expect(pool.runTerrain).toHaveBeenCalledTimes(1);
    expect(landscape.children).toContain(coreMesh);
    expect(landscape.children).not.toContain(swappableMesh);
    // 1 core + 3 Stage 2 jobs (village, home, 1 roadsideCluster)
    expect(landscape.children).toHaveLength(4);

    // Subsequent call after completion must be a no-op
    await addRoadsideTerrainStage2({ geo, mat, landscape, pool });
    expect(pool.runTerrain).toHaveBeenCalledTimes(1);
    expect(landscape.children).toHaveLength(4);
  });

  it("clears in-flight promise on failure so a subsequent retry succeeds cleanly", async () => {
    const { geo, mat, landscape, swappableMesh } = setupStage2Fixtures();
    let attempt = 0;
    const pool = makeMockPool({
      onRun: () => {
        attempt++;
        if (attempt === 1) throw new Error("worker crashed");
      },
    });

    await expect(addRoadsideTerrainStage2({ geo, mat, landscape, pool })).rejects.toThrow("worker crashed");
    expect(landscape.children).toContain(swappableMesh);
    expect(landscape.children).toHaveLength(2);

    await addRoadsideTerrainStage2({ geo, mat, landscape, pool });
    expect(pool.runTerrain).toHaveBeenCalledTimes(2);
    expect(landscape.children).not.toContain(swappableMesh);
    expect(landscape.children).toHaveLength(4);
  });
});

describe("detail areas of the terrain", () => {
  it("stop on lines of the 5 m mesh of the core, or the sky shows through a slit along their edge", () => {
    const { terrain } = JSON.parse(fs.readFileSync(new URL("../../assets/data/metadata.json", import.meta.url), "utf8"));
    const [x0, z0] = terrain.core.box;
    for (const key of detailAreas) {
      terrain[key].box.forEach((v, k) => expect((v - (k % 2 ? z0 : x0)) % 5, `${key} ${v}`).toBe(0));
    }
  });
});
