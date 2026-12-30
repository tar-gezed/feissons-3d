// Firewood of 155 on the D89B, from the panoramas V_IdJH, ddJnDV and mxp2Tm (October 2024) and the Savoie PCRS:
// open gable of the log shed, its long pile under old sheets, a second pile along the road, a low lean-to behind,
// and the walls that hold the lawn.
import { color, mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { DRIVE_WALL, ROAD_WALL, ROAD_WALL_WIDTH } from "../../world/logShedYard.js";
import { chaletBox, standing } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { logPile } from "../logPile.js";
import { beam, box, facadePanel, fixtureBox, segment } from "../primitives.js";
import { rubbleWall } from "../stonework.js";

const OAK = 0x9b795a, GALVANISED = 0xb9bfbf, OLD_GREEN = 0x6f8c7a, OLD_GREY = 0x9aa3a5, RUST = 0x6e5442, FRAME = color(0xb0683a).multiplyScalar(1.5), WOOD_ENDS = 0x988b78;
const flat = (p) => [p[0], p[2]];
const footOf = (e, u, d = 0) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };

/**
 * Old corrugated sheet between four corners a, b (foot), c, d (head): waves of 76 mm across a-b, or across a-d when
 * `lying`. Rust comes in patches over the tint.
 */
export function corrugated(corners, shade, { lying = false, rust = 0.4, seed = 1 } = {}) {
  const batch = getBuildingContext().batches.paint, [a, b, c, d] = lying ? [corners[1], corners[2], corners[3], corners[0]] : corners;
  const at = (s, t, out) => [0, 1, 2].map((k) => mix(mix(a[k], b[k], s), mix(d[k], c[k], s), t) + normal[k] * out);
  const side = [0, 1, 2].map((k) => b[k] - a[k]), rise = [0, 1, 2].map((k) => d[k] - a[k]);
  const cross = [side[1] * rise[2] - side[2] * rise[1], side[2] * rise[0] - side[0] * rise[2], side[0] * rise[1] - side[1] * rise[0]];
  const size = Math.hypot(...cross), normal = cross.map((v) => v / size);
  const width = Math.hypot(...side), waves = Math.round(width / 0.076), n = waves * 4, long = Math.hypot(...rise), m = rust > 0 ? Math.max(2, Math.round(long / 0.2)) : 1;
  const base = color(shade).multiplyScalar(0.5), worn = color(RUST).multiplyScalar(0.6);
  // Smooth patches in metres, a little drawn out along the waves.
  const tone = (i, j) => {
    const X = ((i / n) * width) * (lying ? 2 : 1.6) + seed * 1.7, Y = (j / m) * long * (lying ? 1.6 : 1) + seed * 2.9;
    const patch = Math.sin(X * 3.1 + 1.3 * Math.sin(Y * 2.3)) * Math.sin(Y * 2.7 + 1.1 * Math.sin(X * 1.9)) * 0.4 + 0.5 + 0.1 * Math.sin(X * 9.7 + Y * 4.1);
    return base.clone().lerp(worn, Math.min(0.92, Math.max(0, (patch - 1 + rust * 1.2) * 2.2)));
  };
  for (let i = 0; i < n; i++) {
    const wave = (k) => 0.011 * Math.sin((k / 4) * Math.PI * 2);
    for (let j = 0; j < m; j++) {
      const ends = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], points = ends.map(([k, l]) => at(k / n, l / m, wave(k)));
      const tones = ends.map(([k, l]) => tone(k, l)), uv = ends.map(([k, l]) => [(k / n) * width, (l / m) * long]);
      // One skin, seen from both sides: roofs face the sky whichever way their corners turn.
      if (normal[1] < -0.3) for (const list of [points, tones, uv]) list.reverse();
      batch.blend(points, tones, uv);
    }
  }
}

/** Crib of crossed logs that holds the end of a pile: `u` its middle, between the levels, `front` to `front - depth`. */
export function crib(e, u, low, high, front, depth, seed) {
  const random = seedRandom(seed), tones = [0xa48a6b, 0x7e7466, 0xb08a60, 0x8f8272, 0x6f6456, 0xb9a582];
  const pitch = 0.092, rows = Math.floor((high - low) / pitch), long = 0.56;
  for (let row = 0; row < rows; row++) {
    const y = low + (row + 0.5) * pitch, tone = () => color(tones[Math.floor(random() * 6)]).multiplyScalar(0.75 + random() * 0.4);
    if (row % 2) {
      // Lengthwise: seen on their side from the front.
      for (let d = front - 0.07; d > front - depth; d -= 0.4) {
        const s = (random() - 0.5) * 0.06, out = d + (random() - 0.5) * 0.04;
        const a = e.at(u - long / 2 + s, y, out), b = e.at(u + long / 2 + s, y + (random() - 0.5) * 0.02, out);
        // Split pieces show their pale flat face, the others their bark.
        if (random() < 0.6) beam("timber", a, b, 0.1, color(0xb48c60).multiplyScalar(1.1 + random() * 0.5), false, 0.075 + random() * 0.02);
        else beam("timber", a, b, 0.046 + random() * 0.012, tone(), true);
      }
    } else for (let k = 0; k < 5; k++) {
      const s = u + (k - 2) * 0.112 + (random() - 0.5) * 0.02, out = front + (random() - 0.5) * 0.05, r = 0.046 + random() * 0.01;
      beam("timber", e.at(s, y, out - depth), e.at(s, y, out - 0.012), r, tone(), true);
      beam("logEnd", e.at(s, y, out - 0.012), e.at(s, y, out), r * 0.97, color([0xa8947e, 0xa28264, 0x7a746c][Math.floor(random() * 3)]).multiplyScalar(0.75 + random() * 0.4), true);
    }
  }
}

/** Sheets laid side by side from `front` to `back` (metres in front of the edge), their level given by `at(u, d)`. */
export function sheets(e, from, to, front, back, at, tones, seed) {
  const n = Math.round((to - from) / 0.86), random = seedRandom(seed);
  for (let i = 0; i < n; i++) {
    const a = mix(from, to, i / n), b = mix(from, to, (i + 1) / n), lift = (i % 2) * 0.012, over = front + (random() - 0.4) * 0.14;
    const p = (u, d) => e.at(u, at(u, d) + lift, d), [tone, rust] = tones[Math.floor(random() * tones.length)];
    corrugated([p(a, over), p(b + 0.03, over), p(b + 0.03, back), p(a, back)], tone, { rust, seed: seed + i });
  }
}

/** Two rows of logs back to back from `a` to `b` under a sheet: `high`, its height over the ground at both ends. */
export function coveredPile(a, b, wide, high, tone, seed, rust = 0.1) {
  const top = [ground(...a) + high, ground(...b) + high], e = [1, -1].map((orient) => segment(a, b, orient)), level = (u) => mix(top[0], top[1], u / e[0].len), foot = (u) => ground(...[e[0].at(u, 0)].map(([x, , z]) => [x, z])[0]) + 0.02;
  for (const [k, side] of e.entries()) logPile(side, 0, side.len, foot, (u) => level(u) - 0.06, wide / 2, seed + k, 0xa8937a, wide / 2);
  const cover = (u, d, lift) => e[0].at(u, level(u) + lift, d), over = wide / 2 + 0.14, len = e[0].len;
  corrugated([cover(-0.15, -over, 0.02), cover(len + 0.15, -over, 0.02), cover(len + 0.15, over, 0.1), cover(-0.15, over, 0.1)], tone, { rust, seed });
}

function openGable(face) {
  const w = face.len, EAVE = 36.1, RIDGE = 37.74, HEART = -2.4;
  const roof = (u) => EAVE + (RIDGE - EAVE) * (1 - Math.abs((2 * u) / w - 1)), tie = 35.98;
  // Boards at the back of the bay, up to the roof.
  const cut = [0.1, w / 2, w - 0.1];
  for (let i = 0; i < 2; i++) facadePanel(face, "timber", cut[i], cut[i + 1], footOf(face, cut[i], HEART) - 0.2, footOf(face, cut[i + 1], HEART) - 0.2, roof(cut[i]) - 0.12, roof(cut[i + 1]) - 0.12, color(0x5c4a3a), HEART);
  for (const u of [0.12, w / 2, w - 0.12]) beam("timber", face.at(u, footOf(face, u, -0.12) - 0.2, -0.12), face.at(u, u === w / 2 ? RIDGE - 0.3 : tie, -0.12), 0.18, FRAME);
  beam("timber", face.at(0.02, tie, -0.1), face.at(w - 0.02, tie, -0.1), 0.2, FRAME);
  for (const s of [0, 1]) {
    const from = s ? w - 0.15 : 0.15;
    beam("timber", face.at(from, tie + 0.06, -0.1), face.at(w / 2, RIDGE - 0.34, -0.1), 0.17, FRAME);
    // Strut from the king post to the middle purlin.
    beam("timber", face.at(w / 2, tie + 0.2, -0.1), face.at(mix(from, w / 2, 0.5), roof(mix(from, w / 2, 0.5)) - 0.4, -0.1), 0.12, FRAME);
  }
  for (const f of [0.03, 0.27, 0.5, 0.73, 0.97]) {
    const u = w * f, y = roof(u) - 0.2;
    beam("timber", face.at(u, y, HEART), face.at(u, y, 1.0), 0.13, FRAME, true);
    beam("logEnd", face.at(u, y, 1.0), face.at(u, y, 1.012), 0.127, 0xbdab94, true);
  }
  // Rafters under the sheets, and the pale board of the verge.
  for (const d of [-1.7, -0.9, -0.1, 0.6, 1.12]) for (const s of [0, 1]) {
    beam("timber", face.at(s ? w + 0.4 : -0.4, roof(0) - 0.3, d), face.at(w / 2, RIDGE - 0.14, d), d > 1 ? 0.035 : 0.09, d > 1 ? 0xa08e76 : 0x8d6c50, false, d > 1 ? 0.15 : 0.1);
  }
  // Planks and slats kept dry on the tie beams.
  for (let k = 0; k < 9; k++) fixtureBox(face, "timber", w * 0.58 + 0.05 * Math.sin(k * 5), tie + 0.14 + k * 0.052, -1.1, 1.0, 0.032, 1.5, [0xb58a62, 0x9c7452, 0xc09a72][k % 3]);
  fixtureBox(face, "timber", w * 0.58, tie + 0.06, -1.1, 1.5, 0.07, 0.1, OAK);
  beam("timber", face.at(0.1, tie, -1.2), face.at(w - 0.1, tie, -1.2), 0.16, 0x8a6a4e);
}

function longPile(face) {
  const w = face.len, FRONT = 2.3, DEPTH = 1.0, foot = (u) => footOf(face, u, FRONT - 0.15) + 0.02;
  const top = (u) => Math.min(35.5, foot(u) + 1.95) + 0.05 * Math.sin(u * 1.9);
  const cribs = [0.36, 6.9, w - 0.36];
  cribs.forEach((u, k) => crib(face, u, foot(u), top(u), FRONT, DEPTH, 811 + k));
  [[0.68, 6.58], [7.22, w - 0.68]].forEach(([a, b], k) => logPile(face, a, b, foot, top, FRONT, 15527 + k, WOOD_ENDS, DEPTH));
  // A second, higher row stands under the gable at its north end.
  const HIGH = 35.88, back = (u) => footOf(face, u, 0.5) + 0.02;
  crib(face, w - 0.36, back(w), HIGH, 0.88, 0.85, 821);
  logPile(face, w - 2.7, w - 0.68, back, () => HIGH, 0.88, 823, WOOD_ENDS, 0.85);
  // Old sheets over it, held between the pile and the gable.
  const cover = (u, d) => mix(top(u) + 0.07, top(u) + 0.3, (FRONT + 0.2 - d) / 1.6);
  sheets(face, -0.2, w + 0.15, FRONT + 0.2, FRONT - 1.38, cover, [[OLD_GREEN, 0.3], [OLD_GREY, 0.75], [OLD_GREY, 0.2], [0xa9b0ad, 0.5]], 51);
  for (const d of [FRONT - 0.12, FRONT - 0.95]) beam("timber", face.at(0.05, cover(0, d) - 0.05, d), face.at(w - 0.05, cover(w, d) - 0.05, d), 0.07, 0x8a7760);
  // North end: a skirt and an old door of sheet metal.
  const end = segment(flat(face.at(w + 0.12, 0, FRONT - 0.02)), flat(face.at(w + 0.12, 0, 0.25)), 1), low = (u) => footOf(end, u) - 0.05;
  corrugated([end.at(0.5, low(0.5), 0.05), end.at(1.55, low(1.55), 0.05), end.at(1.55, low(1.5) + 0.85, 0.02), end.at(0.5, low(0.5) + 0.85, 0.02)], GALVANISED, { lying: true, rust: 0.1, seed: 4 });
  fixtureBox(end, "zinc", 0.24, low(0.24) + 0.8, 0.045, 0.46, 1.6, 0.03, 0x7d8b98);
  for (const u of [0.04, 0.24, 0.44]) fixtureBox(end, "zinc", u, low(0.24) + 0.8, 0.066, 0.03, 1.58, 0.014, 0x8a97a3);
}

/** The pile along the road north of the shed: posts, slightly sloping sheets. */
function roadPile() {
  const e = segment([132.55, 185.0], [130.75, 176.4], 1), w = e.len, DEPTH = 1.0;
  const foot = (u) => footOf(e, u, -0.1) + 0.03, top = (u) => foot(u) + mix(2.08, 1.86, u / w) + 0.04 * Math.sin(u * 2.3);
  crib(e, 0.36, foot(0.3), top(0.3), 0, DEPTH, 71);
  crib(e, w - 0.36, foot(w), top(w), 0, DEPTH, 72);
  logPile(e, 0.68, w - 0.68, foot, top, 0, 907, WOOD_ENDS, DEPTH);
  const cover = (u, d) => top(u) + 0.1 + (0.3 - d) * 0.05;
  sheets(e, -0.2, w + 0.2, 0.3, -1.75, cover, [[0x6e767a, 0.25], [OLD_GREY, 0.3], [0x5d6468, 0.2]], 83);
  for (const d of [0.05, -0.9, -1.6]) beam("timber", e.at(-0.1, cover(0, d) - 0.06, d), e.at(w + 0.1, cover(w, d) - 0.06, d), 0.08, 0x6b5c4b);
  // Boards close the back of the pile.
  const inner = segment(flat(e.at(w, 0, -DEPTH - 0.03)), flat(e.at(0, 0, -DEPTH - 0.03)), 1);
  if (inner.normal[0] < 0) throw new Error("roadPile: back boards face the road");
  for (let k = 0; k < 4; k++) {
    const a = (w * k) / 4, b = (w * (k + 1)) / 4, low = (u) => footOf(inner, u) - 0.15, high = (u) => top(w - u) + 0.04;
    facadePanel(inner, "timber", a, b, low(a), low(b), high(a), high(b), color(0x8b7862), 0);
  }
  for (const u of [0.05, w / 2, w - 0.05]) beam("timber", e.at(u, footOf(e, u, -1.6) - 0.2, -1.6), e.at(u, cover(u, -1.6) - 0.08, -1.6), 0.1, 0x7c6a56);
}

/** Low lean-to between the shed and the trees: rusted sheets on posts over the green wood. */
function backLeanTo() {
  const e = segment([140.7, 188.75], [142.95, 193.75], -1), out = e.normal[0] < 0 ? 1 : -1, w = e.len;
  const S = out > 0 ? e : segment([140.7, 188.75], [142.95, 193.75], 1), D = 3.6, foot = (u, d) => footOf(S, u, -d);
  const roof = (u, d) => mix(36.35, 36.95, -d / D);
  for (const u of [0.1, w / 2, w - 0.1]) for (const d of [0, D]) beam("timber", S.at(u, foot(u, d) - 0.25, -d), S.at(u, roof(u, -d) - 0.12, -d), 0.12, 0x7c6a56);
  for (const d of [0, D / 2, D]) beam("timber", S.at(-0.1, roof(0, -d) - 0.07, -d), S.at(w + 0.1, roof(w, -d) - 0.07, -d), 0.1, 0x8a7760);
  sheets(S, -0.2, w + 0.2, 0.25, -D - 0.3, (u, d) => roof(u, d), [[OLD_GREY, 0.35], [0xa9b0ad, 0.55], [0x7f97a6, 0.2]], 17);
  // Two rows back to back.
  const rear = segment(flat(S.at(w, 0)), flat(S.at(0, 0)), out > 0 ? -1 : 1), turned = rear.normal[0] * S.normal[0] < 0 ? rear : segment(flat(S.at(w, 0)), flat(S.at(0, 0)), out > 0 ? 1 : -1);
  logPile(S, 0.25, w - 0.25, (u) => foot(u, 0.2) + 0.02, (u) => foot(u, 0.2) + 1.35, -0.15, 333, WOOD_ENDS, 0.45);
  logPile(turned, 0.25, w - 0.25, (u) => foot(w - u, 1) + 0.02, (u) => foot(w - u, 0.2) + 1.35, 1.05, 334, WOOD_ENDS, 0.45);
}

function walls() {
  const { batches } = getBuildingContext(), cement = color(0xaaa99d), top = color(0xa39f90), W = ROAD_WALL_WIDTH;
  for (let i = 1; i < ROAD_WALL.length; i++) {
    const [ax, az, al, ah] = ROAD_WALL[i - 1], [bx, bz, bl, bh] = ROAD_WALL[i], e = segment([ax, az], [bx, bz], 1);
    const east = e.normal[0] < 0 ? -1 : 1;
    const n = Math.ceil(e.len / 1.2);
    for (let k = 0; k < n; k++) {
      const u = (e.len * k) / n, v = (e.len * (k + 1)) / n, y = (t) => mix(ah, bh, t / e.len), l = (t) => mix(al, bl, t / e.len) - 0.3;
      const quad = (batch, a, b, c, d, uv, tint = cement) => (east > 0 ? batch.quad(a, b, c, d, tint, uv) : batch.quad(b, a, d, c, tint, [uv[1], uv[0], uv[3], uv[2]]));
      const uv = (h0, h1) => [[u, h0], [v, h0], [v, h1], [u, h1]].map(([s, t]) => [s * 0.5, t * 0.5]);
      const p = (t, h, d) => e.at(t, h, d * east);
      quad(batches.aged, p(u, l(u), 0), p(v, l(v), 0), p(v, y(v), 0), p(u, y(u), 0), uv(0, 1));
      quad(batches.aged, p(u, y(u), 0), p(v, y(v), 0), p(v, y(v), W), p(u, y(u), W), uv(0, 0.28), top);
      quad(batches.aged, p(v, l(v), W), p(u, l(u), W), p(u, y(u), W), p(v, y(v), W), uv(0, 1));
    }
  }
  const line = DRIVE_WALL.map(([x, z]) => [x, z]);
  const levels = (x, z, c) => {
    let best = null;
    for (let i = 1; i < DRIVE_WALL.length; i++) {
      const a = DRIVE_WALL[i - 1], b = DRIVE_WALL[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      const gap = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (!best || gap < best.gap) best = { gap, y: mix(a[c], b[c], t) };
    }
    return best.y;
  };
  rubbleWall(line, { height: 1.2, width: 0.42, shade: 0xa39b89, cap: 0xaba392, seed: 88, topAt: (x, z) => levels(x, z, 3) });
}

/** Wire mesh behind the corner of the two walls, and the little wooden house of the letterbox on the stone one. */
function cornerFence() {
  const run = [[131.35, 199.15], [134.2, 199.55], [137.9, 202.05]], high = 0.95;
  for (let i = 1; i < run.length; i++) {
    const e = segment(run[i - 1], run[i], 1), n = Math.round(e.len / 2), base = (u) => footOf(e, u) + 0.05, step = 0.16, span = 0.6;
    for (let k = i > 1 ? 1 : 0; k <= n; k++) { const u = (e.len * k) / n; beam("zinc", e.at(u, base(u) - 0.3, 0), e.at(u, base(u) + high + 0.05, 0), 0.024, 0x8d9899, true); }
    for (const h of [0.02, high]) for (let k = 0; k < n; k++) { const u = (e.len * k) / n, v = (e.len * (k + 1)) / n; beam("zinc", e.at(u, base(u) + h, 0), e.at(v, base(v) + h, 0), 0.007, 0x9ca3a4); }
    for (let u = -span; u < e.len; u += step) {
      const a = Math.max(0, -u / span), b = Math.min(1, (e.len - u) / span);
      if (b - a < 0.05) continue;
      for (const flip of [false, true]) {
        const point = (t) => { const s = u + span * t; return e.at(s, base(s) + (flip ? 1 - t : t) * high, 0); };
        beam("zinc", point(a), point(b), 0.006, 0x9ca3a4);
      }
    }
  }
  // Red wood and split slates on a few flat stones, its door towards the lane (rOtLvX).
  const [x, z] = [132.75, 199.95], y = 32.36, stand = standing(x, z, -0.15);
  for (const [u, h, s] of [[-0.04, 0.012, 0.46], [0.05, 0.036, 0.4]]) box("rock", ...stand.at(u, y + h, 0), s, 0.024, s * 0.86, -0.15 + u, 0x6f726e);
  chaletBox(stand, 0, y + 0.048, -0.17, { wide: 0.38, high: 0.42, deep: 0.34, wood: color(0xb5623c).multiplyScalar(1.25), leaf: color(0xb0532f).multiplyScalar(1.3), roof: 0x6a6f72, slates: true, over: 0.08, number: "number299" });
}

/** Firewood in the meadow across the lane from 123: two low piles, a high one between posts and a smaller one against it (vAi1NJ, PCRS). */
function meadowPiles() {
  coveredPile([147.1, 9.4], [148.9, 6.05], 0.7, 0.5, 0xb4b9b6, 1610, 0.1);
  coveredPile([148.35, 10], [149.8, 5.8], 0.62, 0.5, 0x5b6062, 1614, 0.15);
  coveredPile([151.35, 9.55], [152.3, 7.05], 1.3, 1.55, 0x62676a, 1618, 0.2);
  coveredPile([152.95, 9.6], [153.6, 8.05], 0.9, 1.05, 0x8fa79a, 1622, 0.1);
  for (const [x, z] of [[150.72, 9.45], [151.66, 6.9], [152.0, 9.85], [152.94, 7.3]]) beam("timber", [x, ground(x, z) - 0.3, z], [x, ground(x, z) + 1.5, z], 0.09, color(0xa08a6c).multiplyScalar(1.3));
}

export function addLogShelters() {
  meadowPiles();
  const face = segment([136.7, 196.2], [133.2, 186.8], 1);
  openGable(face);
  longPile(face);
  roadPile();
  backLeanTo();
  walls();
  cornerFence();
}
