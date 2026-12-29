// Plank shed 173 on the Route du Couvent, the covered passage between it and 78, from the
// panorama hBElfF (October 2024; its camera placed again from the two sides of the passage) and C7anFV.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { boardWall } from "../facades/helpers.js";
import { beam, box, fixtureBox, segment } from "../primitives.js";

const LANDING = 66.85, SILL = 67.42;
// Old planks gone silver and green, always in the shade.
const tone = (hex, k) => color(hex).multiplyScalar(k), PLANK = tone(0x8b8878, 1.55), DARK = tone(0x817c6c, 1.5), BEAM = tone(0x7f7a6c, 1.45);

export function roadShedWalls(e, i) {
  if (i === 5) return [
    { to: e.len * 0.55, bands: [[67.85, "aged", tone(0xb0a694, 1.3)], [99, "timber", PLANK]] },
    { to: e.len, bands: [[99, "timber", PLANK]] },
  ];
  return [{ to: e.len, bands: [[99, "timber", i === 0 || i === 6 ? PLANK : DARK]] }];
}

export function addRoadShed(edges) {
  const road = edges[0], l = road.len;
  const foot = (e, u) => { const [x, , z] = e.at(u, 0, 0.12); return ground(x, z); };
  // Road side: grey-brown planks one by one over a sill beam, the plank door of the cellar, slats at the corner.
  const roof = (u) => mix(69.03, 70.7, u / l) - 0.2;
  const hatches = [[4.45, 68.68, 69.24, 0.88, 0xc08b62], [2.5, 67.55, 68.55, 0.92, null]];
  boardWall(road, 0.05, l - 0.05, () => SILL + 0.1, roof, PLANK, { width: 0.19, seed: 3, spread: 0.45 });
  fixtureBox(road, "timber", l / 2, SILL, 0.07, l, 0.19, 0.16, BEAM);
  for (const u of [0.08, 3.0, l - 0.09]) fixtureBox(road, "timber", u, (foot(road, u) + SILL) / 2 - 0.05, 0.07, 0.19, SILL - foot(road, u), 0.18, BEAM);
  const slats = 9;
  for (let k = 0; k < slats; k++) fixtureBox(road, "timber", 1.54, mix(foot(road, 1.5) + 0.12, SILL - 0.2, k / (slats - 1)), 0.05, 2.75, 0.2, 0.035, tone(0x8f8c80, 1.5).multiplyScalar(0.8 + 0.4 * (((k * 5) % 7) / 6)));
  boardWall(road, 3.12, l - 0.2, (u) => foot(road, u) + 0.05, () => SILL - 0.1, tone(0x7a6654, 1.5), { width: 0.125, seed: 5, spread: 0.3, depth: 0.05 });
  for (const [u, low, high, w, ply] of hatches) {
    if (ply) fixtureBox(road, "timber", u, (low + high) / 2, 0.085, w - 0.08, high - low, 0.02, ply);
    boardWall(road, u - w / 2, u + w / 2, () => (ply ? 67.6 : low), () => (ply ? low : high), tone(0x928e80, 1.5), { width: 0.17, depth: 0.075, seed: 9, spread: 0.35 });
    if (ply) for (const [y, ww, h, c] of [[high, w, 0.07, 0], [(low + high) / 2, 0.07, high - low, -1], [(low + high) / 2, 0.07, high - low, 1]]) fixtureBox(road, "timber", u + (c * w) / 2, y, 0.095, ww, h, 0.06, 0x8b7f73);
  }
  yardEnd(edges, foot);
  passage(edges, foot);
}

/** End towards the yard of 172: boards over a rendered base, flaps, gutter and its pipe, a metal sheet. */
function yardEnd(edges, foot) {
  for (const e of [edges[5], edges[6]]) {
    const base = e === edges[5] ? e.len * 0.55 : 0;
    if (base) boardWall(e, 0.03, base, () => 67.85, () => 69.0, PLANK, { width: 0.21, seed: 1, spread: 0.4 });
    boardWall(e, base + 0.02, e.len - 0.03, (u) => foot(e, u) + 0.06, () => 69.0, PLANK, { width: 0.21, seed: 6, spread: 0.4 });
  }
  const e = edges[5], [a, b] = [[91.78, 68.8, -23.27], [94.45, 68.8, -27.37]], [px, , pz] = [94.35, 0, -26.75], zinc = 0x5f686b;
  // Gutter along the low edge of the sheets, its pipe down the corner.
  beam("paint", a, b, 0.065, zinc, true);
  beam("paint", [94.3, 68.78, -27.15], [px, 68.5, pz], 0.042, zinc, true);
  beam("paint", [px, 68.5, pz], [px, ground(px, pz) + 0.05, pz], 0.042, zinc, true);
  for (const [u, y, s] of [[1.9, 68.1, 0.2], [3.1, 68.3, 0.26]]) fixtureBox(e, "timber", u, y, 0.08, s, s, 0.04, 0x54483f);
}

/** Covered passage: stone steps from the road, picket gate, tank and shelf in the shade behind it. */
function passage(edges, foot) {
  const side = edges[1], width = 1.12, count = 6;
  const mouth = foot(side, 0.1), deep = 0.42, start = 0.25;
  // `side` runs in from the road; its outside is the passage.
  for (let k = 0; k < count; k++) {
    const top = mix(mouth, LANDING, (k + 1) / count), u = start + (k + 0.5) * deep;
    fixtureBox(side, "stone", u, top - 0.2, width / 2, deep + 0.02, 0.4, width, 0xaaa69d);
  }
  const from = start + count * deep, end = side.len;
  fixtureBox(side, "stone", (from + end) / 2, LANDING - 0.12, width / 2, end - from + 0.02, 0.24, width, 0x9d998f);
  const p = side.at(from + 0.1, 0, 0.02), q = side.at(from + 0.1, 0, width - 0.08), gate = segment([p[0], p[2]], [q[0], q[2]], 1);
  const G = gate.normal[0] * side.along[0] + gate.normal[1] * side.along[1] < 0 ? gate : segment([p[0], p[2]], [q[0], q[2]], -1);
  for (let k = 0; k < 10; k++) {
    const u = 0.06 + k * 0.105, h = 0.98 + 0.05 * Math.sin(k * 2.3);
    fixtureBox(G, "timber", u, LANDING + 0.06 + h / 2, 0.03, 0.06, h, 0.022, 0xa29a8c);
  }
  for (const h of [0.3, 0.85]) fixtureBox(G, "timber", G.len / 2, LANDING + h, 0, G.len, 0.075, 0.035, 0x8f8779);
  beam("timber", G.at(0.08, LANDING + 0.3, 0), G.at(G.len - 0.08, LANDING + 0.85, 0), 0.07, 0x8f8779, false, 0.03);
  const [tx, , tz] = side.at(from + 0.75, 0, 0.42);
  beam("paint", [tx, LANDING, tz], [tx, LANDING + 1.35, tz], 0.26, 0xb9bab6, true);
  beam("paint", [tx, LANDING + 1.35, tz], [tx, LANDING + 1.45, tz], 0.12, 0xc9cac6, true);
  // Corner post with its brace, house number, letterbox.
  const post = side.at(0.02, 0, 0.02);
  box("timber", post[0], (mouth + 70.5) / 2, post[2], 0.17, 70.5 - mouth, 0.17, side.yaw, 0x8c6f55);
  beam("timber", side.at(0.05, 68.6, 0.05), side.at(0.05, 70.75, 1.05), 0.15, 0x9a7654);
  const road = edges[0];
  fixtureBox(road, "timber", road.len - 0.12, SILL - 0.17, 0.175, 0.26, 0.17, 0.02, 0x4f2817);
  fixtureBox(side, "paint", 0.12, 67.0, 0.12, 0.3, 0.42, 0.2, 0x1e5a45);
  fixtureBox(edges[2], "timber", edges[2].len / 2, LANDING + 1.5, 0.18, edges[2].len - 0.06, 0.03, 0.34, 0x5c4b3e);
}
