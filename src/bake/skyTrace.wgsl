// Share of the open sky seen from points of the buildings and of the ground (skyTrace.js): rays against a tree of boxes.
struct Params { count: u32, rays: u32, reach: f32, through: f32, veiled: u32 }
@group(0) @binding(0) var<uniform> P: Params;
@group(0) @binding(1) var<storage, read> nodes: array<vec4f>;      // low corner and link, high corner and count
@group(0) @binding(2) var<storage, read> triangles: array<vec4f>;  // first corner, then the two sides
@group(0) @binding(3) var<storage, read> veilNodes: array<vec4f>;
@group(0) @binding(4) var<storage, read> veilTriangles: array<vec4f>;
@group(0) @binding(5) var<storage, read> points: array<f32>;       // place and normal
@group(0) @binding(6) var<storage, read_write> shares: array<f32>;

const NONE = 1e9;
const ASIDE = .035; // metres

fn enters(low: vec3f, high: vec3f, o: vec3f, inv: vec3f, reach: f32) -> f32 {
  let a = (low - o) * inv;
  let b = (high - o) * inv;
  let near = min(a, b);
  let far = max(a, b);
  let t0 = max(max(near.x, near.y), max(near.z, 0.));
  let t1 = min(min(far.x, far.y), min(far.z, reach));
  return select(NONE, t0, t0 <= t1);
}
fn crosses(a: vec3f, u: vec3f, v: vec3f, o: vec3f, d: vec3f) -> f32 {
  let p = cross(d, v);
  let det = dot(u, p);
  if (abs(det) < 1e-9) { return NONE; }
  let s = o - a;
  let x = dot(s, p) / det;
  if (x < 0. || x > 1.) { return NONE; }
  let q = cross(s, u);
  let y = dot(d, q) / det;
  if (y < 0. || x + y > 1.) { return NONE; }
  let t = dot(v, q) / det;
  return select(NONE, t, t > 1e-4);
}
/** Whether a triangle stands on the way, nearer than `reach`; written once per tree by skyTrace.js. */
fn WALK(o: vec3f, d: vec3f, reach: f32) -> bool {
  let inv = 1. / d;
  var stack: array<u32, 48>;
  var top = 0;
  var node = 0u;
  for (var step = 0; step < 8192; step++) {
    let count = u32(NODES[node * 2u + 1u].w);
    let link = bitcast<u32>(NODES[node * 2u].w);
    var next = 0xffffffffu;
    if (count > 0u) {
      for (var i = link * 3u; i < (link + count) * 3u; i += 3u) {
        if (crosses(TRIANGLES[i].xyz, TRIANGLES[i + 1u].xyz, TRIANGLES[i + 2u].xyz, o, d) < reach) { return true; }
      }
    } else {
      // The nearer half first: what hides the sky is most often close.
      let a = node + 1u;
      let ta = enters(NODES[a * 2u].xyz, NODES[a * 2u + 1u].xyz, o, inv, reach);
      let tb = enters(NODES[link * 2u].xyz, NODES[link * 2u + 1u].xyz, o, inv, reach);
      if (ta < NONE && tb < NONE) {
        next = select(link, a, ta <= tb);
        stack[top] = select(a, link, ta <= tb);
        top++;
      } else if (ta < NONE) { next = a; } else if (tb < NONE) { next = link; }
    }
    if (next == 0xffffffffu) {
      if (top == 0) { return false; }
      top--;
      next = stack[top];
    }
    node = next;
  }
  return false;
}
// END OF WALK

fn whole(d: vec3f) -> vec3f { return select(d, vec3f(1e-9), d == vec3f(0.)); }

/** Free directions of the half-sphere around z, denser near its axis: each weighs the same in the light of a surface. */
fn freeRays(o: vec3f, x: vec3f, y: vec3f, z: vec3f) -> f32 {
  var free = 0.;
  for (var k = 0u; k < P.rays; k++) {
    let u = (f32(k) + .5) / f32(P.rays);
    let turn = 6.283185307 * fract(f32(k) * .6180339887);
    let r = sqrt(u);
    let d = whole(x * (r * cos(turn)) + y * (r * sin(turn)) + z * sqrt(1. - u));
    if (!walk(o, d, P.reach)) { free += select(1., P.through, P.veiled > 0u && walkVeil(o, d, P.reach)); }
  }
  return free;
}

@compute @workgroup_size(64) fn open(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= P.count) { return; }
  let o = vec3f(points[i * 6u], points[i * 6u + 1u], points[i * 6u + 2u]);
  let n = vec3f(points[i * 6u + 3u], points[i * 6u + 4u], points[i * 6u + 5u]);
  // Any frame around the normal, the same for all points of a plane.
  let flat = length(n.xz);
  let x = select(vec3f(1., 0., 0.), vec3f(n.z, 0., -n.x) / max(flat, 1e-6), flat > .01);
  let y = vec3f(n.y * x.z, n.z * x.x - n.x * x.z, -n.y * x.x);
  // Does something touch the face right here (another wall in a corner, a soffit, a frame)? Then the point may be
  // just inside it: the clearest place around counts, as long as nothing stands between it and the point. This only
  // depends on the place, so that all the pieces of a wall agree.
  var ways: array<vec3f, 8>;
  for (var k = 0; k < 8; k++) {
    let a = f32(k) * .7853981634 + .1;
    ways[k] = whole(x * cos(a) + y * sin(a));
  }
  var touched = false;
  for (var k = 0; k < 4 && !touched; k++) { touched = walk(o - ways[k] * ASIDE, ways[k], 2. * ASIDE); }
  var free = 0.;
  if (!touched) { free = freeRays(o, x, y, n); }
  else {
    for (var k = 0; k < 8; k++) {
      let c = o + ways[k] * ASIDE;
      if (!walk(c, -ways[k], ASIDE * .9)) { free = max(free, freeRays(c, x, y, n)); }
    }
  }
  shares[i] = free / f32(P.rays);
}
