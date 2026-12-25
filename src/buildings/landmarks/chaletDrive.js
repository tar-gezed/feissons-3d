// Drive of the chalet 105: see world/chaletDrive.js for the sources and the lines.
import { color, mix, seedRandom } from "../../core/utils.js";
import { GARDEN_WALL_HIGH, GARDEN_WALL_LOW, LANE_WALL, chaletAt } from "../../world/chaletDrive.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { plantFlower } from "../planting.js";
import { beam, box, facadePanel, fixtureBox, plank, polygonSurface, segment } from "../primitives.js";
import { boulder, rubbleWall } from "../stonework.js";
import { wireMesh } from "../wireMesh.js";

const CONCRETE = 0x8b8b80, RUST = 0x5e4438, THICK = 0.26;

/** Wall that holds the bank above the lane, with the iron beam laid along its top. */
function laneWall() {
  const { batches } = getBuildingContext(), mat = batches.aged ? "aged" : "plaster", shade = color(CONCRETE);
  for (let i = 1; i < LANE_WALL.length; i++) {
    const [a, b] = [LANE_WALL[i - 1], LANE_WALL[i]], e = segment(a, b, -1), back = [e.normal[0] * THICK, e.normal[1] * THICK];
    const foot = (p) => Math.min(ground(p[0] + e.normal[0] * 0.2, p[1] + e.normal[1] * 0.2), p[2] - 0.2) - 0.25;
    facadePanel(e, mat, 0, e.len, foot(a), foot(b), a[2], b[2], shade);
    const level = (x, z) => mix(a[2], b[2], ((x - a[0]) * e.along[0] + (z - a[1]) * e.along[1]) / e.len);
    polygonSurface([[a[0], a[1]], [b[0], b[1]], [b[0] - back[0], b[1] - back[1]], [a[0] - back[0], a[1] - back[1]]], batches[mat], shade, level);
    plank("paint", e.at(0, a[2] + 0.1, -0.1), e.at(e.len, b[2] + 0.1, -0.1), 0.08, 0.2, RUST);
  }
  const [last, before] = [LANE_WALL.at(-1), LANE_WALL.at(-2)], l = Math.hypot(last[0] - before[0], last[1] - before[1]);
  const n = [-(last[1] - before[1]) / l, (last[0] - before[0]) / l], end = segment([last[0], last[1]], [last[0] - n[0] * THICK, last[1] - n[1] * THICK], 1);
  facadePanel(end, mat, 0, end.len, last[2] - 1.6, last[2] - 1.6, last[2], last[2], shade);
}

/** Blocks tipped at the head of the wall, and the flat stones stacked beside them. */
function heap() {
  const random = seedRandom(10511), from = [-136.7, 201.2], to = [-133.6, 203.7];
  for (let k = 0; k < 150; k++) {
    const t = random(), off = (random() + random() - 1) * 1.15, l = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const x = mix(from[0], to[0], t) - ((to[1] - from[1]) / l) * off, z = mix(from[1], to[1], t) + ((to[0] - from[0]) / l) * off;
    const rise = (1 - Math.abs(off) / 1.1) * 0.75 * Math.sin(Math.PI * mix(0.18, 0.9, t)) * random(), s = mix(0.09, 0.27, random() ** 1.7);
    boulder(x, ground(x, z) + rise + s * 0.25, z, s * 1.25, s * 0.62, s * 0.85, random() * 3.1, 0xb3b1a8);
  }
  for (const [sx, sz, count] of [[-136.7, 199.75, 9], [-135.9, 200.45, 6]]) {
    let y = ground(sx, sz);
    for (let k = 0; k < count; k++) {
      const thick = mix(0.03, 0.055, random());
      boulder(sx + (random() - 0.5) * 0.3, y + thick * 0.8, sz + (random() - 0.5) * 0.3, mix(0.24, 0.5, random()), thick, mix(0.18, 0.32, random()), 0.7 + (random() - 0.5) * 1.1, 0xa5a297);
      y += thick * 1.7;
    }
  }
}

/** Hollow in the face of a wall: dark back, jambs, and its lintel of one cut stone. */
function niche(e, a, b, low, high, lintel) {
  const middle = (a + b) / 2, d = 0.205;
  fixtureBox(e, "paint", middle, (low + high) / 2, d, b - a, high - low, 0.012, 0x24221f);
  if (lintel) fixtureBox(e, "plaster", middle, high + 0.09, 0.215, b - a + 0.45, 0.18, 0.07, 0xb3afa4);
  else fixtureBox(e, "plaster", middle, high + 0.05, 0.21, b - a + 0.16, 0.1, 0.05, 0xa9a598);
}

function gardenWall() {
  const topOf = (line) => { const [a] = line, last = line.at(-1), l = Math.hypot(last[0] - a[0], last[1] - a[1]); return (x, z) => {
    const s = ((x - a[0]) * (last[0] - a[0]) + (z - a[1]) * (last[1] - a[1])) / l;
    let k = 1;
    const run = (p) => Math.hypot(p[0] - a[0], p[1] - a[1]);
    while (k < line.length - 1 && s > run(line[k])) k++;
    const [p, q] = [line[k - 1], line[k]];
    return mix(p[2], q[2], Math.min(1, Math.max(0, (s - run(p)) / (run(q) - run(p)))));
  }; };
  for (const [i, line] of [GARDEN_WALL_LOW, GARDEN_WALL_HIGH].entries()) rubbleWall(line.map(([x, z]) => [x, z]), { width: 0.4, shade: i ? 0x918d84 : 0x8b867b, cap: 0x827e75, seed: 1050 + i, topAt: topOf(line) });
  const low = segment(...GARDEN_WALL_LOW, -1), high = segment(GARDEN_WALL_HIGH[0], GARDEN_WALL_HIGH.at(-1), -1);
  niche(low, 1.4, 1.75, -6.3, -5.82, false);
  niche(low, 4.62, 5.38, -6.8, -6.3, true);
  niche(high, 0.98, 1.78, -6.5, -5.9, true);
  // Loose stones stacked at the foot of the high part.
  const random = seedRandom(1053);
  for (let row = 0; row < 4; row++) for (let u = -0.7 + row * 0.12; u < 2.15 - row * 0.1; u += 0.27) {
    const [x, , z] = low.at(low.len + u + random() * 0.08, 0, 0.42 + random() * 0.16 - row * 0.04);
    boulder(x, ground(x, z) + 0.08 + row * 0.155, z, 0.15 + random() * 0.04, 0.085, 0.12 + random() * 0.04, low.yaw + (random() - 0.5) * 0.4, [0xb5b1a6, 0xa5a196, 0xc0bcb0][Math.floor(random() * 3)]);
  }
  // Letter box on its post, beside the drive.
  const [x, z] = chaletAt(16.2, 4.05), y = ground(x, z);
  box("timber", x, y + 0.5, z, 0.09, 1.1, 0.09, 0.7, 0x8f8778);
  box("paint", x, y + 1.17, z, 0.3, 0.26, 0.36, 0.7, 0x8e9a8e);
  // Lavender and heather along the top of the wall.
  for (const [t, size] of [[12.2, 0.4], [12.7, 0.5], [13.2, 0.42], [14.6, 0.5], [15.2, 0.56], [15.8, 0.52], [16.3, 0.46]]) {
    const [px, pz] = chaletAt(t, 5.62 + 0.1 * Math.sin(t * 7));
    plantFlower(t < 14 ? "heather" : "lavandin", px, ground(px, pz) - 0.02, pz, { size, yaw: t * 3, tints: t < 14 ? [0xa9809a, 0xc3a4b4] : [0x8e86a8, 0xa39cb8], seed: Math.round(t * 10) });
  }
}

/** Clipped thuja hedge between the wall and the yard: leaning faces, soft edges, uneven to the shears; the leaves come from leafCover.js. */
function hedge() {
  const { batches } = getBuildingContext(), random = seedRandom(10517), from = 12.1, to = 19.3, count = 24;
  const profile = [[-1.02, 0], [-1.0, 0.45], [-0.93, 0.82], [-0.66, 0.97], [0, 1.02], [0.66, 0.98], [0.92, 0.84], [1, 0.45], [1.02, 0]];
  const rings = Array.from({ length: count + 1 }, (_, i) => {
    const k = i / count, t = mix(from, to, k), end = Math.min(1, Math.min(k, 1 - k) * 9), slim = mix(0.7, 1, end ** 0.5), rise = mix(-2.95, -2.42, Math.min(1, Math.min(k, 1 - k) * 4));
    return profile.map(([side, share]) => {
      const w = 6.75 + side * slim * 1.05 + (random() - 0.5) * 0.12, [x, z] = chaletAt(t + (random() - 0.5) * 0.1, w), foot = ground(x, z) - 0.1;
      return [x, foot + (rise - foot) * share + (share ? (random() - 0.5) * 0.12 : 0), z];
    });
  });
  const tone = () => color([0x45591d, 0x3e521b, 0x506222, 0x455a1f][Math.floor(random() * 4)]);
  for (let i = 0; i < count; i++) for (let j = 0; j + 1 < profile.length; j++) batches.hedge.quad(rings[i][j], rings[i + 1][j], rings[i + 1][j + 1], rings[i][j + 1], tone());
  for (const [ring, turned] of [[rings[0], false], [rings[count], true]]) for (let j = 1; j + 1 < profile.length; j++) {
    const list = [ring[0], ring[j], ring[j + 1]];
    batches.hedge.tri(...(turned ? list.reverse() : list), tone(), [[0, 0], [1, 0], [1, 1]]);
  }
  thuja(20.9, 6.2, 3.7, 1.5);
}

/** Thuja left to grow at the end of the row: one skin of sprays, fuller at a third of its height. */
function thuja(t, w, high, wide) {
  const { batches } = getBuildingContext(), random = seedRandom(10523), [cx, cz] = chaletAt(t, w), y = ground(cx, cz) - 0.15, turns = 26, rows = 15;
  const reach = Array.from({ length: rows + 1 }, () => Array.from({ length: turns }, () => 0.94 + 0.12 * random()));
  const at = (row, k) => {
    const v = row / rows, a = (k * 2 * Math.PI) / turns + 0.12 * Math.sin(row * 1.9), body = wide * Math.min(1, 0.72 + 0.9 * v) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.32) / 0.68) ** 2.2));
    const r = body * reach[row][k % turns] * (1 + 0.07 * Math.sin(3 * a + v * 5));
    return [cx + r * Math.cos(a), y + high * v + (row && row < rows ? 0.13 * (reach[row][(k + 5) % turns] - 1) : 0), cz + r * Math.sin(a)];
  };
  const tones = [0x445820, 0x41551e, 0x475b21, 0x43571f];
  for (let row = 0; row < rows; row++) for (let k = 0; k < turns; k++) {
    const shade = color(tones[Math.floor(random() * 4)]);
    if (row === rows - 1) batches.hedge.tri(at(row, k), at(rows, k), at(row, k + 1), shade, [[0, 0], [1, 1], [1, 0]]);
    else batches.hedge.quad(at(row, k), at(row + 1, k), at(row + 1, k + 1), at(row, k + 1), shade);
  }
}

/** Wire fence on old round posts, along the grass bank over the drive and then over the road. */
function fence() {
  const posts = [[-130.35, 198.35], [-128.6, 202.9], [-127.4, 205.7], [-126.4, 208.4], [-125.3, 211.2], [-124.2, 213.8], [-121.5, 214.7], [-118.6, 213.1]], random = seedRandom(10519);
  const mesh = [];
  for (const [i, [x, z]] of posts.entries()) {
    const y = ground(x, z), top = y + 1.2 + random() * 0.12, lean = () => (random() - 0.5) * 0.07;
    beam("timber", [x, y - 0.15, z], [x + lean(), top, z + lean()], 0.062 + random() * 0.014, [0xb0a596, 0xa1968a, 0xb9ae9d][i % 3], true);
    if (i > 2) box("timber", x, top + 0.012, z, 0.22, 0.024, 0.2, random() * 3, 0x9b9186);
    if (!i) { mesh.push([x, y + 0.03, y + 1, z]); continue; }
    const [px, pz] = posts[i - 1];
    for (let k = 1; k <= 4; k++) { const qx = mix(px, x, k / 4), qz = mix(pz, z, k / 4), q = ground(qx, qz); mesh.push([qx, q + 0.03, q + 1, qz]); }
  }
  wireMesh(mesh, 0x9fb3a4);
}

export function addChaletDrive() {
  laneWall();
  heap();
  gardenWall();
  hedge();
  fence();
}
