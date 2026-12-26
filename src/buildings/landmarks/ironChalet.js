// House at the end of the lane under the D89B: render below, wide waney boards in the gable, right half of the front set back behind a concrete balcony that
// runs on as a terrace over the garage, loggia behind a second balcony of wood, both with wrought-iron guards. Roof from the IGN LiDAR; walls, openings
// and guards measured on three photographs of December 2026 solved on it (a few centimetres). Back and south walls, hidden, follow the plan.
import { color, mix } from "../../core/utils.js";
import { ironAt, TERRACE, YARD } from "../../world/ironChalet.js";
import { getBuildingContext } from "../context.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { ironGuard } from "../ironwork.js";
import { beam, benchAt, box, chimneyHead, fixtureBox, openGlazing, profile, setDoor, setWindow } from "../primitives.js";
import { skyward, snowStops } from "../roofFittings.js";
import { castSlab } from "../trough.js";
import { boarded, hole, wood } from "./bendFarm.js";

const RENDER = 0xead8b0, CONCRETE = 0xcfc8b8, TILES = 0x5b5b57, VERGE = 0x6c675d, BACKING = 0x3a2a20;
/** Waney boards in the light, the same gone grey on the north, timbers, joinery, deep reveals, garage door. */
const BOARDS = color(0xc69049).multiplyScalar(1.24), OLD = color(0x92704e).multiplyScalar(1.4), TIMBER = color(0xbf8743).multiplyScalar(1.25), JOINERY = color(0xc98646).multiplyScalar(1.3), REVEAL = color(0x7c472c).multiplyScalar(1.25), PALE = color(0xb9a78c);
/** North wall, end of the full-height front, south wall; front, recess, back; floors. */
const N = 1.1, BLOCK = 7.4, S = 11.7, F = 1.4, RECESS = 2.2, B = 11, WAIST = 48.15, LOFT = 48.36;
const GARAGE = 0.6, END = 18, SLAB = 0.4;

const north = (x, z) => 52.93843 + 0.17601 * (x - 180) + 0.47014 * (z - 163), south = (x, z) => 52.93082 - 0.17555 * (x - 180) - 0.46658 * (z - 163);
const roof = (u, v) => { const p = ironAt(u, v); return Math.min(north(...p), south(...p)); }, under = (u, v) => roof(u, v) - 0.12;
const ridge = (v) => { const p = ironAt(0, v); return (south(...p) - north(...p)) / (0.35156 * 0.352 + 0.93672 * 0.936); };
const kit = houseKit(ironAt), point = (u, v, y) => { const [x, z] = ironAt(u, v); return [x, y, z]; };

/** Casement at the back of a deep reveal lined with wood; `door`: down to the floor, without a sill. */
function deepWindow(e, u, y, w, h, door = false, reveal = 0.26) {
  const front = reveal + 0.01, trim = 0.045, inner = w - 2 * trim, m = u;
  setWindow(e, u, y, w, h, 0, front, [() => {
    for (const s of [-1, 1]) fixtureBox(e, "timber", u + s * (w / 2 - trim / 2), y, front / 2 + 0.06, trim, h, front + 0.1, wood(REVEAL, s + 2));
    for (const s of door ? [1] : [-1, 1]) fixtureBox(e, "timber", u, y + s * (h / 2 - trim / 2), front / 2 + 0.06, inner, trim, front + 0.1, wood(REVEAL, s + 4));
    const low = y - h / 2 + (door ? 0.02 : trim), high = y + h / 2 - trim, mid = (low + high) / 2, tall = high - low;
    fixtureBox(e, "glass", m, mid, 0.02, inner, tall, 0.03, door ? 0x5f676b : 0x768c92);
    for (const s of [-1, 1]) {
      fixtureBox(e, "timber", m + s * (inner / 2 - 0.035), mid, 0.045, 0.07, tall, 0.05, JOINERY);
      fixtureBox(e, "timber", m, mid + s * (tall / 2 - 0.04), 0.045, inner - 0.14, 0.08, 0.05, JOINERY);
    }
    fixtureBox(e, "timber", m, mid, 0.05, 0.12, tall - 0.16, 0.055, wood(JOINERY, 3));
  }, door ? null : 0xcfc3aa]);
}

/** Slab with its underside: `ring` in (u, v), against the turn of the clock. */
function balconySlab(ring, top, thick, shade) {
  const { plaster } = getBuildingContext().batches;
  castSlab((u, v, y) => point(u, v, y), ring, () => top, top - thick, shade);
  const corners = skyward(ring.map(([u, v]) => point(u, v, top - thick))).reverse();
  plaster.quad(...corners, color(shade).multiplyScalar(0.92), ring.map(([u, v]) => [u, v]));
}

function front() {
  const u = (x) => x - N, r = (x) => x - BLOCK, low = { foot: YARD - 0.3 }, bands = [[WAIST, "plaster", RENDER], [99, "paint", BACKING]];
  const e = kit.wall([N, F], [BLOCK, F], -1, under, all(...bands), { ...low, ridge: ridge(F) }), door = hole(u(4.02), LOFT + 1.05, 0.86, 2.06);
  boarded(e, 0.01, u(BLOCK) - 0.01, () => WAIST, (s) => under(N + s, F) - 0.02, BOARDS, { width: 0.24, seed: 3, spread: 0.3, tight: true }, [door]);
  openGlazing(e, u(4.02), LOFT + 1.05, 0.86, 2.06, JOINERY, true);
  deepWindow(e, u(3.6), 47.12, 1.16, 1.16);
  deepWindow(e, u(4.35), 44.36, 1.26, 1.12);

  // Set back on three floors: porch, balcony, loggia.
  const side = kit.wall([BLOCK, F], [BLOCK, RECESS], -1, under, all(...bands), low), g = kit.wall([BLOCK, RECESS], [S, RECESS], -1, under, all(...bands), low);
  boarded(side, 0.01, side.len, () => WAIST, (s) => under(BLOCK, F + s) - 0.02, BOARDS, { width: 0.2, seed: 13, spread: 0.3, tight: true });
  const leaf = hole(r(9.28), LOFT + 1.03, 0.84, 2.02), bay = hole(r(10.72), LOFT + 0.98, 0.7, 1.92);
  boarded(g, 0.01, g.len, () => WAIST, (s) => under(BLOCK + s, RECESS) - 0.02, BOARDS, { width: 0.22, seed: 17, spread: 0.3, tight: true }, [leaf, bay]);
  openGlazing(g, r(9.28), LOFT + 1.03, 0.84, 2.02, JOINERY, true);
  openGlazing(g, r(10.72), LOFT + 0.98, 0.7, 1.92, JOINERY, true);
  deepWindow(g, r(9.6), TERRACE + 1.09, 2.26, 2.18, true);
  deepWindow(g, r(10.1), 44.33, 1.46, 1.24);
  // Round lamp under the balcony, bench of the porch.
  profile(...point(9.75, 1.2, TERRACE - 0.29), [[0.02, 0], [0.1, 0.015], [0.125, 0.05], [0.125, 0.09]], 0, "paint", 0xd8d4c6, 14);
  benchAt(...ironAt(10.35, 1.72), Math.atan2(0.936, 0.352), YARD);
}

/** Concrete balcony that runs on as the terrace over the garage. */
function terrace() {
  balconySlab([[2.05, SLAB], [11.45, SLAB], [11.45, F + 0.05], [2.05, F + 0.05]], TERRACE, 0.2, CONCRETE);
  balconySlab([[BLOCK, F + 0.05], [11.45, F + 0.05], [11.45, RECESS + 0.05], [BLOCK, RECESS + 0.05]], TERRACE, 0.2, CONCRETE);
  balconySlab([[11.45, SLAB], [END + 0.3, SLAB], [END + 0.3, RECESS + 0.05], [11.45, RECESS + 0.05]], TERRACE, 0.3, CONCRETE);
  castSlab((u, v, y) => point(u, v, y), [[S, RECESS + 0.05], [END + 0.3, RECESS + 0.05], [END + 0.3, 10.9], [S, 10.9]], () => TERRACE, TERRACE - 0.3, CONCRETE);
  const e = kit.side([0, SLAB], [19, SLAB], -1), end = END + 0.24;
  ironGuard(e, 2.1, end, TERRACE, -0.06, [3.65, 5.56, 7.57, 9.7, 11.89, 14, 16.1]);
  ironGuard(kit.side([2.1, SLAB], [2.1, F], -1), 0.06, F - SLAB, TERRACE, 0, []);
  ironGuard(kit.side([end, SLAB], [end, 10.6], 1), 0.06, 7.4, TERRACE, 0, [2.1, 4.2, 5.8]);

  // Garage under the terrace: thick piers, old door of planks at the back of its opening, small door beside it.
  const low = { foot: YARD - 0.3 }, top = () => TERRACE - 0.25, back = 1.32, w = kit.side([0, back], [19, back], -1), render = (high) => all([high, "plaster", RENDER]);
  kit.wall([11.5, GARAGE], [END, GARAGE], -1, top, [[0.85, [[99, "plaster", RENDER]]], [1.75, [[44.88, null], [99, "plaster", RENDER]]], [2.4, [[99, "plaster", RENDER]]], [5.6, [[44.85, null], [99, "plaster", RENDER]]], [99, [[99, "plaster", RENDER]]]], low);
  for (const [u, orient] of [[12.35, -1], [13.25, 1], [13.9, -1], [17.1, 1]]) kit.wall([u, GARAGE], [u, back + 0.1], orient, () => 44.95, all([99, "timber", REVEAL]), low);
  for (const [a, b, y] of [[12.35, 13.25, 44.88], [13.9, 17.1, 44.85]]) beam("timber", point(a, (GARAGE + back) / 2, y + 0.02), point(b, (GARAGE + back) / 2, y + 0.02), back - GARAGE, REVEAL, false, 0.05);
  kit.wall([11.5, RECESS + 0.02], [11.5, GARAGE], -1, top, render(99), low);
  kit.wall([END, GARAGE], [END, 10.8], -1, top, render(99));
  const n = 21, wide = 3.2 / n, light = [15.05, 44.51, 0.8, 0.46];
  fixtureBox(w, "timber", 15.5, (YARD + 44.85) / 2, -0.04, 3.2, 44.85 - YARD, 0.04, color(PALE).multiplyScalar(0.5));
  for (let k = 0; k < n; k++) {
    const u = 13.9 + wide * (k + 0.5), glazed = Math.abs(u - light[0]) < light[2] / 2, gap = Math.abs(k - 10) < 0.5 ? 0.02 : 0.006, put = (y0, y1) => fixtureBox(w, "timber", u, (y0 + y1) / 2, 0, wide - gap, y1 - y0, 0.03, wood(PALE, k * 3));
    if (glazed) { put(YARD + 0.03, light[1] - light[3] / 2); put(light[1] + light[3] / 2, 44.84); } else put(YARD + 0.03, 44.84);
  }
  fixtureBox(w, "glass", light[0], light[1], -0.005, light[2] + 0.08, light[3] + 0.02, 0.02, 0x8c979a);
  for (const s of [-1, 1]) { fixtureBox(w, "timber", light[0] + s * (light[2] / 2), light[1], 0.02, 0.05, light[3] + 0.08, 0.05, wood(PALE, 2)); fixtureBox(w, "timber", light[0], light[1] + s * (light[3] / 2), 0.02, light[2], 0.05, 0.05, wood(PALE, 4)); }
  for (let k = 0; k < 7; k++) fixtureBox(w, "timber", 12.35 + (0.9 * (k + 0.5)) / 7, (YARD + 44.88) / 2, 0, 0.9 / 7 - 0.006, 44.88 - YARD - 0.04, 0.03, wood(REVEAL, k * 3));
  fixtureBox(w, "paint", 13.08, YARD + 1.02, 0.03, 0.04, 0.14, 0.04, 0x3a3733);
}

/** Balcony of the loft: planks on five joists let into the wall, corner post from the terrace to the roof, boarded corner of the loggia. */
function loftBalcony() {
  const e = kit.side([0, 0.55], [13, 0.55], -1), post = 11.72;
  beam("timber", point(2.86, 0.58, LOFT - 0.13), point(post, 0.58, LOFT - 0.13), 0.12, wood(color(TIMBER).multiplyScalar(1.12), 1), false, 0.22);
  for (const [k, u] of [3.32, 5.17, 7.11, 9.02, 10.99].entries()) beam("timber", point(u, 0.42, LOFT - 0.33), point(u, u > BLOCK ? RECESS + 0.05 : F + 0.05, LOFT - 0.33), 0.17, wood(TIMBER, k * 2), false, 0.18);
  const deck = (a, b, from, to, seed) => { const n = Math.round((to - from) / 0.15), w = (to - from) / n; for (let k = 0; k < n; k++) beam("timber", point(a, from + w * (k + 0.5), LOFT - 0.02), point(b, from + w * (k + 0.5), LOFT - 0.02), w - 0.008, wood(TIMBER, k + seed), false, 0.04); };
  deck(2.86, S - 0.02, 0.64, F - 0.03, 1);
  deck(BLOCK, S - 0.02, F - 0.03, RECESS, 3);
  for (const u of [8.2, 10, S - 0.1]) beam("timber", point(u, 0.64, LOFT - 0.13), point(u, RECESS, LOFT - 0.13), 0.09, wood(TIMBER, 4), false, 0.16);
  ironGuard(e, 2.9, 10.42, LOFT, 0, [4.83, 6.62, 8.6], { high: 0.95 });
  ironGuard(kit.side([2.9, 0.55], [2.9, F], -1), 0.05, F - 0.55, LOFT, 0, [], { high: 0.95 });
  beam("timber", point(post + 0.06, 0.55, TERRACE - 0.02), point(post + 0.06, 0.55, roof(post, 0.55) - 0.42), 0.19, wood(TIMBER, 3), false, 0.19);
  beam("timber", point(10.5, 0.55, LOFT), point(10.5, 0.55, roof(10.5, 0.55) - 0.3), 0.13, wood(TIMBER, 5), false, 0.13);

  // Corner: boards to breast height, an opening under an arch above them.
  const top = 49.6, line = (u) => roof(u, 0.55) - 0.3, arch = [[10.56, 50.05], [10.72, 49.98], [10.95, 49.86], [11.2, 49.78], [11.36, 49.62], [11.46, 49.4]];
  const f = kit.side([10.56, 0.55], [post - 0.03, 0.55], -1), t = (u) => u - 10.56;
  boarded(f, 0.01, f.len, () => LOFT - 0.02, () => top - 0.12, BOARDS, { width: 0.2, seed: 33, spread: 0.28, tight: true });
  fixtureBox(f, "timber", f.len / 2, top - 0.09, 0.05, f.len, 0.06, 0.15, wood(TIMBER, 2));
  const { timber } = getBuildingContext().batches;
  for (let k = 1; k < arch.length; k++) {
    const [a, b] = [arch[k - 1], arch[k]], q = [f.at(t(a[0]), a[1], 0.05), f.at(t(b[0]), b[1], 0.05), f.at(t(b[0]), line(b[0]), 0.05), f.at(t(a[0]), line(a[0]), 0.05)];
    const turned = f.along[1] * f.normal[0] - f.along[0] * f.normal[1] > 0, uv = [a, b, [b[0], line(b[0])], [a[0], line(a[0])]].map(([x, y]) => [y * 0.5, x * 0.5]);
    timber.quad(...(turned ? q.reverse() : q), wood(BOARDS, 2), turned ? uv.reverse() : uv);
  }
  // South end of the loggia, boarded up to the roof behind the opening.
  const s = kit.wall([S, 0.95], [S, RECESS], -1, under, all([LOFT - 0.05, null], [99, "paint", BACKING]), { foot: LOFT - 0.1 });
  boarded(s, 0, s.len, () => LOFT - 0.3, (v) => under(S, 0.95 + v) - 0.02, BOARDS, { width: 0.2, seed: 41, spread: 0.28, tight: true });
  const inner = kit.side([S - 0.03, 0.95], [S - 0.03, RECESS], 1);
  boarded(inner, 0, inner.len, () => LOFT, (v) => under(S, 0.95 + v) - 0.05, BOARDS, { width: 0.2, seed: 47, spread: 0.28, tight: true });
}

/** North wall on the yard: stepped boards, two windows, old door and two lanterns. */
function northWall() {
  const v = (y) => B - y, high = (s) => under(N, B - s) - 0.02, steps = [[B, 10, 48.85], [10, 7.8, 48.05], [7.8, 2.3, 46.55], [2.3, F, 48.1]];
  const e = kit.wall([N, B], [N, F], -1, under, steps.map(([, b, low], k) => [k < 3 ? v(b) : 99, [[low, "plaster", RENDER], [99, "paint", BACKING]]]), { foot: YARD - 0.4 });
  for (const [k, [a, b, low]] of steps.entries()) {
    boarded(e, v(a) + 0.01, v(b) - (k === 3 ? 0.01 : 0), () => low, high, OLD, { width: 0.24, seed: 51 + k * 5, spread: 0.34, tight: true });
    beam("timber", e.at(v(a), low - 0.012, 0.045), e.at(v(b), low - 0.012, 0.045), 0.08, wood(OLD, 1), false, 0.03);
  }
  for (const [y, a, b] of [[10, 48.05, 48.85], [7.8, 46.55, 48.05], [2.3, 46.55, 48.1]]) fixtureBox(e, "timber", v(y), (a + b) / 2, 0.04, 0.05, b - a, 0.08, wood(OLD, 3));
  deepWindow(e, v(8.92), 47, 1.36, 1.24);
  deepWindow(e, v(4.62), 44.38, 1.06, 0.96);
  setDoor(e, v(2.64), YARD + 0.06, 0.96, 2.14, color(0x6e4a34).multiplyScalar(1.2));
  castSlab((a, b, y) => e.at(v(a), y, b), [[2.05, 0], [3.25, 0], [3.25, 0.6], [2.05, 0.6]], () => YARD + 0.05, YARD - 0.2, 0xb8b1a3);
  for (const [y, h] of [[8.2, 45.3], [3.3, 45.5]]) {
    beam("paint", e.at(v(y), h + 0.16, 0.01), e.at(v(y), h + 0.2, 0.2), 0.012, 0x24211e, true);
    fixtureBox(e, "paint", v(y), h + 0.1, 0.012, 0.09, 0.24, 0.02, 0x24211e);
    profile(...e.at(v(y), h - 0.12, 0.2), [[0.035, 0], [0.05, 0.02], [0.065, 0.2]], 0, "glass", 0x8f8a78, 6);
    profile(...e.at(v(y), h + 0.08, 0.2), [[0.085, 0], [0.05, 0.06], [0.012, 0.12]], 0, "paint", 0x24211e, 6);
  }
}

/** Back wall against the slope, south wall on the terrace. */
function hiddenSides() {
  const s = kit.wall([S, RECESS], [S, B], -1, under, all([WAIST, "plaster", RENDER], [99, "paint", BACKING]), { foot: YARD - 0.3 }), h = kit.wall([N, B], [S, B], 1, under, all([WAIST, "plaster", RENDER], [99, "paint", BACKING]), { foot: YARD, ridge: ridge(B) }), v = (y) => y - RECESS;
  boarded(s, 0, s.len, () => WAIST, (y) => under(S, RECESS + y) - 0.02, BOARDS, { width: 0.24, seed: 61, spread: 0.3, tight: true });
  boarded(h, 0, h.len, () => WAIST, (x) => under(N + x, B) - 0.02, OLD, { width: 0.24, seed: 71, spread: 0.3, tight: true }, [hole(5.4, 49.7, 0.9, 1)]);
  openGlazing(h, 5.4, 49.7, 0.9, 1, JOINERY);
  deepWindow(s, v(6.3), TERRACE + 1.06, 1.5, 2.1, true);
  deepWindow(s, v(3.9), TERRACE + 1.35, 1.15, 1.16);
  for (const x of [3, 7.6]) deepWindow(h, x, 47, 1, 1.1);
}

/** Purlins with carved ends and the rafters that show under the verge. */
function carpentry() {
  for (const [k, u] of [1.24, 2.91, 4.75, 6.5, 8.3, 10.11, 11.82].entries()) {
    const y = (v) => roof(u, v) - 0.3, from = u > BLOCK ? RECESS : F;
    beam("timber", point(u, 0.34, y(0.34)), point(u, from + 0.05, y(from)), 0.18, wood(TIMBER, k * 2), false, 0.25);
    // End sawn in a double curve.
    beam("timber", point(u, 0.2, y(0.2) + 0.035), point(u, 0.35, y(0.35) + 0.02), 0.18, wood(TIMBER, k * 2 + 1), false, 0.18);
    beam("timber", point(u, 0.08, y(0.1) + 0.075), point(u, 0.21, y(0.21) + 0.06), 0.18, wood(TIMBER, k * 2 + 1), false, 0.1);
    beam("timber", point(u, B - 0.05, y(B)), point(u, 11.75, y(11.75)), 0.18, wood(TIMBER, k), false, 0.25);
  }
  for (const v of [0.75, 1.45]) for (const [a, b] of [[BLOCK + 0.05, 12.5], [6.6, 0.2]]) if (v < F || a > BLOCK) beam("timber", point(a, v, roof(a, v) - 0.12), point(b, v, roof(b, v) - 0.12), 0.1, wood(TIMBER, 3), false, 0.13);
}

function roofs() {
  const plan = (...points) => points.map((p) => ironAt(...p)), [L, D] = [12.72, 11.98], [r, s] = [ridge(0), ridge(D)];
  roofing([[plan([0, 0], [0, D], [s, D], [r, 0]), north, "tiles", TILES], [plan([r, 0], [s, D], [L, D], [L, 0]), south, "tiles", TILES]],
    ([x, , z]) => [(0.936 * (x - 171.91) - 0.352 * (z - 159.02)) / 1.6, (0.352 * (x - 171.91) + 0.936 * (z - 159.02)) / 1.6], { fascia: 0x9a6c40, timber: 0xa9713e, gutters: 0x34383a });
  snowStops((v, u, y) => point(u, v, y), (u, v) => roof(u, v), 6.5, [0.35, 11.6], [0.7, 1.5, 2.3, 3.1, 9.6, 10.4, 11.2, 12]);
  for (const [v, out] of [[0, -0.035], [D, 0.035]]) for (const [a, b] of [[0, ridge(v)], [L, ridge(v)]]) {
    const n = Math.round(Math.abs(b - a) / 0.34);
    for (let k = 0; k < n; k++) { const p = (t) => { const u = mix(a, b, t / n); return point(u, v + out, roof(u, v) - 0.045 + 0.016 * (k + 1 - t)); }; beam("paint", p(k), p(k + 1), 0.05, wood(VERGE, k), false, 0.19); }
  }
  for (let k = 0; k < 30; k++) { const t = (q) => { const v = (D * q) / 30; return point(ridge(v), v, roof(ridge(v), v) + 0.035 + 0.01 * (q - k)); }; beam("tiles", t(k), t(k + 1), 0.11, wood(0x55544a, k), true); }
  const [cu, cv] = [6.95, 6.8], [cx, cz] = ironAt(cu, cv), foot = roof(cu, cv) - 0.4, top = roof(cu, cv) + 0.45, yaw = Math.atan2(-0.936, 0.352);
  box("plaster", cx, (foot + top) / 2, cz, 0.62, top - foot, 0.62, yaw, 0x8a857c);
  chimneyHead(cx, top + 0.3, cz, 0.62, yaw, 0x55524d);
  // Rain pipes at the back corners, dark like the gutters.
  for (const [u, wall, way] of [[-0.1, N, -1], [L + 0.1, S, 1]]) {
    const high = roof(u < 0 ? 0 : L, 10.7) - 0.16, places = [[u, 10.7, high], [u, 10.75, high - 0.16], [wall + way * 0.07, 10.85, high - 0.75], [wall + way * 0.07, 10.85, 44.2]];
    for (let k = 1; k < places.length; k++) { const [a, b] = [places[k - 1], places[k]]; beam("paint", point(...a), point(...b), 0.046, 0x3f4643, true); }
  }
}

/** Corner of the terrace under a light roof, wall of sleepers that holds the yard. */
function surroundings() {
  const { ground } = getBuildingContext(), cover = (u, v) => 47.95 + 0.09 * (v - 8.8) - 0.12 * (u - 14), ring = [[14, 8.85], [17.4, 8.85], [17.4, 11.6], [14, 11.6]], place = (u, v, lift) => point(u, v, cover(u, v) + lift);
  roofing([[ring.map((p) => ironAt(...p)), (x, z) => { const [a, b] = [x - 171.91, z - 159.02]; return cover(0.352 * a + 0.936 * b, 0.936 * a - 0.352 * b); }, "paint", 0x7f847f]], ([x, , z]) => [x * 0.5, z * 0.5], { fascia: 0x9a6c40, timber: 0xa9713e, overhang: false });
  for (const [u, v] of [[14.1, 9], [17.3, 9], [14.1, 11.45], [17.3, 11.45]]) beam("timber", point(u, v, TERRACE - 0.05), place(u, v, -0.16), 0.11, wood(TIMBER, Math.round(u)), false, 0.11);
  for (const v of [9, 11.45]) beam("timber", place(13.95, v, -0.12), place(17.45, v, -0.12), 0.09, wood(TIMBER, 2), false, 0.13);
  const line = [[172.85, 151.43], [177.17, 152.8], [181.02, 154.16]];
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, [x, z] = [mix(a[0], b[0], t), mix(a[1], b[1], t)], y = ground(x, z); beam("timber", [x, y - 0.4, z], [x, y + 0.42 + 0.03 * ((i * 7) % 3), z], 0.095, wood(0x8a7c68, i), true); }
  }
}

export function addIronChalet() {
  front();
  terrace();
  loftBalcony();
  northWall();
  hiddenSides();
  carpentry();
  roofs();
  surroundings();
}
