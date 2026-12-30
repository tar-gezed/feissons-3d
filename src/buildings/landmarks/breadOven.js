// Shelter of the bread oven and fountain of Le Villard, open on the road (Street View WP0wsJ, 7DNfy9, VDHGHQ, October
// 2024): old frame on three posts, two troughs end to end fed by a rubble pillar, steel oven on its blocks, benches, and
// a boarded store at the east end. Cameras solved together; ridge, slopes and road from the LiDAR.
import * as T from "three";
import { getBuildingContext } from "../context.js";
import { color, mix } from "../../core/utils.js";
import { roofing } from "../houseKit.js";
import { beam, box, fixtureBox, plank, profile, sawnBoard, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { castSlab, trough, waterJet } from "../trough.js";
import { weatheredBoards } from "../weatheredBoards.js";

/** Along the ridge from its west end, then towards the road. */
const at = (u, v, y) => [-47.97 + 0.866 * u + 0.5 * v, y, 264.17 - 0.5 * u + 0.866 * v];
const plan = (u, v) => { const [x, , z] = at(u, v, 0); return [x, z]; };
const roofAt = (v) => -14.12 - 0.47 * Math.abs(v);
const FLOOR = -17.86, YAW = Math.atan2(0.5, 0.866), OLD = 0x8d6f57, GREY = 0x8f7f6a;
/** Eave over the road: it follows the bend of the road, lower in the middle. */
const EAVE = [[-0.12, 1.2], [3.16, 2.63], [8.02, 3.0]], NORTH = -2.3;
/** Boarded store: its corner on the slab, its far corner, the back wall. */
const STORE = [5.6, 2.2], FAR = [8.05, 2.55], REAR = -1.85;

/** Wall of boards seen from both sides, up to the roof. */
function boards(a, b, outside, low, seed, inner = true, holes = []) {
  const make = (p, q, orient, shades, k) => {
    const e = segment(plan(...p), plan(...q), orient), top = (u) => roofAt(mix(p[1], q[1], Math.min(1, Math.max(0, u / e.len)))) - 0.1;
    weatheredBoards(e, 0, e.len, low, top, shades, { seed: k, width: 0.19, depth: 0.01, dry: 0.3, holes });
    return e;
  };
  if (inner) make(b, a, outside, [0x6a5a4b, 0x5e4a3b], seed + 40);
  return make(a, b, outside, [0xc9b9a4, 0x855842], seed);
}

function frame() {
  const [west, middle, back] = [[0.75, 0.71], [3.46, 1.64], [0.69, -1.74]], tie = -15.74;
  for (const [[u, v], shade] of [[west, 0xc0a98a], [middle, 0x94694c], [back, OLD]]) {
    // Square with the shelter: the signs lie flat on its faces.
    const foot = FLOOR - 0.02, head = roofAt(v) - 0.24;
    box("timber", ...at(u, v, (foot + head) / 2), 0.2, head - foot, 0.2, YAW, shade);
    box("plaster", ...at(u, v, FLOOR + 0.03), 0.34, 0.16, 0.32, YAW, 0x8f8b80);
  }
  // West truss: tie, king post, rafters, and the two long braces that frame the way in.
  plank("timber", at(west[0], west[1] + 0.1, tie), at(back[0], back[1] - 0.2, tie), 0.17, 0.22, GREY);
  beam("timber", at(0.72, 0, tie + 0.1), at(0.72, 0, roofAt(0) - 0.26), 0.17, OLD);
  for (const [v, s] of [[west[1], -1], [back[1], 1]]) {
    plank("timber", at(0.72, v + s * 0.06, -16.95), at(0.72, v + s * 0.78, tie - 0.1), 0.1, 0.13, GREY);
    plank("timber", at(0.72, v + s * 0.1, tie + 0.12), at(0.72, s * -0.08, roofAt(0) - 0.42), 0.12, 0.14, OLD);
  }
  // Plates that carry the rafters, purlin, ridge.
  const plate = (p, q, drop = 0.18) => plank("timber", at(p[0], p[1], roofAt(p[1]) - drop), at(q[0], q[1], roofAt(q[1]) - drop), 0.16, 0.18, OLD);
  plate([0.4, 0.59], middle);
  plate(middle, [5.62, 2.02]);
  plate([0.1, back[1]], [8, back[1]]);
  for (const v of [-0.95, 0]) plate([-0.05, v], [8.05, v], 0.17);
  plank("timber", at(middle[0], middle[1], tie + 0.12), at(middle[0], back[1], tie + 0.12), 0.16, 0.2, OLD);
  plank("timber", at(middle[0], middle[1] - 0.06, -16.5), at(middle[0], middle[1] - 0.72, tie + 0.03), 0.09, 0.11, GREY);
  plank("timber", at(middle[0] + 0.08, middle[1], -16.4), at(middle[0] + 0.62, middle[1] + 0.09, roofAt(1.75) - 0.27), 0.09, 0.11, GREY);
  for (let k = 0; k <= 10; k++) {
    const u = mix(0, 8, k / 10), end = u < EAVE[1][0] ? mix(EAVE[0][1], EAVE[1][1], (u + 0.12) / 3.28) : mix(EAVE[1][1], EAVE[2][1], (u - 3.16) / 4.86);
    for (const v of [end - 0.08, NORTH + 0.05]) plank("timber", at(u, v, roofAt(v) - 0.1), at(u, 0, roofAt(0) - 0.1), 0.075, 0.09, k % 3 ? 0x5f4a3a : GREY);
  }
}

function roof() {
  const height = (x, z) => roofAt((x + 47.97) * 0.5 + (z - 264.17) * 0.866), edge = (u) => (u < 3.16 ? mix(1.2, 2.63, (u + 0.12) / 3.28) : mix(2.63, 3, (u - 3.16) / 4.86));
  // New sheets of three greys on the road, brown rust on the bank.
  const cuts = [[-0.12, 0x9ba19f], [0.95, 0xced1cf], [2.4, 0xd6d9d7], [3.16, 0xd0d3d1], [3.7, 0x979d9b], [4.6, 0xd6d9d7], [5.35, 0xa3a8a6], [5.75, 0xd2d5d3], [8.02]];
  const pieces = [], rust = [];
  for (const [a, b, shade] of [[-0.1, 2.9, 0x7c4f41], [2.9, 3.7, 0x9a7a5c], [3.7, 6.2, 0x774a3d], [6.2, 8.1, 0x8a5a47]]) rust.push([[plan(a, 0), plan(b, 0), plan(b, NORTH), plan(a, NORTH)], height, "rustedZinc", shade]);
  for (let k = 1; k < cuts.length; k++) {
    const [[a, shade], [b]] = [cuts[k - 1], cuts[k]];
    pieces.push([[plan(a, 0), plan(b, 0), plan(b, edge(b)), plan(a, edge(a))], height, "zinc", shade]);
  }
  roofing([...pieces, ...rust], ([x, , z]) => [x * 0.28, z * 0.25], { fascia: 0x9aa09e, timber: 0x5f4a3a, overhang: false });
  // Scalloped board under the eave over the road, four lobes to a piece.
  const shape = new T.Shape(), lobes = 4;
  shape.moveTo(-0.5, 0.5);
  shape.lineTo(-0.5, -0.15);
  for (let k = 0; k < lobes; k++) for (let i = 1; i <= 5; i++) shape.lineTo(-0.5 + (k + i / 5) / lobes, -0.15 - 0.35 * Math.sin((Math.PI * i) / 5));
  shape.lineTo(0.5, 0.5);
  shape.closePath();
  const lobed = sawnBoard(shape);
  for (let s = 1; s < EAVE.length; s++) {
    const [p, q] = [EAVE[s - 1], EAVE[s]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(long / 0.62), [ax, az] = plan(...p), [bx, bz] = plan(...q);
    // Each piece leans with the eave, which climbs as it nears the ridge.
    const axis = new T.Vector3(bx - ax, roofAt(q[1]) - roofAt(p[1]), bz - az).normalize(), face = new T.Vector3(bx - ax, 0, bz - az).cross(new T.Vector3(0, 1, 0)).normalize();
    const frame = new T.Matrix4().makeBasis(axis, face.clone().cross(axis).normalize(), face);
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n, v = mix(p[1], q[1], t) - 0.03, [x, , z] = at(mix(p[0], q[0], t), v, 0);
      const place = frame.clone().scale(new T.Vector3(long / n - 0.004, 0.17, 0.024)).setPosition(x, roofAt(v) - 0.165, z);
      getBuildingContext().batches.timber.geometry(lobed, place, color(k % 3 ? 0xa0694c : 0x8d5b42));
    }
  }
  lobed.dispose();
  // Rusty pipe on its hooks, against the snow.
  const over = (u, v, lift) => at(u, v, roofAt(v) + lift);
  beam("paint", over(3.35, 2.05, 0.13), over(7.9, 2.35, 0.13), 0.075, 0x6f5546, true);
  for (const u of [3.8, 5.2, 6.6, 7.7]) beam("paint", over(u, 1.85, 0.03), over(u, mix(2.05, 2.35, (u - 3.35) / 4.55) + 0.07, 0.03), 0.03, 0x5d4638);
}

function store() {
  const foot = () => FLOOR - 0.02, bank = (u) => -17.8 + 0.02 * Math.sin(u * 9);
  // Window of three boards' width, cut in them; the notice hangs from a batten.
  const pane = { u: 1.809, y: -16.19, wide: 0.5, high: 0.8 };
  const front = boards(STORE, FAR, -1, bank, 7, false, [[pane.u - 0.29, pane.u + 0.29, pane.y - 0.44, pane.y + 0.44]]);
  const wood = 0xa67a62, middle = pane.u, [side, tall] = [pane.wide / 2 + 0.03, pane.high / 2 + 0.03];
  for (const s of [-1, 1]) fixtureBox(front, "glass", middle + s * 0.144, pane.y, -0.012, 0.215, pane.high, 0.012, 0x343e48);
  for (const s of [-1, 1]) { fixtureBox(front, "timber", middle + s * side, pane.y, 0.004, 0.06, pane.high + 0.12, 0.07, wood); fixtureBox(front, "timber", middle, pane.y + s * tall, 0.004, pane.wide, 0.06, 0.068, wood); }
  fixtureBox(front, "timber", middle, pane.y, 0.006, 0.075, pane.high, 0.05, wood);
  for (const s of [-1, 1]) fixtureBox(front, "timber", middle + s * 0.144, pane.y - 0.02, 0, 0.213, 0.022, 0.03, 0xc9c2b4);
  fixtureBox(front, "timber", middle, pane.y - 0.49, 0.035, 0.74, 0.075, 0.12, 0xb59c86);
  signBoard("pensezAEux", front, 0.62, -16.3, 0.05, { thick: 0.014 });
  fixtureBox(front, "timber", 0.62, -15.955, 0.045, 0.63, 0.03, 0.022, 0xc4bcae);
  boards([STORE[0], REAR], STORE, 1, foot, 23, false);
  boards(FAR, [FAR[0], REAR], 1, bank, 31, false);
  boards([0.62, REAR], [FAR[0], REAR], 1, () => -17.6, 53);
  // Door of the store on the slab: boards on two ledges, in its frame.
  const wall = segment(plan(STORE[0], REAR), plan(...STORE), 1), [a, b, low, high] = [2.55, 3.55, FLOOR + 0.04, -15.95];
  for (let k = 0; k < 5; k++) fixtureBox(wall, "timber", a + ((k + 0.5) * (b - a)) / 5, (low + high) / 2, 0.045, (b - a) / 5 - 0.008, high - low, 0.03, [0x8d6f56, 0x7d5d46, 0x957a62][k % 3]);
  for (const y of [low + 0.35, high - 0.3]) fixtureBox(wall, "timber", (a + b) / 2, y, 0.07, b - a - 0.06, 0.12, 0.025, 0x73543f);
  for (const u of [a - 0.05, b + 0.05]) fixtureBox(wall, "timber", u, (low + high) / 2, 0.05, 0.1, high - low, 0.06, 0x86705c);
  fixtureBox(wall, "timber", (a + b) / 2, high + 0.06, 0.05, b - a + 0.2, 0.12, 0.06, 0x86705c);
  fixtureBox(wall, "paint", b - 0.1, FLOOR + 0.98, 0.075, 0.035, 0.16, 0.03, 0x35302c);
}

/** Bench: one worn plank on two sawn feet with their struts. */
function bench(a, b, tone) {
  const seat = FLOOR + 0.43, d = [b[0] - a[0], b[1] - a[1]], long = Math.hypot(...d), step = (t, y) => at(a[0] + (d[0] * t) / long, a[1] + (d[1] * t) / long, y), [ax, az] = plan(...a), [bx, bz] = plan(...b), yaw = -Math.atan2(bz - az, bx - ax);
  box("timber", ...step(long / 2, seat), long, 0.045, 0.27, yaw, tone);
  for (const [t, s] of [[0.24, 1], [long - 0.24, -1]]) {
    box("timber", ...step(t, (FLOOR + seat) / 2), 0.045, seat - FLOOR - 0.03, 0.22, yaw, 0x857663);
    plank("timber", step(t + s * 0.02, FLOOR + 0.16), step(t + s * 0.3, seat - 0.03), 0.06, 0.03, 0x7d6e5c);
  }
}

function fountain() {
  const put = (u, v, y) => at(1.04 + 0.9973 * u - 0.0732 * v, 0.42 - 0.0732 * u - 0.9973 * v, y), rim = -17.13, step = -17.66, long = 4.1;
  castSlab((u, v, y) => at(u, -v, y), [[STORE[0], 1.85], [0.5, 1.85], [0.5, -0.86], [2.0, -0.95], [2.45, -1.75], [3.72, -1.95], [STORE[0], -2.2]], (u) => FLOOR - 0.004 * u, -18.3, 0x8f8b80, 6);
  castSlab(put, [[-0.16, -0.16], [long, -0.16], [long, 1.08], [-0.16, 1.08]], () => step, FLOOR - 0.05, 0x99968c);
  const tub = { width: 1, top: rim, foot: step - 0.02, floor: -17.55, wall: 0.11, lean: 0.06, corner: 0.05, shade: 0x9d9a91, inside: 0x3b3b2e };
  const tap = [at(5.12, -0.44, -16.56), at(4.97, -0.43, -16.54), at(4.9, -0.43, -16.6)];
  trough(put, { ...tub, length: 2.6, joined: [false, true] });
  trough((u, v, y) => put(2.61 + u, v, y), { ...tub, length: long - 2.61, joined: [true, false], water: rim - 0.09, spout: [tap[2][0], tap[2][2]] });
  // Old boards over the first trough, none of the same length.
  for (let k = 0; k < 6; k++) {
    const v = 0.1 + k * 0.163, [a, b] = [0.1 + 0.05 * ((k * 3) % 4), 2.38 + 0.06 * ((k * 5) % 4)];
    plank("timber", put(a, v, rim + 0.02), put(b, v + 0.004 * (k % 3), rim + 0.022), 0.152, 0.036, [0xa89984, 0x968672, 0xb0a28d][k % 3]);
  }
  for (const u of [0.45, 2.05]) plank("timber", put(u, 0.02, rim - 0.018 + 0.014), put(u, 0.98, rim - 0.004), 0.09, 0.012, 0x7c6b58);
  const [a, b] = [put(0, 0, 0), put(long, 0, 0)], front = segment([a[0], a[2]], [b[0], b[2]], -1);
  for (const u of [0.1, 2.76, long - 0.12]) fixtureBox(front, "paint", u, rim - 0.21, 0.004, 0.032, 0.26, 0.03, 0x6d3f2c);
  // Pillar of rubble: its courses one by one, a flagstone on top, the spout over the open trough.
  const middle = [5.34, -0.47], head = -16.1, courses = 13;
  for (let k = 0; k < courses; k++) {
    const y0 = mix(FLOOR, head, k / courses), y1 = mix(FLOOR, head, (k + 1) / courses), split = 0.17 + 0.13 * ((k * 7) % 5) / 4;
    for (const [s, w] of k % 3 === 2 ? [[0, 0.48]] : [[-0.24 + split / 2, split - 0.008], [split / 2, 0.472 - split]]) {
      const tone = [0x8c8a82, 0x77756f, 0x9b9486, 0x83807a][(k * 3 + (s > 0 ? 1 : 0)) % 4], [x, , z] = at(middle[0] + s, middle[1] + 0.006 * ((k % 3) - 1), 0);
      box("rock", x, (y0 + y1) / 2, z, w, y1 - y0 - 0.008, 0.5 - 0.02 * (k % 2), YAW + 0.02 * ((k % 3) - 1), tone);
    }
  }
  box("aged", ...at(middle[0], middle[1], (FLOOR + head) / 2), 0.43, head - FLOOR - 0.02, 0.44, YAW, 0x6f6d66);
  box("rock", ...at(middle[0], middle[1], head + 0.025), 0.58, 0.05, 0.58, YAW + 0.04, 0x9a978d);
  for (let k = 1; k < tap.length; k++) beam("paint", tap[k - 1], tap[k], 0.03, 0x4a4b49, true);
  waterJet([tap[2][0], tap[2][1] - 0.01, tap[2][2]], [tap[2][0], rim - 0.09, tap[2][2]], 0.012);
  bench([3.35, 0.72], [5.2, 0.62], 0xa1917c);
  bench([1.0, -1.18], [3.1, -1.3], 0x8c7d6a);
  signBoard("eauPotable", segment(plan(STORE[0], REAR), plan(...STORE), 1), 0.75, -15.62, 0.05, { thick: 0.03, scale: 0.9 });
}

/** Steel oven on concrete blocks, its flue through the roof. */
function oven() {
  const [u0, u1, v0, v1, low, high] = [3.8, 5.0, -1.72, -0.98, -16.93, -16.36], mid = [(u0 + u1) / 2, (v0 + v1) / 2], steel = 0x2f302f;
  castSlab((u, v, y) => at(u, -v, y), [[3.55, 0.86], [STORE[0], 0.86], [STORE[0], 1.85], [3.55, 1.85]], () => -17.2, FLOOR - 0.05, 0x77746a);
  for (const u of [u0 + 0.15, u1 - 0.15]) for (const v of [v0 + 0.13, v1 - 0.13]) box("block", ...at(u, v, (low - 17.2) / 2), 0.36, low + 17.2, 0.2, YAW, 0xa09c93);
  box("paint", ...at(...mid, (low + high) / 2), u1 - u0, high - low, v1 - v0, YAW, steel);
  box("paint", ...at(...mid, high + 0.012), u1 - u0 + 0.1, 0.024, v1 - v0 + 0.1, YAW, 0x393a38);
  const face = segment(plan(u0, v1), plan(u1, v1), -1);
  for (const u of [0.02, u1 - u0 - 0.02]) fixtureBox(face, "paint", u, (low + high) / 2, 0.012, 0.045, high - low, 0.03, 0x3d3e3c);
  fixtureBox(face, "paint", 0.36, low + 0.23, 0.018, 0.5, 0.34, 0.03, 0x4a3029);
  fixtureBox(face, "paint", 0.36, low + 0.42, 0.018, 0.36, 0.05, 0.03, 0x4a3029);
  fixtureBox(face, "paint", 0.57, low + 0.25, 0.05, 0.03, 0.14, 0.04, 0x777570);
  const [x, , z] = at(4.55, -1.4, 0);
  profile(x, high, z, [[0.075, 0], [0.075, 2.62]], 0, "paint", 0xa99f86, 14);
  profile(x, high + 2.7, z, [[0.17, 0], [0.02, 0.09], [0.001, 0.09]], 0, "zinc", 0x8d9290, 14);
  for (let k = 0; k < 3; k++) beam("paint", [x + 0.07 * Math.cos(k * 2.1), high + 2.6, z + 0.07 * Math.sin(k * 2.1)], [x + 0.12 * Math.cos(k * 2.1), high + 2.72, z + 0.12 * Math.sin(k * 2.1)], 0.012, 0x77756e);
}

function notices() {
  // Glazed notice board on the back wall, over the bench.
  const back = segment(plan(0.62, REAR), plan(STORE[0], REAR), -1), [u, y, w, h] = [1.55, -16.07, 1.9, 0.98];
  signBoard("ovenNotices", back, u, y, 0.09, { thick: 0.04 });
  for (const s of [-1, 1]) {
    fixtureBox(back, "paint", u + (s * w) / 2, y, 0.08, 0.05, h + 0.05, 0.08, 0xc9cac5);
    fixtureBox(back, "paint", u, y + (s * h) / 2, 0.08, w + 0.05, 0.05, 0.08, 0xc9cac5);
  }
  fixtureBox(back, "paint", u + 0.42, y, 0.1, 0.035, h, 0.03, 0xc9cac5);
  // Signs of the posts, on their face towards the road.
  const board = (p, out) => segment(plan(p[0] - 1, p[1] + out), plan(p[0] + 1, p[1] + out), -1), first = board([0.75, 0.71], 0.11), second = board([3.46, 1.64], 0.11);
  signBoard("yodineArrow", first, 1.0, -15.7, 0.04, { rear: 0x6b3a26, scale: 0.8 });
  signBoard("oneKilometre", first, 1.0, -15.88, 0.02, { thick: 0.012, scale: 0.7 });
  signBoard("starPlate", first, 1.0, -16.08, 0.02, { thick: 0.012, scale: 0.8 });
  signBoard("rueVillard", second, 1.04, -15.98, 0.05, { thick: 0.017, rear: 0x6b3a26 });
}

export function addBreadOven() {
  frame();
  roof();
  store();
  fountain();
  oven();
  notices();
}
