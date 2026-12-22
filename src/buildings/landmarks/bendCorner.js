// Corner of the D89B and the lane of house 11, plan in world/bendCorner.js: wall of the bend, drain across the lane,
// steps of the lawn, kerb of the car park.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BEND_WALL, BEND_WIDTH, LAWN_STEPS } from "../../world/bendCorner.js";
import { aside } from "../../world/couventGarden.js";
import { getBuildingContext } from "../context.js";
import { beam, box, facadePanel, polygonSurface, segment } from "../primitives.js";
import { ripRap } from "../stonework.js";

const CONCRETE = 0xa29f95;

/** Rounds the corners of a line of [x, z, level]. */
function rounded(line) {
  for (let pass = 0; pass < 2; pass++) {
    const next = [line[0]];
    for (let i = 1; i < line.length; i++) for (const f of [0.25, 0.75]) next.push(line[i].map((v, k) => mix(line[i - 1][k], v, f)));
    line = [...next, line.at(-1)];
  }
  return line;
}

function bendWall() {
  const { batches } = getBuildingContext(), half = BEND_WIDTH / 2, THICK = 0.3;
  const line = rounded(BEND_WALL.map(([x, z, h], i) => [x, z, h + (i ? 0.4 : 0.34)]));
  const road = aside(line, -half), valley = aside(line, half), shade = color(CONCRETE);
  for (let i = 1; i < line.length; i++) {
    const [ax, az, ah] = line[i - 1], [bx, bz, bh] = line[i], l2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const level = (x, z) => mix(ah, bh, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2);
    polygonSurface([valley[i - 1], valley[i], road[i], road[i - 1]].map(([x, z]) => [x, z]), batches.aged, shade, level);
    const inner = segment(road[i - 1], road[i], 1), outer = segment(valley[i], valley[i - 1], 1);
    facadePanel(inner, "aged", 0, inner.len, ah - 0.85, bh - 0.85, ah, bh, shade);
    facadePanel(outer, "aged", 0, outer.len, bh - 0.4 - THICK, ah - 0.4 - THICK, bh, ah, shade);
  }
  for (const [a, b] of [[valley[0], road[0]], [road.at(-1), valley.at(-1)]]) {
    const e = segment(a, b, 1);
    facadePanel(e, "aged", 0, e.len, a[2] - 1, b[2] - 1, a[2], b[2], shade);
  }
  // Boulders under the concrete, flush with it at the top.
  const face = aside(BEND_WALL, half + 0.06);
  for (let i = 1; i < face.length; i++) {
    const a = face[i], b = face[i - 1], e = segment(a, b, 1);
    const top = (u) => mix(a[2], b[2], u / e.len) - THICK + 0.05;
    const low = (u) => { const [x, , z] = e.at(u, 0, 0.3); return Math.min(top(u) - 0.05, ground(x, z)) - 0.25; };
    ripRap(e, low, top, { shade: 0x9b968a, seed: 1100 + i, largest: 0.42, batter: 0.06, thick: 0.24 });
  }
}

/** Steel grating across the top of the lane, in its concrete frame, and the square gully in front of the wall. */
function drains() {
  const e = segment([6.05, 163.05], [4.15, 163.5], 1), w = e.len, level = (u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z) + 0.012; };
  const at = (u, d, h = 0) => e.at(u, level(u, d) + h, d);
  for (const d of [-0.15, 0.15]) beam("plaster", at(-0.04, d), at(w + 0.04, d), 0.06, 0x8d877a);
  for (const u of [-0.04, w + 0.04]) beam("plaster", at(u, -0.18), at(u, 0.18), 0.06, 0x8d877a);
  for (let u = 0.03; u < w; u += 0.05) beam("paint", at(u, -0.13), at(u, 0.13), 0.022, 0x5d6266);
  for (let k = 0; k < 9; k++) {
    const x = 4.85 + k * 0.06;
    beam("paint", [x, ground(x, 161.85) + 0.004, 161.85], [x, ground(x, 162.35) + 0.004, 162.35], 0.03, 0x4a4744);
  }
}

function lawnSteps() {
  // Even treads along the path; each one drops to the level of the lawn below it.
  const reach = [0];
  for (let i = 1; i < LAWN_STEPS.length; i++) reach.push(reach[i - 1] + Math.hypot(LAWN_STEPS[i][0] - LAWN_STEPS[i - 1][0], LAWN_STEPS[i][1] - LAWN_STEPS[i - 1][1]));
  const total = reach.at(-1), n = Math.round(total / 0.52), run = total / n;
  const along = (s) => {
    let i = 1;
    while (i < reach.length - 1 && s > reach[i]) i++;
    const f = (s - reach[i - 1]) / (reach[i] - reach[i - 1]), a = LAWN_STEPS[i - 1], b = LAWN_STEPS[i];
    return [mix(a[0], b[0], f), mix(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0])];
  };
  const first = ground(...LAWN_STEPS[0]), last = ground(...LAWN_STEPS.at(-1)) + 0.03, level = (k) => {
    const [x, z] = along((k + 0.5) * run);
    return mix(mix(first, last, (k + 0.5) / n), ground(x, z) + 0.05, 0.45);
  };
  let above = first + 0.02;
  for (let k = 0; k < n; k++) {
    const [x, z, turn] = along((k + 0.5) * run), y = Math.min(above - 0.1, level(k)), tint = 0.92 + 0.16 * noise(k * 5.3);
    box("plaster", x, y - 0.13, z, run + 0.09, 0.26, 0.78, -turn, color(0x918d80).multiplyScalar(tint).getHex());
    // Low edging of the lawn on the west side.
    const side = 0.45, ex = x - Math.sin(turn) * side, ez = z + Math.cos(turn) * side;
    box("timber", ex, y - 0.05, ez, run + 0.02, 0.26, 0.06, -turn, 0x7b7060);
    above = y;
  }
}

function carParkKerb() {
  const line = [[1.6, 167.75], [-4.8, 169.75], [-11.05, 171.6]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.05);
    const at = (t) => { const x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, ground(x, z) + 0.03, z]; };
    for (let k = 0; k < n; k++) beam("plaster", at(k / n), at((k + 1) / n), 0.17, 0x857f73);
  }
}

export function addBendCorner() {
  bendWall();
  drains();
  lawnSteps();
  carParkKerb();
}
