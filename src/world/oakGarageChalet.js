// Plan and ground of chalet 76 above the hairpin of the village road (BD TOPO 216583893): u runs eastwards along the garages, v southwards to the yard.
export const oakGarageAt = (u, v) => [95.8 + 0.9396 * u - 0.3423 * v, 103.2 + 0.3423 * u + 0.9396 * v];

/** Yard and floor of the garages. */
export const OAK_YARD = 38;

export const oakGarageFloors = [
  // Garages, open bay and foot of the stair, dug into the slope behind the front wall.
  { a: oakGarageAt(0, -0.25), along: [0.9396, 0.3423], u: [-0.25, 14.5], d: [-5.4, 0.1], level: OAK_YARD - 0.03, feather: 0.12 },
];

/** Yard before the doors, flat: the survey swells the ground against the front wall. */
export const oakGarageEdits = [
  { area: [[-0.2, -0.9], [14.3, -0.9], [14.3, 1.9], [-0.2, 1.9]].map((p) => oakGarageAt(...p)), level: () => OAK_YARD + 0.005, feather: 0.7 },
];

export const oakGaragePatches = [["oakGarage", [94, 95, 112.5, 110], 0.2]];
