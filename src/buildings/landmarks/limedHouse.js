// House 170, below the Montée du Cossaire: limed gable between two grades of the slope, red boards set back behind its broken end,
// glazed porch on a white base at the head of a solid stair. Gables and north side rectified from the panoramas yUX9ug, MMMds5, KVqp8K,
// zhV1Ej and vZoXp2 (October 2024) set on the LiDAR roof; valley front from DJI_0118 and DJI_0114. The west side follows the others.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { limedHouseAt as plan } from "../../world/limedHouse.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters, sheet } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { plantFlower } from "../planting.js";
import { beam, box, facadePanel, openGlazing, paneWindow, plank, polygonSurface, segment, setDoor } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";
import { rock, rubbleWall, tiledSlope } from "../stonework.js";

const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const north = (u, v) => 71.62 + 0.011 * u + 0.503 * v, south = (u, v) => 71.69 + 0.014 * u - 0.493 * v;
const hipE = (u) => 71.67 - 0.41 * (u - 3.6), hipW = (u) => 71.63 + 0.47 * (u + 2.65);
const roof = (u, v) => Math.min(north(u, v), south(u, v), hipE(u), hipW(u));

/** Walls: west, limed gable, boards set back behind it; front, end of the limed wall, back. */
const W = -2.85, E = 4.42, BACK = 3.8, F = 3.15, BREAK = -2.86, N = -4;
const PLATE = 69.62, WAIST = 66.02;
const LIME = 0xfffaf1, WHITE = 0xe9e4d9, STONES = 0xc9bfac, DARK = 0xa8705a, RED = 0xe58a62, BROWN = 0xb0694c, SHUTTER = 0xc9805a, WOOD = 0xd0795a, FRAME = 0x7d5241;
const STEEL = 0x9dadb3, SLATE = 0x7b90a8, MAUVE = 0xa49a9c, CONCRETE = 0xb9b2a4, PIPE = 0xe2dfd6;

function roofs() {
  const p = (u, v) => plan(u, v), h = (slope) => { const o = plan(0, 0), a = plan(1, 0), b = plan(0, 1); return (x, z) => { const dx = x - o[0], dz = z - o[1]; return slope(dx * (a[0] - o[0]) + dz * (a[1] - o[1]), dx * (b[0] - o[0]) + dz * (b[1] - o[1])); }; };
  const crest = (u) => 0.0703 + 0.003 * u, joint = -2.95, [w0, w1, e0, e1] = [-4.15, -2.65, 5.1, 3.6];
  const wn = (hipW(w0) - 71.62 - 0.011 * w0) / 0.503, ws = (71.69 + 0.014 * w0 - hipW(w0)) / 0.493, en = (hipE(e0) - 71.62 - 0.011 * e0) / 0.503, es = (71.69 + 0.014 * e0 - hipE(e0)) / 0.493;
  const eave = (u) => mix(4.15, 4.7, (u - w0) / (e0 - w0)), [s0, s1] = [-1.55, 2.55];
  const pieces = [
    [[p(w0, -6.25), p(3.35, -6.25), p(e0, joint), p(w0, joint)], north, "zinc", MAUVE],
    [[p(w0, joint), p(e0, joint), p(e0, en), p(e1, crest(e1)), p(w1, crest(w1)), p(w0, wn)], north, "zinc", STEEL],
    [[p(w1, crest(w1)), p(s0, crest(s0)), p(s0, eave(s0)), p(w0, eave(w0)), p(w0, ws)], south, "zinc", STEEL],
    [[p(s0, crest(s0)), p(s1, crest(s1)), p(s1, eave(s1)), p(s0, eave(s0))], south, "zinc", SLATE],
    [[p(s1, crest(s1)), p(e1, crest(e1)), p(e0, es), p(e0, eave(e0)), p(s1, eave(s1))], south, "zinc", STEEL],
    [[p(e1, crest(e1)), p(e0, en), p(e0, es)], hipE, "zinc", STEEL],
    [[p(w1, crest(w1)), p(w0, ws), p(w0, wn)], hipW, "zinc", STEEL],
  ];
  roofing(pieces.map(([ring, slope, material, shade]) => [ring, h(slope), material, shade]), ([x, y, z]) => [x * 0.24 + z * 0.14, z * 0.24 - x * 0.14 + y * 0.12], { fascia: 0x9a8f8c, timber: 0xa06b50 });
  snowStops((u, v, y) => at(u, v, y + roof(u, v) - roof(0, v)), (v) => roof(0, v) + 0.012, 0, [-2.55, 3.3], [-5.6, -4.95, -4.3, -3.65, -3, -2.35, -1.7, -1.05, 1.05, 1.75, 2.45, 3.15, 3.85]);
  roofStack(plan(2.35, -2.35), 70, 71.95, 0.44, -0.545, 0x9d9689);
  const top = at(2.05, -2.7, 0);
  beam("iron", [top[0], 70.2, top[2]], [top[0], 73.5, top[2]], 0.023, 0x88918c, true);
  for (const [y, l] of [[72.7, 0.55], [73, 0.9], [73.28, 1.11]]) {
    beam("iron", [top[0] - l / 2, y, top[2]], [top[0] + l / 2, y, top[2]], 0.016, 0x868e8a, true);
    for (const f of [-0.34, 0, 0.34]) beam("iron", [top[0] + l * f, y, top[2] - 0.15], [top[0] + l * f, y, top[2] + 0.15], 0.012, 0x8d948a, true);
  }
}

function walls({ wall }) {
  const east = wall([E, BREAK], [E, F], 1, roof, all([PLATE, "limed", LIME], [99, "timber", DARK]), { ridge: 0.07 });
  // Broken end of the old wall, thick as it is, and what stands behind it.
  wall([BACK, BREAK], [E, BREAK], 1, roof, all([67.4, "masonry", STONES], [PLATE, "roughcast", 0xd8cbb8], [99, "timber", DARK]));
  wall([BACK, N], [BACK, BREAK], 1, roof, all([66.5, "masonry", STONES], [99, "timber", RED]));
  const back = wall([-3.2, N], [BACK, N], 1, roof, all([WAIST, "limed", 0xe9dcc6], [99, "timber", BROWN]));
  wall([-3.2, N], [W, F], -1, roof, all([PLATE, "limed", LIME], [99, "timber", DARK]), { ridge: 0.07 });
  const front = wall([W, F], [E, F], -1, roof, all([99, "limed", LIME]));
  // White downpipe of the corner, bent back from the gutter.
  const pipe = [at(E - 0.12, F + 0.09, 68.5), at(E + 0.12, F + 0.09, ground(...plan(E, F + 0.3)) - 0.1)];
  beam("paint", at(4.95, 4.62, 69.32), pipe[0], 0.075, PIPE, true);
  beam("paint", pipe[0], pipe[1], 0.08, PIPE, true);
  return { east, front, back };
}

function openings({ front, back }) {
  const u = (value) => value - W;
  for (const c of [-0.25, 1.75]) {
    openGlazing(front, u(c), 68.58, 0.78, 1.0, FRAME);
    openShutters(front, u(c) - 0.45, u(c) + 0.45, 68.05, 69.13, SHUTTER, { gap: 0.04 });
  }
  openGlazing(front, u(2.35), 65.75, 0.7, 0.95, FRAME);
  openShutters(front, u(2.35) - 0.42, u(2.35) + 0.42, 65.24, 66.28, SHUTTER, { sides: "right", gap: 0.04 });
  // Back door on the garden, slatted shutter beside it, lean-to of sheets over the logs.
  const b = (value) => value + 3.2, [x, , z] = back.at(b(0.72), 0, 0.4), sill = ground(x, z) + 0.03;
  setDoor(back, b(0.72), sill, 1.0, 65.9 - sill, color(0x6f5a48));
  closedShutters(back, b(-0.35), 65.5, 0.46, 0.62, 0xcfc4ae, { leaves: 1, louvres: true });
  sheet(getBuildingContext().batches, "zinc", at(1.55, N - 0.02, 65.98), at(3.72, N - 0.02, 65.98), at(3.72, N - 1.15, 65.42), at(1.55, N - 1.15, 65.42), 0x7d8082, "double");
  for (const value of [1.62, 3.65]) { const [a, , c] = at(value, N - 1.08, 0); beam("timber", [a, ground(a, c) - 0.1, c], [a, 65.4, c], 0.1, 0xb98a68); }
  const floor = (w) => { const [a, , c] = back.at(w, 0, 0.5); return ground(a, c); };
  logPile(back, b(1.7), b(3.6), floor, () => 65.2, 0.55, 1703);
}

const PORCH = [W + 0.05, 1.4], OUT = 4.28, FLOOR = 64.2, SILL = 65.15;

/** Glazed porch of red boards on its white base; its door opens on the head of the stair. */
function porch({ wall }) {
  const top = (_u, v) => mix(66.98, 66.62, (v - F) / (OUT - F)), [a, b] = PORCH;
  const south = wall([a, OUT], [b, OUT], -1, top, all([SILL, "limed", LIME], [99, "timber", WOOD]));
  const west = wall([a, F], [a, OUT], -1, top, all([SILL, "limed", LIME], [99, "timber", WOOD]));
  const east = wall([b, F], [b, OUT], 1, top, all([FLOOR, "limed", LIME], [99, "timber", WOOD]));
  const n = 4, bay = (b - a - 0.1) / n;
  for (let k = 0; k < n; k++) paneWindow(south, 0.05 + bay * (k + 0.5), 65.77, bay - 0.12, 1.0, { columns: 1, frame: WOOD, pane: 0x59636a });
  paneWindow(west, 0.56, 65.77, 0.8, 1.0, { columns: 1, frame: WOOD, pane: 0x59636a });
  paneWindow(east, 0.5, FLOOR + 1.0, 0.84, 1.96, { columns: 2, frame: 0xb5644a, pane: 0x4d565c });
  sheet(getBuildingContext().batches, "zinc", at(a - 0.12, F, 67.06), at(b + 0.16, F, 67.06), at(b + 0.16, OUT + 0.2, 66.62), at(a - 0.12, OUT + 0.2, 66.62), 0xa9b1b3, "double");
  const { batches } = getBuildingContext();
  sheet(batches, "timber", at(a - 0.1, F, 66.98), at(b + 0.14, F, 66.98), at(b + 0.14, OUT + 0.18, 66.55), at(a - 0.1, OUT + 0.18, 66.55), 0xa0604a, "bottom");
  for (const u of [-1.55, 0.75]) {
    const [x, , z] = south.at(u - a, 0, 0.35), low = ground(x, z) + 0.02;
    setDoor(south, u - a, low, 0.8, 1.85, color(0xa0593f));
  }
}

/** Solid concrete stair from the yard to the porch, between the wall and a white parapet with a post at each end. */
function stair() {
  const { batches } = getBuildingContext(), [u0, u1] = [PORCH[1], 4.75], [x, z] = plan(5.1, 3.75), foot = ground(x, z) + 0.02, mid = F + 0.02 + 0.42;
  flight({ from: [...plan(u0, mid), FLOOR], to: [...plan(u1, mid), foot], width: 0.84, count: 13, base: 61.3, flanks: false }, CONCRETE);
  // Parapet: a band of wall whose top follows the steps.
  const [near, far] = [F + 0.86, F + 1.1], top = (u) => mix(FLOOR + 0.85, foot + 0.82, (u - u0) / (u1 - u0)), low = 61.3, tone = color(LIME);
  for (const v of [far, near]) {
    const right = outward(plan(u0, v), plan(u1, v), ...plan(3, (near + far) / 2));
    facadePanel(right, "limed", 0, right.len, low, low, top(u0), top(u1), tone);
  }
  const cap = [at(u0, near, top(u0)), at(u1, near, top(u1)), at(u1, far, top(u1)), at(u0, far, top(u0))];
  batches.plaster.quad(...cap.reverse(), color(WHITE));
  plank("timber", at(u0, (near + far) / 2, top(u0) + 0.05), at(u1, (near + far) / 2, top(u1) + 0.05), 0.2, 0.05, 0xb98a6c);
  for (const [u, rise] of [[u0 + 0.13, 0.28], [u1 + 0.02, 0.2]]) { const [a, , c] = at(u, (near + far) / 2, 0), high = top(u) + rise; box("plaster", a, (low + high) / 2, c, 0.27, high - low, 0.29, -0.545, WHITE); }
}

/** Edge from a to b seen from outside the place around (x, z). */
function outward(a, b, x, z) {
  const e = segment(a, b, 1), [mx, , mz] = e.at(e.len / 2, 0);
  return e.normal[0] * (mx - x) + e.normal[1] * (mz - z) > 0 ? e : segment(a, b, -1);
}

/** Yard on the lane side: tiled shelter, log store under stone-weighted sheets, logs along the white wall, dry-stone wall. */
function yard({ east }) {
  const { batches } = getBuildingContext();
  const ridge = [[-101.98, 67.95, -27.75], [-103.18, 67.78, -23.65]], sides = [[[-99.75, 66.86, -27.05], [-100.95, 66.69, -23]], [[-104.2, 66.74, -28.4], [-105.4, 66.56, -24.3]]];
  tiledSlope(ridge[0], ridge[1], sides[0][1], sides[0][0], 0x99958a, { seed: 171 });
  tiledSlope(ridge[1], ridge[0], sides[1][0], sides[1][1], 0x99958a, { seed: 172 });
  const under = (p) => [p[0], p[1] - 0.05, p[2]];
  for (const side of sides) {
    sheet(batches, "timber", ...[ridge[0], ridge[1], side[1], side[0]].map(under), 0xc49468, "bottom");
    beam("zinc", under(side[0]), under(side[1]), 0.07, 0x5e625f, true);
    for (const k of [0, 1]) beam("freshTimber", under(ridge[k]), under(side[k]), 0.12, 0xb98a5e);
  }
  beam("freshTimber", [ridge[0][0], ridge[0][1] - 0.14, ridge[0][2]], [ridge[1][0], ridge[1][1] - 0.14, ridge[1][2]], 0.16, 0xb08258);
  for (let k = 0; k < 13; k++) {
    const p = ridge[0].map((v, j) => mix(v, ridge[1][j], (k + 0.5) / 13));
    beam("stone", [p[0] + 0.05, p[1] + 0.045, p[2] - 0.17], [p[0] - 0.05, p[1] + 0.035, p[2] + 0.17], 0.17, k % 3 ? 0x928e84 : 0xa39f94, true);
  }
  // Larch boards laid flat, gables closed up to the slopes.
  const hut = [[-100.2, -26.8], [-101.25, -23.45], [-104.9, -24.5], [-103.8, -28]];
  const roofAt = (x, z) => { const t = (z + 27.75) / 4.1, crest = mix(-101.98, -103.18, t); return mix(67.95, 67.78, t) - 0.1 - Math.abs(x - crest) * (x > crest ? 0.5 : 0.56); };
  for (let j = 0; j < 4; j++) {
    const out = outward(hut[j], hut[(j + 1) % 4], -102.5, -25.7);
    for (let i = 0; i < 8; i++) {
      const [a, b] = [(out.len * i) / 8, (out.len * (i + 1)) / 8], [p, q] = [out.at(a, 0), out.at(b, 0)], low = ([x, , z]) => Math.min(ground(x, z) - 0.15, 65.2);
      facadePanel(out, "freshTimber", a, b, low(p), low(q), roofAt(p[0], p[2]), roofAt(q[0], q[2]), color(j === 0 ? 0xc68a5c : 0xb98258), 0, true);
    }
  }
  const store = [[-98.4, -22.3], [-97.55, -25.75], [-99.8, -26.95], [-101.1, -22.95]], plane = (x, z) => 65.86 - 0.165 * (z + 22.3) + 0.02 * (x + 98.4);
  polygonSurface(store, batches.zinc, color(0xa8b0b2), plane);
  polygonSurface(store, batches.zinc, color(0x7c8486), (x, z) => plane(x, z) - 0.03, true);
  for (const [k, l] of [[0, 1], [3, 0]]) {
    const out = outward(store[k], store[l], -99.2, -24.5);
    const foot = (u) => { const [x, , z] = out.at(u, 0, -0.1); return ground(x, z); };
    logPile(out, 0.12, out.len - 0.12, foot, (u) => { const [x, , z] = out.at(u, 0, -0.14); return plane(x, z) - 0.06; }, -0.14, 170 + k);
    for (const f of [0.03, 0.5, 0.97]) beam("timber", out.at(out.len * f, foot(out.len * f) - 0.1, -0.06), out.at(out.len * f, plane(...store[k]) - 0.02, -0.06), 0.1, 0x9c7d5c);
  }
  for (const [x, z, r, shade] of [[-98.9, -23.3, 0.21, 0xb7b3a8], [-99.5, -24, 0.24, 0xa39d90], [-98.3, -24.4, 0.27, 0xcac7bd], [-99, -25.1, 0.25, 0x8f8f88], [-100.1, -24.4, 0.19, 0xa5a196], [-97.9, -25.7, 0.22, 0x9a968b], [-99.4, -26.1, 0.26, 0x93958f], [-98.4, -26.4, 0.24, 0xaaa599], [-99.3, -26.75, 0.2, 0x8d8c84]])
    rock(x, plane(x, z) + r * 0.42, z, r, r * 0.55, r * 0.78, x * 3, shade);
  rubbleWall([[-97, -26.2], [-98.4, -27.5], [-100.6, -28.6], [-104, -29.6]], { topAt: (x) => mix(66.55, 66.2, (x + 96.7) / -6.9), width: 0.6, shade: 0xa7a194, seed: 17 });
  rock(-98.3, 66.85, -27.35, 0.42, 0.36, 0.34, 0.4, 0x9da39b);
  rock(-97.1, 66.72, -26.3, 0.36, 0.24, 0.3, 1.2, 0xb2ac9e);
  // Logs against the white wall under a strip of roofing.
  const [a, b] = [0.05, 1.95], foot = (w) => { const [x, , z] = east.at(w, 0, 0.5); return ground(x, z); }, level = 65.75;
  logPile(east, a, b, foot, () => level, 0.48, 1702);
  sheet(batches, "zinc", east.at(a - 0.05, level + 0.17, 0.02), east.at(b + 0.12, level + 0.13, 0.02), east.at(b + 0.12, level + 0.04, 0.6), east.at(a - 0.05, level + 0.08, 0.6), 0x8d9596, "double");
  // Boulders along the edge of the yard, from the corner of the house to the lane.
  for (let k = 0; k < 11; k++) {
    const [x, z] = plan(5 + 0.62 * k + 0.14 * ((k * 3) % 4), 2.2 + 0.16 * ((k * 5) % 4) - 0.05 * k), size = 0.26 + 0.2 * (((k * 7) % 5) / 4);
    rock(x, ground(x, z) + size * 0.08, z, size * 1.4, size * 0.75, size, k * 2.1, [0xa39c8d, 0x9b978c, 0xb1aa9a][k % 3]);
  }
}

/** Bank under the yard, towards the lower lane: silver cushions and boulders; irises behind the wall of the lane. */
function bank() {
  for (let k = 0; k < 30; k++) {
    const u = 5.95 + 0.18 * k + 0.25 * noise(k * 3.7), v = 2.55 + 1.05 * noise(k * 5.3 + 2) - 0.03 * k, [x, z] = plan(u, v);
    plantFlower("lavenderball", x, ground(x, z) - 0.05, z, { size: 0.8 + 0.5 * noise(k * 2.1), yaw: k * 2.4, seed: k });
  }
  // Boulders at the edge of the yard (yUX9ug, PCRS).
  for (const [k, [x, z, r]] of [[-101.5, -16.9, 0.42], [-99.7, -15.5, 0.55], [-98.1, -15.2, 0.62], [-96.7, -14.5, 0.5], [-95.2, -13.6, 0.72]].entries()) rock(x, ground(x, z) + r * 0.3, z, r * 1.25, r * 0.75, r, k * 1.9, color([0xc9c1b0, 0xb9b4a8, 0xd2c8b4][k % 3]).multiplyScalar(1.5));
  for (let k = 0; k < 12; k++) {
    const t = k / 11, [x, z] = [mix(-100.4, -103.6, t) + 0.3 * noise(k * 7.7), mix(-32.7, -32.2, t) - 0.5 * noise(k * 3.1)];
    plantFlower("blades", x, ground(x, z) - 0.03, z, { size: 0.95 + 0.35 * noise(k * 2.3), yaw: k * 2.1, seed: k + 20 });
  }
}

export function addLimedHouse() {
  const kit = houseKit(plan);
  roofs();
  const fronts = walls(kit);
  openings(fronts);
  porch(kit);
  stair();
  yard(fronts);
  bank();
}
