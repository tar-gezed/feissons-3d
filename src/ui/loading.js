import { byId, timeSlicer } from "../core/utils.js";

// Pilote de l'écran de chargement (script classique placé avant les données embarquées), avec un
// repli minimal s'il venait à manquer.
export const chargement = window.chargement ?? {
  phase: () => Promise.resolve(),
  jalon() {},
  prochaineImage: () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0))),
  terminer() {
    const el = byId("loading");
    if (el) el.hidden = true;
  },
  erreur(texte) {
    const el = byId("progress");
    if (el) el.textContent = texte;
  },
};

// Resolves once the next frame has been painted, so compositor animations started before a long
// synchronous task are already running when it begins.
export const yieldFrame = chargement.prochaineImage;

export { timeSlicer };
