// Plan and ground of garage 58 (BD TOPO 2223236621): u runs along the boarded front from the yard to the garden, v towards the lane below, from the corner post of
// the front. Four panoramas solved together (LazO7PyS, jbYfT3cI, b4DaA_LM, l5l04WEE), on the roof of the IGN LiDAR and the Savoie PCRS.
import { clamp, mix, smooth } from "../core/utils.js";

const [X, Z, C, D] = [-71.49, 9.32, 0.944, 0.33];
export const cossaireAt = (u, v) => [X + C * u + D * v, Z - D * u + C * v];
export const cossairePlan = (x, z) => [C * (x - X) - D * (z - Z), D * (x - X) + C * (z - Z)];

/** Floor of the garage and of the covered passage behind it. */
export const FLOOR = 59.64;
/** Rendered wall that holds the yard of 49, from its gate to the garden of 7, and dry wall under the front, from the lane to the garden: middle lines. */
export const BANK = [[-82.5, -0.9], [-80.93, 1.15], [-78.05, 2.72], cossaireAt(5.3, -7.98)];
export const LOW_WALL = [[-79.2, 8.75], [-74.95, 11.2], cossaireAt(6.4, 0.72)];

const runs = (line) => line.reduce((sum, p, k) => (k ? [...sum, sum.at(-1) + Math.hypot(p[0] - line[k - 1][0], p[1] - line[k - 1][1])] : [0]), []);
/** Metres along a line of the nearest point to (x, z). */
export function alongLine(line, x, z) {
  const long = runs(line);
  let best = Infinity, at = 0;
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], l = long[k] - long[k - 1], dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l;
    const t = clamp((x - a[0]) * dx + (z - a[1]) * dz, 0, l), far = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (far < best) [best, at] = [far, long[k - 1] + t];
  }
  return at;
}
const profile = (line, levels) => { const long = runs(line); return (t) => { const k = Math.max(1, long.findIndex((s, i) => i && (t <= s || i === long.length - 1))); return mix(levels[k - 1], levels[k], clamp((t - long[k - 1]) / (long[k] - long[k - 1]))); }; };
export const bankTop = profile(BANK, [61.84, 61.82, 61.8, 61.84]), lowTop = profile(LOW_WALL, [59.14, 59.5, 59.68]);
const bankFoot = profile(BANK, [60.5, 60.0, 59.58, 59.56]), lowFoot = profile(LOW_WALL, [58.72, 58.72, 59.3]), yard = profile(LOW_WALL, [59.02, 59.42, 59.55]);

/** The line moved sideways by `d`, positive on its right. */
function beside(line, d) {
  const unit = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; };
  return line.map((p, k) => {
    const a = unit(line[Math.max(0, k - 1)], line[Math.max(1, k)]), b = unit(line[Math.min(k, line.length - 2)], line[Math.min(k + 1, line.length - 1)]), n = [-(a[1] + b[1]), a[0] + b[0]], s = (2 * d) / (n[0] ** 2 + n[1] ** 2);
    return [p[0] + n[0] * s, p[1] + n[1] * s];
  });
}
const strip = (line, d) => [...line, ...beside(line, d).reverse()], away = (line, x, z) => { const t = alongLine(line, x, z), long = runs(line), k = Math.max(1, long.findIndex((s, i) => i && t <= s + 1e-6)), f = (t - long[k - 1]) / (long[k] - long[k - 1]); return Math.hypot(x - mix(line[k - 1][0], line[k][0], f), z - mix(line[k - 1][1], line[k][1], f)); };

export const cossaireEdits = [
  // The survey melts both walls into slopes: garden level behind the rendered wall, yard at its foot.
  { area: strip(BANK, -1.5), feather: 0.05, level: (x, z, present) => mix(61.66, Math.max(present, 61.5), smooth(0.9, 1.5, away(BANK, x, z))) },
  { area: strip(BANK, 2.2), feather: 0.05, level: (x, z, present) => mix(bankFoot(alongLine(BANK, x, z)), present, smooth(1.2, 2.2, away(BANK, x, z))) },
  { area: [[-0.5, -7.95], [5.3, -7.95], [5.3, 0.6], [-0.5, 0.6]].map((p) => cossaireAt(...p)), feather: 0.05, level: () => FLOOR - 0.09 },
  { area: strip(LOW_WALL.slice(0, 2).concat([cossaireAt(-0.45, 0.72)]), -1.6), feather: 0.05, level: (x, z, present) => mix(yard(alongLine(LOW_WALL, x, z)), present, smooth(0.7, 1.6, away(LOW_WALL, x, z))) },
  { area: strip(LOW_WALL, 1.5), feather: 0.05, level: (x, z, present) => mix(lowFoot(alongLine(LOW_WALL, x, z)), present, smooth(0.35, 1.5, away(LOW_WALL, x, z))) },
];
export const cossairePatches = [["cossaireGarage", [-84, -2.6, -64, 13], 0.2]];
