// Garage 26 on the south road (BD TOPO 216583834): two storeys of bare cinder blocks under one slope of rusty sheets, old plank doors and a bay closed with
// corrugated sheets on the yard. Panoramas myYKw0uV, JEnTYS3d, m0DXS1aY, mx39IeSD (front, north) and ql1q5Pe1 (south side), October 2024. The west side, which
// no picture shows, follows the south one; the woodsheds at its foot are left out.
import { color, mix, noise } from "../../core/utils.js";
import { FENCE_WALL, NORTH_WALL, YARD, blockGarageAt, fenceWallTop, northWallTop } from "../../world/blockGarage.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { planSides } from "../planSides.js";
import { beam, box, plank, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets, zincPatches } from "../rustySheets.js";
import { renderedWall } from "../stonework.js";
import { sash } from "./crossedFarm.js";
import { corrugated } from "./logShelters.js";

const W = -6.5, S = 7.5, BLOCK = 0xc8c4b6, CEMENT = 0xc6c0ae, BOND = 0xd6d2c4;
const tone = (hex, k) => color(hex).multiplyScalar(k), OLD = tone(0x8c8274, 1.5), RED = tone(0x8c4632, 1.55), DARK = tone(0x5c463c, 1.5), FRESH = tone(0x9c5430, 1.6), GREY = tone(0x766c62, 1.5), SOFFIT = tone(0x7c4c3a, 1.5);
const roof = (u) => -6.76 + 0.184 * u, under = (u) => roof(u) - 0.12, FLOOR = YARD + 0.09;
const at = (u, v, y) => { const [x, z] = blockGarageAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...blockGarageAt(u, v));
const f = planSides(blockGarageAt, { across: [W, 0], along: [0, S] });

/** Old planks of one leaf: the weather has left the red wood bare under the lintel and at the foot. */
function planks(s, a, b, foot, top, n, d) {
  const { timber } = getBuildingContext().batches, w = (b - a) / n, levels = [foot, foot + 0.22, foot + 0.5, top - 0.75, top - 0.35, top];
  for (let k = 0; k < n; k++) {
    const p = a + w * k + 0.004, q = a + w * (k + 1) - 0.004, r = noise(k * 3.7 + a * 5.1), out = d + 0.006 * (k % 2), dark = tone(0x5c463c, 1.1 + 0.6 * r), bare = tone(0x9c5430, 1.25 + 0.6 * noise(k * 7.9 + a)), shades = [GREY, GREY, dark, dark, dark.clone().lerp(bare, 0.35 + 0.4 * r), bare];
    for (let i = 0; i + 1 < levels.length; i++) timber.blend([s.point(q, levels[i], out), s.point(p, levels[i], out), s.point(p, levels[i + 1], out), s.point(q, levels[i + 1], out)], [shades[i], shades[i], shades[i + 1], shades[i + 1]], [[k * 0.37 + w, levels[i]], [k * 0.37, levels[i]], [k * 0.37, levels[i + 1]], [k * 0.37 + w, levels[i + 1]]]);
  }
}

function front() {
  const s = f.east(0), door = { a: 3.98, b: 6.57, y0: FLOOR, y1: -8.58, depth: 0.12, solid: true, reveal: CEMENT }, bay = { a: 0.93, b: 3.62, y0: -11.2, y1: -8.42, depth: 0.1, solid: true, reveal: GREY };
  s.panel("block", 0, S, YARD - 0.5, under(0), BLOCK, [door, bay]);
  s.put("paint", (bay.a + bay.b) / 2, (bay.y0 + bay.y1) / 2, -0.09, bay.b - bay.a, bay.y1 - bay.y0, 0.01, 0x26231f);
  // Smooth cement round the door, as wide as the wall above it.
  s.put("aged", 3.81, (FLOOR - 0.3 + door.y1) / 2, 0.008, 0.33, door.y1 - FLOOR + 0.3, 0.018, CEMENT);
  s.put("aged", (3.645 + S) / 2, door.y1 + 0.15, 0.008, S - 3.645, 0.3, 0.018, CEMENT);
  s.put("aged", 5.4, FLOOR - 0.09, 0.05, 3.7, 0.2, 0.3, 0xa9a69c);
  const m = (door.a + door.b) / 2;
  s.put("paint", m, (door.y0 + door.y1) / 2, -0.09, door.b - door.a, door.y1 - door.y0, 0.02, 0x1b1613);
  planks(s, door.a + 0.01, m - 0.05, FLOOR + 0.02, door.y1 - 0.01, 8, -0.03);
  planks(s, m + 0.05, door.b - 0.01, FLOOR + 0.02, door.y1 - 0.01, 8, -0.03);
  s.put("timber", m, (FLOOR + door.y1) / 2, -0.012, 0.13, door.y1 - FLOOR - 0.03, 0.05, worn(GREY, 3));
  // Strap hinges on their hooks.
  for (const y of [-8.89, -9.92, -11.0]) for (const [hook, way] of [[door.a, 1], [door.b, -1]]) {
    s.put("timber", hook + way * 0.52, y, 0, 1.02, 0.085, 0.03, worn(DARK, y + hook));
    s.put("paint", hook - way * 0.05, y - 0.02, 0.035, 0.42, 0.055, 0.03, 0x2c2622);
  }
  // Bay: corrugated and flat sheets between two posts, held by three rails.
  const sheet = (a, b, y0, y1, d, shade, seed) => corrugated([s.point(b, y0, d), s.point(a, y0, d), s.point(a, y1, d), s.point(b, y1, d)], shade, { rust: 0.12, seed });
  sheet(0.96, 1.82, -11.14, -9.8, 0.014, 0x949b9a, 3); sheet(1.78, 2.66, -11.14, -9.8, 0.026, 0x9ca2a0, 5);
  sheet(0.96, 1.8, -9.86, -8.4, 0.034, 0x9aa1a0, 7); sheet(1.76, 2.7, -9.86, -8.38, 0.044, 0x929998, 9);
  for (const [k, a, b, y0, y1] of [[0, 2.66, 2.96, -11.14, -8.44], [1, 2.94, 3.27, -11.14, -8.4], [2, 3.25, 3.56, -11.14, -8.4], [3, 2.94, 3.37, -8.42, -7.2]]) s.put("paint", (a + b) / 2, (y0 + y1) / 2, 0.02 + 0.006 * (k % 2), b - a, y1 - y0, 0.012, [0x7c8483, 0x868d8c, 0x78807f, 0x7e8685][k]);
  for (const [v, w, top, shade] of [[0.9, 0.13, -8.2, GREY], [3.6, 0.1, -8.4, FRESH]]) s.put("timber", v, (-11.3 + top) / 2, 0.055, w, top + 11.3, 0.1, worn(shade, v));
  for (const [a, b, y, h, d] of [[0.1, 3.66, -8.58, 0.17, 0.13], [-0.14, 3.66, -9.77, 0.16, 0.15], [0.8, 3.62, -11.2, 0.13, 0.12]]) s.put("timber", (a + b) / 2, y, d, b - a, h, 0.09, worn(GREY, y));
  s.put("paint", 2.1, -9.88, 0.17, 0.46, 0.13, 0.08, 0x3a3430);
  // Plate and stubs of joists under the eave.
  s.put("timber", S / 2, -7.08, 0.05, S + 0.5, 0.24, 0.16, worn(DARK, 1));
  for (const v of [2.4, 4.88]) s.put("timber", v, -7.3, 0.06, 0.12, 0.24, 0.12, worn(DARK, v));
}

function sides() {
  const s = f.south(S), n = f.north(0), w = f.west(W), band = [-11.52, -11.25];
  const windows = [{ a: -5.26, b: -3.98, y0: -10.38, y1: -8.85, depth: 0.2 }, { a: -2.69, b: -1.41, y0: -10.36, y1: -8.84, depth: 0.2 }], low = [{ a: -5.13, b: -4.08, y0: -13.15, y1: -12.19, depth: 0.2 }, { a: -2.64, b: -0.67, y0: -14.5, y1: -12.17, depth: 0.16, solid: true }];
  const storeys = (side, from, to, foot, top, up = [], down = []) => {
    side.panel("block", from, to, band[1], top, BLOCK, up);
    side.panel("plaster", from, to, band[0], band[1], BOND);
    side.panel("block", from, to, foot, band[0], BLOCK, down);
  };
  storeys(s, W, 0, (u) => soil(u, S + 0.2) - 0.4, under, windows, low);
  n.panel("block", W, 0, band[1], under, BLOCK);
  n.panel("plaster", W, 0, band[0], band[1], CEMENT);
  n.panel("block", W, 0, -14.57, band[0], BLOCK);
  n.panel("aged", W, 0, (u) => Math.min(-14.6, soil(u, -0.2) - 0.4), -14.57, 0xb5b0a2);
  const rear = [{ a: 1.4, b: 2.5, y0: -10.2, y1: -9.1, depth: 0.2 }, { a: 4.9, b: 6.0, y0: -10.2, y1: -9.1, depth: 0.2 }];
  storeys(w, 0, S, (v) => soil(W - 0.2, v) - 0.4, () => under(W), rear, [{ a: 3.1, b: 4.1, y0: -13.4, y1: -12.5, depth: 0.2 }]);

  // Shutter of four boards, white casement beside its folded shutter, dark window and door of red boards below.
  const shut = (side, h, count) => {
    side.put("paint", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, 0.02 - h.depth, h.b - h.a, h.y1 - h.y0, 0.01, 0x1b1613);
    for (let k = 0; k < count; k++) { const wide = (h.b - h.a) / count; side.put("timber", h.a + wide * (k + 0.5), (h.y0 + h.y1) / 2, 0.06 - h.depth, wide - 0.008, h.y1 - h.y0 - 0.02, 0.03, worn(RED, k * 2.7 + h.a, 0.18)); }
  };
  shut(s, windows[0], 6);
  const [, pane] = windows, casement = { ...pane, a: -2.27 };
  sash(s, casement, 2, { shade: 0xdcdad2, bars: 2, frame: "paint" });
  s.put("timber", -2.48, (pane.y0 + pane.y1) / 2, -0.1, 0.4, pane.y1 - pane.y0 - 0.02, 0.05, worn(RED, 2));
  s.put("timber", (pane.a + pane.b) / 2, pane.y0 + 0.03, -0.07, pane.b - pane.a, 0.06, 0.2, worn(RED, 5));
  sash(s, low[0], 2, { shade: GREY });
  shut(s, low[1], 12);
  s.put("timber", (low[1].a + low[1].b) / 2, (low[1].y0 + low[1].y1) / 2, -0.07, 0.1, low[1].y1 - low[1].y0 - 0.02, 0.03, worn(RED, 9));
  s.put("aged", (low[1].a + low[1].b) / 2, low[1].y0 - 0.06, 0.3, 2.2, 0.14, 1, 0xaaa69a);
  for (const h of rear) shut(w, h, 5);
  sash(w, { a: 3.1, b: 4.1, y0: -13.4, y1: -12.5, depth: 0.2 }, 2, { shade: GREY });
}

function covering() {
  const [lo, hi, a, b] = [-7.05, 0.58, -0.3, 8.25], { paint, timber } = getBuildingContext().batches, plane = (d, t, h) => at(hi - d, a + t, roof(hi - d) + h);
  rustySheets(plane, hi - lo, b - a, { seed: 6, bare: zincPatches([[0.1, 0.5, 6.9, 7.6, 0.5], [2.2, 2.7, 1.2, 1.9, 0.35]]) });
  timber.quad(...skyward([plane(0.03, 0.03, -0.05), plane(0.03, b - a - 0.03, -0.05), plane(hi - lo - 0.03, b - a - 0.03, -0.05), plane(hi - lo - 0.03, 0.03, -0.05)]).reverse(), SOFFIT, [[0, 0], [5, 0], [5, 5], [0, 5]]);
  for (let k = 0; k < 13; k++) { const v = mix(a + 0.12, b - 0.12, k / 12); for (const [p, q] of [[hi - 0.04, -0.1], [W + 0.1, lo + 0.04]]) plank("timber", at(p, v, roof(p) - 0.1), at(q, v, roof(q) - 0.1), 0.08, 0.1, worn(SOFFIT, k + p)); }
  // Bent edges of zinc round the roof.
  for (const v of [a, b]) { const way = v === a ? -1 : 1; plank("paint", at(hi + 0.02, v + way * 0.012, roof(hi) - 0.03), at(lo - 0.02, v + way * 0.012, roof(lo) - 0.03), 0.02, 0.15, 0x7f8784); paint.quad(...skyward([at(hi, v, roof(hi) + 0.036), at(hi, v - way * 0.13, roof(hi) + 0.036), at(lo, v - way * 0.13, roof(lo) + 0.036), at(lo, v, roof(lo) + 0.036)]), color(0x868e8b)); }
  plank("paint", at(hi + 0.014, a - 0.02, roof(hi) - 0.035), at(hi + 0.014, b + 0.02, roof(hi) - 0.035), 0.02, 0.15, 0x868e8b);
  // Logs that carry the overhang of the south side.
  for (const u of [-6.1, -4.1, -2.1]) beam("timber", at(u, S - 0.1, under(u) - 0.13), at(u, b - 0.08, under(u) - 0.13), 0.115, worn(FRESH, u), true);
  const [x, z] = blockGarageAt(-5.45, 5.95), foot = roof(-5.45) - 0.15, yaw = Math.atan2(0.5948, 0.8039);
  box("paint", x, foot + 0.55, z, 0.44, 1.1, 0.44, yaw, 0x8f8a7d);
  for (const k of [-1, 1]) { const [px, pz] = blockGarageAt(-5.45 + 0.15 * k, 5.95); box("paint", px, foot + 1.19, pz, 0.1, 0.18, 0.4, yaw, 0x7c6154); }
  box("paint", x, foot + 1.31, z, 0.62, 0.06, 0.62, yaw, 0x8a877e);
}

/** Low walls that hold the yard, rail of old boards on the southern one. */
function yard() {
  renderedWall(NORTH_WALL, { width: 0.36, topAt: northWallTop, shade: 0x9a968a, base: (x, z) => Math.min(ground(x - 0.25, z - 0.32), ground(x, z)) - 0.4 });
  renderedWall(FENCE_WALL, { width: 0.36, topAt: fenceWallTop, shade: 0xa6a294, base: (x, z) => Math.min(ground(x - 0.22, z + 0.3), ground(x, z)) - 0.4 });
  const e = segment(...FENCE_WALL, 1), top = (t) => { const [x, , z] = e.at(t, 0, 0); return fenceWallTop(x, z); }, bays = 6, place = (k) => mix(0.12, e.len - 0.1, k / bays);
  for (let k = 0; k <= bays; k++) beam("timber", e.at(place(k), top(place(k)) - 0.1, 0), e.at(place(k), top(place(k)) + 1.02, 0), 0.105, worn(OLD, k * 3.3, 0.3));
  for (const [i, h] of [0.27, 0.6, 0.93].entries()) for (let k = 0; k < bays; k += 2) {
    const [p, q] = [place(k), place(k + 2)], d = 0.075;
    plank("timber", e.at(p - 0.05, top(p) + h, d), e.at(q + 0.05, top(q) + h, d), 0.042, 0.135, worn(OLD, i * 2.1 + k, 0.35));
  }
}

export function addBlockGarage() {
  front();
  sides();
  covering();
  yard();
}
