// Garage 174 on the Route du Couvent and what stands around it, from the panoramas cGrPws, MzJ4vl, lVZCnm, olJib9,
// 2cTAtE (October 2024) and the PCRS orthophoto.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { climber, sheet, trampoline } from "../facades/helpers.js";
import { beam, box, facadePanel, fixtureBox, segment, signedArea } from "../primitives.js";

export function addCouventGarage({ ring, edges }, { batches }) {
  roadWall(edges[3]);
  doorFront(ring, batches);
  letterbox();
  lumberShelter(batches);
  trampoline(-16.95, -61.5, 1.8);
}

/** White wall under the boards: two small panes, creeper. */
function roadWall(e) {
  const u = e.len * 0.23;
  for (const offset of [-0.3, 0.3]) {
    fixtureBox(e, "timber", u + offset, 69.79, 0.039, 0.55, 0.41, 0.08, 0xe9e4d8);
    fixtureBox(e, "glass", u + offset, 69.79, 0.088, 0.43, 0.29, 0.025, 0x7b8077);
  }
  fixtureBox(e, "timber", u, 69.54, 0.099, 1.21, 0.06, 0.155, 0xb89a78);
  const foot = (at) => { const [x, , z] = e.at(at, 0, 0.12); return ground(x, z); };
  const main = e.len * 0.55;
  climber(e, [[[main, foot(main)], [main + 0.06, 68.4], [main - 0.05, 69.2], [main + 0.1, 70.2]]], { tones: [0xb4bd5a, 0xcfc062, 0x98a84e, 0xbfae58, 0xa9b256, 0xc9b65e, 0x8a9c48, 0xa8564a], size: 0.085, perMetre: 170, spread: 0.36 });
  climber(e, [
    [[main - 0.75, foot(main - 0.75)], [main - 0.95, 68.6], [main - 1.15, 69.3]],
    [[main + 0.35, foot(main + 0.35)], [main + 0.9, 68.3], [main + 1.75, 69.05]],
    [[main + 0.6, foot(main + 0.6)], [main + 1.2, 68.0], [main + 1.6, 68.35]],
  ], { tones: [0xc4bf68, 0xa3ad5a, 0xb0a85c, 0xa85a4c], size: 0.06, perMetre: 42, spread: 0.2, seed: 40 });
}

/** Dark red ribbed door in its pale frame, verge of the roof carried out over the cars. */
function doorFront(ring, batches) {
  const gate = segment([-3.8, -56.8], [-4.0, -60.9], Math.sign(signedArea(ring)));
  const entrance = gate.len * 0.5, [x, , z] = gate.at(entrance, 0, 0.14), floor = ground(x, z) + 0.03, head = 70.04, middle = (floor + head) / 2;
  fixtureBox(gate, "paint", entrance, middle, 0.02, 2.5, head - floor + 0.1, 0.05, 0xd8d0c0);
  fixtureBox(gate, "paint", entrance, middle, 0.05, 2.3, head - floor, 0.05, 0x5f2a2a);
  for (let i = 0; i < 26; i++) fixtureBox(gate, "paint", entrance + 2.28 * ((i + 0.5) / 26 - 0.5), middle, 0.08, 0.045, head - floor - 0.02, 0.022, 0x743434);
  fixtureBox(gate, "iron", entrance + 0.2, floor + 1.0, 0.11, 0.12, 0.05, 0.05, 0x5b5044);
  const peak = [-3.642, 71.439, -58.912];
  for (const q of [[-3.527, 70.419, -56.549], [-3.753, 70.45, -61.173]]) {
    const far = [q[0] + 0.7, q[1] - 0.028, q[2] + 0.034], end = [peak[0] + 0.7, peak[1] - 0.023, peak[2] + 0.034];
    sheet(batches, "zinc", q, peak, end, far, 0x9fa4a5, "double");
    beam("timber", far, end, 0.097, 0x6a4a36);
    for (const f of [0.21, 0.54, 0.8]) {
      const a = q.map((v, j) => mix(v, peak[j], f)), b = a.map((v, j) => (j === 0 ? v + 0.69 : j === 1 ? v - 0.138 : v));
      a[1] -= 0.117;
      beam("timber", a, b, 0.083, 0x6a4a36);
    }
  }
}

function letterbox() {
  const [x, z] = [-7.02, -55.21], foot = ground(x, z);
  box("timber", x, foot + 0.26, z, 0.056, 0.52, 0.061, 0, 0x86806b);
  box("paint", x, foot + 0.6, z, 0.295, 0.32, 0.23, -0.01, 0x497448);
  beam("timber", [x - 1.0, ground(x - 1, z + 0.1) + 0.08, z + 0.1], [x - 0.1, foot + 0.16, z + 0.02], 0.13, 0x9a9284, false, 0.07);
}

/** Low shelter of planks along the road: wall of blocks, corrugated sheets, planks laid on top, gas bottles. */
function lumberShelter(batches) {
  const front = segment([-16.1, -48.95], [-11.0, -48.85], 1), out = front.normal[1] < 0 ? 1 : -1;
  const S = out > 0 ? front : segment([-16.1, -48.95], [-11.0, -48.85], -1), depth = 1.25;
  const foot = (u, d) => { const [x, , z] = S.at(u, 0, d); return ground(x, z); };
  const top = (u, d) => 68.42 + 0.03 * Math.sin(u * 2) + 0.14 * d;
  const wallTop = 68.02;
  // Blocks on the road side, their back and their ends.
  const grey = color(0xb3b0a8);
  fixtureBox(S, "block", 1.95, (wallTop + foot(2, 0) - 0.2) / 2, -0.09, 3.9, wallTop - foot(2, 0) + 0.2, 0.18, grey);
  for (const u of [0.06, 1.95, 3.85, 5.05]) for (const d of [-0.06, -depth]) {
    const low = foot(u, d) - 0.12, high = top(u, d) - 0.03;
    fixtureBox(S, "timber", u, (low + high) / 2, d + (d > -0.5 ? 0.12 : 0), 0.1, high - low, 0.1, 0x6f6253);
  }
  for (const d of [0.06, -depth]) beam("timber", S.at(-0.1, top(0, d) - 0.08, d), S.at(5.2, top(5.2, d) - 0.08, d), 0.09, 0x75685a);
  sheet(batches, "zinc", S.at(-0.2, top(0, 0.25), 0.25), S.at(5.35, top(5.3, 0.25), 0.25), S.at(5.35, top(5.3, -1.45), -1.45), S.at(-0.2, top(0, -1.45), -1.45), 0x8f9491, "double");
  const tones = [0xb79a78, 0xa08564, 0x8f8272, 0xc4a985, 0x9a8f80];
  // Planks stacked in the open bay, others laid on the sheets.
  for (let r = 0; r < 9; r++) for (let k = 0; k < 4; k++) {
    const low = foot(4.5, -0.6) + 0.08 + r * 0.075;
    fixtureBox(S, "timber", 4.48 + 0.06 * Math.sin(r * 2.3 + k), low, -0.15 - k * 0.24, 1.05 + 0.18 * Math.sin(r * 1.7 + k * 2.1), 0.035, 0.2, tones[(r * 3 + k) % 5]);
  }
  for (let k = 0; k < 13; k++) {
    const u = 1.0 + (k * 0.618034 % 1) * 2.6, d = 0.05 - (k % 6) * 0.23, y = top(u, d) + 0.03 + 0.042 * (k % 3), half = 0.9 + 0.5 * ((k * 0.37) % 1), turn = 0.07 * Math.sin(k * 2.7);
    beam("timber", S.at(u - half, y, d - turn), S.at(u + half, y + 0.02, d + turn), 0.035, tones[(k * 2 + 1) % 5], false, 0.17);
  }
  for (const [u, tint] of [[-0.45, 0x263247], [-0.85, 0x20293a]]) {
    const [x, , z] = S.at(u, 0, -0.1), y = foot(u, -0.1);
    beam("paint", [x, y - 0.03, z], [x, y + 0.5, z], 0.15, tint, true);
    beam("paint", [x, y + 0.5, z], [x, y + 0.6, z], 0.045, 0xc77a2a, true);
  }
  facadePanel(S, "timber", 3.92, 5.0, foot(4.4, -depth), foot(5, -depth), top(4, -depth) - 0.1, top(5, -depth) - 0.1, color(0x6b5f52), -depth + 0.06);
}
