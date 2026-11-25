import { streetFacades, villardBarnArches } from "./streetFacadesData.js";
import { buildCouventFacade } from "./couvent.js";
import { buildVillageCoreFacade } from "./villageCore.js";
import { buildVillardFacade } from "./villard.js";
import { getBuildingContext } from "../context.js";

let _ctx = null;

export function bindFacades({ batches, geo }) {
  _ctx = { batches, geo };
}

function resolveContext(ctx) {
  if (ctx) return ctx;
  if (_ctx) return _ctx;
  return getBuildingContext();
}

export function addStreetFacade(model, site, ctx = null) {
  const resolved = resolveContext(ctx);
  return (
    buildCouventFacade(model, site, resolved) ||
    buildVillageCoreFacade(model, site, resolved) ||
    buildVillardFacade(model, site, resolved)
  );
}

export { streetFacades, villardBarnArches };
