// House 130 above the car park of Le Villard: concrete terrace along its valley front, held by a dry stone wall. Savoie PCRS for the
// plan, LiDAR for the levels, panoramas 08j6eR, VDHGHQ, WP0wsJ, DcE6HI, Wg7TZo and 7DNfy9 (October 2024) solved on its roof.

/** Level of the terrace. */
export const TERRACE = -10.58;
/** Wall at its edge: x, z, top, ground at the foot. */
export const TERRACE_EDGE = [
  [-72.4, 252.65, TERRACE, -10.98], [-70, 252.05, TERRACE, -11.2], [-66, 251.35, TERRACE, -11.28], [-61, 250.35, TERRACE, -11.4], [-58, 249.35, TERRACE, -11.35], [-55.5, 248.15, TERRACE, -11.2],
  [-52.5, 246.85, TERRACE, -11.2], [-50.3, 245.8, TERRACE, -10.85],
];
const foot = TERRACE_EDGE.map(([x, z, , y], i) => {
  const a = TERRACE_EDGE[Math.max(0, i - 1)], b = TERRACE_EDGE[Math.min(TERRACE_EDGE.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [x - ((b[1] - a[1]) / l) * 0.75, z + ((b[0] - a[0]) / l) * 0.75, y];
});
export const boardedHouseEdits = [
  { area: [[-72.6, 246.8], [-67, 246.3], [-62, 245.8], [-47.4, 241.7], [-45.5, 243.6], [-50.2, 245.65], [-52.4, 246.65], [-55.4, 247.95], [-57.9, 249.15], [-60.9, 250.15], [-66, 251.15], [-70, 251.85], [-72.5, 252.45], [-73.2, 249]], feather: 0.2, level: () => TERRACE },
  { width: 0.9, feather: 0.7, points: foot },
];
export const boardedHousePatches = [["boardedHouse", [-76, 242, -42, 256], 0.2]];
