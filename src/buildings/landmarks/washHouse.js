// Wash-house at the foot of the Route du Couvent (Street View l5l04W, MKbOq9, b4DaA_, October 2024): white rendered walls
// dug into the bank, gable roof on two posts, monolithic trough of 1900 and its copper spout. Cameras solved on the
// Savoie PCRS; roof planes and road levels from the LiDAR.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BACK, RIDGE, RUBBLE_WALLS, SIDES, washAt as plan, washRoof as roofAt, WIDE } from "../../world/washHouse.js";
import { roofing } from "../houseKit.js";
import { plantFlower } from "../planting.js";
import { beam, box, facadePanel, fixtureBox, plank, pottedFlowers, profile, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { steelSheets } from "../steelSheets.js";
import { curvedEdge, mortaredRubble, renderedWall } from "../stonework.js";
import { castSlab, drainGrate, trough, waterJet } from "../trough.js";
import { DRAINS } from "../../world/roadIron.js";

const STONES = [0xa6a7a2, 0xb3ada1, 0x95989a, 0xb9ad99, 0xaaa89f, 0xbda98d, 0x8a8e90, 0xb0a99b].map((hex) => color(hex).multiplyScalar(1.5)), MORTAR = color(0xa39b8c).multiplyScalar(1.15);
const WHITE = 0xd6d3c9, LARCH = 0xd39a6c, YAW = Math.atan2(0.682, 0.731);
/** Along the front from its west corner, then into the bank. */
const at = (u, d, y) => { const [x, z] = plan(u, d); return [x, y, z]; };
const floorAt = (u, d) => 54.13 + 0.02 * u + 0.02 * d;

function walls() {
  for (const u of [0.13, WIDE - 0.13]) {
    const line = SIDES.map(([d]) => plan(u, d)), levels = new Map(line.map((p, k) => [p.join(), SIDES[k][1]]));
    renderedWall(line, { width: 0.26, material: "plaster", shade: WHITE, topAt: (x, z) => levels.get([x, z].join()), base: () => 53.8 });
  }
  for (const [d, a, b, orient] of [[BACK, 0.26, WIDE - 0.26, -1], [BACK + 0.2, 0, WIDE, 1]]) {
    const e = segment(plan(a, d), plan(b, d), orient), m = RIDGE - a;
    facadePanel(e, "plaster", 0, m, 53.8, 53.8, roofAt(a) - 0.1, roofAt(RIDGE) - 0.1, color(WHITE));
    facadePanel(e, "plaster", m, e.len, 53.8, 53.8, roofAt(RIDGE) - 0.1, roofAt(b) - 0.1, color(WHITE));
  }
  castSlab((u, v, y) => at(u, v, y), [[0.26, -0.1], [WIDE - 0.26, -0.1], [WIDE - 0.26, BACK], [0.26, BACK]], floorAt, 53.8, 0xa9a08c, 1);
}

function frame() {
  const [d, post, tie] = [0.66, 0.18, 56.48];
  for (const [u, s] of [[0.15, 1], [WIDE - 0.15, -1]]) {
    beam("timber", at(u, d, 55.62), at(u, d, tie - 0.11), post, LARCH);
    plank("timber", at(u + s * 0.06, d, 55.8), at(u + s * 0.66, d, tie - 0.1), 0.11, 0.13, 0xcf9468);
    beam("timber", at(u, -0.28, roofAt(u) - 0.18), at(u, BACK, roofAt(u) - 0.18), 0.14, 0xc78d63);
  }
  plank("timber", at(-0.02, d, tie), at(WIDE + 0.02, d, tie), 0.2, 0.24, 0xdda273);
  beam("timber", at(RIDGE, d, tie + 0.12), at(RIDGE, d, roofAt(RIDGE) - 0.3), 0.19, LARCH);
  plank("timber", at(RIDGE, -0.28, roofAt(RIDGE) - 0.22), at(RIDGE, BACK, roofAt(RIDGE) - 0.22), 0.16, 0.2, 0xc78d63);
  for (const u of [1.55, 4.61]) {
    const y = roofAt(u) - 0.27;
    plank("timber", at(u, -0.28, y), at(u, BACK, y), 0.15, 0.2, 0xc78d63);
    plank("timber", at(u, d - 0.42, y - 0.17), at(u, d + 0.3, y - 0.17), 0.15, 0.14, 0xd39a6c);
  }
  // Rafters under the boards, both verges heavier.
  for (let k = 0; k < 8; k++) {
    const v = mix(-0.3, BACK - 0.12, k / 7), size = k ? 0.07 : 0.06, high = k ? 0.1 : 0.2;
    for (const u of [-0.04, WIDE + 0.06]) plank("timber", at(u, v, roofAt(u) - 0.06 - high / 2), at(RIDGE, v, roofAt(RIDGE) - 0.06 - high / 2), size, high, k ? 0xbd855d : 0xd39a6c);
  }
}

function roof() {
  const sheet = 0x3b464b, out = -0.36, rear = BACK + 0.32, height = (x, z) => roofAt((x + 71) * 0.731 - (z - 24.25) * 0.682);
  const half = (a, b) => [plan(a, out), plan(b, out), plan(b, rear), plan(a, rear)];
  roofing([[half(-0.08, RIDGE), height, "paint", sheet], [half(RIDGE, WIDE + 0.1), height, "paint", sheet]], ([x, , z]) => [x * 0.28, z * 0.28], { fascia: 0x3f4a4f, timber: 0x9a6245, overhang: false });
  for (const [way, reach] of [[-1, RIDGE + 0.08], [1, WIDE + 0.1 - RIDGE]]) steelSheets((d, t, h) => at(RIDGE + way * d, out + t, roofAt(RIDGE + d) + h), () => reach, 0, rear - out, { cap: 0x4a565b, stops: 1.5, turned: way > 0 });
  for (const v of [out - 0.012, rear + 0.012]) for (const u of [-0.08, WIDE + 0.1]) plank("paint", at(RIDGE, v, roofAt(RIDGE) - 0.02), at(u, v, roofAt(u) - 0.02), 0.02, 0.13, 0x4a565b);
}

function fountain() {
  // The trough stands a little askew.
  const put = (u, v, y) => at(1.36 + 0.9945 * u + 0.1045 * v, 1.66 - 0.1045 * u + 0.9945 * v, y), long = 3.42, rim = 54.79, step = 54.3;
  castSlab(put, [[-0.05, -0.05], [long + 0.02, -0.05], [long + 0.02, 0.97], [-0.05, 0.97]], () => step, 54, 0x87857b);
  const spout = [[4.86, 55.4], [4.66, 55.42], [4.58, 55.39], [4.52, 55.3]].map(([u, y]) => at(u, 1.78, y));
  trough(put, { length: long, width: 0.92, top: rim, foot: step - 0.02, floor: 54.4, wall: 0.115, lean: 0.045, corner: 0.05, water: rim - 0.07, spout: [spout[3][0], spout[3][2]], shade: 0x9d9c95, inside: 0x5d5644 });
  const [a, b] = [put(0, 0, 0), put(long, 0, 0)], front = segment([a[0], a[2]], [b[0], b[2]], -1);
  for (const u of [0.17, long - 0.13]) {
    beam("paint", front.at(u, rim - 0.1, 0.02), front.at(u - 0.012, rim - 0.4, 0), 0.034, 0x2f3132, false, 0.02);
    for (const y of [rim - 0.12, rim - 0.38]) fixtureBox(front, "paint", u - 0.005, y, 0.026, 0.045, 0.045, 0.018, 0x3a3b3a);
  }
  // Pillar, slab of slate, geranium; the copper spout bends down into the trough.
  const [pu, pd] = [5.08, 1.78], head = 55.6, [x, , z] = at(pu, pd, 0), base = floorAt(pu, pd) - 0.1;
  box("plaster", x, (base + head) / 2, z, 0.45, head - base, 0.45, YAW, WHITE);
  box("aged", x, head + 0.02, z, 0.6, 0.04, 0.58, YAW + 0.03, 0x90918a);
  profile(x, head + 0.04, z, [[0.1, 0], [0.13, 0.03], [0.17, 0.14]], 0, "paint", 0x4d5b52, 14);
  pottedFlowers(x, head + 0.16, z, 0.22);
  for (let k = 1; k < spout.length; k++) beam("paint", spout[k - 1], spout[k], 0.026, 0x8a5136, true);
  waterJet(spout[3], [spout[3][0], rim - 0.07, spout[3][2]], 0.008);
  // Geraniums hung from the tie beam.
  for (const u of [2.0, 4.2]) {
    const [bx, , bz] = at(u, 0.62, 0), low = 55.68;
    profile(bx, low, bz, [[0.1, 0], [0.105, 0.02], [0.145, 0.15], [0.16, 0.155], [0.16, 0.185]], 0, "paint", 0x1f5f4a, 16);
    for (let k = 0; k < 3; k++) beam("paint", [bx + 0.14 * Math.cos(k * 2.1), low + 0.18, bz + 0.14 * Math.sin(k * 2.1)], [bx, low + 0.52, bz], 0.008, 0x2c5a49);
    beam("paint", [bx, low + 0.52, bz], [bx, 56.36, bz], 0.009, 0x8c9090);
    pottedFlowers(bx, low + 0.165, bz, 0.165);
  }
  const side = segment(plan(WIDE - 0.26, 0.45), plan(WIDE - 0.26, 1.5), 1);
  signBoard("eauPotable", side, 0.52, 55.26, 0.03, { thick: 0.026, scale: 0.95 });
  const [gx, gz] = DRAINS.washHouse[0];
  drainGrate(gx, floorAt(0.9, 1.35), gz, YAW);
}

/** One rubble wall along `line`: its face stone by stone, round the corners, and its uneven top of flat stones. */
function gardenWall(line, seed) {
  const e = curvedEdge(line.map(([x, z]) => [x, z]), -1), tops = line.map((p) => p[2]), corners = [];
  for (let k = 1, run = 0; k < line.length - 1; k++) corners.push(run += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]));
  const top = (s) => e.value(tops, s) + 0.012 * Math.sin(s * 7.1 + seed), look = { tones: STONES, mortar: MORTAR, material: "rock" };
  const low = (s) => { const [x, , z] = e.at(s, 0, 0.16); return Math.min(ground(x, z), top(s) - 0.05) - 0.16; };
  mortaredRubble({ ...look, length: e.len, low, high: top, place: (s, y, out) => e.at(s, y, out), corners, size: [0.27, 0.17], joint: 0.038, seed });
  // Seen from above: the back edge of the top stones, 38 cm behind the face, under the turf.
  mortaredRubble({ ...look, length: e.len, low: () => -0.38, high: () => 0, place: (s, y, out) => e.at(s, top(s) + out, y), corners, size: [0.36, 0.3], joint: 0.026, seed: seed + 1 });
}

/** Rubble walls that end the bank on both sides, logs and irises above them, rails of round wood, post of the footpaths. */
function surroundings() {
  RUBBLE_WALLS.forEach((line, k) => gardenWall(line, 85 + 2 * k));
  // Two logs hold the earth of the irises.
  for (const [a, b, d, y, r] of [[-1.72, -0.12, 0.5, 55.28, 0.075], [-1.5, -0.2, 0.62, 55.42, 0.07]]) beam("timber", at(a, d, y), at(b, d, y + 0.02), r, 0xb3a184, true);
  for (let k = 0; k < 9; k++) { const u = -1.75 + 0.19 * k + 0.08 * Math.sin(k * 5.1), d = 0.86 + 0.3 * Math.abs(Math.sin(k * 3.7)), [x, z] = plan(u, d); plantFlower("blades", x, ground(x, z) - 0.03, z, { size: 0.8 + 0.45 * Math.abs(Math.sin(k * 2.3)), yaw: k * 2.1, seed: k + 850, tints: [0x9fbf6a, 0xb7c56e] }); }
  const rails = [[-66.75, 17.95], [-69.6, 16.25], [-71.9, 18.2], [-74.1, 20.4], [-73.45, 23.3]], tops = rails.map(([x, z]) => ground(x, z) + 1.08), joint = (k, drop, past) => {
    const [x, z] = rails[k], next = rails[past], d = Math.hypot(next[0] - x, next[1] - z);
    return [x - ((next[0] - x) / d) * 0.28, tops[k] - drop, z - ((next[1] - z) / d) * 0.28];
  };
  rails.forEach(([x, z], k) => {
    beam("timber", [x, tops[k] - 1.35, z], [x + 0.02, tops[k] + 0.08, z], 0.06, k % 2 ? 0xb4a58c : 0xa47f58, true);
    if (k) for (const drop of [0.12, 0.62]) beam("timber", joint(k - 1, drop, k), joint(k, drop, k - 1), 0.055, drop > 0.3 ? 0xb8ab94 : 0xc2b59c, true);
  });
  // Post of the footpaths against the wall, its foot rusty; the plate has lost its words.
  const [px, , pz] = at(-1.3, 0.1, 0), low = ground(px, pz), e = segment(plan(-1.8, 0.1), plan(-0.8, 0.1), -1);
  box("timber", px, low + 0.95, pz, 0.095, 2.5, 0.095, YAW, 0xaaa294);
  box("paint", ...e.at(0.34, low + 1.98, 0.056), 0.4, 0.2, 0.014, e.yaw, 0xd9dad3);
  box("paint", ...e.at(0.34, low + 1.89, 0.064), 0.4, 0.018, 0.003, e.yaw, 0x3f6b4a);
  signBoard("starPlate", e, 0.5, low + 1.68, 0.05, { thick: 0.012, scale: 0.8 });
}

export function addWashHouse() {
  walls();
  frame();
  roof();
  fountain();
  surroundings();
}
