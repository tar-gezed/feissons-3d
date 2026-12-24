/**
 * Village hall: frame of its flat roof, taken along the lawn front. `u` runs south from the north-west corner,
 * `inset` goes in from the edge of the roof. The front is glazed under the overhang, the entrance stands further back.
 */
const ALONG = [0.4307, 0.9025], IN = [0.9025, -0.4307], CORNER = [251.99, 19.78];
export const hallAt = (u, inset) => [CORNER[0] + ALONG[0] * u + IN[0] * inset, CORNER[1] + ALONG[1] * u + IN[1] * inset];
export const HALL_ROOF = [CORNER, [269.41, 22.16], [278.69, 40.63], [264.76, 46.54]];
/** Parapet at the end of the north wall: `along` it from the corner of the roof, `inside` from its outer face. */
export const PARAPET = 0.3;
const parapetAt = (along, inside) => [CORNER[0] + 0.9907 * along - 0.1354 * inside, CORNER[1] + 0.1354 * along + 0.9907 * inside];
/** Length of the lawn front, level of its floor. */
export const HALL_LENGTH = 29.65, HALL_FLOOR = 70.65;

/** Pale concrete under the overhang, and its return along the south end. */
export const HALL_TERRACE = [hallAt(0.55, -0.5), hallAt(HALL_LENGTH, -0.5), [264.45, 49.15], [268.85, 47.4], [268.05, 45.2], hallAt(HALL_LENGTH - 0.2, 1.4), hallAt(10.95, 1.4), hallAt(10.95, 3.2), parapetAt(3.95, 0.27), parapetAt(0.1, 0.27)];

export const villageHallEdits = [
  // Bank behind the parapet, down to the lawn at its end.
  { width: 0.9, feather: 0.6, points: [[...parapetAt(-0.3, -0.45), 70.72], [...parapetAt(0.4, -0.45), 70.98], [...parapetAt(1.4, -0.45), 71.36], [...parapetAt(2.6, -0.45), 71.74], [...parapetAt(4.2, -0.45), 72.05]] },
  { area: [hallAt(0.6, -0.7), hallAt(HALL_LENGTH + 0.2, -0.7), hallAt(HALL_LENGTH - 0.3, 3.6), hallAt(3, 3.6), parapetAt(4.4, 0.55), parapetAt(-0.1, 0.55)], level: () => HALL_FLOOR - 0.04, feather: 0.2 },
  // Foot of the parapet: the whole step of the ground is inside its thickness.
  { area: [parapetAt(-0.05, 0.12), parapetAt(4.4, 0.12), parapetAt(4.4, 1), parapetAt(-0.05, 1)], level: () => HALL_FLOOR - 0.04, feather: 0.01 },
];
