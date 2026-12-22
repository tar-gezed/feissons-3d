import { color } from "../core/utils.js";
import { beam } from "./primitives.js";
import { roofHeightAt } from "./roofs.js";

/**
 * Real roof overhangs. The LiDAR roofs stop 0.3-0.4 m outside the mapped walls; on the Savoie PCRS 5 cm
 * orthophoto many of them run 0.8-1.4 m further. Each entry holds the outline of the modelled roof
 * [x0, z0, x1, z1, ...] and, per outline edge, how far the photographed edge lies outside it (metres).
 * Opposite edges are averaged: the photograph shifts a whole roof sideways with its height.
 */
const measuredEaves = {
  // 129: gable over the south balconies (PCRS, qFhOdK)
  BATIMENT0000000216583896: [[-37.15, 24.46, -51.02, 32.41, -53.45, 28.47, -56.39, 23.74, -49.09, 19.56, -42.22, 15.62], [0.5, 0, 0, 0, 0, 0]],
  // 99: gable over the balconies, Street View
  BATIMENT0000000334738925: [[179.93, 6.99, 180.62, 5.23, 193.66, 10.03, 191.06, 16.81, 188.93, 16.0, 184.87, 24.92, 171.63, 19.44, 175.99, 7.42, 179.58, 8.56], [0, 0, 0, 0, 0.4, 0.7, 0.4, 0, 0]],
  // 8
  BATIMENT0000000216583910: [[-20.84, 99.63, -33.05, 102.2, -33.65, 96.59, -32.44, 96.29, -33.15, 89.48, -24.85, 87.67, -22.31, 88.83], [0.9, 0, 0, 0, 0.5, 0, 0.8]],
  // 11
  BATIMENT0000000216583927: [[9.08, 180.56, 7.52, 189.45, -1.97, 187.94, -0.56, 179.03], [0, 0.6, 0.5, 0]],
  // 13
  BATIMENT0000000216586876: [[-130.14, -91.51, -119.99, -88.86, -120.17, -88.64, -120.54, -88.74, -121.78, -83.66, -121.98, -83.6, -121.44, -83.43, -121.4, -83.14, -130.97, -86.06], [0.7, 0, 0, 0, 0, 0, 0, 0, 0.8]],
  // 142
  BATIMENT0000000216586875: [[-114.69, -80.93, -122.4, -83.47, -122.23, -83.68, -121.86, -83.56, -120.62, -88.64, -120.45, -88.59, -120.96, -88.85, -121.01, -89.14, -113.31, -87.01], [0, 0, 0, 0, 0, 0, 0, 0.7, 0.6]],
  // 70
  BATIMENT0000000216586886: [[-179.42, -73.4, -170.28, -70.73, -172.77, -62.0, -178.63, -63.79, -178.58, -67.88, -180.94, -68.47], [0.9, 1.0, 0.6, 0, 0, 1.0]],
  // 20
  BATIMENT0000000216586903: [[222.51, -128.62, 219.19, -124.84, 214.99, -128.47, 218.37, -132.31], [0.5, 0.5, 0.5, 0.5]],
  // 22
  BATIMENT0000000216586926: [[70.8, -33.51, 70.53, -33.31, 70.06, -33.6, 70.14, -33.41, 66.54, -28.01, 68.44, -26.91, 68.45, -26.7, 68.75, -27.17, 69.06, -27.12, 65.26, -21.76, 48.65, -30.95, 49.69, -33.46, 51.17, -32.72, 56.77, -40.42], [0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.4, 0, 0, 0.7, 0.5]],
  // 26
  BATIMENT0000000216583834: [[-170.09, 201.02, -164.35, 196.8, -159.31, 203.18, -165.08, 207.36], [0, 0.8, 0, 0]],
  // 31
  BATIMENT0000000216583861: [[203.7, 115.05, 210.13, 128.85, 201.79, 132.85, 195.66, 118.95], [1.0, 0.6, 1.1, 0.6]],
  // 32
  BATIMENT0000000216583863: [[7.92, 47.39, 7.8, 56.41, -2.11, 56.21, -2.11, 47.42], [1.0, 0.9, 1.0, 0.9]],
  // 34
  BATIMENT0000000216583873: [[43.7, 43.19, 43.39, 43.65, 43.59, 43.56, 47.04, 45.55, 47.24, 45.23, 54.63, 49.78, 52.22, 53.46, 51.13, 52.77, 48.13, 57.56, 38.06, 51.63, 43.53, 42.95], [0, 0, 0, 0, 0.7, 1.2, 0, 1.2, 0.8, 1.2, 0]],
  // 54
  BATIMENT0000000216586929: [[56.35, -77.55, 55.39, -67.78, 49.88, -68.2, 49.98, -69.52, 49.88, -69.41, 49.89, -69.53, 43.97, -70.12, 44.83, -78.71, 50.67, -78.05, 50.69, -78.17, 50.73, -78.04], [0.7, 0.7, 0, 0, 0, 0.7, 0.7, 0.7, 0, 0, 0.7]],
  // 51
  BATIMENT0000000216586918: [[-80.67, -142.9, -77.78, -143.87, -78.43, -138.14, -80.11, -138.03, -79.73, -134.67, -75.06, -135.08, -75.18, -127.56, -92.16, -127.86, -94.29, -145.83, -87.73, -147.13, -87.7, -147.01, -81.46, -148.12], [0, 0, 0, 0, 0, 0, 0.4, 0.4, 0.4, 0, 0.4, 0]],
  // 55: deep verge over the garage doors (55:0, 55:1)
  BATIMENT0000000295082921: [[-8.59, 190.4, -16.36, 192.34, -16.66, 188.96, -22.52, 189.65, -24.19, 181.77, -22.06, 181.38, -23.85, 176.61, -13.19, 174.21], [0.3, 0, 0.3, 0, 0, 0.5, 0.9, 0.5]],
  // 61
  BATIMENT0000000216583871: [[-47.33, 76.47, -24.29, 76.9, -23.44, 84.08, -35.35, 84.94, -35.45, 84.22, -46.07, 84.51, -48.58, 84.39], [0.5, 0, 0.6, 0, 0.6, 0, 0]],
  // 76
  BATIMENT0000000216583893: [[105.82, 97.05, 113.43, 99.65, 110.02, 108.87, 95.25, 103.54, 99.45, 91.58, 106.82, 94.15], [0.7, 0.9, 0.6, 0.9, 0, 0]],
  // 77
  BATIMENT0000000216586913: [[132.89, -38.07, 143.0, -31.47, 137.51, -23.23, 127.37, -29.79], [0.9, 0.7, 0.9, 0.7]],
  // 84
  BATIMENT0000000216583869: [[77.21, 223.27, 71.58, 230.68, 65.98, 226.38, 65.18, 227.49, 61.54, 224.6, 68.02, 216.22], [0.7, 0.7, 0, 0.5, 0.8, 0.6]],
  // 88
  BATIMENT0000000216583915: [[155.99, 204.42, 156.1, 204.37, 159.02, 210.89, 149.46, 215.02, 144.39, 203.72, 153.66, 199.48], [0, 0.6, 0, 0.6, 0, 0.6]],
  // 90
  BATIMENT0000000216586870: [[-138.71, -61.53, -133.81, -55.39, -138.37, -51.45, -140.43, -53.89, -143.48, -57.86], [0.5, 0.4, 0, 0, 0.4]],
  // 91
  BATIMENT0000000216586871: [[-311.95, -133.51, -303.67, -133.52, -303.9, -123.75, -304.15, -123.88, -304.15, -124.44, -304.27, -124.27, -308.25, -124.48, -308.23, -125.67, -311.73, -125.67, -311.85, -125.85, -311.83, -125.29, -312.12, -125.17, -311.95, -133.64], [0.7, 0.8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.9, 0]],
  // 97
  BATIMENT0000000216586924: [[-45.42, -93.95, -44.76, -85.37, -55.59, -84.23, -55.49, -84.5, -54.94, -84.57, -55.13, -84.67, -55.43, -88.17, -56.93, -88.17, -57.06, -88.35, -57.02, -87.79, -57.27, -87.67, -57.65, -92.78], [0.6, 0.9, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 1.1]],
  // 109
  BATIMENT0000000012689456: [[-220.2, -154.52, -215.61, -156.87, -212.73, -152.84, -218.03, -149.04], [0, 0.5, 0, 0.4]],
  // 117
  BATIMENT0000000216583832: [[-137.97, 238.27, -136.09, 240.64, -140.8, 245.11, -145.23, 240.18, -140.6, 235.76], [0.7, 0.7, 0, 0.8, 0.7]],
  // 125
  BATIMENT0000000216583877: [[-17.75, 84.46, -11.05, 84.42, -11.06, 84.04, -10.89, 83.91, -10.86, 84.03, -3.5, 83.99, -3.4, 89.86, -2.11, 89.76, -1.75, 94.75, -1.89, 94.89, -6.96, 95.36, -7.05, 94.52, -10.2, 95.19, -10.19, 95.31, -18.89, 95.74, -19.55, 84.12, -17.76, 84.08], [0, 0, 0, 0, 0.7, 1.0, 0, 0.9, 0, 0.7, 0, 0.7, 0, 0.6, 0.3, 0, 0]],
  // 127
  BATIMENT0000000216583884: [[-73.89, 53.79, -73.87, 54.07, -65.07, 53.27, -64.77, 55.27, -62.89, 55.07, -62.64, 55.32, -62.69, 54.87, -62.31, 55.26, -60.01, 62.38, -57.96, 67.47, -65.72, 68.21, -65.42, 69.58, -72.16, 70.14, -74.17, 56.03, -74.23, 53.78], [0, 0, 0, 0, 0, 0, 0, 0.5, 0.5, 0, 0, 0, 0.5, 0, 0]],
  // 132
  BATIMENT0000000216583914: [[-42.5, 221.21, -27.09, 217.97, -25.22, 227.32, -40.64, 230.41, -40.57, 230.13, -40.03, 230.01, -40.22, 229.94, -41.96, 221.36, -42.33, 221.44], [1.0, 0.7, 0.8, 0, 0, 0, 0, 0, 0]],
  // 65
  BATIMENT0000000216583913: [[-42.0, 221.49, -41.88, 221.46, -40.15, 229.98, -39.74, 230.1, -43.34, 230.88, -45.26, 221.89, -41.56, 221.13, -41.63, 221.35], [0, 0, 0, 0.8, 0.8, 1.0, 0, 0]],
  // 134
  BATIMENT0000000216583919: [[-55.59, 137.03, -55.93, 128.5, -45.01, 128.07, -44.64, 136.38], [0.6, 0.8, 0.6, 0.8]],
  // 135
  BATIMENT0000000216583920: [[153.68, 181.15, 149.29, 170.72, 158.82, 166.56, 163.21, 176.87], [1.1, 1.1, 1.1, 1.1]],
  // 137
  BATIMENT0000000216583923: [[59.88, 131.03, 66.52, 135.3, 62.82, 141.07, 56.2, 136.88], [0.9, 0.5, 0.9, 0.5]],
  // 153
  BATIMENT0000000216586927: [[28.06, -77.03, 27.72, -74.63, 26.41, -69.02, 18.4, -70.6, 20.08, -78.58], [0, 1.0, 0.7, 0.4, 0.8]],
  // 159
  BATIMENT0000000216583833: [[-111.16, 237.31, -103.27, 244.0, -101.69, 241.83, -96.25, 245.65, -92.64, 248.52, -95.19, 252.11, -98.71, 254.72, -105.93, 248.88, -108.84, 252.59, -117.43, 245.45], [0.7, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.8]],
  // 164
  BATIMENT0000000216583878: [[127.18, 82.67, 139.35, 87.48, 135.08, 96.89, 123.33, 91.89], [0.7, 0.9, 0.7, 0.9]],
  // 167
  BATIMENT0000000216583900: [[-13.82, 109.41, -16.76, 109.66, -18.17, 98.14, -12.34, 97.33, -11.15, 108.96], [0.9, 1.0, 0.2, 1.1, 0.9]],
  // 169
  BATIMENT0000000216583926: [[-41.8, 48.69, -31.29, 46.31, -29.19, 55.89, -42.18, 58.64, -43.21, 54.89, -40.4, 54.29], [1.1, 0.9, 0.9, 0, 0, 1.0]],
  // 170
  BATIMENT0000000216586873: [[-106.24, -22.99, -105.63, -22.59, -106.84, -20.4, -106.74, -20.34, -106.95, -20.2, -106.85, -20.14, -108.78, -16.9, -116.1, -21.26, -111.6, -28.65, -105.23, -24.92], [0, 0, 0, 0, 0, 0, 0.7, 0.6, 0.8, 0]],
  // 172
  BATIMENT0000000216586904: [[108.41, -32.04, 105.22, -27.45, 93.43, -34.5, 100.85, -48.49, 114.5, -39.45, 109.0, -31.64], [0, 0.8, 0.6, 0.8, 0.6, 0]],
  // 174
  BATIMENT0000000216586911: [[-3.61, -61.21, -3.5, -56.52, -10.1, -56.3, -10.1, -60.88], [0.6, 0.5, 0.6, 0.5]],
};

const TOLERANCE = 0.2;

/** Displacement of an outline point: the intersection of the two moved edges it belongs to. */
function outwardMove(ring, out, x, z) {
  const count = ring.length / 2;
  const near = [];
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const ax = ring[i * 2];
    const az = ring[i * 2 + 1];
    const dx = ring[j * 2] - ax;
    const dz = ring[j * 2 + 1] - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.05) continue;
    const along = ((x - ax) * dx + (z - az) * dz) / len;
    if (along < -TOLERANCE || along > len + TOLERANCE) continue;
    const nx = dz / len;
    const nz = -dx / len;
    if (Math.abs((x - ax) * nx + (z - az) * nz) > TOLERANCE) continue;
    near.push([nx, nz, out[i], len]);
  }
  if (!near.some((e) => e[2] > 0)) return null;
  near.sort((a, b) => b[3] - a[3]);
  const [n1, n2] = [near[0], near.find((e) => Math.abs(e[0] * near[0][0] + e[1] * near[0][1]) < 0.94)];
  if (!n2) {
    const reach = Math.max(...near.map((e) => e[2]));
    return [n1[0] * reach, n1[1] * reach];
  }
  const det = n1[0] * n2[1] - n1[1] * n2[0];
  return [(n1[2] * n2[1] - n2[2] * n1[1]) / det, (n1[0] * n2[2] - n2[0] * n1[2]) / det];
}

/** Moves the outline vertices of `mesh` (x, z, height triples) outwards, each inside its own roof plane. */
function extend(mesh, ring, out) {
  const moved = mesh.slice();
  const heights = new Map();
  const key = (i) => `${mesh[i].toFixed(2)},${mesh[i + 1].toFixed(2)},${mesh[i + 2].toFixed(1)}`;
  for (let i = 0; i < mesh.length; i += 3) {
    const move = outwardMove(ring, out, mesh[i], mesh[i + 1]);
    if (!move) continue;
    moved[i] = mesh[i] + move[0];
    moved[i + 1] = mesh[i + 1] + move[1];
    const t = i - (i % 9);
    const [ax, az, ay, bx, bz, by, cx, cz, cy] = mesh.slice(t, t + 9);
    const det = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
    if (Math.abs(det) < 0.05) continue;
    const gx = ((by - ay) * (cz - az) - (cy - ay) * (bz - az)) / det;
    const gz = ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / det;
    if (Math.hypot(gx, gz) > 1.6) continue;
    const entry = heights.get(key(i)) ?? [0, 0];
    entry[0] += (gx * move[0] + gz * move[1]) * Math.abs(det);
    entry[1] += Math.abs(det);
    heights.set(key(i), entry);
  }
  for (let i = 0; i < mesh.length; i += 3) {
    const entry = heights.get(key(i));
    if (entry) moved[i + 2] = mesh[i + 2] + entry[0] / entry[1];
  }
  return moved;
}

/** Applies the measured overhangs to the reconstructed and scanned roofs, before anything reads them. */
export function extendRoofEaves(reconstructedRoofs, roofScans) {
  for (const [id, [ring, out]] of Object.entries(measuredEaves)) {
    const scan = roofScans[id];
    const roof = scan && !scan.streetModel ? (reconstructedRoofs[id] ?? scan) : reconstructedRoofs[id];
    if (!roof?.mesh) continue;
    roof.mesh = extend(Array.from(roof.mesh), ring, out);
    if (roof.fill) roof.fill = extend(Array.from(roof.fill), ring, out);
    // The fascia follows the mesh outline: the stored eave segments are those of the shorter roof.
    if (roof.eaves) roof.eaves = [];
    roof.overhang ??= true;
  }
}

/** Test for the edges a-b of a roof (outward normal nx, nz) beyond which the roof of another parcel carries on. */
export function roofNeighbours(geo) {
  const ids = new Set([...Object.keys(geo.roofScans), ...Object.keys(geo.reconstructedRoofs)]);
  const boxed = [...ids].map((id) => {
    const scan = geo.roofScans[id];
    return [id, (scan?.streetModel ? null : geo.reconstructedRoofs[id]?.mesh) ?? scan?.mesh];
  }).filter(([, mesh]) => mesh?.length).map(([id, mesh]) => {
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < mesh.length; i += 3) {
      box[0] = Math.min(box[0], mesh[i]);
      box[1] = Math.min(box[1], mesh[i + 1]);
      box[2] = Math.max(box[2], mesh[i]);
      box[3] = Math.max(box[3], mesh[i + 1]);
    }
    return { id, mesh, box };
  });
  return (own, a, b, nx, nz) => [0.2, 0.5, 0.8].filter((t) => {
    const x = a[0] + (b[0] - a[0]) * t + nx * 0.35, z = a[2] + (b[2] - a[2]) * t + nz * 0.35, y = a[1] + (b[1] - a[1]) * t;
    return boxed.some(({ id, mesh, box }) => {
      if (id === own || x < box[0] || z < box[1] || x > box[2] || z > box[3]) return false;
      const h = roofHeightAt(mesh, x, z);
      return h !== null && Math.abs(h - y) < 0.45;
    });
  }).length > 1;
}

/**
 * Carpentry under a deep overhang: rafter tails under the level eaves, purlin ends under the verges and a
 * gutter along the eaves. Only the gutter where the roof barely leaves the wall (`deep` false): beam ends
 * there read as hooks stuck in the wall. `deep` may also tell it edge by edge. `edges` are the outline segments of the finished roof mesh.
 */
export function eaveCarpentry(batches, mesh, edges, timber, gutters, deep, carriesOn) {
  const wood = timber.clone().multiplyScalar(0.8);
  const zinc = color(0x8b8f90);
  for (const [a, b] of edges) {
    const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
    if (run < 1.2) continue;
    const ux = (b[0] - a[0]) / run;
    const uz = (b[2] - a[2]) / run;
    const probe = (side, t, d) => roofHeightAt(mesh, a[0] + ux * t - uz * side * d, a[2] + uz * t + ux * side * d);
    const inner = probe(1, run / 2, 0.25) !== null;
    const outer = probe(-1, run / 2, 0.25) !== null;
    if (inner === outer) continue;
    const side = inner ? 1 : -1;
    if (carriesOn(a, b, uz * side, -ux * side)) continue;
    const level = Math.abs(b[1] - a[1]) < 0.06 * run;
    const shown = typeof deep === "function" ? deep(a, b, level) : deep;
    const spacing = level ? 0.85 : 1.9;
    const count = Math.max(1, Math.round((run - 0.3) / spacing));
    const [width, depth, reach] = level ? [0.09, 0.13, 1.15] : [0.15, 0.2, 1.25];
    for (let k = 0; shown && k <= count; k++) {
      const t = 0.15 + ((run - 0.3) * k) / count;
      const edge = probe(side, t, 0.07);
      const back = probe(side, t, reach);
      if (edge === null || back === null || Math.abs(back - edge) > reach * 1.4) continue;
      const at = (d, y) => [a[0] + ux * t - uz * side * d, y - 0.125 - depth / 2, a[2] + uz * t + ux * side * d];
      beam("timber", at(reach, back), at(0.07, edge), width, wood, false, depth);
    }
    if (level && gutters) {
      const nx = uz * side;
      const nz = -ux * side;
      const lip = (p) => [p[0] + nx * 0.06, p[1] - 0.07, p[2] + nz * 0.06];
      beam("zinc", lip(a), lip(b), 0.07, zinc, true);
    }
  }
}
