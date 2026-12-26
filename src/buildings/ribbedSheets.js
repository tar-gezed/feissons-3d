// Sheet roofs of the houses drawn from the survey: the panoramas show ribbed steel sheets with their folded snow stops, so the triangles of a roof are gathered
// by slope, drawn in the neutral paint of the other steel roofs, then ribbed as `steelSheets` does for the houses drawn by hand.
import { mix } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { plank, topTri } from "./primitives.js";
import { skyward } from "./roofFittings.js";

/** Metres between two snow stops of a sheet where the panoramas do not show the usual 1.2: none on old corrugated sheets and small sheds. */
export const sheetStops = {
  BATIMENT0000000216583925: Infinity, // 10
  BATIMENT0000000216586895: Infinity, // 48
  BATIMENT0000000216583833: Infinity, // 159
  BATIMENT0000000216583889: Infinity, // 63
  BATIMENT0000000012689474: Infinity, // 111
  BATIMENT0000000216586911: Infinity, // 174
  BATIMENT0000000129537800: Infinity, // 59
};

const PAN = 0.48, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** The tints were measured for a sheet that mirrors the sky; paint takes the light directly and needs a darker, greyer one. */
export function painted(tint) {
  const top = Math.max(tint.r, tint.g, tint.b) || 1, grey = (tint.r + tint.g + tint.b) / 3, srgb = top ** (1 / 2.2), scale = (0.15 + 0.36 * srgb) ** 2.2 / top;
  return tint.clone().setRGB(mix(tint.r, grey, 0.5) * scale * 0.93, mix(tint.g, grey, 0.5) * scale, mix(tint.b, grey, 0.5) * scale);
}

/** Upward normal of a triangle, null for a sliver. */
function normalOf([a, b, c]) {
  const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], long = Math.hypot(...n);
  if (long < 1e-6) return null;
  const way = n[1] < 0 ? -1 : 1;
  return { normal: n.map((v) => (v * way) / long), area: long / 2 };
}

/** Triangles of the same slope and tint: [{ normal, level, shade, area, faces }]. */
function slopes(sheets) {
  const found = [];
  for (const { face, tint, rusty } of sheets) {
    const flat = normalOf(face);
    if (!flat) continue;
    const level = dot(flat.normal, face[0]), key = `${tint.getHex()}${rusty ? "rusty" : ""}`;
    let slope = found.find((s) => s.key === key && dot(s.normal, flat.normal) > 0.9993 && face.every((p) => Math.abs(dot(s.normal, p) - s.level) < 0.06));
    if (!slope) found.push((slope = { normal: flat.normal, level, key, rusty, shade: rusty ? tint.clone().multiplyScalar(0.62) : painted(tint), area: 0, faces: [] }));
    slope.area += flat.area;
    slope.faces.push(face);
  }
  return found;
}

/** Stretches [from, to] of a line of the slope that the faces cover, `out` across and `down` the horizontal axes. */
function covered(faces, out, down, at) {
  const spans = [];
  for (const face of faces) {
    const hits = [];
    for (let k = 0; k < 3; k++) {
      const p = face[k], q = face[(k + 1) % 3], s = p[0] * out[0] + p[2] * out[1] - at, t = q[0] * out[0] + q[2] * out[1] - at;
      if (s * t < 0) { const r = s / (s - t); hits.push(mix(p[0], q[0], r) * down[0] + mix(p[2], q[2], r) * down[1]); }
    }
    if (hits.length === 2) spans.push(hits.sort((a, b) => a - b));
  }
  spans.sort((a, b) => a[0] - b[0]);
  const joined = [];
  for (const [a, b] of spans) { const last = joined.at(-1); if (last && a < last[1] + 0.03) last[1] = Math.max(last[1], b); else joined.push([a, b]); }
  return joined;
}

/** Ribs and snow stops of one slope. */
function ribs({ normal, level, faces, shade }, stops) {
  const { paint } = getBuildingContext().batches, fall = Math.hypot(normal[0], normal[2]);
  if (fall < 0.06) return;
  const down = [normal[0] / fall, normal[2] / fall], out = [-down[1], down[0]], lid = shade.clone().multiplyScalar(1.18), hollow = shade.clone().multiplyScalar(0.4);
  const at = (d, v, h) => { const x = down[0] * d + out[0] * v, z = down[1] * d + out[1] * v; return [x, (level - normal[0] * x - normal[2] * z) / normal[1] + h, z]; };
  const across = faces.flat().map((p) => p[0] * out[0] + p[2] * out[1]), first = Math.ceil((Math.min(...across) + 0.02) / PAN), last = Math.floor((Math.max(...across) - 0.02) / PAN), lines = [];
  for (let k = first; k <= last; k++) {
    lines[k - first] = covered(faces, out, down, k * PAN);
    for (const [a, b] of lines[k - first]) if (b - a > 0.3) plank("paint", at(a + 0.06, k * PAN, 0.012), at(b - 0.01, k * PAN, 0.012), 0.032, 0.034, lid);
  }
  if (!Number.isFinite(stops)) return;
  for (let k = first; k < last; k++) for (const [a0, a1] of lines[k - first]) for (const [b0, b1] of lines[k - first + 1]) {
    const from = Math.max(a0, b0), to = Math.min(a1, b1), [v, w] = [k * PAN + 0.035, (k + 1) * PAN - 0.035];
    for (let d = to - 0.16 - (Math.abs(k % 2) * stops) / 2; d > from + 0.35; d -= stops) {
      const up = [at(d, v, 0.062), at(d, w, 0.062)];
      paint.quad(at(d + 0.012, w, 0.004), at(d + 0.012, v, 0.004), up[0], up[1], hollow);
      paint.quad(...skyward([at(d - 0.13, v, 0.004), at(d - 0.13, w, 0.004), up[1], up[0]]), lid);
    }
  }
}

/** Folded strip over the ridges, where two slopes that fall apart share an edge. */
function ridges(found) {
  const { paint } = getBuildingContext().batches, edges = new Map(), name = (p) => p.map((v) => v.toFixed(2)).join();
  for (const slope of found) for (const face of slope.faces) for (let k = 0; k < 3; k++) {
    const ends = [face[k], face[(k + 1) % 3]], key = ends.map(name).sort().join("|"), other = edges.get(key);
    if (!other) { edges.set(key, { slope, ends }); continue; }
    if (other.slope === slope || slope.normal[0] * other.slope.normal[0] + slope.normal[2] * other.slope.normal[2] > -0.01) continue;
    const [a, b] = ends, long = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (long < 0.4 || Math.abs(b[1] - a[1]) > 0.12 * long) continue;
    for (const { normal, shade } of [slope, other.slope]) {
      const fall = Math.hypot(normal[0], normal[2]) || 1, low = (p) => { const [dx, dz] = [(normal[0] / fall) * 0.2, (normal[2] / fall) * 0.2]; return [p[0] + dx, p[1] - (normal[0] * dx + normal[2] * dz) / normal[1] + 0.045, p[2] + dz]; };
      paint.quad(...skyward([[a[0], a[1] + 0.045, a[2]], [b[0], b[1] + 0.045, b[2]], low(b), low(a)]), shade.clone().multiplyScalar(1.15));
    }
  }
}

/** Ribs and snow stops alone, on `faces` that are already covered in `shade`. */
export function ribsOn(faces, shade, stops) {
  for (const slope of slopes(faces.map((face) => ({ face, tint: shade })))) ribs({ ...slope, shade }, stops);
}

/** Draws the sheets `[{ face: [p, q, r], tint, uv }]` of a roof; `stops`: metres between two snow stops, Infinity for none. */
export function ribbedSheets(sheets, stops = 1.2) {
  const { paint, rustedZinc } = getBuildingContext().batches, found = slopes(sheets);
  for (const { face, tint, uv, rusty } of sheets) topTri(rusty ? rustedZinc : paint, ...face, rusty ? tint : painted(tint), uv);
  for (const slope of found) if (slope.area > 3) ribs(slope, slope.rusty ? Infinity : stops);
  ridges(found);
}
