// Drive of the chalet 105: see world/chaletDrive.js for the sources and the lines.
import { color, mix, seedRandom } from "../../core/utils.js";
import { GARDEN_WALL_HIGH, GARDEN_WALL_LOW, LANE_WALL, chaletAt } from "../../world/chaletDrive.js";
import { ground } from "../../world/grids.js";
import { letterBox, standing } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { plantFlower } from "../planting.js";
import { beam, box, facadePanel, fixtureBox, plank, polygonSurface, profile, segment } from "../primitives.js";
import { boulder, squaredRubble } from "../stonework.js";
import { thuja } from "../thuja.js";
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
  for (let k = 0; k < 95; k++) {
    const t = random(), off = (random() + random() - 1) * 1.15, l = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const x = mix(from[0], to[0], t) - ((to[1] - from[1]) / l) * off, z = mix(from[1], to[1], t) + ((to[0] - from[0]) / l) * off;
    const rise = (1 - Math.abs(off) / 1.1) * 0.75 * Math.sin(Math.PI * mix(0.18, 0.9, t)) * random(), s = mix(0.13, 0.4, random() ** 1.5);
    boulder(x, ground(x, z) + rise + s * 0.12, z, s * 1.15, s * 0.78, s * 0.9, random() * 3.1, [0xc9bfa9, 0xbcb09a, 0xd2cab8][k % 3]);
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

/** Hollow left between the stones of the wall `e`: its back and sides in the shade, and its lintel of one cut stone. */
function niche(e, { s0, s1, y0, y1 }, lintel, DEEP = 0.24) {
  const middle = (s0 + s1) / 2, wide = s1 - s0, high = y1 - y0, dark = 0x6f675a;
  fixtureBox(e, "aged", middle, (y0 + y1) / 2, -DEEP, wide + 0.06, high + 0.06, 0.03, 0x4a443b);
  for (const s of [s0 - 0.015, s1 + 0.015]) fixtureBox(e, "aged", s, (y0 + y1) / 2, -DEEP / 2, 0.03, high, DEEP, dark);
  for (const y of [y0 - 0.015, y1 + 0.015]) fixtureBox(e, "aged", middle, y, -DEEP / 2, wide, 0.03, DEEP, dark);
  if (lintel) fixtureBox(e, "aged", middle, y1 + 0.075, 0.0, wide + 0.4, 0.17, 0.09, 0xbdb8aa);
}

const GRANITE = [0xcbc3b1, 0xb5aea0, 0xd8cdb6, 0xa9a69c, 0xc4b495, 0xbfbcb1, 0xb8a184].map((c) => color(c).multiplyScalar(1.02));

/** Garden wall in squared stones: small ones as far as the letter box, large ones in the part that climbs, a dry wall of fitted blocks before its foot. */
function gardenWall() {
  const from = GARDEN_WALL_LOW[0], to = GARDEN_WALL_HIGH.at(-1), line = segment(from, to, -1), FACE = 0.2, e = { ...line, at: (u, y, d = 0) => line.at(u, y, d + FACE) }, bend = Math.hypot(GARDEN_WALL_LOW[1][0] - from[0], GARDEN_WALL_LOW[1][1] - from[1]), WIDE = 0.55;
  const low = from[2], step = Math.hypot(GARDEN_WALL_HIGH[1][0] - from[0], GARDEN_WALL_HIGH[1][1] - from[1]);
  const top = (s) => (s < bend ? low : s < step ? mix(low + 0.03, GARDEN_WALL_HIGH[1][2], (s - bend) / (step - bend)) : mix(GARDEN_WALL_HIGH[1][2], to[2], (s - step) / (e.len - step)));
  const foot = (s) => { const [x, , z] = e.at(s, 0, 0.12); return ground(x, z) - 0.15; };
  const small = { tones: GRANITE, mortar: color(0xc9c2b2).multiplyScalar(1.1), module: [0.145, 0.105], joint: 0.024, proud: 0.018 }, large = { ...small, module: [0.21, 0.165], joint: 0.03, proud: 0.034 };
  const slit = { s0: 1.4, s1: 1.72, y0: -6.3, y1: -5.82 }, shelf = { s0: 4.6, s1: 5.3, y0: -6.8, y1: -6.3 }, store = { s0: 0.95, s1: 1.8, y0: -6.52, y1: -5.86 };
  squaredRubble({ ...small, length: bend, low: foot, high: low, place: (s, y, out) => e.at(s, y, out), holes: [slit, shelf], seed: 1050 });
  squaredRubble({ ...large, length: e.len - bend, low: (s) => foot(bend + s), high: Math.max(...GARDEN_WALL_HIGH.map((p) => p[2])), crest: (s) => top(bend + s), place: (s, y, out) => e.at(bend + s, y, out), holes: [store], seed: 1051 });
  // Its top and its square end.
  squaredRubble({ ...small, length: bend, low: () => -WIDE, high: 0, place: (s, y, out) => e.at(bend - s, low + out, y), module: [0.26, 0.2], seed: 1052 });
  squaredRubble({ ...large, length: e.len - bend, low: () => -WIDE, high: 0, place: (s, y, out) => e.at(e.len - s, top(e.len - s) + out, y), module: [0.28, 0.2], seed: 1053 });
  squaredRubble({ ...large, length: WIDE, low: () => foot(e.len), high: to[2], place: (s, y, out) => e.at(e.len + out, y, -s), module: [0.2, 0.165], seed: 1054 });
  niche(e, slit, false);
  niche(e, shelf, true);
  niche(e, { ...store, s0: bend + store.s0, s1: bend + store.s1 }, true, 0.13);
  // Pot on the slate of the shelf.
  fixtureBox(e, "slate", (shelf.s0 + shelf.s1) / 2, shelf.y0 + 0.012, 0.0, shelf.s1 - shelf.s0 + 0.1, 0.025, 0.28, 0x6d6f70);
  const [px, , pz] = e.at((shelf.s0 + shelf.s1) / 2, 0, -0.03);
  profile(px, shelf.y0 + 0.025, pz, [[0.055, 0], [0.078, 0.14], [0.09, 0.14], [0.092, 0.18], [0.075, 0.18], [0.07, 0.12]], 0, "plaster", 0xb8643c, 14);
  // Dry wall of fitted blocks at the foot of the high part, slabs laid along its crest.
  const OUT = 0.42, start = bend - 0.75, long = e.len - start, crown = (s) => -6.78 - 0.22 * Math.max(0, 1 - s / 0.7) + 0.02 * Math.sin(s * 5), dry = { tones: GRANITE, mortar: 0x8d8371, joint: 0.011, proud: 0.03 };
  // Its end on the drive, its face, its end on the bank; the face covers the depth of the stones of its two ends.
  const level = (u) => crown(Math.min(long, Math.max(0, u - start))), LIP = dry.proud;
  const faces = [[OUT, (t, out) => [start - out, t]], [long + 2 * LIP, (t, out) => [start - LIP + t, OUT + out]], [OUT, (t, out) => [e.len + out, OUT - t]]];
  for (const [k, [length, place]] of faces.entries()) squaredRubble({
    ...dry, length, high: -6.74, crest: (t) => level(place(t, 0)[0]), low: (t) => { const [u, d] = place(t, 0.12), [x, , z] = e.at(u, 0, d); return ground(x, z) - 0.14; },
    place: (t, y, out) => { const [u, d] = place(t, out); return e.at(u, y, d); }, module: [k === 1 ? 0.17 : 0.14, 0.085], seed: 1055 + k * 3,
  });
  const random = seedRandom(1058);
  for (let s = 0.05; s < long - 0.1;) {
    const wide = Math.min(mix(0.34, 0.72, random()), long - s), [x, , z] = e.at(start + s + wide / 2, 0, OUT / 2 + 0.02);
    boulder(x, crown(s + wide / 2) + 0.02, z, wide / 2, 0.05, OUT / 2 + 0.05, e.yaw + (random() - 0.5) * 0.06, [0xc9c2b1, 0xb7b0a1, 0xd2c8b4][Math.floor(random() * 3)]);
    s += wide + 0.01;
  }
  // Letter box on its post, beside the drive.
  const [x, z] = chaletAt(16.2, 4.05), y = ground(x, z);
  box("timber", x, y + 0.46, z, 0.09, 1.16, 0.09, -0.83, 0x8f8778);
  letterBox(standing(x, z, -0.83), 0, y + 1.17, -0.18, { wide: 0.3, high: 0.26, deep: 0.36, shade: 0x8e9a8e });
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
  thuja(chaletAt(20.9, 6.2), 3.7, 1.5);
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
