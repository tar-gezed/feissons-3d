// House 81, above the road to the Villard: cars park on a drive cut into the slope, under its balcony; the lawn behind
// is one storey higher, level with the living floor and with the front door on the east.
// IGN LiDAR HD for the roof (both slopes within 2 cm) and the ground, Savoie PCRS for the drive and the paths, panoramas
// iupHTK, 8oNLYp, J7e8LR, R4YwA-, 0O6tLN and qzf7yZ (October 2024) solved on the corners of the roof.

/** Plan of the house: u from its ridge towards the east, v from the front edge of the roof towards the valley. */
export const driveHouseAt = (u, v) => [-12.11 + 0.9961 * u + 0.0886 * v, 139.2 - 0.0886 * u + 0.9961 * v];
/** Living floor, upper floor, drive in front of the garages. */
export const FLOOR = 22.9, LOFT = 25.82, YARD = 20.33;

/** Path from the front door to the corner of the lawn, cast in slabs: middle of each joint and level of the slab that starts there. */
export const PATH = [[-1.68, 134.35, 22.62], [-1.55, 135.6, 22.36], [-1.95, 136.85, 22.06], [-2.75, 137.9, 21.72], [-3.75, 138.75, 21.36], [-4.85, 139.4, 20.98], [-6.0, 139.85, 20.62]];
/** Wall of split stones along the drive, at the foot of the lawn. */
export const DRIVE_WALL = [[-20.0, 139.35], [-22.1, 140.95], [-24.3, 142.75], [-26.4, 144.45], [-28.6, 146.35], [-30.6, 148.05], [-31.9, 149.22]];
/** Level of its cap, measured on J7e8LR and iupHTK. */
export const DRIVE_CAP = [20.78, 20.5, 20.14, 19.8, 19.5, 19.4, 19.38];
/** Dry-stone wall that holds the lawn above the gravel lane, with the level of the lawn behind it. */
export const BANK_WALL = [[1.98, 145.6, 18.4], [1.66, 143.8, 19.55], [1.6, 141.9, 20.02], [1.75, 140.2, 20.35], [1.95, 138.8, 20.5]];

const plan = (...points) => points.map(([u, v, y]) => [...driveHouseAt(u, v), y]);
export const driveHouseEdits = [
  // The LiDAR has no ground under the house: garages level with the yard, doorstep level with the lawn.
  { width: 2.4, feather: 0.3, points: plan([-5.3, -1.6, YARD - 0.03], [1.3, -1.6, YARD + 0.03]) },
  { width: 1.3, feather: 0.4, points: plan([6.4, -7.1, FLOOR - 0.03], [6.4, -4.9, FLOOR - 0.03]) },
  { width: 1.5, feather: 0.5, points: [[-5.2, 133.3, 22.92], [-3.2, 133.1, 22.96], [-1.7, 133.5, 22.9]] },
  { width: 1.45, feather: 0.5, points: PATH.map(([x, z, y]) => [x, z, y - 0.09]) },
  // End of the balcony and west door, level with the lawn.
  { width: 1.6, feather: 0.5, points: plan([-6.35, -5.0, FLOOR - 0.06], [-6.35, -8.4, FLOOR + 0.03]) },
  { width: 0.95, feather: 0.12, points: BANK_WALL.map(([x, z, y]) => [x - 0.62, z, y]) },
  { width: 0.7, feather: 0.25, points: BANK_WALL.map(([x, z], i) => [x + 0.52, z, [17.95, 18.62, 19.12, 19.4, 19.66][i]]) },
  // Lawn level with the cap of the drive wall, then the drive at its foot.
  { width: 0.8, feather: 0.7, points: DRIVE_WALL.map(([x, z], i) => [x - 0.42, z - 0.5, DRIVE_CAP[i] - 0.05]) },
  { width: 0.8, feather: 0.12, points: [...DRIVE_WALL, [-32.7, 149.95]].map(([x, z], i) => [x + 0.28, z + 0.34, [20.2, 20.03, 19.6, 19.2, 18.83, 18.6, 18.55, 18.6][i]]) },
];
export const driveHousePatches = [["driveHouse81", [-34, 126, 8, 152], 0.25]];
