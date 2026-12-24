// House 99 « Les 4 Bassins », above the church road: workshops and garages on a paved yard, a terrace over the arch, a glazed
// balcony, a paved terrace on the roof of the workshops, a shelter with its hearth behind. IGN LiDAR HD for the roofs, the
// yard and the terraces, Savoie PCRS for the paving, the stair and the deck, panoramas 74tMXR, cW2s4R, rr82Ul, OA9K5Q, OAoi3F
// and GlJtp4 (October 2024) solved on the corners of the roof.

/** Plan of the house: u along its front towards the south-east, v uphill from the front edge of the roof. */
export const basinHouseAt = (u, v) => [172.95 + 0.92193 * u + 0.38736 * v, 18.75 + 0.38736 * u - 0.92193 * v];
/** Terrace over the arch, paved terrace above the workshops, floor of the shelter. */
export const DECK = 66.2, PAVED = 65.98, SHELTER = 66.36;
/** Yard: it falls towards the fountain. */
export const yardAt = (u) => 63.1 - 0.02 * u;

/** Stair in the bank: its foot and its head [x, z, level], number of risers. */
export const BANK_STAIR = { from: [164.76, 13.62, PAVED], to: [161.46, 18.27, 63.24], width: 1.05, count: 16 };
/** Outline of the paved terrace. */
export const PAVING = [basinHouseAt(-8.3, 1.32), [165.1, 13.75], [164.3, 13.25], [165.5, 11.95], [167.3, 11.85], [171.4, 8.45], [173.9, 7.75], basinHouseAt(-2.6, 9.5), basinHouseAt(0.8, 9.5), basinHouseAt(0.8, 1.32)];

const local = (x, z) => 0.92193 * (x - 172.95) + 0.38736 * (z - 18.75);
const area = (...points) => points.map((p) => basinHouseAt(...p)), yard = (x, z) => yardAt(local(x, z));
const { from, to } = BANK_STAIR, along = (t, d) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t + d];

export const basinHouseEdits = [
  // The LiDAR has no ground under the roofs: paved terrace first, then the rooms and the porch level with the yard.
  { area: [...PAVING.slice(1, 7), ...area([-2.6, 9.9], [0.9, 9.9], [0.9, 1.02], [-8.75, 1.02])], level: () => PAVED - 0.03, feather: 0.14 },
  { area: area([-9.06, 0.28], [-8.55, 0.7], [0.75, 0.7], [0.75, 0.9], [5.3, 0.9], [5.3, 2.3], [12.3, 2.3], [12.3, 0], [11.25, -0.2], [11.1, -1.2], [-7.9, -1.2], [-9.2, -3.7], [-10.15, -3.75], [-9.62, -1.4]), level: yard, feather: 0.14 },
  // Shelter and lean-to dug into the bank, landing in front of the door of the lean-to.
  { area: area([3.4, 10.5], [3.4, 13.95], [15.35, 13.95], [15.35, 11.4], [15.6, 10.2], [15.4, 9.4], [11.5, 9.4], [11.5, 10.5]), level: () => SHELTER - 0.04, feather: 0.16 },
  { area: area([1.6, 10.8], [1.6, 12.8], [3.4, 12.8], [3.4, 10.8]), level: () => 66.42, feather: 0.7 },
  // Bed of the stair, grass level with its side.
  { width: 1.0, feather: 0.12, points: [along(0.02, -0.22), along(0.5, -0.2), along(0.97, -0.16)] },
];
export const basinHousePatches = [["basinHouse99", [158, 4, 180, 22], 0.25], ["roadsideRoadFountain", [180, 4, 204, 34], 0.25]];
