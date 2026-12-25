// Garden fronts of the two middle houses of the row « Montée de la Salette » (plan and sources in world/saletteRow.js), measured on the photographs of December
// 2026: grey house with its small balcony of bent balusters, quoin of big stones, white house with its long balcony, its red shutters and its stone doorway.
import { mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { sawnShape } from "../chaletJoinery.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { wallQuad } from "../openings.js";
import { beam, object, plank, sawnBoard } from "../primitives.js";
import { castSlab } from "../trough.js";
import { glazing } from "./rowHouse.js";
import { framed, planks } from "./saletteLane.js";
import { OUTER, WALK } from "./saletteRoad.js";
import { GARDEN, greenRoof, lowRust, map, OLD_EAST, rustRoof, SOUTH_WALL, tones } from "./saletteRoofs.js";

const GREY = 0xcfd0ce, WHITE = 0xe8e6df, CELLAR = 0xa09684, BLUE = 0xa9c6cc, MINT = 0xa6c9b6, RED = 0x7e3c2e, HONEY = 0x9a5f34, BROWN = 0x5a3a28, RAIL = 0x7a4a36, OLD = 0x54402f;
/** Limit of the two houses, quoin of the white one, its boards, its north end; the roofs step up a little before it. */
const SPLIT = -62.25, QUOIN = -62.62, BOARDS = 78.6, NORTH = -71.95, STEP = -61.6, RUSTED = -67.98;
const place = (x, z, y) => [x, y, z];

/** Panes behind lace: two leaves of three. */
function lace(f, h, wood) {
  const m = (h.a + h.b) / 2;
  glazing(f, h.a, h.b, h.y0, h.y1, { wood, bars: [m], depth: h.depth - 0.03, bar: 0.05, pane: 0xb9bdba });
  for (const t of [1 / 3, 2 / 3]) f.put("timber", m, mix(h.y0, h.y1, t), 0.055 - h.depth, h.b - h.a - 0.06, 0.028, 0.03, wood);
}

/** Glazed door over a panel, under a transom. */
function door(f, h, wood) {
  const m = (h.a + h.b) / 2, w = h.b - h.a, d = -h.depth + 0.03, bar = (t, y, sx, sy) => f.put("timber", t, y, d + 0.02, sx, sy, 0.06, wood);
  f.put("glass", m, (h.y0 + h.y1) / 2 + 0.4, d, w, h.y1 - h.y0 - 0.8, 0.012, 0x59615f);
  f.put("timber", m, h.y0 + 0.4, d, w, 0.8, 0.045, tones(wood, 1));
  for (const t of [h.a + 0.045, m, h.b - 0.045]) bar(t, (h.y0 + h.y1) / 2, 0.09, h.y1 - h.y0);
  for (const y of [h.y0 + 0.05, h.y0 + 0.85, h.y1 - 0.32, h.y1 - 0.04]) bar(m, y, w, 0.08);
}

function southWall() {
  const f = map.south(SOUTH_WALL), roof = (x) => lowRust(x, SOUTH_WALL) - 0.06;
  const window = { a: -94.33, b: -93.3, y0: 76.88, y1: 78.24, depth: 0.26 }, small = { a: -94.22, b: -93.34, y0: 74.38, y1: 75.68, depth: 0.2 };
  f.panel("roughcast", OLD_EAST - 0.4, GARDEN, 70.6, roof, GREY, [window, small]);
  lace(f, window, 0xa8662c);
  lace(f, small, 0xa8662c);
  openShutters(f.e, f.map(window.a), f.map(window.b), window.y0, window.y1 + 0.03, BLUE, { louvres: "upper" });
  closedShutters(f.e, f.map((small.a + small.b) / 2), (small.y0 + small.y1) / 2, small.b - small.a, small.y1 - small.y0, BLUE, { louvres: "upper" });
  // Three slots in the lower panel of each leaf.
  const leaf = (window.b - window.a) / 2;
  for (const [t, y0, d] of [[window.a - 0.02 - leaf / 2, window.y0, 0.066], [window.b + 0.02 + leaf / 2, window.y0, 0.066], [small.a + 0.22, small.y0, 0.066], [small.b - 0.22, small.y0, 0.066]]) for (const k of [-1, 0, 1]) f.put("paint", t + k * 0.085, y0 + 0.33 + (k ? 0 : 0.03), d - 0.013, 0.011, 0.3, 0.01, 0x2a3236);
  for (const h of [window, small]) f.put("plaster", (h.a + h.b) / 2, h.y0 - 0.05, 0.04, h.b - h.a + 0.16, 0.09, 0.2, 0xe2e2dc);
  f.put("paint", -95.9, 79.12, 0.004, 0.32, 0.15, 0.012, 0x23211f);
  beam("paint", [-95.28, 76.9, SOUTH_WALL + 0.05], [-95.28, 79.3, SOUTH_WALL + 0.05], 0.022, 0x3a322d, true);
}

/** Slats of a chair back: each baluster swells outwards at its foot. */
function bentRail(p, q, out, shade, { height = 1.0, pitch = 0.2, seed = 0 } = {}) {
  const len = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(2, Math.round(len / pitch)), on = (t, h, d) => [mix(p[0], q[0], t) + out[0] * d, p[1] + h, mix(p[2], q[2], t) + out[1] * d];
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, tone = tones(shade, k + seed), bow = [[0.06, 0.02], [0.24, 0.09], [0.5, 0.055], [height - 0.13, 0]];
    for (let i = 1; i < bow.length; i++) beam("timber", on(t, ...bow[i - 1]), on(t, ...bow[i]), 0.055, tone, false, 0.03);
  }
  for (const [h, w, thick] of [[height - 0.02, 0.1, 0.045], [height - 0.14, 0.05, 0.06], [0.05, 0.06, 0.07]]) plank("timber", on(0, h, 0), on(1, h, 0), w, thick, tones(shade, h));
}

function greyHouse() {
  const e = map.east(GARDEN), foot = (z) => ground(GARDEN + 0.1, z) - 0.3, roof = (z) => (z < STEP ? rustRoof(GARDEN, z) : lowRust(GARDEN, z)) - 0.06, FLOOR = 76.0;
  const upper = { a: -60.0, b: -59.05, y0: FLOOR + 0.03, y1: 78.1, depth: 0.24, solid: true }, lower = { a: -60.0, b: -59.05, y0: WALK + 0.02, y1: 75.6, depth: 0.26, solid: true }, cellar = { a: -58.62, b: -57.6, y0: 70.95, y1: 72.9, depth: 0.7, solid: true, reveal: 0x4b4238 }, hatch = { a: -63.5, b: -62.75, y0: 71.7, y1: 73.0, depth: 0.5, solid: true, reveal: 0x4b4238 };
  e.panel("aged", NORTH, SOUTH_WALL, foot, WALK - 0.1, CELLAR, [cellar, hatch]);
  for (const h of [cellar, hatch]) { e.put("paint", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, -h.depth + 0.02, h.b - h.a, h.y1 - h.y0, 0.02, 0x171411); e.put("timber", (h.a + h.b) / 2, h.y1 + 0.1, 0.01, h.b - h.a + 0.4, 0.2, 0.1, 0x6a5544); }
  e.panel("roughcast", SPLIT, SOUTH_WALL, WALK - 0.1, roof, GREY, [upper, lower], [STEP - 0.01, STEP + 0.01]);
  door(e, upper, HONEY);
  door(e, lower, HONEY);
  // Pale green casing of the lower door, one of its outer leaves folded back.
  const m = (lower.a + lower.b) / 2, high = lower.y1 - lower.y0;
  for (const z of [lower.a - 0.03, lower.b + 0.03]) e.put("paint", z, lower.y0 + high / 2 + 0.02, 0.02, 0.07, high + 0.1, 0.06, MINT);
  e.put("paint", m, lower.y1 + 0.04, 0.02, lower.b - lower.a + 0.12, 0.08, 0.06, MINT);
  const c = lower.b + 0.25, w = 0.38;
  for (const z of [c - w / 2, c + w / 2]) e.put("paint", z, lower.y0 + high / 2, 0.04, 0.055, high, 0.035, MINT);
  for (const y of [0.04, 0.88, high - 0.04]) e.put("paint", c, lower.y0 + y, 0.04, w, 0.07, 0.035, MINT);
  e.put("paint", c, lower.y0 + 0.45, 0.04, w, 0.82, 0.02, tones(MINT, 3));
  e.put("glass", c, lower.y0 + (high + 0.84) / 2, 0.04, w - 0.05, high - 0.94, 0.008, 0x8d9a98);
  beam("paint", [GARDEN - 0.02, 75.5, -61.5], [GARDEN + 0.012, 75.5, -61.5], 0.065, 0x37332f, true);
  // Balcony.
  const [z0, z1, out] = [-61.0, -57.9, GARDEN + 0.86];
  for (let k = 0; k < 5; k++) { const x = mix(GARDEN, out, (k + 0.5) / 5); plank("timber", place(x, z0, FLOOR - 0.022), place(x, z1, FLOOR - 0.022), 0.165, 0.044, tones(OLD, k)); }
  for (const [k, z] of [z0 + 0.12, mix(z0, z1, 0.36), mix(z0, z1, 0.68), z1 - 0.12].entries()) {
    const curve = [[0, -0.42], [0.3, -0.36], [0.62, -0.2], [0.84, -0.08]].map(([d, h]) => place(GARDEN + d, z, FLOOR + h));
    for (let i = 1; i < curve.length; i++) beam("timber", curve[i - 1], curve[i], 0.09, tones(OLD, k), false, 0.1);
    plank("timber", place(GARDEN, z, FLOOR - 0.09), place(out - 0.03, z, FLOOR - 0.09), 0.09, 0.1, tones(OLD, k + 5));
  }
  const line = out - 0.05, corners = [place(GARDEN, z0 + 0.05, FLOOR), place(line, z0 + 0.05, FLOOR), place(line, z1 - 0.05, FLOOR), place(GARDEN, z1 - 0.05, FLOOR)], outward = [[0, -1], [1, 0], [0, 1]];
  for (let k = 0; k < 3; k++) bentRail(corners[k], corners[k + 1], outward[k], RAIL, { seed: k * 5 });
  for (const p of [corners[1], corners[2], place(line, mix(z0, z1, 0.37), FLOOR), place(line, mix(z0, z1, 0.69), FLOOR)]) beam("timber", [p[0], FLOOR - 0.05, p[2]], [p[0], FLOOR + 1.0, p[2]], 0.06, tones(RAIL, p[2]));
}

/** Stone standing `out` before the wall: `points` [place along the wall, level] in order round its face. */
function hewn(e, points, out, shade) {
  const ring = points.map(([z, y]) => [e.map(z), y]), middle = [0, 1].map((i) => ring.reduce((sum, p) => sum + p[i], 0) / ring.length);
  wallQuad(e.e, "rock", ring.map((p) => [...p, out]), [...middle, 1], shade);
  ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length], far = [0, 1].map((i) => (p[i] + q[i]) * 0.5 + ((p[i] + q[i]) * 0.5 - middle[i])); wallQuad(e.e, "rock", [[...p, 0], [...q, 0], [...q, out], [...p, out]], [...far, out / 2], shade); });
}

/** Big dark stones round the low door: three on each side, then a fan over its head. */
function doorway(e, h, foot) {
  const n = 7, m = (h.a + h.b) / 2, r = (h.b - h.a) / 2, spring = h.y1 - h.rise, grown = (k) => 0.24 + 0.09 * noise(k * 3.1), tone = (k) => tones(0x6f7a80, k);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
    const [y0, y1] = [mix(foot, spring, k / 3) + 0.012, mix(foot, spring, (k + 1) / 3) - 0.012], b = r + grown(k + s * 7 + 9);
    hewn(e, [[m + s * r, y0], [m + s * b, y0 + 0.02], [m + s * (b - 0.03), y1], [m + s * r, y1]], 0.03, tone(k + s * 4 + 5));
  }
  const on = (t, w) => [m - (r + w) * Math.cos(Math.PI * t), spring + (h.rise + w) * Math.sin(Math.PI * t)];
  for (let k = 0; k < n; k++) { const [t0, t1] = [(k + 0.04) / n, (k + 0.96) / n], w = grown(k + 0.5); hewn(e, [on(t0, 0), on(t1, 0), on(t1, w), on(t0, w * 0.92)], 0.03, tone(k + 13)); }
}

function whiteHouse() {
  const e = map.east(GARDEN), roof = (z) => (z < RUSTED ? greenRoof(GARDEN, z) : rustRoof(GARDEN, z)) - 0.06, FLOOR = 75.78, cuts = [RUSTED - 0.01, RUSTED + 0.01];
  const shuttered = [{ a: -64.85, b: -63.9, y0: 76.65, y1: 78.1, depth: 0.14 }, { a: -70.1, b: -69.2, y0: 76.65, y1: 78.0, depth: 0.14 }], doors = [{ a: -66.75, b: -66.0, y0: FLOOR + 0.02, y1: 78.02, depth: 0.24, solid: true }, { a: -68.15, b: -67.6, y0: FLOOR + 0.02, y1: 77.66, depth: 0.24, solid: true }];
  const window = { a: -64.7, b: -64.0, y0: 74.2, y1: 75.58, depth: 0.22 }, glazed = { a: -66.75, b: -66.2, y0: WALK + 0.02, y1: 75.45, depth: 0.22, solid: true }, barred = { a: -69.75, b: -69.35, y0: 74.2, y1: 75.2, depth: 0.22 }, low = { a: -68.12, b: -67.52, y0: WALK + 0.02, y1: 74.85, rise: 0.16, arch: "flat", depth: 0.3, solid: true };
  const loading = { a: -69.85, b: -69.35, y0: 78.62, y1: 79.6, depth: 0.2, solid: true }, ring = framed({ ...low, y0: WALK - 0.1 }, [0.34, 0.34, 0, 0.4]);
  e.panel("plaster", NORTH, QUOIN, WALK - 0.1, BOARDS, WHITE, [...shuttered, ...doors, window, glazed, barred, ring]);
  e.panel("timber", NORTH, SPLIT, BOARDS, roof, 0x5f3226, [loading], cuts);
  for (let k = 0, n = 48; k < n; k++) { const z = mix(NORTH + 0.1, SPLIT - 0.1, k / (n - 1)); if (z < loading.a - 0.05 || z > loading.b + 0.05) e.put("timber", z, (BOARDS + roof(z)) / 2, 0.012, 0.04, roof(z) - BOARDS - 0.02, 0.022, tones(0x57301f, k)); }
  plank("timber", place(GARDEN + 0.02, NORTH, BOARDS), place(GARDEN + 0.02, SPLIT, BOARDS), 0.07, 0.05, 0x6d4c38);
  planks(e, loading.a, loading.b, loading.y0, loading.y1, -0.16, 0x44291e, 0.13);
  castSlab((x, z, y) => [x, y, z], [[GARDEN, -68.7], [GARDEN + 0.55, -68.7], [GARDEN + 0.55, -70.2], [GARDEN, -70.2]], () => 78.55, 78.43, 0xa9a59b, 3);
  // Quoin of big rough stones between the two renders.
  let y = WALK - 0.1;
  for (let k = 0; y < BOARDS; k++) {
    const top = Math.min(BOARDS, y + 0.26 + 0.24 * noise(k * 2.7)), a = QUOIN - 0.02 - 0.1 * noise(k * 5.3), b = SPLIT + 0.02 + 0.08 * noise(k * 3.9);
    e.put("rock", (a + b) / 2, (y + top) / 2, -0.09, b - a, top - y - 0.025, 0.24 + 0.03 * noise(k), tones(0x737c82, k));
    y = top;
  }
  e.panel("aged", QUOIN, SPLIT, WALK - 0.1, BOARDS, 0x8f8f8a);
  for (const h of shuttered) closedShutters(e.e, e.map((h.a + h.b) / 2), (h.y0 + h.y1) / 2, h.b - h.a, h.y1 - h.y0, RED, { louvres: true });
  planks(e, doors[0].a, doors[0].b, doors[0].y0, doors[0].y1, -0.2, BROWN, 0.12);
  planks(e, doors[1].a, doors[1].b, doors[1].y0, doors[1].y1, -0.2, 0x74372c, 0.14);
  lace(e, window, HONEY);
  const [s0, s1] = [e.map(window.a), e.map(window.b)].sort((p, q) => p - q);
  openShutters(e.e, s0, s1, window.y0, window.y1, BLUE, { louvres: "upper" });
  door(e, glazed, BROWN);
  glazing(e, barred.a, barred.b, barred.y0, barred.y1, { wood: 0x6a5a48, depth: 0.18, bar: 0.045 });
  for (const t of [0.25, 0.5, 0.75]) beam("iron", e.point(mix(barred.a, barred.b, t), barred.y0, -0.05), e.point(mix(barred.a, barred.b, t), barred.y1, -0.05), 0.009, 0x35312d, true);
  // Low door under its arch of stones.
  e.panel("aged", ring.a, ring.b, ring.y0, ring.y1, 0xbab6aa, [low]);
  doorway(e, low, WALK + 0.02);
  planks(e, low.a, low.b, low.y0, low.y1, -0.24, 0x4c3a2e, 0.15);
  // Balcony of pickets on two old posts, a crossed bay in its middle.
  const [z0, z1, line] = [-71.7, -64.95, OUTER - 0.03], picket = sawnBoard(sawnShape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.44], [0.3, 0.49], [0, 0.5], [-0.3, 0.49], [-0.5, 0.44]]));
  for (let k = 0; k < 5; k++) { const x = mix(GARDEN, line + 0.04, (k + 0.5) / 5); plank("timber", place(x, z0, FLOOR - 0.022), place(x, z1, FLOOR - 0.022), 0.17, 0.044, tones(OLD, k + 3)); }
  for (const x of [line + 0.02, GARDEN + 0.06]) plank("timber", place(x, z0, FLOOR - 0.12), place(x, z1, FLOOR - 0.12), 0.07, 0.15, tones(RAIL, x));
  for (let k = 0; k < 8; k++) { const z = mix(z0 + 0.1, z1 - 0.1, k / 7); plank("timber", place(GARDEN, z, FLOOR - 0.1), place(line, z, FLOOR - 0.1), 0.09, 0.11, tones(OLD, k)); }
  const bay = [-68.75, -68.0], run = (p, q, seed) => {
    const len = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(2, Math.round(len / 0.155)), yaw = -Math.atan2(q[2] - p[2], q[0] - p[0]);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, z = mix(p[2], q[2], t); if (len > 2 && z > bay[0] && z < bay[1]) continue; object(picket, "timber", mix(p[0], q[0], t), FLOOR + 0.5, z, 0.085, 0.74, 0.024, yaw, tones(RAIL, k + seed)); }
    for (const [h, w, s] of [[1.0, 0.09, 0.05], [0.73, 0.045, 0.06], [0.27, 0.045, 0.06]]) plank("timber", [p[0], FLOOR + h, p[2]], [q[0], FLOOR + h, q[2]], w, s, tones(RAIL, h + seed));
  };
  run(place(GARDEN, z1, FLOOR), place(line, z1, FLOOR), 2);
  run(place(line, z1, FLOOR), place(line, z0, FLOOR), 9);
  run(place(line, z0, FLOOR), place(GARDEN, z0, FLOOR), 5);
  for (const [p, q] of [[bay[0], bay[1]], [bay[1], bay[0]]]) beam("timber", place(line, p, FLOOR + 0.12), place(line, q, FLOOR + 0.96), 0.06, tones(RAIL, p), false, 0.03);
  for (const z of [z1, -66.6, bay[1], bay[0], -70.2, z0]) { beam("timber", place(line, z, FLOOR - 0.15), place(line, z, FLOOR + 1.04), 0.08, tones(RAIL, z)); if (z === z1) object(sawnBoard(sawnShape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.2], [0.2, 0.5], [-0.2, 0.5], [-0.5, 0.2]])), "timber", line, FLOOR + 1.09, z, 0.11, 0.1, 0.1, 0, tones(RAIL, 1)); }
  for (const [k, z] of [-68.8, -70.2].entries()) beam("timber", place(line - 0.02, z, 73.2), place(line - 0.02, z, FLOOR - 0.19), 0.17, tones(0x4d3a2c, k));
  picket.dispose();
}

/** Rafters and purlins under the eave of the garden. */
function eaves() {
  for (const [f, z0, z1, x1] of [[lowRust, -61.4, -56.6, -90.99], [rustRoof, -67.8, -61.9, -90.95], [greenRoof, -72.6, -68.2, -91.35]]) {
    const n = Math.round((z1 - z0) / 0.72);
    for (let k = 0; k <= n; k++) { const z = mix(z0, z1, k / n); beam("timber", [GARDEN - 0.05, f(GARDEN - 0.05, z) - 0.12, z], [x1, f(x1, z) - 0.12, z], 0.09, tones(0x5b4232, k), false, 0.12); }
  }
}

export function addSaletteGarden() {
  southWall();
  greyHouse();
  whiteHouse();
  eaves();
  map.north(NORTH).panel("plaster", -95.62, GARDEN, (x) => ground(x, NORTH - 0.1) - 0.3, (x) => greenRoof(x, NORTH) - 0.06, WHITE);
}
