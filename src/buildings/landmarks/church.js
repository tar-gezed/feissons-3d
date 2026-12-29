// Church of Saint-Maurice. Roof slopes, eaves and tower fitted on the IGN LiDAR HD (3 cm); façades, belfry, dome and stair measured on the
// Facim panoramas of the forecourt and of the air, solved together on the corners of the building (5 to 10 cm); north side on the panoramas
// 8mpWlK and BGK_W6 (October 2024). Local frame: u from the front to the chancel, v from the axis of the nave to the south.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { meterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { flight, roofing } from "../houseKit.js";
import { jitter, lath } from "../joinery.js";
import { headOf, pierceWall, wallQuad } from "../openings.js";
import { ball, beam, box, facadePanel, fixtureBox, plank, profile, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { signBoard } from "../signBoards.js";

const COS = 0.9146, SIN = -0.4044, YAW = -Math.atan2(SIN, COS);
const at = (u, v) => [255 + COS * u - SIN * v, 80 + SIN * u + COS * v], up = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; };

/** Walls: front, north and south of the nave, its east end, north, south and east of the chancel; tower; sacristy. */
const FRONT = 0.95, NORTH = -5.25, SOUTH = 7.86, NAVE = 15.3, CHOIR = [-3.05, 5.89], END = 21.25;
const TOWER = { u0: 14.6, u1: 19.55, v0: 5.5, v1: 10.45 }, AXIS = [17.075, 7.975], SACRISTY = [22.8, 10.2];
/** Roof: verge, ridge, eaves; the hip of the chancel. */
const VERGE = -1.0, RIDGE = 1.42, EAVES = [-6.3, 9.1], CHOIR_EAVES = [-3.8, 6.45], TAIL = 23.35, APEX = 18.85;
const south = (u, v) => 82.19 - 0.0037 * u - 0.3961 * v, north = (u, v) => 81.06 - 0.0026 * u + 0.3998 * v, hip = (u) => 89.2 - 0.405 * u;
const roofAt = (u, v) => Math.min(south(u, v), north(u, v), hip(u)), lean = (v) => 76.2 - 0.4 * (v - 8);
/** Springing of the belfry, its opening, the edge of the dome. */
const BELFRY = 82.95, SILL = 83.6, CROWN = 86.2, DOME = 87.93;

const WHITE = color(0xc1bbae), BEIGE = color(0xe8ddc4), LIME = color(0xe9ebdc), BASE = color(0xe3e1d8), STONE = color(0xb5b3ac);
const RED = color(0x8c675c), RED_DARK = color(0x4d322c), OCHRE = color(0x8f6d3f), GOLD = color(0xbf8d40), OAK = 0x8a6547, OLD = 0x7d5f49, IRON = 0x2f2c2b, PIPE = 0x43352e, SHEET = 0xa5b1bd, FOLD = 0x666e76, VERGE_SHEET = 0xa8a596, DARK = color(0x1d1b1a);

/** How far the north wall stands out at the level `y`: one slope from the eave to the ground, shared by both its corners. */
const batter = (y) => (78.86 - y) * 0.0448;
const foot = (e, d = 0.15) => (u) => { const [x, , z] = e.at(u, 0, d); return ground(x, z) - 0.3; };

/** Quad turned away from the axis `middle` of the tower. */
function outward(batch, points, middle, shade, uv = [[0, 0], [1, 0], [1, 1], [0, 1]]) {
  const [a, b, c] = points, p = b.map((v, k) => v - a[k]), q = c.map((v, k) => v - a[k]);
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const turned = n[0] * (a[0] + c[0] - 2 * middle[0]) + n[1] * 0.02 + n[2] * (a[2] + c[2] - 2 * middle[1]) > 0;
  batch.quad(...(turned ? points : points.slice().reverse()), shade, turned ? uv : uv.slice().reverse());
}

/** Skin of `sides` equal faces round the tower, from its levels [radius of the corners, height]. */
function shell(levels, sides, material, shade, turn = 0) {
  const { batches } = getBuildingContext(), middle = at(...AXIS), batch = batches[material];
  const corner = ([r, y], k) => { const a = turn + (2 * Math.PI * k) / sides; return up(AXIS[0] + r * Math.cos(a), AXIS[1] + r * Math.sin(a), y); };
  for (let i = 1; i < levels.length; i++) for (let k = 0; k < sides; k++) {
    const [p, q] = [levels[i - 1], levels[i]], wide = 2 * p[0] * Math.sin(Math.PI / sides);
    outward(batch, [corner(p, k), corner(p, k + 1), corner(q, k + 1), corner(q, k)], middle, shade, [[0, p[1] * 0.39], [wide * 0.44, p[1] * 0.39], [wide * 0.44, q[1] * 0.39], [0, q[1] * 0.39]]);
  }
}
const SQUARE = Math.SQRT2;

/** Smooth line through the points [a, b], `steps` pieces between two of them. */
function curve(points, steps) {
  const out = [points[0]];
  for (let i = 1; i < points.length; i++) {
    const [p, a, b, q] = [points[Math.max(0, i - 2)], points[i - 1], points[i], points[Math.min(points.length - 1, i + 1)]];
    for (let k = 1; k <= steps; k++) {
      const t = k / steps, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((n) => 0.5 * (2 * a[n] + (b[n] - p[n]) * t + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * t2 + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * t3)));
    }
  }
  return out;
}

/** Leaded light at the back of its opening. */
const leaded = (e, hole, name, depth) => signBoard(name, e, (hole.u0 + hole.u1) / 2, (hole.y0 + hole.y1) / 2, depth);

/** Board lying in a doorway, its ends cut on `half(y)`, the half width of the arch. */
function doorBoard(e, a, b, y0, y1, depth, shade) {
  const { timber } = getBuildingContext().batches, corners = [[a(y0), y0], [b(y0), y0], [b(y1), y1], [a(y1), y1]], turn = e.along[0] * e.normal[1] - e.along[1] * e.normal[0] > 0, square = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const quad = (list) => timber.quad(...(turn ? list : list.slice().reverse()), shade, square);
  quad(corners.map(([u, y]) => e.at(u, y, depth)));
  quad([corners[3], corners[2]].flatMap(([u, y], k) => (k ? [e.at(u, y, depth - 0.03), e.at(corners[3][0], y, depth - 0.03)] : [e.at(u, y, depth), e.at(corners[2][0], y, depth)])));
}

function front() {
  const e = segment(at(FRONT, NORTH), at(FRONT, SOUTH), -1), f = (v) => v - NORTH, top = (u) => roofAt(FRONT, u + NORTH) - 0.11, low = foot(e), joint = (u) => 70.62 - 0.009 * u;
  // Triple window, niche and door: their surrounds are cut in the render, level with it.
  const arch = (c, r, y) => (v) => (Math.abs(v - c) > r ? -99 : y - r + Math.sqrt(Math.max(0, r * r - (v - c) ** 2))), trefoil = [arch(0.465, 0.435, 77.47), arch(1.285, 0.515, 77.76), arch(2.07, 0.43, 77.47)];
  const outline = (a, b, high, n = 44) => Array.from({ length: n + 1 }, (_, k) => { const v = mix(a, b, k / n); return [f(v), high(v)]; });
  const windowTop = (v) => Math.max(...trefoil.map((g) => g(v))), nicheTop = (v) => arch(1.215, 0.485, 75.36)(v) + 0.19 * Math.max(0, 1 - Math.abs(v - 1.215) / 0.17) ** 2;
  // The surround fills its hole exactly: same points on both sides.
  const along = (list) => (u) => { const k = Math.min(list.length - 1, Math.max(1, list.findIndex(([x]) => x >= u - 1e-6))), [a, b] = [list[k - 1], list[k]]; return mix(a[1], b[1], Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0])))); };
  const lights = outline(0.031, 2.499, windowTop), niche = outline(0.731, 1.699, nicheTop, 24);
  const door = { u0: f(0.18), u1: f(2.1), y0: 70.35, y1: 73.17, arch: true, band: 0.2, bandShade: STONE, depth: 0.45, reveal: color(0xc2c0b9), solid: true };
  const vents = [[0.4, 0.75], [1.97, 2.32]].map(([a, b]) => ({ u0: f(a), u1: f(b), y0: 79.5, y1: 80.05, depth: 0.4, reveal: color(0x8d8a84) }));
  const cut = (head, y0) => ({ u0: head[0][0], u1: head.at(-1)[0], y0, y1: Math.max(...head.map((p) => p[1])), arch: head, depth: 0 });
  pierceWall(e, "limed", { from: 0, to: door.u0 - 0.2, low, high: joint, shade: BASE });
  pierceWall(e, "limed", { from: door.u0 - 0.2, to: door.u1 + 0.2, low, high: door.y0, shade: BASE });
  pierceWall(e, "limed", { from: door.u1 + 0.2, low, high: joint, shade: BASE });
  pierceWall(e, "plaster", { low: joint, high: top, openings: [door, cut(lights, 75.5), cut(niche, 73.97), ...vents], shade: WHITE });
  // The north corner spreads towards its foot.
  const wide = 69.0, spread = (a, b) => [[-batter(a), a, 0], [0, a, 0], [0, b, 0], [-batter(b), b, 0]];
  wallQuad(e, "limed", spread(wide, joint(0)), [0, 70, 1], BASE);
  wallQuad(e, "plaster", spread(joint(0), top(0)), [0, 74, 1], WHITE);
  // Lip of the render over the bare base.
  for (const [a, b] of [[-batter(joint(0)), door.u0 - 0.2], [door.u1 + 0.2, e.len]]) lath("plaster", e.at(a, joint(a) + 0.012, 0.005), e.at(b, joint(b) + 0.012, 0.005), 0.045, 0.03, WHITE);
  for (const o of vents) wallQuad(e, "paint", [[o.u0, o.y0], [o.u1, o.y0], [o.u1, o.y1], [o.u0, o.y1]].map((p) => [...p, -o.depth]), [(o.u0 + o.u1) / 2, 79.8, 1], DARK);

  const panes = [[0.18, 0.75, 77.32, "leadedSide"], [0.93, 1.64, 77.61, "leadedMiddle"], [1.8, 2.35, 77.32, "leadedSide"]].map(([a, b, y1, name]) => ({ u0: f(a), u1: f(b), y0: 75.66, y1, arch: true, depth: 0.42, reveal: RED_DARK, name }));
  pierceWall(e, "plaster", { from: lights[0][0], to: lights.at(-1)[0], low: () => 75.5, high: along(lights), cuts: lights.map(([u]) => u), openings: panes, shade: RED });
  for (const o of panes) leaded(e, o, o.name, -o.depth + 0.01);
  const hollow = { u0: f(0.89), u1: f(1.54), y0: 73.97, y1: 75.2, arch: true, depth: 0.42, reveal: OCHRE }, bands = [[73.97, 74.12, GOLD], [74.12, 74.73, RED], [74.73, 74.875, GOLD]];
  for (const [y0, y1, shade] of bands) for (const [a, b] of [[niche[0][0], hollow.u0], [hollow.u1, niche.at(-1)[0]]]) facadePanel(e, "plaster", a, b, y0, y0, y1, y1, shade);
  pierceWall(e, "plaster", { from: niche[0][0], to: niche.at(-1)[0], low: () => 74.875, high: along(niche), cuts: niche.map(([u]) => u), openings: [hollow], shade: RED });
  wallQuad(e, "plaster", [[hollow.u0, hollow.y0], [hollow.u1, hollow.y0], [hollow.u1, hollow.y1], [hollow.u0, hollow.y1]].map((p) => [...p, -hollow.depth]), [f(1.2), 74.5, 1], OCHRE);
  const [bx, by, bz] = e.at(f(1.215), 75.6, 0.02);
  ball("paint", bx, by, bz, 0.03, 0.045, 0.03, 0, GOLD);
  for (const [k, [y, tall, out]] of [[73.945, 0.05, 0.13], [73.9, 0.045, 0.1], [73.855, 0.045, 0.075], [73.81, 0.05, 0.045]].entries()) fixtureBox(e, "paint", f(1.16), y, out / 2, 1.02 - k * 0.03, tall, out, color(0x7c5349).multiplyScalar(k % 2 ? 0.92 : 1.04));
  statue(e, f(1.24));

  // Two leaves of old oak boards nailed across, the wicket in the right one.
  const middle = f(1.14), r = 0.96, spring = door.y1 - r, half = (y) => (y <= spring ? r : Math.sqrt(Math.max(0.0004, r * r - (y - spring) ** 2))), wicket = [f(1.12), f(1.86), 72.12], back = 0.02 - door.depth;
  let k = 0;
  for (let y = door.y0 + 0.02; y < door.y1 - 0.02; k++) {
    const y1 = Math.min(door.y1 - 0.01, y + [0.21, 0.17, 0.24, 0.19][k % 4]), end = Math.abs(y1 - wicket[2]) < 0.1 ? wicket[2] : y1, below = end <= wicket[2] + 0.001;
    const left = (h) => middle - half(h), right = (h) => middle + half(h), edge = (u) => (h) => Math.min(right(h), Math.max(left(h), u));
    const boards = below ? [[left, edge(wicket[0] - 0.035)], [edge(wicket[0] + 0.035), edge(wicket[1] - 0.035)], [edge(wicket[1] + 0.035), right]] : [[left, edge(f(1.47))], [edge(f(1.53)), right]];
    for (const [n, [a, b]] of boards.entries()) {
      if (b(y) - a(y) < 0.03) continue;
      doorBoard(e, a, b, y + 0.004, end - 0.004, back + (below && n === 1 ? 0.012 : 0), color(OAK).multiplyScalar(jitter(k * 3 + n, 0.36)));
      for (const u of [a(end) + 0.05, b(end) - 0.05]) if (b(end) - a(end) > 0.15) fixtureBox(e, "paint", u, (y + end) / 2, back + 0.017, 0.022, 0.022, 0.014, 0x2b2523);
    }
    y = end;
  }
  fixtureBox(e, "paint", middle, (door.y0 + door.y1) / 2, back - 0.05, 2 * r, door.y1 - door.y0, 0.02, 0x241c18);
  for (const u of wicket.slice(0, 2)) fixtureBox(e, "timber", u, (door.y0 + wicket[2]) / 2, back, 0.06, wicket[2] - door.y0, 0.07, OLD);
  fixtureBox(e, "timber", (wicket[0] + wicket[1]) / 2, wicket[2] + 0.03, back, 0.8, 0.06, 0.07, OLD);
  fixtureBox(e, "timber", f(1.5), (wicket[2] + 0.06 + door.y1 - 0.06) / 2, back, 0.055, door.y1 - wicket[2] - 0.14, 0.07, OLD);
  fixtureBox(e, "paint", wicket[0] + 0.1, 71.4, back + 0.05, 0.05, 0.16, 0.04, IRON);
  // Imposts, bases and keystone of the stone surround.
  for (const u of [door.u0 - 0.1, door.u1 + 0.1]) { diamond(e, u, 72.14, 0.23, 0.2); fixtureBox(e, "plaster", u, 70.52, 0.012, 0.22, 0.34, 0.036, STONE); }
  diamond(e, middle, 73.3, 0.17, 0.21);

  sundial(e, "sundialWest", f(7.16), 74.5, [-0.05, 0.36], [0.24, -0.28]);
  fixtureBox(e, "paint", f(2.62), 71.62, 0.01, 0.2, 0.42, 0.02, 0x47463f);
  anchor(e, f(-4.55), 75.2);
  steps(e, f);
  // Two lights let into the asphalt at the foot of the front.
  for (const v of [-3.1, 5.87]) {
    const [x, z] = at(-0.16, v), y = ground(x, z);
    profile(x, y - 0.05, z, [[0.2, 0], [0.2, 0.054], [0.13, 0.057]], 0, "paint", 0x8f8e88, 24);
    profile(x, y - 0.05, z, [[0.13, 0.057], [0.08, 0.06], [0, 0.061]], 0, "glass", 0x9da5a6, 24);
  }
  return e;
}

/** Dressed block cut to a diamond point. */
function diamond(e, u, y, wide, tall) {
  const [a, b] = [wide / 2, tall / 2], ring = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([x, h]) => [u + x, y + h]);
  for (let k = 0; k < 4; k++) {
    const p = ring[k], q = ring[(k + 1) % 4], out = [(p[0] + q[0] - 2 * u) * 4 + u, (p[1] + q[1] - 2 * y) * 4 + y];
    wallQuad(e, "plaster", [[...p, 0], [...q, 0], [...q, 0.03], [...p, 0.03]], [...out, 0.02], STONE);
    wallQuad(e, "plaster", [[...p, 0.03], [...q, 0.03], [u, y, 0.06], [u, y, 0.06]], [u, y, 3], STONE);
  }
}

/** Dial painted on a panel of render; its rod starts at `from` and points to `to`, both from the centre. */
function sundial(e, name, u, y, from, to) {
  signBoard(name, e, u, y, 0.03, { thick: 0.035 });
  const root = e.at(u + from[0], y + from[1], 0.03), tip = e.at(u + to[0], y + to[1], 0.3), mid = root.map((v, k) => mix(v, tip[k], 0.55));
  beam("paint", root, tip, 0.008, IRON, true);
  beam("paint", e.at(u + mix(from[0], to[0], 0.4), y + mix(from[1], to[1], 0.62), 0.03), mid, 0.006, IRON, true);
}

/** Iron tie plate: an upright bar held by its key. */
function anchor(e, u, y, shade = 0x57514c, tall = 0.8) {
  fixtureBox(e, "paint", u, y, 0.02, 0.05, tall, 0.03, shade);
  fixtureBox(e, "paint", u, y, 0.045, 0.13, 0.05, 0.03, shade);
}

/** Saint Maurice on his horse, turned to the lane: plaster figure of 90 cm on its plinth. */
function statue(e, u) {
  const d = -0.17, coat = color(0xe4e2dc), tunic = color(0x9a8d80), steel = color(0xd6d3cb), face = color(0xc9a995), p = (a, y, b = 0) => e.at(u + a, 73.99 + y, d + b);
  const blob = (a, y, b, sx, sy, sz, shade) => { const [x, h, z] = p(a, y, b); ball("paint", x, h, z, sx, sy, sz, e.yaw, shade); };
  const limb = (list, shade) => { for (let k = 1; k < list.length; k++) { const [a, b] = [list[k - 1], list[k]]; beam("paint", p(...a.slice(0, 3)), p(...b.slice(0, 3)), b[3], shade, true); } };
  fixtureBox(e, "paint", u, 74.0, d, 0.5, 0.05, 0.3, 0x9c988f);
  blob(0.02, 0.34, 0, 0.19, 0.095, 0.085, coat);
  blob(-0.13, 0.37, 0.01, 0.09, 0.1, 0.08, coat);
  blob(0.15, 0.36, 0, 0.09, 0.1, 0.082, coat);
  limb([[-0.15, 0.4, 0.01], [-0.2, 0.5, 0.02, 0.055], [-0.215, 0.555, 0.02, 0.045]], coat);
  limb([[-0.2, 0.56, 0.02], [-0.27, 0.48, 0.035, 0.036], [-0.29, 0.445, 0.04, 0.028]], coat);
  for (const s of [-1, 1]) {
    limb([[-0.15, 0.32, s * 0.045], [-0.17, 0.17, s * 0.05, 0.028], [s > 0 ? -0.2 : -0.15, 0.03, s * 0.05, 0.02]], coat);
    limb([[0.16, 0.32, s * 0.045], [0.19, 0.18, s * 0.05, 0.03], [0.17, 0.03, s * 0.05, 0.02]], coat);
    limb([[-0.215, 0.58, 0.02 + s * 0.02], [-0.215, 0.615, 0.02 + s * 0.025, 0.01]], coat);
    limb([[0.0, 0.44, s * 0.07], [-0.05, 0.3, s * 0.115, 0.036], [-0.02, 0.17, s * 0.115, 0.026], [-0.06, 0.15, s * 0.12, 0.022]], tunic);
    limb([[0.0, 0.62, s * 0.08], [-0.03, 0.52, s * 0.12, 0.03], [-0.12, 0.5, s * 0.07, 0.022]], tunic);
  }
  limb([[0.22, 0.4, 0], [0.265, 0.3, 0, 0.03], [0.255, 0.16, 0, 0.022]], coat);
  blob(0.01, 0.46, 0, 0.1, 0.05, 0.09, color(0x7c5a4c));
  blob(0.0, 0.56, 0, 0.068, 0.125, 0.08, tunic);
  blob(-0.01, 0.73, 0.005, 0.042, 0.055, 0.042, face);
  blob(0.0, 0.775, 0.0, 0.055, 0.045, 0.055, steel);
  for (const [a, y, s] of [[-0.02, 0.84, 0.032], [0.025, 0.86, 0.036], [0.055, 0.825, 0.03]]) blob(a, y, 0, s, s, s, steel);
  limb([[-0.12, 0.48, 0.1], [-0.15, 0.86, 0.08, 0.007]], color(0x5f4a35));
  blob(-0.146, 0.8, 0.082, 0.016, 0.026, 0.016, GOLD);
}

/** Three courses of worn slabs centred on the door, each on its rusty riser, the sill over them, and a forged rail on either side. */
function steps(e, f) {
  const axis = 1.14, { batches } = getBuildingContext(), stone = color(0xb9b7b0), riser = color(0xa89c88);
  // Slab with a rounded nose: rings of its edge, from the top to the drip.
  const slab = (u0, u1, v0, v1, top, seed) => {
    const middle = at((u0 + u1) / 2, (v0 + v1) / 2), tone = stone.clone().multiplyScalar(jitter(seed, 0.14)), y = top - 0.004 * (seed % 3);
    const rings = [[0.022, 0], [0.007, 0.007], [0, 0.022], [0, 0.046], [0.012, 0.06]].map(([d, h]) => [[u0 + d, v0 + d], [u1 - d, v0 + d], [u1 - d, v1 - d], [u0 + d, v1 - d]].map(([u, v]) => up(u, v, y - h)));
    const map = (list) => list.map(([x, h, z]) => [(x + h) * 0.4, (z + h) * 0.4]);
    outward(batches.aged, rings[0], middle, tone, map(rings[0]));
    for (let i = 1; i < rings.length; i++) for (let k = 0; k < 4; k++) { const face = [rings[i][k], rings[i][(k + 1) % 4], rings[i - 1][(k + 1) % 4], rings[i - 1][k]]; outward(batches.aged, face, middle, tone, map(face)); }
  };
  const course = (front, half, top, foot, depth, cut, seed) => {
    const [a, b] = [axis - half, axis + half], g = 0.004, side = depth + 0.12;
    slab(front, front + depth, a, cut - g, top, seed);
    slab(front, front + depth, cut + g, b, top, seed + 1);
    slab(front + depth + 2 * g, FRONT + 0.05, a, a + side, top, seed + 2);
    slab(front + depth + 2 * g, FRONT + 0.05, b - side, b, top, seed + 3);
    const [x, z] = at((front + 0.03 + FRONT + 0.05) / 2, axis);
    box("aged", x, (top - 0.05 + foot) / 2, z, FRONT + 0.02 - front, top - 0.05 - foot, 2 * half - 0.06, YAW, riser);
  };
  course(-0.66, 1.87, 69.54, 69.2, 0.44, 1.02, 1);
  course(-0.3, 1.45, 69.74, 69.45, 0.44, 1.5, 4);
  course(0.06, 1.03, 69.95, 69.65, 0.84, 1.42, 8);
  slab(0.78, FRONT + 0.5, axis - 1.3, 0.96, 70.35, 3);
  slab(0.78, FRONT + 0.5, 0.968, axis + 1.3, 70.35, 5);
  const [bx, bz] = at(0.9, axis), [mx, mz] = at(0.4, axis + 0.06);
  box("aged", bx, 70.1, bz, 0.2, 0.42, 2.54, YAW, BASE);
  box("paint", mx, 69.957, mz, 0.56, 0.02, 1.42, YAW, 0x2d2c2b);
  for (const [v, s] of [[-0.02, -1], [2.12, 1]]) {
    const d = 0.13, high = [f(v), 70.98], turn = [f(v + s * 1.1), 70.36], end = [f(v + s * 1.46), 70.33], flat = (a, b) => lath("paint", e.at(...a, d), e.at(...b, d), 0.022, 0.045, IRON);
    flat(high, turn);
    flat(turn, end);
    flat(end, [end[0] + s * 0.03, 70.27]);
    flat([end[0] + s * 0.03, 70.27], [end[0] - s * 0.05, 70.25]);
    flat(high, [high[0] - s * 0.05, 70.98]);
    flat([high[0] - s * 0.05, 70.98], [high[0] - s * 0.05, 70.91]);
    for (const [u, y] of [[mix(high[0], turn[0], 0.12), 70.9], [turn[0], 70.35], [mix(turn[0], end[0], 0.7), 70.33]]) { beam("paint", e.at(u, y - 0.01, d), e.at(u, y - 0.09, d - 0.03), 0.014, IRON); beam("paint", e.at(u, y - 0.09, d - 0.03), e.at(u, y - 0.09, -0.02), 0.014, IRON); }
  }
}

/** Tall round-headed windows of the nave, their white surround level with the roughcast. */
const nave = (u, y0 = 75.7, y1 = 77.34, half = 0.46) => ({ u0: u - half, u1: u + half, y0, y1, arch: true, band: 0.16, bandShade: color(0xe9e6df), depth: 0.34, reveal: color(0xdedbd3) });

function sides() {
  const s = segment(at(FRONT, SOUTH), at(TOWER.u0, SOUTH), -1), su = (u) => u - FRONT, low = foot(s), joint = (u) => 70.4 - 0.012 * u;
  const door = { u0: su(11.42), u1: su(12.3), y0: 70.35, y1: 72.36, arch: true, band: 0.1, bandShade: color(0xe9e6df), depth: 0.3, reveal: color(0xdedbd3), solid: true };
  const windows = [nave(su(4.88)), nave(su(11.95))];
  pierceWall(s, "limed", { from: 0, to: door.u0 - 0.1, low, high: joint, shade: BASE });
  pierceWall(s, "limed", { from: door.u0 - 0.1, to: door.u1 + 0.1, low, high: door.y0, shade: BASE });
  pierceWall(s, "limed", { from: door.u1 + 0.1, low, high: joint, shade: BASE });
  pierceWall(s, "roughcast", { low: joint, high: (u) => roofAt(u + FRONT, SOUTH) - 0.11, openings: [door, ...windows], shade: BEIGE });
  lath("plaster", s.at(0, joint(0) + 0.012, 0.005), s.at(door.u0 - 0.1, joint(door.u0) + 0.012, 0.005), 0.045, 0.03, BEIGE);
  for (const [k, o] of windows.entries()) leaded(s, o, k ? "leadedHeartSouth" : "leadedAnthony", -o.depth + 0.01);
  for (let k = 0; k < 7; k++) { const a = door.u0 + ((door.u1 - door.u0) * k) / 7, b = door.u0 + ((door.u1 - door.u0) * (k + 1)) / 7; doorBoard(s, () => a + 0.003, () => b - 0.003, door.y0 + 0.02, door.y1, -0.26, color(0x9a5f3a).multiplyScalar(jitter(k, 0.26))); }
  threshold(s, door, -0.285);
  sundial(s, "sundialSouth", su(1.52), 74.55, [0.04, 0.27], [0.3, -0.12]);
  anchor(s, su(8.55), 75.75, 0xb9b0a2, 0.55);
  // Rain pipe, white cable duct and meter box.
  const tube = (list, r, shade) => { for (let k = 1; k < list.length; k++) beam("paint", s.at(...list[k - 1]), s.at(...list[k]), r, shade, true); };
  tube([[su(3.0), roofAt(3.0, EAVES[1]) - 0.16, 1.2], [su(3.05), 78.1, 0.75], [su(3.12), 77.5, 0.11], [su(3.12), 69.7, 0.11]], 0.055, 0x8e979b);
  tube([[su(3.12), 70.4, 0.11], [su(3.12), 69.4, 0.11]], 0.062, 0xc9c8c2);
  tube([[su(2.7), 78.6, 0.03], [su(2.7), 70.9, 0.03], [su(2.68), 70.75, 0.03]], 0.028, 0xdddcd6);
  for (const y of [77.4, 75.6, 73.8, 72.0]) { fixtureBox(s, "paint", su(3.12), y, 0.06, 0.13, 0.025, 0.13, 0x6e7678); fixtureBox(s, "paint", su(2.7), y + 0.3, 0.03, 0.08, 0.02, 0.07, 0x4c4b48); }
  meterBox(s, su(2.55), 70.72, { wide: 0.52, high: 0.56, deep: 0.14, shade: 0xb4b3ad });

  // North wall: its foot stands 40 cm out of its top.
  const flatN = segment(at(FRONT, NORTH), at(NAVE, NORTH), 1), n = { ...flatN, at: (u, y, d) => flatN.at(u, y, d + batter(y)) };
  const openings = [nave(4.9 - FRONT), nave(11.65 - FRONT)];
  pierceWall(n, "roughcast", { low: foot(flatN, 0.6), high: (u) => roofAt(u + FRONT, NORTH) - 0.11, openings, shade: BEIGE });
  for (const [k, o] of openings.entries()) leaded(n, o, k ? "leadedHeart" : "leadedJoseph", -o.depth + 0.01);
  anchor(flatN, 8.2 - FRONT, 76.0, 0xb9b0a2, 0.55);
  const pipe = (list) => { for (let k = 1; k < list.length; k++) beam("paint", flatN.at(...list[k - 1]), flatN.at(...list[k]), 0.05, 0x98a0a3, true); };
  pipe([[1.0, roofAt(2, EAVES[0]) - 0.16, 0.98], [1.6, 77.7, 0.2], [1.6, ground(...at(2.6, NORTH - 0.6)) + 0.05, 0.56]]);
  const back = segment(at(NAVE, NORTH), at(NAVE, CHOIR[0]), 1);
  // Its outer edge follows the slope of the north wall.
  const [backFoot, backTop] = [foot(back)(0) - 0.2, roofAt(NAVE, NORTH) - 0.11];
  wallQuad(back, "roughcast", [[-batter(backFoot), backFoot, 0], [back.len, foot(back)(back.len), 0], [back.len, roofAt(NAVE, CHOIR[0]) - 0.11, 0], [-batter(backTop), backTop, 0]], [0, 74, 1], BEIGE);

  // Chancel: one window on the north, a blind end under the hip.
  const c = segment(at(NAVE, CHOIR[0]), at(END, CHOIR[0]), 1), light = nave(17.7 - NAVE), t = segment(at(END, CHOIR[0]), at(END, CHOIR[1]), 1), r = segment(at(TOWER.u1, CHOIR[1]), at(END, CHOIR[1]), -1);
  pierceWall(c, "roughcast", { low: foot(c), high: (u) => roofAt(u + NAVE, CHOIR[0]) - 0.11, openings: [light], shade: BEIGE });
  leaded(c, light, "leadedHeart", -light.depth + 0.01);
  pierceWall(t, "roughcast", { low: foot(t), high: (u) => roofAt(END, u + CHOIR[0]) - 0.11, shade: BEIGE });
  pierceWall(r, "roughcast", { low: () => lean(CHOIR[1]) - 0.15, high: (u) => roofAt(u + TOWER.u1, CHOIR[1]) - 0.11, shade: BEIGE });
  // Sacristy against the tower: rubble like it, one small window.
  const [ue, vs] = SACRISTY, a = segment(at(TOWER.u1, vs), at(ue, vs), -1), b = segment(at(ue, CHOIR[1]), at(ue, vs), 1), g = segment(at(END, CHOIR[1]), at(ue, CHOIR[1]), 1);
  const small = { u0: 1.75, u1: 2.2, y0: 72.6, y1: 73.35, depth: 0.3, reveal: color(0xcfc6b4) };
  pierceWall(a, "limed", { low: foot(a), high: lean(vs) - 0.11, openings: [small], shade: LIME });
  pierceWall(b, "limed", { low: foot(b), high: (u) => lean(CHOIR[1] + u) - 0.11, shade: LIME });
  pierceWall(g, "limed", { low: foot(g), high: lean(CHOIR[1]) - 0.11, shade: LIME });
  fixtureBox(a, "glass", 1.975, 72.975, -0.27, 0.45, 0.75, 0.02, 0x3a4145);
  for (const [w, h, u, y] of [[0.05, 0.75, 1.775, 72.975], [0.05, 0.75, 2.175, 72.975], [0.35, 0.05, 1.975, 72.625], [0.35, 0.05, 1.975, 73.325], [0.035, 0.65, 1.975, 72.975]]) fixtureBox(a, "paint", u, y, -0.25, w, h, 0.04, 0x7a4f35);
}

/** Tower: rubble under a thin lime coat, belfry rendered white, moulded cornice. */
function tower() {
  const { u0, u1, v0, v1 } = TOWER, { batches } = getBuildingContext(), c = (u1 - u0) / 2;
  const faces = { west: segment(at(u0, v0), at(u0, v1), -1), south: segment(at(u0, v1), at(u1, v1), -1), east: segment(at(u1, v0), at(u1, v1), 1), north: segment(at(u0, v0), at(u1, v0), 1) };
  const dark = color(0xb9ae9b), slot = (u, y, w = 0.24, h = 0.4) => ({ u0: u - w / 2, u1: u + w / 2, y0: y - h / 2, y1: y + h / 2, depth: 0.5, reveal: dark });
  const door = { u0: 2.68, u1: 3.38, y0: 74.2, y1: 75.95, arch: "flat", rise: 0.1, depth: 0.42, reveal: LIME, solid: true }, cell = { u0: 2.1, u1: 2.66, y0: 72.75, y1: 73.65, depth: 0.3, reveal: color(0xd8c7a6) };
  const holes = { west: [slot(2.55, 81.3, 0.44, 1.0), door], south: [slot(2.15, 82.1), slot(2.15, 79.4), slot(2.15, 77.0), cell], east: [slot(2.4, 81.9)], north: [slot(2.5, 82.1)] };
  for (const [name, e] of Object.entries(faces)) {
    pierceWall(e, "limed", { low: foot(e), high: BELFRY, openings: holes[name], shade: LIME });
    for (const o of holes[name]) if (o !== door && o !== cell) wallQuad(e, "paint", [[o.u0, o.y0], [o.u1, o.y0], [o.u1, o.y1], [o.u0, o.y1]].map((p) => [...p, -o.depth]), [(o.u0 + o.u1) / 2, o.y0 + 0.1, 1], DARK);
    const bay = { u0: c - 0.78, u1: c + 0.78, y0: SILL, y1: CROWN, arch: true, depth: 0.42, reveal: WHITE };
    pierceWall(e, "plaster", { low: () => BELFRY, high: 87.25, openings: [bay], shade: WHITE });
    lath("plaster", e.at(0, BELFRY + 0.012, 0.006), e.at(e.len, BELFRY + 0.012, 0.006), 0.05, 0.03, WHITE);
    // Sloping sheet on the sill.
    const lip = [[c - 0.84, 0.09], [c + 0.84, 0.09], [c + 0.78, -0.42], [c - 0.78, -0.42]].map(([u, d]) => [u, SILL + 0.03 + (0.09 - d) * 0.22, d]);
    wallQuad(e, "paint", lip, [c, SILL + 3, 0.6], color(0x4d3b32));
    wallQuad(e, "paint", [[c - 0.84, SILL - 0.05, 0.09], [c + 0.84, SILL - 0.05, 0.09], lip[1], lip[0]], [c, SILL, 2], color(0x40312a));
    for (const s of [-1, 1]) wallQuad(e, "paint", [[c + s * 0.84, SILL - 0.05, 0.09], [c + s * 0.84, SILL - 0.05, 0], [c + s * 0.84, lip[0][1] + 0.02, 0], [c + s * 0.84, lip[0][1], 0.09]], [c + s * 2, SILL, 0], color(0x40312a));
    if (name !== "west") louvres(e, bay);
    for (const u of [0.28, 1.2, e.len - 1.15, e.len - 0.3]) fixtureBox(e, "paint", u, 82.62, 0.022, 0.028, 0.46 * jitter(Math.round(u * 9), 0.3), 0.03, 0x3b3330);
  }
  // Room of the bells, seen through the open bay on the side of the forecourt.
  const inner = 0.44, floor = SILL - 0.02, high = 87.0, tone = color(0x57504a);
  for (const name of ["south", "east", "north"]) { const e = faces[name], wall = [[inner, floor], [e.len - inner, floor], [e.len - inner, high], [inner, high]].map((p) => [...p, -inner - 0.02]); wallQuad(e, "plaster", wall, [c, 85, -2.4], tone); }
  const room = [up(u0 + inner, v0 + inner, floor), up(u1 - inner, v0 + inner, floor), up(u1 - inner, v1 - inner, floor), up(u0 + inner, v1 - inner, floor)];
  batches.timber.quad(...room.slice().reverse(), color(0x5a4a3c));
  batches.timber.quad(...room.map(([x, , z]) => [x, high, z]), color(0x3d332b));
  const wood = 0x8d7a66;
  for (const u of [15.65, 18.4]) for (const v of [6.75, 9.2]) lath("timber", up(u, v, floor), up(u, v, 85.9), 0.16, 0.16, wood);
  for (const u of [15.65, 18.4]) { lath("timber", up(u, 6.6, 85.9), up(u, 9.35, 85.9), 0.18, 0.18, wood); lath("timber", up(u, 6.75, floor + 0.1), up(u, 9.2, 85.7), 0.11, 0.12, 0xb7a48c); lath("timber", up(u, 9.2, floor + 0.1), up(u, 6.75, 85.7), 0.11, 0.12, 0xa8957d); }
  for (const [v, r] of [[7.35, 0.46], [8.65, 0.38]]) {
    const [x, , z] = up(AXIS[0], v, 0), y = 85.65;
    lath("timber", up(15.65, v, 85.78), up(18.4, v, 85.78), 0.16, 0.2, 0x6c5745);
    profile(x, y - r * 2.1, z, [[r, 0], [r * 1.02, r * 0.08], [r * 0.82, r * 0.42], [r * 0.64, r * 0.95], [r * 0.56, r * 1.5], [r * 0.46, r * 1.75], [r * 0.2, r * 1.88], [r * 0.12, r * 2.1]], 0, "paint", 0x5b5a3f, 20);
  }
  // Cornice: a hollow under a flat band, then the dark gutter of the dome.
  const h = c * SQUARE, ring = [[0, 87.25], [0.03, 87.28], [0.04, 87.36], [0.12, 87.4], [0.18, 87.5], [0.27, 87.62], [0.4, 87.7], [0.45, 87.72], [0.45, 87.8], [0.52, 87.82]].map(([d, y]) => [h + d * SQUARE, y]);
  shell(ring, 4, "plaster", WHITE, Math.PI / 4);
  shell([[ring.at(-1)[0], 87.82], [3.02 * SQUARE, 87.83], [3.02 * SQUARE, DOME + 0.01]], 4, "paint", color(0x3a2a24), Math.PI / 4);
  // Half-round copper gutter on hooks, clear of the last row of scales.
  for (const e of Object.values(faces)) {
    const out = 3.12 - c;
    beam("paint", e.at(-out, 87.86, out), e.at(e.len + out, 87.86, out), 0.07, 0x3d3d38, true);
    for (let k = 0; k < 12; k++) lath("paint", e.at(mix(-out + 0.25, e.len + out - 0.25, k / 11), 87.93, out + 0.05), e.at(mix(-out + 0.25, e.len + out - 0.25, k / 11), 87.985, out - 0.2), 0.022, 0.01, 0x5b5f58);
  }

  // Two rain pipes: down the front and along the nave roof, down the south side.
  const run = (list) => { for (let k = 1; k < list.length; k++) beam("paint", up(...list[k - 1]), up(...list[k]), 0.048, PIPE, true); };
  const w = u0 - 0.1, s = v1 + 0.1;
  run([[w - 0.42, 5.75, 87.84], [w - 0.4, 5.82, 87.7], [w, 6.2, 87.1], [w, 6.2, south(w, 6.2) + 0.2], [w, 9.86, south(w, 9.86) + 0.22], [w, 9.86, ground(...at(w, 9.86)) + 0.2]]);
  run([[19.3, s + 0.42, 87.84], [19.25, s + 0.4, 87.7], [18.95, s, 87.1], [18.95, s, ground(...at(18.95, s)) + 0.1]]);
  for (const y of [86.3, 84.4, 82.2, 77.6, 75.2, 72.6]) { if (y > 80 || y < 78.4) box("paint", ...up(w, y > 80 ? 6.2 : 9.86, y), 0.13, 0.03, 0.13, YAW, 0x2f2724); box("paint", ...up(18.95, s, y), 0.13, 0.03, 0.13, YAW, 0x2f2724); }
  // Stone set under the pipe.
  const [sx, sz] = at(w - 0.06, 9.86), stone = ground(sx, sz);
  box("rock", sx, stone + 0.02, sz, 0.4, 0.3, 0.42, YAW, 0xb9c4bb);

  // Door of the stair, window of the ground floor.
  const e = faces.west;
  for (let k = 0; k < 9; k++) doorBoard(e, () => door.u0, () => door.u1, mix(door.y0, door.y1, k / 9) + 0.003, mix(door.y0, door.y1, (k + 1) / 9) - 0.003, -0.38, color(k < 4 ? 0x7a4a3c : 0x5b3f34).multiplyScalar(jitter(k, 0.24)));
  threshold(e, door, -0.4);
  fixtureBox(e, "paint", door.u0 + 0.1, 75.1, -0.35, 0.05, 0.12, 0.05, IRON);
  const g = faces.south;
  fixtureBox(g, "timber", (cell.u0 + cell.u1) / 2, (cell.y0 + cell.y1) / 2, -0.28, cell.u1 - cell.u0, cell.y1 - cell.y0, 0.03, 0x9c6b45);
  fixtureBox(g, "rock", (cell.u0 + cell.u1) / 2, cell.y1 + 0.12, 0.0, 0.95, 0.24, 0.05, 0xb4b6b0);
}

/** Louvres of a bay: sloping boards in a brown frame, darkness behind them. */
function louvres(e, { u0, u1, y0, y1 }) {
  const c = (u0 + u1) / 2, r = (u1 - u0) / 2, spring = y1 - r, wood = color(0x6a4a38), n = 15, half = (y) => (y <= spring ? r : Math.sqrt(Math.max(0.02, r * r - (y - spring) ** 2)));
  const head = headOf({ u0, u1, y0, y1, arch: true }), back = -0.43;
  wallQuad(e, "paint", [[u0, y0], [u1, y0], [u1, spring], [u0, spring]].map((p) => [...p, back]), [c, y0, 1], DARK);
  for (let i = 1; i < head.length; i++) wallQuad(e, "paint", [[head[i - 1][0], spring], [head[i][0], spring], head[i], head[i - 1]].map((p) => [...p, back]), [c, spring, 1], DARK);
  for (let k = 0; k < n; k++) {
    const y = mix(y0 + 0.1, y1 - 0.16, k / (n - 1)), w = half(y + 0.08) - 0.02, tone = color(0x6a4a38).multiplyScalar(jitter(k, 0.3)), slat = (lift) => [[c - w, y + lift, -0.24], [c + w, y + lift, -0.24], [c + w, y + 0.13 + lift, -0.42], [c - w, y + 0.13 + lift, -0.42]];
    wallQuad(e, "timber", slat(0.022), [c, y + 2, 1], tone);
    wallQuad(e, "timber", slat(0), [c, y - 2, 0], tone);
    wallQuad(e, "timber", [[c - w, y, -0.24], [c + w, y, -0.24], [c + w, y + 0.022, -0.24], [c - w, y + 0.022, -0.24]], [c, y, 1], tone);
  }
  for (const s of [-1, 1]) fixtureBox(e, "timber", c + s * (r - 0.035), (y0 + spring) / 2 + 0.02, -0.3, 0.07, spring - y0, 0.16, wood);
  for (let i = 1; i < head.length; i++) { const p = headOf({ u0: u0 + 0.035, u1: u1 - 0.035, y1: y1 - 0.035, arch: true }); lath("timber", e.at(...p[i - 1], -0.3), e.at(...p[i], -0.3), 0.07, 0.14, wood); }
}

/** Dome in copper scales, lantern and onion in folded copper, cross. */
function spire() {
  const dome = curve([[3.05, DOME + 0.015], [2.88, 88.05], [2.55, 88.33], [2.2, 88.72], [1.97, 89.1], [1.83, 89.5], [1.74, 89.95], [1.64, 90.3], [1.52, 90.62], [1.38, 90.88], [1.18, 91.1], [0.98, 91.22]], 3);
  shell(dome.map(([d, y]) => [d * SQUARE, y]), 4, "churchPatina", color(0xffffff), Math.PI / 4);
  // Rolls on the four hips.
  for (let k = 0; k < 4; k++) for (let i = 2; i < dome.length; i += 2) {
    const a = Math.PI / 4 + (k * Math.PI) / 2, p = ([d, y]) => up(AXIS[0] + d * SQUARE * Math.cos(a), AXIS[1] + d * SQUARE * Math.sin(a), y + 0.012);
    beam("churchPatina", p(dome[i - 2]), p(dome[i]), 0.028, 0xffffff, true);
  }
  const lantern = [[1.47, 90.55], [1.47, 91.3], [1.43, 91.35], [1.41, 91.72], [1.33, 91.8], [1.23, 91.85], [1.21, 94.85], [1.28, 94.9], [1.37, 95.0], [1.5, 95.08], [1.5, 95.17]];
  const onion = curve([[1.48, 95.18], [1.19, 95.48], [1.1, 95.78], [1.07, 96.1], [1.0, 96.42], [0.86, 96.76], [0.66, 97.06], [0.42, 97.36], [0.22, 97.66], [0.11, 97.98], [0.05, 98.36]], 3);
  shell(lantern, 8, "churchPatina", color(0xffffff));
  shell(onion, 8, "churchPatina", color(0xd9cfd0));
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4, p = ([r, y]) => up(AXIS[0] + r * Math.cos(a), AXIS[1] + r * Math.sin(a), y);
    beam("churchPatina", p([1.215, 91.86]), p([1.2, 94.86]), 0.022, 0xe6dcdc, true);
    for (let i = 2; i < onion.length - 4; i += 2) beam("churchPatina", p(onion[i - 2]), p(onion[i]), 0.018, 0xe6dcdc, true);
  }
  const [x, z] = at(...AXIS);
  profile(x, 98.32, z, [[0.05, 0], [0.13, 0.05], [0.18, 0.15], [0.17, 0.24], [0.1, 0.33], [0.035, 0.37]], 0, "churchPatina", 0xbfb0aa, 16);
  const arm = (a, b, r = 0.022) => beam("paint", up(AXIS[0], AXIS[1] + a[0], a[1]), up(AXIS[0], AXIS[1] + b[0], b[1]), r, 0x3b3535, true);
  arm([0, 98.65], [0, 100.0]);
  arm([-0.42, 99.52], [0.42, 99.52]);
  for (const [v, y] of [[-0.44, 99.52], [0.44, 99.52], [0, 100.02]]) ball("paint", ...up(AXIS[0], AXIS[1] + v, y), 0.045, 0.045, 0.045, 0, 0x3b3535);
  for (const [i, j] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) arm([i * 0.03, 99.52 + j * 0.03], [i * 0.17, 99.52 + j * 0.17], 0.01);
}

/** Folded sheet on boards; snow bars, gutters, ridge and the flashing against the tower. */
function roof() {
  const world = (list) => list.map(([u, v]) => at(u, v)), local = (x, z) => [COS * (x - 255) + SIN * (z - 80), -SIN * (x - 255) + COS * (z - 80)], over = (h) => (x, z) => h(...local(x, z));
  const hipS = (u) => (hip(u) - 82.19 + 0.0037 * u) / -0.3961, hipN = (u) => (hip(u) - 81.06 + 0.0026 * u) / 0.3998, { u0, u1, v0 } = TOWER, step = NAVE + 0.8, peak = [APEX, RIDGE], cut = [u1, hipS(u1)], tail = [TAIL, hipS(TAIL)];
  const pieces = [
    [[[VERGE, EAVES[1]], [u0, EAVES[1]], [u0, v0], [u0, RIDGE], [VERGE, RIDGE]], south],
    [[[u0, v0], [u1, v0], cut, peak, [step, RIDGE], [u0, RIDGE]], south],
    [[[TAIL, CHOIR_EAVES[1]], tail, cut, [u1, v0], [u1, CHOIR_EAVES[1]]], south],
    [[[TAIL, hipN(TAIL)], tail, cut, peak], (u) => hip(u)],
    [[[TAIL, CHOIR_EAVES[0]], [TAIL, hipN(TAIL)], peak, [step, RIDGE], [step, CHOIR_EAVES[0]]], north],
    [[[VERGE, EAVES[0]], [VERGE, RIDGE], [u0, RIDGE], [step, RIDGE], [step, CHOIR_EAVES[0]], [step, EAVES[0]]], north],
  ];
  const uv = ([x, , z], _i, three) => { const c = three.reduce((s, p) => [s[0] + p[0] / three.length, s[1] + p[2] / three.length], [0, 0]), [cu, cv] = local(...c), [u, v] = local(x, z), end = hip(cu) < Math.min(south(cu, cv), north(cu, cv)) - 0.001; return end ? [v * 0.28, u * 0.33] : [u * 0.28, v * 0.33]; };
  const look = { fascia: 0x9aa8b0, timber: 0xdba77a, overhang: false };
  roofing(pieces.map(([outline, h]) => [world(outline), over(h), "slate", SHEET]), uv, look);
  const shed = [[u1, CHOIR[1] + 0.02], [TAIL + 0.05, CHOIR[1] + 0.02], [TAIL + 0.05, 11.1], [u1, 11.1]];
  roofing([[world(shed), over((_u, v) => lean(v)), "slate", SHEET]], uv, look);
  const cap = (a, b, h, lift = 0.012, wide = 0.36) => plank("paint", up(...a, h(...a) + lift), up(...b, h(...b) + lift), wide, 0.025, FOLD);
  cap([VERGE, RIDGE], [APEX, RIDGE], roofAt);
  const { batches } = getBuildingContext();
  // Pale sheet folded over the verge of the front: it catches the evening sun (owner's photograph of Christmas 2026).
  for (const [end, h] of [[EAVES[1], south], [EAVES[0], north]]) {
    const edge = VERGE - 0.03, q = (u, v, d) => up(u, v, h(u, v) + d), [a, b] = [RIDGE, end];
    batches.paint.quad(...skyward([q(edge, a, 0.035), q(edge, b, 0.035), q(VERGE + 0.13, b, 0.03), q(VERGE + 0.13, a, 0.03)]), color(VERGE_SHEET));
    const face = [q(edge, b, 0.035), q(edge, a, 0.035), q(edge, a, -0.17), q(edge, b, -0.17)];
    outward(batches.paint, face, at(4, RIDGE), color(VERGE_SHEET));
  }
  cap(peak, tail, roofAt, 0.012, 0.3);
  cap(peak, [TAIL, hipN(TAIL)], roofAt, 0.012, 0.3);
  cap([u0 - 0.17, v0 - 0.1], [u0 - 0.17, EAVES[1]], south, 0.014, 0.34);
  // Snow bars: a tube on brackets, two rows on each slope.
  const bar = (v, a, b, h) => {
    const n = Math.max(2, Math.round((b - a) / 1.05));
    beam("paint", up(a, v, h(a, v) + 0.1), up(b, v, h(b, v) + 0.1), 0.022, 0x5b6a74, true);
    for (let k = 0; k <= n; k++) { const u = mix(a + 0.1, b - 0.1, k / n); lath("paint", up(u, v - 0.09, h(u, v - 0.09) + 0.01), up(u, v, h(u, v) + 0.11), 0.03, 0.02, 0x74838d); }
  };
  bar(8.1, VERGE + 0.4, u0 - 0.35, south);
  bar(4.6, VERGE + 0.4, u0 - 0.35, south);
  bar(-5.2, VERGE + 0.4, step - 0.3, north);
  bar(-1.9, VERGE + 0.4, 18.6, north);
  bar(9.9, u1 + 0.2, TAIL - 0.2, (_u, v) => lean(v));
  // Gutters.
  const tube = (v, a, b, h, side) => beam("paint", up(a, v + side * 0.07, h(a, v) - 0.11), up(b, v + side * 0.07, h(b, v) - 0.11), 0.07, 0x5d6468, true), lip = (list, h) => list.forEach(([v, a, b, side]) => tube(v, a, b, h, side));
  lip([[EAVES[1], VERGE, u0 - 0.05, 1], [CHOIR_EAVES[1], u1 + 0.05, TAIL, 1]], south);
  lip([[EAVES[0], VERGE, step, -1], [CHOIR_EAVES[0], step, TAIL, -1]], north);
  lip([[11.1, u1, TAIL + 0.05, 1]], (_u, v) => lean(v));
  for (let u = VERGE + 0.3; u < u0; u += 0.6) lath("paint", up(u, EAVES[1] - 0.05, south(u, EAVES[1]) - 0.02), up(u, EAVES[1] + 0.13, south(u, EAVES[1]) - 0.05), 0.03, 0.008, 0xb4bcc0);
  beam("paint", up(TAIL + 0.07, CHOIR_EAVES[0], hip(TAIL) - 0.13), up(TAIL + 0.07, CHOIR_EAVES[1], hip(TAIL) - 0.13), 0.07, 0x5d6468, true);
}

/** Old timbers under the wide overhangs: purlins on their brackets, rafters over them. */
function carpentry() {
  const tone = (k) => color(0xa3765a).multiplyScalar(jitter(k, 0.3)), rafter = (a, b, h, k) => lath("timber", up(...a, h(...a) - 0.19), up(...b, h(...b) - 0.19), 0.11, 0.13, tone(k));
  for (const [k, u] of [VERGE + 0.16, -0.38, 0.22, 0.78].entries()) { rafter([u, RIDGE], [u, EAVES[1] - 0.08], south, k); rafter([u, RIDGE], [u, EAVES[0] + 0.08], north, k + 5); }
  for (const [k, v] of [-4.75, -2.7, -0.6, RIDGE, 3.4, 5.4, 7.4].entries()) {
    const y = roofAt(0, v) - 0.255 - 0.15 - (v === RIDGE ? 0.03 : 0);
    lath("timber", up(FRONT + 0.1, v, y), up(VERGE + 0.12, v, y), 0.22, 0.3, tone(k * 3));
    lath("timber", up(FRONT + 0.1, v, y - 0.26), up(-0.2, v, y - 0.26), 0.2, 0.24, tone(k * 3 + 1));
  }
  let k = 0;
  for (let u = 1.35; u < TOWER.u0 - 0.2; u += 0.54, k++) rafter([u, SOUTH - 0.15], [u, EAVES[1] - 0.08], south, k);
  for (let u = 1.35; u < NAVE + 0.7; u += 0.54, k++) rafter([u, NORTH + 0.15], [u, EAVES[0] + 0.08], north, k);
  for (let u = NAVE + 1.0; u < TAIL; u += 0.54, k++) rafter([u, u < END ? CHOIR[0] + 0.15 : (hip(u) - 81.06 + 0.0026 * u) / 0.3998 - 0.12], [u, CHOIR_EAVES[0] + 0.08], north, k);
  for (let v = CHOIR_EAVES[0] + 0.5; v < CHOIR_EAVES[1] - 0.3; v += 0.54, k++) { const start = Math.max(END - 0.15, (7.01 + 0.3961 * v) / 0.4013 + 0.12, (8.14 - 0.3998 * v) / 0.4024 + 0.12); if (start < TAIL - 0.4) rafter([start, v], [TAIL - 0.08, v], (u) => hip(u), k); }
  for (let v = 0, u = TOWER.u1 + 0.3; u < TAIL; u += 0.54, k++) rafter([u, SACRISTY[1] - 0.15 + v], [u, 11.02], (_a, b) => lean(b), k);
  // Struts of the hip and of the sacristy.
  lath("timber", up(END, CHOIR[0] + 0.15, 77.6), up(TAIL - 0.35, CHOIR[0] - 0.15, roofAt(TAIL - 0.35, CHOIR[0] - 0.15) - 0.32), 0.13, 0.15, tone(2));
  lath("timber", up(END, CHOIR[1] - 0.15, 77.9), up(TAIL - 0.35, CHOIR[1] - 0.05, roofAt(TAIL - 0.35, CHOIR[1] - 0.05) - 0.32), 0.13, 0.15, tone(4));
  lath("timber", up(TOWER.u1 + 0.25, SACRISTY[1], 74.0), up(TOWER.u1 + 0.25, 10.95, 74.72), 0.09, 0.1, tone(6));
}

/** Outer edge of the stair of the tower: it runs past the jamb of the door, so the rail leaves the leaf free. */
const STAIR = 8.94;

/** Threshold of a doorway and the dark room behind its boards. */
function threshold(e, { u0, u1, y0, y1, depth }, back) {
  wallQuad(e, "aged", [[u0, y0, 0], [u1, y0, 0], [u1, y0, -depth], [u0, y0, -depth]], [(u0 + u1) / 2, y0 + 1, -depth / 2], color(0xb0aca2));
  wallQuad(e, "paint", [[u0, y0], [u1, y0], [u1, y1], [u0, y1]].map((p) => [...p, back]), [(u0 + u1) / 2, y0 + 1, 1], DARK);
}

/** Steep stone stair to the door of the tower, a small door under it, a rusty rail. */
function stair() {
  const mid = (SOUTH + STAIR) / 2, top = 74.2, u0 = 12.4, u1 = TOWER.u0, [ax, az] = at(u1, mid), [bx, bz] = at(u0, mid), low = ground(bx, bz), count = 16;
  flight({ from: [ax, az, top], to: [bx, bz, low], width: STAIR - SOUTH, count, base: low - 0.4 }, LIME, "limed", "rock");
  const e = segment(at(u0, STAIR), at(u1, STAIR), -1), a = 1.42, y = low;
  for (let k = 0; k < 4; k++) fixtureBox(e, "timber", a + 0.13 * (k + 0.5), y + 0.68, 0.012, 0.125, 1.25, 0.024, color(0x6f4b38).multiplyScalar(jitter(k, 0.3)));
  fixtureBox(e, "rock", a + 0.26, y + 1.37, 0.01, 0.75, 0.14, 0.04, 0xb4b1a6);
  const slope = (top - low) / (u1 - u0), rail = (h) => beam("paint", e.at(0.12, y + 0.12 * slope + h, 0.03), e.at(e.len - 0.12, y + (e.len - 0.12) * slope + h, 0.03), 0.02, 0x7b5744, true);
  rail(0.95);
  rail(0.55);
  for (const t of [0.12, 0.8, 1.5, e.len - 0.12]) beam("paint", e.at(t, y + t * slope - 0.15, 0.03), e.at(t, y + t * slope + 0.97, 0.03), 0.02, 0x6e4c3b, true);
}

export function addChurch() {
  front();
  sides();
  tower();
  spire();
  roof();
  carpentry();
  stair();
}
