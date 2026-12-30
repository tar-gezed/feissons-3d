// Gable of barn 17 on the lane, seen from gJ0ncB, 6vO8B5, v4VaY6 and pnQHj0 (October 2024): rubble under the rest of a
// lime wash, whitened beam ends, then old boards in two rows up to the roof; slats and a small arched door on the east side.
import { color, mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { sheet } from "../facades/helpers.js";
import { ground } from "../../world/grids.js";
import { archFace, beam, facadePanel, fixtureBox, segment, setDoor } from "../primitives.js";
import { roofHeightAt } from "../roofs.js";
import { weatheredBoards } from "../weatheredBoards.js";

const RUBBLE = 0xada290, LIME = 0xd6d2c6, FLOOR = 74.65;
/** Lower edge of the lime wash along the wall: [u, height]. */
const WASH = [[0, FLOOR], [2.9, 74.5], [3.9, 73.75], [4.65, 73.35], [5.5, 73.25], [6, 72.85], [6.6, 72.8], [7, 73.0], [7.7, 73.5], [8.5, 73.6], [9.2, 73.2], [9.7, 73.9], [10.2, 72.9], [10.9, 72.5], [11.6, 73.1], [12.3, 73.5], [12.9, 73.9], [13.4, 73.7], [14.02, 74.0]];
const SLATS = [11.6, 13.1, 74.45, 76.05];

const chance = (k) => Math.abs(Math.sin(k * 127.1) * 4375.85) % 1;

/** The same edge, broken every 30 cm or so where the wash has flaked off. */
function flaked(line) {
  const out = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const [[a, p], [b, q]] = [line[i - 1], line[i]], n = Math.max(1, Math.round((b - a) / 0.3));
    for (let k = 1; k < n; k++) {
      const u = mix(a, b, (k + 0.5 * (chance(a * 7 + k) - 0.5)) / n);
      out.push([u, Math.min(FLOOR, mix(p, q, (u - a) / (b - a)) + 0.42 * (chance(b * 3 + k) - 0.5))]);
    }
    out.push(line[i]);
  }
  return out;
}

/** Level just below the roof and foot of the wall, at u. */
function levels(e, mesh, fallback) {
  return {
    eave: (u) => { const [x, , z] = e.at(u, 0, 0.05); return (roofHeightAt(mesh, x, z) ?? fallback(u)) - 0.08; },
    foot: (u) => { const [x, , z] = e.at(u, 0, 0.2); return ground(x, z) - 0.25; },
  };
}

/** Line of a gable through the real corners p and q of the walls; u is still counted from the surveyed corner `from`. */
function gableLine(p, q, from) {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], lo = (p[0] - from[0]) * d[0] + (p[1] - from[1]) * d[1];
  return [segment([p[0] - d[0] * lo, p[1] - d[1] * lo], q, -1), lo, lo + l];
}

/** `edges` are the walls of the house, set back under the roof. */
export function addLimeBarn(mesh, edges) {
  southGable(mesh, ...gableLine(edges[13].a, edges[14].b, [-127.9, -57.3]));
  northGable(mesh, ...gableLine(edges[5].a, edges[8].b, [-111.7, -69.9]));
  westSide(mesh);
  cellarArch();
}

/** Low rubble arch over the cellar, below the level of the lane (avnBmJ): a dark passage closed by an old hatched door. */
function cellarArch() {
  const e = segment([-112.4401, -67.0001], [-112.6901, -63.9401], 1), { batches } = getBuildingContext();
  const c = e.len - 1.45, half = 1.2, crown = 73.55, rise = 0.6, radius = (half * half + rise * rise) / (2 * rise), middle = crown - radius, base = 71.2;
  const spread = Math.asin(half / radius), P = (t, r, d) => e.at(c + r * Math.sin(t), middle + r * Math.cos(t), d), n = 14;
  const flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
  for (let k = 0; k < n; k++) {
    const [a, b] = [k, k + 1].map((i) => -spread + (2 * spread * i) / n), low = (t) => e.at(c + radius * Math.sin(t), base, 0.012);
    const q = [low(a), low(b), P(b, radius, 0.012), P(a, radius, 0.012)];
    batches.paint.quad(...(flip ? q : q.reverse()), color(0x191613), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    const t = (a + b) / 2, long = 0.3 + 0.12 * chance(k + 4);
    beam("stone", P(t, radius - 0.02, 0.03), P(t, radius + long, 0.03), 0.1, color(0x9d9a94).multiplyScalar(0.85 + 0.35 * chance(k + 31)), false, 0.13);
  }
  const hatch = [72.55, 72.9];
  for (let k = 0; k < 7; k++) {
    const u = c - 0.3 + k * 0.2, top = middle + Math.sqrt(radius ** 2 - (u - c) ** 2) - 0.12, shade = [0x8d6f5a, 0x9b7c66, 0x7f6451][k % 3];
    for (const [y0, y1] of k === 2 || k === 3 ? [[base, hatch[0]], [hatch[1], top]] : [[base, top]]) if (y1 > y0) fixtureBox(e, "timber", u, (y0 + y1) / 2, 0.035, 0.19, y1 - y0, 0.03, shade);
  }
}

/** Gable on the meadow (409ewN, g8488f, oBJWwz): rubble, brown steel door, boards mostly covered with rusted sheets. */
function northGable(mesh, e, lo, w) {
  const crest = 4.4;
  const { eave, foot } = levels(e, mesh, (u) => (u < crest ? mix(80.3, 82.2, u / crest) : mix(82.2, 79.4, (u - crest) / (w - crest))));
  const [left, right] = [1.05, 9.6], sill = (u) => (u > left && u < right ? 77.12 : 99);
  // Door: the wall stops at its jambs.
  const [d0, d1] = [1.72, 3.56], head = 77.12;
  const cuts = [lo, left, d0, d1, crest, 7, right, w];
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]], m = (a + b) / 2;
    if (a === d0) continue;
    facadePanel(e, "stone", a, b, foot(a), foot(b), Math.min(sill(m), eave(a)), Math.min(sill(m), eave(b)), color(RUBBLE));
  }
  const step = Math.max(foot(d0), foot(d1)) + 0.27;
  facadePanel(e, "stone", d0, d1, foot(d0), foot(d1), step, step, color(RUBBLE));
  for (const [u, side] of [[d0, 1], [d1, -1]]) fixtureBox(e, "stone", u + side * 0.02, (step + head) / 2, -0.07, 0.04, head - step, 0.14, RUBBLE);
  for (let k = 0; k < 8; k++) fixtureBox(e, "paint", mix(d0, d1, (k + 0.5) / 8), (step + head) / 2, -0.1 + 0.012 * (k % 2), (d1 - d0) / 8 - 0.012, head - step, 0.03, [0x4c3a30, 0x55432f, 0x463730][k % 3]);
  fixtureBox(e, "timber", (left + d1 + 0.3) / 2, head + 0.06, 0.03, d1 + 0.3 - left, 0.13, 0.12, 0x6d5a4a);
  // Sheets nailed side by side, each one the wall itself; old boards show above them.
  const top = (u) => (u < 1.5 ? 78.9 : u < 2.4 ? 79.3 : u < 4.7 ? 81.0 : u < 6.2 ? 79.9 : 79.95 - 0.06 * (u - 6.2)), slats = [4.72, 5.66, 78.35, 79.05];
  let u = left, k = 0;
  while (u < right - 0.01) {
    let b = u + 0.5 + 0.42 * chance(k + 2);
    if (right - b < 0.3) b = right;
    if (u < slats[0] && b > slats[0] - 0.2) b = slats[0];
    else if (u >= slats[0] - 0.01 && u < slats[1] - 0.01) b = slats[1];
    const open = Math.abs(u - slats[0]) < 0.01, m = (u + b) / 2, end = Math.min(top(m) + 0.5 * (chance(k + 9) - 0.5), eave(u) - 0.12, eave(b) - 0.12);
    const joints = [head + 0.02 + 0.12 * chance(k + 5)];
    if (open) joints.push(slats[2], slats[3]);
    while (end - joints.at(-1) > 1.35) joints.push(joints.at(-1) + 0.75 + 0.6 * chance(k * 3 + joints.length));
    joints.push(end);
    for (let j = 1; j < joints.length; j++) {
      if (open && joints[j] === slats[3]) {
        facadePanel(e, "paint", u, b, slats[2], slats[2], slats[3], slats[3], color(0x1c1917), -0.1);
        for (let i = 0; i < 6; i++) if (i !== 2) fixtureBox(e, "timber", u + (b - u) * (i + 0.5) / 6, (slats[2] + slats[3]) / 2, 0, 0.1, slats[3] - slats[2] + 0.06, 0.03, 0x8f8574);
        continue;
      }
      const tone = 0.72 + 0.5 * chance(k * 5 + j * 3);
      fixtureBox(e, "rustedZinc", m, (joints[j - 1] + joints[j]) / 2, 0.012 + 0.018 * chance(k + j), b - u + 0.03, joints[j] - joints[j - 1] + 0.03, 0.012, color(j % 2 ? 0x74635c : 0x625855).multiplyScalar(tone));
    }
    weatheredBoards(e, u, b, () => end, eave, [0x8f8878, 0x877a69], { seed: 50 + k, width: 0.17, depth: 0 });
    u = b;
    k++;
  }
}

/** Side of the orchard (pnQHj0, 0NAm4D): old grey boards under the eave, downpipe, loft hatch, low outhouse and glazed door under its slab. */
function westSide(mesh) {
  const e = segment([-122.3, -73.0], [-127.9, -57.3], -1), { eave } = levels(e, mesh, () => 78.4), { batches } = getBuildingContext();
  weatheredBoards(e, 11.4, 14.3, (u) => 74.6 + 0.16 * (chance(Math.round(u * 6)) - 0.5), eave, [0xa39d98, 0x74645f], { seed: 71, width: 0.165, depth: 0.05 });
  const pipe = 15.05, foot = groundUnder(e, pipe, 0.14);
  beam("paint", e.at(pipe, eave(pipe) + 0.04, 0.3), e.at(pipe, eave(pipe) - 0.35, 0.13), 0.045, 0x84898c, true);
  beam("paint", e.at(pipe, eave(pipe) - 0.35, 0.13), e.at(pipe, foot, 0.13), 0.045, 0x84898c, true);
  for (const y of [71.9, 74.1, 76.2]) beam("paint", e.at(pipe, y, 0.13), e.at(pipe, y + 0.05, 0.13), 0.058, 0x6d7275, true);
  const a = 4.7, b = 7.7, out = 2.15, base = 71.0, low = 73.32, roofOf = (d) => 74.22 - (0.52 * d) / out;
  const P = (u, d) => { const [x, , z] = e.at(u, 0, d); return [x, z]; };
  const front = segment(P(a, out), P(b, out), -1), north = segment(P(a, 0), P(a, out), -1), south = segment(P(b, out), P(b, 0), -1), wall = color(0xb9b0a0);
  facadePanel(front, "roughcast", 0, front.len, base, base, roofOf(out), roofOf(out), wall);
  facadePanel(north, "roughcast", 0, out, base, base, roofOf(0), roofOf(out), wall);
  // South front: cement pier, brown boards, narrow door behind its wire mesh; logs piled on the lintel, under the sheets.
  const [d0, d1, d2] = [0.5, 1.2, 1.98], sill = groundUnder(south, 1.6, 0.1);
  facadePanel(south, "roughcast", 0, d0, base, base, low, low, wall);
  facadePanel(south, "roughcast", d2, out, base, base, low, low, wall);
  facadePanel(south, "roughcast", d0, d2, base, base, sill, sill, wall);
  facadePanel(south, "paint", d0, d2, sill, sill, low - 0.12, low - 0.12, color(0x17140f), -0.12);
  fixtureBox(south, "roughcast", out / 2, low - 0.03, 0, out, 0.18, 0.12, 0xb9b0a0);
  for (let k = 0; k < 4; k++) fixtureBox(south, "timber", mix(d0, d1, (k + 0.5) / 4), (sill + low - 0.14) / 2, 0.0, 0.17, low - 0.14 - sill, 0.035, [0xb3a498, 0xa56d50, 0xb0745a, 0x966049][k]);
  for (const [u, w] of [[d1 + 0.07, 0.13], [d2 - 0.12, 0.2]]) fixtureBox(south, "timber", u, (sill + low - 0.3) / 2, 0.0, w, low - 0.3 - sill, 0.045, 0xb27c5a);
  for (const [y, h] of [[low - 0.36, 0.13], [sill + 0.3, 0.5]]) fixtureBox(south, "timber", (d1 + d2) / 2, y, 0.0, d2 - d1, h, 0.045, 0xa8714f);
  for (let k = 1; k < 9; k++) beam("iron", south.at(d1 + 0.13 + 0.045 * k, sill + 0.55, -0.02), south.at(d1 + 0.13 + 0.045 * k, low - 0.42, -0.02), 0.006, 0x5b5852);
  const room = (u) => roofOf(out - u) - 0.09;
  facadePanel(south, "paint", 0, out, low, low, room(0), room(out), color(0x1d1814), -0.3);
  for (let row = 0, k = 0; row < 7; row++) for (let u = 0.12 + 0.05 * (row % 2); u < out - 0.04; k++) {
    const r = 0.042 + 0.03 * chance(k * 3 + 1), y = low + 0.1 + row * 0.105;
    if (y + r < room(u)) beam("timber", south.at(u, y, -0.34), south.at(u + 0.02, y, 0.02 + 0.06 * chance(k + 7)), r, [0xb4a693, 0x9c8b78, 0xc2b4a0][k % 3], true);
    u += 2 * r + 0.012;
  }
  // Sheets, rusted on the slope and grey against the wall, on their purlins.
  const R = (u, d, drop = 0) => e.at(u, roofOf(d) + 0.02 - drop, d), corners = [[a - 0.2, 0], [b + 0.2, 0], [b + 0.2, out + 0.3], [a - 0.2, out + 0.3]];
  sheet(batches, "rustedZinc", ...corners.map(([u, d]) => R(u, d)), 0x9a7466, "top");
  sheet(batches, "timber", ...corners.map(([u, d]) => R(u, d, 0.05)), 0x7d6a58, "bottom");
  for (const [i, j] of [[1, 2], [2, 3], [3, 0]]) beam("timber", R(...corners[i], 0.06), R(...corners[j], 0.06), 0.045, 0x8f8071, false, 0.11);
  sheet(batches, "zinc", e.at(a, roofOf(0) + 0.3, 0.03), e.at(b + 0.25, roofOf(0) + 0.36, 0.03), R(b + 0.25, 0.22, -0.02), R(a, 0.22, -0.02), 0x9a9f9f, "top");
  // Hatch of the loft at the corner of the meadow.
  fixtureBox(e, "timber", 1.42, 77.55, 0.02, 0.8, 1.15, 0.06, 0x877869);
  fixtureBox(e, "paint", 1.42, 77.55, 0.055, 0.6, 0.95, 0.012, 0x12100e);
  // Door beside the outhouse: four panes above, a slab for its lintel.
  const g = 8.55, step = groundUnder(e, g, 0.12) + 0.02;
  setDoor(e, g, step, 0.86, 1.78, 0x7d6a5e);
  fixtureBox(e, "stone", g + 0.05, step + 1.88, 0.07, 1.55, 0.17, 0.22, 0xd3ccbf);
}

const groundUnder = (e, u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };

function southGable(mesh, e, lo, hi) {
  const { eave, foot } = levels(e, mesh, (u) => 79.3 - 0.465 * Math.abs(u - 8));
  // Stone up to the boards: lower on the west side, up to the sill of the loft on the east side.
  const top = (u) => (u < 9.8 ? FLOOR : 76.3);
  const wash = flaked(WASH.filter(([u]) => u > lo && u < hi).toSpliced(0, 0, [lo, FLOOR])).concat([[hi, 74]]);
  const post = hi - 0.6; // corner repaired with cement
  for (let i = 1; i < wash.length; i++) {
    const [[a, p], [b, q]] = [wash[i - 1], wash[i]];
    const cuts = [a, ...[9.8, SLATS[0], SLATS[1], post].filter((c) => c > a && c < b), b];
    for (let k = 1; k < cuts.length; k++) {
      const [s, t] = [cuts[k - 1], cuts[k]], m = (s + t) / 2, low = (u) => mix(p, q, (u - a) / (b - a)), head = m > SLATS[0] && m < SLATS[1] ? SLATS[2] : top(m);
      if (m > post) {
        facadePanel(e, "aged", s, t, foot(s), foot(t), 73.8, 73.8, color(0xb1aa9b));
        facadePanel(e, "limed", s, t, 73.8, 73.8, head, head, color(LIME));
        continue;
      }
      facadePanel(e, "stone", s, t, foot(s), foot(t), low(s), low(t), color(RUBBLE));
      if (head > Math.max(low(s), low(t)) + 0.01 || low(s) !== low(t)) facadePanel(e, "limed", s, t, low(s), low(t), Math.max(head, low(s)), Math.max(head, low(t)), color(LIME));
    }
  }
  // Boards in two rows, the upper one lapping over the lower one, none sawn at the same length.
  const [old, bleached] = [[0xc2a084, 0xc07a55], [0xcdb49c, 0xc08a66]], uneven = (level, by, seed) => (u) => (typeof level === "number" ? level : level(u)) + by * (chance(seed + Math.round(u * 6)) - 0.5);
  const lap = (u) => Math.min(eave(u) - 0.5, 76.5 + 0.02 * u);
  weatheredBoards(e, lo, 9.8, uneven((u) => (u < 6.4 ? 74.54 : mix(74.54, 74.26, (u - 6.4) / 3.4)), 0.2, 3), (u) => lap(u) + 0.14, bleached, { seed: 17, width: 0.165, dry: 0.35 });
  weatheredBoards(e, lo, 9.8, uneven(lap, 0.34, 11), eave, old, { seed: 41, width: 0.165, depth: 0.05, dry: 0.4 });
  weatheredBoards(e, 9.8, SLATS[0], uneven(76.2, 0.1, 5), eave, old, { seed: 29, width: 0.17 });
  weatheredBoards(e, SLATS[0], SLATS[1], () => SLATS[3], eave, old, { seed: 31, width: 0.17 });
  weatheredBoards(e, SLATS[1], hi, () => 76.25, eave, old, { seed: 37, width: 0.17 });
  // Loft opening closed by loose slats, dark behind them.
  const [a, b, y0, y1] = SLATS;
  facadePanel(e, "paint", a, b, y0, y0, y1, y1, color(0x211d1a), -0.12);
  for (const u of [a, b]) fixtureBox(e, "timber", u, (y0 + y1) / 2, 0.02, 0.13, y1 - y0 + 0.1, 0.13, 0x84705e);
  for (let k = 0; k < 7; k++) beam("timber", e.at(a, y0 + 0.12 + k * 0.23, 0.03), e.at(b, y0 + 0.1 + k * 0.23 + 0.05 * ((k * 5) % 3), 0.03), 0.085, k % 2 ? 0x806a57 : 0x94806c);
  // Whitened ends of the floor beams, a hand out of the wall (gJ0ncBh0).
  for (const [u, y] of [[4.9, 72.2], [6.35, 72.16], [7.65, 72.15], [9.0, 72.17]]) beam("timber", e.at(u, y, -0.1), e.at(u + 0.015, y - 0.01, 0.11), 0.105, 0xc9beab, true);
  // Low rusted door, sunk opening and vent.
  const sill = foot(7.65) + 0.25;
  fixtureBox(e, "rustedZinc", 7.65, (sill + 71.6) / 2, 0.03, 0.86, 71.6 - sill, 0.05, 0xb59c8c);
  fixtureBox(e, "timber", 7.65, 71.66, 0.05, 1.15, 0.12, 0.14, 0x8c7a68);
  fixtureBox(e, "paint", 4.15, foot(4.15) + 0.62, 0.015, 0.44, 0.5, 0.03, 0x24201d);
  fixtureBox(e, "paint", 6.3, 74.25, 0.012, 0.22, 0.2, 0.02, 0x1d1a18);
  // Small arched door of the stable loft.
  archFace(e, 12.35, 72.75, 0.98, 1.45, "timber", 0xa79b89, 0.06, "stone");
  for (let k = 0; k < 4; k++) fixtureBox(e, "timber", 12.07 + k * 0.187, 73.3, 0.05, 0.175, 1.1, 0.05, [0x9b8a78, 0x8c7966, 0xa4917d, 0x877462][k]);
}
