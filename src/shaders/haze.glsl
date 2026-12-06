uniform vec3 uSun;
varying vec3 vWorld;
vec3 hazeColor(vec3 ray) {
  float sundot = max(0.0, dot(ray, uSun));
  return mix(vec3(0.285, 0.408, 0.558), vec3(0.77, 0.435, 0.29), pow(sundot, 5.0) * 0.64);
}
vec3 atmosphere(vec3 rgb) {
  vec3 delta = vWorld - cameraPosition;
  float r = length(delta);
  vec3 ray = delta / max(1.0, r);
  float density = 0.000032 + 0.000060 * exp(-max(0.0, (vWorld.y + cameraPosition.y) * 0.5 + 460.0) * 0.0022);
  float scattering = 1.0 - exp(-r * density);
  float mist = (1.0 - exp(-r * 0.00021)) * 0.15 * exp(-max(0.0, vWorld.y + 670.0) * 0.0044);
  vec3 air = hazeColor(ray);
  float distRamp = smoothstep(25000.0, 44000.0, r);
  float farEdge = smoothstep(38500.0, 43800.0, max(abs(vWorld.x - 900.0), abs(vWorld.z + 2000.0)));
  float maxBlend = mix(0.94, 1.0, distRamp);
  float rim = max(distRamp, farEdge);
  vec3 horizonSky = skyHorizonBase(ray, uSun);
  vec3 horizonMist = mix(mix(air, vec3(0.65, 0.59, 0.60), mist * (1.0 - rim)), horizonSky, rim);
  float blend = max(min(maxBlend, scattering + mist), farEdge);
  return mix(rgb, horizonMist, blend);
}
