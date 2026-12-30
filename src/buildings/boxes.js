// Letter boxes and meter cabinets of the houses, drawn with their joints: door in its rim, flap, lock, vents, truss of the little roofs.
import { color } from "../core/utils.js";
import { fixtureBox, plank } from "./primitives.js";
import { signBoard } from "./signBoards.js";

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

/**
 * Letter box in the shape of a little house standing on (u, y), its back at `back` from the edge: base board, four posts, boards between them, door on the front, and a
 * two-sloped roof on an open truss. `slates`: courses of split slates instead of one folded sheet; `number`: painted board of the door (scripts/build_signs.py).
 */
export function chaletBox(e, u, y, back, { wide = 0.34, high = 0.36, deep = 0.36, wood = 0xa08a6c, leaf = wood, roof = 0x8d9698, slates = false, pitch = 0.62, over = 0.07, number = null } = {}) {
  const front = back + deep, mid = back + deep / 2, post = 0.034, top = y + 0.022 + high, half = wide / 2 + over, ridge = top + 0.02 + pitch * half, put = (du, h, d, sx, sy, sz, shade) => fixtureBox(e, "timber", u + du, h, d, sx, sy, sz, shade);
  put(0, y + 0.011, mid + 0.008, wide + 0.05, 0.022, deep + 0.05, tone(wood, 1.08));
  for (const a of [-1, 1]) for (const b of [-1, 1]) put(a * (wide - post) / 2, y + 0.022 + high / 2, mid + (b * (deep - post)) / 2, post, high, post, tone(wood, 1.05 + 0.05 * a * b));
  // Boards between the posts, two on each side, rails over them.
  const inner = high - 0.03;
  for (let k = 0; k < 2; k++) {
    const h = y + 0.022 + inner * (0.25 + 0.5 * k), board = inner / 2 - 0.003;
    for (const a of [-1, 1]) put(a * (wide / 2 - 0.018), h, mid, 0.014, board, deep - 2 * post, tone(wood, 0.8 + 0.14 * ((k + (a + 1) / 2) % 2)));
    put(0, h, back + 0.018, wide - 2 * post, board, 0.014, tone(wood, 0.84 + 0.1 * k));
  }
  for (const a of [-1, 1]) put(a * (wide - post) / 2, top + 0.012, mid + 0.01, post * 1.1, 0.024, deep + 0.1, tone(wood, 1.02));
  put(0, top - 0.005, mid, wide - 0.02, 0.01, deep - 0.01, tone(wood, 0.6));
  // Door: dark joint, leaf, flap of the letters, hinges and knob.
  const w = wide - 2 * post, h = high - 0.012, y0 = y + 0.022 + h / 2;
  fixtureBox(e, "paint", u, y0, front - 0.022, w, h, 0.006, tone(leaf, 0.22));
  put(0, y0, front - 0.012, w - 0.008, h - 0.01, 0.016, leaf);
  fixtureBox(e, "paint", u, y0 + h * 0.3, front - 0.003, w * 0.72, h * 0.17, 0.003, tone(leaf, 0.25));
  put(0, y0 + h * 0.3, front + 0.002, w * 0.7, h * 0.15, 0.01, tone(leaf, 0.86));
  for (const q of [-0.3, 0.36]) fixtureBox(e, "paint", u + w * 0.36, y0 + h * q, front, w * 0.22, 0.012, 0.004, 0x3a3330);
  fixtureBox(e, "paint", u - w * 0.4, y0 + h * 0.02, front + 0.004, 0.016, 0.022, 0.016, 0x4a3b30);
  if (number) signBoard(number, e, u, y0 - h * 0.3, front + 0.003, { thick: 0.006, scale: (w * 0.46) / 0.18 });
  // Truss of both gables: tie, rafters, king post.
  for (const d of [front + 0.03, back - 0.012]) {
    put(0, top + 0.03, d, wide + 0.02, 0.026, 0.024, tone(wood, 0.95));
    for (const a of [-1, 1]) plank("timber", e.at(u + a * (half - 0.012), ridge - pitch * (half - 0.012) - 0.02, d), e.at(u + a * 0.004, ridge - 0.02, d), 0.026, 0.026, tone(wood, 1));
    put(0, (top + 0.043 + ridge - 0.03) / 2, d, 0.024, ridge - 0.073 - top, 0.022, tone(wood, 0.9));
  }
  const span = deep + 0.13, middle = mid + 0.012, slope = Math.hypot(1, pitch), along = (a, s, lift, d) => e.at(u + a * (half + 0.012 - s), ridge - pitch * (half + 0.012 - s) + lift * slope, d);
  for (const a of [-1, 1]) {
    plank("timber", along(a, 0, -0.004, middle), along(a, half + 0.008, -0.004, middle), span - 0.01, 0.01, tone(wood, 0.72));
    if (!slates) { plank("paint", along(a, -0.012, 0.006, middle), along(a, half + 0.014, 0.006, middle), span + 0.012, 0.008, roof); continue; }
    // Slates from the eave up, each course over the head of the one below, no two of the same width.
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) {
      const v = Math.abs(Math.sin((r * 3 + k + a * 5 + 9) * 127.1) * 4375.85) % 1, from = (k - 0.12 * (r % 2)) / 3, d = middle - span / 2 + span * Math.max(0, from), end = middle - span / 2 + span * Math.min(1, k === 2 ? 1 : (k + 1 - 0.12 * (r % 2)) / 3), s = (half / 4) * r - 0.014 * v;
      plank("rock", along(a, s, 0.008 + 0.003 * v, (d + end) / 2), along(a, Math.min(half + 0.02, s + half / 3.1), 0.005, (d + end) / 2), end - d - 0.004, 0.007, tone(roof, 0.72 + 0.5 * v));
    }
  }
}
