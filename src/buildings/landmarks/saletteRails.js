// Balustrades of the row « Montée de la Salette »: boards sawn as balusters between turned posts, level or down a stair; black
// iron rail of the corner house, rusted rail of expanded metal on the garden side.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { beam, object, plank } from "../primitives.js";
import { wireMesh } from "../wireMesh.js";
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

/**
 * Black iron rail along `line`, points on the edge of the deck: round bars, every other one with a knob, between a flat top rail and a lower one; stout flat
 * posts bent under the deck, every other one held by a stay on the side of the point `inside` ([x, z]).
 */
export function ironRail(line, shade, { height = 0.98, seat = 0.12, pitch = 0.115, bay = 1.15, inside }) {
  let count = 0;
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], len = span(p, q), n = Math.max(1, Math.round(len / pitch)), posts = Math.max(1, Math.round(len / bay)), way = [(q[0] - p[0]) / len, (q[2] - p[2]) / len];
    const side = Math.sign((inside[0] - p[0]) * -way[1] + (inside[1] - p[2]) * way[0]), inward = ([x, y, z], d, h) => [x - way[1] * side * d, y + h, z + way[0] * side * d];
    plank("paint", between(p, q, 0, height), between(p, q, 1, height), 0.04, 0.014, shade);
    plank("paint", between(p, q, 0, seat), between(p, q, 1, seat), 0.03, 0.014, shade);
    for (let k = 1; k < n; k++) {
      beam("paint", between(p, q, k / n, seat), between(p, q, k / n, height), 0.0075, shade, true);
      if (k % 2) beam("paint", between(p, q, k / n, 0.545), between(p, q, k / n, 0.58), 0.0145, shade, true);
    }
    for (let k = i > 1 ? 1 : 0; k <= posts; k++, count++) {
      const foot = between(p, q, k / posts, 0);
      beam("paint", inward(foot, -0.012, -0.17), inward(foot, -0.012, height), 0.055, shade, false, 0.016);
      beam("paint", inward(foot, -0.012, -0.17), inward(foot, 0.1, -0.17), 0.05, shade, false, 0.014);
      if (count % 2) { beam("paint", inward(foot, 0, 0.62), inward(foot, 0.1, 0.42), 0.03, shade, false, 0.012); beam("paint", inward(foot, 0.1, 0.42), inward(foot, 0.1, 0), 0.03, shade, false, 0.012); }
    }
  }
}

/**
 * Tube rail over framed panels of expanded metal: `posts`, points of the floor; a bay runs from one to the next and the panel follows its slope. `gaps`: bays
 * that keep only their two tubes.
 */
export function meshRail(posts, shade, { height = 0.95, clear = 0.11, gaps = [] } = {}) {
  for (const p of posts) beam("paint", [p[0], p[1] - 0.05, p[2]], [p[0], p[1] + height, p[2]], 0.017, shade, true);
  for (let i = 1; i < posts.length; i++) {
    const [p, q] = [posts[i - 1], posts[i]], len = span(p, q), bar = (t0, h0, t1, h1, r = 0.016) => beam("paint", between(p, q, t0, h0), between(p, q, t1, h1), r * 2, tones(shade, i + t0), false, 0.022);
    beam("paint", between(p, q, 0, height), between(p, q, 1, height), 0.021, shade, true);
    if (gaps.includes(i - 1)) { bar(0, 0.1, 1, 0.1); bar(0, height - 0.13, 1, height - 0.13); continue; }
    const [a, b, low, high] = [clear / len, 1 - clear / len, 0.1, height - 0.13];
    for (const h of [low, high]) bar(a, h, b, h);
    for (const t of [a, b]) bar(t, low, t, high);
    // Links to the posts, pairs of short spacers under the tube.
    for (const h of [0.36, 0.5]) { bar(0, h, a, h, 0.01); bar(b, h, 1, h, 0.01); }
    for (const t of len > 1 ? [0.44, 0.56] : []) bar(t, high, t, height, 0.009);
    wireMesh([a, b].map((t) => { const [x, y, z] = between(p, q, t); return [x, y + low, y + high, z]; }), shade, { cell: [0.1, 0.05], plain: true });
  }
}
