// Lean-to against barn 130 and its open shed towards house 132 (BD TOPO 216583898 and 216583897), under one slope of sheets that falls to the garden: steel with snow
// stops on the west half, pale rusty sheets on the east one. Slope from the IGN LiDAR, front from the panoramas 7DNfy9Bu and VDHGHQmB and the drone photograph
// DJI_0118; what stands in the open bay is left out.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { SHED_FLOOR } from "../../world/verandaHouse.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, plank, segment } from "../primitives.js";
import { ribsOn } from "../ribbedSheets.js";
import { castSlab } from "../trough.js";

const WEST = [[-48.95, 237], [-49.2, 235.9], [-43.5, 234.65], [-43.4, 235.1], [-43, 237], [-42.9, 239.3], [-42.54, 239.83], [-45.97, 242.42], [-46.8, 242.45], [-47.28, 242.15]];
const EAST = [[-43.4, 235.1], [-43.5, 234.65], [-36.75, 233.9], [-36.2, 239.15], [-42.54, 239.83], [-42.9, 239.3], [-43, 237]];
const level = (x, z) => -7.57 - 0.212 * (0.32 * (x + 47.1) + 0.947 * (z - 242.7)), top = (e, u, out = 0) => { const [x, , z] = e.at(u, 0, out); return level(x, z) - 0.07; };
const BLOCKS = 0xb5b2a9, STEEL = 0x4f585c, RUSTY = 0xb9aea6, BEAM = color(0x7c5a40).multiplyScalar(1.4);

function cover(outline, material, shade, stops, fascia) {
  const inner = (a, b) => [a, b].every(([x, , z]) => EAST.slice(-3).concat([EAST[0], EAST[1]]).some(([p, q]) => Math.hypot(p - x, q - z) < 0.02));
  roofing([[outline, level, material, shade]], ([x, y, z]) => [x * 0.25, z * 0.25 + y * 0.1], { fascia, timber: 0x6d5240, gutters: false, skip: inner });
  const point = ([x, z]) => [x, level(x, z), z], faces = [];
  for (let k = 1; k + 1 < outline.length; k++) faces.push([point(outline[0]), point(outline[k]), point(outline[k + 1])]);
  ribsOn(faces, color(shade), stops);
}

/** Closed half against the barn: pale panels in a dark frame, blocks beside them. */
function closedHalf() {
  const front = segment([-47.3, 242], [-43, 238.95], -1), back = segment([-44.05, 234.9], [-49.05, 236.45], -1), foot = -10.55;
  const HEAD = -8.2, KERB = -10.2, PANELS = 4.12, pitch = (PANELS - 0.1) / 4;
  facadePanel(front, "timber", 0, front.len, HEAD, HEAD, top(front, 0), top(front, front.len), color(0x9a705a));
  facadePanel(front, "paint", 0, PANELS, foot, foot, KERB, KERB, color(0x86898b));
  facadePanel(front, "block", PANELS, front.len, foot, foot, HEAD, HEAD, color(BLOCKS));
  facadePanel(front, "paint", 0, PANELS, KERB, KERB, HEAD, HEAD, color(0xd3cfc9));
  for (let k = 0; k <= 4; k++) fixtureBox(front, "paint", 0.05 + k * pitch, (foot + HEAD) / 2, 0.02, 0.05, HEAD - foot, 0.04, 0x55504b);
  fixtureBox(front, "timber", front.len / 2, HEAD, 0.04, front.len, 0.09, 0.08, 0x7d5a48);
  facadePanel(back, "block", 0, back.len, -8.6, -8.6, top(back, 0), top(back, back.len), color(0xaeaaa0));
}

/** Open bay between two piers of blocks, a beam over it, walls of blocks round it. */
function openShed() {
  const [a, b, c, d] = [[-43, 238.95], [-36.7, 238.3], [-37.15, 234.35], [-43.4, 235.1]], floor = SHED_FLOOR + 0.04, soil = (e, u, out) => { const [x, , z] = e.at(u, 0, out); return ground(x, z) - 0.25; };
  const wall = (p, q, orient, from = 0, to = null, out = 0.2) => { const e = segment(p, q, orient), end = to ?? e.len; facadePanel(e, "block", from, end, Math.min(floor - 0.2, soil(e, from, out)), Math.min(floor - 0.2, soil(e, end, out)), top(e, from), top(e, end), color(BLOCKS)); return e; };
  const front = segment(a, b, -1), piers = [[0, 0.5], [front.len - 1.15, front.len]];
  for (const [from, to] of piers) {
    wall(a, b, -1, from, to);
    for (const [u, side] of [[from, -1], [to, 1]]) if (u > 0.1) { const p = front.at(u, 0, 0), q = front.at(u, 0, -0.22); wall([p[0], p[2]], [q[0], q[2]], side, 0, null, 0); }
  }
  // Inner faces of the three walls, then the outer ones.
  const back = segment(d, c, -1), inside = (e, from, to, d0) => facadePanel(e, "block", from, to, floor - 0.1, floor - 0.1, top(e, from) - 0.02, top(e, to) - 0.02, color(0xa19e95), d0);
  inside(back, 0, back.len, 0.2);
  inside(segment(b, c, -1), 0, 3.97, 0.2);
  inside(segment(d, a, 1), 0, 3.87, 0.2);
  wall(d, c, 1);
  wall(b, c, 1);
  castSlab((u, v, y) => { const [x, , z] = front.at(u, 0, -v); return [x, y, z]; }, [[0.1, 0], [front.len - 0.1, 0], [front.len - 0.45, 3.9], [0.1, 3.85]], () => floor, floor - 0.25, 0xa7a299, 1);
  const lintel = (u) => top(front, u) - 0.16;
  plank("timber", front.at(0.1, lintel(0.1), -0.12), front.at(front.len - 0.1, lintel(front.len - 0.1), -0.12), 0.18, 0.22, BEAM);
  for (let u = 0.7; u < front.len; u += 0.9) { const p = front.at(u, 0, 0.42), q = front.at(u, 0, -3.8); beam("timber", [p[0], level(p[0], p[2]) - 0.11, p[2]], [q[0], level(q[0], q[2]) - 0.11, q[2]], 0.08, BEAM); }
}

export function addBarnLeanTo() {
  cover(WEST, "paint", STEEL, 1.4, 0x5f686c);
  cover(EAST, getBuildingContext().batches.rustedZinc ? "rustedZinc" : "paint", RUSTY, Infinity, 0x8f8a84);
  closedHalf();
  openShed();
}
