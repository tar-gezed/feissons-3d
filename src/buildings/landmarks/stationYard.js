// Around the rescue centre: sorting cabinet, bus stop, arched iron shelter, collection point of the small car park.
// Places read on the Savoie PCRS 5 cm, heights on KS8TqF and leQIab (October 2024).
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { beam, box, fixtureBox, groundPolygon, plank, profile, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { dryGrass } from "../dryGrass.js";
import { plantFlower } from "../planting.js";
import { vegetableRow } from "./kitchenGardens.js";

export function addStationYard() {
  cabinet();
  busStop();
  shelter();
  collectionPoint();
  schoolCrossing();
  garden();
}

/** Kitchen garden on its two terraces behind the shelter: beds, tall weeds along the banks and along the road. */
function garden() {
  for (const [i, [crop, x0, z0, x1, z1]] of [["leek", 47, -19.6, 46.6, -17.2], ["cabbage", 47.7, -19.5, 47.3, -17.1], ["leek", 48.4, -19.4, 48, -17], ["beet", 48.8, -17.9, 53.2, -15.4], ["cabbage", 49.1, -18.4, 53.5, -15.9], ["tuft", 50.6, -18.2, 53.9, -16.4], ["cabbage", 49.6, -22.7, 53.2, -20.9]].entries())
    vegetableRow(crop, [x0, z0], [x1, z1], 610 + i, 0.25);
  const weeds = [0x9c936d, 0x818551, 0xaf9f75, 0x747f44, 0x8e7556];
  for (const [i, [a, b, count, tall]] of [[[46.4, -6.5], [48.4, -6.2], 360, 0.95], [[42.4, -17.9], [49.6, -14.4], 700, 0.5], [[43.4, -22.6], [54.6, -16.2], 900, 0.5]].entries())
    dryGrass(getBuildingContext().batches.standingGrass, count, (random) => { const t = random(), x = mix(a[0], b[0], t) + 0.5 * (random() - 0.5), z = mix(a[1], b[1], t) + 0.5 * (random() - 0.5); return Math.hypot(x - 50, z + 12.5) < 1.1 ? null : [x, ground(x, z), z]; }, 620 + i, tall, weeds);
  for (let k = 0; k < 12; k++) { const x = 42 + 0.36 * k, z = -7.75 + 0.1 * k + 0.5 * (noise(k * 2.9) - 0.5); plantFlower("dry", x, ground(x, z) - 0.03, z, { size: 0.7 + 0.5 * noise(k * 1.3), yaw: k * 2.4, seed: 640 + k }); }
  for (const [k, [x, z]] of [[47.6, -14.9], [49, -14.3], [52.1, -13.6], [52.6, -13.9]].entries()) plantFlower("aster", x, ground(x, z), z, { size: 0.8 + 0.3 * noise(k), yaw: k * 2, seed: 630 + k });
}

/** Steel cabinet clad with boards for the cardboard, and its low chest. */
function cabinet() {
  const [x0, x1, zb, zf] = [48.8, 50.12, -5.62, -4.2], yaw = -0.05, foot = ground(49.4, -4.1) - 0.02, high = 1.66, x = (x0 + x1) / 2, z = (zb + zf) / 2, steel = 0x5a3a30, wood = [0xa87a50, 0x9c6e46, 0xb08258];
  const turn = (u, v) => [x + u * Math.cos(yaw) + v * Math.sin(yaw), z - u * Math.sin(yaw) + v * Math.cos(yaw)], [w, d] = [x1 - x0, zf - zb];
  const walls = [[[-w / 2, d / 2], [w / 2, d / 2], -1], [[w / 2, d / 2], [w / 2, -d / 2], -1], [[w / 2, -d / 2], [-w / 2, -d / 2], -1], [[-w / 2, -d / 2], [-w / 2, d / 2], -1]].map(([a, b, o]) => segment(turn(...a), turn(...b), o));
  walls.forEach((e, side) => {
    const base = Math.min(foot, ground(e.at(e.len / 2, 0)[0], e.at(e.len / 2, 0)[2])) + 0.03, rows = 11;
    for (let k = 0; k < rows; k++) {
      if (side === 0 && k >= rows - 2) continue;
      const y0 = mix(base, foot + high - 0.05, k / rows), y1 = mix(base, foot + high - 0.05, (k + 1) / rows);
      fixtureBox(e, "timber", e.len / 2, (y0 + y1) / 2, 0, e.len - 0.06, y1 - y0 - 0.008, 0.03, color(wood[(k * 5 + side) % 3]));
    }
    for (const u of [0.02, e.len - 0.02]) fixtureBox(e, "paint", u, (base + foot + high) / 2, 0.005, 0.06, foot + high - base, 0.06, steel);
    fixtureBox(e, "paint", e.len / 2, foot + high - 0.03, 0.005, e.len, 0.06, 0.06, steel);
  });
  box("paint", x, foot + high + 0.012, z, w + 0.05, 0.024, d + 0.05, yaw, 0x7d8787);
  const front = walls[0], m = front.len / 2;
  fixtureBox(front, "paint", m, foot + high - 0.2, 0.012, front.len - 0.1, 0.3, 0.05, steel);
  fixtureBox(front, "paint", m, foot + high - 0.2, 0.042, 0.62, 0.12, 0.012, 0x161412);
  fixtureBox(front, "paint", m, foot + 0.66, 0.02, 0.05, 1.28, 0.05, steel);
  beam("paint", front.at(m + 0.06, foot + 0.3, 0.05), front.at(m + 0.06, foot + 1.1, 0.05), 0.012, 0x9da2a3, true);
  signBoard("cardboardOnly", front, m - 0.31, foot + 0.98, 0.03, { thick: 0.012 });
  signBoard("noBulkyWaste", front, m + 0.31, foot + 0.98, 0.03, { thick: 0.012 });
  // Chest: boards, sloping lid.
  const [bx, bz, bw, bd] = [48.08, -4.82, 1.12, 1.12], base = Math.min(ground(bx, bz), ground(bx, -4.3)) - 0.03, back = 0.98, low = 0.84, e = [segment([bx - bw / 2, bz + bd / 2], [bx + bw / 2, bz + bd / 2], -1), segment([bx - bw / 2, bz - bd / 2], [bx - bw / 2, bz + bd / 2], -1)];
  for (const [side, tall] of [[e[0], low], [e[1], low]]) for (let k = 0; k < 5; k++) fixtureBox(side, "timber", side.len / 2, base + (tall * (k + 0.5)) / 5, -0.015, side.len, tall / 5 - 0.008, 0.03, color(wood[(k * 2) % 3]).multiplyScalar(1.08));
  const { batches } = getBuildingContext(), [xl, z0, z1] = [bx - bw / 2, bz - bd / 2, bz + bd / 2];
  batches.timber.tri([xl, base + low, z0], [xl, base + low, z1], [xl, base + back, z0], color(wood[0]), [[0, 0], [1, 0], [1, 1]]);
  for (let k = 0; k < 6; k++) { const px = xl + (bw * (k + 0.5)) / 6; plank("timber", [px, base + back + 0.02, z0 - 0.03], [px, base + low + 0.02, z1 + 0.05], bw / 6 - 0.006, 0.03, [0x8f887c, 0x9b9386, 0x857e73][k % 3]); }
}

/** Bus stop with, under it, the board painted for the drivers; both face the traffic coming down. */
function busStop() {
  const [x, z] = [43.7, -5.05], foot = ground(x, z), e = facing(x, z, [0.97, 0.24], 0.8);
  beam("zinc", [x, foot - 0.1, z], [x, foot + 2.85, z], 0.035, 0xa2a7a8, true);
  signBoard("busStop", e, 0.4, foot + 2.58, 0.05, { thick: 0.012, rear: 0x8f9596 });
  signBoard("driveSlowly", e, 0.4, foot + 1.72, 0.05, { thick: 0.014, rear: 0x8f9596 });
}

/** Children on the road, and the four stops of the bus. */
function schoolCrossing() {
  const [x, z] = [74.05, -0.9], foot = ground(x, z), e = facing(x, z, [0.97, 0.24], 0.8);
  beam("zinc", [x, foot - 0.1, z], [x, foot + 2.75, z], 0.035, 0xa2a7a8, true);
  signBoard("children", e, 0.4, foot + 2.4, 0.045, { rear: 0x8f9596 });
  signBoard("fourStops", e, 0.4, foot + 1.84, 0.045, { thick: 0.012, rear: 0x8f9596 });
}

function facing(x, z, [nx, nz], len) {
  const a = [x + (nz * len) / 2, z - (nx * len) / 2], b = [x - (nz * len) / 2, z + (nx * len) / 2], e = segment(a, b, 1);
  return e.normal[0] * nx + e.normal[1] * nz > 0 ? e : segment(a, b, -1);
}

/** Arched shelter of corrugated iron, closed on the road by two sheeted leaves. */
function shelter() {
  const { batches } = getBuildingContext(), [front, back] = [[39.45, -8.05], [40.52, -12.95]], run = Math.hypot(back[0] - front[0], back[1] - front[1]);
  const along = [(back[0] - front[0]) / run, (back[1] - front[1]) / run], right = [-along[1], along[0]], half = 1.8, straight = 1.05, base = ground(...front) - 0.05, crown = 1.75;
  const at = (s, y, t, out = 0) => [front[0] + right[0] * s + along[0] * t - along[0] * out, base + y, front[1] + right[1] * s + along[1] * t - along[1] * out];
  const arc = [[-half, -0.6], [-half, straight * 0.5], ...Array.from({ length: 13 }, (_v, k) => { const a = Math.PI * (1 - k / 12); return [half * Math.cos(a), straight + crown * Math.sin(a)]; }), [half, straight * 0.5], [half, -0.6]];
  // Two faces for each wave of the sheet, over the whole arch.
  const waves = 34, deep = 0.028, sheet = [0x727b7e, 0x6a7376, 0x767d7d, 0x716f6b];
  const lift = ([s, y], d) => { const n = Math.hypot(s, Math.max(0, y - straight)) || 1; return y <= straight ? [s + Math.sign(s) * d, y] : [s + (s / n) * d, y + ((y - straight) / n) * d]; };
  for (let k = 0; k < waves * 2; k++) {
    const [t0, t1] = [(run * k) / (waves * 2), (run * (k + 1)) / (waves * 2)], [d0, d1] = k % 2 ? [deep, 0] : [0, deep], tone = color(sheet[Math.floor(k / 14) % 4]);
    for (let i = 1; i < arc.length; i++) {
      const [a, b] = [arc[i - 1], arc[i]], p = (q, d, t) => at(...lift(q, d), t);
      batches.paint.quad(p(a, d0, t0), p(b, d0, t0), p(b, d1, t1), p(a, d1, t1), tone);
    }
  }
  const inside = (s) => straight + crown * Math.sqrt(Math.max(0, 1 - (s / half) ** 2));
  for (const [t, turn] of [[0.06, false], [run - 0.06, true]]) {
    const ribs = 64;
    for (let k = 0; k < ribs; k++) {
      const [s0, s1] = [mix(-half, half, k / ribs), mix(-half, half, (k + 1) / ribs)], [d0, d1] = k % 2 ? [0.02, 0] : [0, 0.02], o = turn ? -1 : 1;
      const q = [at(s0, -0.6, t, d0 * o), at(s1, -0.6, t, d1 * o), at(s1, inside(s1), t, d1 * o), at(s0, inside(s0), t, d0 * o)];
      batches.paint.quad(...(turn ? q.reverse() : q), color(0x747e80).multiplyScalar(0.94 + 0.08 * ((k * 3) % 4) / 3));
    }
  }
  // Frames of the leaves, bar that shuts them.
  const post = 0x6f7779, bar = (a, b, r = 0.03) => beam("paint", at(...a, 0.06, 0.05), at(...b, 0.06, 0.05), r, post, true);
  bar([-1.5, 2.0], [1.5, 2.0], 0.035);
  bar([0, 0], [0, 2.0]);
  for (const s of [-1.7, 1.7]) bar([s, 0], [s, 1.6]);
  bar([-1.7, 1.0], [1.7, 1.0], 0.02);
  beam("paint", at(-0.35, 1.32, 0.06, 0.06), at(-0.35, 1.32, 0.06, 0.075), 0.12, 0xc6c9c7, true);
  plank("timber", at(0.45, 0.02, 0.06, 0.5), at(0.12, 1.1, 0.06, 0.07), 0.06, 0.05, 0xa9a08d);
}

/** Four sunk containers with their concrete skirts at the edge of the car park, the board of the rules, the no-parking disc. */
function collectionPoint() {
  const { batches } = getBuildingContext();
  for (const [x, z] of [[33.0, -12.3], [35.35, -12.1], [35.15, -9.8], [34.95, -7.4]]) {
    const y = ground(x, z) - 0.05, r = 0.94;
    profile(x, y, z, [[r, 0], [r, 0.98], [r - 0.05, 1.0]], 0, "plaster", 0xb3b2aa, 40);
    for (let k = 0; k < 20; k++) { const a = (k * Math.PI) / 10; beam("paint", [x + (r + 0.001) * Math.cos(a), y, z + (r + 0.001) * Math.sin(a)], [x + (r + 0.001) * Math.cos(a), y + 0.98, z + (r + 0.001) * Math.sin(a)], 0.006, 0x6f6e66, true); }
    profile(x, y, z, [[r + 0.05, 0.96], [r + 0.06, 1.05], [r + 0.01, 1.12], [r * 0.86, 1.21], [r * 0.68, 1.32], [r * 0.48, 1.43], [r * 0.28, 1.52], [r * 0.12, 1.565], [0, 1.575]], 0, "paint", 0x3d4447, 40);
    // Flap over the opening, its handle to the drivers.
    plank("paint", [x - 0.1, y + 1.36, z + 0.62], [x - 0.02, y + 1.56, z + 0.06], 0.62, 0.05, 0x50585b);
    beam("paint", [x - 0.3, y + 1.38, z + 0.66], [x + 0.1, y + 1.38, z + 0.66], 0.016, 0x9ba0a1, true);
  }
  // Board of the rules behind them, disc on its own post.
  const e = segment([33.55, -13.55], [35.35, -13.3], -1), base = ground(34.4, -13.5);
  for (const u of [0.2, e.len - 0.2]) beam("zinc", e.at(u, base - 0.1, 0), e.at(u, base + 2.2, 0), 0.03, 0x9aa0a1, true);
  fixtureBox(e, "paint", e.len / 2, base + 1.72, 0.04, 1.36, 0.94, 0.02, 0xd9dad7);
  signBoard("cardboardOnly", e, e.len / 2 - 0.33, base + 1.72, 0.053, { scale: 1.45 });
  signBoard("noBulkyWaste", e, e.len / 2 + 0.33, base + 1.72, 0.053, { scale: 1.45 });
  const [px, pz] = [33.55, -13.75], foot = ground(px, pz), disc = segment([px - 0.3, pz - 0.04], [px + 0.3, pz + 0.04], -1);
  beam("zinc", [px, foot - 0.1, pz], [px, foot + 2.7, pz], 0.03, 0x9aa0a1, true);
  signBoard("noParking", disc, disc.len / 2, foot + 2.4, 0.045, { rear: 0x8f9596 });
  // Bays and the yellow cross that keeps the containers free.
  const stroke = ([ax, az], [bx, bz], shade, wide = 0.05) => {
    const l = Math.hypot(bx - ax, bz - az), n = [(-(bz - az) / l) * wide, ((bx - ax) / l) * wide];
    groundPolygon([[ax + n[0], az + n[1]], [bx + n[0], bz + n[1]], [bx - n[0], bz - n[1]], [ax - n[0], az - n[1]]], batches.paint, color(shade), 0.012);
  };
  for (const [a, b] of [[[21.45, -14.4], [21.05, -9.7]], [[23.95, -14.1], [23.55, -9.4]], [[26.5, -13.9], [26.1, -9.2]], [[29.0, -13.7], [28.6, -9.0]], [[31.45, -13.3], [31.05, -8.6]]]) { stroke(a, b, 0x9f9e97); stroke([b[0] - 0.3, b[1] - 0.03], [b[0] + 0.3, b[1] + 0.03], 0x9f9e97); }
  stroke([31.55, -11.7], [33.9, -8.2], 0xb09a45, 0.055);
  stroke([31.2, -8.7], [34.45, -11.1], 0xb09a45, 0.055);
}
