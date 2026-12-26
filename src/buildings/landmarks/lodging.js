import { addMunicipalHouse } from "./municipalHouse.js";
import { addTerraceChalet } from "./terraceChalet.js";
import { lodgingIds, lodgingById } from "./ids.js";

export { lodgingIds, lodgingById };

export function addLodgingFronts(sites) {
  if(sites.get("next"))addTerraceChalet();
  if(sites.has("schoolWest"))addMunicipalHouse();
}
