import * as T from "three";
import { loadBitmap } from "../core/textureArray.js";

export async function loadCard(path, colorSpace, anisotropy, wrap = T.ClampToEdgeWrapping) {
  const texture = new T.Texture(await loadBitmap(path));
  texture.flipY = false;
  texture.colorSpace = colorSpace;
  texture.wrapS = texture.wrapT = wrap;
  texture.anisotropy = anisotropy;
  texture.needsUpdate = true;
  return texture;
}

/** Leaves of the hedges, bushes and creepers (tools/foliage/hedge_leaves.py): data mixed with their hue by leafMaterial(). */
export async function loadHedgeLeaves(anisotropy, renderer) {
  const [leaves, normal] = await Promise.all([
    loadCard("assets/textures/hedge_leaves.webp", T.NoColorSpace, anisotropy(4)),
    loadCard("assets/textures/hedge_leaves_normal.webp", T.NoColorSpace, anisotropy(2)),
  ]);
  for (const texture of [leaves, normal]) renderer?.initTexture(texture);
  return { leaves, normal };
}

/** Leaves and bark of a grown tree (tools/foliage/orchard_textures.py, wild_textures.py). */
export async function orchardMaps(kind, wood, anisotropy, renderer, suffix = "") {
  const path = `assets/textures/tree_${kind}`, trunk = `assets/textures/tree_${wood}`;
  const [albedo, normal, bark, barkNormal] = await Promise.all([
    loadCard(`${path}_leaf${suffix}.webp`, T.SRGBColorSpace, anisotropy(4)),
    loadCard(`${path}_leaf_normal${suffix}.webp`, T.NoColorSpace, anisotropy(2)),
    loadCard(`${trunk}_bark${suffix}.webp`, T.SRGBColorSpace, anisotropy(8), T.RepeatWrapping),
    loadCard(`${trunk}_bark_normal${suffix}.webp`, T.NoColorSpace, anisotropy(4), T.RepeatWrapping),
  ]);
  for (const texture of [albedo, normal, bark, barkNormal]) renderer?.initTexture(texture);
  return { albedo, normal, bark, barkNormal };
}
