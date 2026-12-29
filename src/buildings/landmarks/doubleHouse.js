// The big double house 78 above the road bend: grey west house, peach east house, one boarded loft and one roof.
// Every measure comes from seven panoramas of October 2024 (2OGQcn, hrP3-g, MX71NB, VlOQLu, yXhR88, hBElfF, C7anFV)
// placed again on the corners of the LiDAR roof, then rectified on the planes of the walls.
// Frame: u along the road front from its south-east corner, back = distance behind the line of the footprint.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { pierceWall, wallQuad } from "../openings.js";
import { beam, box, fixtureBox, object, plank, sawnBoard, segment, windowFrame } from "../primitives.js";
import { roofHeightAt } from "../roofs.js";
import { roofWindow } from "../roofFittings.js";
import { boardWall } from "../facades/helpers.js";
import { addGardenLoggia } from "./gardenLoggia.js";

const plan = (u, back) => [114.5 - 0.751 * u + 0.66 * back, -1.8 - 0.66 * u - 0.751 * back];
const line = (u0, b0, u1, b1) => segment(plan(u0, b0), plan(u1, b1), 1);

/** Walls of the front: [u, back] of the corners 5 to 15 of the footprint. */
export const CORNERS = { 5: [0, 0.03], 6: [3.45, 0.12], 7: [3.46, 0.32], 8: [6, 0.41], 9: [8.95, 0.52], 10: [8.96, 1], 11: [10.3, 1], 12: [12, 1], 13: [18.6, 1], 14: [18.62, 0.5], 15: [24, 0.7] };

const GREY = 0xa2a298, FOOT = 0xa8a69b, PALE = 0x98948a, LOFT = 0x714633, PEACH = 0x9c8066, DARK = 0x43332b, OCHRE = 0xa98a6e;
const EAVES = 72.2, MEADOW = 75.2, SLAB = 67.35, UNDER = 67.12, PARAPET = 67.85, GLASS = 69.75, STREET_BAY = 1.15, PASSAGE_BAY = 1.7;
const FRAME = 0x5d4535, LOUVRE = 0x74462f, WHITE = 0xdcdad2;

/** Bands of the walls drawn with the footprint; the grey render of the west house is pierced below. */
export function doubleHouseWalls(e, i) {
  const loft = [99, "timber", LOFT], whole = (...bands) => [{ to: e.len, bands }];
  if (i === 4) return whole([99, null]);
  if (i === 5) return whole([66.05, null], [71.55, "plaster", PEACH], loft);
  if (i >= 6 && i <= 8) return whole([65.5, null], [66.32, "plaster", FOOT], [71.78, "plaster", PEACH], loft);
  if (i === 9) return whole([71.9, "aged", PALE], loft);
  if (i === 10) return whole([EAVES, "aged", GREY], loft);
  if (i >= 11 && i <= 13) return whole([EAVES, null], loft);
  if (i === 14) return [{ to: e.len - STREET_BAY, bands: [[EAVES, null], loft] }, { to: e.len, bands: [[PARAPET, "aged", GREY], [GLASS, null], [99, "timber", DARK]] }];
  if (i === 15) return [
    { to: PASSAGE_BAY, bands: [[PARAPET, "aged", GREY], [GLASS, null], [71.25, "timber", DARK], [99, "plaster", OCHRE]] },
    { to: e.len, bands: [[67.8, "aged", GREY], [71.25, "timber", DARK], [99, "plaster", OCHRE]] },
  ];
  if (i === 18 || i === 19) return whole([MEADOW, null], [99, "aged", 0xbbb2a3]);
  if (i === 0) return whole([99, "aged", GREY]);
  return null;
}

export function addDoubleHouse(edges) {
  meadowGable(edges[18], edges[19]);
  addGardenLoggia(edges[4]);
  eastFront();
  westWalls();
  lowerWall();
  cornerBay(edges[14], edges[15]);
  concreteBalcony();
  smallBalcony();
  loftWindows();
  gableStruts();
  roofPieces();
}

/**
 * Rendered gable towards the meadow, from the panorama MOIe4V of October 2024: a barred opening, two small dull windows and one closed with a board, putlog
 * holes, a paler course of cement along the foot. Distances run from the corner with the neighbour.
 */
function meadowGable(west, east) {
  const holes = [[11.6, 12.75, 74.2, 75.15], [9.25, 10.45, 73.95, 75.15], [7.2, 7.92, 73.95, 75.15], [4.8, 6.03, 73.8, 75.15]].map(([u0, u1, y0, y1]) => ({ u0, u1, y0, y1, depth: 0.18, reveal: color(0x94948a) })), small = [[13.0, 73.8], [11.43, 73.85], [9, 74.7], [7.55, 73.45]];
  const tint = (from) => (u, y) => color(0xb4ab9c).multiplyScalar(1.08 + 0.05 * Math.sin((u + from) * 1.3) * Math.sin(y * 1.7)).lerp(color(0xd0c8ba), 0.7 * Math.max(0, 1 - Math.abs(y - 72.9) / 0.22));
  const { mesh } = getBuildingContext().geo.reconstructedRoofs.BATIMENT0000000216586907;
  // Under the sheets where they come down lower than the band.
  const below = (e) => (u) => { const [x, , z] = e.at(u, 0, -0.02), y = roofHeightAt(mesh, x, z); return y === null ? MEADOW : Math.min(MEADOW, y - 0.06); };
  for (const [e, from] of [[west, 0], [east, west.len]]) {
    const own = holes.filter((h) => h.u0 > from && h.u1 < from + e.len).map((h) => ({ ...h, u0: h.u0 - from, u1: h.u1 - from }));
    pierceWall(e, "aged", { from: 0, to: e.len, low: (u) => footOf(e, u, 0.2) - 0.35, high: below(e), openings: own, shade: GREY, tint: tint(from) });
    for (const [k, h] of own.entries()) {
      const u = (h.u0 + h.u1) / 2, y = (h.y0 + h.y1) / 2, w = h.u1 - h.u0, high = h.y1 - h.y0;
      if (from && k === 0) fixtureBox(e, "paint", u, y, -0.16, w, high, 0.02, 0x15130f);
      else if (!from && k === 1) fixtureBox(e, "timber", u, y, -0.03, w, high, 0.02, color(0xb98a4c).multiplyScalar(1.7));
      else sunkWindow(e, [h.u0, h.u1, h.y0, h.y1], 0.15, color(0x6a6258), { leaves: w > 1 ? 2 : 1, pane: 0x474c4c });
    }
    for (const [t, y] of small) if (t > from && t < from + e.len) fixtureBox(e, "paint", t - from, y, 0.001, 0.13, 0.26, 0.004, 0x24211c);
  }
}

const footOf = (e, u, d = 0.08) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };

/** Closed or open louvred leaf: two stiles, three rails, slats. */
function louvredLeaf(e, u, y, w, h, d) {
  const n = Math.round(h / 0.095);
  fixtureBox(e, "timber", u, y, d, w, h, 0.025, 0x4a2c20);
  for (const s of [-1, 1]) fixtureBox(e, "timber", u + s * (w / 2 - 0.03), y, d + 0.025, 0.06, h, 0.035, LOUVRE);
  for (const v of [-0.5, -0.04, 0.5]) fixtureBox(e, "timber", u, y + v * (h - 0.09), d + 0.024, w - 0.1, 0.09, 0.034, LOUVRE);
  for (let k = 1; k < n; k++) fixtureBox(e, "timber", u, y - h / 2 + (h * k) / n, d + 0.02, w - 0.11, 0.035, 0.022, 0x875338);
}

function louvredPair(e, u0, u1, y0, y1, d = 0.03) {
  for (const k of [0, 1]) louvredLeaf(e, mix(u0, u1, (k + 0.5) / 2), (y0 + y1) / 2, (u1 - u0) / 2 - 0.012, y1 - y0, d);
}

/** Glass and its wooden frame at the back of an opening cut through the wall. */
function sunkWindow(e, [u0, u1, y0, y1], d, wood, { leaves = 2, rows = 1, pane = 0x59666c, curtain = null } = {}) {
  const m = (u0 + u1) / 2, y = (y0 + y1) / 2, w = u1 - u0, h = y1 - y0, bar = 0.065;
  fixtureBox(e, "glass", m, y, -d, w, h, 0.02, pane);
  if (curtain) fixtureBox(e, "paint", m, y - h * 0.04, -d + 0.012, w - 2 * bar, h * 0.84, 0.006, curtain);
  for (const s of [-1, 1]) {
    fixtureBox(e, "timber", m + (s * (w - bar)) / 2, y, -d + 0.03, bar, h, 0.06, wood);
    fixtureBox(e, "timber", m, y + (s * (h - bar)) / 2, -d + 0.03, w, bar, 0.06, wood);
  }
  for (let k = 1; k < leaves; k++) fixtureBox(e, "timber", u0 + (w * k) / leaves, y, -d + 0.035, bar * 1.3, h, 0.06, wood);
  for (let k = 1; k < rows; k++) fixtureBox(e, "timber", m, y0 + (h * k) / rows, -d + 0.03, w, 0.035, 0.05, wood);
}

/** Board of the galleries, hung from the handrail: two swellings between waists and a round knob at its foot (view VlOQLu). */
function hungBaluster() {
  const half = [[0.4, 0.5], [0.4, 0.44], [0.3, 0.41], [0.36, 0.36], [0.47, 0.3], [0.5, 0.24], [0.45, 0.16], [0.33, 0.08], [0.27, 0.03], [0.33, -0.03], [0.44, -0.1], [0.5, -0.18], [0.49, -0.26], [0.4, -0.35], [0.22, -0.4], [0.16, -0.43], [0.27, -0.455], [0.27, -0.48], [0.14, -0.5]];
  return sawnBoard(new T.Shape([...half, ...half.map(([x, y]) => [-x, y]).reverse()].map((p) => new T.Vector2(...p))));
}

/** Gallery of the peach house: floor of long boards on heavy brackets, posts that run below it, ten hung balusters to a bay. */
function gallery(e, from, to, y, baluster, seed) {
  const depth = 1.12, front = depth - 0.07, bays = Math.round((to - from) / 1.87), post = (q) => mix(from + 0.05, to - 0.05, q / bays);
  const FLOOR = 0x7a4a34, DARK_WOOD = 0x573a2c, tones = [0x7c4c36, 0x603e2f, 0x8c5a3e, 0x55392d, 0x724934], tone = (k) => tones[(k * 7 + seed) % 5];
  for (let k = 0; k < 6; k++) fixtureBox(e, "timber", (from + to) / 2, y - 0.03, (depth * (k + 0.5)) / 6, to - from, 0.05, depth / 6 - 0.008, k % 2 ? FLOOR : 0x7c452d);
  for (let q = 0; q <= bays; q++) {
    const u = post(q);
    fixtureBox(e, "timber", u, y + 0.42, front, 0.1, 1.12, 0.1, DARK_WOOD);
    // Bracket: a deep beam whose underside rises to the front.
    beam("timber", e.at(u, y - 0.15, -0.05), e.at(u, y - 0.12, front - 0.05), 0.14, 0x64402f, false, 0.17);
    beam("timber", e.at(u, y - 0.33, -0.05), e.at(u, y - 0.22, 0.72), 0.13, 0x64402f, false, 0.12);
  }
  const rail = (a, b) => {
    for (const [h, tall, wide, out] of [[0.97, 0.05, 0.13, 0], [0.89, 0.11, 0.035, -0.035]]) beam("timber", e.at(a[0], y + h, a[1] + out), e.at(b[0], y + h, b[1] + out), wide, DARK_WOOD, false, tall);
  };
  rail([from, front], [to, front]);
  for (let q = 0; q < bays; q++) {
    const a = post(q) + 0.05, step = (post(q + 1) - 0.05 - a) / 10;
    for (let k = 0; k < 10; k++) {
      const [x, , z] = e.at(a + step * (k + 0.5), 0, front);
      object(baluster, "timber", x, y + 0.5, z, step * 0.9, 0.88, 0.03, e.yaw, tone(q * 10 + k));
    }
  }
  for (const [s, u] of [[0, post(0)], [1, post(bays)]]) {
    beam("timber", e.at(u, y + 0.97, 0), e.at(u, y + 0.97, front), 0.1, DARK_WOOD, false, 0.05);
    for (let k = 0; k < 6; k++) {
      const [x, , z] = e.at(u, 0, ((front - 0.05) * (k + 0.5)) / 6);
      object(baluster, "timber", x, y + 0.5, z, 0.15, 0.88, 0.03, e.yaw + Math.PI / 2, tone(k + s * 6));
    }
  }
}

/** Peach house: two carved balconies, painted surrounds, louvred shutters. */
function eastFront() {
  const carved = hungBaluster(), left = line(3.46, 0.32, 8.95, 0.52), right = line(0, 0.03, 3.45, 0.12), whole = line(0, 0.08, 8.95, 0.5);
  gallery(whole, 0.16, 8.85, 66.38, carved, 1);
  gallery(whole, 3.21, 8.85, 68.66, carved, 5);
  carved.dispose();
  const L = (u) => u - 3.46, surround = (e, u0, u1, y0, y1) => fixtureBox(e, "plaster", (u0 + u1) / 2, (y0 + y1) / 2, 0.005, u1 - u0, y1 - y0, 0.03, WHITE);
  // Upper storey: door behind its closed shutters, window with open ones.
  surround(left, L(5.71), L(7.04), 68.66, 70.83);
  louvredPair(left, L(5.89), L(6.87), 68.72, 70.65);
  windowFrame(right, 1.52, 69.85, 0.74, 1.3, color(0x8a5334), false, { side: 0.18, shade: WHITE });
  for (const s of [-1, 1]) louvredLeaf(right, 1.52 + s * 0.69, 69.88, 0.445, 1.39, 0.04);
  // First floor: plank shutters, glazed door between two leaves, louvred pair.
  surround(left, L(7.65), L(8.86), 66.38, 68.46);
  for (let k = 0; k < 6; k++) fixtureBox(left, "timber", L(7.82 + (0.85 * (k + 0.5)) / 6), 67.35, 0.04, 0.135, 1.84, 0.04, k % 2 ? 0x855a3f : 0x7a5038);
  surround(left, L(5.8), L(6.96), 66.38, 68.45);
  fixtureBox(left, "glass", L(6.35), 67.4, 0.03, 0.8, 1.7, 0.02, 0x5b7088);
  for (const u of [5.95, 6.75]) fixtureBox(left, "timber", L(u), 67.35, 0.045, 0.09, 1.86, 0.05, 0x8a5334);
  for (const y of [66.6, 68.24]) fixtureBox(left, "timber", L(6.35), y, 0.045, 0.72, y < 67 ? 0.4 : 0.08, 0.05, 0x8a5334);
  for (const u of [7.2, 5.56]) louvredLeaf(left, L(u), 67.35, 0.445, 1.86, 0.04);
  surround(right, 0.97, 2.2, 66.38, 68.42);
  louvredPair(right, 1.1, 2.08, 66.44, 68.25);
}

/** Grey render of the west house: one surface with its embrasures, the lane block a little forward. */
function westWalls() {
  const grey = color(GREY), reveal = color(0x94948a), upper = line(10.3, 1, 18.6, 1), lane = line(18.62, 0.5, 24, 0.7);
  const U = (w) => 24 - w - 10.3, V = (w) => 24 - w - 18.62, hole = (at, w0, w1, y0, y1, depth, more = {}) => ({ u0: at(w1), u1: at(w0), y0, y1, depth, reveal, ...more });
  const french = hole(U, 11.4, 12.75, SLAB, 69.45, 0.3, { solid: true });
  pierceWall(upper, "aged", { low: () => 67.0, high: EAVES, openings: [french], shade: grey });
  sunkWindow(upper, [french.u0, french.u1, french.y0, french.y1], 0.24, 0x6b4a35, { rows: 2, curtain: 0x8b9092 });
  louvredPair(upper, U(7.28), U(6.42), 70.6, 72.0);
  louvredPair(upper, U(12.42), U(11.55), 70.7, 72.08);

  // Lane block, over the end of the thick lower wall, then down to the road.
  const niche = hole(V, 3.7, 4.35, 63, 66.9, 0.5, { solid: true }), end = V(4.35), bay = 24 - STREET_BAY - 18.62;
  const windows = [hole(V, 1.9, 2.6, 68.1, 69.3, 0.32), hole(V, 3.45, 4.2, 68.1, 69.3, 0.32)], vent = hole(V, 2.15, 2.42, 71.1, 71.45, 0.3), door = hole(V, 3.35, 4.05, 69.85, 71.6, 0.3, { solid: true });
  const low = (u) => footOf(lane, u) - 0.25;
  pierceWall(lane, "aged", { to: end, low: () => 67.05, high: EAVES, openings: [], shade: grey });
  pierceWall(lane, "aged", { from: end, to: bay, low, high: EAVES, openings: [{ ...niche, y0: low(end) }, ...windows, vent, door], shade: grey });
  for (const o of windows) sunkWindow(lane, [o.u0, o.u1, o.y0, o.y1], 0.28, 0x83684f, { leaves: 1, rows: 1, curtain: 0x7d8587 });
  sunkWindow(lane, [vent.u0, vent.u1, vent.y0, vent.y1], 0.26, 0x5d4535, { leaves: 1, pane: 0x34393b });
  sunkWindow(lane, [door.u0, door.u1, door.y0, door.y1], 0.26, 0x6b4a35, { leaves: 1, rows: 3 });
  const sill = footOf(lane, niche.u0 + 0.3, 0.02), boards = 5, wide = (niche.u1 - niche.u0) / boards;
  for (let k = 0; k < boards; k++) fixtureBox(lane, "timber", niche.u0 + wide * (k + 0.5), (sill + 66.45) / 2, -0.44, wide - 0.008, 66.45 - sill, 0.045, [0x5a4a3d, 0x4d3f35, 0x63503f][k % 3]);
  fixtureBox(lane, "plaster", (niche.u0 + niche.u1) / 2, 66.58, -0.42, niche.u1 - niche.u0, 0.26, 0.1, 0xb9b5a9);
}

/** Thick ground storey under the concrete balcony, with its bare rubble, a cellar door and two small windows. */
function lowerWall() {
  const e = line(10.3, 0.45, 19.65, 0.45), W = (w) => 24 - w - 10.3, shade = color(FOOT), reveal = color(0x8f8d84), low = (u) => footOf(e, u) - 0.25, l = e.len;
  const hole = (w0, w1, y0, y1, depth, more = {}) => ({ u0: W(w1), u1: W(w0), y0, y1, depth, reveal, ...more });
  const door = hole(10.65, 11.6, 0, 66.25, 0.5, { solid: true }), red = hole(7.5, 8.25, 65.8, 66.92, 0.24, { arch: false }), side = hole(12.5, 13.25, 65.75, 66.85, 0.3);
  door.y0 = low(door.u0);
  // Rubble laid bare where the cement was hacked off.
  const rubble = [W(7.1), W(4.55)];
  pierceWall(e, "aged", { to: rubble[0], low, high: UNDER, openings: [door, red, side], shade });
  pierceWall(e, "aged", { from: rubble[0], to: rubble[1], low, high: 65.35, shade });
  pierceWall(e, "stone", { from: rubble[0], to: rubble[1], low: () => 65.35, high: 66.85, shade: color(0x7c7b74) });
  pierceWall(e, "aged", { from: rubble[0], to: rubble[1], low: () => 66.85, high: UNDER, shade });
  pierceWall(e, "aged", { from: rubble[1], to: l, low, high: UNDER, shade });
  const over = [l / 2, 70, 0.2];
  for (const [u0, u1, depth] of [[0, W(13.2), 0.55], [W(5.43), l, 0.1]]) wallQuad(e, "aged", [[u0, UNDER, 0], [u1, UNDER, 0], [u1, UNDER, -depth], [u0, UNDER, -depth]], over, shade);
  wallQuad(e, "aged", [[0, low(0), 0], [0, low(0), -0.55], [0, UNDER, -0.55], [0, UNDER, 0]], [-5, 65, 0], shade);
  wallQuad(e, "aged", [[l, low(l), 0], [l, low(l), -0.12], [l, UNDER, -0.12], [l, UNDER, 0]], [l + 5, 65, 0], shade);
  sunkWindow(e, [red.u0, red.u1, red.y0, red.y1], 0.18, 0x92552f, { rows: 3, curtain: 0x8f9aa0 });
  sunkWindow(e, [side.u0, side.u1, side.y0, side.y1], 0.24, 0x7c5a42, { rows: 2 });
  const sill = footOf(e, (door.u0 + door.u1) / 2) - 0.04, n = 6, w = (door.u1 - door.u0) / n;
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", door.u0 + w * (k + 0.5), (sill + 66.25) / 2, -0.44, w - 0.01, 66.25 - sill, 0.045, [0x5d4938, 0x4e3e31, 0x6a5440][(k * 2) % 3]);
}

/** Glazed corner over the passage: cream papered panes above, clear ones below; [from the corner, cuts of each row]. */
function cornerBay(street, passage) {
  const rows = [PARAPET + 0.04, 68.48, 69.1, GLASS - 0.03];
  for (const [e, width, at, cuts] of [
    [street, STREET_BAY, (u) => street.len - u, [[0.62], [0.42, 0.9], [0.7]]],
    [passage, PASSAGE_BAY, (u) => u, [[0.95], [0.4, 1.35], [0.9]]],
  ]) {
    for (let r = 0; r < 3; r++) {
      const ends = [0.06, ...cuts[r], width - 0.04], low = rows[r], high = rows[r + 1];
      for (let k = 1; k < ends.length; k++) {
        const c = at((ends[k - 1] + ends[k]) / 2), w = ends[k] - ends[k - 1] - 0.06;
        fixtureBox(e, r ? "paint" : "glass", c, (low + high) / 2, -0.03, w, high - low - 0.05, 0.02, r ? 0xa48f58 : 0x59615e);
        if (k > 1) fixtureBox(e, "timber", at(ends[k - 1]), (low + high) / 2, 0, 0.065, high - low, 0.08, FRAME);
      }
    }
    for (const y of rows) fixtureBox(e, "timber", at(width / 2), y, 0, width, 0.075, 0.1, FRAME);
    fixtureBox(e, "timber", at(width - 0.04), (PARAPET + GLASS) / 2, 0, 0.08, GLASS - PARAPET, 0.11, FRAME);
  }
  const [x, , z] = street.at(street.len, 0, 0);
  box("timber", x, (PARAPET + GLASS) / 2, z, 0.13, GLASS - PARAPET + 0.06, 0.13, street.yaw, FRAME);
}

/** Concrete balcony: dark rail of short pickets, corrugated shelter, boarded end. */
function concreteBalcony() {
  const e = line(10.3, 1, 18.58, 1), W = (w) => 24 - w - 10.3, a = W(13.2), b = W(5.42), out = 1.08, dark = 0x4c443c;
  const [cx, , cz] = e.at((a + b) / 2, 0, out / 2);
  box("plaster", cx, (SLAB + UNDER) / 2, cz, b - a, SLAB - UNDER, out, e.yaw, 0xa29f94);
  const d = out - 0.07, posts = [5.48, 7.33, 9.22, 11.2, 13.14].map(W).reverse();
  posts.forEach((u, k) => fixtureBox(e, "timber", u, SLAB + 0.5, d, 0.09, 1.0, 0.09, k === 2 || k === 3 ? 0xa8a59a : dark));
  fixtureBox(e, "timber", (a + b) / 2, SLAB + 0.98, d, b - a, 0.05, 0.08, dark);
  for (let k = 1; k < posts.length; k++) for (const half of [0, 1]) {
    const u0 = mix(posts[k - 1], posts[k], half / 2) + 0.07, u1 = mix(posts[k - 1], posts[k], (half + 1) / 2) - 0.07, m = (u0 + u1) / 2, w = u1 - u0;
    for (const h of [0.2, 0.29, 0.71, 0.8]) fixtureBox(e, "timber", m, SLAB + h, d, w, 0.045, 0.045, dark);
    for (let q = 0; q < 6; q++) fixtureBox(e, "timber", mix(u0 + 0.05, u1 - 0.05, q / 5), SLAB + 0.5, d + 0.03, 0.05, q === 0 || q === 5 ? 0.74 : 0.5, 0.03, q % 2 ? 0x574d43 : dark);
  }
  // Pale half logs across the east end.
  const end = segment([e.at(a + 0.05, 0, 0)[0], e.at(a + 0.05, 0, 0)[2]], [e.at(a + 0.05, 0, d)[0], e.at(a + 0.05, 0, d)[2]], 1);
  for (const h of [0.94, 0.79, 0.64, 0.22]) fixtureBox(end, "timber", end.len / 2, SLAB + h, 0, end.len, 0.1, 0.06, 0x8f7e58);
  for (let q = 0; q < 6; q++) fixtureBox(end, "timber", 0.12 + q * 0.16, SLAB + 0.42, 0, 0.07, 0.42, 0.04, 0x7c6b4d);
  // Boards that close the west end, up to the small balcony.
  boardWall(segment(plan(18.6, -0.02), plan(18.6, 1), 1), 0, 1.02, () => SLAB - 0.2, () => 69.72, 0x7d4a33, { width: 0.17, seed: 2, spread: 0.25, back: 0x5a3626 });
  boardWall(segment(plan(18.56, -0.02), plan(18.56, 1), -1), 0, 1.02, () => SLAB, () => 69.72, 0x7d4a33, { width: 0.17, seed: 4, spread: 0.25, back: 0x5a3626 });

  // Shelter: two sliding panes in a metal frame over a low panel, its white side, corrugated sheet on top.
  const s0 = W(8.53), s1 = W(5.5), f = 0.9, foot = 68.18, head = 69.13, metal = 0xa7adae, join = W(7.4);
  fixtureBox(e, "paint", (s0 + s1) / 2, (SLAB + foot) / 2, f - 0.02, s1 - s0, foot - SLAB, 0.03, 0x555a58);
  fixtureBox(e, "glass", (s0 + s1) / 2, (foot + head) / 2, f - 0.02, s1 - s0, head - foot, 0.02, 0x66757d);
  for (const y of [foot, head]) fixtureBox(e, "paint", (s0 + s1) / 2, y, f, s1 - s0, 0.05, 0.06, metal);
  for (const u of [s0 + 0.03, join, s1 - 0.03]) fixtureBox(e, "paint", u, (foot + head) / 2, f, 0.06, head - foot, 0.06, metal);
  const face = segment([e.at(s0, 0, 0)[0], e.at(s0, 0, 0)[2]], [e.at(s0, 0, f)[0], e.at(s0, 0, f)[2]], 1);
  fixtureBox(face, "paint", f / 2, (SLAB + head) / 2 + 0.02, 0, f, head - SLAB, 0.03, 0xbdbcb6);
  const ridges = 34;
  for (let k = 0; k < ridges; k++) {
    const u = mix(s0 - 0.12, s1, (k + 0.5) / ridges);
    plank("paint", e.at(u, 69.36, 0.01), e.at(u, 69.17, f + 0.14), (s1 - s0 + 0.12) / ridges, k % 2 ? 0.035 : 0.02, k % 2 ? 0x98968a : 0x827f72);
  }
}

/** Red-brown balcony of crossed bars that joins both parts of the west house. */
function smallBalcony() {
  const e = line(17.7, 0.5, 20.9, 0.5), floor = 69.85, depth = 0.95, wood = 0x7a4a36, l = e.len, step = 0.9;
  fixtureBox(e, "timber", l / 2, floor - 0.07, depth / 2, l, 0.14, depth, 0x6e4433);
  fixtureBox(e, "timber", step / 2, floor - 0.07, -0.25, step, 0.14, 0.5, 0x6e4433);
  for (const u of [0.35, l - 0.9]) beam("timber", e.at(u, floor - 0.2, -0.4), e.at(u, floor - 0.2, depth - 0.08), 0.13, 0x6b4635);
  const corner = [[0.04, -0.46], [0.04, depth - 0.05], [l - 0.04, depth - 0.05], [l - 0.04, 0.04]], bays = [1, 4, 1];
  for (let side = 0; side < 3; side++) {
    const [a, b] = [corner[side], corner[side + 1]], at = (t, h) => e.at(mix(a[0], b[0], t), floor + h, mix(a[1], b[1], t));
    for (const h of [0.1, 0.82, 0.93]) beam("timber", at(0, h), at(1, h), 0.065, wood, false, 0.065);
    for (let k = 0; k < bays[side]; k++) {
      const t0 = k / bays[side], t1 = (k + 1) / bays[side];
      beam("timber", at(t0, 0), at(t0, 0.96), 0.08, wood);
      beam("timber", at(t0, 0.13), at(t1, 0.8), 0.045, 0x855440, false, 0.03);
      beam("timber", at(t0, 0.8), at(t1, 0.13), 0.045, 0x7f503c, false, 0.028);
    }
    beam("timber", at(1, 0), at(1, 0.96), 0.08, wood);
  }
}

function loftWindows() {
  const west = line(10.3, 1, 18.6, 1), W = (w) => 24 - w - 10.3, east = line(3.46, 0.32, 8.95, 0.52);
  windowFrame(west, W(6.58), 74.1, 1.0, 1.1, color(0x5a3a2a), false);
  windowFrame(west, W(10.55), 74.18, 1.3, 1.25, color(0x5a3a2a), false);
  for (const s of [-1, 1]) fixtureBox(west, "paint", W(10.55) + s * 0.36, 74.18, 0.085, 0.42, 1.0, 0.008, 0x9ba6ac);
  // Corrugated pane of the east gable.
  const m = 5.5 - 3.46, wide = 1.75;
  for (let k = 0; k < 9; k++) fixtureBox(east, "paint", m - wide / 2 + (wide * (k + 0.5)) / 9, 73.05, 0.03 + 0.012 * (k % 2), wide / 9 - 0.004, 1.6, 0.03, k % 2 ? 0x858672 : 0x74765f);
  for (const s of [-1, 1]) {
    fixtureBox(east, "timber", m + s * (wide / 2 + 0.04), 73.05, 0.05, 0.08, 1.74, 0.07, 0x4a2f22);
    fixtureBox(east, "timber", m, 73.05 + s * 0.84, 0.05, wide + 0.16, 0.08, 0.07, 0x4a2f22);
  }
}

/** Struts under the verge of the gable, from the boards to the purlins (photograph p18 of December 2026). */
function gableStruts() {
  const { geo } = getBuildingContext(), { mesh } = geo.reconstructedRoofs.BATIMENT0000000216586907, e = line(0, 1, 24, 1);
  for (const u of [5.2, 8.6, 11.9, 14.9, 17.8, 20.8]) {
    const reach = 1.25, head = e.at(u, 0, reach), y = roofHeightAt(mesh, head[0], head[2]);
    if (y === null) continue;
    beam("timber", e.at(u, y - 1.55, 0.03), e.at(u, y - 0.2, reach), 0.12, 0x71452f, false, 0.12);
  }
}

/** Stone-lidded chimney, two steel flues, panes and folded snow stops of the roof (rows of the PCRS, one sheet out of three). */
function roofPieces() {
  const { geo } = getBuildingContext(), { mesh } = geo.reconstructedRoofs.BATIMENT0000000216586907, heightAt = (x, z) => roofHeightAt(mesh, x, z);
  const [cx, cz, yaw] = [105.87, -12.62, 0.72], steel = 0xc9cdce;
  box("aged", cx, 77.2, cz, 0.62, 1.4, 0.62, yaw, 0x8d7b6b);
  for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
    const c = Math.cos(yaw), t = Math.sin(yaw), x = a * 0.24, z = b * 0.24;
    box("paint", cx + x * c + z * t, 77.98, cz - x * t + z * c, 0.12, 0.17, 0.12, yaw, 0x6d5f54);
  }
  box("paint", cx, 78.1, cz, 0.92, 0.07, 0.84, yaw, 0x6f675d);
  // Flues of the stoves, their collar and their cap.
  for (const [x, z, tall] of [[110.6, -10.5, 1.15], [113.2, -8.4, 1.0]]) {
    const foot = heightAt(x, z);
    beam("zinc", [x, foot - 0.1, z], [x, foot + tall, z], 0.1, steel, true);
    beam("zinc", [x, foot - 0.05, z], [x, foot + 0.12, z], 0.15, 0x8f9698, true);
    beam("zinc", [x, foot + tall + 0.08, z], [x, foot + tall + 0.11, z], 0.15, steel, true);
    beam("zinc", [x, foot + tall - 0.02, z], [x, foot + tall + 0.09, z], 0.05, steel, true);
  }
  const slope = (x, z) => (u, v) => [x + 0.873 * v - 0.488 * u, z + 0.488 * v + 0.873 * u];
  for (const [x, z] of [[114.1, -15.35], [115.5, -14.55], [114.4, -11.5]]) {
    const at = slope(x, z);
    roofWindow(at, 0, 0, (u, v) => heightAt(...at(u, v)), 0.8, 1.2, 0x2c353a);
  }
  snowStops(heightAt, [[111, -8.5, 0.873, 0.488, 4, 15, 11], [104.5, -16.5, -0.87, -0.494, 6, 14, 14], [116, -20, 0.87, 0.494, 4, 10, 9], [109, -23.5, -0.87, -0.5, 3, 8, 9]]);
}

/** Staggered rows of stops, a pale lid over a dark hollow: centre, direction down the slope, half count of rows, stops of a row. */
export function snowStops(heightAt, fields, { row = 1.05, pitch = 1.3, wide = 0.3 } = {}) {
  const { batches } = getBuildingContext(), lid = color(0x97a295), hollow = color(0x68736a);
  for (const [x0, z0, dx, dz, rows, count] of fields) for (let i = -rows; i <= rows; i++) for (let k = -count; k <= count; k++) {
    const v = i * row, u = (k + (i & 1 ? 0.5 : 0)) * pitch, x = x0 + dx * v - dz * u, z = z0 + dz * v + dx * u;
    const p = (a, b, lift) => { const X = x - dz * a + dx * b, Z = z + dx * a + dz * b; return [X, heightAt(X, Z) + lift, Z]; }, h = wide / 2;
    // Only where the same slope runs on around the stop.
    const probe = [[-h, 0.35], [h, 0.35], [-h, -0.35], [h, -0.35]].map(([a, b]) => heightAt(x - dz * a + dx * b, z + dx * a + dz * b));
    if (probe.includes(null) || Math.abs(probe[0] - probe[1]) > 0.05 || probe[2] - probe[0] < 0.15 || probe[2] - probe[0] > 0.4) continue;
    const [a, b, c, d] = [p(-h, 0.02, 0.05), p(h, 0.02, 0.05), p(h, -0.12, 0.012), p(-h, -0.12, 0.012)], [e, f] = [p(-h, 0.035, 0), p(h, 0.035, 0)];
    batches.paint.quad(...faceUp([a, b, c, d], [0, 1, 0]), lid);
    batches.paint.quad(...faceUp([e, f, b, a], [dx, 0, dz]), hollow);
  }
}

function faceUp([a, b, c, d], towards) {
  const p = b.map((v, k) => v - a[k]), q = c.map((v, k) => v - a[k]);
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  return n[0] * towards[0] + n[1] * towards[1] + n[2] * towards[2] > 0 ? [a, b, c, d] : [d, c, b, a];
}
