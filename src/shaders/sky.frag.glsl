varying vec3 dir;
uniform vec3 sun;
void main() {
  vec3 d = normalize(dir);
  float toward = dot(d, sun);
  float sundot = max(0.0, toward);
  vec3 sky = skyHorizonBase(d, sun);
  float m = pow(sundot, 12.0) * 0.29 + pow(sundot, 63.0) * 0.57;
  sky += vec3(0.93, 0.44, 0.15) * m;
  float angular = acos(clamp(toward, -1.0, 1.0));
  float sunDisk = 1.0 - smoothstep(0.005, 0.007, angular);
  sky += vec3(13.0, 7.3, 3.2) * sunDisk + vec3(0.45, 0.25, 0.10) * exp(-angular * 17.0);
  if (d.y > 0.025) {
    vec2 p = d.xz / (d.y + 0.26);
    vec2 v = vec2(p.x * 0.64 + p.y * 0.21, p.y * 0.40 - p.x * 0.51);
    vec2 warp = vec2(n2(v * 1.6), n2(v * 1.9 + 7.7));
    float cloud = fbm2(v * vec2(3.9, 16.0) + warp * 0.88 + vec2(2.4, 11.0));
    float wisps = smoothstep(0.58, 0.77, cloud) * smoothstep(0.03, 0.19, d.y) * (1.0 - smoothstep(0.45, 0.92, d.y));
    vec3 cirrus = mix(vec3(0.81, 0.61, 0.66), vec3(1.60, 0.90, 0.49), pow(sundot, 2.0));
    sky = mix(sky, cirrus, wisps * 0.17);
  }
  gl_FragColor = vec4(sky, 1.0);
}
