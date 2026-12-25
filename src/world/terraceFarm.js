// House 42 at the car park of Le Villard, on the slope between the road and the lower lane: cart shed towards the road, yard on its
// east side, ramp down to the terrace in front of the balcony. Savoie PCRS for the plan, IGN LiDAR HD for the roof and the ground,
// panoramas 08j6eR, VDHGHQ, WP0wsJ, Sh1AwQ, rkezi0, DcE6HI, Wg7TZo and iWeUCX (October 2024) solved on the corners of the roof.

/** Plan of the house: u from its east side towards the west, v from the valley front towards the road. */
export const terraceFarmAt = (u, v) => [-71.7 - 0.92253 * u - 0.38596 * v, 283.5 + 0.38596 * u - 0.92253 * v];

/** Stone wall that holds the ramp above the kitchen garden: x, z, level of the ramp, ground of the garden. */
export const RAMP_WALL = [
  [-60.2, 273.2, -17.33, -17.6], [-61.5, 275, -17.7, -18.3], [-63.25, 278.1, -18.48, -19.3], [-64.95, 280.9, -19.05, -20], [-66.65, 283.5, -19.46, -20.4], [-68.1, 285.7, -19.68, -20.6],
];
/** Stone wall round the terrace, up to the back of the long shelter: x, z, terrace, ground at its foot. */
export const TERRACE_WALL = [[-68.1, 285.7, -19.68, -20.6], [-66.2, 288.8, -19.84, -21.05], [-64.3, 291.7, -19.95, -21.7], [-66.55, 294.5, -19.95, -22], [-70.1, 298, -19.95, -21.6]];
/** Concrete wall between the yard and the ramp: x, z, top. */
export const YARD_WALL = [[-63.15, 271.35, -16.7], [-64.6, 273.5, -16.66], [-66.9, 276.9, -16.68], [-69.2, 280.5, -17], [-69.98, 283.1, -17.1]];

const beside = (line, d, level) => line.map((p, i) => {
  const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] + ((b[1] - a[1]) / l) * d, p[1] - ((b[0] - a[0]) / l) * d, p[level]];
});
/** Level of the ramp, from its distance to the road. */
const ramp = (x, z) => {
  const s = Math.max(-1, (z - 271.5) * 0.841 - (x + 59.1) * 0.541), line = [[-1, -16.82], [0, -17.02], [2, -17.33], [4.2, -17.7], [7.8, -18.48], [11.1, -19.05], [14.2, -19.46], [17, -19.68]];
  const i = Math.max(1, line.findIndex(([at]) => at >= s)), [a, b] = s > 17 ? [line[6], line[7]] : [line[i - 1], line[i]];
  return a[1] + ((b[1] - a[1]) * Math.min(1, (s - a[0]) / (b[0] - a[0])));
};
const yard = (x, z) => -16.3 - 0.055 * Math.max(0, z - 271) - 0.06 * Math.max(0, x + 70);
const terrace = (x, z) => -19.7 - 0.03 * Math.max(0, (z - 284.5) * 0.92 + (x + 70) * 0.38);

export const terraceFarmEdits = [
  // Front of the cart shed: the road rises towards the west.
  { width: 1.3, feather: 0.9, points: [[-85.8, 273.6, -15.3], [-81.6, 272.8, -15.4], [-78, 272, -15.72], [-75, 271.4, -15.95]] },
  { area: [[-74.9, 270.8], [-63.4, 270.8], [-63.5, 271.4], [-64.9, 273.7], [-67.2, 277.1], [-69.5, 280.7], [-70.3, 282.9], [-70.5, 283], [-75.3, 272.2]], feather: 0.14, level: yard },
  { area: [[-70.64, 282.4], [-80.4, 286.5], [-80.8, 287.5], [-82, 289.9], [-79, 294], [-75, 297.4], [-70.2, 297.7], [-66.7, 294.4], [-64.5, 291.7], [-66.35, 288.7], [-68.3, 285.5]], feather: 0.25, level: terrace },
  { area: [[-59.2, 270.7], [-62.9, 270.9], [-63.2, 271.35], [-64.68, 273.5], [-66.98, 276.9], [-69.28, 280.5], [-70.06, 283.1], [-70.1, 283.5], [-68.3, 285.7], [-66.85, 283.4], [-65.15, 280.8], [-63.45, 278], [-61.7, 274.9], [-60.4, 273.1]], feather: 0.12, level: ramp },
  { width: 0.9, feather: 0.6, points: beside(RAMP_WALL, 0.75, 3) },
  { width: 0.9, feather: 0.6, points: beside(TERRACE_WALL.slice(0, 3), 0.75, 3) },
  { width: 0.5, feather: 0.35, points: beside(TERRACE_WALL.slice(2), 0.52, 3) },
];
export const terraceFarmPatches = [["terraceFarm", [-76, 266, -56, 302], 0.2]];
