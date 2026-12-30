// Retaining wall of the lawn in front of the town hall (LqfyHs, n21lfl, ldxdWf, 2iQTcb, psfAJA, October 2024): rough courses of schist from the
// west corner to the end that turns back to the pier of the garage; sheet of iron that holds the lawn there; leaves of the cherry tree at the foot.
import { quality } from "../../core/quality.js";
import { color, mix, noise, seedRandom } from "../../core/utils.js";
import { LAWN_FACE, LAWN_RETURN, LAWN_WALL, LOW_END } from "../../world/schoolStreet.js";
import { getBuildingContext } from "../context.js";
import { dryGrass, hangingGrass } from "../dryGrass.js";
import { fallenLeaves } from "../fallenLeaves.js";
import { beam } from "../primitives.js";
import { rock, squaredRubble } from "../stonework.js";
import { corrugated } from "./logShelters.js";

const THICK = 0.42;
const warm = (scale) => (hex) => color(hex).multiply(color(0xfffbef)).multiplyScalar(scale);
// The plain rock of the light profiles is darker than the textured one.
const SCHIST = [0xd2c8b4, 0xbdb6a6, 0xd9c7a4, 0xb3b0a6, 0xdcc296, 0xc6b99f, 0xcfc9ba, 0xada491].map(warm(quality.groundLayers ? 1.4 : 1.7));
const GREEN = [0x5c7a2c, 0x6e8a38, 0x4c6a26, 0x7f9444];

/** Face of the wall, from the pier of the garage round the corner to its west end: distances along it, points in front of it, level of its crest. */
function facing() {
  const points = [LAWN_RETURN, ...LAWN_FACE], runs = [0];
  for (let k = 1; k < points.length; k++) runs.push(runs[k - 1] + Math.hypot(points[k][0] - points[k - 1][0], points[k][1] - points[k - 1][1]));
  const leg = (s) => { let k = 1; while (k < runs.length - 1 && s > runs[k]) k++; return k; };
  const normal = (k) => { const [a, b] = [points[k - 1], points[k]], l = runs[k] - runs[k - 1]; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  // On the bisector at each bend, so that both sides meet whatever their relief.
  const mitre = (k) => { const [p, q] = [normal(k), normal(k + 1)], f = 1 + p[0] * q[0] + p[1] * q[1]; return [(p[0] + q[0]) / f, (p[1] + q[1]) / f]; };
  const at = (s, y, out) => {
    const k = leg(s), t = (s - runs[k - 1]) / (runs[k] - runs[k - 1]), [a, b] = [points[k - 1], points[k]], from = k > 1 ? mitre(k - 1) : normal(k), to = k < runs.length - 1 ? mitre(k) : normal(k);
    return [mix(a[0], b[0], t) + mix(from[0], to[0], t) * out, y, mix(a[1], b[1], t) + mix(from[1], to[1], t) * out];
  };
  const top = (s) => { const k = leg(s); return mix(points[k - 1][2], points[k][2], (s - runs[k - 1]) / (runs[k] - runs[k - 1])) + 0.022 * Math.sin(s * 2.3) + 0.014 * Math.sin(s * 5.9 + 1); };
  return { at, top, corner: runs[1], middle: runs[3], end: runs.at(-1), normal: (s) => normal(leg(s)) };
}

/** One masonry from the garage to the west end: schist of every size in rough courses, bedded in a lime that hardly shows; the crest shows the same stones. */
function masonry({ at, top, corner, end, normal }, random) {
  const { ground } = getBuildingContext(), foot = (s) => { const [x, , z] = at(s, 0, 0.12); return ground(x, z) - 0.12; };
  const look = { tones: SCHIST, mortar: color(0xc6bba5).multiplyScalar(quality.groundLayers ? 1.05 : 0.95), joint: 0.016, proud: 0.03 };
  for (const [k, [from, to]] of [[0, corner], [corner, end]].entries()) {
    squaredRubble({ ...look, length: to - from, low: (s) => foot(from + s) - top(from + s), high: 0, place: (s, y, out) => at(from + s, top(from + s) + y, out), module: [0.155, 0.088], seed: 149 + k });
    squaredRubble({ ...look, length: to - from, low: () => -THICK, high: 0, place: (s, y, out) => at(to - s, top(to - s) + out, y), module: [0.2, 0.15], seed: 153 + k });
  }
  // A few stones of the crest stand higher than the others.
  for (let s = 0.3; s < end - 0.3; s += mix(0.5, 1.5, random())) {
    const [x, y, z] = at(s, top(s) + 0.005, -0.15 - 0.08 * random()), [nx, nz] = normal(s), r = mix(0.12, 0.19, random());
    rock(x, y, z, r, r * 0.42, r * 0.75, Math.atan2(nx, nz) + 0.3 * (random() - 0.5), color(SCHIST[Math.floor(random() * SCHIST.length)]).multiplyScalar(0.8), s * 7);
  }
}

export function addLawnWall() {
  const { batches, ground } = getBuildingContext(), wall = facing(), random = seedRandom(1490);
  masonry(wall, random);
  westEnd();
  leafDrift(wall);
  ironSheet();
  const { at, top, corner, end } = wall;
  // Grass and weeds of the lawn that hang over the crest, tufts at the foot.
  const crest = [];
  for (let s = 0.6; s < end - 0.2; s += mix(0.12, 0.5, random())) { const [x, y, z] = at(s, top(s) + 0.02, -0.3 + 0.14 * random()), [nx, nz] = wall.normal(s); if (random() < 0.7) crest.push([x, y, z, nx, nz]); }
  hangingGrass(batches.standingGrass, crest, 26, 1491, 0.32, GREEN);
  const tufts = Array.from({ length: 34 }, () => corner + (end - corner) * random() ** 1.5);
  dryGrass(batches.standingGrass, 1500, (r, i) => { const s = Math.min(end, Math.max(corner - 0.3, tufts[i % tufts.length] + 0.32 * (r() - 0.5))), [x, , z] = at(s, 0, 0.03 + 0.13 * r() * r()); return [x, ground(x, z), z]; }, 1492, 0.24, GREEN);
}

/** Leaves of the cherry tree blown against the foot of the wall: deep in the angle, thin and ragged towards the street, more of them under the tree. */
function leafDrift({ at, middle, end }) {
  const { batches, ground } = getBuildingContext(), from = middle - 1.2, to = end + 3.1, last = at(end, 0, 0), [ex, ez] = [LOW_END.at(-1)[0] - last[0], LOW_END.at(-1)[1] + 0.25 - last[2]], way = Math.hypot(ex, ez);
  const clump = (s) => 0.55 + 0.25 * Math.sin(s * 1.9 + 0.6) + 0.2 * Math.sin(s * 4.7 + 2) + 0.12 * Math.sin(s * 11.3);
  const spot = (random) => {
    const s = mix(from, to, random()), stray = random() < 0.12, reach = (stray ? 1.5 : 0.17 + 0.27 * clump(s)) * Math.abs(random() + random() + random() - 1.5) / 0.75, keep = Math.min(1, (s - from) / 3.2) * Math.min(1, (to - s) / 1.4) * (0.35 + 0.65 * clump(s));
    if (random() > keep) return null;
    const [x, , z] = s < end ? at(s, 0, 0.05 + reach) : [last[0] + (ex / way) * (s - end) - (ez / way) * reach * -1 * 0.2, 0, last[2] + (ez / way) * (s - end) + 0.05 + reach];
    return [x, ground(x, z), z, stray ? 0 : Math.exp(-reach * 3.2) * keep];
  };
  fallenLeaves(batches.standingGrass, 8500, spot, { seed: 1494 });
}

/** West corner and its broken end: big stones, one step lower after the other. */
function westEnd() {
  const [x0, z0, y0] = LAWN_WALL.at(-1);
  rock(x0 + 0.1, y0 + 0.12, z0, 0.3, 0.26, 0.25, 0.5, 0xb3b1aa, 3);
  for (let i = 1; i < LOW_END.length; i++) {
    const [a, b] = [LOW_END[i - 1], LOW_END[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(length / 0.42), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, foot = mix(a[3], b[3], t) - 0.12, top = mix(a[2], b[2], t) - 0.1 * noise(i * 7 + k), rows = Math.max(1, Math.round((top - foot) / 0.27)), high = (top - foot) / rows;
      for (let r = 0; r < rows; r++) {
        const s = t + (r % 2 ? 0.45 : 0) / n, q = i * 31 + k * 7 + r * 3;
        rock(mix(a[0], b[0], s), foot + high * (r + 0.5), mix(a[1], b[1], s) - 0.05 * r, 0.25 + 0.05 * noise(q), high * 0.56, 0.24 + 0.05 * noise(q + 1), yaw + 0.3 * (noise(q + 2) - 0.5), 0xb6b3aa, q);
      }
    }
  }
}

/** Sheet of corrugated iron on edge from the corner of the chalet to the wall, nailed to three stakes: it holds the grass off the garage. */
function ironSheet() {
  const { ground } = getBuildingContext(), a = [-19.02, -7.5], b = [-18.3, -5.72], low = Math.max(ground(...a), ground(...b)) - 0.06, high = low + 0.95;
  corrugated([[a[0], low, a[1]], [a[0], high, a[1]], [b[0], high - 0.05, b[1]], [b[0], low, b[1]]], 0xdcdcd4, { rust: 0.3, seed: 149 });
  for (const t of [0.04, 0.5, 0.96]) { const [x, z] = [mix(a[0], b[0], t) - 0.045, mix(a[1], b[1], t) + 0.018]; beam("timber", [x, ground(x, z) - 0.2, z], [x, high + 0.03, z], 0.045, 0x7d7263, true); }
}
