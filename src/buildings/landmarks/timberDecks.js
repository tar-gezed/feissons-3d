// Terraces and balconies of boards shared by the houses drawn from their own measures.
import { color, mix } from "../../core/utils.js";
import { beam, plank, segment } from "../primitives.js";

/** Deck of boards on joists, held by its front beam. */
export function deck(at, [u0, u1], [v0, v1], level, shade) {
  const n = Math.max(2, Math.round((v1 - v0) / 0.16)), wide = (v1 - v0) / n;
  for (let k = 0; k < n; k++) {
    const v = v0 + wide * (k + 0.5);
    plank("timber", at(u0, v, level - 0.02), at(u1, v, level - 0.02), wide - 0.01, 0.04, color(shade).multiplyScalar(0.84 + 0.3 * (((k * 5) % 7) / 6)));
  }
  const joists = Math.max(2, Math.round((u1 - u0) / 1.1));
  for (let k = 0; k <= joists; k++) { const u = mix(u0 + 0.08, u1 - 0.08, k / joists); beam("timber", at(u, v0, level - 0.13), at(u, v1 - 0.06, level - 0.13), 0.12, 0x6d5544, false, 0.18); }
  beam("timber", at(u0, v1 - 0.05, level - 0.13), at(u1, v1 - 0.05, level - 0.13), 0.1, 0x6d5544, false, 0.2);
}

/** Guard of upright boards between two rails, under a flat handrail. */
export function guard(a, b, shade, { height = 1, width = 0.12, step = 0.17 } = {}) {
  const e = segment([a[0], a[2]], [b[0], b[2]], 1), n = Math.max(1, Math.round(e.len / step)), y = a[1];
  for (let k = 0; k < n; k++) { const u = (e.len * (k + 0.5)) / n; plank("timber", e.at(u, y + 0.06, 0), e.at(u, y + height - 0.03, 0), width, 0.028, color(shade).multiplyScalar(0.82 + 0.3 * (((k * 7) % 5) / 4))); }
  for (const h of [0.2, 0.8]) beam("timber", e.at(0, y + h * height, -0.04), e.at(e.len, y + h * height, -0.04), 0.045, shade, false, 0.08);
  beam("timber", e.at(-0.03, y + height, 0), e.at(e.len + 0.03, y + height, 0), 0.13, color(shade).multiplyScalar(1.1), false, 0.045);
}
