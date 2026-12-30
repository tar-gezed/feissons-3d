// Stacked firewood seen on its ends: split and round logs fitted against each other, as on the drone photos of the
// Maison du Villard. The front of the pile is divided into cells around scattered points; each cell is a log.
import { color, mix, seedRandom } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

const PITCH = 0.104, GAP = 0.0035;
// Split logs lie on their flat face: the cells are wider than high.
const ACROSS = PITCH * 1.28, UP = PITCH * 0.72;
// Fresh cut, reddish split wood, pale birch, grey weathered ends: tints over the rings of the texture.
const CUTS = [[0.98, 0.93, 0.88], [1.02, 0.78, 0.6], [1.06, 1.08, 1.08], [0.5, 0.58, 0.68]];
const BARK = { bark: true };

/** The part of `poly` nearer to the origin than to (x, y), less the gap; keeps which neighbour cut each side. */
function nearer(poly, x, y, id) {
  const l = Math.sqrt(x * x + y * y), nx = x / l, ny = y / l, d = l / 2 - GAP;
  // Most neighbours are too far to cut anything.
  let cuts = false;
  for (const p of poly) if (p[0] * nx + p[1] * ny > d) { cuts = true; break; }
  if (!cuts) return poly;
  const out = [];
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
 * Splits a cell as an axe does: the wood keeps two flat faces at most, the rest of its outline is the round of the trunk.
 * The arc is cut by a few tangents, so the corners between the logs stay dark as in a real pile.
 */
function split(cell, random) {
  let from = 0, best = 0;
  cell.forEach((p, i) => {
    const q = cell[(i + 1) % cell.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l > best) [best, from] = [l, i];
  });
  const a = cell[from], b = cell[(from + 1) % cell.length], wedge = random() < 0.4;
  // Half logs turn round the middle of their flat face, wedges round a corner of the cell: the heart of the trunk.
  const heart = wedge ? a : [mix(a[0], b[0], 0.5), mix(a[1], b[1], 0.5)], inward = Math.atan2(-heart[1], -heart[0]);
  const far = Math.max(...cell.map((p) => Math.hypot(p[0] - heart[0], p[1] - heart[1]))), radius = wedge ? far * 0.86 : Math.max(far * 0.8, best * 0.5);
  let out = cell;
  for (let k = -2; k <= 2; k++) {
    const t = inward + k * (wedge ? 0.36 : 0.62), nx = Math.cos(t), ny = Math.sin(t), d = heart[0] * nx + heart[1] * ny + radius;
    if (d > 0.012) out = nearer(out, nx * 2 * (d + GAP), ny * 2 * (d + GAP), BARK);
  }
  return out.length > 2 ? out : cell;
}

/**
 * Pile along the edge `e` from `left` to `right`, its ends `front` metres in front of it. `baseAt(u)`, `topAt(u)`: levels.
 * `depth`: length of the logs seen from above on a pile without a cover. `through`: nothing stands behind the pile, the other ends of the logs show there.
 */
export function logPile(e, left, right, baseAt, topAt, front, seed, shade = 0xa8a09a, depth = 0.15, through = false) {
  const { batches } = getBuildingContext(), random = seedRandom(seed);
  const flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
  const tri = (batch, a, b, c, tint, uv) => (flip ? batches[batch].tri(a, c, b, tint, [uv[0], uv[2], uv[1]]) : batches[batch].tri(a, b, c, tint, uv));
  const quad = (a, b, c, d, tint) => (flip ? batches.timber.quad(b, a, d, c, tint) : batches.timber.quad(a, b, c, d, tint));

  // Dark heart of the pile, between the logs.
  const n = Math.max(1, Math.ceil((right - left) / 0.8)), heart = color(0x241c15), inner = front - 0.12, back = front - depth + (through ? 0.12 : 0);
  for (let i = 0; i < n; i++) {
    const a = mix(left + 0.05, right - 0.05, i / n), b = mix(left + 0.05, right - 0.05, (i + 1) / n), ta = topAt(a) - 0.1, tb = topAt(b) - 0.1;
    quad(e.at(a, baseAt(a) - 0.1, inner), e.at(b, baseAt(b) - 0.1, inner), e.at(b, tb, inner), e.at(a, ta, inner), heart);
    if (depth < 0.2) continue;
    quad(e.at(a, ta, inner), e.at(b, tb, inner), e.at(b, tb, back), e.at(a, ta, back), heart);
    if (!through) quad(e.at(b, baseAt(b) - 0.1, back), e.at(a, baseAt(a) - 0.1, back), e.at(a, ta, back), e.at(b, tb, back), heart);
  }

  const columns = Math.round((right - left) / ACROSS), rows = [], logs = [];
  for (let row = 0; row < 56; row++) {
    const line = [];
    for (let i = 0; i < columns; i++) {
      const u = left + (i + 0.5 + (row % 2 ? 0.25 : -0.25) + (random() - 0.5) * 0.6) * ACROSS;
      const y = baseAt(u) + (row + 0.6) * UP + (random() - 0.5) * 0.05;
      const gone = random() < 0.07; // its neighbours are larger logs
      line.push(gone || y > topAt(u) - 0.035 || u < left + 0.03 || u > right - 0.03 ? null : { u, y, out: front + (random() - 0.5) * 0.1 });
    }
    if (!line.some(Boolean) && row > 2) break;
    rows.push(line);
  }
  rows.forEach((line, row) => line.forEach((log, i) => {
    if (!log) return;
    let cell = Array.from({ length: 8 }, (_, k) => [Math.cos((k * Math.PI) / 4) * 0.1, Math.sin((k * Math.PI) / 4) * 0.075, null]), nearest = 1;
    for (let r = row - 4; r <= row + 4; r++) for (let c = i - 2; c <= i + 2; c++) {
      const other = rows[r]?.[c];
      if (!other || other === log) continue;
      const x = other.u - log.u, y = other.y - log.y;
      nearest = Math.min(nearest, Math.sqrt(x * x + y * y) / 2 - GAP);
      cell = nearer(cell, x, y, other);
      if (cell.length < 3) return;
    }
    if (nearest > 0.03 && random() < 0.3) {
      const r = Math.min(nearest * 1.06, 0.085), turn = random();
      cell = Array.from({ length: 8 }, (_, k) => [Math.cos(((k + turn) * Math.PI) / 4) * r, Math.sin(((k + turn) * Math.PI) / 4) * r, null]);
      log.round = true;
    } else cell = split(cell, random);
    log.cell = cell;
    // Rows are staggered: the end log is the last one laid, not the last place.
    log.end = !line.slice(0, i).some(Boolean) || !line.slice(i + 1).some(Boolean);
    logs.push(log);
  }));

  const cut = color(shade), bark = color(0x8b7a68);
  for (const { u, y, out, cell, round, end } of logs) {
    const tone = random(), spot = 0.5 + 0.5 * Math.sin(u * 1.3 + seed) * Math.sin(y * 2.1 + seed * 0.7 + u * 0.4); // loads of other woods, and grey ones, lie together
    const kind = CUTS[tone < 0.62 ? (spot < 0.36 ? 1 : spot > 0.66 ? 3 : 0) : tone < 0.76 ? 0 : tone < 0.86 ? 1 : tone < 0.93 ? 2 : 3], light = 0.42 + random() * 0.6;
    const tint = cut.clone();
    tint.setRGB(tint.r * kind[0] * light, tint.g * kind[1] * light, tint.b * kind[2] * light);
    const side = bark.clone().multiplyScalar(0.55 + random() * 0.65), reach = Math.max(...cell.map((p) => Math.hypot(p[0], p[1])));
    // Round logs show all their rings; each split one shows its own part of them.
    const turn = random() * 6.28, far = round ? 0 : 0.22, scale = (round ? 0.47 : 0.24) / reach;
    const uv = (p) => [0.5 + Math.cos(turn) * far + p[0] * scale, 0.5 + Math.sin(turn) * far + p[1] * scale];
    // No saw cut is square: each end leans a little and takes its own light.
    const leanU = (random() - 0.5) * 0.5, leanY = (random() - 0.5) * 0.5;
    const at = (p, d) => e.at(u + p[0], y + p[1], d === out ? out + p[0] * leanU + p[1] * leanY : d);
    for (let k = 0; k < cell.length; k++) {
      const p = cell[k], q = cell[(k + 1) % cell.length], other = p[2];
      if (k > 0 && k < cell.length - 1) tri("logEnd", at(cell[0], out), at(p, out), at(q, out), tint, [uv(cell[0]), uv(p), uv(q)]);
      // Only the sides that stand out of the next log, and the whole length where nothing covers it.
      if (other && other !== BARK && other.out >= out) continue;
      const open = !other && (q[1] + p[1] > 0.01 || end);
      const to = other === BARK ? front - 0.13 : other ? Math.min(out - 0.01, other.out - 0.012) : open ? out - depth : front - 0.13;
      quad(at(q, out), at(p, out), at(p, to), at(q, to), side);
    }
  }
  if (through) logPile({ at: (u, y, d) => e.at(u, y, -d), along: e.along, normal: e.normal.map((v) => -v) }, left, right, baseAt, topAt, depth - front, seed + 7919, shade);
}
