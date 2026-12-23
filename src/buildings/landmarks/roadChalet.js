// House 128: see world/roadChalet.js for the sources and the plan. Three storeys of peach render under a broad roof, the
// gable of the loft and both long sides in dark boards; twin garage doors on each side of an arched porch.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FLOOR, GARDEN_SLAB, GARDEN_WALL, LEDGE_WALL, LOFT, roadChaletAt as plan, YARD } from "../../world/roadChalet.js";
import { getBuildingContext } from "../context.js";
import { closedShutters } from "../facades/helpers.js";
import { floweringPlant, flowerCushion, groundCover, trailingPlant } from "../flowerBeds.js";
import { flight, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { headOf, pierceWall, wallQuad } from "../openings.js";
import { beam, box, facadePanel, fixtureBox, object, paneWindow, polygonSurface, sawnBoard, segment, setDoor } from "../primitives.js";
import { satelliteDish } from "../roofFittings.js";
import { renderedWall } from "../stonework.js";
import { castSlab } from "../trough.js";

const { side, wall } = houseKit(plan);
const local = (x, z) => { const dx = x + 56.1, dz = z - 172.4; return [0.99995 * dx - 0.01 * dz, 0.01 * dx + 0.99995 * dz]; };
const RIDGE = 24.04, AXIS = -0.06, SLOPE = 0.437, EAVE = 6.52, BACK = -11.95;
const slope = (u) => RIDGE - SLOPE * Math.abs(u - AXIS), under = (u) => slope(u) - 0.09;
/** Outer faces: west, east, front, back. */
const W = -5.52, E = 5.58, F = -1.5, N = -10.95;
const RENDER = 0xe8c0a0, BOARDS = 0x7a4c39, SHUTTER = 0xe29c68, OLD_SHUTTER = 0x8a6350, FRAME = 0x5a4032, BEAM = 0x7a5240, CONCRETE = 0xa7a08f, RAIL = 0x5a4a40, BLOCK = color(0xfbf2e0).multiplyScalar(1.75);
const PORCH = { u0: -0.92, u1: 1.12, y0: YARD, y1: 16.78, arch: true, rise: 0.44, depth: 0.3, reveal: color(RENDER), solid: true };
const LITTLE = { u0: 0.14, u1: 0.72, y0: 18.5, y1: 19.53, arch: true, depth: 0.16, reveal: color(RENDER) };

const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const front = (u) => u - W, along = (v) => v - N;

/** Leaves folded back, `left` and `right` of them on each side of the opening: together they cover it. */
function leaves(e, a, b, foot, top, left, right, shade = SHUTTER, rightShade = shade) {
  const leaf = (b - a) / (left + right), one = (c, k, tone) => closedShutters(e, c, (foot + top) / 2, leaf, top - foot, tone, { leaves: 1, off: 0.085 * k });
  for (let k = 0; k < left; k++) one(a - 0.02 - leaf / 2, k, shade);
  for (let k = 0; k < right; k++) one(b + 0.02 + leaf / 2, k, rightShade);
}

function opening(e, a, b, foot, top, columns, pane = 0x4b565c) {
  paneWindow(e, (a + b) / 2, (foot + top) / 2, b - a, top - foot, { columns, frame: FRAME, pane });
}

/** Garage door: planks, strap hinges bent over the head. */
function garage(e, u, shade) {
  const w = 2.55, h = 2.38;
  setDoor(e, u, YARD, w, h, color(shade));
  for (const s of [-1, 1]) {
    fixtureBox(e, "iron", u + s * (w / 2 - 0.36), YARD + h - 0.17, 0.115, 0.62, 0.05, 0.02, 0x2a2826);
    fixtureBox(e, "iron", u + s * (w / 2 - 0.09), YARD + h - 0.38, 0.115, 0.05, 0.4, 0.02, 0x2a2826);
    fixtureBox(e, "iron", u + s * (w / 2 - 0.3), YARD + 0.35, 0.115, 0.5, 0.05, 0.02, 0x2a2826);
  }
}

/** Recess of the porch: letter box on the pier to the left, carved door at the back, boarded ceiling, lamp. */
function porch(e) {
  const { batches } = getBuildingContext(), tone = color(RENDER), { u0, u1 } = PORCH, inner = F - PORCH.depth, pier = -2.6, back = -3.15, ceiling = 16.86, turn = -0.2;
  const face = (a, b, orient) => { const edge = side(a, b, orient); facadePanel(edge, "plaster", 0, edge.len, YARD - 0.1, YARD - 0.1, ceiling, ceiling, tone); return edge; };
  face([u0, pier], [u0, inner], 1);
  const stub = face([u0, pier], [turn, pier], -1);
  face([turn, back], [turn, pier], 1);
  const rear = face([turn, back], [u1, back], -1);
  face([u1, back], [u1, inner], -1);
  // Inner face of the front wall, over the arch.
  const head = headOf(PORCH).map(([u, y]) => [front(u), y]);
  for (let i = 1; i < head.length; i++) wallQuad(e, "plaster", [[...head[i - 1], -PORCH.depth], [...head[i], -PORCH.depth], [head[i][0], ceiling, -PORCH.depth], [head[i - 1][0], ceiling, -PORCH.depth]], [front(0.1), 16, -1.2], tone);
  polygonSurface([[u0, back], [u1, back], [u1, inner], [u0, inner]].map(([u, v]) => plan(u, v)), batches.timber, color(0x8a5438), () => ceiling, true);
  castSlab(at, [[u0, back], [u1, back], [u1, F], [u0, F]], () => YARD + 0.03, YARD - 0.2, 0x9b978c);
  fixtureBox(stub, "paint", 0.34, 15.5, 0.1, 0.36, 0.3, 0.2, 0xc9c8c0);
  fixtureBox(stub, "paint", 0.34, 15.58, 0.205, 0.26, 0.035, 0.012, 0x3c3c3a);
  const [lx, lz] = plan(0.18, -2.2);
  box("paint", lx, ceiling - 0.06, lz, 0.24, 0.12, 0.17, 0.01, 0xd8d2bd);
  // Carved door: a narrow leaf, then the wide one, panels in two tiers of frames.
  const wood = color(0x7a4329), dark = color(0x4e2a1b), w = rear.len, foot = YARD + 0.03, high = 2.12;
  fixtureBox(rear, "timber", w / 2, foot + high / 2, 0.02, w, high, 0.05, wood);
  for (const u of [0.035, 0.42, w - 0.035]) fixtureBox(rear, "timber", u, foot + high / 2, 0.055, 0.07, high, 0.04, wood);
  fixtureBox(rear, "timber", w / 2, foot + high - 0.035, 0.055, w, 0.07, 0.04, wood);
  const panel = (u, y, a, b) => { fixtureBox(rear, "timber", u, foot + y, 0.05, a, b, 0.02, dark); fixtureBox(rear, "timber", u, foot + y, 0.066, a - 0.08, b - 0.08, 0.02, wood); };
  for (const y of [0.32, 0.8, 1.28, 1.76]) panel(0.23, y, 0.2, 0.3);
  for (const [k, y] of [0.27, 0.66, 1.05, 1.44, 1.83].entries()) for (const [u, a] of k % 2 ? [[0.75, 0.56], [1.15, 0.18]] : [[0.62, 0.3], [1.02, 0.42]]) panel(u, y, a, 0.29);
  fixtureBox(rear, "iron", 0.5, foot + 1.02, 0.09, 0.03, 0.16, 0.03, 0x2b2723);
}

/** Pane of the small arched window, in its dark frame. */
function littleWindow(e) {
  const hole = { ...LITTLE, u0: front(LITTLE.u0), u1: front(LITTLE.u1) }, d = -LITTLE.depth;
  const ring = (o) => { const top = headOf(o); return [[o.u0, o.y0], ...top, [o.u1, o.y0]]; };
  const outer = ring(hole), inner = ring({ ...hole, u0: hole.u0 + 0.06, u1: hole.u1 - 0.06, y0: hole.y0 + 0.06, y1: hole.y1 - 0.06 }), eye = [(hole.u0 + hole.u1) / 2, 19, 1], middle = [eye[0], 19];
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    wallQuad(e, "timber", [outer[i], outer[j], inner[j], inner[i]].map((p) => [...p, d]), eye, color(FRAME));
    if (j) wallQuad(e, "glass", [inner[i], inner[j], middle, middle].map((p) => [...p, d]), eye, color(0x4b565c));
  }
  fixtureBox(e, "timber", eye[0], hole.y0 + 0.02, 0.03, 0.7, 0.04, 0.2, 0x7d5a42);
}

function walls() {
  const plain = [[99, "plaster", RENDER]];
  // Front: render up to the second floor, a strip of it on each side of the boarded gable.
  const lower = side([W, F], [E, F], -1), shift = (o) => ({ ...o, u0: front(o.u0), u1: front(o.u1) }), tone = color(RENDER);
  pierceWall(lower, "plaster", { low: () => YARD - 0.25, high: 16.95, openings: [shift(PORCH)], shade: tone });
  pierceWall(lower, "plaster", { low: () => 16.95, high: LOFT, openings: [shift(LITTLE)], shade: tone });
  porch(lower);
  littleWindow(lower);
  garage(lower, front(-3.27), 0xe89f68);
  garage(lower, front(3.31), 0xc9b8a2);
  fixtureBox(lower, "paint", front(0.1), 16.9, 0.015, 0.17, 0.12, 0.02, 0x5a3428);
  opening(lower, front(-4.49), front(-2.09), FLOOR + 0.03, 19.46, 4, 0x8c8f8b);
  leaves(lower, front(-4.49), front(-2.09), FLOOR + 0.03, 19.46, 0, 4);
  opening(lower, front(2.49), front(4.35), FLOOR + 0.03, 19.5, 3, 0xb9bcb8);
  leaves(lower, front(2.49), front(4.35), FLOOR + 0.03, 19.5, 1, 2, SHUTTER, 0xa5654a);
  const gable = [[21.45, "plaster", RENDER], [99, "timber", BOARDS]];
  const upper = wall([W, F], [E, F], -1, under, [[front(-4.42), gable], [front(4.6), [[99, "timber", BOARDS]]], [99, gable]], { foot: LOFT, ridge: AXIS });
  for (const [a, b] of [[-2.98, -2.23], [-0.35, 0.4], [2.31, 3.08]]) {
    opening(upper, front(a), front(b), LOFT + 0.03, 22.24, 1, 0x3b4347);
    leaves(upper, front(a), front(b), LOFT + 0.03, 22.24, 1, 1, 0x7a4c38);
  }
  fixtureBox(upper, "paint", front(-0.3), 23.35, 0.02, 0.24, 0.3, 0.03, 0xb7b2a6);
  // East front: boards under the eaves, two shuttered windows on the balcony.
  const east = wall([E, N], [E, F], 1, under, [[along(-9.4), plain], [along(-3.1), [[19.78, "plaster", RENDER], [99, "timber", BOARDS]]], [99, plain]]);
  for (const [a, b] of [[-4.68, -3.45], [-8.9, -7.62]]) {
    opening(east, along(a), along(b), 18.2, 19.46, 2, 0x9a9f9f);
    leaves(east, along(a), along(b), 18.2, 19.46, 1, 1, a < -8 ? OLD_SHUTTER : 0xcf8656, 0xcf8656);
  }
  // West front, in the shade: smaller windows with dark shutters, meter box near the corner.
  const west = wall([W, N], [W, F], -1, under, [[along(-8.5), plain], [along(-2.5), [[19.6, "plaster", RENDER], [99, "timber", BOARDS]]], [99, plain]]);
  for (const [a, b, foot, top, left, right] of [[-3.95, -2.75, 18.25, 19.2, 1, 1], [-6.5, -5.84, 18.45, 19.12, 1, 0], [-8.75, -8.17, 18.25, 19.08, 0, 1]]) {
    opening(west, along(a), along(b), foot, top, right && left ? 2 : 1, 0x343c42);
    leaves(west, along(a), along(b), foot, top, left, right, OLD_SHUTTER);
  }
  fixtureBox(west, "paint", along(-1.95), 16.05, 0.06, 0.42, 0.58, 0.12, 0xc6c4bb);
  // Back, seen from no photograph: door level with the upper road, two windows, boards in the gable.
  const north = wall([W, N], [E, N], 1, under, [[99, [[LOFT, "plaster", RENDER], [99, "timber", BOARDS]]]], { ridge: AXIS });
  setDoor(north, front(1.6), FLOOR - 0.05, 0.95, 2.1, color(0x7a4c38));
  for (const u of [-3, 3.9]) {
    opening(north, front(u - 0.5), front(u + 0.5), 18.2, 19.35, 2);
    leaves(north, front(u - 0.5), front(u + 0.5), 18.2, 19.35, 1, 1, OLD_SHUTTER);
  }
  opening(north, front(-0.5), front(0.4), 21.2, 22.3, 2);
}

function carpentry() {
  const tone = (k) => color(BEAM).multiplyScalar(0.9 + 0.2 * (((k * 5) % 7) / 6));
  for (const [k, u] of [-5.28, -3.95, -2.6, AXIS, 2.6, 3.95, 5.28].entries()) {
    const y = slope(u) - 0.125 - 0.13 - (k === 3 ? 0.02 : 0.04);
    beam("timber", at(u, F, y), at(u, -0.28, y), 0.19, tone(k), false, 0.25);
    beam("timber", at(u, N, y), at(u, BACK + 0.2, y), 0.19, tone(k), false, 0.25);
  }
}

function roof() {
  const uv = ([x, y, z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.25 + y * 0.14]; }, sheet = 0xb9c2c6;
  const ring = (...points) => points.map(([u, v]) => plan(u, v)), on = (x, z) => slope(local(x, z)[0]);
  roofing([
    [ring([-EAVE, 0], [-EAVE, BACK], [AXIS, BACK], [AXIS, 0]), on, "slate", sheet],
    [ring([AXIS, 0], [AXIS, BACK], [EAVE, BACK], [EAVE, 0]), on, "slate", sheet],
  ], uv, { fascia: 0x7d8688, timber: 0x7a4a38, overhang: false });
  // Hooks that hold the snow, staggered from one course to the next.
  const { batches } = getBuildingContext(), hook = color(0x6f7a7d);
  for (const s of [-1, 1]) for (let k = 0; k < 11; k++) for (let v = BACK + 0.3 + (k % 2) * 0.31; v < -0.2; v += 0.62) {
    const u = AXIS + s * (0.55 + k * 0.56), y = slope(u), p = [at(u, v - 0.06, y + 0.003), at(u, v + 0.06, y + 0.003), at(u - s * 0.012, v + 0.06, y + 0.055), at(u - s * 0.012, v - 0.06, y + 0.055)];
    batches.paint.quad(...(s > 0 ? [p[1], p[0], p[3], p[2]] : p), hook);
    const q = [at(u - s * 0.09, v - 0.06, y + 0.062), at(u - s * 0.09, v + 0.06, y + 0.062)];
    batches.paint.quad(...(s > 0 ? [q[0], q[1], p[2], p[3]] : [q[1], q[0], p[3], p[2]]), hook);
  }
  // Gutters, their pipes bent back to the north corners.
  for (const s of [-1, 1]) {
    const y = slope(s * EAVE) - 0.09, wallAt = s > 0 ? E + 0.07 : W - 0.07, tube = 0x6c7674;
    beam("paint", at(s * (EAVE + 0.06), -0.03, y), at(s * (EAVE + 0.06), BACK + 0.03, y), 0.065, tube, true);
    beam("paint", at(s * (EAVE + 0.05), BACK + 0.6, y - 0.05), at(wallAt, N + 0.25, y - 0.55), 0.04, tube, true);
    const [x, z] = plan(wallAt, N + 0.25);
    beam("paint", [x, y - 0.55, z], [x, ground(x, z) - 0.05, z], 0.04, tube, true);
  }
  // Rendered chimney: shaft, four posts, slab.
  const [x, z] = plan(1.3, -10.2), foot = slope(1.3 + 0.48) - 0.1, shade = color(0xa89d88);
  box("plaster", x, (foot + 24.7) / 2, z, 0.96, 24.7 - foot, 0.72, 0.01, shade);
  box("paint", x, 24.8, z, 0.6, 0.22, 0.4, 0.01, 0x2b2927);
  for (const i of [-1, 1]) for (const j of [-1, 1]) box("plaster", x + i * 0.4, 24.81, z + j * 0.28, 0.13, 0.24, 0.13, 0.01, shade);
  box("plaster", x, 24.965, z, 1.1, 0.07, 0.86, 0.01, shade);
}

/** Board sawn on both sides: two bellies between three waists, a bead on each waist, the foot cut to a point. */
function sawnBaluster() {
  const s = new T.Shape(), right = [[0.06, -0.5], [0.5, -0.435], [0.36, -0.41], [0.36, -0.385], [0.5, -0.36], [0.46, -0.27], [0.29, -0.14], [0.31, -0.02], [0.42, 0.045], [0.36, 0.065], [0.42, 0.085], [0.3, 0.16], [0.3, 0.27], [0.46, 0.36], [0.36, 0.385], [0.36, 0.41], [0.5, 0.435], [0.5, 0.5]];
  s.moveTo(...right[0]);
  for (const p of right.slice(1)) s.lineTo(...p);
  for (const [x, y] of right.slice().reverse()) s.lineTo(-x, y);
  s.closePath();
  return sawnBoard(s, 1);
}

/** Rail along (u, v) points: sawn boards outside two rails, a hand rail on them, posts at the corners and every 2.5 m. */
function guard(points, foot, board, { seed = 0, returns = false } = {}) {
  const top = foot + 1.02, wood = color(RAIL);
  for (let i = 1; i < points.length; i++) {
    const [p, q] = [points[i - 1], points[i]], e = segment(plan(...p), plan(...q), 1), bays = Math.max(1, Math.round(e.len / 2.5)), n = Math.round(e.len / bays / 0.17);
    for (let b = 0; b < bays; b++) {
      const from = (e.len * b) / bays, bay = e.len / bays;
      for (let k = 0; k < n; k++) {
        const j = b * n + k, [x, , z] = e.at(from + (bay * (k + 0.5)) / n, 0, 0.038);
        object(board, "timber", x, foot + 0.525, z, 0.135, 0.93, 0.026, e.yaw, color(RAIL).multiplyScalar(0.82 + 0.36 * (((j * 7 + i * 3 + seed) % 11) / 10)));
      }
      if (b) beam("timber", e.at(from, foot, -0.03), e.at(from, top - 0.02, -0.03), 0.075, wood);
    }
    for (const y of [foot + 0.17, top - 0.12]) beam("timber", e.at(0.02, y, -0.005), e.at(e.len - 0.02, y, -0.005), 0.05, wood, false, 0.08);
    const last = i === points.length - 1;
    beam("timber", e.at(i > 1 ? 0.055 : 0, top, 0), e.at(e.len + (last ? 0 : 0.055), top, 0), 0.11, wood, false, 0.045);
  }
  for (const [u, v] of returns ? points.slice(1, -1) : points.slice(0, -1)) beam("timber", at(u, v, foot), at(u, v, top - 0.02), 0.085, RAIL);
}

function balconies() {
  const { batches } = getBuildingContext(), board = sawnBaluster(), out = 6.5, edge = -0.4, end = -10.1;
  const slab = (ring, top, low, open) => {
    const outline = ring.map(([u, v]) => plan(u, v));
    polygonSurface(outline, batches.plaster, color(CONCRETE), () => top);
    polygonSurface(outline, batches.plaster, color(CONCRETE), () => low, true);
    for (const k of open) { const e = segment(outline[k], outline[(k + 1) % outline.length], 1); facadePanel(e, "plaster", 0, e.len, low, low, top, top, color(0xb9b2a2)); }
  };
  // Long balcony: the whole front, turned along the east side as far as the garden.
  slab([[W, F], [W, edge], [out, edge], [out, end], [E, end], [E, F]], FLOOR, FLOOR - 0.15, [0, 1, 2, 3]);
  guard([[W + 0.05, F + 0.02], [W + 0.05, edge - 0.08], [out - 0.08, edge - 0.08], [out - 0.08, end + 0.05]], FLOOR, board, { returns: true });
  beam("timber", at(out - 0.08, end + 0.05, FLOOR), at(out - 0.08, end + 0.05, FLOOR + 1), 0.085, RAIL);
  const l = -4.32, r = 4.36, deep = -0.6;
  slab([[l, F], [l, deep], [r, deep], [r, F]], LOFT, LOFT - 0.13, [0, 1, 2]);
  guard([[l + 0.06, F + 0.02], [l + 0.06, deep - 0.08], [r - 0.06, deep - 0.08], [r - 0.06, F + 0.02]], LOFT, board, { seed: 4, returns: true });
  board.dispose();
  satelliteDish(side([W, F], [E, F], -1), front(4.72), 21.35, 0.95, 0.34, [front(r - 0.06), 21, 0.82]);
}

/** Split logs: dry under the balcony, on its ledge, and a round heap against the west side. */
function firewood() {
  const stack = side([E, -5.95], [E, F - 0.15], 1), foot = (u) => { const [x, , z] = stack.at(u, 0, 0.3); return ground(x, z); };
  logPile(stack, 0, stack.len, foot, (u) => Math.min(16.92, mix(16.95, 16.1, u / stack.len) + 0.08 * Math.sin(u * 3)), 0.5, 1281, color(0xf3e2d0).multiplyScalar(1.5), 0.45);
  const heap = side([W, -10.3], [W, -3.4], -1), low = (u) => { const [x, , z] = heap.at(u, 0, 0.9); return ground(x, z) - 0.03; };
  logPile(heap, 0, heap.len, low, (u) => low(u) + 0.35 + 1.35 * Math.sqrt(Math.max(0, 1 - (u / heap.len * 2 - 1) ** 2)), 1.25, 1282, 0x8f8779, 1.1);
}

/** Walls of concrete blocks, stair and slab between them. */
function garden() {
  const top = (line) => (x) => { const i = Math.max(1, line.findIndex((p) => p[0] >= x - 1e-6)), [p, q] = [line[i - 1], line[i]]; return mix(p[2], q[2], (x - p[0]) / (q[0] - p[0])); };
  for (const line of [LEDGE_WALL, GARDEN_WALL]) renderedWall(line.map(([x, z]) => [x, z]), { width: 0.2, topAt: top(line), shade: BLOCK, material: "block", foot: 0.6 });
  const [x0, x1, z0, z1, level] = GARDEN_SLAB, middle = (x0 + x1) / 2, low = 14.2;
  // Ends of both walls, turned back along the stair.
  for (const [x, y] of [[LEDGE_WALL.at(-1)[0] - 0.1, 14.86], [GARDEN_WALL[0][0] + 0.1, 14.62]]) renderedWall([[x, z1 + 0.99], [x, z1 - 0.1]], { width: 0.2, topAt: () => Math.max(y, 14.95), shade: BLOCK, material: "block", base: () => 13.7 });
  flight({ from: [middle, z1, level], to: [middle, z1 + 1.36, low], width: 1.4, count: 5, flanks: false }, 0xd9d2c2, "plaster");
  castSlab((x, z, y) => [x, y, z], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], () => level, level - 0.35, 0xb7b2a6);
}

const HEATHER = [0xb8639a, 0xcf7cae, 0x96507a, 0xa87468], ASTER = [0x9a78b8, 0xb08fc8, 0x8564a6], PALE = [0xfff6d8, 0xfffcf0, 0xffee9e], CRIMSON = [0xc22434, 0xd8304a, 0x9c1c2c];
const RUSSET = [0x6b3f36, 0x7d4a3a, 0x56382f, 0x5a5a34], COTONEASTER = [0x3f5230, 0x4d5e36, 0x344527, 0x75493a], CREEPING = [0x5f7a3a, 0x74893f, 0x55702f], MUSTARD = [0x6d9a3e, 0x7fae48, 0x5b8636];

/** Flowers above the wall in October (IibQbZ, 0O6tLN): heather beside the stair, dahlias along the fence, trailing cotoneaster. */
function flowers() {
  for (const [i, [x, z, r]] of [[-46.2, 168.95, 0.42], [-45.6, 168.8, 0.5], [-44.95, 168.75, 0.52], [-44.3, 168.65, 0.48], [-45.3, 168.35, 0.42]].entries()) flowerCushion(x, z, r, 0.36 + 0.06 * (i % 3), HEATHER, i);
  flowerCushion(-46.72, 169.4, 0.24, 0.16, [0xc9c27a, 0x8c9a4e], 7);
  for (const [i, [x, z, h]] of [[-43.75, 168.4, 1.15], [-43.3, 168.0, 1.4], [-42.8, 168.35, 1.05]].entries()) floweringPlant(x, z, h, 0.42, [0x7a3038, 0x8c4a40], { heads: 40, size: 0.035, leaves: 360, seed: i, foliage: RUSSET });
  for (const [i, [x, z]] of [[-44.4, 167.2], [-43.5, 167.0], [-42.6, 167.3], [-43.0, 166.6]].entries()) floweringPlant(x, z, 1.35 + 0.12 * (i % 2), 0.34, ASTER, { heads: 60, size: 0.04, leaves: 200, seed: 10 + i });
  const fence = [[-41.9, 167.75], [-38.0, 167.2], [-34.8, 165.75], [-31.8, 163.9]];
  let k = 0;
  for (let i = 1; i < fence.length; i++) {
    const [p, q] = [fence[i - 1], fence[i]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.62);
    for (let j = 0; j < n; j++, k++) {
      const x = mix(p[0], q[0], (j + 0.5) / n), z = mix(p[1], q[1], (j + 0.5) / n) - 0.25 * (k % 2), red = k % 7 === 3 || k % 7 === 6 || (x > -34.5 && k % 3 === 0);
      floweringPlant(x, z, 0.95 + 0.16 * ((k * 5) % 4), 0.42, red ? CRIMSON : PALE, { heads: 16 + (k % 7), size: 0.072, leaves: 300, seed: 30 + k });
    }
  }
  const on = (x) => { const i = Math.max(1, GARDEN_WALL.findIndex((p) => p[0] >= x)), [p, q] = [GARDEN_WALL[i - 1], GARDEN_WALL[i]], t = (x - p[0]) / (q[0] - p[0]); return [x, mix(p[1], q[1], t) + 0.1, mix(p[2], q[2], t)]; };
  trailingPlant([-44.0, -42.6, -41.0].map(on), { high: 0.16, deep: 0.9, fall: 0.26, density: 420, tones: CREEPING, seed: 2 });
  trailingPlant([-41.4, -39.5, -37.4].map(on), { high: 0.62, deep: 1.0, fall: 0.4, density: 640, tones: [...COTONEASTER, 0x7d4d3a, 0x6b4634], seed: 3 });
  trailingPlant([-37.5, -36.5, -34.6, -33.0].map(on), { high: 0.5, deep: 0.9, fall: 0.46, density: 640, tones: COTONEASTER, seed: 4 });
  groundCover([[-37.0, 156.0], [-30.2, 155.2], [-29.7, 160.4], [-31.4, 161.0], [-35.9, 162.4]], 0.34, 34, MUSTARD, 5);
}

export function addRoadChalet() {
  walls();
  carpentry();
  roof();
  balconies();
  firewood();
  garden();
  flowers();
}
