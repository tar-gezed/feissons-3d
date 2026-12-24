// Balustrades of the row « Montée de la Salette »: boards sawn as balusters between turned posts, level or down a stair, and the
// thin bars of the two old galleries over the road.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { beam, object } from "../primitives.js";
import { tones } from "./saletteRoofs.js";

const between = (p, q, t, h = 0) => [mix(p[0], q[0], t), mix(p[1], q[1], t) + h, mix(p[2], q[2], t)];
const span = (p, q) => Math.hypot(q[0] - p[0], q[2] - p[2]);
const yawOf = (p, q) => -Math.atan2(q[2] - p[2], q[0] - p[0]);

/** Boards `board` on two rails from p to q, both at the level of the floor. */
export function boardRail(board, p, q, shade, { height = 1, foot = 0.12, width = 0.16, pitch = 0.175, seed = 0, cap = 0.13 } = {}) {
  const len = span(p, q), n = Math.max(1, Math.round(len / pitch)), yaw = yawOf(p, q), high = height - foot - 0.06;
  for (let k = 0; k < n; k++) {
    const [x, y, z] = between(p, q, (k + 0.5) / n, foot + high / 2);
    object(board, "timber", x, y, z, width, high, 0.032, yaw, color(shade).multiplyScalar(0.82 + 0.34 * (((k * 7 + seed) % 11) / 10)));
  }
  beam("timber", between(p, q, 0, height - 0.025), between(p, q, 1, height - 0.025), cap, shade, false, 0.05);
  // Rail behind the boards, on the side of the floor.
  beam("timber", between(p, q, 0, foot + 0.13), between(p, q, 1, foot + 0.13), 0.05, shade, false, 0.07);
}

/** Square post cut in rounded blocks, from `low` below the floor to its cap. */
export function turnedPost([x, y, z], shade, yaw, { height = 1.06, low = 0.14, wide = 0.13 } = {}) {
  object(postGeometry(), "timber", x, y + (height - low) / 2, z, wide, height + low, wide, yaw, shade);
}

let post = null;
/** Four faces of a post whose profile swells into blocks, in a unit box. */
function postGeometry() {
  if (post) return post;
  const profile = [[0.4, -0.5], [0.52, -0.47], [0.52, -0.39], [0.42, -0.36]];
  for (let k = 0; k < 4; k++) { const y = -0.36 + k * 0.19; profile.push([0.5, y + 0.03], [0.55, y + 0.07], [0.55, y + 0.115], [0.5, y + 0.155], [0.42, y + 0.185]); }
  profile.push([0.5, 0.425], [0.58, 0.45], [0.58, 0.5]);
  const position = [], uv = [];
  for (let side = 0; side < 4; side++) {
    const c = Math.cos((side * Math.PI) / 2), s = Math.sin((side * Math.PI) / 2), at = (r, y, w) => [c * w * r + s * r, y, -s * w * r + c * r];
    for (let k = 1; k < profile.length; k++) {
      const [r0, y0] = profile[k - 1], [r1, y1] = profile[k], q = [at(r0, y0, -1), at(r0, y0, 1), at(r1, y1, 1), at(r1, y1, -1)], t = [[5, y0], [5.13, y0], [5.13, y1], [5, y1]];
      for (const i of [0, 1, 2, 0, 2, 3]) { position.push(...q[i]); uv.push(...t[i]); }
    }
    // Quarter of the cap.
    position.push(0, 0.5, 0, ...at(0.58, 0.5, -1), ...at(0.58, 0.5, 1));
    uv.push(5, 5, 5, 5.1, 5.1, 5.1);
  }
  post = new T.BufferGeometry();
  post.setAttribute("position", new T.Float32BufferAttribute(position, 3));
  post.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  post.computeVertexNormals();
  return post;
}

/** Thin round bars under a pole, stout posts every `bay` metres. */
export function barRail(p, q, shade, { height = 0.86, pitch = 0.125, bar = 0.011, pole = 0.045, bay = 0 } = {}) {
  const len = span(p, q), n = Math.max(1, Math.round(len / pitch));
  beam("timber", between(p, q, 0, height), between(p, q, 1, height), pole, tones(shade, 1), true);
  beam("timber", between(p, q, 0, 0.07), between(p, q, 1, 0.07), 0.035, tones(shade, 2), true);
  for (let k = 0; k <= n; k++) beam("iron", between(p, q, k / n, 0.02), between(p, q, k / n, height), bar, 0x5f5148, true);
  if (bay) for (let k = 0, m = Math.round(len / bay); k <= m; k++) beam("timber", between(p, q, k / m, -0.12), between(p, q, k / m, height + 0.05), 0.045, tones(shade, k + 3), true);
}

/** Expanded metal in a painted frame. */
export function meshRail(p, q, shade, { height = 0.9 } = {}) {
  const len = span(p, q), panels = Math.max(1, Math.round(len / 1.35));
  for (const h of [0.07, height]) beam("paint", between(p, q, 0, h), between(p, q, 1, h), h > 0.5 ? 0.028 : 0.02, shade, true);
  for (let k = 0; k <= panels; k++) beam("paint", between(p, q, k / panels, 0), between(p, q, k / panels, height), 0.022, shade, true);
  const step = 0.1, n = Math.round(len / step), high = height - 0.14, run = Math.min(0.9, (high * 0.95) / len);
  for (const way of [1, -1]) for (let k = -Math.ceil(run * n); k < n; k++) {
    // One diagonal of the mesh, cut at both ends of the panel.
    const t0 = k / n, a = Math.max(0, t0), b = Math.min(1, t0 + run);
    if (b - a < 0.004) continue;
    const y = (t) => 0.09 + (high * (t - t0)) / run, flip = (t) => (way > 0 ? t : 1 - t);
    beam("paint", between(p, q, flip(a), y(a)), between(p, q, flip(b), y(b)), 0.0035, shade, true);
  }
}
