// Corner house 68 of the « Montée de la Salette » (plan and sources in world/saletteRow.js), redrawn from the photographs of December 2026: lime render over
// rubble, new larch cladding under the roof, two decks on corbelled beams with their black iron rails, old privy turret on the road, signs of the corner.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { ENDS, LANE, laneAt as plan, laneOf } from "../../world/saletteRow.js";
import { getBuildingContext } from "../context.js";
import { beam, plank, polygonSurface, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { castSlab } from "../trough.js";
import { boarded } from "./bendFarm.js";
import { glazing } from "./rowHouse.js";
import { framed, planks, surround } from "./saletteLane.js";
import { ironRail } from "./saletteRails.js";
import { at, map, oldRoof, OLD_EAST, RIDGE, ROAD, tones, west } from "./saletteRoofs.js";

const LIME = 0xc3b299, SMOOTH = 0xb3a998, STONES = 0xb9aa8f, SCHIST = 0xaca28e, CEMENT = 0xa2a19b, OLD = color(0xb48c58).multiplyScalar(1.35), DARK = 0x241e19;
const LARCH = color(0xc08c3c).multiplyScalar(1.35), LINING = color(0xb88238).multiplyScalar(1.25), DECK = color(0xa8703a).multiplyScalar(1.35), BEARER = color(0x8a5c36).multiplyScalar(1.4), IRON = 0x2b3036, STEEL = 0x3a434b;
/** Foot of the cladding, how far it stands before the wall. */
const CLAD = 77.62, PROUD = 0.13;
/** Upper deck: on the road and at the foot of the lane, one step higher beyond; its depth on the road, on the lane; where it ends. */
const FLOOR = 75.82, STEP = [2.7, 0.17], OUT = [0.93, 0.78], EAST_END = -96.7, NORTH_END = 7.42;
const LOW = 72.88, WEST = plan(LANE, ENDS.south)[0];
const inLane = (x, z) => laneOf(x, z)[0];
/** Place along the lane of the line z on the face at u. */
const crossing = (u, z) => (-53.95 - 0.1425 * u - z) / 0.9898;

/** Limit of two renders, never straight: level at a place of the wall, and the places where it bends. */
const ragged = (level, amount, seed) => (t) => { const k = Math.floor(t * 3), at = (i) => noise(seed + i * 1.7); return level + amount * (mix(at(k), at(k + 1), t * 3 - k) - 0.5); };
const bends = (a, b) => Array.from({ length: Math.floor((b - a) * 3) }, (_, k) => (Math.ceil(a * 3) + k) / 3).filter((t) => t > a && t < b);

/** Opening lined with larch, its dark window at the back under the box of the roller shutter; `sill`: steel sill in place of a threshold. */
function larchOpening(f, h, bars, sill) {
  const middle = (h.a + h.b) / 2, wide = h.b - h.a, high = h.y1 - h.y0, back = h.depth;
  for (const u of [h.a + 0.016, h.b - 0.016]) f.put("timber", u, (h.y0 + h.y1) / 2, 0.012 - back / 2, 0.032, high, back + 0.024, tones(LINING, u));
  f.put("timber", middle, h.y1 - 0.016, 0.012 - back / 2, wide - 0.064, 0.032, back + 0.024, LINING);
  f.put("paint", middle, h.y0 + 0.012, sill ? 0.035 - back / 2 : -back / 2, wide - (sill ? -0.02 : 0.064), 0.024, back + (sill ? 0.07 : 0), sill ? STEEL : 0x5d5148);
  f.put("paint", middle, h.y1 - 0.13, 0.02 - back + 0.1, wide - 0.07, 0.19, 0.2, STEEL);
  glazing(f, h.a + 0.035, h.b - 0.035, h.y0 + 0.024, h.y1 - 0.22, { wood: 0x2d3237, bars, depth: back - 0.04, bar: 0.055 });
}

/** Vertical boards of larch with waney boards over their joints, before a dark wall. `from`, `to` in metres along the edge. */
function cladding(e, from, to, high, seed, holes = []) {
  const width = 0.2, n = Math.max(1, Math.round((to - from) / width));
  boarded(e, from, to, () => CLAD, high, LARCH, { width, seed, spread: 0.3 }, holes);
  for (let k = 0; k <= n; k++) {
    const u = mix(from + 0.05, to - 0.05, k / n), wide = 0.07 + 0.05 * noise(k * 4.1 + seed), foot = CLAD - 0.03 + 0.03 * noise(k * 2.3), top = high(u), tone = color(LARCH).multiplyScalar(0.84 + 0.28 * noise(k * 7.7 + seed));
    const hole = holes.find(([a, b]) => u > a - 0.05 && u < b + 0.05);
    for (const [p, q] of hole ? [[foot, hole[2]], [hole[3], top]] : [[foot, top]]) if (q - p > 0.05) beam("timber", e.at(u, p, 0.066), e.at(u + 0.02 * (noise(k * 3.3) - 0.5), q, 0.066), wide, tone, false, 0.026);
  }
}

/** Squared beam out of the wall and the shorter one that relieves it. */
function corbel(from, to, y, k, size = 0.21) {
  const short = [0, 1, 2].map((i) => mix(from[i], to[i], 0.58));
  plank("timber", [from[0], y - size / 2, from[2]], [to[0], y - size / 2, to[2]], size, size, tones(OLD, k));
  plank("timber", [from[0], y - size * 1.42, from[2]], [short[0], y - size * 1.42, short[2]], size * 0.92, size * 0.84, tones(OLD, k + 3.3));
}

function laneSide() {
  const f = west(LANE), { south: S, cream: N } = ENDS, JOIN = ragged(73.76, 0.12, 3), foot = (t) => ground(...plan(LANE - 0.1, t)) - 0.3, turns = bends(S, N);
  const cellar = { a: 0.32, b: 1.48, y0: 70.72, y1: 72.42, rise: 0.3, arch: "flat", depth: 0.3, solid: true, reveal: 0x9f927e }, vault = { a: 4.2, b: 5.35, y0: 71.62, y1: 73.06, rise: 0.22, arch: "flat", depth: 0.42, solid: true, reveal: 0x8d8372 };
  const recess = { a: 2.5, b: 3.5, y0: 71.62, y1: 73.8, depth: 0.85, solid: false, reveal: 0xa3917f }, lintel = { a: 2.3, b: 3.73, y0: 73.8, y1: 74.0, depth: 0 }, cheeks = [[3.5, 3.6, 73.0], [2.32, 2.5, 73.6]].map(([a, b, y0]) => ({ a, b, y0, y1: 73.8, depth: 0 }));
  const above = (t) => (t > 2.2 && t < 3.8 ? 74.02 : JOIN(t));
  const low = [{ a: -0.28, b: 1.2, y0: 74.02, y1: 75.05, depth: 0.38, reveal: CEMENT }, { a: 4.95, b: 6.2, y0: 74.12, y1: 75.22, depth: 0.38, reveal: CEMENT }], WIDE = [[0.18, 0.13, 0.14, 0.2], [0.22, 0.24, 0.12, 0.22]];
  const blocks = { a: 1.33, b: 1.96, y0: 74.1, y1: 75.0, depth: 0 }, vent = { a: 2.97, b: 3.23, y0: 74.62, y1: 74.8, depth: 0.2, solid: true, reveal: 0x51402f };
  // Smooth lime render below, bare rubble at the north end, older render above.
  f.panel("aged", S, 4.05, foot, above, SMOOTH, [cellar, recess, lintel, ...cheeks], [...turns, 2.21, 2.19, 3.79, 3.81]);
  f.panel("masonry", 4.05, N, foot, above, STONES, [vault], turns);
  f.panel("aged", S, N, above, FLOOR, LIME, [...low.map((h, k) => framed(h, WIDE[k])), blocks, vent], [...turns, 2.21, 2.19, 3.79, 3.81]);
  for (const c of [lintel, ...cheeks]) f.panel("plaster", c.a, c.b, c.y0, c.y1, 0xd6d4cc);
  // Half of the first window is walled up with blocks.
  f.panel("block", blocks.a, blocks.b, blocks.y0, blocks.y1, 0xa9a8a2);
  for (const [k, h] of low.entries()) { surround(f, h, WIDE[k], CEMENT); larchOpening(f, h, [mix(h.a, h.b, 0.3), mix(h.a, h.b, 0.62)], true); }
  const high = [{ a: 0.22, b: 1.8, y0: FLOOR + 0.02, y1: 77.55, depth: 0.36, reveal: CEMENT, solid: true }, { a: 5.1, b: 6.45, y0: FLOOR + STEP[1] + 0.02, y1: 77.56, depth: 0.36, reveal: CEMENT, solid: true }];
  f.panel("limed", S, N, FLOOR, CLAD, STONES, high.map((h) => framed(h, [0.08, 0.08, 0, 0.06])));
  for (const h of high) { surround(f, h, [0.08, 0.08, 0, 0.06], 0xbdb5a3); larchOpening(f, h, [(h.a + h.b) / 2], false); }
  f.panel("paint", S, N, CLAD, oldRoof(LANE) - 0.06, DARK);

  // Walled stair: back of its recess, floor and the two rough steps on the lane.
  west(LANE + 0.85).panel("aged", recess.a, recess.b, recess.y0, recess.y1, 0xa89482);
  const slab = (u0, u1, t0, t1, y, low0, shade) => castSlab((u, t, h) => at(u, t, h), [[u1, t1], [u0, t1], [u0, t0], [u1, t0]], () => y, low0, shade, 3);
  slab(LANE, LANE + 0.85, recess.a, recess.b, recess.y0 + 0.005, recess.y0 - 0.3, 0x9c9486);
  slab(-0.42, LANE, 2.2, 4.12, 71.42, 70.7, 0x9c998f);
  slab(-0.86, -0.42, 1.8, 3.4, 71.2, 70.5, 0x96938a);
  slab(-0.45, LANE + 0.3, 0.05, 1.72, 70.735, 70.2, 0xa9a69c);
  slab(-0.32, LANE, 5.45, 7.1, 72.02, 71.3, 0xa5a297);
  // Doors of new boards, set back under their arches.
  planks(f, cellar.a, cellar.b, cellar.y0, cellar.y1, -0.26, LINING, 0.17);
  for (const y of [71.0, 72.0]) f.put("timber", 0.9, y, -0.226, 1.0, 0.1, 0.028, tones(LINING, y));
  planks(f, vault.a, vault.b, vault.y0, vault.y1, -0.38, LINING, 0.16);
  f.put("paint", 3.1, 74.71, -0.15, 0.26, 0.18, 0.02, 0x4b3829);
  signBoard("monteeSalette", f.e, f.map(-0.62), 72.72, 0.03, { thick: 0.02 });

  // Cladding under the roof, its hatch.
  const face = LANE - PROUD, g = west(face), from = crossing(face, ROAD + PROUD), hatch = [0.8, 1.45, 78.45, 78.95];
  cladding(g.e, g.map(N), g.map(from), () => oldRoof(face) - 0.07, 5, [[g.map(hatch[1]), g.map(hatch[0]), hatch[2], hatch[3]]]);
  g.put("timber", 1.125, hatch[2] - 0.04, 0.05, 0.85, 0.08, 0.06, LARCH);
  plank("timber", at(LANE - PROUD / 2, from, CLAD + 0.02), at(LANE - PROUD / 2, N, CLAD + 0.02), PROUD, 0.03, tones(LARCH, 2));
}

function roadFront() {
  const f = map.south(ROAD), roof = (x) => oldRoof(inLane(x, ROAD)) - 0.06, foot = (x) => ground(x, ROAD + 0.1) - 0.3, BASE = ragged(72.42, 0.2, 9), HIGH = 75.72, turns = bends(WEST, OLD_EAST);
  const slit = { a: -101.82, b: -101.67, y0: 71.8, y1: 72.28, depth: 0.25, solid: true, reveal: 0x4a433b };
  const bay = { a: -100.95, b: -98.5, y0: LOW + 0.02, y1: 74.96, depth: 0.36, solid: true, reveal: CEMENT }, patch = [0.42, 0.2, 0, 0.2];
  f.panel("aged", WEST, -102, foot, BASE, SMOOTH, [], turns);
  f.panel("limed", -102, -99.3, foot, BASE, STONES, [slit], turns);
  f.panel("masonry", -99.3, OLD_EAST, foot, BASE, SCHIST, [], turns);
  f.put("paint", -101.745, 72.04, -0.2, 0.15, 0.48, 0.02, 0x1d1b19);
  f.panel("aged", WEST, OLD_EAST, BASE, HIGH, LIME, [framed(bay, patch)], turns);
  surround(f, bay, patch, CEMENT);
  larchOpening(f, bay, [-100.1, -99.3], false);
  const doors = [{ a: -101.4, b: -100.55, y0: FLOOR + 0.02, y1: 77.45, depth: 0.34, reveal: CEMENT, solid: true }, { a: -99.5, b: -98.6, y0: FLOOR + 0.02, y1: 77.45, depth: 0.34, reveal: CEMENT, solid: true }], rim = [0.05, 0.05, 0, 0.05];
  f.panel("limed", WEST, OLD_EAST, HIGH, CLAD, STONES, doors.map((h) => framed(h, [...rim.slice(0, 2), h.y0 - HIGH, rim[3]])));
  for (const h of doors) { surround(f, h, rim, 0xbdb5a3); f.panel("aged", h.a - 0.05, h.b + 0.05, HIGH, h.y0, LIME); larchOpening(f, h, [], false); }

  // Cladding of the gable on both sides of the ridge, turned back over the old boards of the east side.
  const z = ROAD + PROUD, g = map.south(z), peak = -103.47 + (RIDGE.old + 0.1425 * (z + 53.95)) / 0.9898, high = (u) => oldRoof(inLane(u - 106, z)) - 0.07, west0 = plan(LANE - PROUD, crossing(LANE - PROUD, z))[0], east1 = OLD_EAST + 0.1;
  f.panel("paint", WEST, OLD_EAST, CLAD, roof, DARK, [], [peak]);
  cladding(g.e, g.map(west0), g.map(peak), high, 1);
  cladding(g.e, g.map(peak), g.map(east1), high, 17);
  plank("timber", [west0, CLAD + 0.02, ROAD + PROUD / 2], [east1, CLAD + 0.02, ROAD + PROUD / 2], PROUD, 0.03, tones(LARCH, 4));
  const back = segment([east1 + 0.03, z + 0.05], [east1 - 0.02, ROAD - 0.3], -1);
  for (const [y0, y1, d] of [[CLAD - 0.05, 78.35, 0], [78.35, oldRoof(inLane(east1, ROAD)) - 0.05, 0.012]]) planks({ put: (m, u, y, o, ...size) => beam(m, back.at(u, y - size[1] / 2, d + o), back.at(u, y + size[1] / 2, d + o), size[0], size[3], false, size[2]) }, 0, back.len, y0, y1, 0, LARCH, 0.2);
  return f;
}

/** Decks, corbels and rails; the privy turret between them on the road. */
function decks(f) {
  const edge = (d) => ROAD + d, side = (d) => LANE - d;
  // Lower balcony.
  const [w, e] = [-103.05, -98.0], depth = 0.98;
  for (let k = 0; k < 5; k++) plank("timber", [w, LOW - 0.02, edge(depth * (k + 0.5) / 5)], [e, LOW - 0.02, edge(depth * (k + 0.5) / 5)], depth / 5 - 0.008, 0.04, tones(DECK, k));
  plank("timber", [w, LOW - 0.1, edge(depth - 0.02)], [e, LOW - 0.1, edge(depth - 0.02)], 0.045, 0.12, tones(DECK, 8));
  for (let k = 0; k < 8; k++) { const x = mix(w + 0.05, e - 0.1, k / 7); plank("timber", [x, LOW - 0.1, ROAD], [x, LOW - 0.1, edge(depth - 0.05)], 0.07, 0.12, tones(BEARER, k)); }
  for (const [k, x] of [-102.6, -100.7].entries()) corbel([x, 0, ROAD - 0.05], [x, 0, edge(depth - 0.03)], LOW - 0.16, k + 1);
  const line = edge(depth);
  ironRail([[w, LOW, ROAD + 0.03], [w, LOW, line], [e - 0.02, LOW, line]], IRON, { height: 1.02, inside: [-100, -52.6] });

  // Upper deck, turning round the corner.
  const [dr, dl] = OUT, corner = (d) => { const u = side(d * dl); return plan(u, crossing(u, edge(d * dr))); }, boards = 5, up = FLOOR + STEP[1];
  for (let k = 0; k < boards; k++) {
    const d = (k + 0.5) / boards, [x, z] = corner(d), u = side(d * dl);
    plank("timber", [x, FLOOR - 0.022, z], [EAST_END, FLOOR - 0.022, z], dr / boards - 0.008, 0.044, tones(DECK, k));
    plank("timber", [x, FLOOR - 0.022, z], at(u, STEP[0], FLOOR - 0.022), dl / boards - 0.008, 0.044, tones(DECK, k + 9));
    plank("timber", at(u, STEP[0], up - 0.022), at(u, NORTH_END, up - 0.022), dl / boards - 0.008, 0.044, tones(DECK, k + 5));
  }
  const [cx, cz] = corner(0.985), board = [0.04, 0.17], rim = side(dl * 0.985);
  plank("timber", [cx, FLOOR - 0.1, cz], [EAST_END, FLOOR - 0.1, cz], ...board, tones(DECK, 3));
  plank("timber", [cx, FLOOR - 0.1, cz], at(rim, STEP[0] + 0.02, FLOOR - 0.1), ...board, tones(DECK, 4));
  plank("timber", at(rim, STEP[0], up - 0.12), at(rim, NORTH_END, up - 0.12), 0.04, 0.2, tones(DECK, 6));
  plank("timber", at(LANE, STEP[0], up - 0.12), at(rim, STEP[0], up - 0.12), 0.03, 0.2, tones(DECK, 7));
  for (const [t, y] of [[NORTH_END - 0.02, up]]) plank("timber", at(LANE, t, y - 0.1), at(rim, t, y - 0.1), ...board, tones(DECK, 2));
  plank("timber", [EAST_END - 0.02, FLOOR - 0.1, ROAD], [EAST_END - 0.02, FLOOR - 0.1, cz], ...board, tones(DECK, 1));
  // Bearers under the boards, parallel to the walls.
  for (const d of [0.3, 0.66]) {
    const [x, z] = corner(d), u = side(d * dl);
    plank("timber", [x, FLOOR - 0.105, z], [EAST_END - 0.05, FLOOR - 0.105, z], 0.07, 0.12, tones(BEARER, d));
    plank("timber", [x, FLOOR - 0.105, z], at(u, STEP[0], FLOOR - 0.105), 0.07, 0.12, tones(BEARER, d + 2));
    plank("timber", at(u, STEP[0], up - 0.105), at(u, NORTH_END - 0.05, up - 0.105), 0.07, 0.12, tones(BEARER, d + 4));
  }
  for (const [k, x] of [-101.7, -99.9, -98.6, -97.3].entries()) corbel([x, 0, ROAD - 0.05], [x, 0, edge(dr - 0.08)], FLOOR - 0.165, k + 4);
  for (const [k, t] of [0.52, 2.3, 4.35, 6.75].entries()) corbel(at(LANE + 0.05, t, 0), at(side(dl + 0.02), t, 0), (t > STEP[0] ? up : FLOOR) - 0.165, k + 11);
  const [nx, nz] = plan(LANE, ENDS.south);
  corbel([nx + 0.05, 0, nz - 0.05], [nx - 0.62, 0, nz + 0.72], FLOOR - 0.165, 19);
  const [rx, rz] = corner(1.0), l = side(dl);
  ironRail([[EAST_END, FLOOR, ROAD + 0.03], [EAST_END, FLOOR, rz], [rx, FLOOR, rz], at(l, STEP[0] - 0.02, FLOOR)], IRON, { inside: [-100, -54] });
  ironRail([at(l, STEP[0] + 0.02, up), at(l, NORTH_END, up), at(LANE - 0.03, NORTH_END, up)], IRON, { inside: [-100, -56] });

  // Turret: rough foot, white shaft on a ledge, thin cap, old door on the balcony.
  const [a, b, z, top, ledge] = [-98.0, -96.7, -51.98, 75.02, 72.93], t = map.south(z), base = map.south(z - 0.15), flank = map.west(a), light = { a: -97.45, b: -97.2, y0: 74.35, y1: 74.78, depth: 0.18, solid: true }, door = { a: ROAD + 0.06, b: z - 0.14, y0: LOW + 0.02, y1: 74.7, depth: 0.06, solid: true };
  const TOWER = 0xc6bda9, FOOT = 0xa19c90, joint = ragged(71.35, 0.3, 21), low = (x) => ground(x, z) - 0.3, cuts = bends(-99.1, b - 0.1);
  // The foot is wider than the shaft: under the balcony on one side, low rubble round a niche as far as the annexe on the other.
  const WIDE = -99.1, HEEL = 72.58, SHOULDER = -52.3, head = (x) => (x < a - 0.07 ? HEEL : ledge), niche = { a: -96.62, b: -96.33, y0: 70.72, y1: 71.3, depth: 0.3, solid: true, reveal: 0x5c564c };
  base.panel("masonry", WIDE, b - 0.1, low, joint, SCHIST, [], cuts);
  base.panel("aged", WIDE, b - 0.1, joint, head, FOOT, [], [...cuts, a - 0.071, a - 0.069]);
  for (const [w0, way, top0] of [[WIDE, "west", HEEL], [b - 0.1, "east", ledge]]) { map[way](w0).panel("masonry", ROAD, z - 0.15, () => ground(w0, z) - 0.3, joint(w0), SCHIST); map[way](w0).panel("aged", ROAD, z - 0.15, joint(w0), top0, FOOT); }
  map.west(a - 0.07).panel("aged", ROAD, z - 0.15, HEEL, ledge, FOOT);
  polygonSurface([[WIDE, ROAD], [a - 0.07, ROAD], [a - 0.07, z - 0.15], [WIDE, z - 0.15]], getBuildingContext().batches.aged, color(FOOT), () => HEEL);
  const heel = map.south(SHOULDER), sloping = (x) => mix(71.62, 71.42, (x - b + 0.1) / (OLD_EAST - b + 0.1));
  heel.panel("masonry", b - 0.1, OLD_EAST, (x) => ground(x, SHOULDER) - 0.3, sloping, SCHIST, [niche]);
  map.east(OLD_EAST).panel("masonry", -52.88, SHOULDER, () => ground(OLD_EAST, SHOULDER) - 0.3, sloping(OLD_EAST), SCHIST);
  heel.put("paint", -96.475, 71.01, -0.24, 0.29, 0.58, 0.02, 0x1d1b19);
  polygonSurface([[b - 0.1, ROAD], [OLD_EAST, ROAD], [OLD_EAST, SHOULDER], [b - 0.1, SHOULDER]], getBuildingContext().batches.aged, color(FOOT), sloping);
  castSlab((x, v, y) => [x, y, v], [[b + 0.02, ROAD], [b + 0.02, z + 0.02], [a - 0.08, z + 0.02], [a - 0.08, ROAD]], () => ledge + 0.05, ledge, 0xa9a69c, 3);
  t.panel("aged", a, b, ledge + 0.05, top, TOWER, [light]);
  t.put("paint", -97.325, 74.565, -0.15, 0.25, 0.43, 0.02, 0x1b1a19);
  flank.panel("aged", ROAD, z, ledge + 0.05, top, TOWER, [door]);
  planks(flank, door.a, door.b, door.y0, door.y1, -0.04, 0x6a4c38, 0.19);
  flank.put("timber", (door.a + door.b) / 2, 74.45, -0.006, 0.8, 0.06, 0.024, 0x8a6a4c);
  map.east(b).panel("aged", ROAD, z, ledge + 0.05, top, TOWER);
  castSlab((x, v, y) => [x, y, v], [[b + 0.03, ROAD], [b + 0.03, z + 0.08], [a - 0.24, z + 0.08], [a - 0.24, ROAD]], () => top + 0.1, top, 0xc3bca8, 3);

  // Two cast steps along the road front.
  for (const [x0, x1, front, y, lowest] of [[-102.6, -99.5, -52.55, 70.95, 70.3], [-102.75, -98.95, -52.1, 70.55, 69.9]]) castSlab((x, v, h) => [x, h, v], [[x1, ROAD], [x1, front], [x0, front], [x0, ROAD]], () => y, lowest, 0xadaca6, 3);
  signBoard("rueCarroz", f.e, f.map(-102.85), 72.45, 0.03, { thick: 0.02 });
  const [px, pz] = [-103.16, -52.5], sign = segment([px - 0.5, pz], [px + 0.5, pz], -1), soil = ground(px, pz);
  beam("paint", [px, soil - 0.1, pz], [px, 72.44, pz], 0.03, 0x9aa0a2, true);
  signBoard("noEntryRoad", sign, 0.5, 72.2, 0.05, { thick: 0.012, rear: 0x9aa0a2 });
  signBoard("saufDesserte", sign, 0.5, 71.87, 0.05, { thick: 0.012, rear: 0x9aa0a2 });
}

export function addSaletteCorner() {
  laneSide();
  decks(roadFront());
}

