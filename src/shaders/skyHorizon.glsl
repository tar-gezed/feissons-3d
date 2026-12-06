vec3 skyHorizonBase(vec3 ray, vec3 sunDir) {
  float elevation = max(0.0, ray.y);
  float toward = dot(ray, sunDir);
  float sundot = max(0.0, toward);
  float horizon = exp(-elevation * 5.5);
  vec3 zenith = vec3(0.065, 0.215, 0.485);
  vec3 lavender = vec3(0.285, 0.365, 0.62);
  vec3 peach = mix(
    vec3(0.49, 0.49, 0.65),
    vec3(1.25, 0.515, 0.285),
    0.18 + 0.82 * pow(sundot, 3.6)
  );
  return mix(mix(lavender, zenith, smoothstep(0.0, 0.78, elevation)), peach, horizon * 0.90);
}
