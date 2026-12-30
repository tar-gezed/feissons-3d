// North side of the Maison du Villard, on the yard: closed shutters of the bedroom, letter box in the shape of a log cabin. Shapes, colours and places
// read on the panoramas tCNFEQcp and PcHbzszs (October 2024).
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { beam, fixtureBox, object, plank, sawnBoard } from "../primitives.js";
import { signBoard } from "../signBoards.js";

const LACQUER = 0x1d2321, tone = (hex, k) => color(hex).multiplyScalar(k);

/** Strap of a hinge, its pin at `u`, forged into a swallow tail at the other end, `way` along the wall; three screws. */
function strap(e, u, y, front, long, way) {
  const shape = new T.Shape(), at = (x) => (way > 0 ? x - 0.5 : 0.5 - x);
  for (const [k, [x, h]] of [[0, -0.32], [0.86, -0.32], [1, -0.5], [0.93, 0], [1, 0.5], [0.86, 0.32], [0, 0.32]].entries()) shape[k ? "lineTo" : "moveTo"](at(x), h);
  const [x, , z] = e.at(u + (way * long) / 2, 0, front + 0.004);
  object(sawnBoard(shape), "paint", x, y, z, long, 0.05, 0.008, e.yaw, LACQUER);
  // Pin on the frame, the eye of the strap round it.
  beam("paint", e.at(u - way * 0.012, y - 0.05, front + 0.004), e.at(u - way * 0.012, y + 0.05, front + 0.004), 0.011, LACQUER, true);
  for (const t of [0.12, 0.45, 0.8]) { const [sx, , sz] = e.at(u + way * long * t, 0, front + 0.009); object(new T.SphereGeometry(0.5, 6, 4), "paint", sx, y, sz, 0.016, 0.016, 0.008, e.yaw, 0x2c3331); }
}

/** Two closed leaves of narrow tongued boards in their frame: `c` the middle, `y` the level of their centre. */
function closedLeaves(e, c, y, wide, high) {
  const front = 0.075, boards = 7, half = wide / 2, left = c - half, right = c + half, top = y + high / 2, foot = y - high / 2;
  // Lining of the opening, its head and jambs standing out of the boarding, and the dark rebate behind the leaves.
  for (const u of [left - 0.035, right + 0.035]) fixtureBox(e, "timber", u, y + 0.02, 0.045, 0.06, high + 0.1, 0.13, tone(0x8a5a36, 1.75));
  plank("timber", e.at(left - 0.085, top + 0.045, 0.05), e.at(right + 0.085, top + 0.045, 0.05), 0.15, 0.06, tone(0x7f5231, 1.7));
  plank("timber", e.at(left - 0.1, foot - 0.05, 0.075), e.at(right + 0.1, foot - 0.05, 0.075), 0.2, 0.055, tone(0xa35a45, 1.8));
  fixtureBox(e, "timber", c, y, 0.03, wide, high, 0.03, 0x120c08);
  for (const side of [-1, 1]) {
    const from = side < 0 ? left + 0.004 : c + 0.005, step = (half - 0.009) / boards;
    for (let k = 0; k < boards; k++) {
      // A fine dark joint between two boards, on the lining behind them: never daylight.
      const n = k + (side < 0 ? 0 : boards), warm = noise(n * 5.7);
      fixtureBox(e, "timber", from + step * (k + 0.5), y, front - 0.016 - 0.0015 * (n % 3), step - 0.009, high - 0.012, 0.03, color(warm > 0.55 ? 0xbb8044 : 0xb0713a).multiplyScalar(1.95 + 0.5 * noise(n * 9.1)));
    }
    const hinge = side < 0 ? left + 0.01 : right - 0.01;
    for (const h of [0.335, -0.335]) strap(e, hinge, y + high * h, front, half * 0.87, -side);
  }
  // Cover strip of the right leaf over the joint, stop of the leaves at its foot.
  fixtureBox(e, "timber", c + 0.026, y, front + 0.008, 0.042, high - 0.02, 0.018, tone(0xc08d54, 1.95));
  fixtureBox(e, "paint", c + 0.33, y - high * 0.235, front + 0.006, 0.014, 0.026, 0.014, 0x8b8d86);
}

/** Letter box like a log cabin: `c` its middle, `y` the underside of its floor. */
function cabin(e, c, y) {
  const half = 0.175, deep = 0.24, back = 0.055, front = back + deep, log = (k) => tone([0x8d7446, 0x9a7f4f, 0x7e6840][k % 3], 1.65 + 0.3 * noise(k * 4.3));
  const floor = y + 0.05, wall = floor + 0.185, apex = y + 0.43, reach = 0.315, slope = (0.165) / reach, roofAt = (u) => apex - slope * Math.abs(u);
  // Bearers on the wall and floor of split logs, longer than the cabin.
  for (const u of [-0.12, 0.12]) plank("timber", e.at(c + u, y + 0.012, 0.02), e.at(c + u, y + 0.012, front + 0.03), 0.035, 0.026, tone(0x6d4d34, 1.6));
  for (let k = 0; k < 5; k++) beam("timber", e.at(c - 0.255 - 0.012 * noise(k * 3.7), y + 0.036, 0.075 + k * 0.058), e.at(c + 0.25 + 0.014 * noise(k * 6.1), y + 0.036, 0.075 + k * 0.058), 0.029 - 0.002 * (k % 2), log(k + 9), true);
  // Box, dark in its joints, then its round logs: they cross at the corners.
  fixtureBox(e, "timber", c, (floor + wall) / 2 + 0.01, (back + front) / 2, 2 * half - 0.03, wall - floor + 0.02, deep - 0.03, 0x33261b);
  for (let k = 0; k < 5; k++) {
    const h = floor + 0.028 + k * 0.037;
    for (const s of [-1, 1]) beam("timber", e.at(c + s * (half - 0.018), h + 0.017 * (k < 4 ? 1 : 0), back - 0.03), e.at(c + s * (half - 0.018), h + 0.017 * (k < 4 ? 1 : 0), front + 0.028), 0.0195, log(k + 3 * s + 4), true);
    beam("timber", e.at(c - half - 0.03, h, front - 0.018), e.at(c + half + 0.03, h, front - 0.018), 0.0195, log(k), true);
  }
  // Door of the box with the number of the house, its lock; flap for the letters under the gable.
  fixtureBox(e, "timber", c - 0.055, floor + 0.082, front + 0.006, 0.19, 0.118, 0.016, tone(0x94512f, 1.7));
  signBoard("number71", e, c - 0.055, floor + 0.082, front + 0.0155, { scale: 0.82 });
  for (const [r, d, shade] of [[0.026, 0.012, 0x9b9d97], [0.012, 0.018, 0x5a5c57]]) beam("paint", e.at(c + 0.105, floor + 0.09, front - 0.004), e.at(c + 0.105, floor + 0.09, front + d), r / 2, shade, true);
  // Gable in red-brown boards, cut along the slopes.
  const shape = new T.Shape(), base = wall - 0.004, high = apex - base - 0.012, eave = (roofAt(half) - 0.012 - base) / high - 0.5;
  for (const [k, [u, v]] of [[-0.5, -0.5], [0.5, -0.5], [0.5, eave], [0, 0.5], [-0.5, eave]].entries()) shape[k ? "lineTo" : "moveTo"](u, v);
  for (const d of [back + 0.01, front - 0.012]) { const [x, , z] = e.at(c, 0, d); object(sawnBoard(shape), "timber", x, base + high / 2, z, 2 * half, high, 0.02, e.yaw, tone(0x7c3b30, 1.75)); }
  plank("timber", e.at(c - 0.15, wall + 0.012, front + 0.004), e.at(c + 0.15, wall + 0.012, front + 0.004), 0.016, 0.02, 0x15100c);
  plank("timber", e.at(c - 0.155, wall + 0.046, front + 0.006), e.at(c + 0.155, wall + 0.046, front + 0.006), 0.014, 0.05, tone(0x8d4636, 1.8));
  fixtureBox(e, "paint", c + 0.015, wall + 0.046, front + 0.0145, 0.075, 0.03, 0.003, 0xcfd3d2);
  // Roof: boards, then four courses of small rough slates, joints crossed, a board along each verge.
  const from = 0.005, to = front + 0.12;
  for (const s of [-1, 1]) {
    const at = (u, d, lift = 0) => e.at(c + s * u, roofAt(u) + lift, d);
    plank("timber", at(reach, (from + to) / 2, 0.002), at(0, (from + to) / 2, 0.002), to - from, 0.014, tone(0x8f6a44, 1.5));
    for (let r = 0; r < 4; r++) for (let q = 0, d = from - 0.05 * (r % 2); d < to; q++) {
      const n = r * 9 + q + (s > 0 ? 40 : 0), next = d + 0.075 + 0.035 * noise(n * 3.3), [d0, d1] = [Math.max(from, d) + 0.0015, Math.min(to + 0.008, next) - 0.0015], low = reach + 0.012 - r * 0.08 + 0.01 * noise(n * 5.1), head = Math.max(0, low - 0.12);
      d = next;
      if (d1 - d0 > 0.012) plank("rock", at(low, (d0 + d1) / 2, 0.021), at(head, (d0 + d1) / 2, 0.012), d1 - d0, 0.006 + 0.004 * noise(n * 1.9), color([0x938d86, 0x807b78, 0xa39c92, 0x8a8680][Math.floor(4 * noise(n * 2.9))]).multiplyScalar(0.95 + 0.3 * noise(n * 7.7)));
    }
    plank("timber", at(reach + 0.008, to + 0.008, -0.016), at(0, to + 0.008, -0.016), 0.014, 0.034, tone(0xa98a68, 1.7));
  }
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const d = mix(from, to + 0.012, (k + 0.5) / 4); plank("rock", e.at(c + s * 0.052, apex - 0.052 * slope + 0.028, d), e.at(c - s * 0.004, apex + 0.03, d), (to - from) / 4, 0.008, [0x8f8983, 0x9d968d][(k + (s > 0)) % 2]); }
}

/** `rear`: north wall of the house, u from the corner of the garage; `garage`: north wall of the garage, u from its outer corner. */
export function addVillardNorth(rear, garage) {
  const c = 1.67, y = 11.98;
  closedLeaves(rear, c, y, 1.16, 1.3);
  // Weather board where the cladding was joined, from the window to the far corner.
  plank("timber", rear.at(c + 0.72, 12.78, 0.05), rear.at(rear.len - 0.05, 12.78, 0.05), 0.07, 0.12, tone(0x5e4736, 1.5));
  // Vent of the loft.
  fixtureBox(rear, "timber", rear.len * 0.5, 14.2, 0.08, 0.24, 0.24, 0.06, 0xba8b5e);
  fixtureBox(rear, "iron", rear.len * 0.5, 14.2, 0.115, 0.14, 0.14, 0.02, 0x433b33);
  cabin(garage, garage.len - 0.8, 11.16);
}
