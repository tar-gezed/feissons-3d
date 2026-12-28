// House 34 with its small wing 124 (BD TOPO 216583873, 216583872): grey roughcast under an attic of upright boards, wide roof of steel sheets, balcony with bowed
// balusters that turns into a terrace, attic carried over it on an oblique ceiling. Panoramas ZxNbo37T, qaVZiYFc, XBkEpvUT, fstc6S1Q, solved together, V7bDQ-18 and
// lpFhiXJF (October 2024), on the IGN LiDAR and the Savoie PCRS. The back and the wing, which no picture shows, are drawn by logic; car, pole and firewood are left out.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { cappedStack, lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { wallQuad } from "../openings.js";
import { planSides } from "../planSides.js";
import { beam, object, plank, sawnBoard, segment } from "../primitives.js";
import { skyward, tvAerial } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

const C = 0.854, D = 0.5202, W = 0.17, E = 10.78, HANG = 11.85, WING = 12.34, N = 9.2, RIDGE = 5.9, WEST = -1.45, EAST = 13.7, FAR = 15.85, SOUTH = -1.35, STEP = 4.35, NORTH = 9.85;
const SILL = 45.04, DECK = 47.95, SPLIT = 50.62, PLINTH = 46.14;
/** Plan of the house: u along its front from the western corner, v into the slope. */
const plan = (u, v) => [38.7 + C * u + D * v, 51.41 + D * u - C * v], at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; }, soil = (u, v) => ground(...plan(u, v));
const tone = (hex, k) => color(hex).multiplyScalar(k), roof = (u) => 54.12 - 0.31 * Math.abs(u - RIDGE), under = (u) => roof(u) - 0.15;
const GREY = 0xa09f96, WHITE = 0xefe6d2, SLAB = 0xc9c3b4, SHEET = 0x6b777b, RIB = 0x77848a, GUTTER = 0x6a7375;
const BOARDS = tone(0x704c30, 1.55), OAK = tone(0xb06a34, 1.55), RAIL = tone(0xa86238, 1.5), DOOR = tone(0x9c5a30, 1.45), SOFFIT = tone(0x6a4230, 1.4), OCHRE = tone(0xc08a50, 1.5);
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
  wallQuad(f.south(0).e, "timber", [[E, foot, 0], [HANG, SPLIT, 0], [E, SPLIT, 0], [E, SPLIT, 0]].map(([u, y, d]) => [f.south(0).map(u), y, d]), [f.south(0).map(11), 50, 3], OCHRE);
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

/** Balcony over the garage, terrace at the eastern corner, rail of bowed balusters. */
function balcony() {
  const L = 0.1, OUT = -0.95, R = 14, deep = STEP + 1.35, edge = (a, b, orient = -1) => segment(plan(...a), plan(...b), orient);
  castSlab((u, v, y) => at(u, v, y), [[R, 0], [R, OUT], [L, OUT], [L, 0]], () => DECK, DECK - 0.19, SLAB, 3);
  castSlab((u, v, y) => at(u, v, y), [[E, 0], [E, deep], [R, deep], [R, 0]], () => DECK, DECK - 0.19, SLAB, 0);
  const { plaster } = getBuildingContext().batches, y = DECK - 0.19;
  for (const c of [[[L, OUT], [R, OUT], [R, 0], [L, 0]], [[E, 0], [R, 0], [R, deep], [E, deep]]]) plaster.quad(...skyward(c.map(([u, v]) => at(u, v, y))).reverse(), color(0xb6b0a2));
  // Low wall under the eastern edge, where the garden climbs to the terrace; the cellar behind it is open to the south.
  const wall = f.east(R - 0.04);
  wall.panel("aged", -0.1, deep, (v) => soil(R, v) - 0.4, y + 0.01, SLAB); f.west(R - 0.24).panel("aged", -0.1, deep, (v) => soil(R - 0.3, v) - 0.4, y, SLAB);
  f.south(-0.1).panel("aged", R - 0.24, R - 0.04, soil(R, -0.2) - 0.4, y, SLAB);

  // Bowed balusters: one sawn shape, seen from the side it is cut in.
  const shape = new T.Shape(), bow = (t) => 0.42 * Math.sin(Math.PI * Math.min(1, t * 1.25)) ** 1.5, n = 9;
  shape.moveTo(-0.5, -0.5);
  for (let k = 1; k <= n; k++) shape.lineTo(-0.5 + bow(1 - k / n) , -0.5 + k / n);
  for (let k = n; k >= 0; k--) shape.lineTo(-0.2 + bow(1 - k / n), -0.5 + k / n);
  shape.closePath();
  const bar = sawnBoard(shape, 1), top = DECK + 0.93, runs = [[[L + 0.05, 0], [L + 0.05, OUT + 0.06], 1], [[L + 0.05, OUT + 0.06], [R - 0.06, OUT + 0.06], 5], [[R - 0.06, OUT + 0.06], [R - 0.06, STEP + 0.1], 2]];
  for (const [i, [a, b, bays]] of runs.entries()) {
    const e = edge(a, b, i === 0 ? -1 : i === 1 ? -1 : 1), away = i === 0 ? e.normal[0] * -C + e.normal[1] * -D : i === 1 ? e.normal[0] * -D + e.normal[1] * C : e.normal[0] * C + e.normal[1] * D, out = away > 0 ? 1 : -1;
    const count = Math.round(e.len / 0.125), turn = Math.atan2(-e.normal[1] * out, e.normal[0] * out);
    for (let k = 0; k < count; k++) { const [x, , z] = e.at((e.len * (k + 0.5)) / count, 0, 0.02 * out); object(bar, "timber", x, (DECK + 0.1 + top - 0.05) / 2, z, 0.1, top - DECK - 0.15, 0.04, turn, worn(RAIL, k * 1.3 + i, 0.2)); }
    for (const [h, tall, wide] of [[DECK + 0.1, 0.05, 0.05], [top - 0.02, 0.045, 0.1]]) beam("timber", e.at(0, h, 0), e.at(e.len, h, 0), wide, worn(RAIL, h + i, 0.1), false, tall);
    for (let k = i ? 1 : 0; k <= bays; k++) { const u = mix(0.03, e.len - 0.03, k / bays); beam("timber", e.at(u, DECK, 0), e.at(u, top - 0.03, 0), 0.075, worn(RAIL, k * 3.1 + i, 0.12)); }
  }
  // Posts and beams of the wide roof over the terrace.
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
  covering();
  store();
  steps();
}
