// Lane front of house 41 at Le Villard: four fronts in a row under stepped roofs, from the panoramas LQu1-I, 7H6943 and
// X1r5UQ (October 2024) matched together to about 0.5 degrees. Positions along the lane are z coordinates of the scene.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, sheet } from "../facades/helpers.js";
import { facadePanel, openGlazing, segment, setDoor } from "../primitives.js";
import { facing, laneFront } from "./laneFront.js";
import { GARDEN_CORNERS } from "../../world/rowTerrace.js";
import { CHALET_CORNERS } from "./villardChalet.js";

/** Corners of the wall along the lane, from north to south: 0.55 m behind the outline of the roofs. */
const CORNERS = [[1, [-96.8, 285.76]], [0, [-96.05, 291.8]], [33, [-96.05, 296.34]], [32, [-96.05, 298.3]], [31, [-95.05, 302.5]], [30, [-95.03, 304.41]], [29, [-94.95, 310.4]], [28, [-95, 310.82]], [27, [-95.85, 317.9]]];
/** Moves of the footprint (see wallInsets.js). */
export const VILLARD_ROW = { origin: [0, 0], along: [1, 0], inward: [0, 1], corners: Object.fromEntries([[2, [-96.9, 284.4]], ...CORNERS, ...GARDEN_CORNERS, ...CHALET_CORNERS]), low: { edges: [8, 9, 15, 16], size: 0 } };
const LINE = [[-96.9, 284.4], ...CORNERS.map(([, p]) => p)];
const wood = (hex, k) => color(hex).multiplyScalar(k);
const RENDER = 0xdccbb6, STONE = 0xa9a294, DARK = wood(0x6c4636, 1.35), RED = wood(0x8c5434, 1.35), BARN = wood(0x7a5642, 1.35), JOINERY = wood(0xb8662c, 1.45), SHUTTER = wood(0xac602c, 1.5), CEMENT = 0xb2ac9e;
const render = (level = 99) => [level, "plaster", RENDER], stone = (level = 99) => [level, "stone", STONE], boards = (shade) => [99, "timber", shade];

const { on, at, level, fix, bar, pipe, planks, cellarDoor, openShutter, guard } = laneFront(LINE, -1);

/** Arches of the barns: middle, half width, spring, rise, threshold. */
const ARCHES = [
  { z: 308.15, r: 1.05, spring: -20.95, rise: 1.05, foot: -22.75 },
  { z: 311.75, r: 1.2, spring: -20.4, rise: 1.15, foot: -23.2 },
  { z: 315.95, r: 0.86, spring: -21.4, rise: 0.9, foot: -23.95 },
];
const LOFT = { from: 304.4, to: 306.3, low: -18.05, high: -16.55 };
/** Bays: [southern end, bands from the ground up]. */
const BAYS = [
  [291.8, [render(-13.6), boards(DARK)]],
  [298.35, [render(-15.35), boards(RED)]],
  [303.5, [render(-15.65), boards(RED)]],
  [LOFT.from, [stone(-18.4), [LOFT.high, "block", 0x9d9b95], boards(BARN)]],
  [LOFT.to, [stone(-18.45), [LOFT.low, "aged", 0x9c978c], [LOFT.high, null], boards(BARN)]],
  [309, [stone(-18.1), boards(BARN)]],
  [310.7, [stone()]],
  [313.3, [stone(-17.75), boards(BARN)]],
  [315.4, [stone(-19.5), boards(BARN)]],
  [330, [stone()]],
];

/** Walls drawn by builder.js, edge by edge (see wallRenders.js). */
export function villardRowWalls(e) {
  if (e.normal[0] > -0.8 || e.a[0] > -94.5) return null;
  const [za, zb] = [e.a[1], e.b[1]], ends = [...BAYS.map(([end]) => end), ...ARCHES.flatMap(({ z, r }) => [z - r, z + r])].filter((z) => z < Math.max(za, zb) - 0.01 && z > Math.min(za, zb) + 0.01);
  const cuts = [...ends, zb].sort((p, q) => (za < zb ? p - q : q - p));
  let from = za;
  return cuts.map((z) => {
    const middle = (from + z) / 2, bands = BAYS.find(([end]) => middle < end)[1], arch = ARCHES.find((a) => Math.abs(middle - a.z) < a.r);
    from = z;
    return { to: (e.len * (z - za)) / (zb - za), bands: arch ? [stone(arch.foot), [arch.spring + arch.rise, null], ...bands.filter(([level]) => level > arch.spring + arch.rise)] : bands };
  });
}

/** Opening of an arch in the masonry: spandrels, voussoirs, reveal, back wall and floor. */
function archway({ z, r, spring, rise, foot }, depth, back, seed) {
  const { batches } = getBuildingContext(), [e, u] = on(z), top = spring + rise, n = 22, tone = color(STONE);
  const curve = (t, more = 0) => [u - (r + more) * Math.cos(t), spring + (rise + more) * Math.sin(t)];
  for (let j = 0; j < n; j++) {
    const [s, t] = [(j * Math.PI) / n, ((j + 1) * Math.PI) / n], [a, ya] = curve(s), [b, yb] = curve(t);
    facadePanel(e, batches.masonry ? "masonry" : "stone", a, b, ya, yb, top, top, tone);
    const [p, yp] = curve(s, 0.24 + 0.07 * noise(j * 3.1 + seed)), [q, yq] = curve(t, 0.24 + 0.07 * noise(j * 3.1 + seed));
    const slab = color([0xa0988a, 0x827b70, 0xaaa090, 0x918879][(j * 5 + seed) % 4]), middle = (s + t) / 2, inward = [Math.cos(middle), -Math.sin(middle)];
    const dir = [e.along[0] * inward[0], inward[1], e.along[1] * inward[0]], out = [e.normal[0], 0, e.normal[1]];
    facing(batches.rock, [e.at(a, ya, 0.03), e.at(b, yb, 0.03), e.at(q, yq, 0.03), e.at(p, yp, 0.03)], out, slab);
    facing(batches.rock, [e.at(a, ya, 0.03), e.at(b, yb, 0.03), e.at(b, yb, -depth), e.at(a, ya, -depth)], dir, slab);
    facing(batches.rock, [e.at(p, yp, 0.03), e.at(q, yq, 0.03), e.at(q, yq, -0.02), e.at(p, yp, -0.02)], dir.map((v) => -v), slab);
  }
  for (const s of [-1, 1]) facing(batches.stone, [e.at(u + s * r, foot, 0), e.at(u + s * r, spring, 0), e.at(u + s * r, spring, -depth), e.at(u + s * r, foot, -depth)], [-s * e.along[0], 0, -s * e.along[1]], tone);
  facing(batches.plaster, [e.at(u - r, foot, 0.02), e.at(u + r, foot, 0.02), e.at(u + r, foot, -depth), e.at(u - r, foot, -depth)], [0, 1, 0], color(0x7d776c));
  if (back) facadePanel(e, back[0], u - r, u + r, foot, foot, top, top, color(back[1]), -depth);
  return { e, u, top, curve: (v) => spring + rise * Math.sqrt(Math.max(0, 1 - (v / r) ** 2)) };
}

function northFront() {
  for (const [z, w] of [[286.15, 1.4], [289.35, 1.35]]) {
    const [e, u] = on(z);
    closedShutters(e, u, -14.95, w, 1.4, wood(0x7e4a30, 1.55));
    fix("plaster", z, -15.71, 0.07, w + 0.2, 0.08, 0.18, 0xd8d4ca);
    for (const s of [-1, 1]) for (const h of [-0.45, 0.45]) fix("paint", z + s * w * 0.27, -14.95 + h, 0.11, w * 0.42, 0.045, 0.012, 0x2e2a27);
  }
  openGlazing(on(287.1)[0], on(287.1)[1], -18.05, 0.42, 0.55, JOINERY);
  cellarDoor(288.55, 1.42, -17.55, 0.32, 0x8a5c43, 0.3);
  pipe(284.55, -11.6, 0x8f9596, [0.83, -11.24]);
}

function middleFront() {
  const DECK = -18.4, OUT = 0.95, N = 291.75, S = 297.1, WOOD = wood(0x5e4434, 1.45);
  const glazed = (z, y, w, h, door = false) => { const [e, u] = on(z); openGlazing(e, u, y, w, h, JOINERY, door); };
  glazed(292.4, -16.3, 0.55, 0.8);
  glazed(293.85, DECK + 1.03, 0.85, 2.05, true);
  glazed(296.48, -16.35, 1.25, 1.05);
  openShutter(295.45, -16.35, 0.62, 1.2, SHUTTER);
  openShutter(297.5, -16.35, 0.62, 1.2, SHUTTER);
  glazed(293.25, -14.45, 0.6, 0.6);
  glazed(297, -14.45, 0.6, 0.85);
  for (const z of [296.45, 297.55]) openShutter(z, -14.45, 0.36, 0.95, wood(0xa06a58, 1.5));
  // Landing on its column, with sawn balusters.
  fix("plaster", (N + S) / 2, DECK - 0.09, OUT / 2, S - N, 0.18, OUT, CEMENT);
  fix("plaster", N + 0.55, (level(N + 0.5) + DECK) / 2 - 0.2, OUT / 2, 1.1, DECK - level(N + 0.5) + 0.1, OUT - 0.06, RENDER);
  bar("plaster", [S - 0.4, level(S - 0.4, OUT - 0.15) - 0.1, OUT - 0.15], [S - 0.4, DECK - 0.15, OUT - 0.15], 0.115, 0xc4c0b6, true);
  guard([[N + 0.05, OUT - 0.05], [S - 0.05, OUT - 0.05], [S - 0.05, 0.05]], DECK, WOOD);
  // Steps from the lane at the northern end.
  const foot = level(290.6, 0.5), count = Math.max(2, Math.round((DECK - foot) / 0.17));
  for (let k = 1; k < count; k++) {
    const rise = (DECK - foot) / count, y = DECK - rise * k, more = k === count - 1 ? 0.35 : 0;
    fix("plaster", N - 0.15 * k, y - (rise + more) / 2, OUT / 2, 0.3 * k, rise + more, OUT, 0x9f998d);
  }
  // Hood on two brackets.
  const { batches } = getBuildingContext(), [h0, h1] = [292.05, 295.05];
  sheet(batches, "zinc", at(h1, -15.42, 0.03), at(h0, -15.42, 0.03), at(h0, -15.84, 1.05), at(h1, -15.84, 1.05), 0x4d5356, "double");
  bar("timber", [h0 + 0.05, -15.95, 0.95], [h1 - 0.05, -15.95, 0.95], 0.11, WOOD);
  for (const z of [h0 + 0.3, h1 - 0.45]) {
    bar("timber", [z, -17.0, 0.06], [z, -15.5, 0.06], 0.11, WOOD);
    bar("timber", [z, -15.95, 0.06], [z, -15.98, 1.02], 0.1, WOOD);
    bar("timber", [z, -16.85, 0.08], [z, -16.02, 0.8], 0.1, WOOD);
  }
  // Under the landing: vent, cellar door in its stone arch, meter box, pipes.
  fix("paint", 296.15, -19.05, 0.012, 0.18, 0.3, 0.02, 0x221f1c);
  cellarDoor(297.68, 0.98, -19.5, 0.22, 0x9a5c40, 0.26);
  fix("paint", 297.75, -18.35, 0.06, 0.5, 0.58, 0.12, 0xb7b2a4);
  pipe(298.35, -13.45, 0xc9c6bc, [0.88, -13.1]);
}

function workshopFront() {
  const [e, u] = on(301.38);
  openGlazing(e, u, -16.35, 1.9, 1.08, JOINERY);
  for (const s of [-0.32, 0.32]) fix("timber", 301.38 + s, -16.35, 0.1, 0.06, 1.05, 0.05, JOINERY);
  const [w, v] = on(302.9);
  openGlazing(w, v, -18.75, 0.95, 0.95, JOINERY);
  // Wide plank door, its upper corner sawn off on the uphill side.
  const [a, b] = [299.15, 302.1], low = Math.max(level(a, 0.2), level(b, 0.2)) + 0.3;
  planks(a, b, () => low, (z) => -18.25 - Math.max(0, 0.75 - (z - a) * 1.15), 0.045, wood(0xa07a5c, 1.5), { width: 0.19, seed: 3, thick: 0.045, slanted: true });
  for (const y of [low + 0.28, -19.35, -18.75]) for (const [p, q] of [[a + 0.05, a + 1.2], [b - 1.2, b - 0.05]]) fix("timber", (p + q) / 2, y, 0.085, q - p, 0.09, 0.03, 0x8c6853);
  // Concrete ramp from the lane up to its foot.
  const { batches } = getBuildingContext(), n = 6;
  for (let k = 0; k < n; k++) {
    const [p, q] = [mix(a - 0.1, b + 0.1, k / n), mix(a - 0.1, b + 0.1, (k + 1) / n)], lip = (z) => { const [x, , w2] = at(z, 0, 1.0); return [x, ground(x, w2) - 0.02, w2]; };
    facing(batches.plaster, [lip(p), lip(q), at(q, low, 0.02), at(p, low, 0.02)], [0, 1, 0], color(CEMENT));
  }
  for (const z of [a - 0.1, b + 0.1]) {
    const [x, , w2] = at(z, 0, 1.0), base = ground(x, w2) - 0.02;
    facing(batches.plaster, [[x, base, w2], at(z, low, 0.02), at(z, level(z, 0.1) - 0.2, 0.02), [x, base - 0.2, w2]], [0, 0, z < 300 ? -1 : 1], color(CEMENT));
  }
  pipe(303.45, -15.0, 0x9ba09f, [0.76, -14.62]);
}

function barnFront() {
  // Stable door on its stoop, under a concrete lintel and the slatted opening of the loft.
  const [e, u] = on(304.95), sill = -21.1;
  setDoor(e, u, sill, 2.1, 2.42, wood(0x7a5540, 1.5));
  fix("timber", 304.95, -18.56, 0.05, 2.35, 0.2, 0.16, 0x6b4a38);
  const steps = 3, base = level(305, 0.9) - 0.15;
  for (let k = 0; k < steps; k++) {
    const rise = (sill - 0.02 - base) / steps, d = 0.35 + k * 0.3;
    fix(k ? "stone" : "plaster", 304.95, sill - 0.02 - rise * (k + 0.5), d / 2, 2.4, rise, d, k ? STONE : CEMENT);
  }
  const middle = (LOFT.from + LOFT.to) / 2, [f, v] = on(middle), w = LOFT.to - LOFT.from;
  facadePanel(f, "paint", v - w / 2, v + w / 2, LOFT.low, LOFT.low, LOFT.high, LOFT.high, color(0x1f1b18), -0.7);
  const { batches } = getBuildingContext();
  for (const s of [-1, 1]) facing(batches.plaster, [f.at(v + (s * w) / 2, LOFT.low, 0), f.at(v + (s * w) / 2, LOFT.high, 0), f.at(v + (s * w) / 2, LOFT.high, -0.7), f.at(v + (s * w) / 2, LOFT.low, -0.7)], [-s * f.along[0], 0, -s * f.along[1]], color(0x6f6a62));
  facing(batches.plaster, [f.at(v - w / 2, LOFT.low, 0), f.at(v + w / 2, LOFT.low, 0), f.at(v + w / 2, LOFT.low, -0.7), f.at(v - w / 2, LOFT.low, -0.7)], [0, 1, 0], color(CEMENT));
  for (let k = 0; k < 15; k++) fix("timber", LOFT.from + 0.07 + ((w - 0.14) * k) / 14, -17.4, -0.04, 0.055, 1.25, 0.04, color(0x6e4d3b).multiplyScalar(0.85 + 0.3 * noise(k * 2.7)));
  for (const y of [-18, -16.78]) fix("timber", middle, y, 0, w, 0.1, 0.1, 0x7d5a44);
  for (const [z, y] of [[306.65, -20.95], [308.35, -18.95], [309.75, -19.05]]) fix("paint", z, y, 0.012, 0.24, 0.22, 0.02, 0x1d1a17);

  // Vaulted passage: planks across the head of the arch, whitewashed back wall and its door.
  const deep = archway(ARCHES[0], 1.5, ["plaster", 0x8a8172], 1), first = ARCHES[0];
  const n = 12;
  for (let k = 0; k < n; k++) {
    const [p, q] = [-first.r + (2 * first.r * k) / n, -first.r + (2 * first.r * (k + 1)) / n];
    facadePanel(deep.e, "timber", deep.u + p, deep.u + q, -20.75, -20.75, Math.max(-20.75, deep.curve(p)), Math.max(-20.75, deep.curve(q)), color(0x80593f), -0.3, true);
  }
  fix("timber", first.z, -20.79, -0.26, first.r * 2, 0.12, 0.12, 0x8a6347);
  const inside = segment([deep.e.at(deep.u - first.r, 0, -1.5)[0], deep.e.at(deep.u - first.r, 0, -1.5)[2]], [deep.e.at(deep.u + first.r, 0, -1.5)[0], deep.e.at(deep.u + first.r, 0, -1.5)[2]], -1);
  setDoor(inside, inside.len * 0.42, first.foot, 0.9, 1.75, 0x5a3b2c);

  // Barn door of old planks under the second arch, with its unglazed hatch.
  const second = ARCHES[1], hall = archway(second, 0.6, ["paint", 0x1f1b18], 2), hatch = [311.85, 312.4, -21.45, -20.65];
  const shape = (z) => Math.min(-19.75, hall.curve(z - second.z) - 0.06);
  for (const [from, to, low, top] of [[second.z - second.r + 0.02, hatch[0], () => second.foot, shape], [hatch[0], hatch[1], () => second.foot, () => hatch[2]], [hatch[0], hatch[1], () => hatch[3], shape], [hatch[1], second.z + second.r - 0.02, () => second.foot, shape]]) {
    planks(from, to, low, top, -0.14, wood(0x735443, 1.6), { width: 0.16, seed: from, ragged: low() === hatch[3] || top === shape ? 0.22 : 0 });
  }
  for (const y of [hatch[2], hatch[3]]) fix("timber", (hatch[0] + hatch[1]) / 2, y, -0.1, 0.72, 0.08, 0.08, 0x8b6b54);
  for (const z of [hatch[0], hatch[1]]) fix("timber", z, (hatch[2] + hatch[3]) / 2, -0.1, 0.08, 0.86, 0.08, 0x8b6b54);
  fix("plaster", second.z, second.foot - 0.12, 0.14, second.r * 2 + 0.2, 0.26, 0.34, CEMENT);

  // Open shelter under the third one: tie across the spring, low boards in front.
  const third = ARCHES[2];
  archway(third, 1.3, ["plaster", 0x6f675b], 3);
  bar("timber", [third.z - third.r, third.spring - 0.05, -0.12], [third.z + third.r, third.spring - 0.05, -0.12], 0.11, 0x8d7a66);
  const ground3 = level(third.z, 0.2) - 0.05;
  for (let k = 0; k < 5; k++) fix("timber", third.z, ground3 + 0.12 + k * 0.23, 0.06, third.r * 2 + 0.5, 0.21, 0.04, color(0x93877a).multiplyScalar(0.85 + 0.25 * noise(k * 6.1)));
  pipe(309.6, -16.0, 0x8f9596, [0.8, -15.6]);
}

export function addVillardRow() {
  northFront();
  middleFront();
  workshopFront();
  barnFront();
}
