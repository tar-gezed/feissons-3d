// Plan and ground of house 147 (BD TOPO 216586894), Route du Couvent: u runs along the front above the road from its west corner, v towards the road. Four panoramas
// solved together (Qy_pkqWA, CdxSmuGC, eoeyeBpZ, 17BTV6_x), on the roof of the IGN LiDAR and the Savoie PCRS; the BD TOPO outline lies 2 m too far west.
import { clamp, mix, smooth } from "../core/utils.js";

const [X, Z, C, D] = [-150.289, -85.959, 0.96156, 0.2746];
export const heartHouseAt = (u, v) => [X + C * u - D * v, Z + D * u + C * v];
export const heartHousePlan = (x, z) => [C * (x - X) + D * (z - Z), C * (z - Z) - D * (x - X)];

/** Walls: width of the front, line of the north gable; floor of the living storey, which is that of the balcony and of the paved terrace. */
export const EAST = 9.5, NORTH = -8.83, FLOOR = 75.55;
/** East end of the terrace, of its squared wall and of the dry wall that goes on. */
export const TERRACE = { east: 13.9, north: -6.3, wall: 12.6, end: 16.4 };
/** Steps of logs along the west wall: first and last risers, levels, number. */
export const STEPS = { foot: -0.35, head: -4.6, low: 73.5, high: 75.42, count: 13, west: -1.05, east: -0.12 };

const along = (points) => (u) => { const k = Math.max(1, points.findIndex((p, i) => i && (u <= p[0] || i === points.length - 1))), [a, b] = [points[k - 1], points[k]]; return mix(a[1], b[1], clamp((u - a[0]) / (b[0] - a[0]), 0, 1)); };
/** Ground at the foot of the front and of the walls of the terrace, and top of these walls. */
export const frontFoot = along([[-1.1, 73.46], [0.6, 73.3], [2.3, 73.08], [4.6, 72.95], [8.2, 72.95], [9.5, 73.12], [12, 73.92], [16.4, 74.6]]);
export const terraceTop = along([[9.5, 75.5], [12.6, 75.62], [16.4, 75.22]]);

const box = (w, n, e, s) => [[w, n], [e, n], [e, s], [w, s]].map((p) => heartHouseAt(...p));
const shaped = (level) => (x, z, present) => level(...heartHousePlan(x, z), present);
export const heartHouseEdits = [
  // The survey digs a trough behind the house: the bank of the track comes down to the wall, a little higher on the side of the shed.
  { area: box(-1.4, -12, 13.6, -8.6), feather: 0.4, level: shaped((u, v, present) => mix(present, Math.max(present, mix(75.95, 76.3, clamp(u / EAST, 0, 1)) + 0.13 * (NORTH - v)), smooth(-1.4, 0, u) * smooth(-12, -10.6, v))) },
  // Lawn west of the house, level as far as the head of the steps.
  { area: box(-3.4, -8.7, 0.2, -4.6), feather: 0.5, level: shaped((u, v, present) => Math.max(present, 75.34)) },
  { area: box(9.1, -9.3, 16.8, -0.2), feather: 0.05, level: shaped((u, v, present) => mix(75.42, present, Math.max(smooth(14.6, 16.8, u), smooth(-7, -9.3, v)))) },
  { area: box(-1.3, 0.05, 16.4, 2.6), feather: 0.05, level: shaped((u, v, present) => mix(frontFoot(u), present, smooth(0.9, 2.6, v))) },
  { area: box(-2.7, STEPS.head - 0.2, 0.2, 0.1), feather: 0.06, level: shaped((u, v, present) => mix(mix(STEPS.low, STEPS.high, clamp((STEPS.foot - v) / (STEPS.foot - STEPS.head), 0, 1)) - 0.09, present, smooth(STEPS.west - 0.1, -2.7, u))) },
];
export const heartHousePatches = [["heartHouse", [-155, -98, -130, -78], 0.2]];
