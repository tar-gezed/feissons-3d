// Compatibility shim isolating Three.js r179 internal APIs and shader chunk patches
// so future upgrades (r181-r185+) fail loudly with clear diagnostics rather than silently.

let warnedProperties = false;
let warnedSmaaHelpers = false;
let warnedCameraReversedDepth = false;

export function isReversedDepth(renderer) {
  return Boolean(
    renderer?.capabilities?.reversedDepthBuffer ??
      renderer?.state?.buffers?.depth?.getReversed?.()
  );
}

export function enableCameraReversedDepth(camera, enabled = true) {
  if (!camera) return;
  const target = Boolean(enabled);
  if ("_reversedDepth" in camera) {
    camera._reversedDepth = target;
  } else if (Boolean(camera.reversedDepth) !== target && !warnedCameraReversedDepth) {
    warnedCameraReversedDepth = true;
    console.warn("[threeCompat] camera._reversedDepth is unavailable in this Three.js build.");
  }
  camera.updateProjectionMatrix?.();
}

export function installReversedDepthOpaqueSort(renderer) {
  // three.js r179 orders opaque objects that share group, renderOrder and material by projected
  // depth, ascending. With a reversed depth buffer that runs from far to near (fixed upstream in
  // r185): draw them near to far, so the depth test rejects more of the hidden fragments.
  if (isReversedDepth(renderer)) {
    renderer.setOpaqueSort((a, b) =>
      a.groupOrder !== b.groupOrder
        ? a.groupOrder - b.groupOrder
        : a.renderOrder !== b.renderOrder
          ? a.renderOrder - b.renderOrder
          : a.material.id !== b.material.id
            ? a.material.id - b.material.id
            : a.z !== b.z
              ? b.z - a.z
              : a.id - b.id
    );
  }
}

export function getSmaaLookupUrls(SMAAPass) {
  const getArea = SMAAPass?.prototype?._getAreaTexture;
  const getSearch = SMAAPass?.prototype?._getSearchTexture;
  if (typeof getArea !== "function" || typeof getSearch !== "function") {
    if (!warnedSmaaHelpers) {
      warnedSmaaHelpers = true;
      console.warn("[threeCompat] SMAAPass lookup texture helpers unavailable; disabling SMAA.");
    }
    return null;
  }
  return {
    areaUrl: getArea.call(SMAAPass.prototype),
    searchUrl: getSearch.call(SMAAPass.prototype),
  };
}

export function disableMultisampledRTT(renderer, renderTarget) {
  if (!renderTarget) return;
  if (typeof renderer?.properties?.get !== "function") {
    if (!warnedProperties) {
      warnedProperties = true;
      console.warn("[threeCompat] renderer.properties.get unavailable; cannot toggle __useRenderToTexture.");
    }
    return;
  }
  renderer.properties.get(renderTarget).__useRenderToTexture = false;
}

export function patchShaderSource(source, search, replacement, label = "shader") {
  if (typeof source !== "string" || !source.includes(search)) {
    console.warn(`[threeCompat] Shader patch anchor missing for ${label}: ${search}`);
    return source;
  }
  return source.replace(search, replacement);
}

// Sun shadow cascades (see world/lighting.js). Directional light 0 is the sun with the fixed village
// shadow map; the others have zero intensity and only carry shadow maps: 1 `near` and 3 `mid`, two
// camera-centred clipmap levels of fixed size and resolution, and 2 `wide`, the fixed map of the
// slopes around the village. Finest first: near, mid, village, wide. Each fragment takes the finest
// cascade that covers it, cross-faded near the cascade borders. A cascade only covers fragments
// inside its light-space rectangle AND its depth range: three.js only rejects z > 1, and with a
// reversed depth buffer the ground beyond the far plane (down-sun, below the village) compared as
// shadowed. `alpineShadowCover` tells custom materials (terrain) how much of the fragment is
// covered by a cascade finer than the baked ground visibility.
//
// The ground (ALPINE_SUN_BAKE: terrain, 3D grass) reads its near and mid maps through two named
// samplers (alpineNearShadowMap, alpineMidShadowMap, see world/lighting.js) instead of the
// directionalShadowMap array: the terrain shader is at the 16 texture-unit limit, and three.js
// binds one unit per cascade of the array whether the shader reads it or not.
//
// No shadow varyings: three.js projects every vertex into every cascade and interpolates one vec4
// per cascade, which on a tiled phone GPU (Adreno 642L, a few million vertices per frame) cost
// about 3 ms a frame for the three cascades. The fragment rebuilds its world position from the
// view-space position every lit material already interpolates, offsets it along the vertex
// normal (three.js's normal bias) and projects it into the cascades it actually reads.
const RECEIVER_SETUP = `vec3 alpineWorld = ( vec4( geometryPosition - viewMatrix[ 3 ].xyz, 0.0 ) * viewMatrix ).xyz;
		#ifdef FLAT_SHADED
		vec3 alpineNormal = nonPerturbedNormal;
		#else
		vec3 alpineNormal = normalize( vNormal );
		#endif
		// Walls the sun grazes stand further off: their depth changes by several texels' worth from one texel to the next,
		// and the distant cascades striped them with their own shadow.
		alpineNormal = ( vec4( alpineNormal * mix( 2.5, 1.0, smoothstep( 0.1, 0.7, dot( alpineNormal, directionalLights[ 0 ].direction ) ) ), 0.0 ) * viewMatrix ).xyz;
		#ifdef ALPINE_SHADOW_SCATTER
		// Foliage: the shadow of one card on the next has no sharp edge in a real crown.
		alpineWorld += ALPINE_SHADOW_SCATTER;
		#endif`;
function cascadeCover(i, band) {
  return `vec3 alpineC${i} = ( directionalShadowMatrix[ ${i} ] * vec4( alpineWorld + alpineNormal * directionalLightShadows[ ${i} ].shadowNormalBias, 1.0 ) ).xyz;
		vec2 alpineE${i} = min( alpineC${i}.xy, 1.0 - alpineC${i}.xy );
		alpineCover${i} = smoothstep( 0.0, ${band}, min( alpineE${i}.x, alpineE${i}.y ) ) * step( 0.0, alpineC${i}.z ) * step( alpineC${i}.z, 1.0 );`;
}
// The cascades' shadow maps are sampled through their depth textures with hardware comparison
// (world/lighting.js attaches them; the declaration is patched to sampler2DShadow below): one
// fetch is a bilinear 2x2 PCF. `soft`: four such fetches around the point (a 3x3 tent, about the
// three.js PCF soft penumbra); otherwise a single one (one texel of penumbra), used where texels
// are large or on phones.
function cascadeShadow(i, soft, map = `directionalShadowMap[ ${i} ]`) {
  return `directionalLightShadow = directionalLightShadows[ ${i} ];
			float alpineS${i} = ${soft ? "alpineShadowSoft" : "alpineShadowHw"}( ${map}, directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, alpineC${i} );`;
}
// The cascades from the finest to the coarsest: fine (4, pc-high), near (1), mid (3), village (0),
// wide (2), each with its cross-fade band (light-space uv) and filter. A fragment covered by a
// cascade only reads the coarser ones within that cascade's border band. Cascades 3 and 4 exist
// only in some profiles: their code is compiled only when the shader has that many cascades.
const CASCADE_ORDER = [
  { i: 4, band: "0.08" },
  { i: 1, band: "0.06" },
  { i: 3, band: "0.05" },
  { i: 0, band: "0.03" },
  { i: 2, band: "0.03", coarsest: true },
];
function cascadeChain(fast, levels = CASCADE_ORDER) {
  const [level, ...rest] = levels;
  const { i, band } = level;
  if (level.coarsest) {
    return `${cascadeCover(i, band)}
		if ( alpineLit && alpineCover${i} > 0.0 ) {
			${cascadeShadow(i, false)}
			alpineSunShadow = mix( 1.0, alpineS${i}, alpineCover${i} );
		}`;
  }
  const guarded = i > 2;
  return `${guarded ? `#if NUM_DIR_LIGHT_SHADOWS > ${i}\n` : ""}${cascadeCover(i, band)}
		if ( alpineCover${i} < 1.0 ) {
		${guarded ? "#endif\n" : ""}${cascadeChain(fast, rest)}
		${guarded ? `#if NUM_DIR_LIGHT_SHADOWS > ${i}\n` : ""}}
		if ( alpineLit && alpineCover${i} > 0.0 ) {
			${cascadeShadow(i, !fast)}
			alpineSunShadow = mix( alpineSunShadow, alpineS${i}, alpineCover${i} );
		}
		${guarded ? "#endif\n" : ""}`;
}
// Two branch-free functions: a soft/hard switch inside one function made ANGLE (D3D11) return
// "lit" for the four-fetch path.
const HW_SHADOW_SOURCE = `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	float alpineShadowHw( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, vec3 c ) {
		c.z += shadowBias;
		return mix( 1.0, texture( shadowMap, c ), shadowIntensity );
	}
	float alpineShadowHwSoft( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, vec3 c ) {
		c.z += shadowBias;
		vec2 o = 0.6 / shadowMapSize;
		float s = texture( shadowMap, vec3( c.xy - o, c.z ) );
		s += texture( shadowMap, vec3( c.xy + vec2( o.x, - o.y ), c.z ) );
		s += texture( shadowMap, vec3( c.xy + vec2( - o.x, o.y ), c.z ) );
		s += texture( shadowMap, vec3( c.xy + o, c.z ) );
		return mix( 1.0, 0.25 * s, shadowIntensity );
	}
	// Materials that define ALPINE_SHADOW_HARD (foliage: noisy, heavy overdraw) take one fetch
	// where the others take the soft filter.
	#ifdef ALPINE_SHADOW_HARD
	#define alpineShadowSoft alpineShadowHw
	#else
	#define alpineShadowSoft alpineShadowHwSoft
	#endif
#endif
`;
const sunCascadeSource = (fast) => `
float alpineShadowCover = 0.0;
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )

	DirectionalLight directionalLight;
	float alpineSunShadow = 1.0;
	#if defined( ALPINE_SUN_BAKE )
	// Ground: baked ground sun visibility (world/sunBake.js), one fetch. Desktops add the near and
	// mid clipmap levels around the camera for the finest contact shadows (railings, eaves).
	if ( receiveShadow ) {
		vec3 alpineBake = alpineBakedSun( vWorld.xz );
		alpineSunShadow = alpineBake.x;
		alpineShadowCover = alpineBake.y;
		#if defined( ALPINE_SUN_BAKE_DETAIL ) && defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
		DirectionalLightShadow directionalLightShadow;
		${RECEIVER_SETUP}
		bool alpineLit = dot( geometryNormal, directionalLights[ 0 ].direction ) > 0.0;
		float alpineCover1 = 0.0, alpineCover3 = 0.0;
		${cascadeCover(1, "0.06")}
		#if NUM_DIR_LIGHT_SHADOWS > 3
		if ( alpineCover1 < 1.0 ) {
			${cascadeCover(3, "0.05")}
			if ( alpineLit && alpineCover3 > 0.0 ) {
				${cascadeShadow(3, false, "alpineMidShadowMap")}
				alpineSunShadow = mix( alpineSunShadow, alpineS3, alpineCover3 );
			}
		}
		#endif
		if ( alpineLit && alpineCover1 > 0.0 ) {
			${cascadeShadow(1, true, "alpineNearShadowMap")}
			alpineSunShadow = mix( alpineSunShadow, alpineS1, alpineCover1 );
		}
		alpineShadowCover = max( alpineShadowCover, max( alpineCover1, alpineCover3 ) );
		#endif
	}
	#elif defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	if ( receiveShadow ) {
		// Fragments facing away from the sun get no direct light: skip the shadow lookups.
		bool alpineLit = dot( geometryNormal, directionalLights[ 0 ].direction ) > 0.0;
		${RECEIVER_SETUP}
		float alpineCover0 = 0.0, alpineCover1 = 0.0, alpineCover2 = 0.0, alpineCover3 = 0.0, alpineCover4 = 0.0;
		#if NUM_DIR_LIGHT_SHADOWS > 2
		// Finest cascade first: a fragment well inside a fine square skips the coarser ones.
		${cascadeChain(fast)}
		#else
		${cascadeCover(0, "0.03")}
		if ( alpineLit && alpineCover0 > 0.0 ) {
			${cascadeShadow(0, !fast)}
			alpineSunShadow = mix( alpineSunShadow, alpineS0, alpineCover0 );
		}
		#endif
		alpineShadowCover = max( max( alpineCover0, alpineCover1 ), max( alpineCover3, alpineCover4 ) );
	}
	#endif

	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {

		#if UNROLLED_LOOP_INDEX == 0
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		directLight.color *= alpineSunShadow;
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
		#endif

	}
	#pragma unroll_loop_end

#endif
`;

// `fast` (phones): the near, mid and village cascades take a single hardware comparison (2x2 PCF)
// instead of four; the terrain, most of the screen, reads the baked ground visibility instead.
export function installSunShadowCascades(ShaderChunk, { fast = false } = {}) {
  const chunk = ShaderChunk.lights_fragment_begin;
  const start = chunk.indexOf("#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )");
  const end = chunk.indexOf("#if ( NUM_RECT_AREA_LIGHTS > 0 )", start);
  if (start < 0 || end < 0) {
    console.warn("[threeCompat] lights_fragment_begin directional block not found; sun cascades disabled.");
    return false;
  }
  if (chunk.includes("alpineSunShadow")) return true;
  const declaration = "uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];";
  if (!ShaderChunk.shadowmap_pars_fragment.includes(declaration)) {
    console.warn("[threeCompat] directionalShadowMap declaration not found; sun cascades disabled.");
    return false;
  }
  // Directional shadow coordinates are computed in the fragment (see RECEIVER_SETUP): no vertex
  // projection, no varyings.
  const loop =
    "shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );\n\t\t\tvDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;";
  const vertexDeclarations =
    "uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];\n\t\tvarying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];";
  const varying = "varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];";
  if (
    !ShaderChunk.shadowmap_vertex.includes(loop) ||
    !ShaderChunk.shadowmap_pars_vertex.includes(vertexDeclarations) ||
    !ShaderChunk.shadowmap_pars_fragment.includes(varying)
  ) {
    console.warn("[threeCompat] three.js shadow chunks changed; sun cascades disabled.");
    return false;
  }
  ShaderChunk.lights_fragment_begin = chunk.slice(0, start) + sunCascadeSource(fast) + "\n" + chunk.slice(end);
  ShaderChunk.shadowmap_vertex = ShaderChunk.shadowmap_vertex.replace(loop, "");
  ShaderChunk.shadowmap_pars_vertex = ShaderChunk.shadowmap_pars_vertex.replace(vertexDeclarations, "");
  ShaderChunk.shadowmap_pars_fragment =
    ShaderChunk.shadowmap_pars_fragment
      .replace(
        declaration,
        "#ifdef ALPINE_SUN_BAKE\nuniform sampler2DShadow alpineNearShadowMap;\n#if NUM_DIR_LIGHT_SHADOWS > 3\nuniform sampler2DShadow alpineMidShadowMap;\n#endif\n#else\nuniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];\n#endif"
      )
      .replace(varying, "uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];") + HW_SHADOW_SOURCE;
  return true;
}
