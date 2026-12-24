import * as T from "three";
import { enableCameraReversedDepth, isReversedDepth } from "../core/threeCompat.js";

// The ground has the longest shader of the scene and reads as many textures as a phone allows. Some mobile drivers accept
// its program and then draw nothing with it, without a word: the village hangs in the sky. Drawing a few pixels of it and
// reading them back is the only proof; a driver that fails gets a simpler ground.
const SIZE = 16;

/** Function telling whether `material` leaves pixels when it draws the ground around (x, z), as in a real frame. */
export function groundProbe({ renderer, scene, stageGroup, landscape, material: ground, x = 0, z = 0, y = 0 }) {
  const camera = new T.OrthographicCamera(-60, 60, 60, -60, 1, 2000);
  enableCameraReversedDepth(camera, isReversedDepth(renderer));
  camera.up.set(0, 0, -1);
  camera.position.set(x, y + 1000, z);
  camera.lookAt(x, y, z);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
  return (material = ground) => {
    const hidden = [...scene.children.filter((o) => o !== stageGroup && !o.isLight), ...stageGroup.children.filter((o) => o !== landscape)]
      .filter((o) => o.visible);
    const receivers = [];
    landscape.traverse((mesh) => mesh.material === ground && receivers.push(mesh));
    const target = new T.WebGLRenderTarget(SIZE, SIZE, { type: T.HalfFloatType, depthTexture: new T.DepthTexture(SIZE, SIZE, T.FloatType) });
    const saved = {
      target: renderer.getRenderTarget(),
      color: renderer.getClearColor(new T.Color()),
      alpha: renderer.getClearAlpha(),
      shadows: renderer.shadowMap.autoUpdate,
      background: scene.background,
    };
    const pixels = new Uint16Array(SIZE * SIZE * 4);
    try {
      for (const o of hidden) o.visible = false;
      for (const mesh of receivers) mesh.material = material;
      scene.background = null;
      renderer.shadowMap.autoUpdate = false;
      renderer.setClearColor(0x000000, 0);
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.readRenderTargetPixels(target, 0, 0, SIZE, SIZE, pixels);
    } finally {
      for (const o of hidden) o.visible = true;
      for (const mesh of receivers) mesh.material = ground;
      scene.background = saved.background;
      renderer.shadowMap.autoUpdate = saved.shadows;
      renderer.setRenderTarget(saved.target);
      renderer.setClearColor(saved.color, saved.alpha);
      target.depthTexture.dispose();
      target.dispose();
    }
    // Opaque pixels, neither missing nor NaN (exponent bits all set).
    let drawn = 0;
    for (let i = 0; i < pixels.length; i += 4) if (pixels[i + 3] && (pixels[i + 1] & 0x7c00) !== 0x7c00) drawn++;
    return drawn > (SIZE * SIZE) / 2;
  };
}

/** Gives the ground the first of the `simpler` shaders that draws. Returns how many were refused before it. */
export function ensureGround({ probe, material, simpler, plain = new T.MeshBasicMaterial() }) {
  // Where the plainest material leaves nothing either, it is the reading back that fails: the ground stays as it is.
  if (probe() || !probe(plain)) return 0;
  for (const [i, make] of simpler.entries()) {
    const recipe = make();
    material.onBeforeCompile = recipe.onBeforeCompile;
    material.customProgramCacheKey = recipe.customProgramCacheKey;
    material.needsUpdate = true;
    if (probe()) return i + 1;
  }
  return simpler.length + 1;
}
