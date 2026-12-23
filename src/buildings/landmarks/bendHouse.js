// House 3 in the bend of Le Villard, drawn from six panoramas of October 2024 solved together (see world/bendHouse.js):
// white house under a dark steel roof, glazed veranda on its north gable, terrace over the garage with its plank guard,
// log store under tiles, wall of the road and little shed of split slates behind it.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { bendAt, COURT, LANDING, ROAD_WALL, STEPS, TERRACE } from "../../world/bendHouse.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { plankGuard } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { ball, beam, box, chimneyHead, facadePanel, fixtureBox, flowerBox, object, openGlazing, plank, polygonSurface, segment, setDoor, shapedBaluster, windowFrame } from "../primitives.js";
import { renderedWall, rubbleWall } from "../stonework.js";

const WHITE = 0xe9e3d6, SALMON = 0xb98a6d, BOARDS = 0xa0634a, FRAME = 0x6b3f2e, DARK = 0x4f3326, STEEL = 0x7f888b, FOLD = 0x3f454a, STONE = 0xd2ccbd, GUARD = 0xe2bc9e, CONCRETE = 0xb3a797, SLATE = 0x5b6066;
const { side, wall } = houseKit(bendAt);
const W = -10.04, E = -1.2, N = 0.8, S = 8.97, RIDGE = -5.01, LONG = 9.97, BALCONY = 10.27, STORE = -6.55;
const roof = (x) => -14.67 - (x > RIDGE ? 0.3055 : 0.3145) * Math.abs(x - RIDGE);
const along = (x) => x - W;

function mainRoof() {
  const uv = ([x, y, z]) => { const a = x + 50.7, b = z - 276.8; return [(0.423 * a + 0.906 * b) * 0.28, (0.906 * a - 0.423 * b) * 0.25 + y * 0.14]; };
  const height = (x, z) => roof((x + 50.7) * 0.906 - (z - 276.8) * 0.423), piece = (x0, x1) => [[x0, 0], [x1, 0], [x1, LONG], [x0, LONG]].map(([x, t]) => bendAt(x, t));
  roofing([[piece(RIDGE, 0), height, "slate", STEEL], [piece(-11.15, RIDGE), height, "slate", STEEL]], uv, { fascia: FOLD, timber: BOARDS });
  // Scalloped barge boards under the folded edge of both gables.
  const curve = new T.Shape(Array.from({ length: 7 }, (_, k) => new T.Vector2(-0.5 * Math.cos((k * Math.PI) / 6), -Math.sin((k * Math.PI) / 6))));
  const scallop = new T.ExtrudeGeometry(curve, { depth: 1, bevelEnabled: false });
  for (const t of [0.05, LONG - 0.05]) for (const [x0, x1] of [[-11.1, RIDGE], [RIDGE, -0.05]]) {
    const at = (x, d) => { const [px, pz] = bendAt(x, t); return [px, roof(x) - d, pz]; };
    plank("timber", at(x0, 0.2), at(x1, 0.2), 0.04, 0.2, DARK);
    const n = Math.round((x1 - x0) / 0.24);
    for (let k = 0; k < n; k++) { const [x, y, z] = at(mix(x0, x1, (k + 0.5) / n), 0.29); object(scallop, "timber", x, y, z, (x1 - x0) / n, 0.075, 0.035, Math.atan2(0.423, 0.906), DARK); }
  }
  scallop.dispose();
  const [cx, cz] = bendAt(-4.25, 4.95), yaw = Math.atan2(0.423, 0.906);
  box("plaster", cx, -14.3, cz, 0.68, 1.1, 0.68, yaw, 0x938d82);
  chimneyHead(cx, -13.42, cz, 0.68, yaw, 0x938d82);
  // Rain pipes from the gutter of the east side, back to the wall and down.
  for (const [x, t, x1, t1, low] of [[0.06, 0.4, E + 0.08, N + 0.12, LANDING - 0.6], [-11.21, 0.4, W - 0.08, N + 0.12, -20.9]]) {
    const at = (a, b, y) => { const [px, pz] = bendAt(a, b); return [px, y, pz]; }, y = roof(x);
    for (const [a, b] of [[at(x, t, y - 0.1), at(x, t, y - 0.3)], [at(x, t, y - 0.3), at(x1, t1, y - 0.85)], [at(x1, t1, y - 0.85), at(x1, t1, low)]]) beam("paint", a, b, 0.085, FOLD, true);
  }
}

/** Roller blind of thin boards pushed out at its foot. */
function blind(e, u, top, width, drop, out) {
  const n = 10, q = [e.at(u - width / 2, top, 0.06), e.at(u + width / 2, top, 0.06), e.at(u + width / 2, top - drop, out), e.at(u - width / 2, top - drop, out)];
  for (let k = 0; k < n; k++) {
    const p = (s, t) => q[0].map((_, i) => mix(mix(q[0][i], q[1][i], s), mix(q[3][i], q[2][i], s), t));
    beam("timber", p((k + 0.5) / n, 0), p((k + 0.5) / n, 1), width / n - 0.006, color(0x9a6a48).multiplyScalar(0.9 + 0.2 * (((k * 3) % 5) / 4)), false, 0.02);
  }
  for (const s of [-1, 1]) beam("paint", e.at(u + (s * width) / 2, top - 0.75, 0.05), q[s < 0 ? 3 : 2], 0.025, 0x6d5c4c);
}

function walls() {
  const split = [-16.42, "plaster", WHITE], loft = [99, "timber", BOARDS];
  wall([W, N], [E, N], 1, roof, all(split, loft), { ridge: RIDGE });
  const west = wall([W, N], [W, S], -1, roof, all(split, loft)), east = wall([E, N], [E, S], 1, roof, all(split, loft));
  const south = wall([W, S], [E, S], -1, roof, [[along(STORE), [split, loft]], [99, [[-21.9, "stone", STONE], [TERRACE - 0.1, "plaster", SALMON], split, loft]]], { ridge: RIDGE });
  const v = (t) => t - N;
  // East side, over the terrace.
  openGlazing(east, v(3.03), -16.92, 1.15, 0.98, FRAME);
  openGlazing(east, v(2.95), TERRACE + 1.03, 1.45, 2.02, FRAME, true);
  openGlazing(east, v(6.74), -19.78, 1.35, 1.15, FRAME);
  fixtureBox(east, "plaster", v(6.74), -20.4, 0.08, 1.6, 0.08, 0.22, 0xcfc3a8);
  flowerBox(east, v(6.74), -20.2, 0.2, 1.15, [0xb8437a, 0xd87aa4, 0xc22f3a], { box: DARK, seed: 3 });
  // Striped awning on its two arms.
  const [a0, a1] = [v(4.85), v(8.5)], { batches } = getBuildingContext(), stripes = 22;
  for (let k = 0; k < stripes; k++) {
    const p = mix(a0, a1, k / stripes), q = mix(a0, a1, (k + 1) / stripes), tone = color(k % 2 ? 0xe3cb98 : 0x8b5c34);
    const [h, l] = [-18.66, -19.1], A = east.at(p, h, 0.06), B = east.at(q, h, 0.06), C = east.at(q, l, 1.15), D = east.at(p, l, 1.15), C1 = east.at(q, l - 0.17, 1.16), D1 = east.at(p, l - 0.17, 1.16);
    batches.paint.quad(D, C, B, A, tone); batches.paint.quad(A, B, C, D, tone);
    batches.paint.quad(D1, C1, C, D, tone); batches.paint.quad(D, C, C1, D1, tone);
  }
  beam("paint", east.at(a0, -18.62, 0.07), east.at(a1, -18.62, 0.07), 0.09, 0xcfc8b6, true);
  for (const u of [a0 + 0.25, a1 - 0.25]) beam("paint", east.at(u, -19.35, 0.05), east.at(u, -19.12, 1.12), 0.03, 0xb8b0a0);
  // Downhill gable: three windows under their blinds, window and door on the balcony, vent and dish in the boards.
  for (const x of [-3.18, -5.7, -8.2]) {
    openGlazing(south, along(x), -17.12, 1.3, 1.22, FRAME);
    fixtureBox(south, "plaster", along(x), -17.78, 0.08, 1.55, 0.08, 0.2, 0xcfc3a8);
    blind(south, along(x), -16.52, 1.26, 1.02, 0.42);
  }
  openGlazing(south, along(-8.2), -19.8, 1.25, 1.25, FRAME);
  fixtureBox(south, "plaster", along(-8.2), -20.47, 0.08, 1.5, 0.08, 0.2, 0xcfc3a8);
  openGlazing(south, along(-4.52), TERRACE + 1.0, 1.3, 1.96, FRAME, true);
  const [ox, oy, oz] = south.at(along(RIDGE), -15.4, 0.02);
  ball("paint", ox, oy, oz, 0.3, 0.42, 0.05, south.yaw, DARK);
  ball("glass", ox, oy, oz, 0.22, 0.34, 0.07, south.yaw, 0x2b3036);
  const [dx, dy, dz] = south.at(along(-6.3), -15.95, 0.5);
  ball("paint", dx, dy, dz, 0.36, 0.4, 0.05, south.yaw + 0.25, 0xd3d2cc);
  beam("zinc", south.at(along(-6.3), -16.05, 0), [dx, dy - 0.05, dz], 0.04, 0x8b9294);
  // Uphill gable and west side.
  const north = side([W, N], [E, N], 1);
  windowFrame(north, along(-7.9), -16.86, 0.85, 0.85, FRAME);
  fixtureBox(north, "plaster", along(-7.9), -17.36, 0.08, 1.05, 0.08, 0.2, 0xcfc3a8);
  windowFrame(north, along(-2.35), -19.35, 0.95, 0.75, FRAME);
  windowFrame(west, v(3.2), -17.1, 0.95, 1.1, FRAME);
  windowFrame(west, v(6.4), -17.1, 0.95, 1.1, FRAME);
}

/** Glazed veranda with its cross gable, landing in front of its door and wooden steps down to the garden. */
function veranda() {
  const { batches } = getBuildingContext(), x0 = -6.1, x1 = -3.43, F = N - 1.15, floor = -18.35, sill = -17.38, eave = -16.3, door = -5.32;
  const front = side([x0, F], [x1, F], 1), eastSide = side([x1, F], [x1, N], 1), westSide = side([x0, F], [x0, N], -1), u = (x) => x - x0;
  polygonSurface([[x0, F], [x1, F], [x1, N], [x0, N]].map((p) => bendAt(...p)), batches.timber, color(DARK), () => floor - 0.16, true);
  polygonSurface([[x0, F], [x1, F], [x1, N], [x0, N]].map((p) => bendAt(...p)), batches.timber, color(0x7a5a44), () => floor);
  const baluster = shapedBaluster(), row = (e, a, b, low, high) => {
    const n = Math.max(1, Math.round((b - a) / 0.15));
    for (let k = 0; k < n; k++) { const [x, , z] = e.at(mix(a, b, (k + 0.5) / n), 0, 0.03); object(baluster, "timber", x, (low + high) / 2, z, ((b - a) / n) * 0.96, high - low, 0.035, e.yaw, color(FRAME).multiplyScalar(0.85 + 0.25 * (((k * 5) % 7) / 6))); }
    fixtureBox(e, "timber", (a + b) / 2, high + 0.03, 0.04, b - a + 0.06, 0.07, 0.17, DARK);
    fixtureBox(e, "timber", (a + b) / 2, low - 0.08, 0.02, b - a, 0.18, 0.09, DARK);
  };
  row(front, u(door) + 0.02, front.len, floor, sill);
  row(eastSide, 0, eastSide.len, floor, sill);
  for (const [e, a, b] of [[front, u(door), front.len], [eastSide, 0, eastSide.len], [westSide, 0, westSide.len]]) facadePanel(e, "timber", a, b, floor - 0.16, floor - 0.16, sill, sill, color(DARK));
  // Panes between posts.
  const mid = (sill + eave) / 2, tall = eave - sill;
  for (const [a, b] of [[u(door) + 0.08, u(-4.42)], [u(-4.36), front.len - 0.06]]) openGlazing(front, (a + b) / 2, mid, b - a, tall, FRAME, true);
  openGlazing(eastSide, eastSide.len / 2, mid, eastSide.len - 0.1, tall, FRAME, true);
  openGlazing(westSide, westSide.len / 2, mid, westSide.len - 0.1, tall, FRAME, true);
  openGlazing(front, u((x0 + door) / 2), floor + 0.06 + (eave - floor) / 2, 0.7, eave - floor - 0.12, FRAME, true);
  for (const x of [x0, door + 0.02, -4.39, x1]) { const p = bendAt(x, F); beam("timber", [p[0], floor - 0.16, p[1]], [p[0], eave + 0.06, p[1]], 0.12, FRAME); }
  // Roof: one slope from the wall with a cross gable over the middle.
  const low = -16.28, high = -15.62, edge = F - 0.32, [r0, r1] = [x0 - 0.22, x1 + 0.28], c = -4.75, half = 0.72, tip = -15.62;
  const at = (x, y, t) => { const [px, pz] = bendAt(x, t); return [px, y, pz]; }, uvs = (p) => [p[0] * 0.28 - p[2] * 0.13, p[2] * 0.25 + p[1] * 0.3];
  const face = (...p) => { const tone = color(STEEL), low3 = p.map(([x, y, z]) => [x, y - 0.05, z]); for (let k = 1; k < p.length - 1; k++) { topQuad(batches.slate, p[0], p[k], p[k + 1], tone, uvs); topQuad(batches.timber, low3[0], low3[k], low3[k + 1], color(DARK), uvs, true); } };
  const wallLine = N, back = at(c, tip, mix(wallLine, edge, 0.02));
  face(at(r0, low, edge), at(c - half, low, edge), back, at(r0, high, wallLine));
  face(at(c + half, low, edge), at(r1, low, edge), at(r1, high, wallLine), back);
  face(at(c - half, low, edge), at(c, tip, edge), back);
  face(at(c, tip, edge), at(c + half, low, edge), back);
  for (const s of [-1, 1]) { plank("paint", at(c + s * half, low - 0.02, edge - 0.02), at(c, tip - 0.02, edge - 0.02), 0.03, 0.12, 0x6f6a63); plank("timber", at(c + s * half, low - 0.11, edge), at(c, tip - 0.12, edge), 0.03, 0.09, FRAME); }
  // Small triangle of glass in the gable, over the lintel.
  const g = [front.at(u(c - half + 0.12), low + 0.02, 0), front.at(u(c + half - 0.12), low + 0.02, 0), front.at(u(c), tip - 0.16, 0)];
  batches.glass.tri(g[1], g[0], g[2], color(0x59656c), [[0, 0], [1, 0], [0.5, 1]]);
  batches.glass.tri(g[0], g[1], g[2], color(0x59656c), [[0, 0], [1, 0], [0.5, 1]]);
  beam("timber", front.at(u(c), low, 0.02), front.at(u(c), tip - 0.12, 0.02), 0.07, FRAME);
  fixtureBox(front, "timber", front.len / 2, eave + 0.03, 0, front.len + 0.1, 0.13, 0.12, FRAME);
  for (const [a, b] of [[r0, c - half], [c + half, r1]]) beam("paint", at(a, low - 0.05, edge - 0.05), at(b, low - 0.05, edge - 0.05), 0.08, FOLD, true);
  // Landing before the door, its guard, and the steps along the front.
  const L0 = -6.75, L1 = -5.25, out = F - 0.95, landing = side([L0, out], [L1, out], 1), foot = -3.05;
  polygonSurface([[L0, out], [L1, out], [L1, F], [L0, F]].map((p) => bendAt(...p)), batches.timber, color(0x7a5a44), () => floor);
  polygonSurface([[L0, out], [L1, out], [L1, F], [L0, F]].map((p) => bendAt(...p)), batches.timber, color(DARK), () => floor - 0.14, true);
  row(landing, 0.02, landing.len, floor, sill);
  row(side([L0, out], [L0, F], -1), 0, F - out, floor, sill);
  for (const x of [L0 + 0.06, L1]) { const [px, pz] = bendAt(x, out + 0.06); beam("timber", [px, ground(px, pz) - 0.1, pz], [px, sill + 0.05, pz], 0.12, DARK); }
  const [gx, gz] = bendAt(foot, out + 0.45), bottom = ground(gx, gz), count = Math.round((floor - bottom) / 0.2);
  for (let k = 1; k < count; k++) {
    const x = mix(L1, foot, (k - 0.4) / (count - 1)), y = mix(floor, bottom, k / count), [px, pz] = bendAt(x, out + 0.47);
    box("timber", px, y - 0.025, pz, 0.28, 0.05, 0.86, Math.atan2(0.423, 0.906), 0x86705c);
  }
  for (const t of [out + 0.06, out + 0.9]) plank("timber", at(L1, floor - 0.14, t), at(foot, bottom, t), 0.05, 0.24, DARK);
  beam("timber", at(L1, sill, out + 0.05), at(foot + 0.1, bottom + 0.95, out + 0.05), 0.07, DARK);
  beam("timber", at(foot + 0.1, bottom - 0.1, out + 0.05), at(foot + 0.1, bottom + 1, out + 0.05), 0.09, DARK);
  for (let k = 1; k < 9; k++) { const s = k / 9; beam("timber", at(mix(L1, foot, s), mix(floor, bottom, s), out + 0.05), at(mix(L1, foot, s), mix(sill, bottom + 0.95, s), out + 0.05), 0.035, FRAME); }
  // Braces under the veranda.
  for (const x of [x1 - 0.1, door]) beam("timber", at(x, floor - 0.2, F + 0.08), at(x, floor - 1.15, N), 0.12, DARK);
}
function topQuad(batch, a, b, c, tone, uvs, under = false) {
  const flip = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0;
  const [p, q] = flip !== under ? [c, b] : [b, c];
  batch.tri(a, p, q, tone, [uvs(a), uvs(p), uvs(q)]);
}

/** Long narrow slabs in broken courses along the gables, over a dark bed that shows in the joints. */
function slabFloor(points, level, shade) {
  const { batches } = getBuildingContext(), batch = batches.aged ?? batches.plaster, wide = 0.24, long = 1.2;
  const local = points.map(([x, z]) => { const a = x + 50.7, b = z - 276.8; return [0.906 * a - 0.423 * b, 0.423 * a + 0.906 * b]; });
  const cut = (ring, axis, at, keep) => ring.flatMap((p, k) => {
    const q = ring[(k + 1) % ring.length], inP = (p[axis] - at) * keep >= 0, inQ = (q[axis] - at) * keep >= 0, s = (at - p[axis]) / (q[axis] - p[axis] || 1);
    return [...(inP ? [p] : []), ...(inP !== inQ ? [[mix(p[0], q[0], s), mix(p[1], q[1], s)]] : [])];
  });
  polygonSurface(points, batch, color(0x4a443d), () => level - 0.012);
  const [t0, t1] = [Math.min(...local.map((p) => p[1])), Math.max(...local.map((p) => p[1]))], [a0, a1] = [Math.min(...local.map((p) => p[0])), Math.max(...local.map((p) => p[0]))];
  for (let j = 0; t0 + j * wide < t1; j++) {
    const row = cut(cut(local, 1, t0 + j * wide + 0.004, 1), 1, t0 + (j + 1) * wide - 0.004, -1);
    for (let i = -1; a0 + i * long < a1; i++) {
      const from = a0 + (i + ((j * 2) % 5) / 5) * long, piece = cut(cut(row, 0, from + 0.004, 1), 0, from + long - 0.004, -1);
      const area = piece.reduce((sum, p, k) => { const q = piece[(k + 1) % piece.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
      if (piece.length < 3 || Math.abs(area) < 0.01) continue;
      const tone = color(shade).multiplyScalar(0.92 + 0.16 * (Math.abs(Math.sin(i * 127.1 + j * 311.7) * 4375.85) % 1));
      polygonSurface(piece.map((p) => bendAt(...p)), batch, tone, () => level);
    }
  }
}

/** Straight flight going down: treads, risers and both flanks in one skin, nothing hidden between two steps. */
function flight({ from, to, width, count }, shade, material = "aged") {
  const run = Math.hypot(to[0] - from[0], to[1] - from[1]), e = segment(from, to, 1), { batches } = getBuildingContext(), batch = batches[material] ?? batches.plaster;
  const turned = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0, half = width / 2, wide = run / (count - 1);
  const quad = (points, tone) => batch.quad(...(turned ? points : points.slice().reverse()), tone);
  for (let k = 0; k < count - 1; k++) {
    const y = mix(from[2], to[2], (k + 1) / count), next = mix(from[2], to[2], (k + 2) / count), [u, v] = [k * wide, (k + 1) * wide], foot = Math.max(to[2] - 0.3, y - 0.75);
    const tone = color(shade).multiplyScalar(0.94 + 0.1 * (((k * 5) % 7) / 6)), at = (s, h, d) => e.at(s, h, d);
    quad([at(u, y, half), at(u, y, -half), at(v, y, -half), at(v, y, half)], tone);
    quad([at(v, y, half), at(v, y, -half), at(v, next - (k === count - 2 ? 0.25 : 0), -half), at(v, next - (k === count - 2 ? 0.25 : 0), half)], tone);
    quad([at(u, foot, half), at(u, y, half), at(v, y, half), at(v, foot, half)], tone);
    quad([at(u, foot, -half), at(v, foot, -half), at(v, y, -half), at(u, y, -half)], tone);
  }
}

function terrace() {
  const { batches } = getBuildingContext(), corner = [3.9, BALCONY], stairTop = [8.26, 6.18];
  const plan = (p) => bendAt(...p), deck = [plan([E, N]), [-48.72, 276.78], [-48.66, 278.8], [-46.98, 278.8], [-46.8, 279.5], [-41.2, 277.6], plan(stairTop), plan(corner), plan([STORE, BALCONY]), plan([STORE, S]), plan([E, S])];
  slabFloor(deck, TERRACE, 0xa39382);
  polygonSurface([[STORE, S], [E, S], [E, BALCONY], [STORE, BALCONY]].map(plan), batches.plaster, color(SALMON), () => TERRACE - 0.2, true);
  const front = side([STORE, BALCONY], corner, -1), flank = side(corner, stairTop, -1), end = side([STORE, S], [STORE, BALCONY], -1);
  const edge = (e) => facadePanel(e, "plaster", 0, e.len, TERRACE - 0.2, TERRACE - 0.2, TERRACE, TERRACE, color(WHITE), 0.0);
  for (const e of [front, flank, end]) { edge(e); plankGuard(e, 0.02, e.len - 0.02, TERRACE + 0.03, -0.05, GUARD, { height: 1, width: 0.12, pitch: 0.165 }); }
  // Garage under it: white side and flank, three board leaves on their rail, dark steel edge.
  const foot = (e, u) => { const [x, , z] = e.at(u, 0, 0.2); return ground(x, z) - 0.25; }, tone = color(WHITE), G = 1.2 + 0.05, u = (x) => x - STORE;
  const inner = side([-G, S], [-G, BALCONY - 0.02], -1);
  facadePanel(inner, "plaster", 0, inner.len, COURT - 0.5, COURT - 0.5, TERRACE - 0.2, TERRACE - 0.2, tone);
  for (let k = 0; k < 6; k++) { const [a, b] = [k / 6, (k + 1) / 6].map((s) => s * flank.len); facadePanel(flank, "plaster", a, b, foot(flank, a), foot(flank, b), TERRACE - 0.2, TERRACE - 0.2, tone); }
  const [d0, d1, head] = [u(-0.8), u(3.45), -21.85];
  for (const [a, b, top] of [[u(-G), d0, null], [d1, u(3.9), null]]) facadePanel(front, "plaster", a, b, foot(front, a), foot(front, b), top ?? TERRACE - 0.2, top ?? TERRACE - 0.2, tone);
  facadePanel(front, "plaster", d0, d1, head, head, TERRACE - 0.2, TERRACE - 0.2, tone);
  const boards = 26;
  for (let k = 0; k < boards; k++) {
    const a = mix(d0, d1, (k + 0.5) / boards), leaf = Math.floor(k / 9), lowest = foot(front, a) + 0.27;
    fixtureBox(front, "timber", a, (lowest + head) / 2, -0.1 + (leaf === 1 ? 0.05 : 0), (d1 - d0) / boards - 0.006, head - lowest, 0.04, color(0xb47655).multiplyScalar(0.9 + 0.2 * (((k * 7) % 5) / 4)));
  }
  for (const a of [d0, d1]) facadePanel(side([a + STORE, BALCONY - 0.14], [a + STORE, BALCONY], a === d0 ? 1 : -1), "plaster", 0, 0.14, COURT - 0.3, COURT - 0.3, head, head, tone);
  const lip = u(-G) - 0.05;
  fixtureBox(front, "paint", (lip + front.len) / 2, TERRACE - 0.18, 0.05, front.len - lip, 0.16, 0.07, FOLD);
  fixtureBox(flank, "paint", flank.len / 2, TERRACE - 0.18, 0.05, flank.len, 0.16, 0.07, FOLD);
  beam("paint", front.at(lip, TERRACE - 0.36, 0.1), front.at(front.len, TERRACE - 0.36, 0.1), 0.1, FOLD, true);
  beam("paint", front.at(front.len - 0.08, TERRACE - 0.38, 0.08), front.at(front.len - 0.08, foot(front, front.len - 0.1) + 0.2, 0.08), 0.08, FOLD, true);

  // Cellar door and double door of the old garage, under the balcony.
  const south = side([W, S], [E, S], -1), base = COURT - 0.12;
  setDoor(south, along(-5.78), base, 0.86, 2.15, FRAME);
  fixtureBox(south, "glass", along(-5.78), base + 1.35, 0.13, 0.5, 1.05, 0.03, 0x3b464c);
  fixtureBox(south, "timber", along(-3.2), base + 1.15, 0.05, 2.75, 2.35, 0.05, DARK);
  for (let k = 0; k < 4; k++) {
    const c = along(-3.2) + (k - 1.5) * 0.67;
    for (const s of [-0.24, 0, 0.24]) fixtureBox(south, "timber", c + s * 0.9, base + 0.85, 0.1, 0.2, 1.68, 0.04, color(0xab8264).multiplyScalar(0.94 + 0.14 * ((k + s * 4 + 4) % 3) / 2));
    fixtureBox(south, "glass", c, base + 1.98, 0.1, 0.52, 0.42, 0.03, 0x46525a);
    for (const h of [1.72, 2.24]) fixtureBox(south, "timber", c, base + h, 0.11, 0.66, 0.08, 0.05, 0xab8264);
    for (const s of [-1, 1]) fixtureBox(south, "timber", c + s * 0.3, base + 1.98, 0.11, 0.07, 0.5, 0.05, 0xab8264);
  }
  for (const x of [-7, -4.9, -2.9, -0.9]) fixtureBox(south, "plaster", along(x), TERRACE - 0.29, 0.6, 0.16, 0.18, 1.2, SALMON);
  // Garden table and chairs.
  const T0 = side([1.1, 4.6], [1.1, 8], 1);
  fixtureBox(T0, "timber", 1.7, TERRACE + 0.73, 0, 1.7, 0.05, 0.85, 0x5d4a3a);
  for (const a of [-0.75, 0.75]) for (const b of [-0.34, 0.34]) fixtureBox(T0, "timber", 1.7 + a, TERRACE + 0.36, b, 0.07, 0.72, 0.07, 0x4d3c30);
  for (const [a, d, s] of [[1.15, -0.78, -1], [2.2, -0.78, -1], [1.7, 0.8, 1]]) {
    fixtureBox(T0, "timber", a, TERRACE + 0.44, d, 0.46, 0.04, 0.44, 0x8a6b52);
    for (const p of [-0.2, 0.2]) for (const q of [-0.19, 0.19]) fixtureBox(T0, "timber", a + p, TERRACE + (q * s > 0 ? 0.45 : 0.22), d + q, 0.04, q * s > 0 ? 0.9 : 0.44, 0.04, 0x7a5d48);
    for (const h of [0.62, 0.74, 0.86]) fixtureBox(T0, "timber", a, TERRACE + h, d + 0.19 * s, 0.44, 0.07, 0.025, 0x8a6b52);
  }
}

/** Log store west of the balcony: tiles, then grey sheets, two solar panels, fresh boards on a low wall. */
function logStore() {
  const { batches } = getBuildingContext(), x0 = -11.75, x1 = STORE - 0.12, out = 14.45, floor = -24.95, top = (t) => mix(-21.75, -23.2, (t - S) / (out - S));
  const at = (x, y, t) => { const [px, pz] = bendAt(x, t); return [px, y, pz]; }, uv = ([x, y, z]) => [x * 0.9 - z * 0.42, z * 0.95 + x * 0.4 + y * 0.1];
  for (const [t0, t1, material, shade] of [[S, 12.4, "tiles", 0xb45f43], [12.4, out + 0.3, "zinc", 0x9ba19c]]) {
    const q = [at(x0 - 0.2, top(t0), t0), at(x1 + 0.2, top(t0), t0), at(x1 + 0.2, top(t1), t1), at(x0 - 0.2, top(t1), t1)], under = q.map(([x, y, z]) => [x, y - 0.06, z]);
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { topQuad(batches[material], q[i], q[j], q[k], color(shade), uv); topQuad(batches.timber, under[i], under[j], under[k], color(0x9a7a58), uv, true); }
  }
  for (const x of [x0 - 0.18, x1 + 0.18]) plank("timber", at(x, top(S) - 0.1, S), at(x, top(out + 0.3) - 0.1, out + 0.3), 0.04, 0.2, 0x8f5a42);
  beam("paint", at(x0 - 0.2, top(out + 0.3) - 0.1, out + 0.34), at(x1 + 0.2, top(out + 0.3) - 0.1, out + 0.34), 0.09, 0x7a6f68, true);
  const front = side([x0, out], [x1, out], -1), east = side([x1, S + 0.1], [x1, out - 0.1], 1), west = side([x0, S + 0.1], [x0, out - 0.1], -1);
  const n = 24, w = front.len / n, plinth = floor + 0.35;
  for (let k = 0; k < n; k++) fixtureBox(front, "freshTimber", w * (k + 0.5), (plinth + top(out)) / 2 - 0.05, 0.02, w - 0.008, top(out) - plinth - 0.1, 0.03, [0xfff0d6, 0xf5e3c2, 0xfae9cc][(k * 7) % 3]);
  const low = (e, u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; };
  for (let k = 0; k < 6; k++) { const [a, b] = [(front.len * k) / 6, (front.len * (k + 1)) / 6]; facadePanel(front, "stone", a, b, low(front, a), low(front, b), plinth, plinth, color(0xb5ae9f)); }
  for (const t of [S + 0.12, (S + out) / 2, out - 0.06]) for (const x of [x0 + 0.05, x1 - 0.05]) beam("timber", at(x, floor - 0.2, t), at(x, top(t) - 0.08, t), 0.15, 0xa98a62);
  facadePanel(east, "stone", 2.35, 2.95, low(east, 2.6), low(east, 2.6), top(S + 2.4) - 0.1, top(S + 3) - 0.1, color(STONE), 0.03);
  for (const [a, b] of [[0.25, 2.3], [3, east.len - 0.12]]) logPile(east, a, b, (u) => low(east, u) + 0.27, (u) => top(S + 0.1 + u) - 0.2, -0.02, 311 + Math.round(a));
  logPile(west, 0.1, west.len - 0.1, (u) => low(west, u) + 0.27, (u) => top(S + 0.1 + u) - 0.2, -0.02, 310);
  for (const x of [-9.7, -8.25]) {
    const p = (dx, t, lift) => at(x + dx, top(t) + lift, t), q = [p(0, 12.1, 0.08), p(1.38, 12.1, 0.08), p(1.38, 10.3, 0.62), p(0, 10.3, 0.62)];
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { topQuad(batches.glass, q[i], q[j], q[k], color(0x2b3d59), uv); topQuad(batches.paint, q[i], q[j], q[k], color(0x55585a), uv, true); }
    for (let k = 0; k < 4; k++) beam("zinc", q[k], q[(k + 1) % 4], 0.05, 0xb9bec0);
    for (const dx of [0.15, 1.2]) beam("zinc", p(dx, 10.35, 0), p(dx, 10.35, 0.6), 0.035, 0x8c8f90);
  }
}

/** Wall of the road under its thick coping, dry walls and planters of the lawn, steps, guard, letter box and posts. */
function garden() {
  const near = (line) => (x, z) => { let best = Infinity, h = 0; for (let k = 1; k < line.length; k++) { const [a, b] = [line[k - 1], line[k]], dx = b[0] - a[0], dz = b[1] - a[1], s = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - s * dx, z - a[1] - s * dz); if (d < best) { best = d; h = mix(a[2], b[2], s); } } return h; };
  const top = near(ROAD_WALL), plan = ROAD_WALL.map(([x, z]) => [x, z]);
  renderedWall(plan, { width: 0.46, topAt: (x, z) => top(x, z) - 0.24, shade: 0xa49d8e, material: "stone", foot: 1.6 });
  renderedWall(plan, { width: 0.6, topAt: top, shade: 0xa8a294, base: (x, z) => top(x, z) - 0.25 });

  flight(STEPS.road, 0xa9a094);
  flight(STEPS.terrace, 0x9d958a);
  flight(STEPS.court, 0xaaa396);
  const { batches } = getBuildingContext(), slab = batches.aged ?? batches.plaster;
  const landing = [bendAt(E, N - 1.3), bendAt(E, N), [-48.72, 276.78], [-48.72, 276.5], [-47.3, 276.5], [-47.42, 274.55], [-48.9, 274.35], [-49.4, 275.6]];
  polygonSurface(landing, slab, color(CONCRETE), () => LANDING);
  // Rubble under the landing, down to the terrace.
  const drop = segment(bendAt(E, N), [-48.72, 276.78], -1);
  facadePanel(drop, "stone", 0, drop.len, TERRACE - 0.1, TERRACE - 0.1, LANDING - 0.1, LANDING - 0.1, color(STONE));
  fixtureBox(drop, "aged", drop.len / 2, LANDING - 0.055, -0.1, drop.len, 0.12, 0.34, CONCRETE);
  for (const u of [0.3, 1.5, 2.75]) { const p = drop.at(u, LANDING, -0.12); beam("timber", p, [p[0], LANDING + 0.85, p[2]], 0.12, 0x7a5a42); ball("timber", p[0], LANDING + 0.88, p[2], 0.08, 0.07, 0.08, 0, 0x7a5a42); }
  for (const [a, b] of [[0.3, 1.5], [1.5, 2.75]]) for (let k = 0; k < 6; k++) { const p = (s) => drop.at(mix(a, b, s), LANDING + 0.76 - 0.55 * s * (1 - s), -0.12); beam("paint", p(k / 6), p((k + 1) / 6), 0.025, 0xc9c6bc, true); }
  // Dry wall that holds the lawn over the terrace, white planters on it.
  rubbleWall([[-47.12, 276.6], [-46.98, 278.4], [-46.72, 279.4], [-43.8, 278.45], [-41.3, 277.6]], { width: 0.36, topAt: () => -20.36, height: 0.7, shade: 0xb7b0a0, cap: 0xaea797, seed: 303 });
  // Plank guard down the steps, on the lawn side.
  const g = segment([-48.32, 269.85], [-47.42, 274.55], 1), floorAt = (u) => mix(STEPS.road.from[2], LANDING, u / g.len), posts = 4;
  for (let k = 0; k < posts; k++) { const u = 0.05 + ((g.len - 0.1) * k) / (posts - 1); beam("timber", g.at(u, floorAt(u) - 0.35, 0), g.at(u, floorAt(u) + 1.05, 0), 0.1, 0x5f4a3a); }
  for (const h of [0.22, 0.8]) beam("timber", g.at(0, floorAt(0) + h, 0), g.at(g.len, LANDING + h, 0), 0.06, 0x6a5240);
  beam("timber", g.at(-0.05, floorAt(0) + 1.02, 0), g.at(g.len, LANDING + 1.02, 0), 0.09, 0x8f7a64, false, 0.06);
  for (let k = 0; k < 27; k++) { const u = 0.12 + ((g.len - 0.24) * k) / 26; fixtureBox(g, "timber", u, floorAt(u) + 0.53, -0.05, 0.12, 0.88, 0.022, color(0x8a6549).multiplyScalar(0.85 + 0.25 * (((k * 7) % 5) / 4))); }
  // Letter box on its post under a small roof, at the head of the steps.
  const [lx, lz] = [-50.15, 270.55], ly = ground(lx, lz);
  beam("timber", [lx, ly - 0.2, lz], [lx, ly + 1.15, lz], 0.13, 0x6d5a48);
  box("timber", lx, ly + 1.34, lz, 0.42, 0.36, 0.36, 0.3, 0xb08f68);
  for (const s of [-1, 1]) plank("paint", [lx + s * 0.32 * Math.cos(0.3), ly + 1.53, lz - s * 0.32 * Math.sin(0.3)], [lx, ly + 1.7, lz], 0.52, 0.03, 0x8c9193);
}

/** Shed behind the road wall: split slates over its north end, ribbed steel over the rest, posts and boards. */
function shed() {
  const { batches } = getBuildingContext(), flat = ([x, , z]) => [x * 0.36 + z * 0.16, z * 0.34 - x * 0.16];
  const high = [[-40.75, 276.85, -18.2], [-38.95, 275.45, -18.2]], low = [[-39.05, 279.45, -18.92], [-37.15, 278.55, -18.92]], end = [[-37.25, 283, -19.32], [-35.75, 282.3, -19.32]];
  const p = ([x, z, y], lift = 0) => [x, y + lift, z];
  // Courses of uneven slates, each over the head of the one below.
  const rows = 9, at = (s, t, lift) => p(high[0], lift).map((_, i) => mix(mix(p(high[0], lift)[i], p(high[1], lift)[i], s), mix(p(low[0], lift)[i], p(low[1], lift)[i], s), t));
  const chance = (v) => Math.abs(Math.sin(v * 127.1 + 311.7) * 4375.85) % 1;
  for (let r = rows - 1; r >= 0; r--) {
    let s0 = -0.03;
    for (let k = 0; s0 < 1; k++) {
      const v = r * 17 + k, broad = 0.13 + 0.2 * chance(v), s1 = s0 + broad > 0.9 ? 1.03 : s0 + broad, mid = (s0 + s1) / 2, lift = 0.02 * chance(v + 0.3), skew = 0.03 * (chance(v + 0.6) - 0.5);
      beam("rock", at(mid, r / rows - 0.02, 0.04 + lift), at(mid + skew, (r + 1.15 + 0.4 * chance(v + 0.8)) / rows, 0.075 + lift), (s1 - s0) * 2.28 + 0.02, color(SLATE).multiplyScalar(0.72 + 0.6 * chance(v + 0.5)), false, 0.022);
      s0 = s1;
    }
  }
  const under = [p(high[0]), p(high[1]), p(low[1]), p(low[0])];
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) topQuad(batches.timber, under[i], under[j], under[k], color(0x7a5f4a), flat, true);
  const q = [p(low[0], -0.06), p(low[1], -0.06), p(end[1]), p(end[0])], back = q.map(([x, y, z]) => [x, y - 0.05, z]);
  for (const [i, j, k] of [[0, 1, 2], [0, 2, 3]]) { topQuad(batches.slate, q[i], q[j], q[k], color(STEEL), flat); topQuad(batches.timber, back[i], back[j], back[k], color(0x7a5f4a), flat, true); }
  for (const [a, b] of [[q[3], q[2]], [q[0], q[3]]]) plank("paint", [a[0], a[1] - 0.05, a[2]], [b[0], b[1] - 0.05, b[2]], 0.04, 0.13, FOLD);
  plank("zinc", [low[0][0] - 0.02, low[0][2] - 0.02, low[0][1] + 0.12], [low[1][0], low[1][2] - 0.02, low[1][1] + 0.12], 0.03, 0.1, 0x9aa3a4);
  // Open towards the slab; boards on the valley end and under the slates.
  const inside = (a, b, s) => [mix(a[0], b[0], s), mix(a[1], b[1], s), mix(a[2], b[2], s)], posts = [inside(high[0], low[1], 0.07), inside(low[0], low[1], 0.07), inside(end[0], low[1], 0.06), inside(high[1], low[0], 0.12), inside(low[1], low[0], 0.12), inside(end[1], low[0], 0.06)];
  for (const [x, z, y] of posts) beam("timber", [x, ground(x, z) - 0.2, z], [x, y - 0.12, z], 0.13, 0x8a4f3a);
  for (const [a, b] of [[0, 1], [1, 2], [3, 4], [4, 5], [0, 3], [2, 5]]) beam("timber", [posts[a][0], posts[a][2] - 0.16, posts[a][1]], [posts[b][0], posts[b][2] - 0.16, posts[b][1]], 0.12, 0x7a5f4a);
  const boards = (a, b, orient, top) => { const e = segment([posts[a][0], posts[a][1]], [posts[b][0], posts[b][1]], orient), n = Math.round(e.len / 0.16); for (let k = 0; k < n; k++) { const u = (e.len * (k + 0.5)) / n, [x, , z] = e.at(u, 0, 0), y0 = ground(x, z) - 0.05, y1 = top ?? mix(posts[a][2], posts[b][2], u / e.len) - 0.2; fixtureBox(e, "timber", u, (y0 + y1) / 2, 0.03, e.len / n - 0.01, y1 - y0, 0.025, color(0x8f5a45).multiplyScalar(0.85 + 0.25 * (((k * 7) % 5) / 4))); } };
  boards(2, 5, -1, TERRACE + 0.95);
  boards(0, 3, 1);
  const slab = [[-41.25, 277.55], [-39.9, 276.65], [-38.75, 278.4], [-38.4, 279.4], [-39.45, 279.35], [-40.62, 278.95]];
  polygonSurface(slab, batches.aged ?? batches.plaster, color(0xc2beb4), () => TERRACE);
}

export function addBendHouse() {
  mainRoof();
  walls();
  veranda();
  terrace();
  logStore();
  garden();
  shed();
}
