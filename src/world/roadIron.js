// Every piece of iron in the roads and lanes, in one place, so that no two of them ever touch: the unit test
// roadIron.test.js wants IRON_GAP metres between any two. A small village: about ten covers, no more.
export const IRON_GAP = 20;

// Drains and gratings drawn with the place they belong to: a point, or the two ends of a channel across a lane.
export const DRAINS = {
  bendLane: [[6.05, 163.05], [4.15, 163.5]],
  gardenDrive: [[9.35, 93.75], [13.6, 94.25]],
  fountainLane: [[-96.25, 251.85], [-93.35, 255.2]],
  villardStreet: [[-103.25, 285.62], [-97.46, 284.43]],
  saletteNorth: [[-112.42, -99.38], [-109.8, -99.57]],
  saletteSouth: [[-111.65, -75.75], [-109, -75.94]],
  churchTrough: [[247.95, 62.45]],
  couventFountain: [[-45.5, -53.36]],
  washHouse: [[-71.26, 22.65]],
  schoolBay: [[-37.2, 9.75]],
  gardenCorner: [[112.83, -0.43]],
};

// Pieces of the roads themselves (buildings/landmarks/streetIron.js), measured on the Savoie PCRS (5 cm).
export const ROUND_COVERS = [
  [-43.2, 72.65, "rust"], [-73.42, 44.52, "brown"], [179.89, 22.71, "brown"], [114.47, 221.94, "brown"],
  [-155.18, 189.82, "brown"], [-46.6, 294.88, "brown"], [-102.42, -50.82, "rust"],
];
// Centre, side, direction in degrees (from east towards south).
export const GULLIES = [[-141.11, 226.85, 0.5, -27], [86.06, -28.26, 0.5, 33]];
export const SQUARE_COVERS = [[80.07, 129.02, 0.47, 39]];
