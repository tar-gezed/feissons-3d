// Stacked firewood seen on its ends: split and round logs fitted against each other, as on the drone photos of the
// Maison du Villard. The front of the pile is divided into cells around scattered points; each cell is a log.
import { color, mix, seedRandom } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

const PITCH = 0.104, GAP = 0.0035;
// Fresh cut, reddish split wood, pale birch, grey weathered ends: tints over the rings of the texture.
const CUTS = [[0.95, 0.97, 0.98], [0.96, 0.86, 0.76], [1.04, 1.08, 1.12], [0.6, 0.66, 0.74]];

/** The part of `poly` nearer to the origin than to (x, y), less the gap; keeps which neighbour cut each side. */
function nearer(poly, x, y, id) {
  const l = Math.hypot(x, y), nx = x / l, ny = y / l, d = l / 2 - GAP, out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d;
    if (da <= 0) out.push(a);
    if (da <= 0 !== db <= 0) {
      const t = da / (da - db), p = [mix(a[0], b[0], t), mix(a[1], b[1], t)];
      // Side i starts at point i: leaving the kept half, the next side is the cut.
      out.push(da <= 0 ? [...p, id] : [...p, a[2]]);
    }
  }
  return out;
}

/**
 * Pile along the edge `e` from `left` to `right`, its ends `front` metres in front of it. `baseAt(u)`, `topAt(u)`: levels.
 * `depth`: length of the logs seen from above on a pile without a cover.
 */
export function logPile(e, left, right, baseAt, topAt, front, seed, shade = 0xa8a09a, depth = 0.15) {
  const { batches } = getBuildingContext(), random = seedRandom(seed);
  const flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
  const tri = (batch, a, b, c, tint, uv) => (flip ? batches[batch].tri(a, c, b, tint, [uv[0], uv[2], uv[1]]) : batches[batch].tri(a, b, c, tint, uv));
  const quad = (a, b, c, d, tint) => (flip ? batches.timber.quad(b, a, d, c, tint) : batches.timber.quad(a, b, c, d, tint));

  // Dark heart of the pile, between the logs.
  const n = Math.max(1, Math.ceil((right - left) / 0.8)), heart = color(0x1d1712), inner = front - 0.12, back = front - depth;
  for (let i = 0; i < n; i++) {
    const a = mix(left + 0.05, right - 0.05, i / n), b = mix(left + 0.05, right - 0.05, (i + 1) / n), ta = topAt(a) - 0.1, tb = topAt(b) - 0.1;
    quad(e.at(a, baseAt(a) - 0.1, inner), e.at(b, baseAt(b) - 0.1, inner), e.at(b, tb, inner), e.at(a, ta, inner), heart);
    if (depth < 0.2) continue;
    quad(e.at(a, ta, inner), e.at(b, tb, inner), e.at(b, tb, back), e.at(a, ta, back), heart);
    quad(e.at(b, baseAt(b) - 0.1, back), e.at(a, baseAt(a) - 0.1, back), e.at(a, ta, back), e.at(b, tb, back), heart);
  }

  const columns = Math.round((right - left) / PITCH), rows = [], logs = [];
  for (let row = 0; row < 40; row++) {
    const line = [];
    for (let i = 0; i < columns; i++) {
      const u = left + (i + 0.5 + (row % 2 ? 0.25 : -0.25) + (random() - 0.5) * 0.62) * PITCH;
      const y = baseAt(u) + (row + 0.55) * PITCH * 0.9 + (random() - 0.5) * 0.055;
      const gone = random() < 0.09; // its neighbours are larger logs
      line.push(gone || y > topAt(u) - 0.035 || u < left + 0.03 || u > right - 0.03 ? null : { u, y, out: front + (random() - 0.5) * 0.07 });
    }
    if (!line.some(Boolean) && row > 2) break;
    rows.push(line);
  }
  rows.forEach((line, row) => line.forEach((log, i) => {
    if (!log) return;
    let cell = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * 0.088, Math.sin((k * Math.PI) / 4) * 0.088, null]), nearest = 1;
    for (let r = row - 3; r <= row + 3; r++) for (let c = i - 3; c <= i + 3; c++) {
      const other = rows[r]?.[c];
      if (!other || other === log) continue;
      const x = other.u - log.u, y = other.y - log.y;
      nearest = Math.min(nearest, Math.hypot(x, y) / 2 - GAP);
      cell = nearer(cell, x, y, other);
      if (cell.length < 3) return;
    }
    if (nearest > 0.03 && random() < 0.34) {
      const r = Math.min(nearest * 1.06, 0.085), turn = random();
      cell = Array.from({ length: 8 }, (_, k) => [Math.cos(((k + turn) * Math.PI) / 4) * r, Math.sin(((k + turn) * Math.PI) / 4) * r, null]);
      log.round = true;
    }
    log.cell = cell;
    log.end = i < 1 || i >= columns - 1;
    logs.push(log);
  }));

  const cut = color(shade), bark = color(0x8b7a68);
  for (const { u, y, out, cell, round, end } of logs) {
    const tone = random(), kind = CUTS[tone < 0.5 ? 0 : tone < 0.72 ? 1 : tone < 0.86 ? 2 : 3], light = 0.5 + random() * 0.65;
    const tint = cut.clone();
    tint.setRGB(tint.r * kind[0] * light, tint.g * kind[1] * light, tint.b * kind[2] * light);
    const side = bark.clone().multiplyScalar(0.55 + random() * 0.65), reach = Math.max(...cell.map((p) => Math.hypot(p[0], p[1])));
    // Round logs show all their rings; each split one shows its own part of them.
    const turn = random() * 6.28, far = round ? 0 : 0.22, scale = (round ? 0.47 : 0.24) / reach;
    const uv = (p) => [0.5 + Math.cos(turn) * far + p[0] * scale, 0.5 + Math.sin(turn) * far + p[1] * scale];
    const at = (p, d) => e.at(u + p[0], y + p[1], d);
    for (let k = 0; k < cell.length; k++) {
      const p = cell[k], q = cell[(k + 1) % cell.length], other = p[2];
      if (k > 0 && k < cell.length - 1) tri("logEnd", at(cell[0], out), at(p, out), at(q, out), tint, [uv(cell[0]), uv(p), uv(q)]);
      // Only the sides that stand out of the next log, and the whole length where nothing covers it.
      if (other && other.out >= out) continue;
      const open = !other && (q[1] + p[1] > 0.01 || end);
      const to = other ? Math.min(out - 0.01, other.out - 0.012) : open ? out - depth : front - 0.13;
      quad(at(q, out), at(p, out), at(p, to), at(q, to), side);
    }
  }
}
