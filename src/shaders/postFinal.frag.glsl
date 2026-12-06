varying vec2 vUv;
uniform sampler2D inputTex, glowTex, aoTex;
uniform vec2 resolution, uvScale, uvMax;
uniform float exposure, dof, uAoMix, uApplyGrain;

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
  const vec3 slope = vec3(1.15);
  const vec3 offset = vec3(-0.023);
  const vec3 power = vec3(1.24);
  const float sat = 1.26;
  const vec3 lumaW = vec3(0.2126, 0.7152, 0.0722);
  color = pow(max(color * slope + offset, vec3(0.0)), power);
  float luma = dot(color, lumaW);
  return max(luma + sat * (color - luma), vec3(0.0));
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

  color *= exposure * 1.14;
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
  vec2 pixel = 1.0 / resolution;
  vec2 centered = vUv - 0.5;
  vec2 aberration = centered * dot(centered, centered) * 0.0017 * uvScale;
  vec2 base = vUv * uvScale;
  vec3 c = scene(base).rgb;
  c.r = scene(base + aberration).r;
  c.b = scene(base - aberration).b;
  float blur = smoothstep(0.29, 0.53, abs(vUv.y - 0.49)) * dof;
  if (blur > 0.0) {
    vec3 soft = scene(base + pixel * vec2(1.7, 0.8)).rgb;
    soft += scene(base - pixel * vec2(1.7, 0.8)).rgb;
    soft += scene(base + pixel * vec2(-0.8, 1.7)).rgb;
    soft += scene(base - pixel * vec2(-0.8, 1.7)).rgb;
    c = mix(c, soft * 0.25, blur);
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
  c *= vec3(1.035, 1.0, 0.969);
  c = AgXToneMapping(c);
  c = linearToDisplay(c);
  float vignette = 1.0 - 0.23 * pow(clamp(dot(centered, centered) * 1.83, 0.0, 1.0), 1.1);
  float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.009 * uApplyGrain;
  c = clamp(c * vignette + grain, 0.0, 1.0);
  gl_FragColor = vec4(c, 1.0);
}
