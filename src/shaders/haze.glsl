uniform vec3 uSun;
varying vec3 vWorld;
// Aerial perspective: molecular scattering (blue first, so distant slopes turn navy) plus aerosols
// that settle in the valley. The light scattered in is the sky's own colour near the horizon, so the
// far relief melts into the sky without a seam.
vec3 atmosphere(vec3 rgb) {
  vec3 delta = vWorld - cameraPosition;
  float r = length(delta);
  vec3 ray = delta / max(1.0, r);
  float height = (vWorld.y + cameraPosition.y) * 0.5;
  vec3 rayleigh = vec3(0.0000082, 0.0000158, 0.0000310) * exp(-max(0.0, height + 700.0) * 0.000125);
  float aerosol = 0.0000045 + 0.0000170 * exp(-max(0.0, height + 640.0) * 0.0017);
  // The first kilometre is limpid on the drone photos of the village (DJI_0118): the veil only builds up beyond it.
  float path = r * r / (r + 900.0);
  vec3 transmittance = exp(-path * (rayleigh + aerosol));
  // Grazing rays look at the horizon band of the sky; the band is brighter than the air in shade.
  vec3 air = skyHorizonBase(vec3(ray.x, abs(ray.y) * 0.35 + 0.045, ray.z), uSun) * vec3(0.86, 0.88, 0.90);
  vec3 color = rgb * transmittance + air * (1.0 - transmittance);
  // The terrain stops 44 km away: fade its rim into the sky.
  float farEdge = smoothstep(38500.0, 43800.0, max(abs(vWorld.x - 900.0), abs(vWorld.z + 2000.0)));
  float rim = max(smoothstep(27000.0, 44000.0, r), farEdge);
  return mix(color, skyHorizonBase(ray, uSun), rim);
}
