import * as T from "three";
import { byId, clamp, smooth, vector, up } from "../core/utils.js";
import { ground, terrainGrids } from "../world/grids.js";
import { viewpoints } from "./camera.js";
import { iconPaths } from "../ui/chrome.js";

export const freeView = {
  id: "free",
  type: "Exploration du village",
  title: "Caméra libre",
  caption:
    "Glisser pour regarder · Clic droit + glisser pour déplacer la vue · Molette : zoom · Page ↑/↓ : altitude · Maj : accélérer · Échap : revenir",
};

export const freeKeyActions = {
  ArrowUp: "forward",
  ArrowDown: "back",
  ArrowLeft: "left",
  ArrowRight: "right",
  KeyW: "forward",
  KeyS: "back",
  KeyA: "left",
  KeyD: "right",
  z: "forward",
  w: "forward",
  s: "back",
  q: "left",
  a: "left",
  d: "right",
  PageUp: "up",
  PageDown: "down",
};

export function createControls({
  state,
  loop,
  renderer,
  stage,
  views,
  creditsDialog,
  updateBearing,
  showViewDetails,
  stopCameraFlight,
  setView,
}) {
  const desktopCamera = matchMedia("(any-pointer: fine) and (any-hover: hover)");
  const heldCameraKeys = new Map();
  let exploreFrom = null;
  let lastExploreFrame = null;
  let fastExplore = false;
  let dragging = null;
  // Scripted walk (core/bench.js): moves the free camera forward like a held W key until this time,
  // on any device (the keys only move the camera with a mouse; touch screens have no walk keys).
  let walkUntil = 0;

  const exploreDirection = new T.Vector3();
  const exploreOffset = new T.Vector3();
  const explorePosition = new T.Vector3();

  function clearCameraKeys() {
    heldCameraKeys.clear();
    walkUntil = 0;
    lastExploreFrame = null;
    fastExplore = false;
  }

  function finishExploration() {
    clearCameraKeys();
    stage.classList.remove("is-exploring");
    exploreFrom = null;
  }

  function startExploration() {
    if (state.activeView === freeView) return;
    exploreFrom = viewpoints.includes(state.activeView) ? state.activeView.id : "panorama";
    stopCameraFlight(false, false);
    state.activeView = freeView;
    for (const button of views.children) button.setAttribute("aria-pressed", "false");
    stage.classList.add("is-exploring");
    state.camera.near = 0.08;
    state.camera.updateProjectionMatrix();
    const { x, z } = state.camera.position;
    showViewDetails(freeView, vector(x, ground(x, z), z));
  }

  function sceneBlocked() {
    return Boolean(document.querySelector("dialog[open]"));
  }

  function moveFreeCamera(offset) {
    const eye = state.camera.position;
    const [minX, minZ, maxX, maxZ] = terrainGrids.get("far").box;
    const x = clamp(eye.x + offset.x, minX, maxX);
    const z = clamp(eye.z + offset.z, minZ, maxZ);
    const groundBefore = ground(eye.x, eye.z);
    const groundAfter = ground(x, z);
    const clearance = eye.y - groundBefore;
    // Follow small changes in the terrain at walking height; keep altitude while flying.
    const follow = 1 - smooth(3, 14, clearance);
    const y = clamp(eye.y + offset.y + (groundAfter - groundBefore) * follow, groundAfter + 1.55, groundAfter + 2400);
    explorePosition.set(x, y, z);
    state.viewTarget.add(explorePosition.sub(eye));
    eye.add(explorePosition);
    updateBearing(state.camera);
  }

  function advanceExploration(now) {
    const walking = performance.now() < walkUntil;
    if (!heldCameraKeys.size && !walking) {
      lastExploreFrame = null;
      return false;
    }
    if (!walking && (document.hidden || sceneBlocked() || !desktopCamera.matches)) {
      clearCameraKeys();
      return false;
    }
    const dt = lastExploreFrame === null ? 1 / 60 : clamp((now - lastExploreFrame) / 1000, 0, 0.075);
    lastExploreFrame = now;
    const actions = walking ? new Set(["forward"]) : new Set(heldCameraKeys.values());
    const axis = (plus, minus) => Number(actions.has(plus)) - Number(actions.has(minus));
    const forward = axis("forward", "back");
    const side = axis("right", "left");
    const vertical = axis("up", "down");
    if (forward || side || vertical) {
      state.camera.getWorldDirection(exploreDirection);
      const yaw = Math.atan2(exploreDirection.x, -exploreDirection.z);
      const { x, y, z } = state.camera.position;
      const speed = clamp(4.5 + (y - ground(x, z)) * 0.28, 4.5, 95) * 1.5 * (fastExplore ? 2.4 : 1);
      exploreOffset.set(
        forward * Math.sin(yaw) + side * Math.cos(yaw),
        vertical,
        side * Math.sin(yaw) - forward * Math.cos(yaw)
      );
      moveFreeCamera(exploreOffset.normalize().multiplyScalar(speed * dt));
    }
    return true;
  }

  function interaction() {
    for (const v of viewpoints) {
      const b = document.createElement("button");
      b.type = "button";
      b.dataset.view = v.id;
      b.setAttribute("aria-pressed", "false");
      b.innerHTML =
        '<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">' +
        iconPaths[v.icon] +
        "</svg><span><strong>" +
        v.name +
        "</strong><small>" +
        v.sub +
        "</small></span>";
      b.addEventListener("click", () => {
        dragging = null;
        setView(v.id, { animate: true });
      });
      views.append(b);
    }
    byId("sources").addEventListener("click", () => creditsDialog.showModal());
    byId("fullscreen").addEventListener("click", async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await stage.requestFullscreen();
      } catch {
        // Ignore fullscreen rejection (e.g., user gesture or unsupported environment)
      }
    });
    document.addEventListener("keydown", (event) => {
      if (!loop.isControlsReady() || event.defaultPrevented || event.isComposing) return;
      if (
        sceneBlocked() ||
        event.target.closest?.('input,select,textarea,[contenteditable]:not([contenteditable="false"]),[role="textbox"]') ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      const action = Object.hasOwn(freeKeyActions, key)
        ? freeKeyActions[key]
        : Object.hasOwn(freeKeyActions, event.code)
          ? freeKeyActions[event.code]
          : freeKeyActions[event.key];
      if (action && desktopCamera.matches) {
        event.preventDefault();
        if (event.repeat) return;
        if (state.activeView !== freeView) {
          dragging = null;
          startExploration();
        }
        const firstKey = !heldCameraKeys.size;
        heldCameraKeys.set(event.code || key, action);
        fastExplore = event.shiftKey;
        if (firstKey) advanceExploration(performance.now());
        loop.invalidate();
        return;
      }
      if (key === "shift" && heldCameraKeys.size) fastExplore = true;
      if (key === "escape" && state.activeView === freeView) {
        dragging = null;
        setView(exploreFrom || "panorama", { animate: true });
      } else if (key === "escape" && state.cameraFlight) {
        stopCameraFlight(true);
        updateBearing(state.camera);
        loop.invalidate();
      }
      if (/^[1-9]$/.test(key) && !event.repeat) {
        dragging = null;
        setView(viewpoints[Number(key) - 1].id, { animate: true });
      }
      if (key === "h" && !event.repeat) byId("chrome").hidden = !byId("chrome").hidden;
    });
    document.addEventListener("keyup", (event) => {
      heldCameraKeys.delete(event.code || event.key.toLowerCase());
      if (!heldCameraKeys.size) lastExploreFrame = null;
      fastExplore = event.shiftKey;
    });
    window.addEventListener("blur", clearCameraKeys);
    document.addEventListener("visibilitychange", clearCameraKeys);
    desktopCamera.addEventListener("change", clearCameraKeys);

    const canvas = renderer.domElement;
    // Pointers held on the canvas (mouse, pen or fingers) by id, at their latest position. One pointer
    // orbits the view (looks around in the free camera; pans with the right button or Shift). Two
    // fingers pinch to zoom and move together to pan. Each gesture works from the pose at its start;
    // when a finger is added or lifted the gesture restarts from the current pose, without a jump.
    const pointers = new Map();
    const press = (x, y, pan) =>
      state.activeView === freeView && !pan
        ? { look: true, x, y }
        : {
            x,
            y,
            spherical: new T.Spherical().setFromVector3(state.camera.position.clone().sub(state.viewTarget)),
            pan,
            target: state.viewTarget.clone(),
            position: state.camera.position.clone(),
          };
    const pinch = () => {
      const [a, b] = pointers.values();
      return {
        pinch: true,
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        target: state.viewTarget.clone(),
        position: state.camera.position.clone(),
        radius: state.camera.position.distanceTo(state.viewTarget),
      };
    };
    let pendingPointer = false;
    const applyPointerDrag = () => {
      const moved = pendingPointer;
      pendingPointer = false;
      if (!moved || !dragging || !pointers.size) return;
      loop.markMotion();
      const { camera, viewTarget } = state;
      if (dragging.pinch) {
        const [a, b] = pointers.values();
        if (!b) return;
        // Pan like the right-button drag, then set the distance to the target in proportion to the
        // change of finger spread, within the wheel's limits.
        const dx = ((a.x + b.x) / 2 - dragging.x) / loop.stageLayout.w;
        const dy = ((a.y + b.y) / 2 - dragging.y) / loop.stageLayout.h;
        const right = vector(1, 0, 0).applyQuaternion(camera.quaternion);
        const forward = vector(0, 1, 0).applyQuaternion(camera.quaternion);
        const offset = right.multiplyScalar(-dx * dragging.radius * 1.4).add(forward.multiplyScalar(dy * dragging.radius));
        viewTarget.copy(dragging.target).add(offset);
        const span = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
        const distance = clamp((dragging.radius * dragging.span) / span, state.activeView.id === "stone" ? 0.65 : 3, 9000);
        camera.position.copy(dragging.position).sub(dragging.target).setLength(distance).add(viewTarget);
        camera.lookAt(viewTarget);
        camera.updateMatrixWorld();
        updateBearing(camera);
        return;
      }
      const [{ x: clientX, y: clientY }] = pointers.values();
      const dx = (clientX - dragging.x) / loop.stageLayout.w;
      const dy = (clientY - dragging.y) / loop.stageLayout.h;
      if (dragging.look) {
        if (state.activeView !== freeView) {
          dragging = null;
          return;
        }
        dragging.x = clientX;
        dragging.y = clientY;
        camera.getWorldDirection(exploreDirection);
        const yaw = Math.atan2(exploreDirection.x, -exploreDirection.z) + dx * 3.5;
        const pitch = clamp(Math.asin(exploreDirection.y) - dy * 2.5, -1.53, 1.53);
        const distance = Math.max(1, camera.position.distanceTo(viewTarget));
        exploreDirection.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
        viewTarget.copy(camera.position).addScaledVector(exploreDirection, distance);
        camera.up.copy(up);
      } else if (dragging.pan) {
        const right = vector(1, 0, 0).applyQuaternion(camera.quaternion);
        const forward = vector(0, 1, 0).applyQuaternion(camera.quaternion);
        const distance = dragging.spherical.radius;
        const offset = right.multiplyScalar(-dx * distance * 1.4).add(forward.multiplyScalar(dy * distance));
        camera.position.copy(dragging.position).add(offset);
        viewTarget.copy(dragging.target).add(offset);
      } else {
        const spherical = dragging.spherical.clone();
        spherical.theta -= dx * 4.1;
        spherical.phi = clamp(spherical.phi + dy * 2.8, 0.12, Math.PI * 0.74);
        camera.position.copy(viewTarget).add(new T.Vector3().setFromSpherical(spherical));
      }
      camera.lookAt(viewTarget);
      camera.updateMatrixWorld();
      updateBearing(camera);
    };
    loop.setApplyPointerDrag(applyPointerDrag);

    canvas.addEventListener("pointerdown", (event) => {
      stopCameraFlight();
      loop.invalidate();
      const pan = event.button === 2 || event.shiftKey;
      if (state.activeView === freeView && !pan && event.button !== 0) return;
      if (pendingPointer) applyPointerDrag();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      canvas.setPointerCapture(event.pointerId);
      if (pointers.size === 1) dragging = press(event.clientX, event.clientY, pan);
      else if (pointers.size === 2) dragging = pinch();
    });
    canvas.addEventListener("pointermove", (event) => {
      const pointer = pointers.get(event.pointerId);
      if (!pointer) return;
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      if (!dragging) return;
      pendingPointer = true;
      loop.invalidate();
    });
    const end = (event) => {
      if (!pointers.has(event.pointerId)) return;
      if (pendingPointer) applyPointerDrag();
      pointers.delete(event.pointerId);
      if (!pointers.size) dragging = null;
      else if (dragging) {
        const [first] = pointers.values();
        dragging = pointers.size === 1 ? press(first.x, first.y, false) : pinch();
      }
      loop.invalidate();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        if (sceneBlocked()) return;
        stopCameraFlight();
        loop.markMotion();
        const { camera, viewTarget } = state;
        const diff = camera.position.clone().sub(viewTarget);
        const dist = clamp(diff.length() * Math.exp(event.deltaY * 0.0011), state.activeView.id === "stone" ? 0.65 : 3, 9000);
        camera.position.copy(viewTarget).add(diff.normalize().multiplyScalar(dist));
        camera.lookAt(viewTarget);
        camera.updateMatrixWorld();
        updateBearing(camera);
        loop.invalidate();
      },
      { passive: false }
    );
    window.addEventListener("resize", loop.resize);
  }

  /** Walks the free camera forward for `ms` (the speed of a held W key); resolves when done. */
  function walkForward(ms) {
    startExploration();
    walkUntil = performance.now() + ms;
    lastExploreFrame = null;
    loop.invalidate();
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  return {
    clearCameraKeys,
    walkForward,
    finishExploration,
    startExploration,
    advanceExploration,
    interaction,
  };
}
