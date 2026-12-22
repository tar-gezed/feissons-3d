import * as T from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { quality } from "../core/quality.js";

// Baked sun visibility of the ground ("shadowmask").
//
// The sun never moves and nothing in the scene moves, so the shadow that buildings, trees and the
// relief cast on the ground is the same on every frame. Once the casters are loaded,
// world/lighting.js renders high-resolution shadow-map tiles over a few world rectangles (the
// "pages": the slopes around the village, the village, La Salette, La Croix, the cupules stone)
// and projects them onto the terrain seen from above, into one single-channel atlas. The terrain
// shader then reads its sun visibility with one bilinear fetch instead of filtering up to three
// shadow maps per pixel. Each page is filtered once with a wide kernel, so the baked penumbrae
// are softer and cleaner than what the per-frame filter could afford.

export const SUN_BAKE_MAX_PAGES = 5;

// Shared by every terrain material; filled in by bake().
export const sunBakeUniforms = {
  uSunBake: { value: null },
  uSunBakeCount: { value: 0 },
  // World x/z rectangle (minX, minZ, maxX, maxZ), finest page first.
  uSunBakeRect: {
    value: Array.from({ length: SUN_BAKE_MAX_PAGES }, () => new T.Vector4()),
  },
  // Atlas uv origin and size of the page.
  uSunBakeUv: {
    value: Array.from({ length: SUN_BAKE_MAX_PAGES }, () => new T.Vector4()),
  },
  // Cross-fade band (m), 1 if the page replaces the 8 m terrain shade, half a texel (page uv).
  uSunBakeParam: {
    value: Array.from({ length: SUN_BAKE_MAX_PAGES }, () => new T.Vector4()),
  },
  // Depth textures of the near and mid shadow clipmap levels (world/lighting.js), read by the
  // ground on desktops (core/threeCompat.js) through named samplers.
  alpineNearShadowMap: { value: null },
  alpineMidShadowMap: { value: null },
};

// alpineGroundSky: share of the light of the sky, from the second channel, where the profile has it.
// Returns (sun visibility, cover of the pages that replace the 8 m terrain shade, any cover).
export const sunBakeGLSL = `
#define ALPINE_SUN_BAKE
uniform sampler2D uSunBake;
uniform int uSunBakeCount;
uniform vec4 uSunBakeRect[ ${SUN_BAKE_MAX_PAGES} ], uSunBakeUv[ ${SUN_BAKE_MAX_PAGES} ], uSunBakeParam[ ${SUN_BAKE_MAX_PAGES} ];
float alpineGroundSky = 1.0;
vec3 alpineBakedSun( vec2 xz ) {
	// Finest page first; a fragment well inside a page stops after one fetch.
	vec2 vis = vec2( 0.0 );
	float rest = 1.0, fine = 0.0;
	for ( int i = 0; i < ${SUN_BAKE_MAX_PAGES}; i ++ ) {
		if ( i >= uSunBakeCount ) break;
		vec4 r = uSunBakeRect[ i ];
		vec4 p = uSunBakeParam[ i ];
		vec2 d = min( xz - r.xy, r.zw - xz );
		float w = smoothstep( 0.0, p.x, min( d.x, d.y ) );
		if ( w <= 0.0 ) continue;
		vec2 f = clamp( vec2( xz.x - r.x, r.w - xz.y ) / ( r.zw - r.xy ), p.zw, 1.0 - p.zw );
		vec4 a = uSunBakeUv[ i ];
		float k = w * rest;
		vis += textureLod( uSunBake, a.xy + f * a.zw, 0.0 ).rg * k;
		fine += k * p.y;
		rest -= k;
		if ( rest <= 0.0 ) break;
	}
	#ifdef ALPINE_GROUND_SKY
	alpineGroundSky = vis.y + rest;
	#endif
	return vec3( vis.x + rest, fine, 1.0 - rest );
}
`;

// Bake pages (world rectangles, metres). `scale`: texel size relative to the village page.
// `replacesShade`: the page replaces the 8 m baked terrain shade (as the village cascade did).
export function sunBakePages({ villageRegion, wideRegion, landmarks }) {
  const around = ([x, z], r) => ({
    minX: x - r,
    maxX: x + r,
    minZ: z - r,
    maxZ: z + r,
  });
  return [
    {
      id: "wide",
      rect: wideRegion,
      scale: 3.6,
      band: 60,
      replacesShade: false,
    },
    {
      id: "village",
      rect: villageRegion,
      scale: 1,
      band: 24,
      replacesShade: true,
    },
    {
      id: "chapel",
      rect: around(landmarks.chapel, 60),
      scale: 0.42,
      band: 8,
      replacesShade: true,
    },
    {
      id: "cross",
      rect: around(landmarks.cross, 55),
      scale: 0.42,
      band: 8,
      replacesShade: true,
    },
    // The stone sits under tall spruces: their shadows reach it from far up-sun.
    {
      id: "stone",
      rect: around(landmarks.cupules, 70),
      scale: 0.42,
      band: 8,
      replacesShade: true,
    },
  ];
}

// Packs the pages into a `width` x `height` atlas (skyline, bottom-left), growing the village
// texel size until everything fits. Returns { texel, pages: [{ ...page, px, py, pw, ph, texel }] }.
export function layoutSunBake(pages, width, height, startTexel = 0.16) {
  const gap = 2;
  for (let texel = startTexel; texel < 4; texel *= 1.02) {
    const sized = pages.map((page) => {
      const t = texel * page.scale;
      const pw = Math.ceil((page.rect.maxX - page.rect.minX) / t);
      const ph = Math.ceil((page.rect.maxZ - page.rect.minZ) / t);
      return { ...page, texel: t, pw, ph };
    });
    // Skyline: segments [x, width, y]; each page goes where its bottom is lowest.
    let skyline = [{ x: 0, w: width, y: 0 }];
    let fits = true;
    for (const page of [...sized].sort((a, b) => b.pw * b.ph - a.pw * a.ph)) {
      let best = null;
      for (let i = 0; i < skyline.length; i++) {
        const x = skyline[i].x;
        if (x + page.pw > width) break;
        let y = 0;
        for (const seg of skyline) {
          if (seg.x + seg.w > x && seg.x < x + page.pw) y = Math.max(y, seg.y);
        }
        if (y + page.ph <= height && (!best || y < best.y || (y === best.y && x < best.x))) best = { x, y };
      }
      if (!best) {
        fits = false;
        break;
      }
      page.px = best.x;
      page.py = best.y;
      const x0 = best.x;
      const x1 = Math.min(width, best.x + page.pw + gap);
      const next = [];
      for (const seg of skyline) {
        if (seg.x + seg.w <= x0 || seg.x >= x1) next.push(seg);
        else {
          if (seg.x < x0) next.push({ x: seg.x, w: x0 - seg.x, y: seg.y });
          if (seg.x + seg.w > x1) next.push({ x: x1, w: seg.x + seg.w - x1, y: seg.y });
        }
      }
      next.push({ x: x0, w: x1 - x0, y: best.y + page.ph + gap });
      skyline = next.sort((a, b) => a.x - b.x);
    }
    if (fits) return { texel, width, height, pages: sized };
  }
  throw new Error("sun bake pages do not fit the atlas");
}

const bakeVertex = /* glsl */ `
uniform mat4 uShadowMatrix;
uniform float uNormalBias;
varying vec4 vShadowCoord;
void main() {
	vec4 world = modelMatrix * vec4( position, 1.0 );
	vec3 n = normalize( mat3( modelMatrix ) * normal );
	vShadowCoord = uShadowMatrix * vec4( world.xyz + n * uNormalBias, 1.0 );
	gl_Position = projectionMatrix * viewMatrix * world;
}
`;

// PCF over a 4x4 grid of bilinear comparisons half a shadow texel apart: it averages the shadow
// texels that fall inside one atlas texel (shadow texels are about half the atlas texel), so the
// baked edge is antialiased without being blurred further. The shadow map is the cascade's depth
// texture, compared in hardware (linear filtering: one bilinear 2x2 comparison per fetch), so the
// colour attachment of the shadow targets is never read and can stay one byte per texel.
const bakeFragment = /* glsl */ `
uniform sampler2DShadow uShadowMap;
uniform vec2 uMapSize;
uniform float uBias;
varying vec4 vShadowCoord;
void main() {
	vec3 c = vShadowCoord.xyz / vShadowCoord.w;
	c.z += uBias;
	float v = 1.0;
	if ( all( greaterThanEqual( c, vec3( 0.0 ) ) ) && all( lessThanEqual( c, vec3( 1.0 ) ) ) ) {
		vec2 texel = 0.5 / uMapSize;
		float sum = 0.0;
		for ( int j = 0; j < 4; j ++ ) {
			for ( int i = 0; i < 4; i ++ ) {
				sum += texture( uShadowMap, vec3( c.xy + ( vec2( i, j ) - 1.5 ) * texel, c.z ) );
			}
		}
		v = sum / 16.0;
	}
	gl_FragColor = vec4( v, 1.0, 1.0, 1.0 );
}
`;

// GPU side of the bake: the atlas render target and the top-down projection of the terrain.
export function createSunBaker({ renderer, size = quality.sunBakeSize || [4096, 4096] }) {
  const max = renderer.capabilities.maxTextureSize || 4096;
  const atlasWidth = Math.min(size[0], max);
  const atlasHeight = Math.min(size[1], max);
  let target = null, skyQuad = null;
  const material = new T.ShaderMaterial({
    uniforms: {
      uShadowMap: { value: null },
      uShadowMatrix: { value: new T.Matrix4() },
      uMapSize: { value: new T.Vector2() },
      uNormalBias: { value: 0 },
      uBias: { value: 0 },
    },
    vertexShader: bakeVertex,
    fragmentShader: bakeFragment,
  });
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 8000);
  camera.up.set(0, 0, -1);
  const scene = new T.Scene();
  scene.matrixWorldAutoUpdate = false;

  function ensureTarget() {
    if (target) return target;
    target = new T.WebGLRenderTarget(atlasWidth, atlasHeight, {
      // Sun, and the sky where it is traced.
      format: quality.groundLayers ? T.RGFormat : T.RedFormat,
      type: T.UnsignedByteType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      generateMipmaps: false,
      depthBuffer: true,
    });
    target.texture.name = "sun bake";
    return target;
  }

  const saved = {
    color: new T.Color(),
    alpha: 1,
    autoClear: true,
    target: null,
  };
  // Starts a bake: proxies of the receiving terrain meshes (sharing their uploaded geometry) and
  // an atlas cleared to "lit".
  function begin(receivers) {
    scene.clear();
    for (const mesh of receivers) {
      const proxy = new T.Mesh(mesh.geometry, material);
      proxy.matrixAutoUpdate = false;
      proxy.matrixWorldAutoUpdate = false;
      proxy.matrixWorld.copy(mesh.matrixWorld);
      proxy.frustumCulled = false;
      scene.add(proxy);
    }
    saved.target = renderer.getRenderTarget();
    renderer.getClearColor(saved.color);
    saved.alpha = renderer.getClearAlpha();
    saved.autoClear = renderer.autoClear;
    renderer.autoClear = false;
    const rt = ensureTarget();
    rt.scissorTest = false;
    rt.viewport.set(0, 0, atlasWidth, atlasHeight);
    renderer.setRenderTarget(rt);
    renderer.setClearColor(0xffffff, 1);
    renderer.clear(true, true, false);
  }

  // Projects the shadow `shadow` (a rendered LightShadow, `map`: its packed-depth texture) onto the
  // terrain inside the world rectangle `rect`, into the atlas pixels (x, y, w, h).
  function renderTile(shadow, map, rect, x, y, w, h, top) {
    const rt = ensureTarget();
    rt.viewport.set(x, y, w, h);
    rt.scissor.set(x, y, w, h);
    rt.scissorTest = true;
    renderer.setRenderTarget(rt);
    renderer.clear(false, true, false);
    const cx = (rect.minX + rect.maxX) / 2;
    const cz = (rect.minZ + rect.maxZ) / 2;
    camera.position.set(cx, top + 100, cz);
    camera.lookAt(cx, top - 1000, cz);
    Object.assign(camera, {
      left: (rect.minX - rect.maxX) / 2,
      right: (rect.maxX - rect.minX) / 2,
      top: (rect.maxZ - rect.minZ) / 2,
      bottom: (rect.minZ - rect.maxZ) / 2,
      near: 1,
      far: 8000,
    });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
    const u = material.uniforms;
    u.uShadowMap.value = map;
    u.uShadowMatrix.value.copy(shadow.matrix);
    u.uMapSize.value.copy(shadow.mapSize);
    u.uNormalBias.value = shadow.normalBias;
    u.uBias.value = shadow.bias;
    renderer.render(scene, camera);
  }

  // Puts the map of the sky, seen from above with its first row at the smallest z, beside the sun of a page.
  function renderSky(texture, { px, py, pw, ph }) {
    const rt = ensureTarget();
    rt.viewport.set(px, py, pw, ph);
    rt.scissorTest = false;
    renderer.setRenderTarget(rt);
    skyQuad ??= new FullScreenQuad(
      new T.ShaderMaterial({
        uniforms: { uSky: { value: null } },
        vertexShader: "varying vec2 vUv;\nvoid main(){vUv=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}",
        fragmentShader: "varying vec2 vUv;\nuniform sampler2D uSky;\nvoid main(){gl_FragColor=vec4(1.,texture2D(uSky,vUv).r,1.,1.);}",
        blending: T.CustomBlending,
        blendSrc: T.ZeroFactor,
        blendDst: T.SrcColorFactor,
        depthTest: false,
        depthWrite: false,
      })
    );
    skyQuad.material.uniforms.uSky.value = texture;
    skyQuad.render(renderer);
  }

  // Ends a bake and publishes the pages to the terrain uniforms.
  function end(layout) {
    const rt = ensureTarget();
    rt.scissorTest = false;
    rt.viewport.set(0, 0, atlasWidth, atlasHeight);
    renderer.setRenderTarget(saved.target);
    renderer.setClearColor(saved.color, saved.alpha);
    renderer.autoClear = saved.autoClear;
    scene.clear();
    material.uniforms.uShadowMap.value = null;
    const u = sunBakeUniforms;
    // Finest page first: the shader stops at the first page that fully covers the fragment.
    const pages = [...layout.pages].sort((a, b) => a.texel - b.texel);
    u.uSunBakeCount.value = pages.length;
    pages.forEach((page, i) => {
      const r = page.rect;
      u.uSunBakeRect.value[i].set(r.minX, r.minZ, r.maxX, r.maxZ);
      u.uSunBakeUv.value[i].set(
        page.px / atlasWidth,
        page.py / atlasHeight,
        page.pw / atlasWidth,
        page.ph / atlasHeight
      );
      u.uSunBakeParam.value[i].set(page.band, page.replacesShade ? 1 : 0, 0.5 / page.pw, 0.5 / page.ph);
    });
    u.uSunBake.value = rt.texture;
  }

  function invalidate() {
    sunBakeUniforms.uSunBakeCount.value = 0;
  }

  return { atlasWidth, atlasHeight, begin, renderTile, renderSky, end, invalidate };
}
