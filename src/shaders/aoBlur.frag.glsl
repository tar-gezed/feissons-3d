varying vec2 vUv;
uniform sampler2D aoTex;
uniform vec2 texelSize;

void main() {
  vec4 center = texture2D(aoTex, vUv);
  if (center.b >= 0.999) {
    gl_FragColor = vec4(1.0);
    return;
  }
  vec2 accum = center.rg;
  float wSum = 1.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      if (x == 0 && y == 0) continue;
      vec2 offset = vec2(float(x), float(y)) * texelSize * 1.25;
      vec4 s = texture2D(aoTex, clamp(vUv + offset, texelSize * 0.5, 1.0 - texelSize * 0.5));
      float dw = exp(-abs(s.b - center.b) * 90.0);
      float sw = (x == 0 || y == 0) ? 0.75 : 0.5;
      float w = dw * sw;
      accum += s.rg * w;
      wSum += w;
    }
  }
  gl_FragColor = vec4(accum / max(wSum, 1e-4), center.b, 1.0);
}
