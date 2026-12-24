// House 18 on the lane, under its deep eave: vault and cellar in the rubble, plank gallery with its stone steps, two bands of
// glazing in the boards, the little court of the raspberry door under a balcony held by a tree trunk.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { COURT, GALLERY, gableAt as plan, VAULT } from "../../world/laneHouses.js";
import { getBuildingContext } from "../context.js";
import { openShutters, plankGuard } from "../facades/helpers.js";
import { flight } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { battens, stoneArch, throat } from "../planSides.js";
import { beam, polygonSurface, segment } from "../primitives.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { at, BOARDS, east, FADED, GREY, N, north, RASPBERRY, S, slope, south, W, west, WING } from "./gableHouse.js";
import { glazing } from "./rowHouse.js";

const RUBBLE = 0x978e81, ORANGE = 0xb06a42, JOINERY = 0xa8683f, OLD = 0x6a4c3c, INNER = N + 0.3, STOREY = 71.3, SPLIT = -5.25, PIER = 4.72;
const ring = (...points) => points.map((p) => plan(...p)), tones = (shade, k) => color(shade).multiplyScalar(0.84 + 0.32 * noise(k * 3.7));
const planks = (f, a, b, y0, y1, d, shade, wide = 0.15) => { const n = Math.max(1, Math.round((b - a) / wide)); for (let k = 0; k < n; k++) f.put("timber", mix(a, b, (k + 0.5) / n), (y0 + y1) / 2, d, (b - a) / n - 0.006, y1 - y0, 0.045, tones(shade, k + a)); };

/** Leaf hooked open, with its small square pane and its two long hinges. */
function hatch(f, a, b, foot, top) {
  openShutters(f.e, f.map(a), f.map(b), foot, top, ORANGE);
  const leaf = (b - a) / 2;
  for (const s of [-1, 1]) {
    const v = (s < 0 ? a : b) + s * (0.02 + leaf / 2);
    f.put("paint", v, mix(foot, top, 0.7), 0.082, 0.17, 0.17, 0.012, 0xa9aba4);
    for (const y of [foot + 0.16, top - 0.14]) f.put("iron", v, y, 0.112, leaf * 0.9, 0.035, 0.012, 0x24211f);
  }
}

function walls() {
  const f = west(W), roof = (v) => slope(W, v) - 0.06, { batches } = getBuildingContext();
  // Court: grey render, raspberry door and window.
  const door = { a: -8.23, b: -7.55, y0: COURT, y1: COURT + 1.62, depth: 0.12, solid: true }, small = { a: -6.36, b: -5.74, y0: 70.8, y1: 71.46, depth: 0.14 }, upper = { a: -7.2, b: -6.4, y0: 72.09, y1: 74.0, depth: 0.12, solid: true };
  f.panel("roughcast", INNER, SPLIT, COURT - 0.3, roof, GREY, [door, small, upper]);
  for (const [h, tone] of [[door, RASPBERRY], [upper, 0x7a4c38]]) {
    for (let k = 0; k < 5; k++) f.put(tone === RASPBERRY ? "paint" : "timber", mix(h.a, h.b, (k + 0.5) / 5), (h.y0 + h.y1) / 2, -0.09, (h.b - h.a) / 5 - 0.007, h.y1 - h.y0, 0.04, tones(tone, k * 0.4));
    f.put("iron", h.b - 0.1, h.y0 + 0.95, -0.05, 0.03, 0.14, 0.05, 0x2b2825);
  }
  glazing(f, small.a, small.b, small.y0, small.y1, { wood: 0x8a5a42, bar: 0.05, depth: 0.12 });
  // One leaf, folded back on the wall towards the gallery.
  f.put("aged", (small.a + small.b) / 2, small.y0 - 0.04, 0.05, 0.78, 0.07, 0.16, 0xb8b3a6);
  for (let k = 0; k < 3; k++) f.put("paint", small.a - 0.02 - 0.62 * ((k + 0.5) / 3), 71.13, 0.05, 0.2, 0.66, 0.035, tones(RASPBERRY, k * 0.4));
  for (const y of [70.95, 71.3]) f.put("paint", small.a - 0.33, y, 0.075, 0.58, 0.07, 0.02, RASPBERRY);

  // Stone storey behind the gallery, vault and cellar under it.
  const window = { a: -4.1, b: -2.76, y0: GALLERY + 0.03, y1: 70.84, depth: 0.16, solid: true }, entrance = { a: -1.08, b: 0.3, y0: GALLERY + 0.03, y1: 70.9, depth: 0.24, solid: true }, wide = { a: 2.76, b: 4.64, y0: GALLERY + 0.03, y1: 71.08, depth: 0.16, solid: true };
  const arch = { a: 1.2, b: 4.32, y0: VAULT, y1: 68.25, rise: 0.62, arch: "flat" }, cellar = { a: -1.18, b: -0.26, y0: VAULT, y1: 67.62, depth: 0.2, solid: true }, DEEP = 0.55;
  const { outer, foot } = stoneArch(f, arch, { ring: 0.34, count: 26, tones: (k) => tones([0xb3aa9a, 0xa49c8e, 0xbcb3a4][k % 3], k) });
  const low = (v) => (v > -1.45 && v < 4.85 ? VAULT - 0.3 : ground(...plan(W - 0.3, v)) - 0.3);
  f.panel("stone", SPLIT, PIER, low, STOREY, RUBBLE, [{ ...outer, y0: VAULT - 0.4 }, cellar, window, entrance, wide], [-1.45]);
  for (const [a, b] of [[outer.a, arch.a], [arch.b, outer.b]]) f.panel("stone", a, b, VAULT - 0.3, foot, RUBBLE);
  throat(f, arch, VAULT, DEEP, { shade: RUBBLE });
  f.panel("stone", PIER, S, (v) => ground(...plan(W - 0.6, v)) - 0.3, 74.25, 0xa0978a);
  // Jambs of blocks, then the room: rubble sides and back, flat ceiling, cast floor.
  for (const [v, s] of [[arch.a, -1], [arch.b, 1]]) for (let k = 0, y = VAULT; y < foot - 0.05; k++, y += 0.27) f.put("rock", v + s * (0.13 + 0.02 * (k % 2)), y + 0.13, 0.015, 0.26 + 0.04 * (k % 2), 0.255, 0.05, tones(0xaaa89f, k));
  const BACK = -0.95, room = [[W + DEEP, 0.95], [BACK, 0.95], [BACK, 4.55], [W + DEEP, 4.55]], inside = 0x8d857a;
  south(0.95).panel("stone", W + DEEP, BACK, VAULT - 0.1, 68.4, inside);
  north(4.55).panel("stone", W + DEEP, BACK, VAULT - 0.1, 68.4, inside);
  west(BACK).panel("stone", 0.95, 4.55, VAULT - 0.1, 68.4, inside);
  const e = east(W + DEEP);
  e.panel("stone", 0.95, 4.55, VAULT - 0.1, 68.4, inside, [{ ...arch, y0: VAULT - 0.2, depth: 0 }]);
  polygonSurface(ring(...room), batches.plaster, color(0x8f8a80), () => 68.4, true);
  castSlab((u, v, y) => at(u, v, y), [[WING + 0.3, 1.25], [BACK, 0.96], [BACK, 4.54], [WING + 0.3, 4.6]], (u) => (u > W ? VAULT : VAULT + 0.01), VAULT - 0.2, 0xa8a59b);
  planks(f, cellar.a + 0.1, cellar.b - 0.1, VAULT, cellar.y1 - 0.1, -0.12, 0x8a6a50);
  for (const v of [cellar.a + 0.05, cellar.b - 0.05]) f.put("timber", v, (VAULT + cellar.y1) / 2, -0.03, 0.11, cellar.y1 - VAULT, 0.16, 0xb08050);
  f.put("timber", (cellar.a + cellar.b) / 2, cellar.y1 - 0.04, -0.03, cellar.b - cellar.a + 0.1, 0.13, 0.16, 0xb08050);
  // Joinery of the storey: two french windows, the double door in its deep frame.
  for (const [h, bars] of [[window, [-3.43]], [wide, [3.38, 4.02]]]) {
    glazing(f, h.a, h.b, h.y0, h.y1, { wood: JOINERY, bars, bar: 0.09, depth: 0.14 });
    hatch(f, h.a, h.b, h.y0 + 0.04, h.y1);
  }
  planks(f, entrance.a + 0.22, entrance.b - 0.22, entrance.y0, entrance.y1 - 0.1, -0.21, 0x7d3f30, 0.12);
  for (const v of [entrance.a + 0.11, entrance.b - 0.11]) f.put("timber", v, (entrance.y0 + entrance.y1) / 2, -0.17, 0.22, entrance.y1 - entrance.y0, 0.1, 0x94623f);
  f.put("timber", -0.39, 70.85, -0.17, 0.98, 0.1, 0.1, 0x94623f);
  for (const v of [-0.62, -0.2]) f.put("paint", v, 70.35, -0.18, 0.13, 0.3, 0.012, 0x3a332f);
  for (const [a, b] of [[-4.95, -2.35], [-1.35, 0.6], [2.45, 5.0]]) f.put("timber", (a + b) / 2, STOREY - 0.13, 0.035, b - a, 0.22, 0.12, tones(OLD, a));

  // Boards above, and the two bands of glazing.
  const left = { a: -4.22, b: -0.88, y0: 71.42, y1: 73.55 }, slim = { a: 0.47, b: 0.8, y0: 71.5, y1: 73.3 }, right = { a: 1.46, b: 4.5, y0: 71.62, y1: 73.95 };
  const holes = [left, slim, right].map((h) => ({ ...h, depth: 0.1, reveal: JOINERY }));
  f.panel("timber", SPLIT, PIER, STOREY, roof, BOARDS, holes);
  f.panel("timber", PIER, S, 74.25, roof, BOARDS);
  battens(f, SPLIT, -1.95, STOREY, roof, 0x8f5a44, 0.21, holes);
  battens(f, -0.8, PIER, STOREY, roof, 0x8f5a44, 0.21, holes);
  glazing(f, left.a, -1.8, left.y0, left.y1, { wood: JOINERY, bars: [-3.27, -2.22], bar: 0.09, depth: 0.08, pane: 0x4b565b });
  planks(f, -1.79, -1.06, left.y0, left.y1, -0.03, 0x9a5a40);
  glazing(f, -1.05, left.b, left.y0, left.y1, { wood: JOINERY, bar: 0.05, depth: 0.08 });
  glazing(f, slim.a, slim.b, slim.y0, slim.y1, { wood: JOINERY, bar: 0.05, depth: 0.08 });
  glazing(f, right.a, right.b, right.y0, right.y1, { wood: JOINERY, bars: [1.82, 3.1], bar: 0.1, depth: 0.08, pane: 0x5f7a90 });
  for (const h of [left, right]) f.put("timber", (h.a + h.b) / 2, h.y0 - 0.07, 0.06, h.b - h.a + 0.2, 0.13, 0.14, OLD);
  // South corner: battered concrete foot, meter box.
  f.put("paint", 5.78, 70.55, 0.09, 0.32, 0.55, 0.18, 0xc4c3bb);
  const T = 68.35, D = 0.95, F = 65.2, tone = color(0xa9a599), y = (d) => mix(T, F, d / D);
  batches.aged.quad(...[[4.86, D], [6.4, D], [6.4, 0], [4.86, 0]].map(([v, d]) => at(W - d - 0.02, v, y(d))), tone, [[0, 0], [1.5, 0], [1.5, 3], [0, 3]].map(([a, b]) => [a * 0.44, b * 0.39]));
  batches.aged.tri(at(W, 4.86, F), at(W - D - 0.02, 4.86, F), at(W - 0.02, 4.86, T), tone, [[0, 0], [0.4, 0], [0, 1.2]]);
  batches.aged.tri(at(W - D - 0.02, 6.4, F), at(W, 6.4, F), at(W - 0.02, 6.4, T), tone, [[0.4, 0], [0, 0], [0, 1.2]]);
}

function gallery() {
  const O = -5.75, [A, B] = [-3.54, 5.56], { batches } = getBuildingContext(), floor = ring([W, A], [W, B], [O, B], [O, A]);
  polygonSurface(floor, batches.timber, color(0x7d6350), () => GALLERY);
  polygonSurface(floor, batches.timber, color(0x6a5342), () => GALLERY - 0.05, true);
  const f = west(O), shade = 0x66463a;
  f.put("timber", (A + B) / 2, GALLERY - 0.13, -0.02, B - A, 0.25, 0.1, OLD);
  for (let k = 0; k <= 8; k++) beam("timber", at(W, mix(A + 0.1, B - 0.1, k / 8), GALLERY - 0.16), at(O + 0.1, mix(A + 0.1, B - 0.1, k / 8), GALLERY - 0.16), 0.13, tones(0x6d5242, k), false, 0.17);
  // Uneven planks on two rails, a steel tube standing over them.
  plankGuard(f.e, f.map(A), f.map(B), GALLERY - 0.06, 0.05, shade, { height: 0.8, width: 0.135, pitch: 0.185, seed: 3 });
  const end = south(B);
  plankGuard(end.e, end.map(O), end.map(W), GALLERY - 0.06, 0.04, shade, { height: 0.8, width: 0.135, pitch: 0.185, seed: 7 });
  const tube = 0x74777a, high = GALLERY + 0.94;
  beam("paint", at(O - 0.02, A, high), at(O - 0.02, B + 0.02, high), 0.022, tube, true);
  beam("paint", at(O - 0.02, B + 0.02, high), at(W, B + 0.02, high), 0.022, tube, true);
  for (let k = 0; k <= 6; k++) { const v = mix(A + 0.05, B, k / 6); beam("timber", at(O + 0.03, v, GALLERY - 0.05), at(O + 0.03, v, high - 0.02), 0.09, OLD); }

  // Head of the steps: a block of rubble between the gallery and the wall of the court.
  const L = -4.86, low = (u, v) => ground(...plan(u, v)) - 0.3, stone = 0x958f84;
  polygonSurface(ring([O, L], [W, L], [W, A], [O, A]), batches.rock, color(0xaeaba1), () => GALLERY);
  south(A).panel("stone", O, W, (u) => low(u, A + 0.3), GALLERY, stone);
  west(O).panel("stone", L, A, (v) => low(O - 0.3, v), GALLERY, stone);
  const run = [O, -7.15], foot = ground(...plan(run[1] - 0.15, -4.2)), count = Math.max(3, Math.round((GALLERY - foot) / 0.178));
  flight({ from: [...plan(run[0], -4.2), GALLERY], to: [...plan(run[1], -4.2), foot], width: 1.3, count, base: foot - 0.4 }, 0xa5a096, "rock");
  const step = (t) => mix(GALLERY, foot, t), post = (t, h) => at(mix(run[0], run[1] + 0.12, t), A - 0.02, step(t) + h);
  for (const t of [0.02, 1]) beam("timber", post(t, -0.1), post(t, 1.0), 0.11, 0x6a5e55);
  for (const h of [0.32, 0.95]) beam("timber", post(0, h), post(1, h), 0.06, 0x7a6d62, false, 0.12);
  // Steps up to the court, along the wall.
  flight({ from: [...plan(-4.98, -5.92), COURT], to: [...plan(-4.98, L - 0.02), GALLERY], width: 0.95, count: 5, base: GALLERY - 0.3 }, 0xaaa69b, "rock");
}

/** Court of the raspberry door: wing wall, low wall on the lane, balcony on its trunk, firewood. */
function court() {
  const inner = south(INNER), { batches } = getBuildingContext(), roof = (u) => slope(u, INNER) - 0.06, LOW = 71.68;
  inner.panel("stone", WING, W, COURT - 0.2, LOW, 0x9f988b);
  inner.panel("timber", WING, W, LOW, roof, FADED);
  weatheredBoards(inner.e, inner.map(WING), inner.map(W), () => LOW, (u) => roof(u - 10), [0x7d6a5a, 0x8f5a44], { seed: 77, width: 0.19, depth: 0.01, dry: 0.5 });
  const end = west(WING);
  end.panel("stone", N - 0.1, INNER, (v) => ground(...plan(WING - 0.3, v)) - 0.3, LOW, 0xaaa497);
  end.panel("timber", N, INNER, LOW, slope(WING, N) - 0.06, FADED);
  // Low wall, its flat stones falling with the lane; grey pickets on its end and in front of the wood.
  const line = [plan(-6.28, INNER - 0.05), plan(-5.95, -6.0)], top = (x, z) => mix(70.5, 69.95, Math.min(1, Math.hypot(x - line[0][0], z - line[0][1]) / 3.1));
  rubbleWall(line, { width: 0.42, shade: 0x958f84, cap: 0xb4afa3, seed: 180, topAt: top });
  rubbleWall([plan(-6.12, -5.72), plan(-5.5, -5.72)], { width: 0.34, shade: 0x958f84, cap: 0xb4afa3, seed: 181, topAt: () => COURT + 0.05 });
  polygonSurface(ring([-6.15, INNER], [W, INNER], [W, -5.95], [-5.85, -5.95]), batches.aged, color(0x9d978b), () => COURT);
  const pile = south(-5.55), base = (u) => { const [x, , z] = pile.e.at(u, 0, 0.2); return ground(x, z) + 0.02; };
  logPile(pile.e, pile.map(-7.05), pile.map(-5.56), base, (u) => mix(69.35, 70.05, (u - pile.map(-7.05)) / 1.49), 0.36, 21, 0xc8b190, 0.36);
  const pale = segment(plan(-7.1, -5.62), plan(-6.32, -5.62), 1);
  for (let k = 0; k < 6; k++) { const u = (pale.len * (k + 0.5)) / 6, [x, , z] = pale.at(u, 0, 0), y = ground(x, z); beam("timber", pale.at(u, y - 0.1, 0), pale.at(u, y + 1.0 + 0.08 * noise(k * 9), 0), 0.02, tones(0x7f7a74, k), false, 0.11); }

  // Balcony on its beam and the trunk.
  const [O, B, F] = [-6.45, -5.55, 72.05], floor = ring([W, INNER], [W, B], [O, B], [O, INNER]), front = west(O), side = south(B), shade = 0x6d5042;
  polygonSurface(floor, batches.timber, color(0x7d6350), () => F);
  polygonSurface(floor, batches.timber, color(0x5d4838), () => F - 0.05, true);
  for (let k = 0; k <= 5; k++) { const v = mix(INNER + 0.15, B - 0.1, k / 5); beam("timber", at(W, v, F - 0.13), at(O + 0.05, v, F - 0.13), 0.12, tones(0x6d5242, k), false, 0.15); }
  beam("timber", at(-5.75, INNER, F - 0.33), at(-5.75, B - 0.05, F - 0.33), 0.2, 0x7a553f, false, 0.24);
  plankGuard(front.e, front.map(INNER), front.map(B), F - 0.14, 0.04, shade, { height: 1.12, width: 0.15, pitch: 0.175, seed: 11 });
  plankGuard(side.e, side.map(O), side.map(W), F - 0.14, 0.04, shade, { height: 1.12, width: 0.15, pitch: 0.175, seed: 5 });
  beam("timber", at(-5.72, -5.82, COURT - 0.05), at(-5.72, -5.82, F - 0.45), 0.145, 0x8a5f48, true);
}

/** Old plate under the long rafters: hung on a post and its braces that a log carries out from the wall. */
function plate() {
  const P = -5.6, y = (v) => slope(P, v) - 0.37, old = 0x6b4a38, log = 71.98;
  beam("timber", at(P, INNER, y(INNER)), at(P, 5.9, y(5.9)), 0.13, old, true);
  beam("timber", at(W, -0.07, log + 0.1), at(P - 0.18, -0.07, log), 0.11, 0x7a4f3a, true);
  beam("timber", at(P + 0.02, -0.07, log), at(P + 0.02, -0.07, y(0) - 0.1), 0.2, 0x5d4334);
  for (const s of [-1, 1]) beam("timber", at(P, -0.07 + s * 0.08, 73.45), at(P, -0.07 + s * 0.95, y(s * 0.95) - 0.1), 0.12, 0x8a5a40);
  beam("timber", at(W, -0.75, 73.0), at(P + 0.1, -0.12, 72.75), 0.1, 0x7a4f3a);
  beam("timber", at(W + 0.02, -4.95, 71.35), at(P + 0.05, -5.3, y(-5.3) - 0.08), 0.15, old, true);
  // Rain pipes of the two roofs down the south corner, the one of the terrace under the gallery.
  const grey = 0x767a7c, lip = slope(-6.7, 5.6) - 0.12;
  beam("paint", at(-6.72, 5.7, lip), at(W - 0.1, 6.02, lip - 0.75), 0.05, grey, true);
  beam("paint", at(W - 0.1, 6.02, lip - 0.75), at(W - 0.1, 6.02, 68.3), 0.05, grey, true);
  beam("paint", at(W - 0.1, -0.6, 68.42), at(W - 0.1, 5.3, 68.3), 0.05, grey, true);
  beam("paint", at(W - 0.1, -0.6, 68.42), at(W - 0.1, -0.6, VAULT), 0.05, grey, true);
  beam("paint", at(W - 0.1, 5.3, 68.3), at(-5.55, 5.9, ground(...plan(-5.7, 5.9)) + 0.05), 0.05, grey, true);
}

function forecourt() {
  // Cast edge of the lane above the forecourt of the vault.
  const O = -6.02, level = (x, z) => ground(x - 0.25, z) + 0.12;
  renderedWall([plan(W, -1.66), plan(O, -1.66), plan(O - 0.02, 1.1)], { width: 0.2, topAt: (x, z) => Math.max(level(x, z), 66.75), shade: 0xaba79d, foot: 1.4, material: "aged" });
}

export function addGableLane() {
  walls();
  gallery();
  court();
  plate();
  forecourt();
}
