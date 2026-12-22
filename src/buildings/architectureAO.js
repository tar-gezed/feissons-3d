// Shade of the buildings on themselves, computed once at load and stored in the vertex colours: contact with the
// ground, underside of eaves and balconies, re-entrant corners.
import { clamp, smooth } from "../core/utils.js";
import { groundCoverBatches } from "./batch.js";
import { area2, clip, frameOf, readPanels, rebuild, surfaceOf } from "./wallPanels.js";

const SKIP_AO_KEYS = new Set([...groundCoverBatches, "water", "balustradeGlass"]);

function growFloatBuffer(buf, needed) {
  if (needed <= buf.length) return buf;
  let size = buf.length;
  while (size < needed) size *= 2;
  const next = new Float32Array(size);
  next.set(buf);
  return next;
}

const PROBE_DISTS = [0.16, 0.36];
// Reach of a wall corner. Each wall is filed in every 1 m cell within that reach, so a vertex reads one cell only.
const CORNER_REACH = 0.55;
const aoCellKey = (ix, iz) => (ix + 32768) * 65536 + (iz + 32768);

function createAoContext() {
  return {
    overhangGrid: new Map(),
    wallGrid: new Map(),
    overhangTris: new Float32Array(9 * 1024),
    overhangCount: 0,
    wallSegs: new Float32Array(8 * 1024),
    wallCount: 0,
  };
}

function insertAoCell(grid, minX, minZ, maxX, maxZ, id) {
  const ix0 = Math.floor(minX);
  const ix1 = Math.floor(maxX);
  const iz0 = Math.floor(minZ);
  const iz1 = Math.floor(maxZ);
  for (let iz = iz0; iz <= iz1; iz++) {
    for (let ix = ix0; ix <= ix1; ix++) {
      const k = aoCellKey(ix, iz);
      let arr = grid.get(k);
      if (!arr) {
        arr = [];
        grid.set(k, arr);
      }
      arr.push(id);
    }
  }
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
      insertAoCell(ctx.overhangGrid, minX, minZ, maxX, maxZ, ctx.overhangCount);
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
          insertAoCell(
            ctx.wallGrid,
            Math.min(pAx, pBx) - CORNER_REACH,
            Math.min(pAz, pBz) - CORNER_REACH,
            Math.max(pAx, pBx) + CORNER_REACH,
            Math.max(pAz, pBz) + CORNER_REACH,
            ctx.wallCount
          );
          ctx.wallCount++;
        }
      }
    }
  }
}

/** Same heights as `ground`, remembered for the last points: the corners of a box share theirs. */
function rememberGround(ground) {
  if (!ground) return ground;
  const size = 4096, xs = new Float64Array(size).fill(NaN), zs = new Float64Array(size), ys = new Float64Array(size);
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
      const h = y - gy;
      if (h < 0.50) {
        const t = clamp(h / 0.50, 0, 1);
        aoGround = 0.66 + 0.34 * (t * t * (3 - 2 * t));
      }
    }
  }

  // (b) Overhang / eave / balcony / loggia AO (0 - 0.70 m)
  let minDy = Infinity;
  if (ctx.overhangCount > 0) {
    const overhangTris = ctx.overhangTris;
    for (let pIdx = 0; pIdx < 2; pIdx++) {
      const d = PROBE_DISTS[pIdx];
      const qx = x + hnx * d;
      const qz = z + hnz * d;
      const cell = ctx.overhangGrid.get(aoCellKey(Math.floor(qx), Math.floor(qz)));
      if (!cell) continue;
      for (let k = 0; k < cell.length; k++) {
        const o = cell[k] * 9;
        const ay = overhangTris[o + 1], by = overhangTris[o + 4], cy = overhangTris[o + 7];
        // Wholly below the vertex, or out of reach above it.
        if ((ay < y && by < y && cy < y) || (ay > y + 0.71 && by > y + 0.71 && cy > y + 0.71)) continue;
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
        if (dy > 0.01 && dy <= 0.70 && dy < minDy) minDy = dy;
      }
    }
  }
  let aoEave = 1.0;
  if (minDy <= 0.70) {
    const t = clamp(minDy / 0.70, 0, 1);
    aoEave = 0.64 + 0.36 * (t * t * (3 - 2 * t));
  }

  // (c) Re-entrant wall corner AO (dist <= 0.55 m, proj > 0.15 m, dotN <= 0.70)
  let maxOcc = 0;
  const cell = ctx.wallGrid.get(aoCellKey(Math.floor(x), Math.floor(z)));
  if (cell) {
    const wallSegs = ctx.wallSegs;
    for (let k = 0; k < cell.length; k++) {
      const o = cell[k] * 8;
      const yMin = wallSegs[o + 4];
      const yMax = wallSegs[o + 5];
      if (y < yMin - 0.15 || y > yMax + 0.15) continue;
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

function applyAoVertex(ctx, groundFn, pos, nor, col, v) {
  const v3 = v * 3;
  if (Math.abs(nor[v3 + 1]) > 0.70) return;
  const ao = aoAt(ctx, groundFn, pos[v3], pos[v3 + 1], pos[v3 + 2], nor[v3], nor[v3 + 2]);
  col[v3] *= ao;
  col[v3 + 1] *= ao;
  col[v3 + 2] *= ao;
}

const SPLIT_KEYS = new Set(["plaster", "aged", "limed", "stone", "masonry", "block", "boards", "homePlaster"]);
const SPLIT_AREA = 0.004, SPLIT_REACH = 0.8, SPLIT_STEP = 0.1;

/**
 * The shade is stored at the corners of the faces and fades within 0.5 to 0.7 m of the ground, the eaves and the
 * corners. On a wall drawn in one piece it spread from top to bottom instead: whole panels looked dirty beside those
 * cut by a window. Large panels are divided where the shade ends, along the sides it comes from.
 */
export function splitShadedWalls(entries, aoOf) {
  const panels = [], edits = new Map();
  for (const { key, geometry } of entries) if (SPLIT_KEYS.has(key)) readPanels(key, geometry, panels, SPLIT_AREA);
  for (const panel of panels) {
    const frame = frameOf(panel), outline = frame.outline, [nx, , nz] = panel.n;
    const shade = (x, y) => {
      const [px, py, pz] = frame.place(x, y);
      return aoOf(px, py, pz, nx, nz);
    };
    let pieces = null;
    outline.forEach((p, i) => {
      const q = outline[(i + 1) % outline.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 0.004) return;
      const ix = -(q[1] - p[1]) / l, iy = (q[0] - p[0]) / l, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
      // Room behind this side: a narrow strip has nothing to gain.
      const room = Math.max(...outline.map(([x, y]) => (x - p[0]) * ix + (y - p[1]) * iy));
      if (room < 0.75 || shade(mx + ix * 0.01, my + iy * 0.01) > 0.965) return;
      let d = SPLIT_STEP;
      while (d < SPLIT_REACH && shade(mx + ix * d, my + iy * d) < 0.985) d += SPLIT_STEP;
      if (d > room - 0.1) return;
      const a = [p[0] + ix * d, p[1] + iy * d], b = [q[0] + ix * d, q[1] + iy * d];
      pieces = (pieces ?? [outline]).flatMap((piece) => [clip(piece, a, b, 1), clip(piece, a, b, -1)].filter((part) => part.length >= 3 && area2(part) > 1e-4));
    });
    if (!pieces || pieces.length < 2) continue;
    const surface = surfaceOf(panel, outline);
    if (!surface) continue;
    if (!edits.has(panel.geometry)) edits.set(panel.geometry, []);
    edits.get(panel.geometry).push({ wall: panel, pieces: pieces.map((piece) => piece.map(surface)) });
  }
  let count = 0;
  for (const [geometry, list] of edits) {
    rebuild(geometry, list);
    count += list.length;
  }
  return count;
}

// Cross-batch analytic vertex AO: ground contact (0-0.5 m), under eaves/balconies/loggias (0-0.7 m),
// and re-entrant wall corners, multiplied into linear vertexColors after indexedGeometry() and before
// releaseOnUpload() / splitIntoTiles().
export function bakeArchitectureAO(entries, groundFn) {
  if (!entries?.length) return;
  const ctx = createAoContext();
  for (const { key, geometry } of entries) {
    if (!geometry || SKIP_AO_KEYS.has(key)) continue;
    const pos = geometry.attributes.position?.array;
    const nor = geometry.attributes.normal?.array;
    const ix = geometry.index?.array;
    if (!pos || !nor || !ix) continue;
    const triCount = (ix.length / 3) | 0;
    for (let t = 0; t < triCount; t++) collectAoTriangle(ctx, pos, nor, ix, t);
  }
  const groundAt = rememberGround(groundFn);
  splitShadedWalls(entries, (x, y, z, nx, nz) => aoAt(ctx, groundAt, x, y, z, nx, nz));
  for (const { key, geometry } of entries) {
    if (!geometry || SKIP_AO_KEYS.has(key)) continue;
    const pos = geometry.attributes.position?.array;
    const nor = geometry.attributes.normal?.array;
    const col = geometry.attributes.color?.array;
    if (!pos || !nor || !col) continue;
    const vCount = geometry.attributes.position.count;
    for (let v = 0; v < vCount; v++) applyAoVertex(ctx, groundAt, pos, nor, col, v);
  }
}

export async function bakeArchitectureAOAsync(entries, groundFn, slice = null) {
  if (!entries?.length) return;
  const ctx = createAoContext();
  for (const { key, geometry } of entries) {
    if (!geometry || SKIP_AO_KEYS.has(key)) continue;
    const pos = geometry.attributes.position?.array;
    const nor = geometry.attributes.normal?.array;
    const ix = geometry.index?.array;
    if (!pos || !nor || !ix) continue;
    const triCount = (ix.length / 3) | 0;
    for (let t = 0; t < triCount; t++) {
      if (slice && (t & 2047) === 2047) await slice();
      collectAoTriangle(ctx, pos, nor, ix, t);
    }
  }
  const groundAt = rememberGround(groundFn);
  for (const { key, geometry } of entries) {
    if (!geometry || SKIP_AO_KEYS.has(key)) continue;
    const pos = geometry.attributes.position?.array;
    const nor = geometry.attributes.normal?.array;
    const col = geometry.attributes.color?.array;
    if (!pos || !nor || !col) continue;
    const vCount = geometry.attributes.position.count;
    for (let v = 0; v < vCount; v++) {
      if (slice && (v & 2047) === 2047) await slice();
      applyAoVertex(ctx, groundAt, pos, nor, col, v);
    }
  }
}
