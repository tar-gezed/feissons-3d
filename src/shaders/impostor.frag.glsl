precision highp sampler2DArray;
uniform sampler2DArray uImpostor;
uniform float uA2c, uSheetLod;
uniform float uDither;
varying vec2 vUv0, vUv1, vUv2;
varying float vTreeHeight;
flat varying uvec4 vTreeWhole; // packed by impostor.vert.glsl
vec4 treeUnpack(uint v) { return vec4(v & 255u, v >> 8 & 255u, v >> 16 & 255u, v >> 24) / 255.; }
#define GROWN(s) (s > 8 || (s > 2 && s < 7)) // as in bakedTree.glsl
const float CELL = 170., SHEET = 2048., SCALE = .75;

vec4 view(vec2 uv, vec2 cell, float layer, float lod) {
  return textureLod(uImpostor, vec3((cell + clamp(uv, .5, CELL - .5)) / SHEET, layer), max(0., lod - uSheetLod));
}
#ifdef TREE_SHADOW
void main() {
  int species = int(vTreeWhole.z >> 9);
  // Bare shoots are thinner than a texel: their share of it is drawn at random.
  float cut = GROWN(species) ? .06 + .88 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) : .42;
  if (view(vUv0, vec2(vTreeWhole.z & 15u, vTreeWhole.z >> 4 & 15u) * CELL, float(species), 0.).a < cut) discard;
  gl_FragColor = vec4(1.);
}
#else
uniform sampler2DArray uImpostorSky;
float dither(vec2 p) { return fract(52.9829189 * fract(dot(p + uDither * 5.588238, vec2(.06711056, .00583715)))); }
void main() {
  vec4 tint = treeUnpack(vTreeWhole.x) * vec4(2., 2., 2., 1.2), light = treeUnpack(vTreeWhole.y) * vec4(1., 1., 1.2, 2.), mixing = treeUnpack(vTreeWhole.w);
  int species = int(vTreeWhole.z >> 9);
  float fade = mixing.w, lod = mixing.z * 4.;
  vec3 weight = vec3(mixing.xy, max(0., 1. - mixing.x - mixing.y));
  vec2 cell0 = vec2(vTreeWhole.z & 15u, vTreeWhole.z >> 4 & 15u) * CELL;
  vec2 cell1 = cell0 + ((vTreeWhole.z & 256u) != 0u ? vec2(CELL, 0.) : vec2(0., CELL)), cell2 = cell0 + CELL;
  vec4 a = view(vUv0, cell0, float(species), lod), b = view(vUv1, cell1, float(species), lod), c = view(vUv2, cell2, float(species), lod);
  vec3 w = weight * (vec3(a.a, b.a, c.a) + .001);
  float alpha = dot(weight, vec3(a.a, b.a, c.a));
  vec3 radiance = (a.rgb * w.x + b.rgb * w.y + c.rgb * w.z) / (w.x + w.y + w.z) * SCALE;
  // Small in the distance: the mips thin the crown out, give it its cover back.
  bool grown = GROWN(species);
  // Wood (grey) and leaves (saturated), each measured against the meshes, which take over closer.
  float leaf = smoothstep(.30, .55, 1. - min(radiance.r, min(radiance.g, radiance.b)) / max(max(radiance.r, max(radiance.g, radiance.b)), 1e-4));
  vec3 gain = mix(vec3(1.58, 1.46, 1.40), vec3(1.90, 1.93, 2.05), leaf);
  if (!grown) alpha *= 1. + lod * .22;
  if (fade < 1. && dither(gl_FragCoord.xy) > fade) discard;
  if (grown) {
    // The sheets hold the share of each texel covered by the shoots: kept as it is, averaged over the frames.
    if (alpha < (uA2c > .5 ? .02 : .03 + .94 * fract(dither(gl_FragCoord.xy) * 7.31 + .37))) discard;
  } else if (uA2c > .5) {
    alpha = clamp((alpha - .42) / max(fwidth(alpha), 1e-4) + .5, 0., 1.);
    if (alpha <= 0.) discard;
  } else if (alpha < .42) discard;
  int layer = species / 3, channel = species - layer * 3;
  vec2 uv = weight.x >= max(weight.y, weight.z) ? vUv0 + cell0 : weight.y >= weight.z ? vUv1 + cell1 : vUv2 + cell2;
  float sky = textureLod(uImpostorSky, vec3(uv / SHEET, float(layer)), max(lod - 1. - uSheetLod, 0.))[channel];

  float height = vTreeHeight, crowd = tint.w;
  float sun = smoothstep(-.10, .12, height - light.z) * light.x;
  float open = mix(.34, 1., smoothstep(-.62, .12, height - crowd)) * mix(.55, 1., smoothstep(.45, .90, light.y));
  // The bake counts light bounced by a sunlit meadow: a slope in shade has none, only blue sky.
  radiance *= (grown ? mix(vec3(light.w), tint.rgb, leaf) * gain : tint.rgb) * mix(vec3(sun), open * mix(vec3(.40, .47, .60), vec3(1.), light.x), sky);
  gl_FragColor = vec4(atmosphere(radiance), uA2c > .5 ? alpha : 1.);
}
#endif
