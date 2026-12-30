// House 80 below the main lane (BD TOPO 83863), boarded with larch over its white render: ground of its forecourt, of the landing on its west side and of
// its slate terrace. Four photographs of December 2026 solved together (2 to 3 pixels of residual); edges of the paving from the PCRS orthophoto.

/** Level of the entrance on the west side, and its slab on the plan: from the foot of the stair to its south end. */
export const LANDING = 45.85, SLAB = { edge: -1.9, from: 49.1, wall: 50.05, to: 53.72 };
/** Rubble wall under the edge of the forecourt, concrete wall that holds the path below it, handrail of the path. */
export const PARKING_WALL = [[-2.12, 48.2], [-3.95, 47.2], [-6.3, 44.4]];
export const PATH_WALL = [[-0.8, 50.02], [-1.95, 50.02], [-3.5, 49.35], [-5.9, 48.2]];
export const PATH_RAIL = [[-1.95, 49.86], [-3.55, 48.62], [-5.2, 47.35]];
/** Outline of the slate terrace, round the south-west corner of the house. */
export const TERRACE = [[-4.7, 49.5], [-4.3, 53.3], [-3.6, 54.6], [-3.5, 58.8], [-2.5, 59.2], [4.2, 58.95], [4.2, 56.6], [-0.4, 56.6], [-0.4, 49.5]];

/** Its south strip goes on in plain concrete to the dry-stone wall of the garden, along the shed. */
export const APRON = [[4.2, 56.6], [4.2, 58.95], [9.9, 59.1], [9.95, 57.3], [8.9, 56.7]], GARDEN_WALL = [[9.95, 59.1], [9.75, 61.5], [9.2, 65]];
/** Shed of old boards east of the garden: u along its north gable, v towards the south-west. */
export const shedAt = (u, v) => [13 + 0.909 * u - 0.418 * v, 58.7 + 0.418 * u + 0.909 * v];

const clamp = (t) => Math.max(0, Math.min(1, t));
/** Asphalt before the north gable. */
export const forecourt = (x, z) => 46.6 - 0.072 * Math.max(x, -0.5) - 0.05 * Math.max(0, -0.5 - x) + 0.05 * Math.max(0, 48 - z);
/** Path of slates between its two walls. */
export const path = (x) => 45.62 - 0.33 * clamp((-1.95 - x) / 4.2);
/** Terrace, falling gently with the meadow. */
export const terrace = (_x, z) => 44.2 - 0.12 * Math.max(0, z - 50);

export const larchHouseEdits = [
  { area: [...TERRACE.slice(0, 7), [0.4, 56.2], [0.4, 49.5]], level: terrace, feather: 0.35 },
  { area: [[4, 56.2], [4, 58.95], [9.9, 59.1], [9.95, 57.3], [8.9, 56.5], [8, 56.2]], level: terrace, feather: 0.2 },
  { area: [[0.2, 48.6], [-2.1, 48.6], [-2.12, 48.2], [-3.95, 47.2], [-6.3, 44.4], [-7, 45.1], [-6.6, 46.8], [-5.9, 48.08], [-3.5, 49.23], [-1.95, 49.93], [0.2, 49.93]], level: path, feather: 0.14 },
  { area: [[-6.3, 44.4], [-3.95, 47.2], [-2.12, 48.2], [-2.0, 47.85], [-0.6, 47.85], [-0.6, 49.1], [8.3, 49.1], [8.3, 47.4], [9, 45], [4, 43.6], [-3, 43.2]], level: forecourt, feather: 0.16 },
];
export const larchHousePatches = [["larchHouse", [-8, 42.5, 10.5, 61], 0.2]];
