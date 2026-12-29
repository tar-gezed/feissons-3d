// Open shed over the public fountain of the Route du Couvent (98): concrete block walls, rusted sheet roof with new sheets
// on its lower half, and the drinking fountain with its two troughs end to end (Street View _M9IJ_ and rIJnm9, October
// 2024, crossed with the Savoie PCRS; roof plane of the LiDAR). The things left there for a while are not drawn.
import { color, mix, noise, smooth } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { beam, box, facadePanel, fixtureBox, plank, segment } from "../primitives.js";
import { rustySheets } from "../rustySheets.js";
import { signBoard } from "../signBoards.js";
import { limeWall } from "../stonework.js";
import { castSlab, drainGrate, trough, waterJet } from "../trough.js";
import { FOUNTAIN_WALL } from "../../world/couventGarden.js";
import { DRAINS } from "../../world/roadIron.js";
import { wallTop } from "../../world/wallBanks.js";
import { wireMesh } from "../wireMesh.js";

const LONG = 11.27, DEEP = 4.15, DAMP = 0x8f9078, BLOCK = 0xd2cdbd, WHITE = 0xe6e1d4, CONCRETE = 0x9f9b84, STEEL = 0x7b6a5e, WOOD = color(0x93826c).multiplyScalar(1.45);
/** Along the eave from its west end, then towards the back. */
const at = (u, v) => [-51.6 + 0.9986 * u - 0.0533 * v, -53.35 - 0.0533 * u - 0.9986 * v];
const roofAt = (x, z) => 70.743 + 0.0013 * (x + 47) + 0.1651 * (z + 55);
const point = (u, v, drop) => { const [x, z] = at(u, v); return [x, roofAt(x, z) - drop, z]; };

const floorAt = (x) => 68.42 - 0.028 * (x + 52);

/** Face of a block wall between two points of the plan, down into the garden, or inside on its concrete footing with the moss that climbs from it. */
function face(a, b, orient, footing = 0, moss = 0, shade = BLOCK) {
  const e = segment(at(...a), at(...b), orient), top = (u) => { const [x, , z] = e.at(u, 0, 0); return roofAt(x, z) - 0.09; };
  const foot = (u) => { const [x, , z] = e.at(u, 0, 0.12); return footing ? floorAt(x) + footing : ground(x, z) - 0.25; };
  if (footing) facadePanel(e, "aged", 0, e.len, foot(0) - footing - 0.1, foot(e.len) - footing - 0.1, foot(0), foot(e.len), color(DAMP));
  if (moss) facadePanel(e, "block", 0, e.len, foot(0), foot(e.len), foot(0) + moss, foot(e.len) + moss, color(0xa3a886));
  const n = footing ? 1 : Math.ceil(e.len / 0.8);
  for (let k = 0; k < n; k++) { const [p, q] = [(e.len * k) / n, (e.len * (k + 1)) / n]; facadePanel(e, "block", p, q, foot(p) + moss, foot(q) + moss, top(p), top(q), color(shade)); }
}

function shell() {
  const [w0, w1, e0, e1, front, back, rear] = [0.12, 0.32, 10.88, 11.08, 0.12, 3.82, 4.02];
  face([w1, back], [e0, back], -1, 0.62, 0.42);
  face([w1, back], [w1, front], 1, 0.3);
  face([e0, back], [e0, front], -1, 0.3);
  face([w0, rear], [w0, front], -1);
  face([e1, rear], [e1, front], 1);
  face([w0, rear], [e1, rear], 1);
  face([w0, front], [w1, front], -1, 0, 0, WHITE);
  face([e0, front], [e1, front], -1);
}

function carpentry() {
  // Upper sheets gone to rust, new ones on the lower half down to a ragged line where the rust ran over them (PCRS).
  const lane = (u) => Math.floor(u / 0.42), ran = (u) => 2.1 - (noise(lane(u) * 3.1) > 0.5 ? 0.35 + 0.95 * noise(lane(u) * 7.7) : 0) * smooth(0.13, 0.07, Math.abs(u - (lane(u) + 0.5) * 0.42));
  rustySheets((d, u, h) => point(u, d, -h), DEEP, LONG, { seed: 98, zinc: 0x737876, bare: (d, u) => (u < 9.65 ? smooth(ran(u) + 0.03, ran(u) - 0.1, d) * 0.95 : 0.03) });
  for (const u of [0.01, LONG - 0.01]) plank("timber", point(u, -0.02, 0.1), point(u, DEEP, 0.1), 0.03, 0.15, WOOD);
  plank("timber", point(-0.05, -0.02, 0.12), point(LONG + 0.05, -0.02, 0.12), 0.035, 0.19, WOOD);
  // Purlins along the lane, on two old beams that slope to the back wall and stand on a steel post each.
  for (const [v, size] of [[0.12, 0.17], [1.3, 0.1], [2.3, 0.11], [3.2, 0.1]]) beam("timber", point(0.32, v, 0.09 + size / 2), point(10.88, v, 0.09 + size / 2), size, color(0x857562).multiplyScalar(1.4));
  for (const [u, v] of [[2.2, 0.95], [6.8, 0.3]]) {
    plank("timber", point(u, 0.02, 0.39), point(u, 3.86, 0.36), 0.17, 0.26, color(0x8c7a63).multiplyScalar(1.4));
    const [x, y, z] = point(u, v, 0.5);
    beam("paint", [x, ground(x, z) - 0.1, z], [x, y, z], 0.05, STEEL, true);
  }
}

/** Old slab along the lane, under the whole length of the troughs: its corners in the frame of the shed, laid on the ground at both ends. */
const SLAB = [[1.95, -1.0], [4.4, -1.12], [7.25, -1.05], [7.4, 0.2], [1.95, 0.2]];
const slabTop = (u) => mix(ground(...at(1.95, -1.3)), ground(...at(7.3, -1.35)), (u - 1.95) / 5.35) + 0.03;

function fountain() {
  const rim = 68.9, step = 68.46, put = (u, v, y) => { const [x, z] = at(2.28 + u, 0.05 + v); return [x, y, z]; };
  const tub = { width: 1.2, top: rim, foot: step - 0.02, floor: 68.52, wall: 0.11, lean: 0.06, corner: 0.05, water: rim - 0.1, shade: CONCRETE, inside: 0x5a5b45 };
  trough((u, v, y) => put(u, v, y), { ...tub, length: 1.775, spout: [at(2.41, 0.55)[0], at(2.41, 0.55)[1]], joined: [false, true] });
  trough((u, v, y) => put(1.785 + u, v, y), { ...tub, length: 2.535, joined: [true, false] });
  // Low footing of the troughs, a step wide on the side of the lane.
  const [x, , z] = put(2.3, 0.56, 0), yaw = -Math.atan2(-0.0533, 0.9986);
  box("plaster", x, step - 0.25, z, 4.86, 0.5, 1.46, yaw, 0xa29d8c);
  const front = segment(at(2.28, 0.05), at(6.6, 0.05), -1), iron = 0x4d3a30;
  for (const y of [rim - 0.13, rim - 0.33]) fixtureBox(front, "paint", 1.775, y, 0.0, 0.2, 0.035, 0.03, iron);
  fixtureBox(front, "paint", 4.18, rim - 0.2, -0.005, 0.03, 0.24, 0.03, iron);
  // Pillar of the tap: cast plate, board, and the spout that bends down into the first trough.
  const [px, pz] = at(1.98, 0.62), base = ground(px, pz) - 0.2, head = 69.56, pillar = segment(at(1.73, 0.37), at(2.23, 0.37), -1);
  box("plaster", px, (base + head) / 2, pz, 0.5, head - base, 0.5, yaw, 0xb8b19d);
  box("plaster", px, head + 0.045, pz, 0.62, 0.09, 0.62, yaw, 0xbdb7a6);
  box("plaster", px, head + 0.105, pz, 0.5, 0.03, 0.5, yaw, 0xbdb7a6);
  fixtureBox(pillar, "paint", 0.25, 69.3, 0.012, 0.27, 0.38, 0.03, 0x34454d);
  fixtureBox(pillar, "paint", 0.25, 69.3, 0.03, 0.21, 0.31, 0.015, 0x435862);
  signBoard("eauPotable", pillar, 0.33, 68.97, 0.05, { thick: 0.045, scale: 0.86 });
  const tap = (out, y) => { const [qx, qz] = at(2.23 + out, 0.55); return [qx, y, qz]; };
  beam("paint", tap(-0.02, 69.42), tap(0.13, 69.43), 0.022, 0x3b3c3a, true);
  beam("paint", tap(0.13, 69.435), tap(0.17, 69.3), 0.022, 0x3b3c3a, true);
  waterJet(tap(0.17, 69.3), tap(0.18, rim - 0.1));
  // Slab along the lane, the grating of its drain.
  castSlab((u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, SLAB, slabTop, 67.7, 0xaea898);
  // Grating of the drain in the slab.
  const [gx, gz] = DRAINS.couventFountain[0];
  drainGrate(gx, slabTop((gx + 51.6) / 0.9986), gz, yaw);
}

/** Garden west of the shed, held by its old wall of rubble and lime under a wire fence; pickets on the other side. */
function fences() {
  const { batches } = getBuildingContext(), held = (x, z) => wallTop(FOUNTAIN_WALL, x, z);
  limeWall(FOUNTAIN_WALL, { seed: 98, thick: 0.34, size: [0.27, 0.16], worn: 0.022, tones: [0xd8cfbd, 0xc4bba8, 0xe2dac9, 0xb3a996, 0xcfc3ab], mortar: 0xd3cab8 });
  // One wire fence all along the wall, on thin posts gone to rust.
  const line = FOUNTAIN_WALL.slice(1).map(([x, z]) => [x, z - 0.2]), rust = 0x6b4c3c, wire = 0x7a7f79, posts = [];
  for (let k = 1; k < line.length; k++) {
    const [a, b] = [line[k - 1], line[k]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.2));
    for (let i = k > 1 ? 1 : 0; i <= n; i++) posts.push([mix(a[0], b[0], i / n) - (k === line.length - 1 && i === n ? 0.08 : 0), mix(a[1], b[1], i / n)]);
  }
  for (const [k, [x, z]] of posts.entries()) beam("paint", [x, held(x, z) - 0.3, z], [x + 0.05 * (noise(k * 5.1) - 0.5), held(x, z) + 1.08, z], 0.028, rust);
  wireMesh(posts.map(([x, z]) => [x, held(x, z) + 0.05, held(x, z) + 1.0, z]), wire);
  // Tall weeds gone to straw on the bank between the pickets and the lane of 97 (oIJib9).
  dryGrass(batches.timber, 2600, (random) => { const x = -40.2 + 5.4 * random(), z = -62.5 + 8 * random(); return Math.hypot(x + 35.2, z + 60.8) < 0.9 || noise(Math.floor(x * 1.7) + 31 * Math.floor(z * 1.7)) > 0.62 || x > -35.1 - 0.05 * (z + 54) ? null : [x, ground(x, z) - 0.02, z]; }, 982, 0.55);
  // Grass and weeds of the garden that lean over the wall, half of them gone to straw.
  dryGrass(batches.timber, 2600, (random) => { const k = 1 + Math.floor(random() * (FOUNTAIN_WALL.length - 1)), t = random(), [a, b] = [FOUNTAIN_WALL[k - 1], FOUNTAIN_WALL[k]], x = mix(a[0], b[0], t), z = mix(a[1], b[1], t) - 0.32 - 0.5 * random() ** 1.5; return noise(Math.floor(x * 1.3) + 17 * k) > 0.8 ? null : [x, ground(x, z) - 0.02, z]; }, 981, 0.42, [0xf4dcae, 0xb9c46a, 0xd8bd8c, 0x9aa858, 0xc9b47c]);
  // Old pickets, grey and uneven, from the block wall eastwards.
  const pale = segment([-40.33, -54.95], [-35.9, -54.9], -1), n = 23, grey = [0xb0a48c, 0x9c917c, 0xbdb097, 0xa79a80];
  const foot = (u) => { const [x, , z] = pale.at(u, 0, 0); return ground(x, z); };
  for (const h of [0.3, 0.78]) beam("timber", pale.at(0, foot(0) + h, -0.03), pale.at(pale.len, foot(pale.len) + h, -0.03), 0.035, color(0x94886f).multiplyScalar(1.3), false, 0.06);
  for (let k = 0; k < n; k++) {
    const u = 0.1 + (k * (pale.len - 0.2)) / (n - 1), high = 0.98 + 0.12 * noise(k * 3.3);
    beam("timber", pale.at(u, foot(u) + 0.04, 0.01), pale.at(u + 0.05 * (noise(k * 7.7) - 0.5), foot(u) + high, 0.01), 0.075, color(grey[k % 4]).multiplyScalar(1.35), false, 0.022);
  }
  for (const u of [1.5, pale.len - 0.05]) beam("timber", pale.at(u, foot(u) - 0.3, -0.08), pale.at(u, foot(u) + 1.05, -0.08), 0.06, color(0x8a7a60).multiplyScalar(1.3), true);
}

export function addCouventFountain() {
  shell();
  carpentry();
  fountain();
  fences();
}
