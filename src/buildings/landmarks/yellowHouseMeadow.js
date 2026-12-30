// Meadow side of the big yellow house: rubble and old lime render under the boards, cut stones round the openings, two flights of steps, long grey balcony;
// hut roofed with stone slabs and covered firewood on the grass. Photographs p87 and p88 of December 2026, solved together on the roof of the IGN LiDAR.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { flight } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides, plankDoor, roller } from "../planSides.js";
import { beam, box, plank, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { stoneSlabs } from "../stonework.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";
import { scalloped } from "./heartChalet.js";

/** Foot of the boards; upper and lower landings; floor of the long balcony. */
const BOARDS = 91.95, REAR = 91.8, UPPER = 89.65, LOWER = 87.12, BALCONY = 89.62;
const RUBBLE = 0xbab4a6, LIME = 0xd8ccae, CUT = 0xb2b3ad, CEMENT = 0xa6aaa8, CAST = 0x9c9a92, BOARD = color(0x7c4628).multiplyScalar(1.6), GREY = color(0x94908c).multiplyScalar(1.85), FRAME = color(0x9a6030).multiplyScalar(1.45), DOOR = color(0x5c3a26).multiplyScalar(1.4), HONEY = color(0xb4783c).multiplyScalar(1.5), IRON = 0x36322f;
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.2, ...more }), solid = { solid: true }, foot = (x, z) => ground(x, z) - 0.3;

/** Cut stones on both sides of an opening, long and short in turn, under a lintel. */
function surround(s, h, { sill = true, sides = [-1, 1], lintel = true } = {}) {
  const n = Math.max(2, Math.round((h.y1 - h.y0) / 0.2)), tall = (h.y1 - h.y0) / n;
  for (const side of sides) for (let k = 0; k < n; k++) {
    const wide = k % 2 ? 0.24 : 0.38, t = side < 0 ? h.a - wide / 2 : h.b + wide / 2;
    s.put("aged", t, h.y0 + tall * (k + 0.5), 0.004, wide - 0.01, tall - 0.012, 0.03, color(CUT).multiplyScalar(0.9 + 0.2 * noise(k * 3.7 + h.a * 5)));
  }
  if (lintel) s.put("aged", (h.a + h.b) / 2, h.y1 + 0.08, 0.004, h.b - h.a + 0.5, 0.15, 0.03, CUT);
  if (sill) s.put("aged", (h.a + h.b) / 2, h.y0 - 0.045, 0.05, h.b - h.a + 0.24, 0.09, 0.16, CEMENT);
}
/** Quoins of a corner; `to`: the way into the wall. */
function quoins(s, corner, to, low, high) {
  const n = Math.round((high - low) / 0.22);
  for (let k = 0; k < n; k++) { const wide = k % 2 ? 0.26 : 0.46; s.put("aged", corner + (to * wide) / 2, low + ((high - low) * (k + 0.5)) / n, 0.004, wide, (high - low) / n - 0.012, 0.03, color(CUT).multiplyScalar(0.9 + 0.2 * noise(k * 4.1 + corner))); }
}
const boards = (s, a, b, low, high) => { s.panel("paint", a, b, low, high, 0x21160f); lappedBoards(s, a, b, low - 0.04, (t) => (typeof high === "function" ? high(t) : high) - 0.03, BOARD, { pitch: 0.17, wear: 1, batch: "timber" }); };

/** End of the wing: rubble, old render below, three windows one over the other, the middle one half walled up. */
function wing(f, { E, WING, FRONT, under }) {
  const s = f.east(E), top = (z) => under(E - 0.01, z), knees = [-132.77, -129.84];
  const high = opening(-131.6, -130.42, 90.69, 91.87), middle = opening(-131.52, -130.45, 88.62, 89.34), filled = opening(-131.48, -130.47, 87.3, 88.46, { ...solid, depth: 0.04 }), low = opening(-131.54, -130.4, 85.55, 86.48);
  const n = 44, cuts = Array.from({ length: n - 1 }, (_, k) => mix(WING, FRONT, (k + 1) / n)), edge = (z) => 90.02 + 0.22 * noise(z * 1.3) + 0.12 * noise(z * 5.1);
  s.panel("aged", WING, FRONT, (z) => foot(E + 0.2, z), edge, LIME, [middle, filled, low], cuts);
  s.panel("masonry", WING, FRONT, edge, BOARDS, RUBBLE, [high], cuts);
  s.panel("paint", WING, FRONT, BOARDS, top, 0x21160f, [], knees);
  lappedBoards(s, WING, FRONT, BOARDS - 0.03, (z) => top(z) - 0.03, BOARD, { pitch: 0.17, wear: 1, batch: "timber" });
  sash(s, high, 1, { shade: FRAME });
  surround(s, high);
  quoins(s, WING, 1, edge(WING), BOARDS);
  quoins(s, FRONT, -1, edge(FRONT), BOARDS);
  sash(s, middle, 2, { shade: DOOR });
  s.put("aged", -130.985, middle.y1 + 0.1, 0.006, 1.6, 0.18, 0.02, CEMENT);
  for (const z of [-131.7, -130.28]) s.put("aged", z, (87.3 + middle.y1) / 2, 0.006, 0.3, middle.y1 - 87.3, 0.02, CEMENT);
  s.put("aged", -130.985, middle.y0 - 0.06, 0.05, 1.26, 0.1, 0.16, CEMENT);
  s.put("block", -130.975, (filled.y0 + filled.y1) / 2, -0.035, 1.01, filled.y1 - filled.y0, 0.03, 0xa2a8a8);
  s.put("aged", -131.03, 87.2, 0.2, 1.98, 0.12, 0.44, CAST);
  roller(s, low.a + 0.05, low.b - 0.05, low.y0, low.y1, 0x7a4c34);
  for (const z of [low.a + 0.03, low.b - 0.03]) s.put("timber", z, (low.y0 + low.y1) / 2, -0.03, 0.06, low.y1 - low.y0, 0.06, FRAME);
  s.put("timber", -130.97, low.y1 - 0.03, -0.03, 1.02, 0.06, 0.06, FRAME);
  s.put("aged", -130.97, low.y0 - 0.05, 0.06, 1.34, 0.1, 0.18, CEMENT);
  for (const z of [low.a - 0.17, low.b + 0.17]) s.put("aged", z, (low.y0 + low.y1) / 2, 0.006, 0.34, low.y1 - low.y0 + 0.02, 0.02, CEMENT);
  s.put("aged", -130.97, low.y1 + 0.13, 0.006, 1.82, 0.24, 0.02, CEMENT);

  // Inner side of the wing, over the steps.
  const b = f.north(WING), light = opening(-77.1, -76.3, 90.35, 91.55), W = f.west0;
  b.panel("masonry", W, E, (x) => foot(x, WING - 0.2), BOARDS, RUBBLE, [light]);
  boards(b, W, E, BOARDS, (x) => under(x, WING + 0.01));
  sash(b, light, 2, { shade: FRAME });
  surround(b, light);
}

/** Iron railing along [[x, z, floor], …]: rail, lower bar, pickets. */
function ironRail(points, high = 0.95) {
  const pin = (p, q, r) => beam("paint", p, q, r, IRON, true);
  for (let k = 1; k < points.length; k++) {
    const [a, b] = [points[k - 1], points[k]], at = (t, h) => [mix(a[0], b[0], t), mix(a[2], b[2], t) + h, mix(a[1], b[1], t)], run = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(run / 0.14));
    for (const [h, r] of [[high, 0.02], [high - 0.13, 0.01], [0.1, 0.012]]) pin(at(0, h), at(1, h), r);
    for (let i = k === 1 ? 0 : 1; i <= n; i++) { const post = i % 9 === 0 || i === n; pin(at(i / n, post ? 0 : 0.1), at(i / n, post ? high : high - 0.13), post ? 0.018 : 0.008); }
  }
}
/** Concrete landing with its underside; the edge against the wall comes last. */
function landing(ring, level, thick) {
  const at = (x, z, y) => [x, y, z], under = ring.map(([x, z]) => at(x, z, level - thick)), { plaster } = getBuildingContext().batches;
  castSlab(at, ring, () => level, level - thick, CAST, ring.length - 1);
  plaster.quad(...(skyward(under) === under ? under.reverse() : under), color(CAST));
}

/** Back wall of the farm: bare rubble, a row of doors and windows under the boards. */
function rear({ corner, end, under }) {
  const len = Math.hypot(end[0] - corner[0], end[1] - corner[1]), U = [(end[0] - corner[0]) / len, (end[1] - corner[1]) / len], at = (u, v) => [corner[0] - U[1] * u + U[0] * v, corner[1] + U[0] * u + U[1] * v];
  const s = planSides(at, { across: [-4, 0], along: [len, 0] }).east(0), last = len - 0.72, eave = (v) => under(...at(-0.02, v));
  const door = opening(0.42, 1.4, UPPER + 0.03, 91.68, solid), french = opening(2.38, 3.32, 89.75, 91.7, solid), window = opening(4.32, 5.28, 90.6, 91.68), panel = opening(4.34, 5.28, 89.72, 90.5, { ...solid, depth: 0.03 }), pair = [opening(7.33, 8.28, BALCONY + 0.03, 91.62, solid), opening(10.31, 11.27, BALCONY + 0.03, 91.6, solid)], cellar = opening(0.35, 1.27, LOWER + 0.03, 89.16, solid);
  s.panel("masonry", 0, last, (v) => foot(...at(0.2, v)), REAR, RUBBLE, [door, french, window, panel, ...pair, cellar]);
  s.panel("aged", last, len, (v) => foot(...at(0.2, v)), eave, 0xbcb8ac);
  boards(s, 0, last, REAR, eave);
  // Joinery: glazed door of small panes, striped blind behind the French window, white curtains on the balcony.
  sash(s, { ...door, a: door.a + 0.05, b: door.b - 0.05 }, 2, { shade: FRAME, bars: 4, kick: 0.3 });
  sash(s, french, 2, { shade: FRAME, pane: 0x8a9094, kick: 0.35 });
  sash(s, window, 2, { shade: FRAME });
  s.put("block", 4.81, (panel.y0 + panel.y1) / 2, -0.025, 0.94, panel.y1 - panel.y0, 0.03, 0xa6acac);
  for (const h of pair) sash(s, h, 2, { shade: FRAME, pane: 0xaab2b8 });
  plankDoor(s, cellar, DOOR, 7);
  for (const h of [french, ...pair]) surround(s, h, { sill: false });
  surround(s, window);
  surround(s, door, { sill: false, sides: [1] });
  for (const h of [door, french, ...pair, cellar]) s.put("aged", (h.a + h.b) / 2, h.y0 - 0.02, -0.07, h.b - h.a, 0.04, 0.24, CEMENT);
  s.put("timber", 8.56, 92.05, 0.075, 0.3, 0.34, 0.03, 0x2a211b);

  // Upper landing and its flight down to the grass, along the wall.
  const out = 1.2, step = [1.75, 9.1], v1 = step[1], base = ground(...at(out / 2, v1 + 0.3)) + 0.03;
  landing([at(0.02, step[0]), at(out, step[0]), at(out, 0.02), at(0.02, 0.02)], UPPER, 0.17);
  flight({ from: [...at(0.02 + out / 2, step[0]), UPPER], to: [...at(0.02 + out / 2, v1), base], width: out - 0.04, count: Math.round((UPPER - base) / 0.185) }, CAST);
  const p = (u, v, y) => [...at(u, v), y];
  ironRail([p(out - 0.05, 0.05, UPPER), p(out - 0.05, step[0], UPPER), p(out - 0.05, v1 - 0.2, base + 0.12)]);
  // Lower landing before the cellar door; its flight comes down along the wing.
  const [head, side] = [-77.95, corner[1] - 0.03], width = 0.92, end2 = -73.75, toe = ground(end2 + 0.5, side - 0.5) + 0.03;
  landing([[head, side], [head, corner[1] - 1.95], at(0.02, 1.95), at(0.02, 0.03)], LOWER, 0.14);
  flight({ from: [head, side - width / 2, LOWER], to: [end2, side - width / 2, toe], width, count: Math.round((LOWER - toe) / 0.19) }, CAST);

  // Long balcony of grey boards: joists, floor, goblets sawn between two boards, scalloped fringe.
  const [a, b, d] = [5.6, 12.1, 1.0];
  for (let k = 0; k < 6; k++) s.put("timber", (a + b) / 2, BALCONY - 0.025, 0.09 + 0.165 * k, b - a, 0.05, 0.158, worn(GREY, k));
  for (const v of [a + 0.15, 7.7, 9.8, b - 0.15]) s.put("timber", v, BALCONY - 0.15, 0.48, 0.16, 0.2, 0.96, worn(GREY, v));
  s.put("timber", (a + b) / 2, BALCONY - 0.13, d - 0.02, b - a, 0.17, 0.06, worn(GREY, 7));
  scalloped((t) => s.point(mix(a, 8.7, t), BALCONY - 0.13, d + 0.03), GREY);
  const n = Math.round((b - a) / 0.165), w = (b - a) / n, y = BALCONY + 0.4;
  for (let k = 0; k < n; k++) {
    const v = a + w * (k + 0.5), cup = [2, 7, 9, 12, 14, 18, 20, 22, 26, 28, 35].includes(k);
    s.put("timber", v, y + 0.01 * noise(k * 2.1), d + 0.02, w - 0.008, 0.86, 0.028, worn(GREY, k * 1.7, 0.2));
    if (cup) for (const [dy, r] of [[0.2, 0.05], [0.08, 0.03], [-0.02, 0.06]]) s.put("paint", v + w / 2, y + dy, d + 0.0355, r, r * 1.5, 0.004, 0x1d1b19);
  }
  for (const v of [a, b]) for (let k = 0; k < 6; k++) { const q = s.point(v, y, 0.09 + 0.16 * k), r = s.point(v, y, 0.2 + 0.16 * k); plank("timber", [q[0], q[1], q[2]], [r[0], r[1], r[2]], 0.028, 0.84, worn(GREY, k + v, 0.2)); }
  for (const h of [0.86, 0.93]) beam("paint", s.point(a, BALCONY + h, d - 0.02), s.point(b, BALCONY + h, d - 0.02), 0.014, IRON, true);
  // Rain pipe at the north end.
  const pipe = [s.point(13.3, eave(13.3) - 0.35, 0.62), s.point(13.35, REAR - 0.15, 0.09), s.point(13.35, foot(...at(0.1, 13.35)) + 0.35, 0.09)];
  for (let k = 1; k < pipe.length; k++) beam("paint", pipe[k - 1], pipe[k], 0.05, 0x9aa2a8, true);
}

/** Hut of honey boards, its porch to the south, under heavy stone slabs. */
function hut() {
  const at = (u, v) => [-67.45 + 0.971 * u - 0.237 * v, -135.3 - 0.237 * u - 0.971 * v], P = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, RIDGE = 87.65, half = 2.35, long = 4.3, slope = (u) => RIDGE - 0.6 * Math.abs(u), [w, e, s, n] = [-1.75, 1.75, 1.35, 3.95];
  const f = planSides(at, { across: [w, e], along: [n, s] }), low = (u, v) => ground(...at(u, v)) - 0.3, under = (u) => slope(u) - 0.16, floor = Math.max(ground(...at(w, s)), ground(...at(e, s)), ground(...at(0, 0.4))) + 0.06;
  const door = opening(-1.2, -0.35, floor + 0.02, floor + 1.95, { ...solid, depth: 0.08 }), pane = opening(0.25, 1.2, floor + 0.95, floor + 1.85, { depth: 0.08 }), light = opening(2.2, 3.1, floor + 0.95, floor + 1.85, { depth: 0.08 });
  for (const [side, a, b, top, holes, line, cuts] of [[f.south(s), w, e, under, [door, pane], (t) => low(t, s), [0]], [f.north(n), w, e, under, [], (t) => low(t, n), [0]], [f.east(e), s, n, () => under(e), [light], (t) => low(e, t), []], [f.west(w), s, n, () => under(w), [], (t) => low(w, t), []]]) {
    side.panel("paint", a, b, line, top, 0x4a3018, holes, cuts);
    lappedBoards(side, a, b, (t) => line(t) + 0.32, (t) => top(t), HONEY, { pitch: 0.16, holes, batch: "timber" });
  }
  plankDoor(f.south(s), door, FRAME, 6);
  sash(f.south(s), pane, 2, { shade: FRAME });
  sash(f.east(e), light, 2, { shade: FRAME });
  castSlab((u, v, y) => P(u, v, y), [[e, s], [e, 0.15], [w, 0.15], [w, s]], () => floor, floor - 0.6, 0xa39e92, 3);
  for (const u of [w + 0.08, e - 0.08]) {
    beam("timber", P(u, 0.32, floor - 0.02), P(u, 0.32, under(u) - 0.1), 0.15, worn(HONEY, u));
    beam("timber", P(u, 0.32, floor + 1.35), P(u * 0.6, 0.32, under(e) - 0.12), 0.09, worn(HONEY, u + 3));
    plank("timber", P(u, 0.05, under(u) - 0.1), P(u, n, under(u) - 0.1), 0.14, 0.18, worn(HONEY, u + 5));
  }
  plank("timber", P(w - 0.2, 0.32, under(e) - 0.03), P(e + 0.2, 0.32, under(e) - 0.03), 0.14, 0.2, worn(HONEY, 9));
  plank("timber", P(0, 0.05, RIDGE - 0.26), P(0, n, RIDGE - 0.26), 0.14, 0.2, worn(HONEY, 11));
  beam("timber", P(0, 0.32, under(e)), P(0, 0.32, RIDGE - 0.3), 0.13, worn(HONEY, 12));
  const { batches } = getBuildingContext();
  for (const k of [-1, 1]) {
    // One slope: boards seen from below, thick stone slabs above, their edges on a sawn verge.
    const corner = (u, v, lift) => P(k * u, v, slope(u) + lift), low4 = [corner(half, 0, -0.02), corner(half, long, -0.02), corner(0, long, -0.02), corner(0, 0, -0.02)], top4 = [corner(half + 0.05, -0.06, 0.015), corner(half + 0.05, long + 0.06, 0.015), corner(0, long + 0.06, 0.015), corner(0, -0.06, 0.015)];
    batches.timber.quad(...(skyward(low4) === low4 ? low4.slice().reverse() : low4), HONEY, [[0, 0], [2, 0], [2, 4], [0, 4]]);
    stoneSlabs(k > 0 ? top4 : [top4[1], top4[0], top4[3], top4[2]], 0x84888a, { gauge: 0.3, thick: 0.04, seed: 60 + k });
    for (const v of [0.02, long - 0.02]) plank("timber", corner(0, v, -0.09), corner(half, v, -0.09), 0.035, 0.14, worn(HONEY, k + v));
    plank("timber", corner(half, 0.04, -0.06), corner(half, long - 0.04, -0.06), 0.03, 0.09, worn(HONEY, k + 20));
    scalloped((t) => P(k * mix(0, half, t), -0.035, slope(mix(0, half, t)) - 0.05), HONEY);
    plank("rock", P(0.13 * k, 0, slope(0.13) + 0.05), P(0.13 * k, long, slope(0.13) + 0.05), 0.3, 0.03, 0x7c8082);
  }
  const [cx, cz] = at(-0.45, 3.2), yaw = -Math.atan2(-0.237, 0.971);
  box("paint", cx, 87.7, cz, 0.42, 0.8, 0.42, yaw, 0x9a968c);
  for (const y of [88.12, 88.26, 88.4]) box("paint", cx, y, cz, 0.6, 0.045, 0.6, yaw, 0x7c786e);
  for (const y of [88.19, 88.33]) for (const [p, q] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) box("paint", cx + p, y, cz + q, 0.09, 0.1, 0.09, yaw, 0x8a867c);
}

/** Long pile of split logs that follows the slope, under old slates weighed down by stones. */
function firewood(a, b, high, seed) {
  const e = segment(a, b, 1), out = e.normal[0] > 0 ? e : segment(a, b, -1), len = e.len, base = (u) => { const [x, , z] = out.at(u, 0, 0); return ground(x, z) + 0.06; }, top = (u) => mix(base(0) + high, base(len) + high + 0.2, u / len), bays = Math.max(1, Math.round(len / 2.1)), post = (k) => mix(0.1, len - 0.1, k / bays);
  for (let k = 0; k < bays; k++) logPile(out, post(k) + 0.05, post(k + 1) - 0.05, base, (u) => top(u) - 0.12, 0, seed + k, 0xb4a795, 1.0, true);
  for (let k = 0; k <= bays; k++) for (const d of [0.02, -1.02]) beam("timber", out.at(post(k), base(post(k)) - 0.3, d), out.at(post(k), top(post(k)) - 0.04, d), 0.09, worn(GREY, k + d));
  for (const d of [0.05, -1.05]) plank("timber", out.at(-0.25, top(-0.25) - 0.03, d), out.at(len + 0.25, top(len + 0.25) - 0.03, d), 0.08, 0.1, worn(GREY, d));
  const c = [out.at(-0.4, top(-0.4) + 0.06, 0.28), out.at(len + 0.4, top(len + 0.4) + 0.06, 0.28), out.at(len + 0.4, top(len + 0.4) + 0.2, -1.25), out.at(-0.4, top(-0.4) + 0.2, -1.25)], low = c.map(([x, y, z]) => [x, y - 0.03, z]), { batches } = getBuildingContext();
  batches.timber.quad(...(skyward(low) === low ? low.reverse() : low), worn(GREY, 3), [[0, 0], [4, 0], [4, 1], [0, 1]]);
  stoneSlabs(c, 0x7a7e80, { gauge: 0.3, thick: 0.035, seed: seed % 97 });
  for (let k = 0; k < 9; k++) { const u = mix(0.1, len - 0.1, k / 8), d = -0.15 - 0.5 * noise(k * 3.3), [x, , z] = out.at(u, 0, d); box("rock", x, top(u) + 0.2 + 0.03 * noise(k), z, 0.26 + 0.2 * noise(k * 1.7), 0.1, 0.24, k * 0.8, color(0x9c9a92).multiplyScalar(0.85 + 0.3 * noise(k * 5))); }
}

/** `plan`: { E, SEAM, WING, FRONT, end, under(x, z) }, walls and roof of landmarks/yellowHouse.js. */
export function meadowSide(plan) {
  const { E, SEAM, WING, FRONT, end, under } = plan, f = planSides((x, z) => [x, z], { across: [SEAM, E], along: [WING, FRONT] });
  wing({ ...f, west0: SEAM }, plan);
  rear({ corner: [SEAM, WING], end, under });
  hut();
  firewood([-64.3, -128.6], [-65.1, -134.9], 1.75, 870);
  firewood([-61.6, -121.7], [-61.9, -124.1], 1.35, 890);
}
