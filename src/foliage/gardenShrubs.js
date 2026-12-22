// Shrubs of the gardens and banks, placed from the street panoramas of October 2024. The profiles with
// `bakedTrees` draw them as small path-traced trees (workers/forestWorker.js); the others as leafy
// volumes of the "hedge" batch (buildings/landmarks/planting.js).
const EVERGREEN = 0x4b6433;
const BOXY = 0x5b7038;
const AUTUMN = 0x7b6b43;
const GOLD = 0x7b7742;
const RED = 0x6e5641;

// x, z, radius, height, colour
export const SHRUBS = [
  // Garden of 153, along the Route du Couvent.
  [25.4, -61.9, 1.65, 2.9, EVERGREEN], [27.0, -62.7, 1.2, 2.3, EVERGREEN], [18.2, -61.9, 1.25, 2.8, AUTUMN],
  [16.6, -62.2, 1.1, 2.5, RED], [20.7, -62.9, 0.85, 1.9, GOLD], [22.4, -63.2, 1.0, 1.7, BOXY], [29.6, -62.9, 1.0, 2.2, BOXY],
  // Garden above the lane, left of shed 141.
  [127.3, 2.1, 1.0, 1.9, AUTUMN], [125.7, 1.5, 1.15, 2.0, BOXY], [123.8, 1.0, 1.1, 1.7, GOLD], [122.0, 0.3, 1.2, 2.2, BOXY], [120.2, -0.8, 1.3, 2.5, BOXY], [128.4, 3.6, 0.5, 1.0, RED],
  // Yard of 170: euphorbia and lavender on the wall, elder behind the house.
  [-102.3, -31.4, 0.75, 0.8, BOXY], [-103.7, -31.2, 0.85, 0.95, EVERGREEN], [-100.9, -31.0, 0.6, 0.6, GOLD], [-105.4, -31.4, 0.8, 1.2, GOLD],
  [-95.6, -15.4, 0.55, 0.6, BOXY], [-96.2, -13.6, 0.7, 0.7, GOLD], [-109.4, -16.6, 0.5, 0.8, EVERGREEN],
  // Ash suckers in front of 103.
  [-151.2, 209.5, 0.6, 2.2, BOXY], [-150.0, 210.3, 0.45, 1.6, BOXY],
  // Kitchen garden of 128: cotoneaster over the wall, dahlias and vegetables behind.
  [-41.2, 168.1, 0.7, 0.75, RED], [-40.0, 167.9, 0.8, 0.7, RED], [-38.7, 167.6, 0.75, 0.8, RED], [-37.4, 167.3, 0.8, 0.7, AUTUMN], [-36.1, 166.9, 0.7, 0.7, RED],
  [-34.6, 165.6, 0.6, 1.0, BOXY], [-33.2, 165.2, 0.65, 1.1, BOXY], [-31.8, 164.6, 0.6, 1.0, EVERGREEN], [-36.4, 164.9, 0.5, 0.8, BOXY],
  [-39.2, 165.2, 0.45, 0.55, BOXY], [-40.4, 165.6, 0.45, 0.5, EVERGREEN], [-38.0, 164.6, 0.45, 0.55, BOXY],
];

/** Hue byte of the baked foliage (0 green, 0.6 yellow-green, 0.8-1 orange) and brightness of a shrub. */
export const shrubTone = (shade) =>
  ({ [EVERGREEN]: [0.02, 0.15], [BOXY]: [0.3, 0.45], [AUTUMN]: [0.86, 0.35], [GOLD]: [0.68, 0.7], [RED]: [0.97, 0.12] })[shade];

// Surveyed trees recognised on the panoramas: x, z, type (0 conifer, 1 broadleaf, -1 none), hue, brightness.
const RECOGNIZED = [
  [-190.6, -142.6, 1, 0.62, 1], [-192.6, -152.6, 1, 0.64, 0.95], // golden ash of 109
  [199.4, 56.6, 1, 0.7, 0.9], // tall yellow birch behind 83
  [248.6, 10.6, 1, 0.5, 1], // willow of 71
  [73.8, 179.8, -1, 0, 0], // nothing in front of 82
  [180.6, 34.6, -1, 0, 0], // the apple tree of 122, 4 m off: see GARDEN_TREES
];
export function recognizedTree(x, z) {
  const found = RECOGNIZED.find((t) => Math.hypot(t[0] - x, t[1] - z) < 1);
  return found && { type: found[2], hue: found[3], bright: found[4] };
}

// Trees of the panoramas that the survey missed: x, z, height, crown, hue, brightness.
export const GARDEN_TREES = [
  [176.5, 32.5, 5.6, 6.2, 0.34, 0.7], // apple tree in the yard of 122
];
