// House 49, side of the lane: white render and old barn boards of the lower house, arched cellar door in its pale stones,
// plank porch under a carved balcony, then the stair of the upper house between its raking buttress and a stone block.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { LANDING, rowAt as plan } from "../../world/laneHouses.js";
import { meterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { flight, roofing } from "../houseKit.js";
import { wallQuad } from "../openings.js";
import { battens, carvedGuard, roller, sawn, shutters, stoneArch, throat } from "../planSides.js";
import { beam, facadePanel, polygonSurface, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { at, glazing, highRoof, lowRoof, midRoof, north, RED_BOARDS, RED_WOOD, south, STONE, west, WHITE } from "./rowHouse.js";

const ORANGE = 0xa8623e, STONES = 0.5, RECESS = 0.95, SOFFIT = 68.42, LEDGE = 66.5, FLOOR = 68.5;
const foot = (u) => (v) => ground(...plan(u - 0.3, v)) - 0.25, ring = (...points) => points.map((p) => plan(...p));
const tones = (shade, k) => color(shade).multiplyScalar(0.86 + 0.28 * noise(k * 3.9));

/** Upright planks side by side, a door or a leaf. */
function planks(f, a, b, y0, y1, d, shade, wide = 0.13) {
  const n = Math.max(1, Math.round(Math.abs(b - a) / wide));
  for (let k = 0; k < n; k++) f.put("timber", mix(a, b, (k + 0.5) / n), (y0 + y1) / 2, d, Math.abs(b - a) / n - 0.006, y1 - y0, 0.04, tones(shade, k + a));
}

function lowerHouse() {
  const f = west(0.65), shut = { a: -9.05, b: -8.13, y0: 64.5, y1: 66.08, depth: 0.1 }, window = { a: -7.06, b: -6.2, y0: 65.3, y1: 66.2, depth: 0.16 };
  const HEAD = 66.62, loft = { a: -7.3, b: -6.4, y0: 67.4, y1: 68.35 }, end = { a: -2.95, b: -1.95, y0: 67.75, y1: 69.3 };
  f.panel("plaster", -9.57, -0.82, foot(0.65), HEAD, WHITE, [shut, window]);
  f.panel("plaster", -1.8, -0.82, HEAD, 67.59, WHITE);
  roller(f, shut.a, shut.b, shut.y0, shut.y1, 0xa8704a, 0x9a6644);
  f.put("aged", -8.59, shut.y0 - 0.04, 0.06, 1.05, 0.07, 0.2, 0xb0aca0);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0xa07050, bars: [-6.63], bar: 0.06 });
  f.put("aged", -6.63, window.y0 - 0.04, 0.06, 1.0, 0.07, 0.2, 0xb0aca0);
  // Old barn boards laid flat, cut round their two windows.
  const top = lowRoof(0.65) - 0.06, lying = (a, b, y0, y1) => facadePanel(f.e, "timber", f.map(a), f.map(b), y0, y0, y1, y1, color(0x9a8067), 0, true);
  lying(-9.57, -9.15, HEAD, SOFFIT + 0.02);
  let from = -9.15;
  for (const h of [loft, end]) {
    lying(from, h.a, HEAD, top);
    lying(h.a, h.b, HEAD, h.y0);
    lying(h.a, h.b, h.y1, top);
    from = h.b;
  }
  lying(from, -1.8, HEAD, top);
  for (const [k, h] of [loft, end].entries()) {
    f.put("paint", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, -0.11, h.b - h.a, h.y1 - h.y0, 0.01, 0x2a2622);
    glazing(f, h.a, h.b, h.y0, h.y1, { wood: 0x9c7352, bars: k ? [] : [-6.85], depth: 0.02, pane: 0x4d5a60 });
  }
  for (const v of [-9.0, -8.05, -5.4, -4.2, -3.1, -1.86]) f.put("timber", v, (HEAD + top) / 2, 0.03, 0.14, top - HEAD, 0.06, 0x9a7354);
  f.put("timber", -5.5, HEAD, 0.035, 7.3, 0.12, 0.08, 0x8f7056);
}

/** Pale squared stones: arched door of the cellar, meter box, ledge under the shut window. */
function cellar() {
  const f = west(STONES), arch = { a: -12.1, b: -10.95, y0: 64.2, y1: 65.52, rise: 0.36, arch: "flat" }, low = foot(STONES), DEEP = 0.4;
  const { outer, foot: spring } = stoneArch(f, arch, { ring: 0.3, count: 17, tones: (k) => tones([0xa3a6a7, 0x979b9d, 0xada698][k % 3], k) });
  const box = { a: -10.55, b: -10.12, y0: 64.98, y1: 65.5, depth: 0.12 };
  f.panel("stone", -12.75, -9.57, low, LEDGE, STONE, [{ ...outer, y0: 62 }, box]);
  for (const [a, b] of [[outer.a, arch.a], [arch.b, outer.b]]) f.panel("stone", a, b, low, spring, STONE);
  f.panel("stone", arch.a, arch.b, low, arch.y0, STONE);
  f.panel("stone", -10.95, -9.57, LEDGE, SOFFIT, STONE);
  throat(f, arch, arch.y0, DEEP, { shade: STONE });
  wallQuad(f.e, "aged", [[arch.a, arch.y0, 0], [arch.b, arch.y0, 0], [arch.b, arch.y0, -DEEP], [arch.a, arch.y0, -DEEP]].map(([v, y, d]) => [f.map(v), y, d]), [f.map(-11.5), 66, -0.1], color(0xa7a499));
  const door = west(STONES + DEEP), leaf = (v) => arch.y1 - arch.rise * ((v + 11.525) / 0.575) ** 2;
  for (let k = 0; k < 9; k++) { const v = mix(arch.a, arch.b, (k + 0.5) / 9), y = leaf(v) + 0.03; door.put("timber", v, (arch.y0 + y) / 2, 0.02, 0.121, y - arch.y0, 0.04, tones(0xb06c42, k)); }
  for (const y of [64.45, 65.05]) door.put("iron", -11.6, y, 0.05, 0.85, 0.04, 0.012, 0x2b2825);
  // Step on the lane, meter box under its lintel.
  f.put("rock", -11.52, 63.93, 0.12, 1.3, 0.56, 0.3, 0x8f8d86);
  meterBox(f.e, f.map(-10.335), 65.24, { wide: 0.42, high: 0.51, deep: 0.05, back: -0.12, shade: 0xc6c5bd });
  f.put("timber", -10.335, 65.57, 0.02, 0.72, 0.13, 0.12, 0x7a4e36);
  south(-9.57).panel("stone", STONES, 0.65, foot(STONES)(-9.57), SOFFIT, STONE);
  // Recess over the ledge: pale render, closed shutters.
  const { batches } = getBuildingContext(), r = west(RECESS);
  polygonSurface(ring([STONES, -12.75], [RECESS, -12.75], [RECESS, -10.95], [STONES, -10.95]), batches.rock, color(0xb9b8b0), () => LEDGE);
  r.panel("plaster", -12.75, -10.95, LEDGE, SOFFIT, WHITE);
  shutters(r, -12.6, -11.62, 66.62, 67.92, ORANGE);
  north(-10.95).panel("stone", STONES, RECESS, LEDGE, SOFFIT, STONE);
  // Boards of the middle house over the recess and the porch.
  const w = west(0.62), roof = midRoof(0.62) - 0.06;
  w.panel("timber", -15.8, -9.15, SOFFIT, roof, RED_BOARDS);
  battens(w, -15.8, -9.15, SOFFIT - 0.03, roof, RED_BOARDS, 0.22);
  polygonSurface(ring([0.62, -15.8], [RECESS, -15.8], [RECESS, -9.57], [0.62, -9.57]), batches.plaster, color(0xa9a59a), () => SOFFIT, true);
  for (const [a, b] of [[-15.0, -14.1], [-12.3, -11.4]]) { shutters(w, a, b, FLOOR + 0.04, 70.35, 0x9a6a50); w.put("timber", (a + b) / 2, 70.43, 0.05, b - a + 0.16, 0.13, 0.1, RED_WOOD); }
}

/** Plank porch: three windows on the lane, a corner pane, its door on the uphill side. */
function porch() {
  const F = 0.03, [N, S] = [-15.8, -12.75], f = west(F), low = foot(F), EAVE = 68.12, height = (u) => 68.14 + 0.42 * (u + 0.3);
  const holes = [[-15.6, -15.1, 66.62, 67.45], [-14.7, -14.0, 67.0, 67.92], [-13.6, -12.93, 67.0, 67.92]].map(([a, b, y0, y1]) => ({ a, b, y0, y1, depth: 0.05, reveal: 0xa8623e }));
  f.panel("timber", N, S, low, EAVE, RED_BOARDS, holes);
  battens(f, N, S, low, EAVE, RED_BOARDS, 0.24, holes);
  for (const h of holes) {
    glazing(f, h.a, h.b, h.y0, h.y1, { wood: 0xb06f45, bar: 0.055, depth: 0.05, pane: 0x68757a });
    f.put("timber", (h.a + h.b) / 2, h.y0 - 0.03, 0.03, h.b - h.a + 0.2, 0.045, 0.1, 0xa8704a);
    for (const v of [h.a - 0.04, h.b + 0.04]) f.put("timber", v, (h.y0 + h.y1) / 2, 0.02, 0.08, h.y1 - h.y0 + 0.08, 0.05, 0xa8623e);
    f.put("timber", (h.a + h.b) / 2, h.y1 + 0.04, 0.02, h.b - h.a + 0.16, 0.08, 0.05, 0xa8623e);
  }
  const s = south(S), pane = { a: 0.2, b: 0.84, y0: 66.85, y1: 67.98, depth: 0.05, reveal: 0xa8623e, arch: [[0.2, 67.72], [0.84, 67.98]] };
  s.panel("timber", F, RECESS, (u) => ground(...plan(u, S + 0.2)) - 0.25, (u) => height(u) - 0.08, RED_BOARDS, [pane]);
  glazing(s, pane.a, pane.b, pane.y0, 67.72, { wood: 0xb06f45, bar: 0.055, depth: 0.05, pane: 0x8a9290 });
  // Small hatch at its foot.
  planks(s, 0.18, 0.9, 64.62, 65.75, 0.025, 0x8a5640);
  for (const y of [64.85, 65.55]) s.put("iron", 0.5, y, 0.05, 0.62, 0.035, 0.012, 0x2b2825);
  // The door: planks below, three small panes above, a lamp beside it.
  const n = north(N), sill = ground(...plan(0.5, N - 0.3)) + 0.04;
  n.panel("timber", F, 0.95, (u) => ground(...plan(u, N - 0.2)) - 0.25, (u) => height(u) - 0.08, RED_BOARDS, [{ a: 0.12, b: 0.9, y0: sill - 0.4, y1: sill + 2.02, depth: 0.06, solid: true }]);
  planks(n, 0.14, 0.88, sill, sill + 2.0, -0.05, 0x8a5640);
  n.put("paint", 0.51, sill + 1.5, -0.024, 0.42, 0.5, 0.012, 0x3a4246);
  for (const u of [0.3, 0.44, 0.58, 0.72]) n.put("timber", u, sill + 1.5, -0.015, 0.03, 0.54, 0.02, 0x8a5640);
  n.put("iron", 0.2, sill + 1.0, -0.01, 0.03, 0.16, 0.05, 0xb0a890);
  n.put("aged", 0.51, sill - 0.05, 0.12, 0.95, 0.1, 0.4, 0xaaa79d);
  n.put("paint", 0.02, sill + 2.12, 0.06, 0.1, 0.16, 0.1, 0x35332f);
  signBoard("number56", f.e, f.map(-15.35), 66.45, 0.045, { thick: 0.012 });
  // Roof of grey slabs, scalloped board under its eave.
  const local = (x, z) => 0.974 * (x + 88.85) - 0.228 * (z + 8.95), vs = [-16.25, -12.35];
  roofing([[ring([-0.3, vs[0]], [0.98, vs[0]], [0.98, vs[1]], [-0.3, vs[1]]), (x, z) => height(local(x, z)), "slate", 0xa5abab]], ([x, , z]) => [(0.228 * (x + 88.85) + 0.974 * (z + 8.95)) * 0.28, local(x, z) * 0.27], { fascia: 0x9a6244, timber: 0x8a5d44, overhang: false });
  beam("paint", at(-0.36, vs[0], 68.06), at(-0.36, vs[1], 68.06), 0.055, 0x8b9294, true);
  for (let k = 0; k <= 4; k++) { const v = mix(vs[0] + 0.15, vs[1] - 0.15, k / 4); beam("timber", at(F, v, height(F) - 0.17), at(-0.26, v, height(-0.26) - 0.17), 0.08, 0x8a5d44, false, 0.09); }
}

/** Long carved balcony over the porch, its boards weathered pale on the lane. */
function balcony(board) {
  const [N, S, F] = [-15.75, -10.4, -0.16], { batches } = getBuildingContext(), outline = ring([0.62, N], [0.62, S], [F, S], [F, N]);
  polygonSurface(outline, batches.timber, color(0x9a7050), () => FLOOR);
  polygonSurface(outline, batches.timber, color(0xa8663f), () => FLOOR - 0.06, true);
  const f = west(F);
  f.put("timber", (N + S) / 2, FLOOR - 0.1, 0.02, S - N + 0.06, 0.24, 0.07, 0x9a8a78);
  for (const [g, v] of [[south(S), 1], [north(N), 1]]) g.put("timber", 0.23, FLOOR - 0.1, 0.02 * v, 0.78, 0.24, 0.05, 0x8a5d44);
  for (const v of [-15.3, -13.9, -12.4, -10.9]) beam("timber", at(0.62, v, FLOOR - 0.15), at(F + 0.06, v, FLOOR - 0.15), 0.13, 0x8a5d44, false, 0.17);
  carvedGuard(plan, [[0.62, N], [F, N], [F, S], [0.62, S]], FLOOR + 0.05, FLOOR + 0.95, board, { width: 0.135, pitch: 0.155, wood: 0xa98268, bays: 1.75, seed: 4,
    rail: (e, before, after) => beam("timber", e.at(before ? -0.03 : 0, FLOOR + 1.0, 0), e.at(e.len + (after ? 0.07 : 0), FLOOR + 1.0, 0), 0.15, 0x84604a, false, 0.05) });
  // Notched posts standing out of the guard.
  for (const v of [N, mix(N, S, 1 / 3), mix(N, S, 2 / 3), S]) for (const [y, h] of [[FLOOR + 0.05, 0.42], [FLOOR + 0.68, 0.5]]) f.put("timber", v, y, 0.07, 0.12, h, 0.11, 0xa08a74);
}

/** Raking buttress between the two houses, up to the roof. */
function buttress() {
  const [N, S] = [-20.65, -19.95], line = [[-1.15, 63.8], [-0.62, 68.6], [-0.55, 70.55], [-0.3, 70.62], [-0.12, 72.95]], back = 0.55;
  for (const f of [north(N), south(S)]) for (let k = 1; k < line.length; k++) {
    const [[a, y0], [b, y1]] = [line[k - 1], line[k]];
    if (y1 - y0 < 0.1) continue;
    const p = Math.min(f.map(a), f.map(b));
    wallQuad(f.e, "masonry", [[a, y0, 0], [back, y0, 0], [back, y1, 0], [b, y1, 0]].map(([u, y, d]) => [f.map(u), y, d]), [p, y0 + 1, 3], color(STONE));
  }
  const { batches } = getBuildingContext(), run = [0];
  for (let k = 1; k < line.length; k++) run.push(run[k - 1] + Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  for (let k = 1; k < line.length; k++) {
    const [[a, y0], [b, y1]] = [line[k - 1], line[k]];
    batches.masonry.quad(at(a, N, y0), at(a, S, y0), at(b, S, y1), at(b, N, y1), color(STONE), [[0, run[k - 1]], [0.7, run[k - 1]], [0.7, run[k]], [0, run[k]]].map(([u, y]) => [u * 0.44, y * 0.39]));
  }
  batches.rock.quad(at(-0.12, N, 72.95), at(-0.12, S, 72.95), at(back, S, 72.95), at(back, N, 72.95), color(0xb2b1a9));
}

function upperHouse(board) {
  const F = 0.45, f = west(F), low = foot(F), roof = highRoof(F) - 0.06, door = { a: -19.82, b: -18.68, y0: LANDING + 0.02, y1: 68.86, depth: 0.2, solid: true };
  const dark = { a: -17.9, b: -17.55, y0: 68.45, y1: 68.9, depth: 0.1 }, slits = [[68.95, 69.5], [71.2, 71.85]].map(([y0, y1]) => ({ a: -16.85, b: -16.47, y0, y1, depth: 0.07 }));
  const hatch = { a: -16.95, b: -16.3, y0: 65.3, y1: 66.35, depth: 0.12, solid: true };
  f.panel("stone", -19.95, -17.95, low, 69.35, STONE, [door]);
  f.panel("stone", -17.95, -15.8, low, 68.4, STONE, [hatch]);
  f.panel("timber", -19.95, -17.95, 69.35, roof, RED_BOARDS);
  f.panel("timber", -17.95, -15.8, 68.4, roof, RED_BOARDS, [dark, ...slits]);
  battens(f, -19.95, -17.95, 69.3, roof, RED_BOARDS, 0.22);
  battens(f, -17.95, -16.95, 68.37, roof, RED_BOARDS, 0.22, [dark]);
  battens(f, -16.38, -15.8, 68.37, roof, RED_BOARDS, 0.22);
  for (const h of [dark, ...slits]) glazing(f, h.a, h.b, h.y0, h.y1, { wood: 0x9a6648, bar: 0.05, depth: 0.07 });
  planks(f, hatch.a, hatch.b, hatch.y0, hatch.y1, -0.08, 0x8a4a34);
  f.put("timber", -16.62, 66.43, 0.02, 0.95, 0.15, 0.12, 0x7a4e36);
  // Two leaves of larch, and the half gate with its two firs.
  const half = (door.a + door.b) / 2;
  for (const [a, b] of [[door.a + 0.02, half - 0.006], [half + 0.006, door.b - 0.02]]) {
    planks(f, a, b, door.y0, door.y1 - 0.06, -0.16, 0xb8683e, 0.105);
    f.put("iron", (a + b) / 2, door.y1 - 0.2, -0.132, 0.42, 0.035, 0.012, 0x2b2825);
    planks(f, a, b, door.y0 + 0.04, door.y0 + 1.02, 0.03, 0x9a5d3c, 0.27);
    for (const y of [door.y0 + 0.09, door.y0 + 0.97]) f.put("timber", (a + b) / 2, y, 0.06, b - a - 0.01, 0.09, 0.025, 0x8a5236);
    for (let k = 0; k < 4; k++) f.put("paint", (a + b) / 2, door.y0 + 0.42 + k * 0.085, 0.052, 0.17 - k * 0.04, 0.07, 0.006, 0x1e1713);
    f.put("paint", (a + b) / 2, door.y0 + 0.34, 0.052, 0.03, 0.1, 0.006, 0x1e1713);
  }
  f.put("timber", half, 68.95, 0.04, 1.36, 0.17, 0.16, 0x7a4e36);
  f.put("paint", -19.88, 68.6, 0.1, 0.11, 0.16, 0.13, 0xb7b7b1);

  // Stair: landing before the door, steps down to the lane, stone flank, the block with its slab.
  const v = -19.25, [E, OUT] = [-0.62, -2.02], foot0 = ground(...plan(OUT - 0.15, v)), w = 1.3, { batches } = getBuildingContext();
  polygonSurface(ring([E, v - w / 2], [F, v - w / 2], [F, v + w / 2], [E, v + w / 2]), batches.rock, color(0xb2b1a9), () => LANDING);
  flight({ from: [...plan(E, v), LANDING], to: [...plan(OUT, v), foot0], width: w, count: Math.round((LANDING - foot0) / 0.175), base: foot0 - 0.4 }, 0xb4b3ab, "rock");
  const step = (u) => mix(LANDING, foot0, Math.max(0, (E - u) / (E - OUT)));
  const flank = south(-18.6), slope = (u) => step(u) + 0.12;
  batches.rock.quad(at(E, v - w / 2, LANDING), at(E, v + w / 2, LANDING), at(E, v + w / 2, foot0 - 0.3), at(E, v - w / 2, foot0 - 0.3), color(0xb2b1a9));
  for (const [side, d] of [[flank, -18.32], [north(-18.6), -18.6]]) (d === -18.32 ? south(d) : side).panel("stone", OUT, F, (u) => ground(...plan(u, -18.1)) - 0.3, slope, STONE, [], [E]);
  west(OUT).panel("stone", -18.6, -18.32, ground(...plan(OUT - 0.2, -18.45)) - 0.3, slope(OUT), STONE);
  for (const [a, b] of [[OUT, E], [E, F]]) batches.rock.quad(at(a, -18.6, slope(a)), at(a, -18.32, slope(a)), at(b, -18.32, slope(b)), at(b, -18.6, slope(b)), color(0xb9b8b0));
  const [B0, B1, TOP] = [-1.2, -17.1, 66.36], block = foot(B0);
  west(B0).panel("stone", -18.32, B1, block, TOP, STONE);
  south(B1).panel("stone", B0, F, (u) => ground(...plan(u, B1 + 0.2)) - 0.3, TOP, STONE);
  const cap = [[B0 - 0.06, -18.32], [F, -18.32], [F, B1 + 0.06], [B0 - 0.06, B1 + 0.06]];
  polygonSurface(ring(...cap), batches.rock, color(0xc4c2b8), () => TOP + 0.09);
  polygonSurface(ring(...cap), batches.rock, color(0xa8a69c), () => TOP, true);
  west(B0 - 0.06).panel("rock", -18.32, B1 + 0.06, TOP, TOP + 0.09, 0xbab8ae);
  south(B1 + 0.06).panel("rock", B0 - 0.06, F, TOP, TOP + 0.09, 0xbab8ae);
  // Carved guard down the flank.
  const e = segment(plan(OUT + 0.04, -18.46), plan(F, -18.46), -1), n = 14, h = (t) => slope(mix(OUT + 0.04, F, t));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, p = e.at(e.len * t, h(t) + 0.08, 0), q = e.at(e.len * t, h(t) + 0.86, 0);
    beam("timber", p, q, 0.028, tones(0x7a5140, k), false, 0.12);
  }
  const bend = (E - OUT - 0.04) / (F - OUT - 0.04);
  for (const [y, size, high] of [[0.16, 0.05, 0.08], [0.76, 0.05, 0.08], [0.92, 0.12, 0.06]]) for (const [s, t] of [[0, bend], [bend, 1]]) beam("timber", e.at(e.len * s, h(s) + y, -0.04), e.at(e.len * t, h(t) + y, -0.04), size, 0x6b4636, false, high);
  for (const t of [0.012, bend]) beam("timber", e.at(e.len * t, h(t) - 0.02, 0), e.at(e.len * t, h(t) + 1.0, 0), 0.12, 0x6b4636);

  // Balcony over the door, held by the buttress and a stone pier.
  const [N, S, O, Y] = [-19.93, -18.15, -0.72, 69.3], outline = ring([F, N], [F, S], [O, S], [O, N]);
  polygonSurface(outline, batches.timber, color(0x9a7050), () => Y);
  polygonSurface(outline, batches.timber, color(0xa8663f), () => Y - 0.06, true);
  west(O).put("timber", (N + S) / 2, Y - 0.1, 0.02, S - N + 0.04, 0.24, 0.07, 0x7a5744);
  south(S).put("timber", (O + F) / 2, Y - 0.1, 0.02, F - O, 0.24, 0.05, 0x7a5744);
  for (const z of [-19.6, -19.0, -18.35]) beam("timber", at(F, z, Y - 0.15), at(O + 0.06, z, Y - 0.15), 0.13, 0x7a5744, false, 0.17);
  carvedGuard(plan, [[O, N], [O, S], [F, S]], Y + 0.05, Y + 0.84, board, { width: 0.135, pitch: 0.155, wood: 0x84604c, bays: 1.75, seed: 9,
    rail: (g, before, after) => beam("timber", g.at(before ? -0.03 : 0, Y + 0.9, 0), g.at(g.len + (after ? 0.07 : 0), Y + 0.9, 0), 0.15, 0x6b4a3a, false, 0.05) });
  // Rain pipe of the eave, brown, along the joint of the two houses.
  const tube = 0x5a4a42, lip = highRoof(-0.75) - 0.12;
  beam("paint", at(-0.72, -15.35, lip), at(F - 0.07, -15.95, lip - 1.1), 0.042, tube, true);
  beam("paint", at(F - 0.07, -15.95, lip - 1.1), at(F - 0.07, -15.95, ground(...plan(0.2, -16.0)) + 0.05), 0.042, tube, true);
}

export function addRowLane() {
  const board = sawn([[0, -0.5], [0.46, -0.5], [0.46, -0.41], [0.26, -0.38], [0.42, -0.3], [0.48, -0.16], [0.36, -0.02], [0.22, 0.06], [0.34, 0.1], [0.22, 0.15], [0.3, 0.27], [0.44, 0.36], [0.46, 0.5]]);
  lowerHouse();
  cellar();
  porch();
  balcony(board);
  buttress();
  upperHouse(board);
  board.dispose();
}
