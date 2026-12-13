import { byId, timeSlicer } from "../core/utils.js";

// Pilote de l'écran de chargement (script classique placé avant les données embarquées), avec un
// repli minimal s'il venait à manquer.
const win = typeof window !== "undefined" ? window : null;

export const chargement = win?.chargement ?? {
  phase: () => Promise.resolve(),
  jalon() {},
  prochaineImage: () =>
    typeof requestAnimationFrame === "function"
      ? new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
      : Promise.resolve(),
  terminer() {
    if (typeof document === "undefined") return;
    const el = byId("loading");
    if (el) el.hidden = true;
  },
  erreur(texte) {
    if (typeof document === "undefined") return;
    const el = byId("progress");
    if (el) el.textContent = texte;
  },
};

// Resolves once the next frame has been painted, so compositor animations started before a long
// synchronous task are already running when it begins.
export const yieldFrame = chargement.prochaineImage;

export { timeSlicer };
