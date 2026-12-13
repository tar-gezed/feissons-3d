// Compatibility shim isolating Three.js r179 internal APIs and shader chunk patches
// so future upgrades (r181-r185+) fail loudly with clear diagnostics rather than silently.

let warnedProperties = false;
let warnedSmaaHelpers = false;
let warnedCameraReversedDepth = false;

export function isReversedDepth(renderer) {
  return Boolean(
    renderer?.capabilities?.reversedDepthBuffer ??
      renderer?.state?.buffers?.depth?.getReversed?.()
  );
}

export function enableCameraReversedDepth(camera, enabled = true) {
  if (!camera) return;
  const target = Boolean(enabled);
  if ("_reversedDepth" in camera) {
    camera._reversedDepth = target;
  } else if (Boolean(camera.reversedDepth) !== target && !warnedCameraReversedDepth) {
    warnedCameraReversedDepth = true;
    console.warn("[threeCompat] camera._reversedDepth is unavailable in this Three.js build.");
  }
  camera.updateProjectionMatrix?.();
}

export function installReversedDepthOpaqueSort(renderer) {
  // three.js r179 orders opaque objects that share group, renderOrder and material by projected
  // depth, ascending. With a reversed depth buffer that runs from far to near (fixed upstream in
  // r185): draw them near to far, so the depth test rejects more of the hidden fragments.
  if (isReversedDepth(renderer)) {
    renderer.setOpaqueSort((a, b) =>
      a.groupOrder !== b.groupOrder
        ? a.groupOrder - b.groupOrder
        : a.renderOrder !== b.renderOrder
          ? a.renderOrder - b.renderOrder
          : a.material.id !== b.material.id
            ? a.material.id - b.material.id
            : a.z !== b.z
              ? b.z - a.z
              : a.id - b.id
    );
  }
}

export function getSmaaLookupUrls(SMAAPass) {
  const getArea = SMAAPass?.prototype?._getAreaTexture;
  const getSearch = SMAAPass?.prototype?._getSearchTexture;
  if (typeof getArea !== "function" || typeof getSearch !== "function") {
    if (!warnedSmaaHelpers) {
      warnedSmaaHelpers = true;
      console.warn("[threeCompat] SMAAPass lookup texture helpers unavailable; disabling SMAA.");
    }
    return null;
  }
  return {
    areaUrl: getArea.call(SMAAPass.prototype),
    searchUrl: getSearch.call(SMAAPass.prototype),
  };
}

export function disableMultisampledRTT(renderer, renderTarget) {
  if (!renderTarget) return;
  if (typeof renderer?.properties?.get !== "function") {
    if (!warnedProperties) {
      warnedProperties = true;
      console.warn("[threeCompat] renderer.properties.get unavailable; cannot toggle __useRenderToTexture.");
    }
    return;
  }
  renderer.properties.get(renderTarget).__useRenderToTexture = false;
}

export function patchShaderSource(source, search, replacement, label = "shader") {
  if (typeof source !== "string" || !source.includes(search)) {
    console.warn(`[threeCompat] Shader patch anchor missing for ${label}: ${search}`);
    return source;
  }
  return source.replace(search, replacement);
}
