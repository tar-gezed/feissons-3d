// Bank above the lane between the covered fountain and the bend of house 125: steep, overgrown, held by a few big stones and by the cement walls of a
// lay-by. Panoramas WMmd_q, 7DOlno, XKZTkz and cxVDCI (October 2024), levels of the IGN LiDAR, which shows the lay-by dug into the bank.

/** Lay-by, its floor and the top of its walls: foot of the raking wall, both ends of the back wall, foot of the short wall. */
export const LAYBY = { from: [11.55, 80.25], left: [12.85, 79.95], right: [13.72, 81.05], to: [13.42, 81.5], floor: 33.72, top: 35.66 };
/** Foot of the bank along the lane, down hill: x, z, lane, then the place and the level of its crest. */
export const BANK = [
  [[6.4, 77.35, 34.42], [7.2, 76.25, 35.6]], [[7.7, 78.2, 34.22], [8.6, 77.1, 35.95]], [[8.75, 79.1, 33.98], [9.7, 78, 36.0]], [[9.75, 79.9, 33.86], [10.7, 78.8, 36.15]], [[10.9, 80.3, 33.76], [11.6, 79.1, 36.4]],
];
export const LOW_BANK = [
  [[13.05, 82.2, 33.52], [14.4, 81.8, 36.0]], [[12.95, 83.4, 33.32], [14.4, 83.1, 35.45]], [[13.45, 85, 32.98], [14.9, 84.5, 35.1]], [[14.15, 86.5, 32.74], [15.6, 86, 34.85]], [[14.85, 88, 32.58], [16.2, 87.5, 34.75]],
];

const { from, left, right, to, floor, top } = LAYBY, away = ([x, z], dx, dz) => [x + dx, z + dz];
/** Strips of level ground: the lane half a metre before the foot of the bank, the crest behind it. */
const strips = (bank) => [
  { width: 0.4, feather: 0.6, points: bank.map(([[x, z], [cx, cz, y]]) => [x + (cx - x) * 0.82, z + (cz - z) * 0.82, y]) },
  { width: 0.7, feather: 0.35, points: bank.map(([[x, z, y], [cx, cz]]) => { const l = Math.hypot(cx - x, cz - z); return [x - ((cx - x) / l) * 0.5, z - ((cz - z) / l) * 0.5, y]; }) },
];
export const laneBankEdits = [
  ...strips(BANK), ...strips(LOW_BANK),
  { width: 0.5, feather: 0.5, points: [[...away(left, 0.42, -0.55), top + 0.1], [...away(right, 0.55, -0.42), top + 0.1]] },
  // Along the raking wall and the short one.
  { width: 0.35, feather: 0.25, points: [[...away(from, -0.1, -0.42), floor + 0.25], [...away(left, -0.15, -0.45), top - 0.05]] },
  { width: 0.3, feather: 0.3, points: [[...away(right, 0.45, 0.2), top - 0.05], [...away(to, 0.45, 0.25), top - 0.35]] },
  { area: [away(from, -0.7, 0.5), from, left, right, to, away(to, -0.6, 0.6)], feather: 0.06, level: () => floor },
];
export const laneBankPatches = [["roadsideLaneBank", [8, 70, 20, 80], 0.2], ["roadsideLaneBankLow", [10, 80, 20, 92], 0.2], ["roadsideLaneFountainFoot", [-4, 78, 8, 80], 0.2]];
/** Brambles and hazel on the bank: x, z, radius, height, fresh green or turning. Read by foliage/gardenShrubs.js; the dry grass leaves them room. */
export const BANK_SHRUBS = [
  [7.35, 76.35, 0.9, 1.9, true], [6.7, 74.9, 1.1, 2.3, false], [8.7, 77.35, 0.7, 0.9, false], [10.1, 78.7, 0.65, 0.8, true], [11, 79.6, 0.6, 0.7, false],
  [14.3, 82.7, 0.7, 0.9, true], [14.5, 84.4, 0.75, 0.9, false], [15.2, 86.2, 0.7, 0.9, true], [15.9, 87.7, 0.8, 1, false],
];
