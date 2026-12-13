import * as T from "three";
import { mix, smooth, seedRandom } from "../core/utils.js";
import { quality } from "../core/quality.js";
import { patchShaderSource } from "../core/threeCompat.js";
import { assetUrl, sunDirection } from "../world/grids.js";
import glslNoise from "../shaders/noise.glsl?raw";
import skyHorizonGLSL from "../shaders/skyHorizon.glsl?raw";
import hazeGLSL from "../shaders/haze.glsl?raw";
import asphaltGLSL from "../shaders/asphalt.glsl?raw";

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
    if (lightsEnd) {
      shader.fragmentShader = patchShaderSource(
        shader.fragmentShader,
        "#include <lights_fragment_end>",
        "#include <lights_fragment_end>\n" + lightsEnd,
        "alpineMaterial:lights_fragment_end"
      );
    }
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

const glassLightsEnd = [
  "float gFresnel = pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 5.0);",
  "vec3 gReflectW = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);",
  "float gSunGlint = pow(saturate(dot(gReflectW, uSun)), 24.0);",
  "reflectedLight.indirectSpecular *= 2.2;",
  "reflectedLight.indirectSpecular += vec3(1.10, 0.50, 0.22) * (gSunGlint * mix(0.18, 0.85, gFresnel));",
].join("\n");

export async function materials({ anisotropy, groundDetail, roadDetailUniforms, renderer = null }) {
  const maps = Object.fromEntries(
    await Promise.all(ALBEDO_TYPES.map((n) => loadMaterialTextures(n, anisotropy, renderer)))
  );
  const mapped = (key, base = 0xffffff, nScale = 0.85, roughness = 1.0, metalness = 0) =>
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
    });
  const solid = (base, roughness = 0.8, metalness = 0) =>
    physical({ color: base, roughness, metalness, vertexColors: true, side: T.DoubleSide, shadowSide: T.DoubleSide });
  const detailUniform = { uGroundDetail: { value: groundDetail } };
  const detailSampler = "uniform sampler2D uGroundDetail;";
  const isFastTerrain = quality.terrainShaderMode === "fast";
  const asphaltGround = physical(
    { roughness: 0.98, side: T.FrontSide },
    {
      key: isFastTerrain ? "asphalt surface fast" : "asphalt surface",
      uniforms: roadDetailUniforms,
      declarations:
        (isFastTerrain ? "#define USE_WIDE_PATCHES_TEX\nuniform sampler2D uWidePatches;\n" : "") +
        glslNoise +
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
      diffuseColor.rgb=asphaltColor(patches,wear,grains,roadWearAt(xz,dFdx(xz),dFdy(xz)),0.,roadVerge(wear,grains.b));`,
    }
  );
  const gravelGround = physical(
    { roughness: 0.98, vertexColors: true, side: T.FrontSide },
    {
      key: "gravel apron",
      uniforms: detailUniform,
      declarations: detailSampler,
      fragment: `float aggregate=texture2D(uGroundDetail,vWorld.xz*.42).b-.5;
      diffuseColor.rgb*=.47*(1.+aggregate*1.28);`,
    }
  );
  const hedgeConfig = {
    key: "clipped hedge foliage",
    declarations: glslNoise,
    fragment: `
    vec2 uv=vec2(vWorld.x+vWorld.z*.72,vWorld.y-vWorld.z*.27);
    float canopy=fbm2(uv*15.8);
    float foliage=n2(uv*38.);
    diffuseColor.rgb*=mix(vec3(.64,.73,.61),vec3(1.29,1.26,1.04),smoothstep(.26,.76,canopy*.64+foliage*.36));
  `,
  };
  return {
    plaster: mapped("plaster", 0xffffff, 0.85, 1.0),
    stone: mapped("stone", 0xffffff, 1.0, 1.0),
    block: mapped("block", 0xffffff, 1.0, 1.0),
    timber: mapped("timber", 0xffffff, 1.0, 1.0),
    freshTimber: mapped("freshTimber", 0xffffff, 1.0, 1.0),
    zinc: mapped("zinc", 0xffffff, 1.0, 1.0, 0.1),
    slate: mapped("slate", 0xffffff, 1.0, 1.0, 0.06),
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
      { key: "architectural glass", colorFragment: glassFragment, lightsEnd: glassLightsEnd }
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
    color: 0xb9a08c,
  });
  mats.homePlaster = physical({
    map: mats.plaster.map,
    normalMap: mats.plaster.normalMap,
    normalScale: new T.Vector2(0.45, 0.45),
    roughnessMap: mats.plaster.roughnessMap,
    roughness: 1.0,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
    vertexColors: true,
  });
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
    { key: "procedural house glazing", colorFragment: glassFragment, lightsEnd: glassLightsEnd }
  );
  for (const m of ["homeTimber", "homePlaster", "homeGlass", "logEnd"]) {
    batches[m] = new Batch(mats[m], architecture);
  }
}
