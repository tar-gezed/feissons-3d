// Workshop 167 below house 125: eaves of the Savoie PCRS and planes of the IGN LiDAR HD, lane side read on the panoramas 7DOlno and egeor5,
// west side and open gallery of the valley gable on the owner's drone photographs DJI_0118 and DJI_0134.
import { color, mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { boardWall } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, openGlazing, polygonSurface, setDoor } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { castSlab } from "../trough.js";
import { barRail } from "./boardedValley.js";

const { wall } = houseKit((x, z) => [x, z]);
const west = (x, z) => 37.7 + 0.45467 * (x + 14) - 0.05795 * (z - 104), east = (x, z) => 37.25832 - 0.44959 * (x + 14) + 0.05281 * (z - 104);
const height = (x, z) => Math.min(west(x, z), east(x, z)), under = (x, z) => height(x, z) - 0.06;
const ridge = (z) => [-14 + (-0.44168 + 0.11076 * (z - 104)) / 0.90426, z];

const NW = [-18.36, 99.14], CUT = [-17.83, 98.03], N = ridge(97.66), NE = [-11.82, 97.43], SE = [-10.35, 110.74], S = ridge(111.17), SW = [-16.88, 111.46];
/** Line of the back wall of the gallery; its floor and the underside of the slab. */
const WI = [-17.15, 109.18], EI = [-10.6, 108.45], MID = ridge(108.8), FLOOR = 33.4, SLAB = 32.78;
const STONE = 0xbbafa0, RENDER = 0xddd0b6, BOARDS = 0xc08a62, DARK_BOARDS = 0x8f5a44, TRIM = 0x745c48, SHEET = 0x7e8885, HEAD = 33.36;

function laneFront() {
  const { batches, ground } = getBuildingContext(), [L, R, sill] = [1.69, 4.68, 31.27], beige = color(STONE), boarded = [[HEAD, "stone", STONE], [99, "timber", BOARDS]];
  const e = wall(NE, EI, 1, under, [[L, boarded], [R, []], [99, boarded]]);
  // Wide opening of the store: its back in the shade, its cheeks, its worn threshold.
  const top = (u) => { const [x, , z] = e.at(u, 0, 0); return under(x, z) - 0.05; };
  facadePanel(e, "timber", L, R, HEAD, HEAD, top(L), top(R), color(BOARDS));
  facadePanel(e, "paint", L, R, sill, sill, HEAD, HEAD, color(0x34332d), -1.32);
  const turned = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
  for (const u of [L, R]) {
    const q = [e.at(u, HEAD, 0), e.at(u, HEAD, -1.32), e.at(u, sill, -1.32), e.at(u, sill, 0)];
    batches.stone.quad(...((turned ? u === L : u === R) ? q : q.reverse()), beige);
  }
  fixtureBox(e, "plaster", (L + R) / 2, sill - 0.042, -0.58, R - L, 0.105, 1.45, 0xaba69a);
  fixtureBox(e, "timber", (L + R) / 2, HEAD + 0.041, 0.064, R - L + 0.29, 0.14, 0.194, 0x827463);
  const threshold = [[L, -1.33], [R, -1.33], [R, 0.18], [L, 0.18]].map(([u, d]) => { const [x, , z] = e.at(u, 0, d); return [x, z]; });
  polygonSurface(threshold, batches.plaster, color(0xaaa59b), (x, z) => Math.max(sill - 0.012, ground(x, z) + 0.012));
  openGlazing(e, 3.27, 34.58, 1, 0.74, 0x6f5542);
  for (const u of [0.67, 5.75]) {
    const [x, , z] = e.at(u, 0, 0.074);
    beam("zinc", e.at(u, east(x, z) - 0.09, 0.074), [x, ground(x, z) + 0.06, z], 0.057, 0x81877c, true);
  }
}

function gallery() {
  const { batches } = getBuildingContext(), wood = color(0xc58a5e), back = [];
  for (const [a, b, o] of [[WI, MID, -1], [MID, EI, -1]]) back.push(wall(a, b, o, under, all([99, "timber", DARK_BOARDS]), { foot: FLOOR }));
  setDoor(back[1], 1.3, FLOOR + 0.02, 0.9, 1.95, color(0x7d5642));
  // Cast floor on the store below, closed by upright boards and its doors.
  const ring = [WI, SW, S, SE, EI, MID];
  castSlab((x, z, y) => [x, y, z], ring, () => FLOOR, SLAB, 0xc9c2b5);
  for (const [a, b, o] of [[WI, SW, -1], [EI, SE, 1]]) wall(a, b, o, () => SLAB + 0.05, all([99, "plaster", RENDER]));
  const front = wall(SW, SE, -1, () => SLAB + 0.05, all([99, "paint", 0x2f2621])), foot = (u) => { const [x, , z] = front.at(u, 0, 0.2); return getBuildingContext().ground(x, z) - 0.05; };
  boardWall(front, 0.02, front.len - 0.02, foot, () => SLAB, 0x8a5542, { width: 0.19, seed: 167, back: null });
  for (const [u, w] of [[1.75, 2.3], [4.7, 1.1]]) {
    for (const s of [-1, 1]) fixtureBox(front, "timber", u + (s * w) / 2, (foot(u) + SLAB) / 2, 0.075, 0.09, SLAB - foot(u), 0.06, 0x6f4434);
    fixtureBox(front, "timber", u, SLAB - 0.35, 0.075, w, 0.1, 0.06, 0x6f4434);
    for (const h of [0.55, 1.75]) fixtureBox(front, "iron", u, foot(u) + h, 0.08, w - 0.15, 0.05, 0.02, 0x4a4440);
  }
  // Posts with their braces, plates under the roof, guard.
  const inset = (p, q, d) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l]; };
  const posts = [inset(inset(SW, SE, 0.12), WI, 0.12), [mix(SW[0], SE[0], 0.5), mix(SW[1], SE[1], 0.5) - 0.05], inset(inset(SE, SW, 0.12), EI, 0.12)], top = ([x, z], drop = 0.12) => [x, height(x, z) - drop, z];
  for (const [k, p] of posts.entries()) {
    beam("timber", [p[0], FLOOR - 0.02, p[1]], top(p), 0.15, wood);
    for (const s of k === 0 ? [1] : k === 2 ? [-1] : [-1, 1]) {
      const q = inset(p, s > 0 ? SE : SW, 0.75), end = top(q, 0.24);
      beam("timber", [p[0], Math.min(end[1], top(p)[1]) - 0.85, p[1]], end, 0.1, wood, false, 0.08);
    }
  }
  for (const [a, b] of [[SW, S], [S, SE]]) beam("timber", top(a, 0.18), top(b, 0.18), 0.16, wood, false, 0.1);
  for (const [a, b] of [[WI, SW], [EI, SE], [MID, S]]) beam("timber", top(a, 0.2), top(b, 0.2), 0.18, wood, false, 0.12);
  const edge = (p) => [p[0], FLOOR, p[1]], corner = [inset(SW, SE, 0.06), inset(SE, SW, 0.06)];
  barRail([inset(WI, EI, 0.06), corner[0], corner[1], inset(EI, WI, 0.06)].map(edge), 0x7d8488);
  polygonSurface(ring, batches.timber, color(0x6f4434), () => SLAB, true);
}

export function addLowerLaneWorkshop() {
  const trim = { fascia: TRIM, timber: 0xa2714f };
  roofing([
    [[[-18.46, 97.43], ridge(97), ridge(111.77), [-17.18, 112.33], [-19.12, 99.04]], west, "zinc", SHEET],
    [[ridge(97), [-11.1, 96.69], [-9.42, 111.24], ridge(111.77)], east, "zinc", SHEET],
  ], ([x, y, z]) => [(z + x * 0.122) * 0.28, x * 0.25 + y * 0.12], trim);
  const [x, z] = [-17.25, 104.33], y = west(x, z);
  roofStack([x, z], y - 0.35, y + 1.05, 0.52, 0.12, 0xd8cdbb);
  const mixed = all([HEAD, "stone", STONE], [99, "timber", BOARDS]);
  wall(NW, CUT, 1, under, mixed);
  wall(CUT, N, 1, under, mixed);
  wall(N, NE, 1, under, mixed);
  laneFront();
  // Rendered side towards house 8, with one small window.
  const side = wall(NW, WI, -1, under, all([99, "plaster", RENDER]));
  openGlazing(side, 7.2, 34.05, 0.5, 0.75, 0x6f5542);
  const pipe = side.at(side.len - 0.12, 0, 0.09), foot = getBuildingContext().ground(pipe[0], pipe[2]) + 0.05;
  beam("paint", [pipe[0], west(pipe[0], pipe[2]) - 0.1, pipe[2]], [pipe[0], foot, pipe[2]], 0.045, 0xdcdad4, true);
  gallery();
}
