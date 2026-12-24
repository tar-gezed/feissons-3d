import * as T from "three";
import { physical, waterTime } from "../materials/materials.js";
import swardClumpGLSL from "../shaders/swardClump.glsl?raw";
import { ground } from "../world/grids.js";
import { enableCameraReversedDepth, isReversedDepth } from "../core/threeCompat.js";

// 3D grass blades around a camera near the ground (profiles with `grassBlades`, pc-high).
//
// The blades take everything from the ground under them, so that they grow out of it rather than
// sit on it: a bake around the camera (three small orthographic renders, redone when the camera
// has moved BAKE_MOVE metres) stores, per 12.5 cm texel,
//   - albedo:  the terrain colour seen from the side and the blade cover (no blades on roads,
//              tracks, rock, forest floor), from the terrain material's albedo variant;
//   - height:  the terrain surface height and normal;
//   - blocker: the lowest building, terrace, wall or ground mesh above the point, seen from below:
//              no blades through a terrace, a car park or the asphalt meshes of the village.
// The blades are lit as the ground is: the same baked sun visibility (world/sunBake.js), valley
// shade and detail cascade, plus a little sun translucency. They do not cast shadows, so the
// precomputed shadows do not change.
//
// Geometry: tiles of TILE metres around the camera, every tile the same blade pattern (mirrored
// per world tile), so moving the mesh by whole tiles moves no blade. Blades are sorted by a random
// rank and the vertex shader keeps the ones whose rank is under the density at their distance:
// full density within FULL metres, then falling as 1/d^2 (the blades widen to keep the cover) to
// RADIUS metres. Outer tiles only carry the blades they can ever keep. The cover baked with the
// ground colour thins the blades out (forest floor, road edges) rather than shortening them.
//
// Culling: the tiles are grouped into sectors of SECTOR x SECTOR tiles, one draw each over shared
// buffers; a sector outside the camera's view (behind it, beside it) is not drawn, so the vertex
// work follows the field of view rather than the whole disc.

const TILE = 4;
const SECTOR = 3; // tiles per sector side (12 m)
const FULL = 4;
const MAX_HEIGHT_ABOVE_GROUND = 32; // camera height above which the blades are hidden
const BAKE_TEXEL = 0.125;
const BAKE_SNAP = 4;
const BAKE_MOVE = 12;
const BLOCK_HEIGHT = 1.2; // anything whose underside is lower than this above the ground blocks blades

// Quality option `grassBlades`: disc radius (m), blades per m2 near the camera, tallest blade (m).
export const GRASS_DEFAULTS = { radius: 40, density: 420, height: 0.26 };

function buildGeometry({ radius: RADIUS, density: DENSITY }) {
  const reach = Math.ceil((RADIUS + TILE) / TILE);
  const perTile = Math.round(DENSITY * TILE * TILE);
  // One random pattern of blades in a tile, sorted by rank.
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pattern = [];
  // Clumps: most blades gather around tuft centres, as in a meadow; the others fill in between.
  const tufts = Array.from({ length: Math.round(perTile / 7) }, () => [rnd() * TILE, rnd() * TILE]);
  for (let i = 0; i < perTile; i++) {
    const [cx, cz] = rnd() < 0.65 ? tufts[Math.floor(rnd() * tufts.length)] : [rnd() * TILE, rnd() * TILE];
    const r = Math.sqrt(rnd()) * 0.12;
    const a = rnd() * Math.PI * 2;
    const x = (((cx + Math.cos(a) * r) % TILE) + TILE) % TILE;
    const z = (((cz + Math.sin(a) * r) % TILE) + TILE) % TILE;
    pattern.push([x, z, (i + rnd()) / perTile]);
  }
  pattern.sort((p, q) => p[2] - q[2]);
  // Tiles grouped by sector (sector (0, 0) holds the camera's tile), each sector contiguous.
  const sectorOf = (i) => Math.round(i / SECTOR);
  const bySector = new Map();
  let blades = 0;
  for (let j = -reach; j <= reach; j++) {
    for (let i = -reach; i <= reach; i++) {
      // The camera is anywhere in tile (0, 0): nearest possible distance to tile (i, j).
      const d = Math.hypot(Math.max(0, Math.abs(i) - 1) * TILE, Math.max(0, Math.abs(j) - 1) * TILE);
      if (d > RADIUS) continue;
      const count = Math.min(perTile, Math.ceil(perTile * Math.min(1, (FULL / Math.max(d, FULL)) ** 2) * 1.05));
      const key = `${sectorOf(i)},${sectorOf(j)}`;
      if (!bySector.has(key)) bySector.set(key, { i0: i, i1: i, j0: j, j1: j, tiles: [] });
      const sector = bySector.get(key);
      sector.i0 = Math.min(sector.i0, i);
      sector.i1 = Math.max(sector.i1, i);
      sector.j0 = Math.min(sector.j0, j);
      sector.j1 = Math.max(sector.j1, j);
      sector.tiles.push([i, j, count]);
      blades += count;
    }
  }
  const tiles = [];
  const sectors = [];
  let start = 0;
  for (const sector of bySector.values()) {
    const count = sector.tiles.reduce((n, t) => n + t[2], 0);
    const { i0, i1, j0, j1 } = sector;
    sectors.push({ i0, i1, j0, j1, start: start * 9, count: count * 9 });
    tiles.push(...sector.tiles);
    start += count;
  }
  // Five vertices per blade: two pairs and the tip, three triangles. Side (-1, 0, 1), then height in halves.
  const VERTS = [[-1, 0], [1, 0], [-1, 1], [1, 1], [0, 2]];
  const blade = new Float32Array(blades * 5 * 3);
  const corner = new Int8Array(blades * 5 * 4); // side, height, tile
  const index = new Uint32Array(blades * 9);
  let b = 0;
  for (const [ti, tj, count] of tiles) {
    for (let k = 0; k < count; k++, b++) {
      const [x, z, rank] = pattern[k];
      for (let v = 0; v < 5; v++) {
        const o = b * 5 + v;
        blade.set([x, z, rank], o * 3);
        corner.set([...VERTS[v], ti, tj], o * 4);
      }
      const o = b * 5;
      index.set([o, o + 1, o + 2, o + 2, o + 1, o + 3, o + 2, o + 3, o + 4], b * 9);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(blade, 3));
  g.setAttribute("aCorner", new T.BufferAttribute(corner, 4));
  g.setIndex(new T.BufferAttribute(index, 1));
  g.boundingSphere = new T.Sphere(new T.Vector3(), Infinity);
  return { geometry: g, blades, sectors };
}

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

const grassVertex = /* glsl */ `
attribute vec4 aCorner;
uniform vec2 uGrassOrigin;
uniform vec4 uGrassBake;
uniform sampler2D uGrassAlbedo, uGrassHeight, uGrassBlock;
uniform float uGrassTime;
varying vec3 vGrassColor;
varying float vGrassT;
float gHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
${swardClumpGLSL}`;

const grassTransform = (alpineShadeAt, { radius: RADIUS, height: HEIGHT }) => /* glsl */ `
{
  const float TILE = ${TILE.toFixed(1)};
  vec2 aVert = aCorner.xy * vec2(1., .5);
  vec2 tileId = floor(uGrassOrigin / TILE) + aCorner.zw;
  float th = gHash(tileId);
  vec2 local = position.xy;
  // One of eight mirrorings of the pattern per world tile hides its period.
  if (th > .5) local = local.yx;
  if (fract(th * 7.31) > .5) local.x = TILE - local.x;
  if (fract(th * 13.7) > .5) local.y = TILE - local.y;
  vec2 xz = tileId * TILE + local;
  float rank = position.z;
  float h0 = gHash(xz * 1.37), h1 = gHash(xz * 2.11 + 3.1), h2 = gHash(xz * .71 + 7.7);
  float dist = distance(xz, cameraPosition.xz);
  float density = min(1., pow(${FULL.toFixed(1)} / max(dist, ${FULL.toFixed(1)}), 2.));
  float keep = clamp((density - rank) / (density * .3), 0., 1.);
  float radial = 1. - smoothstep(${(RADIUS * 0.7).toFixed(1)}, ${RADIUS.toFixed(1)}, dist);
  // Bake lookups (12.5 cm texels): ground colour and cover, height and normal, blockers.
  vec2 uv = vec2(xz.x - uGrassBake.x, uGrassBake.y + uGrassBake.z - xz.y) / uGrassBake.z;
  vec4 albedo = textureLod(uGrassAlbedo, uv, 0.);
  vec4 surface = textureLod(uGrassHeight, uv, 0.);
  vec4 blocker = textureLod(uGrassBlock, vec2(1. - uv.x, uv.y), 0.);
  float inside = step(0., uv.x) * step(uv.x, 1.) * step(0., uv.y) * step(uv.y, 1.);
  float free = 1. - blocker.g * step(blocker.r, surface.r + ${BLOCK_HEIGHT.toFixed(2)});
  // The baked cover is the share of blades kept: full in meadows, thinner on the forest floor and
  // at the road edges, none on roads, rock or snow.
  float amount = albedo.a;
  float cover = step(gHash(xz * 3.71 + 1.3), amount) * smoothstep(.12, .3, amount) * step(.99, surface.a) * free * inside;
  vec2 clump = swardClump(xz);
  // The meadows are mown or grazed short; the grass only grows along the roads, tracks and thickets, where the baked
  // cover, averaged over a metre or two, falls. The lawns of the owner's house are cut up to their edges.
  float away = smoothstep(26., 36., distance(xz, vec2(-62., 197.)));
  float verge = smoothstep(.97, .74, textureLod(uGrassAlbedo, uv, 3.6).a) * away;
  float height = mix(mix(.030, .092, h0 * h0) * mix(.80, 1.45, clump.y), mix(${(HEIGHT * 0.2).toFixed(3)}, ${(HEIGHT * 0.8).toFixed(3)}, h0 * h0), verge)
    * (.8 + .4 * h2) * mix(.75, 1., amount) * cover * keep * radial;
  height *= mix(.60, 1.35, clump.x);
  // Far blades are few and wide: they shrink and melt into the ground instead of standing out as spikes.
  float melt = smoothstep(${(FULL * 1.2).toFixed(1)}, ${(RADIUS * 0.75).toFixed(1)}, dist);
  height *= 1. - .72 * melt;
  // Unmown patches: tall straw-coloured stems above the green, as along the lanes in October.
  vec2 patchP = xz * .19, patchI = floor(patchP), patchF = smoothstep(0., 1., fract(patchP));
  float wild = mix(mix(gHash(patchI), gHash(patchI + vec2(1., 0.)), patchF.x), mix(gHash(patchI + vec2(0., 1.)), gHash(patchI + 1.), patchF.x), patchF.y);
  wild = max(smoothstep(.84, .97, wild), smoothstep(.55, .85, wild) * verge) * away;
  float stem = wild * step(.48, h2);
  height += stem * (.10 + .16 * h1) * cover * keep * radial;
  // Dandelions, plantains, clover: the blades of a 15 cm cell become the broad leaves of one plant, spread from its heart.
  vec2 cell = floor(xz / .15);
  float c0 = gHash(cell * 1.9 + .7), c1 = gHash(cell * 2.3 + 5.1);
  float leafy = step(1. - mix(.07 + .30 * smoothstep(.40, .80, clump.y), .50, verge), c0) * (1. - stem);
  // Dead leaves lying in the sward, in drifts and along the edges.
  float drift = smoothstep(.46, .80, scNoise(xz * .11 + 3.1)) * away;
  float fallen = step(1. - (.006 + .035 * drift + .05 * verge * (.3 + drift)), gHash(xz * 5.3 + 2.9)) * step(dist, 30.);
  leafy *= 1. - fallen;
  // Width grows with the distance as the density falls, to keep the cover.
  float width = mix(.005, .010, h1) * (1. + dist * .13);
  float facing = h1 * 6.2832;
  vec2 side = vec2(cos(facing), sin(facing));
  vec2 lean = vec2(-side.y, side.x) * (h2 - .5) * .9;
  // Wind: a slow gust front crossing the meadow and a quicker flutter per blade.
  vec2 windDir = normalize(vec2(.83, .55));
  float gust = sin(dot(xz, windDir) * .11 - uGrassTime * 1.3) * .5 + .5;
  float flutter = sin(uGrassTime * (2.3 + h0 * 1.4) + h1 * 40.);
  vec2 bend = lean + windDir * (gust * gust * .55 + .08) + windDir * flutter * (.05 + gust * .1);
  float t = aVert.y;
  float bendT = t * t;
  vec3 terrainN = normalize(vec3(surface.g, sqrt(max(.04, 1. - dot(surface.gb, surface.gb))), surface.b));
  vec3 root = vec3(xz.x, surface.r + uGrassBake.w - .02, xz.y);
  transformed = root
    + vec3(side * aVert.x * width * (1. - t * .85), 0.).xzy
    + vec3(bend * bendT * height, 0.).xzy
    + vec3(0., height * t * (1. - .35 * dot(bend, bend) * bendT), 0.);
  vec2 along = vec2(-side.y, side.x);
  // A leaf is widest in its middle, a blade at its foot.
  float oval = t < .25 ? .22 : 1.;
  if (leafy > .5) {
    float grown = step(1e-4, height), size = (.026 + .030 * c1 + .035 * verge) * (.65 + .7 * h2) * grown;
    vec2 heart = ((cell + .5 + (c1 - .5) * .5) * .15 - xz) * .85 + along * .012;
    float rise = mix(.10, 1.05, h0 * h0) + .5 * verge * h0;
    transformed = root + vec3(heart.x, .012 - dot(heart, terrainN.xz) / terrainN.y, heart.y) * grown
      + vec3(side * aVert.x * size * mix(.17, .26, c1) * oval, 0.).xzy
      + vec3(along * t * size * cos(rise), 0.).xzy
      + vec3(0., t * size * (sin(rise) + .30 * (1. - t)) - dot(along, terrainN.xz) / terrainN.y * t * size * cos(rise), 0.);
  } else if (fallen > .5) {
    float size = mix(.028, .048, h1) * step(1e-4, height);
    transformed = root + vec3(0., .035 + .03 * h0 + (t - .5) * (h2 - .5) * size, 0.)
      + vec3(side * aVert.x * size * .34 * oval + along * (t - .5) * size, 0.).xzy;
  }
  // Normal: the ground's, tilted towards each face of the blade for some roundness.
  vec3 bladeN = normalize(vec3(-side.y, 0., side.x));
  vNormal = normalize(normalMatrix * normalize(terrainN + bladeN * aVert.x * .35 + vec3(bend.x, 0., bend.y) * .3 * (1. - fallen)));
  // Blade colour: the ground's, some drier and paler blades.
  // Living blades are greener and darker than the thatch the ground colour averages in.
  float dry = smoothstep(.72 - .30 * clump.y, 1., h2) * .45;
  vGrassColor = albedo.rgb * vec3(1.02, 1.30, .68) * (.76 + .40 * h0) * mix(vec3(1.), vec3(1.65, 1.22, 1.05), dry)
    * mix(.62, 1.14, clump.x) * mix(vec3(.74, 1.05, .70), vec3(1.08, 1.04, .96), smoothstep(.2, .8, clump.y + (h2 - .5) * .5));
  vGrassColor = mix(vGrassColor, vec3(.140, .130, .055) * (.65 + .6 * h0), stem * .75);
  // The ground of a verge is half grit: its grass is as green as elsewhere.
  vec3 green = mix(albedo.rgb, vec3(.092, .108, .034), verge * .65);
  vGrassColor = mix(vGrassColor, green * vec3(.86, 1.16, .56) * (.62 + .62 * h0), verge * .7 * (1. - stem));
  if (leafy > .5) vGrassColor = green * mix(vec3(.52, .90, .32), vec3(.92, 1.28, .50), gHash(cell + 9.3)) * (.62 + .60 * h2);
  if (fallen > .5) vGrassColor = mix(mix(vec3(.30, .185, .045), vec3(.15, .078, .032), smoothstep(.2, .6, h2)), vec3(.26, .22, .05), step(.86, h0)) * (.45 + .5 * h1);
  else vGrassColor = mix(vGrassColor, albedo.rgb * vec3(.92, .95, .90), melt);
  vGrassT = max(mix(t, 1., melt), max(leafy * (.35 + .65 * t), fallen));
}
${alpineShadeAt("transformed.xz")}
`;

export function createGrass({ renderer, quality, grassGround, landscape, terrainMaterial, blockers, parent }) {
  const supported = renderer.capabilities.isWebGL2 && renderer.extensions.has("EXT_color_buffer_float");
  if (!supported) {
    return { update: () => false, prewarm: () => Promise.resolve(), invalidate() {}, get active() { return false; } };
  }
  const reversed = isReversedDepth(renderer);
  const options = { ...GRASS_DEFAULTS, ...(typeof quality.grassBlades === "object" ? quality.grassBlades : {}) };
  // The bake holds the blade disc wherever the camera is between two bakes.
  const BAKE_SPAN = 2 * (options.radius + BAKE_MOVE + BAKE_SNAP * 2);
  const BAKE_SIZE = BAKE_SPAN / BAKE_TEXEL;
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

  const { geometry, blades, sectors } = buildGeometry(options);
  const uniforms = {
    ...grassGround.uniforms,
    uGrassOrigin: { value: new T.Vector2() },
    uGrassBake: { value: new T.Vector4() },
    uGrassAlbedo: { value: albedoRT.texture },
    uGrassHeight: { value: heightRT.texture },
    uGrassBlock: { value: blockRT.texture },
    uGrassTime: { value: 0 },
  };
  const material = physical(
    { color: 0xffffff, roughness: 0.82, side: T.DoubleSide },
    {
      key: "grass blades",
      sways: true,
      uniforms,
      vertex: grassGround.alpineVertex + grassVertex,
      transform: grassTransform(grassGround.alpineShadeAt, options),
      declarations: grassGround.sunBakeDeclarations + "varying vec3 vGrassColor;\nvarying float vGrassT;\nvarying vec2 vAlpineShade;\n",
      colorFragment: "diffuseColor.rgb=vGrassColor*mix(.26,1.08,smoothstep(0.,.85,vGrassT));",
      // Both faces take the blade's normal: three.js flips it on back faces.
      normalMaps: "normal=normalize(vNormal);",
      lightsEnd: [
        "float tInSunShadow=alpineShadowCover;",
        "float tSunVis=mix(vAlpineShade.r,1.0,tInSunShadow);",
        "float tValleyAo=mix(mix(0.68,1.0,smoothstep(0.45,0.90,vAlpineShade.g)),1.0,tInSunShadow*0.85)*mix(alpineGroundSky,1.,.25*vGrassT);",
        "reflectedLight.directDiffuse*=tSunVis;",
        "reflectedLight.directSpecular*=tSunVis;",
        "reflectedLight.indirectDiffuse*=tValleyAo;",
        "reflectedLight.indirectSpecular*=tValleyAo;",
        // Sunlight through the blades, seen against the sun.
        "#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )",
        "float gBack=pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),4.);",
        "reflectedLight.directDiffuse+=directionalLights[0].color*alpineSunShadow*tSunVis*diffuseColor.rgb*vec3(.85,1.,.45)*gBack*vGrassT*.32;",
        "#endif",
      ].join("\n"),
    }
  );
  // One mesh per sector, all sharing the same buffers (uploaded once), each drawing its range.
  const mesh = new T.Group();
  mesh.name = "grass blades";
  mesh.visible = false;
  mesh.matrixAutoUpdate = false;
  const sectorMeshes = sectors.map((sector) => {
    const g = new T.BufferGeometry();
    for (const name of Object.keys(geometry.attributes)) g.setAttribute(name, geometry.attributes[name]);
    g.setIndex(geometry.index);
    g.setDrawRange(sector.start, sector.count);
    g.boundingSphere = geometry.boundingSphere;
    const m = new T.Mesh(g, material);
    m.name = "grass sector";
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    m.renderOrder = 3;
    m.matrixAutoUpdate = false;
    m.userData.sector = sector;
    mesh.add(m);
    return m;
  });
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

  // Compiles the bake's shaders in the background, then draws the blades in one frame while the
  // loading message is still up: the first descent to the ground used to stop for about 300 ms while
  // the driver built the shaders and received the buffers.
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
    uniforms.uGrassOrigin.value.set(Math.floor(p.x / TILE) * TILE + TILE / 2, Math.floor(p.z / TILE) * TILE + TILE / 2);
    uniforms.uGrassTime.value = waterTime.value = (now / 1000) % 3600;
    cullSectors(camera);
    if (warm) for (const m of sectorMeshes) m.visible = true;
    return active;
  }

  // Draws only the sectors whose box (bent blades included) is in the camera's field of view.
  function cullSectors(camera) {
    camera.updateMatrixWorld();
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(viewProjection);
    const ox = Math.floor(camera.position.x / TILE);
    const oz = Math.floor(camera.position.z / TILE);
    const pad = 0.4;
    for (const m of sectorMeshes) {
      const { i0, i1, j0, j1 } = m.userData.sector;
      const x0 = (ox + i0) * TILE - pad;
      const x1 = (ox + i1 + 1) * TILE + pad;
      const z0 = (oz + j0) * TILE - pad;
      const z1 = (oz + j1 + 1) * TILE + pad;
      const ys = [ground(x0, z0), ground(x1, z0), ground(x0, z1), ground(x1, z1), ground((x0 + x1) / 2, (z0 + z1) / 2)];
      boxMin.set(x0, Math.min(...ys) - 1, z0);
      boxMax.set(x1, Math.max(...ys) + 1, z1);
      m.visible = boxInSides(frustum.planes, boxMin, boxMax);
      // Front to back (the sectors all sit at the origin, so three.js cannot sort them by depth):
      // the near blades fill the depth buffer first and hide the far ones from the fragment shader.
      m.renderOrder = 3 + Math.hypot((i0 + i1 + 1) / 2, (j0 + j1 + 1) / 2) * 1e-3;
    }
  }

  return {
    mesh,
    blades,
    update,
    prewarm,
    // The terrain or the buildings changed (Stage 2, context buildings): bake again.
    invalidate() {
      bake.dirty = true;
    },
    get active() {
      return active;
    },
  };
}
