// Walls set back under their roofs. BD TOPO draws most footprints along the roof edge, so the walls stood
// flush with the eaves; the panoramas show 0.5 to 1.5 m of overhang everywhere. The roofs that the Savoie
// PCRS found wider than the footprint are extended instead (roofEaves.js).
import { mix } from "../core/utils.js";
import { GREEN_HOUSE } from "./landmarks/greenHouse.js";
import { LANE_CHALET } from "./landmarks/laneChalet.js";
import { VILLARD_ROW } from "./landmarks/villardRow.js";
import { TERRACE_HOUSE } from "./landmarks/terraceHouse.js";
import { roofHeightAt } from "./roofs.js";

const INSET = 0.5;

// Fronts measured on the panoramas: a line [x, z], its direction along the wall and inwards, then for each
// corner of the ring its place along the line and its distance behind it.
const MEASURED = {
  BATIMENT0000000216583840: GREEN_HOUSE,
  BATIMENT0000000216583905: VILLARD_ROW,
  // 78, gable end on the Route du Couvent (view 78:4 crossed with the ends of the balconies).
  BATIMENT0000000216586907: {
    origin: [114.5, -1.8],
    along: [-0.751, -0.66],
    inward: [0.66, -0.751],
    corners: { 5: [0, 1.35], 6: [1.6, 1.35], 7: [3.05, 1.35], 8: [4.8, 1.35], 9: [6.6, 1.35], 10: [8.55, 1.35], 11: [8.6, 1.05], 12: [9.6, 1.05], 13: [14, 1], 14: [18.4, 0.98], 15: [22.9, 0.95] },
  },
  // 173: the covered passage beside 78 runs 4.3 m in from the road; the footprint closed it at 1 m.
  BATIMENT0000000216586910: {
    origin: [0, 0],
    along: [1, 0],
    inward: [0, 1],
    corners: { 0: [92.2, -22.6], 1: [96.3, -18.4], 2: [98.55, -22.0], 3: [99.92, -21.32], 4: [100.7, -22.6], 5: [94.8, -26.5], 6: [92.6, -23.6] },
  },
  // 150: same walls, carried up to the roof it shares with 78.
  BATIMENT0000000216586908: {
    origin: [0, 0],
    along: [1, 0],
    inward: [0, 1],
    corners: { 0: [100.7, -22.6], 1: [102.8, -26.1], 2: [105.9, -24.2], 3: [103.7, -20.9] },
  },
  // 99: the footprint is the roof edge; the front wall stands 2.1 m behind it, a loggia over the arch
  // (views 99:0 and 99:1 crossed).
  BATIMENT0000000334738925: {
    origin: [184.6, 24],
    along: [-0.924, -0.382],
    inward: [0.382, -0.924],
    corners: { 0: [11.9, 2.1], 1: [12.4, 12.1], 7: [0.9, 9.66], 8: [1, 2.1], 9: [6.69, 2.1] },
  },
  // 2 and 119, below the willow: 119 is only a balcony under the roof of 2, and the lean-to stands open,
  // its wall 1.9 m behind the eave (119:0 to 119:2).
  BATIMENT0000000216583854: {
    origin: [0, 0],
    along: [1, 0],
    inward: [0, 1],
    corners: { 1: [266.77, 7.0], 2: [266.9, 7.1], 3: [262.3, 7.12], 4: [262.2, 7.12], 5: [259.9, 7.1], 6: [259.96, 7.05] },
  },
  BATIMENT0000000216583855: {
    origin: [0, 0],
    along: [1, 0],
    inward: [0, 1],
    corners: { 19: [273.23, 4.3], 20: [273.3, 4.62], 21: [267.35, 4.95] },
  },
  // 157: covered terrace at the east end, 2.4 m deep under the roof (157:0, 157:2).
  BATIMENT0000002493159819: {
    origin: [0, 0],
    along: [1, 0],
    inward: [0, 1],
    corners: { 6: [-91.1, 6.62], 7: [-88.22, 0.56] },
  },
  // 105: footprint and LiDAR roof reach 1 m further than the wall of view 105:0.
  BATIMENT0000002331805702: {
    origin: [-146.4, 188.0],
    along: [0.669, 0.743],
    inward: [0.743, -0.669],
    corners: { 1: [0.1, 4.15], 2: [0.15, 1.05], 3: [5.66, 1.05], 4: [6.5, 1.05], 5: [6.5, 4.15], 6: [11.1, 4.15] },
    length: 6.7,
    depth: 1.05,
    // The front walls stop under the small gable, the first four triangles of the mesh.
    low: { edges: [1, 2, 3, 4], size: 36 },
  },
};

// Roofs that the photos show shorter than the survey: the side below `from` along the line is cut back there,
// the sheet staying in its plane.
const TRIMMED = {
  // 35, the old bakery by the road (hBUe91, qesK60, 2024): the west eave stops 1.3 m earlier.
  BATIMENT0000000216583875: { origin: [77.1, -0.5], along: [0.9957, 0.0931], from: 0.95, slope: 0.376 },
};
function trimRoof({ origin, along, from, slope }, roof, ring) {
  const place = (x, z) => (x - origin[0]) * along[0] + (z - origin[1]) * along[1];
  for (const list of [roof.mesh, roof.eaves]) {
    for (let i = 0; i < (list?.length ?? 0); i += 3) {
      const short = from - place(list[i], list[i + 1]);
      if (short <= 0) continue;
      list[i] += along[0] * short;
      list[i + 1] += along[1] * short;
      list[i + 2] += slope * short;
    }
  }
  for (const p of ring) {
    const short = from + 0.1 - place(p[0], p[1]);
    if (short > 0) {
      p[0] += along[0] * short;
      p[1] += along[1] * short;
    }
  }
}

// Buildings enlarged since the BD TOPO survey: the ring and roof traced on the Savoie PCRS (2022-2023).
const REBUILT = {
  // 40: one straight eave over the recess of the east front, a hip on the lane (planes of the LiDAR returns).
  BATIMENT0000000216583903: {
    ring: [[-89.7, 277.2], [-89.1, 281.1], [-92.73, 281.67], [-97.9, 282.5], [-98.1, 274.9], [-93.83, 274.51], [-91.4, 274.3], [-91, 277.4]],
    mesh: [
      [-98.3, 283.3, -9.72], [-92.95, 282.35, -6.82], [-93.2, 278.1, -6.82],
      [-93.2, 278.1, -6.82], [-98.6, 274.4, -9.89], [-98.3, 283.3, -9.72],
      [-88.5, 273.15, -9.62], [-98.6, 274.4, -9.89], [-93.2, 278.1, -6.82],
      [-93.2, 278.1, -6.82], [-87.4, 281.4, -9.8], [-88.5, 273.15, -9.62],
      [-87.4, 281.4, -9.8], [-93.2, 278.1, -6.82], [-92.95, 282.35, -6.82],
    ],
  },
  // 1: its roof covers the plot that the cadastre numbers 161. Walls carried to the real west corner, plain
  // roof with a small hip on the garden (Savoie PCRS, 161:0).
  BATIMENT0000000216583839: {
    ring: [
      [-106.7, 269.2], [-109.5, 273.9], [-115.4, 281.8], [-120.27, 277.44], [-124.7, 273.45], [-123.3, 271.57],
      [-121.9, 269.68], [-120.5, 267.8], [-115.3, 264.3], [-111.9, 266.23],
    ],
    mesh: [
      [-111.3, 265.42, -6.04], [-115.3, 263.15, -8.2], [-121.17, 267.1, -9.31],
      [-111.3, 265.42, -6.04], [-121.17, 267.1, -9.31], [-119.67, 276.64, -6.04],
      [-119.67, 276.64, -6.04], [-121.17, 267.1, -9.31], [-125.62, 273.1, -9.3],
      [-119.67, 276.64, -6.04], [-125.62, 273.1, -9.3], [-122.71, 275.7, -7.46],
      [-119.67, 276.64, -6.04], [-122.71, 275.7, -7.46], [-118.25, 279.7, -7.45],
      [-119.67, 276.64, -6.04], [-118.25, 279.7, -7.45], [-114.94, 282.68, -9.55],
      [-119.67, 276.64, -6.04], [-114.94, 282.68, -9.55], [-108.75, 274.4, -9.55],
      [-119.67, 276.64, -6.04], [-108.75, 274.4, -9.55], [-111.3, 265.42, -6.04],
      [-111.3, 265.42, -6.04], [-108.75, 274.4, -9.55], [-105.41, 268.79, -9.23],
    ],
  },
  // 6 with 5, which is its car port: the footprint took the porch on the lane for a part of the house, 2.4 m too wide.
  // Walls from six panoramas, roofs from the LiDAR planes and the outlines of the PCRS: wing, house, car port, porch,
  // rusty and galvanised sheets of the lean-to.
  BATIMENT0000000216583892: {
    from: "BATIMENT0000000216583891",
    ring: [[43.88, 118.65], [36.2, 113.9], [34.31, 116.96], [29.23, 113.96], [24.85, 119.7], [30.5, 123.19], [31.77, 121.13], [39.42, 125.86]],
    low: { edges: [2, 3, 4, 5], size: 36 },
    // Rafter tails under the porch only; the wing and the car port end in plain boards.
    rafters: (p, q, level) => level && Math.min(p[0], q[0]) > 40,
    runs: [[4, "zinc", 0x5f7185], [8, "zinc", 0x5f7185], [12, "zinc", 0x5b6f76], [14, "zinc", 0x8a9094], [16, "rustedZinc", 0xa06a55], [18, "zinc", 0x9aa09c]],
    mesh: [
      [31.74, 121.11, 39.54], [32.08, 121.32, 39.63], [30.36, 124.1, 39.63],
      [31.74, 121.11, 39.54], [30.36, 124.1, 39.63], [24.07, 120.21, 37.96],
      [31.74, 121.11, 39.54], [24.07, 120.21, 37.96], [29.45, 112.84, 38.12],
      [31.74, 121.11, 39.54], [29.45, 112.84, 38.12], [34.81, 116.15, 39.54],
      [35.68, 112.46, 39.9], [40.36, 115.35, 42.1], [34.54, 124.75, 42.1],
      [35.68, 112.46, 39.9], [34.54, 124.75, 42.1], [29.87, 121.86, 39.9],
      [40.36, 115.35, 42.1], [45.25, 118.38, 39.8], [39.43, 127.78, 39.8],
      [40.36, 115.35, 42.1], [39.43, 127.78, 39.8], [34.54, 124.75, 42.1],
      [36.21, 113.88, 35.65], [34.32, 116.94, 36.33], [29.04, 113.68, 36.33],
      [36.21, 113.88, 35.65], [29.04, 113.68, 36.33], [31.43, 109.83, 35.47],
      [36.21, 113.88, 35.65], [31.43, 109.83, 35.47], [36.95, 113.25, 35.47],
      [36.21, 113.88, 35.65], [36.95, 113.25, 35.47], [36.47, 114.04, 35.65],
      [44.27, 118.06, 36.14], [46.73, 119.59, 35.04], [41.39, 128.22, 35.04],
      [44.27, 118.06, 36.14], [41.39, 128.22, 35.04], [38.93, 126.7, 36.14],
      [24.33, 119.41, 30.36], [27.64, 121.46, 30.36], [25.48, 124.96, 29.66],
      [24.33, 119.41, 30.36], [25.48, 124.96, 29.66], [22.16, 122.91, 29.66],
      [27.64, 121.46, 30.36], [29.0, 122.3, 30.36], [26.84, 125.81, 29.66],
      [27.64, 121.46, 30.36], [26.84, 125.81, 29.66], [25.48, 124.96, 29.66],
    ],
  },
  // 38: the survey gave the south half of the barn to 127, behind it. One tiled roof as far as the step down to the
  // steel sheets of 127 (LiDAR, PCRS); the storey of boards comes out over the lane (hFeHvl, btpzFr).
  BATIMENT0000000216583883: {
    ring: [[-73.9, 54.1], [-74.1, 51.75], [-67.2, 50.99], [-61.95, 50.41], [-61.75, 55.3], [-62.2, 55.35], [-61, 59.35], [-65.3, 59.75], [-73.2, 60.3], [-73.8, 56]],
    runs: [[4, "tiles", 0x9d7763]],
    rafters: false,
    mesh: [
      [-67.3, 50.7, 57.52], [-61.3, 50.02, 55.02], [-60.3, 59.3, 55.18],
      [-67.3, 50.7, 57.52], [-60.3, 59.3, 55.18], [-65.9, 59.95, 57.52],
      [-67.3, 50.7, 57.52], [-65.9, 59.95, 57.52], [-73.85, 60.75, 54.18],
      [-67.3, 50.7, 57.52], [-73.85, 60.75, 54.18], [-74.75, 51.5, 54.4],
    ],
  },
  BATIMENT0000000216583884: {
    ring: [
      [-65.3, 59.75], [-63.1, 59.55], [-61, 59.35], [-60.3, 62.5], [-58.4, 67.2], [-66.09, 67.93], [-65.8, 69.3],
      [-71.8, 69.8], [-72.1, 68.5], [-72.75, 64], [-73.2, 60.3], [-69.2, 60.02],
    ],
    runs: [[8, "zinc", 0xb9c3c9]],
    mesh: [
      [-65.25, 59.7, 55.66], [-60.45, 59.3, 53.6], [-59.56, 62.25, 53.37],
      [-65.25, 59.7, 55.66], [-59.56, 62.25, 53.37], [-64.33, 68.04, 55.74],
      [-64.33, 68.04, 55.74], [-59.56, 62.25, 53.37], [-57.48, 67.39, 52.76],
      [-65.25, 59.7, 55.66], [-65.75, 68.18, 55.11], [-73.98, 60.36, 51.79],
      [-65.25, 59.7, 55.66], [-64.33, 68.04, 55.74], [-65.75, 68.18, 55.11],
      [-65.75, 68.18, 55.11], [-65.46, 69.55, 55.18], [-72.52, 70.14, 52.05],
      [-65.75, 68.18, 55.11], [-72.52, 70.14, 52.05], [-72.87, 68.62, 51.96],
      [-65.75, 68.18, 55.11], [-72.87, 68.62, 51.96], [-73.98, 60.36, 51.79],
    ],
  },
  BATIMENT0000000216583833: TERRACE_HOUSE, // 159
  BATIMENT0000000216583927: LANE_CHALET, // 11
  // 155: the log shed, its gable roof carried 1.2 m over the piles of the road side; new charcoal sheets on the north
  // slope, old grey ones on the south (PCRS, V_IdJH).
  BATIMENT0000002223236623: {
    ring: [[133.2, 186.8], [137.9, 185], [139.6, 189.7], [141.3, 194.4], [136.7, 196.2], [134.93, 191.44]],
    runs: [[2, "zinc", 0x9aa1a1], [4, "zinc", 0x4b5257]],
    rafters: false,
    mesh: [
      [141.78, 194.62, 35.99], [139.8, 189.15, 37.88], [133.78, 191.4, 37.88],
      [133.78, 191.4, 37.88], [135.76, 196.87, 35.99], [141.78, 194.62, 35.99],
      [139.8, 189.15, 37.88], [138.13, 184.51, 36.23], [132.11, 186.76, 36.23],
      [132.11, 186.76, 36.23], [133.78, 191.4, 37.88], [139.8, 189.15, 37.88],
    ],
  },
  // 4: the garage now runs 4 m further south over an open shelter (tD2nWT, taBQjS, 2024).
  BATIMENT0000000216583890: {
    ring: [[-58.5, 48.8], [-56.35, 56.75], [-52.15, 55.75], [-48.25, 54.8], [-50.05, 47.75], [-54.05, 48.2]],
    mesh: [
      [-54.2, 47.55, 55.54], [-51.75, 57.35, 55.5], [-59.45, 48.45, 53.31],
      [-51.75, 57.35, 55.5], [-56.75, 58.45, 53.31], [-59.45, 48.45, 53.31],
      [-54.2, 47.55, 55.54], [-49.05, 46.8, 53.45], [-51.75, 57.35, 55.5],
      [-49.05, 46.8, 53.45], [-46.95, 56.15, 53.5], [-51.75, 57.35, 55.5],
    ],
  },
  // 69: four houses under one number. South house on the road with its turret, its annex, and the white
  // house behind (69:6, 69:7 and 69:11 crossed, roofs from the Savoie PCRS); the north keeps its survey.
  BATIMENT0000000216586879: {
    ring: [
      [-106.3, -86.5], [-105.4, -79.4], [-107.1, -79.17], [-103.47, -53.95], [-98, -54.05], [-97.6, -54.05],
      [-97.2, -54.05], [-96.85, -54.05], [-95.35, -54.05], [-95.35, -57.8], [-90.75, -57.8], [-91.7, -71.9],
      [-95.69, -71.88], [-98.69, -87.72], [-102.69, -87.08],
    ],
    keep: [10, 11, ...Array.from({ length: 20 }, (_, i) => 15 + i)],
    mesh: [
      [-99.4, -52.7, 81.1], [-105.5, -60.4, 78.9], [-99, -61.2, 81.1],
      [-99.4, -52.7, 81.1], [-104.6, -52.95, 79], [-105.5, -60.4, 78.9],
      [-99.4, -52.7, 81.1], [-94.5, -57.4, 79.45], [-94.5, -52.75, 79.45],
      [-99.4, -52.7, 81.1], [-95.5, -57.4, 79.78], [-94.5, -57.4, 79.45],
      [-99.4, -52.7, 81.1], [-95.5, -61.2, 79.86], [-95.5, -57.4, 79.78],
      [-99.4, -52.7, 81.1], [-99, -61.2, 81.1], [-95.5, -61.2, 79.86],
      [-95.6, -57.1, 81.6], [-90, -61.1, 79.35], [-90, -57.1, 79.35],
      [-95.6, -57.1, 81.6], [-95.6, -61.1, 81.62], [-90, -61.1, 79.35],
      [-100.5, -61.1, 83.6], [-90.9, -72.3, 79.75], [-90, -61.1, 79.35],
      [-100.5, -61.1, 83.6], [-101.5, -70.6, 83.8], [-90.9, -72.3, 79.75],
    ],
  },
  // 96 with 21, one house in two BD TOPO pieces: hipped tiles on the street, gable at the back. Walls from
  // 21:0, 21:1 and 110:3 crossed (within 10 cm), roof from the Savoie PCRS.
  BATIMENT0000000216586915: {
    from: "BATIMENT0000000216586917",
    ring: [[-65.3, -65.5], [-72.65, -65.5], [-72.65, -57.15], [-65.3, -57.15]],
    mesh: [
      [-69, -60.8, 79.45], [-73.65, -56.1, 77], [-64.35, -56.1, 77],
      [-69, -60.8, 79.45], [-73.65, -66.5, 77], [-73.65, -56.1, 77],
      [-69, -60.8, 79.45], [-69, -66.5, 79.45], [-73.65, -66.5, 77],
      [-69, -60.8, 79.45], [-64.35, -56.1, 77], [-64.35, -66.5, 77],
      [-69, -60.8, 79.45], [-64.35, -66.5, 77], [-69, -66.5, 79.45],
    ],
  },
};

const inside = (ring, x, z) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit;
  }
  return hit;
};

/** Old wall line -> new one, for the façade details given in absolute coordinates (primitives.js `segment`). */
export const movedWalls = new Map();

/** New places of the corners of a ring whose free sides step back by `depth`, or null if the shape would break. */
function stepBack(ring, free, depth) {
  const n = ring.length;
  const area = ring.reduce((s, p, i) => s + p[0] * ring[(i + 1) % n][1] - ring[(i + 1) % n][0] * p[1], 0);
  const sense = Math.sign(area);
  const lines = ring.map((p, i) => {
    const q = ring[(i + 1) % n];
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    return { p, len, u, n: [-u[1] * sense, u[0] * sense], d: free[i] ? depth : 0 };
  });
  const moved = ring.map((p, i) => {
    const a = lines[(i + n - 1) % n], b = lines[i];
    if (!a.d && !b.d) return [p[0], p[1]];
    const det = a.u[0] * b.u[1] - a.u[1] * b.u[0];
    if (Math.abs(det) < 0.2) {
      const d = Math.max(a.d, b.d), m = a.d > b.d ? a.n : b.n;
      return [p[0] + m[0] * d, p[1] + m[1] * d];
    }
    // Where the two shifted lines meet.
    const ax = p[0] + a.n[0] * a.d, az = p[1] + a.n[1] * a.d, bx = p[0] + b.n[0] * b.d, bz = p[1] + b.n[1] * b.d;
    const t = ((bx - ax) * b.u[1] - (bz - az) * b.u[0]) / det;
    return [ax + a.u[0] * t, az + a.u[1] * t];
  });
  for (let i = 0; i < n; i++) {
    const p = moved[i], q = moved[(i + 1) % n], { u, len } = lines[i];
    const along = (q[0] - p[0]) * u[0] + (q[1] - p[1]) * u[1];
    if (along < Math.min(0.08, len * 0.5) || Math.hypot(p[0] - ring[i][0], p[1] - ring[i][1]) > depth * 2.6) return null;
  }
  return { moved, lines };
}

/** The walls climb to the roof mesh again: heights of the corners and of the pieces of each moved side. */
function refit(ring, touched, mesh, joins, wall, low = null) {
  const n = ring.length;
  const height = (i) => wall?.[i] ?? ring[i][2];
  for (const i of touched) {
    const h = roofHeightAt(mesh, ring[i][0], ring[i][1]);
    if (h === null) continue;
    if (wall) wall[i] = h;
    if (ring[i].length > 2) ring[i][2] = h;
  }
  if (!joins) return;
  for (const i of new Set(touched.flatMap((k) => [k, (k + n - 1) % n]))) {
    const a = ring[i], b = ring[(i + 1) % n];
    const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6));
    const under = low?.edges.includes(i) ? mesh.slice(0, low.size) : mesh;
    const at = (t) => roofHeightAt(under, mix(a[0], b[0], t), mix(a[1], b[1], t)) ?? mix(height(i), height((i + 1) % n), t);
    // One piece as long as the roof line runs straight: narrow strips of wall would show the baked shade of a
    // window sill as a band down to the ground.
    const pieces = [];
    for (let k = 0; k < steps; k++) {
      const piece = [k / steps, (k + 1) / steps, at(k / steps), at((k + 1) / steps)], last = pieces.at(-1);
      const slope = last && (last[3] - last[2]) / (last[1] - last[0]);
      if (last && Math.abs(last[3] - piece[2]) < 0.01 && Math.abs(last[3] + slope / steps - piece[3]) < 0.012) [last[1], last[3]] = [piece[1], piece[3]];
      else pieces.push(piece);
    }
    joins[i] = pieces;
  }
}

export function insetWalls(geo) {
  // A house cut in two pieces by the survey: the rebuilt one takes the roof record of the other.
  for (const [fid, { from }] of Object.entries(REBUILT)) {
    const other = from ? geo.buildings.findIndex((b) => b[8] === from) : -1;
    if (other < 0) continue;
    geo.reconstructedRoofs[fid] = { ...geo.reconstructedRoofs[from], wallJoins: [[]] };
    delete geo.reconstructedRoofs[from];
    if (geo.roofScans) delete geo.roofScans[fid];
    geo.buildings.splice(other, 1);
  }
  // The walls follow the ring of a rebuilt roof where it has its own.
  const wallRing = (building) => geo.reconstructedRoofs?.[building[8]]?.rings?.[0] ?? building[0][0];
  const near = geo.buildings.filter((b) => b[5] && b[0]?.[0]);
  const original = near.map((b) => ({ fid: b[8], ring: wallRing(b).map((p) => [p[0], p[1]]) }));
  for (const building of near) {
    const fid = building[8];
    const ring = wallRing(building);
    const scan = geo.roofScans?.[fid];
    const roof = scan && !scan.streetModel ? (geo.reconstructedRoofs?.[fid] ?? scan) : geo.reconstructedRoofs?.[fid];
    const measured = MEASURED[fid];
    const rebuilt = REBUILT[fid];
    if (rebuilt) {
      ring.splice(0, ring.length, ...rebuilt.ring.map((p, i) => [...p, ...ring[i].slice(2)]));
      const kept = (rebuilt.keep ?? []).flatMap((i) => Array.from(roof.mesh.slice(i * 9, i * 9 + 9)));
      roof.mesh = [...rebuilt.mesh.flat(), ...kept];
      roof.eaves = [];
      if (rebuilt.runs) Object.assign(roof, { materialRuns: rebuilt.runs, steps: [], overhang: rebuilt.rafters ?? true });
      refit(ring, ring.map((_, i) => i), roof.mesh, roof.wallJoins?.[0], scan?.wall, rebuilt.low);
      continue;
    }
    if (!roof?.mesh || building[6] || (roof.overhang && !measured)) continue;
    if (TRIMMED[fid]) trimRoof(TRIMMED[fid], roof, ring);
    const joins = roof === scan ? scan.joins : roof.wallJoins?.[0];
    const wall = scan?.wall;
    const n = ring.length;
    if (measured) {
      const { origin, along, inward, corners, length, depth, low } = measured;
      for (const [i, [u, back]] of Object.entries(corners)) {
        ring[i][0] = origin[0] + along[0] * u + inward[0] * back;
        ring[i][1] = origin[1] + along[1] * u + inward[1] * back;
      }
      refit(ring, Object.keys(corners).map(Number), roof.mesh, joins, wall, low);
      if (depth) movedWalls.set(fid, [{ p: origin, len: length, u: along, n: inward, d: depth }]);
      continue;
    }
    const others = original.filter((o) => o.fid !== fid);
    const free = ring.map((p, i) => {
      const q = ring[(i + 1) % n];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      const m = [(q[1] - p[1]) / len, -(q[0] - p[0]) / len];
      const out = inside(ring, mid[0] + m[0] * 0.1, mid[1] + m[1] * 0.1) ? -1 : 1;
      return [0.25, 0.5, 0.75].every((t) => {
        const x = mix(p[0], q[0], t), z = mix(p[1], q[1], t);
        const at = (d) => [x + m[0] * out * d, z + m[1] * out * d];
        // The roof ends here, and no neighbour leans on this side.
        return roofHeightAt(roof.mesh, ...at(0.55)) === null && !others.some((o) => inside(o.ring, ...at(0.7)));
      });
    });
    if (!free.includes(true)) continue;
    const step = stepBack(ring, free, INSET);
    if (!step) continue;
    const touched = [];
    step.moved.forEach(([x, z], i) => {
      if (Math.hypot(x - ring[i][0], z - ring[i][1]) < 0.01) return;
      ring[i][0] = x;
      ring[i][1] = z;
      touched.push(i);
    });
    refit(ring, touched, roof.mesh, joins, wall);
    movedWalls.set(fid, step.lines.filter((l) => l.d).map((l) => ({ ...l, p: [...l.p] })));
  }
}
