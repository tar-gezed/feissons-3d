// Shed 111 (BD TOPO 12689474) under the road of the Villard, two slopes of pale ribbed steel with a wide ridge cap. Outline from the Savoie PCRS, slopes
// fitted on the IGN LiDAR, road side and both ends from Upavv7, YN67Xr, rDE76t and p7W26U (October 2024); garden side by logic.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { planSides } from "../planSides.js";
import { beam, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";

// u along the road from the west end, v away from it.
const shedAt = (u, v) => [-95 + 0.8967 * u - 0.4425 * v, 196.4 + 0.4425 * u + 0.8967 * v];
const at = (u, v, y) => { const [x, z] = shedAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...shedAt(u, v));
const LONG = 6.95, DEEP = 4.5, RIDGE = 3.4, W = 0.24, E = 6.72, N = 0.18, S = 4.3, FALL = 0.2, high = (u) => 8.4 - FALL * Math.abs(u - RIDGE);
const SHEET = 0x9b9fa3, TRIM = 0x8d979d, RED = color(0x96522e).multiplyScalar(1.9), GREY = color(0x8f8578).multiplyScalar(1.7), DARK = color(0x6f6254).multiplyScalar(1.6), FRAME = color(0x7d6b58).multiplyScalar(1.4);
const f = planSides(shedAt, { across: [-1, 8], along: [-1, 6] });

/** Old upright boards, one in two over its neighbours; `shade(t)` is their colour. */
function boards(s, a, b, low, top, shade, seed, holes = []) {
  s.panel("paint", a, b, (t) => low(t) + 0.03, (t) => top(t) - 0.03, 0x1e1814, holes);
  for (let t = a, k = 0; t < b - 0.02; k++) {
    const w = Math.min(b - t, 0.17 * (0.8 + 0.4 * noise(k * 3.7 + seed))), m = t + w / 2, over = k % 2, hole = holes.find((h) => m > h.a && m < h.b);
    const foot = hole ? hole.y1 : low(m) - 0.05 * noise(k * 2.9 + seed), head = Math.min(top(t), top(t + w)) - 0.015;
    s.put("timber", m, (foot + head) / 2, over ? 0.044 : 0.022, w * (over ? 1.08 : 0.98), head - foot, 0.026, shade(m, k).multiplyScalar(0.7 + 0.55 * noise(k * 6.29 + seed)));
    t += w;
  }
}

export function addRibbedShed() {
  const { batches } = getBuildingContext(), under = (u) => high(u) - 0.06, foot = (s) => (t) => { const [x, , z] = s.point(t, 0, 0.05), [p, , q] = s.point(t, 0, 0.35); return Math.min(ground(x, z), ground(p, q)) - 0.12; };
  const north = f.north(N), south = f.south(S), west = f.west(W), east = f.east(E);
  // Road side: smooth grey-green panels, their joints under flat strips; the verge of the lane hides their foot.
  north.panel("plaster", W, E, foot(north), under, 0x8f978c);
  for (let u = W + 0.03, k = 0; u < E; u = Math.min(u + 1.29, E - 0.02) + (u > E - 0.1 ? 1 : 0), k++) {
    const y0 = foot(north)(u), y1 = under(u) - 0.04;
    north.put("paint", u, (y0 + y1) / 2, 0.012, 0.06, y1 - y0, 0.018, 0x7e867e);
  }
  // Ends: boards silvered at one place, still red at the other.
  boards(east, N, S, foot(east), () => under(E), (v, k) => (noise(k * 1.7) > 0.45 ? RED : GREY).clone().lerp(DARK, 0.25), 5);
  boards(west, N, S, foot(west), () => under(W), () => DARK.clone(), 9);
  const sill = Math.max(soil(2.4, S + 0.3), soil(4.4, S + 0.3)) + 0.02, door = { a: 2.4, b: 4.4, y0: sill, y1: Math.min(sill + 2, high(4.4) - 0.3), depth: 0.1, solid: true };
  boards(south, W, E, foot(south), under, () => GREY.clone().lerp(DARK, 0.4), 13, [door]);
  south.put("paint", (door.a + door.b) / 2, (door.y0 + door.y1) / 2, -0.06, door.b - door.a, door.y1 - door.y0, 0.02, 0x1a1512);
  for (let k = 0; k < 10; k++) south.put("timber", door.a + 0.1 + 0.2 * k, (door.y0 + door.y1) / 2, -0.03, k === 4 || k === 5 ? 0.18 : 0.19, door.y1 - door.y0 - 0.03, 0.03, DARK.clone().multiplyScalar(0.8 + 0.4 * noise(k * 4.1)));
  for (const t of [door.a - 0.05, door.b + 0.05]) south.put("timber", t, (door.y0 + door.y1) / 2, 0.055, 0.1, door.y1 - door.y0 + 0.02, 0.05, FRAME);
  south.put("timber", (door.a + door.b) / 2, door.y1 + 0.05, 0.07, door.b - door.a + 0.3, 0.1, 0.05, FRAME);
  // Purlins, sheets, ribs; the soffit is the lathing seen from below.
  for (const u of [0.35, 1.9, RIDGE, 4.9, 6.6]) beam("timber", at(u, 0.05, high(u) - 0.1), at(u, DEEP - 0.05, high(u) - 0.1), 0.09, FRAME);
  for (const side of [-1, 1]) {
    const run = side < 0 ? RIDGE : LONG - RIDGE, p = (d, v, h = 0) => at(RIDGE + side * d, v, high(RIDGE + side * d) + h), q = [p(0, 0), p(0, DEEP), p(run, DEEP), p(run, 0)], uv = [[0, 0], [0, DEEP], [run, DEEP], [run, 0]];
    const order = side < 0 ? [3, 2, 1, 0] : [0, 1, 2, 3], pick = (a) => order.map((i) => a[i]);
    batches.paint.quad(...skyward(pick(q)), color(SHEET), pick(uv));
    batches.timber.quad(...skyward(pick([p(0, 0.03, -0.05), p(0, DEEP - 0.03, -0.05), p(run - 0.03, DEEP - 0.03, -0.05), p(run - 0.03, 0.03, -0.05)])).reverse(), DARK, pick(uv));
    steelSheets((d, v, h = 0) => p(d, v, h), () => run, 0.05, DEEP - 0.05, { pan: 0.25, cap: 0xa9adb1, stops: Infinity });
    // Wide ridge cap, folded trims along both verges, gutter board at the eave.
    plank("paint", p(0.15, -0.02, 0.05), p(0.15, DEEP + 0.02, 0.05), 0.3, 0.012, 0xb1b3b2);
    for (const v of [-0.02, DEEP + 0.02]) plank("paint", p(0.02, v, -0.045), p(run, v, -0.045), 0.024, 0.13, TRIM);
    plank("timber", p(run - 0.02, 0.02, -0.07), p(run - 0.02, DEEP - 0.02, -0.07), 0.026, 0.1, FRAME);
  }
}
