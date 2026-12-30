import * as T from "three";
import { clamp } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { enableCameraReversedDepth, installSunShadowCascades, isReversedDepth } from "../core/threeCompat.js";
import { createSunBaker, layoutSunBake, sunBakeUniforms } from "./sunBake.js";

// Sun shadows. The sun never moves and nothing in the scene moves, so a shadow map rendered once
// stays right for ever: the maps are only rendered when they have to be, from fixed-direction
// cascades:
//
//  - light 0, `sun`, the village cascade: fitted once in light space to every building of the
//    village plus its meadows, rendered once (again only when Stage 2 adds casters or the WebGL
//    context comes back). All its shadows exist whatever the camera does.
//  - lights 1, `detail` ("near"), 3, `mid`, and 4, `fine` (pc-high) (zero intensity): a
//    camera-centred clipmap, squares of FIXED size and resolution (quality.*ShadowHalf) around the
//    ground the camera stands over, led towards what it looks at. Their texel grid is a global
//    light-space grid (the square moves in whole grid steps), and the scene is static, so a given
//    point always gets exactly the same shadow from a level, whenever and from wherever the map was
//    rendered: moving or turning the camera never changes a shadow's detail (no popping), it only
//    moves the levels' borders, cross-faded by the receivers. A level is re-rendered only when the
//    camera has moved far enough for its square to step; phones wait for the camera to stop.
//    (Before, one detail square followed the camera focus and grew with its distance, so its
//    resolution changed with the framing: railings, balcony and eave shadows popped in and out.)
//  - light 2, `wide` (zero intensity): the slopes, forest edges and hamlets around the village,
//    coarser, rendered once.
//
// threeCompat.installSunShadowCascades() patches lights_fragment_begin so that the sun takes the
// finest cascade covering each fragment; the zero-intensity lights add no light. The receivers
// read the maps through their depth textures with hardware comparison (one fetch = 2x2 PCF).
//
// The ground (terrain, meadows, roads: most of the screen) reads its sun visibility from an atlas
// baked once (world/sunBake.js, bakeSunVisibility() below), one texture fetch per pixel. Desktops
// add the near and mid levels on the ground around the camera.
//
// The shadow maps are never rendered by the frame itself (renderer.shadowMap.autoUpdate is off):
// flushShadows() renders them with a camera that sees no object but has a shadow-caster layer
// enabled, because three.js tests the layers of shadow casters against the main camera. Tree
// shadows come from dedicated casters (foliage/bakedTrees.js) that do not depend on the level of detail
// shown: cutout trees on the `coarse` layer for the fixed cascades, detailed trees on the
// `detailed` layer for the clipmap levels.

export const SHADOW_CASTER_LAYERS = { detailed: 1, coarse: 2 };

// World regions (x/z, metres). Village: every building of the chef-lieu, the church, Le Villard and
// the farms (x -280..300, z -180..370 on a top-down render) plus ~80 m of meadows and trees.
export const VILLAGE_REGION = { minX: -360, maxX: 385, minZ: -265, maxZ: 450 };
// Wide: the meadows and forest edges seen from the views (La Croix, La Salette, the panorama).
export const WIDE_REGION = { minX: -1000, maxX: 1050, minZ: -950, maxZ: 900 };
const SUN_DISTANCE = 900;
const ZERO = new T.Vector3();

function lightBasis(sunDirection, center = new T.Vector3()) {
  // Same orientation as three.js gives the shadow camera (lookAt from the light to its target).
  const cam = new T.OrthographicCamera();
  cam.position.copy(sunDirection).multiplyScalar(SUN_DISTANCE).add(center);
  cam.lookAt(center);
  cam.updateMatrixWorld(true);
  const e = cam.matrixWorld.elements;
  return {
    right: new T.Vector3(e[0], e[1], e[2]),
    up: new T.Vector3(e[4], e[5], e[6]),
    view: cam.matrixWorldInverse.clone(),
    center: center.clone(),
  };
}

// Orthographic shadow camera of `light` fitted around `region` (ground to ground + casterHeight).
function fitCascade(light, region, sunDirection, ground, basis, step) {
  const { minX, maxX, minZ, maxZ } = region;
  const p = new T.Vector3();
  const box = {
    x0: Infinity,
    x1: -Infinity,
    y0: Infinity,
    y1: -Infinity,
    z0: Infinity,
    z1: -Infinity,
  };
  const add = (x, y, z) => {
    p.set(x, y, z).applyMatrix4(basis.view);
    box.x0 = Math.min(box.x0, p.x);
    box.x1 = Math.max(box.x1, p.x);
    box.y0 = Math.min(box.y0, p.y);
    box.y1 = Math.max(box.y1, p.y);
    box.z0 = Math.min(box.z0, p.z);
    box.z1 = Math.max(box.z1, p.z);
  };
  for (let x = minX; x <= maxX + step - 1e-6; x += step) {
    for (let z = minZ; z <= maxZ + step - 1e-6; z += step) {
      const cx = Math.min(x, maxX);
      const cz = Math.min(z, maxZ);
      const g = ground ? ground(cx, cz) : 0;
      add(cx, g - 2, cz);
      // Tallest casters: the church tower and the tall spruces.
      add(cx, g + 42, cz);
    }
  }
  light.target.position.copy(basis.center ?? ZERO);
  light.position.copy(sunDirection).multiplyScalar(SUN_DISTANCE).add(light.target.position);
  light.target.updateMatrixWorld();
  light.updateMatrixWorld();
  const cam = light.shadow.camera;
  const margin = 4;
  Object.assign(cam, {
    left: box.x0 - margin,
    right: box.x1 + margin,
    bottom: box.y0 - margin,
    top: box.y1 + margin,
    // View z is negative in front of the camera. 300 m of casters towards the sun (ridges, forest
    // edges up-sun of the meadows), and a deep far plane: the rectangle also covers ground outside
    // the region, down-sun and far below it (the valley side), which must stay inside the depth
    // range (the shader also ignores fragments outside it).
    near: Math.max(1, -box.z1 - 300),
    far: -box.z0 + 1500,
  });
  cam.updateProjectionMatrix();
  return { width: box.x1 - box.x0, height: box.y1 - box.y0 };
}

export function makeLighting({
  scene,
  renderer,
  sunDirection,
  ground = null,
  shadowMapSize = quality.shadowMapSize,
  detailShadowMapSize = quality.detailShadowMapSize,
  wideShadowMapSize = quality.wideShadowMapSize,
  midShadowMapSize = quality.midShadowMapSize,
  fineShadowMapSize = quality.fineShadowMapSize,
}) {
  // Sunny-day balance: strong direct sun against a dimmer, bluer sky fill, so that shaded walls
  // and cast shadows read as shade (the previous fill nearly equalled the sun on walls).
  const hemi = new T.HemisphereLight(0xa9c8ff, 0x8f8a70, 0.16);
  const sun = new T.DirectionalLight(0xffeedc, 3.35);
  const fill = new T.AmbientLight(0xc9d6ee, 0.03);
  const detail = new T.DirectionalLight(0xffffff, 0);
  const wide = new T.DirectionalLight(0xffffff, 0);
  // The mid level exists for the whole session or not at all: adding a cascade later would
  // recompile every lit material.
  const mid = midShadowMapSize > 0 ? new T.DirectionalLight(0xffffff, 0) : null;
  // Fine level (light 4, pc-high): a few metres around the camera, for close-ups (dappled light
  // under trees, fences). Only with the mid level, so that it is always cascade 4.
  const fine = mid && fineShadowMapSize > 0 ? new T.DirectionalLight(0xffffff, 0) : null;
  const cascades = [sun, detail, wide, mid, fine].filter(Boolean);
  const reversed = isReversedDepth(renderer);

  // Before any material compiles. Phones (detailShadowFollow "still") filter the village cascade
  // with 4 taps instead of 17.
  installSunShadowCascades(T.ShaderChunk, {
    fast: quality.detailShadowFollow !== "continuous",
  });
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = false;

  for (const light of cascades) {
    light.castShadow = true;
    light.shadow.autoUpdate = false;
    light.shadow.needsUpdate = true;
    light.shadow.radius = 1;
    if (reversed) {
      // three.js flags a camera as reversed only when it first renders with it. The shadow
      // matrix is computed before that, so set the flag up front for the very first update.
      enableCameraReversedDepth(light.shadow.camera, true);
    }
  }
  sun.shadow.mapSize.set(shadowMapSize, shadowMapSize);
  detail.shadow.mapSize.set(detailShadowMapSize, detailShadowMapSize);
  wide.shadow.mapSize.set(wideShadowMapSize, wideShadowMapSize);
  mid?.shadow.mapSize.set(midShadowMapSize, midShadowMapSize);
  fine?.shadow.mapSize.set(fineShadowMapSize, fineShadowMapSize);

  const basis = lightBasis(sunDirection);
  const villageExtent = fitCascade(sun, VILLAGE_REGION, sunDirection, ground, basis, 15);
  const wideExtent = fitCascade(wide, WIDE_REGION, sunDirection, ground, basis, 40);

  // A reversed depth buffer stores 1 - z for the orthographic shadow camera and inverts the
  // shadow comparison, so the same acne offset has the opposite sign.
  const biasSign = reversed ? 1 : -1;
  function applyBias() {
    for (const [light, extent] of [
      [sun, villageExtent],
      [wide, wideExtent],
    ]) {
      const texel = Math.max(extent.width, extent.height) / light.shadow.mapSize.x;
      light.shadow.normalBias = clamp(texel * 0.9, 0.06, 0.6);
      // Depth range ~3 km: 2e-5 is ~6 cm.
      light.shadow.bias = biasSign * 0.00002;
    }
  }
  applyBias();

  // Renders pending shadow maps (see the header). The camera looks at an empty spot far below
  // the terrain, so the main pass of this render draws nothing.
  const flushCamera = new T.PerspectiveCamera(1, 1, 1, 2);
  flushCamera.position.set(0, -200000, 0);
  flushCamera.lookAt(0, -300000, 0);
  flushCamera.updateMatrixWorld(true);
  if (reversed) enableCameraReversedDepth(flushCamera, true);
  const flushTarget = new T.WebGLRenderTarget(1, 1, { depthBuffer: false });
  // The flush render only exists to run three.js's shadow pass. Its colour pass still draws the
  // objects that skip frustum culling (sky, shader warm-up meshes); with their own materials, the
  // receivers would sample a cascade whose map is the render target being written (RGBA, not the
  // depth texture), an invalid draw. A texture-less material makes that pass trivial and valid;
  // the shadow pass picks its depth materials from object.material and ignores the override.
  const flushMaterial = new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, depthTest: false });
  // Shadow-map targets with a depth texture. three.js renders into the target as usual (packed
  // depth colour + depth buffer); between renders, `shadow.map` is swapped for a view whose
  // `texture` is that depth texture, so the receivers' directionalShadowMap uniforms get a
  // sampler2DShadow with hardware comparison (threeCompat.installSunShadowCascades).
  const shadowTargets = new Map();
  function shadowTarget(light) {
    const size = light.shadow.mapSize.x;
    let entry = shadowTargets.get(light);
    if (entry && entry.size === size) return entry;
    entry?.target.dispose();
    const depthTexture = new T.DepthTexture(size, size, reversed ? T.FloatType : T.UnsignedIntType);
    depthTexture.format = T.DepthFormat;
    depthTexture.compareFunction = reversed ? T.GreaterEqualCompare : T.LessEqualCompare;
    depthTexture.minFilter = T.LinearFilter;
    depthTexture.magFilter = T.LinearFilter;
    // The colour attachment is never read (the receivers read the depth texture): one byte.
    const target = new T.WebGLRenderTarget(size, size, {
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      format: T.RedFormat,
      depthBuffer: true,
      depthTexture,
    });
    target.texture.name = "sun cascade shadow map";
    entry = {
      size,
      target,
      view: { texture: depthTexture, dispose: () => target.dispose() },
    };
    shadowTargets.set(light, entry);
    if (light === detail) sunBakeUniforms.alpineNearShadowMap.value = depthTexture;
    if (light === mid) sunBakeUniforms.alpineMidShadowMap.value = depthTexture;
    return entry;
  }
  function disposeShadowTarget(light) {
    shadowTargets.get(light)?.target.dispose();
    shadowTargets.delete(light);
    light.shadow.map = null;
  }
  // Layer of the casters each pass draws. Baked trees (foliage/bakedTrees.js) keep their detailed
  // casters for the levels closest to the camera.
  const passLayers = { bake: SHADOW_CASTER_LAYERS.detailed, mid: SHADOW_CASTER_LAYERS.detailed };
  // Groups of shadow-only casters, kept out of the scene graph between shadow renders.
  const casterRoots = [];
  function renderShadowPass(lights, layer) {
    for (const light of cascades) light.shadow.map = shadowTarget(light).target;
    const pending = cascades.map((light) => light.shadow.needsUpdate);
    for (const light of cascades) light.shadow.needsUpdate = lights.includes(light) && light.shadow.needsUpdate;
    flushCamera.layers.set(0);
    flushCamera.layers.enable(layer);
    for (const root of casterRoots) scene.add(root);
    renderer.shadowMap.needsUpdate = true;
    const override = scene.overrideMaterial;
    scene.overrideMaterial = flushMaterial;
    try {
      renderer.render(scene, flushCamera);
    } finally {
      scene.overrideMaterial = override;
      renderer.shadowMap.needsUpdate = false;
      for (const root of casterRoots) scene.remove(root);
    }
    cascades.forEach((light, i) => {
      if (!lights.includes(light)) light.shadow.needsUpdate = pending[i];
      light.shadow.map = shadowTarget(light).view;
    });
  }
  function flushShadows() {
    const fixed = sun.shadow.needsUpdate || wide.shadow.needsUpdate;
    const clips = clipLevels.filter((level) => level.light.shadow.needsUpdate).map((level) => level.light);
    if (!fixed && !clips.length) return false;
    const previousTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(flushTarget);
    if (fixed) renderShadowPass([sun, wide], SHADOW_CASTER_LAYERS.coarse);
    const coarse = mid && passLayers.mid !== SHADOW_CASTER_LAYERS.detailed ? clips.filter((light) => light === mid) : [];
    const close = clips.filter((light) => !coarse.includes(light));
    if (coarse.length) renderShadowPass(coarse, passLayers.mid);
    if (close.length) renderShadowPass(close, SHADOW_CASTER_LAYERS.detailed);
    renderer.setRenderTarget(previousTarget);
    return true;
  }

  // Ground sun-visibility bake (world/sunBake.js): once the casters are loaded, the detail light
  // renders 2048 shadow-map tiles over each bake page, each projected onto the terrain seen from
  // above. Redone only when casters change (Stage 2, WebGL context restored).
  const baker = createSunBaker({
    renderer,
    size: quality.sunBakeSize,
  });
  const BAKE_MAP_SIZE = 2048;
  let bakeSource = null;
  let bakeDirty = true;
  function setDetailMapSize(size) {
    if (detail.shadow.mapSize.x === size) return;
    disposeShadowTarget(detail);
    detail.shadow.mapSize.set(size, size);
  }
  function fitBakeTile(rect) {
    const center = new T.Vector3((rect.minX + rect.maxX) / 2, 0, (rect.minZ + rect.maxZ) / 2);
    if (ground) center.y = ground(center.x, center.z);
    const step = Math.max(2, Math.min(rect.maxX - rect.minX, rect.maxZ - rect.minZ) / 6);
    const extent = fitCascade(detail, rect, sunDirection, ground, lightBasis(sunDirection, center), step);
    return Math.max(extent.width, extent.height) / BAKE_MAP_SIZE;
  }
  function bakeSunVisibility() {
    bakeDirty = false;
    const receivers = bakeSource.receivers();
    if (!receivers.length) return false;
    const started = performance.now();
    const layout = layoutSunBake(bakeSource.pages, baker.atlasWidth, baker.atlasHeight);
    const profileSize = detail.shadow.mapSize.x;
    setDetailMapSize(BAKE_MAP_SIZE);
    baker.begin(receivers);
    let tiles = 0;
    for (const page of layout.pages) {
      const { rect, pw, ph } = page;
      const W = rect.maxX - rect.minX;
      const H = rect.maxZ - rect.minZ;
      // Enough tiles for shadow texels about half the size of the page texels.
      let n = 1;
      while (n < 8) {
        const cx = (rect.minX + rect.maxX) / 2;
        const cz = (rect.minZ + rect.maxZ) / 2;
        const probe = {
          minX: cx - W / n / 2,
          maxX: cx + W / n / 2,
          minZ: cz - H / n / 2,
          maxZ: cz + H / n / 2,
        };
        if (fitBakeTile(probe) <= page.texel * 0.55) break;
        n++;
      }
      for (let j = 0; j < n; j++) {
        const r0 = Math.round((j * ph) / n);
        const r1 = Math.round(((j + 1) * ph) / n);
        for (let i = 0; i < n; i++) {
          const c0 = Math.round((i * pw) / n);
          const c1 = Math.round(((i + 1) * pw) / n);
          // Atlas rows run from maxZ (row 0) towards minZ.
          const tile = {
            minX: rect.minX + (c0 / pw) * W,
            maxX: rect.minX + (c1 / pw) * W,
            minZ: rect.maxZ - (r1 / ph) * H,
            maxZ: rect.maxZ - (r0 / ph) * H,
          };
          const texel = fitBakeTile(tile);
          detail.shadow.normalBias = clamp(texel * 1.25, 0.012, 0.6);
          detail.shadow.bias = biasSign * 0.00003;
          const reach = 40;
          detailHook?.({
            minX: tile.minX - reach,
            maxX: tile.maxX + reach,
            minZ: tile.minZ - reach,
            maxZ: tile.maxZ + reach,
          }, "bake");
          detail.shadow.needsUpdate = true;
          renderer.setRenderTarget(flushTarget);
          renderShadowPass([detail], passLayers.bake);
          baker.renderTile(
            detail.shadow,
            shadowTarget(detail).view.texture,
            tile,
            page.px + c0,
            page.py + r0,
            c1 - c0,
            r1 - r0,
            4000
          );
          tiles++;
        }
      }
    }
    if (bakeSource.sky) baker.renderSky(bakeSource.sky, layout.pages.find((page) => page.id === "village"));
    baker.end(layout);
    bakeSource.onBaked?.(receivers);
    setDetailMapSize(profileSize);
    for (const level of clipLevels) level.forced = true;
    if (typeof window !== "undefined" && window.location?.search?.includes("debug")) {
      console.info(
        `[sun bake] ${tiles} tiles, village texel ${layout.texel.toFixed(3)} m, ${(performance.now() - started).toFixed(0)} ms`
      );
    }
    return true;
  }

  // Clipmap levels (see the header): near (light 1), mid (light 3) and fine (light 4).
  const clipLevels = [
    { light: detail, half: quality.nearShadowHalf ?? 40 },
    ...(mid ? [{ light: mid, half: quality.midShadowHalf ?? 160 }] : []),
    ...(fine ? [{ light: fine, half: quality.fineShadowHalf ?? 12 }] : []),
  ].map((level) => ({
    ...level,
    // Light-space position (right, up) of the square's centre; NaN until first placed.
    x: NaN,
    y: NaN,
    framesSinceUpdate: 99,
    forced: true,
  }));
  const tmp = new T.Vector3();
  const lead = new T.Vector3();
  const desired = new T.Vector3();
  // Called with the world x/z rectangle of each new clipmap square (tree casters on demand).
  let detailHook = null;

  function placeClip(level, center) {
    const { light, half } = level;
    const texel = (2 * half) / light.shadow.mapSize.x;
    // Whole grid steps (a multiple of the texel): the texel grid is the same global light-space
    // grid wherever the square is, so the rasterised shadows of the static scene never change.
    const step = half / 8;
    const cx = center.dot(basis.right);
    const cy = center.dot(basis.up);
    const sx = Math.round(cx / step) * step;
    const sy = Math.round(cy / step) * step;
    tmp
      .copy(center)
      .addScaledVector(basis.right, sx - cx)
      .addScaledVector(basis.up, sy - cy);
    light.target.position.copy(tmp);
    light.position.copy(tmp).addScaledVector(sunDirection, SUN_DISTANCE);
    light.target.updateMatrixWorld();
    light.updateMatrixWorld();
    const cam = light.shadow.camera;
    Object.assign(cam, {
      left: -half,
      right: half,
      bottom: -half,
      top: half,
      near: SUN_DISTANCE - 420,
      far: SUN_DISTANCE + 600,
    });
    cam.updateProjectionMatrix();
    light.shadow.normalBias = clamp(texel * 1.25, 0.012, 0.16);
    light.shadow.bias = biasSign * 0.00003;
    light.shadow.needsUpdate = true;
    // The square's footprint on the ground is stretched down-sun: pad it generously.
    const reach = half * 2.2;
    detailHook?.({
      minX: tmp.x - reach,
      maxX: tmp.x + reach,
      minZ: tmp.z - reach,
      maxZ: tmp.z + reach,
    }, light === mid ? "mid" : "near");
    level.x = sx;
    level.y = sy;
    level.framesSinceUpdate = 0;
    level.forced = false;
  }

  // Called before every rendered frame with the camera and the point it orbits / looks at.
  function updateShadows(camera, viewTarget, { moving = false } = {}) {
    if (bakeDirty && bakeSource) bakeSunVisibility();
    // Where the levels are centred: the ground under the camera, led along the horizontal view
    // direction (by less when looking down) towards the point looked at.
    camera.getWorldDirection(lead);
    lead.y = 0;
    let ahead = Infinity;
    if (viewTarget) ahead = Math.hypot(viewTarget.x - camera.position.x, viewTarget.z - camera.position.z);
    for (const level of clipLevels) {
      level.framesSinceUpdate++;
      desired.copy(camera.position).addScaledVector(lead, Math.min(ahead, level.half * 0.55));
      if (ground) desired.y = ground(desired.x, desired.z);
      const drift = Math.hypot(desired.dot(basis.right) - level.x, desired.dot(basis.up) - level.y);
      const stale = level.forced || !(drift <= level.half * 0.2);
      // Phones never re-render a shadow map during motion: the still frame that follows the
      // motion does it. Desktops follow the camera, at most every other frame.
      const allowed =
        level.forced ||
        !moving ||
        (quality.detailShadowFollow === "continuous" && level.framesSinceUpdate >= 2);
      if (stale && allowed) placeClip(level, desired);
    }
    return flushShadows();
  }

  function invalidateShadows() {
    for (const light of cascades) light.shadow.needsUpdate = true;
    bakeDirty = true;
  }

  function forceDetail() {
    for (const level of clipLevels) level.forced = true;
  }

  function resize(size, detailSize = size, wideSize = size, midSize = detailSize, fineSize = 0) {
    for (const [light, s] of [
      [sun, size],
      [detail, detailSize],
      [wide, wideSize],
      // The mid level stays once created (see above), at least 1024.
      [mid, Math.max(midSize || 0, 1024)],
      [fine, Math.max(fineSize || 0, 1024)],
    ]) {
      if (!light) continue;
      const shadow = light.shadow;
      if (!s || (shadow.mapSize.x === s && shadow.mapSize.y === s)) continue;
      disposeShadowTarget(light);
      shadow.mapSize.set(s, s);
      shadow.needsUpdate = true;
    }
    applyBias();
    for (const level of clipLevels) level.forced = true;
  }

  // The order matters: lights that all cast shadows keep the scene order in three.js, and the
  // patched shader expects the sun first, then the near, the wide and the mid cascades.
  scene.add(hemi, sun, sun.target, detail, detail.target, wide, wide.target, fill);
  if (mid) scene.add(mid, mid.target);
  if (fine) scene.add(fine, fine.target);
  // The ground's named samplers must hold depth textures before the first frame.
  for (const level of clipLevels) shadowTarget(level.light);
  return {
    hemi,
    sun,
    fill,
    detail,
    wide,
    mid,
    fine,
    updateShadows,
    flushShadows,
    invalidateShadows,
    forceDetail,
    resize,
    // pages: sunBakePages(); receivers(): the terrain meshes that read the bake; sky: map of the light of the sky
    // on the village page (terrain.js, loadGroundSky).
    setBakeSource: (source) => {
      bakeSource = source;
      bakeDirty = true;
    },
    addShadowCasterRoot: (root) => {
      casterRoots.push(root);
      invalidateShadows();
    },
    // layers: { bake, mid }, the caster layer of the ground bake and of the mid level.
    setDetailHook: (fn, layers = {}) => {
      detailHook = fn;
      Object.assign(passLayers, layers);
      forceDetail();
    },
  };
}

// Kept for the view code: a view arrival asks for the clipmap levels to be placed on the next
// frame. The levels themselves follow the camera.
export function placeSun(lighting) {
  lighting?.forceDetail?.();
}

export function resizeShadowMap(lighting, size, detailSize, wideSize, midSize, fineSize) {
  lighting?.resize?.(size, detailSize, wideSize, midSize, fineSize);
}
