import * as T from "three";
import vertex from "../shaders/post.vert.glsl?raw";
import thresholdFragment from "../shaders/postThreshold.frag.glsl?raw";
import blurFragment from "../shaders/postBlur.frag.glsl?raw";
import finalFragment from "../shaders/postFinal.frag.glsl?raw";

export function makePostProcessing({ renderer, scene, camera, sky, quality = null }) {
  const halfFloat = renderer.extensions.has("EXT_color_buffer_float");
  const opts = {
    type: halfFloat ? T.HalfFloatType : T.UnsignedByteType,
    format: T.RGBAFormat,
    depthBuffer: true,
  };
  // A reversed depth buffer only gains precision with floating-point depth (DEPTH_COMPONENT32F).
  // The logarithmic fallback keeps the default 24-bit depth renderbuffer.
  const reversedDepth = renderer.state.buffers.depth.getReversed();
  const image = new T.WebGLRenderTarget(
    1,
    1,
    reversedDepth ? { ...opts, depthTexture: new T.DepthTexture(1, 1, T.FloatType) } : opts
  );
  const gl = renderer.getContext();
  const depthAttachment = [gl.DEPTH_ATTACHMENT];
  const glowA = new T.WebGLRenderTarget(1, 1, { ...opts, depthBuffer: false });
  const glowB = glowA.clone();
  const world = new T.Scene();
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const fullscreen = new T.Mesh(new T.PlaneGeometry(2, 2), new T.MeshBasicMaterial());
  fullscreen.frustumCulled = false;
  world.add(fullscreen);

  // Dynamic resolution: while the camera moves the scene fills only the lower-left part of the
  // full-size target (no reallocation), and the passes below read that part. uvMax stops linear
  // filtering at the last rendered texel centre, as clamp-to-edge does at full scale.
  const uvScale = { value: new T.Vector2(1, 1) };
  const uvMax = { value: new T.Vector2(1, 1) };
  const threshold = new T.ShaderMaterial({
    uniforms: { inputTex: { value: image.texture }, threshold: { value: 1.65 }, uvScale, uvMax },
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
      resolution: { value: new T.Vector2(1, 1) },
      exposure: { value: 0.84 },
      dof: { value: 0.17 },
      uvScale,
      uvMax,
    },
    vertexShader: vertex,
    fragmentShader: finalFragment,
  });

  function pass(mat, target) {
    fullscreen.material = mat;
    renderer.setRenderTarget(target);
    renderer.render(world, cam);
  }

  return {
    image,
    final,
    quality,
    scale: 1,
    warmup() {
      const promises = [];
      for (const [mat, tgt] of [
        [threshold, glowA],
        [blur, glowB],
        [final, null],
      ]) {
        fullscreen.material = mat;
        renderer.setRenderTarget(tgt);
        if (renderer.compileAsync) promises.push(renderer.compileAsync(world, cam));
        else renderer.compile(world, cam);
      }
      renderer.setRenderTarget(null);
      return Promise.all(promises);
    },
    resize(w, h) {
      image.setSize(w, h);
      glowA.setSize(Math.max(1, Math.ceil(w / 4)), Math.max(1, Math.ceil(h / 4)));
      glowB.setSize(glowA.width, glowA.height);
      final.uniforms.resolution.value.set(w, h);
    },
    render(renderCamera = camera, target = null) {
      sky.position.copy(renderCamera.position);
      const late = sky.userData.late(renderCamera.position);
      sky.parent.renderOrder = late ? 3 : -1;
      sky.material.depthTest = late;
      const w = image.width;
      const h = image.height;
      const rw = Math.max(1, Math.min(w, Math.round(w * this.scale)));
      const rh = Math.max(1, Math.min(h, Math.round(h * this.scale)));
      image.viewport.set(0, 0, rw, rh);
      image.scissor.set(0, 0, rw, rh);
      image.scissorTest = rw < w || rh < h;
      uvScale.value.set(rw / w, rh / h);
      uvMax.value.set((rw - 0.5) / w, (rh - 0.5) / h);
      renderer.setRenderTarget(image);
      renderer.render(scene, renderCamera);
      // Nothing samples the scene depth afterwards: let tile-based GPUs skip writing it back.
      gl.invalidateFramebuffer(gl.FRAMEBUFFER, depthAttachment);
      pass(threshold, glowA);
      blur.uniforms.inputTex.value = glowA.texture;
      blur.uniforms.stepUV.value.set(1 / glowA.width, 0);
      pass(blur, glowB);
      blur.uniforms.inputTex.value = glowB.texture;
      blur.uniforms.stepUV.value.set(0, 1 / glowA.height);
      pass(blur, glowA);
      pass(final, target);
    },
  };
}
