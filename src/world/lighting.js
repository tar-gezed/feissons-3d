import * as T from "three";
import { vector } from "../core/utils.js";
import { quality } from "../core/quality.js";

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
  const reversed = renderer.state.buffers.depth.getReversed();
  sun.shadow.bias = reversed ? 0.00019 : -0.00019;
  if (reversed) {
    // three.js flags a camera as reversed only when it first renders with it. The shadow
    // matrix is computed before that, so set the flag up front for the very first update.
    sun.shadow.camera._reversedDepth = true;
    sun.shadow.camera.updateProjectionMatrix();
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
