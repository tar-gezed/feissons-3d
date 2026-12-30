// The four sides of a building drawn in its own plan, their openings given as places of that plan, and the joinery that
// goes on them: roller shutters, cover strips, strap hinges, sawn guards, stone arches.
import * as T from "three";
import { color, mix, noise } from "../core/utils.js";
import { closedShutters } from "./facades/helpers.js";
import { headOf, pierceWall, wallQuad } from "./openings.js";
import { beam, fixtureBox, object, sawnBoard, segment } from "./primitives.js";

/** Side of the building: `map` turns the plan into metres along the edge `e`, `back` the reverse. Openings are given in the plan, `a`, `b` along the side. */
const face = (e, map, back) => ({
  e, map,
  /** Wall of one material from `a` to `b` between two levels or functions of the place; `cuts`: where the roof turns; `tint(t, y)`: colour of each place of an old render. */
  panel(mat, a, b, low, high, shade, holes = [], cuts = [], tint = null) {
    const level = (f) => (typeof f === "function" ? (t) => f(back(t)) : () => f), order = (p, q) => [map(p), map(q)].sort((s, t) => s - t), [from, to] = order(a, b);
    const openings = holes.map((h) => { const [u0, u1] = order(h.a, h.b); return { ...h, u0, u1, reveal: color(h.reveal ?? shade), arch: Array.isArray(h.arch) ? h.arch.map(([u, y]) => [map(u), y]).sort((p, q) => p[0] - q[0]) : h.arch }; });
    pierceWall(e, mat, { from, to, low: level(low), high: level(high), cuts: cuts.map(map), shade: color(shade), openings, tint: tint && ((u, y) => tint(back(u), y)) });
  },
  /** Box centred at `a`, `y`, its middle `d` in front of the wall. */
  put: (mat, a, y, d, sx, sy, sz, shade) => fixtureBox(e, mat, map(a), y, d, sx, sy, sz, shade),
  point: (a, y, d) => e.at(map(a), y, d),
});

/**
 * Sides of a plan `at(u, v)`, u from west to east. `across`: [west, east] bounds of u, `along`: [north, south] bounds of v, which
 * may grow either way; they only set where the edges start. south(v) is the wall facing south at that v, east(u) the one facing east.
 */
export function planSides(at, { across: [w, e], along: [n, s] }) {
  const side = (a, b, orient) => segment(at(...a), at(...b), orient), way = Math.sign(s - n);
  const lengthwise = (v, orient) => face(side([w, v], [e, v], orient), (u) => u - w, (t) => t + w);
  const crosswise = (u, orient) => face(side([u, n], [u, s], orient), (v) => way * (v - n), (t) => n + way * t);
  return { side, south: (v) => lengthwise(v, -1), north: (v) => lengthwise(v, 1), east: (u) => crosswise(u, 1), west: (u) => crosswise(u, -1) };
}

/** Slatted shutter rolled down in its opening, under its box. */
export function roller(f, a, b, foot, top, shade, box = null) {
  const rows = Math.round((top - foot) / 0.085), u = (a + b) / 2, w = b - a;
  f.put("paint", u, (foot + top) / 2, -0.085, w, top - foot, 0.02, color(shade).multiplyScalar(0.72));
  for (let k = 0; k < rows; k++) f.put("paint", u, mix(foot, top, (k + 0.5) / rows), -0.066, w - 0.02, 0.07, 0.022, color(shade).multiplyScalar(0.95 + 0.08 * noise(k * 5.1)));
  if (box !== null) f.put("paint", u, top + 0.095, 0.07, w + 0.16, 0.19, 0.17, box);
}

/** Boards with a cover strip on each joint, as far as the roof or a level. */
export function battens(f, a, b, low, high, shade, pitch = 0.235, holes = [], wide = 0.055, batch = "timber") {
  const n = Math.round((b - a) / pitch), level = (h, t) => (typeof h === "function" ? h(t) : h);
  for (let k = 0; k <= n; k++) {
    const t = mix(a + 0.03, b - 0.03, k / n), tone = color(shade).multiplyScalar(0.8 + 0.34 * noise(k * 3.7 + a)), y0 = level(low, t), y1 = level(high, t) - 0.02;
    const hole = holes.find((h) => t > h.a - wide / 2 - 0.0025 && t < h.b + wide / 2 + 0.0025);
    for (const [p, q] of hole ? [[y0, hole.y0], [hole.y1, y1]] : [[y0, y1]]) if (q - p > 0.05) f.put(batch, t, (p + q) / 2, 0.014, wide, q - p, 0.028, tone);
  }
}

/** Garage door of `n` upright planks at the back of the opening `h`, on a dark panel that closes their joints. */
export function plankDoor(f, h, shade, n) {
  const y = (h.y0 + h.y1) / 2, w = (h.b - h.a) / n;
  f.put("paint", (h.a + h.b) / 2, y, -0.105, h.b - h.a, h.y1 - h.y0, 0.02, 0x1d1713);
  for (let k = 0; k < n; k++) f.put("timber", h.a + w * (k + 0.5), y, -0.08, w - 0.008, h.y1 - h.y0, 0.05, color(shade).multiplyScalar(0.9 + 0.05 * ((k * 5) % 5)));
}

/** Closed shutters with their long strap hinges, in the plane of the boards. */
export function shutters(f, a, b, foot, top, shade, leaves = 2) {
  closedShutters(f.e, f.map((a + b) / 2), (foot + top) / 2, b - a, top - foot, shade, { leaves });
  const leaf = (b - a) / leaves;
  for (let k = 0; k < leaves; k++) for (const y of [foot + 0.14, top - 0.14]) f.put("iron", a + leaf * (k + 0.5) + (k % 2 ? 0.05 : -0.05), y, 0.081, leaf * 0.82, 0.035, 0.012, 0x24211f);
}

/** Sawn board from its right half [x, y], in a unit square. */
export function sawn(right) {
  const s = new T.Shape();
  s.moveTo(...right[0]);
  for (const p of right.slice(1)) s.lineTo(...p);
  for (const [x, y] of right.slice().reverse()) if (x > 0) s.lineTo(-x, y);
  s.closePath();
  return sawnBoard(s, 1);
}

/** Rail along (u, v) points of the plan `at`, outside on their right: sawn boards on two rails, a hand rail, posts. */
export function carvedGuard(at, points, foot, top, board, { width, pitch, wood, rail, bays = 1.8, seed = 0 }) {
  const tone = color(wood), upright = ([x, z], y) => [x, y, z];
  for (let i = 1; i < points.length; i++) {
    const e = segment(at(...points[i - 1]), at(...points[i]), -1), parts = Math.max(1, Math.round(e.len / bays)), n = Math.max(1, Math.round(e.len / parts / pitch));
    for (let b = 0; b < parts; b++) {
      for (let k = 0; k < n; k++) {
        const j = b * n + k, [x, , z] = e.at((e.len * (b + (k + 0.5) / n)) / parts, 0, 0.03);
        object(board, "timber", x, (foot + top) / 2, z, width, top - foot, 0.028, e.yaw, color(wood).multiplyScalar(0.8 + 0.4 * (((j * 7 + i * 3 + seed) % 11) / 10)));
      }
      if (b) beam("timber", e.at((e.len * b) / parts, foot + 0.05, -0.035), e.at((e.len * b) / parts, top, -0.035), 0.08, tone);
    }
    for (const y of [foot + 0.17, top - 0.09]) beam("timber", e.at(0.02, y, -0.012), e.at(e.len - 0.02, y, -0.012), 0.05, tone, false, 0.08);
    rail(e, i > 1, i < points.length - 1);
  }
  for (const p of points) beam("timber", upright(at(...p), foot + 0.05), upright(at(...p), top), 0.09, tone);
}

/**
 * Flat arch of cut stones in the side `f`: `hole` is its opening { a, b, y1, rise }, `ring` the length of the stones, `tones` the colour of
 * the stone k. Returns the opening to leave in the wall around it, and the level where the arch starts; draws the stones and their joints.
 */
export function stoneArch(f, hole, { ring, count, tones, joints = 0x9b978b, skew = 0xa9a69b, uneven = 0.05 }) {
  // Points of the arch and of the back of its stones, square to its curve.
  const middle = (hole.a + hole.b) / 2, half = (hole.b - hole.a) / 2;
  const spot = (t, out) => {
    const x = t * half, slope = (-2 * hole.rise * t) / half, l = Math.hypot(1, slope);
    return [middle + x - (slope / l) * out, hole.y1 - hole.rise * t * t + out / l];
  };
  const outer = Array.from({ length: 13 }, (_, k) => spot(k / 6 - 1, ring)), [first, last] = [outer[0], outer.at(-1)], foot = spot(-1, 0)[1];
  const q = (points, d, mat, shade) => wallQuad(f.e, mat, points.map(([u, y]) => [f.map(u), y, d]), [f.map(middle), foot - 0.5, 2], color(shade));
  for (const s of [-1, 1]) q([[s < 0 ? first[0] : hole.b, foot], [s < 0 ? hole.a : last[0], foot], spot(s, 0), spot(s, ring)], 0, "aged", skew);
  for (let k = 0; k < count; k++) {
    const [s, t] = [(2 * k) / count - 1, (2 * (k + 1)) / count - 1], gap = 0.0035, long = ring - uneven * (((k * 7) % 5) / 4);
    q([spot(s, 0), spot(t, 0), spot(t, ring), spot(s, ring)], -0.012, "aged", joints);
    q([spot(s + gap, 0), spot(t - gap, 0), spot(t - gap, long), spot(s + gap, long)], 0.012, "rock", tones(k));
  }
  return { outer: { a: first[0], b: last[0], y0: foot, y1: Math.max(...outer.map(([, y]) => y)), arch: outer, depth: 0 }, foot };
}

/** Thickness of a wall seen in an opening of the side `f`: soffit along its head and both jambs from `low`. */
export function throat(f, hole, low, depth, { jamb = "stone", shade, soffit = 0xb7b4a9 }) {
  const line = headOf({ ...hole, u0: hole.a, u1: hole.b }), foot = hole.arch ? hole.y1 - hole.rise : hole.y1, eye = [f.map((hole.a + hole.b) / 2), foot - 1, -depth / 2];
  const place = (points) => points.map(([u, y, d]) => [f.map(u), y, d]);
  for (let k = 1; k < line.length; k++) wallQuad(f.e, "aged", place([[...line[k - 1], 0.012], [...line[k], 0.012], [...line[k], -depth], [...line[k - 1], -depth]]), eye, color(soffit));
  for (const u of [hole.a, hole.b]) wallQuad(f.e, jamb, place([[u, low, 0], [u, foot, 0], [u, foot, -depth], [u, low, -depth]]), eye, color(shade));
}
