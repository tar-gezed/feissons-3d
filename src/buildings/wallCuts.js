// A panel drawn a few centimetres in front of a wall (lime render on the stones, boards, a door) replaces the wall
// behind it: that part of the wall is cut out of its own polygon. Only a narrow lap is left all round, where the
// panel is fixed, so that nobody can look into the house through the joint.

import { area2, clip, frameOf, readPanels, rebuild, surfaceOf } from "./wallPanels.js";

const NEAR = 0.0015, REACH = 0.13;
const LAP = 0.03;
const COVER_AREA = 0.35, CUT_AREA = 0.3; // square metres
const CELL = 2;
const walls = new Set(["plaster", "aged", "limed", "stone", "masonry", "block", "boards", "homePlaster"]);
const covers = new Set([...walls, "timber", "paint", "zinc", "rustedZinc"]);

/** A convex counter-clockwise polygon moved in by `margin` on every side; null when nothing is left of it. */
export function inset(points, margin) {
  let inner = points;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-6 || inner.length < 3) return;
    const nx = (-(q[1] - p[1]) / l) * margin, ny = ((q[0] - p[0]) / l) * margin;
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
    if (inside.length >= 3 && area2(inside) > 1e-5) left.push(...parts);
    else left.push(piece);
  }
  return left;
}

/** Cuts the walls behind the panels that replace them; returns the number of walls cut and the area taken out. */
export function cutReplacedWalls(entries) {
  const panels = [], cells = new Map();
  for (const { key, geometry } of entries) if (covers.has(key)) readPanels(key, geometry, panels, Math.min(COVER_AREA, CUT_AREA));
  const boundsOf = (panel) => {
    const pos = panel.geometry.attributes.position.array, low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    for (const v of panel.corners) for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k], pos[v + k] - REACH);
      high[k] = Math.max(high[k], pos[v + k] + REACH);
    }
    return [low, high];
  };
  const visit = ([low, high], see) => {
    for (let x = Math.floor(low[0] / CELL); x <= Math.floor(high[0] / CELL); x++) for (let z = Math.floor(low[2] / CELL); z <= Math.floor(high[2] / CELL); z++) see((x + 4096) * 8192 + z + 4096);
  };
  for (const panel of panels) {
    panel.bounds = boundsOf(panel);
    if (panel.area >= COVER_AREA) visit(panel.bounds, (k) => (cells.has(k) ? cells.get(k).push(panel) : cells.set(k, [panel])));
  }
  const edits = new Map();
  let count = 0, area = 0;
  for (const wall of panels) {
    if (!walls.has(wall.key) || wall.area < CUT_AREA) continue;
    const pos = wall.geometry.attributes.position.array, [o] = wall.corners, n = wall.n;
    const near = new Set();
    visit(wall.bounds, (k) => cells.get(k)?.forEach((f) => f !== wall && near.add(f)));
    const { flatten, outline } = frameOf(wall);
    let pieces = null, taken = 0;
    for (const front of near) {
      if (front.n[0] * n[0] + front.n[1] * n[1] + front.n[2] * n[2] < 0.995) continue;
      if ([0, 1, 2].some((k) => front.bounds[0][k] > wall.bounds[1][k] || front.bounds[1][k] < wall.bounds[0][k])) continue;
      const p = front.geometry.attributes.position.array;
      const depths = front.corners.map((v) => (p[v] - pos[o]) * n[0] + (p[v + 1] - pos[o + 1]) * n[1] + (p[v + 2] - pos[o + 2]) * n[2]);
      const deep = Math.max(...depths);
      if (Math.min(...depths) < NEAR || deep > REACH) continue;
      const hole = inset(front.corners.map((v) => flatten(p, v)), LAP + deep);
      if (!hole) continue;
      pieces ??= [outline];
      const before = pieces.reduce((s, q) => s + area2(q) / 2, 0), rest = subtract(pieces, hole), after = rest.reduce((s, q) => s + area2(q) / 2, 0);
      if (before - after < CUT_AREA) continue;
      pieces = rest;
      taken += before - after;
    }
    if (!taken) continue;
    const surface = surfaceOf(wall, outline);
    if (!surface) continue;
    if (!edits.has(wall.geometry)) edits.set(wall.geometry, []);
    edits.get(wall.geometry).push({ wall, pieces: pieces.map((piece) => piece.map(surface)) });
    count++;
    area += taken;
  }
  for (const [geometry, list] of edits) rebuild(geometry, list);
  return { count, area };
}

