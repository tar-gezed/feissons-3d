// Clear alpine air, afternoon sun (elevation 33 deg). Radiance relative to the scene's sun: a white
// wall facing it is about 1. Shared by the sky, the haze of every material and the cloud bake
// (scripts/bake_sky.py): change them together.
vec3 skyHorizonBase(vec3 ray, vec3 sunDir) {
  float elevation = max(0.0, ray.y);
  float mu = dot(ray, sunDir);
  // Optical depth towards the horizon: pale band, then a quick fall to a deep zenith blue.
  float band = exp(-elevation * 9.0);
  float low = exp(-elevation * 2.6);
  vec3 sky = mix(vec3(0.036, 0.104, 0.292), vec3(0.108, 0.232, 0.500), low);
  sky = mix(sky, vec3(0.335, 0.470, 0.660), band * 0.86);
  // Rayleigh phase (darkest 90 deg from the sun), then the aerosol glow around the sun.
  sky *= 0.80 + 0.27 * mu * mu;
  float glow = 1.0 / (1.0 + 26.0 * max(0.0, 1.0 - mu));
  sky += vec3(0.300, 0.285, 0.255) * glow * glow * (0.55 + 0.45 * low);
  return sky;
}
