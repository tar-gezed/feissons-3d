import { color, mix, seedRandom } from "../core/utils.js";
import { beam } from "./primitives.js";

/**
 * Low retaining wall of old railway sleepers laid flat behind posts, along `line` ([x, z, top, foot of the front]), whose front is on the
 * right hand of the walker. Bleached and split by the weather, a joint on each post; `panel`: usual length of a sleeper.
 */
export function sleeperWall(line, { panel = 2.5, high = 0.2, thick = 0.2, wood = 0xcfc6b2, post = 0x94836c, seed = 1 } = {}) {
  const random = seedRandom(8800 + seed * 17), run = [0], shade = (tone, spread) => color(tone).multiplyScalar(1.25 * (1 - spread / 2 + spread * random()));
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const at = (s) => { const i = Math.max(1, run.findIndex((r) => r >= s - 1e-6)), t = (s - run[i - 1]) / (run[i] - run[i - 1]); return line[i].map((v, k) => mix(line[i - 1][k], v, t)); };
  const long = run.at(-1), count = Math.max(1, Math.round(long / panel)), stops = Array.from({ length: count + 1 }, (_, k) => at((long * k) / count));
  for (const [k, p] of stops.entries()) {
    const a = stops[Math.max(0, k - 1)], b = stops[Math.min(count, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    const inside = k === 0 ? 0.1 : k === count ? -0.1 : 0, x = p[0] + n[0] * 0.05 + n[1] * inside, z = p[1] + n[1] * 0.05 - n[0] * inside;
    beam("timber", [x, p[3] - 0.35, z], [x + (random() - 0.5) * 0.03, p[2] + 0.03 + random() * 0.07, z + (random() - 0.5) * 0.03], 0.17, shade(post, 0.3), false, 0.19);
    if (!k) continue;
    const q = stops[k - 1], d = [(p[0] - q[0]) / Math.hypot(p[0] - q[0], p[1] - q[1]), (p[1] - q[1]) / Math.hypot(p[0] - q[0], p[1] - q[1])], out = [-d[1], d[0]];
    const rows = Math.ceil((Math.max(p[2] - p[3], q[2] - q[3]) + 0.08) / high);
    for (let r = 0; r < rows; r++) {
      const back = -thick / 2 - 0.012 * random(), y = (r + 0.5) * high, end = (e, away) => [e[0] + out[0] * back + d[0] * away, e[2] - y, e[1] + out[1] * back + d[1] * away];
      beam("timber", end(q, 0.008), end(p, -0.008), thick, shade(wood, 0.24), false, high - 0.012);
    }
  }
}
