varying vec2 vUv;
uniform sampler2D tDepth;
uniform mat4 uProj;
uniform vec2 uResolution;
uniform float uNear;
uniform float uFar;
uniform vec3 uSunView;
uniform float uGtaoEnabled;
uniform float uCsEnabled;

const float PI = 3.14159265359;

bool isSkyDepth(float d) {
#if DEPTH_MODE == 0
  return d <= 1e-6;
#else
  return d >= 1.0 - 1e-6;
#endif
}

float getViewZ(float d) {
#if DEPTH_MODE == 0
  return -(uFar * uNear) / max(d * (uFar - uNear) + uNear, 1e-6);
#elif DEPTH_MODE == 1
  return -(pow(uFar + 1.0, d) - 1.0);
#else
  return -(2.0 * uNear * uFar) / max(uFar + uNear - (d * 2.0 - 1.0) * (uFar - uNear), 1e-6);
#endif
}

vec3 getViewPos(vec2 uv, float viewZ) {
  vec2 ndc = uv * 2.0 - 1.0;
  return vec3(
    (ndc.x + uProj[2][0]) / uProj[0][0],
    (ndc.y + uProj[2][1]) / uProj[1][1],
    -1.0
  ) * (-viewZ);
}

float bayer4x4(vec2 p) {
  ivec2 c = ivec2(mod(p, 4.0));
  int idx = c.x + c.y * 4;
  float m[16];
  m[0]  =  0.0 / 16.0; m[1]  =  8.0 / 16.0; m[2]  =  2.0 / 16.0; m[3]  = 10.0 / 16.0;
  m[4]  = 12.0 / 16.0; m[5]  =  4.0 / 16.0; m[6]  = 14.0 / 16.0; m[7]  =  6.0 / 16.0;
  m[8]  =  3.0 / 16.0; m[9]  = 11.0 / 16.0; m[10] =  1.0 / 16.0; m[11] =  9.0 / 16.0;
  m[12] = 15.0 / 16.0; m[13] =  7.0 / 16.0; m[14] = 13.0 / 16.0; m[15] =  5.0 / 16.0;
  return m[idx];
}

void main() {
  float d = texture2D(tDepth, vUv).r;
  if (isSkyDepth(d)) {
    gl_FragColor = vec4(1.0);
    return;
  }
  float viewZ = getViewZ(d);
  float dist = -viewZ;
  if (dist > 220.0) {
    gl_FragColor = vec4(1.0);
    return;
  }

  vec3 viewPos = getViewPos(vUv, viewZ);
  vec2 texel = 1.0 / uResolution;
  float dL = texture2D(tDepth, vUv - vec2(texel.x, 0.0)).r;
  float dR = texture2D(tDepth, vUv + vec2(texel.x, 0.0)).r;
  float dD = texture2D(tDepth, vUv - vec2(0.0, texel.y)).r;
  float dU = texture2D(tDepth, vUv + vec2(0.0, texel.y)).r;
  float zL = isSkyDepth(dL) ? -uFar : getViewZ(dL);
  float zR = isSkyDepth(dR) ? -uFar : getViewZ(dR);
  float zD = isSkyDepth(dD) ? -uFar : getViewZ(dD);
  float zU = isSkyDepth(dU) ? -uFar : getViewZ(dU);
  vec3 dX = (abs(zR - viewZ) < abs(viewZ - zL))
    ? (getViewPos(vUv + vec2(texel.x, 0.0), zR) - viewPos)
    : (viewPos - getViewPos(vUv - vec2(texel.x, 0.0), zL));
  vec3 dY = (abs(zU - viewZ) < abs(viewZ - zD))
    ? (getViewPos(vUv + vec2(0.0, texel.y), zU) - viewPos)
    : (viewPos - getViewPos(vUv - vec2(0.0, texel.y), zD));
  vec3 rawCross = cross(dX, dY);
  float crossLen = length(rawCross);
  vec3 viewNormal = crossLen > 1e-6 ? rawCross / crossLen : vec3(0.0, 0.0, 1.0);

  float jitterA = bayer4x4(gl_FragCoord.xy);
  float jitterS = fract(jitterA * 5.0 + 0.37);

  float ao = 1.0;
  if (uGtaoEnabled > 0.5) {
    float radius = clamp(0.45 + dist * 0.025, 0.45, 2.2);
    float screenR = min(28.0, radius * uProj[1][1] * 0.5 * uResolution.y / max(dist, 0.1));
    if (screenR >= 1.5) {
      float occSum = 0.0;
      for (int dirIdx = 0; dirIdx < 3; dirIdx++) {
        float theta = (float(dirIdx) + jitterA) * (PI / 3.0);
        vec2 dir = vec2(cos(theta), sin(theta));
        float occPos = 0.0;
        float occNeg = 0.0;
        for (int s = 1; s <= 3; s++) {
          float frac = (float(s) - 0.5 + 0.5 * jitterS) / 3.0;
          vec2 offsetUV = dir * (frac * screenR) * texel;

          vec2 uvP = clamp(vUv + offsetUV, texel * 0.5, 1.0 - texel * 0.5);
          float sdP = texture2D(tDepth, uvP).r;
          if (!isSkyDepth(sdP)) {
            vec3 deltaP = getViewPos(uvP, getViewZ(sdP)) - viewPos;
            float lenP = length(deltaP);
            if (lenP > 1e-4 && lenP < radius * 2.0) {
              float falloff = 1.0 - clamp(lenP / (radius * 1.15), 0.0, 1.0);
              float ndv = dot(viewNormal, deltaP / lenP);
              occPos = max(occPos, max(0.0, ndv - 0.12) * falloff * falloff);
            }
          }

          vec2 uvN = clamp(vUv - offsetUV, texel * 0.5, 1.0 - texel * 0.5);
          float sdN = texture2D(tDepth, uvN).r;
          if (!isSkyDepth(sdN)) {
            vec3 deltaN = getViewPos(uvN, getViewZ(sdN)) - viewPos;
            float lenN = length(deltaN);
            if (lenN > 1e-4 && lenN < radius * 2.0) {
              float falloff = 1.0 - clamp(lenN / (radius * 1.15), 0.0, 1.0);
              float ndv = dot(viewNormal, deltaN / lenN);
              occNeg = max(occNeg, max(0.0, ndv - 0.12) * falloff * falloff);
            }
          }
        }
        occSum += occPos + occNeg;
      }
      float aoFade = 1.0 - smoothstep(100.0, 220.0, dist);
      ao = 1.0 - clamp((occSum / 6.0) * 1.35, 0.0, 0.62) * aoFade;
    }
  }

  float cs = 1.0;
  if (uCsEnabled > 0.5 && dist < 130.0) {
    float NdotL = dot(viewNormal, uSunView);
    if (NdotL > 0.05) {
      float marchLen = clamp(0.45 + dist * 0.035, 0.45, 3.0);
      float stepLen = marchLen / 8.0;
      float maxThick = mix(0.28, 1.4, smoothstep(5.0, 60.0, dist));
      float minBias = 0.015 * (1.0 + dist * 0.02);
      vec3 rayPos = viewPos + viewNormal * (0.02 * (1.0 + dist * 0.015));
      float shadowHit = 0.0;
      for (int i = 0; i < 8; i++) {
        vec3 p = rayPos + uSunView * ((float(i) + 0.35 + 0.65 * jitterS) * stepLen);
        vec4 clip = uProj * vec4(p, 1.0);
        if (clip.w <= 0.0) break;
        vec2 sUv = (clip.xy / clip.w) * 0.5 + 0.5;
        if (sUv.x <= 0.0 || sUv.x >= 1.0 || sUv.y <= 0.0 || sUv.y >= 1.0) break;
        float sd = texture2D(tDepth, sUv).r;
        if (!isSkyDepth(sd)) {
          float sz = getViewZ(sd);
          float dz = sz - p.z;
          if (dz > minBias && dz < maxThick) {
            shadowHit = max(shadowHit, 1.0 - float(i) / 8.0);
          }
        }
      }
      float csFade = (1.0 - smoothstep(55.0, 130.0, dist)) * smoothstep(0.05, 0.25, NdotL);
      cs = 1.0 - shadowHit * 0.42 * csFade;
    }
  }

  gl_FragColor = vec4(ao, cs, clamp(dist / 250.0, 0.0, 1.0), 1.0);
}
