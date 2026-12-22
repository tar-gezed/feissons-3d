// Plank shed 173 on the Route du Couvent, the covered passage beside it and the glazed corner of 78, from the
// panorama hBElfF (October 2024; its camera placed again from the two sides of the passage) and C7anFV.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { boardWall } from "../facades/helpers.js";
import { beam, box, fixtureBox, openGlazing, segment } from "../primitives.js";

const PARAPET = 68.3, GLASS = 70.75, STREET_BAY = 1.75, PASSAGE_BAY = 2.72, LANDING = 66.7, SILL = 67.7;
const PLANK = 0x7d7067, DARK = 0x4a3a30, GREY = 0x777a7b, LOFT = 0x725242, PEACH = 0xa38d77;

/** Walls of 78 at the corner of the passage: a parapet and the opening of the bay, grey cement around it. */
export function cornerBayWalls(e, i) {
  // East house: peach render between the ground storey (gardenCorner.js) and the boards of the loft.
  // Behind the thick part of the ground storey that reaches up to the balcony, the wall starts at its floor.
  const reach = [e.len, 1.2][i - 5] ?? 0;
  if (i >= 5 && i <= 9) return [{ to: reach, bands: [[66.78, null], [66.86, "plaster", GREY], [i < 7 ? 99 : 71.9, "plaster", PEACH], [99, "timber", LOFT]] }, { to: e.len, bands: [[66.1, null], [66.86, "plaster", GREY], [i < 7 ? 99 : 71.9, "plaster", PEACH], [99, "timber", LOFT]] }];
  // Its side on the garden path is peach down to the ground.
  if (i === 4) return [{ to: e.len, bands: [[99, "plaster", PEACH]] }];
  // Rubble laid bare under the concrete balcony, where the cement was hacked off.
  if (i === 13) {
    const plain = [[71.75, "plaster", GREY], [99, "timber", LOFT]];
    return [{ to: 1.72, bands: plain }, { to: 4.0, bands: [[65.4, "plaster", GREY], [67.03, "stone", 0x7c828c], ...plain] }, { to: e.len, bands: plain }];
  }
  if (i === 14) return [
    { to: e.len - STREET_BAY, bands: [[73.0, "plaster", GREY], [99, "timber", LOFT]] },
    { to: e.len, bands: [[PARAPET, "plaster", GREY], [GLASS, null], [99, "timber", DARK]] },
  ];
  if (i === 15) return [
    { to: PASSAGE_BAY, bands: [[PARAPET, "plaster", GREY], [GLASS, null], [71.7, "timber", DARK], [99, "plaster", 0xc09c7c]] },
    { to: e.len, bands: [[68.2, "plaster", GREY], [71.7, "timber", DARK], [99, "plaster", 0xc09c7c]] },
  ];
  return null;
}

export function roadShedWalls(e, i) {
  if (i === 5) return [
    { to: e.len * 0.55, bands: [[66.8, "plaster", 0x9c9282], [99, "timber", PLANK]] },
    { to: e.len, bands: [[99, "timber", PLANK]] },
  ];
  return [{ to: e.len, bands: [[99, "timber", i === 0 || i === 6 ? PLANK : DARK]] }];
}

/** Timber bay: cream papered panes above, clear ones below; [from the corner, cuts of each row]. */
export function addCornerBay(edges) {
  const street = edges[14], passage = edges[15], frame = 0x5d4535;
  for (const [e, width, at, cuts] of [
    [street, STREET_BAY, (u) => street.len - u, [[0.86], [0.48, 1.26], [0.86]]],
    [passage, PASSAGE_BAY, (u) => u, [[1.5], [0.6, 2.25], [1.4]]],
  ]) {
    const rows = [PARAPET + 0.06, 69.1, 69.9, GLASS - 0.05];
    for (let r = 0; r < 3; r++) {
      const ends = [0.08, ...cuts[r], width - 0.05], low = rows[r], high = rows[r + 1];
      for (let k = 1; k < ends.length; k++) {
        const c = at((ends[k - 1] + ends[k]) / 2), w = ends[k] - ends[k - 1] - 0.07;
        fixtureBox(e, r ? "paint" : "glass", c, (low + high) / 2, -0.03, w, high - low - 0.06, 0.02, r ? 0xa48f58 : 0x59615e);
        if (k > 1) fixtureBox(e, "timber", at(ends[k - 1]), (low + high) / 2, 0, 0.075, high - low, 0.09, frame);
      }
    }
    for (const y of rows) fixtureBox(e, "timber", at(width / 2), y, 0, width, 0.085, 0.11, frame);
    fixtureBox(e, "timber", at(width - 0.05), (PARAPET + GLASS) / 2, 0, 0.1, GLASS - PARAPET, 0.12, frame);
    // Cement sill of the parapet.
    fixtureBox(e, "plaster", at(width / 2), PARAPET - 0.01, -0.05, width, 0.05, 0.16, 0x8d8a83);
  }
  const [x, , z] = street.at(street.len, 0, 0);
  box("timber", x, (PARAPET + GLASS) / 2, z, 0.15, GLASS - PARAPET + 0.06, 0.15, street.yaw, frame);
  latticeBalcony(street, street.len - 3.2);
  openGlazing(street, street.len - 4.3, 70.95, 0.8, 1.95, 0x5d4535, true);
  // Small window high in the cement.
  fixtureBox(street, "glass", street.len - 2.95, 72.25, 0.0, 0.42, 0.72, 0.03, 0x3a3d3e);
  for (const s of [-1, 1]) fixtureBox(street, "timber", street.len - 2.95 + s * 0.22, 72.25, 0.02, 0.05, 0.78, 0.06, 0x6a4833);
}

/** Red-brown balcony of crossed bars over the street, from beside the bay towards the big concrete one. */
function latticeBalcony(e, u1) {
  const u0 = u1 - 3.9, floor = 69.95, depth = 0.95, wood = 0x7a4a36;
  fixtureBox(e, "timber", (u0 + u1) / 2, floor - 0.07, depth / 2, u1 - u0, 0.14, depth, 0x6e4433);
  const corner = [[u0, 0.04], [u0, depth - 0.05], [u1, depth - 0.05], [u1, 0.04]];
  const bays = [1, 4, 1];
  for (let side = 0; side < 3; side++) {
    const [a, b] = [corner[side], corner[side + 1]], at = (t, h) => e.at(mix(a[0], b[0], t), floor + h, mix(a[1], b[1], t));
    for (const h of [0.1, 0.95]) beam("timber", at(0, h), at(1, h), 0.075, wood, false, 0.075);
    for (let k = 0; k < bays[side]; k++) {
      const t0 = k / bays[side], t1 = (k + 1) / bays[side];
      beam("timber", at(t0, 0), at(t0, 1.0), 0.085, wood);
      beam("timber", at(t0, 0.13), at(t1, 0.92), 0.05, 0x855440, false, 0.035);
      beam("timber", at(t0, 0.92), at(t1, 0.13), 0.05, 0x7f503c, false, 0.03);
    }
    beam("timber", at(1, 0), at(1, 1.0), 0.085, wood);
  }
}

export function addRoadShed(edges) {
  const road = edges[0], l = road.len;
  const foot = (e, u) => { const [x, , z] = e.at(u, 0, 0.12); return ground(x, z); };
  // Road side: grey-brown planks one by one over a sill beam, the plank door of the cellar, slats at the corner.
  const roof = (u) => mix(69.15, 71.15, u / l) - 0.2;
  const hatches = [[4.62, 68.95, 69.62, 0.98, 0xc08b62], [2.45, 68.0, 68.95, 0.95, null]];
  boardWall(road, 0.05, l - 0.05, () => SILL + 0.1, roof, PLANK, { width: 0.19, seed: 3, spread: 0.45 });
  fixtureBox(road, "timber", l / 2, SILL, 0.07, l, 0.19, 0.16, 0x7b6e62);
  for (const u of [0.08, 3.0, l - 0.09]) fixtureBox(road, "timber", u, (foot(road, u) + SILL) / 2 - 0.05, 0.07, 0.19, SILL - foot(road, u), 0.18, 0x7b6e62);
  const slats = 9;
  for (let k = 0; k < slats; k++) fixtureBox(road, "timber", 1.54, mix(foot(road, 1.5) + 0.12, SILL - 0.2, k / (slats - 1)), 0.05, 2.75, 0.2, 0.035, color(0x8b857d).multiplyScalar(0.8 + 0.4 * (((k * 5) % 7) / 6)));
  boardWall(road, 3.12, l - 0.2, (u) => foot(road, u) + 0.05, () => SILL - 0.1, 0x6d5747, { width: 0.125, seed: 5, spread: 0.3, depth: 0.05 });
  for (const [u, low, high, w, ply] of hatches) {
    if (ply) fixtureBox(road, "timber", u, (low + high) / 2, 0.085, w - 0.08, high - low, 0.02, ply);
    boardWall(road, u - w / 2, u + w / 2, () => (ply ? 67.88 : low), () => (ply ? low : high), 0x8a837a, { width: 0.17, depth: 0.075, seed: 9, spread: 0.35 });
    if (ply) for (const [y, ww, h, c] of [[high, w, 0.07, 0], [(low + high) / 2, 0.07, high - low, -1], [(low + high) / 2, 0.07, high - low, 1]]) fixtureBox(road, "timber", u + (c * w) / 2, y, 0.095, ww, h, 0.06, 0x8b7f73);
  }
  yardEnd(edges, foot);
  passage(edges, foot);
}

/** End towards the yard of 172: boards over a rendered base, flaps, gutter and its pipe, a metal sheet. */
function yardEnd(edges, foot) {
  for (const e of [edges[5], edges[6]]) {
    const base = e === edges[5] ? e.len * 0.55 : 0;
    if (base) boardWall(e, 0.03, base, () => 66.8, () => 68.8, PLANK, { width: 0.21, seed: 1, spread: 0.4 });
    boardWall(e, base + 0.02, e.len - 0.03, (u) => foot(e, u) + 0.06, () => 68.8, PLANK, { width: 0.21, seed: 6, spread: 0.4 });
  }
  const e = edges[5];
  for (const [u, y, s] of [[1.75, 67.05, 0.26], [3.2, 67.65, 0.32]]) fixtureBox(e, "timber", u, y, 0.08, s, s, 0.04, 0x54483f);
}

/** Covered passage: stone steps from the road, picket gate, tank and shelf in the shade behind it. */
function passage(edges, foot) {
  const side = edges[1], width = 1.8, count = 8;
  const mouth = foot(side, 0.1), deep = 0.42, start = 0.25;
  // `side` runs in from the road; its outside is the passage.
  for (let k = 0; k < count; k++) {
    const top = mix(mouth, LANDING, (k + 1) / count), u = start + (k + 0.5) * deep;
    fixtureBox(side, "stone", u, top - 0.2, width / 2, deep + 0.02, 0.4, width, 0xaaa69d);
  }
  const from = start + count * deep, end = side.len;
  fixtureBox(side, "stone", (from + end) / 2, LANDING - 0.12, width / 2, end - from + 0.02, 0.24, width, 0x9d998f);
  const p = side.at(from + 0.1, 0, 0.02), q = side.at(from + 0.1, 0, 1.58), gate = segment([p[0], p[2]], [q[0], q[2]], 1);
  const G = gate.normal[0] * side.along[0] + gate.normal[1] * side.along[1] < 0 ? gate : segment([p[0], p[2]], [q[0], q[2]], -1);
  for (let k = 0; k < 10; k++) {
    const u = 0.1 + k * 0.142, h = 0.98 + 0.05 * Math.sin(k * 2.3);
    fixtureBox(G, "timber", u, LANDING + 0.06 + h / 2, 0.03, 0.075, h, 0.022, 0xa29a8c);
  }
  for (const h of [0.3, 0.85]) fixtureBox(G, "timber", G.len / 2, LANDING + h, 0, G.len, 0.075, 0.035, 0x8f8779);
  beam("timber", G.at(0.08, LANDING + 0.3, 0), G.at(G.len - 0.08, LANDING + 0.85, 0), 0.07, 0x8f8779, false, 0.03);
  const [tx, , tz] = side.at(from + 0.75, 0, 0.42);
  beam("paint", [tx, LANDING, tz], [tx, LANDING + 1.35, tz], 0.26, 0xb9bab6, true);
  beam("paint", [tx, LANDING + 1.35, tz], [tx, LANDING + 1.45, tz], 0.12, 0xc9cac6, true);
  // Corner post with its brace, house number, letterbox.
  const post = side.at(0.02, 0, 0.02);
  box("timber", post[0], (mouth + 70.9) / 2, post[2], 0.17, 70.9 - mouth, 0.17, side.yaw, 0x8c6f55);
  beam("timber", side.at(0.05, 69.5, 0.05), side.at(0.05, 70.9, 1.35), 0.15, 0x9a7654);
  const road = edges[0];
  fixtureBox(road, "timber", road.len - 0.12, SILL - 0.17, 0.175, 0.26, 0.17, 0.02, 0x4f2817);
  fixtureBox(side, "paint", 0.12, 66.75, 0.12, 0.3, 0.42, 0.2, 0x1e5a45);
  fixtureBox(edges[2], "timber", edges[2].len / 2, LANDING + 1.5, 0.18, edges[2].len - 0.06, 0.03, 0.34, 0x5c4b3e);
}
