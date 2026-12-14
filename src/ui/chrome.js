import { byId } from "../core/utils.js";
import { placeSun } from "../world/lighting.js";

export const iconPaths = {
  village: '<path d="m3 11 6-6 6 6M5 10v10h8V10m3 1 4-4 4 4m-6-1v10h4V10M8 20v-5h3"/>',
  church: '<path d="M9 21V11l4-3 4 3v10M13 2v6m-2-4h4M9 15H4v6h18v-6h-5M12 21v-5h2v5"/>',
  cross: '<path d="M11 22V4h2v18M5 9h14v2H5M3 23l4-3m10 0 4 3"/>',
  stone: '<path d="m3 17 3-8 8-5 8 7-2 9-10 2L3 17Z"/><circle cx="9" cy="13" r="1.3"/><circle cx="15.5" cy="11" r="1.1"/><circle cx="14" cy="17" r="1.5"/>',
  chapel: '<path d="M5 22V10l8-7 8 7v12M4 11h18M11 22v-6h4v6M13 3V1"/>',
  mountains: '<path d="M2 21 10 6l5 9 4-12 8 18H2Zm6-11 2 3 2-3m5 2 2 2 2-2"/>',
};

// Sky fill per view. The shadows themselves follow the camera (world/lighting.js); only the
// close-up of the carved stone, in the shade of its grove, gets a brighter fill.
export function viewLightingParams(view) {
  const id = view?.id;
  return {
    hemiIntensity: id === "stone" ? 0.95 : 0.62,
    fillIntensity: id === "stone" ? 0.2 : 0.08,
  };
}

export function showViewText(view) {
  document.body.classList.toggle("detail-view", !["panorama", "vanoise"].includes(view.id));
  byId("site-name").textContent = view.title;
  byId("site-type").textContent = view.type;
  byId("site-caption").textContent = view.caption;
}

export function showViewDetails(view, target, lighting, sunDirection) {
  showViewText(view);
  if (lighting) {
    const { hemiIntensity, fillIntensity } = viewLightingParams(view);
    placeSun(lighting, target, sunDirection);
    lighting.hemi.intensity = hemiIntensity;
    lighting.fill.intensity = fillIntensity;
  }
}
