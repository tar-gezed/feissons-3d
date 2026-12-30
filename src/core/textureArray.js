import * as T from "three";
import { fetchWithRetry } from "../world/fetchBinary.js";
import { assetUrl } from "../world/grids.js";

/** The tiling ground and wall layers (scripts/bake_relief.py), shared by the terrain and the façades; null without them. */
export const groundLayersUniform = { value: null };

/** Decodes an image off the main thread, colours untouched under transparent pixels. */
export async function loadBitmap(path, options = {}) {
  const blob = await fetchWithRetry(assetUrl(path), { parse: (response) => response.blob() });
  return createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none", ...options });
}

/**
 * A texture whose image is decoded before it is handed to the GPU: an <img> is decoded again while it is uploaded, up to
 * 0.3 s of a frozen page for the largest. `flipY` is settled here, WebGL does not turn an ImageBitmap over.
 */
export async function loadDecodedTexture(path, { flipY = true, ...options } = {}) {
  const texture = new T.Texture(await loadBitmap(path, { imageOrientation: flipY ? "flipY" : "from-image", ...options }));
  texture.flipY = flipY;
  texture.needsUpdate = true;
  return texture;
}

/** One image per layer of a mipmapped sampler2DArray, uploaded without a detour through the CPU. */
export async function loadTextureArray(renderer, paths, { colorSpace, size, wrap = T.ClampToEdgeWrapping, anisotropy = 1 }) {
  const texture = new T.DataArrayTexture(null, size, size, paths.length);
  texture.format = T.RGBAFormat;
  texture.type = T.UnsignedByteType;
  texture.colorSpace = colorSpace;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.wrapS = texture.wrapT = wrap;
  texture.anisotropy = anisotropy;
  texture.generateMipmaps = true;
  // Storage only: the layers arrive one by one below.
  texture.source.dataReady = false;
  texture.needsUpdate = true;
  renderer.initTexture(texture);
  texture.generateMipmaps = false;
  const source = new T.Texture();
  await Promise.all(
    paths.map(async (path, layer) => {
      const bitmap = await loadBitmap(path);
      source.image = bitmap;
      renderer.copyTextureToTexture(source, texture, null, new T.Vector3(0, 0, layer));
      bitmap.close();
      source.image = null;
    })
  );
  // The mip chain once, after the last layer.
  const gl = renderer.getContext();
  renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, renderer.properties.get(texture).__webglTexture);
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
  renderer.state.unbindTexture();
  return texture;
}
