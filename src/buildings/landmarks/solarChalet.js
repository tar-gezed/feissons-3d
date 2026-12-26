// Chalet 121, on the drive below the church: gable of honey boards over the yard with its sawn balcony, long terrace over an open shelter for the cars, porch
// of steel and rough slates before the garage, dark steel roof with its snow stops and its solar panels. Front on the yard and north side from four
// photographs of December 2026 (1 to 2 pixels of residual), gable of the road from the panoramas BGK_W6 and 8mpWlK, roof from the IGN LiDAR and the
// PCRS; the openings of the terrace, hidden by the trees, follow the floors.
import { color, mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARDEN_WALL, solarChaletAt as plan, TERRACE, YARD } from "../../world/solarChalet.js";
import { wallTop } from "../../world/wallBanks.js";
import { boardGuard, cappedStack, flatSheet, leaves, lined, mirrored, pierced, sawnShape, swanEnd, teeth } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { climber, closedShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, fixtureBox, object, plank, polygonSurface, sawnBoard, segment } from "../primitives.js";
import { skyward, solarPanels } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { boulder, renderedWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { boarded, wood } from "./bendFarm.js";
import { vegetableRow } from "./kitchenGardens.js";

/** Walls: yard, road, north side, terrace; shelter from `OPEN` to `SOUTH`, as deep as `BACK`; `EDGE`: edge of the terrace and of the balcony. */
const W = 0.3, E = 9.05, N = 0.9, S = 11.4, OPEN = 7.6, SOUTH = 14.5, BACK = 5.2, EDGE = -0.85, UPPER = 55.36;
const RIDGE = 6.22, ROOF = { w: -0.72, e: 10.2, n: -0.6, s: 13.3 }, YAW = Math.atan2(0.41469, 0.90996), SOFFIT = TERRACE - 0.26;
const RENDER = 0xece1cb, STEEL = 0x535f5f, CAP = 0x6a6c66, GUTTER = 0x6f7676, PIPE = 0xaab0b0, BACKING = 0x2e1c14, CAST = 0xb9b1a1;
const HONEY = color(0xca801c).multiplyScalar(1.4), AGED = color(0x9c6620).multiplyScalar(1.35), NORTH = color(0xc87a30).multiplyScalar(1.95), SHUTTER = color(0xaa6c1e).multiplyScalar(1.35), YELLOW = color(0xc08620).multiplyScalar(1.45);
const GUARD = color(0x986434).multiplyScalar(1.5), POST = color(0x5e4030).multiplyScalar(1.3), RAIL = color(0x9a8468).multiplyScalar(1.25), BEAM = color(0xc2722a).multiplyScalar(1.6), GREY = color(0x8f887c).multiplyScalar(1.2);
const kit = houseKit(plan), point = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const slope = (v) => 59.485 - 0.3795 * Math.abs(v - RIDGE), under = (_u, v) => slope(v) - 0.12;
const white = [99, "plaster", RENDER], backing = [99, "paint", BACKING];
const put = (material, u, v, y, su, sy, sv, shade) => { const [x, z] = plan(u, v); box(material, x, y, z, su, sy, sv, YAW, shade); };

/** Baluster of both guards, its notches narrow and rounded; toothed board, end of the purlins. */
function pieces() {
  const slat = [[0.5, 0.47], [0.4, 0.47], [0.36, 0.4], [0.31, 0.27], [0.24, 0.23], [0.16, 0.3], [0.1, 0.42], [0.06, 0.36], [0.02, 0.44], [-0.03, 0.42], [-0.1, 0.27], [-0.18, 0.22], [-0.25, 0.28], [-0.3, 0.42], [-0.34, 0.47], [-0.46, 0.47], [-0.5, 0.3]];
  return { slat: sawnBoard(sawnShape(mirrored(slat))), teeth: teeth(), swan: swanEnd() };
}

/** Gable on the yard. */
function yardGable(cut) {
  const v = (t) => t - N, shift = ([a, b, foot, head]) => [v(a), v(b), foot, head];
  const small = [3.07, 3.9, 56.48, 57.44], doors = [[5.36, 6.62, UPPER + 0.16, 57.66], [7.89, 8.68, UPPER + 0.16, 57.48]], room = [4.93, 6.18, 53.6, 54.84], bay = [8.09, 9.95, TERRACE + 0.03, 54.68], entry = [5.46, 6.41, YARD + 0.03, 51.95], shelter = [OPEN, S, 49, SOFFIT];
  const boards = [v(2.53), v(9.8)], low = v(OPEN);
  const e = kit.wall([W, N], [W, S], -1, under, pierced([small, ...doors, room, bay, entry, shelter].map(shift), [boards[0], low, boards[1], 99], (t) => (t < boards[0] || t > boards[1] ? [white] : [[UPPER + 0.03, "plaster", RENDER], backing])), { ridge: RIDGE, foot: YARD - 0.3 });
  // New boards above, weathered ones along the foot, their joint level with the sill of the window.
  const joint = 56.46, holes = [small, ...doors].map(shift), top = (t) => under(W, t + N) - 0.03, look = { width: 0.2, spread: 0.3, tight: true };
  boarded(e, ...boards, () => joint, top, HONEY, { ...look, seed: 6210 }, holes);
  boarded(e, ...boards, () => UPPER, () => joint, AGED, { ...look, seed: 6211 }, holes.slice(1));
  lined(e, shift(small), HONEY, { out: 0.115 });
  leaves(e, v(3.07), v(3.9), 56.48, 57.44, SHUTTER, { off: 0.045 });
  for (const [k, d] of doors.entries()) lined(e, shift(d), HONEY, { door: true, out: 0.115, lights: k ? 1 : 2 });
  leaves(e, v(5.36), v(6.62), UPPER + 0.2, 57.66, SHUTTER, { off: 0.045, brace: 2 });
  leaves(e, v(7.89), v(8.68), UPPER + 0.2, 57.48, SHUTTER, { off: 0.045, brace: 2, sides: [1], wide: 0.4 });
  lined(e, shift(room), HONEY, { lights: 2 });
  leaves(e, v(4.93), v(6.18), 53.6, 54.84, SHUTTER);
  lined(e, shift(bay), HONEY, { door: true, lights: 3 });
  leaves(e, v(8.09), v(9.95), TERRACE + 0.08, 54.68, SHUTTER, { brace: 2, sides: [-1], wide: 0.62 });
  leaves(e, v(8.09), v(9.95), TERRACE + 0.08, 54.68, SHUTTER, { brace: 2, sides: [1], wide: 0.93 });
  closedShutters(e, v(2.52), 54.28, 1.26, 1.24, YELLOW, { leaves: 2 });
  for (const y of [53.86, 54.7]) for (const s of [-1, 1]) fixtureBox(e, "iron", v(2.52 + 0.4 * s), y, 0.082, 0.42, 0.04, 0.012, 0x2b2825);
  for (const [a, b, y] of [[1.86, 3.18, 53.6], [4.88, 6.23, 53.55]]) fixtureBox(e, "plaster", v((a + b) / 2), y, 0.05, b - a, 0.09, 0.16, RENDER);

  // Ground floor: glazed door with its ironwork, garage door of upright planks, dark beam over them.
  const c = v((entry[0] + entry[1]) / 2);
  lined(e, shift(entry), HONEY, { door: true, lights: 2 });
  fixtureBox(e, "timber", c, YARD + 0.52, -0.17, 0.82, 0.92, 0.03, HONEY);
  for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (const t of [-1, 1]) beam("paint", e.at(c + s * 0.22 + t * 0.13, 51.02 + 0.2 * k, -0.17), e.at(c + s * 0.22, 51.12 + 0.2 * k + (k % 2 ? -0.1 : 0.1), -0.17), 0.006, 0x1d1b19, true);
  closedShutters(e, v(2.52), (YARD + 52.05) / 2, 2.5, 52.02 - YARD, color(0xcd841c).multiplyScalar(1.4), { leaves: 2 });
  for (const s of [-1, 1]) for (const y of [YARD + 0.4, YARD + 1.65]) fixtureBox(e, "iron", v(2.52 + 0.8 * s), y, 0.082, 0.8, 0.045, 0.012, 0x3a3632);

  // Unit of the heat pump on its brackets.
  fixtureBox(e, "paint", v(7.08), 53.78, 0.27, 0.36, 0.56, 0.3, 0xc9c9c2);
  for (let k = 0; k < 6; k++) fixtureBox(e, "paint", v(7.08), 53.58 + 0.08 * k, 0.424, 0.3, 0.022, 0.008, 0x6c6e6b);

  // Balcony of the gable: four beams out of the wall, floor of long planks, guard of sawn boards.
  for (const [k, t] of [4.72, 6.23, 7.55, 9.05].entries()) {
    beam("timber", point(W + 0.1, t, 55.17), point(EDGE - 0.02, t, 55.17), 0.15, wood(BEAM, k), false, 0.2);
    const [x, z] = plan(EDGE - 0.11, t);
    object(cut.swan, "timber", x, 55.17, z, 0.2, 0.2, 0.15, YAW + Math.PI, wood(BEAM, k).multiplyScalar(0.8));
  }
  for (let k = 0; k < 6; k++) plank("timber", point(mix(EDGE, W, (k + 0.5) / 6), 4.36, UPPER - 0.05), point(mix(EDGE, W, (k + 0.5) / 6), 9.4, UPPER - 0.05), 0.188, 0.045, wood(AGED, k));
  const guard = { top: 56.4, foot: UPPER - 0.02, rails: [UPPER + 0.17, 56.29], piece: cut.slat, wide: 0.168, pitch: 0.19, shade: GUARD, rail: RAIL, post: POST, under: UPPER - 0.18 };
  const l = kit.side([EDGE, 4.36], [EDGE, 9.4], -1), q = (t) => t - 4.36;
  boardGuard(l, { ...guard, posts: [0.07, q(6.05), q(7.68), l.len - 0.07] });
  for (const [t, orient] of [[4.36, 1], [9.4, -1]]) boardGuard(kit.side([EDGE + 0.09, t], [W - 0.08, t], orient), { ...guard, posts: [] });
}

/** Terrace over the shelter of the cars: slab, inner walls, guard hanging over its edge. */
function terrace(cut) {
  const soil = (u) => ground(...plan(u, SOUTH + 0.15)) - 0.35;
  castSlab(point, [[W, 7.25], [EDGE, 7.25], [EDGE, SOUTH], [E, SOUTH], [E, S], [W, S]], () => TERRACE, SOFFIT, CAST, 3);
  castSlab(point, [[W, 7.25], [EDGE, 7.25], [EDGE, SOUTH - 0.3], [BACK, SOUTH - 0.3], [BACK, 7.25]], () => SOFFIT, SOFFIT + 0.02, RENDER, 0);
  const low = { foot: YARD - 0.4 }, lid = () => TERRACE - 0.04, skin = all(white);
  kit.wall([W, OPEN], [BACK, OPEN], -1, lid, skin, low);
  kit.wall([BACK, OPEN], [BACK, SOUTH - 0.3], -1, lid, skin, low);
  kit.wall([EDGE + 0.05, SOUTH - 0.3], [BACK, SOUTH - 0.3], 1, lid, skin, low);
  kit.wall([EDGE + 0.05, SOUTH], [E, SOUTH], -1, () => SOFFIT + 0.06, skin, { foot: (u) => Math.min(YARD - 0.4, soil(u)) });
  kit.wall([EDGE + 0.05, SOUTH - 0.3], [EDGE + 0.05, SOUTH], -1, () => SOFFIT + 0.06, skin, low);
  // Guard, its boards down over the edge of the slab.
  const guard = { top: 53.46, foot: TERRACE - 0.2, rails: [TERRACE + 0.2, 53.34], piece: cut.slat, wide: 0.168, pitch: 0.19, shade: GUARD, rail: RAIL, post: POST, d: 0.02 }, line = (n, len) => Array.from({ length: n + 1 }, (_, k) => mix(0.07, len - 0.07, k / n));
  const front = kit.side([EDGE - 0.03, 7.2], [EDGE - 0.03, SOUTH + 0.03], -1), side = kit.side([EDGE - 0.03, SOUTH + 0.03], [6.2, SOUTH + 0.03], -1);
  boardGuard(front, { ...guard, posts: line(4, front.len) });
  boardGuard(side, { ...guard, posts: line(4, side.len), from: 0.09 });
  boardGuard(kit.side([EDGE + 0.06, 7.22], [W - 0.06, 7.22], 1), { ...guard, posts: [] });

  // Front on the terrace.
  const u = (t) => t - W, shift = ([a, b, foot, head]) => [u(a), u(b), foot, head], ways = [[4.3, 5.9, TERRACE + 0.03, 54.68]], rooms = [[1.5, 2.7, 53.6, 54.84], [7, 8.2, 53.6, 54.84]], span = [u(0.95), u(8.3)];
  const f = kit.wall([W, S], [E, S], -1, under, pierced([...ways, ...rooms].map(shift), [span[0], span[1], 99], (t) => (t < span[0] || t > span[1] ? [white] : [[UPPER + 0.03, "plaster", RENDER], backing])), { foot: TERRACE - 0.3 });
  boarded(f, ...span, () => UPPER, () => under(0, S) - 0.03, HONEY, { width: 0.2, spread: 0.3, tight: true, seed: 6230 });
  for (const w of ways) { lined(f, shift(w), HONEY, { door: true, lights: 2 }); leaves(f, u(w[0]), u(w[1]), TERRACE + 0.08, w[3], SHUTTER, { brace: 2 }); }
  for (const w of rooms) { lined(f, shift(w), HONEY, { lights: 2 }); leaves(f, u(w[0]), u(w[1]), w[2], w[3], SHUTTER); fixtureBox(f, "plaster", u((w[0] + w[1]) / 2), 53.55, 0.05, 1.3, 0.09, 0.16, RENDER); }
}

/** Porch along the yard: folded steel, then rough slates; struts on posts, gutter, rain pipe with its swan neck. */
function porch() {
  const [from, turn, to, out] = [0.84, 5.3, 6.95, -1.12], height = (u) => 53.13 - (W - u) * 0.52, q = (u, v, lift = 0) => point(u, v, height(u) + lift), random = seedRandom(6262);
  const { batches } = getBuildingContext();
  // Covering: two sheets with their standing folds, slates in courses that lap each other.
  flatSheet([q(W, from), q(W, turn), q(out, turn), q(out, from)], CAP);
  for (const v of [from + 0.02, 2.3, 3.75, turn]) beam("paint", q(W, v, 0.012), q(out, v, 0.012), 0.024, CAP, false, 0.03);
  plank("paint", q(W - 0.02, from, 0.03), q(W - 0.02, to, 0.03), 0.07, 0.1, CAP);
  for (let row = 0; row < 6; row++) {
    const [low, high] = [mix(out, W, row / 6), Math.min(W, mix(out, W, (row + 1.45) / 6))];
    for (let v = turn + 0.03; v < to - 0.05;) {
      const wide = Math.min(mix(0.24, 0.5, random()), to - v), lift = 0.05 + 0.025 * random(), ragged = (random() - 0.5) * 0.07, tone = wood(color(0x77786c), Math.floor(random() * 9));
      const list = [q(low + ragged, v, lift), q(low + ragged * 0.3, v + wide - 0.012, lift), q(high, v + wide - 0.012, 0.012), q(high, v, 0.012)], foot = list.slice(0, 2).map(([x, y, z]) => [x, y - 0.035, z]);
      batches.rock.quad(...skyward(list), tone);
      batches.rock.quad(foot[0], foot[1], list[1], list[0], tone.clone().multiplyScalar(0.7));
      v += wide;
    }
  }
  // Boarded soffit, fascia, weathered plank of the verge.
  polygonSurface([[W, from], [W, to], [out + 0.04, to], [out + 0.04, from]].map((p) => plan(...p)), batches.timber, wood(BEAM, 1), (x, z) => height(0.90996 * (x - 184.7) - 0.41469 * (z - 97.6)) - 0.035, true);
  plank("timber", point(out + 0.03, from, height(out) - 0.13), point(out + 0.03, to, height(out) - 0.13), 0.035, 0.17, BEAM);
  plank("timber", q(W, from + 0.02, -0.14), q(out + 0.02, from + 0.02, -0.14), 0.045, 0.21, GREY);
  plank("timber", q(W, to - 0.02, -0.12), q(out + 0.02, to - 0.02, -0.12), 0.04, 0.16, BEAM);
  beam("timber", point(EDGE - 0.02, from + 0.06, 52.3), point(EDGE - 0.02, to - 0.06, 52.3), 0.13, wood(BEAM, 3), false, 0.15);
  // Posts against the wall and their struts.
  for (const [k, v] of [1.03, 4.0, 6.72].entries()) {
    put("timber", W - 0.09, v, (YARD - 0.05 + 52.75) / 2, 0.18, 52.75 - YARD + 0.05, 0.17, wood(BEAM, k));
    beam("timber", point(W - 0.12, v, 51.62), point(EDGE, v, 52.28), 0.13, wood(BEAM, k + 1), false, 0.17);
    beam("timber", point(W - 0.05, v, 52.5), point(EDGE, v, 52.42), 0.12, wood(BEAM, k + 2), false, 0.13);
  }
  beam("timber", point(W - 0.07, 1.1, 52.17), point(W - 0.07, 3.93, 52.17), 0.13, wood(AGED, 2), false, 0.2);
  // Gutter with its brackets, pipe to the corner, cast foot.
  const y = height(out) - 0.055, pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.045, PIPE, true); };
  halfRound([out - 0.06, from - 0.02], [out - 0.06, to], y, 0.07);
  pipe(point(out - 0.06, from + 0.1, y - 0.05), point(out - 0.02, from + 0.1, y - 0.2), point(W - 0.13, from + 0.06, 51.83), point(W - 0.12, from + 0.06, YARD + 1));
  beam("paint", point(W - 0.12, from + 0.06, YARD + 1), point(W - 0.12, from + 0.06, YARD - 0.05), 0.055, 0x8c4a35, true);
}

/** Half-round gutter between two places of the plan. */
function halfRound(a, b, y, r) {
  const { zinc } = getBuildingContext().batches, tone = color(GUTTER).multiplyScalar(1.25), across = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(...across), n = 7;
  const at = ([u, v], k) => { const t = Math.PI * (k / n - 1); return point(u + (across[0] / l) * r * Math.cos(t), v + (across[1] / l) * r * Math.cos(t), y + r * Math.sin(t)); };
  for (let k = 0; k < n; k++) zinc.quad(at(a, k), at(b, k), at(b, k + 1), at(a, k + 1), tone);
}

/** North side: dark boards that come down in one step, two small windows. */
function northSide() {
  const u = (t) => t - W, shift = ([a, b, foot, head]) => [u(a), u(b), foot, head], small = [5.42, 5.9, 54.12, 54.76], low = [1.57, 2.63, 51.33, 51.97], step = [u(1.62), u(5), u(7.37)];
  const soil = (t) => ground(...plan(t, N - 0.15)) - 0.3;
  const e = kit.wall([W, N], [E, N], 1, under, pierced([small, low].map(shift), [...step, 99], (t) => (t < step[0] || t > step[2] ? [white] : [[t < step[1] ? 53.92 : 54.88, "plaster", RENDER], backing])), { foot: soil });
  const top = () => under(0, N) - 0.03, look = { width: 0.19, spread: 0.45, tight: true };
  boarded(e, step[0], step[1], () => 53.89, top, NORTH, { ...look, seed: 6241 });
  boarded(e, step[1], step[2], () => 54.85, top, NORTH, { ...look, seed: 6242 });
  const dark = NORTH.clone().multiplyScalar(0.5);
  lined(e, shift(small), NORTH);
  leaves(e, u(5.42), u(5.9), 54.12, 54.76, dark, { sides: [-1], wide: 0.4 });
  lined(e, shift(low), NORTH, { lights: 2 });
  leaves(e, u(1.57), u(2.63), 51.33, 51.97, dark);
  for (const [a, b, y] of [[5.37, 5.95, 54.08], [1.5, 2.7, 51.29]]) fixtureBox(e, "plaster", u((a + b) / 2), y, 0.05, b - a, 0.08, 0.15, RENDER);
}

/** Gable on the road. */
function roadGable() {
  const v = (t) => t - N, shift = ([a, b, foot, head]) => [v(a), v(b), foot, head], rooms = [[9.25, 9.8, 54.15, 55.08], [2.85, 3.32, 54.08, 55.0]], lofts = [[8.57, 9.03, 56.55, 57.57], [3.58, 4.02, 56.55, 57.2], [6.42, 6.93, 55.56, 56.5]], span = [v(2.6), v(9.32)], FOOT = 55.48;
  const e = kit.wall([E, N], [E, S], 1, under, pierced([...rooms, ...lofts].map(shift), [...span, 99], (t) => (t < span[0] || t > span[1] ? [white] : [[FOOT + 0.03, "plaster", RENDER], backing])), { ridge: RIDGE, foot: (_u, t) => Math.min(ground(...plan(E + 0.15, t)) - 0.3, TERRACE - 0.3) });
  boarded(e, ...span, () => FOOT, (t) => under(E, t + N) - 0.03, NORTH, { width: 0.19, spread: 0.45, tight: true, seed: 6250 }, lofts.map(shift));
  for (const w of rooms) { lined(e, shift(w), NORTH, { lights: 1 }); leaves(e, v(w[0]), v(w[1]), w[2], w[3], SHUTTER, { wide: 0.26 }); fixtureBox(e, "plaster", v((w[0] + w[1]) / 2), w[2] - 0.05, 0.05, w[1] - w[0] + 0.1, 0.09, 0.16, RENDER); }
  for (const [k, w] of lofts.entries()) { lined(e, shift(w), NORTH, { out: 0.115, lights: 1 }); leaves(e, v(w[0]), v(w[1]), w[2], w[3], SHUTTER, { off: 0.045, wide: k === 2 ? 0.34 : 0.26, sides: k === 1 ? [-1] : [-1, 1] }); }
}

function roof(cut) {
  const v = (x, z) => 0.41469 * (x - 184.7) + 0.90996 * (z - 97.6), u = (x, z) => 0.90996 * (x - 184.7) - 0.41469 * (z - 97.6);
  const ring = (v0, v1) => [[ROOF.w, v0], [ROOF.e, v0], [ROOF.e, v1], [ROOF.w, v1]].map((p) => plan(...p)), on = (x, z) => slope(v(x, z));
  roofing([[ring(ROOF.n, RIDGE), on, "paint", STEEL], [ring(RIDGE, ROOF.s), on, "paint", STEEL]], ([x, , z]) => [u(x, z) / 1.6, v(x, z) / 1.6], { fascia: 0x8a7a68, timber: 0xa5673c, gutters: GUTTER });
  for (const s of [-1, 1]) plank("tiles", point(ROOF.w, RIDGE + 0.09 * s, slope(RIDGE) - 0.014), point(ROOF.e, RIDGE + 0.09 * s, slope(RIDGE) - 0.014), 0.2, 0.012, 0x5b6267);
  // Verges: folded cap over a weathered plank.
  for (const [u0, out] of [[ROOF.w, -1], [ROOF.e, 1]]) for (const [a, b] of [[ROOF.n, RIDGE], [RIDGE, ROOF.s]]) {
    plank("paint", point(u0 + 0.025 * out, a, slope(a) + 0.005), point(u0 + 0.025 * out, b, slope(b) + 0.005), 0.07, 0.13, CAP);
    plank("timber", point(u0 + 0.012 * out, a, slope(a) - 0.14), point(u0 + 0.012 * out, b, slope(b) - 0.14), 0.03, 0.17, GREY);
  }
  // Board of the eaves, behind the gutters.
  for (const [t, out] of [[ROOF.n, -1], [ROOF.s, 1]]) plank("timber", point(ROOF.w + 0.02, t + 0.004 * out, slope(t) - 0.15), point(ROOF.e - 0.02, t + 0.004 * out, slope(t) - 0.15), 0.03, 0.17, wood(BEAM, 2));
  // Purlins on both gables, struts under those of the south half of the yard gable.
  for (const [k, line] of [1.04, 2.78, 4.51, RIDGE, 8, 9.5, 11.05].entries()) for (const [a, b] of [[W + 0.1, ROOF.w + 0.36], [E - 0.1, ROOF.e - 0.36]]) {
    const y = slope(line) - 0.3, out = Math.sign(b - a), [x, z] = plan(b + 0.13 * out, line);
    beam("timber", point(a, line, y), point(b, line, y), 0.17, wood(BEAM, k), false, 0.24);
    object(cut.swan, "timber", x, y, z, 0.26, 0.24, 0.17, YAW + (out < 0 ? Math.PI : 0), wood(BEAM, k).multiplyScalar(0.7));
    if (k > 3 && out < 0) beam("timber", point(W - 0.05, line, y - 1.12), point(b + 0.02 * out, line, y - 0.1), 0.13, wood(BEAM, k + 2), false, 0.15);
  }
  // Ribbed sheets with their joint across the slope and the staggered snow stops (photographs p44 and p45 of December 2026).
  const sheets = { cap: 0x66726f, dark: 0x1d2224, stops: 2.05 }, long = ROOF.e - ROOF.w;
  steelSheets((d, u0, h) => point(ROOF.w + u0, RIDGE - d, slope(RIDGE - d) + h), () => RIDGE - ROOF.n, 0.1, long - 0.1, { ...sheets, turned: true });
  steelSheets((d, u0, h) => point(ROOF.w + u0, RIDGE + d, slope(RIDGE + d) + h), () => ROOF.s - RIDGE, 0.1, long - 0.1, { ...sheets, stops: Infinity });
  plank("paint", point(ROOF.w + 0.05, 3.3, slope(3.3) + 0.012), point(ROOF.e - 0.05, 3.3, slope(3.3) + 0.012), 0.05, 0.012, sheets.cap);
  const lifted = (u0, v0) => (a, b, lift) => point(u0 + a, v0 + b, slope(v0 + b) + lift);
  solarPanels(lifted(-0.45, 6.9), 5, 6, [1.79, 1.04]);
  solarPanels(lifted(8.62, 9.85), 1, 3, [1.46, 1.06], { cell: 0x20242c, frame: 0x2c3036 });
  for (const [a, b, top] of [[5.41, 4.7, 60.25], [8.69, 7.3, 60.13]]) cappedStack(plan(a, b), slope(b) - 0.25, top, [0.46, 0.46], YAW, 0xa9a196);
  // Rain pipes from the eaves to the corners of the road gable and of the yard.
  for (const [edge, wall, sign] of [[ROOF.n - 0.05, N - 0.08, -1], [ROOF.s + 0.05, S + 0.08, 1]]) {
    const y = slope(ROOF.n) - 0.2, foot = sign < 0 ? ground(...plan(E - 0.2, wall)) - 0.05 : TERRACE, pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.045, PIPE, true); };
    const eave = sign < 0 ? y : slope(ROOF.s) - 0.2;
    pipe(point(E + 0.08, edge, eave + 0.05), point(E + 0.08, edge - 0.04 * sign, eave - 0.14), point(E - 0.2, wall, eave - 0.62), point(E - 0.2, wall, foot));
  }
}

/** Kitchen garden in the bend of the drive: low wall of big pale stones, kerb on the yard, cold frame, firewood under pale sheets, last rows (PCRS). */
function kitchenGarden() {
  const { batches } = getBuildingContext(), over = (x, z) => ground(x, z) + 0.17, random = seedRandom(6270);
  const line = GARDEN_WALL.map(([x, z]) => [x, z]), top = (x, z) => wallTop(GARDEN_WALL, x, z);
  renderedWall(line, { width: 0.4, topAt: (x, z) => top(x, z) - 0.07, material: "masonry", shade: 0x8f8878, base: (x, z) => top(x, z) - 1.1 });
  for (let k = 1; k < GARDEN_WALL.length; k++) {
    const [a, b] = [GARDEN_WALL[k - 1], GARDEN_WALL[k]], e = segment([a[0], a[1]], [b[0], b[1]], -1), sign = e.normal[0] < 0 ? 1 : -1;
    for (const [row, high, mean] of [[0, 0.21, 0.42], [1, 0.25, 0.55], [2, 0.26, 0.62], [3, 0.24, 0.5]]) for (let u = (row * 0.31) % 0.4 - 0.2; u < e.len;) {
      const long = mean * mix(0.5, 1.45, random()), c = u + long / 2, tall = high * mix(0.8, 1.15, random()), y = mix(a[2], b[2], Math.min(1, Math.max(0, c / e.len))) - 0.1 - row * 0.21, [x, , z] = e.at(c, 0, sign * (0.17 + 0.05 * random()));
      boulder(x, y, z, long * 0.54, tall * 0.56, 0.17, e.yaw + (random() - 0.5) * 0.12, wood(color(0xa39c88).multiplyScalar(1.25), Math.floor(random() * 9)), random() * 50);
      u += long * 0.97;
    }
  }
  renderedWall([[179.7, 117.6], [181.9, 116.8], [183.7, 115.7], [184.4, 114.2], [184, 112], [183.1, 109], [182, 106], [181.3, 103.2], [180.7, 100.2]], { width: 0.2, topAt: over, material: "aged", shade: 0xc2bdaf });
  for (const [k, row] of [["cabbage", 176.2, 101.6, 177.6, 105.0], ["cabbage", 176.9, 101.4, 178.2, 104.7], ["leek", 172.0, 100.6, 174.6, 105.6], ["leek", 172.7, 100.4, 175.2, 105.2], ["tuft", 173.6, 100.2, 176, 104.9], ["tuft", 175.6, 111.8, 180.2, 109.2], ["leek", 176.3, 113.0, 181.9, 110.4], ["beet", 176.9, 113.9, 182.6, 111.4], ["cabbage", 177.6, 114.8, 183.1, 112.6], ["leek", 178.4, 115.6, 183.3, 113.9], ["tuft", 179.2, 116.3, 182.8, 115.1]].entries()) vegetableRow(row[0], [row[1], row[2]], [row[3], row[4]], 400 + k, 0.2);
  // Shelter of the tomatoes: thin posts, one fresh board under ribbed sheets, the last plants on their canes.
  const e = segment([178.75, 103.05], [180.35, 107.75], -1), sign = e.normal[0] < 0 ? 1 : -1, front = 51.16, p = (u, d, y) => e.at(u, y, d * sign), foot = (u, d) => { const [x, , z] = p(u, d, 0); return ground(x, z); };
  for (const u of [0.05, 1.25, 2.5, 3.7, e.len - 0.05]) for (const [d, y] of [[0.55, front - 0.02], [-0.5, front - 0.27]]) beam("timber", p(u, d, foot(u, d) - 0.15), p(u, d, y), 0.055, wood(POST, Math.round(u)));
  plank("timber", p(-0.12, 0.6, front - 0.06), p(e.len + 0.12, 0.6, front - 0.06), 0.03, 0.15, color(0xcc8c40).multiplyScalar(1.5));
  for (const d of [-0.5, 0.05]) beam("timber", p(-0.1, d, front - 0.27 + (d + 0.5) * 0.24), p(e.len + 0.1, d, front - 0.27 + (d + 0.5) * 0.24), 0.05, wood(AGED, 1));
  const lid = (d) => front + 0.03 - (0.68 - d) * 0.24, n = 56;
  for (let k = 0; k < n; k++) {
    const [a, b] = [mix(-0.15, e.len + 0.15, k / n), mix(-0.15, e.len + 0.15, (k + 1) / n)], [y0, y1] = k % 2 ? [0.022, 0] : [0, 0.022];
    batches.paint.quad(...skyward([p(a, 0.68, lid(0.68) + y0), p(b, 0.68, lid(0.68) + y1), p(b, -0.62, lid(-0.62) + y1), p(a, -0.62, lid(-0.62) + y0)]), color(0xa7a79b));
  }
  const canes = [0.35, 0.95, 1.6, 2.2, 2.9, 3.45, 4.1, 4.6], bed = foot(2.3, 0);
  for (const u of canes) beam("timber", p(u, 0.1, foot(u, 0.1) - 0.1), p(u, 0.1, front - 0.2), 0.02, 0xa8925c, true);
  climber(sign > 0 ? e : { ...e, at: (u, y, d) => e.at(u, y, -d) }, canes.map((u, k) => [[u, bed + 0.05], [u + 0.05, bed + 0.6], [u - 0.03, bed + 1 + 0.06 * (k % 4)]]), { tones: [0x7f8a48, 0x8a7a44, 0x7a5c38, 0x9a8a4c], size: 0.1, perMetre: 70, spread: 0.16, deep: 0.2, seed: 6280 });
}

export function addSolarChalet() {
  const cut = pieces();
  yardGable(cut);
  terrace(cut);
  porch();
  northSide();
  roadGable();
  roof(cut);
  for (const piece of Object.values(cut)) piece.dispose();
  kitchenGarden();
}
