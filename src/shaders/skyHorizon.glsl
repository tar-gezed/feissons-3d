vec3 skyHorizonBase(vec3 ray, vec3 sunDir) {
  float elevation = max(0.0, ray.y);
  float toward = dot(ray, sunDir);
  float sundot = max(0.0, toward);
  float horizon = exp(-elevation * 5.2);
  vec3 zenith = vec3(0.065, 0.215, 0.485);
  vec3 lavender = vec3(0.255, 0.345, 0.585);
  vec3 horizonBand = mix(
    vec3(0.34, 0.41, 0.56),
    vec3(1.05, 0.49, 0.28),
    pow(sundot, 3.0) * 0.82
  ) + vec3(0.80, 0.38, 0.13) * (pow(sundot, 12.0) * 0.28);
  return mix(mix(lavender, zenith, smoothstep(0.0, 0.78, elevation)), horizonBand, horizon);
}
