// Open shed over the public fountain of the Route du Couvent (98): concrete block walls, rusted sheet roof with new sheets
// on its lower half, and the drinking fountain with its two troughs end to end (Street View _M9IJ_ and rIJnm9, October
// 2024, crossed with the Savoie PCRS; roof plane of the LiDAR). The things left there for a while are not drawn.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { roofing } from "../houseKit.js";
import { beam, box, facadePanel, fixtureBox, plank, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { castSlab, drainGrate, trough, waterJet } from "../trough.js";
import { DRAINS } from "../../world/roadIron.js";

const LONG = 11.27, DEEP = 4.15, DAMP = 0x6f7064, BLOCK = 0x8d8b83, WHITE = 0xc9c6bc, CONCRETE = 0x76746c, STEEL = 0x5b463c;
/** Along the eave from its west end, then towards the back. */
const at = (u, v) => [-51.6 + 0.9986 * u - 0.0533 * v, -53.35 - 0.0533 * u - 0.9986 * v];
const roofAt = (x, z) => 70.743 + 0.0013 * (x + 47) + 0.1651 * (z + 55);
const point = (u, v, drop) => { const [x, z] = at(u, v); return [x, roofAt(x, z) - drop, z]; };

/** Face of a block wall between two points of the plan, on its concrete footing. */
function face(a, b, orient, footing, shade = BLOCK) {
  const e = segment(at(...a), at(...b), orient), top = (u) => { const [x, , z] = e.at(u, 0, 0); return roofAt(x, z) - 0.09; };
  const low = (u) => { const [x, , z] = e.at(u, 0, 0.1); return ground(x, z) - 0.25; }, step = low(0) + 0.25 + footing;
  facadePanel(e, "plaster", 0, e.len, low(0), low(e.len), step, step, color(DAMP));
  facadePanel(e, "block", 0, e.len, step, step, top(0), top(e.len), color(shade));
  return e;
}

function shell() {
  const [w0, w1, e0, e1, front, back, rear] = [0.12, 0.32, 10.88, 11.08, 0.12, 3.82, 4.02];
  face([w1, back], [e0, back], -1, 1.05);
  face([w1, back], [w1, front], 1, 0.35);
  face([e0, back], [e0, front], -1, 0.35);
  face([w0, rear], [w0, front], -1, 0.35);
  face([e1, rear], [e1, front], 1, 0.35);
  face([w0, rear], [e1, rear], 1, 0.35);
  face([w0, front], [w1, front], -1, 0.35, WHITE);
  face([e0, front], [e1, front], -1, 0.35);
}

function carpentry() {
  const rust = 0xa69388, zinc = 0xd5dadb, part = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
  roofing([
    [part(0, 9.65, 2.15, DEEP), roofAt, "rustedZinc", rust],
    [part(9.65, LONG, 2.15, DEEP), roofAt, "rustedZinc", rust],
    [part(9.65, LONG, 0, 2.15), roofAt, "rustedZinc", rust],
    [part(0, 9.65, 0, 2.15), roofAt, "zinc", zinc],
  ], ([x, , z]) => [x * 0.28, z * 0.25], { fascia: 0x74665a, timber: 0x5f5247, overhang: false });
  // Purlins along the lane, on two old beams that slope to the back wall and stand on a steel post each.
  for (const [v, size] of [[0.12, 0.17], [1.3, 0.1], [2.3, 0.11], [3.2, 0.1]]) beam("timber", point(0.32, v, 0.09 + size / 2), point(10.88, v, 0.09 + size / 2), size, 0x77695a);
  for (const [u, v] of [[2.2, 0.95], [6.8, 0.3]]) {
    plank("timber", point(u, 0.02, 0.39), point(u, 3.86, 0.36), 0.17, 0.26, 0x7a6a58);
    const [x, y, z] = point(u, v, 0.5);
    beam("paint", [x, ground(x, z) - 0.1, z], [x, y, z], 0.05, STEEL, true);
  }
}

/** Level of the slab, from its west corner on the lane. */
const slabTop = (u, v) => 68.32 - 0.04 * u + 0.1 * v;

function fountain() {
  const rim = 68.9, step = 68.46, put = (u, v, y) => { const [x, z] = at(2.28 + u, 0.05 + v); return [x, y, z]; };
  const tub = { width: 1.2, top: rim, foot: step - 0.02, floor: 68.52, wall: 0.11, lean: 0.06, corner: 0.05, water: rim - 0.1, shade: CONCRETE, inside: 0x5a5b45 };
  trough((u, v, y) => put(u, v, y), { ...tub, length: 1.775, spout: [at(2.41, 0.55)[0], at(2.41, 0.55)[1]], joined: [false, true] });
  trough((u, v, y) => put(1.785 + u, v, y), { ...tub, length: 2.535, joined: [true, false] });
  // Low footing of the troughs, a step wide on the side of the lane.
  const [x, , z] = put(2.3, 0.56, 0), yaw = -Math.atan2(-0.0533, 0.9986);
  box("plaster", x, step - 0.25, z, 4.86, 0.5, 1.46, yaw, 0x75736b);
  const front = segment(at(2.28, 0.05), at(6.6, 0.05), -1), iron = 0x4d3a30;
  for (const y of [rim - 0.13, rim - 0.33]) fixtureBox(front, "paint", 1.775, y, 0.0, 0.2, 0.035, 0.03, iron);
  fixtureBox(front, "paint", 4.18, rim - 0.2, -0.005, 0.03, 0.24, 0.03, iron);
  // Pillar of the tap: cast plate, board, and the spout that bends down into the first trough.
  const [px, pz] = at(1.98, 0.62), base = ground(px, pz) - 0.2, head = 69.56, pillar = segment(at(1.73, 0.37), at(2.23, 0.37), -1);
  box("plaster", px, (base + head) / 2, pz, 0.5, head - base, 0.5, yaw, 0x87847a);
  box("plaster", px, head + 0.045, pz, 0.62, 0.09, 0.62, yaw, 0x8e8b81);
  box("plaster", px, head + 0.105, pz, 0.5, 0.03, 0.5, yaw, 0x8e8b81);
  fixtureBox(pillar, "paint", 0.25, 69.3, 0.012, 0.27, 0.38, 0.03, 0x34454d);
  fixtureBox(pillar, "paint", 0.25, 69.3, 0.03, 0.21, 0.31, 0.015, 0x435862);
  signBoard("eauPotable", pillar, 0.33, 68.97, 0.05, { thick: 0.045, scale: 0.86 });
  const tap = (out, y) => { const [qx, qz] = at(2.23 + out, 0.55); return [qx, y, qz]; };
  beam("paint", tap(-0.02, 69.42), tap(0.13, 69.43), 0.022, 0x3b3c3a, true);
  beam("paint", tap(0.13, 69.435), tap(0.17, 69.3), 0.022, 0x3b3c3a, true);
  waterJet(tap(0.17, 69.3), tap(0.18, rim - 0.1));
  // Slab along the lane, the grating of its drain.
  castSlab((u, v, y) => [-48.4 + u, y, -52.92 - v], [[0, 0], [4.2, 0.2], [4.2, 0.72], [4.2, 1.45], [-0.85, 1.2], [-0.85, 0.62], [-0.35, 0.55]], slabTop, 67.9, 0x86837a);
  // Grating of the drain in the slab.
  const [gx, gz] = DRAINS.couventFountain[0];
  drainGrate(gx, slabTop(2.9, 0.44), gz, yaw);
}

export function addCouventFountain() {
  shell();
  carpentry();
  fountain();
}
