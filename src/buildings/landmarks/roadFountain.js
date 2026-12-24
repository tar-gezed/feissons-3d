// Fountain of the church road, below house 99: four concrete troughs in a row under their tap pillar, the rubble wall
// of the lawn, the curved garden stair of stone slabs and its planters (plan in world/roadFountain.js).
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { LAWN_WALL, NOSINGS, TROUGHS, YARD, tread } from "../../world/roadFountain.js";
import { getBuildingContext } from "../context.js";
import { ball, beam, box, pottedFlowers, profile, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { rock, rubbleWall } from "../stonework.js";
import { trough, waterJet } from "../trough.js";

const CONCRETE = 0x7d7f76, DEEP = 0.96, IRON = 0x5a3c2c;
const slope = (x) => (x > 197.3 ? 0.127 : 0.1145);

function troughs() {
  const spout = [193.4, 30.82];
  for (const [k, [x0, z0, dx, dz, rim]] of TROUGHS.entries()) {
    const at = (u, v, y) => [x0 + dx * u + dz * v, y, z0 + dz * u - dx * v], long = k === 3 ? 2.04 : k === 1 ? 2.12 : k ? 1.98 : 2.11;
    // Green weed in the first ones, yellow algae in the last, which the water reaches slowly.
    trough(at, { length: long, width: DEEP, top: rim, foot: 61.96 + (k === 3 ? 0.06 : 0), floor: rim - 0.42, wall: 0.085, lean: 0.03, corner: 0.02, water: rim - 0.075 - 0.01 * k,
      spout: k ? null : spout, shade: [CONCRETE, 0x82837a, 0x85867c, 0x88877d][k], inside: [0x4a5330, 0x4d5236, 0x66644c, 0x625c30][k] });
    // Iron clamps that hold the ends of the moulds.
    const front = segment([at(0, -0.012, 0)[0], at(0, -0.012, 0)[2]], [at(long, -0.012, 0)[0], at(long, -0.012, 0)[2]], -1);
    if (k < 3) for (const u of [0.1, long - 0.1]) {
      beam("paint", front.at(u - (u > 1 ? 0.03 : 0), rim - 0.34, 0.012), front.at(u + (u > 1 ? 0.03 : 0), rim - 0.08, 0.004), 0.042, IRON, false, 0.014);
      for (const y of [rim - 0.31, rim - 0.12]) ball("paint", ...front.at(u, y, 0.018), 0.014, 0.014, 0.014, 0, IRON);
    }
  }
  // Worn kerb in two steps along the foot of the troughs, broken here and there.
  for (const [from, to, out, high, shade] of [
    [195.2, 196.15, 0.1, 0.13, 0x77756c], [196.17, 197.2, 0.105, 0.115, 0x7c7a70], [197.42, 198.25, 0.11, 0.15, 0x7b796f], [198.28, 199.15, 0.12, 0.125, 0x807e74],
    [195.5, 196.1, 0.3, 0.05, 0x747268], [196.2, 196.85, 0.31, 0.035, 0x7a776d], [197.5, 198.5, 0.32, 0.06, 0x76746a],
  ]) {
    const front = (x) => 31.42 + (x - 192.92) * slope(x), mid = (from + to) / 2, z = front(mid) + out;
    box("plaster", mid, ground(mid, z + 0.2) + high / 2 - 0.12, z, to - from, high + 0.24, 0.2, -Math.atan(slope(from)) + 0.02 * Math.sin(from * 9), shade);
  }
  // Pillar: cast shaft, cap with bevelled edges, board, bent iron spout and its moss.
  const [px, pz] = [193.38, 30.2], face = segment([px - 0.245, pz + 0.245], [px + 0.245, pz + 0.245], -1);
  box("plaster", px, 62.6, pz, 0.49, 1.5, 0.49, 0, 0xb9b7ae);
  profile(px, 63.34, pz, [[0.4, 0], [0.43, 0.03], [0.43, 0.09], [0.33, 0.15], [0, 0.165]], Math.PI / 4, "plaster", 0xaeaca3, 4);
  signBoard("eauPotable", face, 0.245, 62.88, 0.03, { thick: 0.035, scale: 1.05 });
  const bend = [[0.17, 63.0, 0], [0.2, 63.08, 0.05], [0.25, 63.17, 0.12], [0.265, 63.17, 0.3], [0.265, 63.1, 0.37]];
  for (let k = 1; k < bend.length; k++) beam("paint", face.at(...bend[k - 1]), face.at(...bend[k]), 0.016, 0x4b4a47, true);
  waterJet([spout[0], 63.09, spout[1]], [spout[0], TROUGHS[0][4] - 0.075, spout[1]], 0.008);
}


function lawnWall() {
  const nearest = (x, z) => {
    let best = Infinity, level = 0;
    for (let k = 1; k < LAWN_WALL.length; k++) {
      const [a, b] = [LAWN_WALL[k - 1], LAWN_WALL[k]], [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (d < best) [best, level] = [d, mix(a[3], b[3], t)];
    }
    return level;
  };
  rubbleWall(LAWN_WALL.map(([x, z]) => [x, z]), { topAt: nearest, width: 0.36, shade: 0x7f7d75, flat: 0x86847b });
}

function stair() {
  const { rock: slab } = getBuildingContext().batches, uv = (p) => [p[0] * 0.8, p[2] * 0.8];
  for (let k = 0; k + 1 < NOSINGS.length; k++) {
    const top = tread(k), [a, b, c, d] = NOSINGS[k], [e, f, g, h] = NOSINGS[k + 1], tone = color([0x9f9c93, 0x939189, 0xaaa69c, 0x98958b][(k * 7) % 4]);
    // Slab a little under the next one, its nosing past the riser and never quite straight.
    const out = [(c + a - e - g) / 2, (d + b - f - h) / 2], l = Math.hypot(...out), n = out.map((v) => v / l), wear = 0.012 * (noise(k * 3.7) - 0.5), past = 0.035;
    const front = [[a + n[0] * past, b + n[1] * past], [mix(a, c, 0.5) + n[0] * (past + wear), mix(b, d, 0.5) + n[1] * (past + wear)], [c + n[0] * past, d + n[1] * past]];
    const back = [[g - n[0] * 0.08, h - n[1] * 0.08], [e - n[0] * 0.08, f - n[1] * 0.08]];
    const ring = [...front, ...back], up = ring.map(([x, z], i) => [x, top + (i < 3 ? -0.006 : 0.004), z]), low = ring.map(([x, z]) => [x, top - 0.065, z]);
    const facing = (three, wanted) => {
      const [p, q, r] = three, s = [0, 1, 2].map((i) => q[i] - p[i]), t = [0, 1, 2].map((i) => r[i] - p[i]);
      const m = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]];
      return m[0] * wanted[0] + m[1] * wanted[1] + m[2] * wanted[2] > 0 ? three : [p, r, q];
    };
    const put = (three, wanted, shade, map) => { const f3 = facing(three, wanted); slab.tri(...f3, shade, f3.map(map)); };
    for (let i = 1; i < 4; i++) put([up[0], up[i], up[i + 1]], [0, 1, 0], tone, uv);
    for (let i = 0; i < 2; i++) for (const three of [[low[i], low[i + 1], up[i + 1]], [low[i], up[i + 1], up[i]]]) put(three, [n[0], 0, n[1]], tone, (p) => [Math.hypot(p[0] - a, p[2] - b), p[1]]);
    for (const [i, j, w] of [[2, 3, 1], [4, 0, -1]]) for (const three of [[low[i], low[j], up[j]], [low[i], up[j], up[i]]]) put(three, [(c - a) * w, 0, (d - b) * w], tone, (p) => [p[0] + p[2], p[1]]);
    // Riser in the shade of the nosing.
    const riser = [[a, b], [c, d]].map(([x, z]) => [x - n[0] * 0.03, z - n[1] * 0.03]), foot = top - 0.3, dark = color(0x7f7c73);
    const four = [[riser[0][0], foot, riser[0][1]], [riser[1][0], foot, riser[1][1]], [riser[1][0], top - 0.06, riser[1][1]], [riser[0][0], top - 0.06, riser[0][1]]];
    for (const three of [[four[0], four[1], four[2]], [four[0], four[2], four[3]]]) put(three, [n[0], 0, n[1]], dark, (p) => [Math.hypot(p[0] - a, p[2] - b), p[1]]);
  }
  // Poured kerb between the treads and the planters.
  for (let k = 7; k + 1 < NOSINGS.length; k++) {
    const point = (i) => { const [a, b, c, d] = NOSINGS[i], l = Math.hypot(c - a, d - b); return [a - ((c - a) / l) * 0.05, tread(i) - 0.15, b - ((d - b) / l) * 0.05]; };
    beam("plaster", point(k), point(k + 1), 0.11, 0x807d74, false, 0.3);
  }
}

function planters() {
  const level = (y) => () => y, wall = (line, top, seed) => rubbleWall(line, { topAt: level(top), width: 0.24, shade: 0xa29d90, cap: 0xa39f94, seed });
  wall([[183.24, 23.62], [182.68, 24.88], [183.55, 25.0]], YARD + 0.72, 11);
  wall([[184.92, 23.2], [185.14, 24.72]], 64.33, 17);
  wall([[185.0, 22.72], [187.62, 22.56]], 65.02, 23);
  wall([[185.6, 21.62], [187.92, 21.5]], 65.62, 29);
  const white = [0xf4f2ea, 0xfbfaf6], lilac = [0xb0a0cc, 0xd8cfe4];
  for (const [x, z, r, tints] of [[183.5, 24.05, 0.3, white], [183.9, 24.3, 0.5, lilac], [183.3, 24.45, 0.3, white], [185.5, 23.6, 0.36, white], [186.2, 23.2, 0.4, white], [186.8, 22.95, 0.28, lilac], [186.3, 22.1, 0.34, white], [187.2, 22.05, 0.3, white], [187.0, 21.2, 0.24, lilac]])
    pottedFlowers(x, ground(x, z) - 0.01, z, r * 0.95, tints, { kind: "daisies" });
}

/** Dead plum trunk left standing on the lawn, and the erratic block above it. */
function lawn() {
  const [x, z] = [198.6, 27.75], foot = ground(x, z) - 0.15, bark = 0x8b877d;
  const { timber, logEnd } = getBuildingContext().batches, SIDES = 14, tall = [[0, 0.33], [0.12, 0.26], [0.45, 0.225], [0.8, 0.24], [1.25, 0.21], [1.7, 0.205], [2, 0.2]];
  const point = (a, [h, r]) => { const k = r * (1 + 0.07 * Math.sin(a * 3 + h * 2) + 0.05 * Math.sin(a * 5 - h * 5)); return [x - 0.13 * h + 0.02 * Math.sin(h * 4) + k * Math.cos(a), foot + h, z + k * Math.sin(a)]; };
  for (let k = 0; k < SIDES; k++) {
    const a = (k / SIDES) * 2 * Math.PI, b = ((k + 1) / SIDES) * 2 * Math.PI;
    // In metres from 5 on, past the 0 to 1 of a squared timber: no plank joints on a trunk.
    for (let i = 1; i < tall.length; i++) {
      const [low, high] = [tall[i - 1], tall[i]], tone = color(bark).multiplyScalar(0.8 + 0.4 * noise(k * 1.9));
      timber.quad(point(b, low), point(a, low), point(a, high), point(b, high), tone, [[5 + b * 0.17, 5 + low[0]], [5 + a * 0.17, 5 + low[0]], [5 + a * 0.17, 5 + high[0]], [5 + b * 0.17, 5 + high[0]]]);
    }
    const top = tall.at(-1), at = (g) => [0.5 + 0.46 * Math.cos(g), 0.5 + 0.46 * Math.sin(g)];
    logEnd.tri([x - 0.24, foot + 2, z], point(b, top), point(a, top), color(0x9a9488), [[0.5, 0.5], at(b), at(a)]);
  }
  beam("timber", [x - 0.02, foot + 0.75, z + 0.1], [x + 0.2, foot + 0.98, z + 0.22], 0.055, bark, true);
  rock(199.6, ground(199.6, 22.15) + 0.14, 22.15, 1.15, 0.42, 0.85, 0.4, 0xb9b9b4, 0);
}

export function addRoadFountain() {
  troughs();
  lawnWall();
  stair();
  planters();
  lawn();
}
