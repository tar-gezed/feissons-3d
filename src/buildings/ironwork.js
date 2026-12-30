// Wrought-iron guards: round bars between flat rails, a frieze of scrolls under the handrail and, in the middle of each panel, a flower of three
// forged leaves on two scrolls. One geometry at every distance.
import * as T from "three";
import { color } from "../core/utils.js";
import { beam, object, sawnBoard } from "./primitives.js";

const tube = (points, radius, steps) => new T.TubeGeometry(new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0))), steps, radius, 5);
/** Spiral round (x, y) from radius `r` inwards, starting at `angle`; `way` 1 turns against the clock. */
const spiral = (x, y, r, angle, way, turns = 1.35) => Array.from({ length: 9 }, (_, k) => { const t = k / 8, q = r * (1 - 0.72 * t), a = angle + way * turns * 2 * Math.PI * t; return [x + q * Math.cos(a), y + q * Math.sin(a)]; });
/** Two scrolls back to back under an arch, 0.62 m wide. */
const SCROLLS = [-1, 1].map((s) => tube([[0, 0.105], [s * 0.1, 0.12], ...spiral(s * 0.215, 0.072, 0.05, Math.PI / 2, -s)], 0.0065, 34));
/** Two small scrolls that carry the flower. */
const FOOT = [-1, 1].map((s) => tube([[0, 0.1], [s * 0.012, 0.045], ...spiral(s * 0.052, 0.045, 0.034, s > 0 ? Math.PI : 0, s, 1.2)], 0.006, 26));
const leaf = (points) => sawnBoard(new T.Shape(points.map((p) => new T.Vector2(...p))));
/** Pointed blade standing straight, and the one that leans to the right. */
const BLADE = leaf([[0, 0], [0.018, 0.12], [0.03, 0.26], [0.014, 0.36], [0, 0.44], [-0.014, 0.36], [-0.03, 0.26], [-0.018, 0.12]]);
const LEANING = [-1, 1].map((s) => { const ring = [[0.004, 0], [0.05, 0.1], [0.1, 0.22], [0.155, 0.4], [0.1, 0.33], [0.055, 0.22], [0.022, 0.1]].map(([x, y]) => [s * x, y]); return leaf(s < 0 ? ring.reverse() : ring); });

/**
 * Guard along `e` from `a` to `b`, its feet on `floor`, `d` in front of the edge. `posts`: places of the uprights between the panels, in metres along `e`.
 */
export function ironGuard(e, a, b, floor, d, posts, { high = 0.97, iron = 0x43382f, flower = 0x643c28 } = {}) {
  const yaw = Math.atan2(e.normal[0], e.normal[1]), mirror = e.along[0] * Math.cos(yaw) - e.along[1] * Math.sin(yaw) > 0 ? 1 : -1, dark = color(iron), warm = color(flower);
  const [low, frieze] = [floor + 0.1, floor + high - 0.15], put = (geometry, u, y, shade, sx = 1, sy = 1, sz = 1, out = 0) => { const [x, , z] = e.at(u, 0, d + out); object(geometry, "paint", x, y, z, sx, sy, sz, yaw, shade); };
  const bar = (u, y0, y1, r) => beam("paint", e.at(u, y0, d), e.at(u, y1, d), r, dark, true);
  for (const [y, w, h] of [[floor + high, 0.045, 0.014], [frieze, 0.028, 0.012], [low, 0.028, 0.012]]) beam("paint", e.at(a, y, d), e.at(b, y, d), w, dark, false, h);
  const stops = [a, ...posts.filter((u) => u > a + 0.1 && u < b - 0.1), b];
  for (const u of stops) beam("paint", e.at(u, floor - 0.02, d), e.at(u, floor + high, d), 0.026, dark, false, 0.026);
  for (let k = 1; k < stops.length; k++) {
    const run = stops[k] - stops[k - 1], bays = Math.max(1, Math.round(run / 0.92)), wide = run / bays;
    for (let i = 0; i < bays; i++) {
      const from = stops[k - 1] + wide * i, m = from + wide / 2, n = Math.max(2, Math.round((wide - 0.3) / 0.115)), stretch = Math.min(1.15, wide / 0.72);
      if (i) bar(from, low, frieze, 0.0075);
      if (wide < 0.5) { for (let j = 1; j < 4; j++) bar(from + (wide * j) / 4, low, frieze, 0.0075); continue; }
      for (const s of SCROLLS) put(s, m, frieze, dark, stretch);
      for (const s of FOOT) put(s, m, low, dark);
      put(BLADE, m, low + 0.1, warm, 1.15, 1.2, 0.012);
      for (const s of LEANING) put(s, m, low + 0.1, warm, 1.12 * mirror, 1.2, 0.012);
      // Bars on both sides of the flower; the middle one starts from its tip.
      bar(m, low + 0.6, frieze, 0.0075);
      const each = Math.floor(n / 2), room = wide / 2 - 0.06;
      for (let j = 1; j <= each; j++) for (const s of [-1, 1]) { const x = 0.06 + (room * j) / (each + 0.5), foot = x < 0.17 ? low + 0.1 + 0.42 : low; bar(m + s * x, foot, frieze, 0.0075); }
    }
  }
}
