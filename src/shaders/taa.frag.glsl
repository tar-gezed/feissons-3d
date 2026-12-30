// Temporal anti-aliasing: adds one jittered frame to the reprojected history (core/postprocessing.js).
// The scene never moves, so the depth buffer is enough to find where a pixel was. Works on linear HDR
// colours, weighted by 1 / (1 + luminance) so that a glint does not flicker.
varying vec2 vUv;
uniform sampler2D inputTex, tDepth, tHistory, aoTex;
uniform mat4 uReproject;  // current clip space (unjittered) to previous clip space
uniform vec2 uJitterUv;   // the frame's subpixel offset
uniform vec2 uvScale, uvMax;
uniform vec2 uInputSize;  // full size of the input texture
uniform vec2 uHistorySize;
uniform float uAlpha;     // weight of the new frame
uniform float uClip;      // 1: keep the history within the neighbourhood of the new frame
uniform float uMotion;    // weight of a new frame that moves
uniform float uAoMix;
uniform vec2 uDepthW;     // distance = uDepthW.y / (depth + uDepthW.x)

vec3 toYCoCg(vec3 c) { return vec3(dot(c, vec3(.25, .5, .25)), dot(c, vec3(.5, 0., -.5)), dot(c, vec3(-.25, .5, -.25))); }
vec3 fromYCoCg(vec3 c) { return vec3(c.x + c.y - c.z, c.x + c.z, c.x - c.y - c.z); }
float exposureWeight(float luma) { return 1. / (1. + luma * 1.4); }

// What moves by itself (the grass in the wind) leaves a hole in the alpha channel: around it the pixel is never at rest.
float solid = 1.;
vec3 current(vec2 uv) {
  vec4 s = texture2D(inputTex, clamp(uv, vec2(0.), uvMax));
  solid = min(solid, s.a);
  return max(s.rgb, 0.);
}

// Catmull-Rom in five bilinear taps: the history is resampled every frame and must not blur.
vec3 history(vec2 uv) {
  vec2 p = uv * uHistorySize, c = floor(p - .5) + .5, f = p - c;
  vec2 w0 = f * (-.5 + f * (1. - .5 * f)), w1 = 1. + f * f * (-2.5 + 1.5 * f);
  vec2 w2 = f * (.5 + f * (2. - 1.5 * f)), w3 = f * f * (-.5 + .5 * f);
  vec2 w12 = w1 + w2, px = 1. / uHistorySize;
  vec2 u0 = (c - 1.) * px, u12 = (c + w2 / w12) * px, u3 = (c + 2.) * px;
  vec4 s = vec4(texture2D(tHistory, vec2(u12.x, u0.y)).rgb, 1.) * w12.x * w0.y
    + vec4(texture2D(tHistory, vec2(u0.x, u12.y)).rgb, 1.) * w0.x * w12.y
    + vec4(texture2D(tHistory, u12).rgb, 1.) * w12.x * w12.y
    + vec4(texture2D(tHistory, vec2(u3.x, u12.y)).rgb, 1.) * w3.x * w12.y
    + vec4(texture2D(tHistory, vec2(u12.x, u3.y)).rgb, 1.) * w12.x * w3.y;
  return max(s.rgb / s.a, 0.);
}

void main() {
  vec2 px = 1. / uInputSize, base = (vUv + uJitterUv) * uvScale;
  vec3 mid = current(base);
  // Closest depth around: a silhouette carries its antialiased edge along.
  float depth = texture2D(tDepth, vUv * uvScale).r;
  vec2 closest = vec2(0.);
  vec3 m1 = toYCoCg(mid), m2 = m1 * m1;
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    if (i == 0 && j == 0) continue;
    vec2 o = vec2(float(i), float(j)) * px;
    vec3 s = toYCoCg(current(base + o));
    m1 += s; m2 += s * s;
    float d = texture2D(tDepth, min(vUv * uvScale + o, uvMax)).r;
#ifdef REVERSED_DEPTH
    if (d > depth) { depth = d; closest = o; }
#else
    if (d < depth) { depth = d; closest = o; }
#endif
  }
#ifndef REVERSED_DEPTH
  depth = depth * 2. - 1.;
#endif
  vec4 before = uReproject * vec4((vUv + closest / uvScale) * 2. - 1., depth, 1.);
  vec2 uv = before.xy / before.w * .5 + .5 - closest / uvScale;
  float ao = mix(1., texture2D(aoTex, vUv).r, (1. - smoothstep(.14, .45, dot(mid, vec3(.2126, .7152, .0722))) * .75) * uAoMix)
    * mix(1., texture2D(aoTex, vUv).g, .70 * uAoMix);
  bool sway = solid < .9;
  float alpha = sway ? max(uAlpha, uMotion) : uAlpha;
  // The history keeps the distance of what it shows. Nearer than expected, it hid this pixel. Otherwise the scene
  // being still, it is right: a baluster that this frame's samples missed is not wiped out by its neighbourhood.
  float range = uDepthW.y / (depth + uDepthW.x), expected = before.w * range;
  bool seen = texelFetch(tHistory, ivec2(clamp(uv, vec2(0.), vec2(.9999)) * uHistorySize), 0).a > expected * .97 - .04;
  if (before.w <= 0. || any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) alpha = 1.;
  vec3 old = alpha < 1. ? history(uv) : mid;
  if ((uClip > .5 || sway) && alpha < 1.) {
    m1 /= 9.;
    vec3 sigma = sqrt(max(m2 / 9. - m1 * m1, 0.)) * (seen && !sway ? 5. : 1.5);
    vec3 a = (m1 - sigma) * ao, b = (m1 + sigma) * ao;
    vec3 c = (a + b) * .5, e = (b - a) * .5 + 1e-5, v = toYCoCg(old) - c;
    vec3 r = abs(v / e);
    float outside = max(r.x, max(r.y, r.z));
    old = fromYCoCg(c + v / max(outside, 1.));
    // Leaves and thin edges change with the subpixel offset of each frame. Where the history agrees with the new
    // frame it is trusted far more, and they stop twinkling; where they differ the picture follows at once.
    float now = dot(mid * ao, vec3(.2126, .7152, .0722)), then = dot(old, vec3(.2126, .7152, .0722));
    float agree = 1. - abs(now - then) / max(max(now, then), .12);
    alpha *= mix(1., .5, agree * agree);
  }
  mid *= ao;
  float wNew = alpha * exposureWeight(dot(mid, vec3(.2126, .7152, .0722)));
  float wOld = (1. - alpha) * exposureWeight(dot(old, vec3(.2126, .7152, .0722)));
  gl_FragColor = vec4((mid * wNew + old * wOld) / max(wNew + wOld, 1e-6), min(range, 6e4));
}
