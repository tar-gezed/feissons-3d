varying vec3 dir;
uniform vec3 sun;
uniform sampler2D uClouds;
void main() {
  vec3 d = normalize(dir);
  vec3 sky = skyHorizonBase(d, sun);
  float angular = acos(clamp(dot(d, sun), -1.0, 1.0));
  sky += vec3(26.0, 23.0, 18.0) * (1.0 - smoothstep(0.0046, 0.0062, angular));
  sky += vec3(0.95, 0.82, 0.62) * exp(-angular * 42.0);
  // Clouds path-marched offline over the upper half sphere (scripts/bake_sky.py): colour stored as
  // sqrt(radiance / 2), alpha = opacity; rows follow sqrt(elevation), denser near the horizon.
  float azimuth = atan(d.z, d.x) / 6.28318530718;
  float row = sqrt(clamp(asin(clamp(d.y, 0.0, 1.0)) / 1.57079632679, 0.0, 1.0));
  // Explicit gradients: the azimuth wraps at half a turn, and implicit ones would draw a seam there.
  // The second coordinate wraps on the opposite side.
  vec2 uvA = vec2(azimuth, row), uvB = vec2(fract(azimuth), row);
  vec2 dx = dFdx(uvA), dy = dFdy(uvA), dxB = dFdx(uvB), dyB = dFdy(uvB);
  if (abs(dxB.x) + abs(dyB.x) < abs(dx.x) + abs(dy.x)) { dx = dxB; dy = dyB; }
  vec4 cloud = textureGrad(uClouds, uvA, dx, dy);
  sky = mix(sky, cloud.rgb * cloud.rgb * 2.0, cloud.a * smoothstep(-0.002, 0.012, d.y));
  gl_FragColor = vec4(sky, 1.0);
}
