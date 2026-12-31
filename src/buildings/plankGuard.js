// Wide planks nailed upright outside two rails, a flat handrail on posts above them: landing and stair of the terrace between
// the chalet « Au Four » and the gite (2iQTcb, ldxdWf, psfAJA, October 2024).
import { color, mix } from "../core/utils.js";
import { beam, fixtureBox, segment } from "./primitives.js";

const RAIL = 0xc99257, HANDRAIL = 0x7d6856, SCREW = 0xcfccc4, PITCH = 0.2, WIDE = 0.12, THICK = 0.022;

/**
 * From `a` to `b` ([x, z]), `ya` and `yb` the levels walked on; the planks start `below` them. `orientation`: side of the planks,
 * as in segment(). `ends`: posts at the start and at the end.
 */
export function plankGuard(a, b, ya, yb, { orientation = 1, below = 0.24, tone = 0x93816f, ends = [true, true], seed = 0 } = {}) {
  const e = segment(a, b, orientation), level = (u) => mix(ya, yb, u / e.len), n = Math.max(2, Math.round(e.len / PITCH)), step = e.len / n;
  const rails = [0.2, 0.7], face = 0.045 + THICK / 2;
  for (const h of rails) beam("freshTimber", e.at(0, level(0) + h), e.at(e.len, level(e.len) + h), 0.045, RAIL);
  for (let k = 0; k < n; k++) {
    const u = step * (k + 0.5), i = k + seed, shade = color(tone).multiplyScalar(0.84 + 0.075 * ((i * 7) % 5)), high = 0.86 + 0.012 * ((i * 3) % 3) + below;
    fixtureBox(e, "timber", u, level(u) - below + high / 2, face, WIDE, high, THICK, shade);
    for (const h of rails) for (const s of [-0.03, 0.03]) fixtureBox(e, "paint", u + s, level(u) + h, face + THICK / 2 + 0.001, 0.011, 0.011, 0.006, SCREW);
  }
  // Posts behind the rails, under the handrail.
  const posts = Math.max(1, Math.round(e.len / 1.5));
  for (let k = 0; k <= posts; k++) {
    if ((k === 0 && !ends[0]) || (k === posts && !ends[1])) continue;
    const u = Math.min(e.len - 0.03, Math.max(0.03, (e.len * k) / posts));
    beam("freshTimber", e.at(u, level(u) - below * 0.4, -0.052), e.at(u, level(u) + 0.98, -0.052), 0.06, RAIL);
  }
  beam("timber", e.at(0, level(0) + 1, -0.01), e.at(e.len, level(e.len) + 1, -0.01), 0.1, HANDRAIL, false, 0.045);
}
