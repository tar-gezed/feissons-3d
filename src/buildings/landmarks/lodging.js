import { carpentryWorkshopId } from "../roofs.js";
import { addMunicipalHouse } from "./municipalHouse.js";
import { addTerraceChalet } from "./terraceChalet.js";
import { addWorkshop } from "./workshop.js";
import { getBuildingContext } from "../context.js";
import { lodgingIds, lodgingById } from "./ids.js";

export { lodgingIds, lodgingById };

export function addLodgingFronts(sites, ctx = null) {
  const { geo } = getBuildingContext(ctx);
  if(sites.get("next"))addTerraceChalet();
  if(sites.has("schoolWest"))addMunicipalHouse();
  const workshop=sites.get("schoolSoutheast");
  if(workshop)addWorkshop(workshop,geo.reconstructedRoofs[carpentryWorkshopId].trim);
}
