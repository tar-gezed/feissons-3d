// Carved joinery of chalet 84: turned posts, slotted guards, scalloped and wavy boards, shared by its terraces, its gate and its fences.
import * as T from "three";
import { color } from "../../core/utils.js";
import { at } from "../../world/carvedChalet.js";
import { crazyPaving } from "../stonework.js";
import { castSlab } from "../trough.js";
import { beam, fixtureBox, flowerBox, object, sawnBoard } from "../primitives.js";

export const OAK = 0xd58f5e, TURNED = 0xb8703e;

/** Boards from their outline in a unit square; `mirrored`: from its right half. */
export const shape = (points) => sawnBoard(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))));
const mirrored = (right) => shape([...right, ...right.slice().reverse().map(([x, y]) => [-x, y])]);
const steps = (n, f) => Array.from({ length: n + 1 }, (_, k) => f(k / n));
/** Boards of the guard with the flower of its joints, notched boards of the gate, waisted pales of the fence. */
const slotted = mirrored([[0.5, -0.5], [0.5, -0.3], [0.44, -0.24], [0.44, 0.12], [0.3, 0.2], [0.34, 0.29], [0.5, 0.34], [0.5, 0.5]]);
export const notched = mirrored([[0.42, -0.5], [0.42, -0.2], [0.5, -0.13], [0.42, -0.06], [0.42, 0.04], [0.34, 0.12], [0.44, 0.22], [0.44, 0.5]]);
export const pale = mirrored(steps(8, (t) => [0.42 + 0.08 * Math.cos(t * 4 * Math.PI), t - 0.5]));
/** Fascia of deep scallops, rail with one wavy edge under it, plank wavy on both edges. */
export const scallops = shape([[-0.5, 0.5], ...steps(24, (t) => [t - 0.5, -0.18 - 0.32 * Math.abs(Math.sin(t * Math.PI * 3))]), [0.5, 0.5]]);
export const waved = shape([[-0.5, 0.5], ...steps(24, (t) => [t - 0.5, -0.38 + 0.12 * Math.cos(t * 6 * Math.PI)]), [0.5, 0.5]]);
export const crested = shape([[-0.5, -0.5], [0.5, -0.5], ...steps(24, (t) => [0.5 - t, 0.36 - 0.14 * Math.cos(t * 6 * Math.PI)])]);
export const plankWave = shape([...steps(16, (t) => [t - 0.5, -0.44 + 0.06 * Math.sin(t * 5 * Math.PI)]), ...steps(16, (t) => [0.5 - t, 0.44 + 0.06 * Math.sin(t * 7 * Math.PI)])]);

/** Flagstones of the yard and the terrace on the outline `ring` of the house plan, their edge down to `low` on its first `open` sides. */
export function flagged(ring, level, low, open, seed) {
  castSlab((u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, ring, () => level, low, 0xbcb09a, open, false);
  crazyPaving(ring.map(([u, v]) => at(u, v)), level, { size: 0.44, joint: 0.022, tones: [0xc8b89c, 0xbcae96, 0xd0c2a8, 0xb4a890, 0xc4b08e], mortar: 0x9c9482, seed });
}

/** One piece of `form` standing on the line of the edge `e`, from `a` to `b` along it and `low` to `high`. */
export function piece(form, e, a, b, low, high, d, thick, tone) {
  const [x, , z] = e.at((a + b) / 2, 0, d);
  object(form, "timber", x, (low + high) / 2, z, b - a, high - low, thick, e.yaw, tone);
}

/** Turned post: square foot and head, a waist between two rings. */
export function post(e, u, low, high, d, tone, half = 0.055) {
  const h = high - low, p = (t) => e.at(u, low + h * t, d);
  for (const [s, t, r] of [[0, 0.24, 1], [0.24, 0.3, 0.72], [0.3, 0.55, 0.94], [0.55, 0.6, 0.72], [0.6, 0.86, 1], [0.86, 0.9, 0.7], [0.9, 1.04, 0.95]]) beam("timber", p(s), p(t), half * 2 * r, tone);
}

/** Carved guard along `e`: turned posts, broad handrail, slotted boards touching each other and the scalloped fascia that hides the edge of the floor. */
export function carvedGuard(e, from, to, floor, d, { bays = 1, fascia = true, boxes = [], shade = OAK } = {}) {
  const tone = color(shade), bay = (to - from) / bays, n = Math.max(2, Math.round(bay / 0.155));
  for (let k = 0; k < bays; k++) {
    const a = from + bay * k + 0.05, wide = (bay - 0.1) / n;
    for (let i = 0; i < n; i++) piece(slotted, e, a + wide * i + 0.002, a + wide * (i + 1) - 0.002, floor + 0.05, floor + 0.88, d, 0.03, tone.clone().multiplyScalar(0.9 + 0.05 * ((i * 3 + k) % 5)));
    if (fascia) for (let i = 0, m = Math.max(1, Math.round(bay / 0.75)); i < m; i++) piece(scallops, e, from + bay * k + (bay * i) / m, from + bay * k + (bay * (i + 1)) / m, floor - 0.27, floor + 0.05, d + 0.045, 0.03, tone.clone().multiplyScalar(0.94));
  }
  fixtureBox(e, "timber", (from + to) / 2, floor + 0.915, d, to - from + 0.08, 0.07, 0.13, tone);
  for (let k = 0; k <= bays; k++) post(e, from + bay * k, floor - 0.1, floor + 0.88, d + 0.02, color(TURNED));
  for (const u of boxes) flowerBox(e, u, floor + 0.72, d + 0.15, 0.75, [0xd01522, 0xe2502c], { box: TURNED, seed: Math.round(u * 5) });
}
