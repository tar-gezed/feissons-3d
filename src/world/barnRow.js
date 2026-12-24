// Barn 29 with its boarded annexe and the long house 149, above the crossroads of Le Couvent. IGN LiDAR HD for the roofs and the
// ground, Savoie PCRS for the paving and the steps; panoramas MRh4PN, UvUQ2P, l5l04W, MKbOq9, b4DaA_, jbYfT3, n21lfl, KVqp8K and
// LazO7P (October 2024) solved on the corners of the roofs.

/** Annexe: u from its west wall towards the east, v from its south gable towards the south. */
export const annexeAt = (u, v) => [-56.67 + 0.89 * u + 0.456 * v, 4.945 - 0.456 * u + 0.89 * v];
/** Barn: u towards the east, v towards the south; the ridge runs along v. */
export const barnAt = (u, v) => [-67 + 0.971 * u + 0.239 * v, -0.239 * u + 0.971 * v];
/** Long house: u along its south front from the west corner, v towards the south. */
export const longAt = (u, v) => [-50.31 + 0.9615 * u + 0.2747 * v, -8.26 - 0.2747 * u + 0.9615 * v];

/** Deck and stone block of the annexe, floor behind the retaining wall, galleries of 149. */
export const DECK = 60.4, BLOCK = 60.1, TERRACE = 60.72, LOWER = 60.6, UPPER = 62.77;
/** Outer face of the retaining wall, in the frame of 149, from the shed to the corner of the house. */
export const RETAINING = { v: -0.95, from: -5.15, to: -0.02, thick: 0.4 };
/** Slabs laid in the grass, from the lane up to the lawn. */
export const SLABS = [[-45.5, 3.1], [-45.85, 2.35], [-46.2, 1.6], [-46.5, 0.85], [-46.8, 0.1], [-47.2, -0.6]];

const annexe = (...points) => points.map((p) => annexeAt(...p)), long = (...points) => points.map((p) => longAt(...p));

export const barnRowEdits = [
  // The survey took the deck for the ground: the garden falls away under it.
  { area: annexe([-1.6, 0.1], [4.8, 0.1], [4.8, 2.3], [-1.6, 2.3]), level: () => 59.35, feather: 0.7 },
  // Threshold of the arched cellar.
  { area: annexe([5.4, -3.0], [6.7, -3.0], [6.7, -0.4], [5.4, -0.4]), level: () => 58.35, feather: 0.5 },
  { area: annexe([6.0, -8.6], [9.0, -8.6], [9.0, -3.2], [6.0, -3.2]), level: () => 58.35, feather: 0.6 },
  // Paved terrace behind its wall; the lawn at the foot of that wall and along 149.
  { area: long([RETAINING.from - 0.2, -0.93], [9.6, -0.93], [9.6, 1.5], [RETAINING.from - 0.2, 1.5]), level: (x) => 58.4 + 0.02 * (x + 50), feather: 0.6 },
  { area: long([9.6, -0.9], [18.2, -0.9], [18.2, 0.9], [9.6, 0.9]), level: () => 58.85, feather: 0.7 },
  { area: long([RETAINING.from - 0.3, -5.4], [0.1, -5.4], [0.1, RETAINING.v - 0.13], [RETAINING.from - 0.3, RETAINING.v - 0.13]), level: () => TERRACE, feather: 0.01 },
];
/** Finer grid from the boulder wall of the garden to the terrace; it replaces the one of the wall alone. */
export const barnRowPatches = [["roadsideBarnRow", [-64, -14, -40, 14], 0.25]];
