// Pieces placed in the frame of the Maison du Villard (world/villardYard.js): u along the front to the east, v towards the road, h upwards.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { homeAt } from "../../world/villardYard.js";
import { beam, box, plank, segment } from "../primitives.js";

export const YAW = Math.atan2(0.17263, 0.98499), WEST = -3.51, EAST = 6.29, WHITE = 0xe4e4df;
export const DARK = 0x6b4b33, GREY = 0xc9bd9f, FRESH = 0xb86f35, STEEL = 0x6e706e;
export const p3 = (u, v, h) => { const [x, z] = homeAt(u, v); return [x, h, z]; };
export const part = (mat, u, v, h, w, d, high, shade, yaw = 0) => { const [x, z] = homeAt(u, v); box(mat, x, h, z, w, high, d, YAW + yaw, shade); };
export const rod = (mat, a, b, r, shade, round = false, thick = r) => beam(mat, p3(...a), p3(...b), r, shade, round, thick);
/** Board from a to b: its width level, its height upright. */
export const board = (mat, a, b, w, h, shade) => plank(mat, p3(...a), p3(...b), w, h, shade);
export const level = (u, v) => ground(...homeAt(u, v));
/** Edge between two points of the frame, its outside towards (du, dv). */
export function edge(a, b, du, dv) {
  const p = homeAt(...a), q = homeAt(...b), o = [0.98499 * du - 0.17263 * dv, -0.17263 * du - 0.98499 * dv], e = segment(p, q, 1);
  return e.normal[0] * o[0] + e.normal[1] * o[1] > 0 ? e : segment(p, q, -1);
}

/** Guard of three rough planks screwed outside posts, as all around this house. `out`: side of the planks. */
export function guard(from, to, floor, out, { shade = DARK, planks = shade, heights = [0.18, 0.5, 0.84], post = 0.94, posts = null, fresh = [], round = false, shoe = true, pitch = 1.14, toFloor = floor } = {}) {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), n = posts ?? Math.max(1, Math.round(len / pitch)), along = [(to[0] - from[0]) / len, (to[1] - from[1]) / len], side = [along[1] * out, -along[0] * out];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = mix(from[0], to[0], t), v = mix(from[1], to[1], t), low = mix(floor, toFloor, t), tone = color(fresh.includes(i) ? FRESH : shade).multiplyScalar(0.86 + 0.24 * noise(i * 4.1 + from[0]));
    if (round) rod("timber", [u, v, low - 0.1], [u, v, low + post], 0.055, tone, true, 0.055);
    else part("timber", u, v, low + post / 2 + 0.04, 0.085, 0.085, post - 0.08, tone, Math.atan2(along[1], along[0]));
    if (shoe) part("iron", u, v, low + 0.05, 0.1, 0.06, 0.1, STEEL, Math.atan2(along[1], along[0]));
  }
  // Planks as long as three bays, laid end to end.
  for (const [k, h] of heights.entries()) {
    for (let i = (k % 2) * -1; i < n; i += 3) {
      const a = Math.max(0, i) / n, b = Math.min(n, i + 3) / n, lap = 0.06 / len, ends = [Math.max(a === 0 ? -lap : a + 0.004 / len, -lap), Math.min(b === 1 ? 1 + lap : b - 0.004 / len, 1 + lap)];
      const at = (t) => [mix(from[0], to[0], t) + side[0] * 0.065, mix(from[1], to[1], t) + side[1] * 0.065, mix(floor, toFloor, t) + h];
      board("timber", at(ends[0]), at(ends[1]), 0.042, 0.145, color(planks).multiplyScalar(0.82 + 0.34 * noise(i * 3.3 + k * 7.9 + from[1])));
    }
  }
}
