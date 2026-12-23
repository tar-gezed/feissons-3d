// Flowers and trailing plants of the gardens, seen from a few metres on the panoramas: every leaf and petal is a small
// lozenge of the two-sided "hedge" batch, so that the same plant holds from the path to the other side of the valley.
import { color, mix, seedRandom } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { ball } from "./primitives.js";

/** The foliage grain of the batch darkens small pieces: their tints are raised by as much. */
const LIFT = 1.9;
const LEAF = [0x4c6a34, 0x5b7c3e, 0x3f5b2d, 0x6a8a45];

/** One leaf or petal about (x, y, z): `turn` round the upright, `tilt` from the level. */
function lozenge(x, y, z, size, turn, tilt, tone) {
  const c = Math.cos(turn), s = Math.sin(turn), up = Math.sin(tilt) * size, out = Math.cos(tilt) * size, side = size * 0.72;
  const p = (a, b, h) => [x + a * c - b * s, y + h, z + a * s + b * c], lit = tone.clone().multiplyScalar(LIFT);
  getBuildingContext().batches.hedge.quad(p(0, -out, -up), p(side, 0, 0.1 * size), p(0, out, up), p(-side, 0, 0.1 * size), lit, [[0, 0], [1, 0], [1, 1], [0, 1]]);
}

/** Flower head of three crossed petals, facing the way it leans. */
function bloom(x, y, z, size, turn, tilt, tone) {
  for (let k = 0; k < 3; k++) lozenge(x, y + 0.004 * k, z, size, turn + k * 1.047, tilt * Math.cos(k * 1.047), tone);
}

/**
 * Standing plant with its flowers near the top: dahlia, aster. `blooms`: tints of the flowers, `heads` of them,
 * `size` their radius; without `core` it lets the light through: a weed.
 */
export function floweringPlant(x, z, height, radius, blooms, { heads = 9, size = 0.055, leaves = 80, seed = 1, foliage = LEAF, core = true } = {}) {
  const random = seedRandom(4100 + seed * 13), y = getBuildingContext().ground(x, z);
  const around = (reach) => { const a = random() * Math.PI * 2; return [Math.cos(a) * reach, Math.sin(a) * reach, a]; };
  if (core) ball("hedge", x, y + height * 0.42, z, radius * 0.5, height * 0.34, radius * 0.5, seed, color(foliage[2]).multiplyScalar(0.5));
  for (let k = 0; k < leaves; k++) {
    const t = Math.sqrt(random()), h = random(), spread = radius * t * (0.55 + 0.9 * h - 0.55 * h * h), [dx, dz] = around(spread);
    lozenge(x + dx, y + 0.03 + h * height * 0.92, z + dz, mix(0.04, 0.075, random()), random() * 6.3, mix(0.1, 0.9, random()), color(foliage[k % foliage.length]).multiplyScalar(mix(0.62, 1.1, h)));
  }
  for (let k = 0; k < heads; k++) {
    const h = mix(0.68, 1.05, random()), [dx, dz, a] = around(radius * mix(0.45, 1.05, random()));
    bloom(x + dx, y + h * height, z + dz, size * mix(0.75, 1.15, random()), a, 0.7, color(blooms[k % blooms.length]).multiplyScalar(mix(0.9, 1.15, random())));
  }
}

/** Low rounded cushion covered with small flowers: heather. */
export function flowerCushion(x, z, radius, height, tones, seed = 1, y = getBuildingContext().ground(x, z)) {
  const random = seedRandom(5200 + seed * 17), n = Math.round(radius * radius * 2600);
  ball("hedge", x, y, z, radius * 0.86, height * 0.84, radius * 0.86, seed, color(tones[0]).multiplyScalar(0.9));
  for (let k = 0; k < n; k++) {
    const t = Math.sqrt(random()), a = random() * Math.PI * 2, h = Math.sqrt(1 - t * t * 0.96) * height;
    lozenge(x + Math.cos(a) * t * radius, y + h + 0.03 * (random() - 0.4), z + Math.sin(a) * t * radius, mix(0.016, 0.03, random()), random() * 6.3, mix(0.3, 1.4, random()), color(tones[k % tones.length]).multiplyScalar(mix(0.75, 1.15, random())));
  }
}

/** Round pot of chrysanthemums: small heads of crossed petals all over a dome, its leaves between them. */
export function chrysanthemum(x, y, z, radius, height, tones, seed = 1) {
  const random = seedRandom(8300 + seed * 11), { hedge } = getBuildingContext().batches, heads = Math.round(radius * radius * 2300);
  ball("hedge", x, y + height * 0.1, z, radius * 0.84, height * 0.8, radius * 0.84, seed, color(LEAF[2]).multiplyScalar(0.55));
  for (let k = 0; k < heads; k++) {
    // Even spread over the dome, a golden angle apart.
    const rise = 1 - ((k + 0.5) / heads) * 1.12, flat = Math.sqrt(Math.max(0, 1 - rise * rise)), a = k * 2.39996 + seed, n = [Math.cos(a) * flat, rise, Math.sin(a) * flat];
    const centre = [x + n[0] * radius, y + n[1] * height + height * 0.12, z + n[2] * radius], u = [-Math.sin(a), 0, Math.cos(a)], v = [n[1] * u[2], n[2] * u[0] - n[0] * u[2], -n[1] * u[0]];
    const size = mix(0.02, 0.028, random()), tone = color(tones[k % tones.length]).multiplyScalar(LIFT * mix(0.6, 0.95, random()));
    for (let i = 0; i < 3; i++) {
      const t = i * 1.047 + k, c = Math.cos(t), s = Math.sin(t), lift = 0.003 * i;
      const p = (q, r) => centre.map((m, j) => m + (u[j] * c + v[j] * s) * q * size + (v[j] * c - u[j] * s) * r * size + n[j] * lift);
      hedge.quad(p(-1, 0), p(0, 0.55), p(1, 0), p(0, -0.55), tone, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
}

/**
 * Plant that grows behind a wall and trails over it. `line`: [x, z, top] of the wall, its face on the right hand of the
 * way; `high` above the wall, `deep` behind it, `fall` down its face; `density`: leaves per metre.
 */
export function trailingPlant(line, { high = 0.6, deep = 0.85, fall = 0.4, density = 260, tones, seed = 1 }) {
  const random = seedRandom(6300 + seed * 19);
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), out = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
    const at = (t, d) => [mix(p[0], q[0], t) + out[0] * d, mix(p[1], q[1], t) + out[1] * d], swell = (t) => { const u = i - 1 + t; return 0.78 + 0.16 * Math.sin(u * 4.1 + seed) + 0.1 * Math.sin(u * 9.7); };
    const ends = (t) => Math.min(1, (i === 1 ? t * l * 1.6 + 0.25 : 1), (i === line.length - 1 ? (1 - t) * l * 1.6 + 0.25 : 1));
    if (high > 0.3) for (let k = 0, n = Math.ceil(l / 0.55); k < n; k++) {
      const t = (k + 0.5) / n, [x, z] = at(t, -deep * 0.5), size = swell(t) * ends(t);
      ball("hedge", x, mix(p[2], q[2], t), z, 0.42, high * 0.8 * size, deep * 0.42, 0.1, color(tones[0]).multiplyScalar(0.8));
    }
    for (let k = 0, n = Math.round(l * density); k < n; k++) {
      const t = random(), size = swell(t) * ends(t), a = random() * Math.PI * 1.32, top = mix(p[2], q[2], t), depth = mix(0.8, 1.06, random());
      // From the back over the top, then straight down the face.
      const over = a < Math.PI * 0.86, down = (a / Math.PI - 0.86) / 0.46;
      const d = over ? mix(-deep, 0.17, (1 - Math.cos(a / 0.86)) / 2) : 0.03 + 0.12 * random(), h = over ? Math.sin(a / 0.86) * high * size * depth : -down * fall * size * mix(0.5, 1.2, random());
      const [x, z] = at(t, d);
      lozenge(x, top + h + 0.02, z, mix(0.022, 0.044, random()), random() * 6.3, over ? mix(0.2, 1.1, random()) : 1.25, color(tones[(k * 7 + Math.floor(t * l * 1.7)) % tones.length]).multiplyScalar(mix(0.7, 1.12, random())));
    }
  }
}

/** Dense low greens over a convex or concave polygon of [x, z]: green manure, periwinkle. */
export function groundCover(outline, height, density, tones, seed = 1) {
  const { ground } = getBuildingContext(), random = seedRandom(7400 + seed * 23), xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const inside = (x, z) => outline.reduce((hit, [ax, az], i) => { const [bx, bz] = outline[(i + 1) % outline.length]; return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !hit : hit; }, false);
  for (let k = 0, n = Math.round((x1 - x0) * (z1 - z0) * density); k < n; k++) {
    const x = mix(x0, x1, random()), z = mix(z0, z1, random()), h = random();
    if (inside(x, z)) lozenge(x, ground(x, z) + 0.03 + h * height, z, mix(0.06, 0.12, random()), random() * 6.3, mix(0.1, 0.8, random()), color(tones[k % tones.length]).multiplyScalar(mix(0.65, 1.1, h)));
  }
}
