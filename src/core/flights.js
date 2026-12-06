import * as T from "three";
import { clamp, mix, smooth, vector, up, inBox } from "../core/utils.js";
import { ground, sampleGrid, terrainGrids } from "../world/grids.js";
import { viewpoints, cameraPose, framedFov, applyCameraPose } from "./camera.js";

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
  showViewDetails,
  updateBearing,
  onPoseApplied = null,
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
    const progressButton = [...viewsDock.children].find((button) => button.dataset.view === view.id) || null;
    const flight = {
      view,
      pose,
      duration,
      elapsed: 0,
      lastNow: null,
      progressButton,
      arrived: false,
      frame(t) {
        const traverse = smooth(0.17, 0.83, t);
        const lift = t < 0.5 ? smooth(0, 0.48, t) ** 1.65 : smooth(1, 0.52, t) ** 1.65;
        camera.position.copy(track(traverse));
        camera.position.y = mix(camera.position.y, height, lift);
        // Allow the exact low viewpoints at both ends, then clear the surveyed surface.
        const clearance = smooth(0, 0.18, Math.min(t, 1 - t));
        const floor = flightSurface(camera.position.x, camera.position.z) + 12;
        camera.position.y += Math.max(0, floor - camera.position.y) * clearance;

        // Change compass heading once, along the shortest arc; pitch controls the reveal.
        const turn = smooth(0.16, 0.84, t);
        const azimuth = firstYaw + yawDelta * turn;
        const tilt = t < 0.5 ? mix(firstPitch, aerialPitch, smooth(0, 0.44, t)) : mix(lastPitch, aerialPitch, smooth(1, 0.56, t));
        heading.set(Math.sin(azimuth) * Math.cos(tilt), -Math.sin(tilt), -Math.cos(azimuth) * Math.cos(tilt));
        camera.up.copy(up).applyAxisAngle(heading, firstRoll + rollDelta * turn);
        camera.lookAt(lookPoint.copy(camera.position).add(heading));
        const orbitDistance = mix(mix(startDistance, endDistance, turn), clamp((height - floor + 12) * 1.3, 10, 1400), lift);
        state.viewTarget.copy(camera.position).addScaledVector(heading, Math.max(0.1, orbitDistance));
        const endFov = framedFov(pose.fov, camera.aspect);
        camera.fov = mix(mix(startFov, endFov, smooth(0.25, 0.93, t)), framedFov(mobile ? 55 : 53, camera.aspect), lift * 0.74);
        camera.near = mix(startNear, pose.near, smooth(0.7, 0.98, t));
        camera.updateProjectionMatrix();
        progressButton?.style.setProperty("--flight-progress", t.toFixed(3));
        if (t >= 0.8 && !flight.arrived) {
          flight.arrived = true;
          showViewDetails(view, pose.target);
          stage.classList.add("is-arriving");
        }
      },
    };
    state.cameraFlight = flight;
    stage.classList.add("is-flying");
    stage.classList.remove("is-arriving");
    progressButton?.style.setProperty("--flight-progress", "0");
  }

  function stopCameraFlight(land = false, showDetails = true) {
    if (!state.cameraFlight) return;
    const { view, pose, arrived, progressButton } = state.cameraFlight;
    state.cameraFlight = null;
    if (land) {
      applyCameraPose(state, { ...pose, fov: framedFov(pose.fov, state.camera.aspect) });
      onPoseApplied?.(state.camera);
    }
    if (showDetails && !arrived) showViewDetails(view, pose.target);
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
