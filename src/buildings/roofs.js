import { color, mix } from "../core/utils.js";
import {
  beam,
  topTri,
} from "./primitives.js";
import { getBuildingContext } from "./context.js";
import { painted } from "./ribbedSheets.js";

export function roofWallSpans(profile, a, b, lift = 0.035) {
  if (!profile?.length) return [[0, 1, a, b]];
  const spans = [];
  let cursor = 0;
  for (const [start, end, h0, h1] of profile) {
    if (end <= cursor + 0.00008) continue;
    if (start > cursor + 0.00008) spans.push([cursor, start, mix(a, b, cursor), mix(a, b, start)]);
    const lo = Math.max(start, cursor);
    spans.push([lo, end, mix(h0, h1, (lo - start) / (end - start)) + lift, h1 + lift]);
    cursor = end;
  }
  if (cursor < 0.99992) spans.push([cursor, 1, mix(a, b, cursor), b]);
  return spans;
}

export function lowestRoofAlong(spans, start, end, fallback) {
  let height = fallback;
  for (const [a, b, y0, y1] of spans) {
    const left = Math.max(a, start);
    const right = Math.min(b, end);
    if (right <= left) continue;
    height = Math.min(height, mix(y0, y1, (left - a) / (b - a)), mix(y0, y1, (right - a) / (b - a)));
  }
  return height;
}

// Roof tints measured on the Savoie PCRS 5 cm (median of the roof pixels, tools/review/roof_colors.py)
// for the roofs whose rendered tint was more than 0.2 off in value (mostly light galvanized sheet drawn
// dark navy). Applied before every other roof colour source, but not to material runs.
export const pcrsRoofTint = {
  BATIMENT0000000216586881: 0x82868a, // 171: flat grey tiles shared with 46, PCRS and Street View 46:2
  // Clay tiles: greyer when covered with lichen.
  BATIMENT0000000216583883: 0x9d7763, // 38
  BATIMENT0000000216583870: 0x727c7e, // 85: tint e0e0e0 (bdtopo), PCRS median 727c7e
  BATIMENT0000000216583839: 0xc8d4d5, // 1: tint 7e8d9e (palette), PCRS median c8d4d5
  BATIMENT0000000216586880: 0xbcc6be, // 144: tint 87908f (recon), PCRS median bcc6be
  // Second batch: red/grey class mismatches (value error below 0.2) checked on the PCRS sheets.
  BATIMENT0000002223236623: 0x97a0a2, // 155: grey sheet over the log shed
  BATIMENT0000000216586892: 0xb3a894, // 47: weathered sheet, half rusted
  // Fifth batch, from the sheets of buildings 121-176.
  // Fourth batch, from the sheets of buildings 91-120.
  // Third batch: grey roofs drawn more than 0.12 darker than the PCRS median.
  BATIMENT0000000216586893: 0xc2c3bd, // 17: tint 93817c (recon), PCRS c2c3bd, dv +0.19
  BATIMENT0000000216583840: 0xbec8cc, // 28: tint 9aa2a9 (recon), PCRS bec8cc, dv +0.14
  BATIMENT0000000334738873: 0x9aa3a4, // 56: tint 465f74 (palette), PCRS 9aa3a4, dv +0.19
  BATIMENT0000000216583896: 0xc9d5d6, // 129: tint a5adb0 (palette), PCRS c9d5d6, dv +0.15
  BATIMENT0000000216583899: 0xc3d3d9, // 130: tint 9ea5a9 (recon), PCRS c3d3d9, dv +0.19
  BATIMENT0000000216583833: 0x8b979d, // 159: tint 6c7780 (palette), PCRS 97a1a3, dv +0.14
};

// Roof material where the PCRS shows rust on a roof drawn as clean sheet, or the reverse.
export const pcrsRoofMaterial = {
  BATIMENT0000000216586881: "tiles", // 171 and 46: flat grey tiles
  // Rows of tiles parallel to the ridge on the PCRS, on roofs drawn as folded sheet.
  BATIMENT0000000216583883: "tiles", // 38
  BATIMENT0000000216586892: "rustedZinc",
  BATIMENT0000002223236623: "zinc",
};

// Parts of a roof covered otherwise than the rest, read on the PCRS. `faces`: horizontal direction of the slope;
// `inside`: half-planes [a, b, c] keeping the points where a x + b z >= c. The first rule that applies wins.
const roofParts = {
  // 41: old clay tiles between the pale sheets of the north part and the dark ones of the south part.
  BATIMENT0000000216583905: [
    { inside: [[0.337, 1, 279.15]], material: "zinc", tint: 0x68757a },
    { inside: [[0.28, 1, 276.55]], material: "tiles", tint: 0xb5805f },
    { inside: [[1, 0, -83.41], [0, 1, 298]], material: "tiles", tint: 0xb5805f },
    { inside: [[-0.171, -1, -275.41]], material: "zinc", tint: 0x6b6b70 },
    { inside: [[-0.258, -1, -276.11]], material: "zinc", tint: 0x8c959d },
    { faces: [-1, 0], material: "zinc", tint: 0x5f7482 },
    { material: "zinc", tint: 0x8c959d },
  ],
  // 125: tiles towards 8, sheets on the other slope.
  // 52: tiles on the ridge, rusty sheets on the lower half of the lane slope.
  // 28: corrugated iron, then clay tiles and pale sheets with rust streaks further down.
  BATIMENT0000000216583840: [
    { inside: [[-0.71, -0.7, -131.7], [-0.62, 0.78, 309.6]], material: "tiles", tint: 0xc88862 },
    { inside: [[0.71, 0.7, 131.7], [-0.62, 0.78, 309.6]], material: "rustedZinc", tint: 0xcdc4bb },
    { faces: [-0.87, -0.5], inside: [[-0.78, -0.62, -100.4], [-0.62, 0.78, 302.5]], material: "rustedZinc", tint: 0xa58a7c },
  ],
  // 17: rust all over at the north end, pale sheets patched with rust further down, orange sheets on the lane corner.
  BATIMENT0000000216586893: [
    { inside: [[0.253, -0.967, 33.1], [0.95, 0.32, -132.2], [-0.95, -0.32, 131.0], [0, 1, -69.2]], material: "zinc", tint: 0xc3c7c6 },
    { inside: [[0.253, -0.967, 33.1]], material: "rustedZinc", tint: 0x7d6058 },
    { inside: [[0.93, 0.36, -124.9], [0, 1, -57.9]], material: "rustedZinc", tint: 0xa98b78 },
    { inside: [[-0.32, 0.95, -20.5], [-0.95, -0.32, 129.9]], material: "zinc", tint: 0xc9cccb },
    { material: "rustedZinc", tint: 0xd6d2cb },
  ],
  // 104: second-hand sheets of several blues and greys.
  BATIMENT0000002331805692: [
    { inside: [[0.08, -0.997, 169.3], [-0.997, -0.08, 220.6]], material: "zinc", tint: 0x6d8199 },
    { inside: [[0.08, -0.997, 169.3]], material: "zinc", tint: 0x838e94 },
    { inside: [[0.08, -0.997, 167.9], [-0.997, -0.08, 219.2]], material: "zinc", tint: 0x86a4c4 },
    { inside: [[0.08, -0.997, 167.9]], material: "zinc", tint: 0x97a3a1 },
    { inside: [[0.08, -0.997, 167.3], [0.997, 0.08, -219.2]], material: "zinc", tint: 0x86a4c4 },
    { inside: [[0.08, -0.997, 166.2]], material: "zinc", tint: 0xa5b1b0 },
    { inside: [[-0.997, -0.08, 221]], material: "zinc", tint: 0x86a4c4 },
    { material: "zinc", tint: 0x868e91 },
  ],
};

/** Cuts a convex polygon: [part where a x + b z >= c, the rest]. */
function cutPolygon(polygon, [a, b, c]) {
  const side = ([x, , z]) => a * x + b * z - c;
  const kept = [], rest = [];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length], s = side(p), t = side(q);
    (s >= 0 ? kept : rest).push(p);
    if (s >= 0 !== t >= 0) {
      const m = p.map((v, k) => mix(v, q[k], s / (s - t)));
      kept.push(m);
      rest.push(m);
    }
  });
  return [kept, rest];
}

/** Pieces of a roof triangle (x, y, z corners): [polygon, material, tint], null for the covering of the whole roof. */
function coveredPieces(fid, triangle) {
  const [a, b, c] = triangle;
  let x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
  let z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < 0) { x = -x; z = -z; }
  const pieces = [];
  let open = [triangle];
  for (const { faces, inside = [], material, tint } of roofParts[fid] ?? []) {
    if (faces && x * faces[0] + z * faces[1] <= 0.7 * Math.hypot(x, z)) continue;
    const left = [];
    for (let polygon of open) {
      for (const plane of inside) {
        const [kept, rest] = cutPolygon(polygon, plane);
        if (rest.length > 2) left.push(rest);
        polygon = kept;
      }
      if (polygon.length > 2) pieces.push([polygon, material, color(tint)]);
    }
    open = left;
  }
  for (const polygon of open) pieces.push([polygon, null, null]);
  return pieces;
}

/** Edges used by a single triangle of a roof mesh (x, z, height triples), as [x, height, z] pairs. */
export function meshOutline(mesh) {
  const toWorld = (points, index) => [points[index], points[index + 2], points[index + 1]];
  const meshEdges = new Map();
  const edgeKey = (p, q) => {
    const ka = p.map((v) => v.toFixed(3)).join(",");
    const kb = q.map((v) => v.toFixed(3)).join(",");
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };
  for (let i = 0; i < mesh.length; i += 9) {
    const a = toWorld(mesh, i);
    const b = toWorld(mesh, i + 3);
    const c = toWorld(mesh, i + 6);
    for (const [p, q] of [[a, b], [b, c], [c, a]]) {
      const k = edgeKey(p, q);
      if (meshEdges.has(k)) meshEdges.delete(k);
      else meshEdges.set(k, [p, q]);
    }
  }
  return [...meshEdges.values()];
}

/** Boards under an eave: never as dark as weathered cladding, or they turn black in the shade (they stay brown on the photos). */
function soffitShade(timber) {
  const light = timber.r * 0.2126 + timber.g * 0.7152 + timber.b * 0.0722, lift = Math.max(0.92, Math.min(5, 0.17 / light));
  return timber.clone().multiplyScalar(lift);
}

export function addReconstructedRoof(roof, material, shade, fascia, timber, uv, purlins = false, stepWall = null, ctx = null, fid = null, sheets = null) {
  const { batches } = getBuildingContext(ctx);
  const toWorld = (points, index) => [points[index], points[index + 2], points[index + 1]];
  const down = ([x, y, z]) => [x, y - 0.12, z];
  // Steel sheets are ribbed afterwards (ribbedSheets.js), their edges in the same paint.
  const steel = sheets && material === "zinc", undersideBatch = batches[steel ? "paint" : material];
  if (steel) fascia = painted(fascia);
  const runs = roof.materialRuns ?? [];
  let runIndex = 0;
  const soffit = soffitShade(timber);
  for (let i = 0; i < roof.mesh.length; i += 9) {
    if (runs[runIndex]?.[0] === i / 9) runIndex++;
    // Tiles were stored as slate: a roof known to be tiled takes its measured tint everywhere.
    const run = material === "tiles" ? null : runs[runIndex];
    const batch = batches[run ? run[1] : material];
    const a = toWorld(roof.mesh, i);
    const b = toWorld(roof.mesh, i + 3);
    const c = toWorld(roof.mesh, i + 6);
    // A PCRS-measured tint (pcrsRoofTint) replaces the stored colour of the grey sheet runs only;
    // coloured runs (tiles, rust drawn with the zinc batch) keep their own colour.
    const grey =
      run &&
      run[1] === "zinc" &&
      (() => {
        const col = color(run[2]);
        return col.r <= Math.max(col.g, col.b) + 0.01;
      })();
    const own = run && !(roof.pcrsTint && grey) ? color(run[2]) : shade;
    for (const [polygon, covering, tint] of coveredPieces(fid, [a, b, c])) {
      const sheet = covering ? batches[covering] : batch;
      for (let k = 1; k < polygon.length - 1; k++) {
        const piece = [polygon[0], polygon[k], polygon[k + 1]];
        if (sheets && (sheet === batches.zinc || sheet === batches.rustedZinc)) sheets.push({ face: piece, tint: tint ?? own, uv: piece.map(uv), rusty: sheet === batches.rustedZinc });
        else topTri(sheet, ...piece, tint ?? own, piece.map(uv));
      }
    }
    // Keep the projecting roof visible from below at ground level.
    const underside = [down(a), down(b), down(c)];
    const cross = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (cross > 0) underside.reverse();
    batches.timber.tri(...underside, roof.soffit?.((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3) ?? soffit, underside.map(uv));
  }
  const meshEdges = meshOutline(roof.mesh);
  const eaves = roof.eaves ?? [];
  const eaveMids = [];
  const emitFascia = (a, b) => {
    const c = [b[0], b[1] - 0.12, b[2]];
    const d = [a[0], a[1] - 0.12, a[2]];
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dz);
    let flip = false;
    let skip = false;
    if (len > 1e-6) {
      const nx = dz / len;
      const nz = -dx / len;
      const mx = (a[0] + b[0]) * 0.5;
      const mz = (a[2] + b[2]) * 0.5;
      let decided = false;
      for (const dist of [0.08, 0.03, 0.25, 0.55, 0.9]) {
        const hPlus = roofHeightAt(roof.mesh, mx + nx * dist, mz + nz * dist);
        const hMinus = roofHeightAt(roof.mesh, mx - nx * dist, mz - nz * dist);
        const cPlus = hPlus !== null;
        const cMinus = hMinus !== null;
        if (cPlus !== cMinus) {
          flip = cPlus;
          decided = true;
          break;
        }
        if (cPlus && cMinus && Math.abs(hPlus - hMinus) > 0.08) {
          flip = hPlus > hMinus;
          decided = true;
          break;
        }
      }
      if (!decided) {
        const cPlus = roofCovers(roof.mesh, mx + nx * 0.08, mz + nz * 0.08);
        const cMinus = roofCovers(roof.mesh, mx - nx * 0.08, mz - nz * 0.08);
        if (cPlus && cMinus) skip = true;
      }
    }
    if (skip) return;
    if (flip) undersideBatch.quad(b, a, d, c, fascia);
    else undersideBatch.quad(a, b, c, d, fascia);
  };
  for (let i = 0; i < eaves.length; i += 6) {
    const a = toWorld(eaves, i);
    const b = toWorld(eaves, i + 3);
    eaveMids.push([(a[0] + b[0]) * 0.5, (a[2] + b[2]) * 0.5]);
    emitFascia(a, b);
  }
  for (const [a, b] of meshEdges) {
    const mx = (a[0] + b[0]) * 0.5;
    const mz = (a[2] + b[2]) * 0.5;
    if (eaveMids.some(([ex, ez]) => Math.hypot(ex - mx, ez - mz) < 0.06)) continue;
    emitFascia(a, b);
  }
  for (let i = 0; i < eaves.length; i += 6) {
    const a = toWorld(eaves, i);
    const b = toWorld(eaves, i + 3);
    // Gable verges (sloping eaves): the ridge, middle and wall-plate purlins of Savoie roofs run out
    // through the gable and carry the verge, their ends showing under the overhang.
    const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const rise = Math.abs(b[1] - a[1]);
    if (!purlins || run < 1.6 || rise < 0.3 * run || rise > 2.2 * run) continue;
    const ux = (b[0] - a[0]) / run;
    const uz = (b[2] - a[2]) / run;
    let side = 0;
    for (const s of [1, -1]) {
      const px = (a[0] + b[0]) / 2 - uz * s * 0.35;
      const pz = (a[2] + b[2]) / 2 + ux * s * 0.35;
      if (roofCovers(roof.mesh, px, pz)) {
        side = s;
        break;
      }
    }
    if (!side) continue;
    const n = Math.max(2, Math.round(run / 1.7));
    for (let k = 0; k <= n; k++) {
      const t = k === 0 ? 0.07 : k === n ? 0.96 : k / n;
      const x = mix(a[0], b[0], t);
      const z = mix(a[2], b[2], t);
      const y = mix(a[1], b[1], t) - 0.25;
      const nx = -uz * side;
      const nz = ux * side;
      // An inner verge over a slightly lower roof piece: the end would poke through that roof.
      const below = roofHeightAt(roof.mesh, x - nx * 0.3, z - nz * 0.3);
      if (below !== null && below > y - 0.45) continue;
      const wood = timber.clone().multiplyScalar(0.84);
      beam("timber", [x - nx * 0.13, y - 0.02, z - nz * 0.13], [x + nx * 0.85, y - 0.02, z + nz * 0.85], 0.16, wood, false, 0.21);
      // Console cut under the end (the usual carved profile), drawn as a short raking block.
      beam(
        "timber",
        [x - nx * 0.06, y - 0.13, z - nz * 0.06],
        [x + nx * 0.42, y - 0.27, z + nz * 0.42],
        0.13,
        wood.clone().multiplyScalar(0.9),
        false,
        0.12
      );
    }
  }
  // Step faces close a height change between roof pieces: boards by default, the wall render where the
  // photographs show the upper wall rendered (stepWall = [batch name, colour]).
  const stepBatch = batches[stepWall?.[0] ?? "timber"];
  const stepShade = stepWall ? stepWall[1] : timber;
  const heightAt = (x, z) => roofHeightAt(roof.mesh, x, z);
  for (const face of roof.steps ?? []) {
    emitOrientedStep(stepBatch, face.map(([x, z, y]) => [x, y, z]), stepShade, heightAt);
  }
}

export function planesHeightAt(planes, x, z) {
  let best = null;
  for (const mesh of planes) {
    const h = roofHeightAt(mesh, x, z);
    if (h !== null && (best === null || h > best)) best = h;
  }
  return best;
}

export function emitOrientedStep(batch, pts, shade, heightAt, uvs = undefined) {
  const a = pts[0];
  const b = pts[1];
  const c = pts[2];
  const d = pts[3];
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let nx = e1[1] * e2[2] - e1[2] * e2[1];
  let nz = e1[0] * e2[1] - e1[1] * e2[0];
  if (Math.hypot(nx, nz) < 1e-6 && d) {
    const e3 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    nx = e1[1] * e3[2] - e1[2] * e3[1];
    nz = e1[0] * e3[1] - e1[1] * e3[0];
  }
  const hn = Math.hypot(nx, nz);
  let flip = false;
  if (hn > 1e-6 && heightAt) {
    const ux = nx / hn;
    const uz = nz / hn;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const p of pts) {
      cx += p[0];
      cy += p[1];
      cz += p[2];
    }
    cx /= pts.length;
    cy /= pts.length;
    cz /= pts.length;
    let decided = false;
    for (const dist of [0.03, 0.14, 0.35]) {
      const hPlus = heightAt(cx + ux * dist, cz + uz * dist);
      const hMinus = heightAt(cx - ux * dist, cz - uz * dist);
      if (hPlus !== null && hMinus !== null && Math.abs(hPlus - hMinus) > 0.04) {
        flip = hPlus > hMinus;
        decided = true;
        break;
      }
    }
    if (!decided) {
      for (const dist of [0.14, 0.35]) {
        const hPlus = heightAt(cx + ux * dist, cz + uz * dist);
        const hMinus = heightAt(cx - ux * dist, cz - uz * dist);
        if ((hPlus !== null) !== (hMinus !== null)) {
          const hVal = hPlus !== null ? hPlus : hMinus;
          if (Math.abs(hVal - cy) > 0.05) {
            flip = hPlus !== null ? hPlus > cy : hMinus < cy;
          } else {
            flip = hPlus !== null;
          }
          break;
        }
      }
    }
  }
  const ordered = flip ? pts.toReversed() : pts;
  const orderedUvs = uvs && flip ? uvs.toReversed() : uvs;
  const emit = (v, uvList) => {
    if (v.length === 4) {
      batch.quad(v[0], v[1], v[2], v[3], shade, uvList);
    } else {
      batch.tri(
        v[0],
        v[1],
        v[2],
        shade,
        uvList ?? [
          [v[0][0] + v[0][2], v[0][1]],
          [v[1][0] + v[1][2], v[1][1]],
          [v[2][0] + v[2][2], v[2][1]],
        ]
      );
    }
  };
  emit(ordered, orderedUvs);
  if (hn > 1e-6) {
    const outX = (flip ? -nx : nx) / hn;
    const outZ = (flip ? -nz : nz) / hn;
    const backPts = ordered.toReversed().map(([x, y, z]) => [x - outX * 0.025, y, z - outZ * 0.025]);
    emit(backPts, orderedUvs ? orderedUvs.toReversed() : undefined);
    const nV = ordered.length;
    for (let k = 0; k < nV; k++) {
      const k1 = (k + 1) % nV;
      batch.quad(ordered[k1], ordered[k], backPts[nV - 1 - k], backPts[nV - 1 - k1], shade);
    }
  }
}

export function roofHeightAt(mesh, x, z) {
  let best = null;
  for (let i = 0; i < mesh.length; i += 9) {
    const ax = mesh[i];
    const az = mesh[i + 1];
    const bx = mesh[i + 3];
    const bz = mesh[i + 4];
    const cx = mesh[i + 6];
    const cz = mesh[i + 7];
    const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(den) < 1e-12) continue;
    const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den;
    const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den;
    const l3 = 1 - l1 - l2;
    if (l1 < -1e-6 || l2 < -1e-6 || l3 < -1e-6) continue;
    const y = l1 * mesh[i + 2] + l2 * mesh[i + 5] + l3 * mesh[i + 8];
    if (best === null || y > best) best = y;
  }
  return best;
}

export function roofCovers(mesh, x, z) {
  for (let i = 0; i < mesh.length; i += 9) {
    const ax = mesh[i];
    const az = mesh[i + 1];
    const bx = mesh[i + 3];
    const bz = mesh[i + 4];
    const cx = mesh[i + 6];
    const cz = mesh[i + 7];
    const d1 = (x - bx) * (az - bz) - (ax - bx) * (z - bz);
    const d2 = (x - cx) * (bz - cz) - (bx - cx) * (z - cz);
    const d3 = (x - ax) * (cz - az) - (cx - ax) * (z - az);
    if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
  }
  return false;
}

// Roofs whose step faces (the wall between a lower and a higher roof piece) are rendered like the walls
// below, not boarded.
export const renderedStepWalls = new Set(["BATIMENT0000000216583899"]);

export const reconstructedFacades = {
  BATIMENT0000000216583933: { stone: 0x9b9282, wood: 0x847461, masonry: true, split: -15.76 },
};

// Chimneys and vents identified in the panoramas and classified LiDAR.
export const reconstructedRoofFixtures = {
  // 6: rendered stack by the ridge, steel flue on the slope of the car port (PCRS, kfnzgX).
  BATIMENT0000000216583892: [[36.95, 120.0, 41.7, 42.95, 0.6, "plaster", 0xa79788], [35.1, 118.25, 40.7, 42.9, 0.3, "zinc", 0x8c9089]],
};
/** Roof of 122: two plain gables, the main one well over the front wall, the lower one over garage and carport. */
/**
 * 173: its sheets run up to the wall of 78, under the eave of the big roof (C7anFV, PCRS). The survey stopped them
 * at that eave, closed the gap with boards in the void and gave the shed a strip of the upper roof.
 */
function carryShedRoof(scan) {
  const plane = (x, z) => [x, z, 0.2966 * x + 0.1811 * z + 45.799];
  const street = plane(96.95, -18.2), end = plane(91.9, -23.2), corner = plane(94.5, -27.2), north = plane(99.7, -24.0), join = plane(99.5, -22.6);
  scan.mesh = [end, corner, north, end, north, join, end, join, street].flat();
  scan.steps = [];
}

/**
 * 78, 150 and 95 under two roofs: the big one over the road, its gable cut by a small hip, and the taller one behind.
 * Planes fitted on the LiDAR (3 cm), outlines where it falls from the sheets to the ground, joints as on the PCRS.
 */
function cornerHouseRoofs(scans, roofs) {
  const west = (x, z) => 0.3296 * x + 0.187 * z + 44.009, hip = (x, z) => 0.3082 * x - 0.1902 * z + 41.968, east = (x, z) => -0.3818 * x - 0.2135 * z + 115.811;
  const tallWest = (x, z) => 0.3598 * x + 0.2054 * z + 41.806, tallEast = (x, z) => -0.4066 * x - 0.231 * z + 119.26;
  const low = (x, z) => Math.min(west(x, z), hip(x, z), east(x, z)), tall = (x, z) => Math.min(tallWest(x, z), tallEast(x, z));
  const street = [95.6, -17.1], hipFoot = [102.08, -11.2], hipEnd = [107.26, -6.48], apex = [107.4, -11.5], garden = [114.7, 0.3];
  const joint = [103.7, -23.1], ridge = [111.0, -17.7], corner = [121.9, -12.3], inner = [105.1, -25.7], back = [101.63, -27.8];
  const north = [107.5, -30], end = [115.3, -24.99], far = [123.9, -19.4];
  const main = color(0xcfe2cc).multiplyScalar(2.2), upper = color(0xc4d6d4).multiplyScalar(1.5), mesh = [], materialRuns = [];
  for (const [outline, height, shade] of [
    [[apex, ridge, joint, inner, back, street, hipFoot], low, main],
    [[apex, hipFoot, hipEnd], low, main],
    [[apex, hipEnd, garden, corner, ridge], low, main],
    [[joint, ridge, end, north], tall, upper],
    [[ridge, corner, far, end], tall, upper],
  ]) {
    for (let k = 1; k < outline.length - 1; k++) for (const p of [outline[0], outline[k], outline[k + 1]]) mesh.push(...p, height(...p));
    materialRuns.push([mesh.length / 9, "zinc", shade]);
  }
  const steps = [[joint, ridge], [ridge, corner], [inner, joint]].map(([a, b]) => [[...a, low(...a)], [...b, low(...b)], [...b, tall(...b)], [...a, tall(...a)]]);
  const id = (n) => "BATIMENT0000000216586" + n;
  roofs[id(907)] = { mesh, materialRuns, steps, stepWall: ["timber", color(0x98a09c).multiplyScalar(1.15)], eaves: [], wallJoins: [[]], overhang: true };
  // The same sheets over the neighbours: only the height of their walls is read there.
  const cover = (points) => points.slice(1, -1).flatMap((p, k) => [points[0], p, points[k + 2]].flatMap((q) => [...q, low(...q)]));
  roofs[id(908)] = { mesh: cover([[98.9, -23], [101.6, -28], [106.8, -24.6], [103.9, -19.8]]), eaves: [], drawnWith: id(907) };
  roofs[id(909)] = { mesh: cover([[115.2, -11], [118.9, -8.3], [122.2, -13], [118.4, -15.4]]), eaves: [], drawnWith: id(907) };
  for (const n of [907, 908, 909]) delete scans[id(n)];
}

/**
 * 41: north house, middle house and the long roof of tiles beside it, redrawn on planes fitted to the LiDAR (1 cm). The survey had left out the garden half
 * of the middle house, which stood open behind a front that does not exist. The roofs south of the tiles are kept, cut at the joint.
 */
function villardRowRoofs(roof) {
  const northWest = (x, z) => 0.2727 * x - 0.0349 * z + 25.397, northEast = (x, z) => -0.2552 * x + 0.0537 * z - 48.117, north = (x, z) => Math.min(northWest(x, z), northEast(x, z));
  const middleWest = (x, z) => 0.2184 * x - 0.0469 * z + 22.125, middleEast = (x, z) => -0.2002 * x + 0.0482 * z - 43.92, middle = (x, z) => Math.min(middleWest(x, z), middleEast(x, z));
  const tilesWest = (x, z) => 0.3933 * x - 0.1304 * z + 62.699, tilesEast = (x, z) => -0.4081 * x + 0.1105 * z - 81.509, tiles = (x, z) => Math.min(tilesWest(x, z), tilesEast(x, z));
  // Lines [k, c] across the row, k x + z = c, and the ridges x = m z + n.
  const first = [0.1291, 271.53], step = [0.171, 275.4], wall = [0.258, 275.13], edge = [0.258, 276.1], joint = [0.337, 279.15], ridges = [[0.16783, -139.26], [0.2272, -157.776], [0.3006, -179.945]];
  const on = ([k, c], x) => [x, c - k * x], cross = ([k, c], [m, n]) => on([k, c], (m * c + n) / (1 + m * k)), mesh = [];
  const slope = (points, height) => { for (let k = 1; k < points.length - 1; k++) for (const p of [points[0], points[k], points[k + 1]]) mesh.push(...p, height(...p)); };
  // The lower roof first: the walls under the overhang of the middle house stop there (wallInsets.js).
  const crest = [cross(wall, ridges[2]), cross(joint, ridges[2])];
  slope([crest[0], crest[1], on(joint, -95.75), on(wall, -96.3)], tilesWest);
  slope([crest[0], on(wall, -84.86), [-83.99, 297.4], [-83.4, 299.95], [-80.98, 298.75], on(joint, -78.45), crest[1]], tilesEast);
  const old = roof.mesh;
  for (let i = 0; i < old.length; i += 9) {
    const [kept] = cutPolygon([0, 3, 6].map((k) => [old[i + k], old[i + k + 2], old[i + k + 1]]), [joint[0], 1, joint[1]]);
    for (let k = 1; k < kept.length - 1; k++) for (const [x, y, z] of [kept[0], kept[k], kept[k + 1]]) mesh.push(x, z, y);
  }
  roof.low = mesh.length;
  // Its garden eaves are new: honey boards on their rafters (landmarks/villardChalet.js).
  roof.soffit = (x, z) => (joint[0] * x + z > joint[1] && 0.292 * x + z < 292.8 && x > -86 ? color(0xb98247).multiplyScalar(1.5) : null);
  const [a, b] = [cross(first, ridges[0]), cross(step, ridges[0])], [c, d] = [cross(step, ridges[1]), cross(edge, ridges[1])];
  slope([a, b, on(step, -97.1), [-97.25, 289.5], on(first, -97.65)], northWest);
  slope([a, on(first, -85.3), on(step, -84), b], northEast);
  slope([c, d, on(edge, -96.75), on(step, -97.1)], middleWest);
  slope([c, on(step, -86.05), on(edge, -84.35), d], middleEast);
  const face = (line, xs, low, high) => xs.slice(1).map((x, k) => { const p = on(line, xs[k]), q = on(line, x); return [[...p, low(...p)], [...q, low(...q)], [...q, high(...q)], [...p, high(...p)]]; });
  roof.steps = [
    ...(roof.steps ?? []).filter((points) => points.every(([x, z]) => joint[0] * x + z > joint[1] - 0.3)),
    ...face(step, [-96.7, c[0], b[0], -86.62], middle, north), ...face(wall, [-96.3, cross(wall, ridges[1])[0], crest[0][0], -84.86], tiles, middle),
  ];
  roof.mesh = mesh;
  Object.assign(roof, { eaves: [], materialRuns: [] });
}

export function repairRoofScans(scans, roofs) {
  if (scans?.BATIMENT0000000216586910) carryShedRoof(scans.BATIMENT0000000216586910);
  if (scans?.BATIMENT0000000216586907 && roofs) cornerHouseRoofs(scans, roofs);
}

/**
 * 129: the slope over the lane goes on over the entrance, 1.5 m further and flatter (UvUQ2P, n21lfl, PCRS). The
 * new piece shares the vertices of the old eave.
 */
function carryPorchRoof(roof) {
  const corner = (x, z, top) => {
    for (let i = 0; i < roof.mesh.length; i += 3) {
      if (Math.hypot(roof.mesh[i] - x, roof.mesh[i + 1] - z) < 0.05 && roof.mesh[i + 2] < top) return roof.mesh.slice(i, i + 3);
    }
    return null;
  };
  const south = corner(-42.215, 15.616, 60), north = corner(-45.03, 10.71, 60);
  if (!south || !north) return;
  const out = ([x, z, y]) => [x + 1.302, z - 0.746, y - 0.42];
  // The gable above it is drawn whole in landmarks/municipalHouse.js, from corner to corner.
  roof.steps = [];
  roof.mesh = [...roof.mesh, ...south, ...out(south), ...out(north), ...south, ...out(north), ...north];
  // Rafters show over the entrance only; under the verges, the ends of the purlins.
  const [x] = out(south);
  roof.overhang = (a, b, level) => !level || Math.max(a[0], b[0]) > x - 0.05 && Math.min(a[1], b[1]) < 58.6;
}

/**
 * 130: three roofs of sheets in a row, read on the PCRS: the high one over the west house, the one south of it a step lower, that of the barn, which drains into
 * the gutter between them. Planes fitted on the LiDAR; the survey left forty-nine splinters of them, some sticking out over the corners. The lean-to is in
 * landmarks/barnLeanTo.js.
 */
function boardedHouseRoof(roof) {
  const highWest = (x) => 1.0 + 0.476 * (x + 67.8), highEast = (x) => 1.0 - 0.375 * (x + 67.8), lowWest = (x) => 0.53 + 0.49 * (x + 66.8), lowEast = (x, z) => 0.53 - 0.492 * (x + 66.8) + 0.044 * (z - 241.1);
  const across = (x, z) => 0.9691 * (x + 54.86) - 0.2466 * (z - 238.12), barnWest = (x, z) => 0.13 + 0.372 * across(x, z), barnEast = (x, z) => 0.13 - 0.383 * across(x, z);
  const ridge = [[-67.71, 233.74], [-67.88, 241.05]], low = [[-66.83, 241.11], [-66.24, 247.66]], barn = [[-54.86, 238.12], [-53.15, 244.84]], gutter = [[-60.87, 241.47], [-59.98, 246.72]], valley = [[-60.12, 239.46], [-59.88, 241.53]];
  const mesh = [];
  for (const [outline, height] of [
    [[ridge[1], [-73.32, 240.72], [-72.86, 235.82], [-72.36, 233.74], ridge[0]], highWest],
    [[ridge[1], ridge[0], [-59.71, 233.74], [-59.24, 236.6], [-59.1, 239.75], [-60.08, 239.8], valley[1]], highEast],
    [[low[0], [-67.88, 241.05], [-73.32, 240.72], [-73.36, 241.2], [-72.82, 248.3], low[1]], lowWest],
    [[low[0], low[1], [-61.92, 247.25], gutter[1], gutter[0]], lowEast],
    [[barn[1], barn[0], valley[0], valley[1], gutter[0], gutter[1]], barnWest],
    [[barn[0], barn[1], [-46.1, 243.02], [-47.85, 236.25]], barnEast],
  ]) for (let k = 1; k < outline.length - 1; k++) for (const p of [outline[0], outline[k], outline[k + 1]]) mesh.push(...p, height(...p));
  const step = (a, b, under, over) => [[...a, under(...a)], [...b, under(...b)], [...b, over(...b)], [...a, over(...a)]];
  roof.steps = [step(ridge[1], [-73.32, 240.72], lowWest, highWest), step(low[0], ridge[1], lowWest, highEast), step(gutter[0], low[0], lowEast, highEast), step(valley[1], gutter[0], barnWest, highEast)];
  Object.assign(roof, { mesh, eaves: [], wallJoins: [wallTops([[-60.1, 234.2], [-68.24, 234.2], [-72, 234.2], [-72.4, 235.9], [-72.9, 241.2], [-72.4, 247.8], [-66.99, 247.27], [-62, 246.8], [-47.1, 242.7], [-49, 237.1], [-59.2, 239.7]], mesh)] });
}

/** Tops of the walls of a `ring` under a roof redrawn by hand, as the survey stores them: for each side, runs [from, to, level, level] in shares of its length. */
function wallTops(ring, mesh) {
  return ring.map((a, i) => {
    const b = ring[(i + 1) % ring.length], n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25));
    const y = Array.from({ length: n + 1 }, (_, k) => { const t = Math.min(0.995, Math.max(0.005, k / n)); return (roofHeightAt(mesh, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) ?? NaN) - 0.03; }), runs = [];
    for (let from = 0, k = 1; k <= n; k++) {
      const next = k < n ? y[k + 1] - y[k] : NaN;
      if (Math.abs(next - (y[k] - y[k - 1])) < 0.012) continue;
      runs.push([from / n, k / n, y[from], y[k]]);
      from = k;
    }
    return runs;
  });
}

export function repairReconstructedRoofs(roofs) {
  // Outline segments that climb from one roof piece to the next at the same corner: a fascia in the void.
  for (const roof of Object.values(roofs ?? {})) {
    if (!roof?.eaves) continue;
    const kept = [];
    for (let i = 0; i < roof.eaves.length; i += 6) {
      const [ax, az, ay, bx, bz, by] = roof.eaves.slice(i, i + 6);
      if (Math.abs(by - ay) < Math.max(0.6, 2.2 * Math.hypot(bx - ax, bz - az))) kept.push(ax, az, ay, bx, bz, by);
    }
    roof.eaves = kept;
  }
  if (roofs?.BATIMENT0000000216583905?.mesh) villardRowRoofs(roofs.BATIMENT0000000216583905);
  if (roofs?.BATIMENT0000000216583896?.mesh) carryPorchRoof(roofs.BATIMENT0000000216583896);
  if (roofs?.BATIMENT0000000216583899) boardedHouseRoof(roofs.BATIMENT0000000216583899);
}
