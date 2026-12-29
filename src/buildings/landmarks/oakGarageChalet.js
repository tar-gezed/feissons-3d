// Chalet 76 above the hairpin of the village road (BD TOPO 216583893): white render under a loft of dark red boards, two oak sectional doors on either side of an
// open bay, stair to a covered loggia, two concrete balconies behind sawn boards. Front wall from the panoramas G5ee0bgW and unMr3AMK, solved together on the roof of
// the IGN LiDAR (10 cm between them), west side from KH88v-hj (October 2024). North and east sides by logic. The cars, the plough hung in the loggia, the boxes
// and the firewood along the west wall are left out.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { OAK_YARD, oakGarageAt } from "../../world/oakGarageChalet.js";
import { worn } from "../boardFronts.js";
import { cappedStack, lappedBoards, sawnShape, scallops } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { flight, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides, plankDoor, sawn } from "../planSides.js";
import { beam, object, plank, sawnBoard, segment } from "../primitives.js";
import { skyward, snowStops, tvAerial } from "../roofFittings.js";
import { thuja } from "../thuja.js";
import { castSlab } from "../trough.js";
import { leaf, sash } from "./crossedFarm.js";

const W = -0.42, E = 14.65, S = -0.25, N = -8.9, BAY = 11.9, BACK = -6.5, RIDGE = 5.45, ROOF = { w: -1.65, e: 15.95, n: -10.5, s: 1.08 };
const FLOOR = 40.85, UNDER = 40.67, SPLIT = 43.43, HEAD = 40.38, LOFT = 43.72;
const roof = (u) => 48.72 - (u < RIDGE ? 0.398 * (RIDGE - u) : 0.405 * (u - RIDGE)), under = (u) => roof(u) - 0.13;
const at = (u, v, y) => { const [x, z] = oakGarageAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...oakGarageAt(u, v)) - 0.3;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const WHITE = 0xefe8d9, SLAB = 0xb9b4a8, BOARDS = tone(0x6c4030, 1.45), SHUTTER = tone(0x6e5a42, 1.4), OAK = tone(0xae6c2c, 1.4), RED_OAK = tone(0xa8642c, 1.42), FRAME = tone(0xb06c38, 1.4);
const GUARD = tone(0xc87838, 1.5), LOFT_GUARD = tone(0xb87842, 1.5), BEAM = tone(0x6a3a28, 1.45), SOFFIT = tone(0x7c4a30, 1.4), VERGE = tone(0xa85c38, 1.45), TILES = 0x5a6168, STEEL = 0x3c4346, GUTTER = 0x434b4e;
const f = planSides(oakGarageAt, { across: [-3, 17], along: [-12, 3] });
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.18, ...more }), solid = { solid: true };

/** Garden door or window of oak, its two shutters of upright planks open against the wall. */
function oakWindow(s, h, wide = 0.65) {
  sash(s, h, 2, { shade: FRAME, kick: h.solid ? 0.34 : 0 });
  for (const way of [-1, 1]) {
    const m = (way < 0 ? h.a : h.b) + way * (0.13 + wide / 2), [low, high] = [h.y0 + 0.06, h.y1 + 0.05], w = wide / 5;
    for (let k = 0; k < 5; k++) s.put("timber", m + w * (k - 2), (low + high) / 2, 0.045, w - 0.005, high - low, 0.034, worn(SHUTTER, k * 2.7 + m));
    for (const y of [low + 0.32, high - 0.32]) { s.put("timber", m, y, 0.074, wide - 0.03, 0.1, 0.024, worn(SHUTTER, y + m)); s.put("iron", m - way * 0.12, y, 0.09, wide - 0.26, 0.032, 0.008, 0x2b2a28); }
  }
}

/** Sectional door: four panels in the look of oak, raised fields, panes in the upper one. */
function sectional(s, h, shade) {
  const w = h.b - h.a, rows = 4, high = (h.y1 - h.y0 - 0.02) / rows, m = (h.a + h.b) / 2, d = 0.02 - h.depth, step = (w - 0.1) / 4, rim = shade.clone().multiplyScalar(0.62);
  s.put("paint", m, (h.y0 + h.y1) / 2, d - 0.03, w, h.y1 - h.y0, 0.02, 0x2a1c12);
  for (let row = 0; row < rows; row++) {
    const y = h.y0 + 0.02 + high * (row + 0.5);
    s.put("timber", m, y, d, w - 0.02, high - 0.012, 0.04, worn(shade, row * 1.9 + h.a));
    for (let k = 0; k < 4; k++) {
      const u = h.a + 0.05 + step * (k + 0.5), [a, b] = [step - 0.2, high * 0.46], pane = row === rows - 1;
      for (const way of [-1, 1]) { s.put("timber", u, y + (way * b) / 2, d + 0.026, a, 0.034, 0.018, worn(rim, 11 + k + row)); s.put("timber", u + (way * a) / 2, y, d + 0.026, 0.034, b + 0.034, 0.018, worn(rim, 17 + k + row)); }
      s.put(pane ? "glass" : "timber", u, y, d + 0.023, a - 0.034, b - 0.034, 0.008, pane ? 0x74848c : worn(shade, 23 + k * 3 + row));
    }
  }
}

function garages() {
  const s = f.south(S), entry = opening(0.17, 1.44, OAK_YARD + 0.16, HEAD, solid), one = opening(2.2, 4.79, OAK_YARD, HEAD, solid), bay = opening(5.3, 7.9, OAK_YARD, HEAD, { solid: true, depth: 0.3 }), two = opening(8.33, 11.34, OAK_YARD, HEAD, solid);
  const stair = opening(11.75, 12.8, OAK_YARD, HEAD, { solid: true, depth: 0.12 }), store = opening(12.94, 14.4, OAK_YARD + 0.1, HEAD, solid), low = OAK_YARD - 0.35;
  s.panel("plaster", W, E, low, UNDER, WHITE, [entry, one, bay, two, stair, store]);
  // Grey foot of the pillars and thresholds.
  for (const [a, b] of [[W, 2.2], [4.79, 5.3], [7.9, 8.33], [11.34, 11.75], [12.8, E]]) s.put("aged", (a + b) / 2, OAK_YARD + 0.02, 0.012, b - a, 0.22, 0.03, 0xa3a19a);
  for (const h of [entry, store]) s.put("aged", (h.a + h.b) / 2, h.y0 - 0.1, -0.06, h.b - h.a, 0.2, 0.2, 0x9c9b95);
  for (const h of [one, bay, two, stair]) s.put("aged", (h.a + h.b) / 2, OAK_YARD - 0.085, -0.13, h.b - h.a, 0.2, 0.29, 0x9c9b95);
  const cut = mix(entry.a, entry.b, 0.66);
  sash(s, { ...entry, b: cut }, 1, { shade: FRAME, bars: 4, kick: 0.24 });
  sash(s, { ...entry, a: cut }, 1, { shade: FRAME, bars: 4, kick: 0.24 });
  s.put("timber", mix(entry.a, cut, 0.5), (entry.y0 + entry.y1) / 2 + 0.12, -0.12, 0.03, entry.y1 - entry.y0 - 0.56, 0.03, worn(FRAME, 4));
  s.put("chrome", cut - 0.06, OAK_YARD + 1.2, -0.08, 0.035, 0.24, 0.02, 0xb8bcbc);
  sectional(s, one, OAK);
  sectional(s, two, RED_OAK);
  // Store beside the stair: panes over two plank leaves.
  const middle = (store.a + store.b) / 2, sill = OAK_YARD + 1.68;
  sash(s, { ...store, y0: sill }, 2, { shade: RED_OAK });
  plankDoor(s, { ...store, y1: sill }, RED_OAK, 10);
  s.put("timber", middle, OAK_YARD + 0.9, -0.05, 0.07, 1.54, 0.03, worn(RED_OAK, 3));
  s.put("chrome", middle + 0.09, OAK_YARD + 1.08, -0.05, 0.035, 0.22, 0.02, 0xb8bcbc);

  // Open bay: floor, walls and ceiling in the dark, firewood stacked on its right.
  const [a, b, back] = [bay.a - 0.12, bay.b + 0.12, -5], grey = 0x6f6a60, quad = (y, up, shade) => { const q = skyward([at(a, S, y), at(b, S, y), at(b, back, y), at(a, back, y)]); getBuildingContext().batches.aged.quad(...(up ? q : q.reverse()), color(shade)); };
  f.south(back).panel("aged", a, b, low, UNDER, 0x5a554c);
  f.east(a).panel("aged", back, S, low, UNDER, grey);
  f.west(b).panel("aged", back, S, low, UNDER, grey);
  quad(OAK_YARD + 0.02, true, 0x94908a);
  quad(UNDER - 0.02, false, 0x6a655c);
  logPile(segment(oakGarageAt(b - 0.02, -4.9), oakGarageAt(b - 0.02, -1.4), -1), 0, 3.5, () => OAK_YARD + 0.03, () => OAK_YARD + 1.75, 0.4, 760, 0xb4a084, 0.4);
  s.put("paint", (bay.a + bay.b) / 2, HEAD - 0.06, -0.2, bay.b - bay.a, 0.1, 0.1, 0x53585a);

  // Stair between two walls, up to the loggia.
  f.east(11.72).panel("plaster", -4, S - 0.02, low, UNDER, WHITE);
  f.west(12.84).panel("plaster", -4, S - 0.02, low, UNDER, WHITE);
  const [top, bottom] = [oakGarageAt(12.28, -3.9), oakGarageAt(12.28, -0.5)];
  flight({ from: [...top, FLOOR], to: [...bottom, OAK_YARD], width: 1.1, count: 16, base: OAK_YARD - 0.1, flanks: false }, 0xa8a396);
}

/** Floor above the garages: white front with its three garden doors, loggia at the corner. */
function storey() {
  const s = f.south(S), doors = [opening(1.13, 2.4, FLOOR + 0.03, 43.15, solid), opening(4.46, 5.72, FLOOR + 0.03, 43.15, solid), opening(8.07, 9.57, FLOOR + 0.03, 43.12, solid)];
  s.panel("plaster", W, BAY, UNDER, SPLIT, WHITE, doors);
  for (const h of doors) oakWindow(s, h, h === doors[2] ? 0.72 : 0.65);

  const west = f.west(W), window = opening(-4.62, -3.86, 42.03, 43.2), hatch = opening(-4.7, -4.1, 44.8, 45.5);
  west.panel("plaster", N, S, (v) => foot(W - 0.2, v), SPLIT, WHITE, [window]);
  sash(west, window, 1, { shade: FRAME });
  west.put("aged", -4.24, 42, 0.05, 0.94, 0.07, 0.16, 0xc4c0b6);
  for (let k = 0; k < 6; k++) west.put("timber", -3.75 + 0.128 * k, 42.63, 0.045, 0.123, 1.2, 0.034, worn(SHUTTER, k * 3.1));
  for (const y of [42.35, 42.92]) west.put("timber", -3.43, y, 0.074, 0.74, 0.1, 0.024, worn(SHUTTER, y));
  boarded(west, N, S, () => under(W), [hatch]);
  leaf(west, hatch, SHUTTER, { d: 0.03 });

  const north = f.north(N), rooms = [opening(1.6, 2.6, 42.2, 43.2), opening(7.4, 8.4, 42.2, 43.2)], attic = opening(4.9, 6, 44.9, 46.1);
  north.panel("plaster", W, E, (u) => foot(u, N - 0.2), SPLIT, WHITE, rooms);
  for (const h of rooms) oakWindow(north, h, 0.5);
  boarded(north, W, E, under, [attic], [RIDGE]);
  leaf(north, { ...attic, b: 5.445 }, SHUTTER, { d: 0.03 });
  leaf(north, { ...attic, a: 5.455 }, SHUTTER, { d: 0.03, hinge: -1 });

  const east = f.east(E);
  east.panel("plaster", N, S, (v) => foot(E + 0.2, v), UNDER, WHITE);
  east.panel("plaster", N, BACK, UNDER, SPLIT, WHITE);
  boarded(east, N, BACK, () => under(E));
}

/** Boards from `from` up to the roof, `high(t)`, on their dark backing. */
function boarded(s, a, b, high, holes = [], cuts = [], from = SPLIT) {
  s.panel("paint", a, b, from, high, 0x27150f, holes, cuts);
  lappedBoards(s, a, b, from - 0.03, (t) => high(t) - 0.03, BOARDS, { pitch: 0.108, holes, batch: "timber" });
}

/** Loft: boards of the front with its three closed shutters, covered loggia open to the south and the east. */
function loft() {
  const s = f.south(S), holes = [opening(0.95, 2.32, 44.82, 46.18), opening(4.42, 5.7, LOFT + 0.03, 46.2), opening(8.07, 9.55, 44.77, 46.14)];
  boarded(s, W, BAY, under, holes, [RIDGE]);
  for (const h of holes) {
    const m = (h.a + h.b) / 2;
    leaf(s, { ...h, b: m - 0.004 }, SHUTTER, { d: 0.05 });
    leaf(s, { ...h, a: m + 0.004 }, SHUTTER, { d: 0.05, hinge: -1 });
  }

  // Walls round the loggia; the stair comes up along the west one, the door of the house beyond it.
  const inner = f.east(BAY), door = opening(-5.75, -4.85, FLOOR + 0.02, FLOOR + 2.05, { solid: true, depth: 0.1 });
  boarded(inner, BACK, S, () => under(BAY), [door], [], FLOOR);
  plankDoor(inner, door, OAK, 7);
  boarded(f.south(BACK), BAY, E, under, [], [], FLOOR);
  // Floor round the stairwell, its underside over the store.
  for (const [a, b, n, v] of [[12.84, E, BACK, S], [BAY, 12.84, BACK, -4], [BAY, 12.84, -1.1, S]]) castSlab(at, [[a, n], [b, n], [b, v], [a, v]], () => FLOOR, UNDER, SLAB, 0);
  f.south(-1.1).panel("plaster", 11.72, 12.84, UNDER, FLOOR, WHITE);
  const { batches } = getBuildingContext();
  batches.plaster.quad(...skyward([at(11.72, -1.1, UNDER), at(12.84, -1.1, UNDER), at(12.84, S, UNDER), at(11.72, S, UNDER)]).reverse(), color(WHITE));
  const well = segment(oakGarageAt(12.86, -1.1), oakGarageAt(12.86, -3.95), 1), end = segment(oakGarageAt(12, -1.06), oakGarageAt(12.86, -1.06), 1);
  for (const e of [well, end]) {
    for (const u of [0.03, e.len / 2, e.len - 0.03]) beam("paint", e.at(u, FLOOR), e.at(u, FLOOR + 0.98), 0.035, STEEL);
    for (const h of [0.35, 0.66, 0.98]) beam("paint", e.at(0, FLOOR + h), e.at(e.len, FLOOR + h), h > 0.9 ? 0.035 : 0.016, STEEL);
  }

  // Frame: corner post, wall post, tie beam, braces and strut, plate of the open side.
  const post = (u, v, top, k) => beam("timber", at(u, v, FLOOR), at(u, v, top), 0.17, worn(BEAM, k)), v = -0.42;
  post(14.5, v, 44.86, 1); post(BAY + 0.12, v, 45.9, 2); post(14.5, BACK + 0.12, 44.86, 3);
  const bar = (p, q, w, h, k) => plank("timber", at(...p), at(...q), w, h, worn(BEAM, k));
  bar([BAY, v, 44.62], [14.95, v, 44.62], 0.16, 0.19, 4);
  bar([BAY + 0.05, v, 45.6], [14.1, v, 44.78], 0.15, 0.18, 5);
  bar([14.46, v, 43.75], [13.7, v, 44.55], 0.12, 0.13, 6);
  bar([BAY + 0.16, v, 43.75], [12.75, v, 44.55], 0.12, 0.13, 7);
  bar([14.5, N, 44.84], [14.5, 0.75, 44.84], 0.16, 0.18, 8);
  bar([14.5, v - 0.05, 43.75], [14.5, v - 0.85, 44.75], 0.12, 0.13, 9);
}

/** Boards of the guards: two notches on each side. */
const notched = () => { const half = [[-0.5, -0.5], [-0.27, -0.5], [-0.21, -0.36], [-0.12, -0.45], [0.06, -0.47], [0.13, -0.33], [0.2, -0.47], [0.5, -0.5]]; return sawn(half.map(([y, x]) => [-x, y])); };

/** Sawn boards along plan points, outside on the right, under a thin rail of dark steel on its posts. */
function guard(points, base, shade, seed) {
  const board = notched(), [foot, top, rail] = [base + 0.04, base + 0.88, base + 1.0];
  for (let i = 1; i < points.length; i++) {
    const e = segment(oakGarageAt(...points[i - 1]), oakGarageAt(...points[i]), -1), n = Math.max(1, Math.round(e.len / 0.155)), bays = Math.max(1, Math.round(e.len / 1.6));
    for (let k = 0; k < n; k++) { const [x, , z] = e.at((e.len * (k + 0.5)) / n, 0, 0.028); object(board, "timber", x, (foot + top) / 2, z, 0.132, top - foot, 0.027, e.yaw, worn(shade, seed + k * 3.3 + i)); }
    for (const y of [base + 0.2, base + 0.72]) beam("paint", e.at(0, y, -0.004), e.at(e.len, y, -0.004), 0.012, STEEL, false, 0.04);
    beam("paint", e.at(-0.02, rail, -0.01), e.at(e.len + 0.02, rail, -0.01), 0.045, STEEL, false, 0.03);
    for (let k = i > 1 ? 1 : 0; k <= bays; k++) beam("paint", e.at((e.len * k) / bays, base - 0.02, -0.03), e.at((e.len * k) / bays, rail, -0.03), 0.034, STEEL);
  }
}

function balconies() {
  const { plaster } = getBuildingContext().batches, slab = (a, b, front, top, thick) => {
    castSlab(at, [[b, S], [b, front], [a, front], [a, S]], () => top, top - thick, SLAB, 3);
    plaster.quad(...skyward([at(a, S, top - thick), at(b, S, top - thick), at(b, front, top - thick), at(a, front, top - thick)]).reverse(), color(WHITE));
  };
  slab(-0.38, 14.85, 0.78, FLOOR, FLOOR - UNDER);
  slab(2.82, 7.42, 0.8, LOFT, 0.16);
  guard([[-0.33, S + 0.02], [-0.33, 0.7], [14.8, 0.7], [14.8, S - 0.02]], FLOOR, GUARD, 1);
  guard([[14.6, -0.52], [14.6, BACK + 0.22]], FLOOR, GUARD, 60);
  guard([[2.87, S + 0.07], [2.87, 0.72], [7.37, 0.72], [7.37, S + 0.07]], LOFT, LOFT_GUARD, 90);
}

function covering() {
  const plan = (...points) => points.map((p) => oakGarageAt(...p)), uOf = (x, z) => 0.9396 * (x - 95.8) + 0.3423 * (z - 103.2), vOf = (x, z) => -0.3423 * (x - 95.8) + 0.9396 * (z - 103.2), on = (x, z) => roof(uOf(x, z));
  roofing([[plan([ROOF.w, ROOF.n], [RIDGE, ROOF.n], [RIDGE, ROOF.s], [ROOF.w, ROOF.s]), on, "tiles", TILES], [plan([RIDGE, ROOF.n], [ROOF.e, ROOF.n], [ROOF.e, ROOF.s], [RIDGE, ROOF.s]), on, "tiles", TILES]], ([x, , z]) => [vOf(x, z) / 1.6, uOf(x, z) / 1.6], { fascia: 0x8a4e30, timber: SOFFIT, gutters: GUTTER });
  snowStops((v, u, y) => at(u, v, y), roof, RIDGE, [ROOF.n + 0.3, ROOF.s - 0.3], [-0.8, 0.5, 1.8, 3.1, 9.9, 11.2, 12.5, 13.8, 15.1], 1.05);
  // Verges: overlapping tiles over a board cut in waves.
  const waves = Array.from({ length: 13 }, (_, k) => [0.5 - k / 12, -0.36 - 0.14 * Math.cos((k / 12) * 4 * Math.PI)]), wavy = sawnBoard(sawnShape([[-0.5, 0.5], [0.5, 0.5], ...waves].reverse()));
  for (const [v, out] of [[ROOF.n, -0.035], [ROOF.s, 0.035]]) for (const a of [ROOF.w, ROOF.e]) {
    const n = Math.round(Math.abs(RIDGE - a) / 0.34), p = (k, t) => { const u = mix(a, RIDGE, (k + t) / n); return at(u, v + out, roof(u) - 0.045 + 0.016 * (1 - t)); };
    for (let k = 0; k < n; k++) beam("tiles", p(k, 0), p(k, 1), 0.05, worn(TILES, k), false, 0.17);
    scallops(wavy, at(a, v + out * 0.3, roof(a) - 0.12), at(RIDGE, v + out * 0.3, roof(RIDGE) - 0.12), 0.2, VERGE);
  }
  const n = Math.round((ROOF.s - ROOF.n) / 0.4);
  for (let k = 0; k < n; k++) { const p = (q) => at(RIDGE, mix(ROOF.n, ROOF.s, q / n), roof(RIDGE) + 0.03 + 0.01 * (q - k)); beam("tiles", p(k), p(k + 1), 0.11, worn(TILES, k), true); }
  for (const [v, wall, way] of [[ROOF.s, S, -1], [ROOF.n, N, 1]]) for (const u of [-0.5, 2.4, RIDGE, 8.6, 11.8, 14.5]) plank("timber", at(u, wall, roof(u) - 0.3), at(u, v + 0.32 * way, roof(u) - 0.3), 0.18, 0.24, worn(BEAM, u + v));

  // Two white stacks, three collectors on the east slope, aerial at the front of the ridge.
  const yaw = -Math.atan2(0.3423, 0.9396);
  cappedStack(oakGarageAt(4.1, -4.1), roof(4.1) - 0.6, 49.35, [0.5, 0.5], yaw, 0xe2dccf);
  cappedStack(oakGarageAt(10.1, -8.45), roof(10.1) - 0.6, 48.35, [1.25, 0.6], yaw, 0xe2dccf);
  for (let k = 0; k < 3; k++) {
    const v = -7 + 1.2 * k, p = (u, lift) => at(u, v, roof(u) + lift);
    plank("paint", p(6.85, 0.09), p(8.8, 0.09), 1.16, 0.1, 0x3a4046);
    plank("paint", p(6.91, 0.145), p(8.74, 0.145), 1.06, 0.012, 0x222b36);
  }
  tvAerial(...at(RIDGE, 0.9, roof(RIDGE) + 0.02), 1.5, 0.8);

  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", at(...points[k - 1]), at(...points[k]), 0.045, STEEL, true); };
  pipe([ROOF.w - 0.05, -0.4, roof(ROOF.w) - 0.12], [ROOF.w + 0.1, -0.4, roof(ROOF.w) - 0.35], [W - 0.08, -0.4, roof(ROOF.w) - 1], [W - 0.08, -0.4, foot(W - 0.1, -0.4) + 0.2]);
  pipe([ROOF.e + 0.05, -0.2, roof(ROOF.e) - 0.12], [ROOF.e - 0.05, -0.2, roof(ROOF.e) - 0.3], [E + 0.09, -0.3, roof(ROOF.e) - 0.75], [E + 0.09, -0.3, foot(E + 0.1, -0.3) + 0.2]);
}

export function addOakGarageChalet() {
  garages();
  storey();
  loft();
  balconies();
  covering();
  // Slender conifer at the corner of the garden (G5ee0bgW, oqpeEL-R).
  thuja([112.1, 107.3], 6.8, 0.52, { seed: 76, tip: 0.3, tones: [0x24361a, 0x1f2e15, 0x293c1d, 0x223318] });
}
