import * as T from "three";
import { loadBitmap } from "../core/textureArray.js";

const cards = new Map();

async function loadCard(path, colorSpace, anisotropy) {
  const texture = new T.Texture(await loadBitmap(path));
  texture.flipY = false;
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = T.ClampToEdgeWrapping;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

/** Leaf clumps rendered in Blender (tools/foliage), shared by the close trees, the hedges and the bushes. */
export function foliageCard(kind, anisotropy, renderer) {
  if (!cards.has(kind)) {
    cards.set(
      kind,
      Promise.all([
        loadCard(`assets/textures/tree_card_${kind}.webp`, T.SRGBColorSpace, anisotropy(4)),
        loadCard(`assets/textures/tree_card_${kind}_normal.webp`, T.NoColorSpace, anisotropy(2)),
      ]).then(([albedo, normal]) => {
        renderer?.initTexture(albedo);
        renderer?.initTexture(normal);
        return { albedo, normal };
      })
    );
  }
  return cards.get(kind);
}
