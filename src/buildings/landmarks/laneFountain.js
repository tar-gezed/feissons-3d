// Covered fountain of the lane, against the bank (Street View I0BsssgAAj, cxVDCIrfwNDD, WMmd_q, October 2024): two troughs
// end to end on a cast step, rubble wall with old boards and ivy above it, corrugated roof with its gutter. Cameras solved
// on the slab, whose ends come from the Savoie PCRS; levels checked on the LiDAR road.
import { mix, noise, smooth } from "../../core/utils.js";
import { climber } from "../facades/helpers.js";
import { beam, box, fixtureBox, plank, pottedFlowers, profile, segment } from "../primitives.js";
import { rustySheets } from "../rustySheets.js";
import { pinned } from "../signBoards.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab, trough, waterJet } from "../trough.js";
import { addLaneBank } from "./laneBank.js";
import { weatheredBoards } from "../weatheredBoards.js";

/** Along the slab from its west end, then towards the bank. */
const at = (u, v, y) => [-0.75 + 0.888 * u + 0.459 * v, y, 73.79 + 0.459 * u - 0.888 * v];
const plan = (u, v) => { const [x, , z] = at(u, v, 0); return [x, z]; };
const floorAt = (u) => 35.5 - 0.071 * u, YAW = -Math.atan2(0.459, 0.888);
const EAVE = -0.05, RIDGE = 1.6, REAR = 2.85, WALL = 1.9, WEST = -0.5, EAST = 6.2;
const roofAt = (v) => 38.27 - 0.515 * Math.abs(v - RIDGE);
const RED = 0x8a5c43, OLD = 0x9c7b5d, LIME = 0xcfccc0, CAST = 0x98958a, IRON = 0x8a5f52;
const IVY = [0x2f4526, 0x3b522c, 0x4a5c33, 0x5b5a33];

function shelter() {
  castSlab((u, v, y) => at(u, v, y), [[-0.1, 0], [5.77, 0], [5.77, WALL], [-0.1, WALL]], (u) => floorAt(u), 34.3, CAST, 2);
  // West end: limewashed pier under the post, then the wall that holds the bank.
  box("aged", ...at(-0.16, 0.26, 35.55), 0.42, 1.16, 0.4, YAW, LIME);
  renderedWall([plan(-0.2, 0.42), plan(-0.2, WALL + 0.2)], { width: 0.28, material: "aged", shade: LIME, topAt: () => 36.2, base: () => 35.1 });
  rubbleWall([plan(-0.05, WALL + 0.2), plan(5.75, WALL + 0.2)], { topAt: (x) => 36.6 - 0.035 * (x + 0.8), width: 0.4, shade: 0x8f8c84, cap: 0x99958b, seed: 140 });
  // Old boards on the wall up to the roof, seen from both sides.
  for (const [orient, d, shades, seed] of [[-1, 0, [0x8f6a50, 0x7b4b34], 14], [1, 0.03, [0x8d7b69, 0x6b4d3b], 71]]) {
    const e = segment(plan(-0.2, WALL + 0.24 + d), plan(5.7, WALL + 0.24 + d), orient);
    weatheredBoards(e, 0, e.len, (u) => 36.52 - 0.03 * u, () => roofAt(WALL + 0.24) - 0.12, shades, { seed, width: 0.14, depth: 0.012 });
  }
  const west = segment(plan(-0.2, WALL + 0.2), plan(-0.2, 0.5), 1);
  weatheredBoards(west, 0, west.len, () => 36.18, (u) => roofAt(WALL + 0.2 - Math.min(west.len, Math.max(0, u))) - 0.12, [0x9b7d64, 0x7a4d37], { seed: 33, width: 0.17, depth: 0.012 });
  // Posts, plate, braces, purlins with their heavy noses, rafters.
  beam("timber", at(-0.16, 0.24, 36.12), at(-0.16, 0.24, roofAt(0.24) - 0.3), 0.26, RED);
  beam("timber", at(5.42, 0.24, floorAt(5.42) - 0.03), at(5.42, 0.24, roofAt(0.24) - 0.3), 0.22, 0xa68a6c);
  plank("timber", at(-0.45, 0.24, roofAt(0.24) - 0.2), at(5.95, 0.24, roofAt(0.24) - 0.2), 0.2, 0.22, RED);
  plank("timber", at(-0.45, RIDGE, roofAt(RIDGE) - 0.22), at(5.95, RIDGE, roofAt(RIDGE) - 0.22), 0.18, 0.2, RED);
  plank("timber", at(-0.45, 2.5, roofAt(2.5) - 0.2), at(5.95, 2.5, roofAt(2.5) - 0.2), 0.16, 0.18, RED);
  plank("timber", at(-0.06, 0.24, 36.75), at(0.55, 0.24, roofAt(0.24) - 0.3), 0.11, 0.12, RED);
  plank("timber", at(5.44, 0.33, 35.95), at(5.44, 1.5, 37.22), 0.12, 0.14, 0xb09a7e);
  plank("timber", at(5.44, 0.2, 37.3), at(5.44, WALL + 0.25, 37.3), 0.14, 0.16, OLD);
  for (let k = 0; k <= 7; k++) for (const v of [EAVE + 0.06, REAR - 0.06]) plank("timber", at(mix(WEST + 0.08, EAST - 0.08, k / 7), v, roofAt(v) - 0.07), at(mix(WEST + 0.08, EAST - 0.08, k / 7), RIDGE, roofAt(RIDGE) - 0.07), 0.08, 0.09, k % 2 ? RED : 0x7c5540);
  // East gable: boards of uneven length under the roof, half hidden by the ivy.
  for (const [orient, d, seed] of [[1, 0, 5], [-1, -0.03, 47]]) {
    const e = segment(plan(5.52 + d, WALL + 0.25), plan(5.52 + d, 0.45), orient);
    weatheredBoards(e, 0, e.len, (u) => 37.2 - 0.05 * Math.sin(u * 23), (u) => roofAt(WALL + 0.25 - Math.min(e.len, Math.max(0, u))) - 0.1, [0x8f5b43, 0x74432f], { seed, width: 0.15, depth: 0.012 });
  }
}

function roof() {
  // Old zinc, still pale on the crests, gone to rust in the hollows and towards the east (XKZTkz31).
  const WAVE = 0.0764, hollow = (t) => ((t / WAVE) % 1) > 0.5;
  const worn = (d, t) => 0.94 - 0.2 * smooth(0.9, 3.4, t + 0.7 * Math.sin(d * 2.3 + t)) - (hollow(t) ? 0.3 + 0.4 * noise(Math.floor(t / WAVE)) : 0);
  for (const [way, reach] of [[-1, RIDGE - EAVE], [1, REAR - RIDGE]]) rustySheets((d, t, h) => at(WEST + t, RIDGE + way * d, roofAt(RIDGE + d) + h), reach, EAST - WEST, { seed: 140 + way, zinc: 0x777d7c, bare: worn, cap: 0.16, capBare: 0.8, hollows: 0.38 });
  const g = EAVE - 0.07, y = roofAt(EAVE) - 0.09;
  beam("paint", at(WEST - 0.05, g, y + 0.02), at(EAST + 0.1, g, y - 0.03), 0.065, 0x6f7678, true);
  const pipe = [[EAST - 0.05, g, y - 0.05], [EAST - 0.05, g, y - 0.3], [5.62, 0.12, y - 0.72], [5.62, 0.12, 35.95]];
  for (let k = 1; k < pipe.length; k++) beam("paint", at(...pipe[k - 1]), at(...pipe[k]), 0.045, 0x6f7678, true);
  beam("paint", at(5.62, 0.12, 36.02), at(5.62, 0.12, 34.75), 0.052, 0x565d61, true);
}

function fountain() {
  const rim = 35.87, second = 35.74;
  const tap = [at(1.0, 1.05, 36.38), at(1.2, 1.12, 36.37), at(1.24, 1.13, 36.3)];
  trough((u, v, y) => at(1.09 + u, 0.8 + v, y), { length: 2.33, width: 0.82, top: rim, foot: 35.2, floor: 35.45, wall: 0.13, lean: 0.03, corner: 0.05, water: rim - 0.09, spout: [tap[2][0], tap[2][2]], shade: 0xa3a199, inside: 0x3f4032 });
  trough((u, v, y) => at(3.43 + u, 0.8 + v, y), { length: 1.75, width: 0.78, top: second, foot: 35.05, floor: 35.3, wall: 0.12, lean: 0.03, corner: 0.05, water: second - 0.08, shade: 0x97958b, inside: 0x3f4032 });
  castSlab((u, v, y) => at(u, v, y), [[1.14, 0.6], [3.36, 0.62], [3.36, 0.9], [1.14, 0.9]], (u) => floorAt(u) + 0.13, 35, 0x9b988d, 4);
  // Dark covers over the first trough, plants on them and along the rim.
  for (const [u, w, shade] of [[2.02, 0.4, 0x5e564c], [2.46, 0.44, 0x4c4a45], [2.92, 0.4, 0x8a7a64]]) box("timber", ...at(u, 1.22, rim + 0.018), w, 0.03, 0.94, YAW + 0.02, shade);
  for (const [u, v, r] of [[2.92, 1.1, 0.13], [3.32, 1.2, 0.17]]) {
    const [x, , z] = at(u, v, 0), low = rim + 0.03;
    profile(x, low, z, [[r * 0.68, 0], [r * 0.95, r * 1.35], [r * 1.06, r * 1.36], [r * 1.06, r * 1.66], [r * 0.9, r * 1.62]], 0, "paint", 0x84533e, 16);
    pottedFlowers(x, low + r * 1.55, z, r * 1.1, [0xc81a28, 0xdc3646], { kind: r > 0.15 ? "geranium" : "green" });
  }
  // Pillar of the drinking tap with its cast plate, spout over the first trough.
  box("aged", ...at(0.84, 0.94, 35.9), 0.38, 1.34, 0.44, YAW, 0xa8a69c);
  box("aged", ...at(0.84, 0.94, 36.59), 0.46, 0.05, 0.52, YAW, 0xb0aea4);
  const face = segment(plan(0.65, 0.72), plan(1.03, 0.72), -1);
  fixtureBox(face, "paint", 0.17, 36.2, 0.008, 0.23, 0.35, 0.016, 0x6b3d34);
  fixtureBox(face, "paint", 0.17, 36.2, 0.02, 0.17, 0.28, 0.012, 0x7b483d);
  fixtureBox(face, "paint", 0.17, 36.475, 0.006, 0.1, 0.075, 0.01, 0x2b5aa6);
  const [x, , z] = at(0.86, 1.0, 0);
  profile(x, 36.62, z, [[0.09, 0], [0.13, 0.15], [0.14, 0.15], [0.14, 0.18]], 0, "paint", 0x59665a, 14);
  pottedFlowers(x, 36.77, z, 0.15, undefined, { kind: "green" });
  for (let k = 1; k < tap.length; k++) beam("paint", tap[k - 1], tap[k], 0.026, 0x9a5b3a, true);
  waterJet([tap[2][0], 36.29, tap[2][2]], [tap[2][0], rim - 0.09, tap[2][2]]);
}

function gate() {
  const e = segment(plan(0.03, 0.76), plan(0.65, 0.76), -1), [a, b, low, mid, high] = [0.02, 0.6, 35.6, 36.03, 36.46];
  for (const [p, q] of [[[a, low], [a, high]], [[b, low], [b, high]], [[a, low], [b, low]], [[a, mid], [b, mid]], [[a, high], [b, high]]]) beam("paint", e.at(...p, 0), e.at(...q, 0), 0.034, IRON);
  for (const [y0, y1] of [[low, mid], [mid, high]]) for (const [y, h, d] of [[y0, y1, 0.006], [y1, y0, -0.006]]) beam("paint", e.at(a, y, d), e.at(b, h, d), 0.018, IRON);
}

function details() {
  // White panel behind the west pier, two sheets pinned on it.
  const e = segment(plan(0.06, 1.12), plan(0.06, 0.42), 1);
  fixtureBox(e, "paint", 0.35, 36.72, 0.0, 0.7, 0.74, 0.025, 0xc9c6bb);
  pinned(3, e, 0.24, 36.8, 0.0125, 0.2);
  pinned(0, e, 0.48, 36.76, 0.0125, 0.2);
  // Pots hung from the roof and from the post, zinc tub of flowers, old press turned into a planter.
  const pot = (u, v, y, r, shade) => {
    const [x, , z] = at(u, v, 0);
    profile(x, y, z, [[r * 0.72, 0], [r, r * 1.5], [r * 1.08, r * 1.5], [r * 1.08, r * 1.8]], 0, "paint", shade, 14);
    pottedFlowers(x, y + r * 1.65, z, r * 1.5, undefined, { kind: "green" });
    return [x, y + r * 1.8, z];
  };
  const [x, y, z] = pot(2.1, 0.85, 36.72, 0.1, 0x7f8d8c);
  beam("iron", [x, y, z], [x, roofAt(0.85) - 0.08, z], 0.01, 0x5a5c5a);
  pot(5.3, 0.06, 36.8, 0.095, 0x7f4d3a);
  pot(5.3, 0.06, 36.15, 0.09, 0x8b9090);
  const tub = at(4.2, 0.4, floorAt(4.2) - 0.02);
  profile(...tub, [[0.24, 0], [0.31, 0.3], [0.325, 0.31], [0.31, 0.33]], 0, "zinc", 0x8f9a98, 20);
  pottedFlowers(tub[0], tub[1] + 0.26, tub[2], 0.31, undefined, { kind: "green" });
  const press = at(4.92, 0.42, floorAt(4.92) - 0.02);
  for (let k = 0; k < 18; k++) {
    const a = (k * Math.PI) / 9;
    beam("timber", [press[0] + 0.23 * Math.cos(a), press[1], press[2] + 0.23 * Math.sin(a)], [press[0] + 0.21 * Math.cos(a), press[1] + 0.52, press[2] + 0.21 * Math.sin(a)], 0.06, k % 3 ? 0x8f7a69 : 0x7a6455, false, 0.02);
  }
  for (const h of [0.08, 0.44]) profile(press[0], press[1] + h, press[2], [[0.255 - h * 0.05, 0], [0.255 - h * 0.05, 0.05]], 0, "paint", 0xa9a49c, 20);
  pottedFlowers(press[0], press[1] + 0.45, press[2], 0.24, undefined, { kind: "green", seed: 1 });
  // Meter cabinet by the road, storm drain.
  const front = segment(plan(6.88, 0.2), plan(7.42, 0.2), -1), foot = 34.35, high = 0.92;
  fixtureBox(front, "paint", 0.27, foot + high / 2, -0.19, 0.54, high, 0.36, 0x8f8f86);
  fixtureBox(front, "paint", 0.27, foot + high / 2 + 0.03, -0.002, 0.43, high - 0.2, 0.014, 0x9b9a90);
  for (const [u, h] of [[0.1, 0.18], [0.44, 0.18], [0.1, high - 0.12], [0.44, high - 0.12]]) fixtureBox(front, "iron", u, foot + h, 0.008, 0.022, 0.022, 0.01, 0x55585a);
  const [px, , pz] = front.at(0.3, 0, -0.18), top = foot + high;
  profile(px, top, pz, [[0.09, 0], [0.12, 0.13], [0.135, 0.13], [0.135, 0.15]], 0, "paint", 0x3f6b57, 16);
  pottedFlowers(px, top + 0.13, pz, 0.15, undefined, { kind: "green", seed: 5 });
}

function ivy() {
  const stems = (e, list) => list.map(([u, low, high, lean]) => [[u, low], [u + lean * 0.5, mix(low, high, 0.5)], [u + lean, high]]);
  const back = segment(plan(0, WALL + 0.2), plan(5.7, WALL + 0.2), -1), list = [];
  for (let k = 0; k < 24; k++) list.push([1.65 + k * 0.17, 36.72 - 0.16 * ((k * 5) % 3), 37.72 - 0.12 * ((k * 7) % 4), 0.16 * ((k % 3) - 1)]);
  climber(back, stems(back, list), { tones: IVY, size: 0.085, perMetre: 62, spread: 0.42, seed: 3 });
  const post = segment(plan(5.3, 0.12), plan(5.54, 0.12), -1);
  climber(post, [[[0.02, 35.5], [0.1, 36.3], [0, 37.2]], [[0.2, 36.2], [0.1, 37.25]], [[-0.3, 37.0], [0.05, 37.3]]], { tones: IVY, size: 0.075, perMetre: 120, spread: 0.3, seed: 11 });
  const gable = segment(plan(5.56, WALL + 0.2), plan(5.56, 0.4), 1);
  climber(gable, [[[0.1, 35.6], [0.25, 37], [0.45, 37.6]], [[0.5, 35.7], [0.6, 36.9], [0.8, 37.45]], [[0.3, 36.4], [0.1, 37.35]], [[0.95, 37.2], [0.7, 37.5]], [[0.3, 35.5], [0.7, 36.3], [0.35, 37.2], [0.6, 37.65]], [[1.0, 35.6], [0.9, 36.6], [1.15, 37.5]], [[1.3, 36.9], [1.5, 37.3]]], { tones: IVY, size: 0.085, perMetre: 110, spread: 0.55, seed: 29 });
}

export function addLaneFountain() {
  shelter();
  roof();
  fountain();
  gate();
  details();
  ivy();
  addLaneBank();
}
