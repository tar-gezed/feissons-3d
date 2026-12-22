import { streetFacades, villardBarnArches } from "./streetFacadesData.js";
import { getBuildingContext } from "../context.js";
import { followMovedWalls } from "../primitives.js";
import { movedWalls } from "../wallInsets.js";

let _ctx = null;
let builders = null;
let preloadPromise = null;

export function preloadFacades() {
  if (builders) return Promise.resolve(builders);
  if (!preloadPromise) {
    preloadPromise = Promise.all([
      import("./couvent.js"),
      import("./villageCore.js"),
      import("./villard.js"),
    ]).then(([couvent, villageCore, villard]) => {
      builders = [
        couvent.buildCouventFacade,
        villageCore.buildVillageCoreFacade,
        villard.buildVillardFacade,
      ];
      return builders;
    });
  }
  return preloadPromise;
}

export function bindFacades({ batches, geo }) {
  _ctx = { batches, geo };
}

function resolveContext(ctx) {
  if (ctx) return ctx;
  if (_ctx) return _ctx;
  return getBuildingContext();
}

export function addStreetFacade(model, site, ctx = null) {
  if (!builders) {
    throw new Error("Facade chunks not preloaded; await preloadFacades() before addStreetFacade().");
  }
  const resolved = resolveContext(ctx);
  followMovedWalls(movedWalls.get(site.fid));
  try {
    return builders.some((build) => build(model, site, resolved));
  } finally {
    followMovedWalls(null);
  }
}

export { streetFacades, villardBarnArches };
