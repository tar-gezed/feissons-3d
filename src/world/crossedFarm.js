// Large farm with crossed balconies (BD TOPO 86926 and 86925), « Route du Couvent »: its plan and the ground round it. Three photographs of December 2026
// solved together (1.5 to 3 pixels of residual), roof corners from the PCRS orthophoto, roof planes from the LiDAR.

/** Plan of the farm: u along the valley front from its west corner, v from that front towards the valley (the road is at v = -10). */
export const farmAt = (u, v) => [50.716 + 0.8412 * u - 0.5407 * v, -32.476 + 0.5407 * u + 0.8412 * v];
/** Long workshop of old boards at its west corner: u along its front, v towards the valley. */
export const workshopAt = (u, v) => [41.3 + 0.959 * u - 0.284 * v, -30 + 0.284 * u + 0.959 * v];

/** Yard before the valley front, held by a dry-stone wall; gap of its gate; parking on the east side, on the level of the terrace slab. */
export const PARKING = 66.27, GATE = [11.85, 12.75], TERRACE = { edge: 19.25, from: 0.15, to: -6.4, level: 66.35 };
/** Foot of the dry wall of slates below the parking. */
export const SLATES = [[20.4, -6.72], [23.8, -7.0], [27.2, -7.75]];
export const yard = (u) => 64.02 + 0.09 * Math.max(0, Math.min(5, 6 - u));
export const YARD_WALL = [[[-1.6, 1.62], [GATE[0], 1.62]], [[GATE[1], 1.62], [18.4, 1.62], [20.4, 0.9]]];

const place = (points) => points.map(([u, v]) => farmAt(u, v)), local = (x, z) => 0.8412 * (x - 50.716) + 0.5407 * (z + 32.476);
export const crossedFarmEdits = [
  { area: place([[-0.9, 1.5], [19, 1.5], [19, 0.3], [17.6, -1.2], [-0.4, -1.2]]), level: (x, z) => yard(local(x, z)), feather: 0.16 },
  { area: place([[-1, 1.95], [18.6, 1.95], [20, 1.4], [20.2, 3.4], [-1, 3.4]]), level: (x, z) => 63.3 + 0.07 * Math.max(0, 6 - local(x, z)), feather: 0.9 },
  { area: place([[15.6, -6.5], [19.4, -6.72], [21.35, -6.86], [24.7, -7.58], [25, -9.4], [22.2, -10.7], [18.2, -11.5], [15.6, -11.4]]), level: (x, z) => PARKING + 0.06 * Math.max(0, local(x, z) - 21.4), feather: 0.2 },
  { area: place([[20.6, -6.62], [23.8, -6.88], [27.2, -7.62], [27.8, -3], [21.4, -2.6], [20.6, -5.2]]), level: (x, z, present) => Math.min(present, 64.5 + 0.05 * (local(x, z) - 20.6)), feather: 0.12 },
  { area: place([[20.4, -6.86], [23.8, -7.14], [27.2, -7.9], [27.4, -8.4], [23.8, -7.6], [20.4, -7.3]]), level: () => 65.84, feather: 0.12 },
];
export const crossedFarmPatches = [["crossedFarm", [48, -35, 74, -13], 0.2]];
