// Shared by the vertex shaders of the baked trees (foliage/bakedTrees.js).
// A tree lives in its own unit space (height 1, base at the origin). Its light is painted on, so it
// may only turn a little around its axis, or be mirrored across the vertical plane of the sun.
attribute vec4 aPlace;  // x, y, z (relative to the mesh), height
attribute vec4 aTraitA; // species, width ratio, yaw, brightness
attribute vec4 aTraitB; // hue, height hidden from the sun by the neighbours, crowding, mirror
const int GROWN = 11; // first species with a bark and leaves of its own (forestLayout.js)
uniform vec3 uSun;
uniform vec3 uTreeSpecies[20]; // x: crown width of each model
uniform vec4 uTreeLod; // near/mid switch, mid/impostor switch, fade start, fade end (metres)
uniform vec3 uTreeEye; // camera the levels are chosen for: the shadow passes use the view camera
varying vec4 vTreeTint; // rgb tint, neighbours' crowding
varying vec4 vTreeLight; // valley sun, valley sky, height hidden from the sun, height in the tree
flat varying int vTreeSpecies;

mat3 treeAxes(float yaw, float mirror) {
  vec2 s = normalize(uSun.xz);
  // Columns: the images of the model's axes. Mirror across the sun's vertical plane, then turn.
  mat3 m = mirror > .5
    ? mat3(2. * s.x * s.x - 1., 0., 2. * s.x * s.y, 0., 1., 0., 2. * s.x * s.y, 0., 2. * s.y * s.y - 1.)
    : mat3(1.);
  float a = (yaw - .5) * .8;
  float c = cos(a), n = sin(a);
  return mat3(c, 0., n, 0., 1., 0., -n, 0., c) * m;
}
float treeMeshRange(float h) { return uTreeLod.y * clamp(h * .055 + .12, .3, 1.12); }
float treeNearRange(float h) { return uTreeLod.x * clamp(h * .055 + .12, .3, 1.12); }

uniform sampler2D uAlpineCore, uAlpineMid, uAlpineFar;
uniform vec4 uBox0, uBox1, uBoxFar;
float tEdge(vec2 x, vec4 b) { vec2 d = min(x - b.xy, b.zw - x); return min(d.x, d.y); }
vec2 tAlpine(sampler2D t, vec2 xz, vec4 b) { return textureLod(t, clamp((xz - b.xy) / (b.zw - b.xy), 0., 1.), 0.).rg; }
vec2 treeValleyLight(vec2 xz) {
  float m = smoothstep(0., 35., tEdge(xz, uBox1)), f = smoothstep(0., 290., tEdge(xz, uBox0));
  vec2 s = f < 1. ? mix(tAlpine(uAlpineFar, xz, uBoxFar), tAlpine(uAlpineMid, xz, uBox0), f) : tAlpine(uAlpineMid, xz, uBox0);
  return m > 0. ? mix(s, tAlpine(uAlpineCore, xz, uBox1), m) : s;
}
vec3 treeTint(int species) {
  float light = mix(.62, 1.10, aTraitA.w);
  float hue = aTraitB.x;
  // The models were painted light, for clean bounces; these are the tones of the drone photos.
  vec3 t;
  // The grown trees were painted with the real colours of their bark and leaves.
  if (species >= GROWN) return mix(vec3(.94, 1.03, .96), vec3(1.06, .97, .94), hue) * mix(.86, 1.12, aTraitA.w);
  if (species == 10) t = mix(vec3(.30, .28, .25), vec3(.48, .38, .22), hue);
  else if (species < 3) t = mix(vec3(.29, .32, .34), vec3(.42, .36, .31), hue);
  else if (species < 7 || species >= 9) t = mix(mix(vec3(.265, .335, .165), vec3(.55, .515, .205), smoothstep(.10, .74, hue)), mix(vec3(.78, .43, .165), vec3(.60, .24, .17), smoothstep(.993, .999, hue)), smoothstep(.78, 1., hue));
  else t = mix(vec3(.42, .50, .46), vec3(.60, .43, .36), hue);
  return t * light;
}
