// Court of the larch chalet at the bend: its rubble retaining wall under a steel guard, bench and pots
// (Street View 74tMXR, cW2s4R, OA9K5Q and AyVlo4, Oct. 2024, two photographs of December 2026; plan in world/virageYard.js).
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { besideWall, TERRACE_EDGE, virageAt, WALL_TOP, WALL_WIDTH } from "../../world/virageYard.js";
import { lying } from "../boardFronts.js";
import { castKerb } from "../castKerb.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { facing } from "../paving.js";
import { plankDoor, planSides } from "../planSides.js";
import { plantFlower } from "../planting.js";
import { beam, box, facadePanel, plank, polygonSurface, segment } from "../primitives.js";
import { steelSheets } from "../steelSheets.js";
import { boulder, crazyPaving, rubbleWall, squaredRubble } from "../stonework.js";
import { castSlab } from "../trough.js";
import { picnicTable } from "./churchYard.js";

const COPING = 0xb4b3ab, CAST = 0xb3b0a6, DARK = 0x353c40, TAUPE = 0x68645f;
/** Stones of the retaining wall: blue-grey schist, brown gneiss, a few rusty ones, big pale blocks. */
const RUBBLE = [0x838b8f, 0x7a8387, 0x8c9090, 0x92928a, 0x727b81, 0x928a7b, 0x9a8d78, 0x9c8264, 0xaaa292, 0x878b8a, 0x8a8f8c].map((c) => color(c).multiplyScalar(2));

/** Retaining wall in rubble of every colour; smooth concrete coping, block of veined marble at the end. */
function wall() {
  const { batches } = getBuildingContext();
  const face = besideWall(0), back = besideWall(-WALL_WIDTH), lip = besideWall(0.045), heel = besideWall(-WALL_WIDTH - 0.03);
  const under = WALL_TOP - 0.13, run = [0];
  for (let i = 1; i < face.length; i++) run.push(run[i - 1] + Math.hypot(face[i][0] - face[i - 1][0], face[i][1] - face[i - 1][1]));
  const place = (s, y, out) => {
    let i = 1;
    while (i < run.length - 1 && s > run[i]) i++;
    const t = (s - run[i - 1]) / (run[i] - run[i - 1]), [a, b, p, q] = [face[i - 1], face[i], lip[i - 1], lip[i]], k = out / 0.045;
    return [mix(mix(a[0], b[0], t), mix(p[0], q[0], t), k), y, mix(mix(a[1], b[1], t), mix(p[1], q[1], t), k)];
  };
  const low = (s) => { const [x, , z] = place(s, 0, 0.1); return Math.min(ground(x, z), under - 0.02) - 0.25; };
  squaredRubble({ length: run.at(-1), low, high: under, place, tones: RUBBLE, mortar: color(0xa39c8e).multiplyScalar(1.7), module: [0.15, 0.115], seed: 5 });
  for (let i = 1; i < face.length; i++) {
    const rear = segment(back[i - 1], back[i], 1), n = Math.max(1, Math.ceil(rear.len / 0.8)), foot = (u) => { const [x, , z] = rear.at(u, 0, 0.1); return Math.min(ground(x, z), under - 0.02) - 0.2; };
    for (let k = 0; k < n; k++) facadePanel(rear, "plaster", (rear.len * k) / n, (rear.len * (k + 1)) / n, foot((rear.len * k) / n), foot((rear.len * (k + 1)) / n), under, under, color(CAST));
    const slab = [lip[i - 1], lip[i], heel[i], heel[i - 1]].map(([x, z]) => [x, z]);
    polygonSurface(slab, batches.plaster, color(COPING), () => WALL_TOP);
    polygonSurface(slab, batches.plaster, color(COPING), () => under, true);
    for (const [a, b] of [[lip[i], lip[i - 1]], [heel[i - 1], heel[i]]]) {
      const e = segment(a, b, 1);
      facadePanel(e, "plaster", 0, e.len, under, under, WALL_TOP, WALL_TOP, color(COPING));
    }
  }
  marble(face, back);
}

/** Block of grey marble at the end of the wall: its white veins run between the plates of the stone, in one skin. */
function marble(face, back) {
  const a = face.at(-2), b = face.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out = [-along[1], along[0]];
  const [cx, cz] = [(b[0] + back.at(-1)[0]) / 2 + along[0] * 0.29, (b[1] + back.at(-1)[1]) / 2 + along[1] * 0.29], half = [0.28, 0.3], low = ground(cx + out[0] * 0.3, cz + out[1] * 0.3) - 0.3, top = WALL_TOP + 0.18;
  const at = (u, v, y) => [cx + along[0] * u + out[0] * v, y, cz + along[1] * u + out[1] * v];
  const stone = { size: 0.13, joint: 0.005, tones: [0x868c91, 0x8c9296, 0x81878c, 0x92979a].map((c) => color(c).multiplyScalar(3.4)), mortar: color(0xd3d6d8).multiplyScalar(2.9), material: "rock" };
  // Drawn on a sheared and stretched sheet: the veins run up the block on the slant.
  const [p, q] = half, sheet = (w, h, seed, place) => crazyPaving([[-w, 0], [w, 0], [w, h], [-w, h]].map(([a, b]) => [a + 0.25 * b, b * 0.55]), 0, { ...stone, seed, place: (a, y, b) => place(a - (0.25 * b) / 0.55, y, b / 0.55) });
  sheet(p, top - low, 11, (s, h, y) => at(s, q + h, low + y));
  sheet(p, top - low, 12, (s, h, y) => at(-s, -q - h, low + y));
  sheet(q, top - low, 13, (s, h, y) => at(p + h, -s, low + y));
  sheet(q, top - low, 14, (s, h, y) => at(-p - h, s, low + y));
  crazyPaving([[-p, -q], [p, -q], [p, q], [-p, q]], top, { ...stone, seed: 15, place: (s, y, t) => at(s, t, y) });
}

/** Steel guard on the coping, from the house to the bend of the wall: posts bolted on their plates, flat handrail, two thin bars. */
function guard() {
  const line = besideWall(-0.2), high = 0.95;
  const stop = [line[0], line[1], line[2], line[3], line[4], [mix(line[4][0], line[5][0], 0.55), mix(line[4][1], line[5][1], 0.55)]], posts = [];
  for (let i = 1; i < stop.length; i++) {
    const [a, b] = [stop[i - 1], stop[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.6)), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), at = (t, y) => [mix(a[0], b[0], t), WALL_TOP + y, mix(a[1], b[1], t)];
    for (let k = i === 1 ? 0 : 1; k <= n; k++) posts.push([k === 0 ? at(0.09 / l, 0) : at(k / n, 0), yaw]);
    plank("paint", at(0, high), at(1, high), 0.05, 0.014, DARK);
    for (const y of [0.3, 0.62]) beam("paint", at(0, y), at(1, y), 0.008, DARK, true);
  }
  for (const [[x, y, z], yaw] of posts) {
    box("paint", x, y + high / 2, z, 0.014, high - 0.014, 0.055, yaw, DARK);
    box("paint", x, y + 0.006, z, 0.09, 0.012, 0.13, yaw, DARK);
    for (const s of [-0.047, 0.047]) box("paint", x + Math.sin(yaw) * s, y + 0.018, z + Math.cos(yaw) * s, 0.02, 0.014, 0.02, yaw, 0x8f9698);
  }
}

/** Garden bench: cast-iron ends with scrolled arms, lattice back in its frame, weathered slats. Its front towards +b. */
function castBench(x, z, yaw) {
  const y = ground(x, z), c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, h) => [x + a * c + b * s, y + h, z - a * s + b * c], dark = 0x36302b, half = 0.66;
  const back = (h) => -0.21 - (h - 0.44) * 0.3;
  for (const a of [-half, half]) {
    const lines = [
      [[0.2, 0.42], [0.21, 0.26], [0.26, 0.12], [0.31, 0]], [[-0.2, 0.42], [-0.21, 0.28], [-0.27, 0.12], [-0.34, 0]], [[-0.24, 0.17], [-0.1, 0.25], [0, 0.22], [0.1, 0.25], [0.23, 0.17]],
      [[-0.22, 0.42], [0.24, 0.42]], [[-0.2, 0.42], [back(0.6), 0.6], [back(0.88), 0.88]], [[back(0.62), 0.6], [-0.08, 0.6], [0.12, 0.65], [0.24, 0.66], [0.28, 0.61], [0.24, 0.57]], [[0.2, 0.42], [0.14, 0.5], [0.2, 0.58], [0.22, 0.65]],
      [[0, 0.41], [-0.05, 0.34], [0, 0.28], [0.05, 0.34], [0, 0.41]],
    ];
    for (const line of lines) for (let k = 1; k < line.length; k++) beam("paint", at(a, ...line[k - 1]), at(a, ...line[k]), 0.015, dark, true);
  }
  for (let i = 0; i < 6; i++) plank("timber", at(-half, -0.16 + i * 0.074, 0.45), at(half, -0.16 + i * 0.074, 0.45), 0.058, 0.022, color(0x9a978c).multiplyScalar(0.92 + 0.05 * (i % 3)));
  const upright = (h) => at(0, back(h), h), rail = (h, tall, shade) => { const [px, py, pz] = upright(h); plank("timber", [px - c * half, py, pz + s * half], [px + c * half, py, pz - s * half], 0.028, tall, shade); };
  rail(0.545, 0.075, 0x857a69);
  rail(0.86, 0.075, 0x75695a);
  // Cast lattice between the rails: whole diamonds, ends on the frame.
  const [foot, head, count] = [0.585, 0.822, 11], step = (2 * half - 0.1) / count, rise = head - foot;
  for (let i = -2; i < count; i++) for (const d of [-1, 1]) {
    let [m0, m1, h0, h1] = [i * step, (i + 2) * step, foot, head];
    if (m0 < 0) { h0 += (rise * -m0) / (2 * step); m0 = 0; }
    if (m1 > count * step) { h1 -= (rise * (m1 - count * step)) / (2 * step); m1 = count * step; }
    const u = (m) => d * (m - (count * step) / 2);
    plank("paint", at(u(m0), back(h0) + 0.004 * d, h0), at(u(m1), back(h1) + 0.004 * d, h1), 0.008, 0.022, dark);
  }
  for (const a of [-1, 1]) plank("paint", at(a * ((count * step) / 2 + 0.012), back(foot), foot), at(a * ((count * step) / 2 + 0.012), back(head), head), 0.016, 0.03, dark);
}

/** Square tapered pot with its broad rim, full of earth. */
function pot(x, z, y, yaw) {
  const { batches } = getBuildingContext(), c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, h) => [x + a * c + b * s, y + h, z - a * s + b * c], levels = [[0.165, 0], [0.205, 0.29], [0.24, 0.3], [0.245, 0.4], [0.222, 0.4], [0.215, 0.36]];
  box("paint", x, y - 0.012, z, 0.4, 0.024, 0.4, yaw, TAUPE);
  for (let k = 1; k < levels.length; k++) for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const [[r, h], [q, g]] = [levels[k - 1], levels[k]], corner = (w, d, t) => at(a * w - b * w * t, b * w + a * w * t, d), out = k === 5 ? [-1, 0] : k === 4 ? [0, 1] : k === 2 ? [0, -1] : [1, 0.05];
    facing(batches.paint, [corner(r, h, -1), corner(r, h, 1), corner(q, g, 1), corner(q, g, -1)], [(a * c + b * s) * out[0], out[1], (-a * s + b * c) * out[0]], color(TAUPE));
  }
  polygonSurface([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const p = at(a * 0.216, b * 0.216, 0); return [p[0], p[2]]; }), batches.dirt, color(0x5c4a3a), () => y + 0.36);
}

/** Two pots with their shrubs: beside the walkway, and on a flat stone at the end of the wall. */
function pots() {
  const spots = [[143.05, 23.75, 0.45], [161.62, 23.6, -1.05]];
  boulder(spots[1][0], ground(spots[1][0], spots[1][1]) + 0.01, spots[1][1], 0.36, 0.1, 0.32, -1.2, 0xa9aaa4);
  for (const [k, [x, z, yaw]] of spots.entries()) {
    const y = ground(x, z) + (k ? 0.115 : 0.025);
    pot(x, z, y, yaw);
    plantFlower("oleander", x, y + 0.35, z, { size: k ? 0.42 : 0.56, yaw: 0.7 + 2 * k, tints: [0x7c8750, 0x929a68], seed: 21 + k, high: 0.9 });
  }
}

/** Edge of the terrace under the house above the meadow: cast concrete, old block under the hot tub, then a low dry wall. */
function terraceEdge() {
  castKerb(TERRACE_EDGE.map(([u, v, y]) => [...virageAt(u, v), y]), { half: 0.13, block: 2.6, deep: 1, shade: 0xb9b5a8, wall: ["aged", 0xa9a496] });
  rubbleWall([[5.4, 14.95], [3.8, 15.15], [2.1, 15.4], [1.5, 15.2]].map((p) => virageAt(...p)), { height: 1.5, width: 0.5, shade: 0xb3aa98, seed: 1368, topAt: () => 59.78 });
}

/**
 * Hut below the road (photographs 123 and 124 of Christmas 2026, plan from the PCRS): white painted panels towards the road, old white boards on its north
 * end, ribbed sheets almost level; flat stones across the grass to the house.
 */
function hut() {
  const at = (u, v) => [119.86 + 0.86 * u - 0.51 * v, 10.23 + 0.51 * u + 0.86 * v], P = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, LONG = 4.2, OLD = 2.1, END = 3.1;
  const f = planSides(at, { across: [0, LONG], along: [0, END] }), roof = (u) => 63.2 - 0.045 * u, top = (u) => roof(u) - 0.07, soil = (u, v) => ground(...at(u, v)) - 0.3, SILL = 60.6;
  const white = 0xd6d6cb, boards = color(0xdedacd).multiplyScalar(2.2), sunny = color(0xd2cdbf).multiplyScalar(1.5), backing = 0x4a463e, foot = (u, v) => Math.max(SILL, ground(...at(u, v)) + 0.02), w = f.west(0), n = f.north(0), e = f.east(LONG), s = f.south(END), door = { a: 2.9, b: 3.75, y0: 60.72, y1: 62.6, depth: 0.11, solid: true };
  w.panel("plaster", 0, OLD, (v) => soil(0, v), roof(0) - 0.07, white);
  w.panel("plaster", OLD, END, (v) => soil(0, v), roof(0) - 0.07, 0xe6e3da);
  for (const v of [0, OLD, END - 0.03]) w.put("paint", v + 0.015, (61 + roof(0)) / 2, 0.012, 0.045, roof(0) - 0.09 - 61, 0.03, v === OLD ? 0x34383a : 0xc4c2b8);
  n.panel("aged", 0, LONG, (u) => soil(u, 0), (u) => foot(u, 0), 0x9b978b);
  n.panel("paint", 0, LONG, (u) => foot(u, 0), top, backing);
  lying(n, 0, LONG, 61, top, [], boards, { high: 0.16, seed: 23 });
  e.panel("aged", 0, END, (v) => soil(LONG, v), SILL + 0.35, 0x9b978b);
  e.panel("paint", 0, END, SILL + 0.35, top(LONG), backing);
  lying(e, 0, END, SILL + 0.35, top(LONG), [], boards, { high: 0.16, seed: 31 });
  s.panel("paint", 0, LONG, (u) => soil(u, END), top, backing, [door]);
  lying(s, 0, LONG, 60.3, top, [door], sunny, { high: 0.16, seed: 37 });
  plankDoor(s, door, color(0x8c8276).multiplyScalar(1.5), 6);
  const [a, b, c, d] = [-0.32, LONG + 0.2, -0.22, END + 0.22], on = (x, z) => roof(0.86 * (x - 119.86) + 0.51 * (z - 10.23));
  roofing([[[[a, c], [b, c], [b, d], [a, d]].map(([u, v]) => at(u, v)), on, "paint", 0x454b50]], ([x, , z]) => [x / 1.6, z / 1.6], { fascia: 0x6d6a62, timber: 0x8c8172, gutters: false, overhang: false });
  steelSheets((q, v, h) => P(b - q, v, roof(b - q) + h), () => b - a, c + 0.02, d, { pan: 0.36, cap: 0x545b60, stops: Infinity, turned: true });
  for (const [k, [x, z, size]] of [[121.95, 16.1, 0.3], [122.85, 15.75, 0.26], [123.72, 15.82, 0.21], [124.68, 15.8, 0.27], [125.55, 15.88, 0.28], [126.45, 15.82, 0.25]].entries()) {
    const y = ground(x, z), turn = 0.3 * Math.sin(k * 5), ring = [[-1, -0.75], [0.8, -0.9], [1.05, 0.3], [0.5, 0.95], [-0.85, 0.8]].map(([i, j]) => [x + size * (i * Math.cos(turn) - j * Math.sin(turn)), z + size * (i * Math.sin(turn) + j * Math.cos(turn))]);
    castSlab((i, j, h) => [i, h, j], ring, () => y + 0.03, y - 0.12, color(0xc9c6bb).multiplyScalar(0.9 + 0.05 * (k % 3)));
  }
}

export function addVirageYard() {
  hut();
  wall();
  terraceEdge();
  guard();
  castBench(158.9, 24.1, -2.09);
  picnicTable(156.3, 25.7, 0.61);
  pots();
}
