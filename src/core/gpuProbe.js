// GPU micro-benchmark for the browsers that hide the GPU's name (Brave since 1.93, Safari's
// "Apple GPU", Firefox with resistFingerprinting): without a name there is no score to look up
// (core/gpuTier.js), so the GPU is measured instead, on the scene's own WebGL context, at load.
//
// Two workloads, each a single instanced draw call so that the CPU cost of WebGL calls does not
// count: many small triangles (vertex and rasteriser throughput, the terrain and the trees) and
// full-screen layers of a texture-and-arithmetic shader (fragment throughput). Blending is on so
// that no GPU can skip covered fragments (hidden surface removal on Apple and PowerVR, forward pixel
// kill on Mali). Each workload grows until one batch takes >= TARGET_MS, then the fastest of a few
// batches counts: mobile GPUs raise their clock under load, and the growing phase warms them up.
// The time of a batch is read by waiting for one pixel (readPixels), which ends with the GPU work.
//
// The result is a score on the scale of core/gpuTier.js (≈ 3DMark Time Spy Graphics / 1000),
// interpolated in log space between reference GPUs measured with this very probe.

const TARGET_MS = 14;
const GRID = 192; // vertices per side of the triangle grid: 2 * 191² ≈ 73 k triangles per instance
const GEO_SIZE = 256; // pixels per side of the geometry target
const FILL_SIZE = 512; // pixels per side of the fill target

// Reference GPUs measured with this probe at load: [throughput, score], where throughput
// is probeThroughput() of a probeGpu() result and score the one core/gpuTier.js gives the GPU.
// probeScore() interpolates between them in log space and extrapolates along the end segments.
// The phone runs at load are the ones that count: they are what the app measures. Recalibrate with
// ?bench (machine.probe) on new devices.
//
// Geometry weighs 0.7 and fill 0.3: the scene is mostly geometry-bound on phones (phone-low and
// phone-mid, with 1.5x the pixels, run at the same speed on the Adreno 642L), and the fill rate of
// the Adreno 642L jumps between two levels from one load to another (272-285 or 470-534 Mfrag/s,
// probably the driver's choice of binning mode) while its geometry rate stays within 5 %.
export const PROBE_REFERENCES = [
  // Adreno 642L (Snapdragon 778G, Xiaomi 12 Lite, Chrome 159), five loads with the 600 ms warm-up:
  // 380-445 Mtri/s, 403-534 Mfrag/s, throughput 387-470 (median 444, scores 0.24-0.29).
  [444, 0.27],
  // Adreno 840 (Snapdragon 8 Elite Gen 5, OPPO Find X9 Ultra, Brave 1.93 beta, three loads with
  // the 600 ms warm-up): up to 2460 Mtri/s, 6210 Mfrag/s, throughput 2800-3250 (median 3150).
  [3150, 3],
  // GeForce RTX 4060 Ti (Chrome 159, D3D11): 7200-7700 Mtri/s, 13400-16600 Mfrag/s.
  [9000, 13.4],
];
// A software rasteriser (SwiftShader: 20 Mtri/s, 170 Mfrag/s, throughput 38) scores ~0.03.

/** Weighted throughput of a probeGpu() result, the abscissa of PROBE_REFERENCES. */
export function probeThroughput({ geometry, fill }) {
  return geometry ** 0.7 * fill ** 0.3;
}

const VS_GEO = `#version 300 es
in vec2 p;
uniform float uSeed;
out float vShade;
void main() {
  // A few operations per vertex, like the terrain's displacement and the trees' wind.
  float i = float(gl_InstanceID);
  vec2 q = p * 2.0 - 1.0;
  float h = sin(q.x * 7.0 + i * 0.37 + uSeed) * cos(q.y * 5.0 - i * 0.11) * 0.02;
  vShade = 0.5 + 0.5 * sin(h * 40.0 + q.x);
  gl_Position = vec4(q.x + h, q.y - h, fract(i * 0.618) * 0.5, 1.0);
}`;
const FS_GEO = `#version 300 es
precision mediump float;
in float vShade;
out vec4 o;
void main() { o = vec4(vShade * 0.01, 0.0, 0.0, 0.01); }`;

const VS_FILL = `#version 300 es
out vec2 uv;
void main() {
  // Full-screen triangle, one per instance.
  vec2 v = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  uv = v;
  gl_Position = vec4(v * 2.0 - 1.0, 0.0, 1.0);
}`;
const FS_FILL = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D uTex;
uniform float uSeed;
out vec4 o;
void main() {
  // Four texture reads and some arithmetic per fragment, like the terrain's ground layers.
  vec2 a = uv * 3.1 + uSeed;
  vec3 c = texture(uTex, a).rgb + texture(uTex, a * 1.7 + 0.3).rgb;
  c += texture(uTex, a * 0.37 - 0.1).rgb * texture(uTex, uv * 9.0).rgb;
  float n = 0.0;
  for (int k = 0; k < 6; k++) n += sin(dot(c, vec3(1.3, 2.1, 0.7)) * float(k + 1) + a.x);
  o = vec4(c * 0.002 + n * 0.0005, 0.004);
}`;

function compile(gl, vs, fs) {
  const program = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(`gpu probe: ${log}`);
  }
  return program;
}

function target(gl, size) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { fbo, texture, size };
}

// The context state the probe changes, read before and restored after: the context is shared with
// three.js, whose state cache must stay true (renderer.resetState() would also drop the reversed
// depth set up at creation).
function saveState(gl) {
  const caps = [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST];
  return {
    caps: caps.map((cap) => [cap, gl.isEnabled(cap)]),
    blend: [gl.BLEND_SRC_RGB, gl.BLEND_DST_RGB, gl.BLEND_SRC_ALPHA, gl.BLEND_DST_ALPHA].map((p) => gl.getParameter(p)),
    blendEquation: [gl.getParameter(gl.BLEND_EQUATION_RGB), gl.getParameter(gl.BLEND_EQUATION_ALPHA)],
    colorMask: gl.getParameter(gl.COLOR_WRITEMASK),
    viewport: gl.getParameter(gl.VIEWPORT),
    framebuffer: gl.getParameter(gl.FRAMEBUFFER_BINDING),
    readFramebuffer: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
    program: gl.getParameter(gl.CURRENT_PROGRAM),
    vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
    arrayBuffer: gl.getParameter(gl.ARRAY_BUFFER_BINDING),
    unpackBuffer: gl.getParameter(gl.PIXEL_UNPACK_BUFFER_BINDING),
    activeTexture: gl.getParameter(gl.ACTIVE_TEXTURE),
    texture0: (gl.activeTexture(gl.TEXTURE0), gl.getParameter(gl.TEXTURE_BINDING_2D)),
    unpack: [gl.UNPACK_ALIGNMENT, gl.UNPACK_FLIP_Y_WEBGL, gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL].map((p) => [p, gl.getParameter(p)]),
  };
}

function restoreState(gl, s) {
  for (const [cap, on] of s.caps) (on ? gl.enable : gl.disable).call(gl, cap);
  gl.blendFuncSeparate(...s.blend);
  gl.blendEquationSeparate(...s.blendEquation);
  gl.colorMask(...s.colorMask);
  gl.viewport(...s.viewport);
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.framebuffer);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.readFramebuffer);
  gl.useProgram(s.program);
  gl.bindVertexArray(s.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, s.arrayBuffer);
  gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, s.unpackBuffer);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, s.texture0);
  gl.activeTexture(s.activeTexture);
  for (const [p, v] of s.unpack) gl.pixelStorei(p, v);
}

/**
 * Measures the GPU behind `gl` (a WebGL2 context). Returns { geometry, fill, ms } where geometry
 * is in millions of triangles per second and fill in millions of shaded fragments per second, or
 * null when the probe could not run. The context's state is restored afterwards.
 */
export function probeGpu(gl, { maxMs = 1500, warmupMs = 600 } = {}) {
  if (!gl || typeof gl.drawArraysInstanced !== "function") return null;
  const now = () => performance.now();
  const start = now();
  const pixel = new Uint8Array(4);
  const made = [];
  let saved = null;
  try {
    saved = saveState(gl);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.SCISSOR_TEST);
    gl.disable(gl.STENCIL_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.colorMask(true, true, true, true);

    // Triangle grid.
    const vertices = new Float32Array(GRID * GRID * 2);
    for (let y = 0, i = 0; y < GRID; y++) {
      for (let x = 0; x < GRID; x++, i += 2) {
        vertices[i] = x / (GRID - 1);
        vertices[i + 1] = y / (GRID - 1);
      }
    }
    const indices = new Uint32Array((GRID - 1) * (GRID - 1) * 6);
    for (let y = 0, i = 0; y < GRID - 1; y++) {
      for (let x = 0; x < GRID - 1; x++, i += 6) {
        const a = y * GRID + x;
        indices.set([a, a + 1, a + GRID, a + 1, a + GRID + 1, a + GRID], i);
      }
    }
    const triangles = indices.length / 3;
    const geoProgram = compile(gl, VS_GEO, FS_GEO);
    const fillProgram = compile(gl, VS_FILL, FS_FILL);
    made.push(() => gl.deleteProgram(geoProgram), () => gl.deleteProgram(fillProgram));
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    const vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
    const ibo = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(geoProgram, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);
    made.push(() => gl.deleteVertexArray(vao), () => gl.deleteBuffer(vbo), () => gl.deleteBuffer(ibo));
    const emptyVao = gl.createVertexArray();
    made.push(() => gl.deleteVertexArray(emptyVao));

    // Noise texture for the fill shader.
    const texSize = 256;
    const noise = new Uint8Array(texSize * texSize * 4);
    let seed = 12345;
    for (let i = 0; i < noise.length; i++) {
      seed = (seed * 1103515245 + 12345) >>> 0;
      noise[i] = seed >>> 24;
    }
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, texSize, texSize, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
    made.push(() => gl.deleteTexture(tex));

    const geoTarget = target(gl, GEO_SIZE);
    const fillTarget = target(gl, FILL_SIZE);
    for (const t of [geoTarget, fillTarget]) made.push(() => gl.deleteFramebuffer(t.fbo), () => gl.deleteTexture(t.texture));

    let seedValue = 0;
    const runs = {
      geometry: {
        units: triangles,
        draw(instances) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, geoTarget.fbo);
          gl.viewport(0, 0, GEO_SIZE, GEO_SIZE);
          gl.useProgram(geoProgram);
          gl.uniform1f(gl.getUniformLocation(geoProgram, "uSeed"), (seedValue += 0.1));
          gl.bindVertexArray(vao);
          gl.drawElementsInstanced(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0, instances);
        },
        target: geoTarget,
      },
      fill: {
        units: FILL_SIZE * FILL_SIZE,
        draw(instances) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, fillTarget.fbo);
          gl.viewport(0, 0, FILL_SIZE, FILL_SIZE);
          gl.useProgram(fillProgram);
          gl.uniform1i(gl.getUniformLocation(fillProgram, "uTex"), 0);
          gl.uniform1f(gl.getUniformLocation(fillProgram, "uSeed"), (seedValue += 0.1));
          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.bindVertexArray(emptyVao);
          gl.drawArraysInstanced(gl.TRIANGLES, 0, 3, instances);
        },
        target: fillTarget,
      },
    };

    const batch = (run, instances) => {
      const t0 = now();
      run.draw(instances);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return now() - t0;
    };

    // Sizing: each workload grows until one batch takes >= TARGET_MS. Mobile GPUs start at a low
    // clock and raise it under load (an Adreno 840 measured 0.9 then 2.6 Gtri/s in successive runs),
    // so the GPU is then kept busy for warmupMs (from 600 ms on, longer warm-ups measured no more),
    // and the rates are measured in two alternating rounds, the best batch counting.
    const plan = Object.entries(runs).map(([name, run]) => {
      batch(run, 1); // compiles and uploads
      let instances = 1;
      let ms = batch(run, instances);
      while (ms < TARGET_MS && instances < 1 << 16 && now() - start < maxMs * 0.25) {
        instances *= ms < TARGET_MS / 8 ? 4 : 2;
        ms = batch(run, instances);
      }
      return { name, run, instances, best: ms };
    });
    const warmEnd = now() + warmupMs;
    for (let i = 0; now() < warmEnd && now() - start < maxMs * 0.5; i++) {
      const p = plan[i % plan.length];
      p.best = Math.min(p.best, batch(p.run, p.instances));
    }
    for (let round = 0; round < 2; round++) {
      for (const p of plan) {
        for (let i = 0; i < 3 && now() - start < maxMs; i++) p.best = Math.min(p.best, batch(p.run, p.instances));
      }
    }
    const result = {};
    // Millions of triangles or fragments per second.
    for (const p of plan) result[p.name] = +((p.run.units * p.instances) / p.best / 1000).toFixed(1);
    result.ms = Math.round(now() - start);
    return result;
  } catch (error) {
    console.warn("[gpu probe]", error);
    return null;
  } finally {
    for (const free of made.reverse()) {
      try {
        free();
      } catch {
        // context lost: nothing to free
      }
    }
    try {
      if (saved) restoreState(gl, saved);
    } catch {
      // context lost
    }
  }
}

/** Score (core/gpuTier.js scale) of a probeGpu() result, or null. */
export function probeScore(result, references = PROBE_REFERENCES) {
  if (!result || !(result.geometry > 0) || !(result.fill > 0) || references.length < 2) return null;
  const x = Math.log(probeThroughput(result));
  const points = references.map(([throughput, score]) => [Math.log(throughput), Math.log(score)]).sort((a, b) => a[0] - b[0]);
  let i = 0;
  while (i < points.length - 2 && x > points[i + 1][0]) i++;
  const [[x0, y0], [x1, y1]] = [points[i], points[i + 1]];
  const y = y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
  return +Math.min(60, Math.max(0.02, Math.exp(y))).toFixed(2);
}
