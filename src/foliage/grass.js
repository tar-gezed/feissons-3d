import * as T from "three";
import { physical, waterTime } from "../materials/materials.js";
import swardClumpGLSL from "../shaders/swardClump.glsl?raw";
import leafFallGLSL from "../shaders/leafFall.glsl?raw";
import grassBladeGLSL from "../shaders/grassBlade.vert.glsl?raw";
import { ground } from "../world/grids.js";
import { enableCameraReversedDepth, isReversedDepth } from "../core/threeCompat.js";

// 3D grass blades around a camera near the ground (profiles with `grassBlades`).
//
// The blades take everything from the ground under them, so that they grow out of it rather than
// sit on it: a bake around the camera (three small orthographic renders, redone when the camera
// has moved BAKE_MOVE metres) stores, per texel of 12.5 to 20 cm,
//   - albedo:  the terrain colour seen from the side and the blade cover (no blades on roads,
//              tracks, rock, forest floor), from the terrain material's albedo variant;
//   - height:  the terrain surface height and normal;
//   - blocker: the lowest building, terrace, wall or ground mesh above the point, seen from below:
//              no blades through a terrace, a car park or the asphalt meshes of the village.
// The blades are lit as the ground is: the same baked sun visibility (world/sunBake.js), valley
// shade and detail cascade, plus a little sun translucency. They do not cast shadows, so the
// precomputed shadows do not change.
//
// Geometry: none in memory. The vertex shader (shaders/grassBlade.vert.glsl) draws a blade from its number: place,
// tuft, height and tone are random functions of the number and of its sector, a square of SECTOR metres fixed in
// the world, so moving the camera moves no blade. References: Ghost of Tsushima (tufts that share their height, tone
// and lean; fewer but wider blades far away; two meshes that meet unseen) and Jahrmann and Wimmer, "Responsive
// Real-Time Grass Rendering" (far blades at least a pixel wide).
//   - all the blades up to `full` metres, then as 1/distance, wider as they thin out, up to `radius`;
//   - seven vertices per blade within NEAR metres, a single triangle beyond;
//   - a sector draws the first blades of its list, as many as its nearest point keeps; the shader sorts out the rest.
// The cover baked with the ground colour thins the blades out (forest floor, road edges) rather than shortening them.
//
// Culling: one draw per sector; those outside the camera's view (behind it, beside it) are not drawn, so the vertex
// work follows the field of view rather than the whole disc.

const SECTOR = 10;
const NEAR = 26;
const NEAR_VERTICES = 7;
const NEAR_TRIANGLES = [0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6];
const MAX_HEIGHT_ABOVE_GROUND = 32; // camera height above which the blades are hidden
const FADE_HEIGHT = 22; // and from which they shrink
const BAKE_TEXEL = 0.125;
const BAKE_LARGEST = 1536;
const BAKE_SNAP = 4;
const BAKE_MOVE = 12;
const BLOCK_HEIGHT = 1.2; // anything whose underside is lower than this above the ground blocks blades

// Quality option `grassBlades`: disc radius (m), blades per m2 near the camera, distance they are all kept to (m),
// tallest common blade (m), width of the blades against their real one (fewer blades have to be broader), how fast they
// thin out beyond `full` (1: as 1/distance).
export const GRASS_DEFAULTS = { radius: 40, density: 380, full: 3.5, height: 0.28, broad: 1, fall: 1 };

/** Share of the blades drawn at a distance. */
export const grassDensity = (distance, full, fall = 1) => Math.min(1, (full / Math.max(distance, 0.01)) ** fall);

// Whether the box [min, max] is at least partly inside the four side planes of the frustum (the
// near and far planes are left out: they move with the reversed depth projection).
function boxInSides(planes, min, max) {
  for (let k = 0; k < 4; k++) {
    const { normal, constant } = planes[k];
    const x = normal.x > 0 ? max.x : min.x;
    const y = normal.y > 0 ? max.y : min.y;
    const z = normal.z > 0 ? max.z : min.z;
    if (normal.x * x + normal.y * y + normal.z * z + constant < 0) return false;
  }
  return true;
}

const glslFloat = (value) => (Number.isInteger(value) ? value.toFixed(1) : String(value));
const grassVertex = ({ radius, density, full, height, broad, fall }) => /* glsl */ `
#define GRASS_SECTOR ${glslFloat(SECTOR)}
#define GRASS_RADIUS ${glslFloat(radius)}
#define GRASS_FULL ${glslFloat(full)}
#define GRASS_HEIGHT ${glslFloat(height)}
#define GRASS_BROAD ${glslFloat(broad)}
#define GRASS_FALL ${glslFloat(fall)}
#define GRASS_COUNT ${glslFloat(density * SECTOR * SECTOR)}
#define GRASS_BLOCK_HEIGHT ${glslFloat(BLOCK_HEIGHT)}
uniform vec4 uGrassBake;
uniform sampler2D uGrassAlbedo, uGrassHeight, uGrassBlock;
uniform float uGrassTime, uGrassShown;
varying vec3 vGrassColor;
varying float vGrassT;
float gHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
// PCG3D (Jarzynski and Olano, "Hash Functions for GPU Rendering").
vec3 grassRandom(uvec3 v){
  v = v * 1664525u + 1013904223u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  v ^= v >> 16u;
  v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y;
  return vec3(v >> 8u) * (1. / 16777216.);
}
${swardClumpGLSL}`;

export function createGrass({ renderer, quality, grassGround, landscape, terrainMaterial, blockers, parent }) {
  const supported = renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float");
  if (!supported) {
    return { update: () => false, prewarm: () => Promise.resolve(), showOne() {}, invalidate() {}, get active() { return false; } };
  }
  const reversed = isReversedDepth(renderer);
  const options = { ...GRASS_DEFAULTS, ...(typeof quality.grassBlades === "object" ? quality.grassBlades : {}) };
  // The bake holds the blade disc wherever the camera is between two bakes.
  const BAKE_SPAN = 2 * (options.radius + BAKE_MOVE + BAKE_SNAP * 2);
  const BAKE_SIZE = Math.min(BAKE_LARGEST, Math.round(BAKE_SPAN / BAKE_TEXEL));
  const rtOptions = {
    type: T.HalfFloatType,
    format: T.RGBAFormat,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: false,
    depthBuffer: true,
  };
  // With its smaller levels: the cover around a blade tells whether it stands on a verge.
  const albedoRT = new T.WebGLRenderTarget(BAKE_SIZE, BAKE_SIZE, { ...rtOptions, minFilter: T.LinearMipmapNearestFilter, generateMipmaps: true });
  const heightRT = new T.WebGLRenderTarget(BAKE_SIZE, BAKE_SIZE, rtOptions);
  const blockRT = new T.WebGLRenderTarget(BAKE_SIZE, BAKE_SIZE, rtOptions);

  const heightMaterial = new T.ShaderMaterial({
    uniforms: { uBaseY: { value: 0 } },
    vertexShader: /* glsl */ `
      uniform float uBaseY;
      varying vec3 vN;
      varying float vY;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
        vY = w.y - uBaseY;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN;
      varying float vY;
      void main() { gl_FragColor = vec4(vY, vN.x, vN.z, 1.); }`,
  });
  // Blockers, seen from below: the height of the lowest surface (instanced and batched meshes
  // included, through MeshBasicMaterial's own vertex chunks).
  const blockUniforms = { uCamY: { value: 0 }, uBaseY: { value: 0 } };
  const blockMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide });
  blockMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, blockUniforms);
    shader.vertexShader =
      "uniform float uCamY;\nvarying float vBlockY;\n" +
      shader.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvBlockY = uCamY - mvPosition.z;");
    shader.fragmentShader =
      "uniform float uBaseY;\nvarying float vBlockY;\n" +
      shader.fragmentShader.replace(
        "#include <dithering_fragment>",
        "#include <dithering_fragment>\ngl_FragColor = vec4(vBlockY - uBaseY, 1., 0., 1.);"
      );
  };
  blockMaterial.customProgramCacheKey = () => "grass blockers";

  const bakeCamera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 400);
  bakeCamera.up.set(0, 0, -1);
  if (reversed) enableCameraReversedDepth(bakeCamera, true);
  const bakeScene = new T.Scene();
  bakeScene.matrixWorldAutoUpdate = false;
  const blockScene = new T.Scene();
  blockScene.matrixWorldAutoUpdate = false;
  blockScene.overrideMaterial = blockMaterial;

  const uniforms = {
    ...grassGround.uniforms,
    uGrassBake: { value: new T.Vector4() },
    uGrassAlbedo: { value: albedoRT.texture },
    uGrassHeight: { value: heightRT.texture },
    uGrassBlock: { value: blockRT.texture },
    uGrassTime: { value: 0 },
    uGrassShown: { value: 1 },
  };
  const bladeMaterial = (near) => physical(
    { color: 0xffffff, roughness: 0.82, side: T.DoubleSide },
    {
      key: near ? "grass blades" : "far grass blades",
      sways: near,
      defines: near ? { GRASS_NEAR: 1 } : null,
      uniforms,
      vertex: grassGround.alpineVertex + leafFallGLSL + grassVertex(options),
      transform: grassBladeGLSL + grassGround.alpineShadeAt("(modelMatrix*vec4(transformed,1.)).xz"),
      declarations: grassGround.sunBakeDeclarations + "varying vec3 vGrassColor;\nvarying float vGrassT;\nvarying vec2 vAlpineShade;\n",
      colorFragment: "diffuseColor.rgb=vGrassColor*mix(vec3(.16),vec3(1.20,1.20,.98),smoothstep(0.,.85,vGrassT));",
      // Both faces take the blade's normal: three.js flips it on back faces.
      normalMaps: "normal=normalize(vNormal);",
      lightsEnd: [
        "float tInSunShadow=alpineShadowCover;",
        "float tSunVis=mix(vAlpineShade.r,1.0,tInSunShadow);",
        "float tValleyAo=mix(mix(0.68,1.0,smoothstep(0.45,0.90,vAlpineShade.g)),1.0,tInSunShadow*0.85)*mix(alpineGroundSky,1.,.25*vGrassT);",
        "reflectedLight.directDiffuse*=tSunVis;",
        "reflectedLight.directSpecular*=tSunVis*.05;",
        "reflectedLight.indirectDiffuse*=tValleyAo;",
        // The faces of a blade point everywhere: seen flat, against the sun, a meadow does not whiten like one smooth sheet. More than
        // this, and the blades stood out as a mint-coloured carpet on the ground behind them.
        "reflectedLight.indirectSpecular*=tValleyAo*.08;",
        // Sunlight through the blades, seen against the sun; the ground has none, so it fades before the last blades.
        "#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )",
        "float gBack=pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),4.);",
        "reflectedLight.directDiffuse+=directionalLights[0].color*alpineSunShadow*tSunVis*diffuseColor.rgb*vec3(.85,1.,.45)*gBack*vGrassT*.26*(1.-smoothstep(5.,24.,length(vViewPosition)));",
        "#endif",
      ].join("\n"),
    }
  );
  // Two pools of meshes, given to the sectors in view at each frame. Same index for all the near ones.
  const perSector = Math.round(options.density * SECTOR * SECTOR);
  const nearIndex = new Uint32Array(perSector * NEAR_TRIANGLES.length);
  for (let i = 0; i < perSector; i++) nearIndex.set(NEAR_TRIANGLES.map((k) => i * NEAR_VERTICES + k), i * NEAR_TRIANGLES.length);
  const index = new T.BufferAttribute(nearIndex, 1);
  const mesh = new T.Group();
  mesh.name = "grass blades";
  mesh.visible = false;
  mesh.matrixAutoUpdate = false;
  const pool = (near) => {
    const material = bladeMaterial(near), verticesPerBlade = near ? NEAR_TRIANGLES.length : 3, meshes = [];
    let used = 0;
    const grow = () => {
      const g = new T.BufferGeometry();
      if (near) g.setIndex(index);
      g.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
      const m = new T.Mesh(g, material);
      m.name = near ? "grass sector" : "far grass sector";
      m.frustumCulled = m.castShadow = m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false;
      m.receiveShadow = true;
      meshes.push(m);
      mesh.add(m);
    };
    // One mesh from the start: renderer.compileAsync(scene) finds the material of the blades while the page loads.
    grow();
    return {
      start: () => (used = 0),
      draw(x, z, blades, order) {
        if (used === meshes.length) grow();
        const m = meshes[used++];
        m.visible = true;
        m.renderOrder = order;
        m.matrixWorld.makeTranslation(x, 0, z);
        m.geometry.setDrawRange(0, blades * verticesPerBlade);
      },
      end() {
        for (let i = used; i < meshes.length; i++) meshes[i].visible = false;
      },
    };
  };
  const nearPool = pool(true), farPool = pool(false);
  parent.add(mesh);
  mesh.updateMatrixWorld(true);
  const frustum = new T.Frustum();
  const viewProjection = new T.Matrix4();
  const boxMin = new T.Vector3();
  const boxMax = new T.Vector3();

  const bake = { x: NaN, z: NaN, y: 0, dirty: true };
  const saved = { color: new T.Color(), alpha: 1, autoClear: true, target: null };

  function renderPass(rt, scene, cx, cz, camY, lookUp) {
    const half = BAKE_SPAN / 2;
    bakeCamera.position.set(cx, camY, cz);
    bakeCamera.lookAt(cx, camY + (lookUp ? 1000 : -1000), cz);
    Object.assign(bakeCamera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 400 });
    bakeCamera.updateProjectionMatrix();
    bakeCamera.updateMatrixWorld(true);
    renderer.setRenderTarget(rt);
    renderer.clear(true, true, false);
    renderer.render(scene, bakeCamera);
  }

  // Proxies of the near terrain meshes on view, sharing their geometry.
  function terrainProxies() {
    const albedoMaterial = grassGround.makeAlbedoMaterial();
    bakeScene.clear();
    const terrain = [];
    landscape.traverse((m) => {
      if (m.isMesh && m.visible && m.material === terrainMaterial) terrain.push(m);
    });
    return terrain.map((m) => {
      const p = new T.Mesh(m.geometry, albedoMaterial);
      p.matrixAutoUpdate = false;
      p.matrixWorldAutoUpdate = false;
      p.matrixWorld.copy(m.matrixWorld);
      p.receiveShadow = false;
      bakeScene.add(p);
      return p;
    });
  }

  /**
   * While the loading screen is up: one blade of each kind in the next image, wherever the camera is. From the height of the first
   * view no sector is in the field, so that the blades were first drawn, and their two programs built, in the middle of
   * the first descent: 0.7 s without an image, towards every place.
   */
  function showOne(shown, camera = null) {
    mesh.visible = shown;
    nearPool.start();
    farPool.start();
    if (shown) for (const one of [nearPool, farPool]) one.draw(camera.position.x, camera.position.z, 1, 3);
    nearPool.end();
    farPool.end();
  }

  // Compiles the shaders of the bake in the background, then bakes once, before the first descent to the ground.
  function prewarm() {
    if (!quality.grassBlades || !renderer.compileAsync) return Promise.resolve();
    const target = renderer.getRenderTarget();
    const pending = [];
    try {
      const proxies = terrainProxies();
      renderer.setRenderTarget(albedoRT);
      pending.push(renderer.compileAsync(bakeScene, bakeCamera));
      for (const p of proxies) p.material = heightMaterial;
      renderer.setRenderTarget(heightRT);
      pending.push(renderer.compileAsync(bakeScene, bakeCamera));
    } finally {
      bakeScene.clear();
      renderer.setRenderTarget(target);
    }
    return Promise.all(pending).then(() => {
      warming = true;
    });
  }

  function rebake(cx, cz) {
    const baseY = ground(cx, cz);
    const proxies = terrainProxies();
    saved.target = renderer.getRenderTarget();
    renderer.getClearColor(saved.color);
    saved.alpha = renderer.getClearAlpha();
    saved.autoClear = renderer.autoClear;
    const shadowAuto = renderer.shadowMap.autoUpdate;
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = false;
    renderer.setClearColor(0x000000, 0);
    try {
      renderPass(albedoRT, bakeScene, cx, cz, baseY + 200, false);
      for (const p of proxies) p.material = heightMaterial;
      heightMaterial.uniforms.uBaseY.value = baseY;
      renderPass(heightRT, bakeScene, cx, cz, baseY + 200, false);
      // Blockers from below: the camera sits under the ground, the sky and terrain are not drawn.
      blockUniforms.uCamY.value = baseY - 150;
      blockUniforms.uBaseY.value = baseY;
      blockScene.children = blockers;
      renderPass(blockRT, blockScene, cx, cz, baseY - 150, true);
    } finally {
      blockScene.children = [];
      bakeScene.clear();
      renderer.setRenderTarget(saved.target);
      renderer.setClearColor(saved.color, saved.alpha);
      renderer.autoClear = saved.autoClear;
      renderer.shadowMap.autoUpdate = shadowAuto;
    }
    bake.x = cx;
    bake.z = cz;
    bake.y = baseY;
    bake.dirty = false;
    uniforms.uGrassBake.value.set(cx - BAKE_SPAN / 2, cz - BAKE_SPAN / 2, BAKE_SPAN, baseY);
  }

  let active = false;
  let warming = false;
  // Called before each frame. Returns whether the blades are drawn (and so animated).
  function update(camera, now = performance.now()) {
    const p = camera.position;
    active = Boolean(quality.grassBlades) && p.y - ground(p.x, p.z) < MAX_HEIGHT_ABOVE_GROUND;
    const warm = warming && !active;
    warming = false;
    mesh.visible = active || warm;
    if (!mesh.visible) return false;
    const cx = Math.round(p.x / BAKE_SNAP) * BAKE_SNAP;
    const cz = Math.round(p.z / BAKE_SNAP) * BAKE_SNAP;
    if (bake.dirty || Math.hypot(p.x - bake.x, p.z - bake.z) > BAKE_MOVE) rebake(cx, cz);
    uniforms.uGrassShown.value = 1 - T.MathUtils.smoothstep(p.y - ground(p.x, p.z), FADE_HEIGHT, MAX_HEIGHT_ABOVE_GROUND);
    uniforms.uGrassTime.value = waterTime.value = (now / 1000) % 3600;
    drawSectors(camera);
    return active;
  }

  // Draws the sectors whose box (bent blades included) is in the camera's field of view.
  function drawSectors(camera) {
    camera.updateMatrixWorld();
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProjection);
    const { x: px, z: pz } = camera.position, reach = Math.ceil(options.radius / SECTOR), pad = 0.4;
    const ci = Math.floor(px / SECTOR), cj = Math.floor(pz / SECTOR);
    nearPool.start();
    farPool.start();
    for (let j = cj - reach; j <= cj + reach; j++) {
      for (let i = ci - reach; i <= ci + reach; i++) {
        const x0 = i * SECTOR, z0 = j * SECTOR, x1 = x0 + SECTOR, z1 = z0 + SECTOR;
        const distance = Math.hypot(Math.max(x0 - px, 0, px - x1), Math.max(z0 - pz, 0, pz - z1));
        if (distance > options.radius) continue;
        const ys = [ground(x0, z0), ground(x1, z0), ground(x0, z1), ground(x1, z1), ground((x0 + x1) / 2, (z0 + z1) / 2)];
        boxMin.set(x0 - pad, Math.min(...ys) - 1, z0 - pad);
        boxMax.set(x1 + pad, Math.max(...ys) + 1, z1 + pad);
        if (!boxInSides(frustum.planes, boxMin, boxMax)) continue;
        // Front to back (three.js cannot sort them by itself): the near blades fill the depth buffer first and hide the far
        // ones from the fragment shader.
        const blades = Math.ceil(perSector * grassDensity(distance, options.full, options.fall));
        (distance < NEAR ? nearPool : farPool).draw(x0, z0, blades, 3 + distance * 1e-3);
      }
    }
    nearPool.end();
    farPool.end();
  }

  return {
    mesh,
    update,
    prewarm,
    showOne,
    // The terrain or the buildings changed (Stage 2, context buildings): bake again.
    invalidate() {
      bake.dirty = true;
    },
    get active() {
      return active;
    },
  };
}
