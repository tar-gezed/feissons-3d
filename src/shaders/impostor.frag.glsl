precision highp sampler2DArray;
uniform sampler2DArray uImpostor;
uniform float uA2c, uSheetLod;
uniform float uDither;
varying vec2 vUv0, vUv1, vUv2;
flat varying vec4 vCells;
flat varying vec3 vWeights;
flat varying vec2 vCell2;
flat varying float vLod;
varying float vTreeFade;
varying vec4 vTreeTint;
varying float vTreeBright;
varying vec4 vTreeLight;
flat varying int vTreeSpecies;
#define GROWN(s) (s > 8 || (s > 2 && s < 7)) // as in bakedTree.glsl
const float CELL = 170., SHEET = 2048., SCALE = .75;

vec4 view(vec2 uv, vec2 cell, float lod) {
  return textureLod(uImpostor, vec3((cell + clamp(uv, .5, CELL - .5)) / SHEET, float(vTreeSpecies)), max(0., lod - uSheetLod));
}
#ifdef TREE_SHADOW
void main() {
  // Bare shoots are thinner than a texel: their share of it is drawn at random.
  float cut = GROWN(vTreeSpecies) ? .06 + .88 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) : .42;
  if (view(vUv0, vCells.xy, 0.).a < cut) discard;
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
  bool grown = GROWN(vTreeSpecies);
  // Wood (grey) and leaves (saturated), each measured against the meshes, which take over closer.
  float leaf = smoothstep(.30, .55, 1. - min(radiance.r, min(radiance.g, radiance.b)) / max(max(radiance.r, max(radiance.g, radiance.b)), 1e-4));
  vec3 gain = mix(vec3(1.58, 1.46, 1.40), vec3(1.90, 1.93, 2.05), leaf);
  if (!grown) alpha *= 1. + vLod * .22;
  if (vTreeFade < 1. && dither(gl_FragCoord.xy) > vTreeFade) discard;
  if (grown) {
    // The sheets hold the share of each texel covered by the shoots: kept as it is, averaged over the frames.
    if (alpha < (uA2c > .5 ? .02 : .03 + .94 * fract(dither(gl_FragCoord.xy) * 7.31 + .37))) discard;
  } else if (uA2c > .5) {
    alpha = clamp((alpha - .42) / max(fwidth(alpha), 1e-4) + .5, 0., 1.);
    if (alpha <= 0.) discard;
  } else if (alpha < .42) discard;
  int layer = vTreeSpecies / 3, channel = vTreeSpecies - layer * 3;
  vec2 uv = vWeights.x >= max(vWeights.y, vWeights.z) ? vUv0 + vCells.xy : vWeights.y >= vWeights.z ? vUv1 + vCells.zw : vUv2 + vCell2;
  float sky = textureLod(uImpostorSky, vec3(uv / SHEET, float(layer)), max(vLod - 1. - uSheetLod, 0.))[channel];

  float height = vTreeLight.w, crowd = vTreeTint.w;
  float sun = smoothstep(-.10, .12, height - vTreeLight.z) * vTreeLight.x;
  float open = mix(.34, 1., smoothstep(-.62, .12, height - crowd)) * mix(.55, 1., smoothstep(.45, .90, vTreeLight.y));
  // The bake counts light bounced by a sunlit meadow: a slope in shade has none, only blue sky.
  radiance *= (grown ? mix(vec3(vTreeBright), vTreeTint.rgb, leaf) * gain : vTreeTint.rgb) * mix(vec3(sun), open * mix(vec3(.40, .47, .60), vec3(1.), vTreeLight.x), sky);
  gl_FragColor = vec4(atmosphere(radiance), uA2c > .5 ? alpha : 1.);
}
#endif
