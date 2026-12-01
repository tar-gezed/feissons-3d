import * as T from "three";
import { vector } from "../core/utils.js";
import { quality } from "../core/quality.js";

export function makeLighting({ scene, renderer, sunDirection, shadowMapSize = quality.shadowMapSize }) {
  const hemi = new T.HemisphereLight(0xd4e3fa, 0xc9b99f, 0.94);
  const sun = new T.DirectionalLight(0xffe2c2, 2.45);
  const fill = new T.AmbientLight(0xd3dcef, 0.18);
  const focus = vector(-25, 69, 10);
  sun.target.position.copy(focus);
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
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  const g = context.createLinearGradient(0, 0, 0, 128);
  for (const [s, c] of [
    [0, "#749cdd"],
    [0.36, "#b2c9db"],
    [0.48, "#f8bf89"],
    [0.52, "#bfa184"],
    [0.65, "#534b39"],
    [1, "#3c4937"],
  ]) {
    g.addColorStop(s, c);
  }
  context.fillStyle = g;
  context.fillRect(0, 0, 256, 128);
  const g2 = context.createRadialGradient(69, 59, 0, 69, 59, 33);
  g2.addColorStop(0, "#fff5cddd");
  g2.addColorStop(1, "#ffd09100");
  context.fillStyle = g2;
  context.fillRect(0, 0, 256, 128);
  const env = new T.CanvasTexture(canvas);
  env.mapping = T.EquirectangularReflectionMapping;
  env.colorSpace = T.SRGBColorSpace;
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(env).texture;
  scene.environmentIntensity = 0.38;
  env.dispose();
  pmrem.dispose();
  return { hemi, sun, fill };
}

export function placeSun(lighting, target, half, sunDirection) {
  const { sun } = lighting;
  sun.target.position.copy(target);
  sun.position.copy(target).addScaledVector(sunDirection, 620);
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.needsUpdate = true;
}
