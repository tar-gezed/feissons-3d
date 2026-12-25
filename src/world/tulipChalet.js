// Ground of the chalet with the carved tulips (BD TOPO 216583878): yard of the garages, garden level with the first floor behind them, wall of big stones
// between both. From photographs of December 2026, the IGN LiDAR and the Savoie PCRS.
import { mix } from "../core/utils.js";

/** Frame of the chalet: u along the garage front towards the east, v down to the valley. */
export const tulipAt = (u, v) => [127.3 + 0.9305 * u - 0.3663 * v, 83.1 + 0.3663 * u + 0.9305 * v];
/** Levels: yard of the garages; garden, terrace and first floor. */
export const YARD = 42.2, GARDEN = 45.2;

const area = (points) => points.map(([u, v]) => tulipAt(u, v));
/** Level along `u` read between known places. */
const along = (list) => (x, z) => {
  const u = 0.9305 * (x - 127.3) + 0.3663 * (z - 83.1), k = list.findIndex(([s]) => s > u);
  if (k <= 0) return k ? list.at(-1)[1] : list[0][1];
  const [a, b] = [list[k - 1], list[k]];
  return mix(a[1], b[1], (u - a[0]) / (b[0] - a[0]));
};

export const tulipChaletPatches = [["tulipChalet", [115, 75, 148, 104], 0.2]];
export const tulipChaletEdits = [
  // Garden behind the house and lawn before the gate of the terrace.
  { area: area([[-0.4, -3.4], [18.4, -3.4], [18.4, 7.08], [-0.4, 0.5]]), feather: 0.35, level: () => GARDEN },
  // Foot of the stone wall, on the grass of the bank.
  { area: area([[13.4, 7.5], [18.6, 7.5], [18.6, 8.5], [13.4, 8.5]]), feather: 0.6, level: along([[13.4, 42.4], [14, 42.8], [15, 43.4], [16.3, 44.2], [17.3, 44.7], [18.5, 45.12]]) },
  // Yard before the garages.
  { area: area([[-4.2, 7], [13, 7.9], [13, 9.3], [-4.2, 9.3]]), feather: 0.35, level: () => YARD },
  // Floors dug in the bank: the garages, the lower store.
  { area: area([[1.05, -1.2], [12.95, -1.2], [12.95, 7.6], [1.05, 7.6]]), feather: 0.25, level: () => YARD - 0.1 },
  { area: area([[-3.2, -0.25], [0.95, -0.25], [0.95, 6.5], [-3.2, 6.5]]), feather: 0.25, level: () => YARD - 0.1 },
];
