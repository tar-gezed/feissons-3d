import * as T from "three";
import { clamp, color, mix, seedRandom, smooth } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

const GREY = new T.Color(0.84, 0.93, 0.98), WARM = new T.Color(1.0, 0.95, 0.85), PALE = new T.Color(1.12, 1.11, 1.08), RUST = new T.Color(1.06, 0.8, 0.5), LICHEN = new T.Color(0.72, 0.73, 0.68);
const WIDE = 1.35; // stones lie flat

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

/** Outline of a block in its cell: every corner blunted, one in three knocked off. */
const outline = (cell, random) => cell.flatMap((p, i) => {
  const before = cell[(i + cell.length - 1) % cell.length], after = cell[(i + 1) % cell.length], cut = random() < 0.3 ? mix(0.2, 0.36, random()) : mix(0.04, 0.12, random()), other = cut * mix(0.6, 1.3, random());
  return [[mix(p[0], before[0], cut), mix(p[1], before[1], cut)], [mix(p[0], after[0], other), mix(p[1], after[1], other)]];
});

/**
 * Retaining wall of quarried blocks set by a digger, as the photos show: courses of big ones, each across the joint of the
 * two under it, the lowest half buried, small ones wedged in what they leave. Every block is cut to the room it has and
 * split along a few flat faces; earth lies in the dark behind the joints. `low` and `top` give the levels at u; the face
 * leans back by `batter` metres per metre; the stones go `thick` metres into the bank; under `least` metres of mean radius
 * a gap stays a gap. `rows`: number of courses, else as many as `largest` asks for. Returns the places where joints meet and
 * those along the crest, for the grass that hangs there: [x, y, z, outward x, outward z].
 */
export function ripRap(e, low, top, { shade, seed, largest = 0.5, batter = 0.1, thick = 0.55, least = 0.1, rows = 0 }) {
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
  for (let row = 0; row < courses; row++) for (let u = -largest * random(); u < e.len;) {
    const wide = largest * 2 * WIDE * mix(0.5, 1.15, random() ** 0.8), middle = u + wide / 2;
    u += wide;
    if (middle <= 0 || middle >= e.len) continue;
    // Where the bank runs out there is room for fewer courses.
    const here = rows ? rows : Math.max(1, Math.round(tall(middle) / (largest * 1.45)));
    if (row < here) set(middle, low(middle) + (tall(middle) / here) * (row + 0.5 + 0.34 * (random() - 0.5)), wide / 2 / WIDE);
  }
  for (const [size, share] of [[0.42, 14], [0.24, 30]]) for (let k = 0; k < Math.ceil((e.len / (size * largest)) * share); k++) {
    const u = random() * e.len, v = mix(low(u), top(u), random()), r = size * largest * mix(0.8, 1.2, random());
    if (v > top(u) - 0.5 * largest || near(u).some((s) => Math.hypot((s.u - u) / WIDE, s.v - v) <= (s.r + r) * 0.86)) continue;
    set(u, v, r);
  }

  const from = e.at(0, 0), to = e.at(0.1, 0), out = e.at(0, 0, 0.1);
  const flip = (to[2] - from[2]) * (out[0] - from[0]) - (to[0] - from[0]) * (out[2] - from[2]) > 0;
  const place = (u, v, d) => e.at(within(u), v, d - (v - low(within(u))) * batter);
  const steps = Math.max(2, Math.ceil(e.len / 0.7)), bed = color(0x37322a), joints = [], crown = [];
  const spot = (u, v, d) => { const [x, y, z] = place(u, v, d), [ax, , az] = e.at(within(u), 0, 0), [bx, , bz] = e.at(within(u), 0, 1); return [x, y, z, bx - ax, bz - az]; };
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i, i + 1].map((k) => (e.len * k) / steps), quad = [place(a, low(a), -0.17), place(b, low(b), -0.17), place(b, top(b) - 0.16, -0.17), place(a, top(a) - 0.16, -0.17)];
    batches.rock.quad(...(flip ? quad.reverse() : quad), bed);
  }

  for (const s of stones) {
    const slope = (top(within(s.u + 0.2)) - top(within(s.u - 0.2))) / 0.4, crest = top(s.u) - slope * s.u + (random() - 0.55) * 0.3 * largest, reach = 2.4 * largest;
    let cell = [[within(s.u - reach), low(s.u)], [within(s.u + reach), low(s.u)], [within(s.u + reach), s.v + reach], [within(s.u - reach), s.v + reach]];
    cell = clipCell(cell, -slope, 1, crest);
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
    const shrink = 1 - mix(0.008, 0.03, random()) / mean, ring = outline(cell, random).map(([u, v]) => [(u - cu) * shrink, (v - cv) * shrink]);

    // Faces along which it was split, as planes d = fu * u + fv * v + f0: a wide one, a few that take a corner away, and one
    // along each side of the outline, steep here, slanting there. The block is what lies under all of them.
    const proud = Math.min(0.36, 0.08 + mean * mix(0.3, 0.62, random())), turn = random() * 6.3, count = mean < 0.22 ? 1 : 3;
    const faces = [[(random() - 0.5) * 0.4, (random() - 0.6) * 0.4, proud]];
    for (let k = 0; k < count; k++) {
      const angle = turn + ((k + 0.7 * random()) * 6.3) / count, steep = mix(0.4, 1.1, random()), start = mean * mix(0.1, 0.55, random());
      faces.push([-Math.cos(angle) * steep, -Math.sin(angle) * steep, proud + start * steep]);
    }
    ring.forEach(([au, av], i) => {
      const [bu, bv] = ring[(i + 1) % ring.length], l = Math.hypot(bu - au, bv - av), steep = random() < 0.3 ? mix(0.8, 1.6, random()) : mix(2, 6, random());
      // The cells turn left: their inside is on that hand.
      const nu = (-(bv - av) / l) * steep, nv = ((bu - au) / l) * steep;
      faces.push([nu, nv, -(nu * au + nv * av)]);
    });
    const depth = (random() - 0.5) * 0.16, base = color(shade).multiplyScalar(mix(0.7, 1.12, random())).multiply(random() < 0.6 ? GREY : WARM), rusty = random() < 0.2 ? 0.8 : 0.35 * random();
    const rough = Math.min(0.035, mean * 0.09), corners = new Map();
    /** A point of the block; the same one for the faces that share it. */
    const corner = (u, v, d, deep = false) => {
      const key = `${Math.round(u * 500)},${Math.round(v * 500)},${deep}`;
      if (corners.has(key)) return corners.get(key);
      const at = [cu + u, cv + v], stain = cloud(at[0] * 2.3, at[1] * 3.1, seed), tone = base.clone();
      tone.lerp(base.clone().multiply(RUST), rusty * smooth(0.4, 0.75, stain)).lerp(base.clone().multiply(PALE), smooth(0.5, 0.75, cloud(at[0] * 5 + 9, at[1] * 5, seed + 3)) * 0.9);
      tone.lerp(base.clone().multiply(LICHEN), smooth(0.45, 0.7, cloud(at[0] * 3.7, at[1] * 2.1 + 5, seed + 8)) * 0.8);
      const bump = deep ? 0 : (cloud(at[0] * 6, at[1] * 6, s.u * 7) - 0.5) * 2.2 * rough;
      const point = { at: place(at[0], at[1], depth + d + bump), tone: deep ? tone.multiplyScalar(0.5) : tone };
      corners.set(key, point);
      return point;
    };
    const face = (...points) => {
      if (flip) points.reverse();
      batches.rock.blend(points.map((p) => p.at), points.map((p) => p.tone), points.map(({ at: [x, y, z] }) => [x * 0.4 + z * 0.3, y * 0.4]));
    };
    const first = batches.rock.n;
    faces.forEach(([fu, fv, f0], k) => {
      let part = ring;
      faces.forEach(([gu, gv, g0], j) => { if (j !== k && part.length > 2) part = clipCell(part, fu - gu, fv - gv, g0 - f0); });
      part = part.filter((p, i) => { const q = part[(i + 1) % part.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.004; });
      if (part.length < 3) return;
      const rim = part.flatMap((p, i) => {
        const q = part[(i + 1) % part.length], pieces = Math.min(4, Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2)));
        return Array.from({ length: pieces }, (_, n) => [mix(p[0], q[0], n / pieces), mix(p[1], q[1], n / pieces)]);
      }).map(([u, v]) => corner(u, v, fu * u + fv * v + f0));
      const mu = part.reduce((sum, q) => sum + q[0], 0) / part.length, mv = part.reduce((sum, q) => sum + q[1], 0) / part.length, middle = corner(mu, mv, fu * mu + fv * mv + f0 + (random() - 0.35) * rough);
      rim.forEach((p, i) => face(p, rim[(i + 1) % rim.length], middle));
    });
    // Its sides, down into the bank.
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length], pieces = Math.min(4, Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.2)));
      for (let n = 0; n < pieces; n++) {
        const [a, b] = [n, n + 1].map((k) => [mix(p[0], q[0], k / pieces), mix(p[1], q[1], k / pieces)]);
        face(corner(a[0] * 0.9, a[1] * 0.9, -thick, true), corner(b[0] * 0.9, b[1] * 0.9, -thick, true), corner(...b, 0), corner(...a, 0));
      }
    });
    batches.rock.crisp.push([first, batches.rock.n]);
  }
  return { joints, crown };
}
