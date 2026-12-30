// Firewood of the long farm between its track and the D89B: 26 m of split logs under old sheets held down by stones. Plan from the Savoie PCRS, tops from the
// LiDAR, faces from the panoramas UlsyIO, ukx_m7, mxp2Tm (October 2024) and the photographs of Christmas 2026 (poles leaning on the track side, trunks).
import { color, mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { logPile } from "../logPile.js";
import { beam, segment } from "../primitives.js";
import { rock } from "../stonework.js";
import { crib } from "./logShelters.js";

// Both sides of the pile from north to south, and the levels of its sheets.
const TRACK = [[111.35, 157], [112.75, 162.1], [114, 166.9], [114.85, 172], [115.55, 177.1], [115.95, 181.5]];
const ROAD = [[113.85, 156.1], [115.35, 161.2], [116.65, 166.2], [117.5, 171.6], [118.15, 176.9], [118.35, 181.2]];
const TOPS = [[156, 34.42], [160, 33.95], [164, 33.45], [168, 32.92], [172, 32.42], [176, 31.9], [180, 31.42], [182, 31.24]];
const GREY = [0x5f6567, 0x565c5e, 0x6b6f6e, 0x5b6163], RUSTY = 0x5e4030, PALE_RUST = 0x7a6958, POLES = [0x8f7c62, 0x7c6d5a, 0xa08a68, 0x6d6254];

function top(z) {
  const k = Math.max(1, TOPS.findIndex(([d]) => d >= z)), [a, b] = [TOPS[k - 1], TOPS[k]];
  return mix(a[1], b[1], (z - a[0]) / (b[0] - a[0]));
}
const between = (line, t) => { const k = Math.min(line.length - 2, Math.floor(t)), f = t - k; return [mix(line[k][0], line[k + 1][0], f), mix(line[k][1], line[k + 1][1], f)]; };
const footOf = (e, u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };

/** Ribbed sheet between its corners a, b (one end), c, d (the other): trapezoids every 24 cm along a-d, rust in patches; both faces show. */
function ribbed([a, b, c, d], shade, rust, seed) {
  const { paint } = getBuildingContext().batches, wide = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), ribs = Math.max(1, Math.round(wide / 0.24)), long = 3;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const size = Math.hypot(...n), up = n[1] < 0 ? -1 : 1;
  n = n.map((w) => (w * up) / size);
  const at = (s, t, out) => [0, 1, 2].map((k) => mix(mix(a[k], b[k], s), mix(d[k], c[k], s), t) + n[k] * out);
  const clean = color(shade), old = color(rust > 0.5 ? RUSTY : PALE_RUST);
  const tone = (s, t) => clean.clone().lerp(old, Math.max(0, Math.min(1, rust * 1.5 - 0.45 + 0.6 * Math.sin(s * 5 + seed * 2.3 + 2 * Math.sin(t * 4 + seed)))));
  const line = [[0, 0]];
  for (let k = 0; k < ribs; k++) for (const [f, h] of [[0.62, 0], [0.72, 0.022], [0.88, 0.022], [1, 0]]) line.push([(k + f) / ribs, h]);
  for (let k = 0; k + 1 < line.length; k++) for (let j = 0; j < long; j++) {
    const ends = [[k, j], [k + 1, j], [k + 1, j + 1], [k, j + 1]].map(([i, l]) => [line[i][0], l / long, line[i][1]]);
    if (up < 0) ends.reverse();
    paint.blend(ends.map((p) => at(...p)), ends.map(([s, t]) => tone(s, t)), ends.map(([s, t]) => [s * wide, t * 2.6]));
  }
}

/** Roof of loose sheets laid across the pile, each over its neighbour below, with the stones and beams that hold them. */
function cover() {
  const random = seedRandom(17637), n = 26;
  for (let k = 0; k < n; k++) {
    const t = (5 * k) / n, end = (5 * (k + 1)) / n + 0.02, lift = 0.03 + (k % 2) * 0.014, out = [0.12, 0.16].map((o) => o + random() * 0.14), rusty = [0.15, 0.1, 0.7, 0.3, 0.1, 0.45][Math.floor(random() * 6)];
    const corner = (s, west) => {
      const [p, q] = [between(TRACK, s), between(ROAD, s)], w = Math.hypot(q[0] - p[0], q[1] - p[1]), f = west ? -out[0] / w : 1 + out[1] / w;
      const [x, z] = [mix(p[0], q[0], f), mix(p[1], q[1], f)];
      return [x, top(z) + lift + (west ? 0.05 : -0.05), z];
    };
    ribbed([corner(t, true), corner(end, true), corner(end, false), corner(t, false)], GREY[Math.floor(random() * 4)], rusty, k + 1);
    const spot = (s, f, h) => { const [p, q] = [between(TRACK, s), between(ROAD, s)], z = mix(p[1], q[1], f); return [mix(p[0], q[0], f), top(z) + 0.05 - 0.1 * f + h, z]; };
    for (let j = 0; j < 2; j++) {
      const size = 0.17 + random() * 0.2, high = size * (0.5 + random() * 0.2), [x, y, z] = spot(t + 0.02 + random() * 0.14, j ? 0.68 + random() * 0.24 : 0.08 + random() * 0.3, 0.05 + high * 0.38);
      rock(x, y, z, size * 1.35, high, size, random() * 3, color(0xa9a79c).multiplyScalar(1.05 + random() * 0.35));
    }
    if (k % 4 === 1) beam("timber", spot(t + 0.03, 0.06, 0.1), spot(t + 0.06, 0.62 + random() * 0.3, 0.1), 0.1, color(0x8d7f6c).multiplyScalar(1.1), false, 0.07);
  }
}

export function addTrackLogs() {
  const random = seedRandom(2612), DEEP = 0.55;
  for (let k = 0; k < 5; k++) {
    const west = segment(TRACK[k], TRACK[k + 1], -1), east = segment(ROAD[k], ROAD[k + 1], 1);
    const level = (e) => (u) => top(e.at(u, 0, 0)[2]) - 0.01, foot = (e) => (u) => footOf(e, u, -0.1) - 0.03;
    // Darker, older wood to the north; the south end was split this year.
    const old = k < 4 ? 0x8d8378 : 0xab9379;
    logPile(east, k ? 0.02 : 0.6, east.len - (k === 4 ? 0.6 : 0.02), foot(east), (u) => level(east)(u) - 0.05, 0, 771 + k, old, DEEP);
    // The poles hide the wood behind them on the track side of the lower half.
    if (k < 3) logPile(west, k ? 0.02 : 0.6, west.len - 0.02, foot(west), (u) => level(west)(u) + 0.03, 0, 781 + k, 0x9a8d7f, DEEP);
    for (let u = k === 2 ? west.len * 0.4 : 0; k >= 2 && u < west.len - (k === 4 ? 0.12 : 0); u += 0.052 + random() * 0.03) {
      const lean = (random() - 0.5) * 0.3, r = 0.024 + random() * 0.022, high = level(west)(u) - (random() < 0.7 ? 0.02 : 0.25 * random() + 0.05), out = 0.3 + random() * 0.14;
      beam("timber", west.at(u, footOf(west, u, out) - 0.04, out), west.at(u + lean, high, 0.05 + random() * 0.05), r, color(POLES[Math.floor(random() * 4)]).multiplyScalar(1.15 + random() * 0.45), true);
    }
    if (k >= 3) {
      const wall = getBuildingContext().batches.timber, dark = color(0x2c241c), [a, b] = [0, west.len], low = (u) => foot(west)(u);
      wall.quad(west.at(a, low(a), 0), west.at(b, low(b), 0), west.at(b, level(west)(b), 0), west.at(a, level(west)(a), 0), dark, [[0, 0], [b, 0], [b, 2], [0, 2]]);
    }
  }
  cover();
  // Ends: crossed logs at the corners, billets between them.
  for (const [a, b, orient, tint] of [[TRACK[5], ROAD[5], -1, 0xac947a], [TRACK[0], ROAD[0], 1, 0x8d8378]]) {
    const e = segment(a, b, orient), level = top(a[1]) - 0.04, foot = (u) => footOf(e, u, -0.1) - 0.03;
    crib(e, 0.3, foot(0.3), level, 0, 0.6, 791 + orient);
    crib(e, e.len - 0.3, foot(e.len - 0.3), level, 0, 0.6, 795 + orient);
    logPile(e, 0.58, e.len - 0.58, foot, () => level, -0.02, 801 + orient, tint, DEEP);
  }
  // Long folded sheets stood against the foot of the road side.
  for (const [k, from, to, high, tone, rust] of [[0, 0.7, 3.2, 0.72, 0x656b6b, 0.3], [1, 0.2, 3.4, 0.6, 0x6b706e, 0.12], [2, 0.3, 2.6, 0.58, 0x5f6667, 0.2], [2, 2.7, 5, 0.56, 0x595e5f, 0.5], [3, 0.6, 3, 0.52, 0x656b6b, 0.35], [4, 0.9, 3, 0.48, 0x686e6e, 0.05]]) {
    const e = segment(ROAD[k], ROAD[k + 1], 1), at = (u, h, d) => e.at(u, footOf(e, u, 0.24) + h, d);
    ribbed([at(from, 0, 0.28), at(from, high, 0.1), at(to, high, 0.1), at(to, 0, 0.28)], tone, rust, from * 7 + k);
  }
  // Two trunks kept between leaning posts, past the south end.
  const soil = (x, z, h) => [x, ground(x, z) + h, z];
  for (const [a, b, r, h, tone] of [[[118.7, 185.2], [122.1, 184.35], 0.34, 0.15, 0xa8794c], [[119.2, 184.75], [122.3, 183.95], 0.3, 0.14, 0x9a6f48], [[119.1, 184.98], [122, 184.2], 0.28, 0.44, 0xb08254]]) {
    beam("timber", soil(...a, h), soil(...b, h), r / 2, color(tone).multiplyScalar(1.3), true);
    for (const [p, q] of [[a, b], [b, a]]) { const s = 0.012 / Math.hypot(p[0] - q[0], p[1] - q[1]), P = soil(...p, h), Q = soil(...q, h); beam("logEnd", P, P.map((v, i) => v + (v - Q[i]) * s), (r / 2) * 0.97, 0xb89b76, true); }
  }
  for (const [x, z, lean] of [[119.35, 185.3, -0.16], [120.95, 184.92, -0.12]]) beam("timber", soil(x, z, -0.2), [x + lean, ground(x, z) + 0.95, z + 0.02], 0.1, color(0x9a8468).multiplyScalar(1.4), false, 0.07);
}
