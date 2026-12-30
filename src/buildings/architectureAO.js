// Shade of the buildings on themselves, computed once at load and stored in the vertex colours: contact with the
// ground, underside of eaves and balconies, re-entrant corners.
import { BufferAttribute } from "three";
import { atOnce, clamp, inSlices, smooth } from "../core/utils.js";
import { groundCoverBatches } from "./batch.js";
import { area2, clip, frameOf, meshOf, readPanels, rebuild, sharedOutlines, surfaceOf } from "./wallPanels.js";

const SKIP_AO_KEYS = new Set([...groundCoverBatches, "water", "basin", "balustradeGlass"]);
export const SHADED = (key) => !SKIP_AO_KEYS.has(key);

function growFloatBuffer(buf, needed) {
  if (needed <= buf.length) return buf;
  let size = buf.length;
  while (size < needed) size *= 2;
  const next = new Float32Array(size);
  next.set(buf);
  return next;
}

const PROBE_DISTS = [0.16, 0.36];
// Reach of a wall corner. Each wall is filed in every cell within that reach, so a vertex reads one cell only.
const CORNER_REACH = 0.55;
// Cells per metre: in the village, and for the houses far away, few and wide apart.
const CELLS = 2, FAR_CELLS = 0.5;

function createAoContext(cells) {
  return {
    cells,
    overhangTris: new Float32Array(9 * 1024),
    overhangCount: 0,
    wallSegs: new Float32Array(8 * 1024),
    wallCount: 0,
  };
}

/**
 * Cells of 0.5 m (2 m far away) over the ground, each with its pieces side by side in memory: number, lowest and highest level at
 * which it matters. A lookup only reads levels until one fits. `boxOf(id)` gives the extent of a piece,
 * `reaches(id, x, z)` whether it comes within half a diagonal of the middle of a cell. Houses far apart leave most of the
 * cells empty: beyond 4 million of them (a village needs less) they share a table by hash. Two cells of one place only
 * cost a few tests more, the shade measures every piece it reads.
 */
const MOST_CELLS = 1 << 22;
const cellNumber = (grid, column, row) => grid.mask ? (Math.imul(column, 73856093) ^ Math.imul(row, 19349663)) & grid.mask : row * grid.width + column;

function* levelGrid(cellsPerMetre, count, boxOf, reaches) {
  const CELLS = cellsPerMetre;
  if (!count) return { starts: null };
  const boxes = new Float64Array(count * 6), cells = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let id = 0; id < count; id++) {
    const box = boxOf(id);
    boxes.set(box, id * 6);
    x0 = Math.min(x0, box[0]);
    z0 = Math.min(z0, box[1]);
    x1 = Math.max(x1, box[2]);
    z1 = Math.max(z1, box[3]);
  }
  x0 = Math.floor(x0 * CELLS);
  z0 = Math.floor(z0 * CELLS);
  const width = Math.floor(x1 * CELLS) - x0 + 1, depth = Math.floor(z1 * CELLS) - z0 + 1;
  const mask = width * depth > MOST_CELLS ? (1 << Math.min(20, Math.max(10, Math.ceil(Math.log2(count * 8))))) - 1 : 0, size = mask ? mask + 1 : width * depth;
  const grid = { perMetre: CELLS, x0, z0, width, depth, mask }, starts = new Uint32Array(size + 1);
  for (let id = 0; id < count; id++) {
    if ((id & 255) === 255) yield;
    const b = id * 6, c0 = Math.floor(boxes[b] * CELLS), c1 = Math.floor(boxes[b + 2] * CELLS), r0 = Math.floor(boxes[b + 1] * CELLS), r1 = Math.floor(boxes[b + 3] * CELLS);
    const small = c1 - c0 < 2 && r1 - r0 < 2;
    for (let row = r0; row <= r1; row++) for (let column = c0; column <= c1; column++) {
      if (!small && !reaches(id, (column + 0.5) / CELLS, (row + 0.5) / CELLS)) continue;
      const cell = cellNumber(grid, column - x0, row - z0);
      starts[cell + 1]++;
      cells.push(id, cell);
    }
  }
  for (let cell = 0; cell < size; cell++) starts[cell + 1] += starts[cell];
  const next = starts.slice(), ids = new Uint32Array(cells.length / 2), lows = new Float32Array(ids.length), highs = new Float32Array(ids.length);
  for (let i = 0; i < cells.length; i += 2) {
    const at = next[cells[i + 1]]++;
    ids[at] = cells[i];
    lows[at] = boxes[cells[i] * 6 + 4];
    highs[at] = boxes[cells[i] * 6 + 5];
  }
  return Object.assign(grid, { starts, ids, lows, highs });
}

/** Distance from (x, z) to the segment (ax, az)-(bx, bz). */
function segmentDistance(x, z, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

/** Files what `collectAoTriangle` found. */
function* fileAoPieces(ctx) {
  const round = 0.72 / ctx.cells;
  const { overhangTris: o, wallSegs: w } = ctx;
  ctx.overhangs = yield* levelGrid(ctx.cells, ctx.overhangCount, (id) => {
    const i = id * 9;
    return [Math.min(o[i], o[i + 3], o[i + 6]), Math.min(o[i + 2], o[i + 5], o[i + 8]), Math.max(o[i], o[i + 3], o[i + 6]), Math.max(o[i + 2], o[i + 5], o[i + 8]),
      Math.min(o[i + 1], o[i + 4], o[i + 7]) - 0.71, Math.max(o[i + 1], o[i + 4], o[i + 7])];
  }, (id, x, z) => {
    const i = id * 9, ax = o[i], az = o[i + 2], bx = o[i + 3], bz = o[i + 5], cx = o[i + 6], cz = o[i + 8];
    const ab = (bx - ax) * (z - az) - (bz - az) * (x - ax), bc = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), ca = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
    if ((ab >= 0 && bc >= 0 && ca >= 0) || (ab <= 0 && bc <= 0 && ca <= 0)) return true;
    return Math.min(segmentDistance(x, z, ax, az, bx, bz), segmentDistance(x, z, bx, bz, cx, cz), segmentDistance(x, z, cx, cz, ax, az)) <= round;
  });
  ctx.walls = yield* levelGrid(ctx.cells, ctx.wallCount, (id) => {
    const i = id * 8;
    return [Math.min(w[i], w[i + 2]) - CORNER_REACH, Math.min(w[i + 1], w[i + 3]) - CORNER_REACH, Math.max(w[i], w[i + 2]) + CORNER_REACH, Math.max(w[i + 1], w[i + 3]) + CORNER_REACH,
      w[i + 4] - 0.15, w[i + 5] + 0.15];
  }, (id, x, z) => segmentDistance(x, z, w[id * 8], w[id * 8 + 1], w[id * 8 + 2], w[id * 8 + 3]) <= CORNER_REACH + round);
}

/** Number of the cell under (x, z), or -1. */
function cellAt(grid, x, z) {
  if (!grid.starts) return -1;
  const cx = Math.floor(x * grid.perMetre) - grid.x0, cz = Math.floor(z * grid.perMetre) - grid.z0;
  return cx < 0 || cz < 0 || cx >= grid.width || cz >= grid.depth ? -1 : cellNumber(grid, cx, cz);
}

function collectAoTriangle(ctx, pos, nor, ix, t) {
  const t3 = t * 3;
  const a3 = ix[t3] * 3;
  const b3 = ix[t3 + 1] * 3;
  const c3 = ix[t3 + 2] * 3;
  const ax = pos[a3], ay = pos[a3 + 1], az = pos[a3 + 2];
  const bx = pos[b3], by = pos[b3 + 1], bz = pos[b3 + 2];
  const cx = pos[c3], cy = pos[c3 + 1], cz = pos[c3 + 2];
  const avgNy = (nor[a3 + 1] + nor[b3 + 1] + nor[c3 + 1]) / 3;

  if (Math.abs(avgNy) > 0.35) {
    const areaXZ2 = Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az));
    const minX = Math.min(ax, bx, cx);
    const maxX = Math.max(ax, bx, cx);
    const minZ = Math.min(az, bz, cz);
    const maxZ = Math.max(az, bz, cz);
    if (areaXZ2 >= 0.06 && Math.max(maxX - minX, maxZ - minZ) >= 0.25) {
      const o = ctx.overhangCount * 9;
      ctx.overhangTris = growFloatBuffer(ctx.overhangTris, o + 9);
      ctx.overhangTris[o] = ax; ctx.overhangTris[o + 1] = ay; ctx.overhangTris[o + 2] = az;
      ctx.overhangTris[o + 3] = bx; ctx.overhangTris[o + 4] = by; ctx.overhangTris[o + 5] = bz;
      ctx.overhangTris[o + 6] = cx; ctx.overhangTris[o + 7] = cy; ctx.overhangTris[o + 8] = cz;
      ctx.overhangCount++;
    }
  } else if (Math.abs(avgNy) < 0.45) {
    const yMin = Math.min(ay, by, cy);
    const yMax = Math.max(ay, by, cy);
    if (yMax - yMin >= 0.25) {
      const d01 = (bx - ax) * (bx - ax) + (bz - az) * (bz - az);
      const d12 = (cx - bx) * (cx - bx) + (cz - bz) * (cz - bz);
      const d20 = (ax - cx) * (ax - cx) + (az - cz) * (az - cz);
      let pAx, pAz, pBx, pBz, maxD2;
      if (d01 >= d12 && d01 >= d20) {
        pAx = ax; pAz = az; pBx = bx; pBz = bz; maxD2 = d01;
      } else if (d12 >= d20) {
        pAx = bx; pAz = bz; pBx = cx; pBz = cz; maxD2 = d12;
      } else {
        pAx = cx; pAz = cz; pBx = ax; pBz = az; maxD2 = d20;
      }
      if (maxD2 >= 0.09) {
        const snx = nor[a3] + nor[b3] + nor[c3];
        const snz = nor[a3 + 2] + nor[b3 + 2] + nor[c3 + 2];
        const snLen = Math.hypot(snx, snz);
        if (snLen >= 1e-4) {
          const tnx = snx / snLen;
          const tnz = snz / snLen;
          const o = ctx.wallCount * 8;
          // The two triangles of a rectangle give the same wall: keep the first.
          const w = ctx.wallSegs, l = o - 8;
          const px = Math.fround(pAx), pz = Math.fround(pAz), qx = Math.fround(pBx), qz = Math.fround(pBz);
          if (l >= 0 && w[l + 4] === yMin && w[l + 5] === yMax && Math.abs(w[l + 6] - tnx) < 1e-6 && Math.abs(w[l + 7] - tnz) < 1e-6 &&
            ((w[l] === qx && w[l + 1] === qz && w[l + 2] === px && w[l + 3] === pz) || (w[l] === px && w[l + 1] === pz && w[l + 2] === qx && w[l + 3] === qz))) return;
          ctx.wallSegs = growFloatBuffer(ctx.wallSegs, o + 8);
          ctx.wallSegs[o] = pAx; ctx.wallSegs[o + 1] = pAz;
          ctx.wallSegs[o + 2] = pBx; ctx.wallSegs[o + 3] = pBz;
          ctx.wallSegs[o + 4] = yMin; ctx.wallSegs[o + 5] = yMax;
          ctx.wallSegs[o + 6] = tnx; ctx.wallSegs[o + 7] = tnz;
          ctx.wallCount++;
        }
      }
    }
  }
}

/** Same heights as `ground`, remembered for the last points: the corners of a box share theirs. */
function rememberGround(ground) {
  if (!ground) return ground;
  const size = 65536, xs = new Float64Array(size).fill(NaN), zs = new Float64Array(size), ys = new Float64Array(size);
  return (x, z) => {
    const i = (Math.imul((x * 1024) | 0, 73856093) ^ Math.imul((z * 1024) | 0, 19349663)) & (size - 1);
    if (xs[i] !== x || zs[i] !== z) {
      ys[i] = ground(x, z);
      xs[i] = x;
      zs[i] = z;
    }
    return ys[i];
  };
}

/** Shade at the foot of a wall, `h` metres above the ground. */
export function contactShade(h) {
  const t = clamp(h / 0.5, 0, 1);
  return 0.66 + 0.34 * (t * t * (3 - 2 * t));
}

/** Share of the sky light that reaches the point (x, y, z) of an upright face of normal (nx, nz). */
function aoAt(ctx, groundFn, x, y, z, nx, nz) {
  const hLen = Math.hypot(nx, nz);
  if (hLen < 1e-4) return 1;
  const hnx = nx / hLen;
  const hnz = nz / hLen;

  // (a) Ground contact AO (0 - 0.50 m)
  let aoGround = 1.0;
  if (groundFn) {
    const gy = groundFn(x, z);
    if (Number.isFinite(gy)) {
      aoGround = contactShade(y - gy);
    }
  }

  // (b) Overhang / eave / balcony / loggia AO (0 - 0.70 m). A sill or a cornice met by the first probe only hides little
  // of the sky, and none 20 cm lower.
  let minDy = Infinity, narrow = true;
  {
    const { overhangTris, overhangs } = ctx, { starts, ids, lows, highs } = overhangs;
    for (let pIdx = 0; pIdx < 2; pIdx++) {
      const d = PROBE_DISTS[pIdx];
      const qx = x + hnx * d;
      const qz = z + hnz * d;
      const cell = cellAt(overhangs, qx, qz);
      if (cell < 0) continue;
      for (let k = starts[cell], end = starts[cell + 1]; k < end; k++) {
        // Wholly below the vertex, or out of reach above it.
        if (y < lows[k] || y > highs[k]) continue;
        const o = ids[k] * 9;
        const ay = overhangTris[o + 1], by = overhangTris[o + 4], cy = overhangTris[o + 7];
        const ax = overhangTris[o], az = overhangTris[o + 2];
        const bx = overhangTris[o + 3], bz = overhangTris[o + 5];
        const cx = overhangTris[o + 6], cz = overhangTris[o + 8];
        const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
        if (Math.abs(den) < 1e-10) continue;
        const l1 = ((bz - cz) * (qx - cx) + (cx - bx) * (qz - cz)) / den;
        const l2 = ((cz - az) * (qx - cx) + (ax - cx) * (qz - cz)) / den;
        const l3 = 1 - l1 - l2;
        if (l1 < -1e-4 || l2 < -1e-4 || l3 < -1e-4) continue;
        const yHit = l1 * ay + l2 * by + l3 * cy;
        const dy = yHit - y;
        if (dy <= 0.01 || dy > 0.70) continue;
        if (dy < minDy) minDy = dy;
        if (pIdx) narrow = false;
      }
    }
  }
  let aoEave = 1.0;
  if (minDy <= 0.70) {
    const t = clamp(minDy / (narrow ? 0.22 : 0.70), 0, 1), most = narrow ? 0.2 : 0.36;
    aoEave = 1 - most + most * (t * t * (3 - 2 * t));
  }

  // (c) Re-entrant wall corner AO (dist <= 0.55 m, proj > 0.15 m, dotN <= 0.70)
  let maxOcc = 0;
  const { wallSegs, walls } = ctx, cell = cellAt(walls, x, z);
  if (cell >= 0) {
    const { starts, ids, lows, highs } = walls;
    for (let k = starts[cell], end = starts[cell + 1]; k < end; k++) {
      if (y < lows[k] || y > highs[k]) continue;
      const o = ids[k] * 8;
      const tnx = wallSegs[o + 6];
      const tnz = wallSegs[o + 7];
      const dotN = hnx * tnx + hnz * tnz;
      if (dotN > 0.70) continue;
      const ax = wallSegs[o], az = wallSegs[o + 1];
      const bx = wallSegs[o + 2], bz = wallSegs[o + 3];
      const sideDist = (x - ax) * tnx + (z - az) * tnz;
      if (sideDist < -0.25) continue;
      const abx = bx - ax;
      const abz = bz - az;
      const len2 = abx * abx + abz * abz || 1;
      const projT = clamp(((x - ax) * abx + (z - az) * abz) / len2, 0, 1);
      const dist = Math.hypot(x - (ax + abx * projT), z - (az + abz * projT));
      if (dist >= CORNER_REACH) continue;
      const proj = Math.max((ax - x) * hnx + (az - z) * hnz, (bx - x) * hnx + (bz - z) * hnz);
      if (proj <= 0.15) continue;
      const cornerFactor = clamp((0.75 - dotN) / 1.25, 0, 1);
      const distFactor = 1 - smooth(0, CORNER_REACH, dist);
      const projFactor = smooth(0.15, 0.65, proj);
      const occ = cornerFactor * distFactor * projFactor;
      if (occ > maxOcc) maxOcc = occ;
    }
  }
  const aoCorner = 1.0 - 0.34 * maxOcc;

  const ao = Math.max(0.50, aoGround * aoEave * aoCorner);
  return Number.isFinite(ao) ? ao : 1;
}

/** Darkens a vertex, and returns its share of the light. */
function applyAoVertex(ctx, groundFn, pos, nor, col, v) {
  const v3 = v * 3;
  if (Math.abs(nor[v3 + 1]) > 0.70) return 1;
  const ao = aoAt(ctx, groundFn, pos[v3], pos[v3 + 1], pos[v3 + 2], nor[v3], nor[v3 + 2]);
  col[v3] *= ao;
  col[v3 + 1] *= ao;
  col[v3 + 2] *= ao;
  return ao;
}

export const SPLIT_KEYS = new Set(["plaster", "aged", "limed", "roughcast", "stone", "masonry", "block", "boards", "homePlaster", "homeTimber", "fresco"]);
const SPLIT_AREA = 0.004, SPLIT_REACH = 0.8, SPLIT_STEP = 0.1;
// Largest error of the shade along a side of a triangle, shortest side cut for it, halvings at most.
const SHADE_RICH = { error: 0.03, cell: 0.3, depth: 7 }, SHADE_LIGHT = { error: 0.05, cell: 0.5, depth: 6 };

/**
 * Triangles small enough for their shade to follow the real one along every side. A side is halved, or not, by itself:
 * the two pieces it separates agree on it, whatever their sizes, and no seam shows between them.
 */
export function refine(pieces, shade, finest) {
  const done = [], known = new Map();
  const at = (p) => {
    const key = Math.round(p[0] * 500) * 4194304 + Math.round(p[1] * 500);
    let value = known.get(key);
    if (value === undefined) known.set(key, (value = shade(p[0], p[1])));
    return value;
  };
  const between = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  const uneven = (p, q) => {
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (length < finest.cell) return false;
    const a = at(p), b = at(q), count = Math.min(8, Math.max(2, Math.ceil(length / 0.5)));
    // The same step shows more on a dark wall than on a clear one.
    const error = finest.relative ? finest.error * Math.min(1, 0.35 + 0.65 * Math.min(a, b)) : finest.error;
    for (let k = 1; k < count; k++) {
      const t = k / count;
      if (Math.abs(at(between(p, q, t)) - a - (b - a) * t) > error) return true;
    }
    return false;
  };
  const cut = (a, b, c, depth) => {
    const sides = depth ? [uneven(a, b), uneven(b, c), uneven(c, a)] : [false, false, false], count = sides.filter(Boolean).length;
    if (!count) {
      done.push([a, b, c]);
      return;
    }
    // Turned so that the first side is cut and, of two, the last one is whole.
    const turn = count === 1 ? sides.indexOf(true) : count === 2 ? (sides.indexOf(false) + 1) % 3 : 0;
    const [p, q, r] = [[a, b, c], [b, c, a], [c, a, b]][turn], pq = between(p, q, 0.5), qr = between(q, r, 0.5), rp = between(r, p, 0.5);
    const next = count === 1 ? [[p, pq, r], [pq, q, r]] : count === 2 ? [[pq, q, qr], [p, pq, qr], [p, qr, r]] : [[p, pq, rp], [pq, q, qr], [rp, qr, r], [pq, qr, rp]];
    for (const triangle of next) cut(...triangle, depth - 1);
  };
  let changed = false;
  const whole = pieces.map((piece) => {
    const from = done.length;
    if (piece.length > 4) {
      // Points along the sides (sharedOutlines): the triangles meet in the middle, each point is a corner of two of them.
      const hub = [0, 1].map((k) => piece.reduce((s, p) => s + p[k], 0) / piece.length);
      piece.forEach((p, k) => cut(hub, p, piece[(k + 1) % piece.length], finest.depth));
      changed = true;
      return done.splice(from);
    }
    for (let k = 1; k < piece.length - 1; k++) cut(piece[0], piece[k], piece[k + 1], finest.depth);
    if (done.length - from === piece.length - 2) {
      done.length = from;
      return [piece];
    }
    changed = true;
    return done.splice(from);
  });
  return changed ? whole.flat() : pieces;
}

/** Straight line just above the ground along a panel, [x0, y0, x1, y1] on its plane, or null where it stays clear of it. */
export function groundLine(frame, outline, ground) {
  const xs = outline.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), low = Math.min(...outline.map((p) => p[1]));
  if (x1 - x0 < 0.02) return null;
  const count = Math.max(2, Math.ceil((x1 - x0) / 0.7)), foot = frame.place(0, 0)[1];
  const heights = Array.from({ length: count + 1 }, (_, k) => {
    const [px, , pz] = frame.place(x0 + ((x1 - x0) * k) / count, 0);
    return ground(px, pz) - foot;
  });
  if (Math.max(...heights) + 0.5 < low) return null;
  const slope = (heights[count] - heights[0]) / count;
  const lift = Math.max(...heights.map((h, k) => h - heights[0] - slope * k));
  return [x0, heights[0] + lift, x1, heights[count] + lift];
}

/**
 * The shade is stored at the corners of the faces and fades within 0.5 to 0.7 m of the ground, the eaves and the
 * corners. On a wall drawn in one piece it spread from top to bottom instead: whole panels looked dirty beside those
 * cut by a window. Large panels are divided where the shade ends, along the sides it comes from.
 */
function* splitShadedWalls(entries, aoOf, ground, finest) {
  const panels = [], edits = new Map();
  for (const { key, geometry } of entries) if (SPLIT_KEYS.has(key)) readPanels(key, geometry, panels, SPLIT_AREA);
  const outlineOf = sharedOutlines(panels);
  const split = (panel) => {
    const frame = frameOf(panel), outline = frame.outline, [nx, , nz] = panel.n;
    const shade = (x, y) => {
      const [px, py, pz] = frame.place(x, y);
      return aoOf(px, py, pz, nx, nz);
    };
    let pieces = null;
    const divide = (a, b) => {
      pieces = (pieces ?? [outlineOf(panel, frame)]).flatMap((piece) => [clip(piece, a, b, 1), clip(piece, a, b, -1)].filter((part) => part.length >= 3 && area2(part) > 1e-4));
    };
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      // The foot is left to the shade of the ground.
      if (l < 0.004 || (ground && q[0] - p[0] > 0.7 * l)) return;
      const ix = -(q[1] - p[1]) / l, iy = (q[0] - p[0]) / l, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      // Room behind this side: a narrow strip has nothing to gain.
      const room = Math.max(...outline.map(([x, y]) => (x - p[0]) * ix + (y - p[1]) * iy));
      if (room < 0.75 || shade(mx + ix * 0.01, my + iy * 0.01) > 0.965) return;
      let d = SPLIT_STEP;
      while (d < SPLIT_REACH && shade(mx + ix * d, my + iy * d) < 0.985) d += SPLIT_STEP;
      if (d > room - 0.1) return;
      divide([p[0] + ix * d, p[1] + iy * d], [q[0] + ix * d, q[1] + iy * d]);
    });
    // Shade of the ground: the foot of a wall is buried, and the ground climbs along it. The wall is cut along the
    // ground, then where its shade ends; below that line nothing is seen.
    if (ground) {
      const line = groundLine(frame, outline, ground);
      if (line) {
        const [x0, y0, x1, y1] = line;
        divide([x0, y0 + 0.5], [x1, y1 + 0.5]);
        divide([x0, y0], [x1, y1]);
      }
    }
    pieces = refine(pieces ?? [outlineOf(panel, frame)], shade, finest);
    if (pieces.length < 2) return;
    const surface = surfaceOf(panel, outline);
    if (!surface) {
      // Colours or texture that do not follow a plane: each triangle by itself.
      if (panel.count < 6) return;
      const [a, b, c, d] = panel.corners;
      [[a, b, d], [b, c, d]].forEach((corners, k) => split({ ...panel, corners, first: panel.first + 3 * k, count: 3, area: panel.area / 2 }));
      return;
    }
    if (!edits.has(panel.geometry)) edits.set(panel.geometry, []);
    edits.get(panel.geometry).push({ wall: panel, surface, ...meshOf(pieces) });
  };
  for (const panel of panels) {
    split(panel);
    yield;
  }
  for (const [geometry, list] of edits) {
    rebuild(geometry, list);
    yield;
  }
}

/** Files the pieces that shade the walls, a few thousand triangles at a time. */
function* readPieces(ctx, entries) {
  for (const { key, geometry } of entries) {
    if (!geometry || SKIP_AO_KEYS.has(key)) continue;
    const pos = geometry.attributes.position?.array;
    const nor = geometry.attributes.normal?.array;
    const ix = geometry.index?.array;
    if (!pos || !nor || !ix) continue;
    const triCount = (ix.length / 3) | 0;
    for (let t = 0; t < triCount; t++) {
      if ((t & 2047) === 2047) yield;
      collectAoTriangle(ctx, pos, nor, ix, t);
    }
  }
  yield;
  yield* fileAoPieces(ctx);
}

// Cross-batch analytic vertex AO: ground contact (0-0.5 m), under eaves/balconies/loggias (0-0.7 m),
// and re-entrant wall corners, multiplied into linear vertexColors after indexedGeometry() and before
// releaseOnUpload() / splitIntoTiles(). With `walls`, the large panels are divided first (the village); with `record`,
// the share of the light also stays in an attribute, for the file of shadeStore.js. Work is handed over in small steps: `inSlices` lets
// the page breathe between them, `atOnce` runs them in a row.
function* shadeSteps(entries, groundFn, { walls, record }) {
  const ctx = createAoContext(walls ? CELLS : FAR_CELLS), groundAt = rememberGround(groundFn);
  yield* readPieces(ctx, entries);
  yield;
  if (walls) yield* splitShadedWalls(entries, (x, y, z, nx, nz) => aoAt(ctx, groundAt, x, y, z, nx, nz), groundAt, entries.some(({ key }) => key === "aged") ? SHADE_RICH : SHADE_LIGHT);
  for (const { key, geometry } of entries) {
    const { position, normal, color: tint } = (geometry && !SKIP_AO_KEYS.has(key) && geometry.attributes) || {};
    if (!position || !normal || !tint) continue;
    const share = new Float32Array(record ? position.count : 0);
    for (let v = 0; v < position.count; v++) {
      if ((v & 2047) === 2047) yield;
      const ao = applyAoVertex(ctx, groundAt, position.array, normal.array, tint.array, v);
      if (record) share[v] = ao;
    }
    if (record) geometry.setAttribute("share", new BufferAttribute(share, 1));
  }
}

/** Shade of the village at once: the tests and the offline bake. */
export function bakeArchitectureAO(entries, groundFn, record = false) {
  return entries?.length ? atOnce(shadeSteps(entries, groundFn, { walls: true, record })) : null;
}

/** The same without ever holding the page; `walls: false` leaves the panels whole (houses far away). */
export async function bakeArchitectureAOAsync(entries, groundFn, slice, { walls = false, record = false } = {}) {
  return entries?.length ? inSlices(shadeSteps(entries, groundFn, { walls, record }), slice) : null;
}
