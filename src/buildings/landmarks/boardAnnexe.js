// Annexe of barn 29, newly clad in larch over a white base (plan and sources in world/barnRow.js): one slope falling to the
// east, a deck round its south corner, an arched cellar and a stone block carrying a terrace on the street side.
import { color, mix, noise } from "../../core/utils.js";
import { annexeAt as plan, BLOCK, DECK } from "../../world/barnRow.js";
import { ground } from "../../world/grids.js";
import { meterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { carvedGuard, planSides, sawn, stoneArch, throat } from "../planSides.js";
import { beam, polygonSurface } from "../primitives.js";
import { glazing } from "./rowHouse.js";

const { south, north, east, west } = planSides(plan, { across: [-3, 9], along: [-9, 3] });
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
export const annexeLocal = (x, z) => [0.89 * (x + 56.67) - 0.456 * (z - 4.945), 0.456 * (x + 56.67) + 0.89 * (z - 4.945)];
const ring = (...points) => points.map((p) => plan(...p));

/** New larch: cladding and cover strips in the sun, both in the shade of the street side. */
const LARCH = 0xea9c5c, SUNNY = 0xa8622c, STRIP = 0xc27a38;
export const WHITE = 0xcfcdc5, SHEET = 0x75797c;
const FRAME = 0xd09058, DARK = 0x8a6750, GREY = 0x8f8a82, RED = 0xa8623f, E = 5.8, N = -8.7;
const EAVES = { u: [-0.65, 8.3], v: [N - 0.05, 0.65] };
export const annexeRoof = (u, v) => 68.706 - 0.4171 * u - 0.0275 * v;
const under = (u, v) => annexeRoof(u, v) - 0.06;
const foot = (u, v) => ground(...plan(u, v)) - 0.25;
const shades = (shade, k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 3.9));

/** Cover strips on the joints of the boards, stopped by every opening { a, b, y0, y1 }, y1 a level or a function of the place. */
function strips(f, a, b, low, high, holes = [], larch = LARCH) {
  const n = Math.round((b - a) / 0.2);
  for (let k = 0; k <= n; k++) {
    const t = mix(a + 0.035, b - 0.035, k / n), tone = shades(larch, k + a);
    let from = low;
    const cuts = holes.filter((h) => t > h.a - 0.035 && t < h.b + 0.035).sort((p, q) => p.y0 - q.y0).map((h) => [h.y0, typeof h.y1 === "function" ? h.y1(t) : h.y1]);
    for (const [y0, y1] of [...cuts, [high(t) - 0.02, 0]]) {
      if (y0 - from > 0.05) f.put("freshTimber", t, (from + y0) / 2, 0.012, 0.07, y0 - from, 0.024, tone);
      from = y1;
    }
  }
}

/** Little guard in the thickness of a window. */
function guard(f, a, b, y0, y1) {
  for (const y of [y0, y1]) f.put("timber", (a + b) / 2, y, -0.04, b - a, 0.05, 0.05, RED);
  const n = Math.round((b - a) / 0.17);
  for (let k = 0; k < n; k++) f.put("timber", mix(a, b, (k + 0.5) / n), (y0 + y1) / 2, -0.04, 0.05, y1 - y0, 0.03, shades(0xb97850, k));
}

function southGable() {
  const f = south(0), LOW = 60.05, head = (u) => mix(66.75, 65.78, (u - 1.8) / 2.4), roof = (u) => under(u, 0);
  const slit = { a: 1.8, b: 4.2, y0: 65.72, y1: 66.75, arch: [[1.8, 66.75], [4.2, 65.78]] }, window = { a: 2.6, b: 4.5, y0: 63.5, y1: 64.65 }, bay = { a: 1.0, b: 4.2, y0: DECK + 0.02, y1: 62.35, solid: true };
  f.panel("plaster", 0, E, (u) => foot(u, 0.3), LOW, WHITE);
  f.panel("freshTimber", 0, E, LOW, roof, SUNNY, [slit, window, bay].map((h) => ({ ...h, depth: 0.25, reveal: FRAME })));
  strips(f, 0, E, LOW - 0.03, roof, [{ ...slit, y1: head }, window, bay], STRIP);
  // Slanted pane under the roof, its frame along the slope.
  f.put("glass", 3, 66.23, -0.24, 2.4, 1.1, 0.012, 0x4a5a66);
  f.put("timber", 3, 65.76, -0.2, 2.4, 0.08, 0.06, 0xc49a70);
  f.put("timber", 1.84, 66.23, -0.2, 0.08, 1.02, 0.06, 0xc49a70);
  beam("timber", f.point(1.8, 66.7, -0.2), f.point(4.2, 65.73, -0.2), 0.06, color(0xc49a70), false, 0.08);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0xc49a70, bars: [3.55], depth: 0.22 });
  guard(f, window.a, window.b, 63.6, 63.98);
  glazing(f, bay.a, bay.b, bay.y0, bay.y1, { wood: 0xb58a60, bars: [2.07, 3.13], depth: 0.22 });
  // Meter box at the corner.
  meterBox(f.e, f.map(5.25), 59.72, { wide: 0.46, high: 0.5, deep: 0.18, shade: 0xbdbbb2 });
}

function westSide() {
  const f = west(0), LEDGE = 64.8, roof = (v) => under(0, v), windows = [{ a: -6.95, b: -5.05, y0: 65.95, y1: 67.02 }, { a: -2.5, b: -1.95, y0: 66.2, y1: 67.22 }];
  f.panel("plaster", N, 0, (v) => foot(-0.3, v), LEDGE, WHITE);
  f.panel("freshTimber", N, 0, LEDGE, roof, SUNNY, windows.map((h) => ({ ...h, depth: 0.28, reveal: FRAME })));
  strips(f, N, 0, LEDGE - 0.02, roof, windows, STRIP);
  f.put("paint", N / 2, LEDGE - 0.02, 0.03, -N, 0.03, 0.08, 0x4d5154);
  glazing(f, -6.95, -5.05, 65.95, 67.02, { wood: 0x9c6b46, bars: [-6.2, -5.55], depth: 0.24 });
  glazing(f, -2.5, -1.95, 66.2, 67.22, { wood: 0x9c6b46, depth: 0.24 });
  for (const [v, y] of [[-3.85, 66.35], [-3.7, 65.95]]) f.put("paint", v, y, 0.045, 0.1, 0.1, 0.05, 0xa7a49a);
  // Stainless flue against the corner of the barn, through the edge of the roof.
  const [u, v] = [-0.28, -8.35], steel = 0xb4b8ba, top = annexeRoof(u, v) + 1.25;
  beam("chrome", at(u, v, 62.6), at(u, v, top), 0.09, steel, true);
  beam("chrome", at(u, v, 62.45), at(u, v, 62.6), 0.12, 0x9a9ea0, true);
  beam("chrome", at(u, v, top + 0.07), at(u, v, top + 0.1), 0.15, 0x9a9ea0, true);
  for (const s of [-0.06, 0.06]) beam("chrome", at(u + s, v, top - 0.02), at(u + s, v, top + 0.08), 0.008, steel, true);
  for (const y of [63.4, 65.2, 67.3]) f.put("chrome", v, y, 0.15, 0.26, 0.04, 0.28, 0x8f9394);
}

function streetSide() {
  const f = east(E), LEDGE = 63.0, CORNER = -0.28, roof = (v) => under(E, v), low = (v) => foot(E + 0.3, v), DEEP = 1.4;
  const windows = [{ a: -2.35, b: -1.5, y0: 63.85, y1: 64.9 }, { a: -6.1, b: -5.45, y0: 63.85, y1: 65.0 }, { a: -7.95, b: -7.1, y0: 63.3, y1: 65.0 }];
  // The boards of the gable are as thick as this strip, down to the base.
  f.panel("plaster", CORNER, 0, low, 60.05, WHITE);
  f.panel("freshTimber", CORNER, 0, 60.05, roof, LARCH);
  f.panel("freshTimber", N, CORNER, LEDGE, roof, LARCH, windows.map((h) => ({ ...h, depth: 0.28, reveal: FRAME })));
  strips(f, N, CORNER, LEDGE - 0.04, roof, windows);
  for (const { a, b, y0, y1 } of windows) glazing(f, a, b, y0, y1, { wood: 0x9c6b46, depth: 0.24 });
  guard(f, windows[2].a, windows[2].b, 63.4, 64.05);
  // Cellar under a flat arch of rough stones, niche, tall window, door of the terrace.
  const arch = { a: -2.6, b: -0.85, y1: 60.05, rise: 0.75, arch: "flat" };
  const { outer, foot: spring } = stoneArch(f, arch, { ring: 0.32, count: 23, tones: (k) => shades([0xaaa598, 0x99958b, 0xb3aa98][k % 3], k), joints: 0x8f8a7d, skew: WHITE });
  const openings = [{ a: -1.7, b: -1.12, y0: 61.2, y1: 62.25, depth: 0.3 }, { a: -3.2, b: -2.4, y0: 60.4, y1: 62.42, depth: 0.32, arch: "flat", rise: 0.08 }, { a: -5.65, b: -4.8, y0: BLOCK + 0.02, y1: 62.2, depth: 0.3, solid: true }];
  f.panel("plaster", N, CORNER, low, LEDGE, WHITE, [{ ...outer, y0: 57 }, ...openings]);
  for (const [a, b] of [[outer.a, arch.a], [arch.b, outer.b]]) f.panel("plaster", a, b, low, spring, WHITE);
  throat(f, arch, 57.9, DEEP, { jamb: "stone", shade: 0x9c968a, soffit: 0x8d887c });
  const back = east(E - DEEP);
  back.panel("stone", arch.a, arch.b, 57.9, arch.y1 + 0.02, 0x7d786e, [{ a: -2.25, b: -1.3, y0: 57.9, y1: 59.75, depth: 0.1, solid: true }]);
  for (let k = 0; k < 7; k++) back.put("timber", mix(-2.25, -1.3, (k + 0.5) / 7), 58.95, -0.08, 0.13, 1.6, 0.04, shades(0x6d5343, k));
  polygonSurface(ring([E - DEEP, arch.a], [E, arch.a], [E, arch.b], [E - DEEP, arch.b]), getBuildingContext().batches.aged, color(0x9a958a), () => 58.36);
  glazing(f, -1.7, -1.12, 61.2, 62.25, { wood: 0xb58a60, depth: 0.26, bar: 0.05 });
  glazing(f, -3.2, -2.4, 60.4, 62.36, { wood: 0xb58a60, depth: 0.28 });
  glazing(f, -5.65, -4.8, BLOCK + 0.02, 62.2, { wood: 0xb58a60, depth: 0.26, bar: 0.09 });
  north(N).panel("freshTimber", 0, E, 62, (u) => under(u, N), LARCH);
}

/** Grey boards nailed outside the rails, some still showing the red of the wood. */
const picket = () => sawn([[0, -0.5], [0.5, -0.5], [0.5, 0.5]]);
const flat = (tone, y) => (e, before, after) => beam("timber", e.at(before ? 0 : -0.04, y, 0), e.at(e.len + (after ? 0 : 0.04), y, 0), 0.13, tone, false, 0.045);

function deck() {
  const { batches } = getBuildingContext(), [W, R, S] = [-2.5, 4.5, 2.15], wood = 0x8f887c;
  for (const outline of [[[W, -0.2], [0, -0.2], [0, S], [W, S]], [[0, 0], [R, 0], [R, S], [0, S]]]) {
    polygonSurface(ring(...outline), batches.timber, color(wood), () => DECK);
    polygonSurface(ring(...outline), batches.timber, color(0x6f675c), () => DECK - 0.045, true);
  }
  // Joists running out past the edge, on a beam and three log posts with their brackets.
  for (let k = 0; k <= 10; k++) { const u = mix(W + 0.08, R - 0.08, k / 10); beam("timber", at(u, u < 0 ? -0.18 : 0, DECK - 0.15), at(u, S + 0.06, DECK - 0.15), 0.13, shades(0x857b6d, k), false, 0.2); }
  beam("timber", at(W + 0.05, 1.75, DECK - 0.35), at(R - 0.05, 1.75, DECK - 0.35), 0.18, 0x7d7265, false, 0.2);
  for (const u of [W + 0.35, 1.0, R - 0.35]) {
    beam("timber", at(u, 1.75, ground(...plan(u, 1.75)) - 0.15), at(u, 1.75, DECK - 0.45), 0.11, 0x857867, true);
    for (const s of [-1, 1]) if (s * u < 3.8 && !(s < 0 && u < 0)) beam("timber", at(u, 1.75, DECK - 0.95), at(u + s * 0.5, 1.75, DECK - 0.46), 0.1, 0x7d7265);
  }
  const board = picket();
  carvedGuard(plan, [[W, -0.2], [W, S], [R, S], [R, 0.05]], DECK + 0.06, DECK + 0.95, board, { width: 0.115, pitch: 0.185, wood: GREY, rail: flat(0x77716a, DECK + 1.0), bays: 2.33, seed: 3 });
  board.dispose();
}

function block() {
  const { batches } = getBuildingContext(), [W, R, S, B] = [E, 8.2, -3.1, -8.0], BAND = 59.55, stones = 0xb3ada0;
  const s = south(S), e = east(R), n = north(B), slot = { a: -6.4, b: -6.02, y0: 58.95, y1: 59.85, depth: 0.25 };
  s.panel("stone", W, R, (u) => foot(u, S + 0.3), BAND, stones);
  s.panel("plaster", W, R, BAND, BLOCK, WHITE);
  e.panel("stone", S - 0.9, S, (v) => foot(R + 0.3, v), BAND, stones);
  e.panel("plaster", S - 0.9, S, BAND, BLOCK, WHITE);
  e.panel("plaster", B, S - 0.9, (v) => foot(R + 0.3, v), BLOCK, WHITE, [slot]);
  e.put("glass", -6.21, 59.4, -0.2, 0.38, 0.9, 0.012, 0x353d40);
  n.panel("plaster", W, R, (u) => foot(u, B - 0.3), BLOCK, WHITE);
  polygonSurface(ring([W, B], [R, B], [R, S], [W, S]), batches.aged, color(0xaaa69a), () => BLOCK);
  // Red boards on the south, grey ones along the street.
  const board = picket(), rail = (tone) => flat(tone, BLOCK + 1.02);
  carvedGuard(plan, [[W + 0.05, S + 0.05], [R, S + 0.05]], BLOCK + 0.05, BLOCK + 0.97, board, { width: 0.15, pitch: 0.24, wood: RED, rail: rail(0x9a5c40), bays: 2.4, seed: 1 });
  carvedGuard(plan, [[R, S + 0.05], [R, B], [W + 0.05, B]], BLOCK - 0.06, BLOCK + 0.97, board, { width: 0.115, pitch: 0.135, wood: GREY, rail: rail(0x77716a), bays: 2.4, seed: 6 });
  board.dispose();
}

function roof() {
  const uv = ([x, , z]) => { const [u, v] = annexeLocal(x, z); return [v * 0.28, u * 0.27]; }, [[w, e], [n, s]] = [EAVES.u, EAVES.v];
  roofing([[ring([w, n], [e, n], [e, s], [w, s]), (x, z) => annexeRoof(...annexeLocal(x, z)), "slate", SHEET]], uv, { fascia: 0xc98e5c, timber: 0xdaa872, overhang: false });
  const tone = (k) => shades(DARK, k), y = (u, v, drop) => annexeRoof(u, v) - 0.125 - drop;
  // Rafters down the slope over the open eaves, purlins out to the edge of the gable, struts under the wide one.
  for (let k = 0; k <= 13; k++) {
    const v = mix(n + 0.12, s - 0.1, k / 13), over = v > 0.05;
    if (over) beam("timber", at(w + 0.05, v, y(w + 0.05, v, 0.06)), at(e - 0.05, v, y(e - 0.05, v, 0.06)), 0.09, tone(k), false, 0.12);
    else for (const [a, b] of [[w + 0.05, 0], [E, e - 0.05]]) beam("timber", at(a, v, y(a, v, 0.06)), at(b, v, y(b, v, 0.06)), 0.09, tone(k), false, 0.12);
  }
  for (const [k, u] of [0.12, 2.0, 3.95, E - 0.1].entries()) beam("timber", at(u, 0, y(u, 0, 0.24)), at(u, s - 0.05, y(u, s, 0.24)), 0.18, tone(k + 20), false, 0.24);
  const far = 7.45;
  beam("timber", at(far, N, y(far, N, 0.24)), at(far, s - 0.05, y(far, s, 0.24)), 0.2, tone(31), false, 0.24);
  for (const v of [-0.45, -4.3, -8.2]) {
    const top = y(far, v, 0.36);
    beam("timber", at(E, v, top - 0.12), at(far + 0.1, v, top - 0.12), 0.16, tone(v), false, 0.18);
    beam("timber", at(E, v, top - 1.35), at(far - 0.15, v, top - 0.2), 0.14, tone(v + 1), false, 0.16);
  }
  // Steel edge on the west, gutter on the street and its pipe across to the corner.
  beam("paint", at(w - 0.02, n, annexeRoof(w, n) - 0.07), at(w - 0.02, s, annexeRoof(w, s) - 0.07), 0.03, 0x4b5257, false, 0.24);
  const zinc = 0x858a8c, gutter = (v) => annexeRoof(e, v) - 0.07, elbow = [E + 0.09, -0.42, 64.35];
  beam("paint", at(e + 0.06, n, gutter(n)), at(e + 0.06, s, gutter(s)), 0.068, zinc, true);
  beam("paint", at(e + 0.02, -0.42, gutter(-0.42) - 0.05), at(...elbow), 0.045, zinc, true);
  beam("paint", at(...elbow), at(E + 0.09, -0.42, ground(...plan(E + 0.15, -0.42)) - 0.05), 0.045, zinc, true);
}

export function addBoardAnnexe() {
  southGable();
  westSide();
  streetSide();
  deck();
  block();
  roof();
}
