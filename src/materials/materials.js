import * as T from "three";
import { mix, smooth, seedRandom } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { foliageCard } from "../foliage/foliageCards.js";
import { groundLayersUniform } from "../core/textureArray.js";
import { patchShaderSource } from "../core/threeCompat.js";
import { assetUrl, sunDirection } from "../world/grids.js";
import glslNoise from "../shaders/noise.glsl?raw";
import skyHorizonGLSL from "../shaders/skyHorizon.glsl?raw";
import hazeGLSL from "../shaders/haze.glsl?raw";
import { bounceGLSL, bounceUniforms } from "../world/bounceBake.js";
import groundTonesGLSL from "../shaders/groundTones.glsl?raw";
import asphaltGLSL from "../shaders/asphalt.glsl?raw";

// Light in the shade, on the desktop profiles at the level measured on Street View: about a seventh of
// the sunlit ground (light bounces between the slopes and the walls, which the sky map does not hold).
const shadeBalance = quality.groundLayers ? "vec3(1.80,1.54,1.18)" : "vec3(1.24,1.02,.74)";

function alpineMaterial(MaterialCtor, options, customization = {}, defaultKey = "alpine-fog") {
  const mat = new MaterialCtor(options);
  const {
    vertex = "",
    transform = "",
    declarations = "",
    normalMaps = "",
    fragment = "",
    colorFragment = "",
    alphaTestChunk = "",
    lightsEnd = "",
    uniforms = {},
    key = "",
  } = customization;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSun: { value: sunDirection } }, uniforms);
    shader.vertexShader = "varying vec3 vWorld;\n" + vertex + shader.vertexShader;
    shader.vertexShader = patchShaderSource(
      shader.vertexShader,
      "#include <begin_vertex>",
      [
        "#include <begin_vertex>",
        transform,
        "vec4 world = vec4(transformed,1.);",
        "#ifdef USE_INSTANCING",
        "world=instanceMatrix*world;",
        "#endif",
        "vWorld=(modelMatrix*world).xyz;",
      ].join("\n"),
      "alpineMaterial:begin_vertex"
    );
    shader.fragmentShader = skyHorizonGLSL + "\n" + hazeGLSL + "\n" + declarations + "\n" + shader.fragmentShader;
    if (normalMaps) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\n" + normalMaps,
        "alpineMaterial:normal_fragment_maps"
      );
    }
    if (fragment) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <map_fragment>",
        "#include <map_fragment>\n" + fragment,
        "alpineMaterial:map_fragment"
      );
    }
    if (colorFragment) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <color_fragment>",
        "#include <color_fragment>\n" + colorFragment,
        "alpineMaterial:color_fragment"
      );
    }
    if (alphaTestChunk) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <alphatest_fragment>",
        alphaTestChunk,
        "alpineMaterial:alphatest_fragment"
      );
    }
    // The sky's blue is balanced by the light of the sunlit slopes all around: on the photos, shade is
    // a cool grey, not blue.
    shader.fragmentShader = patchShaderSource(
      shader.fragmentShader,
      "#include <lights_fragment_end>",
      `#include <lights_fragment_end>\nreflectedLight.indirectDiffuse*=${shadeBalance};\n` + lightsEnd,
      "alpineMaterial:lights_fragment_end"
    );
    shader.fragmentShader = patchShaderSource(
      shader.fragmentShader,
      "#include <opaque_fragment>",
      "outgoingLight=atmosphere(outgoingLight);\n#include <opaque_fragment>",
      "alpineMaterial:opaque_fragment"
    );
  };
  mat.customProgramCacheKey = () => key || defaultKey;
  return mat;
}

export function physical(options, customization = {}) {
  return alpineMaterial(T.MeshStandardMaterial, options, customization, "alpine-fog");
}

export function lambert(options, customization = {}) {
  return alpineMaterial(T.MeshLambertMaterial, options, customization, "alpine-fog-lambert");
}

const ALBEDO_TYPES = [
  "plaster",
  "stone",
  "block",
  "timber",
  "freshTimber",
  "zinc",
  "slate",
  "asphalt",
  "dirt",
  "sandstone",
];

async function loadDecodedTexture(url) {
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  await img.decode();
  const tex = new T.Texture(img);
  tex.needsUpdate = true;
  return tex;
}

async function loadMaterialTextures(type, anisotropy, renderer = null) {
  const [albedo, normal, roughness] = await Promise.all([
    loadDecodedTexture(assetUrl(`assets/textures/${type}_albedo.webp`)),
    loadDecodedTexture(assetUrl(`assets/textures/${type}_normal.webp`)),
    loadDecodedTexture(assetUrl(`assets/textures/${type}_roughness.webp`)),
  ]);
  albedo.flipY = true;
  albedo.wrapS = albedo.wrapT = T.RepeatWrapping;
  albedo.colorSpace = T.SRGBColorSpace;
  albedo.anisotropy = anisotropy(8);

  normal.flipY = true;
  normal.wrapS = normal.wrapT = T.RepeatWrapping;
  normal.colorSpace = T.NoColorSpace;
  normal.anisotropy = anisotropy(8);

  roughness.flipY = true;
  roughness.wrapS = roughness.wrapT = T.RepeatWrapping;
  roughness.colorSpace = T.NoColorSpace;
  roughness.anisotropy = anisotropy(4);

  for (const tex of [albedo, normal, roughness]) {
    if (quality.releaseCpuCopies) {
      tex.onUpdate = () => {
        tex.image = null;
      };
    }
    renderer?.initTexture(tex);
  }
  return [type, { albedo, normal, roughness }];
}

const glassFragment = [
  "float glassLuma = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));",
  "diffuseColor.rgb *= mix(vec3(0.18, 0.22, 0.27), vec3(0.85), smoothstep(0.45, 0.90, glassLuma));",
].join("\n");

// What the panes mirror (desktops with `groundLayers`): the sky, its clouds and the mountains, sharp.
export const mirrorUniform = { value: null };
const mirrorLightsEnd = [
  // Old panes are never quite flat.
  "vec3 gWave=sin(vWorld.yzx*vec3(2.1,1.7,1.9)+vWorld.zxy*3.3)*.006;",
  "vec3 gReflectW=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix)+gWave;",
  "float gFresnel=.20+.80*pow(1.-saturate(dot(geometryNormal,geometryViewDir)),5.);",
  "reflectedLight.indirectSpecular=min(textureCube(uMirror,gReflectW).rgb,vec3(4.))*gFresnel*1.25;",
  "reflectedLight.indirectDiffuse*=.55;",
].join("\n");
const mirror = (key) => ({
  key: key + " mirror",
  uniforms: { uMirror: mirrorUniform },
  declarations: "uniform samplerCube uMirror;",
  colorFragment: glassFragment,
  lightsEnd: mirrorLightsEnd,
});

const glassLightsEnd = [
  "float gFresnel = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 5.0);",
  "vec3 gReflectW = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);",
  "float gSunGlint = pow(saturate(dot(gReflectW, uSun)), 24.0);",
  "reflectedLight.indirectSpecular *= 2.2;",
  "reflectedLight.indirectSpecular += vec3(1.10, 0.50, 0.22) * (gSunGlint * mix(0.18, 0.85, gFresnel));",
].join("\n");

// Close-up detail and weathering of the walls and roofs (profiles with `groundLayers`), in world space
// so that no texture period shows: roughcast grain, broad tones, drips under the eaves.
const surfaceDeclarations = `#define SURFACE_DETAIL
precision highp sampler2DArray;
uniform sampler2DArray uGroundLayers;
vec3 sAcross,sUp;vec2 sSlope=vec2(0.);`;
const surfaceUV = `
vec3 sN=inverseTransformDirection(normalize(vNormal),viewMatrix);
bool sFlat=abs(sN.y)>.35;
vec2 sT=sFlat?vec2(1.,0.):normalize(vec2(-sN.z,sN.x)+1e-5);
vec2 sUV=sFlat?vWorld.xz:vec2(dot(vWorld.xz,sT),vWorld.y);
sAcross=vec3(sT.x,0.,sT.y);sUp=sFlat?vec3(0.,0.,1.):vec3(0.,1.,0.);
vec4 sTone=texture(uGroundLayers,vec3(sUV*.071+.13,1.)),sDrip=texture(uGroundLayers,vec3(sUV*vec2(.31,.22),5.));`;
const surfaceNormal =
  "normal=normalize(normal-((viewMatrix*vec4(sAcross,0.)).xyz*sSlope.x+(viewMatrix*vec4(sUp,0.)).xyz*sSlope.y));";
const surfaceKinds = {
  // The plaster tile shows its period: only its mean is kept. The renders of the village are clean
  // (Street View); a few keep a faint trace of rain.
  plaster: {
    fragment: `${surfaceUV}
vec4 sGrain=texture(uGroundLayers,vec3(sUV*.62,5.));
diffuseColor.rgb=diffuse*.632*(.94+.12*sGrain.r)*(.96+.08*sTone.g);
float sWet=smoothstep(.62,1.,sDrip.a)*smoothstep(.45,.85,sTone.r)*(sFlat?0.:1.);
diffuseColor.rgb*=1.-sWet*.07;
sSlope=(sGrain.gb-.5)*.40;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // The house of the drone photos: an even cream roughcast, no stain at all.
  cleanPlaster: {
    fragment: `${surfaceUV}
vec4 sGrain=texture(uGroundLayers,vec3(sUV*.62,5.));
diffuseColor.rgb=diffuse*vec3(.665,.68,.725)*(.955+.09*sGrain.r)*(.985+.03*sTone.g);
sSlope=(sGrain.gb-.5)*.40;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  timber: {
    fragment: `${surfaceUV}
diffuseColor.rgb*=(.80+.40*sTone.g)*(.88+.24*sDrip.a)*vec3(1.18,1.04,1.0);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.12,1.06,.98),smoothstep(.45,.95,sTone.r)*.38);`,
  },
  // Vertical (or horizontal) boards of the façades: the texture coordinates are metres along the wall.
  boards: {
    fragment: `${surfaceUV}
vec2 bP=vMapUv/vec2(.44,.39),bX=dFdx(bP),bY=dFdy(bP);
float bDet=bX.x*bY.y-bX.y*bY.x;
sAcross=normalize((dFdx(vWorld)*bY.y-dFdy(vWorld)*bX.y)*(bDet<0.?-1.:1.)+1e-6);
vec2 bT=bP*.5;
bT.y+=fract(sin(floor(bT.x)*12.9898+floor(vWorld.x*.05)*4.1)*43758.5453);
vec4 bW=textureGrad(uGroundLayers,vec3(bT,6.),bX*.5,bY*.5);
diffuseColor.rgb=diffuse*textureLod(map,vMapUv,9.).rgb*(.62+1.40*bW.r)*mix(.22,1.,bW.b)*mix(vec3(1.),vec3(.50,.40,.34),bW.a);
diffuseColor.rgb*=.86+.28*sTone.g;
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.12,1.06,.98),smoothstep(.45,.95,sTone.r)*.30);
// Dust and sun-bleached fibres: even a dark board is never pure red-brown.
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.4,.2))),.16)+vec3(.013,.011,.009);
sSlope=vec2((bW.g-.5)*2.4,0.);`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Sills, lintels, steps and slab edges: cut stone or concrete, a little worn.
  dressed: {
    fragment: `${surfaceUV}
vec4 sGrain=texture(uGroundLayers,vec3(sUV*.9,5.));
diffuseColor.rgb=diffuse*vec3(.50,.49,.47)*(.74+.42*sGrain.r)*(.84+.30*sTone.g);
sSlope=(sGrain.gb-.5)*.55;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Interlocking concrete pavers, 10 x 20 cm, of the yard of the drone photos.
  pavers: {
    fragment: `${surfaceUV}
float pA=.49;
vec2 pQ=mat2(cos(pA),-sin(pA),sin(pA),cos(pA))*vWorld.xz/vec2(.20,.10);
pQ.x+=.5*mod(floor(pQ.y),2.);
pQ.y+=.07*sin(pQ.x*6.2832);
vec2 pC=floor(pQ),pF=abs(fract(pQ)-.5);
float pSeen=1.-smoothstep(.15,.7,max(fwidth(pQ.x),fwidth(pQ.y)));
float pJoint=max(smoothstep(.465,.49,pF.x),smoothstep(.43,.48,pF.y))*pSeen;
float pTone=fract(sin(dot(pC,vec2(12.9898,78.233)))*43758.5453);
vec4 sGrain=texture(uGroundLayers,vec3(sUV*1.7,5.));
diffuseColor.rgb=diffuse*mix(vec3(.62,.55,.50),vec3(.80,.62,.53),mix(.5,pTone,pSeen))*(.78+.36*sGrain.r)*(.80+.36*sTone.g);
diffuseColor.rgb*=mix(1.,.34,pJoint);
sSlope=(sGrain.gb-.5)*.35;`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  // Rubble of the barns and terraces: long flat schist, tightly laid (baked layer 9, 2.4 m).
  masonry: {
    fragment: `${surfaceUV}
vec2 mUV=sUV/2.4+(sFlat?vec2(0.):vec2(dot(floor(sN.xz*3.+.5),vec2(.37,.61)),0.));
vec4 mS=texture(uGroundLayers,vec3(mUV,9.));
// Grey schist, brown weathered faces, pale quartzite.
vec3 mStone=mix(mix(vec3(.17,.155,.135),vec3(.42,.345,.255),smoothstep(.12,.5,mS.r)),vec3(.66,.585,.47),smoothstep(.5,.95,mS.r));
mStone=mix(mStone,vec3(dot(mStone,vec3(.33)))*vec3(1.,1.,.98),smoothstep(.35,.75,sTone.b)*.55);
float mPointed=smoothstep(.40,.70,sTone.a);
vec3 mJoint=mix(vec3(.075,.062,.048),vec3(.36,.32,.26),mPointed);
diffuseColor.rgb=diffuse*mix(mJoint,mStone,smoothstep(.10,.62,mS.a))*mix(.62,1.,mS.a)*(.95+.32*sTone.g);
sSlope=(mS.gb-.5)*vec2(3.4,-3.4)*mix(1.,.55,mPointed*(1.-mS.a));`,
    normal: "normal=normalize(vNormal)*faceDirection;" + surfaceNormal,
  },
  mineral: {
    fragment: `${surfaceUV}
diffuseColor.rgb*=(.78+.42*sTone.g)*mix(vec3(1.),vec3(1.05,.99,.90),smoothstep(.4,.9,sTone.r));`,
  },
  roof: {
    fragment: `${surfaceUV}
diffuseColor.rgb*=(.90+.20*sTone.g)*mix(vec3(1.),vec3(.90,.87,.80),smoothstep(.55,.95,sTone.a)*.25);`,
  },
};
// Sunlight sent back by the meadows, roads and facing walls: without it the walls in shade only see
// the blue sky (on the photos of the house they stay a warm grey).
const surfaceBounce = `
#if NUM_DIR_LIGHTS > 0
vec3 bN=inverseTransformDirection(normal,viewMatrix);
reflectedLight.indirectDiffuse+=BRDF_Lambert(material.diffuseColor)*directionalLights[0].color*groundBounce(vWorld,bN)*(.62-.42*bN.y);
#endif`;
function surfaceDetail(kind) {
  if (!quality.groundLayers) return {};
  return {
    key: `surface detail ${kind}`,
    uniforms: { uGroundLayers: groundLayersUniform, ...bounceUniforms },
    declarations: surfaceDeclarations + bounceGLSL,
    fragment: surfaceKinds[kind].fragment,
    normalMaps: surfaceKinds[kind].normal ?? "",
    lightsEnd: surfaceBounce,
  };
}

// Leaf clumps of the hedges and bushes (foliage/leafCover.js): the vertex colour gives the hue, the
// card its light and dark leaves.
const leafMaterial = ({ albedo, normal }) =>
  physical(
    { map: albedo, normalMap: normal, roughness: 0.78, alphaTest: 0.42, vertexColors: true, side: T.DoubleSide },
    {
      key: "leaf cover",
      fragment: `vec2 lTexel=fwidth(vMapUv)*2048.;
float lLight=dot(sampledDiffuseColor.rgb,vec3(.33));
diffuseColor=vec4(diffuse*(.12+lLight*8.5),sampledDiffuseColor.a*(1.+max(0.,log2(max(lTexel.x,lTexel.y)))*.20));`,
      lightsEnd: `float lThrough=pow(saturate(dot(-geometryViewDir,directionalLights[0].direction)),2.);
reflectedLight.directDiffuse+=directionalLights[0].color*alpineSunShadow*diffuseColor.rgb*vec3(1.1,1.,.4)*lThrough*.18;`,
    }
  );

export async function materials({ anisotropy, groundDetail, roadDetailUniforms, renderer = null }) {
  const maps = Object.fromEntries(
    await Promise.all(ALBEDO_TYPES.map((n) => loadMaterialTextures(n, anisotropy, renderer)))
  );
  const mapped = (key, base = 0xffffff, nScale = 0.85, roughness = 1.0, metalness = 0, kind = "mineral") =>
    physical({
      color: base,
      map: maps[key].albedo,
      normalMap: maps[key].normal,
      normalScale: new T.Vector2(nScale, nScale),
      roughnessMap: maps[key].roughness,
      roughness,
      metalness,
      vertexColors: true,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
    }, surfaceDetail(kind));
  const solid = (base, roughness = 0.8, metalness = 0) =>
    physical({ color: base, roughness, metalness, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide });
  const detailUniform = { uGroundDetail: { value: groundDetail } };
  const detailSampler = "uniform sampler2D uGroundDetail;";
  const isFastTerrain = quality.terrainShaderMode === "fast";
  const asphaltGround = physical(
    { roughness: 0.98, side: T.FrontSide },
    {
      key: (isFastTerrain ? "asphalt surface fast" : "asphalt surface") + (quality.groundLayers ? " layers" : ""),
      uniforms: quality.groundLayers ? { ...roadDetailUniforms, uGroundLayers: groundLayersUniform } : roadDetailUniforms,
      declarations:
        (isFastTerrain ? "#define USE_WIDE_PATCHES_TEX\nuniform sampler2D uWidePatches;\n" : "") +
        glslNoise +
        (quality.groundLayers ? "#define GROUND_LAYERS\n" + groundTonesGLSL : "") +
        asphaltGLSL,
      fragment: `vec2 xz=vWorld.xz;
      #ifdef USE_WIDE_PATCHES_TEX
      float wide=texture2D(uWidePatches,xz*0.0005625).r;
      float patches=texture2D(uWidePatches,xz*0.00666667).g;
      #else
      float patches=fbm2(xz*.16),wide=fbm2(xz*.018);
      #endif
      float wear=n2(xz*1.15);
      vec4 grains=groundGrains(xz,wide,patches);
      diffuseColor.rgb=asphaltColor(patches,wear,grains,roadWearAt(xz,dFdx(xz),dFdy(xz)),0.,roadVerge(wear,grains.b),xz,dFdx(xz),dFdy(xz));`,
    }
  );
  const gravelGround = physical(
    { roughness: 0.98, vertexColors: true, side: T.FrontSide },
    {
      key: "gravel apron",
      uniforms: detailUniform,
      declarations: detailSampler,
      fragment: `float aggregate=texture2D(uGroundDetail,vWorld.xz*.42).b-.5;
      diffuseColor.rgb*=.37*(1.+aggregate*1.28);`,
    }
  );
  const hedgeConfig = quality.groundLayers
    ? {
        key: "clipped hedge foliage layers",
        uniforms: { uGroundLayers: groundLayersUniform },
        declarations: surfaceDeclarations,
        fragment: `${surfaceUV}
vec2 hUV=vWorld.xz*.45+vWorld.y*vec2(.31,.38)+sUV*.35;
vec4 hLeaf=texture(uGroundLayers,vec3(hUV*1.35,3.)),hTuft=texture(uGroundLayers,vec3(hUV*.37,0.));
diffuseColor.rgb*=mix(.28,1.42,hLeaf.a)*mix(.66,1.18,hTuft.b)*mix(vec3(.80,.94,.72),vec3(1.16,1.05,.86),hLeaf.r*.6+sTone.g*.4);
sSlope=(hLeaf.gb-.5)*1.7;`,
        normalMaps: surfaceNormal,
      }
    : {
    key: "clipped hedge foliage",
    declarations: glslNoise,
    fragment: `
    vec2 uv=vec2(vWorld.x+vWorld.z*.72,vWorld.y-vWorld.z*.27);
    float canopy=fbm2(uv*15.8);
    float foliage=n2(uv*38.);
    diffuseColor.rgb*=mix(vec3(.64,.73,.61),vec3(1.29,1.26,1.04),smoothstep(.26,.76,canopy*.64+foliage*.36));
  `,
  };
  const leaves = quality.bakedTrees && quality.groundLayers ? await foliageCard("broad", anisotropy, renderer) : null;
  return {
    ...(leaves && { leafCards: leafMaterial(leaves) }),
    plaster: mapped("plaster", 0xffffff, 0.4, 1.0, 0, "plaster"),
    stone: mapped("stone", 0xffffff, 1.0, 1.0, 0, quality.groundLayers ? "dressed" : "mineral"),
    ...(quality.groundLayers && {
      masonry: mapped("stone", 0xffffff, 1.0, 1.0, 0, "masonry"),
      pavers: mapped("stone", 0xffffff, 1.0, 1.0, 0, "pavers"),
    }),
    block: mapped("block", 0xffffff, 1.0, 1.0),
    timber: mapped("timber", 0xffffff, 1.0, 1.0, 0, "timber"),
    ...(quality.groundLayers && { boards: mapped("timber", 0xffffff, 1.0, 1.0, 0, "boards") }),
    freshTimber: mapped("freshTimber", 0xffffff, 1.0, 1.0, 0, "timber"),
    zinc: mapped("zinc", 0xffffff, 1.0, 1.0, 0.1, "roof"),
    slate: mapped("slate", 0xffffff, 1.0, 1.0, 0.06, "roof"),
    asphalt: mapped("asphalt", 0xffffff, 0.9, 1.0),
    dirt: mapped("dirt", 0xffffff, 1.0, 1.0),
    sandstone: mapped("sandstone", 0xffffff, 0.35, 1.0),
    asphaltGround,
    gravelGround,
    glass: alpineMaterial(
      T.MeshPhysicalMaterial,
      {
        color: 0xffffff,
        roughness: 0.06,
        metalness: 0.0,
        reflectivity: 0.9,
        ior: 1.52,
        vertexColors: true,
        side: T.DoubleSide,
        shadowSide: T.DoubleSide,
      },
      quality.groundLayers ? mirror("architectural glass") : { key: "architectural glass", colorFragment: glassFragment, lightsEnd: glassLightsEnd }
    ),
    balustradeGlass: alpineMaterial(
      T.MeshPhysicalMaterial,
      {
        color: 0xc4d7d0,
        roughness: 0.06,
        metalness: 0.0,
        reflectivity: 0.9,
        ior: 1.52,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        vertexColors: true,
        side: T.DoubleSide,
      },
      { key: "balustrade glass", lightsEnd: glassLightsEnd }
    ),
    paint: solid(0xffffff, 0.68),
    paintThin: physical({ color: 0xffffff, roughness: 0.68, metalness: 0, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }),
    iron: solid(0xffffff, 0.53, 0.68),
    chrome: solid(0xffffff, 0.34, 0.63),
    sedum: physical(
      { roughness: 0.98, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide },
      {
        key: "sedum roof",
        declarations: glslNoise,
        fragment: `vec2 p=vWorld.xz;
        float amount=smoothstep(.28,.70,fbm2(p*.72)+n2(p*14.)*.18);
        diffuseColor.rgb=mix(vec3(.26,.213,.16),vec3(.29,.31,.115),amount)*(1.+(n2(p*39.)-.5)*.38);`,
      }
    ),
    hedge: physical({ roughness: 0.96, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }, hedgeConfig),
    hedgeLeaves: physical({ roughness: 0.96, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide }, hedgeConfig),
    churchPatina: physical(
      { roughness: 0.57, metalness: 0.43, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide },
      {
        key: "patinated copper shingles",
        declarations: glslNoise,
        fragment: `
        vec2 radial=vWorld.xz-vec2(273.40,79.98);
        float angle=atan(radial.y,radial.x);
        float grain=fbm2(vWorld.xz*.98+vec2(vWorld.y*.66,0.));
        float panels=.5+.5*cos((angle-2.44)*4.);
        float oxide=1.-smoothstep(.66,.96,panels*.88+grain*.12);
        vec3 copper=mix(vec3(.155,.117,.129),vec3(.112,.218,.188),oxide);
        copper*=.88+grain*.26;
        vec2 shingle=vec2(angle*12.7,(vWorld.y+radial.x*.073)*7.2);
        vec2 tile=abs(fract(shingle)-.5);
        float lip=smoothstep(.399,.5,abs(tile.x+tile.y-.252));
        diffuseColor.rgb=copper*(.91+.26*n2(shingle*.84)-lip*.22);
      `,
      }
    ),
    rustedZinc: physical(
      {
        map: maps.zinc.albedo,
        normalMap: maps.zinc.normal,
        normalScale: new T.Vector2(0.75, 0.75),
        roughnessMap: maps.zinc.roughness,
        roughness: 1.14,
        metalness: 0.2,
        vertexColors: true,
        side: T.DoubleSide,
        shadowSide: T.DoubleSide,
      },
      {
        key: "oxidized corrugated sheet",
        declarations: glslNoise,
        fragment: `float wide=fbm2(vWorld.xz*.31);
      float run=n2(vMapUv*vec2(44.,3.2))*.55+n2(vMapUv*vec2(90.,9.))*.2;
      float oxidation=smoothstep(.42,.70,wide*.55+run*.6);
      vec3 grey=vec3(dot(diffuseColor.rgb,vec3(.3333)));
      vec3 base=mix(diffuseColor.rgb,grey*vec3(.99,1.,1.01),.30);
      diffuseColor.rgb=mix(base,diffuseColor.rgb*vec3(1.30,.86,.68),oxidation);`,
      }
    ),
    streakedZinc: physical(
      {
        map: maps.zinc.albedo,
        normalMap: maps.zinc.normal,
        normalScale: new T.Vector2(0.65, 0.65),
        roughnessMap: maps.zinc.roughness,
        roughness: 1.26,
        metalness: 0.16,
        vertexColors: true,
        side: T.DoubleSide,
        shadowSide: T.DoubleSide,
      },
      {
        key: "streaked galvanized roof",
        declarations: glslNoise,
        fragment: `vec2 sheet=vMapUv;
        float run=n2(sheet*vec2(53.,4.));
        float small=n2(sheet*vec2(78.,13.));
        float oxidation=smoothstep(.53,.71,run*.75+small*.25);
        diffuseColor.rgb*=mix(vec3(1.10,1.11,1.11),vec3(1.07,.62,.42),oxidation*.81);`,
      }
    ),
    water: physical(
      { color: 0x476f72, roughness: 0.27, metalness: 0.27, transparent: true, opacity: 0.72, side: T.DoubleSide },
      {
        key: "stationary water",
        declarations: glslNoise,
        fragment: "float facets=fbm2(vec2(vWorld.x*.36+vWorld.z*.91,vWorld.z*1.2)); diffuseColor.rgb*=mix(.71,1.33,facets);",
      }
    ),
  };
}

export function addHouseMaterials({ mats, batches, architecture, Batch, renderer = null }) {
  // Same procedural maps as materials() builds (canvasMap is seeded by type): reuse them.
  mats.homeTimber = physical({
    map: mats.timber.map,
    normalMap: mats.timber.normalMap,
    normalScale: new T.Vector2(0.65, 0.65),
    roughnessMap: mats.timber.roughnessMap,
    roughness: 1.0,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
    vertexColors: true,
    // Stained boards, redder and lighter than the weathered barns (drone photos).
    color: quality.groundLayers ? 0xd8a296 : 0xb9a08c,
  }, surfaceDetail("boards"));
  mats.homePlaster = physical({
    map: mats.plaster.map,
    normalMap: mats.plaster.normalMap,
    normalScale: new T.Vector2(0.22, 0.22),
    roughnessMap: mats.plaster.roughnessMap,
    roughness: 1.0,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
    vertexColors: true,
  }, surfaceDetail("cleanPlaster"));
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const px = ctx.createImageData(256, 256);
  const random = seedRandom(1415);
  for (let y = 0, k = 0; y < 256; y++) {
    for (let x = 0; x < 256; x++, k += 4) {
      const dx = x - 132;
      const dy = (y - 124) * 1.06;
      const r = Math.hypot(dx, dy);
      const warp = 1.7 * Math.sin(x * 0.021 + y * 0.033) + 1.1 * Math.cos(y * 0.07);
      const rings = Math.sin((r + warp) * 0.58) * 10 + Math.sin(r * 0.19) * 5;
      const bark = smooth(107, 130, r);
      const m = (random() - 0.5) * 22 + rings;
      px.data[k] = mix(209, 96, bark) + m;
      px.data[k + 1] = mix(165, 76, bark) + m;
      px.data[k + 2] = mix(106, 51, bark) + m;
      px.data[k + 3] = 255;
    }
  }
  ctx.putImageData(px, 0, 0);
  const grain = new T.CanvasTexture(canvas);
  grain.colorSpace = T.SRGBColorSpace;
  renderer?.initTexture(grain);
  mats.logEnd = physical({ map: grain, roughness: 0.95, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide });
  mats.homeGlass = alpineMaterial(
    T.MeshPhysicalMaterial,
    {
      color: 0xaac5d9,
      roughness: 0.06,
      metalness: 0.0,
      reflectivity: 0.9,
      ior: 1.52,
      side: T.DoubleSide,
      shadowSide: T.DoubleSide,
      vertexColors: true,
    },
    quality.groundLayers ? mirror("procedural house glazing") : { key: "procedural house glazing", colorFragment: glassFragment, lightsEnd: glassLightsEnd }
  );
  for (const m of ["homeTimber", "homePlaster", "homeGlass", "logEnd"]) {
    batches[m] = new Batch(mats[m], architecture);
  }
}
