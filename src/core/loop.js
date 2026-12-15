import { clamp } from "../core/utils.js";

// Dynamic resolution scaling. Frames rendered while the camera flies, explores, is dragged or
// zoomed use resolution.scale; MOTION_HOLD ms after the last motion a still frame is rendered
// at full resolution. The scale follows the measured frame interval: it drops by 5 % when the
// average interval exceeds 19.5 ms (below about 51 fps) and probes 5 % higher after 90 frames
// at 60 fps or better, within the profile's bounds.
export const MOTION_HOLD = 180;

export function createLoop({
  stage,
  renderer,
  cameraState,
  post,
  quality,
  geo,
  updateTreeLevels,
  stepTreePrewarm = () => 0,
  updateContextBuildings = () => {},
  updateBearing,
  framedFov,
  cameraPose,
  viewpoints,
  governor = null,
  beforeRender = () => {},
  keepAnimating = () => false,
}) {
  const reducedFlightMotion = matchMedia("(prefers-reduced-motion: reduce)");
  // Layout of the stage and of the interface boxes the labels avoid. Reading it in the render
  // loop, after the readout was written, forced a synchronous layout on every frame. It is
  // measured once and re-measured only when one of these elements changes size.
  const stageLayout = { w: 0, h: 0, boxes: null };
  const layoutObserver = new ResizeObserver(() => {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    const stageResized = w !== stageLayout.w || h !== stageLayout.h;
    stageLayout.w = w;
    stageLayout.h = h;
    stageLayout.boxes = null;
    if (stageResized || !cameraState.cameraFlight) invalidate();
  });
  layoutObserver.observe(stage);
  for (const node of document.querySelectorAll(".hero h1,.hero .kicker,.readout,.geography-controls,.top-actions")) {
    layoutObserver.observe(node);
  }

  let controlsReady = false;
  let pendingFrame = 0;
  let autoScheduledNext = false;
  let lastFrameNow = 0;
  let motionUntil = 0;
  let settleTimer = 0;
  let dprMediaQuery = null;
  let onDprChange = null;
  let lastWatchedDpr = typeof window !== "undefined" ? window.devicePixelRatio : 1;
  let applyPointerDrag = () => {};
  let drawGeographicLabels = () => {};
  let advanceExploration = () => false;
  let stopCameraFlight = () => {};

  const resolution = { scale: 1, min: 1, max: 1, last: 0, average: 0, good: 0, cooldown: 0 };

  function markMotion() {
    motionUntil = performance.now() + MOTION_HOLD;
  }

  function adaptResolution(now) {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(invalidate, Math.max(0, motionUntil - performance.now()) + 8);
    if (resolution.last && now - resolution.last < 150) {
      const interval = now - resolution.last;
      resolution.average = resolution.average ? resolution.average * 0.8 + interval * 0.2 : interval;
      if (resolution.cooldown > 0) resolution.cooldown--;
      else if (resolution.average > 19.5 && resolution.scale > resolution.min) {
        resolution.scale = Math.max(resolution.min, resolution.scale - 0.05);
        resolution.cooldown = 8;
        resolution.good = 0;
      } else if (resolution.average < 17.5 && resolution.scale < resolution.max && ++resolution.good >= 90) {
        resolution.scale = Math.min(resolution.max, resolution.scale + 0.05);
        resolution.cooldown = 8;
        resolution.good = 0;
      }
    }
    resolution.last = now;
  }

  function applyResize() {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    stageLayout.w = w;
    stageLayout.h = h;
    stageLayout.boxes = null;
    const dpr = Math.min(devicePixelRatio || 1, quality.pixelRatio);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h);
    // Motion frames never go below quality.motionFloor device pixels per CSS pixel.
    const [start, lowest, highest] = quality.motionScale;
    const floor = Math.min(1, Math.max(lowest, quality.motionFloor / dpr));
    const top = Math.max(floor, highest);
    Object.assign(resolution, {
      min: floor,
      max: top,
      scale: clamp(resolution.initialised ? resolution.scale : start, floor, top),
      initialised: true,
    });
    const { camera } = cameraState;
    camera.aspect = w / h;
    if (cameraState.activeView && !cameraState.cameraFlight && viewpoints.includes(cameraState.activeView)) {
      camera.fov = framedFov(cameraPose(cameraState.activeView, geo).fov, camera.aspect);
    }
    camera.updateProjectionMatrix();
    post.resize(Math.round(w * dpr), Math.round(h * dpr));
  }

  function resize() {
    applyResize();
    invalidate();
  }

  function cleanupDprWatcher() {
    if (dprMediaQuery && onDprChange) {
      if (typeof dprMediaQuery.removeEventListener === "function") {
        dprMediaQuery.removeEventListener("change", onDprChange);
      } else {
        dprMediaQuery.removeListener?.(onDprChange);
      }
    }
    dprMediaQuery = null;
    onDprChange = null;
  }

  function watchDpr() {
    cleanupDprWatcher();
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const dpr = window.devicePixelRatio;
    if (!Number.isFinite(dpr) || dpr <= 0) return;
    lastWatchedDpr = dpr;
    const mql = window.matchMedia(`(resolution: ${dpr}dppx)`);
    onDprChange = () => {
      watchDpr();
      resize();
    };
    dprMediaQuery = mql;
    if (typeof mql.addEventListener === "function") {
      mql.addEventListener("change", onDprChange, { once: true });
    } else {
      mql.addListener?.(onDprChange);
    }
  }
  watchDpr();

  const onVisibilityChange = () => {
    lastFrameNow = 0;
    autoScheduledNext = false;
    governor?.onVisibilityChange?.(typeof document !== "undefined" ? document.hidden : false);
  };
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibilityChange);
  }

  function invalidate(fromLoop = false) {
    if (pendingFrame || !controlsReady) return;
    const isContinuous = Boolean(fromLoop && autoScheduledNext);
    autoScheduledNext = false;
    pendingFrame = requestAnimationFrame((now) => {
      pendingFrame = 0;
      if (
        typeof window !== "undefined" &&
        Number.isFinite(window.devicePixelRatio) &&
        window.devicePixelRatio > 0 &&
        window.devicePixelRatio !== lastWatchedDpr
      ) {
        watchDpr();
        applyResize();
      }
      const intervalMs = lastFrameNow > 0 ? now - lastFrameNow : 0;
      lastFrameNow = now;
      applyPointerDrag();
      const { camera, cameraFlight } = cameraState;
      let isFirstFlightFrame = false;
      let sunPlacedThisFrame = false;
      if (cameraFlight) {
        if (cameraFlight.lastNow == null) {
          cameraFlight.elapsed = 0;
          cameraFlight.lastNow = now;
          isFirstFlightFrame = true;
        } else {
          const dt = clamp(now - cameraFlight.lastNow, 0, 40);
          cameraFlight.lastNow = now;
          cameraFlight.elapsed += dt;
        }
        const t = clamp(cameraFlight.elapsed / cameraFlight.duration);
        if (t === 1 || reducedFlightMotion.matches) {
          const hadSun = Boolean(cameraFlight.sunPlaced);
          stopCameraFlight(true);
          sunPlacedThisFrame = !hadSun;
          if (!reducedFlightMotion.matches) markMotion();
        } else {
          sunPlacedThisFrame = Boolean(cameraFlight.frame(t));
          markMotion();
        }
        updateBearing(camera);
      }
      const exploring = advanceExploration(now);
      camera.updateMatrixWorld();
      const treeBudget = sunPlacedThisFrame ? 0 : cameraState.cameraFlight ? 1 : 2;
      const renderStart = performance.now();
      const { built: builtTrees, pending: pendingTrees } = updateTreeLevels(camera, treeBudget);
      if (cameraState.cameraFlight && !sunPlacedThisFrame && builtTrees === 0) {
        stepTreePrewarm(1);
      }
      updateContextBuildings(camera);
      const moving = Boolean(cameraState.cameraFlight) || exploring || now < motionUntil;
      beforeRender(moving);
      post.moving = moving;
      post.scale = moving ? resolution.scale : 1;
      post.render();
      const renderCpuMs = performance.now() - renderStart;
      if (isFirstFlightFrame && cameraState.cameraFlight === cameraFlight) {
        cameraFlight.lastNow = performance.now();
      }
      if (moving) adaptResolution(now);
      else {
        clearTimeout(settleTimer);
        settleTimer = 0;
        resolution.last = 0;
        resolution.average = 0;
        resolution.good = 0;
        resolution.cooldown = 0;
        resolution.scale = clamp(quality.motionScale[0], resolution.min, resolution.max);
      }
      governor?.recordFrame({
        intervalMs,
        renderCpuMs,
        isContinuous,
        hidden: typeof document !== "undefined" ? document.hidden : false,
      });
      if (!cameraState.cameraFlight) drawGeographicLabels();
      if (cameraState.cameraFlight || exploring || pendingTrees > 0 || post.isSettling?.() || keepAnimating()) {
        autoScheduledNext = true;
        invalidate(true);
      }
    });
  }

  function dispose() {
    cleanupDprWatcher();
    layoutObserver.disconnect();
    if (typeof document !== "undefined") {
      document.removeEventListener("visibilitychange", onVisibilityChange);
    }
    if (pendingFrame) {
      cancelAnimationFrame(pendingFrame);
      pendingFrame = 0;
    }
    clearTimeout(settleTimer);
  }

  return {
    stageLayout,
    resolution,
    markMotion,
    adaptResolution,
    resize,
    invalidate,
    dispose,
    isControlsReady: () => controlsReady,
    setControlsReady: (v) => {
      controlsReady = v;
    },
    setApplyPointerDrag: (fn) => {
      applyPointerDrag = fn;
    },
    setDrawGeographicLabels: (fn) => {
      drawGeographicLabels = fn;
    },
    setAdvanceExploration: (fn) => {
      advanceExploration = fn;
    },
    setStopCameraFlight: (fn) => {
      stopCameraFlight = fn;
    },
  };
}
