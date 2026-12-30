// Barn of concrete blocks beside the bread oven of Le Villard (Street View 7DNfy9, October 2024): lean-to roof of rusty
// sheets on squared beams, old boards towards the oven, firewood under a line of corrugated sheets. Roof plane from the LiDAR.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, facadePanel, fixtureBox, plank, segment } from "../primitives.js";
import { weatheredBoards } from "../weatheredBoards.js";

const LONG = 4.9, DEEP = 4.3, BLOCK = 0xc2c3bd, OLD = 0x5f4a3a;
/** Along the front from its west corner, then towards the bank. */
const at = (u, d, y) => [-38.63 + 0.9 * u - 0.436 * d, y, 263.58 - 0.436 * u - 0.9 * d];
const plan = (u, d) => { const [x, , z] = at(u, d, 0); return [x, z]; };
const roofAt = (u) => -14.47 - 0.182 * u;

function walls() {
  const under = (u) => roofAt(u) - 0.1, low = (e, t) => { const [x, , z] = e.at(t, 0, 0.2); return ground(x, z) - 0.25; };
  const front = segment(plan(0, 0), plan(LONG, 0), -1), east = segment(plan(LONG, DEEP), plan(LONG, 0), 1), north = segment(plan(0, DEEP), plan(LONG, DEEP), 1), west = segment(plan(0, DEEP), plan(0, 0), -1);
  facadePanel(front, "block", 0, front.len, low(front, 0), low(front, front.len), under(0), under(LONG), color(BLOCK));
  facadePanel(north, "block", 0, north.len, low(north, 0), low(north, north.len), under(0), under(LONG), color(BLOCK));
  facadePanel(east, "block", 0, east.len, low(east, 0), low(east, east.len), under(LONG), under(LONG), color(BLOCK));
  weatheredBoards(west, 0, west.len, (t) => low(west, t), () => under(0), [0x8f7d6b, 0x6a4a38], { seed: 61, width: 0.21, depth: 0.01, dry: 0.35 });
  // Openings of the front: a slot, and a hatch shut with a rusty plate under its lintel.
  fixtureBox(front, "paint", 1.77, -15.87, 0.008, 0.11, 0.24, 0.018, 0x1d1b19);
  fixtureBox(front, "plaster", 2.42, -16.35, 0.012, 1.02, 0.2, 0.03, 0x9b9a92);
  fixtureBox(front, "rustedZinc", 2.38, -16.62, 0.01, 0.72, 0.32, 0.022, 0xc09a86);
  return front;
}

function roof() {
  const height = (x, z) => roofAt((x + 38.63) * 0.9 - (z - 263.58) * 0.436), [w, e, s, n] = [-0.32, LONG + 0.42, -0.5, DEEP + 0.42];
  const cuts = [[w, 0x9b6a55], [1.35, 0xb88f7c], [2.5, 0xa9745f], [3.6, 0xc4a596], [e]], pieces = [];
  for (let k = 1; k < cuts.length; k++) pieces.push([[plan(cuts[k - 1][0], s), plan(cuts[k][0], s), plan(cuts[k][0], n), plan(cuts[k - 1][0], n)], height, "rustedZinc", cuts[k - 1][1]]);
  roofing(pieces, ([x, , z]) => [x * 0.28, z * 0.25], { fascia: 0x4a3a2f, timber: 0x55443a, overhang: false });
  // Beams across the slope, their sawn ends out over the front, and the laths they carry.
  for (const [u, size] of [[0.16, 0.2], [2.05, 0.22], [3.7, 0.19], [LONG - 0.12, 0.2]]) plank("timber", at(u, s + 0.08, roofAt(u) - 0.1 - size / 2), at(u, DEEP + 0.3, roofAt(u) - 0.1 - size / 2), size, size * 0.9, OLD);
  for (const d of [s + 0.12, s + 0.38, DEEP + 0.2]) plank("timber", at(w + 0.03, d, roofAt(w) - 0.07), at(e - 0.03, d, roofAt(e) - 0.07), 0.1, 0.05, 0x6d5a49);
}

function firewood(front) {
  const [a, b] = [0.2, 5.5], base = (u) => { const [x, , z] = front.at(u, 0, 0.5); return ground(x, z) + 0.03; };
  logPile(front, a, b, base, (u) => -16.84 + 0.02 * Math.sin(u * 3), 0.62, 13986, 0xb29a8c, 0.56);
  // Sheets laid on the pile, each at its own angle, held down by stones and a beam end.
  for (const [u0, u1, tilt, shade] of [[0.02, 1.5, 0.015, 0x9da2a0], [1.42, 3.1, -0.01, 0x8d8f8a], [3.02, 4.6, 0.012, 0xa6aaa7], [4.5, 5.75, -0.03, 0x979b97]]) {
    const y = -16.77 + tilt;
    beam("zinc", front.at(u0, y, 0.36), front.at(u1, y - tilt, 0.36), 0.74, shade, false, 0.012);
  }
  for (const [u, d, s] of [[2.28, 0.28, 0.12], [4.35, 0.3, 0.15], [4.72, 0.42, 0.11], [0.7, 0.5, 0.1]]) box("rock", ...front.at(u, -16.72, d), s * 1.6, s, s * 1.2, u, 0x8f8c84);
  plank("timber", front.at(2.9, -16.72, 0.3), front.at(4.1, -16.72, 0.34), 0.08, 0.07, 0x8d7f6c);
  beam("paint", front.at(1.0, -18.1, 0.7), front.at(1.0, -17.1, 0.7), 0.04, 0x6b4434);
}

export function addBlockBarn() {
  const front = walls();
  roof();
  firewood(front);
}
