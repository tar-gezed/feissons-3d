// Chalet 2 with 119, below the willow (views 119:0 to 119:3, October 2024): brown-framed veranda under
// split slates, long balcony of pierced planks with its flower boxes, open lean-to with the workbench.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import {
  ball, beam, box, facadePanel, fittedBalcony, fixtureBox, groundPolygon, openGlazing, piercedBaluster, segment, topTri, windowFrame,
} from "../primitives.js";
import { rubbleWall } from "../stonework.js";
import { closedShutters } from "./helpers.js";

const BROWN = 0x6a4230;
const DARK = 0x5a4537;
const WEATHERED = 0x9b8f80;

/** Canopy of split slates laid in two uneven courses, `high` at the wall and `low` at its edge. */
export function slateCanopy(e, from, to, high, low, depth, shade = 0x8f8f86) {
  const n = Math.max(2, Math.round((to - from) / 0.34));
  for (const [a, b, lift] of [[0.42, 1.04, 0], [-0.02, 0.56, 0.035]]) {
    for (let k = 0; k < n; k++) {
      const u = from + ((to - from) * (k + 0.5)) / n, play = ((k * 7 + (lift ? 3 : 0)) % 5) / 4 - 0.5;
      const at = (t) => e.at(u, mix(high, low, t) + lift + play * 0.02, depth * (t + play * 0.05));
      beam("slate", at(a), at(b), (to - from) / n - 0.01, color(shade).multiplyScalar(0.82 + 0.36 * (((k * 11 + (lift ? 4 : 0)) % 7) / 6)), false, 0.03);
    }
  }
  fixtureBox(e, "timber", (from + to) / 2, high - 0.08, 0.04, to - from, 0.12, 0.08, DARK);
  fixtureBox(e, "timber", (from + to) / 2, low - 0.07, depth * 0.92, to - from, 0.08, 0.06, DARK);
  for (const u of [from + 0.1, to - 0.1]) beam("timber", e.at(u, high - 0.75, 0.05), e.at(u, low - 0.08, depth * 0.85), 0.07, DARK);
}

/** Plank box on a balcony rail, with its geraniums. */
export function flowerBox(e, u, y, d, w) {
  fixtureBox(e, "timber", u, y, d, w, 0.24, 0.22, 0x74503d);
  for (const h of [-0.12, 0.12]) fixtureBox(e, "timber", u, y + h, d + 0.02, w + 0.04, 0.03, 0.24, 0x8a6450);
  const n = Math.round(w / 0.13);
  for (let k = 0; k < n; k++) {
    const p = e.at(u - w / 2 + (w * (k + 0.5)) / n, y + 0.17 + 0.05 * ((k * 3) % 4), d + 0.07 * ((k % 3) - 1));
    ball("hedge", p[0], p[1], p[2], 0.19, 0.17, 0.18, k, k % 2 ? 0x5f7a3c : 0x6f8544);
    if (k % 2) ball("paint", p[0], p[1] + 0.11, p[2], 0.07, 0.06, 0.07, k, k % 4 === 1 ? 0xd98a9a : 0xc4465a);
  }
}

/** South front: 119 is only the balcony and its roof, the wall is that of 2 behind it. */
export function chalet2Front() {
  const B = segment([266.9, 7.12], [259.9, 7.12], 1);
  const foot = (u, d = 0.2) => { const [x, , z] = B.at(u, 0, d); return ground(x, z); };
  // Veranda: posts, low rendered wall under the panes, one half-glazed door.
  const sill = foot(3) + 0.78, head = 77.72;
  facadePanel(B, "plaster", 0, 2.62, foot(0) - 0.3, foot(2.6) - 0.3, 78.4, 78.4, color(0xf0ebdf), 0.03);
  facadePanel(B, "plaster", 2.62, 5.0, foot(2.6) - 0.3, foot(5) - 0.3, sill, sill, color(0xeae4d6), 0.06);
  facadePanel(B, "stone", 5.9, 7, foot(5.9) - 0.3, foot(7) - 0.3, sill, sill, color(0xb5ab99), 0.06);
  for (const u of [2.7, 4.02, 4.98, 5.88, 6.92]) fixtureBox(B, "timber", u, (foot(u) + 78.3) / 2, 0.06, 0.17, 78.3 - foot(u), 0.17, BROWN);
  for (const [a, b] of [[2.79, 3.93], [4.11, 4.89], [5.97, 6.83]]) openGlazing(B, (a + b) / 2, (sill + head) / 2, b - a, head - sill, BROWN);
  openGlazing(B, 5.43, (sill + head) / 2 + 0.2, 0.8, head - sill - 0.4, BROWN, true);
  closedShutters(B, 5.43, (foot(5.4) + sill + 0.2) / 2, 0.8, sill + 0.2 - foot(5.4), 0x7a4a35, { leaves: 1 });
  fixtureBox(B, "timber", 4.85, 77.98, 0.07, 4.3, 0.5, 0.12, BROWN);
  windowFrame(B, 1.15, foot(1.15) + 1.35, 0.85, 0.75, color(0x7a4e36), false);
  slateCanopy(B, 2.6, 7.1, 78.42, 78.02, 1.05);
  // White sheet hung under the balcony over the bench.
  const roof = [B.at(-0.5, 78.36, 0.05), B.at(2.6, 78.36, 0.05), B.at(2.6, 78.16, 1.5), B.at(-0.5, 78.16, 1.5)];
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) topTri(getBuildingContext().batches.zinc, roof[i], roof[j], roof[k], color(0xe6e6e0));
  fixtureBox(B, "zinc", 1.05, 78.12, 1.5, 3.1, 0.1, 0.02, 0xe6e6e0);
  // Balcony, flower boxes, posts up to the eave, dish.
  const carved = piercedBaluster();
  fittedBalcony(B, 3.25, 78.62, 7.6, 1.42, DARK, carved, false, "timber", false);
  carved.dispose();
  for (const [u, w] of [[0.9, 1.25], [2.75, 1.15], [4.75, 0.9], [6, 0.85]]) flowerBox(B, u, 79.52, 1.5, w);
  for (const u of [-0.45, 3.5, 7]) {
    fixtureBox(B, "timber", u, 79.75, 1.36, 0.17, 2.4, 0.17, BROWN);
    beam("timber", B.at(u, 80.35, 1.36), B.at(u, 80.95, 0.6), 0.11, BROWN);
  }
  const dish = B.at(3.95, 79.42, 1.68);
  ball("paint", dish[0], dish[1], dish[2], 0.95, 0.98, 0.1, 0.25, 0xe9e9e4);
  beam("iron", B.at(3.95, 79.3, 1.4), B.at(3.95, 79.4, 1.66), 0.05, 0x8b8d8a);
  // First floor: old cream render behind the balcony, brown shutters; boards on the west bay.
  facadePanel(B, "limed", -0.4, 4.7, 78.62, 78.62, 81.2, 81.2, color(0xd9ccb2), 0.02);
  openGlazing(B, 0.45, 79.75, 0.72, 1.95, BROWN, true);
  closedShutters(B, 1.35, 79.75, 0.95, 2.0, 0x5e3a2c);
  closedShutters(B, 2.65, 79.7, 0.85, 1.7, 0x5e3a2c, { leaves: 1 });
  closedShutters(B, 4.2, 79.75, 0.85, 1.55, 0xb8623a, { leaves: 1 });
  facadePanel(B, "timber", 4.7, 7, 78.62, 78.62, 81.2, 81.2, color(0x7b4b3b), 0.02);
  openGlazing(B, 5.75, 80.0, 1.15, 0.85, BROWN);
  // Flagstones, garden bench and little round table before the white wall, stove pipe pot.
  groundPolygon([[267.4, 7], [267.6, 8.35], [264.5, 8.7], [260.6, 8.75], [260.4, 7.1]], getBuildingContext().batches.gravelGround, color(0xb9b5a9), 0.05, 0.5);
  bench(B, 2.9, 0.75, 1.35);
  const [tx, , tz] = B.at(1.2, 0, 1.05), t = ground(tx, tz);
  box("timber", tx, t + 0.72, tz, 0.62, 0.035, 0.62, 0.3, 0xb8b2a4);
  beam("iron", [tx, t, tz], [tx, t + 0.7, tz], 0.05, 0x4a4844, true);
  for (const s of [-0.75, 0.75]) chair(tx + s, tz - 0.1, s > 0 ? 1.4 : -1.4);
}

function bench(e, u, d, w) {
  const [x, , z] = e.at(u, 0, d), y = ground(x, z);
  for (let k = 0; k < 3; k++) fixtureBox(e, "timber", u, y + 0.44, d - 0.14 + k * 0.14, w, 0.035, 0.12, WEATHERED);
  for (const h of [0.62, 0.76, 0.9]) fixtureBox(e, "timber", u, y + h, d - 0.24 - (h - 0.5) * 0.2, w, 0.1, 0.03, WEATHERED);
  for (const s of [-0.42, 0.42]) {
    fixtureBox(e, "timber", u + w * s, y + 0.22, d, 0.07, 0.44, 0.36, WEATHERED);
    beam("timber", e.at(u + w * s, y + 0.42, d - 0.2), e.at(u + w * s, y + 0.95, d - 0.33), 0.06, WEATHERED);
  }
}

function chair(x, z, yaw) {
  const y = ground(x, z), c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (i, j) => [x + c * i + s * j, z - s * i + c * j];
  const place = (i, h, j, sx, sy, sz) => { const [px, pz] = at(i, j); box("timber", px, y + h, pz, sx, sy, sz, yaw, WEATHERED); };
  for (let k = 0; k < 4; k++) place(0, 0.43, -0.17 + k * 0.115, 0.46, 0.025, 0.1);
  for (const h of [0.6, 0.72, 0.84]) place(0, h, -0.24, 0.46, 0.08, 0.025);
  for (const i of [-0.21, 0.21]) for (const [j, h] of [[-0.23, 0.9], [0.17, 0.43]]) place(i, h / 2, j, 0.045, h, 0.045);
}

/** Low dry-stone wall and steps in the bank west of the house, along the road. */
export function chalet2Bank() {
  rubbleWall([[246.4, 10.9], [248.6, 11.2], [250.4, 11]], { height: 0.75, width: 0.45, shade: 0xb2aa9b, cap: 0xa8a193, seed: 119 });
  rubbleWall([[252.6, 8.4], [251.6, 6], [250.8, 3.6]], { height: 1.3, width: 0.5, shade: 0xa59d8f, cap: 0x9c9587, seed: 120 });
}

/** Open lean-to at the east end: the wall stands 1.9 m behind the eave, over a rendered terrace. */
export function chalet2LeanTo(e) {
  const len = e.len, floor = 77.32;
  const terrace = [[273.4, 6.75], [267.5, 7.15], [267.4, 4.9], [273.3, 4.6]];
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) topTri(getBuildingContext().batches.aged, ...[i, j, k].map((q) => [terrace[q][0], floor, terrace[q][1]]), color(0xaaa391));
  // Edge of the terrace in rubble and the four stone steps up from the road.
  const T = segment([273.4, 6.75], [267.5, 7.15], 1);
  const low = (u) => { const [x, , z] = T.at(u, 0, 0.3); return Math.min(floor - 0.1, ground(x, z)) - 0.3; };
  for (let k = 0; k < 4; k++) {
    const a = (T.len * k) / 4, b = (T.len * (k + 1)) / 4;
    facadePanel(T, "stone", a, b, low(a), low(b), floor + 0.02, floor + 0.02, color(0xb9b2a3), 0.02);
  }
  for (let k = 0; k < 4; k++) fixtureBox(T, "stone", 4.6, floor - 0.13 - k * 0.17, 0.15 + k * 0.3, 1.4, 0.2, 0.34, 0xb3ada0);
  // Brown double door with its shutter, window, then the bench and its clutter.
  openGlazing(e, len - 0.95, floor + 1.02, 0.85, 1.98, BROWN, true);
  closedShutters(e, len - 1.85, floor + 1.02, 0.7, 2.0, 0x4d362b, { leaves: 1 });
  windowFrame(e, len * 0.42, floor + 1.35, 1.0, 0.95, color(0x7a4e36), false);
  closedShutters(e, 0.75, floor + 1.0, 0.85, 1.95, 0x6b4a38, { leaves: 1 });
  const top = floor + 0.86, d = 0.75;
  fixtureBox(e, "timber", len * 0.38, top, d, 2.6, 0.06, 0.65, 0xa8977d);
  fixtureBox(e, "timber", len * 0.38, floor + 0.3, d, 2.4, 0.04, 0.55, 0x8f7f69);
  for (const s of [-1.2, 1.2]) for (const v of [-0.26, 0.26]) fixtureBox(e, "timber", len * 0.38 + s, floor + 0.42, d + v, 0.08, 0.84, 0.08, 0x8f7f69);
  for (const [u, w, h, c] of [[-0.9, 0.38, 0.2, 0xa9b0ae], [-0.35, 0.42, 0.24, 0x7d8f99], [0.4, 0.3, 0.12, 0xd9d6cc], [0.95, 0.24, 0.3, 0x8a8f84]]) fixtureBox(e, "paint", len * 0.38 + u, top + 0.03 + h / 2, d - 0.05, w, h, 0.28, c);
  fixtureBox(e, "paint", len * 0.38 + 0.5, floor + 0.46, d, 0.5, 0.28, 0.34, 0x5f7468);
  fixtureBox(e, "timber", len * 0.4, floor + 0.44, d + 0.62, 1.7, 0.045, 0.26, WEATHERED);
  for (const s of [-0.7, 0.7]) fixtureBox(e, "timber", len * 0.4 + s, floor + 0.21, d + 0.62, 0.06, 0.42, 0.24, WEATHERED);
}
