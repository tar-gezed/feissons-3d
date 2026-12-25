// House 144, 79 Montée du Cossaire. Lane sides from the panoramas 6iLYAr, v4VaY6, e720PZ, 38nlbr and vZoXp2 (October 2024), their
// cameras solved together and their heights set on the LiDAR roof; garden front from vZoXp2, DJI_0118 and DJI_0114.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { boardWall, closedShutters, glazedShutters, openShutters } from "../facades/helpers.js";
import { flight } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, louvredDoor, openGlazing, paneWindow, plank, segment, setDoor, windowFrame } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { roofHeightAt } from "../roofs.js";
import { signBoard } from "../signBoards.js";

// Corners: north-west, end of the wall set back under the boards, inner and outer corner of the pier, south-east, south-west.
const NW = [-113.12, -47.86], BACK = [-107.24, -47.05], INNER = [-107.17, -47.81], NE = [-105.9, -47.72], SE = [-102.13, -37.6], SW = [-115.8, -40.8];
const [RN, RS] = [[-106.63, -48.49, 78.43], [-109.94, -37.35, 78.69]], [N0, N1] = [[-114.73, -48.73, 74.97], [-104.65, -48.43, 77.63]], [S0, S1] = [[-118.12, -39.21, 74.95], [-100.91, -35.3, 74.87]];
const MESH = [N0, RN, RS, N0, RS, S0, RN, N1, S1, RN, S1, RS];
export const LOUVRED_HOUSE = { ring: [NW, NE, SE, SW], runs: [[4, "tiles", 0xa4adaa]], mesh: MESH };

const GREY = 0xcdc0aa, LIME = 0xf1e8d6, CREAM = 0xe2d3b6, PIER = 0xdccfb8;
const LARCH = 0xffab7c, HONEY = 0xf0b56a, FRAME = 0x6d5241, OAK = 0xdcae74, WALNUT = 0xb5866a, RED = 0xa56c58, ORANGE = 0xb5623c, RAIL = 0x4a4e48, BARS = 0x857866, STEEL = 0x9da1a2;
const FOOT = { north: 74.42, east: 74.55, south: 74.5, west: 74.4 };
const LOW = 69.4, MIDDLE = 72.02, TOP = 74.62;

/** Walls of the ring under the boards, which are drawn plank by plank below. */
export function louvredHouseWalls(e, i) {
  const open = [99, null];
  if (i === 0) return [{ to: Math.hypot(INNER[0] - NW[0], INNER[1] - NW[1]), bands: [open] }, { to: 99, bands: [[FOOT.north, "roughcast", GREY], open] }];
  if (i === 1) return [{ to: e.len - 0.62, bands: [[FOOT.east, "limed", LIME], open] }, { to: 99, bands: [[FOOT.east, "plaster", PIER], open] }];
  return [{ to: 99, bands: [i === 2 ? [FOOT.south, "plaster", CREAM] : [FOOT.west, "limed", LIME], open] }];
}

const roofs = MESH.flat();
/** Wall from a to b, seen from the side of (nx, nz). */
const facing = (a, b, nx, nz) => { const e = segment(a, b, 1); return e.normal[0] * nx + e.normal[1] * nz > 0 ? e : segment(a, b, -1); };
const floorOf = (e) => (u, d = 0.15) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };

function boards(e, low, seed) {
  const high = (u) => { const [x, , z] = e.at(u, 0, 0.03); return (roofHeightAt(roofs, x, z) ?? low(u)) - 0.14; };
  boardWall(e, 0, e.len, low, high, LARCH, { width: 0.19, spread: 0.34, seed });
}

/** Barge board under the verge from p to q, its lower edge cut in long lobes. */
function bargeBoard(p, q, out) {
  const { timber } = getBuildingContext().batches, length = Math.hypot(q[0] - p[0], q[2] - p[2]), lobes = Math.round(length / 0.46), steps = lobes * 5, tone = color(0xa9a59d);
  const at = (t, drop, d) => [mix(p[0], q[0], t) + out[0] * d, mix(p[1], q[1], t) - drop, mix(p[2], q[2], t) + out[1] * d];
  const drop = (k) => 0.17 + 0.085 * Math.sin((Math.PI * (k % 5)) / 5) + (k % 5 === 0 ? 0 : 0.015);
  for (let k = 0; k < steps; k++) {
    const [s, t] = [k / steps, (k + 1) / steps], [a, b] = [drop(k), drop(k + 1)], uv = [[s * length, 0], [t * length, 0], [t * length, 0.25], [s * length, 0.25]];
    timber.quad(at(s, a, 0.03), at(t, b, 0.03), at(t, 0.02, 0.03), at(s, 0.02, 0.03), tone, uv);
    timber.quad(at(t, b, 0), at(s, a, 0), at(s, 0.02, 0), at(t, 0.02, 0), tone, uv);
    timber.quad(at(s, a, 0), at(t, b, 0), at(t, b, 0.03), at(s, a, 0.03), tone);
  }
}

/** Front on the lane of the Condamines: wall set back under the boards, pier in line with them. */
function northFront() {
  const e = facing(NW, NE, 0, -1), wall = facing(NW, BACK, 0, -1), cheek = facing(BACK, INNER, -1, 0), { batches } = getBuildingContext();
  for (const part of [wall, cheek]) {
    const floor = floorOf(part);
    facadePanel(part, "roughcast", 0, part.len, floor(0) - 0.25, floor(part.len) - 0.25, FOOT.north, FOOT.north, color(GREY));
  }
  batches.timber.tri([NW[0], FOOT.north, NW[1]], [INNER[0], FOOT.north, INNER[1]], [BACK[0], FOOT.north, BACK[1]], color(0x6f4d39), [[0, 0], [6, 0], [6, 0.8]]);
  boards(e, (u) => (u < 0.7 ? FOOT.north + 0.2 : FOOT.north), 2);
  paneWindow(e, 4.5, 75.52, 0.66, 1.16, { columns: 2, frame: HONEY, pane: 0x59505a });
  // One window shut, the other open; the same leaves on both.
  fixtureBox(wall, "paint", 1.88, 73.53, 0.012, 0.86, 1.26, 0.02, 0x17120f);
  closedShutters(wall, 1.88, 73.53, 0.92, 1.3, WALNUT, { louvres: "upper" });
  openGlazing(wall, 4.32, 73.5, 0.78, 1.2, FRAME);
  glazedShutters(wall, 4.32, 73.5, 0.78, 1.2, WALNUT, { louvres: "upper" });
  const floor = floorOf(wall), end = wall.len;
  fixtureBox(wall, "paint", end - 0.42, 72.3, 0.09, 0.37, 0.5, 0.16, 0xcdc6b4);
  beam("paint", wall.at(end - 0.12, 74.36, 0.07), wall.at(end - 0.12, floor(end - 0.12) - 0.05, 0.07), 0.045, STEEL, true);
  signBoard("rueCondamines", e, e.len - 0.42, 72.78, 0.05, { thick: 0.02 });
}

/** Front on the Montée du Cossaire: old lime render with its stones, louvred door, shutters. */
function eastFront() {
  const e = facing(NE, SE, 1, 0), floor = floorOf(e), white = { side: 0.13, shade: 0xe9e2d2, mat: "plaster" };
  boards(e, () => FOOT.east, 5);
  const sill = floor(2.66) + 0.05;
  louvredDoor(e, 2.66, sill, 1.08, 2.2, OAK, { split: 0.4, band: white });
  fixtureBox(e, "aged", 2.66, sill - 0.12, 0.2, 1.4, 0.24, 0.5, 0xb9b1a2);
  for (const [u, y, w, h, wood] of [[2.66, 73.7, 0.66, 1.1, OAK], [7.2, 73.62, 0.68, 1.1, RED], [7.45, 70.88, 0.94, 1.22, RED]]) {
    windowFrame(e, u, y, w, h, FRAME, false, white);
    openShutters(e, u - w / 2 - 0.08, u + w / 2 + 0.08, y - h / 2 - 0.06, y + h / 2 + 0.08, wood, { louvres: true, gap: 0.06 });
  }
  // Bars of the window of the ground floor.
  for (let k = 1; k < 5; k++) fixtureBox(e, "paint", 7.45 - 0.47 + 0.188 * k, 70.88, 0.075, 0.018, 1.2, 0.018, 0x3a3532);
  for (const y of [70.62, 71.14]) fixtureBox(e, "paint", 7.45, y, 0.075, 0.94, 0.03, 0.014, 0x3a3532);
  paneWindow(e, 2.62, 76.02, 0.74, 0.86, { columns: 2, frame: HONEY, pane: 0x6a7076 });
  // Letter box, plates, downpipe with its elbow under the gutter.
  fixtureBox(e, "paint", 1.52, 70.78, 0.19, 0.37, 0.34, 0.34, 0xd8d0bb);
  fixtureBox(e, "paint", 1.52, 70.87, 0.365, 0.27, 0.05, 0.012, 0xa9aaa6);
  signBoard("monteeCossaire", e, 0.33, 72.7, 0.05, { thick: 0.02 });
  signBoard("number79", e, 1.72, 71.3, 0.045, { thick: 0.015 });
  const pipe = e.len - 0.55;
  beam("paint", e.at(pipe, 74.1, 0.09), e.at(pipe, floor(pipe) - 0.05, 0.09), 0.05, STEEL, true);
  beam("paint", e.at(pipe, 74.1, 0.09), e.at(pipe, 74.66, 0.78), 0.05, STEEL, true);
}

/** Guard between two points of the front: posts, bars between two rails, wide handrail; the ends may differ in level. */
function guard(e, [u0, d0, y0], [u1, d1, y1], bars, { height = 1, pitch = 0.125, posts = 1.7 } = {}) {
  const run = Math.hypot(u1 - u0, d1 - d0), at = (t, h) => e.at(mix(u0, u1, t), mix(y0, y1, t) + h, mix(d0, d1, t)), count = Math.max(1, Math.round(run / posts)), n = Math.round(run / pitch);
  for (let k = 0; k <= count; k++) beam("paint", at(k / count, -0.28), at(k / count, height), 0.085, RAIL);
  for (const h of [0.1, height - 0.11]) beam("paint", at(0, h), at(1, h), 0.035, bars, false, 0.055);
  for (let k = 1; k < n; k++) beam("paint", at(k / n, 0.1), at(k / n, height - 0.11), 0.042, bars, false, 0.024);
  plank("paint", at(0, height + 0.02), at(1, height + 0.02), 0.12, 0.045, RAIL);
}

/** Gallery of larch boards on braced joists. */
function gallery(e, u0, u1, depth, level, bars, ends) {
  const n = Math.round(depth / 0.17), wide = depth / n;
  for (let k = 0; k < n; k++) fixtureBox(e, "freshTimber", (u0 + u1) / 2, level - 0.02, wide * (k + 0.5), u1 - u0, 0.04, wide - 0.012, color(ORANGE).multiplyScalar(0.86 + 0.09 * ((k * 3) % 4)));
  const joists = Math.round((u1 - u0) / 1.35);
  for (let k = 0; k <= joists; k++) {
    const u = mix(u0 + 0.12, u1 - 0.12, k / joists);
    beam("freshTimber", e.at(u, level - 0.13, 0), e.at(u, level - 0.13, depth + 0.07), 0.12, ORANGE, false, 0.17);
    if (k % 2 === 0) beam("freshTimber", e.at(u, level - 0.98, 0.04), e.at(u, level - 0.2, depth * 0.8), 0.11, ORANGE, false, 0.13);
  }
  const d = depth - 0.05;
  guard(e, [u0 + 0.05, d, level], [u1 - 0.05, d, level], bars);
  for (const u of ends) guard(e, [u, 0.05, level], [u, d, level], bars, { posts: 9 });
}

/** Garden front: three galleries, the lowest one reached by the stair from the lane. */
function southFront() {
  const e = facing(SE, SW, 0, 1), floor = floorOf(e), deep = 1.3, head = 2.77;
  boards(e, () => FOOT.south, 8);
  gallery(e, head, e.len - 0.1, deep, LOW, BARS, [e.len - 0.15]);
  gallery(e, 2.4, 11.0, 1.36, MIDDLE, RAIL, [2.45, 10.95]);
  gallery(e, 5.1, 11.8, 1.1, TOP, RAIL, [5.15, 11.75]);
  const step = floor(0.1, 0.7) + 0.02, [top, end] = [e.at(head, 0, 0.68), e.at(0.12, 0, 0.68)];
  flight({ from: [top[0], top[2], LOW], to: [end[0], end[2], step], width: 1.2, count: Math.round((LOW - step) / 0.173), base: Math.min(step, floor(2.6, 1.2)) - 0.3 }, 0xe2d3b4);
  guard(e, [head, deep - 0.05, LOW], [0.2, deep - 0.05, step + 0.14], BARS, { posts: 9 });
  const glazed = (u, level, w, shade) => { openGlazing(e, u, level + 1.06, w, 2.0, FRAME, true); if (shade) glazedShutters(e, u, level + 1.06, w, 2.0, shade, { louvres: true }); };
  for (const u of [7.1, 9.6]) glazed(u, TOP, 0.92);
  glazed(3.95, MIDDLE, 0.86, RED);
  glazed(9.45, MIDDLE, 0.86, RED);
  glazed(3.95, LOW, 0.86, RED);
  glazed(11.75, LOW, 0.86, RED);
  for (const [u, y, w, h] of [[12.15, 73.5, 0.66, 0.95], [9.45, 70.95, 0.8, 1.0]]) { openGlazing(e, u, y, w, h, FRAME); glazedShutters(e, u, y, w, h, RED, { louvres: true }); }
  // Cellar doors on the garden.
  setDoor(e, 8.4, floor(8.4) + 0.02, 1.0, 2.0, color(WALNUT));
  setDoor(e, 4.6, floor(4.6) + 0.02, 1.75, 2.0, color(WALNUT));
}

export function addLouvredHouse() {
  northFront();
  eastFront();
  southFront();
  const west = facing(SW, NW, -1, 0), pipe = west.len - 0.3;
  boards(west, () => FOOT.west, 11);
  beam("paint", west.at(pipe, 73.7, 0.09), west.at(pipe, floorOf(west)(pipe) - 0.05, 0.09), 0.05, STEEL, true);
  beam("paint", west.at(pipe, 73.7, 0.09), west.at(pipe, 74.66, 1.25), 0.05, STEEL, true);
  const north = [0.02, -1], south = [0.22, 0.975];
  for (const [p, q, out] of [[N0, RN, north], [RN, N1, north], [S0, RS, south], [RS, S1, south]]) bargeBoard(...[p, q].map(([x, z, y]) => [x + out[0] * 0.02, y - 0.04, z + out[1] * 0.02]), out);
  roofStack([-107.75, -41.75], 77.7, 79.55, 0.62, 0.32, 0xc6bca9);
}
