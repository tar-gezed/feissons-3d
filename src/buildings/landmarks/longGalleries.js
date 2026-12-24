// Galleries and outside stairs of house 149, three homes and three hands: slim old balusters on the west, new pale wood in the
// middle, dark horizontal bars on the east (UvUQ2P, n21lfl, LqfyHs, October 2024).
import { color, mix } from "../../core/utils.js";
import { LOWER, longAt as plan, UPPER } from "../../world/barnRow.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { flight } from "../houseKit.js";
import { carvedGuard, sawn } from "../planSides.js";
import { beam, polygonSurface } from "../primitives.js";
import { at, DARK, FRONT, tones } from "./longHouse.js";

const EDGE = 0.45, OLD = 0x9a6d52, PALE = 0xd0a878, GREY = 0x98928a, ring = (...points) => points.map((p) => plan(...p));

/** Floor of planks with its edge beam and the joists that carry it out of the wall. */
function floor(a, b, front, y, wood, edge, joists) {
  const { batches } = getBuildingContext(), outline = ring([a, FRONT], [b, FRONT], [b, front], [a, front]);
  polygonSurface(outline, batches.timber, color(wood), () => y);
  polygonSurface(outline, batches.timber, color(wood).multiplyScalar(0.78), () => y - 0.05, true);
  beam("timber", at(a, front - 0.05, y - 0.13), at(b, front - 0.05, y - 0.13), 0.09, tones(edge, a), false, 0.17);
  for (let k = 0; k < joists; k++) { const u = mix(a + 0.25, b - 0.25, joists > 1 ? k / (joists - 1) : 0.5); beam("timber", at(u, FRONT, y - 0.31), at(u, front + 0.06, y - 0.31), 0.15, tones(edge, k + b), false, 0.19); }
}

const cap = (tone, y, wide = 0.09) => (e, before, after) => beam("timber", e.at(before ? 0 : -0.04, y, 0), e.at(e.len + (after ? 0 : 0.04), y, 0), wide, tone, false, 0.05);

/** Four bars between posts along (u, v) points. */
function bars(points, y) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.2)), spot = (t, h) => at(mix(a[0], b[0], t), mix(a[1], b[1], t), y + h);
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("timber", spot(k / n, -0.18), spot(k / n, 0.98), 0.075, tones(DARK, k + i));
    for (const h of [0.2, 0.45, 0.7, 0.97]) beam("timber", spot(0, h), spot(1, h), 0.035, tones(DARK, h * 7), false, 0.11);
  }
}

/** Straight stair of planks between two strings, a rail on its open side `v`; upright bars or three sloping ones. */
function stair(from, to, [v0, v1], top, wood, lying = false) {
  const low = ground(...plan(to + 0.15, (v0 + v1) / 2)) + 0.02, count = Math.round((top - low) / 0.2);
  flight({ from: [...plan(from, (v0 + v1) / 2), top], to: [...plan(to, (v0 + v1) / 2), low], width: v1 - v0, count }, wood, "timber");
  for (const v of [v0 - 0.02, v1 + 0.02]) {
    const spot = (t, h) => at(mix(from, to, t), v, mix(top, low, t) + h);
    beam("timber", spot(0, -0.17), spot(1, -0.12), 0.055, tones(wood, v), false, 0.28);
    if (v < 0.3) continue;
    for (const t of [0, 0.99]) beam("timber", spot(t, -0.15), spot(t, 1.0), 0.08, tones(wood, t + 2));
    for (const h of lying ? [0.35, 0.65, 0.95] : [0.18, 0.95]) beam("timber", spot(0, h), spot(1, h), 0.045, tones(wood, h), false, 0.09);
    if (!lying) for (let k = 1; k < 14; k++) beam("timber", spot(k / 14, 0.18), spot(k / 14, 0.95), 0.032, tones(wood, k), false, 0.06);
  }
  return low;
}

export function addLongGalleries() {
  const slim = sawn([[0, -0.5], [0.5, -0.5], [0.5, 0.5]]), LANDING = 1.25;
  // West: old gallery, then the landing of the arched door with its weathered stair.
  floor(0, 4.85, EDGE, UPPER, 0x8f6d55, 0x86543f, 3);
  carvedGuard(plan, [[0.02, FRONT], [0.02, EDGE], [4.85, EDGE], [4.85, FRONT]], UPPER + 0.05, UPPER + 0.9, slim, { width: 0.045, pitch: 0.12, wood: OLD, rail: cap(0x84573f, UPPER + 0.94), bays: 2.4, seed: 4 });
  floor(0, 1.5, LANDING, LOWER, 0x8d867a, 0x7d7468, 2);
  floor(1.5, 4.85, EDGE, LOWER, 0x8d867a, 0x7d7468, 3);
  const grey = { width: 0.06, pitch: 0.12, wood: GREY, rail: cap(0x857e74, LOWER + 0.96), bays: 1.8, seed: 8 };
  carvedGuard(plan, [[0.02, FRONT], [0.02, LANDING], [1.5, LANDING]], LOWER + 0.05, LOWER + 0.92, slim, grey);
  carvedGuard(plan, [[1.55, EDGE], [4.85, EDGE], [4.85, FRONT]], LOWER + 0.05, LOWER + 0.92, slim, grey);
  const foot = stair(1.5, 3.75, [EDGE + 0.06, LANDING], LOWER, 0x958d82);
  for (const [u, v] of [[0.1, LANDING - 0.1], [1.42, LANDING - 0.1]]) beam("timber", at(u, v, foot - 0.3), at(u, v, LOWER - 0.2), 0.13, 0x83796c);

  // Middle: new pale wood on orange beams, the lower one opening on its stair.
  for (const y of [UPPER, LOWER]) floor(4.95, 9.55, EDGE, y, 0xb8936a, 0xb8764a, 3);
  const pale = (y, seed) => ({ width: 0.065, pitch: 0.145, wood: PALE, rail: cap(0xc08a58, y + 0.98, 0.11), bays: 2.3, seed });
  carvedGuard(plan, [[4.97, FRONT], [4.97, EDGE], [9.53, EDGE], [9.53, FRONT]], UPPER + 0.05, UPPER + 0.94, slim, pale(UPPER, 2));
  carvedGuard(plan, [[4.97, FRONT], [4.97, EDGE], [6.05, EDGE]], LOWER + 0.05, LOWER + 0.94, slim, pale(LOWER, 5));
  carvedGuard(plan, [[6.95, EDGE], [9.53, EDGE], [9.53, FRONT]], LOWER + 0.05, LOWER + 0.94, slim, pale(LOWER, 7));
  const { batches } = getBuildingContext(), step = ring([6.05, EDGE], [6.95, EDGE], [6.95, LANDING], [6.05, LANDING]);
  polygonSurface(step, batches.timber, color(0xb8936a), () => LOWER);
  polygonSurface(step, batches.timber, color(0x8d6d4e), () => LOWER - 0.12, true);
  beam("timber", at(6.05, LANDING - 0.04, LOWER - 0.09), at(6.95, LANDING - 0.04, LOWER - 0.09), 0.08, 0xb8764a, false, 0.16);
  carvedGuard(plan, [[6.05, EDGE], [6.05, LANDING], [6.95, LANDING]], LOWER + 0.05, LOWER + 0.94, slim, pale(LOWER, 9));
  const end = stair(6.95, 9.05, [EDGE + 0.06, LANDING], LOWER, PALE);
  for (const u of [6.12, 6.88]) beam("timber", at(u, LANDING - 0.08, end - 0.3), at(u, LANDING - 0.08, LOWER - 0.17), 0.1, 0xb8764a);

  // East: dark bars; the stair goes on in line with the gallery down to the lawn.
  floor(9.95, 13.5, EDGE, UPPER, 0x76594a, DARK, 4);
  bars([[9.98, FRONT], [9.98, EDGE], [13.47, EDGE], [13.47, FRONT]], UPPER);
  floor(9.95, 14.9, EDGE, LOWER, 0x76594a, DARK, 5);
  bars([[9.98, FRONT], [9.98, EDGE], [14.9, EDGE]], LOWER);
  stair(14.9, 17.2, [FRONT + 0.12, EDGE - 0.02], LOWER, 0x6d5140, true);
  slim.dispose();
}
