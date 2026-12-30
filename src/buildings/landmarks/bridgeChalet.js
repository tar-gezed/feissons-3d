// House 93, below the track of the red gate: white render and brown boards under a steel roof in two steps, reached at its upper floor by a concrete
// footbridge; towards the valley a balcony over a large sloping solar collector. North and east sides from the panoramas NcGh, VZtc, xo8p (2024), valley gable from
// the drone views 0114 and 0118; the west side follows the plan and the levels.
import { color } from "../../core/utils.js";
import { bridgeAt } from "../../world/bridgeChalet.js";
import { ground } from "../../world/grids.js";
import { casing, worn } from "../boardFronts.js";
import { cappedStack, lappedBoards } from "../chaletJoinery.js";
import { closedShutters } from "../facades/helpers.js";
import { roofing } from "../houseKit.js";
import { planSides, roller } from "../planSides.js";
import { beam, plank } from "../primitives.js";
import { solarPanels, tvAerial } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

/** Walls: west, east under the upper roof, east under the lower one, north; the valley gable is at 0. White render west of JOINT. */
const W = -5, E = 5.6, LEAN = 8.7, N = 9.35, JOINT = 0.2;
const DECK = 74.42, FLOOR = 71.55, EAVE = { w: -5.95, e: 5.85, low: 9.25, s: -0.8, n: 10.1 };
const slope = (u) => 79.22 - (u < 0 ? -0.4 : 0.45) * u, lower = (u) => 77.56 - 0.4 * u, under = (u) => slope(u) - 0.17, underLow = (u) => lower(u) - 0.17;
const LARCH = color(0xa26a2e).multiplyScalar(1.5), WEATHERED = color(0x80593a).multiplyScalar(1.35), FRAME = color(0xa4703c).multiplyScalar(1.3), GREY = color(0x9a8068).multiplyScalar(1.2), BACKING = 0x2a1c12;
const RENDER = 0xe8dfcb, CONCRETE = 0xbab09c, BLIND = 0xe2ded2, SHEET = 0x565954, STEEL = 0x3e4242;
const f = planSides(bridgeAt, { across: [W, LEAN], along: [N, 0] }), at = (u, v, y) => { const [x, z] = bridgeAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...bridgeAt(u, v)) - 0.3;
const opening = (a, b, y0, y1, depth = 0.16, more = {}) => ({ a, b, y0, y1, depth, ...more }), solid = { solid: true };
const south = f.south(0), east = f.east(LEAN), clerestory = f.east(E), north = f.north(N), west = f.west(W);

/** Upright boards on a dark backing, their openings framed. */
function boarded(s, a, b, low, high, holes = [], { shade = LARCH, cuts = [], frames = holes } = {}) {
  const level = typeof high === "function" ? high : () => high;
  s.panel("paint", a, b, low, high, BACKING, holes.map((h) => ({ reveal: FRAME, ...h })), cuts);
  lappedBoards(s, a, b, low, (t) => level(t) - 0.03, shade, { pitch: 0.2, holes: holes.map((h) => ({ ...h, a: h.a - 0.005, b: h.b + 0.005 })), wear: true, batch: "timber" });
  for (const h of frames) casing(s, h, FRAME, { wide: 0.08, out: 0.075, foot: !h.solid });
}
const planks = (s, h, back, shade, pitch = 0.16) => { const n = Math.round((h.b - h.a) / pitch), w = (h.b - h.a) / n; for (let k = 0; k < n; k++) s.put("timber", h.a + w * (k + 0.5), (h.y0 + h.y1) / 2, -back, w - 0.006, h.y1 - h.y0, 0.05, worn(shade, k + h.a)); };

function valleyGable() {
  // White half: two small windows of the loft, wide window with its blind down, boards of the ground storey over a white base.
  const small = [opening(-3.7, -2.8, 76.05, 76.8), opening(-1.85, -0.9, 75.2, 76.0)], wide = opening(-3.75, -1.0, 72.0, 74.05, 0.2);
  south.panel("plaster", W, JOINT, 71.7, under, RENDER, [...small, wide], [0]);
  for (const h of small) sash(south, h, 1, { shade: FRAME });
  roller(south, wide.a, wide.b, wide.y0, wide.y1, BLIND);
  boarded(south, W, JOINT, 70.2, 71.7, [], { shade: LARCH });
  south.panel("plaster", W, JOINT, (u) => foot(u, -0.2), 70.2, RENDER);

  // Boarded half: bedroom window behind its blind, glazed doors of the balcony, window of the low wing.
  const bedroom = opening(1.05, 2.15, 74.85, 76.95), doors = [opening(0.6, 2.75, FLOOR, 73.95, 0.2, solid), opening(3.15, 4.95, FLOOR, 73.95, 0.2, solid)], side = opening(6.75, 7.85, 72.45, 73.6);
  boarded(south, JOINT, E, FLOOR - 0.1, under, [bedroom, ...doors]);
  roller(south, bedroom.a, bedroom.b, bedroom.y0, bedroom.y1, BLIND);
  for (const h of doors) sash(south, h, 2, { shade: FRAME });
  boarded(south, E, LEAN, FLOOR - 0.1, underLow, [side]);
  sash(south, side, 2, { shade: FRAME });
  const store = opening(6.0, 7.8, 69.3, 71.15, 0.12, solid);
  south.panel("plaster", JOINT, E, (u) => foot(u, -0.2), FLOOR - 0.1, RENDER);
  boarded(south, E, LEAN, 69.3, FLOOR - 0.1, [store], { shade: WEATHERED });
  south.panel("plaster", E, LEAN, (u) => foot(u, -0.2), 69.3, CONCRETE);
  planks(south, store, 0.06, color(0xc07838).multiplyScalar(1.3));
}

function eastSides() {
  const rooms = [opening(0.52, 1.88, 75.68, 76.26), opening(5.3, 6.8, 75.68, 76.26), opening(7.3, 8.6, 75.68, 76.26)];
  boarded(clerestory, 0, N, lower(E) + 0.03, under(E), rooms);
  clerestory.put("paint", N / 2, lower(E) + 0.03, 0.05, N, 0.1, 0.025, STEEL);
  for (const [k, h] of rooms.entries()) k === 1 ? sash(clerestory, h, 1, { shade: FRAME }) : roller(clerestory, h.a, h.b, h.y0, h.y1, BLIND);
  const base = 70.95, kitchen = opening(2.3, 3.6, 72.8, 73.52), room = opening(5.9, 7.0, 71.8, 73.52), hatch = opening(2.2, 3.65, 69.55, base - 0.06, 0.08, solid);
  boarded(east, 0, N, base, underLow(LEAN), [kitchen, room]);
  sash(east, kitchen, 1, { shade: FRAME });
  sash(east, room, 1, { shade: FRAME });
  roller(east, room.a + 0.05, room.b - 0.05, 72.72, room.y1, BLIND);
  east.put("paint", 1.55, 73.36, 0.07, 0.3, 0.14, 0.03, 0x24221f);
  east.panel("plaster", 0, N, (v) => Math.min(foot(LEAN + 0.2, v), base - 0.05), base, RENDER, [hatch]);
  planks(east, hatch, 0.02, WEATHERED, 0.18);
  const panes = [opening(1.5, 2.6, 75.4, 76.3), opening(5.8, 6.9, 75.4, 76.3), opening(1.6, 3.0, 72.6, 73.8), opening(6.0, 7.1, 72.8, 73.8)];
  west.panel("plaster", 0, N, (v) => foot(W - 0.2, v), under(W), RENDER, panes);
  for (const h of panes) sash(west, h, 2, { shade: FRAME });
}

function entrance() {
  // Porch cut in the corner of the boards, sliding door of the barn beside it, small windows of the basement under the footbridge.
  const barn = opening(-3.8, 0.4, DECK, 76.5, 0.18, solid), porch = opening(0.95, 2.3, DECK, 76.4, 0.95, solid), white = { reveal: RENDER }, cellar = [opening(2.95, 3.9, 73.25, 73.8), opening(4.3, 5.25, 73.25, 73.8)];
  north.panel("plaster", W, 0.95, DECK - 0.25, under, RENDER, [{ ...barn, ...white }], [0]);
  north.put("paint", -1.7, 75.46, -0.21, 4.2, 2.1, 0.02, BACKING);
  planks(north, { ...barn, b: -1.3 }, 0.15, WEATHERED, 0.145);
  planks(north, { ...barn, a: -1.4 }, 0.1, color(0x6e4a34).multiplyScalar(1.2), 0.145);
  const shutter = opening(3.95, 4.6, 75.9, 76.52, 0.1);
  boarded(north, 0.95, 2.5, DECK, under, [{ ...porch, ...white }], { shade: WEATHERED, frames: [] });
  boarded(north, 2.5, E, DECK - 0.25, under, [shutter], { shade: WEATHERED });
  closedShutters(north.e, north.map(4.275), 76.21, 0.65, 0.62, WEATHERED, { leaves: 1, off: -0.02 });
  north.put("plaster", 1.625, 75.42, -0.96, 1.35, 2.02, 0.02, RENDER);
  planks(north, { a: 1.15, b: 2.1, y0: DECK, y1: 76.36 }, 0.92, FRAME, 0.135);
  north.put("iron", 2.0, 75.45, -0.87, 0.03, 0.12, 0.05, 0x55565a);
  boarded(north, E, LEAN, 73.0, underLow, [], { shade: WEATHERED });
  north.panel("plaster", W, LEAN, (u) => foot(u, N + 0.2), (u) => (u > E ? 73.0 : DECK - 0.25), RENDER, cellar, [E]);
  for (const h of cellar) sash(north, h, 1, { shade: BACKING });

  // Footbridge: slab from the track to the wall, its abutment, a rail of two tubes on each side.
  const [a, b, far] = [-4.95, 2.5, 12.5], level = (u, v) => DECK - 0.02 - (Math.max(0, v - N) / (far - N)) * 0.22;
  castSlab(at, [[b, N], [b, far], [a, far], [a, N]], level, DECK - 0.42, CONCRETE, 3);
  for (const [p, q, back] of [[-3.8, 0.4, 0.22], [0.95, 2.3, 0.97]]) castSlab(at, [[q, N - back], [q, N], [p, N], [p, N - back]], () => DECK - 0.02, DECK - 0.1, CONCRETE, 0);
  for (const [s, p, q] of [[f.south(far - 0.3), a, b], [f.west(a), far - 0.3, far], [f.east(b), far - 0.3, far]]) s.panel("aged", p, q, (t) => (s.e === undefined ? 0 : Math.min(foot(a, far - 0.6), foot(b, far - 0.6))) + 0 * t, DECK - 0.42, CONCRETE);
  for (const u of [a + 0.06, b - 0.06]) {
    for (const v of [N + 0.08, 10.95, far - 0.1]) beam("paint", at(u, v, level(u, v) - 0.02), at(u, v, level(u, v) + 1), 0.05, 0x8c9290);
    for (const h of [0.5, 1]) beam("paint", at(u, N + 0.08, level(u, N) + h), at(u, far - 0.1, level(u, far) + h), 0.04, 0x8c9290);
  }
}

function balcony() {
  const out = -0.95, [a, b] = [JOINT, LEAN + 0.1];
  castSlab(at, [[a, 0], [a, out], [b, out], [b, 0]], () => FLOOR - 0.02, FLOOR - 0.3, 0xd8d2c4, 3);
  const front = f.south(out + 0.06), posts = [a + 0.05, 2.0, 3.8, 5.6, 7.2, b - 0.05];
  for (const u of posts) beam("timber", at(u, out + 0.06, FLOOR - 0.04), at(u, out + 0.06, FLOOR + 1), 0.09, worn(GREY, u));
  for (const u of [a + 0.05, b - 0.05]) beam("timber", at(u, -0.06, FLOOR - 0.04), at(u, -0.06, FLOOR + 1), 0.09, worn(GREY, u + 2));
  for (const [k, h] of [0.2, 0.46, 0.72].entries()) {
    front.put("timber", (a + b) / 2, FLOOR + h, 0.06, b - a, 0.19, 0.028, worn(GREY, k));
    for (const s of [f.west(a + 0.05), f.east(b - 0.05)]) s.put("timber", out / 2, FLOOR + h, 0.06, -out - 0.1, 0.19, 0.028, worn(GREY, k + 4));
  }
  plank("timber", at(a, out + 0.06, FLOOR + 1.02), at(b, out + 0.06, FLOOR + 1.02), 0.14, 0.045, worn(GREY, 9));
  for (const u of [a + 0.05, b - 0.05]) plank("timber", at(u, out + 0.12, FLOOR + 1.02), at(u, 0, FLOOR + 1.02), 0.14, 0.045, worn(GREY, 11 + u));
}

/** Solar collector leaning against the balcony: dark panes in a wide white frame, on a low kerb. */
function collector() {
  const [left, right] = [0.05, 5.3], top = [-1.02, 71.12], low = [-2.72, 67.55], long = Math.hypot(top[0] - low[0], top[1] - low[1]), way = [(low[0] - top[0]) / long, (low[1] - top[1]) / long];
  const on = (u, d, h = 0) => at(u, top[0] + way[0] * d + way[1] * h, top[1] + way[1] * d - way[0] * h), white = 0xd9d9d2, rim = 0.4;
  for (const u of [left + rim / 2, right - rim / 2]) plank("paint", on(u, 0), on(u, long), rim, 0.12, white);
  for (const d of [0.14, long - 0.14]) plank("paint", on(left + rim, d), on(right - rim, d), 0.12, 0.28, white);
  solarPanels((u, v, h) => on(left + rim + u, 0.28 + v, h - 0.12), 8, 4, [(right - left - 2 * rim) / 8, (long - 0.56) / 4], { cell: 0x26324a, frame: 0x8d979c });
  plank("paint", on(2.675, 0.2, -0.05), on(2.675, long - 0.2, -0.05), right - left - 2 * rim + 0.04, 0.04, 0x3a4148);
  for (const u of [left + 0.12, 2.7, right - 0.12]) for (const v of [-1.15, -1.9]) { const y = top[1] + ((v - top[0]) / (low[0] - top[0])) * (low[1] - top[1]) - 0.12; beam("timber", at(u, v, foot(u, v)), at(u, v, y), 0.09, worn(GREY, u + v)); }
  const kerb = low[0] - 0.02, base = Math.min(foot(left, kerb), foot(right, kerb));
  castSlab(at, [[left, kerb + 0.12], [left, kerb - 0.12], [right, kerb - 0.12], [right, kerb + 0.12]], () => low[1] - 0.05, base, CONCRETE);
}

function roof() {
  const ring = (points) => points.map(([u, v]) => bridgeAt(u, v)), high = (x) => slope(x + 200.9), wing = (x) => lower(x + 200.9), { w, e, low, s, n } = EAVE;
  const uv = ([x, , z]) => [(-73.4 - z) / 1.6, (x + 200.9) / 1.6], trim = { fascia: STEEL, timber: 0x5a3c26, gutters: 0x596062 };
  roofing([[ring([[0, n], [w, n], [w, s], [0, s]]), high, "paint", SHEET], [ring([[0, s], [e, s], [e, n], [0, n]]), high, "paint", SHEET]], uv, trim);
  roofing([[ring([[E, s], [low, s], [low, n], [E, n]]), wing, "paint", SHEET]], uv, { ...trim, skip: (a, b) => Math.abs(a[0] - b[0]) < 0.01 && a[0] < -194 });
  const ribs = { cap: 0x565a56, dark: 0x2c302e, stops: 1.3 };
  steelSheets((d, v, h) => at(-d, v, slope(-d) + h), () => -w, s, n, ribs);
  steelSheets((d, v, h) => at(d, v, slope(d) + h), () => e, s, n, { ...ribs, turned: true });
  steelSheets((d, v, h) => at(E + d, v, lower(E + d) + h), () => low - E, s, n, { ...ribs, turned: true });
  for (const k of [-1, 1]) plank("paint", at(0.1 * k, s, slope(0.1 * k) + 0.045), at(0.1 * k, n, slope(0.1 * k) + 0.045), 0.22, 0.014, 0x555b5a);
  // Verges of folded dark steel, over a brown board.
  for (const [a, b, on] of [[w, 0, slope], [0, e, slope], [E, low, lower]]) for (const [v, out] of [[s, -1], [n, 1]]) {
    const p = (u, dv, h) => at(u, v + dv * out, on(u) + h);
    plank("paint", p(a, -0.06, 0.05), p(b, -0.06, 0.05), 0.2, 0.02, STEEL);
    plank("paint", p(a, 0.05, -0.06), p(b, 0.05, -0.06), 0.022, 0.24, STEEL);
  }
  for (const u of [-4.9, -2.5, 0, 2.7, 5.5]) for (const [from, to] of [[0.05, s + 0.12], [N - 0.05, n - 0.12]]) plank("timber", at(u, from, slope(u) - 0.3), at(u, to, slope(u) - 0.3), 0.14, 0.2, worn(WEATHERED, u + to));
  for (const [z, w0, d0] of [[-82.25, 0.62, 0.72], [-77.1, 0.6, 0.6]]) cappedStack([-201.25, z], slope(-0.35) - 0.3, 80.6, [w0, d0], 0, 0xcfc3ae, 2);
  tvAerial(-202.2, slope(-1.3) - 0.05, -77.9, 1.9, 0.6);
  // Pipes that bring the water of the upper roof down the corner of the wing, then to the ground.
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.045, 0x767c7c, true); };
  pipe(at(e + 0.03, 9.9, slope(e) - 0.16), at(e + 0.03, 9.9, slope(e) - 0.3), at(E + 0.12, N + 0.12, slope(e) - 0.62), at(E + 0.12, N + 0.12, lower(E) + 0.08));
  pipe(at(low + 0.03, 9.7, lower(low) - 0.16), at(LEAN + 0.02, N + 0.12, lower(low) - 0.5), at(LEAN + 0.02, N + 0.12, foot(LEAN, N) + 0.2));
}

/** Ledge of concrete along the white base, with its slab. */
function ledge() {
  const [a, b, out] = [W - 0.1, JOINT - 0.35, -0.95], low = Math.min(foot(a, out), foot(b, out));
  castSlab(at, [[a, 0], [a, out], [b, out], [b, 0]], () => 68.3, low, CONCRETE, 3);
}

export function addBridgeChalet() {
  valleyGable();
  eastSides();
  entrance();
  balcony();
  collector();
  roof();
  ledge();
}
