import * as T from "three";
import { isReversedDepth } from "../core/threeCompat.js";
import { quality } from "../core/quality.js";
import { assetUrl } from "./grids.js";
import skyHorizonGLSL from "../shaders/skyHorizon.glsl?raw";
import skyVert from "../shaders/sky.vert.glsl?raw";
import skyFrag from "../shaders/sky.frag.glsl?raw";

// Clouds ray-marched offline (scripts/bake_sky.py), half resolution below pc-mid.
async function loadClouds(renderer) {
  const img = new Image();
  img.decoding = "async";
  img.src = assetUrl(`assets/textures/${quality.skyDetail === "high" ? "sky_clouds" : "sky_clouds_low"}.webp`);
  await img.decode();
  const tex = new T.Texture(img);
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.ClampToEdgeWrapping;
  tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  if (quality.releaseCpuCopies) {
    tex.onUpdate = () => {
      tex.image = null;
    };
  }
  renderer.initTexture(tex);
  return tex;
}

export async function makeSky({ scene, renderer, sunDirection, terrainGrids }) {
  const clouds = await loadClouds(renderer);
  const skyGeo = new T.SphereGeometry(97000, 42, 23);
  const skyMat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: { sun: { value: sunDirection }, uClouds: { value: clouds } },
    vertexShader: skyVert,
    fragmentShader: skyHorizonGLSL + "\n" + skyFrag,
  });
  const mesh = new T.Mesh(skyGeo, skyMat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -100;
  // The sky used to be drawn first, untested, under the whole frame. With the reversed float depth
  // buffer, the sphere (97 km, centred on the camera) lies behind every terrain point while the
  // camera is within 96 km of the farthest corner of the 88 km terrain: it is then drawn last with
  // the depth test and its cloud shader only runs on the pixels the scene leaves empty. Further
  // out (free camera near the border) and with the logarithmic fallback, which writes gl_FragDepth
  // in the scene materials, it keeps the former order. See post.render().
  const layer = new T.Group();
  layer.add(mesh);
  scene.add(layer);
  mesh.userData.late = (eye) => {
    if (!isReversedDepth(renderer)) return false;
    const [x0, z0, x1, z1] = terrainGrids.get("far").box;
    return (
      Math.hypot(
        Math.max(eye.x - x0, x1 - eye.x),
        Math.max(eye.z - z0, z1 - eye.z),
        6000 + Math.abs(eye.y)
      ) < 96000
    );
  };
  return mesh;
}
