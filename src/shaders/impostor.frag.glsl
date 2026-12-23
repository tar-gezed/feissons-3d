precision highp sampler2DArray;
uniform sampler2DArray uImpostor;
uniform float uA2c;
uniform float uDither;
varying vec2 vUv0, vUv1, vUv2;
flat varying vec4 vCells;
flat varying vec3 vWeights;
flat varying vec2 vCell2;
flat varying float vLod;
varying float vTreeFade;
varying vec4 vTreeTint;
varying vec4 vTreeLight;
flat varying int vTreeSpecies;
const float CELL = 170., SHEET = 2048., SCALE = .75;

vec4 view(vec2 uv, vec2 cell, float lod) {
  return textureLod(uImpostor, vec3((cell + clamp(uv, .5, CELL - .5)) / SHEET, float(vTreeSpecies)), lod);
}
#ifdef TREE_SHADOW
void main() {
  if (view(vUv0, vCells.xy, 0.).a < .42) discard;
  gl_FragColor = vec4(1.);
}
#else
uniform sampler2DArray uImpostorSky;
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p + uDither * 5.588238, vec2(.06711056, .00583715)))); }
void main() {
  vec4 a = view(vUv0, vCells.xy, vLod), b = view(vUv1, vCells.zw, vLod), c = view(vUv2, vCell2, vLod);
  vec3 w = vWeights * (vec3(a.a, b.a, c.a) + .001);
  float alpha = dot(vWeights, vec3(a.a, b.a, c.a));
  vec3 radiance = (a.rgb * w.x + b.rgb * w.y + c.rgb * w.z) / (w.x + w.y + w.z) * SCALE;
  // Small in the distance: the mips thin the crown out, give it its cover back.
  alpha *= 1. + vLod * .22;
  if (vTreeFade < 1. && dither(gl_FragCoord.xy) > vTreeFade) discard;
  if (uA2c > .5) {
    alpha = clamp((alpha - .42) / max(fwidth(alpha), 1e-4) + .5, 0., 1.);
    if (alpha <= 0.) discard;
  } else if (alpha < .42) discard;
  int layer = vTreeSpecies / 3, channel = vTreeSpecies - layer * 3;
  vec2 uv = vWeights.x >= max(vWeights.y, vWeights.z) ? vUv0 + vCells.xy : vWeights.y >= vWeights.z ? vUv1 + vCells.zw : vUv2 + vCell2;
  float sky = textureLod(uImpostorSky, vec3(uv / SHEET, float(layer)), max(vLod - 1., 0.))[channel];

  float height = vTreeLight.w, crowd = vTreeTint.w;
  float sun = smoothstep(-.10, .12, height - vTreeLight.z) * vTreeLight.x;
  float open = mix(.34, 1., smoothstep(-.62, .12, height - crowd)) * mix(.55, 1., smoothstep(.45, .90, vTreeLight.y));
  // The bake counts light bounced by a sunlit meadow: a slope in shade has none, only blue sky.
  radiance *= vTreeTint.rgb * mix(vec3(sun), open * mix(vec3(.40, .47, .60), vec3(1.), vTreeLight.x), sky);
  gl_FragColor = vec4(atmosphere(radiance), uA2c > .5 ? alpha : 1.);
}
#endif
