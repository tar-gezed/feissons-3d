// Shutters, casements and doors of the houses drawn from their photographs, fitted in the openings of pierceWall().
import { color, mix } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { headOf, wallQuad } from "./openings.js";
import { beam, fixtureBox, plank } from "./primitives.js";

/** Tone of the k-th board of a series, `wide` from the darkest to the lightest. */
export const jitter = (k, wide = 0.2) => 1 - wide / 2 + wide * (((k * 7 + 3) % 11) / 10);
/** Board or iron from `a` to `b`: `width` level, `height` upright, an upright one being square to the axes. */
export const lath = (material, a, b, width, height, shade) => (Math.hypot(a[0] - b[0], a[2] - b[2]) < 1e-3 ? beam(material, a, b, width, shade, false, height) : plank(material, a, b, width, height, shade));

/** Plank of any outline [u, y] with four corners, from depth `back` to depth `front`. */
export function slab(e, points, back, front, shade) {
  const { timber } = getBuildingContext().batches, square = [[0, 0], [1, 0], [1, 1], [0, 1]], turn = e.along[0] * e.normal[1] - e.along[1] * e.normal[0] > 0;
  const quad = (list) => timber.quad(...(turn ? list : list.slice().reverse()), shade, square);
  quad(points.map(([u, y]) => e.at(u, y, front)));
  for (let k = 0; k < 4; k++) { const [p, q] = [points[k], points[(k + 1) % 4]]; quad([e.at(...p, back), e.at(...q, back), e.at(...q, front), e.at(...p, front)]); }
}

/** Leaf of upright planks from `a` to `b`, cut to the arch it closes, two battens across, pintles on the side of the window. */
export function leaf(e, a, b, foot, top, shade, { rise = 0, hinge = 1 } = {}) {
  const w = b - a, n = Math.max(4, Math.round(w / 0.115)), head = (u) => top - rise * ((2 * (u - a)) / w - 1) ** 2;
  for (let k = 0; k < n; k++) {
    const [p, q] = [a + (w * k) / n + 0.003, a + (w * (k + 1)) / n - 0.003], tone = color(shade).multiplyScalar(jitter(k + Math.round(a * 9)));
    if (!rise) { fixtureBox(e, "timber", (p + q) / 2, (foot + top) / 2, 0.055, q - p, top - foot, 0.032, tone); continue; }
    slab(e, [[p, foot], [q, foot], [q, head(q)], [p, head(p)]], 0.039, 0.071, tone);
  }
  const spring = top - rise - 0.09;
  for (const y of [foot + 0.13, spring]) {
    fixtureBox(e, "timber", (a + b) / 2, y, 0.082, w - 0.03, 0.095, 0.024, color(shade).multiplyScalar(0.92));
    fixtureBox(e, "paint", hinge > 0 ? b - 0.06 : a + 0.06, y, 0.099, 0.16, 0.035, 0.008, 0x3a342f);
  }
  fixtureBox(e, "paint", (a + b) / 2, mix(foot, top, 0.5), 0.077, 0.14, 0.03, 0.012, 0x3a342f);
}

/** Casement with small panes at the back of its opening; under an arch the frame stays square and render fills the rest. */
export function casement(e, hole, { columns = 2, rows = 3, shade = 0xcbc7bb, pane = 0x3f484d } = {}) {
  const d = 0.03 - hole.depth, bar = 0.055, { u0, u1, y0 } = hole, top = hole.arch ? hole.y1 - hole.rise : hole.y1, u = (u0 + u1) / 2, y = (y0 + top) / 2, w = u1 - u0, h = top - y0;
  if (hole.arch) {
    const head = headOf(hole);
    for (let i = 1; i < head.length; i++) wallQuad(e, "plaster", [[head[i - 1][0], top], [head[i][0], top], head[i], head[i - 1]].map((p) => [...p, 0.02 - hole.depth]), [u, y, 1], hole.reveal);
  }
  fixtureBox(e, "glass", u, y, d - 0.02, w - 0.04, h - 0.04, 0.012, pane);
  for (const s of [-1, 1]) {
    fixtureBox(e, "paint", u + (s * (w - bar)) / 2, y, d, bar, h, 0.05, shade);
    fixtureBox(e, "paint", u, y + (s * (h - bar)) / 2, d, w - 2 * bar, bar, 0.05, shade);
  }
  for (let k = 1; k < columns; k++) fixtureBox(e, "paint", u - w / 2 + bar + ((w - 2 * bar) * k) / columns, y, d + 0.003, 0.062, h - 2 * bar, 0.05, shade);
  for (let k = 1; k < rows; k++) fixtureBox(e, "paint", u, y0 + bar + ((h - 2 * bar) * k) / rows, d - 0.004, w - 2 * bar, 0.026, 0.036, shade);
}

/** Door of boards framed in a wall: `glazed` has two panes over a panel, `panels` two tall panels over a low one. */
export function door(e, a, b, foot, top, { glazed = false, panels = false, shade = 0xd2c9b6 } = {}) {
  const w = b - a, u = (a + b) / 2, h = top - foot, dark = color(shade).multiplyScalar(0.72), rail = (y, tall, d = 0.05) => fixtureBox(e, "paint", u, foot + y, d, w - 0.12, tall, 0.03, shade);
  for (const s of [-1, 1]) fixtureBox(e, "paint", u + s * (w / 2 - 0.03), foot + h / 2, 0.04, 0.06, h, 0.09, color(shade).multiplyScalar(0.94));
  fixtureBox(e, "paint", u, top - 0.03, 0.04, w - 0.12, 0.06, 0.09, color(shade).multiplyScalar(0.94));
  const inner = w - 0.12, low = 0.02, high = h - 0.06;
  fixtureBox(e, "paint", u, foot + (glazed ? 0.55 : (low + high) / 2), 0.022, inner, glazed ? 1.06 : high - low, 0.03, dark);
  for (const v of [-1, 1]) fixtureBox(e, "paint", u + v * (inner / 2 - 0.05), foot + (low + high) / 2, 0.05, 0.1, high - low, 0.03, shade);
  rail(0.1, 0.16);
  rail(high - 0.05, 0.1);
  const lock = glazed ? 1.1 : panels ? 0.72 : 0.95;
  rail(lock, 0.13);
  fixtureBox(e, "paint", u, foot + (lock + high) / 2, 0.05, 0.07, high - lock - 0.12, 0.03, shade);
  if (glazed) fixtureBox(e, "glass", u, foot + (lock + high) / 2, 0.03, inner - 0.18, high - lock - 0.16, 0.02, 0x424a4e);
  else for (const s of [-1, 1]) fixtureBox(e, "paint", u + (s * (inner - 0.13)) / 4, foot + (lock + high) / 2, 0.036, inner / 2 - 0.19, high - lock - 0.24, 0.024, shade);
  fixtureBox(e, "paint", u, foot + (0.18 + lock) / 2, 0.036, inner - 0.27, lock - 0.34, 0.024, shade);
  fixtureBox(e, "paint", u + (glazed ? -1 : 1) * (inner / 2 - 0.05), foot + 1.0, 0.075, 0.035, 0.15, 0.02, 0x5d5348);
}
