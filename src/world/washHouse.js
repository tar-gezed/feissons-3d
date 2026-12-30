// Plan and banks of wash-house 85 (Savoie PCRS, IGN LiDAR): u along its front from the west corner, d into the bank.
import { mix, smooth } from "../core/utils.js";
import { wallBanks } from "./wallBanks.js";

export const washAt = (u, d) => [-71 + 0.731 * u - 0.682 * d, 24.25 - 0.682 * u - 0.731 * d];
const planOf = (x, z) => [0.731 * (x + 71) - 0.682 * (z - 24.25), -0.682 * (x + 71) - 0.731 * (z - 24.25)];
/** Width of the front, depth inside, place of the ridge. */
export const WIDE = 6.15, BACK = 3.0, RIDGE = 3.08;
/** Top of the side walls: low at the road, a chamfer, then up with the bank to the underside of the roof. */
export const SIDES = [[0, 55.32], [0.4, 55.53], [2.15, 56.42], [BACK + 0.2, 56.42]];
export const washRoof = (u) => 57.62 - 0.3 * Math.abs(u - RIDGE);
const sideTop = (d) => { const k = Math.max(1, SIDES.findIndex(([at], i) => i && (d <= at || i === SIDES.length - 1))), [a, b] = [SIDES[k - 1], SIDES[k]]; return mix(a[1], b[1], Math.min(1, Math.max(0, (d - a[0]) / (b[0] - a[0])))); };

/** The turf leans against the walls: the survey dug the ground round the roof. */
const bank = (points, level, gone) => ({ area: points.map((p) => washAt(...p)), feather: 0.06, level: (x, z, present) => { const p = planOf(x, z); return mix(Math.max(present, level(...p)), present, gone(...p)); } });
export const washHouseEdits = [
  bank([[-2.2, BACK + 0.08], [WIDE + 2.2, BACK + 0.08], [WIDE + 2.2, 6], [-2.2, 6]], (u) => washRoof(Math.min(WIDE, Math.max(0, u))) - 0.36, (u, d) => Math.max(smooth(3.6, 6, d), smooth(0.3, 2.2, -u), smooth(0.3, 2.2, u - WIDE))),
  bank([[WIDE - 0.13, 0.4], [WIDE + 2.2, 0.4], [WIDE + 2.2, BACK + 0.2], [WIDE - 0.13, BACK + 0.2]], (_u, d) => sideTop(d) - 0.2, (u) => smooth(0.4, 2.2, u - WIDE)),
  bank([[0.13, 0.4], [-2.2, 0.4], [-2.2, BACK + 0.2], [0.13, BACK + 0.2]], (_u, d) => sideTop(d) - 0.2, (u) => smooth(0.4, 2.2, -u)),
];

/** Rubble walls that end the bank on both sides of the house, face on the road: [x, z, top, foot], the road on the right hand of the way. The first one starts
    in the bank of the lane and turns round a worn corner; both are flush with the front of the white walls. */
const along = (points) => points.map(([u, d, top, foot]) => [...washAt(u, d), top, foot]);
export const RUBBLE_WALLS = [
  along([[-1.95, 2.0, 55.22, 55.1], [-2.12, 1.3, 55.2, 54.85], [-2.16, 0.8, 55.17, 54.62], [-2.0, 0.46, 55.14, 54.45], [-1.68, 0.29, 55.13, 54.32], [-0.9, 0.1, 55.15, 54.12], [0, 0, 55.16, 54.03]]),
  along([[WIDE, 0, 55.17, 54.22], [WIDE + 0.5, 0, 55.15, 54.29], [WIDE + 0.95, 0, 55.13, 54.36], [WIDE + 0.95, 0.42, 55.13, 54.66]]),
];
washHouseEdits.push(
  ...wallBanks(RUBBLE_WALLS[0], { behind: 0.95, before: 0.47, skip: [2, 3], feathers: [0.4, 0.14] }),
  ...wallBanks(RUBBLE_WALLS[1].slice(0, 3), { behind: 0.95, before: 0.47, feathers: [0.4, 0.14] }),
);
