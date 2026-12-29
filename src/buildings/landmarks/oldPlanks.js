import { color } from "../../core/utils.js";
import { facadePanel } from "../primitives.js";

const GREYS = [0xa99b88, 0x9c7a5e, 0x8f8474, 0xb0a08a];

/** Wall of old level planks, each with its own grey or brown and a little proud of its neighbours, cut by the slopes. `low(u)`, `high(u)`: levels along the edge. */
export function oldPlanks(e, low, high, seed, tones = GREYS) {
  const chance = (k) => Math.abs(Math.sin((k + seed) * 127.1) * 4375.85) % 1;
  const foot = Math.min(low(0), low(e.len)), head = Math.max(high(0), high(e.len));
  for (let y = foot, k = 0; y < head; k++) {
    const next = y + 0.15 + 0.09 * chance(k), d = 0.02 * chance(k + 50), tone = color(tones[Math.floor(chance(k + 9) * tones.length)]).multiplyScalar(0.8 + 0.35 * chance(k + 31));
    // Where the plank meets the slope of the roof, it is sawn along it.
    const cuts = [0, e.len];
    for (const level of [y, next]) { const t = (level - high(0)) / (high(e.len) - high(0) || 1); if (t > 0 && t < 1) cuts.push(t * e.len); }
    cuts.sort((p, q) => p - q);
    for (let j = 1; j < cuts.length; j++) {
      const [a, b] = [cuts[j - 1], cuts[j]], [ha, hb] = [Math.min(next, high(a)), Math.min(next, high(b))];
      if (b - a > 0.01 && (ha > y + 0.005 || hb > y + 0.005)) facadePanel(e, "timber", a, b, y, y, Math.max(y, ha), Math.max(y, hb), tone, d, true);
    }
    y = next;
  }
}
