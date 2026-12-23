// House 172 (Route du Couvent), from the panoramas qK-6YK, C7anFV, _jaq2_, umPUcE, 9FEW7C (October 2024):
// peach render, white painted corners, three green balconies on the gable, outside stair to the first floor.
// The camera of qK-6YK stood 1.25 times nearer than its GPS said (doors of 1.7 m): measures are scaled for it.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { beam, facadePanel, fixtureBox, object, openGlazing, piercedBaluster, segment, windowFrame } from "../primitives.js";

const FLOOR = 70.26, UPPER = 72.7, ATTIC = 75.35;
const GREEN = 0x1f5c48, FADED = 0x4f6459, RED = 0x8f3f2a, OCHRE = 0xb98238, PALE = 0xd6cebf;

/** Renders of the walls for the builder: peach with white corners over a grey base, then the grey barn. */
export function balconyHouseWalls(e, i) {
  const peach = 0xd3a880, white = 0xd9d2c4, cement = 0x837d74, barn = 0x948b7d, boards = 0x8b8375;
  if (i === 5) return [{ to: e.len, bands: [[FLOOR - 0.16, "plaster", cement], [99, "plaster", peach]] }];
  if (i === 6) return [
    { to: e.len - 0.55, bands: [[FLOOR - 0.16, "plaster", cement], [99, "plaster", peach]] },
    { to: e.len, bands: [[FLOOR - 0.16, "plaster", cement], [99, "plaster", white]] },
  ];
  if (i === 7) return [
    { to: 0.45, bands: [[99, "plaster", white]] },
    { to: 7.7, bands: [[70.3, "plaster", 0xb08f70], [99, "plaster", peach]] },
    { to: e.len, bands: [[74.9, "plaster", barn], [99, "timber", boards]] },
  ];
  // Barn gable: render at the corner of the lane, bare rubble after it, boards above.
  if (i === 0) return [
    { to: 2.6, bands: [[74.29, "plaster", barn], [99, "timber", boards]] },
    { to: e.len, bands: [[74.29, "stone", 0xa7a087], [99, "timber", boards]] },
  ];
  if (i === 1) return [{ to: e.len, bands: [[74.29, "stone", 0xa7a087], [99, "timber", boards]] }];
  return null;
}

export function addBalconyHouse() {
  const front = segment([94.0, -34.7], [105.1, -28.0], -1);
  const carving = piercedBaluster();
  openings(front);
  balcony(front, 1.1, 7.95, UPPER, 1.05, carving, 4.74);
  balcony(front, 3.15, 5.15, ATTIC, 0.72, carving);
  lowerBalcony(front);
  outsideStair(front);
  westWindow();
  carving.dispose();
}

/** Window in its pale surround with two leaves folded back on the wall. */
function shuttered(e, u, y, w, h, shutter, louvred) {
  fixtureBox(e, "plaster", u, y, 0.006, w + 0.24, h + 0.24, 0.03, PALE);
  windowFrame(e, u, y, w, h, color(OCHRE), false);
  const leaf = w / 2 + 0.075;
  for (const s of [-1, 1]) {
    const c = u + s * (w / 2 + 0.095 + leaf / 2);
    fixtureBox(e, louvred ? "paint" : "timber", c, y + 0.03, 0.055, leaf, h + 0.09, 0.04, shutter);
    if (louvred) {
      const rows = Math.round(h / 0.075);
      for (let k = 0; k < rows; k++) fixtureBox(e, "paint", c, y - h / 2 + 0.06 + (k * (h - 0.12)) / (rows - 1), 0.08, leaf - 0.12, 0.03, 0.018, 0x184c3b);
    } else {
      for (const v of [-0.36, 0.36]) fixtureBox(e, "timber", c, y + v * h, 0.085, leaf - 0.06, 0.1, 0.025, 0xa14e34);
    }
  }
}

function openings(e) {
  shuttered(e, 2.0, 71.95, 0.78, 1.22, RED, false);
  shuttered(e, 7.3, 72.02, 0.74, 1.05, RED, false);
  shuttered(e, 2.2, UPPER + 1.72, 0.78, 1.45, GREEN, true);
  shuttered(e, 7.27, UPPER + 1.88, 0.72, 1.15, GREEN, true);
  for (const [u, floor, w, h] of [[4.4, FLOOR, 0.8, 2.15], [4.32, UPPER, 0.86, 2.3], [4.15, ATTIC, 0.78, 1.95]]) {
    fixtureBox(e, "plaster", u, floor + h / 2 + 0.05, 0.006, w + 0.24, h + 0.1, 0.03, PALE);
    openGlazing(e, u, floor + h / 2, w, h, OCHRE, true);
  }
  openGlazing(e, 10.55, FLOOR + 1.05, 0.7, 2.1, OCHRE, true);
  // Closed green shutters at the end of the balcony.
  for (const s of [-1, 1]) {
    fixtureBox(e, "paint", 11.9 + s * 0.22, 72.15, 0.04, 0.43, 1.12, 0.05, GREEN);
    for (const v of [-0.27, 0.27]) fixtureBox(e, "paint", 11.9 + s * 0.22, 72.15 + v, 0.07, 0.3, 0.4, 0.015, 0x184c3b);
  }
  // Cellar: plank door under the balcony, two barred openings.
  const [x, , z] = e.at(2.6, 0, 0.2), low = ground(x, z) + 0.03, head = 69.6;
  for (let k = 0; k < 7; k++) fixtureBox(e, "timber", 2.6 + (k - 3) * 0.155, (low + head) / 2, 0.02, 0.148, head - low, 0.05, k % 2 ? 0x6b3f2c : 0x5c3626);
  fixtureBox(e, "timber", 2.6, head + 0.08, 0.03, 1.36, 0.16, 0.08, 0x5d4a3c);
  for (const [u, y, w, h] of [[7.0, 69.35, 0.5, 0.7], [11.3, 69.85, 1.25, 0.6]]) {
    fixtureBox(e, "paint", u, y, 0.0, w, h, 0.03, 0x1d1b19);
    fixtureBox(e, "timber", u, y + h / 2 + 0.04, 0.03, w + 0.16, 0.09, 0.08, 0x6d5a48);
    for (let k = 1; k < 5; k++) fixtureBox(e, "iron", u - w / 2 + (w * k) / 5, y, 0.03, 0.018, h, 0.018, 0x4a4742);
  }
}

/** Sawn edge hanging under a floor: a row of half rounds. */
function scallops(e, u0, u1, y, d, drop, shade) {
  const count = Math.round((u1 - u0) / 0.2), w = (u1 - u0) / count, uv = [[0, 0], [0.5, 1], [1, 0]], tone = color(shade);
  const batch = getBuildingContext().batches.paint;
  for (let i = 0; i < count; i++) {
    const c = u0 + w * (i + 0.5), p = (k) => e.at(c + (w / 2) * Math.cos((Math.PI * k) / 5), y - drop * Math.sin((Math.PI * k) / 5), d);
    for (let k = 0; k < 5; k++) {
      batch.tri(e.at(c, y, d), p(k), p(k + 1), tone, uv);
      batch.tri(e.at(c, y, d), p(k + 1), p(k), tone, uv);
    }
  }
}

/** Balcony with sawn panels, pale and green in turn. `step`: post where the rail comes down a little. */
function balcony(e, u0, u1, floor, depth, carving, step = null) {
  const middle = (u0 + u1) / 2, span = u1 - u0, front = depth - 0.05;
  fixtureBox(e, "timber", middle, floor - 0.05, depth / 2, span, 0.06, depth, 0x6d5646);
  for (let k = 0; k <= Math.round(span / 0.9); k++) fixtureBox(e, "timber", mix(u0 + 0.08, u1 - 0.08, k / Math.round(span / 0.9)), floor - 0.15, depth / 2, 0.11, 0.14, depth - 0.02, 0x5f4a3b);
  fixtureBox(e, "paint", middle, floor - 0.08, depth, span + 0.04, 0.16, 0.035, GREEN);
  scallops(e, u0, u1, floor - 0.16, depth + 0.005, 0.11, GREEN);
  const rail = (a, b, drop) => {
    const top = floor + 0.95 - drop;
    fixtureBox(e, "paint", (a + b) / 2, top, front, b - a + 0.06, 0.06, 0.11, GREEN);
    fixtureBox(e, "paint", (a + b) / 2, floor + 0.09, front, b - a, 0.06, 0.06, GREEN);
    const count = Math.round((b - a) / 0.21);
    for (let k = 0; k < count; k++) {
      const [x, , z] = e.at(mix(a, b, (k + 0.5) / count), 0, front);
      object(carving, "paint", x, (floor + 0.12 + top - 0.03) / 2, z, ((b - a) / count) * 0.96, top - floor - 0.15, 0.03, e.yaw, k % 4 === 3 ? 0x376f5c : 0xa8988a);
    }
  };
  if (step) { rail(u0, step, 0); rail(step, u1, 0.07); } else rail(u0, u1, 0);
  for (const u of [u0, ...(step ? [step] : []), u1]) fixtureBox(e, "paint", u, floor + 0.46, front, 0.09, 1.08, 0.09, GREEN);
  // Returns to the wall.
  for (const u of [u0, u1]) {
    fixtureBox(e, "paint", u, floor + 0.93, depth / 2, 0.06, 0.06, depth, GREEN);
    fixtureBox(e, "paint", u, floor + 0.09, depth / 2, 0.05, 0.06, depth, GREEN);
    const count = Math.round(depth / 0.21);
    for (let k = 0; k < count; k++) {
      const [x, , z] = e.at(u, 0, (depth * (k + 0.5)) / count);
      object(carving, "paint", x, floor + 0.5, z, (depth / count) * 0.96, 0.78, 0.03, e.yaw + Math.PI / 2, k % 4 === 3 ? 0x376f5c : 0xa8988a);
    }
  }
  if (span > 3) for (const u of [u0 + 0.5, (step ?? middle) - 0.1, u1 - 0.4]) beam("timber", e.at(u, floor - 0.95, 0.06), e.at(u, floor - 0.2, depth * 0.8), 0.09, 0x67503f);
}

const STAIR = 1.45, WIDTH = 1.12;

/** Long balcony of the first floor: worn grey-green rail of thin bars, from the stair to the last window. */
function lowerBalcony(e) {
  const u0 = STAIR, u1 = 11.7, depth = WIDTH, middle = (u0 + u1) / 2, span = u1 - u0;
  fixtureBox(e, "timber", middle, FLOOR - 0.04, depth / 2, span, 0.08, depth, 0x857869);
  for (let k = 0; k <= 11; k++) fixtureBox(e, "timber", mix(u0 + 0.08, u1 - 0.08, k / 11), FLOOR - 0.15, depth / 2, 0.12, 0.15, depth - 0.02, 0x5f4a3b);
  fixtureBox(e, "paint", middle, FLOOR - 0.09, depth, span + 0.04, 0.16, 0.035, FADED);
  scallops(e, u0, u1, FLOOR - 0.17, depth + 0.005, 0.1, FADED);
  railing((t) => e.at(mix(u0, u1, t), FLOOR, depth - 0.05), span, 6);
  railing((t) => e.at(u1, FLOOR, mix(depth - 0.05, 0.05, t)), depth, 1);
  for (const u of [3.6, 5.9, 8.2, 10.9]) beam("timber", e.at(u, FLOOR - 1.0, 0.06), e.at(u, FLOOR - 0.22, depth * 0.8), 0.1, 0x67503f);
}

/** Rail of posts and thin bars along `at(t)`, the line of its feet. */
function railing(at, length, posts) {
  const lift = (p, h) => [p[0], p[1] + h, p[2]];
  for (const [h, w, t] of [[0.95, 0.09, 0.05], [0.14, 0.05, 0.04]]) beam("paint", lift(at(0), h), lift(at(1), h), w, FADED, false, t);
  for (let k = 0; k <= posts; k++) beam("paint", at(k / posts), lift(at(k / posts), 1.02), 0.075, 0x2f5b4a);
  const bars = Math.round(length / 0.17);
  for (let k = 1; k < bars; k++) beam("paint", lift(at(k / bars), 0.14), lift(at(k / bars), 0.93), 0.026, 0x76827a);
}

/** Rendered stair along the wall, climbing from the road to the balcony. */
function outsideStair(e) {
  const count = 10, run = 0.265, start = STAIR - count * run, [x, , z] = e.at(start - 0.2, 0, WIDTH / 2);
  const foot = ground(x, z), rise = (FLOOR - foot) / count, side = color(0x8a8176), tread = 0xa08a70;
  for (let k = 0; k < count; k++) {
    const a = start + k * run, top = foot + (k + 1) * rise;
    fixtureBox(e, "stone", a + run / 2 + 0.01, top - 0.035, WIDTH / 2, run + 0.03, 0.07, WIDTH + 0.03, tread);
    fixtureBox(e, "plaster", a + 0.012, top - 0.07 - (rise - 0.07) / 2, WIDTH / 2, 0.02, rise - 0.07, WIDTH, 0x8f7a63);
    const under = [ground(...e.at(a, 0, WIDTH).filter((_, i) => i !== 1)) - 0.15, ground(...e.at(a + run, 0, WIDTH).filter((_, i) => i !== 1)) - 0.15];
    facadePanel(e, "plaster", a, a + run, under[0], under[1], top - 0.07, top - 0.07, side, WIDTH);
  }
  // End of the solid mass under the landing, seen from the cellar door.
  const p = e.at(STAIR, 0, 0), q = e.at(STAIR, 0, WIDTH), end = segment([p[0], p[2]], [q[0], q[2]], 1);
  const E = end.normal[0] * e.along[0] + end.normal[1] * e.along[1] > 0 ? end : segment([p[0], p[2]], [q[0], q[2]], -1);
  facadePanel(E, "plaster", 0, E.len, ground(p[0], p[2]) - 0.15, ground(q[0], q[2]) - 0.15, FLOOR - 0.24, FLOOR - 0.24, side);
  railing((t) => e.at(mix(start + 0.1, STAIR, t), mix(foot + rise, FLOOR, t), WIDTH - 0.05), 2.9, 2);
}

/** Lane side: window with green and white leaves, rain pipe at the corner. */
function westWindow() {
  const e = segment([94.0, -34.7], [101.0, -47.9], 1), W = e.normal[0] < 0 ? e : segment([94.0, -34.7], [101.0, -47.9], -1);
  const u = 4.05, y = 71.75, w = 0.78, h = 1.15;
  windowFrame(W, u, y, w, h, color(0x8a4c30), false);
  fixtureBox(W, "stone", u, y - h / 2 - 0.05, 0.05, w + 0.2, 0.09, 0.2, 0xb1a899);
  for (const s of [-1, 1]) {
    const c = u + s * (w / 2 + 0.3);
    fixtureBox(W, "paint", c, y, 0.06, 0.5, h + 0.04, 0.045, GREEN);
    for (const v of [-0.27, 0.27]) fixtureBox(W, "paint", c, y + v, 0.087, 0.34, 0.44, 0.012, 0xb4b8ac);
  }
  const [x, , z] = W.at(0.7, 0, 0.09), low = ground(x, z);
  beam("paint", [x, low, z], [x, 72.4, z], 0.05, 0xc9cac6, true);
  beam("zinc", [x, 72.4, z], [x, 76.2, z], 0.05, 0x6f7678, true);
  for (const h of [69.8, 71.9, 74.4]) fixtureBox(W, "iron", 0.7, h, 0.08, 0.14, 0.03, 0.12, 0x5c6062);
}
