// Shed 48 (BD TOPO 216586895) below the yard of the blue car, one slope of black corrugated sheets falling towards the yard. Outline of the roof from the
// Savoie PCRS, its plane fitted on the IGN LiDAR, boards, white sheets and double door from yUX9ug and MMMds5 (October 2024); valley sides by logic.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { planSides } from "../planSides.js";
import { beam, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { corrugated } from "./logShelters.js";

// u down the slope towards the yard, v away from the door.
const shedAt = (u, v) => [-115.1 + 0.801 * u - 0.599 * v, -13.55 + 0.599 * u + 0.801 * v];
const at = (u, v, y) => { const [x, z] = shedAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...shedAt(u, v));
const LONG = 6.45, DEEP = 4.35, W = 0.22, E = 6.12, N = 0.16, S = 4.18, high = (u, v) => 64.78 - 0.2 * u - 0.025 * v;
const RED = color(0x96522e).multiplyScalar(2.1), GREY = color(0x7d6d5c).multiplyScalar(1.55), FRAME = color(0x6e5c4c).multiplyScalar(1.4);
const f = planSides(shedAt, { across: [-1, 7], along: [-1, 5] });

/** Boards of uneven width nailed side by side over their dark backing, their heads under the sheets. */
function boards(s, a, b, low, top, shade, pitch, seed, holes = []) {
  s.panel("paint", a, b, (t) => low(t) + 0.03, (t) => top(t) - 0.03, 0x1e1814, holes);
  for (let t = a, k = 0; t < b - 0.02; k++) {
    const w = Math.min(b - t, pitch * (0.8 + 0.4 * noise(k * 3.7 + seed))), m = t + w / 2, over = k % 2, hole = holes.find((h) => m > h.a && m < h.b), tone = shade.clone().multiplyScalar(0.66 + 0.62 * noise(k * 6.29 + seed));
    const foot = hole ? hole.y1 : low(m) - 0.05 * noise(k * 2.9 + seed), head = Math.min(top(t), top(t + w)) - 0.015;
    s.put("timber", m, (foot + head) / 2, over ? 0.044 : 0.022, w * (over ? 1.08 : 0.98), head - foot, 0.026, tone);
    t += w;
  }
}

export function addFeltShed() {
  const { batches } = getBuildingContext(), under = (u, v) => high(u, v) - 0.05;
  // Yard side: boards still red under the eave, white sheets laid on their side from the ground to waist height.
  const east = f.east(E), waist = soil(E + 0.2, 2.2) + 1.08, belt = (v) => waist + 0.03 * (v - 2.2), foot = (v) => Math.min(soil(E + 0.1, v), soil(E + 0.4, v)) - 0.12;
  boards(east, N, S, belt, () => under(E, 2), RED, 0.13, 3);
  const p = (v, y) => east.point(v, y, 0.03);
  corrugated([p(N, foot(N)), p(S, foot(S)), p(S, belt(S) + 0.04), p(N, belt(N) + 0.04)], 0xf4f5ef, { lying: true, rust: 0.1, seed: 48 });
  // Side of the door: grey boards, two leaves at the high end under a plain lintel.
  const north = f.north(N), sill = Math.max(soil(0.6, N - 0.3), soil(2.3, N - 0.3)) + 0.02, door = { a: 0.5, b: 2.5, y0: sill, y1: sill + 2.05, depth: 0.1, solid: true };
  const low = (u) => Math.min(soil(u, N), soil(u, N - 0.3)) - 0.12;
  boards(north, W, E, low, (u) => under(u, N), GREY, 0.2, 7, [door]);
  for (const side of [0, 1]) for (let k = 0; k < 5; k++) {
    const u = door.a + 1.0 * side + 0.1 + 0.2 * k * 0.98;
    north.put("timber", u, (door.y0 + door.y1) / 2, -0.03, 0.188, door.y1 - door.y0 - 0.03, 0.03, GREY.clone().multiplyScalar(0.66 + 0.3 * noise(k * 4.1 + side * 7)));
  }
  north.put("paint", (door.a + door.b) / 2, (door.y0 + door.y1) / 2, -0.06, door.b - door.a, door.y1 - door.y0, 0.02, 0x1a1512);
  for (const h of [0.35, 1.7]) for (const s of [0.5, 1.5]) north.put("timber", door.a + s, sill + h, -0.005, 0.86, 0.1, 0.026, FRAME);
  north.put("timber", (door.a + door.b) / 2, door.y1 + 0.05, 0.07, door.b - door.a + 0.3, 0.1, 0.05, FRAME);
  for (const u of [door.a - 0.05, door.b + 0.05]) north.put("timber", u, (door.y0 + door.y1) / 2, 0.055, 0.1, door.y1 - door.y0 + 0.02, 0.05, FRAME);
  // Valley sides.
  const south = f.south(S), west = f.west(W);
  boards(south, W, E, (u) => Math.min(soil(u, S), soil(u, S + 0.3)) - 0.12, (u) => under(u, S), GREY, 0.2, 11);
  boards(west, N, S, (v) => Math.min(soil(W, v), soil(W - 0.3, v)) - 0.12, () => under(W, 2), GREY, 0.2, 13);
  // Rafters show under the eave of the yard; then the sheets, in three rows that lap.
  for (let k = 0; k < 5; k++) { const v = N + 0.12 + ((S - N - 0.24) * k) / 4; beam("timber", at(0.05, v, high(0.05, v) - 0.09), at(LONG - 0.04, v, high(LONG, v) - 0.09), 0.09, FRAME); }
  for (let k = 0; k < 3; k++) {
    const [a, b] = [(LONG * k) / 3, (LONG * (k + 1)) / 3 + (k < 2 ? 0.1 : 0)], lift = 0.024 - 0.012 * k;
    corrugated([at(b, 0, high(b, 0) + lift), at(b, DEEP, high(b, DEEP) + lift), at(a, DEEP, high(a, DEEP) + lift), at(a, 0, high(a, 0) + lift)], [0x757b82, 0x7f868d, 0x6d737a][k], { rust: 0, seed: k });
  }
  const c = (u, v) => at(u, v, high(u, v) - 0.03);
  batches.timber.quad(...skyward([c(0.02, 0.02), c(LONG - 0.03, 0.02), c(LONG - 0.03, DEEP - 0.02), c(0.02, DEEP - 0.02)]).reverse(), FRAME, [[0, 0], [LONG, 0], [LONG, DEEP], [0, DEEP]]);
  for (const v of [0.01, DEEP - 0.01]) plank("timber", at(0, v, high(0, v) - 0.06), at(LONG - 0.02, v, high(LONG, v) - 0.06), 0.028, 0.12, FRAME);
}
