// Shed 10 against house 169 (BD TOPO 216583925): old galvanised sheets streaked with rust, front closed with weathered boards over rusted panels. Roof fitted on
// the IGN LiDAR, lane front from the panorama NUKbr1IS (October 2024), valley side and east gable by logic.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { yellowLaneAt } from "../../world/yellowLaneHouse.js";
import { worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { planSides, plankDoor } from "../planSides.js";
import { beam, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";

const shedAt = (u, v) => [-30.9 + 0.9842 * u + 0.1771 * v, 47.3 - 0.1771 * u + 0.9842 * v];
const E = 8.4, N = -2.72, S = 2.72, EAVE = 3.05, END = 8.75, high = (v) => 52.18 - 0.55 * Math.abs(v);
const at = (u, v, y) => { const [x, z] = shedAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...shedAt(u, v));
/** The sheets stop against the wall of the house and the low wall before it. */
const start = (v) => { const [p, q] = [yellowLaneAt(9.52, -3), yellowLaneAt(9.52, 4)], plan = ([x, z]) => [0.9842 * (x + 30.9) - 0.1771 * (z - 47.3), 0.1771 * (x + 30.9) + 0.9842 * (z - 47.3)], [[a, c], [b, d]] = [plan(p), plan(q)]; return mix(a, b, (v - c) / (d - c)); };
const OLD = color(0x7a6e60).multiplyScalar(1.45), BEAM = color(0x5e4c3c).multiplyScalar(1.4), ZINC = color(0x85847a), RUST = color(0x7a4a34), GREEN = 0x3f6a52;
const f = planSides(shedAt, { across: [-2, 10], along: [-4, 4] });

/** One slope of sheets: every pan between two ribs is one skin whose colour runs from bare metal to rust. */
function slope(way) {
  const { paint, timber } = getBuildingContext().batches, pans = 20, p = (k, share, v, h) => { const u = mix(start(v), END, (k + share) / pans); return at(u, v, high(v) + h); };
  const rows = way < 0 ? [[0, 2.3, 0.02], [2.22, EAVE, 0]] : [[0, EAVE, 0.02]], ribs = [0, 0.32, 0.72, 1], steps = [0, 0.1, 0.22, 0.38, 0.55, 0.72, 0.88, 1];
  for (const [r, [from, to, lift]] of rows.entries()) for (let k = 0; k < pans; k++) {
    const rusty = noise(k * 7.3 + r * 3.1 + way), [head, tail] = [0.55 * noise(k * 5.7 + r * 8.1 + way), 0.5 + 0.7 * noise(k * 9.1 + r * 2.3 - way)];
    // A streak of rust runs down the middle of the pan between two places of the slope.
    const stain = (i, j) => { const t = steps[j], streak = t > head && t < tail ? 0.55 + 0.45 * noise(k * 4.3 + j * 0.6 + r) : 0.05; return color(ZINC).multiplyScalar(0.92 + 0.16 * noise(k * 3.1 + r)).lerp(RUST, i === 1 || i === 2 ? streak * (rusty > 0.3 ? 1 : 0.25) : 0.12 * noise(k + j)); };
    for (let i = 0; i < 3; i++) for (let j = 0; j < 7; j++) {
      const v0 = way * mix(from, to, steps[j]), v1 = way * mix(from, to, steps[j + 1]), corners = [[p(k, ribs[i], v0, lift), stain(i, j)], [p(k, ribs[i + 1], v0, lift), stain(i + 1, j)], [p(k, ribs[i + 1], v1, lift), stain(i + 1, j + 1)], [p(k, ribs[i], v1, lift), stain(i, j + 1)]];
      const ordered = skyward(corners.map(([q]) => q))[0] === corners[0][0] ? corners : corners.slice().reverse();
      paint.blend(ordered.map(([q]) => q), ordered.map(([, c]) => c), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    plank("paint", p(k, 0.02, way * (from + 0.03), lift + 0.012), p(k, 0.02, way * (to - 0.005), lift + 0.012), 0.05, 0.035, color(ZINC).multiplyScalar(1.12));
  }
  const corner = (u, v) => at(u, v, high(v) - 0.06);
  timber.quad(...skyward([corner(start(0), 0), corner(END, 0), corner(END, way * EAVE), corner(start(way * EAVE), way * EAVE)]).reverse(), BEAM);
  paint.quad(...skyward([[0, 0.05], [0.18, 0.05]].flatMap(([v, h], k) => { const ends = [at(start(way * v), way * v, high(v) + h), at(END, way * v, high(v) + h)]; return k ? ends.reverse() : ends; })), color(0x8b9496));
  plank("timber", at(END + 0.02, 0, high(0) - 0.06), at(END + 0.02, way * EAVE, high(EAVE) - 0.06), 0.03, 0.16, worn(OLD, way + 3));
}

/** Weathered boards on their dark backing. */
function clad(s, a, b, low, top, holes = [], cuts = []) {
  s.panel("paint", a, b, low, top, 0x1f1a16, holes, cuts);
  lappedBoards(s, a, b, (t) => (typeof low === "function" ? low(t) : low) - 0.02, (t) => top(t) - 0.02, OLD, { pitch: 0.2, holes, batch: "timber", wear: 0.3 });
}

/** East gable: boards silvered by the rain, still red where the roof covers them, a pale batten at mid height, and the low door at the lane side. */
function gable(s, door, under) {
  const dark = 0x1f1a16, n = 26, wide = (S - N) / n, GREY = color(0x978d80).multiplyScalar(1.75), RED = color(0xa04a1e).multiplyScalar(1.6), low = (t) => soil(E + 0.1, t) - 0.2;
  s.panel("paint", N, S, low, under, dark, [door], [0]);
  for (let k = 0; k < n; k++) {
    const t = N + wide * (k + 0.5), over = k % 2, top = under(t) - 0.02, tint = 0.72 + 0.5 * noise(k * 6.29), red = 0.35 + 1.15 * noise(k * 3.7) ** 1.4, inside = t > door.a - 0.02 && t < door.b + 0.02;
    const put = (y0, y1, tone) => s.put("timber", t, (y0 + y1) / 2, over ? 0.046 : 0.024, over ? wide * 1.12 : wide * 0.99, y1 - y0, 0.026, tone);
    const foot = (inside ? door.y1 + 0.02 : low(t)) - 0.05 * noise(k * 2.9), body = top - red;
    put(foot, body, GREY.clone().multiplyScalar(tint));
    // The colour of the resin fades over a hand or two.
    for (let i = 0; i < 4; i++) put(body + (red * i) / 4, body + (red * (i + 1)) / 4, GREY.clone().lerp(RED, 0.25 + 0.22 * i).multiplyScalar(tint));
  }
  const mid = door.y1 + 0.12, pale = color(0xb5aa9a).multiplyScalar(1.8);
  s.put("timber", (door.b + 0.12 + S) / 2, mid + 0.04, 0.075, S - door.b - 0.12, 0.07, 0.03, pale);
  s.put("timber", (door.a + door.b) / 2, mid - 0.06, 0.07, door.b - door.a + 0.2, 0.09, 0.05, pale.clone().multiplyScalar(0.8));
  for (const t of [door.a - 0.05, door.b + 0.05]) s.put("timber", t, (door.y0 + door.y1) / 2, 0.07, 0.1, door.y1 - door.y0 + 0.1, 0.05, pale.clone().multiplyScalar(0.75));
  plankDoor(s, door, color(0x7a4a30).multiplyScalar(1.7), 6);
}

export function addRustyShed() {
  for (const way of [-1, 1]) slope(way);
  const under = (v) => high(v) - 0.09, front = f.north(N), from = start(N) + 0.03, band = 49.82;
  clad(front, from, E, band, () => under(N));
  // Rusted panels from the ground to the boards, each a little askew.
  front.panel("paint", from, E, (u) => soil(u, N) - 0.25, band, 0x1f1a16);
  for (let k = 0; k < 9; k++) {
    const [a, b] = [mix(from, E, k / 9), mix(from, E, (k + 1) / 9)], m = (a + b) / 2, low = Math.min(soil(a, N - 0.1), soil(b, N - 0.1)) - 0.12, top = band + 0.05 * ((k * 5) % 3);
    front.put("rustedZinc", m, (low + top) / 2, 0.02 + 0.008 * (k % 2), b - a + 0.03, top - low, 0.012, worn(color(0x86604a).multiplyScalar(1.5), k * 2.3, 0.35));
  }
  // Rail of green pipes along the lane.
  const v = N - 0.42, spot = (u, h) => at(u, v, soil(u, v) + h);
  for (let k = 0; k <= 5; k++) beam("paint", spot(mix(0.2, E, k / 5), -0.1), spot(mix(0.2, E, k / 5), 0.82), 0.03, GREEN, true);
  for (const h of [0.36, 0.8]) for (let k = 0; k < 5; k++) beam("paint", spot(mix(0.2, E, k / 5), h), spot(mix(0.2, E, (k + 1) / 5), h), 0.024, GREEN, true);

  const east = f.east(E), door = { a: -2.15, b: -1.15, y0: soil(E + 0.3, -1.65) + 0.03, y1: soil(E + 0.3, -1.65) + 1.85, depth: 0.12, solid: true };
  gable(east, door, under);
  const south = f.south(S), west = start(S), sill = 48.3;
  south.panel("masonry", west, E, (u) => soil(u, S + 0.2) - 0.3, sill, 0xb0a998);
  clad(south, west, E, sill, () => under(S));
}
