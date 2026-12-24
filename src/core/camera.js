import { clamp, mix, smooth, vector } from "../core/utils.js";
import { ground } from "../world/grids.js";

export const viewpoints = [
  { id: "panorama", name: "Le village", sub: "Panorama de la vallée", icon: "village", type: "Vallée de la Tarentaise", title: "Feissons-sur-Salins", caption: "Un village perché au-dessus de la confluence des vallées alpines.", position: [458, 343, 528], target: [-220, 108, -214], fov: 49, bearing: "NW" },
  { id: "house", name: "Maison du Villard", sub: "Photo et LiDAR", icon: "village", type: "Le Villard · relevé photo et LiDAR", title: "Maison du Villard", caption: "Reconstruite à partir de six photographies de drone et du nuage de points IGN classifié.", position: [-59, 9.54, 216], target: [-61.3, 10.0, 201.4], fov: 55, bearing: "N" },
  { id: "church", name: "Saint-Maurice", sub: "Église baroque", icon: "church", type: "Patrimoine du village · vers 1760", title: "Église Saint-Maurice", caption: "Le portail tourné vers la vallée, les cadrans solaires et le clocher savoyard galbé.", position: [223, 91.7, 113], target: [268, 82.3, 77], fov: 49, bearing: "NE" },
  { id: "cross", name: "La Croix", sub: "Belvédère à 1 389 m", icon: "cross", type: "Promontoire rocheux · 1 389 m", title: "La Croix de Feissons", caption: "La croix en bois sombre, la table d’orientation et le panorama sur Moûtiers.", position: [-486.9, 190.2, -673.13], target: [-487.5, 189.75, -680.77], fov: 47, bearing: "N" },
  { id: "stone", name: "Les cupules", sub: "La Charpine", icon: "stone", type: "Patrimoine préhistorique · La Charpine", title: "La Pierre à cupules", caption: "Un bloc de grès de 1,80 m creusé d’une soixantaine de cupules.", position: [0, 0, 0], target: [0, 0, 0], fov: 47, bearing: "NW" },
  { id: "chapel", name: "La Salette", sub: "Pré Benoît · 1779", icon: "chapel", type: "Pré Benoît · 1779", title: "Notre-Dame de la Salette", caption: "La petite chapelle à flanc de coteau, restaurée par des bénévoles en 2016.", position: [-48.35, 239.0, -512.35], target: [-43.75, 237.35, -522.0], fov: 46, bearing: "NW" },
  { id: "mairie", name: "École et mairie", sub: "Rue de l’Ancien-Four", icon: "village", type: "Chef-lieu · rue de l’Ancien-Four", title: "École et mairie", caption: "La façade sur rue et les volumes attenants de l’école.", position: [-14.25, 0, -3.45], target: [-23.2, 58.45, 7.82], fov: 61, bearing: "S" },
  { id: "hall", name: "Salle des fêtes", sub: "Au-dessus du cimetière", icon: "village", type: "Chef-lieu · salle communale", title: "Salle des fêtes", caption: "La façade vitrée en bois et sa toiture végétalisée relevée.", position: [240.0, 83.1, 57.7], target: [265.8, 73.65, 32.0], fov: 46, bearing: "NE" },
  { id: "vanoise", name: "La Vanoise", sub: "Panorama vers l’est", icon: "mountains", type: "Vue vers la Vanoise", title: "L’horizon alpin", caption: "Le relief mesuré, du village jusqu’aux lointaines crêtes.", position: [-591, 307, 126], target: [560, 144, 100], fov: 51, bearing: "E" },
];

export function createCameraState(camera = null) {
  return {
    camera,
    activeView: null,
    viewTarget: null,
    cameraFlight: null,
  };
}

export function cameraPose(view, geo) {
  const position = vector(...view.position);
  const target = vector(...view.target);
  if (["chapel", "cross", "mairie"].includes(view.id)) position.y = ground(position.x, position.z) + 1.65;
  if (view.id === "stone") {
    const [x, z] = geo.landmarks.cupules;
    target.set(x - 0.21, ground(x, z) + 0.3, z - 0.2);
    position.set(x + 1.09, ground(x + 1.09, z + 1.15) + 1.56, z + 1.15);
  }
  const pose = view.id === "house" ? geo.targetHouse.frontPose : null;
  if (pose) {
    position.set(...pose.position);
    target.copy(position).lerp(vector(...pose.target), 0.295);
  }
  return {
    position,
    target,
    up: vector(...(pose?.up || [0, 1, 0])),
    fov: pose?.fov || view.fov,
    near: view.id === "stone" ? 0.025 : 0.12,
  };
}

// Keep a usable horizontal angle in portrait without moving close-up shots into the terrain.
export function framedFov(fov, aspect) {
  const portraitWeight = 1 - smooth(0.58, 1, aspect);
  const horizontal = (Math.max(40, fov * 0.82) * Math.PI) / 180;
  const vertical = (2 * Math.atan(Math.tan(horizontal / 2) / aspect) * 180) / Math.PI;
  return mix(fov, clamp(vertical, fov, 84), portraitWeight);
}

export function applyCameraPose(state, pose) {
  const { camera } = state;
  camera.position.copy(pose.position);
  camera.up.copy(pose.up);
  state.viewTarget = pose.target.clone();
  camera.fov = pose.fov;
  camera.near = pose.near;
  camera.updateProjectionMatrix();
  camera.lookAt(state.viewTarget);
  camera.updateMatrixWorld();
}
