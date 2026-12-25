// Garden side of the corner house, « Montée de la Salette » (plan and sources in world/saletteRow.js), from the photographs of December 2026: annexe faced with
// slabs of schist under its roof of rough stones, terrace, concrete stair and walkway behind their rusted rail; back of the row on the track.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ENDS, laneAt as plan, laneOf } from "../../world/saletteRow.js";
import { boardGuard, lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { flight } from "../houseKit.js";
import { beam, plank, polygonSurface } from "../primitives.js";
import { crazyPaving, stoneSlabs } from "../stonework.js";
import { castSlab } from "../trough.js";
import { glazing } from "./rowHouse.js";
import { planks } from "./saletteLane.js";
import { meshRail } from "./saletteRails.js";
import { EAST, east, GARDEN, LINE, map, north, oldRoof, OLD_EAST, pinkRoof, planking, ROAD, south, SOUTH_WALL, tones, whiteRoof } from "./saletteRoofs.js";

const RUST = 0x7a5444, CAST = 0x9b9a92, WORN = 0xa3a6a2, FRONT_COAT = 0xa4a7a3, LIME = 0xdcd9cf;
/** Terrace, landing of the stair, walkway along the houses. */
export const TERRACE = 73.35, LANDING = 73.05, WALK = 73.42, OUTER = -91.1;
const FRONT = -52.88, FACE = -94.56, foot = (z) => (x) => ground(x, z) - 0.3, place = (x, z, y) => [x, y, z];
const slab = (corners, top, low, shade, open = 3) => castSlab((x, z, y) => [x, y, z], corners, () => top, low, shade, open);

/** Small wing on the road: rendered front, schist facing on the terrace, roof of rough stone slabs; wall of the old house above it. */
function annexe() {
  const f = map.south(FRONT), side = map.east(FACE), HEAD = 76.0, BASE = TERRACE - 0.12, roof = (x) => 77.1 - 0.48 * (x - OLD_EAST);
  f.panel("aged", OLD_EAST - 0.05, FACE, foot(FRONT + 0.1), HEAD - 0.13, FRONT_COAT);
  // Facing of slabs with broad reddish joints, cut round two small windows.
  const windows = [[-54.5, -53.95], [-56.45, -55.9]].map(([a, b]) => ({ a, b, y0: 74.95, y1: 75.62, depth: 0.14, solid: true })), ends = [SOUTH_WALL, -56.45, -55.9, -54.5, -53.95, FRONT], frame = [[ends[0], BASE], [ends[5], BASE], [ends[5], HEAD - 0.13], [ends[0], HEAD - 0.13]];
  const facing = { size: 0.46, joint: 0.055, tones: [0x7d858a, 0x8b9092, 0x707a82, 0x908e82, 0x7f888e].map((c) => color(c).multiplyScalar(2.3)), mortar: color(0x9c7a6a).multiplyScalar(1.7), material: "rock", seed: 4, frame, place: (z, h, y) => [FACE + h, y, z] };
  for (let k = 1; k < ends.length; k++) {
    const [a, b] = [ends[k - 1], ends[k]];
    for (const [low, high] of k % 2 ? [[BASE, HEAD - 0.13]] : [[BASE, 74.95], [75.62, HEAD - 0.13]]) crazyPaving([[a, low], [b, low], [b, high], [a, high]], 0, facing);
  }
  for (const h of windows) {
    const m = (h.a + h.b) / 2;
    side.panel("plaster", h.a, h.b, h.y0, h.y1, 0xc3d6cd, [{ ...h, a: h.a + 0.045, b: h.b - 0.045, y0: h.y0 + 0.045, y1: h.y1 - 0.045 }]);
    glazing(side, h.a + 0.045, h.b - 0.045, h.y0 + 0.045, h.y1 - 0.045, { wood: 0x59483c, depth: 0.12, bar: 0.04, pane: 0x8d9696 });
    side.put("plaster", m, h.y0 - 0.012, 0.012, h.b - h.a + 0.05, 0.024, 0.05, 0xd9ddd6);
  }
  // Cast beam over both walls, old boards between it and the roof.
  plank("plaster", [OLD_EAST - 0.05, HEAD - 0.065, FRONT - 0.05], [FACE + 0.05, HEAD - 0.065, FRONT - 0.05], 0.2, 0.13, CAST);
  plank("plaster", [FACE - 0.05, HEAD - 0.065, FRONT - 0.14], [FACE - 0.05, HEAD - 0.065, SOUTH_WALL], 0.2, 0.13, CAST);
  f.panel("paint", OLD_EAST, FACE + 0.1, HEAD, (x) => Math.max(HEAD, roof(x) - 0.1), 0x2a1f18, [], [OLD_EAST + (77.0 - HEAD) / 0.48]);
  for (let k = 0; k < 4; k++) {
    const y = HEAD + 0.13 + 0.255 * k, end = OLD_EAST + (77.0 - y) / 0.48;
    if (end > OLD_EAST + 0.15) plank("timber", [OLD_EAST, y, FRONT + 0.025], [end, y, FRONT + 0.025], 0.04, 0.25, color([0x9a6a42, 0x7d5638, 0xa87848, 0x8a5c3a][k]).multiplyScalar(1.25));
  }
  // Roof: boards on dark joists, stone slabs, a thin board along the eave.
  const EAVE = FACE + 0.29, [z0, z1] = [SOUTH_WALL + 0.02, FRONT + 0.2], timber = getBuildingContext().batches.timber;
  for (const down of [false, true]) polygonSurface([[OLD_EAST, z0], [EAVE, z0], [EAVE, z1], [OLD_EAST, z1]], timber, color(0x6b5242), (x) => roof(x) - (down ? 0.05 : 0.02), down);
  for (const z of [z0, z1]) plank("timber", [OLD_EAST, roof(OLD_EAST) - 0.035, z], [EAVE, roof(EAVE) - 0.035, z], 0.02, 0.05, 0x8d7a66);
  plank("timber", [EAVE, roof(EAVE) - 0.04, z0], [EAVE, roof(EAVE) - 0.04, z1], 0.022, 0.07, 0xa89c88);
  for (const [k, z] of [-53.1, -54.15, -55.2, -56.2, -57.0].entries()) plank("timber", [FACE - 0.7, roof(FACE - 0.7) - 0.115, z], [EAVE - 0.06, roof(EAVE - 0.06) - 0.115, z], 0.1, 0.12, tones(0x5e4130, k));
  stoneSlabs([[EAVE + 0.03, roof(EAVE + 0.03) - 0.02, z0], [EAVE + 0.03, roof(EAVE + 0.03) - 0.02, z1 + 0.04], [OLD_EAST, roof(OLD_EAST) - 0.02, z1 + 0.04], [OLD_EAST, roof(OLD_EAST) - 0.02, z0]], 0x70767c, { seed: 2 });
  beam("paint", [-95.0, 76.45, -55.75], [-95.0, 76.88, -55.75], 0.06, 0xb9a48c, true);
  // White strip and old boards of the house above it.
  const wall = map.east(OLD_EAST), top = (z) => oldRoof(laneOf(OLD_EAST, z)[0]) - 0.07, BOARDS = 77.8;
  wall.panel("plaster", SOUTH_WALL, ROAD, 76.4, BOARDS, LIME);
  wall.panel("timber", SOUTH_WALL, ROAD - 0.2, BOARDS, top, 0x3a2a20);
  for (let k = 0, n = 19; k < n; k++) {
    const a = mix(SOUTH_WALL + 0.02, ROAD - 0.32, k / n), w = (ROAD - 0.34 - SOUTH_WALL) / n, tone = tones([0x7a4a30, 0x5c3626, 0x8f6440, 0x6a4030, 0x4c3026][(k * 3) % 5], k);
    planks(wall, a, a + w * (0.86 + 0.12 * ((k * 7) % 3) / 2), BOARDS - 0.03 * ((k * 5) % 3), top(a), 0.03 + 0.008 * (k % 3), tone, 1);
  }
  plank("timber", [OLD_EAST + 0.04, BOARDS - 0.06, SOUTH_WALL], [OLD_EAST + 0.04, BOARDS - 0.06, ROAD - 0.25], 0.08, 0.1, 0x4e392b);
  // Meter cabinet on the road: base, door, sloping lid.
  const [x, w, box] = [-95.7, 0.74, 0x9f9c8c], y = ground(x, -52.4), split = y + 0.44, high = y + 1.1;
  f.put("paint", x, (y - 0.1 + split) / 2, 0.15, w, split - y + 0.1, 0.3, box);
  f.put("paint", x, (split + high) / 2 + 0.006, 0.146, w - 0.012, high - split - 0.012, 0.292, box);
  f.put("paint", x, high + 0.012, 0.16, w + 0.03, 0.026, 0.33, 0x96937f);
}

/** Terrace of the annexe, the stair climbing beside it, its landing and the walkway to the doors of the two houses. */
function terrace() {
  const b = GARDEN - 0.03, NOTCH = -56.12, f = map.south(FRONT + 0.03), side = map.east(b), LAST = -66.3;
  f.panel("aged", FACE - 0.2, b, foot(FRONT + 0.15), TERRACE - 0.16, WORN);
  side.panel("aged", SOUTH_WALL, FRONT + 0.03, (z) => ground(b + 0.1, z) - 0.3, TERRACE - 0.16, WORN);
  slab([[b + 0.05, SOUTH_WALL], [b + 0.05, FRONT + 0.1], [FACE - 0.28, FRONT + 0.1], [FACE - 0.28, SOUTH_WALL]], TERRACE, TERRACE - 0.16, CAST, 2);
  // Flight: its soffit follows the steps, it rests on the ground at its foot.
  const axis = (b + OUTER) / 2, START = -52.05, low = ground(axis, START), COUNT = 17, plaster = getBuildingContext().batches.plaster, tone = color(CAST), slope = (LANDING - low) / (NOTCH - START), under = (z) => LANDING + (z - NOTCH) * slope - 0.42, outline = (z0, z1) => [[b, z0], [OUTER, z0], [OUTER, z1], [b, z1]];
  flight({ from: [axis, NOTCH, LANDING], to: [axis, START, low], width: OUTER - b, count: COUNT, base: (s) => Math.max(under(NOTCH + s), ground(axis, NOTCH + s) - 0.2) }, CAST, "plaster", "plaster");
  polygonSurface(outline(NOTCH, -53.6), plaster, tone, (_x, z) => under(z), true);
  // Landing, two steps, walkway: one cast slab in three levels.
  const S1 = -57.05, S2 = -57.33;
  slab([[OUTER, S1], [OUTER, NOTCH], [b, NOTCH], [b, S1]], LANDING, LANDING - 0.2, CAST, 1);
  slab([[b, S1], [OUTER, S1], [OUTER, S2], [b, S2]], LANDING + 0.185, LANDING - 0.02, CAST, 2);
  slab([[GARDEN, S2], [OUTER, S2], [OUTER, LAST], [GARDEN, LAST]], WALK, WALK - 0.15, CAST, 2);
  polygonSurface(outline(NOTCH, S1), plaster, tone, () => LANDING - 0.2, true);
  polygonSurface(outline(S1, S2 - 0.2), plaster, tone, (_x, z) => mix(LANDING - 0.2, WALK - 0.15, (S1 - z) / (S1 - S2 + 0.2)), true);
  polygonSurface(outline(S2 - 0.2, LAST), plaster, tone, () => WALK - 0.15, true);
  map.south(NOTCH).panel("plaster", b, OUTER, LANDING - 0.42, LANDING - 0.2, CAST);
  // Half step from the landing to the terrace.
  slab([[b, SOUTH_WALL + 0.02], [b, NOTCH], [b + 0.28, NOTCH], [b + 0.28, SOUTH_WALL + 0.02]].reverse(), LANDING + 0.15, LANDING, CAST, 3);
  // Pier of rough stones, raking buttress, then solid cast blocks as far as the ground.
  for (const [k, y] of [0, 1, 2, 3, 4, 5].entries()) { const h = (WALK - 0.15 - 70.7) / 6, put = map.east(OUTER - 0.02); put.put("masonry", -58.7 + 0.03 * ((k * 5) % 3 - 1), 70.7 + h * (y + 0.5), -0.16, 0.52 + 0.07 * ((k * 7) % 3), h, 0.34 + 0.05 * ((k * 3) % 2), tones(0x8f9496, k)); }
  map.south(-61.85).panel("plaster", GARDEN, OUTER + 0.25, (x) => ground(x, -61.8) - 0.3, (x) => mix(WALK - 0.15, 71.3, (x - GARDEN) / 1.12), CAST);
  map.north(-62.55).panel("plaster", GARDEN, OUTER + 0.25, (x) => ground(x, -62.6) - 0.3, (x) => mix(WALK - 0.15, 71.3, (x - GARDEN) / 1.12), CAST);
  polygonSurface([[GARDEN, -61.85], [OUTER + 0.25, -61.85], [OUTER + 0.25, -62.55], [GARDEN, -62.55]], plaster, tone, (x) => mix(WALK - 0.15, 71.3, (x - GARDEN) / 1.12));
  const step = (z0, z1, top) => { map.east(OUTER + 0.03).panel("aged", z1, z0, (z) => ground(OUTER, z) - 0.3, top - 0.1, WORN); map.south(z0).panel("aged", GARDEN, OUTER + 0.03, (x) => ground(x, z0) - 0.3, top - 0.1, WORN); slab([[GARDEN, z0], [OUTER + 0.05, z0], [OUTER + 0.05, z1], [GARDEN, z1]], top, top - 0.1, CAST, 3); };
  step(LAST, -68.55, WALK);
  step(-68.55, -71.9, 73.24);
  // Rails: terrace, then stair, landing, steps and walkway.
  const t = FRONT + 0.06, edge = b + 0.02, r = OUTER - 0.05, on = (z) => LANDING + (z - NOTCH) * slope;
  meshRail([place(FACE - 0.18, t, TERRACE), place((FACE + edge) / 2 - 0.05, t, TERRACE), place(edge, t, TERRACE)], RUST);
  meshRail([place(edge, t, TERRACE), place(edge, -54.55, TERRACE), place(edge, NOTCH, TERRACE)], RUST);
  meshRail([place(r, -53.35, on(-53.35)), place(r, -54.75, on(-54.75)), place(r, NOTCH - 0.12, LANDING), place(r, S1, LANDING), place(r, S2 - 0.1, WALK), place(r, -59.45, WALK), place(r, -61.45, WALK), place(r, -63.45, WALK), place(r, -65.45, WALK)], RUST, { height: 1.0 });
}

/** Back of the white and pink houses, on the yard: white plaster, then old boards over rubble, a wide door on its raspberry deck. */
function trackSide() {
  const f = east(EAST), { white: S, north: N } = ENDS, SEAM = 21.7, WHITE_TOP = 79.95, STONES = 78.2, EDGE = 81.45, roof = (t) => (t < LINE ? whiteRoof(EAST) : pinkRoof(EAST)) - 0.06, low = (t) => ground(...plan(EAST + 0.1, t)) - 0.3;
  const PLANK = color(0xa06444).multiplyScalar(1.75), FRESH = color(0xb06a30).multiplyScalar(1.45), DARK = 0x2b1c14, RED = 0xa23a50, DECK = 77.38, OLD = 0x6d5646;
  f.panel("plaster", S - 0.06, SEAM, low, WHITE_TOP, 0xe2e0da);
  f.panel("timber", S - 0.06, SEAM, WHITE_TOP, roof, 0x5f3226);
  for (let k = 0; k < 30; k++) { const t = mix(S + 0.05, SEAM - 0.05, k / 29); f.put("timber", t, (WHITE_TOP + roof(t)) / 2, 0.012, 0.04, roof(t) - WHITE_TOP - 0.02, 0.022, tones(0x57301f, k)); }
  // Openings: loft hatch, window under an old log, small white one, wide door.
  const hatch = { a: 23.15, b: 23.95, y0: 80.45, y1: 81.75, depth: 0.5 }, window = { a: 23.25, b: 24.05, y0: 78.24, y1: 79.2, depth: 0.32 }, small = { a: 27.02, b: 27.65, y0: 80.65, y1: 81.3, depth: 0.3 }, door = { a: 26.95, b: 28.72, y0: DECK + 0.02, y1: 79.45, depth: 0.62, solid: true };
  const openings = [hatch, window, small, door].map((h) => ({ ...h, reveal: h === small ? 0xdfe2e4 : FRESH }));
  f.panel("masonry", SEAM, 26.82, low, STONES, 0xa3a094);
  f.panel("masonry", 28.85, N, low, STONES, 0xa3a094);
  f.panel("masonry", 26.82, 28.85, low, DECK, 0xa3a094);
  f.panel("paint", SEAM, 26.82, STONES, roof, DARK, openings.slice(0, 2), [LINE]);
  f.panel("paint", 26.82, 28.85, DECK, roof, DARK, openings.slice(2));
  f.panel("paint", 28.85, N, STONES, roof, DARK);
  const old = { pitch: 0.2, wear: true, batch: "timber" }, jambs = { a: 26.82, b: 28.85, y0: DECK, y1: 79.72 };
  lappedBoards(f, SEAM, N, STONES - 0.06, () => EDGE + 0.04, PLANK, { ...old, holes: [hatch, window, small, jambs] });
  lappedBoards(f, SEAM, N, EDGE, roof, FRESH, { ...old, out: 0.045, holes: [hatch] });
  planks(f, hatch.a, hatch.b, hatch.y0, hatch.y1, -hatch.depth + 0.03, FRESH, 0.2);
  glazing(f, window.a, window.b, window.y0, window.y1, { wood: 0xe4e2da, bars: [(window.a + window.b) / 2], depth: window.depth - 0.05 });
  f.put("timber", 23.67, 79.33, 0.06, 1.2, 0.24, 0.22, tones(0x7d6a58, 2));
  f.put("paint", (small.a + small.b) / 2, (small.y0 + small.y1) / 2, -small.depth + 0.03, small.b - small.a, small.y1 - small.y0, 0.02, 0xdfe2e4);
  planks(f, door.a, door.b, door.y0, door.y1, -door.depth + 0.03, FRESH, 0.22);
  for (const y of [DECK + 0.3, DECK + 1.1, door.y1 - 0.12]) f.put("timber", (door.a + door.b) / 2 + 0.3, y, -door.depth + 0.065, door.b - door.a - 0.7, 0.12, 0.03, FRESH);
  // White jambs of the door and its flat concrete arch.
  for (const t of [(jambs.a + door.a) / 2, (jambs.b + door.b) / 2]) f.put("aged", t, (DECK + door.y1) / 2, 0.035, door.a - jambs.a, door.y1 - DECK, 0.075, 0xc6c4bc);
  for (const [a, b] of [[jambs.a - 0.06, 27.4], [27.4, 28.27], [28.27, jambs.b + 0.06]]) { const top = (t) => 79.74 - 0.13 * ((t - 27.835) / 1.08) ** 2; plank("aged", f.point(a, (door.y1 + top(a)) / 2, 0.04), f.point(b, (door.y1 + top(b)) / 2, 0.04), 0.09, (top(a) + top(b)) / 2 - door.y1, 0xc6c4bc); }
  // Deck on its posts, guard of raspberry boards.
  const FAR = 31.2, OUT = 1.95, side = south(26.5), front = east(EAST + OUT), joists = [26.62, 27.75, 28.9, 30.05, 31.08], guard = { top: DECK + 1.02, foot: DECK + 0.1, rails: [DECK + 0.25, DECK + 0.82], wide: 0.13, pitch: 0.185, shade: RED, rail: tones(RED, 2), under: DECK - 0.2, d: 0.02 };
  planking(f, 26.5, FAR, DECK, OUT, OLD, { boards: 12, joists, beamShade: 0x5a4638 });
  for (const t of [26.62, 28.9, 31.08]) front.put("timber", t, (DECK - 0.2 + ground(...plan(EAST + OUT, t))) / 2 - 0.1, -0.1, 0.15, DECK - 0.2 - ground(...plan(EAST + OUT, t)) + 0.2, 0.15, tones(0x5a4638, t));
  front.put("timber", (26.5 + FAR) / 2, DECK - 0.3, -0.1, FAR - 26.5, 0.16, 0.13, 0x5a4638);
  const span = (g, a, b) => [g.map(a), g.map(b)].sort((p, q) => p - q), [u0, u1] = span(side, EAST + 0.05, EAST + OUT), [t0, t1] = span(front, 26.5, FAR), end = north(FAR), [v0, v1] = span(end, EAST + 0.05, EAST + OUT);
  boardGuard(side.e, { ...guard, from: u0, to: u1, posts: [u0 + 0.05, u1 - 0.05] });
  boardGuard(front.e, { ...guard, from: t0, to: t1, posts: [t0 + 0.05, mix(t0, t1, 0.33), mix(t0, t1, 0.67), t1 - 0.05] });
  boardGuard(end.e, { ...guard, from: v0, to: v1, posts: [v0 + 0.05, v1 - 0.05] });
  // Rain pipes of the long gutter.
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.055, 0x7c868b, true); }, on = (t, y, d) => f.point(t, y, d), gutter = whiteRoof(EAST + 0.5) - 0.16;
  pipe(on(23.6, gutter, 0.56), on(21.55, 80.7, 0.14), on(21.55, ground(...plan(EAST + 0.15, 21.55)) - 0.05, 0.14));
  pipe(on(32.5, gutter, 0.56), on(31.6, 81.1, 0.14), on(31.6, ground(...plan(EAST + 0.15, 31.6)) - 0.05, 0.14));
}

export function addSaletteRoad() {
  annexe();
  terrace();
  trackSide();
}
