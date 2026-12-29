// Walls with real openings: the wall is one surface cut round its doors and windows, and the reveals run back
// into its thickness. Nothing is laid over the render, painted surrounds included.
import { color, mix, noise } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { facadePanel } from "./primitives.js";

const ARCH = 14;

/** Quad between two pairs of points of a wall [u, y, depth], turned towards the point `eye` [u, y, depth]. */
/** Tint of wood: red-brown, against the yellows and the peach of the renders. */
const isWood = ({ r, g, b }) => r > 4.3 * b && g < 0.5 * r;

export function wallQuad(edge, mat, points, eye, shade) {
  const { batches } = getBuildingContext();
  const [a, b, c, d] = points.map(([u, y, depth]) => edge.at(u, y, depth)), o = edge.at(...eye);
  const p = b.map((v, k) => v - a[k]), q = c.map((v, k) => v - a[k]);
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const front = n.reduce((s, v, k) => s + v * (o[k] - a[k]), 0) > 0;
  const uv = points.map(([u, y, depth]) => [(u + depth) * 0.44, (y + depth) * 0.39]);
  if (front) batches[mat].quad(a, b, c, d, shade, uv);
  else batches[mat].quad(d, c, b, a, shade, uv.reverse());
}

/** Outline of the top of an opening widened by `grow`: [u, y] from its left jamb to its right one. */
export function headOf({ u0, u1, y1, arch, rise = (u1 - u0) / 2 }, grow = 0) {
  if (Array.isArray(arch)) return arch;
  const a = u0 - grow, b = u1 + grow;
  if (!arch) return [[a, y1 + grow], [b, y1 + grow]];
  const middle = (u0 + u1) / 2, r = (b - a) / 2, spring = y1 - rise;
  if (arch === "flat") return Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1; return [middle + r * t, y1 + grow - rise * t * t]; });
  return Array.from({ length: ARCH + 1 }, (_, i) => {
    const t = Math.PI * (1 - i / ARCH);
    return [middle + r * Math.cos(t), spring + (rise + grow) * Math.sin(t)];
  });
}

/**
 * Patch where the render has come off a wall: an opening for `pierceWall` between u0 and u1, y0 and y1, whose edge breaks where it likes, never on a straight
 * line. `lip`: thickness of the coat left round it. Its stones are laid by `bareStones` (stonework.js).
 */
export function fallenRender(u0, u1, y0, y1, seed, reveal, lip = 0.022) {
  const [w, h] = [u1 - u0, y1 - y0], n = Math.max(6, Math.ceil(w / 0.09)), r = (k) => noise(seed * 7.31 + k * 2.17), ends = [[u0, y0 + h * (0.35 + 0.3 * r(1))], [u1, y0 + h * (0.35 + 0.3 * r(2))]];
  // Slow bulges and quick teeth: the coat holds on to one stone and leaves the next.
  const edge = (side) => Array.from({ length: n - 1 }, (_, k) => {
    const t = (k + 1 + 0.5 * (r(k * 3 + side * 40) - 0.5)) / n, swell = (1 - Math.abs(2 * t - 1) ** 5) ** 0.6, slow = 0.84 + 0.13 * Math.sin(t * 7 + seed + side * 2) * Math.sin(t * 3.1 + seed * 2);
    const reach = Math.min(1, swell * (slow + 0.17 * (r(k * 5 + side * 90) - 0.4))), middle = mix(ends[0][1], ends[1][1], t);
    return [u0 + w * t, side ? mix(middle, y1, reach) : mix(middle, y0, reach)];
  });
  return { u0, u1, y0, y1, arch: [ends[0], ...edge(1), ends[1]], base: [ends[0], ...edge(0), ends[1]], depth: lip, reveal, solid: false };
}

/** Pane of an arched opening (see `pierceWall`), in its frame at the back of the reveal. */
export function archedPane(edge, hole, frame, pane) {
  const ring = (o) => [[o.u0, o.y0], ...headOf(o), [o.u1, o.y0]], d = -hole.depth, middle = [(hole.u0 + hole.u1) / 2, (hole.y0 + hole.y1) / 2], eye = [...middle, 1];
  const outer = ring(hole), inner = ring({ ...hole, u0: hole.u0 + 0.06, u1: hole.u1 - 0.06, y0: hole.y0 + 0.06, y1: hole.y1 - 0.06 });
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    wallQuad(edge, "timber", [outer[i], outer[j], inner[j], inner[i]].map((p) => [...p, d]), eye, frame);
    if (j) wallQuad(edge, "glass", [inner[i], inner[j], middle, middle].map((p) => [...p, d]), eye, pane);
  }
}

/** Piece of wall in rows of half a metre, its colours running into each other: `tint(u, y)`. */
function tintedPanel(edge, mat, a, b, y0a, y0b, y1a, y1b, tint) {
  const batch = getBuildingContext().batches[mat], n = Math.max(1, Math.ceil(Math.max(y1a - y0a, y1b - y0b) / 0.5)), turned = edge.along[1] * edge.normal[0] - edge.along[0] * edge.normal[1] > 0;
  const corner = (u, y) => [edge.at(u, y, 0), tint(u, y), [u * 0.44, y * 0.39]], mixed = (p, q, k) => p + ((q - p) * k) / n;
  for (let k = 0; k < n; k++) {
    const list = [corner(a, mixed(y0a, y1a, k)), corner(b, mixed(y0b, y1b, k)), corner(b, mixed(y0b, y1b, k + 1)), corner(a, mixed(y0a, y1a, k + 1))];
    if (turned) list.reverse();
    batch.blend(list.map(([p]) => p), list.map(([, c]) => c), list.map(([, , uv]) => uv));
  }
}

/**
 * Draws `edge` from `from` to `to`, between low(u) and `high` (a level, or a function of u too), cut round its openings:
 * { u0, u1, y0, y1, arch, rise, band, bandShade, depth, reveal, solid }. `rise`: height of a flat arch, half its width
 * when not given; `arch: "flat"` draws an arc of a circle instead of a half ellipse. `band` is the width of a painted surround, level
 * with the wall; `depth` that of the reveal; `solid` draws no sill (a door on its threshold). `arch` may be the outline of the top itself, points
 * [u, y] from left to right; `cuts`: positions where the line `high` turns; with `depth` 0 the hole has no reveal, another surface fills it level with the wall.
 * `base`: outline of the bottom, from the first point of `arch` to its last one, for a patch where the render has fallen (see `fallenRender`).
 * `tint(u, y)`: colour of the wall at each place, for an old render the weather has washed and stained; it takes the place of `shade`.
 */
const TURNS = 0.55;
export function pierceWall(edge, mat, { from = 0, to = edge.len, low, high, openings = [], cuts: corners = [], shade, tint = null }) {
  const holes = openings.map((o) => ({ ...o, head: headOf(o, o.band ?? 0) }));
  // A curved limit is a broken line with fixed turns: the two walls that share it meet along the same line, wherever their windows are.
  const broken = (line) => {
    if (typeof line !== "function") return () => line;
    const turns = [...new Set([from, to, ...corners, ...Array.from({ length: Math.max(0, Math.ceil(to / TURNS) - Math.floor(from / TURNS) - 1) }, (_, k) => (Math.floor(from / TURNS) + 1 + k) * TURNS)])].sort((a, b) => a - b), levels = turns.map(line);
    const straight = levels.every((y, k) => Math.abs(y - (levels[0] + ((levels.at(-1) - levels[0]) * (turns[k] - from)) / (to - from || 1))) < 0.002);
    if (straight) return line;
    cuts.push(...turns);
    return (u) => { const i = Math.max(1, turns.findIndex((v) => v >= u - 1e-6)), t = Math.max(0, Math.min(1, (u - turns[i - 1]) / (turns[i] - turns[i - 1]))); return levels[i - 1] + (levels[i] - levels[i - 1]) * t; };
  };
  const cuts = [from, to, ...corners], bottom = broken(low), top = broken(high);
  for (const { head, base } of holes) cuts.push(...head.map(([u]) => u), ...(base ?? []).map(([u]) => u));
  const sorted = [...new Set(cuts.map((u) => Math.round(u * 1e4) / 1e4))].filter((u) => u >= from - 1e-4 && u <= to + 1e-4).sort((a, b) => a - b);
  const lines = [sorted[0]];
  for (const u of sorted.slice(1)) {
    const start = lines[lines.length - 1], n = Math.max(1, Math.ceil((u - start) / (tint ? 0.5 : 1.1)));
    for (let k = 1; k <= n; k++) lines.push(start + ((u - start) * k) / n);
  }
  const sheet = tint ? (...at) => tintedPanel(edge, mat, ...at, tint) : (...at) => facadePanel(edge, mat, ...at, shade);
  const along = (head, u) => {
    const i = Math.max(1, head.findIndex(([v]) => v >= u - 1e-6)), [a, b] = [head[i - 1], head[i]];
    return b[0] - a[0] < 1e-9 ? b[1] : a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0]);
  };
  for (let i = 1; i < lines.length; i++) {
    const a = lines[i - 1], b = lines[i], m = (a + b) / 2;
    let foot = [bottom(a), bottom(b)];
    const inside = holes.filter(({ head }) => head[0][0] < m && head[head.length - 1][0] > m).sort((p, q) => p.y0 - q.y0);
    for (const hole of inside) {
      const sill = hole.base ? [along(hole.base, a), along(hole.base, b)] : [hole.y0, hole.y0];
      if (Math.max(...sill) > Math.max(...foot) + 0.02) sheet(a, b, ...foot, ...sill);
      foot = [along(hole.head, a), along(hole.head, b)];
    }
    sheet(a, b, ...foot, top(a), top(b));
  }
  for (const o of holes) {
    const { u0, u1, y0, y1, arch, rise = (u1 - u0) / 2, band = 0, depth = 0.25, reveal, bandShade = reveal } = o;
    const inner = headOf(o), middle = (u0 + u1) / 2, eye = [middle, (y0 + y1) / 2, 0.5];
    const spring = arch ? y1 - rise : y1;
    if (band) {
      const sides = [[[u0 - band, y0], [u0, y0], [u0, spring], [u0 - band, spring + (arch ? 0 : band)]], [[u1, y0], [u1 + band, y0], [u1 + band, spring + (arch ? 0 : band)], [u1, spring]]];
      for (const side of sides) wallQuad(edge, "plaster", side.map((p) => [...p, 0]), [middle, y0, 1], bandShade);
      for (let i = 1; i < inner.length; i++) wallQuad(edge, "plaster", [inner[i - 1], inner[i], o.head[i], o.head[i - 1]].map((p) => [...p, 0]), [middle, y0, 1], bandShade);
    }
    if (depth === 0) continue;
    const ring = o.base ? [...inner, ...o.base.slice(1, -1).reverse()] : [[u0, y0], ...inner, [u1, y0]], wood = reveal != null && isWood(color(reveal));
    if (arch && !Array.isArray(arch)) ring.splice(1, 1, [u0, spring]);
    for (let i = 1; i < ring.length + (o.solid ? 0 : 1); i++) {
      const p = ring[i - 1], q = ring[i % ring.length];
      wallQuad(edge, wood ? "timber" : "plaster", [[...p, 0], [...q, 0], [...q, -depth], [...p, -depth]], eye, wood ? color(reveal).multiplyScalar(1.4) : reveal);
    }
  }
}
