import * as T from "three";
import { clamp, mix, smooth, seedRandom, noise } from "../core/utils.js";
import { sunDirection } from "../world/grids.js";
import glslNoise from "../shaders/noise.glsl?raw";
import hazeGLSL from "../shaders/haze.glsl?raw";
import asphaltGLSL from "../shaders/asphalt.glsl?raw";

export function physical(options, customization = {}) {
  const mat = new T.MeshStandardMaterial(options);
  const { vertex = "", transform = "", declarations = "", fragment = "", uniforms = {}, key = "" } = customization;
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uSun: { value: sunDirection } }, uniforms);
    shader.vertexShader = "varying vec3 vWorld;\n" + vertex + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      [
        "#include <begin_vertex>",
        transform,
        "vec4 world = vec4(transformed,1.);",
        "#ifdef USE_INSTANCING",
        "world=instanceMatrix*world;",
        "#endif",
        "vWorld=(modelMatrix*world).xyz;",
      ].join("\n")
    );
    shader.fragmentShader = hazeGLSL + "\n" + declarations + "\n" + shader.fragmentShader;
    if (fragment) {
      shader.fragmentShader = shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n" + fragment);
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight=atmosphere(outgoingLight);\n#include <opaque_fragment>"
    );
  };
  mat.customProgramCacheKey = () => key || "alpine-fog";
  return mat;
}

export function canvasMap(type, anisotropy = (w) => w) {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const random = seedRandom(792 + type.length * 149);
  const data = ctx.createImageData(size, size);
  const knots = Array.from({ length: 12 }, () => [random() * size, random() * size, 3 + random() * 10]);
  const base = {
    plaster: 206,
    stone: 194,
    block: 199,
    timber: 161,
    freshTimber: 218,
    zinc: 193,
    slate: 181,
    asphalt: 176,
    dirt: 187,
    sandstone: 149,
  }[type];
  for (let y = 0, k = 0; y < size; y++) {
    for (let x = 0; x < size; x++, k += 4) {
      let value = base + (random() - 0.5) * 19 + Math.sin(x * 0.17 + y * 0.053) * 3 + Math.sin(y * 0.087 - x * 0.115) * 3;
      if (type === "timber" || type === "freshTimber") {
        const board = Math.floor(x / 43);
        const split = x % 43;
        let twist = x + 1.8 * Math.sin(y * 0.021 + board);
        for (const [u, v, r] of knots) twist += Math.exp(-(((x - u) / r) ** 2 + ((y - v) / (r * 2.8)) ** 2)) * r * 0.85;
        value += 13 * Math.sin(twist * 1.18) + 11 * Math.sin(twist * 0.19) + 24 * (noise(board + 15) - 0.5);
        if (split < 2) value -= 52;
        if (split === 3) value += 19;
      } else if (type === "block") {
        const row = Math.floor(y / 32);
        const shifted = (x + (row % 2) * 51) % 512;
        const col = Math.floor(shifted / 102.4);
        value += 21 * (noise(row * 37 + col * 59) - 0.5);
        if (y % 32 < 2 || shifted % 102.4 < 2) value += 25;
        if (y % 32 === 2) value -= 20;
      } else if (type === "zinc") {
        const ridge = x % 30;
        value += 4 * Math.sin(y * 0.025) + 6 * Math.sin(x * 0.53);
        if (ridge < 2) value -= 56;
        if (ridge === 2) value += 43;
        if (y % 169 < 2) value -= 14;
      } else if (type === "slate") {
        const course = Math.floor(y / 21);
        const slot = (x + (course % 2) * 24) % 48;
        value += 27 * (noise(Math.floor((x + (course % 2) * 24) / 48) + course * 81) - 0.5);
        if (y % 21 < 2 || slot < 2) value -= 42;
        if (y % 21 === 2) value += 23;
      } else if (type === "sandstone") {
        value += (random() - 0.5) * 21;
      }
      data.data[k] = data.data[k + 1] = data.data[k + 2] = clamp(value, 0, 255);
      data.data[k + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  if (type === "plaster") {
    for (let i = 0; i < 2700; i++) {
      const x = random() * size;
      const y = random() * size;
      const r = 1 + random() * 5;
      ctx.fillStyle = random() > 0.47 ? "#4d4a3b0c" : "#f4efdc15";
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.46, random() * 3.1, 0, 6.283);
      ctx.fill();
    }
    ctx.strokeStyle = "#4c493b2b";
    ctx.lineWidth = 0.45;
    for (let k = 0; k < 5; k++) {
      let x = random() * size;
      let y = random() * size;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let j = 0; j < 10; j++) {
        x += (random() - 0.5) * 8;
        y += 3 + random() * 9;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  if (type === "stone") {
    // Alpine rubble ("pierre vue"): irregular grey gneiss and schist of mixed sizes in uneven courses,
    // bedded in abundant light lime mortar, as on the old walls of Feissons (Street View 2024).
    // The texture must tile, so every stone is drawn again shifted by the tile size where it crosses an edge.
    const stones = [];
    for (let y = -6; y < size; ) {
      const rowH = 15 + random() * 22;
      let x = -random() * 30;
      while (x < size) {
        const w = rowH * (1.0 + random() * 1.9) * (random() < 0.12 ? 1.6 : 1);
        const h = rowH * (0.72 + random() * 0.36);
        stones.push([x + random() * 3, y + random() * (rowH - h + 3), w - 3 - random() * 4, h - 2, random()]);
        x += w + 2.5 + random() * 6;
      }
      y += rowH + 2.5 + random() * 4;
    }
    for (const [x, y, w, h, r] of stones) {
      const grey = 128 + random() * 80;
      const warm = random();
      // Grey gneiss and schist: only a slight warm or cool cast per stone (the earlier blue factor of
      // 0.92 averaged out to a tan wall).
      const rgb = [
        grey * (1 + 0.05 * (warm - 0.5)),
        grey * (0.995 + 0.01 * random()),
        grey * (0.985 + 0.03 * random() - 0.05 * warm),
      ];
      const pts = [
        [0.06, 0.38 + 0.2 * random()],
        [0.14 + 0.1 * random(), 0.04 * random()],
        [0.55 + 0.2 * random(), 0.02 * random()],
        [0.96, 0.25 + 0.2 * random()],
        [0.9 + 0.08 * random(), 0.82 + 0.12 * random()],
        [0.5 + 0.2 * random(), 1],
        [0.08 * random(), 0.86 + 0.1 * random()],
      ];
      for (const dx of [0, -size, size]) {
        for (const dy of [0, -size, size]) {
          if (x + dx > size || x + w + dx < 0 || y + dy > size || y + h + dy < 0) continue;
          ctx.beginPath();
          pts.forEach(([u, v], i) => {
            const px = x + dx + u * w;
            const py = y + dy + v * h;
            i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          });
          ctx.closePath();
          ctx.fillStyle = "rgba(" + rgb.map(Math.round).join(",") + ",.93)";
          ctx.fill();
          ctx.strokeStyle = "#57524634";
          ctx.lineWidth = 1.1;
          ctx.stroke();
          ctx.save();
          ctx.clip();
          // lit top edge and a soft shadow under each stone give it relief under the bump map
          ctx.fillStyle = "#fffbe81c";
          ctx.fillRect(x + dx, y + dy, w, h * 0.22);
          ctx.fillStyle = "#2a26201f";
          ctx.fillRect(x + dx, y + dy + h * 0.78, w, h * 0.22);
          for (let i = 0; i < Math.round((w * h) / 40); i++) {
            ctx.fillStyle = r > 0.5 ? (i % 2 ? "#f3ecd82a" : "#2e292530") : i % 2 ? "#e9e4d424" : "#3a353036";
            ctx.fillRect(x + dx + ((i * 37.7 + r * 91) % w), y + dy + ((i * 13.3 + r * 47) % h), 1 + ((i * 7) % 4), 1 + ((i * 3) % 2));
          }
          ctx.restore();
        }
      }
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = anisotropy(8);
  return tex;
}

export function materials({ anisotropy, groundDetail, roadDetailUniforms }) {
  const maps = Object.fromEntries(
    ["plaster", "stone", "block", "timber", "freshTimber", "zinc", "slate", "asphalt", "dirt", "sandstone"].map((n) => [
      n,
      canvasMap(n, anisotropy),
    ])
  );
  const mapped = (key, base = 0xffffff, bump = 0.04, roughness = 0.9, metalness = 0) =>
    physical({ color: base, map: maps[key], bumpMap: maps[key], bumpScale: bump, roughness, metalness, vertexColors: true, side: T.DoubleSide });
  const solid = (base, roughness = 0.8, metalness = 0) =>
    physical({ color: base, roughness, metalness, vertexColors: true, side: T.DoubleSide });
  const detailUniform = { uGroundDetail: { value: groundDetail } };
  const detailSampler = "uniform sampler2D uGroundDetail;";
  const asphaltGround = physical(
    { roughness: 0.98, side: T.DoubleSide },
    {
      key: "asphalt surface",
      uniforms: roadDetailUniforms,
      declarations: glslNoise + asphaltGLSL,
      fragment: `vec2 xz=vWorld.xz;
      float patches=fbm2(xz*.16),wide=fbm2(xz*.018),wear=n2(xz*1.15);
      vec4 grains=groundGrains(xz,wide,patches);
      diffuseColor.rgb=asphaltColor(patches,wear,grains,roadWearAt(xz,dFdx(xz),dFdy(xz)),0.,roadVerge(wear,grains.b));`,
    }
  );
  const gravelGround = physical(
    { roughness: 0.98, vertexColors: true, side: T.DoubleSide },
    {
      key: "gravel apron",
      uniforms: detailUniform,
      declarations: detailSampler,
      fragment: `float aggregate=texture2D(uGroundDetail,vWorld.xz*.42).b-.5;
      diffuseColor.rgb*=.47*(1.+aggregate*1.28);`,
    }
  );
  return {
    plaster: mapped("plaster", 0xffffff, 0.035),
    stone: mapped("stone", 0xffffff, 0.13),
    block: mapped("block", 0xffffff, 0.07),
    timber: mapped("timber", 0xffffff, 0.045),
    freshTimber: mapped("freshTimber", 0xffffff, 0.037),
    zinc: mapped("zinc", 0xffffff, 0.034, 0.68, 0.1),
    slate: mapped("slate", 0xffffff, 0.047, 0.88, 0.06),
    asphalt: mapped("asphalt", 0xffffff, 0.035, 0.96),
    dirt: mapped("dirt", 0xffffff, 0.078, 0.99),
    sandstone: mapped("sandstone", 0xffffff, 0.0018, 0.95),
    asphaltGround,
    gravelGround,
    glass: solid(0xffffff, 0.2, 0.52),
    balustradeGlass: physical({
      color: 0xc4d7d0,
      roughness: 0.23,
      metalness: 0.16,
      transparent: true,
      opacity: 0.37,
      depthWrite: false,
      vertexColors: true,
      side: T.DoubleSide,
    }),
    paint: solid(0xffffff, 0.68),
    iron: solid(0xffffff, 0.53, 0.68),
    chrome: solid(0xffffff, 0.34, 0.63),
    sedum: physical(
      { roughness: 0.98, vertexColors: true, side: T.DoubleSide },
      {
        key: "sedum roof",
        declarations: glslNoise,
        fragment: `vec2 p=vWorld.xz;
        float amount=smoothstep(.28,.70,fbm2(p*.72)+n2(p*14.)*.18);
        diffuseColor.rgb=mix(vec3(.26,.213,.16),vec3(.29,.31,.115),amount)*(1.+(n2(p*39.)-.5)*.38);`,
      }
    ),
    hedge: physical(
      { roughness: 0.96, vertexColors: true, side: T.DoubleSide },
      {
        key: "clipped hedge foliage",
        declarations: glslNoise,
        fragment: `
        vec2 uv=vec2(vWorld.x+vWorld.z*.72,vWorld.y-vWorld.z*.27);
        float canopy=fbm2(uv*15.8);
        float foliage=n2(uv*38.);
        diffuseColor.rgb*=mix(vec3(.64,.73,.61),vec3(1.29,1.26,1.04),smoothstep(.26,.76,canopy*.64+foliage*.36));
      `,
      }
    ),
    churchPatina: physical(
      { roughness: 0.57, metalness: 0.43, vertexColors: true, side: T.DoubleSide },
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
      { map: maps.zinc, bumpMap: maps.zinc, bumpScale: 0.025, roughness: 0.76, metalness: 0.2, vertexColors: true, side: T.DoubleSide },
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
      { map: maps.zinc, bumpMap: maps.zinc, bumpScale: 0.022, roughness: 0.84, metalness: 0.16, vertexColors: true, side: T.DoubleSide },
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

export function addHouseMaterials({ mats, batches, architecture, Batch }) {
  // Same procedural maps as materials() builds (canvasMap is seeded by type): reuse them.
  const timber = mats.timber.map;
  const plaster = mats.plaster.map;
  mats.homeTimber = physical({
    map: timber,
    bumpMap: timber,
    bumpScale: 0.028,
    roughness: 0.86,
    side: T.DoubleSide,
    vertexColors: true,
    color: 0xb9a08c,
  });
  mats.homePlaster = physical({
    map: plaster,
    bumpMap: plaster,
    bumpScale: 0.012,
    roughness: 0.95,
    side: T.DoubleSide,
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
  mats.logEnd = physical({ map: grain, roughness: 0.95, vertexColors: true, side: T.DoubleSide });
  mats.homeGlass = physical(
    { color: 0xaac5d9, roughness: 0.17, metalness: 0.32, side: T.DoubleSide, vertexColors: true },
    {
      key: "procedural house glazing",
      declarations: glslNoise,
      fragment: `vec3 ray=normalize(cameraPosition-vWorld);
      float horizon=clamp(ray.y*.6+.24,0.,1.);
      float cloud=fbm2(vWorld.xy*.48+ray.xz*.6);
      vec3 sky=mix(vec3(.07,.13,.20),vec3(.26,.42,.65),horizon+cloud*.18);
      diffuseColor.rgb=mix(diffuseColor.rgb,sky,.46);`,
    }
  );
  for (const m of ["homeTimber", "homePlaster", "homeGlass", "logEnd"]) {
    batches[m] = new Batch(mats[m], architecture);
  }
}
