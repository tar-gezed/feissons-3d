varying vec3 vWorld;
varying vec2 vUv0, vUv1, vUv2;
varying float vTreeHeight; // of the crown's surface, for its shade
uniform float uPixelAngle; // size of a pixel at one metre
#include <common>
const float GRID = 12., CELL = 170., SHEET = 2048., EXTENT = 1.16;

vec3 octDir(vec2 c) {
  vec2 q = (c + .5) / GRID * 2. - 1.;
  vec3 d = vec3((q.x + q.y) * .5, 0., (q.x - q.y) * .5);
  d.y = max(1. - abs(d.x) - abs(d.z), 0.);
  return normalize(d);
}
void frameAxes(vec3 d, out vec3 r, out vec3 u) {
  vec3 up = d.y < .9999 ? vec3(0., 1., 0.) : vec3(0., 0., -1.);
  r = normalize(cross(up, d));
  u = cross(d, r);
}
// Where the ray from `eye` through `p` meets the frame's plane through the tree's centre, in texels.
vec2 frameUv(vec3 d, vec3 eye, vec3 p) {
  vec3 r, u;
  frameAxes(d, r, u);
  vec3 c = vec3(0., .5, 0.), ray = p - eye;
  vec3 hit = eye + ray * (dot(c - eye, d) / dot(ray, d)) - c;
  return (vec2(dot(hit, r), -dot(hit, u)) / EXTENT + .5) * CELL;
}

void main() {
  int species = int(aTraitA.x * 255. / 8. + .5);
  float h = aPlace.w, w = h * aTraitA.y * 2.55;
  vec3 base = (modelMatrix * vec4(aPlace.xyz, 1.)).xyz;
  float dist = distance(uTreeEye, base + vec3(0., h * .5, 0.));
  float range = treeMeshRange(h);
#ifdef TREE_SHADOW
  float shrink = 1.;
#else
  float shrink = 1. - smoothstep(uTreeLod.z, uTreeLod.w, dist);
  // Share of the pixels the impostor takes from the mesh.
  float fade = smoothstep(range * .88, range, dist);
  if (fade <= 0. || shrink <= 0.) { gl_Position = vec4(2., 2., 2., 1.); return; }
#endif
  mat3 axes = treeAxes(aTraitA.z, aTraitB.w);
  vec3 size = vec3(w, h, w) * shrink;
  vec3 c = vec3(0., .5, 0.);
#ifdef TREE_SHADOW
  vec3 eye = (uSun * axes) * vec3(1., w / h, 1.) * 400. + c;
#else
  vec3 eye = ((cameraPosition - base) * axes) / size;
#endif
  vec3 d = normalize(eye - c);
  d.y = max(d.y, 0.02);
  d = normalize(d);
  vec3 r, u;
  frameAxes(d, r, u);
  float crown = uTreeSpecies[species].x;
  float flatness = sqrt(1. - d.y * d.y);
  vec2 half_ = min(vec2(.58), vec2(crown * .5 + .035, .5 * flatness + crown * .5 * d.y + .035));
  vec3 p = c + r * position.x * half_.x + u * position.y * half_.y;

  // The three views around the direction of the camera.
  vec3 o = d / (abs(d.x) + abs(d.y) + abs(d.z));
  vec2 g = clamp((vec2(o.x + o.z, o.x - o.z) * .5 + .5) * GRID - .5, 0., GRID - 1.001);
  vec2 cell = floor(g), f = g - cell;
  vec2 c1 = cell + (f.x > f.y ? vec2(1., 0.) : vec2(0., 1.)), c2 = cell + 1.;
  vec3 weight = f.x > f.y ? vec3(1. - f.x, f.x - f.y, f.y) : vec3(1. - f.y, f.y - f.x, f.x);
#ifdef TREE_SHADOW
  // A silhouette needs a single view.
  if (weight.y > weight.x && weight.y > weight.z) cell = c1;
  else if (weight.z > weight.x) cell = c2;
  weight = vec3(1., 0., 0.);
#endif
  weight = weight * weight;
  weight /= (weight.x + weight.y + weight.z);
  // Bare branches blur when three views are laid over one another: keep to the nearest one, with a short blend.
  vec3 near = weight * weight * weight * weight;
  weight = near / (near.x + near.y + near.z);
  vUv0 = frameUv(octDir(cell), eye, p);
  vUv1 = frameUv(octDir(c1), eye, p);
  vUv2 = frameUv(octDir(c2), eye, p);
  float lod = clamp(log2(EXTENT * h / CELL / max(dist * uPixelAngle, 1e-5)) * -1., 0., 4.);

  vec3 world = base + axes * (p * size);
#ifndef TREE_SHADOW
  // Pull the picture towards the camera: the crown bulges out of its plane, into the slope behind.
  world += normalize(cameraPosition - world) * w * .22;
#endif
  vWorld = world;
  // The first view, which neighbour is the second one (the third is always the opposite corner), the species.
  uint views = uint(cell.x) | uint(cell.y) << 4 | (f.x > f.y ? 256u : 0u) | uint(species) << 9;
#ifdef TREE_SHADOW
  vTreeWhole = uvec4(0u, 0u, views, 0u);
#else
  vec3 tint = treeTint(species) * uTreeSpecies[species].y;
  // Golden cherry: its leaves lit from both sides are yellower than in the views (measured against the mesh in the sun).
  if (species == 20) tint *= vec3(1.10, 1.40, 1.42);
  vTreeHeight = p.y + d.y * crown * .42;
  vTreeWhole = uvec4(
    treePack(vec4(tint * .5, aTraitB.z)),
    treePack(vec4(treeValleyLight(base.xz), aTraitB.y, tBright * .5)),
    views,
    treePack(vec4(weight.xy, lod * .25, fade)));
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
}
