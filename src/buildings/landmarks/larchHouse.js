// House 80, « Rue Saint-Maurice » side of the hamlet (BD TOPO 83863), renovated since the panoramas: white render, lying boards of larch above, dark ribbed
// steel roof with its rows of snow stops, two balconies on the valley; entrance on its slab along the west side, reached by a short stair from the forecourt.
// North and west sides from four photographs of December 2026 (ground plan in world/larchHouse.js), east side from the panorama -RAmQUuM, south side from
// the drone photograph DJI_0118 and the panoramas l0BsssgA and cxVDCIrf, good to 0.2 m.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { APRON, forecourt, GARDEN_WALL, LANDING, path, PARKING_WALL, PATH_RAIL, PATH_WALL, shedAt, SLAB, TERRACE, terrace } from "../../world/larchHouse.js";
import { boardGuard, lappedBoards } from "../chaletJoinery.js";
import { flight, roofing } from "../houseKit.js";
import { planSides } from "../planSides.js";
import { ball, beam, box, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { crazyPaving, renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { getBuildingContext } from "../context.js";

const W = -0.85, E = 8.45, N = 48.5, S = 57.1, RIDGE = 3.68, ROOF = { w: -1.88, e: 9.25, n: 47.55, s: 58.15 };
/** Foot of the boards on the long sides and on the gable; trim between lying and upright boards. */
const BOARDED = 48.62, GABLE = 50.3, TRIM = 51.95;
const WHITE = 0xf3efe6, FOOTING = 0xa8a398, BACKING = 0x3a2415, SHEET = 0x4e4f4d, CAP = 0x424446, GUTTER = 0x666d6f, IRON = 0x24272a, SLATE = 0x5b5d5e;
const LARCH = color(0xc4771a).multiplyScalar(1.46), EDGE = color(0xc88026).multiplyScalar(1.5), SASH = color(0xb88430).multiplyScalar(1.4), NEW = color(0xd08c38).multiplyScalar(1.45), AGED = color(0x6a5444).multiplyScalar(1.2);
const plan = (x, z) => [x, z], point = (x, z, y) => [x, y, z], slope = (x) => 54.6 - 0.506 * Math.abs(x - RIDGE), under = (x) => slope(x) - 0.1;
const sides = planSides(plan, { across: [W, E], along: [N, S] }), worn = (shade, k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 3.7 + 1.3));
const opening = (a, b, y0, y1, depth = 0.2, more = {}) => ({ a: Math.min(a, b), b: Math.max(a, b), y0, y1, depth, ...more });

/** Lying boards from `a` to `b`, butted at `joints`, left out in the holes; two boards share the row where a window starts. */
function lying(f, a, b, y0, y1, holes, joints = [], seed = 0) {
  const rows = Math.round((y1 - y0) / 0.148), high = (y1 - y0) / rows, ends = [a, ...joints, b];
  for (let k = 0; k < rows; k++) {
    const [low, top] = [y0 + high * k, y0 + high * (k + 1)], cuts = [low, ...holes.flatMap((h) => [h.y0, h.y1]).filter((y) => y > low + 0.004 && y < top - 0.004).sort((p, q) => p - q), top];
    for (let i = 1; i < cuts.length; i++) for (let j = 1; j < ends.length; j++) {
      const tone = color(LARCH).multiplyScalar(0.82 + 0.34 * noise(k * 5.3 + j * 2.7 + seed)), mid = (cuts[i - 1] + cuts[i]) / 2;
      let from = ends[j - 1];
      for (const h of [...holes.filter((o) => mid > o.y0 && mid < o.y1 && o.b > ends[j - 1] && o.a < ends[j]).sort((p, q) => p.a - q.a), { a: ends[j] }]) {
        if (h.a - from > 0.01) f.put("timber", (from + h.a) / 2, mid + (i === 1 ? 0.002 : 0), 0.024, h.a - from, cuts[i] - cuts[i - 1] - (i === cuts.length - 1 ? 0.006 : 0), 0.026, tone);
        from = h.b;
      }
    }
  }
}

/** Window of oiled wood at the back of its reveal: fixed frame, `leaves` sashes, dark panes. */
function sash(f, h, leaves = 2, { kick = 0, pane = 0x3c454a } = {}) {
  const d = 0.045 - h.depth, put = (t, y, w, tall, o = 0) => f.put("timber", t, y, d + o, w, tall, 0.055, worn(SASH, t * 3 + y)), rim = 0.045, w = (h.b - h.a - 2 * rim) / leaves, bar = 0.062, [low, top] = [h.y0 + rim, h.y1 - rim];
  f.put("glass", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, d - 0.016, h.b - h.a - 0.02, h.y1 - h.y0 - 0.02, 0.012, pane);
  for (const t of [h.a + rim / 2, h.b - rim / 2]) put(t, (h.y0 + h.y1) / 2, rim, h.y1 - h.y0);
  for (const y of [h.y0 + rim / 2, h.y1 - rim / 2]) put((h.a + h.b) / 2, y, h.b - h.a - 2 * rim, rim);
  for (let k = 0; k < leaves; k++) {
    const [p, q] = [h.a + rim + w * k, h.a + rim + w * (k + 1)];
    for (const t of [p + bar / 2 + 0.003, q - bar / 2 - 0.003]) put(t, (low + top) / 2, bar, top - low, 0.014);
    put((p + q) / 2, top - bar / 2, w - 2 * bar, bar, 0.014);
    put((p + q) / 2, low + (bar + kick) / 2, w - 2 * bar, bar + kick, 0.014);
  }
  const m = (h.a + h.b) / 2 + (leaves > 1 ? 0.03 : 0.5 * (h.b - h.a) - 0.08);
  f.put("paint", m, mix(h.y0, h.y1, 0.45), d + 0.06, 0.02, 0.11, 0.03, 0xb4b6b4);
}

/** Boards that frame an opening of the boarded wall, the head longer than the jambs. */
function casing(f, h, foot = true) {
  const m = (h.a + h.b) / 2, w = h.b - h.a, y = (h.y0 + h.y1) / 2;
  for (const t of [h.a - 0.035, h.b + 0.035]) f.put("timber", t, y, 0.046, 0.07, h.y1 - h.y0, 0.03, EDGE);
  f.put("timber", m, h.y1 + 0.037, 0.05, w + 0.25, 0.074, 0.038, EDGE);
  if (foot) f.put("timber", m, h.y0 - 0.032, 0.054, w + 0.2, 0.064, 0.046, EDGE);
}
/** Sill of dark slate. */
const sill = (f, h) => f.put("paint", (h.a + h.b) / 2, h.y0 - 0.018, 0.025 - h.depth / 2, h.b - h.a + 0.04, 0.045, h.depth + 0.11, SLATE);
const board = (h) => ({ ...h, reveal: EDGE });
const trim = (f, t, y0, y1, w = 0.1) => f.put("timber", t, (y0 + y1) / 2, 0.052, w, y1 - y0, 0.034, EDGE);

/** Long side on the west or on the east: render, then boards from the post of the north corner. */
function longSide(f, { foot, footing = null, upper, middle, low, joint }) {
  const top = () => under(f === east ? E : W), post = 48.87, high = upper.map(board);
  if (footing) f.panel("aged", N, S, foot, footing, FOOTING, [], [50, 52.9, 54]);
  f.panel("plaster", N, S, footing ?? foot, BOARDED, WHITE, [...middle, ...low], footing ? [50, 52.9, 54] : []);
  f.panel("plaster", N, 48.8, BOARDED, 50.27, WHITE);
  f.panel("paint", 48.8, S, BOARDED, top, BACKING, high);
  f.panel("paint", N, 48.8, 50.27, top, BACKING);
  const skin = upper.map((h) => ({ a: h.a - 0.07, b: h.b + 0.07, y0: h.y0 - 0.064, y1: h.y1 + 0.074 }));
  lying(f, 48.95, S - 0.04, BOARDED, 50.27, skin, [joint - 0.05, joint + 0.05], 3);
  lying(f, N + 0.02, S - 0.04, 50.27, top() - 0.01, skin.map((h) => ({ ...h, y0: Math.max(h.y0, 50.2) })), [joint - 0.05, joint + 0.05], 9);
  trim(f, post, BOARDED - 0.02, 50.29, 0.13);
  f.put("timber", 48.66, 50.285, 0.03, 0.34, 0.03, 0.06, EDGE);
  trim(f, S - 0.045, BOARDED - 0.02, top(), 0.09);
  // Cover strip of the joints, cut where it meets the casing of a window.
  const across = skin.find((h) => h.a < joint + 0.05 && h.b > joint - 0.05);
  for (const [p, q] of across ? [[BOARDED, across.y0], [across.y1, top()]] : [[BOARDED, top()]]) trim(f, joint, p, q);
  for (const h of upper) { sash(f, h); casing(f, h); }
  for (const h of [...middle, ...low]) if (!h.solid) { sash(f, h); sill(f, h); }
}
const west = sides.west(W), east = sides.east(E);

/** Lamp of milky glass, a flat disc on the wall. */
const lamp = (x, y, z) => { ball("paint", x, y, z, 0.05, 0.14, 0.14, 0, 0xe6e6df); };

function longSides() {
  const entry = opening(52.07, 52.92, LANDING + 0.05, 48.07, 0.22, { solid: true });
  longSide(west, {
    foot: () => 43, footing: (z) => (z < 52.9 ? 44.22 : Math.max(43.48, 44.22 - 0.66 * (z - 52.9))), joint: 52.8,
    upper: [opening(52.05, 52.93, 49.65, 50.9), opening(54.45, 55.35, 49.65, 50.9)], middle: [entry, opening(54.47, 55.33, 46.85, 48.17, 0.24)], low: [opening(54.57, 55.28, 44.5, 45.45, 0.24)],
  });
  longSide(east, {
    foot: (z) => ground(E + 0.15, z) - 0.3, joint: 52.65,
    upper: [opening(54.24, 55.22, 49.6, 50.96), opening(50.1, 51.0, 49.6, 50.96)], middle: [opening(54.24, 55.22, 46.75, 48.12, 0.24), opening(50.1, 51.0, 46.75, 48.12, 0.24)], low: [opening(54.48, 55.22, 44.5, 45.42, 0.24)],
  });
  // Front door: frosted pane over two panels, on its step.
  const d = 0.05 - entry.depth, m = (entry.a + entry.b) / 2, w = entry.b - entry.a, put = (t, y, p, q, o = 0, shade = SASH) => west.put("timber", t, y, d + o, p, q, 0.06, shade), waist = entry.y0 + 0.86;
  for (const t of [entry.a + 0.025, entry.b - 0.025]) put(t, (entry.y0 + entry.y1) / 2, 0.05, entry.y1 - entry.y0);
  put(m, entry.y1 - 0.025, w - 0.1, 0.05);
  for (const t of [entry.a + 0.105, entry.b - 0.105]) put(t, (entry.y0 + entry.y1 - 0.05) / 2, 0.11, entry.y1 - entry.y0 - 0.05, 0.012);
  for (const [y, h] of [[entry.y1 - 0.105, 0.11], [waist, 0.12], [entry.y0 + 0.48, 0.09], [entry.y0 + 0.08, 0.16]]) put(m, y, w - 0.32, h, 0.012);
  west.put("paint", m, (waist + entry.y1) / 2 - 0.02, d, w - 0.3, entry.y1 - waist - 0.18, 0.02, 0x8f9d98);
  for (const [y0, y1] of [[entry.y0 + 0.16, entry.y0 + 0.435], [entry.y0 + 0.525, waist - 0.06]]) put(m, (y0 + y1) / 2, w - 0.31, y1 - y0, -0.008, worn(SASH, y0));
  west.put("paint", entry.b - 0.1, waist + 0.14, d + 0.055, 0.03, 0.2, 0.012, 0xb9bab6);
  west.put("paint", entry.b - 0.15, waist + 0.19, d + 0.085, 0.12, 0.022, 0.022, 0xb9bab6);
  west.put("aged", m, LANDING + 0.025, 0.02 - entry.depth / 2, w + 0.06, 0.05, entry.depth + 0.16, 0xaaa69b);
  lamp(W - 0.03, 48.32, 52.5);
  lamp(E + 0.03, 48.32, 52.1);
}

/** Gable on the lane: upright boards in its point, a deep loft window, narrow openings; number and letter box. */
function northGable() {
  const f = sides.north(N), foot = (x) => forecourt(x, N) - 0.35, window = opening(0.36, 1.2, 48.55, 49.45, 0.3), low = [opening(3.18, 3.53, 47.52, 48.13, 0.3), opening(2.28, 2.63, 47.52, 48.13, 0.3)];
  const slots = [opening(3.17, 3.55, 50.32, 50.96), opening(2.3, 2.7, 50.32, 50.96)], loft = opening(2.32, 3.58, 52.15, 52.78, 0.34);
  f.panel("plaster", W, E, foot, GABLE, WHITE, [window, ...low]);
  f.panel("paint", W, E, GABLE, under, BACKING, [...slots, loft].map(board), [RIDGE]);
  lying(f, W + 0.09, E - 0.09, GABLE, TRIM - 0.05, [{ a: 2.23, b: 3.62, y0: GABLE - 0.05, y1: 51.03 }], [3.88, 3.98], 21);
  // Between the two slots, one post.
  f.put("timber", 2.935, 50.67, 0.024, 0.33, 0.72, 0.026, worn(LARCH, 4));
  const above = (x) => under(x) - 0.03, frame = { a: loft.a - 0.07, b: loft.b + 0.07, y0: loft.y0 - 0.064, y1: loft.y1 + 0.074 };
  for (const [a, b] of [[W + 0.1, RIDGE], [RIDGE, E - 0.1]]) lappedBoards(f, a, b, TRIM + 0.05, above, LARCH, { pitch: 0.135, lap: false, holes: [frame], batch: "timber" });
  f.put("timber", (W + E) / 2, TRIM, 0.05, E - W, 0.1, 0.036, EDGE);
  f.put("timber", (W + E) / 2, GABLE - 0.01, 0.036, E - W, 0.03, 0.07, EDGE);
  trim(f, 3.93, GABLE, TRIM - 0.05);
  for (const x of [W + 0.045, E - 0.045]) trim(f, x, GABLE, under(x) - 0.02, 0.09);
  for (const h of slots) { sash(f, h, 1); casing(f, h, false); }
  // The loft window: its pane on the west half, boards on the other.
  const half = { ...loft, b: 2.95 };
  sash(f, half, 1);
  f.put("timber", (half.b + loft.b) / 2, (loft.y0 + loft.y1) / 2, 0.05 - loft.depth, loft.b - half.b, loft.y1 - loft.y0, 0.04, worn(LARCH, 6));
  casing(f, loft);
  for (const h of [window, ...low]) { sash(f, h, h === window ? 2 : 1); sill(f, h); }
  // Plate of the number.
  f.put("paint", -0.46, 48.57, 0.012, 0.17, 0.11, 0.012, 0x3c2f28);
  for (const t of [-0.425, -0.49]) f.put("paint", t, 48.57, 0.02, 0.04, 0.062, 0.004, 0xd9d2c0);
  f.put("paint", -0.425, 48.57, 0.0225, 0.018, 0.008, 0.002, 0x3c2f28);
  for (const y of [48.555, 48.586]) f.put("paint", -0.425, y, 0.0225, 0.016, 0.016, 0.002, 0x3c2f28);
  f.put("paint", -0.49, 48.57, 0.0225, 0.017, 0.038, 0.002, 0x3c2f28);

  // Letter box under its two slates, on a post behind the kerb.
  const [x, z] = [-0.2, 48.0], y = forecourt(x, z);
  box("timber", x, y + 0.42, z, 0.075, 0.95, 0.075, 0, worn(NEW, 2));
  box("timber", x, y + 1.0, z, 0.36, 0.26, 0.28, 0, NEW);
  box("paint", x - 0.05, y + 1.06, z - 0.142, 0.2, 0.025, 0.006, 0, 0x2a2420);
  for (const s of [-1, 1]) plank("paint", [x + 0.005 * s, y + 1.25, z], [x + 0.24 * s, y + 1.12, z], 0.4, 0.018, SLATE);
  for (const t of [-0.1, 0.1]) box("timber", x, y + 1.16, z + t, 0.18, 0.09, 0.02, 0, NEW);
}

/** Gable on the valley: a French window at each floor on both sides of the ridge, a loft opening. */
function southGable() {
  const f = sides.south(S), glass = [opening(0.85, 2.25, 48.56, 50.72, 0.2, { solid: true }), opening(5.35, 6.85, 48.56, 50.72, 0.2, { solid: true })], loft = opening(4.3, 5.55, 52.1, 52.95);
  const rooms = [opening(1.1, 2.4, 45.93, 48.05, 0.24, { solid: true }), opening(5.5, 6.8, 45.93, 48.05, 0.24, { solid: true })], cellar = [opening(1.2, 2.15, terrace(0, S) + 0.03, 45.35, 0.24, { solid: true }), opening(5.6, 6.6, 44.35, 45.2, 0.24)];
  f.panel("plaster", W, E, (x) => ground(x, S + 0.15) - 0.35, BOARDED, WHITE, [...rooms, ...cellar]);
  f.panel("paint", W, E, BOARDED, under, BACKING, [...glass, loft].map((h) => board({ ...h, y0: Math.max(h.y0, BOARDED) })), [RIDGE]);
  const skin = (h) => ({ a: h.a - 0.07, b: h.b + 0.07, y0: h.y0 - 0.064, y1: h.y1 + 0.074 });
  lying(f, W + 0.09, E - 0.09, BOARDED, TRIM - 0.05, glass.map(skin), [3.63, 3.73], 33);
  for (const [a, b] of [[W + 0.1, RIDGE], [RIDGE, E - 0.1]]) lappedBoards(f, a, b, TRIM + 0.05, (x) => under(x) - 0.03, LARCH, { pitch: 0.135, lap: false, holes: [skin(loft)], batch: "timber" });
  f.put("timber", (W + E) / 2, TRIM, 0.05, E - W, 0.1, 0.036, EDGE);
  trim(f, RIDGE, BOARDED, TRIM - 0.05);
  for (const x of [W + 0.045, E - 0.045]) trim(f, x, BOARDED, under(x) - 0.02, 0.09);
  for (const h of glass) { sash(f, { ...h, y0: BOARDED }, 2, { kick: 0.16 }); casing(f, h, false); }
  sash(f, loft);
  casing(f, loft);
  for (const h of rooms) sash(f, h, 2, { kick: 0.16 });
  sash(f, cellar[0], 1, { kick: 0.7 });
  sash(f, cellar[1]);
  sill(f, cellar[1]);
}

/** Balcony upstairs and deck below it, new larch: planks on joists, square balusters between two rails. */
function balconies() {
  const guard = (a, b, orient, floor, high, posts) => { const e = sides.side(a, b, orient); boardGuard(e, { top: floor + high, foot: floor + 0.1, rails: [floor + 0.16, floor + high - 0.05], posts: posts ?? [0.05, ...Array.from({ length: Math.round(e.len / 1.6) }, (_, k) => mix(0.05, e.len - 0.05, (k + 1) / Math.round(e.len / 1.6)))], wide: 0.055, pitch: 0.125, shade: NEW, under: floor - 0.22, size: 0.09 }); };
  const floorOf = (y, z0, z1, from, to, seed) => { const n = Math.round((z1 - z0) / 0.145); for (let k = 0; k < n; k++) { const z = mix(z0, z1, (k + 0.5) / n); plank("timber", point(from(z), z, y - 0.02), point(to, z, y - 0.02), (z1 - z0) / n - 0.007, 0.04, worn(NEW, k + seed)); } };
  const bracket = (x, y, out, seed) => {
    beam("timber", point(x, S - 0.05, y - 0.13), point(x, S + out, y - 0.13), 0.12, worn(NEW, seed), false, 0.18);
    beam("timber", point(x, S + 0.02, y - 0.88), point(x, S + out - 0.12, y - 0.22), 0.11, worn(NEW, seed + 1), false, 0.12);
    box("timber", x, y - 0.62, S + 0.055, 0.12, 0.8, 0.11, 0, worn(NEW, seed + 2));
  };
  const [high, low] = [48.55, 45.88], [H0, H1] = [-0.25, 8.3];
  floorOf(high, S + 0.03, 58.08, () => H0, H1, 0);
  for (const [k, x] of [H0 + 0.12, 1.9, 4.05, 6.2, H1 - 0.12].entries()) bracket(x, high, 0.94, k * 3);
  guard([H0, 58.02], [H1, 58.02], -1, high, 1.02);
  guard([H0, S + 0.06], [H0, 57.95], -1, high, 1.02, []);
  guard([H1, S + 0.06], [H1, 57.95], 1, high, 1.02, []);

  // Deck: narrow on the west, then broad on two posts.
  const west = -0.5, turn = 3.1, broad = 3.7, end = 8, near = 58.1, far = 59.7, edge = (z) => (z < near ? west : mix(turn, broad, (z - near) / (far - near)));
  floorOf(low, S + 0.03, near, edge, end, 11);
  floorOf(low, near, far, edge, end, 23);
  for (const [k, x] of [west + 0.12, 1.3, 2.95].entries()) bracket(x, low, 0.96, 40 + k * 3);
  for (let k = 0; k < 7; k++) { const x = mix(broad + 0.12, end - 0.08, k / 6); beam("timber", point(x, S, low - 0.12), point(x, far - 0.03, low - 0.12), 0.075, worn(NEW, 60 + k), false, 0.16); }
  beam("timber", point(broad - 0.25, 58.4, low - 0.29), point(end, 58.4, low - 0.29), 0.14, worn(NEW, 71), false, 0.18);
  beam("paint", point(3.85, 59.5, ground(3.85, 59.5) - 0.1), point(3.85, 59.5, low - 0.38), 0.055, 0x4a4f52, true);
  box("paint", 3.85, low - 0.385, 59.5, 0.2, 0.015, 0.2, 0, 0x4a4f52);
  // Two posts with their long braces under the outer edge.
  beam("timber", point(broad, 59.5, low - 0.29), point(end, 59.5, low - 0.29), 0.12, worn(NEW, 72), false, 0.18);
  for (const [k, x] of [5.4, 7.88].entries()) {
    const foot = ground(x, 58.4);
    box("timber", x, (foot + low - 0.38) / 2, 58.4, 0.15, low - 0.38 - foot, 0.15, 0, worn(NEW, 74 + k));
    beam("timber", point(x, 58.44, low - 1.3), point(x, 59.46, low - 0.36), 0.12, worn(NEW, 76 + k), false, 0.12);
  }
  guard([west, S + 0.06], [west, near - 0.12], -1, low, 1.02, []);
  guard([west, near - 0.05], [turn, near - 0.05], -1, low, 1.02);
  guard([turn, near - 0.05], [broad, far - 0.05], -1, low, 1.02, []);
  guard([broad, far - 0.05], [end, far - 0.05], -1, low, 1.02);
  guard([end, S + 0.06], [end, far - 0.12], 1, low, 1.02, [1.2]);
}

/** Ribs of the steel sheets, on the seams of their texture, and in each pan the bars that hold the snow, one pan in two half a row lower. */
function sheets() {
  const { batches } = getBuildingContext(), pan = 0.48, dark = color(0x1f2224), lid = color(CAP), first = Math.ceil(ROOF.n / pan), last = Math.floor(ROOF.s / pan);
  for (const [eave, s] of [[ROOF.w, -1], [ROOF.e, 1]]) {
    const run = Math.abs(eave - RIDGE), at = (d, z, h) => point(RIDGE + s * d, z, slope(RIDGE + s * d) + h);
    for (let k = first; k <= last; k++) plank("paint", at(0.12, k * pan, 0.012), at(run - 0.01, k * pan, 0.012), 0.032, 0.034, CAP);
    for (let k = first; k < last; k++) for (let d = run - 0.16 - (k % 2) * 0.42; d > 0.4; d -= 0.84) {
      const [a, b] = [k * pan + 0.035, (k + 1) * pan - 0.035], up = [at(d, a, 0.062), at(d, b, 0.062)];
      const front = [at(d + 0.012, a, 0.004), at(d + 0.012, b, 0.004), up[1], up[0]];
      batches.paint.quad(...(s > 0 ? front.reverse() : front), dark);
      batches.paint.quad(...skyward([at(d - 0.13, a, 0.004), at(d - 0.13, b, 0.004), up[1], up[0]]), lid);
    }
  }
}

/** Chimney of pale bricks: corbel, slab on four legs, its blunt cap. */
function stack(x, z) {
  const foot = slope(x) - 0.25, neck = 55.18, brick = 0xb9ae98, cap = 0x6e6c66, rows = Math.round((neck - foot) / 0.105);
  box("paint", x, (foot + neck) / 2, z, 0.41, neck - foot, 0.41, 0, 0x8e897c);
  for (let k = 0; k < rows; k++) for (const [dx, dz, w, d, n] of [[0, -0.205, 0.42, 0.024, 2], [0, 0.205, 0.42, 0.024, 2], [-0.205, 0, 0.024, 0.39, 2], [0.205, 0, 0.024, 0.39, 2]]) for (let i = 0; i < n; i++) {
    const long = dx === 0, room = (long ? w : d) / n, o = (i + 0.5) * room - (long ? w : d) / 2;
    box("aged", x + (long ? o : dx), foot + (k + 0.5) * 0.105, z + (long ? dz : o), long ? room - 0.012 : w, 0.093, long ? d : room - 0.012, 0, color(brick).multiplyScalar(0.86 + 0.26 * noise(k * 3.1 + i * 7 + dx * 40 + dz * 60)));
  }
  box("aged", x, neck + 0.04, z, 0.56, 0.08, 0.56, 0, cap);
  for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) box("aged", x + a, neck + 0.18, z + b, 0.1, 0.2, 0.1, 0, cap);
  box("paint", x, neck + 0.15, z, 0.26, 0.14, 0.26, 0, 0x1c1b19);
  box("aged", x, neck + 0.32, z, 0.66, 0.08, 0.66, 0, cap);
  box("aged", x, neck + 0.4, z, 0.42, 0.08, 0.42, 0, cap);
  box("aged", x, neck + 0.47, z, 0.2, 0.06, 0.2, 0, cap);
}

function roof() {
  const ring = (a, b) => [[a, ROOF.n], [b, ROOF.n], [b, ROOF.s], [a, ROOF.s]];
  roofing([[ring(ROOF.w, RIDGE), slope, "zinc", SHEET], [ring(RIDGE, ROOF.e), slope, "zinc", SHEET]], ([x, , z]) => [z / 1.6, x / 1.6], { fascia: 0x4a4038, timber: color(0x8a5a36).multiplyScalar(1.2), gutters: GUTTER });
  for (const s of [-1, 1]) plank("tiles", point(RIDGE + 0.09 * s, ROOF.n, slope(RIDGE) - 0.014), point(RIDGE + 0.09 * s, ROOF.s, slope(RIDGE) - 0.014), 0.2, 0.012, CAP);
  for (const [z, out] of [[ROOF.n, -1], [ROOF.s, 1]]) for (const x of [ROOF.w, ROOF.e]) {
    plank("paint", point(x, z + 0.025 * out, slope(x) + 0.005), point(RIDGE, z + 0.025 * out, slope(RIDGE) + 0.005), 0.07, 0.13, CAP);
    plank("timber", point(x, z + 0.012 * out, slope(x) - 0.12), point(RIDGE, z + 0.012 * out, slope(RIDGE) - 0.12), 0.03, 0.14, worn(AGED, x));
  }
  // Old purlins under both gables.
  for (const [k, x] of [-0.72, 0.84, 2.35, RIDGE, 5.25, 6.63, 8.02].entries()) for (const [a, b] of [[N + 0.1, ROOF.n + 0.2], [S - 0.1, ROOF.s - 0.2]]) plank("timber", point(x, a, slope(x) - 0.26), point(x, b, slope(x) - 0.26), 0.2, 0.24, worn(AGED, k * 2 + a));
  sheets();
  stack(4.08, 48.8);
  const top = 55.34, [x, z] = [4.18, 54.74], pipe = (r, a, b, shade) => beam("zinc", point(x, z, a), point(x, z, b), r, shade, true);
  pipe(0.095, slope(x) - 0.1, top - 0.12, 0xc4c8c8);
  pipe(0.13, slope(x) - 0.05, slope(x) + 0.12, 0x6d7476);
  pipe(0.12, top - 0.1, top, 0xc4c8c8);
  // Rain pipes, from the gutter back to the wall under the eaves, then down.
  for (const [eave, wall, z, out] of [[ROOF.w, W, 56.3, -1], [ROOF.e, E, 56.1, 1]]) {
    const y = slope(eave) - 0.12, near = wall + 0.075 * out, foot = ground(wall + 0.12 * out, z) + 0.03, points = [point(eave + 0.03 * out, z, y), point(eave + 0.03 * out, z, y - 0.16), point(near, z, y - 0.42), point(near, z, foot + 0.1), point(near + 0.09 * out, z, foot)];
    for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.043, 0x8c9394, true);
    for (const h of [50.2, 47.6, 45.2]) beam("paint", point(near, z, h), point(near, z, h + 0.035), 0.052, 0x737a7b, true);
  }
}

/** Guard of plain iron along a line of feet [x, y, z]: flat rail, round bars, square posts. */
function ironwork(line, { height = 0.87, seat = 0.09, bay = 1.35, pitch = 0.118, plain = false } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], len = Math.hypot(q[0] - p[0], q[2] - p[2]), at = (t, h) => [mix(p[0], q[0], t), mix(p[1], q[1], t) + h, mix(p[2], q[2], t)], posts = Math.max(1, Math.round(len / bay)), n = Math.max(1, Math.round(len / pitch));
    plank("paint", at(0, height), at(1, height), 0.045, 0.018, IRON);
    if (plain) { for (let k = i > 1 ? 1 : 0; k <= posts; k++) beam("paint", at(k / posts, -0.3), at(k / posts, height), 0.04, IRON); continue; }
    plank("paint", at(0, height - 0.11), at(1, height - 0.11), 0.028, 0.014, IRON);
    plank("paint", at(0, seat), at(1, seat), 0.028, 0.014, IRON);
    for (let k = 1; k < n; k++) beam("paint", at(k / n, seat), at(k / n, height - 0.11), 0.007, IRON, true);
    for (let k = i > 1 ? 1 : 0; k <= posts; k++) beam("paint", at(k / posts, -0.05), at(k / posts, height), 0.036, IRON);
  }
}

/** Way in: stair from the forecourt, slab along the wall, path of slates between its walls, terrace round the corner. */
function approach() {
  const { edge, from, wall, to } = SLAB, concrete = 0xb3afa4, top = forecourt(-1.4, 47.8), slab = (a, b, low, open) => castSlab((x, z, y) => [x, y, z], open === 3 ? [[W, a], [edge, a], [edge, b], [W, b]] : [[edge, a], [edge, b], [W, b], [W, a]], () => LANDING, low, concrete, open);
  flight({ from: [-1.4, 47.8, top], to: [-1.4, from, LANDING], width: 1.0, count: 5, base: LANDING - 0.6 }, concrete);
  slab(from, wall, LANDING - 0.5, 1);
  slab(wall, to, LANDING - 0.11, 2);
  const { batches } = getBuildingContext(), y = LANDING - 0.11;
  batches.plaster.quad(...skyward([[W, y, wall], [edge, y, wall], [edge, y, to], [W, y, to]]).slice().reverse(), color(concrete), [[0, 0], [1, 0], [1, 3.7], [0, 3.7]]);
  ironwork([[edge + 0.03, LANDING, wall - 0.05], [edge + 0.03, LANDING, to - 0.03], [W - 0.03, LANDING, to - 0.03]]);
  for (const x of [edge + 0.02, W - 0.05]) ironwork([[x, top, 47.78], [x, LANDING, from + 0.05]], { height: 0.92 });
  // Forecourt held by old rubble under a cap of concrete; kerb before the letter box.
  const lip = (x, z) => forecourt(x, z) + 0.06;
  rubbleWall(PARKING_WALL, { height: 1.2, width: 0.42, material: "masonry", shade: 0x9a968a, topAt: lip, flat: 0x9d998d, seed: 80 });
  renderedWall([[0.1, 47.72], [-0.98, 48.08]], { width: 0.12, topAt: () => 46.74, shade: concrete });
  // Path below it, planted behind a wall of cast concrete.
  renderedWall(PATH_WALL, { width: 0.4, topAt: (x) => path(x) + 0.06, shade: 0x9e9a8d });
  ironwork(PATH_RAIL.map(([x, z]) => [x, path(x), z]), { height: 0.88, bay: 2, plain: true });
  const slates = { size: 0.42, joint: 0.03, tones: [0x94989c, 0xa3a6a8, 0x868b90, 0xa8a59e, 0x989c96], mortar: 0x7a7d62, material: "rock" };
  for (const [k, ring] of [[[-1.92, 48.45], [-1.92, 49.8], [-3.5, 48.55], [-3.85, 47.45]], [[-3.85, 47.45], [-3.5, 48.55], [-5.2, 47.25], [-6.1, 45.0]]].entries()) crazyPaving(ring, (x) => path(x) + 0.012, { ...slates, seed: 80 + k });
  const level = (x, z) => terrace(x, z) + 0.012, [a, b, c, d, e, g] = TERRACE;
  const paved = [[a, b, [W, b[1]], [W, a[1]]], [b, c, [W, c[1]], [W, b[1]]], [c, [d[0], S], [W, S], [W, c[1]]], [[d[0], S], d, e, g, [g[0], S]]];
  for (const [k, ring] of paved.entries()) crazyPaving(ring, level, { ...slates, size: 0.4, seed: 84 + k });
  // Dry stones under its edge, above the meadow.
  castSlab((x, z, h) => [x, h, z], [APRON[0], APRON[1], APRON[2], APRON[3], [8.9, 57.05], [4.2, 57.05]], level, 43, 0xb4b0a6, 0);
  rubbleWall([[d[0], 57.4], d, e, g, [9.85, 59.05], [9.9, 57.35]], { height: 0.6, width: 0.34, material: "masonry", shade: 0x9a988e, cap: 0x8e9194, topAt: (x, z) => terrace(x, z) - 0.03, seed: 86 });
  rubbleWall(GARDEN_WALL, { height: 0.75, width: 0.45, material: "masonry", shade: 0xa6a296, cap: 0x9d9a8f, seed: 87 });
}

/** Shed on its footing of pale blocks: old boards, roof of odd sheets, some gone to rust; door on the lane side. */
function shed() {
  const [L, D, over, crown] = [3.7, 3.05, 0.17, 1.86], roofAt = (u) => 44.46 - 0.26 * Math.abs(u - crown), f = planSides(shedAt, { across: [0, L], along: [0, D] }), at = (u, v, y) => { const [x, z] = shedAt(u, v); return [x, y, z]; };
  const [north, south, west, east] = [f.north(0), f.south(D), f.west(0), f.east(L)], base = 42.78, block = 42.5, door = { a: 0.9, b: 1.85, y0: 42.3, y1: 43.72 };
  for (const [s, span, high, place, cuts] of [[north, L, roofAt, (u) => shedAt(u, -0.12), [crown]], [south, L, roofAt, (u) => shedAt(u, D + 0.12), [crown]], [west, D, () => roofAt(0), (v) => shedAt(-0.12, v), []], [east, D, () => roofAt(L), (v) => shedAt(L + 0.12, v), []]]) {
    const holes = s === east ? [door] : [], open = holes.map((h) => ({ ...h, depth: 0.03, solid: true, reveal: 0x4a3a30 }));
    s.panel("plaster", 0, span, (t) => ground(...place(t)) - 0.3, block, 0x6f5a4c, open.map((h) => ({ ...h, y1: block })));
    s.panel("block", 0, span, block, base, 0xcfc4a6, open.map((h) => ({ ...h, y0: block, y1: base })));
    s.panel("paint", 0, span, base, (t) => high(t) - 0.04, 0x1f1a16, open.map((h) => ({ ...h, y0: base })), cuts);
    lappedBoards(s, 0, span, base - 0.03, (t) => high(t) - 0.06, s === east ? 0x7a4a38 : 0x6f6250, { pitch: 0.2, wear: true, batch: "timber", holes: holes.map((h) => ({ ...h, y0: base - 0.04 })) });
  }
  lappedBoards(east, door.a + 0.01, door.b - 0.01, door.y0, () => door.y1 - 0.05, 0x7c4c3a, { pitch: 0.19, lap: false, wear: true, batch: "timber" });
  for (const y of [42.6, 43.4]) east.put("timber", (door.a + door.b) / 2, y, 0.05, 0.86, 0.1, 0.026, 0x6a4334);
  east.put("iron", door.b - 0.09, 43.0, 0.055, 0.03, 0.14, 0.03, 0x2e2a27);
  // Sheets side by side along the ridge, each with its own age.
  const { batches } = getBuildingContext(), tones = [["zinc", 0xb4bcc0], ["rustedZinc", 0x9a7468], ["zinc", 0x9fb0b4], ["rustedZinc", 0x8a5a4c], ["zinc", 0xc0c6c8]], count = 5, [v0, v1] = [-over, D + over];
  for (const s of [-1, 1]) for (let k = 0; k < count; k++) {
    const [p, q] = [mix(v0, v1, k / count), mix(v0, v1, (k + 1) / count)], out = s < 0 ? -over : L + over, lift = 0.012 * (k % 2), [name, tone] = tones[(k * (s < 0 ? 2 : 3) + (s < 0 ? 1 : 0)) % 5], slope4 = [at(crown, p, roofAt(crown) + lift), at(crown, q, roofAt(crown) + lift), at(out, q, roofAt(out) + lift), at(out, p, roofAt(out) + lift)], turned = skyward(slope4), uv = [[p, 0], [q, 0], [q, 1.3], [p, 1.3]].map(([a, b]) => [a / 1.6, b / 1.6]);
    batches[name].quad(...turned, color(tone).multiplyScalar(0.92 + 0.16 * noise(k * 4.1 + s)), turned === slope4 ? uv : uv.slice().reverse());
  }
  for (const v of [v0 + 0.02, v1 - 0.02]) for (const [a, b] of [[-over, crown], [L + over, crown]]) plank("timber", at(a, v, roofAt(a) - 0.05), at(b, v, roofAt(b) - 0.05), 0.03, 0.085, worn(AGED, a + v));
  for (const u of [-over + 0.02, L + over - 0.02]) plank("timber", at(u, v0, roofAt(u) - 0.045), at(u, v1, roofAt(u) - 0.045), 0.03, 0.075, worn(AGED, u));
  plank("paint", at(crown, v0, roofAt(crown) + 0.018), at(crown, v1, roofAt(crown) + 0.018), 0.26, 0.014, 0x5f6668);
}

export function addLarchHouse() {
  longSides();
  northGable();
  southGable();
  balconies();
  roof();
  approach();
  shed();
}
