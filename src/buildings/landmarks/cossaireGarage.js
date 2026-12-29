// Garage 58 (BD TOPO 2223236621), Montée du Cossaire: two doors on its yard under a deep eave, front of old red boards on the lane with a glazed gable, dry wall of
// flat stones and its rail, rendered wall that holds the yard of 49. Panoramas LazO7PyS, KVqp8KBO, MMMds5oJ (yard), jbYfT3cI, b4DaA_LM, l5l04WEE (lane), October 2024,
// on the IGN LiDAR and the Savoie PCRS. The basket and the pots of the two shelves are left out.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { alongLine, BANK, bankTop, cossaireAt, cossairePlan, FLOOR, LOW_WALL, lowTop } from "../../world/cossaireGarage.js";
import { lying, worn } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { plankDoor, planSides } from "../planSides.js";
import { beam, plank, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { steelSheets } from "../steelSheets.js";
import { renderedWall, rubbleWall, squaredRubble } from "../stonework.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

const E = 5.23, NORTH = -5.87, BACK = -7.8, RIDGE = 2.6, HEAD = 61.83, TIE = 61.92, SILL = 59.86;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const BOARDS = tone(0x9a4c2a, 1.5), OAK = tone(0xb0683c, 1.5), WARM = tone(0x9c5e32, 1.15), PALE = tone(0xc0ab8c, 1.4), DOOR = tone(0xb07c50, 1.45), SOFFIT = tone(0x8a4a2a, 1.5), GREY = tone(0xa39b8c, 1.45), STEEL_DOOR = 0x2e211c;
const SHEET = 0x384247, RIB = 0x465156, VERGE = 0x66706c, PIPE = 0x7c8584, CEMENT = 0xb9b4a6;
const roof = (u) => 63.72 - 0.492 * Math.abs(u - RIDGE), under = (u) => roof(u) - 0.13;
const at = (u, v, y) => { const [x, z] = cossaireAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...cossaireAt(u, v));
const f = planSides(cossaireAt, { across: [-1, 6], along: [-8.2, 1] }), front = f.south(0), court = f.west(0);

/** Dark, still glass of the gable: the texture of the panes shows curtains elsewhere on its sheet. */
function pane(s, corners, d) {
  const p = corners.map(([t, y]) => s.point(t, y, d)), uv = [[1.1, 0], [1.9, 0], [1.9, 0.8], [1.1, 0.8]], e = s.e, turn = e.normal[0] * e.along[1] - e.normal[1] * e.along[0] < 0;
  getBuildingContext().batches.glass.quad(...(turn ? p : p.reverse()), color(0x3a444a), turn ? uv : uv.reverse());
}

function streetFront() {
  const s = front, door = { a: 1.17, b: 1.89, y0: SILL + 0.06, y1: 61.3, depth: 0.11, solid: true, reveal: OAK }, window = { a: 3.42, b: 3.97, y0: 60.52, y1: 61.4, depth: 0.14, reveal: OAK }, holes = [door, window];
  s.panel("aged", 0, E, FLOOR - 0.5, SILL, CEMENT);
  s.panel("plaster", 0, E, SILL, TIE + 0.1, 0x2a1c15, holes);
  lying(s, 0.2, E - 0.24, SILL, TIE + 0.02, holes, (y) => worn(BOARDS, y * 7.3, 0.55), { high: 0.135, seed: 58 });
  // Corner posts, tie beam, king post and rafters of the gable.
  for (const t of [0.1, E - 0.12]) s.put("timber", t, (SILL + TIE) / 2, 0.03, 0.22, TIE - SILL, 0.1, worn(OAK, t, 0.2));
  plank("timber", s.point(-0.05, 62.03, 0.06), s.point(E + 0.05, 62.03, 0.06), 0.17, 0.2, worn(OAK, 4, 0.2));
  s.put("timber", RIDGE, 62.72, 0.05, 0.25, 1.2, 0.15, worn(OAK, 9, 0.2));
  const glazing = [[1.3, 1.62], [3.9, 3.62]].map(([low, high]) => [[low, 62.12], [RIDGE, 62.12], [RIDGE, 62.98], [high, 62.57]]);
  for (const corners of glazing) pane(s, corners[0][0] < RIDGE ? corners : [corners[1], corners[0], corners[3], corners[2]], -0.04);
  // Boards round the panes, cut along them and under the roof.
  const rows = 11, first = 62.1, step = (under(RIDGE) - first) / rows, edge = (y) => RIDGE - (63.59 - y) / 0.492, slant = (y) => (y < 62.57 ? mix(1.3, 1.62, (y - 62.12) / 0.45) : y < 62.98 ? mix(1.62, RIDGE, (y - 62.57) / 0.41) : RIDGE);
  const { timber } = getBuildingContext().batches, { normal, along } = s.e, turned = normal[0] * along[1] - normal[1] * along[0] < 0;
  for (let k = 0; k < rows; k++) for (const way of [-1, 1]) {
    const [y0, y1] = [first + step * k, first + step * (k + 1) - 0.006], place = (t) => (way < 0 ? t : 2 * RIDGE - t), four = [[edge(y0), y0], [slant(y0), y0], [slant(y1), y1], [edge(y1), y1]].map(([t, y]) => s.point(place(t), y, 0.012)), uv = [[0, 0], [0, 1], [0.13, 1], [0.13, 0]].map(([a, b]) => [a + k * 0.13, b * 1.1 + way]);
    const straight = turned === way < 0;
    timber.quad(...(straight ? four : four.reverse()), worn(BOARDS, k * 1.7 + way, 0.5), straight ? uv : uv.reverse());
  }
  for (const way of [-1, 1]) {
    const p = (d) => RIDGE + way * d;
    plank("timber", s.point(p(0), 63.1, 0.04), s.point(p(1.75), 62.25, 0.04), 0.13, 0.17, worn(OAK, way + 3, 0.2));
    beam("timber", s.point(p(way < 0 ? 1.32 : 1.3), 62.1, 0.045), s.point(p(0.98), 62.6, 0.045), 0.11, worn(OAK, way + 5, 0.2));
  }
  for (const [a, y0, b, y1] of [[0.2, 60.46, 1.04, 61.94], [E - 0.24, 60.6, 4.42, 61.94]]) beam("timber", s.point(a, y0, 0.05), s.point(b, y1, 0.05), 0.12, worn(OAK, a, 0.2), false, 0.06);
  // Plank door between a bleached post, a red one and their bleached lintel.
  plankDoor(s, door, DOOR, 5);
  for (const [t, y, w, h, shade] of [[door.a - 0.05, 60.6, 0.1, 1.48, PALE], [door.b + 0.05, 60.6, 0.1, 1.48, OAK], [1.53, 61.4, 1.16, 0.15, PALE], [1.5, SILL + 0.03, 1.3, 0.09, OAK]]) s.put("timber", t, y, 0.045, w, h, 0.07, worn(shade, t * 5, 0.15));
  s.put("iron", door.a + 0.12, 60.62, -0.04, 0.025, 0.2, 0.03, 0x2c2a28);
  sash(s, window, 2, { shade: DOOR, bars: 2, pane: 0x3c464c });
  for (const [t, y, w, h] of [[window.a - 0.05, 60.96, 0.1, 0.9], [window.b + 0.05, 60.96, 0.1, 0.9], [(window.a + window.b) / 2, 61.47, 0.86, 0.1], [(window.a + window.b) / 2, 60.46, 0.92, 0.1]]) s.put("timber", t, y, 0.045, w, h, 0.07, worn(DOOR, t * 3 + y, 0.15));
  for (const t of [3.6, 3.79]) beam("iron", s.point(t, window.y0, 0.025), s.point(t, window.y1, 0.025), 0.008, 0x2c2a28, true);
  // Old tools hung on the boards: fork, end of a rack, scythe.
  const stick = (a, y0, b, y1, r = 0.014, shade = PALE) => beam("timber", s.point(a, y0, 0.1), s.point(b, y1, 0.1), r, shade, true);
  stick(0.42, 60.62, 0.72, 61.6); stick(0.72, 61.6, 0.68, 61.84, 0.007); stick(0.72, 61.6, 0.78, 61.86, 0.007); stick(0.72, 61.6, 0.86, 61.84, 0.007);
  stick(2.52, 60.46, 2.62, 61.5, 0.022); stick(2.7, 60.5, 2.9, 61.5, 0.028);
  for (const h of [0.2, 0.42, 0.64, 0.86]) stick(2.52 + 0.1 * h, 60.46 + 1.04 * h, 2.7 + 0.2 * h, 60.5 + h, 0.009);
  stick(4.62, 60.5, 4.82, 61.56, 0.016); stick(4.72, 60.98, 4.88, 61.06, 0.01); stick(4.48, 60.52, 4.76, 60.44, 0.018);
}

/** Yard side: two equal doors of four sections, head beam, posts; boards on the other sides. */
function yardFront() {
  const s = court, doors = [[-5.6, -3.12], [-2.78, -0.3]].map(([a, b]) => ({ a, b, y0: FLOOR + 0.01, y1: HEAD, depth: 0.16, solid: true, reveal: OAK }));
  s.panel("aged", NORTH, 0, FLOOR - 0.5, FLOOR - 0.02, CEMENT);
  s.panel("plaster", NORTH, 0, FLOOR - 0.02, roof(0) - 0.13, 0x2a1c15, doors);
  for (const [n, { a, b }] of doors.entries()) {
    const rise = (HEAD - FLOOR - 0.03) / 4, m = (a + b) / 2;
    for (let k = 0; k < 4; k++) {
      const y = FLOOR + 0.03 + rise * (k + 0.5);
      s.put("paint", m, y, -0.13, b - a, rise - 0.012, 0.04, tone(STEEL_DOOR, 0.97 + 0.06 * noise(k * 3.1 + n)));
      s.put("paint", m, y + rise / 2, -0.14, b - a, 0.014, 0.03, 0x2a1d18);
    }
  }
  for (const [t, w] of [[-5.74, 0.26], [-2.95, 0.34], [-0.14, 0.27]]) s.put("timber", t, (FLOOR + HEAD) / 2 + 0.02, 0.03, w, HEAD - FLOOR - 0.02, 0.18, worn(WARM, t * 3, 0.25));
  for (const [a, b] of [[NORTH - 0.03, -2.95], [-2.95, 0.0]]) s.put("timber", (a + b) / 2, HEAD + 0.15, 0.03, b - a - 0.006, 0.3, 0.2, worn(OAK, a, 0.25));
  beam("timber", at(-0.02, NORTH - 0.05, 61.25), at(-0.02, NORTH - 0.92, 62.12), 0.13, worn(OAK, 6));
  const north = f.north(NORTH), east = f.east(E);
  for (const [side, a, b, top, cuts] of [[north, 0, E, under, [RIDGE]], [east, BACK, 0, roof(E) - 0.13, []]]) {
    side.panel("aged", a, b, (t) => Math.min(FLOOR, side === east ? soil(E + 0.4, t) : FLOOR) - 0.4, FLOOR + 0.1, CEMENT);
    side.panel("plaster", a, b, FLOOR + 0.1, top, 0x2a1c15, [], cuts);
    lying(side, a, b, FLOOR + 0.1, top, [], (y) => worn(BOARDS, y * 5.1, 0.45), { high: 0.17, seed: 5 });
  }
  castSlab(at, [[-0.42, BACK], [E, BACK], [E, 0.06], [-0.42, 0.06]], () => FLOOR, FLOOR - 0.3, 0xb3aea1);
}

function covering() {
  const [west, east, north, south] = [-0.74, 5.94, BACK - 0.05, 0.8], plan = (...points) => points.map((p) => cossaireAt(...p)), on = (x, z) => roof(cossairePlan(x, z)[0]), long = south - north;
  roofing([[plan([west, north], [RIDGE, north], [RIDGE, south], [west, south]), on, "paint", SHEET], [plan([RIDGE, north], [east, north], [east, south], [RIDGE, south]), on, "paint", SHEET]],
    ([x, , z]) => cossairePlan(x, z).map((k) => k / 1.6).reverse(), { fascia: VERGE, timber: SOFFIT });
  const place = (way) => (d, t, h) => at(RIDGE + way * d, north + t, roof(RIDGE + d) + h), { paint } = getBuildingContext().batches;
  for (const way of [-1, 1]) {
    steelSheets(place(way), () => east - RIDGE, 0, long, { cap: RIB, stops: 0.92, turned: way > 0 });
    const p = place(way), cap = [p(0, 0, 0.055), p(0, long, 0.055), p(0.17, long, 0.055), p(0.17, 0, 0.055)];
    const up = (cap[1][2] - cap[0][2]) * (cap[2][0] - cap[0][0]) - (cap[1][0] - cap[0][0]) * (cap[2][2] - cap[0][2]) > 0;
    paint.quad(...(up ? cap : cap.reverse()), color(VERGE), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    // Folded flashing of the verges, wide on the lane.
    for (const [v, tall] of [[south + 0.014, 0.21], [north - 0.014, 0.15]]) plank("paint", at(RIDGE, v, roof(RIDGE) + 0.05 - tall / 2), at(way < 0 ? west : east, v, roof(east) + 0.05 - tall / 2), 0.02, tall, VERGE);
  }
  // Round purlins out to the verge; those of the walls and of the ridge on their struts.
  for (const [k, u] of [0.05, 1.34, RIDGE, 3.87, 5.17].entries()) {
    const y = roof(u) - 0.25, shade = worn(OAK, k * 3, 0.25);
    beam("timber", at(u, -0.1, y), at(u, south - 0.12, y), 0.095, shade, true);
    if (k % 2 === 0) beam("timber", at(u, 0.05, y - 0.62), at(u, 0.52, y - 0.08), 0.11, shade);
    if (!k) beam("timber", at(u, NORTH, y), at(u, BACK + 0.1, y), 0.095, shade, true);
  }
  for (const [eave, wall, way] of [[west, 0, -1], [east, E, 1]]) {
    const y = roof(east) - 0.1, d = wall + way * 0.09, steps = [[eave + way * 0.05, 0.42, y], [eave - way * 0.08, 0.36, y - 0.16], [d, 0.06, y - 0.5], [d, 0.06, FLOOR + 0.02]];
    for (let k = 1; k < steps.length; k++) beam("paint", at(...steps[k - 1]), at(...steps[k]), 0.045, PIPE, true);
  }
}

/** Rail on a wall: square posts, two planks on the side `way`. `places`: metres of the posts along the edge. */
function rail(e, places, top, way, seed) {
  for (const t of places) beam("timber", e.at(t, top(t) - 0.02, 0), e.at(t, top(t) + 0.98, 0), 0.1, worn(GREY, t + seed, 0.2));
  const [a, b] = [places[0] - 0.12, places.at(-1) + 0.12];
  for (const h of [0.46, 0.88]) plank("timber", e.at(a, top(a) + h, 0.072 * way), e.at(b, top(b) + h, 0.072 * way), 0.045, 0.16, worn(GREY, h * 9 + seed, 0.2));
}

/** Dry wall of flat pale stones under its slabs, the rail of the yard on it. */
function lowWall() {
  const [a, b, c] = LOW_WALL, legs = [segment(a, b, 1), segment(b, c, 1)], lengths = legs.map((e) => e.len), long = lengths[0] + lengths[1], half = 0.2;
  const out = legs.map(({ along }) => [-along[1], along[0]]), mid = [out[0][0] + out[1][0], out[0][1] + out[1][1]], reach = 2 / (mid[0] ** 2 + mid[1] ** 2);
  // Point `s` metres along the wall, `d` in front of its middle; the outer corner opens like a mitre.
  const spot = (s, d) => {
    const k = s < lengths[0] ? 0 : 1, t = k ? (s - lengths[0]) / lengths[1] : s / lengths[0], [p, q] = [LOW_WALL[k], LOW_WALL[k + 1]], ends = [k ? mid.map((m) => m * reach) : out[0], k ? out[1] : mid.map((m) => m * reach)];
    return [0, 1].map((i) => mix(p[i] + ends[0][i] * d, q[i] + ends[1][i] * d, t));
  };
  const tones = [0xd6ccba, 0xbdb5a6, 0x9c9a94, 0xddd0b8, 0x8c8a86, 0xc8bfae].map((k) => tone(k, 2)), foot = (s) => ground(...spot(s, half + 0.12)) - 0.12;
  renderedWall(LOW_WALL, { width: 2 * half - 0.05, topAt: (x, z) => lowTop(alongLine(LOW_WALL, x, z)) - 0.05, shade: 0x8f8a7e, base: (x, z) => lowTop(alongLine(LOW_WALL, x, z)) - 1.2 });
  squaredRubble({ length: long, low: (s) => foot(s) - lowTop(s), high: -0.05, place: (s, y, d) => { const [x, z] = spot(s, half - 0.02 + d); return [x, lowTop(s) + y, z]; }, tones, mortar: tone(0x9a9384, 1.6), module: [0.15, 0.054], joint: 0.01, seed: 58 });
  const n = Math.round(long / 0.72), cut = (k) => (k === 0 ? 0 : k === n ? long : (long * (k + 0.4 * (noise(k * 5.3) - 0.5))) / n);
  for (let k = 0; k < n; k++) {
    const [s, t] = [cut(k) + 0.006, cut(k + 1) - 0.006], lift = 0.012 * noise(k * 2.9), over = 0.03 + 0.03 * noise(k * 4.7);
    for (const [p, q] of s < lengths[0] && t > lengths[0] ? [[s, lengths[0]], [lengths[0], t]] : [[s, t]]) {
      castSlab((u, d, y) => { const [x, z] = spot(Math.min(u, long), d); return [x, y, z]; }, [[p, -half - 0.01], [q, -half - 0.01], [q, half + over], [p, half + over]], (u) => lowTop(u) + lift, lowTop((s + t) / 2) - 0.06, tone(0xb7b3a8, 0.95 + 0.14 * noise(k * 7.1)));
    }
  }
  rail(legs[0], [1.45, 3.1, lengths[0] - 0.12], lowTop, 1, 1);
  rail(legs[1], [0.12, 1.35, 2.6], (t) => lowTop(lengths[0] + t), 1, 2);
}

/** Rendered wall that holds the yard of 49, a few of its stones left bare, its rail; short dry wall as far as the post of the gate. */
function bankWall() {
  const top = (x, z) => bankTop(alongLine(BANK, x, z)), half = 0.18, tones = [0x9aa0a0, 0x8e9698, 0xb0a48c, 0xa3a59e], { rock } = getBuildingContext().batches;
  renderedWall(BANK, { width: 2 * half, topAt: (x, z) => top(x, z) - 0.09, shade: 0xdcd6c6, base: (x, z) => ground(x + 0.25, z + 0.4) - 0.35 });
  renderedWall(BANK, { width: 0.44, topAt: top, shade: 0xaaa79c, base: (x, z) => top(x, z) - 0.09 });
  let run = 0;
  for (let k = 1; k < BANK.length; k++) {
    const e = segment(BANK[k - 1], BANK[k], 1), way = e.normal[1] > 0 ? 1 : -1, start = run, level = (t) => bankTop(start + t), stones = Math.round(e.len / 0.85);
    for (let i = 0; i < stones; i++) {
      const t = 0.35 + (e.len - 0.7) * noise(i * 6.1 + k * 3.3), [gx, , gz] = e.at(t, 0, way * 0.4), foot = ground(gx, gz), y = mix(foot + 0.3, level(t) - 0.35, noise(i * 9.7 + k)), w = 0.13 + 0.12 * noise(i * 4.3 + k), h = 0.09 + 0.08 * noise(i * 2.3 + k);
      if (k === 3 && t > 7.5) continue;
      const rim = Array.from({ length: 7 }, (_, j) => { const angle = (j / 7) * Math.PI * 2 + 0.3, r = (0.95 + 0.25 * noise(i * 7 + j * 3.1)) / Math.max(Math.abs(Math.cos(angle)), Math.abs(Math.sin(angle)), 0.8); return e.at(t + Math.cos(angle) * w * r, y + Math.sin(angle) * h * r, way * (half + 0.001)); }), heart = e.at(t, y, way * (half + 0.012)), shade = tone(tones[i % 4], 1.35);
      const flip = (e.along[0] * e.normal[1] - e.along[1] * e.normal[0]) * way > 0;
      for (let j = 0; j < 7; j++) { const [p, q] = [rim[j], rim[(j + 1) % 7]]; rock.tri(...(flip ? [heart, p, q] : [heart, q, p]), shade, [[0.5, 0.5], [j / 7, 0], [(j + 1) / 7, 0]]); }
    }
    const last = k === 3 ? 7.9 : e.len - 0.1, posts = Math.max(1, Math.round((last - 0.1) / 2.1));
    rail(e, Array.from({ length: posts + 1 }, (_, i) => mix(0.1, last, i / posts)), level, -way, k + 4);
    run += e.len;
  }
  rubbleWall([[-81.95, -1.55], [-82.42, -1.02]], { width: 0.3, shade: 0xa5a49c, cap: 0xaeaba0, seed: 61, topAt: () => 61.7 });
}

/** Sign of the lane on its tube, on the bank below the front. */
function laneSign() {
  const e = segment([-64.32, 11.46], [-63.88, 11.54], -1), t = e.len / 2, foot = ground(...e.at(t, 0, 0).filter((_, i) => i !== 1));
  beam("paint", e.at(t, foot - 0.1, 0), e.at(t, foot + 1.22, 0), 0.03, 0x8f9694, true);
  signBoard("monteeCossaire", e, t, foot + 1.06, 0.052, { thick: 0.02, rear: 0x6b3a26 });
}

export function addCossaireGarage() {
  streetFront();
  yardFront();
  covering();
  lowWall();
  bankWall();
  laneSign();
}
