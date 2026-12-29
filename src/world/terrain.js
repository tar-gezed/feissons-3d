import * as T from "three";
import { clamp, mix, smooth, seedRandom, inBox } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { chargement } from "../ui/loading.js";
import { releaseOnUpload, splitIntoTilesAsync } from "../buildings/batch.js";
import { physical } from "../materials/materials.js";
import glslNoise from "../shaders/noise.glsl?raw";
import asphaltGLSL from "../shaders/asphalt.glsl?raw";
import leafFallGLSL from "../shaders/leafFall.glsl?raw";
import swardClumpGLSL from "../shaders/swardClump.glsl?raw";
import groundTonesGLSL from "../shaders/groundTones.glsl?raw";
import { groundLayersUniform, loadDecodedTexture, loadTextureArray } from "../core/textureArray.js";
import terrainDeclGLSL from "../shaders/terrainDecl.glsl?raw";
import terrainFragGLSL from "../shaders/terrainFrag.glsl?raw";
import terrainFarGLSL from "../shaders/terrainFar.glsl?raw";
import {
  assetUrl,
  terrainGrids,
  detailAreas,
  nestedGrids,
  villageSurfaceBox,
} from "./grids.js";
import { loadImage } from "./fetchBinary.js";
import { coverBox, cutBox } from "./terrainMath.js";
import { sunBakeGLSL, sunBakeUniforms } from "./sunBake.js";

export async function loadLandCover(url, anisotropy, renderer = null) {
  const texture = await loadDecodedTexture(url);
  texture.colorSpace = T.NoColorSpace;
  texture.anisotropy = anisotropy(6);
  if (quality.releaseCpuCopies) {
    texture.onUpdate = () => {
      texture.image = null;
    };
  }
  renderer?.initTexture(texture);
  return texture;
}

// Top-down meadow sward luminance baked offline (scripts/build_assets.py --bake-grass-blades): one
// 2.38 m tile, the same period as groundGrains() in asphalt.glsl. Returns its grey levels.
export async function loadGrassBlades(url = "assets/textures/grass_blades.webp") {
  const img = await loadImage(assetUrl(url));
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0);
  const rgba = ctx.getImageData(0, 0, img.width, img.height).data;
  const grey = new Uint8Array(img.width * img.height);
  for (let i = 0; i < grey.length; i++) grey[i] = rgba[i * 4];
  return { size: img.width, grey };
}

export function groundDetailTexture(anisotropy, grassBlades = null) {
  // Four seamless monochrome layers packed into one linear texture, one 2.38 m tile:
  // R asphalt grain, G meadow blades (baked), B gravel pebbles, A meadow dryness.
  const size = 512;
  const random = seedRandom(620849);
  const bytes = new Uint8Array(size * size * 4);
  const noiseTile = (n) => {
    const grid = Float32Array.from({ length: n * n }, random);
    const mask = n - 1;
    return (x, y) => {
      const u = (x * n) / size;
      const v = (y * n) / size;
      const i = Math.floor(u);
      const j = Math.floor(v);
      const s = smooth(0, 1, u - i);
      const t = smooth(0, 1, v - j);
      const a = i & mask;
      const b = (i + 1) & mask;
      const c = (j & mask) * n;
      const d = ((j + 1) & mask) * n;
      return mix(mix(grid[c + a], grid[c + b], s), mix(grid[d + a], grid[d + b], s), t) - 0.5;
    };
  };
  const broad = noiseTile(8);
  const mid = noiseTile(32);
  const fine = noiseTile(128);
  for (let y = 0, k = 0; y < size; y++) {
    for (let x = 0; x < size; x++, k += 4) {
      const n = broad(x, y);
      const m = mid(x, y);
      const f = fine(x, y);
      const g = random() - 0.5;
      bytes[k] = 128 + 20 * n + 24 * m + 49 * f + 32 * g;
      bytes[k + 1] = 128 + 42 * n + 58 * m + 33 * f + 18 * g;
      bytes[k + 2] = 128 + 21 * n + 30 * m + 35 * f + 15 * g;
      // Dead blades gather in patches a few decimetres wide.
      bytes[k + 3] = 128 + 150 * n + 110 * m + 40 * f;
    }
  }
  const stone = (channel, count, lo, hi, strength) => {
    for (let i = 0; i < count; i++) {
      const x = random() * size;
      const y = random() * size;
      const r = mix(lo, hi, random());
      const ry = r * mix(0.54, 1, random());
      const value = mix(0.25, 1, random()) * strength;
      for (let v = Math.floor(y - ry); v <= y + ry; v++) {
        for (let u = Math.floor(x - r); u <= x + r; u++) {
          const dx = (u - x) / r;
          const dy = (v - y) / ry;
          const d = dx * dx + dy * dy;
          if (d >= 1) continue;
          const k = ((v & (size - 1)) * size + (u & (size - 1))) * 4 + channel;
          const light = smooth(1, 0.2, d) * (0.55 - 0.28 * dx + 0.19 * dy) - smooth(0.29, 0.92, d) * 0.31;
          bytes[k] = clamp(bytes[k] + value * light, 0, 255);
        }
      }
    }
  };
  stone(0, 4600, 1.3, 4, 80);
  stone(2, 2180, 2.4, 9.6, 162);
  if (grassBlades) {
    const { size: gs, grey } = grassBlades;
    for (let y = 0, k = 1; y < size; y++) {
      for (let x = 0; x < size; x++, k += 4) bytes[k] = grey[((y * gs) / size | 0) * gs + ((x * gs) / size | 0)];
    }
  }
  const tex = new T.DataTexture(bytes, size, size, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  tex.needsUpdate = true;
  return tex;
}

export async function meadowToneTexture(meadowMeta, anisotropy, renderer = null) {
  const url = typeof meadowMeta === "string" ? meadowMeta : meadowMeta?.url;
  const tex = await loadDecodedTexture(url, { flipY: false });
  // CRITICAL: terrainFrag.glsl samples uMeadowTone directly with north-to-south fieldUV (no V-flip).
  tex.colorSpace = T.NoColorSpace;
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  if (quality.releaseCpuCopies) {
    tex.onUpdate = () => {
      tex.image = null;
    };
  }
  renderer?.initTexture(tex);
  return tex;
}

export async function loadWidePatchesTexture(anisotropy, renderer = null) {
  const tex = await loadDecodedTexture("assets/textures/wide_patches.webp");
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.NoColorSpace;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  if (quality.releaseCpuCopies) {
    tex.onUpdate = () => {
      tex.image = null;
    };
  }
  renderer?.initTexture(tex);
  return tex;
}

/** Share of the sky seen from the ground of the village (scripts/bake_wall_shade.py), for the bake of the sun. */
export async function loadGroundSky() {
  const tex = await loadDecodedTexture("assets/textures/ground_sky.webp", { flipY: false });
  tex.colorSpace = T.NoColorSpace;
  tex.format = T.RedFormat;
  tex.minFilter = tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = false;
  return tex;
}

export async function loadAlpineTexture(url, anisotropy, renderer = null, colorSpace = T.NoColorSpace) {
  const tex = await loadDecodedTexture(url, { flipY: false });
  tex.wrapS = tex.wrapT = T.ClampToEdgeWrapping;
  tex.colorSpace = colorSpace;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  if (quality.releaseCpuCopies) {
    tex.onUpdate = () => {
      tex.image = null;
    };
  }
  renderer?.initTexture(tex);
  return tex;
}

export async function loadMicroReliefTexture(anisotropy, renderer = null) {
  const tex = await loadDecodedTexture("assets/textures/terrain_micro_relief.webp", { flipY: false });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.NoColorSpace;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = anisotropy(4);
  if (quality.releaseCpuCopies) {
    tex.onUpdate = () => {
      tex.image = null;
    };
  }
  renderer?.initTexture(tex);
  return tex;
}

// Boxes of the aerial photographs of the mountains (BOXES of scripts/fetch_ortho.py).
const ORTHO_BOXES = { mid: [-6100, -6500, 4900, 4500], far: [-18500, -19500, 18500, 17500] };

export function terrainFarMaterial({
  geo,
  landMid,
  forestFar,
  widePatches,
  alpineMid,
  alpineFar,
  microRelief,
  groundLayers = null,
  relief = null,
  ortho,
  terrainShaderMode = quality.terrainShaderMode,
}) {
  const isFast = terrainShaderMode === "fast";
  const farDeclarations = [
    isFast ? "#define USE_WIDE_PATCHES_TEX" : "",
    glslNoise,
    groundLayers ? "#define GROUND_LAYERS\nuniform sampler2D uReliefFar,uReliefMid;" : "",
    "uniform sampler2D uOrthoMid,uOrthoFar;\nuniform vec4 uOrthoMidBox,uOrthoFarBox,uNearBox;",
    groundTonesGLSL,
    `uniform sampler2D uLand0,uLandFar,uAlpineMid,uAlpineFar${isFast ? ",uWidePatches" : groundLayers ? "" : ",uMicroRelief"};`,
    "uniform vec4 uBox0,uBoxFar;",
    "float edge(vec2 x,vec4 b){vec2 d=min(x-b.xy,b.zw-x);return min(d.x,d.y);}",
    "vec4 groundMask(sampler2D tex,vec2 x,vec4 b,vec2 dx,vec2 dy){",
    "  vec2 scale=vec2(1.,-1.)/(b.zw-b.xy);",
    "  return textureGrad(tex,(x-b.xy)*scale+vec2(0.,1.),dx*scale,dy*scale);",
    "}",
    "vec2 sampleAlpine(sampler2D tex,vec2 xz,vec4 box){",
    "  return texture2D(tex,clamp((xz-box.xy)/(box.zw-box.xy),0.,1.)).rg;",
    "}",
  ]
    .filter(Boolean)
    .join("\n");
  const farNormalMaps = isFast
    ? ""
    : groundLayers
      ? [
        "vec3 fx=(viewMatrix*vec4(1.,0.,0.,0.)).xyz,fz=(viewMatrix*vec4(0.,0.,1.,0.)).xyz;",
        "vec2 fSlope=carve+crownSlope*forest*canopyShown;",
        "normal=normalize(normal-(fx*fSlope.x+fz*fSlope.y)*max(dot(normal,vertical),.3)*(1.-snow*.35));",
      ].join("\n")
      : [
        "vec3 mrFar=texture2D(uMicroRelief,vWorld.xz*0.025).rgb;",
        "vec2 dHF=-((mrFar.rg-0.5)*2.0);",
        "vec3 wxFar=(viewMatrix*vec4(1.,0.,0.,0.)).xyz;",
        "vec3 wzFar=(viewMatrix*vec4(0.,0.,1.,0.)).xyz;",
        "vec3 gFar=wxFar*dHF.x+wzFar*dHF.y;",
        "vec3 tgFar=gFar-normal*dot(gFar,normal);",
        "normal=normalize(normal-tgFar*(0.18+0.16*tAlpineFarSlope));",
      ].join("\n");
  return physical(
    { color: 0xffffff, roughness: 0.98 },
    {
      key: (isFast ? "terrain far fast" : "terrain far") + (groundLayers ? " layers" : ""),
      uniforms: {
        uLand0: { value: landMid },
        uBox0: { value: new T.Vector4(...geo.texturesBox.landMid) },
        uLandFar: { value: forestFar },
        uBoxFar: { value: new T.Vector4(...terrainGrids.get("far").box) },
        uWidePatches: { value: widePatches },
        uAlpineMid: { value: alpineMid },
        uAlpineFar: { value: alpineFar },
        uMicroRelief: { value: microRelief },
        uGroundLayers: groundLayersUniform,
        uReliefFar: { value: relief?.[0] ?? null },
        uReliefMid: { value: relief?.[1] ?? null },
        uOrthoMid: { value: ortho[0] },
        uOrthoFar: { value: ortho[1] },
        uOrthoMidBox: { value: new T.Vector4(...ORTHO_BOXES.mid) },
        uOrthoFarBox: { value: new T.Vector4(...ORTHO_BOXES.far) },
        uNearBox: { value: new T.Vector4(...terrainGrids.get("core").box) },
      },
      declarations: farDeclarations,
      fragment: terrainFarGLSL,
      normalMaps: farNormalMaps,
      lightsEnd: [
        "float tValleyAo=mix(0.68,1.0,smoothstep(0.45,0.90,tAlpineShade.g));",
        "reflectedLight.directDiffuse*=tAlpineShade.r;",
        "reflectedLight.directSpecular*=tAlpineShade.r;",
        "reflectedLight.indirectDiffuse*=tValleyAo;",
        "reflectedLight.indirectSpecular*=tValleyAo;",
      ].join("\n"),
    }
  );
}

export async function terrainMaterial({
  geo,
  textureURLs,
  roadDetail,
  anisotropy,
  terrainShaderMode = quality.terrainShaderMode,
  renderer = null,
}) {
  // Desktops with the full shader: tiling ground layers in one texture array, carved mountain relief.
  const layered = quality.groundLayers && terrainShaderMode !== "fast" && Boolean(renderer);
  const [
    wearAtlas,
    wearIndex,
    textures,
    roadCore,
    roadVillage,
    meadowTone,
    forestFar,
    widePatches,
    alpineCore,
    alpineMid,
    alpineFar,
    microRelief,
    grassBlades,
    groundLayers,
    relief,
    ortho,
  ] = await Promise.all([
    loadDecodedTexture(roadDetail.atlas),
    loadDecodedTexture(roadDetail.index),
    Promise.all(["landMid", "landCore", "landVillage"].map((key) => loadLandCover(textureURLs[key], anisotropy, renderer))),
    loadLandCover(textureURLs.ignRoadCore, anisotropy, renderer),
    loadLandCover(textureURLs.ignRoadVillage, anisotropy, renderer),
    meadowToneTexture(textureURLs.meadowTone, anisotropy, renderer),
    loadLandCover(textureURLs.forestFar, anisotropy, renderer),
    loadWidePatchesTexture(anisotropy, renderer),
    loadAlpineTexture("assets/textures/alpine_core.webp", anisotropy, renderer),
    loadAlpineTexture("assets/textures/alpine_mid.webp", anisotropy, renderer),
    loadAlpineTexture("assets/textures/alpine_far.webp", anisotropy, renderer),
    loadMicroReliefTexture(anisotropy, renderer),
    loadGrassBlades(),
    layered ? loadTextureArray(renderer, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `assets/textures/ground_layer_${i}.webp`), {
          colorSpace: T.NoColorSpace,
          size: 1024,
          wrap: T.RepeatWrapping,
          anisotropy: anisotropy(8),
        }) : null,
    layered ? Promise.all(["far", "mid"].map((k) => loadAlpineTexture(`assets/textures/relief_${k}.webp`, anisotropy, renderer))) : null,
    Promise.all(Object.keys(ORTHO_BOXES).map((k) => loadAlpineTexture(`assets/textures/ortho_${k}${layered ? "" : "_light"}.webp`, anisotropy, renderer, T.SRGBColorSpace))),
  ]);
  wearAtlas.colorSpace = T.NoColorSpace;
  wearAtlas.anisotropy = anisotropy(4);
  wearIndex.colorSpace = T.NoColorSpace;
  wearIndex.minFilter = wearIndex.magFilter = T.NearestFilter;
  wearIndex.generateMipmaps = false;
  if (quality.releaseCpuCopies) {
    wearAtlas.onUpdate = () => {
      wearAtlas.image = null;
    };
    wearIndex.onUpdate = () => {
      wearIndex.image = null;
    };
  }
  renderer?.initTexture(wearAtlas);
  renderer?.initTexture(wearIndex);

  const names = ["landMid", "landCore", "landVillage"];
  const forestFarTexture = forestFar;
  groundLayersUniform.value = groundLayers;
  const groundDetail = groundDetailTexture(anisotropy, grassBlades);
  renderer?.initTexture(groundDetail);
  const roadDetailUniforms = {
    uWearAtlas: { value: wearAtlas },
    uWearIndex: { value: wearIndex },
    uWearGrid: { value: new T.Vector2(...roadDetail.grid) },
    uWearSize: { value: new T.Vector2(...roadDetail.size) },
    uGroundDetail: { value: groundDetail },
    uWidePatches: { value: widePatches },
  };
  const uniforms = {
    ...roadDetailUniforms,
    uRockXz: { value: new T.Vector2(...geo.landmarks.cupules.slice(0, 2)) },
    uMeadowTone: { value: meadowTone },
    uMeadowBox: { value: new T.Vector4(...geo.texturesBox.meadowTone) },
    uRoadCore: { value: roadCore },
    uRoadCoreBox: { value: new T.Vector4(...geo.texturesBox.ignRoadCore) },
    uRoadVillage: { value: roadVillage },
    uRoadVillageBox: { value: new T.Vector4(...villageSurfaceBox) },
    uAlpineCore: { value: alpineCore },
    uAlpineMid: { value: alpineMid },
    uAlpineFar: { value: alpineFar },
    uMicroRelief: { value: microRelief },
    uGroundLayers: groundLayersUniform,
    ...sunBakeUniforms,
  };
  for (let i = 0; i < names.length; i++) {
    uniforms["uLand" + i] = { value: textures[i] };
    uniforms["uBox" + i] = {
      value: new T.Vector4(...geo.texturesBox[names[i]]),
    };
  }
  const isFast = terrainShaderMode === "fast";
  // Sun visibility: the baked ground atlas (world/sunBake.js); desktops that follow the camera
  // with the detail cascade also read it near the focus.
  const followsCamera = quality.detailShadowFollow === "continuous";
  const sunBakeWith = (detail) =>
    (quality.groundLayers ? "#define ALPINE_GROUND_SKY\n" : "") + sunBakeGLSL + (detail ? "#define ALPINE_SUN_BAKE_DETAIL\n" : "");
  const sunBakeDeclarations = sunBakeWith(followsCamera);
  const declarationsWith = (fast, detail) =>
    (fast ? "#define USE_WIDE_PATCHES_TEX\n" : "") +
    (groundLayers && !fast ? "#define GROUND_LAYERS\n" + swardClumpGLSL : "") +
    sunBakeWith(detail) +
    glslNoise +
    groundTonesGLSL +
    (groundLayers && !fast ? leafFallGLSL : "") +
    asphaltGLSL +
    terrainDeclGLSL;
  const normalMapsWith = (fast) => fast
    ? [
        "vec3 mr0=texture2D(uMicroRelief,vWorld.xz*0.18).rgb;",
        "vec2 dH=-((mr0.rg-0.5)*2.0);",
        "float tMicroStrength=(0.14+0.14*tMicroCliff)*(1.0-tMicroRoad*0.85);",
        "vec3 wxT=(viewMatrix*vec4(1.,0.,0.,0.)).xyz;",
        "vec3 wzT=(viewMatrix*vec4(0.,0.,1.,0.)).xyz;",
        "vec3 gT=wxT*dH.x+wzT*dH.y;",
        "vec3 tgT=gT-normal*dot(gT,normal);",
        "normal=normalize(normal-tgT*tMicroStrength);",
      ].join("\n")
    : [
        ...(groundLayers
          ? [
              "vec3 mr0=groundLayer(0.,xz*0.047,dx*0.047,dy*0.047).rgb;",
              "vec3 mr1=groundLayer(0.,xz*0.31,dx*0.31,dy*0.31).rgb;",
            ]
          : [
              "vec3 mr0=texture2D(uMicroRelief,vWorld.xz*0.14).rgb;",
              "vec3 mr1=texture2D(uMicroRelief,vWorld.xz*0.55).rgb;",
            ]),
        "vec2 dH=-((mr0.rg-0.5)*1.3+(mr1.rg-0.5)*0.9*tMicroDetail);",
        groundLayers ? "float mrAo=smoothstep(0.10,0.75,mr0.b*0.6+mr1.b*0.4);" : "float mrAo=smoothstep(0.66,0.86,mr0.b*0.7+mr1.b*0.3);",
        `tMicroAO=mix(${groundLayers ? "0.74" : "0.92"},1.0,mix(mrAo,1.0,tMicroRoad*0.85));`,
        "float tMicroStrength=(0.20+0.20*tMicroCliff)*(1.0-tMicroRoad*0.85);",
        "vec3 wxT=(viewMatrix*vec4(1.,0.,0.,0.)).xyz;",
        "vec3 wzT=(viewMatrix*vec4(0.,0.,1.,0.)).xyz;",
        "vec3 gT=wxT*dH.x+wzT*dH.y;",
        "vec3 tgT=gT-normal*dot(gT,normal);",
        "normal=normalize(normal-tgT*tMicroStrength);",
        ...(groundLayers
          ? [
              "normal=normalize(normal-((viewMatrix*vec4(1.,0.,0.,0.)).xyz*swardSlope.x+(viewMatrix*vec4(0.,0.,1.,0.)).xyz*swardSlope.y)*(1.-roadCover)*(1.-cliffs)*(1.-snow)*.7);",
              "normal=normalize(normal-((viewMatrix*vec4(1.,0.,0.,0.)).xyz*stoneSlope.x+(viewMatrix*vec4(0.,0.,1.,0.)).xyz*stoneSlope.y));",
              // Rock faces: relief along the face, across and up.
              "if(rockSlope.z>0.){",
              "  vec3 rUp=normalize(vertical-normal*dot(vertical,normal)),rAcross=cross(rUp,normal);",
              "  normal=normalize(normal-(rAcross*rockSlope.x+rUp*rockSlope.y)*max(cliffs,alpine*.7)*(1.-snow)*(1.-roadCover));",
              "}",
            ]
          : []),
      ].join("\n");
  // The 8 m baked terrain shade is sampled per vertex: it keeps the fragment shader within 16
  // texture units with the three sun shadow maps (world/lighting.js).
  const alpineVertex = [
    "uniform sampler2D uAlpineCore,uAlpineMid;",
    "uniform vec4 uBox0,uBox1;",
    "varying vec2 vAlpineShade;",
    "float vEdge(vec2 x,vec4 b){vec2 d=min(x-b.xy,b.zw-x);return min(d.x,d.y);}",
    "vec2 vAlpine(sampler2D tex,vec2 xz,vec4 box){return textureLod(tex,clamp((xz-box.xy)/(box.zw-box.xy),0.,1.),0.).rg;}",
    "",
  ].join("\n");
  const alpineShadeAt = (xz) =>
    [
      `{vec2 axz=${xz};`,
      "float aMid=smoothstep(0.,35.,vEdge(axz,uBox1));",
      "vAlpineShade=aMid<1.?mix(vAlpine(uAlpineMid,axz,uBox0),vAlpine(uAlpineCore,axz,uBox1),aMid):vAlpine(uAlpineCore,axz,uBox1);}",
    ].join("\n");
  const alpineTransform = alpineShadeAt("(modelMatrix*vec4(transformed,1.)).xz");
  const groundMaterial = (fast, detail) => physical(
    { color: 0xffffff, roughness: 0.98 },
    {
      key: (fast ? "procedural geographical terrain fast" : "procedural geographical terrain") + (groundLayers && !fast ? " layers" : "") + (detail ? "" : " baked sun"),
      uniforms,
      declarations: declarationsWith(fast, detail),
      fragment: terrainFragGLSL,
      vertex: alpineVertex,
      transform: alpineTransform,
      normalMaps: normalMapsWith(fast),
      lightsEnd: [
        // alpineShadowCover: shadow-map coverage of this fragment (threeCompat sun cascades).
        "float tInSunShadow=alpineShadowCover;",
        "float tSunVis=mix(tAlpineShade.r,1.0,tInSunShadow);",
        "float tValleyAo=mix(mix(0.68,1.0,smoothstep(0.45,0.90,tAlpineShade.g)),1.0,tInSunShadow*0.85)*alpineGroundSky;",
        "reflectedLight.directDiffuse*=tSunVis;",
        `reflectedLight.directSpecular*=tSunVis${groundLayers && !fast ? "*mix(1.,.22,smoothstep(.35,.75,material.roughness))" : ""};`,
        `reflectedLight.indirectDiffuse*=tValleyAo*tMicroAO${groundLayers && !fast ? "*vec3(1.20,1.02,.80)" : ""};`,
        "reflectedLight.indirectSpecular*=tValleyAo*tMicroAO;",
      ].join("\n"),
    }
  );
  const material = groundMaterial(isFast, followsCamera);
  // Unlit variant for the 3D grass (foliage/grass.js): writes the ground albedo, seen from the side,
  // and the blade cover. Built on first use: only the profiles with grass compile it.
  let albedoMaterial = null;
  const makeAlbedoMaterial = () =>
    (albedoMaterial ??= physical(
      { color: 0xffffff, roughness: 0.98 },
      {
        key: (isFast ? "procedural geographical terrain fast" : "procedural geographical terrain") + " albedo",
        uniforms,
        declarations: "#define TERRAIN_ALBEDO_BAKE\n" + declarationsWith(isFast, followsCamera),
        fragment: terrainFragGLSL,
        vertex: alpineVertex,
        transform: alpineTransform,
      }
    ));
  const farMaterial = terrainFarMaterial({
    ortho,
    geo,
    landMid: textures[0],
    forestFar,
    widePatches,
    alpineMid,
    alpineFar,
    microRelief,
    groundLayers,
    relief,
    terrainShaderMode,
  });
  // For a driver that refuses the ground (world/groundCheck.js), from the closest look to the lightest shader.
  const simplerGrounds = [
    ...(followsCamera ? [() => groundMaterial(isFast, false)] : []),
    ...(isFast ? [] : [() => groundMaterial(true, false)]),
    () => farMaterial,
  ];
  simplerGrounds.full = () => groundMaterial(isFast, followsCamera);
  return {
    material,
    simplerGrounds,
    farMaterial,
    forestFarTexture,
    groundDetail,
    roadDetailUniforms,
    // For the 3D grass, which reads the same baked sun and valley shade as the ground.
    grassGround: { makeAlbedoMaterial, uniforms, alpineVertex, alpineShadeAt, sunBakeDeclarations },
  };
}

function geometryFromRaw(raw) {
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(raw.positions, 3));
  g.setAttribute("normal", new T.BufferAttribute(raw.normals, 3));
  g.setIndex(new T.BufferAttribute(raw.indices, 1));
  return g;
}

export function terrainMesh(box, steps, terrain, material, holes = [], options = {}, landscape = null) {
  const [x0, z0, x1, z1] = box;
  const w = Math.ceil((x1 - x0) / steps) + 1;
  const h = Math.ceil((z1 - z0) / steps) + 1;
  if (w < 2 || h < 2) return;
  const pos = new Float32Array(w * h * 3);
  const idx = new Uint32Array((w - 1) * (h - 1) * 6);
  let index = 0;
  let face = 0;
  for (let j = 0; j < h; j++) {
    const z = mix(z0, z1, j / (h - 1));
    for (let i = 0; i < w; i++) {
      const x = mix(x0, x1, i / (w - 1));
      pos[index++] = x;
      pos[index++] = terrain(x, z);
      pos[index++] = z;
    }
  }
  for (let j = 0; j < h - 1; j++) {
    for (let i = 0; i < w - 1; i++) {
      const x = mix(x0, x1, i / (w - 1));
      const z = mix(z0, z1, j / (h - 1));
      if (holes.some((b) => inBox(b, x + ((x1 - x0) / (w - 1)) * 0.5, z + ((z1 - z0) / (h - 1)) * 0.5))) {
        continue;
      }
      const a = j * w + i;
      const b = a + w;
      if (Math.abs(pos[a * 3 + 1] - pos[(b + 1) * 3 + 1]) < Math.abs(pos[b * 3 + 1] - pos[(a + 1) * 3 + 1])) {
        idx[face++] = a;
        idx[face++] = b;
        idx[face++] = b + 1;
        idx[face++] = a;
        idx[face++] = b + 1;
        idx[face++] = a + 1;
      } else {
        idx[face++] = a;
        idx[face++] = b;
        idx[face++] = a + 1;
        idx[face++] = a + 1;
        idx[face++] = b;
        idx[face++] = b + 1;
      }
    }
  }
  const g = new T.BufferGeometry();
  if (options.skirt) {
    const ring = [];
    for (let i = 0; i < w; i++) ring.push(i);
    for (let j = 1; j < h; j++) ring.push(j * w + w - 1);
    for (let i = w - 2; i >= 0; i--) ring.push((h - 1) * w + i);
    for (let j = h - 2; j > 0; j--) ring.push(j * w);
    const base = w * h;
    const all = new Float32Array((base + ring.length) * 3);
    const more = new Uint32Array(face + ring.length * 6);
    all.set(pos);
    more.set(idx.subarray(0, face));
    ring.forEach((v, k) => {
      all[(base + k) * 3] = pos[v * 3];
      all[(base + k) * 3 + 1] = pos[v * 3 + 1] - options.skirt;
      all[(base + k) * 3 + 2] = pos[v * 3 + 2];
    });
    let f = face;
    for (let k = 0; k < ring.length; k++) {
      const a = ring[k];
      const b = ring[(k + 1) % ring.length];
      const c = base + k;
      const d = base + ((k + 1) % ring.length);
      more[f++] = a;
      more[f++] = c;
      more[f++] = b;
      more[f++] = b;
      more[f++] = c;
      more[f++] = d;
    }
    g.setAttribute("position", new T.BufferAttribute(all, 3));
    g.setIndex(new T.BufferAttribute(more, 1));
  } else {
    g.setAttribute("position", new T.BufferAttribute(pos, 3));
    g.setIndex(new T.BufferAttribute(idx.subarray(0, face), 1));
  }
  g.computeVertexNormals();
  {
    const n = g.attributes.normal.array;
    const dx = (x1 - x0) / (w - 1);
    const dz = (z1 - z0) / (h - 1);
    const kx = Math.max(1, Math.round(Math.max(2, steps) / dx));
    const kz = Math.max(1, Math.round(Math.max(2, steps) / dz));
    const Y = (i, j) =>
      i >= 0 && i < w && j >= 0 && j < h ? pos[(j * w + i) * 3 + 1] : terrain(x0 + i * dx, z0 + j * dz);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        const gx = (Y(i + kx, j) - Y(i - kx, j)) / (2 * kx * dx);
        const gz = (Y(i, j + kz) - Y(i, j - kz)) / (2 * kz * dz);
        const l = Math.hypot(gx, 1, gz);
        const v = (j * w + i) * 3;
        n[v] = -gx / l;
        n[v + 1] = 1 / l;
        n[v + 2] = -gz / l;
      }
    }
  }
  if (options.skirt) {
    const n = g.attributes.normal.array;
    const base = w * h;
    const count = g.attributes.position.count - base;
    const ringIdx = [];
    for (let i = 0; i < w; i++) ringIdx.push(i);
    for (let j = 1; j < h; j++) ringIdx.push(j * w + w - 1);
    for (let i = w - 2; i >= 0; i--) ringIdx.push((h - 1) * w + i);
    for (let j = h - 2; j > 0; j--) ringIdx.push(j * w);
    for (let k = 0; k < count; k++) {
      for (let c = 0; c < 3; c++) n[(base + k) * 3 + c] = n[ringIdx[k] * 3 + c];
    }
  }
  if (options.detached) return g;
  const meshes = options.chunk ? terrainChunks(g, w, h, options.chunk) : [g];
  for (const geometry of meshes) {
    const mesh = new T.Mesh(releaseOnUpload(geometry), material);
    mesh.receiveShadow = steps <= 12;
    mesh.castShadow = steps <= 5;
    if (landscape) landscape.add(mesh);
  }
  return meshes;
}

export function terrainChunks(g, w, h, cells) {
  const pos = g.attributes.position.array;
  const nor = g.attributes.normal.array;
  const chunks = [];
  for (let cj = 0; cj < h - 1; cj += cells) {
    for (let ci = 0; ci < w - 1; ci += cells) {
      const i1 = Math.min(ci + cells, w - 1);
      const j1 = Math.min(cj + cells, h - 1);
      const cw = i1 - ci + 1;
      const ch = j1 - cj + 1;
      const p = new Float32Array(cw * ch * 3);
      const n = new Float32Array(cw * ch * 3);
      for (let j = 0; j < ch; j++) {
        const from = ((cj + j) * w + ci) * 3;
        p.set(pos.subarray(from, from + cw * 3), j * cw * 3);
        n.set(nor.subarray(from, from + cw * 3), j * cw * 3);
      }
      const idx =
        cw * ch < 65536
          ? new Uint16Array((cw - 1) * (ch - 1) * 6)
          : new Uint32Array((cw - 1) * (ch - 1) * 6);
      let face = 0;
      for (let j = 0; j < ch - 1; j++) {
        for (let i = 0; i < cw - 1; i++) {
          const a = j * cw + i;
          const b = a + cw;
          if (Math.abs(p[a * 3 + 1] - p[(b + 1) * 3 + 1]) < Math.abs(p[b * 3 + 1] - p[(a + 1) * 3 + 1])) {
            idx[face++] = a;
            idx[face++] = b;
            idx[face++] = b + 1;
            idx[face++] = a;
            idx[face++] = b + 1;
            idx[face++] = a + 1;
          } else {
            idx[face++] = a;
            idx[face++] = b;
            idx[face++] = a + 1;
            idx[face++] = a + 1;
            idx[face++] = b;
            idx[face++] = b + 1;
          }
        }
      }
      const chunk = new T.BufferGeometry();
      chunk.setAttribute("position", new T.BufferAttribute(p, 3));
      chunk.setAttribute("normal", new T.BufferAttribute(n, 3));
      chunk.setIndex(new T.BufferAttribute(idx, 1));
      chunks.push(chunk);
    }
  }
  return chunks;
}

export function mergedTerrain(geometries) {
  const count = geometries.reduce((s, g) => s + g.attributes.position.count, 0);
  const faces = geometries.reduce((s, g) => s + g.index.count, 0);
  const p = new Float32Array(count * 3);
  const n = new Float32Array(count * 3);
  const idx = count < 65536 ? new Uint16Array(faces) : new Uint32Array(faces);
  let vertex = 0;
  let face = 0;
  for (const g of geometries) {
    p.set(g.attributes.position.array, vertex * 3);
    n.set(g.attributes.normal.array, vertex * 3);
    const source = g.index.array;
    for (let i = 0; i < source.length; i++) idx[face + i] = source[i] + vertex;
    vertex += g.attributes.position.count;
    face += source.length;
  }
  const merged = new T.BufferGeometry();
  merged.setAttribute("position", new T.BufferAttribute(p, 3));
  merged.setAttribute("normal", new T.BufferAttribute(n, 3));
  merged.setIndex(new T.BufferAttribute(idx, 1));
  return merged;
}

function ringAreas(outer, inner) {
  const [x0, z0, x1, z1] = outer;
  const [a, b, c, d] = inner;
  return [
    [x0, z0, x1, b],
    [x0, d, x1, z1],
    [x0, b, a, d],
    [c, b, x1, d],
  ];
}

function estimateJobCost(job) {
  if (job.kind === "roadsideCluster") {
    let verts = 0;
    for (const { box: b, step } of job.patches) {
      verts += (Math.ceil((b[2] - b[0]) / step) + 1) * (Math.ceil((b[3] - b[1]) / step) + 1);
    }
    return verts;
  }
  const [x0, z0, x1, z1] = job.box;
  const steps = job.steps || 1;
  return (Math.ceil((x1 - x0) / steps) + 1) * (Math.ceil((z1 - z0) / steps) + 1);
}

async function runWorkerMeshJobs(pool, jobs) {
  const workerCount = pool.terrainWorkers.length;
  const buckets = Array.from({ length: workerCount }, () => []);
  const loads = new Float64Array(workerCount);
  const ranked = jobs.map((job) => ({ job, cost: estimateJobCost(job) })).sort((a, b) => b.cost - a.cost);
  for (const { job, cost } of ranked) {
    let best = 0;
    for (let i = 1; i < workerCount; i++) {
      if (loads[i] < loads[best]) best = i;
    }
    buckets[best].push(job);
    loads[best] += cost;
  }
  const responses = await Promise.all(
    buckets.map((bucket, idx) =>
      bucket.length ? pool.runTerrain("buildMeshJobs", { jobs: bucket }, [], idx) : Promise.resolve({ jobs: [] })
    )
  );
  return responses.flatMap((r) => r.jobs);
}

export function buildStage1TerrainJobs({ grids = terrainGrids, areas = detailAreas } = {}) {
  const far = grids.get("far");
  const mid = grids.get("mid");
  const core = grids.get("core");
  const housePatch = grids.get("home");
  const patches = areas.map((k) => grids.get(k));

  const jobs = [];
  let jobId = 0;
  const nextId = () => jobId++;
  for (const area of ringAreas(far.box, mid.box)) {
    jobs.push({
      id: nextId(),
      kind: "mesh",
      box: area,
      steps: 90,
      sampler: "far",
      holes: [],
      options: { chunk: 160 },
      materialKey: "far",
    });
  }
  for (const area of ringAreas(mid.box, core.box)) {
    jobs.push({
      id: nextId(),
      kind: "mesh",
      box: area,
      steps: 14,
      sampler: "midRing",
      holes: [],
      options: { chunk: 160 },
      materialKey: "far",
    });
  }
  jobs.push({
    id: nextId(),
    kind: "mesh",
    box: core.box,
    steps: 5,
    sampler: "coreRing",
    holes: patches.map((p) => p.box),
    options: {},
  });
  for (const key of areas) {
    const p = grids.get(key);
    const step = key === "village" ? 2 : key === "stone" || key === "cross" ? 0.5 : 1;
    const nested = key === "village" ? housePatch : grids.get(nestedGrids[key]);
    const holes = nested ? [nested.box] : [];
    // Keep Stage 1 village unholed for roadside patches; Stage 2 swaps to holed village + roadside meshes.
    const tag = key === "village" ? "swappable" : null;
    jobs.push({ id: nextId(), kind: "mesh", box: p.box, steps: step, sampler: { kind: "detail", key }, holes, options: key === "village" ? { around: 5 } : {}, tag });
  }
  if (housePatch) {
    jobs.push({
      id: nextId(),
      kind: "mesh",
      box: housePatch.box,
      steps: 0.25,
      sampler: "ground",
      holes: [],
      options: {},
      tag: "swappable",
    });
  }
  for (const fine of areas.map((key) => grids.get(nestedGrids[key]))) {
    if (fine) jobs.push({ id: nextId(), kind: "mesh", box: fine.box, steps: 0.2, sampler: "ground", holes: [], options: {} });
  }
  return jobs;
}

export function buildStage2RoadsideJobs({ geo, grids = terrainGrids } = {}) {
  const village = grids.get("village");
  const housePatch = grids.get("home");
  const isHome = ([x0, z0, x1, z1]) => housePatch && inBox(housePatch.box, (x0 + x1) / 2, (z0 + z1) / 2);
  // A finer grid is drawn over whole cells of the mesh around it: cut anywhere else, it left holes along its edges.
  const boxOf = (key) => {
    const { box, fine } = grids.get(key);
    if (!fine) return box;
    return isHome(box) ? coverBox(box, housePatch, 0.25) : village ? coverBox(box, village, 2) : box;
  };
  const roadsideBoxes = (geo.roadsideTerrain || []).map(boxOf);
  // The 50 cm grids go on for one cell under the finer ones: two of them may overlap there, at different levels.
  const fineBoxes = (geo.roadsideTerrain || [])
    .filter((key) => grids.get(key).fine)
    .map(boxOf)
    .map(([x0, z0, x1, z1]) => [x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5]);
  // Two tiles of a row share a side: nothing coarser is needed along it.
  const tiles = (geo.roadsideTerrain || []).filter((key) => grids.get(key).rim).map(boxOf);
  for (const [k, a] of tiles.entries()) for (const b of tiles.slice(k + 1)) {
    const x0 = Math.max(a[0], b[0]), z0 = Math.max(a[1], b[1]), x1 = Math.min(a[2], b[2]), z1 = Math.min(a[3], b[3]);
    if (x1 === x0 && z1 > z0) fineBoxes.push([x0 - 0.5, z0 + 0.5, x0 + 0.5, z1 - 0.5]);
    if (z1 === z0 && x1 > x0) fineBoxes.push([x0 + 0.5, z0 - 0.5, x1 - 0.5, z0 + 0.5]);
  }

  const jobs = [];
  let jobId = 0;
  const nextId = () => jobId++;
  if (village) {
    const holes = housePatch ? [housePatch.box, ...roadsideBoxes] : roadsideBoxes;
    jobs.push({
      id: nextId(),
      kind: "mesh",
      box: village.box,
      steps: 2,
      sampler: { kind: "detail", key: "village" },
      holes,
      options: { around: 5 },
    });
  }
  if (housePatch) {
    jobs.push({
      id: nextId(),
      kind: "mesh",
      box: housePatch.box,
      steps: 0.25,
      sampler: "ground",
      holes: roadsideBoxes,
      options: {},
    });
  }

  const clusters = new Map();
  for (const key of geo.roadsideTerrain || []) {
    const patch = grids.get(key);
    const [x0, z0, x1, z1] = patch.box;
    const drawBox = patch.fine ? boxOf(key) : isHome(patch.box) ? cutBox(patch.box, housePatch, 0.25) : village ? cutBox(patch.box, village, 2) : patch.box;
    const cell = Math.floor((x0 + x1) / 320) + "," + Math.floor((z0 + z1) / 320);
    if (!clusters.has(cell)) clusters.set(cell, []);
    const overlaps = (b) => b[0] < drawBox[2] && b[2] > drawBox[0] && b[1] < drawBox[3] && b[3] > drawBox[1];
    clusters.get(cell).push({ box: drawBox, step: patch.fine || 0.5, holes: patch.fine ? [] : fineBoxes.filter(overlaps) });
  }
  for (const patches of clusters.values()) {
    jobs.push({ id: nextId(), kind: "roadsideCluster", patches });
  }
  return jobs;
}

export async function addTerrain({ geo, textureURLs, roadDetail, anisotropy, landscape, pool, renderer = null }) {
  const jobs = buildStage1TerrainJobs({
    grids: terrainGrids,
    areas: detailAreas,
  });

  // Load WebP textures on main thread while terrainWorkers compute Stage 1 terrain meshes in parallel.
  const matPromise = terrainMaterial({
    geo,
    textureURLs,
    roadDetail,
    anisotropy,
    renderer,
  });
  await chargement.phase("terrain");
  const [{ material: mat, simplerGrounds, farMaterial: farMat, forestFarTexture, groundDetail, roadDetailUniforms, grassGround }, meshResults] =
    await Promise.all([matPromise, runWorkerMeshJobs(pool, jobs)]);
  meshResults.sort((a, b) => a.id - b.id);
  for (const res of meshResults) {
    const isFar = jobs[res.id]?.materialKey === "far";
    const meshMat = isFar ? farMat : mat;
    for (const raw of res.meshes) {
      const mesh = new T.Mesh(releaseOnUpload(geometryFromRaw(raw)), meshMat);
      mesh.receiveShadow = isFar ? false : raw.receiveShadow;
      mesh.castShadow = isFar ? false : raw.castShadow;
      if (res.tag === "swappable") {
        mesh.name = "swappable";
        mesh.userData.swappable = true;
      }
      landscape.add(mesh);
    }
  }
  return {
    material: mat,
    simplerGrounds,
    farMaterial: farMat,
    forestFarTexture,
    groundDetail,
    roadDetailUniforms,
    grassGround,
  };
}

const roadsideStage2State = new WeakMap();

export function addRoadsideTerrainStage2({ geo, mat, landscape, pool, slice = null }) {
  let state = roadsideStage2State.get(landscape);
  if (!state) {
    state = { done: false, promise: null };
    roadsideStage2State.set(landscape, state);
  }
  if (state.done) return Promise.resolve();
  if (state.promise) return state.promise;

  const promise = (async () => {
    const jobs = buildStage2RoadsideJobs({ geo, grids: terrainGrids });
    const meshResults = await runWorkerMeshJobs(pool, jobs);
    meshResults.sort((a, b) => a.id - b.id);

    // Build new meshes inside a temporary group so splitIntoTiles never touches already-uploaded Stage 1 meshes.
    const tempGroup = new T.Group();
    for (const res of meshResults) {
      if (slice) await slice();
      for (const raw of res.meshes) {
        const mesh = new T.Mesh(releaseOnUpload(geometryFromRaw(raw)), mat);
        mesh.receiveShadow = raw.receiveShadow;
        mesh.castShadow = raw.castShadow;
        tempGroup.add(mesh);
      }
    }
    await splitIntoTilesAsync(tempGroup, slice);

    if (slice) await slice();
    // Swap out temporary Stage 1 unholed village/home tiles cleanly.
    for (const oldMesh of [...landscape.children]) {
      if (oldMesh.name !== "swappable" && !oldMesh.userData?.swappable) continue;
      landscape.remove(oldMesh);
      oldMesh.geometry.dispose();
    }

    for (const mesh of [...tempGroup.children]) {
      mesh.updateMatrix();
      mesh.matrixAutoUpdate = false;
      landscape.add(mesh);
    }
    state.done = true;
  })().finally(() => {
    if (state.promise === promise) state.promise = null;
  });
  state.promise = promise;
  return promise;
}
