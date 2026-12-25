// East side of the Maison du Villard: the slabs in front of the door, the footbridge of boards to the terrace, the concrete wall of the parking
// and its fence (photos of the owner, 2026; places in world/villardYard.js).
import { color, noise } from "../../core/utils.js";
import { homeAt, PARKING, PARKING_WALL, PATIO, TERRACE } from "../../world/villardYard.js";
import { getBuildingContext } from "../context.js";
import { flowerBed } from "../flowerBeds.js";
import { facing } from "../paving.js";
import { plantFlower } from "../planting.js";
import { facadePanel, fixtureBox, polygonSurface, profile } from "../primitives.js";
import { board, EAST, edge, FRESH, GREY, guard, level, p3, part, rod } from "./villardFrame.js";

/** Slabs of washed gravel, 40 cm square, the first row half a slab out of line. */
function slabs() {
  const { batches } = getBuildingContext(), { level: h, west, east, south, north } = PATIO, S = 0.4, G = 0.003;
  polygonSurface([[west, south], [east, south], [east, north], [west, north]].map((p) => homeAt(...p)), batches.aged, color(0x8a8172), () => h - 0.012);
  for (let j = 0; south + j * S < north - 0.05; j++) for (let i = -1; i < 13; i++) {
    const u0 = Math.max(west, west + 0.02 + (i + (j === 0 ? 0.5 : 0)) * S), u1 = Math.min(east, west + 0.02 + (i + 1 + (j === 0 ? 0.5 : 0)) * S), v0 = south + j * S, v1 = Math.min(north, v0 + S), n = i * 5.3 + j * 12.9;
    if (u1 - u0 < 0.06) continue;
    const y = h + 0.003 * (noise(n) - 0.5), ring = [[u0 + G, v0 + G], [u1 - G, v0 + G], [u1 - G, v1 - G], [u0 + G, v1 - G]].map((p) => homeAt(...p));
    polygonSurface(ring, batches.washedGravel, color(0xffe3c2).multiplyScalar(1.18 + 0.2 * noise(n + 2.7)), () => y);
  }
  const front = edge([west, south], [east, south], 0, -1);
  facadePanel(front, "aged", 0, front.len, h - 0.3, h - 0.3, h - 0.012, h - 0.012, color(0xb7b3a9));
  // Grass that creeps over the edge.
  const tufts = Array.from({ length: 46 }, (_, k) => [...homeAt(7.7 + 3.7 * ((k + noise(k * 3.1)) / 46), south - 0.05 + 0.1 * noise(k * 5.7)), 0.1 + 0.12 * noise(k * 2.3)]);
  flowerBed("blades", tufts, [0x9db35c, 0xb7bf74], { seed: 21 });
  // Round drain.
  const [x, z] = homeAt(9.98, 3.78);
  profile(x, h + 0.001, z, [[0.078, 0], [0.074, 0.005], [0, 0.005]], 0, "paint", 0xb3ac9c, 20);
  for (let k = 0; k < 14; k++) { const a = (k * Math.PI) / 7, c = Math.cos(a), s = Math.sin(a); board("paint", [9.98 + c * 0.028, 3.78 + s * 0.028, h + 0.0065], [9.98 + c * 0.062, 3.78 + s * 0.062, h + 0.0065], 0.007, 0.002, 0x2f2c28); }
}

/** Folding table of lacquered steel, turquoise: its top with a turned-down rim, two pairs of crossed legs. */
function table(u, v, long, deep, h) {
  const { batches } = getBuildingContext(), TURQUOISE = 0x93d6d8, top = h + 0.71, r = 0.05, ring = [];
  for (const [i, [a, b]] of [[1, 1], [-1, 1], [-1, -1], [1, -1]].entries()) for (let k = 0; k <= 4; k++) { const t = ((i + k / 4) * Math.PI) / 2; ring.push([u + a * (long / 2 - r) + r * Math.cos(t), v + b * (deep / 2 - r) + r * Math.sin(t)]); }
  const world = ring.map((p) => homeAt(...p)), [cx, cz] = homeAt(u, v);
  polygonSurface(world, batches.paint, color(TURQUOISE), () => top);
  polygonSurface(world, batches.paint, color(0x4f9aa4), () => top - 0.022, true);
  world.forEach((p, i) => { const q = world[(i + 1) % world.length]; facing(batches.paint, [[p[0], top - 0.022, p[1]], [q[0], top - 0.022, q[1]], [q[0], top, q[1]], [p[0], top, p[1]]], [p[0] + q[0] - 2 * cx, 0, p[1] + q[1] - 2 * cz], color(TURQUOISE)); });
  profile(cx, top + 0.0005, cz, [[0.026, 0], [0.024, 0.004], [0.018, 0.004], [0.017, 0.001], [0, 0.001]], 0, "paint", 0x3b6d75, 14);
  // The legs cross at both ends, two long bars on the ground.
  const a = long * 0.4, b = deep * 0.42;
  for (const s of [-1, 1]) {
    for (const [d, q] of [[0.012, 1], [-0.012, -1]]) rod("paint", [u + s * a + d, v - q * b, h + 0.012], [u + s * a + d, v + q * b * 0.9, top - 0.03], 0.011, TURQUOISE, true);
    rod("paint", [u - a - 0.02, v + s * b, h + 0.012], [u + a + 0.02, v + s * b, h + 0.012], 0.011, TURQUOISE, true);
    rod("paint", [u - a, v + s * b * 0.45, h + 0.19], [u + a, v + s * b * 0.45, h + 0.19], 0.009, TURQUOISE, true);
    rod("paint", [u - a, v + s * b * 0.9, top - 0.032], [u + a, v + s * b * 0.9, top - 0.032], 0.01, TURQUOISE, true);
  }
}

/** Two oleanders in pots at the corners of the slabs: pink on terracotta, white on ivory (summer photos of the owner). */
function oleanders() {
  for (const [k, [u, v, pot, tints]] of [[10.92, 5.58, 0xb56a55, [0xe8688a, 0xf4a3b4]], [10.98, 2.22, 0xd6cfc0, [0xf3e6e6, 0xfaf4f0]]].entries()) {
    const [x, z] = homeAt(u, v), h = PATIO.level;
    profile(x, h, z, [[0, 0], [0.2, 0], [0.21, 0.03], [0.18, 0.035], [0.235, 0.31], [0.275, 0.32], [0.28, 0.39], [0.25, 0.4], [0.24, 0.33]], 0, "paint", pot, 20);
    profile(x, h + 0.34, z, [[0.245, 0], [0.15, 0.02], [0, 0.025]], 0, "dirt", 0x4a3b2c, 20);
    plantFlower("oleander", x, h + 0.34, z, { size: 0.74 + 0.06 * k, yaw: 1.1 + k * 2.2, tints, seed: k, high: 0.9 });
  }
}

/** Footbridge of boards between the slabs and the concrete terrace: its boards across, its guard, the big post with two struts under it. */
function footbridge() {
  const E = 7.5, NORTH = PATIO.south, S = -1.85, T = TERRACE + 0.02, n = 26, w = (NORTH - S) / n, weathered = (k, base = 0xd0c8ba) => color(base).multiplyScalar(0.8 + 0.34 * noise(k * 3.9));
  for (let k = 0; k < n; k++) board("timber", [EAST + 0.01, S + (k + 0.5) * w, T - 0.014], [E + 0.02, S + (k + 0.5) * w, T - 0.014], w - 0.008, 0.028, weathered(k));
  for (const u of [EAST + 0.06, 6.9, E - 0.03]) board("timber", [u, S + 0.02, T - 0.105], [u, NORTH - 0.02, T - 0.105], 0.05, 0.15, weathered(u * 9, 0x8b8276));
  const PV = -0.42, foot = level(E - 0.1, PV);
  part("timber", E - 0.12, PV, (foot - 0.2 + T - 0.18) / 2, 0.16, 0.16, T - 0.18 - foot + 0.2, 0x6e4a33);
  for (const s of [-1, 1]) rod("timber", [E - 0.12, PV + s * 0.05, T - 0.78], [E - 0.12, PV + s * 0.62, T - 0.2], 0.05, 0x6e4a33, false, 0.05);
  guard([E - 0.02, S + 0.1], [E - 0.02, NORTH - 0.05], T, 1, { posts: 3, fresh: [3], shade: 0x7a5238, planks: color(0xc9c4ba).multiplyScalar(1.25), heights: [0.2, 0.47, 0.75], post: 0.84 });
  // Watertight socket low on the wall.
  const wall = edge([EAST, 0], [EAST, 5.9], 1, 0);
  fixtureBox(wall, "paint", 1.6, 8.09, 0.03, 0.075, 0.08, 0.05, 0x4c5458);
}

/** Steps of logs half sunk in the grass, down along the footbridge: whole ones, a few split, grey with age, their screws still in. */
function logSteps() {
  for (let k = 0; k < 11; k++) {
    const v = 1.5 - k * 0.415 + 0.07 * (noise(k * 3.1) - 0.5), u0 = 7.66 + 0.1 * noise(k * 5.3), u1 = u0 + 1.02 + 0.16 * noise(k * 7.1), skew = 0.1 * (noise(k * 2.7) - 0.5), r = 0.05 + 0.016 * noise(k * 9.1), h = level((u0 + u1) / 2, v) + r * 0.35;
    const shade = color(0xc9c0ac).multiplyScalar(0.95 + 0.3 * noise(k * 4.3));
    rod("timber", [u0, v - skew, h], [u1, v + skew, h + 0.02 * (noise(k) - 0.5)], r, shade, true);
    if (k % 3 !== 1) for (const u of [u0 + 0.09, u1 - 0.09]) { const [x, z] = homeAt(u, v + skew * ((2 * (u - u0)) / (u1 - u0) - 1)); profile(x, h + r - 0.003, z, [[0.012, 0], [0.011, 0.004], [0, 0.005]], 0, "paint", 0x6b6257, 8); }
  }
}

/** Bare concrete wall that holds the parking, as it left its boards; the fence on it, the bird house. */
function parking() {
  const { batches } = getBuildingContext(), { from, to, face, thick } = PARKING_WALL, top = PARKING + 0.03, SEAM = 10.33, e = edge([from, face], [to, face], 0, -1), cut = [0, 1.32, to - from];
  for (let k = 1; k < cut.length; k++) for (const [low, high, tone] of [[7.6, SEAM, 0xf4f3ec], [SEAM, top - 0.02, 0xe8e8e1]]) facadePanel(e, "aged", cut[k - 1], cut[k], low, low, high, high, color(tone).multiplyScalar(k === 1 ? 0.97 : 1.02));
  // Fins of cement where the boards met, holes of the ties.
  fixtureBox(e, "aged", e.len / 2, SEAM, 0.002, e.len, 0.012, 0.008, 0xc2c2bb);
  fixtureBox(e, "aged", cut[1], (7.9 + top) / 2, 0.002, 0.01, top - 7.9, 0.006, 0xc6c6bf);
  for (const [u, y] of [[0.85, 10.27], [1.36, 10.6], [0.4, 9.05], [1.75, 9.0], [2.45, 10.25], [2.5, 9.02]]) fixtureBox(e, "paint", u, y, 0.001, 0.024, 0.024, 0.004, 0x55534e);
  const end = edge([to, face], [to, face + thick], 1, 0);
  facadePanel(end, "aged", 0, end.len, 7.6, 7.6, top - 0.02, top - 0.02, color(0xc6c6bf));
  const rim = [[from, face], [to, face], [to, face + thick], [from, face + thick]], inner = [[from, face + 0.02], [to - 0.02, face + 0.02], [to - 0.02, face + thick], [from, face + thick]];
  polygonSurface(inner.map((p) => homeAt(...p)), batches.aged, color(0xc9c9c2), () => top);
  for (const [i, j, out] of [[0, 1, [0, -1]], [1, 2, [1, 0]]]) facing(batches.aged, [p3(...rim[i], top - 0.02), p3(...rim[j], top - 0.02), p3(...inner[j], top), p3(...inner[i], top)], [0, 1, 0].map((y, k) => (k === 1 ? y : (p3(...out, 0)[k] - p3(0, 0, 0)[k]))), color(0xcfcfc8));
  guard([from + 0.1, face + 0.13], [to - 0.08, face + 0.13], top, 1, { shade: color(0xe2dccb).multiplyScalar(1.5), round: true, heights: [0.2, 0.5, 0.82], post: 0.92, posts: 3 });
  guard([12.35, 6.5], [15.0, 10.0], level(12.4, 6.9), 1, { shade: GREY, round: true, heights: [0.22, 0.5], post: 0.62, posts: 3, shoe: false, toFloor: level(14.9, 10.1) });
  // Bird house of orange boards under a little slate roof.
  const nest = edge([9.7, face], [10.3, face], 0, -1), mid = nest.len / 2;
  fixtureBox(nest, "timber", mid, 9.58, 0.1, 0.2, 0.17, 0.18, 0xcf8a4a);
  fixtureBox(nest, "timber", mid, 9.485, 0.12, 0.3, 0.02, 0.25, FRESH);
  for (const s of [-1, 1]) facing(batches.slate, [nest.at(mid, 9.76, 0.005), nest.at(mid + s * 0.18, 9.655, 0.005), nest.at(mid + s * 0.18, 9.655, 0.27), nest.at(mid, 9.76, 0.27)], [0, 1, 0], color(0x6c6a68));
  for (const d of [0.19, 0.01]) batches.timber.tri(nest.at(mid - 0.1, 9.665, d), nest.at(mid + 0.1, 9.665, d), nest.at(mid, 9.745, d), color(0xc07f43), [[0, 0], [0.08, 0], [0.04, 0.03]]);
  fixtureBox(nest, "paint", mid, 9.6, 0.191, 0.045, 0.06, 0.004, 0x1f1712);
}

export function addVillardPatio() {
  slabs();
  table(9.24, 4.12, 1.18, 0.78, PATIO.level);
  oleanders();
  footbridge();
  logSteps();
  parking();
}
