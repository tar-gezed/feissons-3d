import * as T from "three";
import { vector } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { enableCameraReversedDepth, isReversedDepth } from "../core/threeCompat.js";

export const sunShadowBox = { value: new T.Vector3(-25, 10, 440) };

export function makeLighting({ scene, renderer, sunDirection, shadowMapSize = quality.shadowMapSize }) {
  const hemi = new T.HemisphereLight(0xd4e3fa, 0xc9b99f, 0.94);
  const sun = new T.DirectionalLight(0xffe2c2, 2.45);
  const fill = new T.AmbientLight(0xd3dcef, 0.18);
  const focus = vector(-25, 69, 10);
  sun.target.position.copy(focus);
  sunShadowBox.value.set(focus.x, focus.z, 440);
  sun.position.copy(focus).addScaledVector(sunDirection, 620);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -440;
  sun.shadow.camera.right = sun.shadow.camera.top = 440;
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 1480;
  // A reversed depth buffer stores 1 - z for the orthographic shadow camera and inverts the
  // shadow comparison, so the same acne offset has the opposite sign.
  const reversed = isReversedDepth(renderer);
  sun.shadow.bias = reversed ? 0.00019 : -0.00019;
  if (reversed) {
    // three.js flags a camera as reversed only when it first renders with it. The shadow
    // matrix is computed before that, so set the flag up front for the very first update.
    enableCameraReversedDepth(sun.shadow.camera, true);
  }
  sun.shadow.normalBias = 0.14;
  sun.shadow.radius = 2.1;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(hemi, sun, sun.target, fill);
  return { hemi, sun, fill };
}

export function placeSun(lighting, target, half, sunDirection) {
  const { sun } = lighting;
  sun.target.position.copy(target);
  sunShadowBox.value.set(target.x, target.z, half);
  sun.position.copy(target).addScaledVector(sunDirection, 620);
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.needsUpdate = true;
}

export function resizeShadowMap(lighting, size) {
  const shadow = lighting?.sun?.shadow;
  if (!shadow || !size || (shadow.mapSize.x === size && shadow.mapSize.y === size)) return;
  shadow.map?.dispose();
  shadow.map = null;
  shadow.mapSize.set(size, size);
  shadow.needsUpdate = true;
}
