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
export const verandaHouseEdits = [
  {
    area: [[-1, 8.4], [12.6, 7.7], [12.6, 11.5], [-1, 11.6]].map((p) => verandaHouseAt(...p)),
    level: (x, z) => {
      const [u, v] = [0.9798 * (x + 45) - 0.2 * (z - 222.1), 0.2 * (x + 45) + 0.9798 * (z - 222.1)];
      return -5.95 - 0.17 * Math.max(0, u - 3.6) - 0.35 * Math.max(0, v - 9);
    },
    feather: 0.6,
  },
];

export const verandaHousePatches = [["verandaHouse", [-46.6, 220.8, -36, 240.2], 0.2]];
