// Plan and ground of house 132-65 (BD TOPO 216583914 and 216583913, one house under one roof on the IGN LiDAR): u runs eastwards from the eave on the yard, v southwards.
export const verandaHouseAt = (u, v) => [-45 + 0.9798 * u + 0.2 * v, 222.1 - 0.2 * u + 0.9798 * v];

/** Concrete floor before the two garages, under the gallery (Street View J2ej4FZg, October 2024). */
export const VERANDA_YARD = -5.9;
/** Floor of the open shed against barn 130. */
export const SHED_FLOOR = -10.2;

export const verandaHouseFloors = [
  // The floor goes in as far as the back of the garages and on under the south deck; the survey left the bank of the old slope there.
  { a: [-44.8, 222.1], along: [0.2, 0.9798], u: [0.1, 10.4], d: [-3.8, 0.9], level: VERANDA_YARD, feather: 0.12 },
  // Open shed of barn 130 below the deck, dug into the garden as far as its back wall.
  { a: [-43, 238.95], along: [0.9947, -0.1026], u: [0.1, 6.28], d: [-3.97, 0.4], level: SHED_FLOOR, feather: 0.12 },
];

/** Garden under the south deck: the survey filled in a bank under it that the panorama 7DNfy9Bu does not show. */
/** Brow of the yard: level up to there, then the grass falls to the lean-to and to barn 130 (IGN LiDAR). */
const BROW = [[-59.5, 233.2], [-57, 234.1], [-55.5, 235], [-54, 235.3], [-52.5, 235.1], [-51, 234.3], [-49.5, 233.3], [-48, 232.3], [-46.5, 231.8], [-44.9, 231.5]], YARD = -6.14;
const brow = (x) => { const i = Math.max(1, BROW.findIndex(([at]) => at >= x)), [a, b] = [BROW[i - 1], BROW[i]]; return a[1] + ((b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])))); };

export const verandaHouseEdits = [
  {
    area: [[-59.5, 229], [-44.9, 229], [-44.6, 234.4], [-49, 235.7], [-49.1, 237], [-53, 237.6], [-57, 236.4], [-59.5, 235]],
    level: (x, z) => YARD - 0.47 * Math.max(0, z - brow(x)) * 0.86,
    feather: 0.35,
  },
  {
    area: [[-1, 8.4], [12.6, 7.7], [12.6, 11.5], [-1, 11.6]].map((p) => verandaHouseAt(...p)),
    level: (x, z) => {
      const [u, v] = [0.9798 * (x + 45) - 0.2 * (z - 222.1), 0.2 * (x + 45) + 0.9798 * (z - 222.1)];
      return -5.95 - 0.17 * Math.max(0, u - 3.6) - 0.35 * Math.max(0, v - 9);
    },
    feather: 0.6,
  },
];

export const verandaHousePatches = [["verandaHouse", [-61, 220.8, -36, 240.2], 0.22]];
