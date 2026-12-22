import * as T from "three";
import { quality } from "../core/quality.js";
import { mirrorUniform } from "../materials/materials.js";
import { enableCameraReversedDepth, isReversedDepth } from "../core/threeCompat.js";

export function captureEnvironment({ renderer, scene, sky, lighting, stageGroup }) {
  const halfFloat = renderer.extensions.has("EXT_color_buffer_float");
  const reversed = isReversedDepth(renderer);
  const cubeRT = new T.WebGLCubeRenderTarget(quality.groundLayers ? 512 : 256, {
    type: halfFloat ? T.HalfFloatType : T.UnsignedByteType,
    format: T.RGBAFormat,
    colorSpace: T.LinearSRGBColorSpace,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
  });
  const cubeCamera = new T.CubeCamera(20, 120000, cubeRT);
  cubeCamera.position.set(-25, 320, 10);
  for (const childCam of cubeCamera.children) {
    enableCameraReversedDepth(childCam, reversed);
  }
  cubeCamera.updateMatrixWorld(true);

  const skyLayer = sky.parent;
  const hidden = [];
  const hide = (obj) => {
    if (!obj) return;
    hidden.push([obj, obj.visible]);
    obj.visible = false;
  };
  for (let i = 1; i < stageGroup.children.length; i++) {
    hide(stageGroup.children[i]);
  }
  for (const child of scene.children) {
    if (child !== stageGroup && child !== skyLayer && !child.isLight) {
      hide(child);
    }
  }

  const prevSkyPos = sky.position.clone();
  const prevSkyOrder = skyLayer ? skyLayer.renderOrder : 0;
  const prevSkyDepthTest = sky.material.depthTest;
  const prevEnv = scene.environment;
  const prevTone = renderer.toneMapping;
  const prevSpace = renderer.outputColorSpace;
  const prevTarget = renderer.getRenderTarget();

  let pmrem = null;
  let envRT;
  try {
    sky.position.copy(cubeCamera.position);
    if (skyLayer) skyLayer.renderOrder = -1;
    sky.material.depthTest = false;
    (skyLayer ?? sky).updateMatrixWorld(true);
    stageGroup.updateMatrixWorld(true);

    scene.environment = null;
    renderer.toneMapping = T.NoToneMapping;
    renderer.outputColorSpace = T.LinearSRGBColorSpace;

    // The capture runs before any shadow map exists: render it without shadows, so it does not
    // depend on what an empty shadow map compares to.
    const prevShadows = renderer.shadowMap.enabled;
    renderer.shadowMap.enabled = false;
    try {
      cubeCamera.update(renderer, scene);
    } finally {
      renderer.shadowMap.enabled = prevShadows;
    }
    pmrem = new T.PMREMGenerator(renderer);
    envRT = pmrem.fromCubemap(cubeRT.texture);
  } finally {
    // The window panes mirror the sharp capture itself.
    if (quality.groundLayers) mirrorUniform.value = cubeRT.texture;
    else cubeRT.dispose();
    pmrem?.dispose();
    for (const [obj, wasVisible] of hidden) {
      obj.visible = wasVisible;
    }
    sky.position.copy(prevSkyPos);
    if (skyLayer) skyLayer.renderOrder = prevSkyOrder;
    sky.material.depthTest = prevSkyDepthTest;
    (skyLayer ?? sky).updateMatrixWorld(true);
    renderer.toneMapping = prevTone;
    renderer.outputColorSpace = prevSpace;
    renderer.setRenderTarget(prevTarget);
    lighting?.invalidateShadows?.();
  }

  scene.environment = envRT ? envRT.texture : prevEnv;
  scene.environmentIntensity = 0.86;
  return envRT;
}
