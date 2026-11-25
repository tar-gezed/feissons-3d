import * as T from "three";
import { byId } from "./utils.js";
import { quality } from "./quality.js";
import { chargement } from "../ui/loading.js";

export const stage = byId("stage");
export const stageGroup = new T.Group();
export const landscape = new T.Group();
export const architecture = new T.Group();
export const foliage = new T.Group();
// Batches lying on the terrain (roads, gravel, earth). They are drawn right after it, see below.
export const groundCover = new T.Group();
export const scene = new T.Scene();

scene.add(stageGroup);
stageGroup.add(landscape, architecture, foliage, groundCover);

// Draw order. three.js sorts opaque objects by the renderOrder of their closest group, then by
// material, then by depth. The terrain has by far the costliest fragment shader: drawing it after
// the buildings and the trees lets the depth test reject the ground they hide (15-30 % of the
// frame on the village views). Only the ground-cover batches can meet the terrain at exactly the
// same depth; they still come after it, so such ties resolve as before and the image is unchanged.
landscape.renderOrder = 1;
groundCover.renderOrder = 2;

// Probe WebGL 2 once and report whether a reversed depth buffer is possible. It needs
// EXT_clip_control; without it the scene keeps the logarithmic depth buffer.
export function probeWebGL() {
  const gl = document.createElement("canvas").getContext("webgl2");
  if (!gl) return null;
  const clipControl = Boolean(gl.getExtension("EXT_clip_control"));
  gl.getExtension("WEBGL_lose_context")?.loseContext();
  return { clipControl };
}

export function setOpaqueSort(renderer) {
  // three.js r179 orders opaque objects that share group, renderOrder and material by projected
  // depth, ascending. With a reversed depth buffer that runs from far to near (fixed upstream in
  // r185): draw them near to far, so the depth test rejects more of the hidden fragments. Only the
  // order of objects changes, never what they draw.
  if (renderer.state.buffers.depth.getReversed()) {
    renderer.setOpaqueSort((a, b) =>
      a.groupOrder !== b.groupOrder
        ? a.groupOrder - b.groupOrder
        : a.renderOrder !== b.renderOrder
          ? a.renderOrder - b.renderOrder
          : a.material.id !== b.material.id
            ? a.material.id - b.material.id
            : a.z !== b.z
              ? b.z - a.z
              : a.id - b.id
    );
  }
}

export function createSceneRenderer(support) {
  // The scene is drawn into the post-processing target, which has its own depth buffer and no
  // multisampling. The canvas only receives the final full-screen pass, so it needs neither
  // MSAA, depth nor a preserved drawing buffer (capture() renders right before reading it).
  // The logarithmic depth buffer writes gl_FragDepth, which disables early depth rejection;
  // a reversed floating-point depth buffer gives the same range without it.
  const createRenderer = (reversed) =>
    new T.WebGLRenderer({
      antialias: false,
      alpha: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      reversedDepthBuffer: reversed,
      logarithmicDepthBuffer: !reversed,
      preserveDrawingBuffer: false,
    });
  let renderer = createRenderer(support.clipControl);
  if (support.clipControl && !renderer.state.buffers.depth.getReversed()) {
    renderer.dispose();
    renderer.forceContextLoss();
    renderer = createRenderer(false);
  }
  renderer.setClearColor(0x8b879b);
  setOpaqueSort(renderer);
  renderer.outputColorSpace = T.LinearSRGBColorSpace;
  renderer.toneMapping = T.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.domElement.setAttribute(
    "aria-label",
    "Feissons-sur-Salins, reconstitué à partir des données géographiques de l’IGN"
  );
  renderer.domElement.tabIndex = 0;
  stage.prepend(renderer.domElement);
  return renderer;
}

// Phones may take the WebGL context back (memory pressure, long background). three.js restores
// its state when the context returns; the scene then needs a new shadow map and a frame. When the
// geometry copies were released (quality.releaseCpuCopies), or when the context does not come back
// within 4 s, the page explains it and offers to reload.
export function watchContextLoss(renderer, getLighting, invalidate) {
  let timer = 0;
  const fail = () => {
    const screen = byId("loading");
    screen.hidden = false;
    screen.classList.remove("is-loaded");
    chargement.erreur(
      "Le navigateur a interrompu l’affichage 3D, souvent faute de mémoire graphique disponible. Rechargez la page pour reprendre la visite."
    );
  };
  renderer.domElement.addEventListener("webglcontextlost", () => {
    clearTimeout(timer);
    if (quality.releaseCpuCopies) fail();
    else timer = setTimeout(fail, 4000);
  });
  renderer.domElement.addEventListener("webglcontextrestored", () => {
    clearTimeout(timer);
    const lighting = getLighting();
    if (quality.releaseCpuCopies || !lighting) return;
    lighting.sun.shadow.needsUpdate = true;
    invalidate();
  });
}
