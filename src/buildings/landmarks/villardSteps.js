// Steps of the Maison du Villard, rebuilt in 2026: the paved landing, the eighteen steps, the bank of concrete planters beside them and its lavenders
// (photos of the owner; places in world/villardYard.js).
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { quality } from "../../core/quality.js";
import { APRON, BANK_TIERS, bankAt, homeAt, LANDING, PATIO, STEPS } from "../../world/villardYard.js";
import { getBuildingContext } from "../context.js";
import { flowerBed } from "../flowerBeds.js";
import { castStep, facing, setts } from "../paving.js";
import { plantFlower } from "../planting.js";
import { object, polygonSurface } from "../primitives.js";
import { level } from "./villardFrame.js";

const PEBBLE = new T.IcosahedronGeometry(1, 1);
/** Tumbled concrete pavers, light and dark greys. */
const PAVERS = [0xc6cbd1, 0xb2b9c2, 0x9fa7b0, 0xc3c6c7, 0xabb1b6, 0xd2d3d1];
const toWorld = (du, dv) => [0.98499 * du - 0.17263 * dv, -0.17263 * du - 0.98499 * dv];

function landing() {
  const { batches } = getBuildingContext(), { outline, level: h } = LANDING, half = Math.SQRT1_2;
  // Kerb along the slabs, then round the garden side.
  castStep(homeAt(...outline[0]), homeAt(...outline[1]), h, toWorld(1, 0), { foot: h - PATIO.level + 0.1, seed: 3 });
  const inner = outline.map(([u, v], i) => [i < 2 ? u + 0.08 : u, v]);
  setts(inner.map((p) => homeAt(...p)), h - 0.004, { from: homeAt(11.38, 6), along: toWorld(half, half), tones: PAVERS, seed: 1, shift: 0 });
  for (let i = 1; i < 4; i++) {
    const a = homeAt(...inner[i]), b = homeAt(...inner[i + 1]), out = i === 3 ? toWorld(1, 0) : toWorld(0, -1);
    facing(batches.aged, [[a[0], h - 0.25, a[1]], [b[0], h - 0.25, b[1]], [b[0], h - 0.012, b[1]], [a[0], h - 0.012, a[1]]], [out[0], 0, out[1]], color(0x9c978c));
  }
}

/** Rough white concrete between the last kerb and the road, its worn edge run out by hand over the asphalt. */
function apron(h) {
  const { batches } = getBuildingContext(), tone = color(0xb2b3ae), edge = [];
  for (let i = 0; i < APRON.length - 1; i++) {
    const [a, b] = [APRON[i], APRON[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 0.07)), side = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
    for (let k = 0; k < n; k++) { const t = k / n, w = i || k ? 0.035 * (noise(i * 7.3 + k * 1.9) - 0.5) : 0; edge.push([mix(a[0], b[0], t) + side[0] * w, mix(a[1], b[1], t) + side[1] * w]); }
  }
  edge.push(APRON.at(-1));
  polygonSurface(edge.map((p) => homeAt(...p)), batches.roughcast, tone, () => h - 0.004);
  // Its rim, thinned out down to the asphalt; `out` is a hand's breadth away from the slab.
  const rim = edge.map((p, i) => {
    const a = edge[Math.max(0, i - 1)], b = edge[Math.min(edge.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), w = 0.05 + 0.03 * noise(i * 3.7);
    return [p[0] - ((b[1] - a[1]) / l) * -w, p[1] + ((b[0] - a[0]) / l) * -w];
  });
  for (let i = 1; i < edge.length; i++) {
    const [a, b, c, d] = [edge[i - 1], edge[i], rim[i], rim[i - 1]].map((p) => homeAt(...p));
    facing(batches.roughcast, [[d[0], h - 0.06, d[1]], [c[0], h - 0.06, c[1]], [b[0], h - 0.004, b[1]], [a[0], h - 0.004, a[1]]], [0, 1, 0], tone, [d, c, b, a].map((p) => p.map((x) => x * 0.38)));
  }
}

/** A cast kerb, small pavers behind it up to the next one. */
function steps() {
  const { batches } = getBuildingContext();
  STEPS.forEach(({ near, far, up, deep, level: h }, k) => {
    const back = toWorld(...up), a = homeAt(...near), b = homeAt(...far), cross = [(b[0] - a[0]), (b[1] - a[1])], wide = Math.hypot(...cross), at = (p, d) => [p[0] + back[0] * d, p[1] + back[1] * d];
    castStep(a, b, h, back, { seed: k + 5, foot: 0.21 });
    if (k === STEPS.length - 1) return apron(h);
    const next = STEPS[k + 1], ends = next ? [homeAt(...next.far), homeAt(...next.near)] : [at(b, deep), at(a, deep)], c = ends[1], tread = [at(a, 0.08), at(b, 0.08), next ? [ends[0][0] + (b[0] - ends[0][0]) * 0.02, ends[0][1] + (b[1] - ends[0][1]) * 0.02] : ends[0], c];
    setts(tread, h - 0.004, { from: at(a, 0.083), along: cross.map((x) => x / wide), tones: PAVERS, seed: k * 3 + 11, shift: 0 });
    // Sides of the tread, down into the grass and into the bank.
    for (const [p, q, s] of [[tread[0], tread[3], -1], [tread[1], tread[2], 1]]) facing(batches.aged, [[p[0], h - 0.3, p[1]], [q[0], h - 0.3, q[1]], [q[0], h - 0.012, q[1]], [p[0], h - 0.012, p[1]]], [cross[0] * s, 0, cross[1] * s], color(0x9c978c));
  });
}

/** Planter of a dry-laid bank, front of the shell: angle from its middle, depth of the flute. Three broad faces, two narrow ribs between thin grooves. */
const WIDE = 0.34, HOLLOW = 0.048, SOIL = 0.055;
const FLUTES = [[-90, 0], [-74, 0], [-58, 0], [-45, 0], [-43.5, 1], [-38.5, 1], [-37, 0], [-27, 0], [-25.5, 1], [-20.5, 1], [-19, 0], [-6.5, 0], [6.5, 0], [19, 0], [20.5, 1], [25.5, 1], [27, 0], [37, 0], [38.5, 1], [43.5, 1], [45, 0], [58, 0], [74, 0], [90, 0]]
  .map(([a, d]) => { const t = (a * Math.PI) / 180, r = WIDE / 2 - 0.002 - d * 0.013; return [r * Math.sin(t), r * Math.cos(t) * 1.06]; });

/** One planter: a rounded, fluted shell of rough concrete, open at the back, its earth a hand's breadth under the rim. `along`: the row, `out`: its front. */
function planter(u, v, along, out, low, high, tone, n) {
  const { batches } = getBuildingContext(), shell = quality.groundLayers ? batches.stone : batches.plaster, slide = 5 * noise(n * 1.9), rise = 7 * noise(n * 3.1);
  const at = ([a, o], y) => { const [x, z] = homeAt(u + along[0] * a + out[0] * (o - 0.115), v + along[1] * a + out[1] * (o - 0.115)); return [x, y, z]; };
  const world = (a, o) => { const [x, z] = toWorld(along[0] * a + out[0] * o, along[1] * a + out[1] * o); return [x, 0.0001, z]; };
  const outer = FLUTES, inner = FLUTES.map(([a, o]) => { const t = Math.atan2(a, o / 1.06), r = WIDE / 2 - HOLLOW; return [r * Math.sin(t), r * Math.cos(t) * 1.06]; });
  // The straight sides of the U, back to the earth of the bank.
  const ends = (ring) => [[ring[0][0], -0.11], ...ring, [ring.at(-1)[0], -0.11]], A = ends(outer), B = ends(inner), lip = high - 0.008;
  const uvs = (i, y0, y1) => { const s0 = slide + i * 0.021, s1 = s0 + 0.021; return [[s0, y0 + rise], [s1, y0 + rise], [s1, y1 + rise], [s0, y1 + rise]]; };
  for (let i = 1; i < A.length; i++) {
    const [p, q] = [A[i - 1], A[i]], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], side = i === 1 || i === A.length - 1, look = side ? world(m[0], 0) : world(q[1] - p[1] > 0 ? -(q[1] - p[1]) : p[1] - q[1], q[0] - p[0]);
    // Damp and darker at its foot, on the row below.
    const middle = low + (high - low) * 0.3;
    facing(shell, [at(p, low), at(q, low), at(q, middle), at(p, middle)], look, color(tone).multiplyScalar(0.9), uvs(i, low, middle));
    facing(shell, [at(p, middle), at(q, middle), at(q, lip), at(p, lip)], look, tone, uvs(i, middle, lip));
    // Rim, its edge worn round, then the inside down to the earth.
    const mid = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [e, f] = [mid(p, B[i - 1], 0.18), mid(q, B[i], 0.18)];
    facing(shell, [at(p, lip), at(q, lip), at(f, high), at(e, high)], [look[0], 1, look[2]], tone);
    facing(shell, [at(e, high), at(f, high), at(B[i], high), at(B[i - 1], high)], [0, 1, 0], color(tone).multiplyScalar(1.04));
    facing(shell, [at(B[i - 1], high - SOIL - 0.02), at(B[i], high - SOIL - 0.02), at(B[i], high), at(B[i - 1], high)], [-look[0], 0, -look[2]], color(tone).multiplyScalar(0.62));
  }
  polygonSurface(B.map((p) => { const [x, , z] = at(p, 0); return [x, z]; }), batches.dirt, color(0x8d7c62).multiplyScalar(0.8 + 0.3 * noise(n * 4.7)), () => high - SOIL);
  // A few stones came up with the earth.
  for (let k = 0; k < 3; k++) {
    const a = (noise(n * 2.3 + k) - 0.5) * 0.18, o = (noise(n * 5.9 + k * 1.7) - 0.25) * 0.1, r = 0.011 + 0.012 * noise(n + k * 7.7), [x, , z] = at([a, o], 0);
    object(PEBBLE, "rock", x, high - SOIL + r * 0.3, z, r * 1.3, r * 0.8, r, n + k, 0xb5aa98);
  }
}

/** The places of the planters of a tier: side by side along its row, half a planter out of line with the one below. */
const PLANTERS = BANK_TIERS.map(({ points }, tier) => {
  const places = [];
  let owed = tier % 2 ? WIDE / 2 : 0.02;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (owed += l; owed >= WIDE; owed -= WIDE) {
      const t = 1 - (owed - WIDE + WIDE / 2) / l, u = mix(a[0], b[0], t), v = mix(a[1], b[1], t), foot = bankAt(b[2], 0), far = bankAt(b[2], 1);
      const p = points[Math.max(0, i - 3)], q = points[Math.min(points.length - 1, i + 3)], w = Math.hypot(q[0] - p[0], q[1] - p[1]), along = [(q[0] - p[0]) / w, (q[1] - p[1]) / w], side = along[0] * (foot.v - far.v) - along[1] * (foot.u - far.u) > 0 ? 1 : -1;
      places.push({ u, v, at: b[2], foot: foot.foot, along, out: [-along[1] * side, along[0] * side] });
    }
  }
  return places;
});

/** The bank between the parking wall and the steps: rows of planters set back one above the other, earth behind each (photos of the owner). */
function bankTiers() {
  const { batches } = getBuildingContext();
  const inside = (p) => { const f = bankAt(p[2], 0), g = bankAt(p[2], 1), l = Math.hypot(f.u - g.u, f.v - g.v) || 1; return homeAt(p[0] - ((f.u - g.u) / l) * 0.13, p[1] - ((f.v - g.v) / l) * 0.13); };
  BANK_TIERS.forEach(({ base, top, points }, k) => {
    PLANTERS[k].forEach(({ u, v, at, foot, along, out }, i) => planter(u + out[0] * 0.05, v + out[1] * 0.05, along, out, k && at < (PLANTERS[k - 1].at(-1)?.at ?? 0) - 0.02 ? base - 0.03 : Math.min(base - 0.03, foot - 0.25), top + 0.006 * noise(i * 3.3 + k), color(0xd6d6d0).multiplyScalar(0.94 + 0.2 * noise(i * 7.7 + k * 11)), i + k * 40));
    // Earth between this row and the next one, or up to where the bank is no wider.
    const next = BANK_TIERS[k + 1]?.points;
    if (!next) {
      const edge = (p) => { const f = bankAt(p[2], 0), g = bankAt(p[2], 1), l = Math.hypot(f.u - g.u, f.v - g.v) || 1; return homeAt(g.u - ((f.u - g.u) / l) * 0.16, g.v - ((f.v - g.v) / l) * 0.16); };
      for (let i = 1; i < points.length; i++) polygonSurface([inside(points[i - 1]), inside(points[i]), edge(points[i]), edge(points[i - 1])], batches.dirt, color(0x9a8a6c), () => top - SOIL - 0.004);
      return;
    }
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]], back = (p) => { const r = next[Math.min(next.length - 1, Math.round(p[2] * 90))]; return homeAt(r[0], r[1]); };
      polygonSurface([inside(a), inside(b), back(b), back(a)], batches.dirt, color(0x9a8a6c), () => top - SOIL - 0.004);
    }
  });
}

/** Lavenders of the owner's photos, in bloom: plants on the bank that hang over its planters, a soft hedge on the meadow side of the steps. */
function lavenders() {
  const VIOLET = [0xa88adc, 0xc6aee8], MAUVE = [0xb49cd4, 0xd6c6e6], CUT = [0x9aa58a, 0xb4bda0];
  const plant = (kind, [x, z], h, size, tints, yaw, seed) => plantFlower(kind, x, h, z, { size, tints, yaw, seed, high: 0.3 });
  // [tier, planter of its row, size]: each one grows in its planter. The first ones stand clear of the end of the parking wall: no stem goes through it.
  for (const [k, [tier, place, size]] of [
    [6, 2, 0.84], [6, 4, 1.08], [6, 5, 0.8], [6, 7, 1.12], [6, 9, 0.98], [6, 11, 1.1], [6, 13, 0.92], [6, 15, 0.86], [6, 17, 0.66],
    [5, 2, 0.8], [4, 2, 0.84], [3, 3, 0.74], [4, 4, 1.04], [4, 6, 0.82], [4, 9, 0.98], [4, 11, 0.72], [2, 4, 0.9], [2, 6, 0.6], [1, 2, 0.46],
  ].entries()) {
    const spot = PLANTERS[tier][place];
    if (!spot) continue;
    const { u, v, out } = spot, way = toWorld(...out);
    plant("lavenderfall", homeAt(u - out[0] * 0.03, v - out[1] * 0.03), BANK_TIERS[tier].top - SOIL, size, k % 4 === 2 ? MAUVE : VIOLET, Math.atan2(way[0], way[1]) + 0.3 * (noise(k * 3.3) - 0.5), k);
  }
  // Beside the steps: [place, in steps, distance from their end, size].
  for (const [k, [i, d, size]] of [
    [0.5, 0.56, 0.9], [1.6, 0.66, 1.08], [2.4, 1.24, 0.94], [2.9, 0.62, 1.0], [4.0, 0.70, 1.14], [4.7, 1.30, 0.96], [5.2, 0.64, 1.04], [6.3, 0.70, 1.12], [7.0, 1.26, 0.9], [7.5, 0.62, 1.0], [8.6, 0.68, 1.1], [9.8, 0.64, 1.04],
    [11.0, 0.66, 1.06], [12.1, 0.60, 0.96], [13.2, 0.56, 0.86], [14.6, 0.50, 0.7],
  ].entries()) {
    const n = Math.floor(i), { near, up } = STEPS[n], next = STEPS[n + 1].near, out = [up[1], -up[0]], u = mix(near[0], next[0], i - n) + out[0] * d, v = mix(near[1], next[1], i - n) + out[1] * d;
    const slim = k % 4 === 1 || k % 4 === 2;
    plant(slim ? "lavandin" : "lavender", homeAt(u, v), level(u, v) - 0.03, slim ? size * 0.86 : size, slim ? MAUVE : VIOLET, k * 2.4, k);
  }
  // Round ones at the corner of the slabs and in the garden behind them.
  for (const [k, [u, v, size]] of [[11.85, 2.86, 0.9], [12.75, 2.72, 0.84], [11.8, 1.2, 0.8], [14.05, 3.5, 0.8]].entries()) plant("lavender", homeAt(u, v), level(u, v) - 0.03, size, VIOLET, k * 1.7, k + 1);
  plant("lavenderball", homeAt(13.55, 3.05), level(13.55, 3.05) - 0.02, 0.62, CUT, 0.4, 3);
  // Wild plants and house-leeks in the planters left empty.
  for (const [k, [tier, place, size, kind]] of [[6, 0, 0.62, "greens"], [5, 0, 0.4, "greens"], [3, 1, 0.34, "greens"], [3, 5, 0.3, "lettuce"], [2, 1, 0.3, "greens"], [1, 1, 0.26, "lettuce"], [1, 3, 0.36, "greens"], [3, 8, 0.36, "greens"], [5, 9, 0.32, "greens"]].entries()) {
    const spot = PLANTERS[tier][place];
    if (spot) plant(kind, homeAt(spot.u - spot.out[0] * 0.03, spot.v - spot.out[1] * 0.03), BANK_TIERS[tier].top - SOIL, size, [0xffffff, 0xffffff], k * 2.4, k);
  }
  // Weeds along the edge of the steps.
  const weeds = [];
  for (let k = 0; k < 26; k++) {
    const { near, up, deep } = STEPS[Math.min(17, Math.floor(k * 0.7))], t = noise(k * 7.7) * deep, d = 0.06 + 0.1 * noise(k * 5.3);
    weeds.push([...homeAt(near[0] + up[0] * t + up[1] * d, near[1] + up[1] * t - up[0] * d), 0.16 + 0.14 * noise(k * 3.1)]);
  }
  flowerBed("greens", weeds, [0xffffff, 0xffffff], { seed: 9 });
}

/** Holly beside the landing, laden with berries: bunches among its outer leaves (the bush itself is in foliage/gardenShrubs.js). */
function hollyBerries() {
  const [x, z] = homeAt(18.1, 3.75), base = level(18.1, 3.75);
  for (let k = 0; k < 130; k++) {
    const y = 0.2 + 0.68 * noise(k * 1.31), a = k * 2.4 + noise(k * 5.1), r = 0.8 * (1 - 0.8 * y * y) * (0.75 + 0.25 * noise(k * 7.3));
    for (let i = 0; i < 4; i++) object(PEBBLE, "paint", x + Math.cos(a) * r + 0.045 * (noise(k + i * 3.1) - 0.5), base + y * 3.85 + 0.04 * (noise(k * 2 + i * 1.7) - 0.5), z + Math.sin(a) * r + 0.045 * (noise(k * 3 + i * 2.3) - 0.5), 0.0085, 0.0085, 0.0085, 0, i % 3 ? 0xc02a14 : 0xd8461c);
  }
}

export function addVillardSteps() {
  hollyBerries();
  landing();
  steps();
  bankTiers();
  lavenders();
}
