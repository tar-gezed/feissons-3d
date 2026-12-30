import * as T from "three";

export const byId = (id) => document.getElementById(id);

export const clamp = (value, lower = 0, upper = 1) => Math.min(upper, Math.max(lower, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const smoother = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * t * (10 + t * (-15 + 6 * t));
};
export const softPlus = (d, k = 12) => 0.5 * (d + Math.hypot(d, k));

export const color = (x) => new T.Color(x);
export const vector = (x, y, z) => new T.Vector3(x, y, z);
export const up = vector(0, 1, 0);

export const seedRandom = (initial) => {
  let state = initial >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

export const noise = (x) => {
  const n = Math.sin(x * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};

export const tint = (v) => (typeof v === "number" || typeof v === "string" ? color(v) : v);

export function inBox(b, x, z) {
  return x >= b[0] && z >= b[1] && x <= b[2] && z <= b[3];
}

export function edgeDist(b, x, z) {
  return Math.min(x - b[0], b[2] - x, z - b[1], b[3] - z);
}

export function dropArray() {
  this.array = null;
}

const fallbackYield = () =>
  new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));

// Returns an awaitable checkpoint for long loops: it yields a painted frame once the current
// task has run for more than `budget` ms, and costs a microtask otherwise.
export function timeSlicer(budget = 80) {
  let start = performance.now();
  const nextFrame = window.chargement?.prochaineImage ?? fallbackYield;
  return async () => {
    if (performance.now() - start < budget) return;
    await nextFrame();
    start = performance.now();
  };
}

/** Long work written as a generator that yields between small steps: all of it in a row. */
export function atOnce(steps) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

/** The same, letting the page breathe between two steps (`slice`: a slicer of this file). */
export async function inSlices(steps, slice) {
  let step = steps.next();
  while (!step.done) {
    await slice();
    step = steps.next();
  }
  return step.value;
}

// Non-blocking Stage 2 slicer: keeps CPU slices <= budget ms and pauses heavy Stage 2
// work/commits while an active camera flight is running so early clicks never hitch.
export function createStage2Slicer(cameraState, budget = 4) {
  let start = performance.now();
  const nextFrame = window.chargement?.prochaineImage ?? fallbackYield;
  const waitFrame = () =>
    document.hidden ? new Promise((resolve) => setTimeout(resolve, 50)) : nextFrame();
  return async () => {
    if (cameraState?.cameraFlight) {
      while (cameraState.cameraFlight) {
        await waitFrame();
      }
      start = performance.now();
      return;
    }
    if (performance.now() - start < budget) return;
    await waitFrame();
    start = performance.now();
  };
}
