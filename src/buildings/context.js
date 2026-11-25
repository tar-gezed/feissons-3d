import { ground as defaultGround, terrainGrids as defaultTerrainGrids } from "../world/grids.js";
import { physical as defaultPhysical } from "../materials/materials.js";

let _ctx = null;

export function bindBuildings(ctx = {}) {
  _ctx = {
    ground: defaultGround,
    terrainGrids: defaultTerrainGrids,
    physical: defaultPhysical,
    ...ctx,
  };
  return _ctx;
}

export function getBuildingContext(ctx = null) {
  if (ctx) {
    return {
      ground: defaultGround,
      terrainGrids: defaultTerrainGrids,
      physical: defaultPhysical,
      ...(_ctx || {}),
      ...ctx,
    };
  }
  if (!_ctx) {
    throw new Error("buildings/context.js: call bindBuildings(ctx) or pass ctx before calling building builders.");
  }
  return _ctx;
}
