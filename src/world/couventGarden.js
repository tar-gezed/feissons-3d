import { wallBanks } from "./wallBanks.js";

/**
 * Terraced kitchen garden between the court of the big yellow house (51) and the car park of Le Couvent: a stone wall
 * holds the court above it, a low concrete one holds it above the car park. Lines from the PCRS orthophoto, heights
 * from the panoramas Z48HXH, cNxKTe and 9zSi7Q (Oct. 2024). Each point: x, z, top of the wall.
 */
export const COURT_WALL = [[-106.1, -113.35, 82.36], [-104.2, -114.35, 82.44], [-100.5, -116.1, 82.74], [-96.3, -118.15, 83.04], [-91.9, -120.2, 83.32]];
export const LOT_WALL = [[-104.7, -111, 82.02], [-102.7, -111.6, 82.02], [-97.2, -113, 81.98], [-91.5, -113.8, 81.88], [-86.8, -114.6, 81.76], [-80.9, -115.6, 81.62]];

/** Retaining wall along the track, its return up the meadow (photograph p88 of December 2026, PCRS, LiDAR HD): x, z, top, foot. */
export const TRACK_WALL = [[-80.6, -115.75, 82.1, 81.32], [-76.5, -116.65, 82.12, 81.22], [-70, -118.05, 82.05, 80.98], [-65, -119.15, 81.95, 80.82], [-64.9, -121.4, 82.0, 80.98], [-64.9, -124.2, 82.05, 81.2]];

/** A wall line moved sideways by `d` metres (positive: right of its direction, down the slope), with a new level. */
export const aside = (line, d, level = (p) => p[2]) =>
  line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, level(p, i)];
  });

const FOOT = [81.75, 81.75, 81.95, 82.12, 82.3];
/** Low wall of the garden between house 59 and the covered fountain: x, z, top, foot, from the garage to the shed (_M9IJ_, vSuQ8E). */
export const FOUNTAIN_WALL = [[-63.05, -55.9, 69.2, 69.02], [-62.75, -54.3, 69.34, 68.95], [-61.6, -53.72, 69.44, 68.88], [-58.5, -53.55, 69.44, 68.76], [-55.5, -53.42, 69.38, 68.66], [-52.3, -53.33, 69.14, 68.5], [-51.5, -53.3, 69.1, 68.47]];

export const couventGardenEdits = [
  { width: 1.6, feather: 0.8, points: aside(COURT_WALL, -1.15, (p) => p[2] - 0.1) },
  { width: 1.5, feather: 0.7, points: aside(LOT_WALL, -1.05, (p) => p[2] - 0.1) },
  { width: 1.1, feather: 0.4, points: aside(COURT_WALL, 0.5, (_p, i) => FOOT[i]) },
  { width: 1.4, feather: 0.5, points: aside(LOT_WALL, 0.65, (p) => p[2] - 0.42) },
  ...wallBanks(TRACK_WALL, { skip: [3] }),
  // Head of the car park: even asphalt behind the niche of the hydrant, bare ground well under its slab.
  { width: 1.7, feather: 0.7, points: [[-108.6, -113.5, 81.86], [-107.2, -114.05, 81.97]] },
  { width: 1.0, feather: 0.12, points: [[-107.45, -111.55, 81.45], [-106.75, -111.75, 81.45]] },
  // Ground under the slab of the fountain.
  { width: 0.9, feather: 0.12, points: [[-49.35, -53.05, 68.24], [-44.65, -53.3, 68.02]] },
  ...wallBanks(FOUNTAIN_WALL, { behind: 0.7, before: 0.55, skip: [1, 6], feathers: [0.5, 0.4] }),
];
export const couventGardenPatches = [["trackWall", [-82, -126, -63, -114.5], 0.25]];
