// What stands in the gardens of house 41 at Le Villard, whose ground and walls are in world/villardGarden.js: railing above
// the road, reed fence, stepping stones, wood shelter under its rusty sheets (panoramas QzTm5t and yOwysK, Savoie PCRS).
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { RAIL_WALL, REED_WALL } from "../../world/villardGarden.js";
import { getBuildingContext } from "../context.js";
import { sheet } from "../facades/helpers.js";
import { beam, facadePanel, segment } from "../primitives.js";
import { facing } from "./laneFront.js";

/** Pieces of `line` with the top of the wall under each point. */
const pieces = (line) => line.slice(1).map((b, i) => { const a = line[i], e = segment([a[0], a[1]], [b[0], b[1]], -1); return { e, top: (u) => mix(a[2], b[2], u / e.len) }; });

function railing() {
  const TUBE = 0x5a4642, all = pieces(RAIL_WALL);
  for (const [i, { e, top }] of all.entries()) {
    const p = (u, h) => e.at(u, top(u) + h, -0.15);
    beam("paint", p(0, 0.92), p(e.len, 0.92), 0.055, TUBE, true);
    for (const h of [0.12, 0.78]) beam("paint", p(0, h), p(e.len, h), 0.028, TUBE);
    const n = Math.round(e.len / 0.15);
    for (let k = 0; k < n; k++) beam("paint", p(((k + 0.5) * e.len) / n, 0.12), p(((k + 0.5) * e.len) / n, 0.78), 0.012, TUBE);
    // Twin posts, set in the coping.
    for (const u of i === all.length - 1 ? [0.06, e.len - 0.12] : [0.06]) for (const v of [0, 0.13]) beam("paint", p(u + v, -0.1), p(u + v, 0.92), 0.042, TUBE);
  }
}

function reedFence() {
  const grain = (v) => Math.abs(Math.sin(v * 127.1 + 311.7) * 4375.85) % 1;
  const { batches } = getBuildingContext(), HIGH = 1.02;
  for (const [i, { e, top }] of pieces(REED_WALL.slice(0, 7)).entries()) {
    const n = Math.round(e.len / 0.024), out = [e.normal[0], 0, e.normal[1]];
    for (let k = 0; k < n; k++) {
      const [a, b] = [(k * e.len) / n, ((k + 1) * e.len) / n], d = -0.17 + 0.008 * grain(k * 2.3 + i), high = HIGH + 0.045 * grain(k * 1.3 + i * 7), tone = color(0x9c9284).multiplyScalar(0.74 + 0.36 * grain(k + i * 11));
      const quad = [e.at(a, top(a) + 0.02, d), e.at(b, top(b) + 0.02, d), e.at(b, top(b) + high, d), e.at(a, top(a) + high, d)];
      facing(batches.paint, quad, out, tone);
      facing(batches.paint, quad, out.map((v) => -v), tone);
    }
    for (const h of [0.3, 0.75]) beam("paint", e.at(0, top(0) + h, -0.158), e.at(e.len, top(e.len) + h, -0.158), 0.006, 0x77736c);
    const posts = Math.max(1, Math.round(e.len / 1.9));
    for (let k = 0; k < posts; k++) { const u = ((k + 0.1) * e.len) / posts, lean = 0.05 * (noise(k * 9.1 + i * 3) - 0.5); beam("paint", e.at(u, top(u) - 0.08, -0.14), e.at(u + lean, top(u) + HIGH + 0.12, -0.14), 0.04, 0x6b4638); }
  }
}

/** Flat stones in the lawn, from the road to the door of the chalet. */
function steppingStones() {
  const { batches } = getBuildingContext(), up = [0, 1, 0];
  const stones = [[-66.5, 311.1], [-66.9, 311.7], [-67.6, 312.5], [-68.3, 313.3], [-68.9, 314.1], [-69.4, 314.7], [-69.9, 315.4], [-70.2, 316.2], [-70.6, 316.9], [-71.3, 317.5], [-71.9, 318.6], [-72.3, 319.4], [-72.9, 319.8], [-73.5, 320.3], [-74.1, 320.8], [-74.5, 321.4], [-75.4, 321.7]];
  for (const [i, [x, z]] of stones.entries()) {
    const sides = 7, turn = noise(i * 4.7) * 6, tone = color(0x75736d).multiplyScalar(0.86 + 0.26 * noise(i * 3.1));
    const rim = Array.from({ length: sides }, (_, k) => { const t = turn + (k / sides) * Math.PI * 2, r = 0.24 + 0.09 * noise(i * 7.7 + k * 2.9); return [x + Math.cos(t) * r * 1.2, z + Math.sin(t) * r]; });
    // Laid on the slope of the lawn.
    const slope = [(ground(x + 0.3, z) - ground(x - 0.3, z)) / 0.6, (ground(x, z + 0.3) - ground(x, z - 0.3)) / 0.6], level = ground(x, z) + 0.035, top = rim.map(([a, b]) => [a, level + (a - x) * slope[0] + (b - z) * slope[1], b]);
    for (let k = 1; k + 1 < sides; k += 2) facing(batches.plaster, [top[0], top[k], top[k + 1], top[Math.min(k + 2, sides - 1)]], up, tone);
    for (let k = 0; k < sides; k++) { const [a, b] = [top[k], top[(k + 1) % sides]]; facing(batches.plaster, [a, b, [b[0], b[1] - 0.1, b[2]], [a[0], a[1] - 0.1, a[2]]], [(a[0] + b[0]) / 2 - x, 0, (a[2] + b[2]) / 2 - z], tone); }
  }
}

function shelter() {
  // Lean-to along the upper terrace: block wall behind, four posts in front, rusty sheets.
  const front = segment([-73.2, 304.8], [-64.7, 296.5], -1), EAVE = -21.12, HEAD = -20.45, DEEP = 1.95, RUST = 0x8d6a58, POST = 0x74503f;
  const level = (u, d) => { const [x, , z] = front.at(u, 0, d); return ground(x, z); }, back = -DEEP + 0.12;
  // One panel a side: the baked shade has no joint to show.
  const low = Math.min(...Array.from({ length: 9 }, (_, k) => level((k * front.len) / 8, back))) - 0.3;
  facadePanel(front, "plaster", 0, front.len, low, low, HEAD - 0.12, HEAD - 0.12, color(0xb9b1a0), back);
  const rear = segment([front.at(front.len, 0, back - 0.14)[0], front.at(front.len, 0, back - 0.14)[2]], [front.at(0, 0, back - 0.14)[0], front.at(0, 0, back - 0.14)[2]], -1);
  facadePanel(rear, "plaster", 0, rear.len, low, low, HEAD - 0.08, HEAD - 0.08, color(0xb9b1a0));
  // Rendered gable at the far end, both faces.
  for (const [u, s] of [[front.len - 0.02, 1], [front.len - 0.18, -1]]) {
    const [p, q] = [front.at(u, 0, 0), front.at(u, 0, -DEEP)], end = segment([p[0], p[2]], [q[0], q[2]], -s);
    facadePanel(end, "plaster", 0, end.len, level(u, 0) - 0.3, level(u, -DEEP) - 0.3, EAVE - 0.08, HEAD - 0.08, color(0xa39d91));
  }
  for (const u of [0.15, 3.1, 6.1, 9.1]) {
    beam("timber", front.at(u, level(u, -0.1) - 0.2, -0.1), front.at(u, EAVE - 0.12, -0.1), 0.13, POST);
    for (const s of u < 1 ? [1] : [-1, 1]) beam("timber", front.at(u, EAVE - 0.7, -0.1), front.at(u + s * 0.55, EAVE - 0.16, -0.1), 0.08, POST);
    beam("timber", front.at(u, EAVE - 0.08, 0.1), front.at(u, HEAD - 0.08, -DEEP + 0.1), 0.1, POST);
  }
  beam("timber", front.at(-0.1, EAVE - 0.15, -0.1), front.at(front.len - 0.1, EAVE - 0.15, -0.1), 0.13, POST);
  sheet(getBuildingContext().batches, "rustedZinc", front.at(-0.25, EAVE, 0.22), front.at(front.len + 0.2, EAVE, 0.22), front.at(front.len + 0.2, HEAD + 0.02, -DEEP - 0.12), front.at(-0.25, HEAD + 0.02, -DEEP - 0.12), RUST, "double");
}

export function addChaletGarden() {
  railing();
  reedFence();
  steppingStones();
  shelter();
}
