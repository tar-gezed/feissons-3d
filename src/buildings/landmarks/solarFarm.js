// Farm 101 at the end of the D89B, three halls stepping down the slope under dark steel and rows of solar panels. End on the bend: photograph 12 of Christmas
// 2026, its pose solved on the roofs; yard side and roofs: aerial photographs 0114, 0125 and 0144; roof planes: IGN LiDAR HD. The uphill side and the far end,
// which no picture shows, follow the rest by logic. Machines, silo rounds and rubble of the yard are left out.
import { color, mix, noise, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { doorstep, solarFarmAt } from "../../world/solarFarm.js";
import { weathered } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { planSides, plankDoor } from "../planSides.js";
import { beam } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { sash } from "./crossedFarm.js";

const tone = (hex, k) => color(hex).multiplyScalar(k);
const SHEET = 0x303a43, RIB = 0x3c4851, TRIM = 0x333c43, CONCRETE = color(0xe2dac4).multiplyScalar(1.12), SILVER = tone(0xb4a896, 2.35), GREY = tone(0x948a7a, 2.2), RUSSET = tone(0xa06c40, 2.1), LARCH = tone(0xd08c2c, 1.36), AMBER = tone(0xb87426, 1.36);
const f = planSides(solarFarmAt, { across: [-46, 43], along: [-20, 20] });
const spot = (u, v, y) => { const [x, z] = solarFarmAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...solarFarmAt(u, v));

// Top of the sheets: upper hall, hall on the bend, lower hall, and the two lean-tos of the yard.
const upperN = (u, v) => 52.624 + 0.297 * v + 0.0007 * u, upperS = (u, v) => 47.082 - 0.3099 * v - 0.0019 * u, bendN = (u, v) => 44.669 + 0.2942 * v + 0.0011 * u, bendS = (u, v) => 44.169 - 0.303 * v - 0.0018 * u;
const lower = (u, v) => 46.1155 - 0.2943 * v - 0.0009 * u, porch = (u, v) => 42.328 - 0.2953 * v - 0.0009 * u, store = (_u, v) => 39.936 - 0.2873 * v;
const UPPER = -9.05, BEND = -0.84, under = 0.12;
const upper = (u, v) => (v < UPPER ? upperN : upperS)(u, v) - under, bend = (u, v) => (v < BEND ? bendN : bendS)(u, v) - under;

/** Colours of a board: silver below, russet where the eave keeps it dry; or fresh larch on the side of the sun. */
const aged = (seed, dry) => (k, t) => {
  const own = noise(k * 5.3 + seed), base = SILVER.clone().lerp(GREY, own).multiplyScalar(0.86 + 0.26 * noise(k * 9.7 + seed)), high = dry(t);
  return { levels: [high - 2.1, high - 0.9], shade: (y) => base.clone().lerp(RUSSET, Math.min(0.85, Math.max(0, (y - high + 2.1) / 2.1) * (0.55 + 0.5 * own))) };
};
const fresh = (seed) => (k) => { const own = LARCH.clone().lerp(AMBER, noise(k * 7.1 + seed)).multiplyScalar(0.84 + 0.28 * noise(k * 3.9 + seed)); return { shade: () => own }; };

/** Boarded stretch of a wall over its dark lining, openings cut through both. */
function boarded(s, a, b, low, high, tint, holes = [], cuts = []) {
  s.panel("timber", a, b, low, high, tone(0x4a3c30, 1.1), holes, cuts);
  weathered(s, a, b, low, high, tint, { pitch: 0.2, holes, out: 0.035 });
}
const cast = (s, a, b, low, high, holes = [], cuts = [], shade = CONCRETE) => s.panel("aged", a, b, low, high, shade, holes, cuts);

/** Ribbon window of rippled clear sheets, gone yellow, between posts. */
function ribbon(s, h, pane, posts) {
  const y = (h.y0 + h.y1) / 2;
  s.put("paint", (h.a + h.b) / 2, y, -h.depth + 0.03, h.b - h.a, h.y1 - h.y0, 0.02, pane);
  for (let k = 0; k <= posts; k++) s.put("timber", mix(h.a + 0.04, h.b - 0.04, k / posts), y, -h.depth + 0.06, 0.07, h.y1 - h.y0, 0.05, GREY);
}

/** End on the bend: garage door, sliding door under its rail, ribbon window over the concrete that follows the slope. */
function bendEnd() {
  const s = f.west(-45.3), N = -6.25, S = 12.95, roof = (v) => bend(-45.3, v), SILL = 37.75, HEAD = 38.72;
  const garage = { a: -5.85, b: -2, y0: 36.96, y1: 40.17, depth: 0.22, solid: true, reveal: 0x2a2622 }, window = { a: 3.22, b: 12.35, y0: SILL, y1: HEAD, depth: 0.12, solid: true };
  const foot = (v) => soil(-45.3, v) - 0.5;
  boarded(s, N, 2.75, () => 36.9, roof, aged(1, roof), [garage], [BEND]);
  boarded(s, 2.75, S, () => SILL, roof, aged(2, roof), [window]);
  cast(s, N, S, foot, (v) => (v < 2.75 ? 36.92 : SILL), [], [2.7499, 2.75]);
  s.put("paint", (garage.a + garage.b) / 2, (garage.y0 + garage.y1) / 2, -0.14, garage.b - garage.a, garage.y1 - garage.y0, 0.03, 0x1b1917);
  for (let k = 1; k < 8; k++) s.put("paint", (garage.a + garage.b) / 2, garage.y0 + 0.4 * k, -0.121, garage.b - garage.a, 0.018, 0.012, 0x0f0e0d);
  for (const t of [garage.a - 0.06, garage.b + 0.06]) s.put("timber", t, 38.56, 0.09, 0.12, 3.24, 0.05, GREY);
  s.put("timber", (garage.a + garage.b) / 2, 40.24, 0.09, 4.1, 0.14, 0.05, GREY);
  ribbon(s, window, 0x7c6c48, 9);
  // Sliding door: boards, a glazed band with its braces, the steel rail in its long hood.
  const [a, b] = [-1.5, 2.63], low = (v) => doorstep(v) + 0.05;
  weathered(s, a, b, low, () => 39.32, (k) => { const own = SILVER.clone().lerp(GREY, 0.3 + 0.6 * noise(k * 4.1)).multiplyScalar(0.9 + 0.16 * noise(k * 8.3)); return { shade: () => own }; }, { pitch: 0.2, out: 0.13, ragged: 0 });
  s.put("paint", (a + b) / 2, 39.8, 0.12, b - a, 0.9, 0.02, 0x4d463a);
  for (const y of [39.34, 40.24]) s.put("timber", (a + b) / 2, y, 0.15, b - a, 0.09, 0.05, GREY);
  for (const t of [a + 0.05, (a + b) / 2, b - 0.05]) s.put("timber", t, 39.79, 0.15, 0.1, 0.82, 0.05, GREY);
  for (const [p, q] of [[a + 0.1, (a + b) / 2 - 1.02], [(a + b) / 2 - 1.02, (a + b) / 2 - 0.05], [(a + b) / 2 + 0.05, (a + b) / 2 + 1.02], [(a + b) / 2 + 1.02, b - 0.1]].map(([p, q], k) => (k % 2 ? [q, p] : [p, q]))) beam("timber", s.point(p, 39.4, 0.15), s.point(q, 40.18, 0.15), 0.07, SILVER, false, 0.04);
  s.put("paint", 2.9, 40.62, 0.17, 8.9, 0.22, 0.22, 0x5b2f24);
  s.put("paint", -1.72, 42.45, 0.12, 0.34, 0.12, 0.18, 0x23211f);
}

/** End of the upper hall, over the roof of the one before it: boards in two heights, a fascia between them. */
function upperEnd() {
  const s = f.west(-20.5), roof = (v) => upper(-20.5, v), low = (v) => (v < -6.3 ? soil(-20.5, v) + 0.15 : bend(-20.5, v) + 0.05);
  boarded(s, -16.45, -1.4, low, roof, aged(3, () => 49.4), [], [UPPER, -6.31, -6.3, BEND]);
  cast(s, -16.45, -6.3, (v) => soil(-20.5, v) - 0.5, (v) => soil(-20.5, v) + 0.17);
  s.put("timber", -8.9, 46.28, 0.075, 15, 0.16, 0.05, GREY);
}

/** Upper hall on the yard side: larch and two openings over the hall of the bend, a clear band over the lower hall. */
function upperYard() {
  const s = f.south(-1.4), top = (u) => upperS(u, -1.4) - under, low = (u) => bendN(u, -1.4) - 0.1;
  const holes = [[-19.6, -16.1], [-14.9, -11.2]].map(([a, b]) => ({ a, b, y0: 45.35, y1: 46.75, depth: 0.16, solid: true }));
  boarded(s, -20.5, -10.2, low, top, fresh(4), holes);
  for (const h of holes) { ribbon(s, h, 0x35373a, 2); s.put("timber", (h.a + h.b) / 2, 46.05, 0.04, h.b - h.a, 0.24, 0.05, LARCH); }
  s.panel("paint", -10.2, 42.1, (u) => lower(u, -1.4) - 0.1, top, 0xb9bbb2);
  for (let u = -9; u < 42; u += 1.6) s.put("timber", u, 46.9, 0.02, 0.09, 1.05, 0.05, AMBER);
}

/** Lower hall: larch and small windows over the concrete of the stables, and its end over the roof of the bend. */
function lowerHall() {
  const [W, E, M, S, BASE] = [-10.2, 42.1, 15.9, 18.6, 37.15], s = f.south(S), top = (u) => lower(u, S) - under;
  const eyes = [-7.8, -2.6, 2.9, 7.9, 13.1].map((u) => ({ a: u - 0.45, b: u + 0.45, y0: 38.35, y1: 39.15, depth: 0.14 }));
  boarded(s, W, M, BASE, top, fresh(5), eyes);
  for (const h of eyes) { sash(s, h, 1, { shade: 0xe4e2da, frame: "paint", pane: 0x5a646a }); for (const t of [h.a - 0.05, h.b + 0.05]) s.put("timber", t, 38.75, 0.075, 0.09, 0.98, 0.03, AMBER); }
  const [wide, pair, side] = [[-3.8, -0.9], [5.7, 9.6], [-8.6, -7.2]].map(([a, b], k) => ({ a, b, y0: 32.72, y1: [35.7, 35.7, 35][k], depth: 0.11, solid: true })), panes = [[-6.1, -4.9], [2, 3.4], [12, 13.4]].map(([a, b]) => ({ a, b, y0: 34.1, y1: 35, depth: 0.2 }));
  cast(s, W, M, 32.2, BASE, [wide, pair, side, ...panes]);
  plankDoor(s, wide, 0x8a5e3c, 14);
  plankDoor(s, pair, 0x7d5536, 18);
  plankDoor(s, side, 0x8f8a80, 7);
  for (const h of panes) sash(s, h, 2, { shade: 0xdedcd3, frame: "paint", pane: 0x565f63 });

  // Over the roofs of the bend.
  const w = f.west(W), over = (v) => (v < 14.05 ? bend(W, v) + 0.03 : 37.3), slots = [[1.2, 4.6], [6.2, 9.6]].map(([a, b]) => ({ a, b, y0: 43.35 - 0.3 * (a + 2), y1: 44.35 - 0.3 * (a + 2), depth: 0.14, solid: true }));
  boarded(w, -1.4, S, over, (v) => lower(W, v) - under, aged(6, () => 47), slots, [14.049, 14.05]);
  for (const h of slots) ribbon(w, h, 0x3b3a36, 3);
  cast(w, 14, S, 32.2, 37.32);

  // Set back over the store, then down to the ground.
  const back = f.south(4.9), level = (u) => (u < 36 ? store(u, 4.9) - 0.3 : soil(u, 5.3) - 0.4);
  boarded(back, M, E, 40.2, (u) => lower(u, 4.9) - under, fresh(7));
  cast(back, M, E, level, 40.22, [], [35.999, 36]);
  const flank = f.east(M);
  boarded(flank, 4.9, S, 37.6, (v) => lower(M, v) - under, aged(8, () => 47));
  cast(flank, 4.9, S, 32.2, 37.62);
}

/** Low store of the yard. */
function lowStore() {
  const s = f.south(12.2), top = (u) => store(u, 12.2) - under, bays = [[17.6, 20.4, 32.72, 35.3], [22.2, 24.2, 34.1, 35.1], [26.6, 29.6, 32.72, 35.4], [31.6, 33.6, 34.1, 35.1]].map(([a, b, y0, y1]) => ({ a, b, y0, y1, depth: y0 < 33 ? 0.11 : 0.2, solid: y0 < 33 }));
  cast(s, 15.9, 36, 32.2, top, bays);
  plankDoor(s, bays[0], 0x7d5536, 13);
  plankDoor(s, bays[2], 0x8a5e3c, 14);
  for (const h of [bays[1], bays[3]]) sash(s, h, 2, { shade: 0xdedcd3, frame: "paint", pane: 0x565f63 });
  cast(f.east(36), 4.9, 12.2, (v) => soil(36.3, v) - 0.4, (v) => store(36, v) - under);
}

/** Yard side of the hall on the bend: concrete under a strip of larch, then the open porch on its posts. */
function bendYard() {
  const S = 12.95, B = 14.05, J = -31, s = f.south(S), door = { a: -34.8, b: -32.2, y0: 32.72, y1: 35.6, depth: 0.11, solid: true }, panes = [[-43.4, -41.8], [-39.6, -38]].map(([a, b]) => ({ a, b, y0: 34.3, y1: 35.3, depth: 0.2 }));
  boarded(s, -45.3, J, 38.72, (u) => bendS(u, S) - under, fresh(9));
  cast(s, -45.3, J, 32.2, 38.74, [door, ...panes]);
  plankDoor(s, door, 0xa86428, 13);
  for (const h of panes) sash(s, h, 2, { shade: 0xdedcd3, frame: "paint", pane: 0x565f63 });
  cast(f.west(J), S, B, 32.2, (v) => bendS(J, v) - under);
  const b = f.south(B), inside = [[-27.4, -24.6], [-18.6, -15.8]].map(([p, q]) => ({ a: p, b: q, y0: 32.72, y1: 35.6, depth: 0.2, solid: true }));
  cast(b, J, -10.2, 32.2, (u) => bendS(u, B) - under, inside);
  for (const h of inside) plankDoor(b, h, 0x75543a, 14);
  for (let k = 0; k < 6; k++) {
    const u = mix(-30.5, -11, k / 5), y = porch(u, 18.55) - 0.36;
    beam("timber", spot(u, 18.55, 32.4), spot(u, 18.55, y), 0.22, GREY);
    beam("timber", spot(u, B, porch(u, B) - 0.34), spot(u, 19, porch(u, 19) - 0.34), 0.14, AMBER, false, 0.24);
    for (const w of [-1, 1]) if (k + w >= 0 && k + w < 6) beam("timber", spot(u, 18.55, y - 0.95), spot(u + 0.85 * w, 18.55, y - 0.08), 0.12, GREY);
  }
  beam("timber", spot(-30.7, 18.55, porch(-30, 18.55) - 0.3), spot(-10.4, 18.55, porch(-11, 18.55) - 0.3), 0.18, GREY, false, 0.22);
}

/** Uphill side and far end, by logic: boards over a concrete footing that follows the soil. */
function hidden() {
  const strip = (s, a, b, place, roof, seed, holes = [], cuts = []) => { const low = (t) => place(t) + 0.75; boarded(s, a, b, low, roof, aged(seed, roof), holes, cuts); cast(s, a, b, (t) => place(t) - 0.6, (t) => place(t) + 0.77, holes, cuts); };
  strip(f.north(-6.25), -45.3, -20.5, (u) => soil(u, -6.6), (u) => bend(u, -6.25), 11);
  for (const [a, b, v, seed] of [[-20.5, -10.2, -16.45, 12], [-10.2, 21.5, -19.3, 13], [21.5, 42.1, -16.9, 14]]) strip(f.north(v), a, b, (u) => soil(u, v - 0.4), (u) => upper(u, v), seed);
  strip(f.west(-10.2), -19.3, -16.45, (v) => soil(-10.6, v), (v) => upper(-10.2, v), 15);
  strip(f.east(21.5), -19.3, -16.9, (v) => soil(21.9, v), (v) => upper(21.5, v), 16);
  const e = f.east(42.1), roof = (v) => (v < -1.4 ? upper(42.1, v) : lower(42.1, v) - under), gate = { a: -10.4, b: -5.6, y0: 36.3, y1: 40.6, depth: 0.22, solid: true }, low = (v) => soil(42.5, v);
  const split = 40.6;
  boarded(e, -16.9, 4.9, split, roof, aged(17, roof), [], [UPPER, -1.4, -1.399]);
  cast(e, -16.9, 4.9, (v) => low(v) - 0.6, split + 0.02, [gate]);
  plankDoor(e, gate, 0x8a6a4c, 24);
}

/** Row of panels from `u0` to `u1` between two places of a slope: one dark sheet each, pale rails left between them. */
function panels(plane, u0, u1, v0, v1, count) {
  const { paint } = getBuildingContext().batches, wide = (u1 - u0) / count, at = (u, v, h) => spot(u, v, plane(u, v) + h), face = (a, b, c, d, h, shade) => paint.quad(...skyward([at(a, c, h), at(b, c, h), at(b, d, h), at(a, d, h)]), color(shade), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  for (let k = 0; k < count; k++) {
    const [a, b] = [u0 + wide * k + 0.09, u0 + wide * (k + 1) - 0.09];
    face(a, b, v0, v1, 0.12, 0x9aa2a4);
    for (let r = 0; r < 4; r++) face(a + 0.045, b - 0.045, mix(v0, v1, r / 4) + 0.03, mix(v0, v1, (r + 1) / 4) - 0.03, 0.128, color(0x10151c).multiplyScalar(0.85 + 0.4 * noise(k * 3.1 + r)));
    for (const v of [v0, v1]) { const p = [at(a, v, 0.02), at(b, v, 0.02), at(b, v, 0.12), at(a, v, 0.12)]; paint.quad(...(v === v1 ? p.reverse() : p), color(0x555c5f), [[0, 0], [1, 0], [1, 0.1], [0, 0.1]]); }
  }
}

function roofs() {
  const lay = (plane, points) => [points.map(([u, v]) => solarFarmAt(u, v)), (x, z) => { const [dx, dz] = [x - 255.4, z - 344.5]; return plane(dx * 0.5522 + dz * 0.8337, dz * 0.5522 - dx * 0.8337); }, "paint", SHEET];
  const uv = ([x, , z]) => { const [dx, dz] = [x - 255.4, z - 344.5]; return [(dx * 0.5522 + dz * 0.8337) / 2, (dz * 0.5522 - dx * 0.8337) / 2]; };
  const line = ([x, z]) => { const [dx, dz] = [x - 255.4, z - 344.5]; return [dx * 0.5522 + dz * 0.8337, dz * 0.5522 - dx * 0.8337]; };
  const inner = (list) => (p, q) => { const [a, b] = [p, q].map((c) => line([c[0], c.length > 2 ? c[2] : c[1]])); return list.some(([axis, value]) => Math.abs(a[axis] - value) < 0.06 && Math.abs(b[axis] - value) < 0.06); };
  const wood = { fascia: TRIM, timber: tone(0x8a6a4c, 1.3), gutters: 0x4a5359 };
  const slab = (plane, outline, skip) => roofing([lay(plane, outline)], uv, { ...wood, skip: inner(skip) });
  roofing([lay(upperN, [[-21.15, UPPER], [42.7, UPPER], [42.7, -17.4], [-21.15, -17.4]]), lay(upperS, [[-21.15, UPPER], [42.7, UPPER], [42.7, -0.7], [-21.15, -0.7]])], uv, wood);
  slab(upperN, [[-10.7, -17.4], [22.1, -17.4], [22.1, -19.9], [-10.7, -19.9]], [[1, -17.4]]);
  slab(bendN, [[-45.95, BEND], [-21.15, BEND], [-21.15, -7.3], [-45.95, -7.3]], [[1, BEND], [0, -21.15]]);
  slab(bendN, [[-21.15, BEND], [-10.25, BEND], [-10.25, -1.45], [-21.15, -1.45]], [[0, -21.15], [0, -10.25], [1, BEND], [1, -1.45]]);
  slab(bendS, [[-45.95, BEND], [-10.25, BEND], [-10.25, 13.52], [-45.95, 13.52]], [[1, BEND], [0, -10.25]]);
  slab(bendS, [[-31.1, 13.52], [-10.25, 13.52], [-10.25, 14.62], [-31.1, 14.62]], [[1, 13.52], [0, -10.25]]);
  slab(lower, [[-10.7, -1.45], [42.7, -1.45], [42.7, 5.47], [-10.7, 5.47]], [[1, -1.45], [1, 5.47]]);
  slab(lower, [[-10.7, 5.47], [16.4, 5.47], [16.4, 19.17], [-10.7, 19.17]], [[1, 5.47]]);
  slab(porch, [[-31.1, 14.1], [-10.25, 14.1], [-10.25, 19.17], [-31.1, 19.17]], [[1, 14.1], [0, -10.25]]);
  slab(store, [[15.95, 4.95], [36.6, 4.95], [36.6, 12.75], [15.95, 12.75]], [[1, 4.95], [0, 15.95]]);

  const ribs = { pan: 0.5, cap: RIB, stops: Infinity };
  const rib = (plane, top, way, foot, from, to) => steelSheets((d, u, h) => spot(u, top + way * d, plane(u, top + way * d) + h), () => foot, from, to, { ...ribs, turned: way < 0 });
  rib(upperS, UPPER, 1, 8.35, -21.1, 42.65);
  rib(upperN, UPPER, -1, 8.35, -21.1, -10.75);
  rib(upperN, UPPER, -1, 10.85, -10.65, 22.05);
  rib(upperN, UPPER, -1, 8.35, 22.15, 42.65);
  rib(bendN, BEND, -1, 6.46, -45.9, -21.2);
  rib(bendS, BEND, 1, 14.36, -45.9, -31.15);
  rib(bendS, BEND, 1, 15.46, -31.05, -10.3);
  rib(lower, -1.45, 1, 20.62, -10.65, 16.35);
  rib(lower, -1.45, 1, 6.92, 16.45, 42.65);
  rib(porch, 14.1, 1, 5.07, -31.05, -10.3);
  rib(store, 4.95, 1, 7.8, 16, 36.55);
  const { paint } = getBuildingContext().batches, cap = color(RIB);
  for (const [a, b, top, n, s] of [[-21.2, 42.75, UPPER, upperN, upperS], [-46, -21.2, BEND, bendN, bendS], [-21.2, -10.25, BEND, bendN, bendS]]) for (const [plane, w] of [[n, -0.24], [s, 0.24]]) {
    const p = (u, v, h) => spot(u, v, plane(u, v) + h), quad = [p(a, top, 0.055), p(b, top, 0.055), p(b, top + w, 0.042), p(a, top + w, 0.042)];
    paint.quad(...skyward(quad), cap, [[0, 0], [1, 0], [1, 0.1], [0, 0.1]]);
  }
  // Pale bars that hold the snow, in long lines along the slopes.
  for (const [plane, v, a, b] of [[upperS, -1.5, -20.6, 42.2], [upperN, -13.2, -20.6, 42.2], [upperN, -16.2, -20.6, 42.2], [bendN, -3.6, -45.4, -21.6], [bendN, -6.3, -45.4, -21.6], [bendS, 5.8, -45.4, -10.8], [bendS, 12.6, -45.4, -10.8], [lower, 9.6, -10.2, 15.9], [lower, 17.9, -10.2, 15.9], [lower, 4.5, 16.4, 42.2], [porch, 18.2, -30.6, -10.8], [store, 12, 16.4, 36.2]])
    beam("paint", spot(a, v, plane(a, v) + 0.11), spot(b, v, plane(b, v) + 0.11), 0.05, 0x878e91, true);
  panels(upperS, -20.87, 11.88, -8.05, -3.88, 20);
  panels(upperS, 15.82, 39.1, -8.05, -3.88, 14);
  panels(bendS, -44.9, -17.75, 0.48, 4.53, 17);
  panels(bendS, -44.9, -17.75, 7.06, 11.16, 17);
  panels(lower, -10.0, 13.73, 3.27, 7.62, 15);
  panels(lower, -10.0, 13.73, 11.49, 15.77, 15);
  panels(lower, 16.6, 34.89, 0.44, 3.28, 12);
  panels(store, 17.31, 35.71, 7.57, 11.54, 12);
}

/** Logs thrown in a heap above the road, their sawn ends towards the bend. */
function trunks() {
  const random = seedRandom(1012), [x, z] = [185, 260.3], [dx, dz] = [0.815, 0.58];
  for (let row = 0; row < 5; row++) for (let k = 0; k < 22 - 5 * row; k++) {
    const r = 0.06 + random() * 0.07, side = (k + row * 1.3 - 10.5) * 0.23 + (random() - 0.5) * 0.12, out = (random() - 0.5) * 0.9, long = 0.8 + random() * 0.6, [px, pz] = [x - dz * side + dx * out, z + dx * side + dz * out];
    const [qx, qz] = [px + dx * long, pz + dz * long], y = Math.max(ground(px, pz), ground(qx, qz) - 0.15) + 0.1 + row * 0.19, bark = tone(0x8c6c48, 1.1 + 0.5 * random());
    beam("timber", [px, y, pz], [qx, y + 0.03, qz], r, bark, true);
    beam("logEnd", [px - dx * 0.012, y, pz - dz * 0.012], [px, y, pz], r * 0.97, tone(0xb09470, 0.75 + 0.35 * random()), true);
  }
}

export function addSolarFarm() {
  bendEnd();
  upperEnd();
  upperYard();
  lowerHall();
  lowStore();
  bendYard();
  hidden();
  roofs();
  trunks();
}
