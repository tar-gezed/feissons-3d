// Long farm of the upper village (landmarks/longFarm.js): house across the west end of its barn. The survey let the bank run under the eaves,
// where it saw nothing; panoramas sPvjbZ, pVV2ir and zRlusY (October 2024) show a level apron before the garage and the doors, held at its
// corner by stacked stones, and the grass one metre higher along the gable, up to the cellar windows.

/** Frame of the farm: `s` along the barn from the west wall of the house, `t` from the ridge towards the road (roofs of the IGN LiDAR). */
export const farmAt = (s, t) => [61.85 + 0.84476 * s - 0.53514 * t, 153.76 + 0.53514 * s + 0.84476 * t];
const along = (x, z) => 0.84476 * (x - 61.85) + 0.53514 * (z - 153.76), across = (x, z) => 0.84476 * (z - 153.76) - 0.53514 * (x - 61.85);
const slide = (value, from, to) => Math.max(0, Math.min(1, (value - from) / (to - from)));

/** Levels before the garage, before the doors, and on the grass along the gable. */
export const APRON = 26.55, DOORSTEP = 26.95, GABLE_GRASS = 25.35;
/** Stacked stones at the corner of the apron: [x, z, top, foot]. */
export const APRON_WALL = [[...farmAt(11.25, 16.78), 26.62, 25.2], [...farmAt(12.4, 16.78), 26.6, 25.3], [...farmAt(13.5, 16.6), 26.35, 25.45]];

const area = (points) => points.map(([s, t]) => farmAt(s, t));
/** Apron: up from the garage to the doors, then down along the barn. */
function apron(x, z) {
  const s = along(x, z), t = across(x, z), door = APRON + (DOORSTEP - APRON) * slide(t, 12.7, 10.9);
  return door - 0.42 * slide(s, 17.2, 21) - 0.2 * slide(s, 12.6, 14) * slide(t, 7, 9);
}
export const longFarmEdits = [
  { area: area([[-0.8, 16.4], [10.9, 16.4], [13.6, 16.92], [13.6, 18.2], [10.8, 19.4], [-0.8, 19.4]]), feather: 1.8, level: (x, z) => GABLE_GRASS - 0.13 * Math.max(0, across(x, z) - 16.7) },
  { area: area([[11, 16.6], [13.3, 16.6], [13.7, 8.6], [17.6, 7.5], [21, 7.2], [21, 5.5], [11, 5.5]]), feather: 0.9, level: apron },
  // The apron stops in the thickness of the stones.
  { area: area([[10.9, 16.9], [13.3, 16.92], [13.3, 17.6], [10.9, 17.6]]), feather: 0.06, level: () => GABLE_GRASS - 0.02 },
];
export const longFarmPatches = [["longFarm", [48, 160, 76, 180], 0.25]];
