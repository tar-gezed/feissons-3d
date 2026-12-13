import * as T from "three";
import { clamp, mix, smooth, smoother, softPlus, vector, up, inBox } from "../core/utils.js";
import { ground, sampleGrid, terrainGrids } from "../world/grids.js";
import { viewpoints, cameraPose, framedFov, applyCameraPose } from "./camera.js";

export function upperEnvelope(rawFloor) {
  const last = rawFloor.length - 1;
  return Float64Array.from(rawFloor, (_, i) =>
    Math.max(
      rawFloor[Math.max(0, i - 1)],
      rawFloor[i],
      rawFloor[Math.min(last, i + 1)]
    )
  );
}

export function evaluateCubicBSpline(samples, u) {
  const last = samples.length - 1;
  const x = clamp(u) * last;
  const i = Math.min(last - 1, Math.floor(x));
  const f = x - i;
  const f2 = f * f;
  const f3 = f2 * f;
  const p0 = samples[Math.max(0, i - 1)];
  const p1 = samples[i];
  const p2 = samples[Math.min(last, i + 1)];
  const p3 = samples[Math.min(last, i + 2)];
  return (
    p0 * ((1 - 3 * f + 3 * f2 - f3) / 6) +
    p1 * ((4 - 6 * f2 + 3 * f3) / 6) +
    p2 * ((1 + 3 * f + 3 * f2 - 3 * f3) / 6) +
    p3 * (f3 / 6)
  );
}

export function flightClearance(baseY, floorY, lift, softness = 12) {
  return baseY + softPlus(floorY - baseY, softness) * lift;
}

export function flightSurface(x, z) {
  const groundY = ground(x, z);
  for (const key of ["surfaceVillage", "surfaceCore"]) {
    const grid = terrainGrids.get(key);
    if (grid && inBox(grid.box, x, z)) return Math.max(groundY, sampleGrid(grid, x, z));
  }
  return groundY;
}

export function createFlightController({
  state,
  geo,
  stage,
  viewsDock,
  lighting = null,
  sunDirection = null,
  placeSun = null,
  viewLightingParams = null,
  showViewText = null,
  showViewDetails,
  updateBearing,
  onPoseApplied = null,
  onFlightStart = null,
  invalidate,
  onFinishExploration,
}) {
  const reducedFlightMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const compactFlight = matchMedia("(max-width: 650px), (max-height: 500px)");

  function startCameraFlight(view, pose) {
    const { camera } = state;
    const from = camera.position.clone();
    const startDistance = from.distanceTo(state.viewTarget);
    const endDistance = pose.position.distanceTo(pose.target);
    const startFov = camera.fov;
    const startNear = camera.near;
    const startRotation = camera.quaternion.clone();
    const startDirection = camera.getWorldDirection(new T.Vector3());
    const endDirection = pose.target.clone().sub(pose.position).normalize();
    const yaw = (v) => Math.atan2(v.x, -v.z);
    const pitch = (v) => Math.atan2(-v.y, Math.hypot(v.x, v.z));
    const firstPitch = pitch(startDirection);
    const lastPitch = pitch(endDirection);
    const firstYaw = yaw(startDirection);
    const yawDelta = Math.atan2(Math.sin(yaw(endDirection) - firstYaw), Math.cos(yaw(endDirection) - firstYaw));
    const dx = pose.position.x - from.x;
    const dz = pose.position.z - from.z;
    const span = Math.hypot(dx, dz);
    const bend = clamp(span * 0.11, 0, 90) * (yawDelta < 0 ? -1 : 1);
    const lateral = span > 1 ? vector(-dz / span, 0, dx / span) : vector(0, 0, 0);
    const point = new T.Vector3();
    function track(t) {
      return point.lerpVectors(from, pose.position, t).addScaledVector(lateral, bend * Math.sin(Math.PI * t) ** 2);
    }
    const FLOOR_SAMPLES = 32;
    const rawFloor = new Float64Array(FLOOR_SAMPLES + 1);
    for (let i = 0; i <= FLOOR_SAMPLES; i++) {
      const p = track(i / FLOOR_SAMPLES);
      rawFloor[i] = flightSurface(p.x, p.z);
    }
    const envFloor = upperEnvelope(rawFloor);
    const splineFloor = (u) => evaluateCubicBSpline(envFloor, u);
    let ridge = -Infinity;
    for (let i = 0; i <= 64; i++) {
      const p = track(i / 64);
      ridge = Math.max(ridge, flightSurface(p.x, p.z));
    }
    const mobile = compactFlight.matches;
    const height = Math.max(ridge + clamp(104 + span * 0.38, 118, 620), from.y + 35, pose.position.y + 35);
    const duration = clamp((mobile ? 2080 : 2410) + Math.sqrt(span) * 24 + Math.abs(yawDelta) * 85, 2000, mobile ? 3000 : 3470);
    const heading = new T.Vector3();
    const cameraUp = new T.Vector3();
    const levelUp = new T.Vector3();
    const rollAxis = new T.Vector3();
    function roll(direction, vertical) {
      levelUp.copy(up).addScaledVector(direction, -up.dot(direction)).normalize();
      cameraUp.copy(vertical).addScaledVector(direction, -vertical.dot(direction)).normalize();
      return Math.atan2(direction.dot(rollAxis.crossVectors(levelUp, cameraUp)), levelUp.dot(cameraUp));
    }
    const firstRoll = roll(startDirection, vector(0, 1, 0).applyQuaternion(startRotation));
    const lastRoll = roll(endDirection, pose.up);
    const rollDelta = Math.atan2(Math.sin(lastRoll - firstRoll), Math.cos(lastRoll - firstRoll));
    const aerialPitch = Math.max(firstPitch, lastPitch, mix(0.76, 0.99, smooth(0, 400, span)));
    const lookPoint = new T.Vector3();
    const startHemi = lighting?.hemi?.intensity ?? 0.94;
    const startFill = lighting?.fill?.intensity ?? 0.18;
    const startBias = lighting?.sun?.shadow?.normalBias ?? 0.14;
    const endLight = viewLightingParams ? viewLightingParams(view) : null;
    const progressButton = [...viewsDock.children].find((button) => button.dataset.view === view.id) || null;
    const flight = {
      view,
      pose,
      duration,
      elapsed: 0,
      lastNow: null,
      progressButton,
      textShown: false,
      sunPlaced: false,
      arrived: false,
      endLight,
      frame(t) {
        const u = smoother(0, 1, t);
        const lift = Math.sin(Math.PI * u);
        camera.position.copy(track(u));
        camera.position.y = mix(camera.position.y, height, lift);
        // C2 upper-envelope B-spline floor + softPlus clearance keeps endpoints exact and arcs silky smooth.
        const floor = splineFloor(u) + 12;
        camera.position.y = flightClearance(camera.position.y, floor, lift, 12);

        // Continuous yaw, pitch, roll, orbitDistance, fov, and near along the single drone arc.
        const azimuth = firstYaw + yawDelta * u;
        const tilt = mix(mix(firstPitch, lastPitch, u), aerialPitch, lift);
        heading.set(Math.sin(azimuth) * Math.cos(tilt), -Math.sin(tilt), -Math.cos(azimuth) * Math.cos(tilt));
        camera.up.copy(up).applyAxisAngle(heading, firstRoll + rollDelta * u);
        camera.lookAt(lookPoint.copy(camera.position).add(heading));
        const orbitDistance = mix(mix(startDistance, endDistance, u), clamp((height - floor + 12) * 1.3, 10, 1400), lift);
        state.viewTarget.copy(camera.position).addScaledVector(heading, Math.max(0.1, orbitDistance));
        const endFov = framedFov(pose.fov, camera.aspect);
        camera.fov = mix(mix(startFov, endFov, u), framedFov(mobile ? 55 : 53, camera.aspect), lift * 0.74);
        camera.near = mix(startNear, pose.near, u);
        camera.updateProjectionMatrix();
        if (lighting && endLight) {
          lighting.hemi.intensity = mix(startHemi, endLight.hemiIntensity, u);
          lighting.fill.intensity = mix(startFill, endLight.fillIntensity, u);
          lighting.sun.shadow.normalBias = mix(startBias, endLight.normalBias, u);
        }
        progressButton?.style.setProperty("--flight-progress", t.toFixed(3));
        if (t >= 0.8 && !flight.textShown) {
          flight.textShown = true;
          if (showViewText) showViewText(view);
          else showViewDetails(view, pose.target);
          stage.classList.add("is-arriving");
        }
        let sunPlacedThisFrame = false;
        if (t >= 0.94 && !flight.sunPlaced) {
          flight.sunPlaced = true;
          flight.arrived = true;
          if (lighting && endLight && placeSun && sunDirection) {
            placeSun(lighting, pose.target, endLight.half, sunDirection);
            sunPlacedThisFrame = true;
          } else if (!showViewText) {
            // Legacy fallback if showViewText not provided
          }
        }
        return sunPlacedThisFrame;
      },
    };
    state.cameraFlight?.progressButton?.style.removeProperty("--flight-progress");
    state.cameraFlight = flight;
    stage.classList.add("is-flying");
    stage.classList.remove("is-arriving");
    progressButton?.style.setProperty("--flight-progress", "0");
    onFlightStart?.(pose.position);
  }

  function stopCameraFlight(land = false, showDetails = true) {
    if (!state.cameraFlight) return;
    const { view, pose, textShown, sunPlaced, endLight, progressButton } = state.cameraFlight;
    state.cameraFlight = null;
    if (land) {
      applyCameraPose(state, { ...pose, fov: framedFov(pose.fov, state.camera.aspect) });
      onPoseApplied?.(state.camera);
    }
    if (showDetails) {
      if (!textShown) (showViewText ?? showViewDetails)(view, pose.target);
      if (!sunPlaced) {
        if (lighting && endLight && placeSun && sunDirection) {
          placeSun(lighting, pose.target, endLight.half, sunDirection);
          lighting.sun.shadow.normalBias = endLight.normalBias;
          lighting.hemi.intensity = endLight.hemiIntensity;
          lighting.fill.intensity = endLight.fillIntensity;
        } else {
          showViewDetails(view, pose.target);
        }
      } else if (lighting && endLight) {
        lighting.sun.shadow.normalBias = endLight.normalBias;
        lighting.hemi.intensity = endLight.hemiIntensity;
        lighting.fill.intensity = endLight.fillIntensity;
      }
    }
    stage.classList.remove("is-flying", "is-arriving");
    progressButton?.style.removeProperty("--flight-progress");
  }

  function setView(id, { animate = false } = {}) {
    const view = viewpoints.find((v) => v.id === id) || viewpoints[0];
    if (animate && state.cameraFlight?.view === view) return;
    const previous = state.activeView;
    onFinishExploration?.();
    const pose = cameraPose(view, geo);
    const canFly = animate && previous && previous !== view && state.viewTarget && !reducedFlightMotion.matches;
    if (!canFly) stopCameraFlight(false, false);
    state.activeView = view;
    state.camera.far = 120000;
    for (const button of viewsDock.children) {
      const selected = button.dataset.view === view.id;
      button.setAttribute("aria-pressed", String(selected));
      if (selected && viewsDock.clientWidth) {
        const bounds = viewsDock.getBoundingClientRect();
        const item = button.getBoundingClientRect();
        if (item.left < bounds.left + 5) viewsDock.scrollLeft += item.left - bounds.left - 5;
        else if (item.right > bounds.right - 5) viewsDock.scrollLeft += item.right - bounds.right + 5;
      }
    }
    if (canFly) startCameraFlight(view, pose);
    else {
      applyCameraPose(state, { ...pose, fov: framedFov(pose.fov, state.camera.aspect) });
      showViewDetails(view, pose.target);
      updateBearing(state.camera);
      onPoseApplied?.(state.camera);
    }
    invalidate();
  }

  return {
    startCameraFlight,
    stopCameraFlight,
    setView,
    reducedFlightMotion,
  };
}
