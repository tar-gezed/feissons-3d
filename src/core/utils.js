import * as T from "three";

export const byId = (id) => document.getElementById(id);

export const clamp = (value, lower = 0, upper = 1) => Math.min(upper, Math.max(lower, value));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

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
