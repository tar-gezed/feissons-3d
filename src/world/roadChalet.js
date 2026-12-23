// House 128, between the two roads of the Couvent: three doors on the drive, two balconies, a kitchen garden above a wall
// of concrete blocks. IGN LiDAR HD for the roof (both slopes within 2 cm) and the ground, Savoie PCRS for the drive and
// the garden, panoramas tCNFEQ, wOhI7n, IibQbZ, Upavv7, 0O6tLN and PcHbzs (October 2024) solved on the corners of the roof.

/** Plan of the house: u from its ridge towards the east, v from the front edge of the roof towards the valley. */
export const roadChaletAt = (u, v) => [-56.1 + 0.99995 * u + 0.01 * v, 172.4 - 0.01 * u + 0.99995 * v];
/** Drive in front of the doors, first floor, second floor. */
export const YARD = 14.38, FLOOR = 17.2, LOFT = 20.02;

/** Walls of concrete blocks that hold the garden: [x, z, top]. The stair goes up between the two. */
export const LEDGE_WALL = [[-50.4, 170.0, 14.86], [-48.42, 169.98, 14.86]];
export const GARDEN_WALL = [[-47.02, 169.98, 14.62], [-42.5, 169.92, 14.6], [-39.5, 169.6, 14.55], [-36.5, 168.8, 14.5], [-33.5, 167.6, 14.5], [-30.5, 166.1, 14.45]];
/** Slab at the head of the stair: x0, x1, z0, z1, level. */
export const GARDEN_SLAB = [-48.42, -47.02, 167.5, 168.9, 15.16];

/** Bank between the drive and the road, LiDAR ground: x, then the levels at BANK_Z. */
const BANK_Z = [175.4, 176.2, 177, 177.8, 178.6, 179.4];
const BANK = [
  [-52, 14.24, 14.10, 13.81, 13.54, 12.93, 12.58],
  [-50.5, 14.21, 14.07, 13.69, 13.39, 12.76, 12.43],
  [-49, 14.16, 13.96, 13.45, 13.15, 12.54, 12.18],
  [-47.5, 14.10, 13.89, 13.35, 13.02, 12.36, 11.86],
  [-46, 14.00, 13.75, 13.17, 12.84, 11.92, 11.55],
  [-44.5, 13.88, 13.56, 12.93, 12.52, 11.66, 11.54],
  [-43, 13.73, 13.34, 12.65, 12.14, 11.67, 11.67],
  [-41.5, 13.54, 12.98, 12.13, 11.88, 11.78, 11.79],
  [-40, 13.22, 12.55, 11.94, 11.91, 11.89, 11.89],
  [-38.5, 12.85, 12.14, 12.00, 12.01, 11.99, 11.97],
  [-37, 12.38, 12.10, 12.12, 12.10, 12.08, 12.06],
];

const plan = (...points) => points.map(([u, v, y]) => [...roadChaletAt(u, v), y]);
/** The line of a wall moved across it, `d` metres towards the garden. */
const beside = (line, d, level) => line.map(([x, z, top], i) => {
  const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [x + ((b[1] - a[1]) / l) * d, z - ((b[0] - a[0]) / l) * d, level(top, i)];
});
export const roadChaletEdits = [
  ...BANK.map(([x, ...levels]) => ({ width: 0.8, feather: 0.8, points: levels.map((y, i) => [x, BANK_Z[i], y]) })),
  // The LiDAR has no ground under the house: the porch and the doors are level with the drive.
  { width: 3.2, feather: 0.35, points: plan([-5.6, -0.6, YARD - 0.03], [5.9, -0.6, YARD - 0.03]) },
  { width: 2.2, feather: 0.2, points: plan([-0.6, -2.7, YARD - 0.1], [0.8, -2.7, YARD - 0.1]) },
  // Garden: level with the balcony at its north end, then down to the ledge of the wood stack.
  { width: 1.7, feather: 0.5, points: plan([6.7, -11.6, 17.15], [6.7, -10.1, 17.12]) },
  { width: 1.0, feather: 0.6, points: beside(GARDEN_WALL, 2.5, (top) => top + 0.72) },
  { width: 0.8, feather: 0.5, points: beside(GARDEN_WALL, 1.5, (top) => top + 0.3) },
  { width: 0.8, feather: 0.12, points: beside(GARDEN_WALL, 0.95, (top) => top - 0.06) },
  { width: 1.6, feather: 0.4, points: [[-49.5, 169.2, 14.82], [-49.5, 167.6, 14.98], [-49.6, 166, 15.4]] },
  { width: 0.8, feather: 0.12, points: beside(LEDGE_WALL, 0.95, () => 14.8) },
  { width: 1.36, feather: 0.2, points: [[-47.72, 168.9, 15.08], [-47.72, 167.5, 15.12]] },
  // Under the steps of the stair.
  { width: 1.36, feather: 0.06, points: [[-47.72, 168.96, 14.86], [-47.72, 169.6, 14.42], [-47.72, 170.32, 14.0]] },
  // Grass verge at the foot of both walls, and of the stair.
  { width: 1.1, feather: 0.12, points: [[-50.2, 170.3, 14.37], [-48.75, 170.3, 14.3]] },
  { width: 0.7, feather: 0.12, points: [[-48.5, 170.7, 14.28], [-47.0, 170.7, 14.18]] },
  { width: 1.1, feather: 0.12, points: beside(GARDEN_WALL, -0.3, (_top, i) => [14.16, 13.76, 13.52, 13.22, 13.02, 13.5][i]) },
];
export const roadChaletPatches = [["roadChalet128", [-66, 156, -28, 182], 0.25]];
