// Garage 92 of bare cinder blocks across the lane from house 172 (BD TOPO 86912): one slope of rusty corrugated sheets falling away from the lane, a tall
// plank door on its rail, a low door of lying boards. Poses of six panoramas of October 2024 solved with those of the house, roof fitted on the IGN LiDAR and
// drawn from the PCRS. The side on the meadow, which no photograph shows, is left blind.
import { color, mix, noise, seedRandom, smooth } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { laneCinderGarageAt } from "../../world/laneCinderGarage.js";
import { cappedStack } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { pierceWall } from "../openings.js";
import { planSides } from "../planSides.js";
import { climber, lattice } from "../facades/helpers.js";
import { beam, plank, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets } from "../rustySheets.js";
import { rock, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

/** Plan: the lane side is u = 0; the far wall runs from W0 to W1. Roof: its high edge, its two ends, its low edge. */
const S = 10.12, W0 = -4.95, W1 = -6.15, HIGH = 0.65, NORTH = -0.65, SOUTH = 10.8, low = (v) => mix(-5.45, -6.8, (v - NORTH) / (SOUTH - NORTH));
const BLOCK = 0xc8cac4, CONCRETE = 0xb5b2a8, WOOD = color(0x7c5c42).multiplyScalar(1.6), TAR = color(0x6a5040).multiplyScalar(2.1), SILVER = color(0x9a9284).multiplyScalar(2.4), RED = color(0x8f5a3c).multiplyScalar(2), EDGE = 0x8f9692;
const f = planSides(laneCinderGarageAt, { across: [-7, 0], along: [0, S] }), at = (u, v, y) => { const [x, z] = laneCinderGarageAt(u, v); return [x, y, z]; };
const roof = (u) => 74.1 + 0.164 * (u - 0.1), under = (u) => roof(u) - 0.17, soil = (u, v) => ground(...laneCinderGarageAt(u, v)), worn = (shade, k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 3.7 + 1.3));

function walls() {
  const lane = f.east(0), north = f.north(0), south = f.south(S), foot = soil(0.3, 8.1) + 0.06;
  const door = { a: 7.52, b: 8.62, y0: foot, y1: foot + 2, depth: 0.14, solid: true, reveal: CONCRETE }, great = { a: 2.3, b: 4.95, y0: soil(0.3, 3.6) + 0.08, y1: 72.6, depth: 0.2, solid: true, reveal: BLOCK }, window = { a: -3.8, b: -2.4, y0: 71.44, y1: 72.42, depth: 0.16, reveal: CONCRETE };
  lane.panel("block", 0, S, (v) => soil(0.3, v) - 0.35, under(0), BLOCK, [door, great]);
  north.panel("block", W0, 0, (u) => soil(u, -0.3) - 0.35, under, BLOCK);
  south.panel("block", W1, 0, (u) => soil(u, S + 0.3) - 0.35, under, BLOCK, [window]);
  const far = f.side([W0, 0], [W1, S], -1), place = (t) => mix(0, S, t / far.len);
  pierceWall(far, "block", { low: (t) => soil(mix(W0, W1, t / far.len) - 0.3, place(t)) - 0.35, high: (t) => under(mix(W0, W1, t / far.len)), shade: color(BLOCK) });
  // Tall door hung on its rail before the wall: planks brown under the roof, silvered towards the ground.
  const n = 15, w = 2.83 / n, y0 = great.y0, y1 = 72.72;
  lane.put("paint", 3.62, (y0 + y1) / 2, 0.05, 2.78, y1 - y0 - 0.04, 0.02, 0x1f1915);
  const { timber } = getBuildingContext().batches;
  for (let k = 0; k < n; k++) {
    const a = 2.2 + w * k + 0.005, b = a + w - 0.01, d = 0.09 + 0.008 * (k % 2), top = worn(noise(k * 7.7) < 0.35 ? RED : TAR, k * 2.1), foot = worn(SILVER, k * 1.3).lerp(TAR, 0.35);
    for (const [p, q, s, t] of [[y0, 71.3, foot, foot.clone().lerp(top, 0.55)], [71.3, y1, foot.clone().lerp(top, 0.55), top]]) {
      const c = [lane.point(a, p, d), lane.point(b, p, d), lane.point(b, q, d), lane.point(a, q, d)], uv = [[k * 0.31, p], [k * 0.31 + w, p], [k * 0.31 + w, q], [k * 0.31, q]], tones = [s, s, t, t], e = lane.e;
      if (e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0 !== lane.map(b) < lane.map(a)) for (const l of [c, uv, tones]) l.reverse();
      timber.blend(c, tones, uv);
    }
  }
  for (const v of [2.2, 5.03]) lane.put("timber", v, (y0 + y1) / 2, 0.065, 0.024, y1 - y0, 0.07, worn(TAR, v));
  lane.put("iron", 5, 72.86, 0.1, 5.2, 0.055, 0.03, 0x8d8477);
  for (const v of [2.75, 4.5]) { lane.put("iron", v, 72.55, 0.118, 0.055, 0.7, 0.012, 0x4a4038); lane.put("iron", v, 72.93, 0.12, 0.12, 0.12, 0.02, 0x4a4038); }
  // Low door of lying boards between its posts, concrete over it and at its foot.
  const m = 13;
  lane.put("paint", 8.07, (door.y0 + door.y1) / 2, -0.13, 1.1, 2, 0.012, 0x1d1713);
  for (let k = 0; k < m; k++) lane.put("timber", 8.07, door.y0 + (1.98 * (k + 0.5)) / m, -0.1, 0.96, 1.98 / m - 0.01, 0.04, worn(RED, k * 1.9));
  for (const v of [7.56, 8.58]) lane.put("timber", v, (door.y0 + door.y1) / 2, -0.06, 0.07, 2, 0.12, worn(WOOD, v));
  lane.put("aged", 8.07, door.y1 + 0.1, 0.006, 1.7, 0.2, 0.03, CONCRETE);
  lane.put("aged", 8.07, door.y0 - 0.1, 0.12, 1.4, 0.19, 0.5, CONCRETE);
  sash(south, window, 3, { shade: RED });
  south.put("aged", -3.1, window.y1 + 0.1, 0.006, 1.8, 0.2, 0.03, CONCRETE);
  for (let k = 0; k < 6; k++) south.put("iron", mix(-3.65, -2.55, k / 5), 71.93, -0.05, 0.018, 0.97, 0.018, 0x3b3a38);
}

function covering() {
  const { timber } = getBuildingContext().batches, long = SOUTH - NORTH, run = HIGH - low(SOUTH);
  const place = (d, t, h) => { const v = NORTH + t, u = HIGH - (d * (HIGH - low(v))) / run; return at(u, v, roof(u) + h); };
  // Sheets paler at both ends and along the low edge, rusty between.
  const bare = (d, t) => Math.max(0.75 * smooth(0.9, 0.2, t), 0.7 * smooth(long - 1.1, long - 0.3, t) * smooth(3.6, 5, d), (0.25 + 0.5 * smooth(4, 5.4, d)) * smooth(0.35, 0.65, noise(Math.floor(t / 0.28) * 4.3 + Math.floor(d / 2.4))));
  rustySheets(place, run, long, { seed: 92, bare, zinc: 0x94968f });
  const c = [place(0.03, 0.03, -0.045), place(0.03, long - 0.03, -0.045), place(run - 0.03, long - 0.03, -0.045), place(run - 0.03, 0.03, -0.045)];
  timber.quad(...skyward(c).reverse(), WOOD, [[0, 0], [long, 0], [long, run], [0, run]]);
  for (const t of [0, long]) { plank("paint", place(-0.01, t, 0.02), place(run, t, 0.02), 0.03, 0.14, EDGE); plank("timber", place(0.02, t + (t ? -0.04 : 0.04), -0.1), place(run - 0.02, t + (t ? -0.04 : 0.04), -0.1), 0.03, 0.1, WOOD); }
  plank("paint", place(-0.012, 0, 0.0), place(-0.012, long, 0.0), 0.02, 0.1, EDGE);
  // Rafters over the lane, purlins through both ends.
  for (let k = 0; k <= 13; k++) { const v = mix(NORTH + 0.15, SOUTH - 0.15, k / 13); beam("timber", at(HIGH - 0.04, v, under(HIGH) + 0.07), at(-0.05, v, under(0) + 0.07), 0.08, worn(WOOD, k)); }
  for (const u of [0.05, -1.7, -3.4, -4.9]) for (const [p, q] of [[NORTH + 0.05, 0.02], [S - 0.02, SOUTH - 0.05]]) beam("timber", at(u, p, under(u) + 0.02), at(u, q, under(u) + 0.02), 0.13, worn(WOOD, u + q));
  // Leaning post under the corner uphill, stack at the other end.
  beam("timber", at(-5.45, -0.35, soil(-5.45, -0.35) - 0.1), at(-5.1, -0.3, under(-5.1) - 0.04), 0.09, SILVER, true);
  cappedStack(laneCinderGarageAt(-4.6, 9.55), roof(-4.6) - 0.1, 75.42, [0.5, 0.5], f.south(S).e.yaw, 0xc2bdae, 3);
}

/** Garden left to itself south of the garage: a low kerb and a wire mesh on the lane, a picket gate gone green, a trellis on the wall. */
function garden() {
  const line = [[92.12, -38.75], [92.7, -40.1], [93.25, -41.3], [93.82, -42.55]], posts = [], wire = 0x737a70;
  rubbleWall(line, { height: 0.2, width: 0.24, material: "masonry", shade: 0xa9a08c, cap: 0x9d968a, seed: 92 });
  for (let k = 1; k < line.length; k++) for (const t of k > 1 ? [0.5, 1] : [0, 0.5, 1]) posts.push([mix(line[k - 1][0], line[k][0], t) - 0.2, mix(line[k - 1][1], line[k][1], t) - 0.08]);
  const up = ([x, z], h) => [x, ground(x, z) + h, z];
  for (const [k, p] of posts.entries()) beam("timber", up(p, -0.3), up([p[0] + 0.05 * (noise(k * 3.3) - 0.5), p[1]], 1.12), 0.045, worn(SILVER, k), true);
  for (let k = 1; k < posts.length; k++) {
    const [a, b] = [posts[k - 1], posts[k]], between = (t, h) => { const p = up(a, h), q = up(b, h); return p.map((c, i) => mix(c, q[i], t)); };
    for (let h = 0.08; h < 1.1; h += 0.2) beam("iron", between(0, h), between(1, h), 0.004, wire);
    for (let t = 0.1; t < 1; t += 0.2) beam("iron", between(t, 0.08), between(t, 1.08), 0.004, wire);
  }
  // Gate: seven flat pickets on two rails between two square posts, its green paint half gone.
  const gate = segment([91.68, -37.72], [92.08, -38.62], -1), sill = ground(91.9, -38.2) + 0.1, green = color(0x6f8a76).multiplyScalar(1.25), bare = color(0xa9a48c).multiplyScalar(1.35);
  for (const u of [-0.05, gate.len + 0.05]) beam("timber", gate.at(u, sill - 0.4, 0), gate.at(u, sill + 1.06, 0), 0.055, green.clone().multiplyScalar(0.8));
  for (const y of [sill + 0.18, sill + 0.92]) beam("timber", gate.at(0, y, -0.03), gate.at(gate.len, y + 0.02, -0.03), 0.06, green, false, 0.03);
  for (let k = 0; k < 7; k++) { const u = 0.07 + (k * (gate.len - 0.14)) / 6; beam("timber", gate.at(u, sill, 0.0), gate.at(u, sill + 0.96 + 0.03 * noise(k), 0.0), 0.085, green.clone().lerp(bare, 0.35 + 0.5 * noise(k * 5.7)), false, 0.018); }
  lattice(f.south(S).e, ...[-1.95, -0.95].map((u) => f.south(S).map(u)).sort((p, q) => p - q), soil(-1.4, S + 0.2) + 0.35, soil(-1.4, S + 0.2) + 1.95, 0.06, 0x3c6558, 0.16);
}

/** Foot of the wall uphill (2NwsE4B6, cxYDtN6N): bed held by a low heap of field stones, cistern under a thick worn lid with its ring, stones set aside behind it. */
function uphill() {
  const wall = f.north(0), random = seedRandom(9207), tones = [0xb3ab98, 0x9c9a8e, 0xb9a684, 0x8e8c80, 0xc2bba8];
  const stone = (u, v, high, size) => { const [x, z] = laneCinderGarageAt(u, v); rock(x, ground(x, z) + high, z, size * (1 + 0.5 * random()), size * (0.62 + 0.2 * random()), size * (0.8 + 0.3 * random()), random() * 6, tones[Math.floor(random() * 5)], random() * 60); };
  // Each course lies further back on the one below.
  for (const [v, high, size, from, to] of [[-0.95, 0.03, 0.15, -3.1, -0.75], [-0.74, 0.15, 0.14, -3.05, -0.85], [-0.5, 0.25, 0.13, -3.05, -0.95], [-0.25, 0.3, 0.13, -3, -1.05]])
    for (let u = from; u < to; u += size * 1.75) stone(u + 0.05 * random(), v + 0.08 * (random() - 0.5), high + 0.03 * random(), size);
  // Nettles between the stones and the wall.
  climber(wall.e, Array.from({ length: 11 }, (_, k) => { const s = Math.abs(wall.map(-3.15 + k * 0.2)), y = soil(-3.15 + k * 0.2, -0.3) + 0.26, h = 0.24 + 0.42 * noise(k * 3.1), lean = 0.12 * (noise(k * 7.7) - 0.5); return [[s, y], [s + lean, y + h * 0.5], [s + 2 * lean, y + h]]; }), { tones: [0x6f8f42, 0x86a24c, 0x9aae58, 0x5f7f3a], size: 0.085, perMetre: 85, spread: 0.2, deep: 0.26, seed: 41 });
  const base = soil(-4.25, -0.7), lid = base + 0.56, RAW = 0xaaa595;
  wall.put("aged", -4.25, (base - 0.3 + lid - 0.15) / 2, 0.56, 1.42, lid - 0.15 - base + 0.3, 1.1, 0xc9c2b2);
  castSlab((u, v, y) => at(u, v, y), [[-5.1, -0.02], [-3.42, -0.02], [-3.4, -1.18], [-3.5, -1.27], [-5.02, -1.3], [-5.12, -1.16]], () => lid, lid - 0.16, RAW);
  wall.put("aged", -4.25, lid - 0.155, 0.64, 1.64, 0.012, 1.2, 0x77736a);
  const ring = (t) => at(-4.3 + 0.075 * Math.cos(t), -0.7, lid - 0.01 + 0.085 * Math.sin(t));
  for (let k = 0; k < 6; k++) beam("iron", ring((k * Math.PI) / 6), ring(((k + 1) * Math.PI) / 6), 0.009, 0x5a4438, true);
  // Stones set aside, dry, in three courses.
  for (const [row, n] of [5, 4, 3].entries()) for (let k = 0; k < n; k++) for (const v of [-1.75, -2.1, -2.42].slice(0, 3 - (row > 1))) stone(-6.1 + row * 0.13 + k * 0.27, v - row * 0.04, 0.08 + row * 0.21, 0.165);
}

export function addLaneCinderGarage() {
  walls();
  covering();
  garden();
  uphill();
}
