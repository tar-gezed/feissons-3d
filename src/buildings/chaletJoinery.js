// Joinery shared by the chalets drawn from the photographs of December 2026: openings lined with boards, folded shutters, guards of sawn boards, purlin
// ends, scalloped verges, chimneys under their double cap.
import * as T from "three";
import { color, mix, noise } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { closedShutters } from "./facades/helpers.js";
import { all, houseKit } from "./houseKit.js";
import { wood } from "./landmarks/bendFarm.js";
import { reshape } from "./landmarks/heartChalet.js";
import { beam, box, fixtureBox, object, openGlazing, plank, sawnBoard, segment } from "./primitives.js";
import { skyward } from "./roofFittings.js";

const OAK = color(0xb8783c).multiplyScalar(1.35);

/** Board from its outline [[x, y], …] in a unit square; `mirrored`: from its right half [[y, x], …], top to foot. */
export const sawnShape = (ring) => new T.Shape(ring.map((p) => new T.Vector2(...p)));
export const mirrored = (half) => [...half, ...half.map(([y, x]) => [y, -x]).reverse()].map(([y, x]) => [x, y]);
/** Five teeth of a scalloped edge. */
export function teeth() {
  const tips = Array.from({ length: 5 }, (_, k) => k).flatMap((k) => [[-0.5 + k / 5, -0.2], [-0.5 + (k + 0.2) / 5, -0.4], [-0.5 + (k + 0.5) / 5, -0.5], [-0.5 + (k + 0.8) / 5, -0.4]]);
  return sawnBoard(sawnShape([[-0.5, 0.5], ...tips, [0.5, -0.2], [0.5, 0.5]]));
}
/** End of a purlin, rounded off under the verge. */
export const swanEnd = () => sawnBoard(sawnShape([[-0.5, 0.5], [0.5, 0.5], [0.44, 0.1], [0.2, -0.3], [-0.12, -0.5], [-0.5, -0.5]]));

/** Length of verge board whose lower edge runs in two shallow waves. */
export const waveBoard = () => sawnBoard(sawnShape([...Array.from({ length: 13 }, (_, k) => [0.5 - k / 12, -0.36 - 0.14 * Math.cos((k / 12) * 4 * Math.PI)]), [-0.5, 0.5], [0.5, 0.5]]));

/** Scalloped board from `a` to `b`, both on its upper edge; `piece`: board of `teeth()`. */
export function scallops(piece, a, b, high, shade) {
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(run / 0.6)), yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]), slope = (b[1] - a[1]) / run;
  for (let k = 0; k < n; k++) {
    const [x, y, z] = [0, 1, 2].map((i) => mix(a[i], b[i], (k + 0.5) / n));
    reshape(() => object(piece, "timber", x, y - high / 2, z, run / n, high, 0.024, yaw, wood(shade, k)), ({ p }, i) => { p[3 * i + 1] += slope * ((p[3 * i] - x) * Math.cos(yaw) - (p[3 * i + 2] - z) * Math.sin(yaw)); });
  }
}

/** Folding shutters, Z brace on each leaf; `low`: top of the first leaf, cut under the slope of the roof. */
export function leaves(e, a, b, foot, top, shade, { off = 0, sides = [-1, 1], brace = 1, low = top, wide = (b - a) / 2 } = {}) {
  for (const s of sides) {
    const c = (s < 0 ? a : b) + s * (0.03 + wide / 2), head = s < 0 ? low : top, h = (head - foot) / brace;
    closedShutters(e, c, (foot + head) / 2, wide, head - foot, shade, { leaves: 1, off });
    for (let k = 0; k < brace; k++) beam("timber", e.at(c + s * (wide / 2 - 0.07), foot + h * (k + 0.21), 0.088 + off), e.at(c - s * (wide / 2 - 0.07), foot + h * (k + 0.79), 0.088 + off), 0.07, shade, false, 0.028);
  }
}

/**
 * Openings lined with boards, their window at the back of the wall. `list`: [from, to, foot, head] in metres along the wall; `stack(u)`: bands of the wall
 * beside them. Gives the bands to kit.wall; `lined` draws the reveals and the windows.
 */
export function pierced(list, ends, stack) {
  const cuts = [...new Set([...ends, ...list.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
  return cuts.map((end, k) => {
    const mid = ((k ? cuts[k - 1] : 0) + end) / 2, skin = stack(mid), bands = [];
    let from = 0;
    for (const [, , foot, head] of list.filter(([a, b]) => mid > a && mid < b).sort((p, q) => p[2] - q[2])) {
      bands.push(...skin.filter(([level]) => level > from && level < foot), [foot, ...skin.find(([level]) => level >= foot).slice(1)], [head, null]);
      from = head;
    }
    return [end, [...bands, ...skin.filter(([level]) => level > from)]];
  });
}

/** Reveals and window of an opening left by `pierced`; `lights`: windows side by side, `out`: how far the boards of the wall stand before it. */
export function lined(e, [a, b, foot, head], shade, { deep = 0.24, door = false, out = 0.03, frame = OAK, lights = 1 } = {}) {
  const at = (u, d) => e.at(u, 0, d), local = houseKit((u, d) => { const [x, , z] = at(u, d); return [x, z]; }), lid = () => head + 0.05, skin = all([99, "timber", shade]), low = { foot };
  const back = segment([at(a, -deep)[0], at(a, -deep)[2]], [at(b, -deep)[0], at(b, -deep)[2]], 1), away = back.normal[0] * e.normal[0] + back.normal[1] * e.normal[1] > 0 ? 1 : -1;
  const inner = local.wall([a, -deep], [b, -deep], away, lid, skin, low), part = (b - a) / lights;
  for (let k = 0; k < lights; k++) openGlazing(inner, part * (k + 0.5), (foot + head) / 2 + (door ? -0.02 : 0), part - (lights > 1 ? 0.09 : 0.13), head - foot - (door ? 0.08 : 0.13), frame, door);
  for (const [u, toward] of [[a, 1], [b, -1]]) {
    const side = segment([at(u, -deep)[0], at(u, -deep)[2]], [at(u, out)[0], at(u, out)[2]], 1), turn = Math.sign((side.normal[0] * e.along[0] + side.normal[1] * e.along[1]) * toward);
    local.wall([u, -deep], [u, out], turn, lid, skin, low);
  }
  plank("timber", e.at(a, head + 0.012, (out - deep) / 2), e.at(b, head + 0.012, (out - deep) / 2), deep + out, 0.024, shade);
  if (!door) plank("timber", e.at(a, foot - 0.012, (out - deep) / 2), e.at(b, foot - 0.012, (out - deep) / 2), deep + out + 0.03, 0.024, shade);
}

/** Flat sheet between four corners. */
export function flatSheet(corners, shade, material = "paint") {
  const batch = getBuildingContext().batches[material], [a, b, c, d] = skyward(corners), tone = color(shade), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  batch.tri(a, b, c, tone, [uv[0], uv[1], uv[2]]);
  batch.tri(a, c, d, tone, [uv[0], uv[2], uv[3]]);
}

/**
 * Guard along `e`: boards from `foot` to `top` before two rails, a flat handrail, posts at `posts`. `piece`: sawn board, or null for straight ones, `wide` by
 * `pitch`; `under`: level where the posts stop below the floor.
 */
export function boardGuard(e, { from = 0, to = e.len, top, foot, rails, posts, piece = null, wide, pitch, shade, rail = shade, post = shade, under = foot, d = 0, size = 0.085 }) {
  const n = Math.max(1, Math.round((to - from) / pitch)), step = (to - from) / n;
  for (let k = 0; k < n; k++) {
    const u = from + step * (k + 0.5), tone = wood(shade, k * 3 + Math.floor(k / 5));
    if (piece) { const [x, , z] = e.at(u, 0, d + 0.03); object(piece, "timber", x, (foot + top) / 2, z, wide, top - foot, 0.026, e.yaw, tone); } else fixtureBox(e, "timber", u, (foot + top) / 2, d + 0.03, wide, top - foot, 0.026, tone);
  }
  for (const [k, y] of rails.entries()) beam("timber", e.at(from, y, d - 0.008), e.at(to, y, d - 0.008), 0.05, wood(post, k), false, 0.085);
  fixtureBox(e, "timber", (from + to) / 2, top + 0.022, d + 0.005, to - from + 0.1, 0.044, 0.15, rail);
  for (const [k, u] of posts.entries()) beam("timber", e.at(u, under, d - 0.075), e.at(u, top, d - 0.075), size, wood(post, k + 1));
}

/** Vertical boards of a side of `planSides`, one in two laid over its neighbours (`lap`), old ones uneven (`wear`), `out` before the wall; `holes`: { a, b, y0, y1 }; `low`: level or function. */
export function lappedBoards(f, a, b, low, high, shade, { pitch = 0.172, holes = [], lap = true, wear = null, out = 0, batch = "freshTimber" } = {}) {
  const n = Math.round((b - a) / pitch), wide = (b - a) / n;
  for (let k = 0; k < n; k++) {
    const t = a + wide * (k + 0.5), over = lap && k % 2, w = over ? wide * 1.12 : wide * (lap ? 0.99 : 0.965), tone = wear ? color(shade).multiplyScalar(0.66 + 0.62 * noise(k * 6.29 + a * 3.7)) : color(shade).multiplyScalar(0.86 + 0.26 * noise(k * 5.3 + a));
    const sloped = typeof low === "function", top = high(t) + (wear || sloped ? 0 : 0.03), cut = holes.filter((h) => t + w / 2 > h.a + 0.004 && t - w / 2 < h.b - 0.004).sort((p, q) => p.y0 - q.y0);
    let y = sloped ? low(t) : low - (wear ? 0.05 * noise(k * 2.9) : 0);
    for (const h of [...cut, { y0: top }]) {
      const put = (p, q, y0, y1) => { if (q - p > 0.012 && y1 - y0 > 0.03) f.put(batch, (p + q) / 2, (y0 + y1) / 2, out + (over ? 0.046 : 0.024), q - p, y1 - y0, 0.026, tone); }, [p, q] = [t - w / 2, t + w / 2];
      put(p, q, y, h.y0);
      // What is left of the board beside an opening.
      if (h.y1 !== undefined) { put(p, h.a, h.y0, h.y1); put(h.b, q, h.y0, h.y1); y = h.y1; }
    }
  }
}

/** Concrete chimney: `caps` slabs on short legs one above the other, the last one with a blunt point. */
export function cappedStack([x, z], foot, top, [w, d], yaw, shade, caps = 2) {
  const cap = color(shade).multiplyScalar(0.62), base = top - 0.06 - caps * 0.14, put = (y, sx, sy, sz, tone, dx = 0, dz = 0) => box("paint", x + dx * Math.cos(yaw) + dz * Math.sin(yaw), y, z - dx * Math.sin(yaw) + dz * Math.cos(yaw), sx, sy, sz, yaw, tone);
  box("plaster", x, (foot + base) / 2, z, w, base - foot, d, yaw, shade);
  put(base + 0.03, w + 0.14, 0.06, d + 0.14, cap);
  for (let k = 0; k < caps; k++) {
    const y = base + 0.06 + 0.14 * k;
    for (const a of [-1, 1]) for (const b of [-1, 1]) put(y + 0.045, 0.07, 0.09, 0.07, cap, a * (w / 2 - 0.05), b * (d / 2 - 0.05));
    put(y + 0.115, w + (k + 1 < caps ? 0.1 : 0.2), 0.05, d + (k + 1 < caps ? 0.1 : 0.2), cap);
  }
  put(top + 0.01, w * 0.62, 0.05, d * 0.62, cap);
}
