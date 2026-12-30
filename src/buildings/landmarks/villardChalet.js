// South end of house 41 at Le Villard: the chalet with its carved balconies and lattices above the road, the small front
// with its door on the garden, the rendered house and the hay loft beyond. Panoramas 7pa5OE, xjxAK4, z9s3lG, yOwysK and
// QzTm5t (October 2024) matched together to half a degree.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { climber } from "../facades/helpers.js";
import { beam, box, chimneyHead, fixtureBox, openGlazing, segment, setDoor } from "../primitives.js";
import { facing } from "./laneFront.js";
import { guard } from "./villardCorner.js";

/** Corners of the walls, half a metre behind the outline of the roofs: [index in the footprint, position]. */
export const CHALET_CORNERS = [[16, [-81.6, 301.65]], [17, [-80.09, 306.14]], [18, [-78.28, 311.33]], [19, [-76.38, 318.2]], [20, [-76.38, 318.26]], [21, [-78.7, 319.35]], [22, [-77.2, 323.45]], [23, [-76.42, 325.65]], [24, [-84, 328.63]], [25, [-93.1, 332.2]], [26, [-93.75, 328.65]]];
const corner = (i) => CHALET_CORNERS.find(([k]) => k === i)[1];

const STONE = 0xa3a29d, RUBBLE = 0xdcc8ae, PALE = 0xb9b8b3, BOARDS = 0xd0a88f, FLAT = 0xb27d66, ORANGE = 0xc7946f, RENDER = 0xbdb7aa, OLD = 0xa09d95, GREY = 0x9b9188;
const TRIM = 0x8d5f4a, PANEL = 0x8f5946, WEATHERED = 0xa3968a, JOINERY = 0xa8734b;

// ---- Gable above the road: `u` runs from the west corner to the east one, over 18.87 m measured on the photos ---------
const FLOOR = -24.75, UPPER = -22.75, FOOT = -24.85, BELT = -22.48, EAST = -22.3, LATTICE = -19.95, MEASURED = 18.87;
let faces = null;
/** Edge of the gable at `u`, and the position along it (the edges run westwards). */
function on(u) {
  faces ??= [segment(corner(23), corner(24), 1), segment(corner(24), corner(25), 1)];
  const [east, west] = faces, s = (u * (east.len + west.len)) / MEASURED;
  return s < west.len ? [west, west.len - s] : [east, east.len + west.len - s];
}
const at = (u, y, d) => { const [e, x] = on(u); return e.at(x, y, d); };
const fix = (mat, u, y, d, sx, sy, sz, shade) => { const [e, x] = on(u); fixtureBox(e, mat, x, y, d, sx, sy, sz, shade); };
/** Underside of the roof above the wall. */
const roof = (u) => { const [x] = at(u, 0, 0), from = x + 84.8; return -17.12 - Math.abs(from) * (from < 0 ? 0.385 : 0.425); };

const GABLE = [
  [4, [[FOOT, "stone", PALE], [BELT, "timber", BOARDS], [99, "timber", FLAT, true]]],
  [6.65, [[FOOT, "stone", PALE], [99, "timber", BOARDS]]],
  [6.9, [[FOOT, "stone", PALE], [BELT, "plaster", RENDER], [99, "timber", BOARDS]]],
  // Dark loft behind the lattices.
  [12.5, [[FOOT, "stone", PALE], [BELT, "plaster", RENDER], [LATTICE, "timber", BOARDS], [99, "timber", 0x5a4034]]],
  [14.6, [[FOOT, "stone", PALE], [BELT, "plaster", RENDER], [99, "timber", BOARDS]]],
  [15.2, [[EAST, "stone", STONE], [99, "timber", BOARDS]]],
  [99, [[EAST, "stone", STONE], [99, "timber", ORANGE, true]]],
];

/** Walls drawn by builder.js, edge by edge (see wallRenders.js). */
export function chaletWalls(e, i) {
  if (i === 23 || i === 24) {
    const [from, to] = i === 23 ? [0, on(18.86)[0].len] : [0, on(0.01)[0].len], whole = segment(corner(23), corner(24), 1).len + segment(corner(24), corner(25), 1).len;
    const k = whole / MEASURED, start = i === 23 ? whole : to;
    // From the east corner to the west one: the end of a stretch is the western limit of its bay.
    return GABLE.map(([, bands], j) => ({ to: start - (j ? GABLE[j - 1][0] * k : 0), bands })).reverse().filter((s) => s.to > from + 0.01).map((s) => ({ ...s, to: Math.min(s.to, to + 1) }));
  }
  if (i === 25) return [{ to: 99, bands: [[FOOT, "stone", PALE], [99, "timber", FLAT, true]] }];
  if (i === 21 || i === 22) {
    const from = i === 21 ? 0 : segment(corner(21), corner(22), 1).len;
    return [[2.65, -24.05, ORANGE, true], [5.2, -23.3, ORANGE, true], [99, -21.4, ORANGE, false]].filter(([to]) => to > from + 0.01).map(([to, level, shade, flat]) => ({ to: to - from, bands: [[level, "stone", STONE], [99, "timber", shade, flat]] }));
  }
  if (i === 19 || i === 20) return [{ to: 99, bands: [[-18.75, "stone", PALE], [99, "timber", 0x8a6552]] }];
  const hay = [[-21.5, "masonry", RUBBLE], [-19.45, "timber", GREY], [-17.9, "paint", 0x2a221d], [99, "timber", 0x6a4c3d]];
  if (i === 18) return [{ to: 1.85, bands: hay }, { to: 99, bands: [[-18.1, "plaster", OLD], [99, "timber", 0x6a4c3d]] }];
  if (i === 17) return [{ to: 4, bands: [[99, "masonry", RUBBLE]] }, { to: 99, bands: hay }];
  return null;
}

/** Part [t0, t1] of the segment p → q inside the half-planes [a, b, c] (a x + b y >= c); null when nothing is left. */
function clip(p, q, planes) {
  let t0 = 0, t1 = 1;
  for (const [a, b, c] of planes) {
    const f = a * p[0] + b * p[1] - c, g = a * q[0] + b * q[1] - c;
    if (f < 0 && g < 0) return null;
    if (f < 0) t0 = Math.max(t0, f / (f - g));
    else if (g < 0) t1 = Math.min(t1, f / (f - g));
  }
  return t1 > t0 + 0.001 ? [t0, t1] : null;
}

/** Crossed laths over the area bounded by `planes`, leaving out the rectangles of `holes`. `place(u, y, d)` gives a point. */
function lattice(place, [u0, u1, y0, y1], planes, holes, shade, { gap = 0.2, width = 0.035, both = false } = {}) {
  const { batches } = getBuildingContext(), out = (() => { const [a, b] = [place(0, 0, 0), place(0, 0, 1)]; return b.map((v, i) => v - a[i]); })();
  const half = (width / 2) * Math.SQRT2, high = y1 - y0;
  for (const s of [1, -1]) {
    for (let c = u0 - high; c < u1 + high; c += gap) {
      const p = [c, s > 0 ? y0 : y1], q = [c + high, s > 0 ? y1 : y0], whole = clip(p, q, [[1, 0, u0], [-1, 0, -u1], ...planes]);
      if (!whole) continue;
      let parts = [whole];
      for (const [a0, a1, b0, b1] of holes) {
        const cut = clip(p, q, [[1, 0, a0], [-1, 0, -a1], [0, 1, b0], [0, -1, -b1]]);
        if (cut) parts = parts.flatMap(([a, b]) => [[a, Math.min(b, cut[0])], [Math.max(a, cut[1]), b]].filter(([m, n]) => n > m + 0.005));
      }
      const d = s > 0 ? 0.022 : 0.034, tone = color(shade).multiplyScalar(0.86 + 0.24 * noise(c * 7.3 + s));
      for (const [a, b] of parts) {
        const [m, n] = [a, b].map((t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)]);
        const quad = [place(m[0] - half, m[1], d), place(m[0] + half, m[1], d), place(n[0] + half, n[1], d), place(n[0] - half, n[1], d)];
        facing(batches.timber, quad, out, tone);
        if (both) facing(batches.timber, quad, out.map((v) => -v), tone);
      }
    }
  }
}

/** Grain upright, in the scale of the façades (see facadePanel). */
const triangleUV = (...points) => points.map(([x, y, z]) => [(x + z) * 0.44, y * 0.39]);

/** Board with petals cut out, both faces: four long ones like a propeller, or a flower of eight. */
function petals(place, u0, u1, y0, y1, flower, shade) {
  const w = u1 - u0, h = y1 - y0, outline = [[0, 0], [w, 0], [w, h], [0, h]], holes = [];
  const turns = flower ? Array.from({ length: 8 }, (_, k) => (k * Math.PI) / 4 + Math.PI / 8) : [1, -1].flatMap((s) => [0, Math.PI].map((t) => t + s * Math.atan2(h, w) * 0.72));
  for (const turn of turns) {
    const [near, far, wide] = flower ? [0.06, Math.min(0.33, h * 0.42), 0.042] : [0.07, Math.min(w, 1.5 * h) * 0.44, 0.075], petal = [];
    for (let k = 0; k < 10; k++) {
      const t = (k / 10) * Math.PI * 2, along = mix(near, far, (1 - Math.cos(t)) / 2), side = wide * Math.sin(t) * Math.sqrt(Math.abs(Math.sin(t)));
      petal.push([w / 2 + Math.cos(turn) * along - Math.sin(turn) * side, h / 2 + Math.sin(turn) * along + Math.cos(turn) * side]);
    }
    holes.push(petal);
  }
  const vectors = (list) => list.map((p) => new T.Vector2(...p)), all = [...outline, ...holes.flat()].map(([x, y]) => place(u0 + x, y0 + y, 0));
  const { batches } = getBuildingContext();
  for (const [i, j, k] of T.ShapeUtils.triangulateShape(vectors(outline), holes.map(vectors))) {
    const tone = color(shade), p = triangleUV(all[i], all[j], all[k]);
    batches.timber.tri(all[i], all[j], all[k], tone, p);
    batches.timber.tri(all[i], all[k], all[j], tone, [p[0], p[2], p[1]]);
  }
}

/** Railing between `posts` (positions along `place`), one kind of panel per bay: P propeller, F flower, L lattice. */
function railing(place, posts, kinds, floor, { panel = PANEL, rail = WEATHERED, below = 0.22 } = {}) {
  const top = floor + 1.08;
  for (const u of posts) beam("timber", place(u, floor - below, 0), place(u, top - 0.03, 0), 0.095, rail);
  beam("timber", place(posts[0] - 0.05, top, 0), place(posts.at(-1) + 0.05, top, 0), 0.12, rail, false, 0.055);
  beam("timber", place(posts[0], floor + 0.06, 0), place(posts.at(-1), floor + 0.06, 0), 0.05, rail, false, 0.07);
  for (const [k, kind] of [...kinds].entries()) {
    const [a, b] = [posts[k] + 0.05, posts[k + 1] - 0.05], low = floor + 0.1, high = kind === "P" ? top - 0.3 : top - 0.03;
    if (kind === "L") lattice((u, y, d) => place(u, y, d - 0.028), [a, b, low, high], [[0, 1, low], [0, -1, -high]], [], WEATHERED, { gap: 0.13, width: 0.04, both: true });
    else petals(place, a, b, low, high, kind === "F", color(panel).multiplyScalar(0.92 + 0.16 * noise(k * 5.3 + a)));
    if (kind !== "P") continue;
    beam("timber", place(a - 0.02, high + 0.03, 0), place(b + 0.02, high + 0.03, 0), 0.05, rail, false, 0.06);
    const n = Math.round((b - a) / 0.105);
    for (let j = 0; j < n; j++) beam("timber", place(mix(a, b, (j + 0.5) / n), high + 0.05, 0), place(mix(a, b, (j + 0.5) / n), top - 0.03, 0), 0.042, rail);
  }
}

/** The return of a railing from the wall to the front, at `u`. */
const side = (u, depth) => (t, y, d) => at(u + d, y, mix(0.05, depth - 0.05, t));

function gable() {
  // Trims between the claddings.
  for (const [a, b, y, h, shade] of [[0, 6.65, FOOT + 0.02, 0.17, TRIM], [0, 4, BELT, 0.1, TRIM], [14.62, 18.87, EAST + 0.02, 0.15, 0x9c6a50]]) {
    const [p, q] = [on(a), on(b)];
    if (p[0] === q[0]) fixtureBox(p[0], "timber", (p[1] + q[1]) / 2, y, 0.03, Math.abs(p[1] - q[1]), h, 0.07, shade);
  }
  for (const [u, low] of [[4, BELT], [6.9, LATTICE], [9.6, LATTICE], [12.5, LATTICE], [15.2, EAST]]) fix("timber", u, (low + roof(u)) / 2, 0.03, 0.1, roof(u) - low, 0.055, TRIM);
  fix("timber", 8.25, LATTICE, 0.03, 2.62, 0.12, 0.06, TRIM);
  fix("timber", 11.05, LATTICE, 0.03, 2.8, 0.12, 0.06, TRIM);

  // Lattices of the loft with their two square windows.
  const small = [[8.3, -18.62], [11.2, -18.55]], slopes = [[6.9, 9.4], [9.4, 12.5]].map(([a, b]) => { const s = (roof(b) - roof(a)) / (b - a); return [s, -1, s * a - roof(a) + 0.05]; });
  for (const [a, b, hole] of [[6.95, 9.55, small[0]], [9.65, 12.45, small[1]]]) {
    lattice(at, [a, b, LATTICE + 0.05, -16.6], [[0, 1, LATTICE + 0.05], ...slopes], [[hole[0] - 0.46, hole[0] + 0.46, hole[1] - 0.4, hole[1] + 0.4]], 0xc99a7d);
  }
  const glazed = (u, y, w, h, door = false, shade = JOINERY) => { const [e, x] = on(u); openGlazing(e, x, y, w, h, shade, door); };
  for (const [u, y] of small) glazed(u, y, 0.62, 0.52);

  // Windows of the two storeys, their broad head and sill boards.
  for (const [u, y, w, h] of [[2.45, -21.28, 0.78, 0.5], [2.5, -23.68, 1.2, 0.98], [5.3, -23.66, 1.2, 1.02], [8.35, -20.98, 1.12, 0.92], [16.85, -20.82, 1.75, 0.52]]) {
    glazed(u, y, w, h);
    fix("timber", u, y + h / 2 + 0.15, 0.045, w + 0.5, 0.15, 0.08, TRIM);
    fix("timber", u, y - h / 2 - 0.17, 0.045, w + 0.42, 0.13, 0.08, TRIM);
  }
  // Openings of the stone wall in their cement surrounds.
  for (const [u, y, w, h] of [[3.3, -26.3, 1.25, 0.75], [16.7, -23.28, 1.75, 0.66], [15.1, -26.15, 1.15, 0.8]]) {
    glazed(u, y, w, h);
    for (const s of [-1, 1]) fix("paint", u + s * (w / 2 + 0.14), y, 0.02, 0.15, h + 0.12, 0.04, 0xa7a297);
    fix("paint", u, y + h / 2 + 0.14, 0.02, w + 0.43, 0.15, 0.04, 0xa7a297);
  }
  fix("paint", 14.72, -24.5, 0.04, 0.36, 0.42, 0.08, 0x4b332a);

  // Upper balconies on their concrete slabs, a glazed door each.
  for (const [a, b, n] of [[3.95, 6.6, 4], [10.7, 14.2, 5]]) {
    const depth = 0.85, middle = (a + b) / 2, posts = Array.from({ length: n + 1 }, (_, k) => mix(a + 0.06, b - 0.06, k / n));
    fix("plaster", middle, UPPER - 0.08, depth / 2, b - a, 0.16, depth, 0xb8b1a4);
    for (const u of [a + 0.55, b - 0.55]) fix("plaster", u, UPPER - 0.24, depth * 0.42, 0.14, 0.18, depth * 0.84, 0xb8b1a4);
    railing((u, y, d) => at(u, y, depth - 0.07 + d), posts, "P".repeat(n), UPPER, { rail: 0x6e5145, below: 0.14 });
    for (const u of [a + 0.06, b - 0.06]) railing(side(u, depth), [0.06, 0.93], "P", UPPER, { rail: 0x6e5145, below: 0.14 });
    glazed(a < 5 ? 5.3 : 13.2, UPPER + 0.95, 0.95, 1.86, true);
  }

  // Large balcony: deck on three trimmers and their struts, carved and latticed panels.
  const depth = 1.83, [west, east] = [6.7, 14.55], posts = [west + 0.05, 7.72, 8.72, 9.84, 11.24, 12.35, 13.43, east - 0.05];
  for (const [a, b] of [[west, 9.9], [9.9, east]]) {
    const [p, q] = [at(a, FLOOR - 0.035, depth / 2), at(b, FLOOR - 0.035, depth / 2)];
    beam("timber", p, q, depth, 0x9d9184, false, 0.07);
  }
  beam("timber", at(west, FLOOR - 0.17, depth - 0.05), at(east, FLOOR - 0.17, depth - 0.05), 0.09, 0xa59a8c, false, 0.2);
  for (const d of [0.45, 0.95, 1.4]) beam("timber", at(west + 0.05, FLOOR - 0.14, d), at(east - 0.05, FLOOR - 0.14, d), 0.08, 0x857668, false, 0.14);
  for (const u of [west + 0.05, 8.1, 10.9, 13.55, east - 0.05]) {
    beam("timber", at(u, FLOOR - 0.29, 0.02), at(u, FLOOR - 0.29, depth - 0.12), 0.14, 0x8d7a69, false, 0.16);
    if (u > west + 0.1 && u < east - 0.1) beam("timber", at(u, FLOOR - 1.85, 0.05), at(u, FLOOR - 0.36, 1.45), 0.15, 0x9a8570);
  }
  railing((u, y, d) => at(u, y, depth - 0.05 + d), posts, "PPLFLPP", FLOOR);
  for (const u of [west + 0.05, east - 0.05]) railing(side(u, depth), [0.03, 0.5, 0.97], "PP", FLOOR);
  glazed(8.05, FLOOR + 1.03, 1.5, 1.98, true);
  glazed(11.6, FLOOR + 1.03, 1.9, 1.98, true);
  glazed(13.7, FLOOR + 1.03, 0.85, 1.98, true);
  // Downpipe on the eastern corner.
  const [e] = on(18.8), pipe = (y, d = 0.09) => e.at(0.16, y, d);
  beam("paint", e.at(0.16, roof(18.8) - 0.05, 0.42), pipe(roof(18.8) - 0.5), 0.085, 0x6a625c, true);
  beam("paint", pipe(roof(18.8) - 0.48), pipe(ground(pipe(0)[0], pipe(0)[2]) - 0.05), 0.085, 0x6a625c, true);
}

// ---- Small front on the garden: `u` from the wall of the rendered house to the corner above the road ----------------------
function gardenFront() {
  const [first, second] = [segment(corner(21), corner(22), 1), segment(corner(22), corner(23), 1)], sill = -25.6;
  const window = (u, y, w, h) => {
    openGlazing(first, u, y, w, h, 0xb87a4c);
    fixtureBox(first, "timber", u, y + h / 2 + 0.12, 0.05, w + 0.3, 0.13, 0.1, ORANGE);
    fixtureBox(first, "timber", u, y - h / 2 - 0.12, 0.05, w + 0.3, 0.13, 0.12, ORANGE);
  };
  window(1.85, -21.75, 0.95, 0.72);
  window(2.02, -23.62, 0.42, 0.6);
  window(0.82, -23.62, 0.88, 0.62);
  // Door in its heavy frame, on a landing two steps above the lawn.
  setDoor(first, 3.25, sill, 0.92, 2.05, 0xc08a5e);
  for (const s of [-1, 1]) fixtureBox(first, "timber", 3.25 + s * 0.58, sill + 1.08, 0.06, 0.15, 2.2, 0.14, ORANGE);
  fixtureBox(first, "timber", 2.95, sill + 2.28, 0.08, 2.4, 0.18, 0.18, ORANGE);
  const [x, , z] = first.at(3.25, 0, 0.6), lawn = ground(x, z);
  fixtureBox(first, "plaster", 3.25, (sill + lawn) / 2 - 0.12, 0.55, 1.5, sill - lawn + 0.22, 1.1, 0x9d978a);
  fixtureBox(first, "plaster", 3.25, (sill + lawn) / 2 - 0.2, 0.7, 1.5, (sill - lawn) / 2 + 0.24, 1.4, 0x9d978a);
  // Ivy on the stone corner.
  climber(second, [[[0.75, -25.9], [0.8, -24.2], [0.6, -22.4]], [[0.9, -24.4], [1.3, -23], [1.1, -21.7]], [[0.8, -23.8], [0.35, -22.7], [0.45, -21.9]]], { tones: [0x4f6338, 0x5f7440, 0x46582f], spread: 0.32, perMetre: 90 });
}

// ---- Rendered house and hay loft: `u` from the southern corner northwards -------------------------------------------------
function loftFront() {
  const south = segment(corner(18), corner(19), 1), north = segment(corner(17), corner(18), 1), place = (u) => (u < south.len ? [south, south.len - u] : [north, north.len + south.len - u]);
  const windowAt = (u, y, w, h) => {
    const [e, x] = place(u);
    openGlazing(e, x, y, w, h, 0x9a6440);
    fixtureBox(e, "timber", x, y - h / 2 - 0.14, 0.12, w + 0.45, 0.15, 0.24, 0x7a5a46);
  };
  windowAt(1.95, -20.05, 0.9, 0.95);
  windowAt(2.05, -22.75, 0.9, 0.85);

  // Balcony of old carved planks, level with the garden at its northern end.
  const floor = -24.4, out = 1.05, p = (u, d) => { const [e, x] = place(u); return e.at(x, floor, d); };
  fixtureBox(south, "timber", south.len - 2.35, floor - 0.05, out / 2, 4.5, 0.1, out, 0x7a675a);
  for (const u of [0.25, 2.3, 4.45]) {
    const [x, , z] = p(u, out - 0.1);
    beam("timber", [x, ground(x, z) - 0.2, z], [x, floor - 0.08, z], 0.13, 0x6e5a4c);
  }
  guard([p(0.14, 0.05), p(0.14, out - 0.06), p(3.5, out - 0.06)], 0x66503f, { carved: true, spacing: 0.17 });
  setDoor(south, south.len - 3.9, floor, 0.88, 1.75, 0x7d5a45);
  fixtureBox(south, "plaster", south.len - 3.9, floor + 1.88, 0.03, 1.2, 0.16, 0.07, 0xa88f7c);
  // Cellar door under it.
  const [cx, , cz] = south.at(south.len - 0.95, 0, 0.3), cellar = ground(cx, cz) - 0.02;
  setDoor(south, south.len - 0.95, cellar, 0.85, floor - 0.2 - cellar, 0x6f6156);

  // New rafters under the eaves, 0.75 m deep.
  const under = (x, z) => -0.385 * x + 0.14 * z - 90.43, honey = color(0xb98247).multiplyScalar(1.6);
  for (const [e, from, to] of [[north, 0.1, north.len], [south, 0.35, 3.55]]) {
    for (let k = 0, n = Math.round((to - from) / 0.62); k <= n; k++) {
      const [a, b] = [-0.06, 0.7].map((d) => { const [x, , z] = e.at(mix(from, to, k / n), 0, d); return [x, under(x, z), z]; });
      beam("timber", a, b, 0.085, honey.clone().multiplyScalar(0.9 + 0.2 * noise(k * 3.1 + from)), false, 0.14);
    }
  }

  // Hay loft: weathered planks, and slats before the dark opening.
  for (const [e, from, to] of [[south, 0.05, 1.8], [north, 4.05, north.len - 0.03]]) {
    const n = Math.round((to - from) / 0.16);
    for (let k = 0; k <= n; k++) {
      const u = mix(from, to, k / n);
      fixtureBox(e, "timber", u, -18.68, 0.03, 0.07 + 0.05 * noise(k * 3.7), 1.5, 0.035, color(0x7b5f50).multiplyScalar(0.8 + 0.4 * noise(k * 1.9)));
    }
    for (const y of [-19.42, -17.95]) fixtureBox(e, "timber", (from + to) / 2, y, 0.06, to - from, 0.14, 0.1, 0x6e5546);
  }
  const post = segment(corner(18), corner(19), 1);
  fixtureBox(post, "timber", 1.88, -19.6, 0.04, 0.16, 3.4, 0.1, 0x6e5546);
}

export function addVillardChalet() {
  faces = null;
  gable();
  gardenFront();
  loftFront();
  for (const [x, z, top, low] of [[-80.07, 326.95, -16.9, -18.75], [-79.87, 319.6, -13.95, -16.1], [-91.05, 323.85, -15.05, -16.9]]) {
    box("plaster", x, (low + top) / 2 - 0.15, z, 0.46, top - low - 0.3, 0.46, 0.2, 0xb0a596);
    chimneyHead(x, top, z, 0.46, 0.2, 0xb0a596);
  }
}
