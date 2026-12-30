// A panel drawn a few centimetres in front of a wall (lime render on the stones, boards, a door) replaces the wall
// behind it: that part of the wall is cut out of its own polygon. Only a narrow lap is left all round, where the
// panel is fixed, so that nobody can look into the house through the joint.

import { atOnce } from "../core/utils.js";
import { area2, clip, frameOf, meshOf, readPanels, rebuild, surfaceOf } from "./wallPanels.js";

const NEAR = 0.0015, REACH = 0.13;
const LAP = 0.03;
const COVER_AREA = 0.15, CUT_AREA = 0.08; // square metres
const OPENING_AREA = 0; // the shade leaves slivers thinner than a hair: one of them across a pane shows as a pale line
const CELL = 2;
/** A wall this far in front of the depth given for an opening is still cut. */
export const LEVEL = 0.03;
const walls = new Set(["plaster", "aged", "limed", "roughcast", "stone", "masonry", "block", "boards", "homePlaster", "homeTimber", "fresco"]);
const covers = new Set([...walls, "timber", "paint", "zinc", "rustedZinc"]);

/** A convex counter-clockwise polygon moved in by `margin`, one for all sides or one each; null when nothing is left of it. */
export function inset(points, margin) {
  let inner = points;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-6 || inner.length < 3) return;
    const m = margin[i] ?? margin, nx = (-(q[1] - p[1]) / l) * m, ny = ((q[0] - p[0]) / l) * m;
    inner = clip(inner, [p[0] + nx, p[1] + ny], [q[0] + nx, q[1] + ny], 1);
  });
  return inner.length >= 3 && area2(inner) > 1e-4 ? inner : null;
}

/** What remains of convex pieces once the convex polygon `hole` is taken out of them. */
export function subtract(pieces, hole) {
  const left = [];
  for (const piece of pieces) {
    let inside = piece;
    const parts = [];
    for (let i = 0; i < hole.length && inside.length >= 3; i++) {
      const p = hole[i], q = hole[(i + 1) % hole.length], out = clip(inside, p, q, -1);
      if (out.length >= 3 && area2(out) > 1e-5) parts.push(out);
      inside = clip(inside, p, q, 1);
    }
    // A sliver is small altogether: what counts is the share of it that the hole takes.
    if (inside.length >= 3 && area2(inside) > Math.min(1e-5, 0.01 * area2(piece))) left.push(...parts);
    else left.push(piece);
  }
  return left;
}

const cellOf = (x, z) => (x + 4096) * 8192 + z + 4096;
/** Calls `see` with every cell that the box touches. */
function visit([low, high], see) {
  for (let x = Math.floor(low[0] / CELL); x <= Math.floor(high[0] / CELL); x++) for (let z = Math.floor(low[2] / CELL); z <= Math.floor(high[2] / CELL); z++) see(cellOf(x, z));
}
const file = (cells, k, item) => (cells.has(k) ? cells.get(k).push(item) : cells.set(k, [item]));
const areaOf = (pieces) => pieces.reduce((s, q) => s + area2(q) / 2, 0);

/** Box around a panel, widened by the reach of the cuts. */
function boundsOf(panel) {
  const pos = panel.geometry.attributes.position.array, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const v of panel.corners) for (let k = 0; k < 3; k++) {
    low[k] = Math.min(low[k], pos[v + k] - REACH);
    high[k] = Math.max(high[k], pos[v + k] + REACH);
  }
  return [low, high];
}

/**
 * Cuts each wall as `cut(wall, frame)` says: the pieces that remain, or null. `dust`: triangles taken out as they are.
 * Returns the number cut and the area gone.
 */
function* cutWalls(panels, cut, dust = []) {
  const edits = new Map();
  for (const wall of dust) file(edits, wall.geometry, { wall, surface: null, points: [], triangles: [] });
  let count = 0, area = 0;
  const apply = (wall) => {
    const frame = frameOf(wall), pieces = cut(wall, frame);
    if (!pieces) return;
    const surface = surfaceOf(wall, frame.outline);
    if (!surface) {
      // The colours or the foot of the wall do not follow a plane: each of its two triangles is cut by itself.
      if (wall.count < 6) return;
      const [a, b, c, d] = wall.corners;
      [[a, b, d], [b, c, d]].forEach((corners, k) => apply({ ...wall, corners, first: wall.first + 3 * k, count: 3, area: wall.area / 2 }));
      return;
    }
    if (!edits.has(wall.geometry)) edits.set(wall.geometry, []);
    edits.get(wall.geometry).push({ wall, surface, ...meshOf(pieces) });
    count++;
    area += areaOf([frame.outline]) - areaOf(pieces);
  };
  for (const panel of panels) {
    if (!walls.has(panel.key)) continue;
    apply(panel);
    yield;
  }
  for (const [geometry, list] of edits) {
    rebuild(geometry, list);
    yield;
  }
  return { count, area };
}

/** Middle and length of a side of a panel, the same seen from the panel next to it. */
function sideKey(pos, a, b) {
  const far = Math.abs(pos[a] - pos[b]) + Math.abs(pos[a + 1] - pos[b + 1]) + Math.abs(pos[a + 2] - pos[b + 2]);
  return `${[0, 1, 2].map((k) => Math.round((pos[a + k] + pos[b + k]) * 250)).join()},${Math.round(far * 250)}`;
}

/** Cuts the walls behind the panels that replace them; returns the number of walls cut and the area taken out. */
export const cutReplacedWalls = (entries) => atOnce(replacedWallSteps(entries));
export function* replacedWallSteps(entries) {
  const panels = [], cells = new Map(), sides = new Map();
  for (const { key, geometry } of entries) if (covers.has(key)) readPanels(key, geometry, panels, Math.min(COVER_AREA, CUT_AREA));
  for (const panel of panels) {
    panel.bounds = boundsOf(panel);
    if (panel.area < COVER_AREA) continue;
    visit(panel.bounds, (k) => file(cells, k, panel));
    // Two panels side by side in one plane need no lap between them.
    const pos = panel.geometry.attributes.position.array;
    panel.sides = panel.corners.map((v, i) => `${sideKey(pos, v, panel.corners[(i + 1) % panel.corners.length])},${Math.round(panel.n[0] * 20)},${Math.round(panel.n[2] * 20)}`);
    for (const side of panel.sides) sides.set(side, (sides.get(side) ?? 0) + 1);
  }
  yield;
  return yield* cutWalls(panels, (wall, { flatten, outline }) => {
    if (wall.area < CUT_AREA) return null;
    const pos = wall.geometry.attributes.position.array, [o] = wall.corners, n = wall.n, near = new Set();
    visit(wall.bounds, (k) => cells.get(k)?.forEach((f) => (f.geometry !== wall.geometry || Math.abs(f.first - wall.first) > 3) && near.add(f)));
    let pieces = null;
    for (const front of near) {
      if (front.n[0] * n[0] + front.n[1] * n[1] + front.n[2] * n[2] < 0.995) continue;
      if ([0, 1, 2].some((k) => front.bounds[0][k] > wall.bounds[1][k] || front.bounds[1][k] < wall.bounds[0][k])) continue;
      const p = front.geometry.attributes.position.array;
      const depths = front.corners.map((v) => (p[v] - pos[o]) * n[0] + (p[v + 1] - pos[o + 1]) * n[1] + (p[v + 2] - pos[o + 2]) * n[2]);
      const deep = Math.max(...depths);
      if (Math.min(...depths) < NEAR || deep > REACH) continue;
      const hole = inset(front.corners.map((v) => flatten(p, v)), front.sides.map((side) => (sides.get(side) > 1 ? 0 : LAP + deep)));
      if (!hole) continue;
      const rest = subtract(pieces ?? [outline], hole);
      if (areaOf(pieces ?? [outline]) - areaOf(rest) >= CUT_AREA) pieces = rest;
    }
    return pieces;
  });
}

/** Triangles too thin to have a direction (under a fifth of a millimetre) that lie in one of the openings of `cells`. */
function dustIn(cells, { geometry }) {
  const p = geometry.attributes.position.array, ix = geometry.index.array, dust = [];
  for (let first = 0; first < ix.length; first += 3) {
    const c = [ix[first] * 3, ix[first + 1] * 3, ix[first + 2] * 3], sides = c.map((a, i) => [0, 1, 2].map((k) => p[c[(i + 1) % 3] + k] - p[a + k]));
    const [u, v] = sides, twice = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
    const lengths = sides.map((s) => Math.hypot(...s)), long = Math.max(...lengths);
    if (twice > 2e-4 * long) continue;
    const i = lengths.indexOf(long);
    const inside = [0.02, 0.2, 0.4, 0.6, 0.8, 0.98].some((t) => {
      const [x, y, z] = [0, 1, 2].map((k) => p[c[i] + k] + sides[i][k] * t);
      return cells.get(cellOf(Math.floor(x / CELL), Math.floor(z / CELL)))?.some(({ edge, u: middle, y: level, w, h, front, back }) => {
        const [ox, , oz] = edge.at(middle, 0), dx = x - ox, dz = z - oz, depth = dx * edge.normal[0] + dz * edge.normal[1];
        return Math.abs(dx * edge.along[0] + dz * edge.along[1]) < w / 2 - 1e-3 && Math.abs(y - level) < h / 2 - 1e-3 && depth < front + LEVEL && depth > back;
      });
    });
    if (inside) dust.push({ geometry, corners: c, first, count: 3 });
  }
  return dust;
}

/**
 * Cuts the walls round the windows and doors set in them (`openings`, windowRecess.js). Done once the shade of the
 * buildings is stored in their colours: the corners of an opening take the shade that the whole wall has there.
 */
export const cutOpenings = (entries, openings) => atOnce(openingSteps(entries, openings));
export function* openingSteps(entries, openings) {
  const panels = [], cells = new Map();
  for (const { key, geometry } of entries) if (walls.has(key)) readPanels(key, geometry, panels, OPENING_AREA);
  for (const opening of openings) {
    const [x, , z] = opening.edge.at(opening.u, 0), r = opening.w / 2;
    visit([[x - r, 0, z - r], [x + r, 0, z + r]], (k) => file(cells, k, opening));
  }
  yield;
  const dust = [];
  for (const entry of entries) {
    if (walls.has(entry.key)) dust.push(...dustIn(cells, entry));
    yield;
  }
  return yield* cutWalls(panels, (wall, { flatten, outline }) => {
    const pos = wall.geometry.attributes.position.array, [o] = wall.corners, n = wall.n, set = new Set();
    visit(boundsOf(wall), (k) => cells.get(k)?.forEach((opening) => {
      const { edge, front, back } = opening, [x, y, z] = edge.at(opening.u, opening.y);
      const facing = n[0] * edge.normal[0] + n[2] * edge.normal[1];
      if (Math.abs(facing) < 0.985) return;
      // Depth of the wall in the middle of the opening: it may not be quite parallel to the line of the façade.
      const depth = ((pos[o] - x) * n[0] + (pos[o + 1] - y) * n[1] + (pos[o + 2] - z) * n[2]) / facing;
      if (depth < front + LEVEL && depth > back) set.add(opening);
    }));
    let pieces = [outline];
    for (const { edge, u, y, w, h } of set) {
      const ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => flatten(edge.at(u + (a * w) / 2, y + (b * h) / 2), 0));
      pieces = subtract(pieces, area2(ring) > 0 ? ring : ring.reverse());
    }
    const whole = areaOf([outline]);
    return whole - areaOf(pieces) > Math.min(1e-4, 0.01 * whole) ? pieces : null;
  }, dust);
}
