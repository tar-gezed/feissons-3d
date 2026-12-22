// Houses of the Montée de la Salette (69): south house on the road, white and cream houses up the lane.
// Positions measured on the wall planes from the Street View panoramas 69:0-69:11 of October 2024.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import {
  archFace, beam, facadePanel, fixtureBox, groundPolygon, object, openGlazing, polygonSurface, segment, shapedBaluster,
} from "../primitives.js";

const OLD_WOOD = 0x8d7358;
const DARK_WOOD = 0x5a4030;
const RED_WOOD = 0x9a5636;
const RUST = 0x8a6350;
const WHITE = 0xeee9dc;
const PINK = 0xd88e99;

/** Lowest ground along a wall, a little below the surface. */
const footOf = (e, u, d = 0.35) => {
  const [x, , z] = e.at(u, 0, d);
  return ground(x, z) - 0.15;
};

/** Finish of a wall between two levels, cut in pieces that follow the ground when `low` is null. */
function coat(e, material, from, to, low, high, shade, shift = 0.03) {
  const n = Math.max(1, Math.ceil((to - from) / 2));
  for (let i = 0; i < n; i++) {
    const a = mix(from, to, i / n), b = mix(from, to, (i + 1) / n);
    facadePanel(e, material, a, b, low ?? footOf(e, a), low ?? footOf(e, b), high, high, color(shade), shift);
  }
}

/** Welded railing of thin vertical bars between two points of the deck. */
function barRailing(p, q, height = 0.95, shade = RUST) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const at = (t, h) => [mix(p[0], q[0], t), mix(p[1], q[1], t) + h, mix(p[2], q[2], t)];
  beam("iron", at(0, height), at(1, height), 0.045, shade);
  beam("iron", at(0, 0.1), at(1, 0.1), 0.028, shade);
  const n = Math.max(2, Math.round(len / 0.13));
  for (let i = 0; i <= n; i++) beam("iron", at(i / n, 0), at(i / n, height), i % 12 && i !== n ? 0.013 : 0.045, shade);
}

/** Expanded-metal panels in a frame. */
function meshRailing(p, q, height = 0.95, shade = 0xa56f52) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
  const at = (t, h) => [mix(p[0], q[0], t), mix(p[1], q[1], t) + h, mix(p[2], q[2], t)];
  for (const h of [0.06, height]) beam("iron", at(0, h), at(1, h), 0.045, shade);
  const posts = Math.max(1, Math.round(len / 1.5));
  for (let i = 0; i <= posts; i++) beam("iron", at(i / posts, 0), at(i / posts, height), 0.045, shade);
  const n = Math.round(len / 0.1), run = Math.min(0.5, height / len);
  for (let i = 0; i < n; i++) {
    const t = i / n, r = Math.min(1, t + run), h = 0.06 + ((r - t) / run) * (height - 0.06);
    beam("iron", at(t, 0.06), at(r, h), 0.007, shade);
    beam("iron", at(t, height), at(r, height + 0.06 - h), 0.007, shade);
  }
}

/** Board floor on brackets along a wall. */
function deck(e, from, to, y, depth, shade, brackets) {
  fixtureBox(e, "timber", (from + to) / 2, y - 0.04, depth / 2, to - from, 0.07, depth, shade);
  fixtureBox(e, "timber", (from + to) / 2, y - 0.1, depth - 0.05, to - from, 0.16, 0.09, shade);
  for (const u of brackets) beam("timber", e.at(u, y - 0.17, -0.05), e.at(u, y - 0.15, depth + 0.06), 0.18, shade);
}

/** Balustrade of turned boards, with a carved post at both ends. */
function carvedRail(e, carved, u0, u1, y0, y1, d, shade) {
  beam("timber", e.at(u0, y0 + 0.98, d), e.at(u1, y1 + 0.98, d), 0.09, shade);
  beam("timber", e.at(u0, y0 + 0.1, d), e.at(u1, y1 + 0.1, d), 0.06, shade);
  const n = Math.max(2, Math.round(Math.hypot(u1 - u0, y1 - y0) / 0.17));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, [x, , z] = e.at(mix(u0, u1, t), 0, d);
    object(carved, "timber", x, mix(y0, y1, t) + 0.54, z, 0.165, 0.86, 0.045, e.yaw, color(shade).multiplyScalar(0.88 + 0.2 * (((i * 7) % 5) / 4)));
  }
  for (const [u, y] of [[u0, y0], [u1, y1]]) {
    fixtureBox(e, "timber", u, y + 0.5, d, 0.13, 1.06, 0.13, shade);
    for (const h of [0.2, 0.5, 0.8]) fixtureBox(e, "timber", u, y + h, d, 0.18, 0.1, 0.18, shade);
  }
}

const xz = (p) => [p[0], p[2]];

/** Balcony returns: the same railing from the wall to the front. */
const across = (e, u, y, depth, rail) => rail(e.at(u, y, 0.02), e.at(u, y, depth - 0.05));

export function buildSaletteHouses(_site, { batches }, { door, sheet, chimney }) {
  const lane = _site.edges[2];
  southHouse(sheet, chimney);
  annexAndTerrace(batches, sheet);
  whiteHouse(batches);
  laneSouth(lane, door, sheet);
  creamHouse(lane);
  whiteBlock(lane);
  pinkEnd(lane);
  // Tarmac up to the walls, as on the panoramas.
  const tar = color(0xe2e0d9);
  groundPolygon([[-104.6, -51.9], [-92, -52], [-91.8, -54], [-103.3, -53.8]], batches.asphaltGround, tar, 0.035, 0.5);
  groundPolygon([[-104.6, -51.9], [-103.4, -53.9], [-107, -79], [-108.2, -79]], batches.asphaltGround, tar, 0.035, 0.5);
}

function southHouse(sheet, chimney) {
  const e = segment([-103.47, -53.95], [-98, -54.05], -1), w = e.len;
  const full = segment([-103.47, -53.95], [-95.35, -54.05], -1);
  // Rough render on the ground, white first floor, bare stones under the boards of the gable.
  coat(e, "limed", 0, w, null, 72.7, 0xb9ac94);
  coat(e, "stone", 3.3, w, null, 72.2, 0xb6ab98, 0.045);
  coat(e, "limed", 0, w, 72.7, 75.6, WHITE);
  coat(full, "stone", 0, full.len, 75.6, 77.6, 0xc9bfab);
  for (let u = 0.1; u < full.len; u += 0.27) fixtureBox(full, "timber", u, 77.75, 0.035, 0.05, 0.5, 0.03, 0x7a4a36);
  fixtureBox(full, "plaster", 4.0, 78.3, 0.05, 0.22, 1.5, 0.03, 0xe6dfcf);
  fixtureBox(e, "glass", 1.05, 71.55, 0.05, 0.16, 0.5, 0.03, 0x14130f);
  fixtureBox(e, "timber", 3.0, footOf(e, 3, 0.8) + 0.72, 0.75, 2.9, 0.85, 0.06, 0xb98a68);
  for (const u of [2.1, 4.3]) fixtureBox(e, "timber", u, footOf(e, u, 0.8) + 0.65, 0.8, 0.16, 1.15, 0.06, 0xb07f5d);

  const low = 72.75, high = 75.62;
  openGlazing(e, 3.72, low + 1.02, 2.2, 1.95, 0x2f3338, true);
  fixtureBox(e, "stone", 3.72, low + 2.12, 0.05, 2.6, 0.22, 0.06, 0xb0aca2);
  for (const [u, s, h] of [[0.75, 0xe3dccb, 2.3], [1.15, 0xd8cfba, 2.15], [1.5, 0xe8e2d3, 2.35]]) fixtureBox(e, "timber", u, low + h / 2, 0.12, 0.3, h, 0.03, s);
  fixtureBox(e, "timber", 5.1, low + 1.05, 0.08, 0.55, 2.1, 0.05, 0x9c7b5c);
  openGlazing(e, 2.7, high + 0.92, 0.85, 1.7, 0x3a3d40, true);
  openGlazing(e, 4.5, high + 1.2, 0.85, 1.05, 0x3a3d40, true);
  for (const [u, a, b] of [[2.7, high, 1.84], [4.5, high + 0.6, 1.2]]) for (const s of [-1, 1]) fixtureBox(e, "stone", u + s * 0.53, a + b / 2, 0.05, 0.16, b, 0.05, 0xd6d1c4);

  deck(e, 0.3, 5.42, low, 0.92, OLD_WOOD, [0.7, 2.6, 4.9]);
  barRailing(e.at(0.34, low, 0.86), e.at(5.38, low, 0.86));
  across(e, 0.34, low, 0.92, barRailing);
  deck(full, -0.42, 6.75, high, 0.95, OLD_WOOD, [0.15, 1.9, 3.7, 5.3]);
  barRailing(full.at(-0.38, high, 0.9), full.at(6.7, high, 0.9));
  across(full, 6.7, high, 0.95, barRailing);
  // Overhanging gable: purlins, braces and the flue.
  for (const [u, y] of [[-0.25, 79.0], [1.95, 79.85], [4.1, 80.75], [6.4, 80.15], [8, 79.6]]) beam("timber", full.at(u, y - 0.1, -0.1), full.at(u, y - 0.1, 1.15), 0.2, 0x7c5a42);
  beam("timber", full.at(-0.25, 78.0, 0.05), full.at(-0.25, 78.85, 0.85), 0.13, 0x7c5a42);
  beam("timber", full.at(8, 78.55, 0.05), full.at(8, 79.45, 0.85), 0.13, 0x7c5a42);
  chimney(-96.4, -57.6, 80.0, 0xb5aa98);

  // Turret (closets of the old house) under the balcony, white above its worn foot.
  const plan = [[-98, -54.05], [-98, -53.25], [-96.85, -53.25], [-96.85, -54.05]];
  for (let i = 0; i < 3; i++) {
    const s = segment(plan[i], plan[i + 1], -1);
    coat(s, "limed", 0, s.len, null, 72.8, 0xb7ab96);
    coat(s, "limed", 0, s.len, 72.8, high - 0.12, 0xf1ecdf);
    if (i === 1) {
      fixtureBox(s, "glass", 0.55, 74.7, 0.04, 0.2, 0.36, 0.03, 0x17150f);
      fixtureBox(s, "stone", 0.45, footOf(s, 0.45) + 0.55, 0.05, 0.42, 0.55, 0.03, 0x211f19);
    }
  }
}

function annexAndTerrace(batches, sheet) {
  const front = segment([-96.85, -54.06], [-94.55, -54.06], -1), east = segment([-94.55, -54.06], [-94.55, -57.8], -1);
  coat(front, "aged", 0, front.len, null, 76.1, 0xcdc3af, 0.02);
  // East side: large dark stones set in pale mortar, two small windows.
  coat(east, "stone", 0, east.len, 73.4, 76.1, 0x9b978f, 0.02);
  for (const u of [1.15, 2.75]) openGlazing(east, u, 75.15, 0.5, 0.75, 0x9a7a5a);
  // Lean-to of split slates.
  const eave = (z, x, y) => [x, y, z];
  sheet("slate", eave(-53.8, -95.3, 76.95), eave(-57.8, -95.3, 76.95), eave(-57.8, -94.1, 76.25), eave(-53.8, -94.1, 76.25), 0xa7a096, "double");
  fixtureBox(front, "stone", front.len / 2 + 0.05, 76.14, 0.05, front.len + 0.2, 0.1, 0.24, 0xc8c2b4);
  beam("timber", [-95.3, 76.86, -53.85], [-94.1, 76.17, -53.85], 0.12, 0x7f634a);

  const top = 73.5, ring = [[-94.56, -57.8], [-94.56, -54.1], [-91.85, -54.1], [-91.85, -57.8]];
  polygonSurface(ring, batches.plaster, color(0xc4bfb2), () => top);
  for (let i = 1; i < 3; i++) {
    const s = segment(ring[i], ring[i + 1], -1);
    coat(s, "aged", 0, s.len, null, top - 0.05, 0xcfc6b3, 0);
    fixtureBox(s, "plaster", s.len / 2, top - 0.05, 0.03, s.len + 0.14, 0.17, 0.16, 0xbdb7a9);
    if (i === 1) meshRailing(s.at(0.04, top, -0.08), s.at(s.len - 0.08, top, -0.08));
    else meshRailing(s.at(0.08, top, -0.08), s.at(s.len * 0.72, top, -0.08));
  }
  fixtureBox(front, "paint", front.len - 0.45, footOf(front, 1.8) + 0.62, 0.2, 0.62, 1.15, 0.3, 0xd9d3bd);
  // Concrete stairs up the east side of the terrace.
  const n = 15, z0 = -54.6, z1 = -59.2, y0 = ground(-91.2, z0) - 0.02, y1 = top;
  for (let i = 0; i < n; i++) {
    const z = mix(z0, z1, (i + 0.5) / n), y = mix(y0, y1, (i + 1) / n), low = Math.min(ground(-91.3, z), y - 0.3) - 0.1;
    const s = segment([-91.85, z], [-90.8, z], -1);
    fixtureBox(s, "plaster", s.len / 2, (y + low) / 2, 0, s.len, y - low, Math.abs(z1 - z0) / n + 0.02, i % 2 ? 0xbcb6a8 : 0xc4beb0);
  }
  meshRailing([-90.85, y0 + 0.1, z0], [-90.85, y1, z1], 0.95);
}

function whiteHouse(batches) {
  const south = segment([-95.35, -57.8], [-90.75, -57.8], -1), east = segment([-90.75, -57.8], [-91.7, -71.9], -1);
  // Its roof stands above the one of the south house.
  const step = segment([-95.55, -57.2], [-95.55, -61.1], 1);
  facadePanel(step, "plaster", 0, step.len, 79.6, 79.6, 81.55, 81.55, color(WHITE));
  coat(south, "plaster", 0, south.len, null, 79.2, 0xf4f1e8, 0.015);
  facadePanel(south, "plaster", 0, south.len, 79.2, 79.2, 81.42, 79.62, color(0xf4f1e8), 0.015);
  const blue = 0xb9ccd6;
  openGlazing(south, 1.75, 77.9, 0.9, 1.15, 0xb48a5e, true);
  for (const s of [-1, 1]) fixtureBox(south, "paint", 1.75 + s * 0.75, 77.9, 0.07, 0.5, 1.2, 0.04, blue);
  for (const u of [1.0, 1.7]) fixtureBox(south, "paint", u, 76.4, 0.05, 0.5, 0.36, 0.05, 0xe2e2dc);
  coat(east, "plaster", 0, 6.4, null, 79.15, 0xf4f1e8, 0.015);
  coat(east, "timber", 6.4, east.len, 77.0, 79.5, 0x7d4a36, 0.02);
  coat(east, "plaster", 6.4, east.len, null, 77.0, 0xefeadd, 0.015);
  const floor = 76.4, carved = shapedBaluster();
  deck(east, 0.7, 4.9, floor, 0.95, 0x84503a, [1, 2.8, 4.6]);
  carvedRail(east, carved, 0.76, 4.84, floor, floor, 0.88, RED_WOOD);
  for (const u of [0.76, 4.84]) beam("timber", east.at(u, floor + 0.98, 0), east.at(u, floor + 0.98, 0.88), 0.09, RED_WOOD);
  carved.dispose();
  for (const u of [1.6, 3.9]) openGlazing(east, u, floor + 1.02, 0.85, 1.95, 0x8a5438, true);
  openGlazing(east, 2.6, top73(east, 2.6) + 1.0, 0.9, 1.9, 0x8a5438, true);
  for (const [u, y] of [[7.6, 78.1], [9.6, 78.1], [12, 78.1], [8.6, 75.4], [11.6, 75.4]]) openGlazing(east, u, y, 0.75, 1.05, 0x8a5438);
  beam("zinc", east.at(0.12, footOf(east, 0.1), 0.08), east.at(0.12, 79.2, 0.08), 0.045, 0xc9cbc9, true);
  // The lower slope is the old rusty sheet, the ridge side a recent blue-grey one.
  const over = (x, z) => 79.41 + (x + 90) * -0.4 + (z < -61.1 ? ((-61.1 - z) / 11.2) * 0.02 : 0);
  for (const [z0, z1] of [[-57.1, -61.1], [-61.1, -70.8]]) {
    const q = [[-95.5, z0], [-90, z0], [-90, z1], [-95.5, z1]].map(([x, z]) => [x, over(x, z) + 0.035, z]);
    const uv = q.map(([x, , z]) => [-z * 0.42, x * 0.42]);
    batches.rustedZinc.tri(q[0], q[2], q[1], color(0xc9bfb4), [uv[0], uv[2], uv[1]]);
    batches.rustedZinc.tri(q[0], q[3], q[2], color(0xc9bfb4), [uv[0], uv[3], uv[2]]);
  }
}

const top73 = (e, u) => Math.max(73.5, footOf(e, u) + 0.2);

function laneSouth(lane, door, sheet) {
  // 69:2 and 69:4: pinkish lime render over rubble, the wooden gallery of the south house above.
  const from = 17.62, to = lane.len - 0.02, pink = 0xb7a28a, gallery = 75.62;
  coat(lane, "limed", from, to, null, 77.6, pink);
  coat(lane, "stone", from, 21, null, 73.35, 0xb3a792, 0.045);
  coat(lane, "timber", from, to, 77.6, 78.85, 0x77503c, 0.03);
  const cement = 0xa9a69d;
  const framed = (u, y, w, h, shade) => {
    fixtureBox(lane, "plaster", u, y, 0.035, w + 0.4, h + 0.4, 0.03, cement);
    openGlazing(lane, u, y, w, h, shade, true);
  };
  framed(19.3, 74.95, 1.1, 0.9, 0x34393d);
  framed(24.25, 74.55, 1.25, 0.6, 0x34393d);
  fixtureBox(lane, "plaster", 23.05, 74.8, 0.035, 0.72, 0.95, 0.03, 0xe9e4d8);
  fixtureBox(lane, "block", 23.05, 74.8, 0.045, 0.52, 0.76, 0.03, 0xb4b1a8);
  fixtureBox(lane, "glass", 21.7, 75.1, 0.04, 0.16, 0.16, 0.02, 0x1d1b16);
  // Doorway of the inner stairs under a whitewashed lintel.
  {
    const u = 21.8, foot = footOf(lane, u) + 0.17, head = 74.4;
    fixtureBox(lane, "paint", u, (foot + head) / 2, 0.036, 0.98, head - foot, 0.02, 0x2b231c);
    for (let i = 0; i < 5; i++) fixtureBox(lane, "stone", u, foot + 0.09 + i * 0.18, 0.12 - i * 0.02, 0.96, 0.18, 0.2, 0xa39a8a);
    fixtureBox(lane, "plaster", u, head + 0.12, 0.05, 1.42, 0.26, 0.05, 0xf0ece1);
    for (const s of [-1, 1]) fixtureBox(lane, "plaster", u + s * 0.6, head - 0.2, 0.05, 0.22, 0.5, 0.05, 0xf0ece1);
    for (const s of [-1, 1]) fixtureBox(lane, "plaster", u + s * 0.55, (foot + head) / 2 - 0.2, 0.05, 0.13, head - foot - 0.4, 0.06, 0xc7a893);
  }
  // Low arches: wood store with its grate, plank door near the corner.
  archFace(lane, 20.35, footOf(lane, 20.35) + 0.1, 0.75, 1.35, "glass", 0x9b9486, 0.055, "stone");
  door(lane, 23.7 / lane.len, footOf(lane, 23.7) + 0.17, 0.85, 1.75, 0x6f4a35);
  fixtureBox(lane, "timber", 23.7, footOf(lane, 23.7) + 2.02, 0.07, 1.1, 0.14, 0.12, 0x7a5a42);
  fixtureBox(lane, "paint", 24.95, 73.35, 0.05, 0.62, 0.3, 0.03, 0x54301f);
  deck(lane, 17.8, to + 0.1, gallery, 0.95, OLD_WOOD, [18.1, 20.4, 22.8, 25.1]);
  barRailing(lane.at(17.84, gallery, 0.9), lane.at(to + 0.95, gallery, 0.9));
  across(lane, 17.84, gallery, 0.95, barRailing);
  for (const u of [18.9, 21.6, 24.2]) openGlazing(lane, u, gallery + 0.98, 0.85, 1.85, 0x6b4a38, true);
  beam("zinc", lane.at(17.52, footOf(lane, 17.5), 0.09), lane.at(17.52, 78.6, 0.09), 0.05, 0xb8babb, true);
  sheet("timber", lane.at(17.8, 78.9, 0), lane.at(to, 78.9, 0), lane.at(to, 78.6, 1.3), lane.at(17.8, 78.6, 1.3), 0x6d4b37, "bottom");
}

function creamHouse(lane) {
  // 69:0 and 69:1: cream roughcast, turned-board stairs, two galleries of the same boards.
  const from = 8.22, to = 17.5, cream = 0xf1e9d6, carved = shapedBaluster();
  coat(lane, "plaster", from, to, null, 77.9, cream, 0.025);
  coat(lane, "timber", from, to, 77.9, 80.3, 0x64402f, 0.03);
  const landing = 75.15, d = 1.05, s0 = 15.6, s1 = 11.1;
  fixtureBox(lane, "stone", (from + s1) / 2, landing - 0.09, d / 2, s1 - from, 0.18, d, 0xb9b1a2);
  for (let k = 0; k < 2; k++) {
    // Rubble foot of the landing, with the plank door of the cellar.
    const a = mix(from, s1, k / 2), b = mix(from, s1, (k + 1) / 2);
    facadePanel(lane, "stone", a, b, footOf(lane, a, d + 0.1), footOf(lane, b, d + 0.1), landing - 0.18, landing - 0.18, color(0xb3aa98), d - 0.04);
  }
  const end = segment(xz(lane.at(from + 0.02, 0, 0)), xz(lane.at(from + 0.02, 0, d - 0.04)), 1);
  for (const s of [end, segment(end.b, end.a, 1)]) facadePanel(s, "stone", 0, s.len, footOf(lane, from, 0.5), footOf(lane, from, 0.5), landing - 0.18, landing - 0.18, color(0xb3aa98));
  fixtureBox(lane, "timber", 10.2, (footOf(lane, 10.2, d) + landing) / 2, d - 0.01, 0.8, landing - footOf(lane, 10.2, d) - 0.35, 0.05, 0x9a5c40);
  const n = 14, foot = footOf(lane, s0, 0.6) + 0.17;
  const level = (u) => mix(foot, landing, (s0 - u) / (s0 - s1));
  for (let i = 0; i < n; i++) {
    const u = mix(s0, s1, (i + 0.5) / n), y = mix(foot, landing, (i + 1) / (n + 1)), low = footOf(lane, u, 0.5);
    fixtureBox(lane, "stone", u, (y + low) / 2, d / 2, (s0 - s1) / n + 0.02, y - low, d - 0.06, i % 2 ? 0xaea697 : 0xb8b0a1);
  }
  carvedRail(lane, carved, from + 0.1, s1, landing, landing, d - 0.05, RED_WOOD);
  carvedRail(lane, carved, s1, s0 - 0.1, landing, level(s0 - 0.1), d - 0.05, RED_WOOD);
  // Doors and windows of the first floor.
  fixtureBox(lane, "timber", 9.25, landing + 0.88, 0.06, 0.75, 1.75, 0.05, DARK_WOOD);
  openGlazing(lane, 10.5, landing + 0.85, 0.72, 1.65, DARK_WOOD, true);
  fixtureBox(lane, "timber", 11.05, landing + 0.85, 0.12, 0.09, 1.65, 0.34, DARK_WOOD);
  const recess = (u, low, w, h) => {
    archFace(lane, u, low, w, h, "timber", 0xf6f2e7, 0.03, "plaster");
  };
  recess(12.85, level(12.85) + 0.1, 0.8, 1.75);
  recess(16.5, footOf(lane, 16.5) + 0.15, 0.7, 1.85);
  openGlazing(lane, 15.35, 76.1, 0.62, 0.95, DARK_WOOD, true);
  fixtureBox(lane, "timber", 15.85, 76.1, 0.09, 0.42, 1.05, 0.05, DARK_WOOD);
  // Long gallery, a little narrower past its middle post, and the short one under the eaves.
  const floor = 76.95;
  deck(lane, 8.55, 10.75, floor, 1.05, RED_WOOD, [8.7, 9.7, 10.65]);
  deck(lane, 10.75, 15, floor, 0.85, RED_WOOD, [11.8, 12.9, 13.9, 14.9]);
  carvedRail(lane, carved, 8.62, 10.75, floor, floor, 1.0, 0xa8674d);
  carvedRail(lane, carved, 10.75, 14.94, floor, floor, 0.8, 0xa8674d);
  for (const [u, depth] of [[8.62, 1.0], [14.94, 0.8]]) beam("timber", lane.at(u, floor + 0.98, 0), lane.at(u, floor + 0.98, depth), 0.09, 0xa8674d);
  for (const u of [9.6, 12.4]) openGlazing(lane, u, floor + 0.98, 0.85, 1.85, DARK_WOOD, true);
  const attic = 78.95;
  deck(lane, 11.6, 15.1, attic, 1.1, 0x7d4634, [11.8, 13.3, 14.9]);
  carvedRail(lane, carved, 11.66, 15.04, attic, attic, 1.03, 0x7d4634);
  for (const u of [11.66, 15.04]) beam("timber", lane.at(u, attic + 0.98, 0), lane.at(u, attic + 0.98, 1.03), 0.08, 0x7d4634);
  beam("timber", lane.at(11.7, 77.95, 0.05), lane.at(11.7, 78.85, 0.95), 0.14, DARK_WOOD);
  carved.dispose();
  // Steel flue against the eaves, down-pipe at the corner of the white house.
  beam("zinc", lane.at(15.7, 77.2, 0), lane.at(15.7, 77.35, 1.2), 0.09, 0xd4d6d5, true);
  beam("zinc", lane.at(15.7, 77.3, 1.2), lane.at(15.7, 81.6, 1.2), 0.09, 0xd4d6d5, true);
  fixtureBox(lane, "zinc", 15.7, 81.75, 1.2, 0.34, 0.08, 0.34, 0x6a6c6b);
  beam("paint", lane.at(from + 0.18, footOf(lane, from), 0.08), lane.at(from + 0.18, 80, 0.08), 0.045, 0xe5dcc6, true);
}

function pinkEnd(lane) {
  // 69:5: the pink house next door (68) runs to the white block; one small window in a stone frame.
  coat(lane, "plaster", 0, 2.7, null, 79.7, PINK, 0.03);
  coat(lane, "timber", 0, 2.7, 79.7, 82.4, 0x8a6450, 0.05);
  fixtureBox(lane, "stone", 1.55, 78.3, 0.05, 0.85, 0.8, 0.06, 0x9d9a90);
  openGlazing(lane, 1.55, 78.3, 0.42, 0.4, 0x9a6a42, true);
}

function whiteBlock(lane) {
  // 69:3: stones left bare in the white coat, larch door with a roller-blind box, oak lintels.
  coat(lane, "limed", 2.7, 8.2, null, 80.3, 0xf6f4ef, 0.03);
  const oak = 0x553623;
  openGlazing(lane, 3.75, 77.75, 0.95, 1.95, 0xb8794a, true);
  fixtureBox(lane, "timber", 3.75, 78.88, 0.12, 1.25, 0.24, 0.2, 0x7a4632);
  openGlazing(lane, 5.92, 77.98, 1.05, 0.95, 0x7a4a30, true);
  fixtureBox(lane, "timber", 5.92, 78.62, 0.09, 1.5, 0.2, 0.14, oak);
  for (let k = 0; k < 3; k++) {
    const y = 76.72 - k * 0.2, u = 3.9 + 0.15 * k, half = 0.95 + 0.15 * k, depth = 0.6 + 0.4 * k;
    // Down to the lowest ground under the step: the lane falls along the wall.
    const low = Math.min(...[-half, half].flatMap((s) => [0.05, depth].map((d) => footOf(lane, u + s, d)))) - 0.05;
    if (y > footOf(lane, 3.75, 0.6) + 0.1) fixtureBox(lane, "stone", u, (y + low) / 2, depth / 2, 2 * half, y - low, depth, 0xb3b0a8);
  }
  const foot = footOf(lane, 6.9) + 0.17;
  fixtureBox(lane, "timber", 6.9, (foot + 76.25) / 2, 0.05, 0.55, 76.25 - foot, 0.05, 0x5e4030);
  fixtureBox(lane, "timber", 6.9, 76.32, 0.09, 1.0, 0.15, 0.14, oak);
  const turned = shapedBaluster(), floor = 78.95;
  deck(lane, 3.3, 8.05, floor, 0.95, 0xa8683f, [3.6, 4.9, 6.2, 7.5]);
  carvedRail(lane, turned, 3.36, 8, floor, floor, 0.88, 0x6b4a38);
  for (const u of [3.36, 8]) beam("timber", lane.at(u, floor + 0.98, 0), lane.at(u, floor + 0.98, 0.88), 0.09, 0x6b4a38);
  turned.dispose();
}
