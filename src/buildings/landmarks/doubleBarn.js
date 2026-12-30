// Barns 13 and 142, one building on the « Montée de la Salette »: boards nailed in two rows between limed piers on the valley side,
// weathered boards over mortared rubble on the uphill side, open bay full of firewood on the lane, low shed under white sheets at the foot
// of the gable. Rectified from the panoramas g8488f, oBJWwz, 409ewN, kSIxqq and eoPnMS (October 2024) set on the LiDAR roof; DJI_0118.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { boardWall, climber, sheet } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, fixtureBox, plank, polygonSurface, segment } from "../primitives.js";
import { wireMesh } from "../wireMesh.js";

/** u across the ridge, eastwards; v along it, towards the valley. */
const A = [0.96719, 0.25405], plan = (u, v) => [-125.52 + A[0] * u - A[1] * v, -89.89 + A[1] * u + A[0] * v];
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const across = (x, z) => A[0] * (x + 125.52) + A[1] * (z + 89.89), along = (x, z) => -A[1] * (x + 125.52) + A[0] * (z + 89.89);
const RIDGE = -0.3, KINK = 4.9;
const roof = (u) => (u < RIDGE ? 86 + 0.525 * (u - RIDGE) : u < KINK ? 86 - 0.506 * (u - RIDGE) : 83.37 - 0.335 * (u - KINK));
const shedRoof = (u, v) => 79.27 + 0.021 * u - 0.25 * v;

const W = -5.35, E = 12.2, N = -0.8, S = 4.3, POST = 11.62, BACK = 7.4, LOFT = 79.46;
const SHEET = 0x7d8888, WHITE = 0xe4e8e6, LIME = 0xefe7d8, RUBBLE = 0xb7ac98, OCHRE = 0xb9ab8e, RED = 0xc4845c, BLEACHED = 0xab9784, GREY = 0x9f988a, OAK = 0x9a6a50, DARK = 0x4f3f35;

export function addDoubleBarn() {
  roofs();
  const kit = houseKit(plan);
  uphill(kit);
  valley(kit);
  bay(kit);
  lowShed(kit);
  gardenFence();
}

/** Garden above the lane: posts and wire that hop and bindweed have all but covered (eoPnMS, kSIxqq). */
function gardenFence() {
  const line = [[-113.2, -91.8], [-117, -92.42], [-121.5, -93.3], [-125.6, -94.35]], high = 1.05, mesh = [];
  for (let k = 1; k < line.length; k++) {
    const e = segment(line[k - 1], line[k], 1), spans = Math.round(e.len / 1.9), foot = (u) => { const [x, , z] = e.at(u, 0); return ground(x, z); }, stems = [];
    for (let i = k > 1 ? 1 : 0; i <= spans; i++) { const u = (i / spans) * e.len; beam("timber", e.at(u, foot(u) - 0.25), e.at(u, foot(u) + high + 0.08 + 0.05 * noise(i * 3.1 + k)), 0.048, 0xa89b86, true); }
    for (let i = k > 1 ? 1 : 0; i <= 6; i++) { const u = (i / 6) * e.len, [x, y, z] = e.at(u, foot(u)); mesh.push([x, y + 0.03, y + high, z]); }
    for (let i = 0; i < e.len * 3; i++) {
      const u = (i + 0.5) / 3 + 0.25 * (noise(i * 5.3 + k) - 0.5), top = foot(u) + high * (0.78 + 0.32 * noise(Math.floor(i / 3) * 2.9 + k * 7)), lean = 1.1 * (noise(i * 1.7 + k) - 0.5);
      stems.push([[u, foot(u)], [u + lean * 0.5, mix(foot(u), top, 0.55)], [u + lean, top]]);
    }
    // The leaves stand on both sides of the wire.
    const back = { ...e, at: (u, y, d = 0) => e.at(u, y, -d) };
    for (const [side, some, seed] of [[e, stems, 40], [back, stems.filter((_, i) => i % 2), 460]]) climber(side, some, { tones: [0x7d9444, 0x92a24a, 0xb7b352, 0x66803a, 0xc2a64e], size: 0.13, perMetre: 62, spread: 0.46, deep: 0.16, seed: seed + k * 900 });
  }
  wireMesh(mesh, 0x9fa6a0);
}

function roofs() {
  const p = plan, h = (x, z) => roof(across(x, z)), uv = ([x, y, z]) => [along(x, z) * 0.27, across(x, z) * 0.25 + y * 0.13];
  const [k0, k1, m0, m1] = [p(KINK, -1.12), p(KINK, 4.55), p(KINK, 1.2), p(6.45, 1.2)], strip = p(6.45, 4.6);
  roofing([
    [[p(-6.2, -1.2), p(RIDGE, -1.2), p(RIDGE, 4.45), p(-5.8, 4.1)], h, "zinc", SHEET],
    [[p(RIDGE, -1.2), k0, m0, k1, p(RIDGE, 4.45)], h, "zinc", SHEET],
    [[k0, p(13.2, -1), p(12.95, 4.8), strip, m1, m0], h, "zinc", SHEET],
    [[m0, m1, strip, k1], h, "zinc", 0xa3adab],
  ], uv, { fascia: 0x9ba19e, timber: 0x8d8578 });
  // Downpipe of the lane corner, back to the pier.
  const foot = ground(...plan(E + 0.12, N - 0.05));
  beam("zinc", at(13.15, -0.98, 80.55), at(E + 0.1, -0.86, 79.75), 0.055, 0xa9adab, true);
  beam("zinc", at(E + 0.1, -0.86, 79.75), at(E + 0.1, -0.86, foot + 0.5), 0.055, 0xa9adab, true);
  beam("iron", at(E + 0.1, -0.86, foot + 0.5), at(E + 0.1, -0.86, foot), 0.062, 0x7e4a3a, true);
}

/** Uphill side: rubble in earth mortar, ochre render under the gable, two sheets of boards with uneven feet. */
function uphill({ wall }) {
  const u = (value) => value - W, open = [99, null], rubble = (level) => [level, "limed", 0xd3c6ac], render = (level) => [level, "roughcast", OCHRE], line = (value) => roof(value);
  const e = wall([W, N], [E, N], 1, line, [
    [u(-4.2), [rubble(80.2), render(82.6), open]], [u(3.6), [rubble(80.2), render(81.9), open]], [u(4.5), [rubble(80.2), render(82.6), open]],
    [u(5.05), [rubble(80.15), open]], [u(6.2), [rubble(79.6), open]], [u(11.4), [rubble(79.7), open]], [99, [rubble(79.95), open]],
  ], { ridge: RIDGE });
  const boards = (a, b, foot, seed, depth = 0.03) => boardWall(e, u(a), u(b), () => foot, (s) => roof(s + W) - 0.05, GREY, { width: 0.17, seed, spread: 0.42, depth });
  boards(W, -4.2, 82.62, 1);
  boards(-4.2, RIDGE, 81.92, 4);
  boards(RIDGE, 3.6, 81.92, 9);
  boards(3.6, 4.5, 82.62, 2);
  boards(4.5, 5.05, 80.17, 5);
  boards(5.05, 6.2, 79.62, 3);
  boards(6.2, E, 79.97, 7);
  fixtureBox(e, "timber", u(8.8), 79.83, 0.02, 5.2, 0.25, 0.07, 0xb3aa9a);
  for (const s of [7.9, 10.2]) fixtureBox(e, "timber", u(s), roof(s) - 0.26, 0.1, 0.14, 0.2, 0.34, DARK);
  const side = wall([W, N], [W, S], -1, line, [[99, [[81.4, "limed", LIME], open]]]);
  boardWall(side, 0, side.len, () => 81.42, () => roof(W) - 0.05, BLEACHED, { width: 0.18, seed: 3, spread: 0.42 });
}

/** Valley side: limed piers, a lower and an upper row of boards, stone footing under the lean-to. */
function valley({ wall }) {
  const u = (value) => value - W, open = [99, null], limed = (level) => [level, "limed", LIME], line = (value) => roof(value);
  const e = wall([W, S], [POST, S], -1, line, [
    [u(-3.7), [limed(99)]], [u(-3.07), [limed(80.62), open]], [u(3.06), [[78.4, "masonry", RUBBLE], open]], [u(3.3), [limed(81), open]], [u(3.72), [limed(82.4), open]],
    [u(4.68), [limed(83.1), [99, "timber", DARK]]], [99, [[77.15, "limed", LIME], open]],
  ]);
  const boards = (a, b, foot, top, shade, seed, depth = 0.03) => boardWall(e, u(a), u(b), () => foot, typeof top === "function" ? (s) => top(s + W) : () => top, shade, { width: 0.165, seed, spread: 0.7, depth });
  const high = (s) => roof(s) - 0.05;
  boards(-3.07, 3.06, 78.42, 80.66, RED, 2);
  boards(-3.7, RIDGE, 80.6, high, RED, 5, 0.062);
  boards(RIDGE, 3.3, 80.6, high, RED, 8, 0.062);
  boards(3.3, 3.72, 82.42, high, RED, 1, 0.062);
  // Lean-to: bleached boards at the foot, redder ones above; the two rows of the middle leave the bricks of the wall plate in view.
  boards(4.68, 6.5, 77.17, 80.14, BLEACHED, 3);
  boards(6.5, 9.6, 77.17, 79.98, BLEACHED, 6);
  boards(4.68, 6.5, 80.08, high, RED, 4, 0.062);
  boards(6.5, 9.6, 80.16, 80.72, 0xb98769, 1);
  boards(6.5, 9.4, 80.75, high, RED, 7, 0.062);
  boards(9.6, POST, 77.17, high, 0xb58c70, 9);
  for (const s of [7.1, 7.75, 8.4]) fixtureBox(e, "plaster", u(s), 80.07, 0.03, 0.3, 0.12, 0.09, 0xa77b62);
  for (const s of [6.2, 8.1, 10]) fixtureBox(e, "timber", u(s), roof(s) - 0.24, 0.16, 0.16, 0.2, 0.34, OAK);
}

/** Open bay on the lane: oak post and header, loft, firewood stacked on its three sides. */
function bay({ wall, side }) {
  const { batches } = getBuildingContext(), floor = (u, v) => ground(...plan(u, v)) + 0.03, inside = (y) => () => y;
  const foot = floor(E - 0.3, S);
  // Pier of the uphill corner, inner faces.
  wall([E, N], [E, 0.05], 1, inside(80.35), [[99, [[99, "limed", LIME]]]]);
  wall([POST - 0.1, 0.05], [E, 0.05], -1, inside(80.35), [[99, [[99, "limed", LIME]]]]);
  wall([BACK, -0.35], [POST - 0.1, -0.35], -1, (u) => roof(u), [[99, [[LOFT, "roughcast", 0xcabda2], [99, "timber", DARK]]]]);
  wall([BACK, -0.35], [BACK, S - 0.1], 1, (u) => roof(u), [[99, [[99, "timber", DARK]]]]);
  wall([BACK, S - 0.1], [POST, S - 0.1], 1, (u) => roof(u), [[99, [[99, "timber", DARK]]]]);
  polygonSurface([[BACK, -0.35], [E, -0.35], [E, S], [BACK, S]].map((p) => plan(...p)), batches.gravelGround, color(0xa89c86), (x, z) => ground(x, z) + 0.03);
  // Post on its stone, header under the rafters, loft on its joists, brace, white prop.
  const [px, , pz] = at(POST + 0.16, S - 0.06, 0), yaw = -Math.atan2(A[1], A[0]);
  box("stone", px, foot + 0.08, pz, 0.6, 0.5, 0.55, yaw, 0xc4b9a6);
  box("timber", px, (foot + 0.33 + 80.55) / 2, pz, 0.34, 80.55 - foot - 0.33, 0.3, yaw, 0xb98468);
  const head = roof(POST + 0.16) - 0.33;
  beam("timber", at(POST + 0.16, S + 0.42, head), at(POST + 0.16, N - 0.1, head), 0.3, 0x8d6f5c, false, 0.36);
  beam("timber", at(POST + 0.16, S - 0.2, LOFT - 0.2), at(POST + 0.16, 0, LOFT - 0.2), 0.2, OAK, false, 0.26);
  for (let k = 0; k < 4; k++) beam("timber", at(POST - 0.85 - k * 0.85, S - 0.12, LOFT - 0.17), at(POST - 0.85 - k * 0.85, -0.34, LOFT - 0.17), 0.13, 0x7d5644, false, 0.18);
  const loft = [[BACK, -0.35], [POST + 0.3, 0.05], [POST + 0.3, S - 0.12], [BACK, S - 0.12]].map((p) => plan(...p));
  polygonSurface(loft, batches.timber, color(0xb98a6a), () => LOFT);
  polygonSurface(loft, batches.timber, color(0x8a5f4a), () => LOFT - 0.06, true);
  beam("timber", at(POST + 0.16, S - 0.25, LOFT - 1.15), at(POST + 0.16, S - 1.15, LOFT - 0.3), 0.14, 0xb07a5e);
  box("paint", ...at(POST + 0.2, 0.42, (floor(POST, 0.4) + LOFT - 0.33) / 2), 0.14, LOFT - 0.33 - floor(POST, 0.4), 0.14, yaw, 0xe8e4da);
  // Boards kept on the loft, thrown one over the other, their ends over the lane.
  for (let k = 0; k < 26; k++) {
    const row = Math.floor(k / 9), v = 0.5 + 0.4 * (k % 9) + 0.12 * noise(k * 3.1), y = LOFT + 0.035 + 0.05 * row, out = POST + 0.12 + 0.5 * noise(k * 5.3), swing = 0.5 * (noise(k * 7.7) - 0.5);
    plank("timber", at(out - 2.6, v + swing, y), at(out, v, y + 0.03 * noise(k * 2.3)), 0.24, 0.032, color(0xc09a74).multiplyScalar(1.2 + 0.9 * noise(k * 1.9)));
  }
  // Firewood: long pile behind the post, its cut ends towards the bay, the flanks of its last logs on the lane.
  const level = (e, d) => (s) => { const [x, , z] = e.at(s, 0, d); return ground(x, z) + 0.02; };
  const long = side([BACK, S - 1.35], [POST - 0.1, S - 1.35], 1), low = side([BACK, 0.75], [POST - 0.45, 0.75], -1), back = side([BACK + 0.5, 0.8], [BACK + 0.5, S - 1.4], 1);
  logPile(long, 0.05, long.len, level(long, 0.1), (s) => 78.75 + 0.35 * (s / long.len), 0, 1421, 0xe9ddd0, 0.3);
  logPile(low, 0.05, low.len, level(low, 0.1), (s) => 78.35 + 0.12 * noise(s * 2), 0, 1422, 0xe2d6ca, 0.3);
  logPile(back, 0, back.len, level(back, 0.1), () => 78.95, 0, 1423, 0xd6cbc0, 0.3);
  const base = floor(POST, S - 0.8);
  // Split logs crossed two by two hold the end of the pile, their pale faces and ends sticking out unevenly.
  const pale = (k) => color([0xe8bd8c, 0xd8a878, 0xf0cfa4, 0xcf9a6a][Math.floor(4 * noise(k * 7.3))]).multiplyScalar(2.1);
  for (let k = 0; base + 0.06 + k * 0.105 < 79.05; k++) {
    const y = base + 0.06 + k * 0.105, jog = (s) => noise(k * 4.1 + s * 9.7) - 0.5;
    if (k % 2) for (const i of [0, 1]) {
      const u = POST - 0.03 - 0.42 * i + 0.09 * jog(i);
      beam("timber", at(u, S - 0.3 + 0.16 * jog(i + 2), y), at(u + 0.12 * jog(i + 4), S - 1.36 + 0.16 * jog(i + 6), y + 0.03 * jog(i + 8)), 0.15, pale(k + i * 31), false, 0.1);
    } else for (let i = 0; i < 5; i++) {
      const v = S - 0.4 - 0.22 * i + 0.07 * jog(i), out = POST + 0.08 + 0.14 * jog(i + 5), size = 0.13 + 0.04 * jog(i + 11);
      beam("timber", at(out - 0.7, v, y), at(out, v + 0.05 * jog(i + 13), y + 0.02 * jog(i + 17)), size, pale(k * 3 + i), false, 0.08 + 0.03 * jog(i + 19));
    }
  }
}

/** Low shed along the foot of the gable, under white sheets rusted at the top. */
function lowShed({ wall }) {
  const { batches } = getBuildingContext(), [w, e, top, out] = [-5.5, 4.68, S + 0.02, 8.6], q = (u, v, lift = 0) => at(u, v, shedRoof(u, v) + lift);
  const bands = [[-5.5, -4.5, 0xc6b3a5, "rustedZinc"], [-4.5, -1.9, WHITE, "zinc"], [-1.9, 0.4, 0xb08a76, "rustedZinc"], [0.4, e, 0xc9cecc, "zinc"]];
  const lap = top + 0.75;
  for (const [a, b, shade, material] of bands) sheet(batches, material, q(a, top), q(b, top), q(b, lap), q(a, lap), shade, "top");
  sheet(batches, "zinc", q(w, lap), q(e, lap), q(e, out), q(w, out), WHITE, "top");
  sheet(batches, "timber", q(w, top, -0.07), q(e, top, -0.07), q(e, out, -0.07), q(w, out, -0.07), 0x8a7564, "bottom");
  const edge = (a, b, shade) => beam("timber", [a[0], a[1] - 0.09, a[2]], [b[0], b[1] - 0.09, b[2]], 0.05, shade, false, 0.16);
  edge(q(e - 0.03, top), q(e - 0.03, out), 0xa79a86);
  edge(q(w + 0.03, top), q(w + 0.03, out), 0xa79a86);
  edge(q(w, out - 0.03), q(e, out - 0.03), 0xa79a86);
  const under = (u, v) => shedRoof(u, v) - 0.05, out2 = out - 0.3;
  wall([e - 0.25, S], [e - 0.25, out2], 1, under, [[99, [[99, "stone", 0xb9ae9b]]]]);
  wall([w + 0.25, S], [w + 0.25, out2], -1, under, [[99, [[99, "timber", BLEACHED]]]]);
  const front = wall([w + 0.25, out2], [e - 0.25, out2], -1, under, [[1.4, [[99, "masonry", 0xb9ae9b]]], [3.9, [[0, null]]], [6.5, [[99, "zinc", 0xdfe3e1]]], [99, [[99, "zinc", 0xd3d8d8, true]]]]);
  // Open bay beside the stone end: firewood at the back.
  const [i0, i1, back] = [w + 1.65, w + 4.15, S + 1.5], brown = [[99, [[99, "timber", DARK]]]];
  wall([i0, back], [i0, out2], 1, under, [[99, [[99, "masonry", 0xa89d8b]]]]);
  wall([i1, back], [i1, out2], -1, under, brown);
  const pile = wall([i0, back], [i1, back], -1, under, brown);
  logPile(pile, 0.6, pile.len, (s) => { const [x, , z] = pile.at(s, 0, 0.3); return ground(x, z) + 0.02; }, () => 76.55, 0.3, 1424, 0xcfc4ba, 0.3);
  beam("timber", at(i0, out2 - 0.06, under(0, out2) - 0.13), at(i1, out2 - 0.06, under(0, out2) - 0.13), 0.14, 0x7a5f4e, false, 0.2);
  const spill = at(i0 - 0.15, out2 + 0.1, 0), low = ground(spill[0], spill[2]);
  beam("paint", q(w + 1.1, out + 0.03, -0.13), at(i0 - 0.15, out2 + 0.1, under(0, out2) - 0.45), 0.045, 0xe6e8e4, true);
  beam("paint", at(i0 - 0.15, out2 + 0.1, under(0, out2) - 0.45), [spill[0], low, spill[2]], 0.045, 0xe6e8e4, true);
  beam("paint", q(w, out + 0.04, -0.09), q(e, out + 0.04, -0.13), 0.06, 0xe6e8e4, true);
  for (const s of [3.9, 6.5]) { const [x, , z] = front.at(s, 0, 0.1); fixtureBox(front, "timber", s, (ground(x, z) + under(0, out2)) / 2, 0.03, 0.12, under(0, out2) - ground(x, z), 0.09, 0x8f7763); }
}
