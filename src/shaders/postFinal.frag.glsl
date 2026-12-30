varying vec2 vUv;
uniform sampler2D inputTex, glowTex, aoTex;
uniform vec2 resolution, uvScale, uvMax;
uniform float exposure, uAoMix, uApplyGrain, uSharpen;

vec4 scene(vec2 uv) {
  return texture2D(inputTex, min(uv, uvMax));
}

const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
  vec3( 1.6605, -0.1246, -0.0182 ),
  vec3(-0.5876,  1.1329, -0.1006 ),
  vec3(-0.0728, -0.0083,  1.1187 )
);

const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
  vec3( 0.6274, 0.0691, 0.0164 ),
  vec3( 0.3293, 0.9195, 0.0880 ),
  vec3( 0.0433, 0.0113, 0.8956 )
);

vec3 agxDefaultContrastApprox(vec3 x) {
  vec3 x2 = x * x;
  vec3 x4 = x2 * x2;
  return + 15.5 * x4 * x2
    - 40.14 * x4 * x
    + 31.96 * x4
    - 6.868 * x2 * x
    + 0.4298 * x2
    + 0.1191 * x
    - 0.00232;
}

vec3 agxLook(vec3 color) {
  // Fitted on the tones of the drone photos of the village: percentiles 1, 25, 50 and 95 of the luminance.
  const vec3 slope = vec3(1.31);
  const vec3 offset = vec3(-0.004);
  const vec3 power = vec3(1.72);
  const float sat = 1.10;
  const vec3 lumaW = vec3(0.2126, 0.7152, 0.0722);
  color = pow(max(color * slope + offset, vec3(0.0)), power);
  // Toe: grass and dark boards in the shade keep the depth they have on the photos instead of sinking to black.
  const float toe = 0.066;
  color += toe * color / (color + toe) * exp(-color / (6.0 * toe));
  // Dull tones of the shade (roads, plaster, boards): the photos of the drone and of the Villard hold them lighter,
  // while their blacks and their sunlit surfaces are ours. A narrow bump, so neither of the two moves.
  vec3 dull = color / 0.25;
  dull *= exp(1.0 - dull);
  dull *= dull;
  color *= 1.0 + 0.2 * dull * dull;
  // The sky fill leans to the green once the greens of the scene are mixed in it; the photos do not (35 pairs, median).
  color.g *= mix(0.95, 1.0, smoothstep(0.0, 0.22, dot(color, lumaW)));
  float luma = dot(color, lumaW);
  // Colours fade in the deepest shade, as they do in the photos, instead of turning pure.
  // Fitted, like the greens below, on 54 street panoramas and the same views rendered.
  float keep = sat * mix(0.44, 0.94, smoothstep(0.0, 0.34, luma));
  // Grass and leaves: a camera renders them far greyer than their albedo suggests.
  float high = max(max(color.r, color.g), 1e-4);
  float green = smoothstep(0.90, 1.04, color.g / max(color.r, 1e-4)) * smoothstep(0.02, 0.20, (min(color.r, color.g) - color.b) / high);
  keep *= 1.0 - 0.22 * green;
  // Bright plaster, snow and clouds lose the last of the warm cast.
  keep *= 1.0 - 0.38 * smoothstep(0.45, 0.80, luma);
  color = max(luma + keep * (color - luma), vec3(0.0));
  // Shoulder: snow, clouds and white plaster roll off instead of clipping.
  vec3 over = max(color - 0.76, 0.0);
  return min(color, 0.76) + 0.24 * (1.0 - exp(-over / 0.24));
}

vec3 AgXToneMapping(vec3 color) {
  const mat3 AgXInsetMatrix = mat3(
    vec3( 0.856627153315983,  0.137318972929847,  0.11189821299995 ),
    vec3( 0.0951212405381588, 0.761241990602591,  0.0767994186031903 ),
    vec3( 0.0482516061458583, 0.101439036467562,  0.811302368396859 )
  );
  const mat3 AgXOutsetMatrix = mat3(
    vec3(  1.1271005818144368,  -0.1413297634984383,  -0.14132976349843826 ),
    vec3( -0.11060664309660323,  1.157823702216272,   -0.11060664309660294 ),
    vec3( -0.016493938717834573, -0.016493938717834257, 1.2519364065950405 )
  );
  const float AgxMinEv = -12.47393;
  const float AgxMaxEv = 4.026069;

  // White balance of a camera set to daylight: the shade keeps a trace of the blue sky, no more.
  color *= exposure * 1.14 * vec3(1.065, 1.0, 0.885);
  color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
  color = AgXInsetMatrix * color;
  color = max(color, 1e-10);
  color = log2(color);
  color = (color - AgxMinEv) / (AgxMaxEv - AgxMinEv);
  color = clamp(color, 0.0, 1.0);
  color = agxDefaultContrastApprox(color);
  color = agxLook(color);
  color = AgXOutsetMatrix * color;
  color = pow(max(vec3(0.0), color), vec3(2.2));
  color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
  return clamp(color, 0.0, 1.0);
}

vec3 linearToDisplay(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}

void main() {
  vec2 centered = vUv - 0.5;
  vec2 aberration = centered * dot(centered, centered) * 0.0017 * uvScale;
  vec2 base = vUv * uvScale;
  vec3 c = scene(base).rgb;
  c.r = scene(base + aberration).r;
  c.b = scene(base - aberration).b;
  if (uSharpen > 0.0) {
    // Undoes the softness of the temporal filter; never past the neighbours, so no halo.
    vec2 px = 1.0 / resolution;
    vec3 n = scene(base + vec2(0.0, px.y)).rgb, s = scene(base - vec2(0.0, px.y)).rgb;
    vec3 e = scene(base + vec2(px.x, 0.0)).rgb, w = scene(base - vec2(px.x, 0.0)).rgb;
    vec3 low = min(c, min(min(n, s), min(e, w))), high = max(c, max(max(n, s), max(e, w)));
    c = clamp(c + (c - (n + s + e + w) * 0.25) * uSharpen, low * 0.8, high * 1.15);
  }
  if (uAoMix > 0.0) {
    vec2 aoSample = texture2D(aoTex, vUv).rg;
    float lumaC = dot(c, vec3(0.2126, 0.7152, 0.0722));
    float sunlitSup = 1.0 - smoothstep(0.14, 0.45, lumaC) * 0.75;
    float aoAtt = mix(1.0, aoSample.r, sunlitSup);
    float csAtt = mix(1.0, aoSample.g, 0.70);
    c *= mix(1.0, aoAtt * csAtt, uAoMix);
  }
  c += texture2D(glowTex, vUv).rgb * 0.105;
  c = AgXToneMapping(c);
  c = linearToDisplay(c);
  float vignette = 1.0 - 0.12 * pow(clamp(dot(centered, centered) * 1.83, 0.0, 1.0), 1.1);
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.009 * uApplyGrain;
  c = clamp(c * vignette + grain, 0.0, 1.0);
  gl_FragColor = vec4(c, 1.0);
}
