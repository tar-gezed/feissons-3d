import { clamp, mix, smooth } from "../core/utils.js";
import { terrainGrids, villageGround, resetRoadsideBounds } from "./grids.js";

// Local corrections of the surveyed terrain, applied to the detailed grids (cell of 1 m or less)
// before the meshes are built, so that ground() and everything placed with it agree. A ramp follows
// a polyline of [x, z, height] points: the ground takes the line height over `width` metres and
// blends back to the survey over `feather` metres on each side.
export const terrainEdits = [
  // Shed 98: its floor is level with the lane (_M9IJ, rIJnm9, Oct. 2024); the LiDAR grid rose 1.5 m
  // inside the open shed up to the back wall.
  { width: 4.2, feather: 0.3, points: [[-52.3, -55.4, 68.5], [-42.2, -55.9, 68.25]] },
  // House 17: sunken area in front of the cellar arch on the lane (avnBmJ, 2024).
  { width: 1.1, feather: 0.35, points: [[-111.6, -63.95, 71.55], [-111.36, -66.75, 71.55]] },
  // Car port of annex 5 on the D89B: its concrete floor is level with the road (V49zEd, Oct. 2024);
  // the LiDAR grid rises 0.1-0.2 m above it on the east side and pierced the slab.
  { width: 6.4, feather: 0.6, points: [[33.6, 109.4, 32.44], [32.3, 115.6, 32.44]] },
  // Lavoir on the D89B (Route du Couvent): the LiDAR grid, interpolated under its roof, rose
  // 1-2 m inside the shelter and buried the trough; the floor is a step above the road (Oct. 2024).
  { width: 0.95, feather: 0.22, points: [[-71.58, 23.14, 54.3], [-67.87, 19.24, 54.3]] },
  { width: 0.95, feather: 0.22, points: [[-72.16, 22.58, 54.3], [-68.45, 18.69, 54.3]] },
  { width: 0.95, feather: 0.22, points: [[-72.74, 22.03, 54.3], [-69.02, 18.14, 54.3]] },
  // Chalet 81: the drive apron in front of its two garage doors is level, about 2.3 m below the
  // first-floor balcony (Street View iupHTK, Oct. 2024); the grid ran 0.4-0.7 m higher.
  { width: 6.2, feather: 1.2, points: [[-5.37, 141.55, 19.85], [-19.36, 143.11, 19.85]] },
  // Route du Couvent bend: the upper road stops at its kerb and the D89B lies 0.6-3 m lower
  // (Street View MKbOq9, qfAsB9, Oct. 2024); the 0.5 m LiDAR grid smeared the step over 2-3 m.
  {
    width: 0.8,
    feather: 0.3,
    points: [
      [-73.1, 37.15, 52.9], [-72.66, 38.95, 52.7], [-71.78, 41.61, 52.5],
      [-70.24, 44.25, 52.4], [-68.53, 45.95, 52.0], [-66.39, 47.02, 51.6],
      [-63.76, 47.5, 51.8], [-61.06, 47.68, 51.6], [-59.03, 47.77, 51.5],
    ],
  },
  {
    width: 0.8,
    feather: 0.12,
    points: [
      [-74.08, 37.39, 52.3], [-73.62, 39.23, 51.9], [-72.68, 42.03, 51.3],
      [-71.04, 44.85, 50.6], [-69.11, 46.77, 50.2], [-66.71, 47.98, 49.8],
      [-63.88, 48.5, 49.1], [-61.12, 48.68, 48.5], [-59.07, 48.77, 48.5],
    ],
  },
  // Barn 117: the asphalt apron runs down from the road to the gate sill (-14.95 m) without the
  // 0.4 m hump left by the LiDAR grid in front of the gable (Street View nDkDBQ, Oct. 2024).
  { width: 5.0, feather: 1.0, points: [[-138.42, 238.43, -14.98], [-137.5, 237.58, -14.76], [-135.68, 235.88, -14.36]] },
  // Villard house: stepping-slab path that climbs from the east patio to the road, beside the
  // parking. The parking plateau had been levelled 1.2 m too far east; the cut restores the bank
  // between its kerb and the path (nadir drone photo DJI_0050, 30 Aug 2020).
  {
    width: 2.6,
    feather: 0.7,
    points: [
      [-51.87, 195.44, 7.93], [-51.46, 194.98, 8.02], [-51.14, 194.5, 8.18],
      [-50.91, 194.13, 8.34], [-50.73, 193.76, 8.5], [-50.52, 193.37, 8.66],
      [-50.35, 193.0, 8.83], [-50.17, 192.62, 8.99], [-50.02, 192.26, 9.15],
      [-49.88, 191.96, 9.31], [-49.68, 191.58, 9.47], [-49.58, 191.14, 9.63],
      [-49.51, 190.84, 9.79], [-49.36, 190.47, 9.96], [-49.23, 190.13, 10.12],
      [-49.11, 189.7, 10.28], [-49.04, 189.12, 10.44], [-49.16, 188.63, 10.6],
      [-49.27, 188.17, 10.74],
    ],
  },
];

// Half-metre patches resampled from the 1 m village grid where a building is dug into a bank: the
// village terrain mesh (2 m cells, sampled from its grid) ignores groundFloors, so a floor cut into the
// slope only shows on a patch meshed through ground(). The heights are the village surface itself.
export function addDerivedTerrainPatches(geo) {
  // Woodshed 44 of Le Villard (addVillardWoodShed); roadside3 starts at z = 262 and holds its front.
  for (const [key, box] of [["roadsideWoodshed44", [-60, 256, -46, 262]]]) {
    const w = Math.round((box[2] - box[0]) / 0.5) + 1;
    const h = Math.round((box[3] - box[1]) / 0.5) + 1;
    const heights = new Float32Array(w * h);
    for (let j = 0; j < h; j++) {
      for (let i = 0; i < w; i++) {
        heights[j * w + i] = villageGround(box[0] + i * 0.5, box[1] + j * 0.5);
      }
    }
    terrainGrids.set(key, { box, w, h, heights });
    geo.roadsideTerrain = [...(geo.roadsideTerrain || []), key];
  }
  resetRoadsideBounds();
}

export function applyTerrainEdits() {
  for (const { width, feather, points } of terrainEdits) {
    const reach = width / 2 + feather;
    const xs = points.map((p) => p[0]);
    const zs = points.map((p) => p[1]);
    const box = [Math.min(...xs) - reach, Math.min(...zs) - reach, Math.max(...xs) + reach, Math.max(...zs) + reach];
    for (const grid of terrainGrids.values()) {
      const [x0, z0, x1, z1] = grid.box;
      const cx = (x1 - x0) / (grid.w - 1);
      const cz = (z1 - z0) / (grid.h - 1);
      if (cx > 1.01 || box[0] > x1 || box[2] < x0 || box[1] > z1 || box[3] < z0) continue;
      const i0 = Math.max(0, Math.floor((box[0] - x0) / cx));
      const i1 = Math.min(grid.w - 1, Math.ceil((box[2] - x0) / cx));
      const j0 = Math.max(0, Math.floor((box[1] - z0) / cz));
      const j1 = Math.min(grid.h - 1, Math.ceil((box[3] - z0) / cz));
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const x = x0 + i * cx;
          const z = z0 + j * cz;
          let best = Infinity;
          let level = 0;
          for (let k = 0; k < points.length - 1; k++) {
            const [px, pz, ph] = points[k];
            const [qx, qz, qh] = points[k + 1];
            const dx = qx - px;
            const dz = qz - pz;
            const t = clamp(((x - px) * dx + (z - pz) * dz) / (dx * dx + dz * dz));
            const d = Math.hypot(x - px - dx * t, z - pz - dz * t);
            if (d < best) {
              best = d;
              level = mix(ph, qh, t);
            }
          }
          if (best < reach) {
            const k = j * grid.w + i;
            grid.heights[k] = mix(grid.heights[k], level, 1 - smooth(width / 2, reach, best));
          }
        }
      }
    }
  }
}
