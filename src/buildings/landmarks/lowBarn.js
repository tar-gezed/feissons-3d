// Low barn 94 below barn 77 (BD TOPO 86906): schist slabs with rusty sheets along the south eave, the north lean-to and the south-east verge, pale old render on
// the valley side, rubble under grey boards on the others. Roof fitted on the IGN LiDAR and drawn from the PCRS; north and east walls from the photograph p85 of
// December 2026, valley front from the aerial view DJI_0114; the openings nobody has photographed follow logic. Clutter left out.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { lowBarnAt } from "../../world/lowBarn.js";
import { worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { roofing } from "../houseKit.js";
import { planSides, plankDoor } from "../planSides.js";
import { plank } from "../primitives.js";
import { leaf, sash } from "./crossedFarm.js";

/** Walls: the lean-to on the hill side stops at `turn`; `ridge` and slopes of the roof. */
const W = -2.95, E = 7.1, S = 3.0, N = -2.15, LEAN = -4.05, TURN = 2.2, RIDGE = -0.12, TOP = 73.97;
const RUST = 0x957a6c, OLD_RUST = 0x92897a, SLAB = 0x7a7a6e, LIME = 0xd9d3c4, RUBBLE = 0xb5afa1, WOOD = color(0x6c6156).multiplyScalar(1.4), AGED = color(0x7c6650).multiplyScalar(1.4), BEAM = color(0x74604c).multiplyScalar(1.4), VERGE = 0x6d665e;
const high = (v) => TOP - (v > RIDGE ? 0.505 : 0.465) * Math.abs(v - RIDGE), under = (v) => high(v) - 0.12;
const at = (u, v, y) => { const [x, z] = lowBarnAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...lowBarnAt(u, v)), foot = (u, v) => soil(u, v) - 0.3;
const f = planSides(lowBarnAt, { across: [-4, 8], along: [-5, 4] });
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.24, ...more }), solid = { solid: true };

/** Weathered boards as far as the roof, on their dark backing. */
function clad(s, a, b, from, top, shade, holes = [], cuts = []) {
  s.panel("paint", a, b, from, top, 0x1f1b18, holes, cuts);
  lappedBoards(s, a, b, from - 0.03, (t) => (typeof top === "function" ? top(t) : top) - 0.03, shade, { pitch: 0.21, holes, batch: "timber", wear: 0.3 });
}

function walls() {
  const south = f.south(S), east = f.east(E), north = f.north(N), lean = f.north(LEAN), side = f.east(TURN), west = f.west(W);
  const window = opening(3.2, 3.85, 70.25, 71.15), stable = opening(5.2, 6.35, soil(5.8, S + 0.3) + 0.03, soil(5.8, S + 0.3) + 2.05, solid);
  south.panel("limed", W, E, (u) => foot(u, S + 0.2), under(S), LIME, [window, stable]);
  sash(south, window, 1, { shade: WOOD });
  plankDoor(south, stable, WOOD, 7);

  const split = 71.15, gate = opening(-0.95, 1.15, soil(E + 0.4, 0.1) + 0.03, 70.85, { ...solid, depth: 0.3 }), hay = opening(-0.55, 0.65, 71.7, 73.05, solid);
  east.panel("masonry", N, S, (v) => foot(E + 0.2, v), split, RUBBLE, [gate]);
  plankDoor(east, gate, WOOD, 12);
  clad(east, N, S, split, under, WOOD, [hay], [RIDGE]);
  leaf(east, hay, AGED, { n: 8, d: -0.06 });
  east.put("timber", (N + S) / 2, split - 0.02, 0.07, S - N + 0.1, 0.17, 0.16, worn(BEAM, 3));

  // Hill side: a low wall of rubble with boards under the eave, the lean-to closed with old boards.
  north.panel("masonry", TURN, E, (u) => foot(u, N - 0.2), 71.9, RUBBLE);
  clad(north, TURN, E, 71.9, under(N), WOOD);
  const door = opening(-1.7, -0.45, soil(-1, LEAN - 0.3) + 0.03, under(LEAN) - 0.2, solid);
  lean.panel("masonry", W, door.a, (u) => foot(u, LEAN - 0.2), 70.5, RUBBLE);
  lean.panel("masonry", door.b, TURN, (u) => foot(u, LEAN - 0.2), 70.5, RUBBLE);
  clad(lean, W, door.a, 70.5, under(LEAN), AGED);
  clad(lean, door.a, door.b, door.y1, under(LEAN), AGED);
  clad(lean, door.b, TURN, 70.5, under(LEAN), AGED);
  plankDoor(lean, door, WOOD, 7);
  side.panel("masonry", LEAN, N, (v) => foot(TURN + 0.2, v), 70.5, RUBBLE);
  clad(side, LEAN, N, 70.5, under, AGED);
  west.panel("masonry", LEAN, S, (v) => foot(W - 0.2, v), under, RUBBLE, [], [RIDGE]);
}

function roof() {
  const back = (x, z) => [0.853 * (x - 126.2) + 0.5219 * (z + 20.2), -0.5219 * (x - 126.2) + 0.853 * (z + 20.2)], uv = ([x, , z]) => back(x, z).map((k) => k / 2), on = (x, z) => high(back(x, z)[1]);
  const ring = (points) => points.map(([u, v]) => lowBarnAt(u, v)), [w, e, s, n, low, turn] = [-3.4, 7.75, 3.5, -2.65, -4.5, 2.65], skew = 1.5, west = (v) => (v > 0 ? w + (skew * v) / s : w), rust = 1.95, end = 6.7;
  roofing([
    [ring([[west(rust), rust], [e, rust], [e, s], [west(s), s]]), on, "rustedZinc", RUST], [ring([[end, RIDGE], [e, RIDGE], [e, rust], [end, rust]]), on, "rustedZinc", RUST],
    [ring([[w, low], [turn, low], [turn, -2.05], [w, -2.05]]), on, "rustedZinc", OLD_RUST],
    [ring([[w, RIDGE], [end, RIDGE], [end, rust], [west(rust), rust], [w, 0]]), on, "tiles", SLAB],
    [ring([[w, -2.05], [turn, -2.05], [turn, RIDGE], [w, RIDGE]]), on, "tiles", SLAB], [ring([[turn, n], [e, n], [e, RIDGE], [turn, RIDGE]]), on, "tiles", SLAB],
  ], uv, { fascia: VERGE, timber: BEAM, gutters: 0x7c7168, skip: (a, b) => [a, b].every(([x, , z]) => Math.abs(back(x, z)[0] - turn) < 0.03 && back(x, z)[1] > n - 0.03) });
  // Joints of the rusty sheets, ridge under a folded strip.
  const p = (u, v, h) => at(u, v, high(v) + h), tint = (k) => [0x7c625a, 0x8e8078, 0x6e5850][k % 3];
  for (let k = 0; k <= 11; k++) { const t = k / 11, top = mix(west(rust), e - 0.03, t), foot = mix(west(s), e - 0.03, t); plank("paint", p(top, rust + 0.02, 0.02), p(foot, s - 0.02, 0.02), 0.035, 0.04, tint(k)); }
  for (let k = 0; k <= 6; k++) { const u = mix(w + 0.03, turn - 0.03, k / 6); plank("paint", p(u, -2.08, 0.02), p(u, low + 0.02, 0.02), 0.035, 0.04, tint(k + 1)); }
  for (const o of [-1, 1]) plank("paint", p(w + 0.05, RIDGE + 0.09 * o, 0.035), p(e - 0.05, RIDGE + 0.09 * o, 0.035), 0.17, 0.014, 0x6f675f);
  // Purlins under the two gables, verge boards outside the slabs.
  for (const v of [-1.75, RIDGE, 1.3, 2.65]) plank("timber", at(E, v, high(v) - 0.26), at(e - 0.06, v, high(v) - 0.26), 0.16, 0.18, worn(BEAM, v));
  for (const [a, b] of [[RIDGE, s], [RIDGE, n]]) plank("timber", at(e + 0.02, a, high(a) - 0.07), at(e + 0.02, b, high(b) - 0.07), 0.026, 0.2, worn(AGED, b));
}

export function addLowBarn() {
  walls();
  roof();
}
