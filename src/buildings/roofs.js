import * as T from "three";
import { color, mix } from "../core/utils.js";
import {
  balcony,
  beam,
  fittedBalcony,
  fixtureBox,
  openGlazing,
  piercedBaluster,
  topTri,
  windowFrame,
} from "./primitives.js";
import { getBuildingContext } from "./context.js";
import { chalet2Bank, chalet2Front, chalet2LeanTo, slateCanopy } from "./facades/chalet2.js";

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

const SCHIST = 0x949aa2; // stone slabs
// Roof tints measured on the Savoie PCRS 5 cm (median of the roof pixels, tools/review/roof_colors.py)
// for the roofs whose rendered tint was more than 0.2 off in value (mostly light galvanized sheet drawn
// dark navy). Applied before every other roof colour source, but not to material runs.
export const pcrsRoofTint = {
  BATIMENT0000000216586881: 0x64696e, // 171: flat grey tiles shared with 46, PCRS and Street View 46:2
  BATIMENT0000000216586882: 0x64696e, // 46
  BATIMENT0000000216583860: SCHIST, // 30: stone slabs
  // Clay tiles: greyer when covered with lichen.
  BATIMENT0000000216583910: 0xb07c60, // 8
  BATIMENT0000000216583876: 0xbc7d5e, // 36
  BATIMENT0000000216583883: 0x9d7763, // 38
  BATIMENT0000000216586918: 0xb48362, // 51
  BATIMENT0000000216586920: 0x927062, // 52
  BATIMENT0000000216586922: 0x927a70, // 53
  BATIMENT0000000216586915: 0xd2926f, // 96
  BATIMENT0000000129537822: 0x5a6065, // 74
  BATIMENT0000000216583893: 0x545b61, // 76
  BATIMENT0000000216583915: 0x656c71, // 88
  BATIMENT0000000216583855: 0x75807f, // 2: dark green-grey slate, 119:2
  BATIMENT0000002489935190: 0xa89e92, // 107: weathered silver with rust patches, PCRS
  BATIMENT0000000216583870: 0x727c7e, // 85: tint e0e0e0 (bdtopo), PCRS median 727c7e
  BATIMENT0000000216583913: 0xb0aaa4, // 65: small faded tiles, PCRS median b3b6b2
  BATIMENT0000000216583914: 0xb4aba4, // 132: small faded tiles, PCRS median b5b4ae
  BATIMENT0000000216583903: 0xd1e0e4, // 40: tint 8a949b (street), PCRS median d1e0e4
  BATIMENT0000000216586873: 0x7d8a92, // 170: tint 6d7374 (recon), PCRS median a3b3b8
  BATIMENT0000000216583920: 0x5c6267, // 135: grey tiles, the darker PCRS median is that of the shaded slope
  BATIMENT0000000295082920: 0x565a5e, // 23: tint 9b7c65 (palette), PCRS median 565a5e
  BATIMENT0000000216583878: 0x94a1a7, // 164: tint 4d5a6d (palette), PCRS median 94a1a7
  BATIMENT0000000216583839: 0xc8d4d5, // 1: tint 7e8d9e (palette), PCRS median c8d4d5
  BATIMENT0000000216583867: 0xc9dce4, // 75: tint a3aaae (recon), PCRS median c9dce4
  BATIMENT0000000216586880: 0xbcc6be, // 144: tint 87908f (recon), PCRS median bcc6be
  BATIMENT0000000295082984: 0x848e8f, // 24: tint 4d5256 (street), PCRS median 848e8f
  // Second batch: red/grey class mismatches (value error below 0.2) checked on the PCRS sheets.
  BATIMENT0000000216583866: 0xa8c1ce, // 122 (its joined roof also covers 75): PCRS a8c1ce
  BATIMENT0000000216583925: 0xc7c7c1, // 10: light grey sheet with rust streaks (kept rustedZinc)
  BATIMENT0000000216586895: 0x6a7478, // 48: grey sheet
  BATIMENT0000002223236623: 0x97a0a2, // 155: grey sheet over the log shed
  BATIMENT0000000216583900: 0x788182, // 167: grey sheet
  BATIMENT0000000216583834: 0x9a7262, // 26: rusty corrugated sheet
  BATIMENT0000000216586892: 0xb3a894, // 47: weathered sheet, half rusted
  BATIMENT0000000216586912: 0xb29684, // 92: rusty sheet
  BATIMENT0000000216586931: 0xa69388, // 98: rusty sheet
  BATIMENT0000000216583877: 0xb8c8d0, // 125: light blue-grey sheet (the PCRS median mixed in the red tiles next door)
  BATIMENT0000000216583932: 0xa4867a, // 139: rusty sheet
  BATIMENT0000000216583922: 0x96705f, // 136: old brown rust
  BATIMENT0000000216583921: 0x96705f, // 9: same sheets
  // Fifth batch, from the sheets of buildings 121-176.
  BATIMENT0000000216586923: 0x6c7777, // 152: grey sheet (drawn brown)
  BATIMENT0000000216583856: 0x50575b, // 162: anthracite, same chalet as 120/83 (Z56dnu, BGK_W6; PCRS glint)
  BATIMENT0000000216583859: 0x50575b, // 163: anthracite, same chalet as 120/83 (Z56dnu, IHmXat; PCRS glint)
  BATIMENT0000000216586904: 0xc9cbcd, // 172: light grey sheet
  BATIMENT0000000216583918: 0x94a8b0, // 133: light blue-grey sheet
  BATIMENT0000000216583930: 0x9a8c80, // 138: weathered sheet with rust
  BATIMENT0000002331805700: 0x667073, // 156: dark grey sheet
  BATIMENT0000002493159819: 0x9aa8a8, // 157: grey sheet
  BATIMENT0000000216583835: 0xaf9486, // 160: rusty sheet, lighter than drawn
  // Fourth batch, from the sheets of buildings 91-120.
  BATIMENT0000000216586924: 0x6e797a, // 97: grey sheet on the PCRS (the brown tile guess from Jor1NF was wrong)
  BATIMENT0000000012689856: 0x987970, // 114: rusty red sheet
  BATIMENT0000000216586883: 0x5d686d, // 93: dark grey sheet, Street View (the ortho catches its glint)
  BATIMENT0000002331805688: 0x7c8286, // 103: grey tiles
  // Third batch: grey roofs drawn more than 0.12 darker than the PCRS median.
  BATIMENT0000000216586893: 0xc2c3bd, // 17: tint 93817c (recon), PCRS c2c3bd, dv +0.19
  BATIMENT0000000216583840: 0xbec8cc, // 28: tint 9aa2a9 (recon), PCRS bec8cc, dv +0.14
  BATIMENT0000000216583879: 0x828c8d, // 37: tint 606669 (street), PCRS 828c8d, dv +0.14
  BATIMENT0000000216583911: 0xafc4ca, // 42: tint 818c96 (recon), PCRS afc4ca, dv +0.20
  BATIMENT0000000334738873: 0x9aa3a4, // 56: tint 465f74 (palette), PCRS 9aa3a4, dv +0.19
  BATIMENT0000000216583871: 0xdae3e4, // 61: tint a2afb4 (palette), PCRS dae3e4, dv +0.19
  BATIMENT0000000334738770: 0x697579, // 72: tint 4d5358 (street), PCRS 697579, dv +0.13
  BATIMENT0000000216583857: 0x50575b, // 83: anthracite, same roof as 120
  BATIMENT0000002331805702: 0xa9b3b5, // 105: tint 80878a (street), PCRS a9b3b5, dv +0.17
  BATIMENT0000000216583858: 0x50575b, // 120 (its roof also covers 83): anthracite in Street View Z56dnu / IHmXat; the light PCRS median was a sun glint
  BATIMENT0000000216583896: 0xc9d5d6, // 129: tint a5adb0 (palette), PCRS c9d5d6, dv +0.15
  BATIMENT0000000216583899: 0xc3d3d9, // 130: tint 9ea5a9 (recon), PCRS c3d3d9, dv +0.19
  BATIMENT0000000216586919: 0xccd9dd, // 151: tint a6aeb0 (palette), PCRS ccd9dd, dv +0.18
  BATIMENT0000000216586926: 0xbcc2ca, // 22: east slope of new pale sheets, PCRS b9bfcb
  BATIMENT0000000216586925: 0xbcc2ca, // 175: same slope as 22
  BATIMENT0000000216583833: 0x97a1a3, // 159: tint 6c7780 (palette), PCRS 97a1a3, dv +0.14
};

// Roof material where the PCRS shows rust on a roof drawn as clean sheet, or the reverse.
export const pcrsRoofMaterial = {
  BATIMENT0000000216586881: "tiles", // 171 and 46: flat grey tiles
  BATIMENT0000000216586882: "tiles",
  // Rows of tiles parallel to the ridge on the PCRS, on roofs drawn as folded sheet.
  BATIMENT0000000216583910: "tiles", // 8
  BATIMENT0000000216583876: "tiles", // 36
  BATIMENT0000000216583883: "tiles", // 38
  BATIMENT0000000216586918: "tiles", // 51
  BATIMENT0000000216586920: "tiles", // 52
  BATIMENT0000000216586922: "rustedZinc", // 53: sheets below the tiles of 52
  BATIMENT0000000216586915: "tiles", // 96
  BATIMENT0000000129537822: "tiles", // 74
  BATIMENT0000000216583893: "tiles", // 76
  BATIMENT0000000216583915: "tiles", // 88
  BATIMENT0000000216583920: "tiles", // 135
  BATIMENT0000002331805688: "tiles", // 103
  BATIMENT0000000216583913: "tiles", // 65
  BATIMENT0000000216583914: "tiles", // 132
  BATIMENT0000000216583860: "tiles", // 30: stone slabs
  BATIMENT0000002489935190: "zinc", // 107: weathered silver sheets with rust patches (Savoie PCRS 5 cm)
  BATIMENT0000000216583834: "rustedZinc",
  BATIMENT0000000216586892: "rustedZinc",
  BATIMENT0000000216586912: "rustedZinc",
  BATIMENT0000000216586931: "rustedZinc",
  BATIMENT0000000216583877: "zinc",
  BATIMENT0000000216583932: "rustedZinc",
  BATIMENT0000000216586895: "zinc",
  BATIMENT0000002223236623: "zinc",
  BATIMENT0000000216583900: "zinc",
  BATIMENT0000000216586924: "zinc",
  BATIMENT0000000012689856: "rustedZinc",
  BATIMENT0000000216586923: "zinc",
  BATIMENT0000000216583856: "zinc",
  BATIMENT0000000216583859: "zinc",
  BATIMENT0000000216583930: "rustedZinc",
};

// Parts of a roof covered otherwise than the rest, read on the PCRS. `faces`: horizontal direction of the slope;
// `inside`: half-planes [a, b, c] keeping the points where a x + b z >= c. The first rule that applies wins.
const roofParts = {
  BATIMENT0000000216586881: [{ faces: [-0.93, -0.36], inside: [[1, 0, -126], [0, 1, -43]], material: "zinc", tint: 0x71504a }], // 171: annex under brown sheets
  BATIMENT0000000216586926: [{ faces: [-0.81, -0.59], material: "rustedZinc", tint: 0x8d8480 }], // 22: old sheets towards the north-west
  // 41: old clay tiles between the pale sheets of the north part and the dark ones of the south part.
  BATIMENT0000000216583905: [
    { inside: [[0.367, 1, 270.2], [-0.367, -1, -278]], material: "tiles", tint: 0xb5805f },
    { inside: [[0.367, 1, 278]], material: "zinc", tint: 0x68757a },
    { inside: [[0.1, -1, -300.8]], material: "zinc", tint: 0x8c959d },
    { faces: [-1, 0], material: "zinc", tint: 0x5f7482 },
    { material: "zinc", tint: 0x8c959d },
  ],
  // 125: tiles towards 8, sheets on the other slope.
  BATIMENT0000000216583877: [{ faces: [-1, 0], material: "tiles", tint: 0xb27f64 }, { material: "zinc", tint: 0xb8c8d0 }],
  // 52: tiles on the ridge, rusty sheets on the lower half of the lane slope.
  BATIMENT0000000216586920: [{ inside: [[0.87, 0.5, 68.4]], material: "rustedZinc", tint: 0x927a70 }],
  // 28: corrugated iron, then clay tiles and pale sheets with rust streaks further down.
  BATIMENT0000000216583840: [
    { inside: [[-0.71, -0.7, -131.7], [-0.62, 0.78, 309.6]], material: "tiles", tint: 0xc88862 },
    { inside: [[0.71, 0.7, 131.7], [-0.62, 0.78, 309.6]], material: "rustedZinc", tint: 0xcdc4bb },
    { faces: [-0.87, -0.5], inside: [[-0.78, -0.62, -100.4], [-0.62, 0.78, 302.5]], material: "rustedZinc", tint: 0xa58a7c },
  ],
  // 77: stone slabs on both sides of the ridge, rusty sheets along the eaves.
  BATIMENT0000000216586913: [
    { inside: [[0.855, 0.52, 95.7], [-0.855, -0.52, -102]], material: "tiles", tint: SCHIST },
    { material: "rustedZinc", tint: 0xb9a49c },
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
  // 94: stone slabs, rust on the low part, the southern eave and the east corner.
  BATIMENT0000000216586906: [
    { inside: [[-0.52, 0.855, -80.6]], material: "rustedZinc", tint: 0xb5a294 },
    { inside: [[0.52, -0.855, 83.6], [-0.855, -0.52, -100.8]], material: "rustedZinc", tint: 0xa99a8a },
    { inside: [[0.855, 0.52, 104.3]], material: "rustedZinc", tint: 0xb5a294 },
    { material: "tiles", tint: SCHIST },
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

export function addReconstructedRoof(roof, material, shade, fascia, timber, uv, purlins = false, stepWall = null, ctx = null, fid = null) {
  const { batches } = getBuildingContext(ctx);
  const toWorld = (points, index) => [points[index], points[index + 2], points[index + 1]];
  const down = ([x, y, z]) => [x, y - 0.12, z];
  const undersideBatch = batches[material];
  const runs = roof.materialRuns ?? [];
  let runIndex = 0;
  const soffit = soffitShade(timber);
  for (let i = 0; i < roof.mesh.length; i += 9) {
    if (runs[runIndex]?.[0] === i / 9) runIndex++;
    // Tiles were stored as slate: a roof known to be tiled takes its measured tint everywhere.
    const run = material === "tiles" ? null : runs[runIndex];
    const batch = run ? batches[run[1]] : undersideBatch;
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
        topTri(sheet, ...piece, tint ?? own, piece.map(uv));
      }
    }
    // Keep the projecting roof visible from below at ground level.
    const underside = [down(a), down(b), down(c)];
    const cross = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    if (cross > 0) underside.reverse();
    batches.timber.tri(...underside, soffit, underside.map(uv));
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
// below, not boarded. 129: the ochre wall of the tall volume above the porch roof (UvUQ2PsK, b4DaA_LM).
export const renderedStepWalls = new Set(["BATIMENT0000000216583835", "BATIMENT0000000216583896"]);
export const carpentryWorkshopId = "BATIMENT0000002008963796";

export function carpentryWorkshopRoof(footprint) {
  // PCRS eaves in the workshop's local frame. The four heights are fits to
  // separate groups of IGN building returns, away from stacked materials.
  const east = new T.Vector2(0.9375, 0.348).normalize();
  const local = ([x, z]) => [(x - 20) * east.x + (z - 36) * east.y, (z - 36) * east.x - (x - 20) * east.y];
  const world = (u, v, y) => [20 + u * east.x - v * east.y, 36 + u * east.y + v * east.x, y];
  const lower = {
    limits: [-14.47, 3.25, -11.94, 2.76],
    west: (u, v) => 53.8691 + 0.296546 * u + 0.005245 * v,
    east: (u, v) => 51.34606 - 0.29824 * u - 0.001741 * v,
    ridge: (v) => (51.34606 - 53.8691 - (0.005245 + 0.001741) * v) / (0.296546 + 0.29824),
    shade: 0x969d9e,
  };
  const taller = {
    limits: [2.44, 18.23, -12.03, 8.62],
    west: (u, v) => 51.23316 + 0.354302 * u + 0.006136 * v,
    east: (u, v) => 58.69713 - 0.357267 * u - 0.007594 * v,
    ridge: (v) => (58.69713 - 51.23316 - (0.006136 + 0.007594) * v) / (0.354302 + 0.357267),
    shade: 0x717a7f,
  };
  const height = (wing, u, v) => Math.min(wing.west(u, v), wing.east(u, v));
  const mesh = [];
  const eaves = [];
  const materialRuns = [];
  const trim = [];
  for (const wing of [lower, taller]) {
    const [u0, u1, v0, v1] = wing.limits;
    const point = (u, v) => world(u, v, height(wing, u, v));
    const a = point(u0, v0);
    const b = point(wing.ridge(v0), v0);
    const c = point(u1, v0);
    const d = point(u0, v1);
    const e = point(wing.ridge(v1), v1);
    const f = point(u1, v1);
    trim.push({
      gable: [d, e, f].map(([x, z, y]) => [x, y, z]),
      gutters: [
        [a, d],
        [c, f],
      ].map((edge) => edge.map(([x, z, y]) => [x, y, z])),
    });
    materialRuns.push([mesh.length / 9, "zinc", wing.shade]);
    mesh.push(...a, ...b, ...e, ...a, ...e, ...d, ...b, ...c, ...f, ...b, ...f, ...e);
    for (const [p, q] of [
      [a, b],
      [b, c],
      [c, f],
      [f, e],
      [e, d],
      [d, a],
    ]) {
      eaves.push(...p, ...q);
    }
  }
  // Split both gable wall profiles at each measured ridge and keep the
  // change of height at the shared wall instead of interpolating across it.
  const wallRoof = (wing, [u, v]) => height(wing, u, v) - 0.075;
  const joins = footprint.map((p, i) => {
    const a = local(p);
    const b = local(footprint[(i + 1) % footprint.length]);
    const at = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
    const split = (2.82 - a[0]) / (b[0] - a[0]);
    const wings = i === 2 ? [[0, split, taller], [split, 1, lower]] : [[0, 1, i < 2 || i >= 5 ? taller : lower]];
    return wings.flatMap(([start, end, wing]) => {
      const delta = (t) => {
        const [u, v] = at(t);
        return u - wing.ridge(v);
      };
      const da = delta(start);
      const db = delta(end);
      const cut = mix(start, end, da / (da - db));
      const cuts = da * db < 0 ? [start, cut, end] : [start, end];
      const top = (t) => wallRoof(wing, at(t));
      return cuts.slice(1).map((t, j) => [cuts[j], t, top(cuts[j]), top(t)]);
    });
  });
  const back = local(footprint[2]);
  const front = local(footprint[5]);
  const rearCorner = local(footprint[3]);
  const atJoin = (v) => mix(front[0], taller.limits[0] + 0.28, (front[1] - v) / (front[1] - back[1]));
  const joinAt = (v, wing) => world(atJoin(v), v, height(wing, atJoin(v), v) - 0.07);
  // This short section of cladding is exposed above the leaner west wing.
  // The lower roof extends under the taller roof overhang at the join.
  const rear = Math.max(rearCorner[1], lower.limits[2] + 0.2);
  const step = [joinAt(rear, lower), joinAt(front[1], lower), joinAt(front[1], taller), joinAt(rear, taller)];
  const steps = [step];
  const rings = [footprint.map(([x, z], i) => [x, z, joins[i][0][2]])];
  return { rings, joins, mesh, eaves, steps, materialRuns, trim, minHeight: 49.62, maxHeight: 55.0, material: "zinc", color: 0x858e93 };
}

export const reconstructedFacades = {
  // Building 2: hHiPD7 / e5RyDr / acqEMY (2024) show grey-white roughcast under dark timber, not rubble.
  BATIMENT0000000216583855: { stone: 0xb6aa95, wall: 0xddd5c3, wood: 0x7d5140, masonry: false, split: (e) => (e.normal[1] > 0.62 ? 82.3 : 81.3) },
  BATIMENT0000000216583854: { stone: 0xbdb09a, wall: 0xddd5c3, wood: 0x7d5140, masonry: false, split: 78.3 },
  BATIMENT0000000216583933: { stone: 0x9b9282, wood: 0x847461, masonry: true, split: -15.76 },
  // 145 (NyFLvc, fjIb4o): render up to the eaves, boards only above the top-floor windows.
  BATIMENT0000000216586889: { wall: 0xe7d7bc, wood: 0x90503a, masonry: false, split: 89.0 },
};

// Chimneys and vents identified in the panoramas and classified LiDAR.
export const reconstructedRoofFixtures = {
  // 6: rendered stack by the ridge, steel flue on the slope of the car port (PCRS, kfnzgX).
  BATIMENT0000000216583892: [[36.95, 120.0, 41.7, 42.95, 0.6, "plaster", 0xa79788], [35.1, 118.25, 40.7, 42.9, 0.3, "zinc", 0x8c9089]],
  [carpentryWorkshopId]: [[13.8, 29.7, 51.44, 52.02, 0.33, "zinc", 0x8c9089]],
  BATIMENT0000000216586890: [
    [-117.38, -124.17, 90.86, 92.43, 0.62, "plaster", 0xa3a19a],
    [-118.34, -129.3, 91.62, 92.73, 0.53, "plaster", 0x9b9993],
  ],
  BATIMENT0000000216586889: [[-118.34, -129.3, 91.62, 92.73, 0.53, "plaster", 0x9b9993]],
  BATIMENT0000000216583911: [
    [-81.5, 282.6, -11.42, -9.08, 0.46, "plaster", 0xb0a595],
    [-75.94, 277.22, -10.58, -8.86, 0.56, "plaster", 0xb0a595],
  ],
};

export function addReconstructedFacadeDetails(fid, e, i, low, height, timber, spans, _ctx = null) {
  if (fid === "BATIMENT0000000216583855") {
    // South front (edges 20-21, e5RyDr): long first-floor balcony with pierced balusters and flower
    // boxes, double windows behind it; porch with a glazed veranda and a pierced rail at the
    // south-west entrance (edge 0, hHiPD7).
    if (i === 0) {
      const carved = (addReconstructedFacadeDetails.carved ??= piercedBaluster());
      fittedBalcony(e, e.len * 0.5, low + 0.75, e.len * 0.9, 1.6, 0x5a3f2c, carved);
      for (const f of [0.3, 0.7]) openGlazing(e, e.len * f, low + 1.95, 0.85, 1.8, 0x6b4a33, true);
      for (const f of [0.05, 0.5, 0.95]) fixtureBox(e, "timber", e.len * f, low + 1.85, 1.55, 0.12, 2.2, 0.12, 0x5a3f2c);
      slateCanopy(e, 0.1, e.len - 0.1, low + 3.35, low + 2.95, 1.7);
    }
    if (i === 20) chalet2LeanTo(e);
    if ([0, 6, 18].includes(i)) {
      const wide = i === 6;
      const doorHeight = wide ? 2.33 : 1.92;
      fixtureBox(
        e,
        "timber",
        e.len * 0.55,
        low + doorHeight * 0.5,
        0.065,
        Math.min(wide ? 2.08 : 1.02, e.len * 0.63),
        doorHeight,
        0.14,
        0x715944
      );
      if (wide) fixtureBox(e, "timber", e.len * 0.28, low + 3.18, 0.069, 0.53, 0.53, 0.11, 0x4d4339);
    }
    return true;
  }
  if (fid === "BATIMENT0000000216583854") {
    // 119 is the narrow south front of the chalet 2 (e5RyDr, hHiPD7): glazed veranda at ground level
    // under a long first-floor balcony with pierced (club-shaped) balusters and flower boxes.
    if (i === 2) {
      chalet2Front();
      chalet2Bank();
    }
    return true;
  }
  if (fid === "BATIMENT0000000216583936") {
    if (i === 0) {
      fixtureBox(e, "timber", e.len * 0.53, low + 1.01, 0.068, e.len * 0.68, 2.02, 0.13, 0x715845);
      fixtureBox(e, "timber", e.len * 0.53, low + 1.01, 0.144, 0.045, 2.02, 0.028, 0x514438);
    }
    return true;
  }
  if (fid === "BATIMENT0000000216586890" && e.normal[1] < -0.85) {
    if (i === 2) fixtureBox(e, "timber", e.len * 0.18, height - 0.69, 0.082, 0.67, 0.27, 0.1, 0x51443a);
    return true;
  }
  if (fid === "BATIMENT0000000216586893" && e.normal[1] < -0.9) {
    if (i === 6) fixtureBox(e, "timber", e.len * 0.6, low + 1.32, 0.068, 1.56, 2.64, 0.12, 0x625a4e);
    if (i === 7) fixtureBox(e, "timber", e.len * 0.5, height - 0.73, 0.067, 0.52, 0.42, 0.1, 0x4b463f);
    return true;
  }
  if (fid === "BATIMENT0000000216586898" && i === 10) {
    const w = e.len * 0.5;
    const y = low + 3.4;
    const span = e.len * 0.83;
    const depth = 1.54;
    fixtureBox(e, "plaster", w, y - 0.1, depth * 0.5, span, 0.24, depth, 0xbab4a7);
    fixtureBox(e, "iron", w, y + 0.82, depth, span, 0.065, 0.08, 0x8c8c82);
    fixtureBox(e, "iron", w, y + 0.31, depth, span, 0.045, 0.058, 0x8c8c82);
    for (const f of [-0.47, -0.24, 0, 0.24, 0.47]) {
      fixtureBox(e, "iron", w + span * f, y + 0.43, depth, 0.052, 0.87, 0.056, 0x8c8c82);
    }
    for (const f of [-0.43, 0.43]) {
      fixtureBox(e, "plaster", w + span * f, (y + low) * 0.5, depth * 0.89, 0.22, y - low, 0.24, 0xbab4a7);
      windowFrame(e, w + span * f * 0.63, y + 1.07, 0.81, 1.51, timber, true);
    }
    if (height - y > 3.35) {
      balcony(e, w, y + 2.4, span * 0.81, timber);
      windowFrame(e, w, y + 3.12, 0.91, 1.35, timber, false);
    }
    return true;
  }
  return false;
}

/** Roof of 122: two plain gables, the main one well over the front wall, the lower one over garage and carport. */
/** 105: the LiDAR mesh cut the big gable askew where the small front gable passes under it. */
function rebuildTwinGables(scan) {
  // Planes of both roofs fitted on the LiDAR; t along the front, w inwards from its south-west corner.
  const at = (t, w) => [-146.4 + 0.6716 * t + 0.7409 * w, 188 + 0.7409 * t - 0.6716 * w];
  const front = (x, z) => Math.min(0.4741 + 0.3212 * (x + 138) + 0.3479 * (z - 187), -0.9997 - 0.3226 * (x + 138) - 0.3376 * (z - 187));
  const main = (x, z) => Math.min(2.3258 + 0.3075 * (x + 138) + 0.3381 * (z - 187), 3.0616 - 0.3093 * (x + 138) - 0.3427 * (z - 187));
  const gable = (height, t0, ridge, t1, w0, w1) => {
    const p = (t, w) => {
      const [x, z] = at(t, w);
      return [x, z, height(x, z)];
    };
    const [a, b, c, d, e, f] = [p(t0, w0), p(ridge, w0), p(t1, w0), p(t1, w1), p(ridge, w1), p(t0, w1)];
    return [a, b, e, a, e, f, b, c, d, b, d, e].flat();
  };
  scan.mesh = [...gable(front, -0.7, 3.42, 7.4, -0.7, 4.17), ...gable(main, -0.9, 5.66, 12, 2.45, 13.2)];
  scan.fill = [];
  scan.overhang = true;
  // Gable end of the big roof above the small one.
  scan.steps = [[0.1, 3.42], [3.42, 5.66], [5.66, 6.5]].map(([t0, t1]) => {
    const [a, b] = [at(t0, 4.15), at(t1, 4.15)];
    return [[...a, main(...a)], [...b, main(...b)], [...b, front(...b)], [...a, front(...a)]];
  });
}

/**
 * 173: its sheets run up to the wall of 78, under the eave of the big roof (C7anFV, PCRS). The survey stopped them
 * at that eave, closed the gap with boards in the void and gave the shed a strip of the upper roof.
 */
function carryShedRoof(scan) {
  const plane = (x, z) => [x, z, 70.4051 + 0.3018 * (x - 96) + 0.1809 * (z + 22)];
  const north = plane(101.0, -22.93), street = plane(97.7, -17.15), low = plane(92.21, -23.82), corner = plane(94.7, -27.09), end = plane(91.69, -22.5);
  scan.mesh = [low, north, corner, street, low, end, low, street, north].flat();
  scan.steps = [];
}

/**
 * 78 and 150 share one plane and one row of sheets on the PCRS, with a single eave over the shed 173, 0.9 m beyond
 * the survey. The new pieces share the vertices of the old edge; 150 keeps them for the height of its walls.
 */
function carryRoofOver150(scan, annexRoof) {
  const street = [95.6, -17.1, 72.4], eave = [99.46, -23.95, 72.46], back = [101.63, -27.8, 72.5];
  const [a, b, c, d, e] = [[96.38, -16.87, 72.72], [100.49, -23.45, 72.84], [103.49, -21.74, 74.16], [104.1, -22.71, 74.18], [105.83, -25.44, 74.24]];
  const annex = [back, eave, b, back, b, c, back, c, d, back, d, e].flat();
  scan.mesh = [...scan.mesh, ...street, ...a, ...b, ...street, ...b, ...eave, ...annex];
  Object.assign(annexRoof, { mesh: annex, eaves: [], drawnWith: "BATIMENT0000000216586907" });
}

export function repairRoofScans(scans, roofs) {
  if (scans?.BATIMENT0000000216586910) carryShedRoof(scans.BATIMENT0000000216586910);
  if (scans?.BATIMENT0000000216586907 && roofs?.BATIMENT0000000216586908) {
    carryRoofOver150(scans.BATIMENT0000000216586907, roofs.BATIMENT0000000216586908);
  }
  if (scans?.BATIMENT0000002331805702) rebuildTwinGables(scans.BATIMENT0000002331805702);
  const scan = scans?.BATIMENT0000000216583866;
  if (!scan) return;
  // The LiDAR mesh mixed both roofs at their common corner and raised a wing above the garage. Outlines
  // from the Savoie PCRS 5 cm, planes from the LiDAR; the ridges are where the two planes meet.
  const gable = (planes, corners) => {
    const [nw, rn, ne, se, rs, sw] = corners.map(([x, z]) => [x, z, Math.min(...planes.map(([h, a, b]) => h + a * (x - 170) + b * (z - 40)))]);
    return [nw, rn, rs, nw, rs, sw, rn, ne, se, rn, se, rs].flat();
  };
  scan.mesh = [
    ...gable([[70.2216, 0.4137, 0.178], [70.5621, -0.4162, -0.1809]],
      [[165.55, 34.6], [171.6, 37.2], [178.05, 39.95], [174.05, 49.2], [167.6, 46.45], [161.55, 43.85]]),
    ...gable([[67.9677, 0.4487, 0.1836], [66.4593, -0.4296, -0.2166]],
      [[166.4, 32.0], [171.029, 33.972], [175.2, 35.75], [173.65, 39.35], [169.403, 37.54], [164.85, 35.6]]),
  ];
  scan.fill = [];
  scan.overhang = true;
  scan.steps = [
    [[165.8, 35.98, 67.72], [169.4, 37.55, 69.54], [169.4, 37.55, 67.24], [165.8, 35.98, 65.3]],
    [[169.4, 37.55, 69.54], [171.14, 38.31, 70.39], [171.14, 38.31, 66.33], [169.4, 37.55, 67.24]],
  ];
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
  roof.mesh = [...roof.mesh, ...south, ...out(south), ...out(north), ...south, ...out(north), ...north];
  // Rafters show over the entrance only; under the verges, the ends of the purlins.
  const [x] = out(south);
  roof.overhang = (a, b, level) => !level || Math.max(a[0], b[0]) > x - 0.05 && Math.min(a[1], b[1]) < 58.6;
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
  if (roofs?.BATIMENT0000000216583896?.mesh) carryPorchRoof(roofs.BATIMENT0000000216583896);
  const r29 = roofs?.BATIMENT0000000216583852;
  if (r29) {
    if (r29.mesh?.length === 52 * 9) {
      const replacement = [
        -54.3745, -12.2, 70.0018, -58.4, -12.2, 71.568, -58.6423, -10.8187, 71.7662,
        -58.6423, -10.8187, 71.7662, -58.9, -9.35, 71.977, -57.9, -8.7, 71.6368,
        -58.9, -9.35, 71.977, -58.25, -7.6, 71.8558, -57.9, -8.7, 71.6368,
        -58.25, -7.6, 71.8558, -55.8808, -7.6, 70.934, -56.4, -9.1, 71.0231,
        -58.25, -7.6, 71.8558, -56.4, -9.1, 71.0231, -57.9, -8.7, 71.6368,
      ];
      r29.mesh = [...r29.mesh.slice(0, 18 * 9), ...replacement, ...r29.mesh.slice(26 * 9)];
    }
    if (r29.wallJoins?.[0]?.length > 20) {
      r29.wallJoins[0][17] = [[0, 1, 69.9379, 71.7901]];
      r29.wallJoins[0][18] = [[0, 1, 71.7901, 71.6368]];
      r29.wallJoins[0][19] = [[0, 1, 71.6368, 71.0231]];
      r29.wallJoins[0][20] = [
        [0, 0.5769, 71.0231, 70.934],
        [0.5769, 0.585, 70.934, 66.245],
        [0.585, 1.0, 66.245, 66.2225],
      ];
    }
    if (r29.eaves?.length >= 96 * 6) {
      r29.eaves = [
        ...r29.eaves.slice(0, 76 * 6),
        ...r29.eaves.slice(86 * 6, 87 * 6),
        -52.888, -12.2, 69.42, -54.3745, -12.2, 70.0018,
        -54.3745, -12.2, 70.0018, -58.6423, -10.8187, 71.7662,
        -58.6423, -10.8187, 71.7662, -57.9, -8.7, 71.6368,
        -57.9, -8.7, 71.6368, -56.4, -9.1, 71.0231,
        -56.4, -9.1, 71.0231, -55.8808, -7.6, 70.934,
        -55.8808, -7.6, 70.934, -58.25, -7.6, 71.8558,
        -55.065, -6.62, 66.095, -55.405, -7.6, 66.062,
        -55.405, -7.6, 66.062, -55.8808, -7.6, 66.245,
      ];
    }
    if (r29.steps?.length >= 38) {
      r29.steps = [
        ...r29.steps.slice(0, 11),
        ...r29.steps.slice(19, 21),
        ...r29.steps.slice(26),
        [
          [-58.9, -9.35, 71.333],
          [-58.25, -7.6, 71.375],
          [-58.25, -7.6, 71.8558],
          [-58.9, -9.35, 71.977],
        ],
        [
          [-58.25, -7.6, 67.161],
          [-57.4, -7.6, 66.832],
          [-57.4, -7.6, 71.525],
          [-58.25, -7.6, 71.8558],
        ],
        [
          [-57.4, -7.6, 66.832],
          [-55.8808, -7.6, 66.245],
          [-55.8808, -7.6, 70.934],
          [-57.4, -7.6, 71.525],
        ],
      ];
    }
  }

  const r27 = roofs?.BATIMENT0000000216583836;
  if (r27) {
    if (r27.mesh?.length === 12 * 9) {
      const cleanMesh = [];
      for (let t = 0; t < 12; t++) {
        if (t === 1 || t === 6) continue;
        cleanMesh.push(...r27.mesh.slice(t * 9, (t + 1) * 9));
      }
      r27.mesh = cleanMesh;
    }
    if (r27.eaves?.length === 13 * 6) {
      r27.eaves = [
        ...r27.eaves.slice(0, 2 * 6),
        -100.402, 326.477, -22.072, -104.636, 325.729, -22.075,
        ...r27.eaves.slice(4 * 6, 6 * 6),
        -104.037, 330.986, -21.63, -103.575, 331.075, -21.63,
        ...r27.eaves.slice(8 * 6),
      ];
    }
    if (r27.wallJoins?.[0]?.length >= 21) {
      r27.wallJoins[0][19] = [[0, 1, -24.35, -24.42]];
      r27.wallJoins[0][20] = [[0, 1, -24.42, -24.54]];
    }
  }

  const r126 = roofs?.BATIMENT0000000216583881;
  if (r126) {
    if (r126.mesh?.length >= 30 * 9) {
      r126.mesh[29 * 9 + 8] = 54.2;
    }
    if (r126.wallJoins?.[0]?.[6]?.length >= 3) {
      r126.wallJoins[0][6][2] = [0.4627, 1.0, 54.2, 53.452];
    }
    if (r126.eaves?.length >= 45 * 6) {
      const replaceEave = (idx, seg) => {
        for (let k = 0; k < 6; k++) r126.eaves[idx * 6 + k] = seg[k];
      };
      replaceEave(32, [-87.1, 65.903, 54.41, -84.8, 66.2, 54.41]);
      replaceEave(33, [-84.8, 66.2, 54.41, -85.236, 69.885, 52.928]);
      replaceEave(34, [-87.1, 65.903, 55.587, -82.4, 63.764, 57.12]);
      r126.eaves[43 * 6 + 5] = 54.2;
      r126.eaves[44 * 6 + 2] = 54.2;
      r126.eaves.splice(37 * 6, 6);
    }
    if (r126.steps?.length >= 16) {
      r126.steps[9] = [
        [-85.27, 70.15, 52.928],
        [-83.44, 70.13, 52.922],
        [-83.44, 70.13, 47.948],
        [-85.27, 70.15, 47.9],
      ];
      r126.steps[12] = [
        [-82.313, 63.767, 55.493],
        [-75.274, 63.951, 54.2],
        [-75.274, 63.951, 54.744],
        [-82.313, 63.767, 57.152],
      ];
      r126.steps[15] = [
        [-87.1, 65.903, 54.41],
        [-82.4, 63.764, 55.49],
        [-82.4, 63.764, 57.12],
        [-87.1, 65.903, 55.587],
      ];
      r126.steps = r126.steps.filter((_, idx) => idx !== 10 && idx !== 11 && idx !== 13);
    }
  }

  const r6881 = roofs?.BATIMENT0000000216586881;
  if (r6881) {
    if (r6881.mesh?.length) {
      const clean = [];
      for (let i = 0; i < r6881.mesh.length; i += 9) {
        const ys = [r6881.mesh[i + 2], r6881.mesh[i + 5], r6881.mesh[i + 8]];
        const xs = [r6881.mesh[i], r6881.mesh[i + 3], r6881.mesh[i + 6]];
        const zs = [r6881.mesh[i + 1], r6881.mesh[i + 4], r6881.mesh[i + 7]];
        if (Math.max(...ys) < 70.0 && Math.max(...xs) < -125.0 && Math.max(...zs) < -40.3) continue;
        clean.push(...r6881.mesh.slice(i, i + 9));
      }
      clean.push(
        -124.3, -42.24, 74.3, -125.29, -40.75, 74.37, -123.7, -41.0, 73.89,
        -124.3, -42.24, 74.3, -123.7, -41.0, 73.89, -123.22, -41.69, 73.85
      );
      r6881.mesh = clean;
    }
    if (r6881.eaves?.length) {
      const cleanEaves = [];
      const nearPt = (x, z, tx, tz) => Math.abs(x - tx) < 0.08 && Math.abs(z - tz) < 0.08;
      for (let i = 0; i < r6881.eaves.length; i += 6) {
        const y0 = r6881.eaves[i + 2], y1 = r6881.eaves[i + 5];
        const x0 = r6881.eaves[i], x1 = r6881.eaves[i + 3];
        const z0 = r6881.eaves[i + 1], z1 = r6881.eaves[i + 4];
        if (Math.max(y0, y1) < 70.0 && Math.max(x0, x1) < -125.0 && Math.max(z0, z1) < -40.3) continue;
        if (nearPt(x0, z0, -124.3, -42.24) || nearPt(x1, z1, -124.3, -42.24) || nearPt(x0, z0, -123.22, -41.69) || nearPt(x1, z1, -123.22, -41.69)) continue;
        cleanEaves.push(...r6881.eaves.slice(i, i + 6));
      }
      cleanEaves.push(-125.29, -40.75, 74.37, -123.7, -41.0, 73.89);
      r6881.eaves = cleanEaves;
    }
  }
}
