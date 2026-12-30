// House 34 with its small wing 124 (BD TOPO 216583873, 216583872): grey roughcast under an attic of upright boards, wide roof of steel sheets, balcony with elbowed
// balusters that turns into a terrace, attic carried over it on an oblique ceiling. Panoramas ZxNbo37T, qaVZiYFc, XBkEpvUT, fstc6S1Q, solved together, V7bDQ-18 and
// lpFhiXJF (October 2024), on the IGN LiDAR and the Savoie PCRS. The back and the wing, which no picture shows, are drawn by logic; car and pole are left out.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { PASSAGE, drivewayAt } from "../../world/drivewayHouse.js";
import { ground } from "../../world/grids.js";
import { rod } from "../bentRod.js";
import { worn } from "../boardFronts.js";
import { cappedStack, lappedBoards } from "../chaletJoinery.js";
import { climber } from "../facades/helpers.js";
import { getBuildingContext } from "../context.js";
import { wallQuad } from "../openings.js";
import { facing } from "../paving.js";
import { planSides } from "../planSides.js";
import { plantFlower } from "../planting.js";
import { beam, box, object, plank, profile, sawnBoard, segment } from "../primitives.js";
import { skyward, tvAerial } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { sash } from "./crossedFarm.js";

const C = 0.854, D = 0.5202, W = 0.17, E = 10.78, HANG = 11.85, WING = 12.34, N = 9.2, RIDGE = 5.9, WEST = -1.45, EAST = 13.7, FAR = 15.85, SOUTH = -1.35, STEP = 4.35, NORTH = 9.85;
const SILL = 45.04, DECK = 47.95, SPLIT = 50.62, PLINTH = 46.14;
const plan = drivewayAt, at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; }, soil = (u, v) => ground(...plan(u, v));
const tone = (hex, k) => color(hex).multiplyScalar(k), roof = (u) => 54.12 - 0.31 * Math.abs(u - RIDGE), under = (u) => roof(u) - 0.15;
const GREY = 0xa09f96, WHITE = 0xefe6d2, SLAB = 0xc9c3b4, SHEET = 0x6b777b, RIB = 0x77848a, GUTTER = 0x6a7375;
const BOARDS = tone(0x704c30, 1.55), OAK = tone(0xb06a34, 1.55), RAIL = tone(0x967040, 1.55), DOOR = tone(0x9c5a30, 1.45), SOFFIT = tone(0x6a4230, 1.4), OCHRE = tone(0xc08a50, 1.5);
const f = planSides(plan, { across: [0, 16], along: [N, 0] });

/** Wall of upright boards laid over their joints, on a dark backing. */
function attic(s, a, b, low, high, holes = [], cuts = []) {
  s.panel("paint", a, b, low, high, 0x241a14, holes, cuts);
  lappedBoards(s, a, b, low - 0.03, typeof high === "function" ? high : () => high, BOARDS, { pitch: 0.155, holes, batch: "timber" });
}

/** Casing of light wood in an opening, with its shutters folded back against the jambs. */
function cased(s, h, floor = false) {
  const y = (h.y0 + h.y1) / 2, tall = h.y1 - h.y0;
  sash(s, h, 2, { shade: OAK, kick: floor ? 0.12 : 0 });
  for (const [u, way] of [[h.a, 1], [h.b, -1]]) for (const k of [0, 1]) s.put("timber", u + way * (0.022 + 0.034 * k), y, -0.04 - 0.012 * k, 0.026, tall - 0.03, 0.24, worn(OAK, u + k, 0.12));
  for (const u of [h.a - 0.03, h.b + 0.03]) s.put("timber", u, y + 0.03, 0.022, 0.06, tall + 0.06, 0.05, worn(OAK, u, 0.1));
  s.put("timber", (h.a + h.b) / 2, h.y1 + 0.03, 0.026, h.b - h.a, 0.06, 0.055, worn(OAK, y, 0.1));
}

function front() {
  const s = f.south(0), garage = { a: 1.11, b: 3.61, y0: SILL, y1: 47.45, depth: 0.22, solid: true, reveal: WHITE };
  const low = [[4.71, 6.12], [7.95, 9.36]].map(([a, b]) => ({ a, b, y0: 46.25, y1: 47.45, depth: 0.24, reveal: WHITE }));
  const tall = [[1.6, 3.02], [4.71, 6.12], [7.95, 9.36]].map(([a, b]) => ({ a, b, y0: DECK, y1: 50.2, depth: 0.16, solid: true, reveal: OAK })), high = [[4.1, 5.23], [6.62, 7.78]].map(([a, b]) => ({ a, b, y0: 51.55, y1: 52.73, depth: 0.16, reveal: OAK }));
  const foot = (u) => soil(u, -0.12) - 0.4;
  s.panel("plaster", W, E, foot, PLINTH, WHITE, [{ ...garage, y1: PLINTH }]);
  s.panel("roughcast", W, E, PLINTH, SPLIT, GREY, [{ ...garage, y0: PLINTH - 0.1 }, ...low, ...tall]);
  attic(s, W - 0.05, HANG, SPLIT, under, high, [RIDGE]);
  for (const h of tall) cased(s, h, true);
  for (const h of high) { cased(s, h); s.put("timber", (h.a + h.b) / 2, h.y0 - 0.04, 0.07, h.b - h.a + 0.2, 0.055, 0.14, worn(OAK, h.a)); }
  for (const h of low) {
    sash(s, { ...h, b: h.b - 0.28 }, 2, { shade: OAK });
    s.put("plaster", h.b - 0.14, (h.y0 + h.y1) / 2, -0.14, 0.28, h.y1 - h.y0, 0.2, WHITE);
    s.put("plaster", (h.a + h.b) / 2, h.y0 - 0.06, 0.05, h.b - h.a + 0.14, 0.12, 0.2, 0xe0d5be);
  }
  // Door of the garage: one leaf of lying boards with its wicket.
  const rows = 9, tallness = garage.y1 - garage.y0, m = (garage.a + garage.b) / 2;
  s.put("paint", m, (garage.y0 + garage.y1) / 2, -0.2, garage.b - garage.a, tallness, 0.02, 0x20140e);
  for (const [a, b] of [[garage.a + 0.02, 1.9], [1.91, 2.66], [2.67, garage.b - 0.02]]) for (let k = 0; k < rows; k++) s.put("timber", (a + b) / 2, garage.y0 + (tallness * (k + 0.5)) / rows, -0.165, b - a - 0.006, tallness / rows - 0.008, 0.04, worn(DOOR, k * 2.1 + a, 0.12));
  s.put("chrome", 2.6, 46.18, -0.125, 0.05, 0.16, 0.04, 0xb8bab8);
  s.put("timber", 4.12, 46.72, 0.12, 0.22, 0.3, 0.2, worn(OAK, 3)); s.put("timber", 4.12, 46.9, 0.13, 0.32, 0.05, 0.28, worn(DOOR, 5));
  // Border of small stones along the wall.
  for (let k = 0; k < 20; k++) { const u = 4 + k * 0.21, r = noise(k * 4.7); s.put("rock", u, soil(u, -0.42) + 0.03, 0.42 + 0.08 * noise(k * 2.3), 0.16 + 0.1 * r, 0.13 + 0.06 * r, 0.14, [0xa39c8a, 0x8f897a, 0xb0a794][k % 3]); }
}

function sides() {
  const w = f.west(W), e = f.east(E), n = f.north(N), light = (a, b, y0, y1) => ({ a, b, y0, y1, depth: 0.2 });
  const small = light(0.95, 1.65, 46.75, 47.5), back = [light(1.8, 2.9, 49.3, 50.35), light(7.6, 8.7, 49.3, 50.35)];
  w.panel("roughcast", N, 0, (v) => soil(-0.1, v) - 0.4, SPLIT, GREY, [{ ...small, reveal: WHITE }]);
  sash(w, small, 1, { shade: OAK });
  attic(w, 0, N, SPLIT, () => under(W));
  e.panel("roughcast", STEP + 1.35, 0, (v) => Math.min(soil(E + 0.1, v), soil(E - 0.3, v)) - 0.4, SPLIT, GREY);
  attic(f.east(HANG), 0, N, SPLIT, () => under(HANG));
  n.panel("roughcast", W, E, (u) => soil(u, N + 0.1) - 0.4, SPLIT, GREY, back.map((h) => ({ ...h, reveal: WHITE })));
  for (const h of back) sash(n, h, 2, { shade: OAK });
  attic(n, W, HANG, SPLIT, under, [], [RIDGE]);

  // Attic carried over the terrace: oblique ceiling of boards and its cheek of render.
  const { timber } = getBuildingContext().batches, long = STEP + 1.35, foot = 49.42;
  wallQuad(f.south(0).e, "plaster", [[E, foot, 0], [HANG, SPLIT, 0], [E, SPLIT, 0], [E, SPLIT, 0]].map(([u, y, d]) => [f.south(0).map(u), y, d]), [f.south(0).map(11), 50, 3], color(0xecca92));
  const slats = 11;
  for (let k = 0; k < slats; k++) {
    const [p, q] = [k / slats, (k + 1) / slats - 0.006], c = [at(mix(E, HANG, p), 0.01, mix(foot, SPLIT, p)), at(mix(E, HANG, p), long, mix(foot, SPLIT, p)), at(mix(E, HANG, q), long, mix(foot, SPLIT, q)), at(mix(E, HANG, q), 0.01, mix(foot, SPLIT, q))];
    timber.quad(...skyward(c).reverse(), worn(OCHRE, k * 3.3, 0.12), [[0, 0], [0, long], [0.14, long], [0.14, 0]]);
  }

  // Wing on the terrace: boards on a low wall, plank door to the terrace.
  const ws = f.south(STEP + 1.35), we = f.east(WING), low = 48.35, door = { a: 11.02, b: 11.92, y0: DECK + 0.02, y1: 50.02, depth: 0.12, solid: true, reveal: BOARDS };
  ws.panel("roughcast", E, WING, 47, low, GREY, [{ ...door, y1: low }]);
  attic(ws, E, WING, low, under, [door]);
  ws.put("paint", 11.47, 49, -0.11, 0.9, 2, 0.02, 0x20140e);
  for (let k = 0; k < 6; k++) ws.put("timber", door.a + 0.15 * (k + 0.5), 49, -0.08, 0.145, 1.98, 0.04, worn(DOOR, k * 1.7, 0.12));
  ws.put("chrome", 11.85, 49, -0.05, 0.04, 0.14, 0.05, 0xb8bab8);
  we.panel("roughcast", long, N, (v) => soil(WING + 0.1, v) - 0.4, low, GREY);
  attic(we, long, N, low, () => under(WING));
  const wn = f.north(N);
  wn.panel("roughcast", E, WING, (u) => soil(u, N + 0.1) - 0.4, low, GREY);
  attic(wn, E, WING, low, (u) => Math.min(under(u), u < HANG ? SPLIT : 60));
}

/** Slab with a well in it: top, underside, edges; `outline` and `hole` in (u, v), both turning the same way. */
function piercedSlab(outline, hole, top, low) {
  const { plaster } = getBuildingContext().batches, all = [...outline, ...hole], point = ([u, v], y) => at(u, v, y), tone = color(SLAB), under = color(0xe6dcc4);
  for (const three of T.ShapeUtils.triangulateShape(outline.map((p) => new T.Vector2(...p)), [hole.map((p) => new T.Vector2(...p))])) {
    const flat = three.map((k) => all[k]), [a, b, c] = flat.map((p) => point(p, 0)), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0;
    for (const [y, shade, way] of [[top, tone, up], [low, under, !up]]) { const ring = way ? flat : [...flat].reverse(); plaster.tri(...ring.map((p) => point(p, y)), shade, ring); }
  }
  for (const [ring, side] of [[outline, 1], [hole, -1]]) {
    const turn = Math.sign(ring.reduce((sum, p, k) => { const q = ring[(k + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) * side;
    for (let k = 0; k < ring.length; k++) {
      const [p, q] = [ring[k], ring[(k + 1) % ring.length]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), out = [((q[1] - p[1]) / l) * turn, (-(q[0] - p[0]) / l) * turn], o = at(0, 0, 0), n = at(...out, 0).map((c, m) => c - o[m]);
      facing(plaster, [point(p, low), point(q, low), point(q, top), point(p, top)], n, tone, [[0, 0], [l, 0], [l, 0.3], [0, 0.3]]);
    }
  }
}

const L = 0.1, OUT = -0.95, R = 14, BACK = STEP + 1.35, LANDING = 7.2;
/** Flight of the passage: climbs into the slope to the terrace, through a well in its slab. */
const FLIGHT = { west: 12.05, east: 13.1, from: 1.75, to: 5.25, steps: 15, well: 2.45 };

/** Balcony over the garage, terrace at the eastern corner, rail of elbowed balusters under a double rail (XBkEpvUT, ZxNbo37T). */
function balcony() {
  const edge = (a, b, orient) => segment(plan(...a), plan(...b), orient), { west, east, to, well } = FLIGHT, y = DECK - 0.19;
  piercedSlab([[L, OUT], [R, OUT], [R, LANDING], [WING, LANDING], [WING, BACK], [E, BACK], [E, 0], [L, 0]], [[west, well], [east, well], [east, to], [west, to]], DECK, y);
  // Beam cast under the slab, in line with the front.
  f.south(0).put("plaster", (E + 12.6) / 2, y - 0.16, -0.13, 12.6 - E, 0.34, 0.25, 0xeee4cc);
  // Low wall under the eastern edge, where the garden climbs to the terrace, and the ends of the landing.
  f.east(R - 0.04).panel("aged", -0.1, LANDING - 0.05, (v) => soil(R + 0.05, v) - 0.4, y + 0.01, SLAB);
  f.west(R - 0.24).panel("aged", -0.1, BACK, PASSAGE.floor - 0.2, y, 0xd6ccb6);
  f.south(-0.1).panel("aged", R - 0.24, R - 0.04, soil(R, -0.2) - 0.7, y, SLAB);
  f.north(LANDING - 0.05).panel("aged", WING, R - 0.04, (u) => soil(u, LANDING) - 0.4, y + 0.01, SLAB);

  // Elbowed balusters: upright boards that lean out, then come back in at a third of their height.
  const shape = new T.Shape(), low = DECK + 0.17, high = DECK + 0.8, top = DECK + 0.95, half = 0.034, bend = 0.105, knee = -0.5 + 0.34;
  [[-half, -0.5], [bend - half, knee], [-half, 0.5], [half, 0.5], [bend + half, knee], [half, -0.5]].forEach(([d, h], k) => (k ? shape.lineTo(d, h) : shape.moveTo(d, h)));
  shape.closePath();
  const bar = sawnBoard(shape, 1);
  const rail = (a, b, bays, orient, away, { first = 0, bent = true } = {}) => {
    const e = edge(a, b, orient), o = at(0, 0, 0), n = at(...away, 0).map((c, m) => c - o[m]), out = e.normal[0] * n[0] + e.normal[1] * n[2] > 0 ? 1 : -1, turn = Math.atan2(-n[2], n[0]), seed = a[0] + b[1];
    for (const [h, tall, wide] of [[low, 0.045, 0.075], [high, 0.045, 0.075], [top, 0.04, 0.115]]) beam("timber", e.at(0, h, 0), e.at(e.len, h, 0), wide, worn(RAIL, h + seed, 0.1), false, tall);
    for (let k = first; k <= bays; k++) { const u = mix(0.04, e.len - 0.04, k / bays); beam("timber", e.at(u, DECK, 0), e.at(u, top - 0.02, 0), 0.085, worn(RAIL, k * 3.1 + seed, 0.12)); }
    for (let k = 0; k < bays; k++) {
      const [from, to] = [mix(0.04, e.len - 0.04, k / bays) + 0.04, mix(0.04, e.len - 0.04, (k + 1) / bays) - 0.04], count = Math.max(2, Math.round((to - from) / 0.145) - 1);
      for (let m = 1; m <= count; m++) {
        const u = mix(from, to, m / (count + 1)), shade = worn(RAIL, m * 1.3 + k * 7 + seed, 0.2);
        if (bent) { const [x, , z] = e.at(u, 0, 0); object(bar, "timber", x, (low + high) / 2, z, 1, high - low - 0.03, 0.042, turn, shade); }
        else beam("timber", e.at(u, low, 0), e.at(u, high, 0), 0.042, shade, false, 0.05 * out ** 2);
      }
    }
  };
  rail([L + 0.05, 0], [L + 0.05, OUT + 0.09], 1, -1, [-1, 0]);
  rail([L + 0.05, OUT + 0.09], [R - 0.09, OUT + 0.09], 8, -1, [0, -1], { first: 1 });
  rail([R - 0.09, OUT + 0.09], [R - 0.09, STEP + 0.02], 3, 1, [1, 0], { first: 1 });
  rail([R - 0.09, STEP + 0.38], [R - 0.09, 6.1], 1, 1, [1, 0], { bent: false });
  // Guard round the well of the flight.
  rail([west - 0.07, to], [west - 0.07, well - 0.07], 2, 1, [1, 0], { bent: false });
  rail([west - 0.07, well - 0.07], [east + 0.07, well - 0.07], 1, 1, [0, 1], { first: 1, bent: false });
  rail([east + 0.07, well - 0.07], [east + 0.07, to], 2, 1, [1, 0], { first: 1, bent: false });
  // Two steps from the landing down to the grass.
  const grass = soil(R + 0.5, 6.65);
  for (const [k, d] of [[1, 0.16], [2, 0.46]]) { const h = DECK - ((DECK - grass - 0.04) * k) / 2.6; f.east(R).put("plaster", 6.65, (h + grass - 0.4) / 2, d, 0.95, h - grass + 0.4, 0.32, SLAB); }
}

/** Passage under the terrace, open to the front: walls against the earth, flight to the terrace, door of the cellar, firewood at the corner (XBkEpvUT, qaVZiYFc). */
function passage() {
  const { floor } = PASSAGE, { west, east, from, to, steps: n } = FLIGHT, y = DECK - 0.19, foot = floor - 0.25, CREAM = color(0xb39a6c).multiplyScalar(0.55), s = f.south(0);
  f.south(BACK - 0.02).panel("plaster", E, R - 0.24, foot, y, CREAM);
  // Wall between the flight and the bank, as thick as a block.
  f.west(east).panel("plaster", 1.15, BACK, foot, y, CREAM); f.east(east + 0.16).panel("plaster", 1.15, BACK, foot, y, CREAM); f.south(1.15).panel("plaster", east, east + 0.16, foot, y, CREAM);
  const going = (to - from) / n, rise = (DECK - floor) / n, wide = east - west;
  for (let k = 0; k < n; k++) {
    const h = floor + rise * (k + 1) - (k === n - 1 ? 0.004 : 0), v = from + going * k, tone = color(0x9c9484);
    f.west(west).panel("aged", v, v + going, foot, h, tone);
    f.south(v).panel("aged", west, east, k ? h - rise - 0.02 : foot, h, tone);
    getBuildingContext().batches.aged.quad(...skyward([at(west, v, h), at(east, v, h), at(east, v + going, h), at(west, v + going, h)]), tone, [[0, 0], [wide * 0.44, 0], [wide * 0.44, going * 0.44], [0, going * 0.44]]);
  }
  // Earth side of the landing, post that carries the slab beside the first steps.
  f.west(west).panel("plaster", to, BACK, foot, y, CREAM);
  s.put("plaster", 11.93, (foot + y) / 2, -from + 0.12, 0.17, y - foot, 0.17, 0xa39a86);
  // Rail on the wall of the flight.
  const hand = (k) => at(east - 0.06, from + going * k, floor + rise * (k + 0.5) + 0.88);
  rod([hand(0), hand(n - 1)], 0.04, 0x8a8780, "paint");
  const e = f.east(E), door = [3.3, floor + 1.02];
  e.put("timber", door[0], door[1], 0.03, 0.98, 2.1, 0.07, worn(DOOR, 2));
  for (let k = 0; k < 6; k++) e.put("timber", door[0] - 0.36 + k * 0.144, door[1] - 0.02, 0.075, 0.138, 2, 0.03, worn(DOOR, 11 + k * 1.7, 0.14));
  e.put("chrome", door[0] + 0.34, door[1] - 0.02, 0.11, 0.04, 0.14, 0.04, 0xb8bab8);
  // Split logs against the corner, geraniums at the edge of the shade.
  const ledge = segment(plan(E + 0.02, 0.62), plan(E + 0.78, 0.62), Math.sign(s.e.normal[0] * D * -1 + s.e.normal[1] * C) || 1), out = ledge.normal[0] * -D + ledge.normal[1] * C < 0 ? segment(plan(E + 0.02, 0.62), plan(E + 0.78, 0.62), -1) : ledge;
  // Pieces a foot and a half long, split in wedges and laid lengthwise, their pale faces and their bark in turn.
  for (let row = 0; row < 13; row++) for (let k = 0; k < 4; k++) {
    const t = noise(row * 7.3 + k * 3.1), t2 = noise(row * 2.7 + k * 9.7), long = 0.42 + 0.2 * t, u = 0.36 - row * 0.012 + (t2 - 0.5) * 0.2, y = floor + 0.045 + row * 0.077 + (t - 0.5) * 0.03, d = 0.47 - k * 0.12 + (t2 - 0.5) * 0.07;
    billet(out.at(u - long / 2, y, d), out.at(u + long / 2, y + (t - 0.5) * 0.07, d + (t2 - 0.5) * 0.12), 0.058 + 0.018 * t2, 6.28 * noise(row * 5.1 + k), 0.9 + 0.5 * t);
  }
  for (const [k, [u, v, r]] of [[11.86, 0.35, 0.13], [13.05, 0.1, 0.17], [13.42, 0.55, 0.14]].entries()) {
    const [x, z] = plan(u, v), g = ground(x, z) - 0.02;
    profile(x, g, z, [[r * 0.62, 0], [r * 0.95, r * 1.25], [r * 1.08, r * 1.25], [r * 1.08, r * 1.6], [r * 0.95, r * 1.6], [r * 0.9, r * 1.4], [0, r * 1.4]], 0, "paint", k === 1 ? 0xcfc5ae : 0xa8583a, 18);
    plantFlower(k === 1 ? "greens" : "geranium", x, g + r * 1.4, z, { size: r * 4.2, yaw: k * 2, seed: 340 + k });
  }
}

/** One split piece of firewood from `a` to `b`: two pale faces and a back of bark, `turn` round its axis. */
function billet(a, b, r, turn, light) {
  const { batches } = getBuildingContext(), from = new T.Vector3(...a), axis = new T.Vector3(...b).sub(from).normalize(), side = new T.Vector3(axis.z, 0, -axis.x).normalize(), up = axis.clone().cross(side);
  const ring = (p) => [0, 1.9, 3.14, 4.38].map((k, i) => { const q = turn + k, m = r * [1.05, 0.95, 0.9, 0.95][i]; return p.map((c, n) => c + m * (Math.cos(q) * side.getComponent(n) + Math.sin(q) * up.getComponent(n))); });
  const A = ring(a), B = ring(b), pale = color(0xe0b27f).multiplyScalar(light * 1.2), bark = color(0x97806a).multiplyScalar(light);
  for (let i = 0; i < 4; i++) { const n = (i + 1) % 4; batches.timber.quad(A[n], B[n], B[i], A[i], i === 0 || i === 3 ? pale : bark, [[1, 0], [1, 1], [0, 1], [0, 0]]); }
  batches.timber.quad(...[...A].reverse(), pale, [[0, 0], [r, 0], [r, r], [0, r]]);
  batches.timber.quad(...B, pale, [[0, 0], [r, 0], [r, r], [0, r]]);
}

/** Steps sunk in the grass up to the lawn above, their rail of bent galvanised tube (qaVZiYFc, V7bDQ-18). */
function gardenSteps() {
  const from = [13.35, -1.15], to = [15.05, 0.75], n = 7, way = [to[0] - from[0], to[1] - from[1]], l = Math.hypot(...way), [du, dv] = way.map((c) => c / l), yaw = Math.atan2(-(D * du - C * dv), C * du + D * dv);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, [u, v] = [mix(from[0], to[0], t), mix(from[1], to[1], t)], [x, z] = plan(u, v), ends = [-0.36, 0, 0.36].map((s) => soil(u + dv * s, v - du * s)), h = (ends[0] + ends[1] + ends[2]) / 3 + 0.05 + 0.012 * noise(k * 3.3);
    box("aged", x, h - 0.16, z, 0.3, 0.32, 0.78, yaw, [0xb5ae9f, 0xa9a294, 0xbcb5a4][k % 3]);
  }
  // On the side of the terrace: a post leaning out into the loop of the hand rail, a lower rail, a post at the top.
  const side = 0.43, tube = (points) => rod(points.map(([s, h]) => { const [u, v] = [from[0] + du * s - dv * side, from[1] + dv * s + du * side]; return at(u, v, mix(soil(from[0] - dv * side, from[1] + du * side), soil(to[0] - dv * side, to[1] + du * side), Math.max(0, Math.min(1, s / l))) + h); }), 0.036, 0x8e8b82, "paint");
  tube([[0.05, -0.3], [0.05, 0.42], [0.09, 0.5], [0.24, 0.8], [0.25, 0.86], [0.2, 0.89], [0.02, 0.72], [-0.02, 0.67], [0.02, 0.63], [0.12, 0.58]]);
  tube([[0.24, 0.88], [l + 0.1, 0.9]]); tube([[0.07, 0.45], [l + 0.12, 0.46]]); tube([[l * 0.5, -0.3], [l * 0.5 + 0.02, 0.88]]); tube([[l + 0.02, -0.3], [l + 0.16, 1.02]]);
}

/** Honeysuckle on the wall that ends the passage, hanging over its corner (qaVZiYFc). */
function creeper() {
  const s = f.south(-0.12), e = f.east(R - 0.03), g = soil(R, -0.2), look = { size: 0.075, perMetre: 95, spread: 0.3, deep: 0.16 };
  climber(s.e, [[[s.map(R - 0.14), g], [s.map(R - 0.2), 46.9], [s.map(R - 0.45), 47.6], [s.map(R - 0.95), 47.62]], [[s.map(R - 0.1), g], [s.map(R - 0.12), 47.75]]], { ...look, tones: [0x5d7038, 0x74843f, 0x8c8f46], seed: 34 });
  climber(e.e, [[[e.map(0.1), g + 0.1], [e.map(0.7), 47.2], [e.map(1.5), 47.6]], [[e.map(0.9), 46.7], [e.map(1.9), 47.65]]], { ...look, tones: [0x5d7038, 0x74843f, 0x9a9248], seed: 35 });
}

/** Posts and beams of the wide roof over the terrace. */
function porch() {
  const p = 14.7;
  for (const v of [STEP + 0.2, N + 0.3]) beam("timber", at(p, v, Math.min(DECK, soil(p, v)) - 0.1), at(p, v, under(p) - 0.2), 0.17, tone(0xa4502a, 1.5));
  beam("timber", at(p, STEP - 0.05, under(p) - 0.12), at(p, NORTH - 0.05, under(p) - 0.12), 0.15, SOFFIT, false, 0.2);
  beam("timber", at(HANG - 0.1, STEP + 0.2, under(HANG) - 0.14), at(FAR - 0.15, STEP + 0.2, under(FAR - 0.15) - 0.14), 0.13, SOFFIT, false, 0.18);
}

function covering() {
  const { paint, timber } = getBuildingContext().batches, slope = (way) => (d, v, h) => at(RIDGE + way * d, v, roof(RIDGE + d) + h);
  for (const [way, run] of [[-1, () => RIDGE - WEST], [1, (v) => (v < STEP ? EAST : FAR) - RIDGE]]) {
    const on = slope(way), parts = way < 0 ? [[SOUTH, NORTH, run(0)]] : [[SOUTH, STEP, run(0)], [STEP, NORTH, run(9)]];
    for (const [a, b, long] of parts) {
      const outline = (h) => [on(0, a, h), on(long, a, h), on(long, b, h), on(0, b, h)];
      paint.quad(...skyward(outline(0)), color(SHEET));
      timber.quad(...skyward(outline(-0.12)).reverse(), SOFFIT, [[0, 0], [0, long], [b - a, long], [b - a, 0]]);
      // Board and gutter of the eave, bar that holds the snow.
      plank("timber", on(long, a, -0.08), on(long, b, -0.08), 0.025, 0.15, SOFFIT);
      beam("paint", on(long + 0.075, a - 0.02, -0.09), on(long + 0.075, b + 0.02, -0.1), 0.055, GUTTER, true);
    }
    steelSheets(on, run, SOUTH + 0.02, NORTH - 0.02, { cap: RIB, stops: Infinity });
    beam("paint", on(run(0) - 1.35, SOUTH + 0.2, 0.085), on(run(0) - 1.35, NORTH - 0.2, 0.085), 0.028, 0x4c5557, true);
    // Edges of the verges, folded sheet on its plank.
    for (const v of [SOUTH, NORTH]) { const o = v === SOUTH ? -0.015 : 0.015, long = run(v); plank("timber", on(0, v + o, -0.1), on(long, v + o, -0.1), 0.025, 0.15, SOFFIT); plank("paint", on(0, v + 2 * o, -0.005), on(long, v + 2 * o, -0.005), 0.03, 0.09, 0x606b6c); }
    paint.quad(...skyward([on(0, SOUTH - 0.04, 0.055), on(0.17, SOUTH - 0.04, 0.045), on(0.17, NORTH + 0.04, 0.045), on(0, NORTH + 0.04, 0.055)]), color(RIB));
  }
  // Step of the eave where the roof widens.
  plank("timber", at(EAST, STEP - 0.015, roof(EAST) - 0.09), at(FAR, STEP - 0.015, roof(FAR) - 0.09), 0.025, 0.17, SOFFIT);
  // Purlins under both verges, rafters under the eaves.
  for (const u of [WEST + 0.45, 2.1, 4, RIDGE, 7.8, 9.7, HANG - 0.1]) for (const [a, b] of [[SOUTH + 0.06, 0.05], [N - 0.05, NORTH - 0.06]]) beam("timber", at(u, a, under(u) - 0.09), at(u, b, under(u) - 0.09), 0.13, worn(SOFFIT, u + a), false, 0.18);
  for (let k = 0; k < 17; k++) { const v = mix(SOUTH + 0.35, NORTH - 0.35, k / 16), far = v < STEP ? EAST : FAR; for (const [p, q] of [[W, WEST + 0.05], [v > STEP + 1.35 ? WING : HANG, far - 0.05]]) plank("timber", at(p, v, under(p) - 0.035), at(q, v, under(q) - 0.035), 0.08, 0.1, worn(SOFFIT, k + p)); }
  const yaw = Math.atan2(-D, C);
  cappedStack(plan(7.5, 5.1), roof(7.5) - 0.2, 54.95, [0.42, 0.55], yaw, 0xb6af9c, 1);
  const [ax, az] = plan(9.2, 4.2); tvAerial(ax, roof(9.2), az, 1.5, 0.6);
}

/** Wing 124: store of boards under one slope against the back of the house. */
function store() {
  const a = 0.25, b = 3.95, n = 11.85, top = (v) => 50.85 - 0.37 * (v - N), low = (v) => top(v) - 0.12, north = f.north(n), sidesOf = [f.west(a), f.east(b)], { paint, timber } = getBuildingContext().batches;
  const base = (u) => soil(u, n + 0.1) - 0.3;
  north.panel("aged", a, b, base, 48.75, 0xaaa598); attic(north, a, b, 48.75, () => low(n));
  for (const s of sidesOf) { const u = s === sidesOf[0] ? a - 0.1 : b + 0.1; s.panel("aged", N, n, (v) => soil(u, v) - 0.3, 48.75, 0xaaa598); attic(s, N, n, 48.75, low); }
  const [u0, u1, v1] = [a - 0.3, b + 0.3, n + 0.45], corner = (h) => [at(u0, N, top(N) + h), at(u1, N, top(N) + h), at(u1, v1, top(v1) + h), at(u0, v1, top(v1) + h)];
  paint.quad(...skyward(corner(0)), color(0x78827f));
  timber.quad(...skyward(corner(-0.1)).reverse(), SOFFIT);
  steelSheets((d, u, h) => at(u, N + d, top(N + d) + h), () => v1 - N, u0 + 0.02, u1 - 0.02, { cap: 0x848e8b, stops: Infinity });
  for (const u of [u0, u1]) plank("timber", at(u, N, top(N) - 0.06), at(u, v1, top(v1) - 0.06), 0.025, 0.15, SOFFIT);
  plank("timber", at(u0, v1, top(v1) - 0.06), at(u1, v1, top(v1) - 0.06), 0.025, 0.14, SOFFIT);
}

/** Steps of stone along the western wall, between the drive and the garden. */
function steps() {
  const a = -0.35, b = -3.05, u = -0.5, n = 8, grade = (v) => soil(u, v), lo = grade(0.4) + 0.05, hi = grade(3.2) + 0.12;
  const s = f.west(0);
  for (let k = 0; k < n; k++) { const v = mix(-a, -b, (k + 0.5) / n), y = mix(lo, hi, (k + 1) / n), base = Math.min(grade(v) - 0.2, y - 0.25); s.put("stone", v, (base + y) / 2 - 0.03, 0.62, (a - b) / n + 0.02, y - base - 0.06, 0.95, 0xb0a898); s.put("aged", v, y - 0.03, 0.62, (a - b) / n + 0.04, 0.06, 1, 0xb8b2a4); }
  for (let k = 0; k < 12; k++) { const v = 0.2 + k * 0.27, y = soil(-1.35, v) + 0.1; s.put("rock", v, y, 1.32 + 0.05 * noise(k), 0.27, 0.32 + 0.12 * noise(k * 3.1), 0.24, [0xc6c0b0, 0xb6af9e, 0xd0cabb][k % 3]); }
}

export function addDrivewayHouse() {
  front();
  sides();
  balcony();
  passage();
  gardenSteps();
  creeper();
  porch();
  covering();
  store();
  steps();
}
