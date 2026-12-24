import * as T from "three";
import { FXAAShader } from "three/addons/shaders/FXAAShader.js";
import { SMAAEdgesShader, SMAAWeightsShader, SMAABlendShader } from "three/addons/shaders/SMAAShader.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { sunDirection } from "../world/grids.js";
import {
  disableMultisampledRTT,
  getSmaaLookupUrls,
  isReversedDepth,
  patchShaderSource,
} from "./threeCompat.js";
import vertex from "../shaders/post.vert.glsl?raw";
import thresholdFragment from "../shaders/postThreshold.frag.glsl?raw";
import blurFragment from "../shaders/postBlur.frag.glsl?raw";
import finalFragment from "../shaders/postFinal.frag.glsl?raw";
import gtaoFragment from "../shaders/gtao.frag.glsl?raw";
import taaFragment from "../shaders/taa.frag.glsl?raw";
import aoBlurFragment from "../shaders/aoBlur.frag.glsl?raw";

// Temporal anti-aliasing (aaMode "taa"): frames accumulated once the camera rests, those of them that
// still trust the moving history less than the new frame, and the weight of a new frame in motion.
const TAA_STILL_FRAMES = 48;
const TAA_LEAD_FRAMES = 8;
const TAA_MOTION_ALPHA = 0.11;
const halton = (i, b) => {
  let f = 1;
  let r = 0;
  for (; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b);
  return r;
};

export function makePostProcessing({ renderer, scene, camera, sky, quality = null, onMsaaChange = null, onTemporalFrame = null }) {
  const halfFloat = renderer.extensions.has("EXT_color_buffer_float");
  const opts = {
    type: halfFloat ? T.HalfFloatType : T.UnsignedByteType,
    format: T.RGBAFormat,
    depthBuffer: true,
  };
  const reversedDepth = isReversedDepth(renderer);
  const logDepth = !reversedDepth && renderer.capabilities.logarithmicDepthBuffer;
  const depthMode = reversedDepth ? 0 : logDepth ? 1 : 2;
  const depthType = reversedDepth ? T.FloatType : T.UnsignedIntType;
  const maxSamples = renderer.capabilities.maxSamples || 0;

  let hasGtao = Boolean(quality?.gtaoEnabled);
  let hasCs = Boolean(quality?.contactShadowsEnabled);
  let hasAo = hasGtao || hasCs;
  let stillAa = quality?.aaMode === "msaa4" && maxSamples < 2 ? "smaa" : (quality?.aaMode || "none");
  let motionAa = quality?.motionAaMode || "none";
  const canTaa = halfFloat && !logDepth;
  if (!canTaa) {
    if (stillAa === "taa") stillAa = maxSamples >= 2 ? "msaa4" : "smaa";
    if (motionAa === "taa") motionAa = "smaa";
  }
  const usesTaa = stillAa === "taa" || motionAa === "taa";

  const smaaLookup =
    stillAa === "smaa" || motionAa === "smaa" || stillAa === "msaa4"
      ? getSmaaLookupUrls(SMAAPass)
      : null;
  const usesSmaa = Boolean(smaaLookup);
  if (!usesSmaa) {
    if (stillAa === "smaa") stillAa = "fxaa";
    if (motionAa === "smaa") motionAa = "fxaa";
  }
  const usesPostAa =
    usesSmaa ||
    stillAa === "fxaa" ||
    motionAa === "fxaa" ||
    stillAa === "msaa4";

  const image = new T.WebGLRenderTarget(
    1,
    1,
    reversedDepth || hasAo || usesTaa ? { ...opts, depthTexture: new T.DepthTexture(1, 1, depthType) } : opts
  );
  const imageMsaa =
    stillAa === "msaa4"
      ? new T.WebGLRenderTarget(1, 1, {
          ...opts,
          samples: Math.min(4, maxSamples),
          resolveDepthBuffer: hasAo,
          ...(hasAo ? { depthTexture: new T.DepthTexture(1, 1, depthType) } : {}),
        })
      : null;
  const ldrRT = usesPostAa
    ? new T.WebGLRenderTarget(1, 1, {
        type: T.UnsignedByteType,
        format: T.RGBAFormat,
        depthBuffer: false,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      })
    : null;

  // Two histories, read and written in turn. Without depth: the reprojection uses the frame's.
  const historyRT = usesTaa
    ? [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { ...opts, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }))
    : null;
  const gl = renderer.getContext();
  const depthAttachment = [gl.DEPTH_ATTACHMENT];
  const glowA = new T.WebGLRenderTarget(1, 1, { ...opts, depthBuffer: false });
  const glowB = glowA.clone();
  const aoRawRT = hasAo
    ? new T.WebGLRenderTarget(1, 1, {
        type: T.UnsignedByteType,
        format: T.RGBAFormat,
        depthBuffer: false,
        minFilter: T.LinearFilter,
        magFilter: T.LinearFilter,
      })
    : null;
  const aoBlurRT = hasAo ? aoRawRT.clone() : null;

  const dummyWhiteTex = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, T.RGBAFormat);
  dummyWhiteTex.needsUpdate = true;

  const world = new T.Scene();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fullscreen = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial());
  fullscreen.frustumCulled = false;
  world.add(fullscreen);

  const uvScale = { value: new T.Vector2(1, 1) };
  const uvMax = { value: new T.Vector2(1, 1) };
  const threshold = new T.ShaderMaterial({
    uniforms: { inputTex: { value: image.texture }, threshold: { value: 1.58 }, uvScale, uvMax },
    vertexShader: vertex,
    fragmentShader: thresholdFragment,
  });
  const blur = new T.ShaderMaterial({
    uniforms: { inputTex: { value: glowA.texture }, stepUV: { value: new T.Vector2() } },
    vertexShader: vertex,
    fragmentShader: blurFragment,
  });
  const final = new T.ShaderMaterial({
    uniforms: {
      inputTex: { value: image.texture },
      glowTex: { value: glowA.texture },
      aoTex: { value: dummyWhiteTex },
      resolution: { value: new T.Vector2(1, 1) },
      exposure: { value: 1.98 },
      uAoMix: { value: 0.0 },
      uApplyGrain: { value: 1.0 },
      uSharpen: { value: 0.0 },
      uvScale,
      uvMax,
    },
    vertexShader: vertex,
    fragmentShader: finalFragment,
  });
  const taaMat = usesTaa
    ? new T.ShaderMaterial({
        defines: reversedDepth ? { REVERSED_DEPTH: 1 } : {},
        uniforms: {
          inputTex: { value: image.texture },
          tDepth: { value: image.depthTexture },
          tHistory: { value: null },
          aoTex: { value: dummyWhiteTex },
          uReproject: { value: new T.Matrix4() },
          uJitterUv: { value: new T.Vector2() },
          uvScale: { value: new T.Vector2(1, 1) },
          uvMax: { value: new T.Vector2(1, 1) },
          uInputSize: { value: new T.Vector2(1, 1) },
          uHistorySize: { value: new T.Vector2(1, 1) },
          uAlpha: { value: 1 },
          uMotion: { value: TAA_MOTION_ALPHA },
          uClip: { value: 1 },
          uAoMix: { value: 0 },
          uDepthW: { value: new T.Vector2() },
        },
        vertexShader: vertex,
        fragmentShader: taaFragment,
      })
    : null;
  const taa = {
    index: 0, // position in the jitter sequence
    still: 0, // frames accumulated since the camera rests
    write: 0, // history written next
    valid: false,
    viewProjection: new T.Matrix4(),
    previous: new T.Matrix4(),
    projection: new T.Matrix4(),
    projectionInverse: new T.Matrix4(),
  };

  const gtaoMat = hasAo
    ? new T.ShaderMaterial({
        defines: { DEPTH_MODE: depthMode },
        uniforms: {
          tDepth: { value: image.depthTexture },
          uProj: { value: new T.Matrix4() },
          uResolution: { value: new T.Vector2(1, 1) },
          uNear: { value: camera.near },
          uFar: { value: camera.far },
          uSunView: { value: new T.Vector3(0, 1, 0) },
          uGtaoEnabled: { value: hasGtao ? 1.0 : 0.0 },
          uCsEnabled: { value: hasCs ? 1.0 : 0.0 },
        },
        vertexShader: vertex,
        fragmentShader: gtaoFragment,
      })
    : null;
  const aoBlurMat = hasAo
    ? new T.ShaderMaterial({
        uniforms: {
          aoTex: { value: aoRawRT.texture },
          texelSize: { value: new T.Vector2(1, 1) },
        },
        vertexShader: vertex,
        fragmentShader: aoBlurFragment,
      })
    : null;

  let fxaaMat = null;
  if (ldrRT) {
    const fxaaUniforms = T.UniformsUtils.clone(FXAAShader.uniforms);
    fxaaUniforms.tDiffuse.value = ldrRT.texture;
    fxaaMat = new T.ShaderMaterial({
      uniforms: fxaaUniforms,
      vertexShader: FXAAShader.vertexShader,
      fragmentShader: patchShaderSource(
        FXAAShader.fragmentShader,
        "gl_FragColor = ApplyFXAA( tDiffuse, resolution.xy, vUv );",
        [
          "vec4 fxaaOut = ApplyFXAA( tDiffuse, resolution.xy, vUv );",
          "float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.009;",
          "gl_FragColor = vec4(clamp(fxaaOut.rgb + grain, 0.0, 1.0), 1.0);",
        ].join("\n"),
        "FXAAShader"
      ),
    });
  }

  let smaaEdgesRT = null;
  let smaaWeightsRT = null;
  let smaaEdgesMat = null;
  let smaaWeightsMat = null;
  let smaaBlendMat = null;
  let smaaAreaImg = null;
  let smaaSearchImg = null;
  let smaaAreaTex = null;
  let smaaSearchTex = null;
  if (usesSmaa) {
    const smaaOpts = {
      type: halfFloat ? T.HalfFloatType : T.UnsignedByteType,
      format: T.RGBAFormat,
      depthBuffer: false,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
    };
    smaaEdgesRT = new T.WebGLRenderTarget(1, 1, smaaOpts);
    smaaWeightsRT = new T.WebGLRenderTarget(1, 1, smaaOpts);

    smaaAreaImg = new Image();
    smaaAreaImg.src = smaaLookup.areaUrl;
    smaaAreaTex = new T.Texture(smaaAreaImg);
    smaaAreaTex.minFilter = T.LinearFilter;
    smaaAreaTex.generateMipmaps = false;
    smaaAreaTex.flipY = false;
    smaaAreaImg.onload = () => {
      smaaAreaTex.needsUpdate = true;
    };

    smaaSearchImg = new Image();
    smaaSearchImg.src = smaaLookup.searchUrl;
    smaaSearchTex = new T.Texture(smaaSearchImg);
    smaaSearchTex.minFilter = T.NearestFilter;
    smaaSearchTex.magFilter = T.NearestFilter;
    smaaSearchTex.generateMipmaps = false;
    smaaSearchTex.flipY = false;
    smaaSearchImg.onload = () => {
      smaaSearchTex.needsUpdate = true;
    };

    const edgesUniforms = T.UniformsUtils.clone(SMAAEdgesShader.uniforms);
    edgesUniforms.tDiffuse.value = ldrRT.texture;
    smaaEdgesMat = new T.ShaderMaterial({
      defines: { ...SMAAEdgesShader.defines },
      uniforms: edgesUniforms,
      vertexShader: SMAAEdgesShader.vertexShader,
      fragmentShader: SMAAEdgesShader.fragmentShader,
    });

    const weightsUniforms = T.UniformsUtils.clone(SMAAWeightsShader.uniforms);
    weightsUniforms.tDiffuse.value = smaaEdgesRT.texture;
    weightsUniforms.tArea.value = smaaAreaTex;
    weightsUniforms.tSearch.value = smaaSearchTex;
    smaaWeightsMat = new T.ShaderMaterial({
      defines: { ...SMAAWeightsShader.defines },
      uniforms: weightsUniforms,
      vertexShader: SMAAWeightsShader.vertexShader,
      fragmentShader: SMAAWeightsShader.fragmentShader,
    });

    const blendUniforms = T.UniformsUtils.clone(SMAABlendShader.uniforms);
    blendUniforms.tDiffuse.value = smaaWeightsRT.texture;
    blendUniforms.tColor.value = ldrRT.texture;
    smaaBlendMat = new T.ShaderMaterial({
      uniforms: blendUniforms,
      vertexShader: SMAABlendShader.vertexShader,
      fragmentShader: patchShaderSource(
        SMAABlendShader.fragmentShader,
        "gl_FragColor = SMAANeighborhoodBlendingPS( vUv, vOffset, tColor, tDiffuse );",
        [
          "vec4 smaaOut = SMAANeighborhoodBlendingPS( vUv, vOffset, tColor, tDiffuse );",
          "float grain = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.009;",
          "gl_FragColor = vec4(clamp(smaaOut.rgb + grain, 0.0, 1.0), 1.0);",
        ].join("\n"),
        "SMAABlendShader"
      ),
    });
  }

  const sunViewVec = new T.Vector3();
  const savedClearColor = new T.Color();
  const AO_FADE_MS = 140;
  let aoFade = 0.0;
  let aoLastTime = 0;

  function resolveAaMode(wanted) {
    if (wanted === "taa") {
      if (taaMat) return "taa";
      wanted = "smaa";
    }
    if (wanted === "msaa4") {
      if (imageMsaa && maxSamples >= 2) return "msaa4";
      return smaaBlendMat ? "smaa" : fxaaMat ? "fxaa" : "none";
    }
    if (wanted === "smaa") {
      return smaaBlendMat ? "smaa" : fxaaMat ? "fxaa" : "none";
    }
    if (wanted === "fxaa") {
      return fxaaMat ? "fxaa" : "none";
    }
    return "none";
  }

  function syncQuality(nextQuality = quality) {
    if (!nextQuality) return;
    hasGtao = Boolean(nextQuality.gtaoEnabled) && Boolean(gtaoMat);
    hasCs = Boolean(nextQuality.contactShadowsEnabled) && Boolean(gtaoMat);
    hasAo = hasGtao || hasCs;
    stillAa = resolveAaMode(nextQuality.aaMode || "none");
    motionAa = resolveAaMode(nextQuality.motionAaMode || "none");
    if (gtaoMat) {
      gtaoMat.uniforms.uGtaoEnabled.value = hasGtao ? 1.0 : 0.0;
      gtaoMat.uniforms.uCsEnabled.value = hasCs ? 1.0 : 0.0;
    }
    if (!hasAo) {
      aoFade = 0.0;
      aoLastTime = 0;
    }
  }

  syncQuality(quality);

  function pass(mat, target) {
    fullscreen.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(world, cam);
  }

  // The bright parts of `texture`, blurred, in glowA.
  function glow(texture) {
    threshold.uniforms.inputTex.value = texture;
    pass(threshold, glowA);
    blur.uniforms.inputTex.value = glowA.texture;
    blur.uniforms.stepUV.value.set(1 / glowA.width, 0);
    pass(blur, glowB);
    blur.uniforms.inputTex.value = glowB.texture;
    blur.uniforms.stepUV.value.set(0, 1 / glowA.height);
    pass(blur, glowA);
  }

  return {
    image,
    imageMsaa,
    final,
    quality,
    scale: 1,
    moving: false,
    aoImmediate: false,
    onMsaaChange,
    syncQuality,
    // Renders as many frames as a resting camera accumulates: the finished image, for captures.
    settle(renderCamera = camera, target = null) {
      const frames = stillAa === "taa" ? TAA_STILL_FRAMES : 1;
      for (let i = 0; i < frames; i++) {
        this.aoImmediate = true;
        this.render(renderCamera, target);
      }
    },
    /** To call when the scene changes under a resting camera: the frames gathered so far no longer count. */
    restart() {
      taa.still = 0;
    },
    isSettling() {
      if (stillAa === "taa") return !this.moving && taa.still < TAA_STILL_FRAMES;
      return hasAo && !this.moving && this.scale === 1 && aoFade < 1.0;
    },
    async warmup() {
      if (usesSmaa) {
        await Promise.all([smaaAreaImg.decode(), smaaSearchImg.decode()]);
        smaaAreaTex.needsUpdate = true;
        smaaSearchTex.needsUpdate = true;
        renderer.initTexture(smaaAreaTex);
        renderer.initTexture(smaaSearchTex);
      }
      renderer.initTexture(dummyWhiteTex);
      const passes = [
        [threshold, glowA],
        [blur, glowB],
        [final, ldrRT ?? null],
      ];
      if (taaMat) passes.push([taaMat, historyRT[0]], [final, null]);
      if (gtaoMat) {
        passes.push([gtaoMat, aoRawRT], [aoBlurMat, aoBlurRT]);
      }
      if (usesSmaa) {
        passes.push([smaaEdgesMat, smaaEdgesRT], [smaaWeightsMat, smaaWeightsRT], [smaaBlendMat, null]);
      }
      if (fxaaMat) {
        passes.push([fxaaMat, null]);
      }
      const promises = [];
      for (const [mat, tgt] of passes) {
        fullscreen.material = mat;
        renderer.setRenderTarget(tgt);
        if (renderer.compileAsync) promises.push(renderer.compileAsync(world, cam));
        else renderer.compile(world, cam);
      }
      renderer.setRenderTarget(null);
      return Promise.all(promises);
    },
    resize(w, h) {
      w = Math.max(1, w);
      h = Math.max(1, h);
      image.setSize(w, h);
      for (const rt of historyRT ?? []) rt.setSize(w, h);
      taa.valid = false;
      taa.still = 0;
      imageMsaa?.setSize(w, h);
      ldrRT?.setSize(w, h);
      smaaEdgesRT?.setSize(w, h);
      smaaWeightsRT?.setSize(w, h);
      if (usesSmaa) {
        smaaEdgesMat.uniforms.resolution.value.set(1 / w, 1 / h);
        smaaWeightsMat.uniforms.resolution.value.set(1 / w, 1 / h);
        smaaBlendMat.uniforms.resolution.value.set(1 / w, 1 / h);
      }
      if (fxaaMat) {
        fxaaMat.uniforms.resolution.value.set(1 / w, 1 / h);
      }
      glowA.setSize(Math.max(1, Math.ceil(w / 4)), Math.max(1, Math.ceil(h / 4)));
      glowB.setSize(glowA.width, glowA.height);
      if (gtaoMat) {
        const aw = Math.max(1, Math.ceil(w / 2));
        const ah = Math.max(1, Math.ceil(h / 2));
        aoRawRT.setSize(aw, ah);
        aoBlurRT.setSize(aw, ah);
        gtaoMat.uniforms.uResolution.value.set(w, h);
        aoBlurMat.uniforms.texelSize.value.set(1 / aw, 1 / ah);
      }
      final.uniforms.resolution.value.set(w, h);
    },
    // One frame of the temporal mode: jittered scene, occlusion, resolve, glow, final grade.
    renderTemporal(renderCamera, target) {
      const w = image.width;
      const h = image.height;
      const rw = Math.max(1, Math.min(w, Math.round(w * this.scale)));
      const rh = Math.max(1, Math.min(h, Math.round(h * this.scale)));
      image.viewport.set(0, 0, rw, rh);
      image.scissor.set(0, 0, rw, rh);
      image.scissorTest = rw < w || rh < h;

      renderCamera.updateMatrixWorld();
      taa.projection.copy(renderCamera.projectionMatrix);
      taa.projectionInverse.copy(renderCamera.projectionMatrixInverse);
      taa.viewProjection.multiplyMatrices(taa.projection, renderCamera.matrixWorldInverse);
      const u = taaMat.uniforms;
      // Where this frame's pixels were in the last one (computed in double precision).
      u.uReproject.value.copy(taa.viewProjection).invert().premultiply(taa.previous);
      u.uDepthW.value.set(taa.projection.elements[10], taa.projection.elements[14]);
      const unchanged = taa.valid && taa.previous.equals(taa.viewProjection);
      const resting = !this.moving && this.scale === 1 && unchanged;
      taa.still = resting ? Math.min(taa.still + 1, TAA_STILL_FRAMES) : 0;
      taa.index = (taa.index + 1) % (resting ? TAA_STILL_FRAMES : 16);
      const jx = halton(taa.index + 1, 2) - 0.5;
      const jy = halton(taa.index + 1, 3) - 0.5;
      // Clip-space offset; the third column multiplies z, and w = -z.
      renderCamera.projectionMatrix.elements[8] -= (2 * jx) / rw;
      renderCamera.projectionMatrix.elements[9] -= (2 * jy) / rh;
      renderCamera.projectionMatrixInverse.copy(renderCamera.projectionMatrix).invert();
      this.onTemporalFrame?.(taa.index);
      try {
        renderer.setRenderTarget(image);
        renderer.render(scene, renderCamera);
        if (hasAo) {
          uvScale.value.set(rw / w, rh / h);
          gtaoMat.uniforms.tDepth.value = image.depthTexture;
          gtaoMat.uniforms.uProj.value.copy(renderCamera.projectionMatrix);
          gtaoMat.uniforms.uNear.value = renderCamera.near;
          gtaoMat.uniforms.uFar.value = renderCamera.far;
          sunViewVec.copy(sunDirection).transformDirection(renderCamera.matrixWorldInverse);
          gtaoMat.uniforms.uSunView.value.copy(sunViewVec);
          // The occlusion reads the depth over the whole texture: only at full scale.
          if (this.scale === 1) {
            pass(gtaoMat, aoRawRT);
            pass(aoBlurMat, aoBlurRT);
          }
        }
      } finally {
        renderCamera.projectionMatrix.copy(taa.projection);
        renderCamera.projectionMatrixInverse.copy(taa.projectionInverse);
      }

      const accumulate = resting && taa.still > TAA_LEAD_FRAMES;
      u.uvScale.value.set(rw / w, rh / h);
      u.uvMax.value.set((rw - 0.5) / w, (rh - 0.5) / h);
      u.uJitterUv.value.set(jx / rw, jy / rh);
      u.uInputSize.value.set(w, h);
      u.uHistorySize.value.set(w, h);
      u.tHistory.value = historyRT[1 - taa.write].texture;
      u.uAlpha.value = !taa.valid ? 1 : accumulate ? 1 / taa.still : TAA_MOTION_ALPHA;
      u.uClip.value = accumulate ? 0 : 1;
      u.aoTex.value = hasAo && this.scale === 1 ? aoBlurRT.texture : dummyWhiteTex;
      u.uAoMix.value = hasAo && this.scale === 1 ? 1 : 0;
      const resolved = historyRT[taa.write];
      pass(taaMat, resolved);
      taa.write = 1 - taa.write;
      taa.previous.copy(taa.viewProjection);
      taa.valid = true;

      uvScale.value.set(1, 1);
      uvMax.value.set((w - 0.5) / w, (h - 0.5) / h);
      glow(resolved.texture);
      final.uniforms.inputTex.value = resolved.texture;
      final.uniforms.aoTex.value = dummyWhiteTex;
      final.uniforms.uAoMix.value = 0;
      final.uniforms.uApplyGrain.value = 1;
      final.uniforms.uSharpen.value = 0.55;
      pass(final, target);
      final.uniforms.uSharpen.value = 0;
    },
    onTemporalFrame,
    render(renderCamera = camera, target = null) {
      sky.position.copy(renderCamera.position);
      const late = sky.userData.late(renderCamera.position);
      sky.parent.renderOrder = late ? 3 : -1;
      sky.material.depthTest = late;

      const isStill = !this.moving && this.scale === 1;
      const activeAa = isStill ? stillAa : motionAa;
      const useMsaa = activeAa === "msaa4" && Boolean(imageMsaa);
      this.onMsaaChange?.(useMsaa);
      if (activeAa === "taa") {
        this.renderTemporal(renderCamera, target);
        return;
      }
      taa.valid = false;
      const activeRT = useMsaa ? imageMsaa : image;
      const runAo = isStill && hasAo;

      const w = activeRT.width;
      const h = activeRT.height;
      const rw = useMsaa ? w : Math.max(1, Math.min(w, Math.round(w * this.scale)));
      const rh = useMsaa ? h : Math.max(1, Math.min(h, Math.round(h * this.scale)));
      activeRT.viewport.set(0, 0, rw, rh);
      activeRT.scissor.set(0, 0, rw, rh);
      activeRT.scissorTest = rw < w || rh < h;
      uvScale.value.set(rw / w, rh / h);
      uvMax.value.set((rw - 0.5) / w, (rh - 0.5) / h);

      if (useMsaa && imageMsaa.depthTexture) {
        disableMultisampledRTT(renderer, imageMsaa);
      }
      renderer.setRenderTarget(activeRT);
      renderer.render(scene, renderCamera);
      if (!runAo && activeRT === image) {
        gl.invalidateFramebuffer(gl.FRAMEBUFFER, depthAttachment);
      }

      glow(activeRT.texture);

      if (runAo) {
        gtaoMat.uniforms.tDepth.value = activeRT.depthTexture;
        gtaoMat.uniforms.uProj.value.copy(renderCamera.projectionMatrix);
        gtaoMat.uniforms.uNear.value = renderCamera.near;
        gtaoMat.uniforms.uFar.value = renderCamera.far;
        sunViewVec.copy(sunDirection).transformDirection(renderCamera.matrixWorldInverse);
        gtaoMat.uniforms.uSunView.value.copy(sunViewVec);
        pass(gtaoMat, aoRawRT);
        pass(aoBlurMat, aoBlurRT);
      }

      let aoMix = 0.0;
      if (runAo) {
        const now = performance.now();
        if (this.aoImmediate) {
          aoFade = 1.0;
          aoLastTime = now;
          this.aoImmediate = false;
        } else if (aoLastTime === 0) {
          aoLastTime = now;
          aoFade = 0.0;
        } else {
          const dt = Math.max(0, now - aoLastTime);
          aoLastTime = now;
          aoFade = Math.min(1.0, aoFade + dt / AO_FADE_MS);
        }
        aoMix = aoFade * aoFade * (3.0 - 2.0 * aoFade);
      } else {
        aoFade = 0.0;
        aoLastTime = 0;
      }
      final.uniforms.inputTex.value = activeRT.texture;
      final.uniforms.aoTex.value = runAo ? aoBlurRT.texture : dummyWhiteTex;
      final.uniforms.uAoMix.value = aoMix;

      if (activeAa === "smaa" && smaaBlendMat) {
        final.uniforms.uApplyGrain.value = 0.0;
        pass(final, ldrRT);
        renderer.getClearColor(savedClearColor);
        const savedAlpha = renderer.getClearAlpha();
        renderer.setClearColor(0x000000, 0);
        pass(smaaEdgesMat, smaaEdgesRT);
        pass(smaaWeightsMat, smaaWeightsRT);
        renderer.setClearColor(savedClearColor, savedAlpha);
        pass(smaaBlendMat, target);
      } else if (activeAa === "fxaa" && fxaaMat) {
        final.uniforms.uApplyGrain.value = 0.0;
        pass(final, ldrRT);
        pass(fxaaMat, target);
      } else {
        final.uniforms.uApplyGrain.value = 1.0;
        pass(final, target);
      }
    },
  };
}
