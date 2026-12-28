// Presbytery of Saint-Maurice (30): hipped roof of stone slabs on white walls, terrace held by the garages on the lane. Roof planes fitted on the
// IGN LiDAR HD (4 cm); fronts on the lane and on the churchyard measured on the two panoramas of drone-de-regard.fr, solved on the corners of the
// roof; plan of the terrace from the PCRS orthophoto. The fronts on the terrace are seen by no photograph: their openings follow the storeys.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARAGE, MEADOW_WALL, PAVING, presbyteryAt as at, TERRACE, VAULT } from "../../world/presbytery.js";
import { getBuildingContext } from "../context.js";
import { climber } from "../facades/helpers.js";
import { roofing } from "../houseKit.js";
import { casement, door, jitter, lath, leaf } from "../joinery.js";
import { logPile } from "../logPile.js";
import { pierceWall, wallQuad } from "../openings.js";
import { plantFlower } from "../planting.js";
import { beam, box, facadePanel, fixtureBox, polygonSurface, profile, segment } from "../primitives.js";
import { roofWindow } from "../roofFittings.js";
import { crazyPaving, rubbleWall } from "../stonework.js";

const west = (u) => 75.8787 + 0.4701 * u, north = (u, v) => 75.0835 + 0.0233 * u + 0.4595 * v, south = (u, v) => 82.5839 + 0.0104 * u - 0.4301 * v;
const roofAt = (u, v) => Math.min(west(u), north(u, v), south(u, v));
/** Frame coordinates of a point of the scene. */
const local = (x, z) => { const [ox, oz] = at(0, 0), [ax, az] = at(1, 0), [bx, bz] = at(0, 1), dx = x - ox, dz = z - oz; return [dx * (ax - ox) + dz * (az - oz), dx * (bx - ox) + dz * (bz - oz)]; };
const fromPlan = (height) => (x, z) => height(...local(x, z));
/** Eaves: the slope to the churchyard comes further down before the entrance, the slope to the terrace beside the lane. */
const EAVE = { w: -1.6, n: -1.45, back: -0.4, e: 13.15, s: 17.2, court: 13.45, step: 7.7, wing: 8.15 };
/** Along the lane, where the hip of the churchyard side reaches the eaves. */
const HIP = (west(EAVE.w) - 75.0835 - 0.0233 * EAVE.w) / 0.4595;
const WALL = { w: -1.0, n: -0.75, back: 0.3, e: 12.6, s: 16.6, court: 12.9, step: 7.4, wing: 7.6 };
const RENDER = color(0xd0cabb), REVEAL = color(0xc9c5ba), SHUTTER = 0x4a352c, FRAME = 0x4a3f38, LAUZE = 0x8f8d81, OLD = 0x6b5446, PIPE = 0x7f898c;
const SLAB = 0.12, STRIP = { w: -2.3, e: 0.32, from: 17.02, to: 30.9, joint: 21.9 };
const strip = (u) => 70.4 + 0.27 * (u - STRIP.w), annex = (_u, v) => 72.58 - 0.085 * v, shed = (u) => 72.38 + 0.29 * (u - 16);

const TURN_YAW = (19.2 * Math.PI) / 180, put = ([u, v], y) => { const [x, z] = at(u, v); return [x, y, z]; };
const wallOf = (a, b, orient) => segment(at(...a), at(...b), orient), foot = (e, deep = 0.3) => (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - deep; };
const window = (a, y, w = 0.6, h = 1.2) => ({ u0: a, u1: a + w, y0: y - h, y1: y, depth: 0.22, reveal: REVEAL });

/** Window with one casement and the shutter of brown boards that closes it. */
function closing(e, o, side) {
  casement(e, o, { columns: 1, rows: 1, shade: FRAME, pane: 0x3a4247 });
  const w = o.u1 - o.u0, a = side < 0 ? o.u0 - 0.05 - w : o.u1 + 0.05;
  if (side) leaf(e, a, a + w, o.y0, o.y1, SHUTTER, { hinge: -side });
}

function roofs() {
  const uv = ([x, , z]) => { const [u, v] = local(x, z), w = west(u), n = north(u, v), s = south(u, v); return w <= Math.min(n, s) + 1e-3 ? [v * 0.44, u * 0.44] : [u * 0.44, v * 0.44]; };
  const crossing = (f, g, u, lo, hi) => { let [a, b] = [lo, hi]; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if ((f(u, a) - g(u, a)) * (f(u, m) - g(u, m)) <= 0) b = m; else a = m; } return (a + b) / 2; };
  const w2 = (u) => west(u), ridge = (u) => crossing(north, south, u, 4, 13);
  let top = 6.8;
  for (let k = 0; k < 8; k++) top = (north(top, ridge(top)) - 75.8787) / 0.4701;
  const tip = [top, ridge(top)], end = [EAVE.e, ridge(EAVE.e)];
  // The slope to the churchyard is the lower one at the corner: it turns round to the lane as far as the hip.
  const corner = [EAVE.w, EAVE.n], hipN = [EAVE.w, HIP], hipS = [EAVE.w, EAVE.s];
  // Where each hip leaves the corner of the eaves: the planes cross there or a little inside.
  const meet = (f, v) => crossing((_v, u) => w2(u), (_v, u) => f(u, v), 0, -4, 8);
  const s0 = [meet(south, EAVE.s), EAVE.s];
  const plan = (list) => list.map((p) => at(...p));
  const stone = [LAUZE, "tiles"];
  roofing([
    [plan([hipN, tip, ...(s0[0] > EAVE.w + 0.02 ? [s0] : []), hipS]), fromPlan(w2), stone[1], stone[0]],
    [plan([tip, hipN, corner, [EAVE.step, EAVE.n], [EAVE.step, EAVE.back]]), fromPlan(north), stone[1], stone[0]],
    [plan([tip, [EAVE.step, EAVE.back], [EAVE.e, EAVE.back], end]), fromPlan(north), stone[1], stone[0]],
    [plan([tip, end, [EAVE.e, EAVE.court], [EAVE.wing, EAVE.court]]), fromPlan(south), stone[1], stone[0]],
    [plan([tip, [EAVE.wing, EAVE.court], [EAVE.wing, EAVE.s], s0]), fromPlan(south), stone[1], stone[0]],
  ], uv, { fascia: OLD, timber: OLD });

  // Logs that hold the snow, on their iron hooks.
  const log = (a, b, seed) => {
    const p = [...at(...a)], q = [...at(...b)], n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.4)), lift = 0.105;
    beam("timber", [p[0], roofAt(...a) + lift, p[1]], [q[0], roofAt(...b) + lift, q[1]], 0.062, color(0x8f8c78).multiplyScalar(jitter(seed)), true);
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, u = mix(a[0], b[0], t), v = mix(a[1], b[1], t), [x, z] = at(u, v), y = roofAt(u, v); box("paint", x, y + lift, z, 0.05, 0.15, 0.15, TURN_YAW, 0x4b4642); }
  };
  log([-0.57, 0.95], [-0.57, 7.55], 1);
  log([-0.57, 8.15], [-0.57, 14.7], 2);
  log([2.42, 7.6], [2.42, 11.9], 3);
  log([0.4, 16.2], [7.6, 16.25], 4);
  log([5.9, 12.15], [12.9, 12.15], 5);
  log([2.3, 0.35], [12.3, 0.4], 6);
  log([5.2, 3.5], [12.7, 3.55], 7);

  // Zinc gutters, downpipes at the corners.
  const gutter = (a, b, out) => { const [p, q] = [a, b].map(([u, v]) => [u + out[0] * 0.05, v + out[1] * 0.05]); beam("paint", put(p, roofAt(...a) - 0.12), put(q, roofAt(...b) - 0.12), 0.065, PIPE, true); };
  gutter([EAVE.w, HIP], [EAVE.w, EAVE.s], [-1, 0]);
  gutter([EAVE.w, EAVE.n], [EAVE.step, EAVE.n], [0, -1]);
  gutter([EAVE.step, EAVE.back], [EAVE.e, EAVE.back], [0, -1]);
  gutter([EAVE.wing, EAVE.court], [EAVE.e, EAVE.court], [0, 1]);
  gutter([EAVE.w, EAVE.s], [EAVE.wing, EAVE.s], [0, 1]);
  const down = (list) => { for (let k = 1; k < list.length; k++) beam("paint", list[k - 1], list[k], 0.045, PIPE, true); };
  const eave = west(EAVE.w) - 0.2, low = (u, v) => ground(...at(u, v)) + 0.02;
  down([put([EAVE.w - 0.02, HIP + 0.12], eave), put([WALL.w - 0.07, HIP - 0.2], eave - 0.45), put([WALL.w - 0.07, HIP - 0.2], low(WALL.w - 0.2, HIP - 0.2))]);
  down([put([EAVE.w - 0.02, 16.4], eave), put([WALL.w - 0.07, 16.4], eave - 0.45), put([WALL.w - 0.07, 16.4], low(WALL.w - 0.2, 16.4))]);
  roofWindow(at, -0.2, 8.6, roofAt, 0.98, 0.62);

  // Chimneys: white shaft, vents of red bricks, two slabs of stone set as a ridge.
  for (const [u, v, wide, deep, height] of [[2.8, 1.45, 0.62, 0.62, 77.35], [2.25, 7.0, 0.78, 0.7, 78.2], [5.35, 10.05, 0.95, 0.66, 79.5], [2.1, 12.5, 0.7, 0.62, 78.05]]) {
    const [x, z] = at(u, v), low = Math.min(...[-1, 1].flatMap((a) => [-1, 1].map((b) => roofAt(u + (a * wide) / 2, v + (b * deep) / 2)))) - 0.12;
    box("plaster", x, (low + height) / 2, z, wide, height - low, deep, TURN_YAW, 0xcfccc4);
    box("paint", x, roofAt(u, v) + 0.02, z, wide + 0.09, 0.22, deep + 0.09, TURN_YAW, 0x7b8285);
    box("paint", x, height + 0.11, z, wide * 0.62, 0.22, deep * 0.6, TURN_YAW, 0x231f1d);
    for (const a of [-1, -0.34, 0.34, 1]) for (const b of [-1, 1]) { const [bx, bz] = at(u + (a * (wide - 0.12)) / 2, v + (b * (deep - 0.1)) / 2); box("paint", bx, height + 0.11, bz, 0.11, 0.22, 0.1, TURN_YAW, 0x9a4a30); }
    for (const b of [-1, 1]) { const [bx, bz] = at(u + (b * (wide - 0.1)) / 2, v); box("paint", bx, height + 0.11, bz, 0.1, 0.22, 0.11, TURN_YAW, 0x9a4a30); }
    const { batches } = getBuildingContext(), a = wide / 2 + 0.1, b = deep / 2 + 0.12, base = height + 0.22, peak = base + 0.2, P = (du, dv, y) => put([u + du, v + dv], y);
    for (const s of [-1, 1]) {
      const list = [P(-a, s * b, base), P(a, s * b, base), P(a, 0, peak), P(-a, 0, peak)], under = list.map(([px, y, pz]) => [px, y - 0.035, pz]), shade = color(0x7d8288);
      batches.rock.quad(...(s > 0 ? list : list.slice().reverse()), shade);
      batches.rock.quad(...(s > 0 ? under.slice().reverse() : under), shade);
      for (const [i, j] of [[0, 1], [1, 2], [3, 0]]) { const edge = [under[i], under[j], list[j], list[i]]; batches.rock.quad(...(s > 0 ? edge : edge.slice().reverse()), shade); }
    }
  }
}

/** Front on the lane: three rows of small windows, the red frame of the old stable door. */
function lane() {
  const e = wallOf([WALL.w, WALL.n], [WALL.w, WALL.s], -1), p = (v) => v - WALL.n, top = (u) => roofAt(WALL.w, u + WALL.n) - SLAB;
  const rows = { attic: [1.57, 4.46, 7.88, 10.58, 14.1].map((v) => window(p(v), 74.05)), first: [1.55, 4.45, 7.83, 10.55, 14.06].map((v) => window(p(v), 71.15)), low: [7.72, 10.5, 14.05].map((v) => window(p(v), 68.2, 0.6, 1.0)) };
  const small = window(p(1.37), 68.15, 0.52, 0.9), gate = { u0: p(2.55), u1: p(4.92), y0: 67.02, y1: 68.98, depth: 0.2, reveal: color(0x8f4636), solid: true };
  pierceWall(e, "roughcast", { low: foot(e), high: top, openings: [...rows.attic, ...rows.first, ...rows.low, small, gate], shade: RENDER });
  for (const o of rows.attic) closing(e, o, -1);
  for (const [k, o] of rows.first.entries()) closing(e, o, k === 3 ? 0 : -1);
  for (const o of rows.low) closing(e, o, -1);
  closing(e, small, 0);
  // Stable door: two leaves of old boards in a frame painted red.
  const { u0, u1, y0, y1 } = gate, w = u1 - u0;
  for (const s of [-1, 1]) fixtureBox(e, "paint", (u0 + u1) / 2 + s * (w / 2 - 0.07), (y0 + y1) / 2, -0.06, 0.14, y1 - y0, 0.12, 0x8f4636);
  fixtureBox(e, "paint", (u0 + u1) / 2, y1 - 0.07, -0.06, w - 0.28, 0.14, 0.12, 0x8f4636);
  const n = 16, a = u0 + 0.14, wide = (w - 0.28) / n;
  fixtureBox(e, "paint", (u0 + u1) / 2, (y0 + y1) / 2, -0.17, w - 0.1, y1 - y0 - 0.06, 0.02, 0x1d1a18);
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", a + (k + 0.5) * wide, (y0 + y1) / 2 - 0.06, -0.13, wide - (k === n / 2 || k === n / 2 - 1 ? 0.016 : 0.006), y1 - y0 - 0.18, 0.03, color(0x5e3e2f).multiplyScalar(jitter(k, 0.3)));
  for (const s of [-1, 1]) for (const y of [y0 + 0.35, y1 - 0.45]) fixtureBox(e, "paint", (u0 + u1) / 2 + s * (w / 2 - 0.44), y, -0.11, 0.6, 0.05, 0.012, 0x2b2725);
  // White lattice for the climbers, between the two lower rows.
  const lattice = (v0, v1, y0, y1) => {
    const step = 0.27, wide = v1 - v0, high = y1 - y0;
    for (let s = -high; s < wide; s += step) for (const m of [1, -1]) {
      const lo = Math.max(0, s), hi = Math.min(wide, s + high);
      if (hi - lo < 0.06) continue;
      const q = (t) => [p(m > 0 ? v0 + t : v1 - t), y0 + (t - s)];
      lath("paint", e.at(...q(lo), m > 0 ? 0.012 : 0.022), e.at(...q(hi), m > 0 ? 0.012 : 0.022), 0.022, 0.008, 0xb9b6ac);
    }
  };
  lattice(5.3, 7.6, 68.95, 69.6);
  lattice(8.6, 10.4, 68.5, 69.6);
  lattice(11.3, 13.2, 67.3, 69.5);
  // Vine over the small window, weeping shrub beside the garage, rose, tall creeper at the corner of the terrace.
  const mass = (u, foot, limbs, tones, spread, seed) => climber(e, limbs.map((limb) => [[p(u), foot], ...limb.map(([a, y]) => [p(u + a), y])]), { tones, spread, seed, size: 0.13, perMetre: 95 });
  mass(0.1, 66.9, [[[0.05, 68.6], [0.6, 69.5], [2.1, 69.6]], [[-0.05, 69.0], [0.9, 69.3]], [[0.1, 68.2], [0.3, 69.2], [1.5, 69.45]]], [0x6d8440, 0x93793f, 0x8a4f35], 0.42, 11);
  mass(5.7, 66.9, [[[0, 68.2], [-0.25, 69.2]], [[0.1, 68.6], [0.25, 69.5]], [[-0.45, 67.7], [-0.4, 68.7]], [[0.45, 67.6], [0.5, 68.8]], [[0.15, 67.6], [0.1, 69.0]]], [0x5f7a3c, 0x6f8a44, 0x7c9148], 0.55, 23);
  mass(9.15, 66.9, [[[0, 68.0], [-0.2, 69.0]], [[0.3, 67.8], [0.35, 68.7]], [[-0.3, 67.6], [-0.1, 68.4]]], [0x6d8440, 0x86994c, 0xa08a48], 0.45, 37);
  mass(15.3, 66.9, [[[0.1, 68.9], [-0.4, 69.9]], [[0.5, 68.3], [0.55, 69.6]], [[-0.5, 68.2], [-0.9, 69.4], [-1.6, 69.8]], [[-0.2, 68.0], [0.1, 69.7]], [[0.3, 67.8], [0.2, 69.2]], [[-0.8, 67.6], [-1.0, 68.6]]], [0x5f7a3c, 0x7c9148, 0x93793f], 0.6, 51);
}

/** Front on the churchyard: the entrance in its recess of stone, three windows, the lantern. */
function churchyard() {
  const e = wallOf([WALL.w, WALL.n], [WALL.step, WALL.n], 1), p = (u) => u - WALL.w, top = (u) => roofAt(u + WALL.w, WALL.n) - SLAB, step = Math.max(...[4.6, 5.6].map((u) => ground(...at(u, WALL.n - 0.4)))) + 0.05;
  const holes = [0.47, 2.8, 5.13].map((u) => ({ ...window(p(u), 74.1, 0.58, 1.14), band: 0.09, bandShade: color(0xd8d3c6) })), entry = { u0: p(4.72), u1: p(5.56), y0: step, y1: step + 2.02, arch: "flat", rise: 0.3, depth: 0.3, reveal: color(0x9d988c), solid: true };
  // Since 2024 the stones show in an ochre pointing, dressed grey ones at the corner; the lane keeps its white render.
  pierceWall(e, "limed", { from: 0, to: 0.42, low: foot(e), high: top, shade: color(0xb3ab99) });
  pierceWall(e, "limed", { from: 0.42, low: foot(e), high: top, openings: [...holes, entry], shade: color(0xe8d6b0) });
  for (const o of holes) closing(e, o, 1);
  const { u0, u1, y0, y1 } = entry, mid = (u0 + u1) / 2;
  wallQuad(e, "aged", [[u0, y0, 0], [u1, y0, 0], [u1, y0, -0.3], [u0, y0, -0.3]], [mid, y0 + 1, -0.1], color(0xa7a397));
  wallQuad(e, "timber", [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map((q) => [...q, -0.29]), [mid, y0 + 1, 1], color(0x33261f));
  fixtureBox(e, "timber", mid, y0 + 0.86, -0.255, u1 - u0 - 0.03, 1.7, 0.04, 0x4a3529);
  for (const y of [0.5, 1.3]) fixtureBox(e, "timber", mid, y0 + y, -0.23, u1 - u0 - 0.24, 0.6, 0.02, 0x5a4132);
  fixtureBox(e, "paint", u1 - 0.12, y0 + 0.95, -0.21, 0.03, 0.14, 0.03, 0x8a7a55);
  // Flagstone before the door.
  const [fx, fz] = at(5.14, WALL.n - 0.52);
  box("aged", fx, y0 - 0.14, fz, 1.5, 0.24, 1.0, TURN_YAW, 0xa7a397);
  // Lantern, small notice frame, white meter box and its duct.
  const lamp = p(4.42);
  beam("paint", e.at(lamp, y0 + 1.66, 0), e.at(lamp, y0 + 1.66, 0.2), 0.011, 0x2c2927, true);
  const [lx, , lz] = e.at(lamp, 0, 0.2);
  profile(lx, y0 + 1.2, lz, [[0.03, 0], [0.075, 0.02]], 0, "paint", 0x2c2927, 4);
  profile(lx, y0 + 1.22, lz, [[0.07, 0], [0.115, 0.27]], 0, "glass", 0x9aa0a0, 4);
  profile(lx, y0 + 1.49, lz, [[0.15, 0], [0.07, 0.09], [0.03, 0.12], [0.012, 0.17]], 0, "paint", 0x2c2927, 4);
  fixtureBox(e, "timber", p(4.2), y0 + 1.42, 0.015, 0.16, 0.3, 0.03, 0x5e4a35);
  fixtureBox(e, "paint", p(0.15), y0 + 1.15, 0.03, 0.11, 0.13, 0.05, 0xc5c4be);
  beam("paint", e.at(p(0.15), y0 + 1.08, 0.015), e.at(p(0.15), y0 - 0.1, 0.015), 0.012, 0x3b3835, true);
  // Eave carried by a new beam on three old posts and their braces; firewood against the wall, long trough of boards.
  const line = EAVE.n + 0.12, under = (u) => roofAt(u, line) - 0.17, timber = (a, b, w, tone, material = "timber") => beam(material, put(a, a[2]), put(b, b[2]), w, tone);
  beam("freshTimber", put([EAVE.w + 0.1, line], under(EAVE.w + 0.1) - 0.09), put([EAVE.step, line], under(EAVE.step) - 0.09), 0.14, 0xc88a52, false, 0.18);
  for (const [k, u] of [-0.62, 3.72, 7.3].entries()) {
    const low = ground(...at(u, line)), high = under(u) - 0.18, [x, z] = at(u, line);
    box("timber", x, (low + high) / 2 - 0.06, z, 0.17, high - low + 0.12, 0.17, TURN_YAW, 0xa3937f);
    box("aged", x, low + 0.02, z, 0.32, 0.18, 0.32, TURN_YAW, 0x9d9a90);
    for (const s of [-1, 1]) if ((k > 0 || s > 0) && (k < 2 || s < 0)) timber([u + s * 0.08, line, high - 0.95], [u + s * 0.98, line, under(u + s * 0.98) - 0.18], 0.1, 0x9b8a75);
  }
  logPile(e, p(2.62), p(3.5), (u) => ground(...at(u + WALL.w, WALL.n - 0.3)) - 0.02, () => 70.44, 0.42, 51);
  const trough = [0.0, 2.1], stand = Math.max(...trough.map((u) => ground(...at(u, WALL.n - 0.35)))), [tx, tz] = at((trough[0] + trough[1]) / 2, WALL.n - 0.33);
  box("timber", tx, stand + 0.22, tz, trough[1] - trough[0], 0.62, 0.4, TURN_YAW, 0x5b5348);
  box("dirt", tx, stand + 0.52, tz, trough[1] - trough[0] - 0.08, 0.04, 0.32, TURN_YAW, 0x6b5a45);
  for (let k = 0; k < 6; k++) { const [px, pz] = at(0.2 + k * 0.34, WALL.n - 0.33); plantFlower(k % 3 ? "greens" : "mum", px, stand + 0.54, pz, { size: 0.75, yaw: k * 1.9, tints: [0xb4501c, 0xd89a3c], seed: k }); }
  // Return of the wall and the part behind it.
  const back = wallOf([WALL.step, WALL.n], [WALL.step, WALL.back], 1), rear = wallOf([WALL.step, WALL.back], [WALL.e, WALL.back], 1);
  pierceWall(back, "roughcast", { low: foot(back), high: (u) => roofAt(WALL.step, u + WALL.n) - SLAB, shade: RENDER });
  const o = window(2.3, 73.95);
  pierceWall(rear, "roughcast", { low: foot(rear), high: (u) => roofAt(u + WALL.step, WALL.back) - SLAB, openings: [o], shade: RENDER });
  closing(rear, o, 1);
}

/** Fronts on the terrace and the gable to the bank. */
function court() {
  const gable = wallOf([WALL.e, WALL.back], [WALL.e, WALL.court], 1), main = wallOf([WALL.wing, WALL.court], [WALL.e, WALL.court], -1), side = wallOf([WALL.wing, WALL.court], [WALL.wing, WALL.s], 1), end = wallOf([WALL.w, WALL.s], [WALL.wing, WALL.s], -1);
  const at0 = () => TERRACE - 0.3, ridge = 8.25 - WALL.back, attic = { u0: ridge - 0.35, u1: ridge + 0.35, y0: 76.2, y1: 77.2, depth: 0.22, reveal: REVEAL };
  const entry = (u, w = 0.95, h = 2.12) => ({ u0: u, u1: u + w, y0: TERRACE + 0.02, y1: TERRACE + h, depth: 0.22, reveal: REVEAL, solid: true });
  const set = [
    [gable, foot(gable), (u) => roofAt(WALL.e, u + WALL.back), [attic, window(5.2, 74.0, 0.8), window(9.6, 74.0, 0.8), entry(8.0)], [ridge]],
    [main, at0, (u) => roofAt(u + WALL.wing, WALL.court), [window(0.95, 73.95, 0.8), window(3.35, 73.95, 0.8), entry(0.9, 1.3), window(3.35, 71.75, 0.8)], []],
    [side, at0, (u) => roofAt(WALL.wing, u + WALL.court), [window(1.5, 73.9, 0.7)], []],
    [end, (u) => (u < 1.4 ? foot(end)(u) : TERRACE - 0.3), (u) => roofAt(u + WALL.w, WALL.s), [window(2.0, 73.95, 0.7), window(5.6, 73.95, 0.7), entry(1.9), window(5.6, 71.75, 0.7)], []],
  ];
  for (const [e, low, top, openings, cuts] of set) {
    pierceWall(e, "roughcast", { low, high: (u) => top(u) - SLAB, openings, cuts, shade: RENDER });
    for (const o of openings) {
      if (!o.solid) { closing(e, o, o === attic ? 0 : 1); continue; }
      const inner = { ...e, at: (u, y, d) => e.at(u, y, d - o.depth) };
      wallQuad(e, "aged", [[o.u0, o.y0, 0], [o.u1, o.y0, 0], [o.u1, o.y0, -o.depth], [o.u0, o.y0, -o.depth]], [(o.u0 + o.u1) / 2, o.y0 + 1, -0.1], color(0xa7a397));
      door(inner, o.u0, o.u1, o.y0, o.y1, { glazed: true, shade: FRAME });
    }
  }
}

/** Terrace of flagstones over the garages, their fronts of stone on the lane, their roof along the edge. */
function terrace() {
  const { batches } = getBuildingContext(), stone = color(0xa4a5a3), pale = color(0xb3a896);
  crazyPaving(PAVING.map((p) => at(...p)), TERRACE, { tones: [0xb9a27c, 0xb29a78, 0xc0ab88, 0xb8935f, 0xab9c84, 0xbd9f6e, 0xb5a78f], mortar: 0xb3a78f, seed: 30 });
  // Low edge of stones towards the meadow and the bank.
  const rim = PAVING.slice(1, 10);
  for (let k = 1; k < rim.length; k++) {
    const e = wallOf(rim[k - 1], rim[k], -1), out = e.at(e.len / 2, 0, 0.3), inside = local(out[0], out[2]), away = Math.hypot(inside[0] - 7.5, inside[1] - 22) > Math.hypot(...[0, 1].map((i) => (rim[k - 1][i] + rim[k][i]) / 2 - [7.5, 22][i])) ? e : wallOf(rim[k - 1], rim[k], 1);
    facadePanel(away, "stone", 0, away.len, TERRACE - 0.75, TERRACE - 0.75, TERRACE, TERRACE, pale);
  }
  // Front on the lane.
  const front = wallOf([-1.85, WALL.s + 0.02], [-1.85, 30.75], -1), p = (v) => v - WALL.s - 0.02, eave = strip(-1.85) - 0.1;
  const bays = [[17.75, 20.95, 69.5], [21.7, 24.88, 69.35]].map(([a, b, y]) => ({ u0: p(a), u1: p(b), y0: GARAGE, y1: y, depth: 0.45, reveal: stone, solid: true }));
  const store = { u0: p(25.75), u1: p(26.45), y0: 67.85, y1: 68.8, depth: 0.3, reveal: stone };
  pierceWall(front, "stone", { low: foot(front), high: eave, openings: [...bays, store], shade: stone });
  casement(front, store, { columns: 1, rows: 1, shade: 0x5d4636, pane: 0x2f3538 });
  leaf(front, store.u1 + 0.05, store.u1 + 0.75, store.y0, store.y1, 0x8f5a3c, { hinge: -1 });
  // Room of the garages.
  const { u0, u1, v0, v1 } = VAULT, inner = -1.4, high = 69.62, tone = color(0xaaa59a), level = (a, b, y) => put([a, b], y);
  batches.plaster.quad(level(inner, v0, high), level(inner, v1, high), level(u1, v1, high), level(u1, v0, high), tone);
  batches.plaster.quad(level(inner, v0, high), level(u1, v0, high), level(u1, v1, high), level(inner, v1, high), tone);
  polygonSurface([[u0 - 0.35, v0], [u0 - 0.35, v1], [u1, v1], [u1, v0]].map((q) => at(...q)), batches.plaster, color(0xa8a499), () => GARAGE);
  for (const [a, b, orient] of [[[u1, v0], [u1, v1], -1], [[inner, v0], [u1, v0], -1], [[inner, v1], [u1, v1], 1]]) { const e = wallOf(a, b, orient); facadePanel(e, "plaster", 0, e.len, GARAGE - 0.05, GARAGE - 0.05, high, high, tone); }
  // Roof along the edge: stone slabs, then black panels in folded sheet; the wall under its ridge on the terrace.
  const uv = ([x, , z]) => { const [u, v] = local(x, z); return [v * 0.44, u * 0.44]; }, piece = (a, b) => [[STRIP.w, a], [STRIP.e, a], [STRIP.e, b], [STRIP.w, b]].map((q) => at(...q));
  roofing([[piece(STRIP.joint, STRIP.to), fromPlan(strip), "slate", 0x5d6468], [piece(STRIP.from, STRIP.joint), fromPlan(strip), "tiles", LAUZE]], uv, { fascia: 0x5f666a, timber: OLD, overhang: false });
  const crest = wallOf([STRIP.e - 0.04, WALL.s], [STRIP.e - 0.04, 30.75], 1), close = wallOf([-1.85, 30.75], [STRIP.e - 0.04, 30.75], -1);
  pierceWall(crest, "stone", { low: () => TERRACE - 0.2, high: strip(STRIP.e) - 0.1, shade: stone });
  pierceWall(close, "stone", { low: foot(close), high: (u) => strip(u - 1.85) - 0.1, shade: stone });
}

/** Sliding cover of the pool: white frames, clouded panels, each length a little lower than the one before. */
function pool() {
  const { batches } = getBuildingContext(), [a, b, v0, v1] = [1.15, 11.8, 23.95, 28.8], n = 5, white = color(0xc6c7c3);
  for (let k = 0; k < n; k++) {
    const [u0, u1] = [mix(a, b, k / n), mix(a, b, (k + 1) / n)], drop = 0.035 * k, line = [[v0 + drop, TERRACE], [v0 + drop + 0.12, TERRACE + 0.42 - drop], [v0 + 1.25, TERRACE + 0.72 - drop], [v1 - 1.25, TERRACE + 0.72 - drop], [v1 - drop - 0.12, TERRACE + 0.42 - drop], [v1 - drop, TERRACE]];
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [line[i - 1], line[i]];
      batches.paint.quad(put([u0, p[0]], p[1]), put([u0, q[0]], q[1]), put([u1, q[0]], q[1]), put([u1, p[0]], p[1]), color(0x9fb3ba).multiplyScalar(0.94 + 0.03 * ((k + i) % 3)));
      for (const u of k === n - 1 ? [u0, u1 - 0.03] : [u0]) lath("paint", put([u + 0.03, p[0]], p[1] + 0.02), put([u + 0.03, q[0]], q[1] + 0.02), 0.06, 0.05, white);
      if (i < line.length - 1) lath("paint", put([u0, q[0]], q[1] + 0.015), put([u1, q[0]], q[1] + 0.015), 0.04, 0.03, white);
    }
    if (k === 0 || k === n - 1) for (let i = 2; i < line.length - 1; i++) {
      const tri = [line[0], line[i - 1], line[i]].map(([v, y]) => put([k ? u1 : u0, v], y)), last = [line[0], line[i], line[i + 1]].map(([v, y]) => put([k ? u1 : u0, v], y));
      for (const t of i === line.length - 2 ? [tri, last] : [tri]) batches.paint.tri(...(k ? t : t.slice().reverse()), color(0x93a7ae), [[0, 0], [1, 0], [1, 1]]);
    }
  }
  for (const v of [v0 - 0.06, v1 + 0.06]) lath("paint", put([a - 0.1, v], TERRACE + 0.012), put([b + 2.6, v], TERRACE + 0.012), 0.07, 0.024, 0xb4b5b0);
}

/** Lean-to of stone slabs behind the house, open woodshed under the bank. */
function outbuildings() {
  const stone = color(0xa5a39d), plan = (list) => list.map((q) => at(...q)), uv = ([x, , z]) => { const [u, v] = local(x, z); return [u * 0.44, v * 0.44]; };
  roofing([[plan([[WALL.e, 0.05], [17.35, 0.05], [17.35, 4.5], [WALL.e, 4.5]]), fromPlan(annex), "tiles", LAUZE]], uv, { fascia: OLD, timber: OLD, overhang: false });
  const n = wallOf([WALL.e, 0.3], [17.1, 0.3], 1), e = wallOf([17.1, 0.3], [17.1, 4.3], 1), s = wallOf([WALL.e, 4.3], [17.1, 4.3], -1);
  const gate = { u0: 1.1, u1: 2.05, y0: TERRACE + 0.02, y1: 71.9, depth: 0.25, reveal: color(0xa9a294), solid: true };
  pierceWall(n, "stone", { low: foot(n), high: annex(0, 0.3) - 0.1, shade: stone });
  pierceWall(e, "stone", { low: foot(e), high: (u) => annex(0, u + 0.3) - 0.1, shade: stone });
  pierceWall(s, "stone", { low: () => TERRACE - 0.3, high: annex(0, 4.3) - 0.1, openings: [gate], shade: stone });
  const boards = 8;
  for (let k = 0; k < boards; k++) fixtureBox(s, "timber", mix(gate.u0, gate.u1, (k + 0.5) / boards), (gate.y0 + gate.y1) / 2, -0.2, (gate.u1 - gate.u0) / boards - 0.004, gate.y1 - gate.y0 - 0.02, 0.035, color(0x6a4d3b).multiplyScalar(jitter(k, 0.3)));
  wallQuad(s, "paint", [[gate.u0, gate.y0], [gate.u1, gate.y0], [gate.u1, gate.y1], [gate.u0, gate.y1]].map((q) => [...q, -0.235]), [1.5, 71, 1], color(0x1d1a18));
  // Woodshed: back wall in the bank, posts on the side of the terrace.
  const [v0, v1] = [5.0, 13.1];
  roofing([[plan([[15.85, v0], [20.35, v0], [20.35, v1], [15.85, v1]]), fromPlan(shed), "tiles", LAUZE]], uv, { fascia: OLD, timber: OLD });
  const rear = wallOf([20.0, v0 + 0.25], [20.0, v1 - 0.25], -1), outer = wallOf([20.02, v0 + 0.25], [20.02, v1 - 0.25], 1), ends = [[v0 + 0.25, 1], [v1 - 0.25, -1]];
  pierceWall(rear, "stone", { low: () => TERRACE - 0.2, high: shed(20) - 0.1, shade: stone });
  pierceWall(outer, "stone", { low: foot(outer), high: shed(20) - 0.1, shade: stone });
  for (const [v, orient] of ends) for (const o of [orient, -orient]) { const w = wallOf([16.6, v + 0.01 * o], [20.0, v + 0.01 * o], o); pierceWall(w, "stone", { low: o === orient ? foot(w) : () => TERRACE - 0.2, high: (u) => shed(16.6 + u) - 0.1, shade: stone }); }
  polygonSurface(plan([[15.95, v0 + 0.25], [15.95, v1 - 0.25], [20.0, v1 - 0.25], [20.0, v0 + 0.25]]), getBuildingContext().batches.plaster, color(0xa39d90), () => TERRACE);
  for (const v of [v0 + 0.3, 7.75, 10.35, v1 - 0.3]) lath("timber", put([16.15, v], TERRACE), put([16.15, v], shed(16.15) - 0.3), 0.16, 0.16, 0x7a5f4b);
  lath("timber", put([16.15, v0], shed(16.15) - 0.24), put([16.15, v1], shed(16.15) - 0.24), 0.16, 0.2, 0x715643);
  logPile(rear, 0.4, 4.6, () => TERRACE, (u) => TERRACE + 1.45 + 0.08 * Math.sin(u * 3.1), 0.5, 47);
}

/** The dry stones at the foot of the bank, level with the soil they hold. */
function meadowWall() {
  const ends = [MEADOW_WALL[0], MEADOW_WALL.at(-1)], near = (x, z) => Math.min(...ends.map((p) => Math.hypot(x - p[0], z - p[1])));
  rubbleWall(MEADOW_WALL, { width: 0.5, shade: 0xb9ad94, cap: 0xaaa08a, seed: 49, topAt: (x, z) => ground(x - 0.6, z) + 0.12 + 0.55 * Math.min(1, near(x, z) / 1.8) });
}

export function addPresbytery() {
  roofs();
  lane();
  churchyard();
  court();
  terrace();
  pool();
  outbuildings();
  meadowWall();
}
