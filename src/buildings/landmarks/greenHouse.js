// House 28 at Le Villard, on the lane: green house, white house and barn under stepped roofs, from the panoramas
// X1r5UQ, 7H6943, LQu1-I, 7Z4tWt and 6ZpM35 (October 2024). Positions along the lane are z coordinates of the scene.
// The survey drew the edge of the roofs: the walls stand 0.4 m behind it, and the north gable is in two parts.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, sheet } from "../facades/helpers.js";
import { beam, facadePanel, fixtureBox, openGlazing, segment, setDoor } from "../primitives.js";
import { corrugated } from "./logShelters.js";
import { facing, laneFront } from "./laneFront.js";

const CORNER = [-104.1, 287.4], JOINT = [-102.8, 304.45], SOUTH = [-102.2, 314.7];
const NORTHWEST = [-112.8, 281.8], NOSE = [-107.1, 284.35], NOOK = [-107.78, 285.95];
/** Corners of the footprint that move (see wallInsets.js). */
export const GREEN_HOUSE = { origin: [0, 0], along: [1, 0], inward: [0, 1], corners: { 0: CORNER, 1: JOINT, 2: SOUTH, 15: NORTHWEST, 16: NOSE, 17: NOOK } };

const GREEN = 0x929d7f, WHITE = 0xd6d1c6, BEIGE = 0xb9b1a2, FOOT = 0xa69a8d, STONE = 0x98938a, BOARDS = 0x96705a, OAK = 0x9c6244, TRIM = 0xdedad0, JOINERY = 0x9a643b;
const { on, at, level, fix, bar, pipe, planks, cellarDoor, openShutter, guard } = laneFront([CORNER, JOINT, SOUTH], 1);
const plaster = (top, shade) => [top, "plaster", shade], wood = [99, "timber", BOARDS];

const LOGGIA = { z: 294.05, r: 1.22, spring: -15.75, rise: 1.2, floor: -17, depth: 4.4 }, HEAD = LOGGIA.spring + LOGGIA.rise;
const HATCH = { z: 306.6, w: 0.86, low: -17.7, high: -16.95 };
/** [southern end, bands from the ground up]; the green wall and the stone foot of the barn follow the slope of the lane. */
const BAYS = [
  [291.25, [[HEAD, null], plaster(-12.05, GREEN), wood]],
  [295.7, [[HEAD, null], plaster(-13.65, GREEN), wood]],
  [296.8, [plaster(-13.65, WHITE), wood]],
  [304.45, [plaster(-14.2, WHITE), wood]],
  [307.8, [plaster(99, BEIGE)]],
  [309.4, [[-20.5, null], plaster(99, BEIGE)]],
  [330, [[-20.5, null], plaster(-17.8, BEIGE), wood]],
];

/** Walls drawn by builder.js, edge by edge (see wallRenders.js). */
export function greenHouseWalls(e, i) {
  if (i >= 15) return [{ to: 99, bands: [plaster(-12.05, GREEN), wood] }];
  if (i === 3) return [{ to: 99, bands: [plaster(-19.7, BEIGE), [99, "block", 0xa59f8f]] }];
  if (i >= 2 && i < 7) return [{ to: 99, bands: [plaster(99, BEIGE)] }];
  // Barn above the kitchen garden: blocks raised on an older render, the joint follows the roof.
  if (i === 7) return [{ to: 99, bands: [plaster([-21.6, -19.75], 0x9d9486), [99, "block", 0x92928d]] }];
  if (i === 8) return [{ to: 99, bands: [plaster([-19.75, -19.9], 0x9d9486), [99, "block", 0x92928d]] }];
  if (i > 1) return null;
  const [za, zb] = [e.a[1], e.b[1]], ends = [...BAYS.map(([end]) => end).filter((z) => z > za + 0.01 && z < zb - 0.01), zb];
  let from = za;
  return ends.map((z) => {
    const middle = (from + z) / 2;
    from = z;
    return { to: (e.len * (z - za)) / (zb - za), bands: BAYS.find(([end]) => middle < end)[1] };
  });
}

/** Wall between two heights that follow the lane, in lengths of about 1.5 m. */
function slope(mat, z0, z1, low, high, shade) {
  const n = Math.max(1, Math.round((z1 - z0) / 1.5));
  for (let k = 0; k < n; k++) {
    const [a, b] = [mix(z0, z1, k / n), mix(z0, z1, (k + 1) / n)], [e, u] = on(a), v = u + (b - a) * (e.len / (e.b[1] - e.a[1]));
    facadePanel(e, mat, u, v, low(a), low(b), high(a), high(b), color(shade));
  }
}
const foot = (z) => level(z, 0) - 0.25;

function framedWindow(e, u, y, w, h, surround = true) {
  if (surround) for (const s of [-1, 1]) {
    fixtureBox(e, "plaster", u + (s * (w + 0.26)) / 2, y, 0.012, 0.1, h + 0.36, 0.024, TRIM);
    if (s > 0) fixtureBox(e, "plaster", u, y + (h + 0.26) / 2, 0.012, w + 0.16, 0.1, 0.024, TRIM);
  }
  openGlazing(e, u, y, w, h, JOINERY);
  // Dark shutters folded back in the reveal.
  for (const s of [-1, 1]) fixtureBox(e, "paint", u + s * (w / 2 + 0.035), y, 0.09, 0.05, h, 0.2, 0x37322f);
}

function greenFront() {
  const { batches } = getBuildingContext(), band = (z) => -17.15 - (z - 287.4) * 0.183, { z, r, spring, floor, depth } = LOGGIA, [z0, z1] = [z - r, z + r];
  slope("aged", CORNER[1], z0, foot, band, FOOT);
  slope("plaster", CORNER[1], z0, band, () => HEAD, GREEN);
  slope("plaster", z1, 295.7, foot, () => HEAD, GREEN);
  for (const [w, y, h] of [[289.6, -15.52, 1.28], [289.62, -12.82, 1.28]]) framedWindow(...on(w), y, 1.18, h);
  framedWindow(...on(289.6), -10.5, 0.8, 0.9, false);
  openGlazing(...on(293.25), -11.1, 0.7, 0.7, JOINERY);
  cellarDoor(290.05, 0.92, -17.8, 0.2, 0x8d6a52, 0.13);
  fix("paint", 288.7, -17.95, 0.012, 0.13, 0.4, 0.02, 0x211d1a);

  // Passage under the loggia: open to the top of the arch, a stair climbs along its southern wall to the landing.
  const [e, u] = on(z), n = 16, wall = color(GREEN), curve = (t) => [u - r * Math.cos(t), spring + LOGGIA.rise * Math.sin(t)], out = [e.normal[0], 0, e.normal[1]];
  for (let k = 0; k < n; k++) {
    const [s, t] = [(k * Math.PI) / n, ((k + 1) * Math.PI) / n], [a, ya] = curve(s), [b, yb] = curve(t), middle = (s + t) / 2;
    facadePanel(e, "plaster", a, b, ya, yb, HEAD, HEAD, wall);
    facing(batches.plaster, [e.at(a, ya, 0), e.at(b, yb, 0), e.at(b, yb, -depth), e.at(a, ya, -depth)], [e.along[0] * Math.cos(middle), -Math.sin(middle), e.along[1] * Math.cos(middle)], wall);
    beam("plaster", e.at(a, ya + 0.02, 0.02), e.at(b, yb + 0.02, 0.02), 0.11, TRIM);
  }
  for (const s of [-1, 1]) {
    const x = u + s * r, low = level(z + s * r, 0) - 0.3;
    facing(batches.plaster, [e.at(x, low, 0), e.at(x, spring, 0), e.at(x, spring, -depth), e.at(x, low, -depth)], [-s * e.along[0], 0, -s * e.along[1]], s > 0 ? wall : color(0x9d988b));
    fixtureBox(e, "plaster", x + s * 0.02, (floor + spring) / 2, 0.02, 0.11, spring - floor, 0.11, TRIM);
  }
  facadePanel(e, "plaster", u - r, u + r, foot(z), foot(z), spring + 0.05, spring + 0.05, wall, -depth);
  for (let k = 0; k < n; k++) { const [a, ya] = curve((k * Math.PI) / n), [b, yb] = curve(((k + 1) * Math.PI) / n); facadePanel(e, "plaster", a, b, spring, spring, Math.max(spring + 0.01, ya), Math.max(spring + 0.01, yb), wall, -depth); }
  const base = level(z + 0.6, 0.3), rises = Math.round((floor - base) / 0.18), run = 0.24, wide = 1.05, su = u + r - wide / 2 - 0.02;
  for (let k = 0; k < rises; k++) {
    // Each step is a slab that runs to the top of the flight: no riser hides another.
    const rise = (floor - base) / rises, y = base + (k + 1) * rise, front = 0.35 - k * run, back = 0.35 - rises * run;
    fixtureBox(e, "plaster", su, y - rise / 2 - (k ? 0 : 0.2), (front + back) / 2, wide, rise + (k ? 0 : 0.4), front - back, 0x9b968a);
  }
  const top = 0.35 - (rises - 1) * run, slab = 0x8f8a7f;
  fixtureBox(e, "plaster", u, floor - 0.08, (top - run - depth) / 2, 2 * r, 0.16, depth + top - run, slab);
  fixtureBox(e, "plaster", u - wide / 2, floor - 0.08, (top - run) / 2, 2 * r - wide, 0.16, -(top - run), slab);
  fixtureBox(e, "plaster", u, base - 0.35, -depth / 2 + 0.2, 2 * r, 0.7, depth + 0.4, 0x8a857b);
  const inside = segment(e.at(u - r, 0, -depth).filter((_, k) => k !== 1), e.at(u + r, 0, -depth).filter((_, k) => k !== 1), 1);
  setDoor(inside, inside.len / 2, floor, 0.9, 2.02, 0x6b4a38);
  // Rail between the landing and the stair.
  const edge = u + r - wide - 0.04;
  for (const h of [0.5, 1]) beam("paint", e.at(edge, floor + h, -0.05), e.at(edge, floor + h, top - run), 0.035, 0x7d3f33, true);
  for (let k = 0; k < 4; k++) beam("paint", e.at(edge, floor, mix(-0.05, top - run, k / 3)), e.at(edge, floor + 1, mix(-0.05, top - run, k / 3)), 0.035, 0x7d3f33, true);
  beam("paint", e.at(edge, floor + 0.95, top - run), e.at(edge, base + 1.1, 0), 0.035, 0x7d3f33, true);
  // Balcony of the loggia.
  fix("plaster", 293.75, floor - 0.08, 0.4, 3.6, 0.16, 0.8, 0xaaa59a);
  guard([[291.98, 0.05], [291.98, 0.75], [295.5, 0.75], [295.5, 0.05]], floor, OAK, { spacing: 0.17, posts: 3.6 });
  facing(batches.plaster, [e.at(u - r, floor, 0.02), e.at(u + r, floor, 0.02), e.at(u + r, floor - 0.16, 0.02), e.at(u - r, floor - 0.16, 0.02)], out, color(slab));
}

function whiteFront() {
  const FLOOR = -19, OUT = 1, [N, S] = [295.98, 302.95], WOOD = 0xb07350;
  openGlazing(...on(296.68), FLOOR + 0.98, 0.92, 1.95, 0x6b4a38, true);
  openGlazing(...on(298.25), -17.35, 1.05, 1.02, JOINERY);
  openGlazing(...on(301.5), -17.38, 0.75, 0.9, JOINERY);
  openGlazing(...on(298.25), -14.98, 0.62, 1.15, JOINERY);
  for (const s of [-1, 1]) openShutter(298.25 + s * 0.58, -14.955, 0.373, 1.22, 0xa5714d);
  closedShutters(...on(301.45), -14.95, 0.85, 1.3, 0xa5714d);
  // Gallery on its brackets, boards cut to a scallop below the floor, and four steps down to the lane.
  const { batches } = getBuildingContext(), [e] = on(299);
  fix("timber", (N + S) / 2, FLOOR - 0.05, OUT / 2, S - N, 0.1, OUT, 0x84614c);
  guard([[N, OUT - 0.05, 0], [S, OUT - 0.05, 0], [S, 0.05, 0]], FLOOR, WOOD, { dive: 0.24, spacing: 0.175, posts: 1.8 });
  const n = Math.round((S - N) / 0.175);
  for (let k = 0; k < n; k++) {
    const z = mix(N, S, (k + 0.5) / n), tone = color(WOOD).multiplyScalar(0.85 + 0.25 * noise(k * 5.3));
    fix("timber", z, FLOOR - 0.2, OUT - 0.02, 0.168, 0.2 + 0.05 * (k % 2), 0.025, tone);
  }
  for (const z of [297.6, 299.9, 302.2]) {
    bar("timber", [z, FLOOR - 0.17, 0.02], [z, FLOOR - 0.17, OUT - 0.08], 0.13, 0x84614c);
    bar("timber", [z, FLOOR - 0.95, 0.04], [z, FLOOR - 0.2, OUT - 0.25], 0.11, 0x84614c);
  }
  const low = level(294.7, 0.5), count = Math.max(3, Math.round((FLOOR - low) / 0.18));
  for (let k = 1; k < count; k++) {
    const rise = (FLOOR - low) / count, y = FLOOR - rise * k, more = k === count - 1 ? 0.45 : 0;
    fix("plaster", N - 0.12 * k, y - (rise + more) / 2, OUT / 2, 0.24 * k, rise + more, OUT, 0x9b968a);
  }
  const last = N - 0.24 * (count - 1);
  guard([[N, OUT - 0.05, 0], [last, OUT - 0.05, low - FLOOR]], FLOOR, WOOD, { spacing: 0.175, posts: 9 });
  // Hood over the door, dark sheets on two brackets.
  const [h0, h1] = [295.45, 297.75];
  sheet(batches, "zinc", at(h0, -16.35, 0.98), at(h1, -16.35, 0.98), at(h1, -15.85, 0.02), at(h0, -15.85, 0.02), 0x4d5356, "double");
  bar("timber", [h0 + 0.04, -16.47, 0.88], [h1 - 0.04, -16.47, 0.88], 0.11, OAK);
  for (const z of [h0 + 0.2, h1 - 0.2]) {
    bar("timber", [z, -17.5, 0.06], [z, -15.98, 0.06], 0.11, OAK);
    bar("timber", [z, -16.47, 0.06], [z, -16.5, 0.94], 0.1, OAK);
    bar("timber", [z, -17.35, 0.08], [z, -16.55, 0.74], 0.1, OAK);
  }
  // Under the gallery: cellar door and the cupboards of the meters.
  const [f, u] = on(300.75), sill = level(300.75, 0.1);
  setDoor(f, u, sill, 0.88, Math.min(1.75, FLOOR - 0.35 - sill), 0x7d5540);
  closedShutters(...on(303.4), -20.35, 0.85, 0.75, 0xc9c4b6, { panels: true });
  pipe(304.3, -14.4, 0xb4b2ac);
  // Border of tuff blocks along the foot of the wall.
  for (let k = 0; k < 17; k++) {
    const z = 296.2 + k * 0.245, [x, , w] = at(z, 0, 0.62), size = 0.2 + 0.07 * noise(k * 7.1);
    fixtureBox(e, "rock", ((w - e.a[1]) * e.len) / (e.b[1] - e.a[1]), ground(x, w) + 0.03, 0.62 + 0.04 * noise(k * 3.3), 0.23, size, 0.2, [0xb09a78, 0x9d8a6e, 0xbba785][k % 3]);
  }
}

function barnFront() {
  const { batches } = getBuildingContext(), edge = (z) => -21.05 - (z - 307.8) * 0.19;
  slope("stone", 307.8, SOUTH[1], foot, edge, STONE);
  slope("plaster", 307.8, SOUTH[1], edge, () => -20.5, BEIGE);
  // Tall plank door, half of it renewed: glazed panel, wicket with its own pane, concrete apron.
  const [a, b] = [304.68, 307.7], sill = Math.max(level(a, 0.15), level(b, 0.15) + 0.35), top = -18.1;
  planks(a, 306.1, () => sill, () => top, 0.05, 0x8f7e6c, { seed: 5, width: 0.16, thick: 0.05 });
  planks(306.1, b, () => sill, () => top, 0.05, 0xa8754f, { seed: 9, width: 0.15, thick: 0.05 });
  bar("timber", [a - 0.05, top + 0.05, 0.06], [b + 0.05, top + 0.05, 0.06], 0.11, 0x7a5a45);
  fix("timber", 306.1, (sill + top) / 2, 0.09, 0.05, top - sill, 0.03, 0x6e5443);
  for (const [z, y, w, h] of [[306.27, -18.95, 0.74, 1.5], [305.35, -20.15, 0.78, 0.52]]) {
    fix("timber", z, y, 0.085, w + 0.09, h + 0.09, 0.03, 0x7a5f4c);
    fix("glass", z, y, 0.1, w, h, 0.012, 0x5d6c72);
  }
  const lip = (z) => { const [x, , w] = at(z, 0, 1.15); return [x, ground(x, w) - 0.02, w]; }, grey = color(0x8d887d);
  for (let k = 0; k < 6; k++) {
    const [p, q] = [mix(a - 0.1, b + 0.1, k / 6), mix(a - 0.1, b + 0.1, (k + 1) / 6)];
    facing(batches.plaster, [lip(p), lip(q), at(q, sill, 0.02), at(p, sill, 0.02)], [0, 1, 0], grey);
  }
  for (const z of [a - 0.1, b + 0.1]) facing(batches.plaster, [lip(z), at(z, sill, 0.02), at(z, level(z, 0.1) - 0.2, 0.02), lip(z).map((v, i) => v - (i === 1 ? 0.2 : 0))], [0, 0, z < 306 ? -1 : 1], grey);
  openGlazing(...on(HATCH.z), (HATCH.low + HATCH.high) / 2, HATCH.w, HATCH.high - HATCH.low, 0xa57e57);
  // Windows and the small door of the stable under its arch of stones.
  openGlazing(...on(309.92), -20, 0.62, 1.02, 0x8f6547);
  for (let k = 0; k < 7; k++) { const t = ((k - 3) / 3) * 0.4; fix("rock", 309.92 + t, -19.24 - 0.45 * t * t, 0.03, 0.12, 0.24, 0.07, [0x9d8e78, 0x8b7f6e, 0xaa9a80][k % 3]); }
  openGlazing(...on(309.92), -17.45, 0.5, 1.15, 0x7a5a48);
  cellarDoor(312.1, 0.95, -22.2, 0.22, 0xb98a5c, 0.2);
}

/** North gable: windows of both parts, the balcony slab in the corner and the tiled lean-to. */
function northGable() {
  const { batches } = getBuildingContext(), front = segment(NORTHWEST, NOSE, 1), side = segment(NOSE, NOOK, 1), rear = segment(NOOK, CORNER, 1);
  for (const s of [1.56, 4.66]) framedWindow(front, front.len - s, -12.88, 0.82, 1.2);
  framedWindow(front, front.len - 1.56, -10.2, 0.85, 1.2, false);
  framedWindow(front, front.len - 4.66, -10.75, 0.75, 0.75, false);
  framedWindow(rear, rear.len - 2.54, -10.3, 0.85, 1.2, false);
  fixtureBox(side, "plaster", side.len / 2 + 0.1, -12.02, 0.5, side.len - 0.3, 0.16, 1, 0xa8a397);
  setDoor(side, side.len / 2 + 0.1, -11.94, 0.85, 1.95, 0x7a4d38);
  for (const h of [0.5, 1]) {
    beam("paint", side.at(0.3, -11.94 + h, 0.96), side.at(side.len - 0.05, -11.94 + h, 0.96), 0.035, 0x3d3936, true);
    beam("paint", side.at(0.3, -11.94 + h, 0.96), side.at(0.3, -11.94 + h, 0.02), 0.035, 0x3d3936, true);
  }
  for (const [u, d] of [[0.3, 0.96], [side.len - 0.05, 0.96]]) beam("paint", side.at(u, -11.94, d), side.at(u, -10.94, d), 0.035, 0x3d3936, true);

  // Lean-to of blocks under old tiles, flush with the gable.
  const deep = 1.72, high = -15.5, low = -16.1, w = rear.len, down = (u, d) => { const [x, , z] = rear.at(u, 0, d); return ground(x, z) - 0.25; };
  const outer = segment(rear.at(0.02, 0, deep).filter((_, k) => k !== 1), rear.at(w, 0, deep).filter((_, k) => k !== 1), 1);
  facadePanel(outer, "aged", 0, outer.len, down(0, deep), down(w, deep), low - 0.05, low - 0.05, color(0x8f8a7f));
  const end = segment([outer.b[0], outer.b[1]], CORNER, 1);
  facadePanel(end, "block", 0, end.len, down(w, deep), down(w, 0), low - 0.05, high - 0.05, color(0xb5b0a5));
  const over = 0.22, drop = (d) => high + ((low - high) * d) / deep, p = (u, d) => rear.at(u, drop(d) + 0.04, d);
  const tiles = [p(0.03, deep + over), p(w + 0.15, deep + over), p(w + 0.15, 0.01), p(0.03, 0.01)];
  sheet(batches, "tiles", ...tiles, 0xd09472, "double");
  beam("timber", rear.at(0.03, drop(deep + over) - 0.02, deep + over - 0.02), rear.at(w + 0.15, drop(deep + over) - 0.02, deep + over - 0.02), 0.07, 0x6e5443);
  beam("timber", rear.at(w + 0.12, high - 0.03, 0.02), rear.at(w + 0.12, drop(deep + over) - 0.02, deep + over), 0.07, 0x6e5443);
}

/** Yard south of the barn: recess under the eaves with its arched doors, barn window, shed of rusty sheets. */
function yard() {
  const recess = segment([-108.5, 310.7], [-110.5, 314.3], -1), wing = segment([-108.7, 316.1], [-110.67, 318.95], -1), gable = segment(SOUTH, [-108.5, 310.7], -1);
  const flip = [recess, wing, gable].map((e) => (e.normal[0] * 0.8 + e.normal[1] * 0.6 < 0 ? segment([e.a[0], e.a[1]], [e.b[0], e.b[1]], 1) : e)), [r, g, s] = flip;
  // Double door above the vaulted cellar, hay opening under the roof, small vent.
  setDoor(r, 1.08, -22.75, 1.7, 2.0, 0x8a5745);
  fixtureBox(r, "plaster", 1.08, -22.84, 0.1, 2.0, 0.16, 0.3, 0x9f998c);
  for (let k = 0; k < 11; k++) { const t = ((k - 5) / 5) * 0.95; fixtureBox(r, "rock", 1.08 + t, -20.6 - 0.16 * t * t, 0.03, 0.17, 0.2, 0.07, [0xa39378, 0x8f826c, 0xb09e80][k % 3]); }
  fixtureBox(r, "paint", 3.05, -21.35, 0.012, 0.34, 0.42, 0.02, 0x211d1a);
  fixtureBox(r, "timber", 0.72, -18.62, 0.02, 1.2, 1.1, 0.04, 0x3a2f28);
  const [x, , z] = r.at(3, 0, 0.3), base = ground(x, z) - 0.05, head = Math.min(-23.0, base + 1.5);
  setDoor(r, 3, base, 1.5, head - base, 0x5a4537);
  for (let k = 0; k < 11; k++) { const t = ((k - 5) / 5) * 0.86; fixtureBox(r, "rock", 3 + t, head + 0.16 - 0.2 * t * t, 0.03, 0.17, 0.24, 0.07, [0x94886f, 0xa3957b, 0x867b68][k % 3]); }
  fixtureBox(g, "timber", 2.3, -20.25, 0.02, 1.3, 0.85, 0.04, 0x33291f);
  openGlazing(s, 2.4, -17.7, 0.6, 1.2, 0x8a5745);
  openGlazing(s, 1.5, -20.6, 0.5, 0.8, 0x8a5745);

  // Shed under rusty sheets, against the wing.
  const c = [[-108.7, 315.7], [-105.05, 317.05], [-105.5, 320.0], [-111.0, 319.6]], roof = [-23.0, -23.15, -24.0, -24.0], lift = (i) => [c[i][0], roof[i], c[i][1]];
  corrugated([lift(3), lift(2), lift(1), lift(0)], 0x8d6a58, { rust: 0.8, seed: 3 });
  for (const [i, j] of [[0, 1], [1, 2], [2, 3]]) {
    const n = Math.round(Math.hypot(c[j][0] - c[i][0], c[j][1] - c[i][1]) / 0.2);
    for (let k = 0; k < n; k++) {
      const q = (t) => [mix(c[i][0], c[j][0], t), mix(c[i][1], c[j][1], t)], [px, pz] = q((k + 0.5) / n), y0 = ground(px, pz) - 0.1, y1 = mix(roof[i], roof[j], (k + 0.5) / n) - 0.07;
      if (y1 < y0 + 0.2) continue;
      const wall = segment(q(k / n), q((k + 1) / n), 1);
      fixtureBox(wall, "timber", wall.len / 2, (y0 + y1) / 2, 0, wall.len - 0.012, y1 - y0, 0.03, color([0x8d6a58, 0x9a7a62, 0x7d6455][k % 3]).multiplyScalar(0.85 + 0.3 * noise(k * 4.7 + i)));
    }
  }
}

/** Oratory at the foot of the lane: rendered rubble, arched niche behind its grille, pyramid of blue sheets. */
function oratory() {
  const { batches } = getBuildingContext(), centre = [-104.35, 318.1], n = [0.96, 0.28], t = [-0.28, 0.96], W = 0.95, D = 0.62;
  const c = (u, d) => [centre[0] + t[0] * u + n[0] * d, centre[1] + t[1] * u + n[1] * d], front = segment(c(-W, D), c(W, D), 1), e = front.normal[0] < 0 ? segment(c(-W, D), c(W, D), -1) : front;
  const base = ground(...c(0, D)), eave = base + 3.15, sill = base + 1.5, spring = base + 2.35, half = 0.42, arch = 0.3, tone = color(0xbab3a6), foot = base - 0.4;
  const u = W, rough = base + 1.25;
  facadePanel(e, "stone", 0, 2 * W, foot, foot, rough, rough, color(0x9f988c));
  facadePanel(e, "plaster", 0, u - half, rough, rough, eave, eave, tone);
  facadePanel(e, "plaster", u + half, 2 * W, rough, rough, eave, eave, tone);
  facadePanel(e, "plaster", u - half, u + half, rough, rough, sill, sill, tone);
  const N = 12, curve = (k) => { const a = (k * Math.PI) / N; return [u - half * Math.cos(a), spring + arch * Math.sin(a)]; };
  const red = color(0x8d4a3a);
  for (let k = 0; k < N; k++) {
    const [a, ya] = curve(k), [b, yb] = curve(k + 1), m = ((k + 0.5) * Math.PI) / N;
    facadePanel(e, "plaster", a, b, ya, yb, eave, eave, tone);
    facing(batches.plaster, [e.at(a, ya, 0), e.at(b, yb, 0), e.at(b, yb, -0.7), e.at(a, ya, -0.7)], [e.along[0] * Math.cos(m), -Math.sin(m), e.along[1] * Math.cos(m)], tone);
    facadePanel(e, "plaster", a, b, sill, sill, ya, yb, color(0x8f8f86), -0.7);
    beam("paint", e.at(a, ya - 0.02, -0.03), e.at(b, yb - 0.02, -0.03), 0.05, red);
  }
  for (const s of [-1, 1]) {
    facing(batches.plaster, [e.at(u + s * half, sill, 0), e.at(u + s * half, spring, 0), e.at(u + s * half, spring, -0.7), e.at(u + s * half, sill, -0.7)], [-s * e.along[0], 0, -s * e.along[1]], tone);
    const flank = segment(c(s * W, D), c(s * W, -D), 1), f = flank.normal[0] * t[0] * s + flank.normal[1] * t[1] * s < 0 ? segment(c(s * W, D), c(s * W, -D), -1) : flank;
    facadePanel(f, "stone", 0, 2 * D, foot, foot, eave, eave, color(0x9f988c));
  }
  const rear = segment(c(-W, -D), c(W, -D), 1), b = rear.normal[0] > 0 ? segment(c(-W, -D), c(W, -D), -1) : rear;
  facadePanel(b, "stone", 0, 2 * W, foot, foot, eave, eave, color(0x9f988c));
  facing(batches.plaster, [e.at(u - half, sill, 0.05), e.at(u + half, sill, 0.05), e.at(u + half, sill, -0.7), e.at(u - half, sill, -0.7)], [0, 1, 0], tone);
  fixtureBox(e, "plaster", u, sill - 0.09, 0.04, 2 * half + 0.24, 0.18, 0.12, 0xcfc8b8);
  for (let k = 0; k < 11; k++) { const v = -half + ((k + 0.5) * 2 * half) / 11, h = spring + arch * Math.sqrt(1 - (v / half) ** 2); beam("paint", e.at(u + v, sill, -0.1), e.at(u + v, h, -0.1), 0.014, 0xb9b8b0, true); }
  // Small statue on its shelf.
  fixtureBox(e, "plaster", u, sill + 0.09, -0.5, 0.5, 0.18, 0.24, 0xc7c0b0);
  beam("plaster", e.at(u, sill + 0.18, -0.5), e.at(u, sill + 0.52, -0.5), 0.13, 0xd8d5cc, true);
  beam("plaster", e.at(u, sill + 0.5, -0.5), e.at(u, sill + 0.62, -0.5), 0.09, 0xd8d5cc, true);
  // Roof: four slopes of folded sheet, wide eaves, underside of boards.
  const tip = [centre[0], eave + 0.82, centre[1]], o = [[-W - 0.26, D + 0.3], [W + 0.26, D + 0.3], [W + 0.26, -D - 0.3], [-W - 0.26, -D - 0.3]].map(([p, q]) => { const [x, z] = c(p, q); return [x, eave - 0.02, z]; });
  for (let i = 0; i < 4; i++) {
    const [a, d] = [o[i], o[(i + 1) % 4]], mid = [(a[0] + d[0]) / 2 - centre[0], 1, (a[2] + d[2]) / 2 - centre[1]];
    const nrm = [(d[1] - a[1]) * (tip[2] - a[2]) - (d[2] - a[2]) * (tip[1] - a[1]), (d[2] - a[2]) * (tip[0] - a[0]) - (d[0] - a[0]) * (tip[2] - a[2]), (d[0] - a[0]) * (tip[1] - a[1]) - (d[1] - a[1]) * (tip[0] - a[0])];
    const tri = nrm[0] * mid[0] + nrm[1] + nrm[2] * mid[2] > 0 ? [a, d, tip] : [d, a, tip], len = Math.hypot(d[0] - a[0], d[2] - a[2]);
    batches.zinc.tri(...tri, color(0x7f97a3), [[0, 0], [len, 0], [len / 2, 1.2]]);
    beam("paint", a, d, 0.07, 0x5f7480);
    beam("paint", a, tip, 0.045, 0x6d8490, true);
  }
  facing(batches.timber, o.map(([x, , z]) => [x, eave - 0.03, z]), [0, -1, 0], color(0x7d6552));
}

/** Street lamp on its block of concrete. */
function lamp(x, z, block, turn) {
  const y = ground(x, z), e = segment([x - 0.4, z], [x + 0.4, z], 1);
  fixtureBox(e, "block", 0.4, y + block / 2 - 0.2, 0, 0.85, block + 0.4, 0.7, 0xaaa79e);
  const top = y + block + 5.3;
  beam("paint", [x, y + block, z], [x, top, z], 0.1, 0x23262a, true);
  beam("paint", [x, y + block, z], [x, y + block + 0.9, z], 0.15, 0x23262a, true);
  beam("paint", [x, top, z], [x + turn[0] * 0.75, top + 0.12, z + turn[1] * 0.75], 0.07, 0x23262a);
  beam("paint", [x + turn[0] * 0.3, top + 0.08, z + turn[1] * 0.3], [x + turn[0] * 0.85, top + 0.16, z + turn[1] * 0.85], 0.2, 0x23262a, false, 0.08);
}

export function addGreenHouse() {
  greenFront();
  whiteFront();
  barnFront();
  northGable();
  yard();
  oratory();
  lamp(-103.35, 284.2, 0.15, [0.9, 0.4]);
  lamp(-101.45, 315.9, 0.75, [0.95, -0.3]);
}
