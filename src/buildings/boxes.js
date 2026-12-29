// Letter boxes and meter cabinets of the houses, drawn with their joints: door in its rim, flap, lock, vents.
import { color } from "../core/utils.js";
import { fixtureBox } from "./primitives.js";

const tone = (shade, k) => color(shade).multiplyScalar(k);

/** Pair of axes for a box that stands alone at (x, z): u to its right, d towards `yaw`; same `at`, `along` and `normal` as a wall edge. */
export function standing(x, z, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return { yaw, along: [c, -s], normal: [s, c], at: (u, y, d = 0) => [x + c * u + s * d, y, z - s * u + c * d] };
}

/** Flush door `wide` × `high` closed in front of the face at depth `front`: dark joint round it, then the leaf. */
export function flushDoor(e, u, y, front, wide, high, shade) {
  fixtureBox(e, "paint", u, y, front, wide + 0.008, high + 0.008, 0.004, tone(shade, 0.3));
  fixtureBox(e, "paint", u, y, front + 0.005, wide, high, 0.01, shade);
}

/**
 * Letter box of folded sheet centred at (u, y), its back at `back` from the wall: overhanging lid, door in its rim,
 * flap over a dark slot, plate of the name (left blank) and lock.
 */
export function letterBox(e, u, y, back, { wide = 0.38, high = 0.32, deep = 0.22, shade = 0xd8d2c0 } = {}) {
  const front = back + deep, w = wide - 0.036, h = high - 0.036, slot = y + h * 0.27;
  fixtureBox(e, "paint", u, y, back + deep / 2, wide, high, deep, tone(shade, 0.94));
  fixtureBox(e, "paint", u, y + high / 2 + 0.007, back + deep / 2 + 0.012, wide + 0.022, 0.014, deep + 0.024, tone(shade, 1.03));
  flushDoor(e, u, y, front, w, h, shade);
  fixtureBox(e, "paint", u, slot, front + 0.011, w * 0.78, 0.042, 0.004, tone(shade, 0.18));
  fixtureBox(e, "paint", u, slot + 0.006, front + 0.018, w * 0.75, 0.034, 0.008, tone(shade, 0.9));
  fixtureBox(e, "paint", u - w * 0.12, y - h * 0.08, front + 0.012, 0.09, 0.026, 0.005, 0xe6e3d8);
  fixtureBox(e, "iron", u + w * 0.36, y - h * 0.08, front + 0.014, 0.016, 0.016, 0.01, 0x8f9290);
}

/** Meter cabinet centred at (u, y) on the wall `e`: moulded box, door in its joint, lock and vents at its foot. */
export function meterBox(e, u, y, { wide = 0.42, high = 0.56, deep = 0.18, shade = 0xbdbbb2, back = 0 } = {}) {
  const front = back + deep, w = wide - 0.05, h = high - 0.05;
  fixtureBox(e, "paint", u, y, back + deep / 2, wide, high, deep, tone(shade, 0.95));
  fixtureBox(e, "paint", u, y + high / 2 + 0.008, back + deep / 2 + 0.01, wide + 0.024, 0.016, deep + 0.02, shade);
  flushDoor(e, u, y, front, w, h, shade);
  fixtureBox(e, "iron", u + w * 0.4, y + h * 0.04, front + 0.012, 0.024, 0.024, 0.008, 0x3a3c3c);
  for (let k = 0; k < 3; k++) fixtureBox(e, "paint", u, y - h * 0.4 + k * 0.022, front + 0.011, w * 0.42, 0.007, 0.004, tone(shade, 0.25));
}
