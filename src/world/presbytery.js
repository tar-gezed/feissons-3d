// Presbytery of the church: level terrace held by a building on the lane, garages dug under it. Levels from the raw LiDAR HD cells, which show the
// flagstones flat to 2 cm; plan from the PCRS orthophoto. Frame of the house: `u` along its north front, `v` along the lane.

import { smooth } from "../core/utils.js";

const TURN = (19.2 * Math.PI) / 180, C = Math.cos(TURN), S = Math.sin(TURN);
/** Plan of the scene from the frame of the house, whose origin is the end of the survey ring. */
export const presbyteryAt = (u, v) => [257.9 + C * u + S * v, 94.5 - S * u + C * v];
/** Flagstones, floor of the garages, ground on the lane. */
export const TERRACE = 69.86, GARAGE = 67.04, LANE = 67.0;
/** The garages under the terrace, in the frame of the house. */
export const VAULT = { u0: -1.55, u1: 3.1, v0: 17.35, v1: 25.0 };
const strip = (width, points, feather = 0.25) => ({ width, feather, points: points.map(([u, v, y]) => [...presbyteryAt(u, v), y]) });
const flat = (outline, level, feather) => ({ area: outline.map(([u, v]) => presbyteryAt(u, v)), level: () => level, feather });
const block = ({ u0, u1, v0, v1 }, m) => [[u0 - m, v0 - m], [u1 + m, v0 - m], [u1 + m, v1 + m], [u0 - m, v1 + m]];
/** Edge of the flagstones, from the corner of the house round to its south front. */
export const PAVING = [[0.32, 16.6], [0.32, 31.0], [1.2, 32.6], [7.0, 32.3], [13.1, 32.5], [14.9, 31.2], [14.7, 28.9], [15.0, 22.7], [14.5, 19.4], [15.9, 14.6], [15.95, 4.35], [12.6, 4.35], [12.6, 12.9], [7.6, 12.9], [7.6, 16.6]];
/** Dry-stone wall that holds the foot of the bank above the meadow (owner's photograph of Christmas 2026): [x, z] from north to south. */
export const MEADOW_WALL = [[239.6, 93.9], [240.95, 98.6], [241.7, 102.3], [243.0, 106.0], [243.7, 109.3], [245.1, 114.5]];
const meadowLine = (z) => { const k = Math.max(1, Math.min(MEADOW_WALL.length - 1, MEADOW_WALL.findIndex((p) => p[1] >= z))), [a, b] = [MEADOW_WALL[k - 1], MEADOW_WALL[k]]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); };
/** The soil lies half a metre higher against the back of the wall and joins the bank in three metres; the wall dies out at both ends. */
const heldBank = (x, z, present) => present + 0.42 * smooth(3, 0, x - meadowLine(z)) * smooth(93.9, 95.5, z) * smooth(114.5, 112.9, z);
export const presbyteryEdits = [
  { area: [...MEADOW_WALL, ...MEADOW_WALL.map(([x, z]) => [x + 3, z]).reverse()], level: heldBank, feather: 0.05 },
  // The slab of the terrace lies over this ground; the bank behind it comes down in two metres.
  flat(PAVING, TERRACE - 0.22, 2),
  flat([[15.9, 5.1], [20.15, 5.1], [20.15, 13.0], [15.9, 13.0]], TERRACE - 0.1, 0.15),
  // Lane side: level foot of the walls.
  strip(2.6, [[-2.2, -0.2, LANE], [-2.2, 10, LANE], [-3.05, 17, LANE], [-3.05, 31.5, LANE]], 0.5),
  strip(2.0, [[0.7, -1.8, 69.44], [3.8, -1.8, 69.5], [7.0, -1.8, 69.84]], 0.6),
  strip(1.4, [[8.4, -0.5, 69.92], [12.4, -0.5, 70.35], [16.6, -0.5, 70.9]], 0.6),
  flat(block(VAULT, 0.25), GARAGE - 0.06, 0.1),
];
export const presbyteryPatches = [["presbytery", [254, 94, 284, 130], 0.25], ["presbytery meadow wall", [238, 92.5, 247.5, 116], 0.2]];
