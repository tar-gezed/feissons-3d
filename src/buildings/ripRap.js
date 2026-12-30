import * as T from "three";
import { clamp, color, mix, seedRandom, smooth } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

const GREY = new T.Color(0.95, 0.96, 0.95), PALE = new T.Color(1.12, 1.11, 1.08), OCHRE = new T.Color(1.1, 0.98, 0.82), RUST = new T.Color(1.06, 0.82, 0.56), LICHEN = new T.Color(0.72, 0.73, 0.68);
const WIDE = 1.35; // stones lie flat
const EARTH = 0x7d705c, BED = -0.085;

/** Part of a convex polygon [[u, v], ...] where nu * u + nv * v <= limit. */
function clipCell(polygon, nu, nv, limit) {
  const out = [];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length];
    const dp = nu * p[0] + nv * p[1] - limit;
    const dq = nu * q[0] + nv * q[1] - limit;
    if (dp <= 0) out.push(p);
    if (dp * dq < 0) out.push([mix(p[0], q[0], dp / (dp - dq)), mix(p[1], q[1], dp / (dp - dq))]);
  });
  return out;
}

const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise in space, 0 to 1. */
function cloud(x, y, z) {
  const i = [x, y, z].map(Math.floor), f = [x - i[0], y - i[1], z - i[2]].map((t) => t * t * (3 - 2 * t));
  const edge = (a, b) => mix(hash(i[0], i[1] + a, i[2] + b), hash(i[0] + 1, i[1] + a, i[2] + b), f[0]);
  return mix(mix(edge(0, 0), edge(1, 0), f[1]), mix(edge(0, 1), edge(1, 1), f[1]), f[2]);
}

/** Outline of a block in its cell: every corner worn, one in three knocked off, then `count` points at even steps along it. */
function outline(cell, random, count) {
  let ring = cell.flatMap((p, i) => {
    const before = cell[(i + cell.length - 1) % cell.length], after = cell[(i + 1) % cell.length], cut = random() < 0.25 ? mix(0.16, 0.34, random()) : mix(0.02, 0.07, random()), other = cut * mix(0.7, 1.25, random());
    return [[mix(p[0], before[0], cut), mix(p[1], before[1], cut)], [mix(p[0], after[0], other), mix(p[1], after[1], other)]];
  });
  ring = ring.flatMap((p, i) => { const q = ring[(i + 1) % ring.length]; return [[mix(p[0], q[0], 0.08), mix(p[1], q[1], 0.08)], [mix(p[0], q[0], 0.92), mix(p[1], q[1], 0.92)]]; });
  const far = [0];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; far.push(far[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  const total = far[ring.length];
  let i = 0;
  return Array.from({ length: count }, (_, k) => {
    const s = (total * k) / count;
    while (far[i + 1] < s) i++;
    const p = ring[i], q = ring[(i + 1) % ring.length], t = (s - far[i]) / Math.max(1e-6, far[i + 1] - far[i]);
    return [mix(p[0], q[0], t), mix(p[1], q[1], t)];
  });
}

/**
 * Retaining wall of quarried blocks set by a digger, as the photos show: courses of big ones, each across the joint of the
 * two under it, the lowest half buried, small ones wedged in what they leave. Every block is cut to the room it has and
 * split along a few flat faces; earth fills the joints behind them. `low` and `top` give the levels at u; the face leans
 * back by `batter` metres per metre; under `least` metres of mean radius a gap stays a gap. `ochre`: share of the stones
 * that are ochre, the others are grey. `rows`: number of courses, else as many as `largest` asks for. `plate`: [u, level,
 * radius] of a wide stone with a flat face, on which a sign is screwed. Returns the places where joints meet and those
 * along the crest, for the grass that hangs there: [x, y, z, outward x, outward z].
 */
export function ripRap(e, low, top, { shade, seed, largest = 0.5, batter = 0.1, least = 0.1, rows = 0, ochre: share = 0.4, plate = null }) {
  const { batches } = getBuildingContext();
  const random = seedRandom(seed), within = (u) => clamp(u, 0, e.len), tall = (u) => Math.max(0, top(within(u)) - low(within(u)));
  const stones = [], span = 4.8 * largest, bins = Array.from({ length: Math.ceil(e.len / span) + 1 }, () => []);
  /** Stones of the same stretch of the wall and of the two beside it: a long wall costs no more per metre than a short one. */
  const near = (u) => { const k = Math.floor(u / span); return [bins[k - 1], bins[k], bins[k + 1]].flatMap((bin) => bin ?? []); };
  const set = (u, v, r) => {
    const stone = { u, v, r };
    stones.push(stone);
    bins[Math.floor(u / span)].push(stone);
  };
  const highest = Math.max(...Array.from({ length: 40 }, (_, k) => tall((e.len * k) / 39)));
  const courses = rows || Math.max(1, Math.round(highest / (largest * 1.45)));
  if (plate) set(...plate);
  const taken = (u, v) => plate && Math.hypot((plate[0] - u) / WIDE, plate[1] - v) < plate[2] * 1.15;
  for (let row = 0; row < courses; row++) for (let u = -largest * random(); u < e.len;) {
    const wide = largest * 2 * WIDE * mix(0.42, 1.3, random()), middle = u + wide / 2;
    u += wide;
    if (middle <= 0 || middle >= e.len) continue;
    // Where the bank runs out there is room for fewer courses.
    const here = rows ? rows : Math.max(1, Math.round(tall(middle) / (largest * 1.45)));
    const level = low(middle) + (tall(middle) / here) * (row + 0.5 + 0.55 * (random() - 0.5));
    if (row < here && !taken(middle, level)) set(middle, level, wide / 2 / WIDE);
  }
  for (const [size, share] of [[0.42, 14], [0.24, 30]]) for (let k = 0; k < Math.ceil((e.len / (size * largest)) * share); k++) {
    const u = random() * e.len, v = mix(low(u), top(u), random()), r = size * largest * mix(0.8, 1.2, random());
    if (v > top(u) - 0.5 * largest || near(u).some((s) => Math.hypot((s.u - u) / WIDE, s.v - v) <= (s.r + r) * 0.86)) continue;
    set(u, v, r);
  }

  const from = e.at(0, 0), to = e.at(0.1, 0), out = e.at(0, 0, 0.1);
  const flip = (to[2] - from[2]) * (out[0] - from[0]) - (to[0] - from[0]) * (out[2] - from[2]) > 0;
  const place = (u, v, d) => e.at(within(u), v, d - (v - low(within(u))) * batter);
  const steps = Math.max(2, Math.ceil(e.len / 0.7)), bed = color(EARTH).lerp(color(shade), 0.25), joints = [], crown = [];
  const spot = (u, v, d) => { const [x, y, z] = place(u, v, d), [ax, , az] = e.at(within(u), 0, 0), [bx, , bz] = e.at(within(u), 0, 1); return [x, y, z, bx - ax, bz - az]; };
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i, i + 1].map((k) => (e.len * k) / steps), quad = [place(a, low(a), BED), place(b, low(b), BED), place(b, top(b) - 0.12, BED), place(a, top(a) - 0.12, BED)];
    batches.rock.quad(...(flip ? quad.reverse() : quad), bed);
  }

  for (const s of stones) {
    const slope = (top(within(s.u + 0.2)) - top(within(s.u - 0.2))) / 0.4, crest = top(s.u) - slope * s.u + (random() - 0.45) * 0.5 * largest, reach = 2.4 * largest;
    let cell = [[within(s.u - reach), low(s.u)], [within(s.u + reach), low(s.u)], [within(s.u + reach), s.v + reach], [within(s.u - reach), s.v + reach]];
    cell = clipCell(cell, -slope, 1, crest);
    // The stones of the top course end in a blunt point, not all at one level.
    const peak = s.u + (random() - 0.5) * s.r;
    for (const side of [-1, 1]) { const fall = side * mix(0.15, 0.75, random()); cell = clipCell(cell, fall - slope, 1, crest + fall * (peak + side * 0.35 * s.r)); }
    for (const o of near(s.u)) {
      if (o === s || Math.abs(o.u - s.u) > reach * 2 || Math.abs(o.v - s.v) > reach * 2 || cell.length < 3) continue;
      const du = (o.u - s.u) / WIDE / WIDE, dv = o.v - s.v, share = (du * (o.u - s.u) + dv * dv + s.r * s.r - o.r * o.r) / 2;
      cell = clipCell(cell, du, dv, share + du * s.u + dv * s.v);
    }
    // A side shorter than a hand is no side.
    cell = cell.filter((p, i) => { const q = cell[(i + 1) % cell.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.09; });
    if (cell.length < 3) continue;
    const cu = cell.reduce((sum, p) => sum + p[0], 0) / cell.length, cv = cell.reduce((sum, p) => sum + p[1], 0) / cell.length;
    const mean = cell.reduce((sum, p) => sum + Math.hypot(p[0] - cu, p[1] - cv), 0) / cell.length;
    if (mean < least) continue;
    for (const [u, v] of cell) if (u > 0.05 && u < e.len - 0.05 && v > low(u) + 0.25) (v > top(u) - 0.3 * largest ? crown : joints).push(spot(u, v, -0.06));
    const count = Math.round(clamp(mean * 44, 8, 19)), shrink = 1 - mix(0.006, 0.022, random()) / mean, ring = outline(cell, random, count).map(([u, v]) => [(u - cu) * shrink, (v - cv) * shrink]);

    // Faces along which it was split, as planes d = fu * u + fv * v + f0: a wide one and a few that take a corner away. The block
    // is what lies under all of them, without a sharp edge between two: the lowest plane, softened over a few centimetres.
    const flat = plate && s === stones[0], proud = flat ? 0.2 : Math.min(0.34, 0.07 + mean * mix(0.3, 0.6, random())), turn = random() * 6.3, splits = flat ? 0 : mean < 0.16 ? 1 : 3, soft = 0.003 + 0.014 * mean;
    const faces = [flat ? [0, 0, proud] : [(random() - 0.5) * 0.7, (random() - 0.6) * 0.6, proud]];
    for (let k = 0; k < splits; k++) {
      const angle = turn + ((k + 0.7 * random()) * 6.3) / splits, steep = mix(0.45, 1.35, random()), start = mean * mix(0.02, 0.5, random());
      faces.push([-Math.cos(angle) * steep, -Math.sin(angle) * steep, proud + start * steep]);
    }
    const depth = flat ? 0 : (random() - 0.5) * 0.12, ochre = random() < share, base = color(shade).multiplyScalar(ochre ? mix(0.95, 1.15, random()) : mix(0.58, 1.08, random())).multiply(ochre ? OCHRE : GREY), rusty = ochre ? 0.5 : random() < 0.25 ? 0.6 : 0.15;
    const rough = flat ? 0.006 : Math.min(0.03, mean * 0.08), corners = new Map();
    /** Point of the block on ray `i` of its outline, `t` of the way from its middle to its rim. */
    const corner = (i, t, deep = false) => {
      const key = t === 0 ? 0 : `${i % count},${t},${deep}`;
      if (corners.has(key)) return corners.get(key);
      const [u, v] = ring[i % count].map((q) => q * t), at = [cu + u, cv + v], stain = cloud(at[0] * 2.3, at[1] * 3.1, seed), tone = base.clone();
      tone.lerp(base.clone().multiply(RUST), rusty * smooth(0.4, 0.75, stain)).lerp(base.clone().multiply(PALE), smooth(0.5, 0.75, cloud(at[0] * 5 + 9, at[1] * 5, seed + 3)) * 0.9);
      tone.lerp(base.clone().multiply(LICHEN), smooth(0.5, 0.75, cloud(at[0] * 3.7, at[1] * 2.1 + 5, seed + 8)) * 0.55);
      // Rim: the round of the edge, on a quarter of circle.
      const wall = proud * 1.4 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.8) / 0.2) ** 2.2));
      let sum = Math.exp(-wall / soft);
      for (const [fu, fv, f0] of faces) sum += Math.exp(-(fu * u + fv * v + f0) / soft);
      const d = Math.max(0, -soft * Math.log(sum) + soft * 0.6), bump = t === 1 ? 0 : (cloud(at[0] * 6, at[1] * 6, s.u * 7) - 0.5) * 2.4 * rough;
      const point = { at: deep ? place(cu + u * 0.94, cv + v * 0.94, BED - 0.06) : place(at[0], at[1], depth + d + bump), tone: deep || t === 1 ? tone.multiplyScalar(deep ? 0.55 : 0.8) : tone };
      corners.set(key, point);
      return point;
    };
    const face = (...points) => {
      if (flip) points.reverse();
      batches.rock.blend(points.map((p) => p.at), points.map((p) => p.tone), points.map(({ at: [x, y, z] }) => [x * 0.4 + z * 0.3, y * 0.4]));
    };
    const rounds = mean < 0.16 ? [0.6, 0.92, 1] : [0.34, 0.66, 0.92, 1];
    for (let i = 0; i < count; i++) {
      face(corner(i, rounds[0]), corner(i + 1, rounds[0]), corner(i, 0));
      for (let k = 1; k < rounds.length; k++) face(corner(i, rounds[k]), corner(i + 1, rounds[k]), corner(i + 1, rounds[k - 1]), corner(i, rounds[k - 1]));
      // Its side, down into the earth.
      face(corner(i, 1, true), corner(i + 1, 1, true), corner(i + 1, 1), corner(i, 1));
    }
  }
  return { joints, crown };
}
