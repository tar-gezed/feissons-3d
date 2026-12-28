// Yard of chalet 84 behind its fences: two pillars of split blocks under their eagles, a gate of three carved bays, the wall over the drive of the garage,
// the rounded wall of the lawn. Photographs of Christmas 2026 from (100.5, 214) and (101.8, 209.9); plan on the PCRS.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FLOOR, LAWN_WALL, WEST_WALL, YARD, YARD_RING, at } from "../../world/carvedChalet.js";
import { wallTop } from "../../world/wallBanks.js";
import { worn } from "../boardFronts.js";
import { ball, beam, box, object, pottedFlowers, segment } from "../primitives.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { TURNED, crested, flagged, notched, pale, piece, plankWave, post, shape, waved } from "./carvedPieces.js";

const OLD_WOOD = color(0x94846e).multiplyScalar(1.35), WOOD = color(0xa06a40).multiplyScalar(1.45), PILLAR_YAW = 1.137;

/** Raised wing of an eagle: shoulder at the body, long feathers. */
const wing = (s) => shape([[-0.5, -0.42], [-0.34, 0], [-0.04, 0.26], [0.2, 0.5], [0.27, 0.34], [0.36, 0.42], [0.38, 0.22], [0.47, 0.26], [0.44, 0.06], [0.5, 0], [0.36, -0.18], [0.12, -0.36], [-0.2, -0.5]].map(([x, y]) => [x * s, y]));
const wings = { 1: wing(1), [-1]: wing(-1) };

/** Fence along points [x, foot, z]: three wavy planks, then a bay of waisted pales, in turn from `turn`, between posts with pointed heads. */
function fence(points, turn, shade) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], e = segment([a[0], a[2]], [b[0], b[2]], 1), n = Math.max(1, Math.round(e.len / 1.35)), y = (u) => a[1] + ((b[1] - a[1]) * u) / e.len, dark = worn(shade, i, 0.1).multiplyScalar(0.86);
    for (let k = 0; k <= n; k++) if (k || i === 1) { const u = (e.len * k) / n; beam("timber", e.at(u, y(u) - 0.12, 0), e.at(u, y(u) + 1, 0), 0.1, dark); beam("timber", e.at(u, y(u) + 1, 0), e.at(u, y(u) + 1.07, 0), 0.055, dark); }
    for (let k = 0; k < n; k++) {
      const [s, t] = [(e.len * k) / n + 0.045, (e.len * (k + 1)) / n - 0.045], foot = y((s + t) / 2);
      if ((k + i + turn) % 2) { for (const [j, [low, high]] of [[0.1, 0.3], [0.43, 0.57], [0.74, 0.93]].entries()) piece(plankWave, e, s, t, foot + low, foot + high, 0.005 * j, 0.032, worn(shade, k * 2.3 + i + j, 0.2)); continue; }
      for (const h of [0.24, 0.74]) beam("timber", e.at(s, foot + h, -0.03), e.at(t, foot + h, -0.03), 0.035, dark, false, 0.08);
      const m = 7, w = (t - s) / m;
      for (let j = 0; j < m; j++) piece(pale, e, s + w * j + 0.025, s + w * (j + 1) - 0.025, foot + 0.06, foot + 0.93 + 0.04 * noise(j * 3.1 + i), 0.005, 0.028, worn(shade, j * 1.7 + k + i, 0.24));
    }
  }
}

/** Pillar of split blocks, yellowish, each course set back at its joint, a mossy cap and an eagle with raised wings; `letters`: with its letter box. */
function pillar(x, z, letters) {
  const y = ground(x, z), yaw = PILLAR_YAW, courses = 8, warm = 0xeed6a4, high = 0.205, top = y + courses * high, face = (dx, dz) => [x + dx * Math.cos(yaw) + dz * Math.sin(yaw), z - dx * Math.sin(yaw) + dz * Math.cos(yaw)];
  box("plaster", x, (y - 0.4 + top) / 2, z, 0.37, top - y + 0.4, 0.37, yaw, 0xa89a7c);
  for (let k = 0; k < courses; k++) for (const s of [-1, 1]) {
    const shade = worn(warm, k * 2.1 + s + x, 0.2), split = k % 2 ? 0.02 : -0.04, w = 0.207 + s * split, [px, pz] = face(s * 0.21 - (s * w) / 2, 0);
    box("rock", px, y + high * (k + 0.5), pz, w - 0.004, high - 0.016, 0.42, yaw, shade);
  }
  box("aged", x, top + 0.025, z, 0.53, 0.07, 0.53, yaw, 0x7c7562);
  box("aged", x, top + 0.075, z, 0.44, 0.03, 0.44, yaw, 0x6d6a54);
  if (letters) {
    const [px, pz] = face(-0.05, 0.215), [qx, qz] = face(-0.05, 0.222);
    box("paint", px, top - 0.34, pz, 0.36, 0.38, 0.03, yaw, 0x3c2f28); box("paint", qx, top - 0.34, qz, 0.31, 0.33, 0.03, yaw, 0xe0ddd2); box("paint", ...((p) => [p[0], top - 0.25, p[1]])(face(-0.05, 0.239)), 0.2, 0.03, 0.006, yaw, 0x55524c);
  }
  // The eagle, cast in pale concrete, on its rock.
  const stone = 0xf0e6d0, spot = top + 0.09, put = (dx, dy, dz, rx, ry, rz, shade = stone) => { const [px, pz] = face(dx, dz); ball("plaster", px, spot + dy, pz, rx, ry, rz, yaw, shade); };
  put(0, 0.05, 0, 0.14, 0.07, 0.11, 0xd8ccb2); put(0.04, 0.13, 0, 0.09, 0.06, 0.08, 0xe0d4ba);
  put(0.04, 0.25, 0, 0.085, 0.13, 0.09); put(-0.005, 0.36, 0, 0.066, 0.085, 0.072); put(-0.05, 0.44, 0, 0.052, 0.046, 0.045); put(-0.108, 0.425, 0, 0.026, 0.017, 0.015, 0xe4d6b4); put(0.12, 0.17, 0, 0.06, 0.028, 0.045);
  for (const s of [-1, 1]) { const [px, pz] = face(0.03 + 0.19 * s, -0.03 * s); object(wings[s], "plaster", px, spot + 0.44, pz, 0.36, 0.42, 0.04, yaw + 0.3, worn(stone, s, 0.05)); }
}

/** Gate of three bays between turned posts: broad top rail with a wavy foot, notched boards between two wavy rails, wavy plank near the ground. */
function gate(e) {
  const y = (u) => { const [x, , z] = e.at(u, 0, 0); return ground(x, z); }, low = Math.max(y(0), y(e.len / 2), y(e.len)) + 0.06, bays = 3, bay = e.len / bays;
  for (let k = 0; k <= bays; k++) post(e, bay * k + (k === 0 ? 0.05 : k === bays ? -0.05 : 0), low - 0.02, low + 1.12, 0.02, color(TURNED), 0.05);
  for (let k = 0; k < bays; k++) {
    const [a, b] = [bay * k + (k ? 0.05 : 0.1), bay * (k + 1) - (k < bays - 1 ? 0.05 : 0.1)], n = 6, w = (b - a) / n, tone = (i) => worn(WOOD, k * 5.1 + i, 0.14);
    piece(waved, e, a, b, low + 0.02, low + 0.2, 0, 0.034, tone(1));
    piece(waved, e, a, b, low + 0.26, low + 0.42, -0.012, 0.034, tone(2));
    piece(crested, e, a, b, low + 0.72, low + 0.9, -0.012, 0.034, tone(3));
    piece(waved, e, a, b, low + 1, low + 1.13, 0, 0.034, tone(4));
    for (let i = 0; i < n; i++) piece(notched, e, a + w * i + 0.022, a + w * (i + 1) - 0.022, low + 0.34, low + 0.78, 0.018, 0.024, tone(5 + i));
  }
  beam("timber", e.at(0.02, low + 1.17, 0), e.at(e.len - 0.02, low + 1.17, 0), 0.13, worn(WOOD, 9, 0.1), false, 0.055);
}

/** Paved yard, its wall over the garage drive, fence on the kerb of the lane, gate between its pillars. */
export function carvedYard() {
  flagged(YARD_RING, YARD, YARD - 0.3, 5, 84);
  // Landing before the door, a step under the floors.
  castSlab((u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, [[11.1, 2.95], [12.55, 2.95], [12.55, 4.88], [11.1, 4.88]], () => FLOOR - 0.25, YARD - 0.05, 0xa39d90, 3);
  const edge = [[11.86, 5.62], [14.25, 4.73], [15.05, 2.45]].map(([u, v]) => at(u, v));
  rubbleWall(edge, { width: 0.3, topAt: () => YARD - 0.02, height: 1, shade: 0xe6decf, cap: 0xd8cfbf, seed: 84 });
  fence([...edge, at(14.88, 0.68)].map(([x, z]) => [x, YARD, z]), 1, WOOD);
  const kerb = [[79.45, 225.05], [80.7, 223.6], [82.6, 220.85]], level = (x, z) => ground(x, z) + 0.34;
  renderedWall(kerb, { width: 0.22, topAt: level, shade: 0xa9a59a, material: "aged" });
  fence(kerb.map(([x, z]) => [x, level(x, z), z]), 0, WOOD);
  fence([[84.65, 216.5], [85.6, 214.8], [86.7, 212.6]].map(([x, z]) => [x, ground(x, z), z]), 0, OLD_WOOD);
  pillar(84.45, 216.95, true); pillar(82.8, 220.5, false);
  gate(segment([84.32, 217.25], [82.95, 220.2], 1));
  const p = at(12.72, 1.62), q = at(12.95, 5);
  for (const [[x, z], r] of [[p, 0.3], [q, 0.26]]) { beam("tiles", [x, YARD, z], [x, YARD + 0.32, z], 0.17, 0xc98a6a, true); pottedFlowers(x, YARD + 0.32, z, r); }
}

/** Rounded wall of the lawn with its pale fence, low wall of the west lawn. */
export function carvedLawn() {
  const over = (line, lift) => (x, z) => wallTop(line, x, z) + lift, flat = (line) => line.map(([x, z]) => [x, z]);
  rubbleWall(flat(LAWN_WALL), { width: 0.46, topAt: over(LAWN_WALL, 0.12), height: 1, shade: 0xd9cebb, cap: 0xc4bba9, seed: 184 });
  rubbleWall(flat(WEST_WALL), { width: 0.35, topAt: over(WEST_WALL, 0.12), height: 1, shade: 0xb9ae9b, cap: 0xaaa090, seed: 284 });
  const line = LAWN_WALL.slice(1).map(([x, z, y]) => [x, y + 0.12, z]), wood = color(OLD_WOOD);
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.16), p = (t, h) => a.map((v, k) => v + (b[k] - v) * t + (k === 1 ? h : 0));
    for (const h of [0.25, 0.75]) beam("timber", p(0, h), p(1, h), 0.05, wood, false, 0.08);
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("timber", p(k / n, k === n ? -0.05 : 0.08), p(k / n, 0.95 + 0.04 * ((k * 3) % 3)), 0.085, wood.clone().multiplyScalar(0.84 + 0.07 * ((k * 5) % 4)), false, 0.05);
  }
}
