// Shared by the vertex shaders of the baked trees (foliage/bakedTrees.js).
// A tree lives in its own unit space (height 1, base at the origin). Its light is painted on, so it
// may only turn a little around its axis, or be mirrored across the vertical plane of the sun.
attribute vec4 aPlace;  // x, y, z (relative to the mesh), height
attribute vec4 aTraitA; // species, width ratio, yaw, brightness
attribute vec4 aTraitB; // hue, height hidden from the sun by the neighbours, crowding, mirror
// Species with a bark and leaves of their own, all but the conifers (forestLayout.js). Also in impostor.frag.glsl.
#define GROWN(s) (s > 8 || (s > 2 && s < 7))
uniform vec3 uSun;
uniform vec3 uTreeSpecies[20]; // x: crown width of each model, y: light added to the leaves of its views
uniform vec4 uTreeLod; // near/mid switch, mid/impostor switch, fade start, fade end (metres)
uniform float uTreeLight; // switch from the light mesh to the lightest one, the one of the shadows (metres)
uniform vec3 uTreeEye; // camera the levels are chosen for: the shadow passes use the view camera
// What a vertex hands over is what a tree costs (docs/maintenance.md): all that belongs to the whole tree travels packed,
// eight bits each, in flat integers. x: tint, neighbours' crowding; y: valley sun, valley sky, height hidden from the sun,
// brightness of the bark; z and w: see treeMesh.vert.glsl and impostor.vert.glsl. Read by treeUnpack().
#ifdef TREE_MESH
flat varying uvec3 vTreeWhole;
#else
flat varying uvec4 vTreeWhole;
#endif
float tBright; // set by treeTint()

uint treePack(vec4 v) {
  uvec4 b = uvec4(clamp(v, 0., 1.) * 255. + .5);
  return b.x | b.y << 8 | b.z << 16 | b.w << 24;
}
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
float treeLightRange(float h) { return uTreeLight * clamp(h * .055 + .12, .3, 1.12); }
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
  tBright = mix(.86, 1.12, aTraitA.w);
  // From the willow on, trees were painted with the real colours of their leaves.
  if (species > 10) return mix(vec3(.94, 1.03, .96), vec3(1.06, .97, .94), hue) * tBright;
  // The others were painted light, for clean bounces; these are the tones of the drone photos.
  vec3 t;
  if (species == 10) hue = mix(.62, .92, hue); // the last leaves of an ash are yellow
  if (species < 3) t = mix(vec3(.29, .32, .34), vec3(.42, .36, .31), hue);
  else if (GROWN(species)) t = mix(mix(vec3(.424, .543, .493), vec3(.880, .834, .613), smoothstep(.10, .74, hue)), mix(vec3(1.248, .697, .493), vec3(.960, .389, .508), smoothstep(.993, .999, hue)), smoothstep(.78, 1., hue));
  else t = mix(vec3(.42, .50, .46), vec3(.60, .43, .36), hue);
  return t * light;
}
