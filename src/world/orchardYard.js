// Garden of the chalet of the orchard (134): lawns held by old railway sleepers between posts, along the lane, at the mouth of the
// drive and under the planted bank of the front. Plan from the Savoie PCRS and from photograph 4 of Christmas 2026, whose camera was
// solved on the roofs of 81, 128 and 134; heights of the lane and of the lawns from the LiDAR, which had smoothed the steps into slopes.

/** Lines of sleepers from west to east, seen from the south: plan, level of the top, level of the ground in front. */
export const LANE_SLEEPERS = [[-66.45, 152.12, 19.2, 18.58], [-64.02, 152.13, 19.32, 18.7], [-60.8, 152.02, 19.46, 18.83], [-57.9, 151.83, 19.55, 18.9], [-55.35, 151.61, 19.63, 18.98], [-53.7, 151.5, 19.63, 19.0]];
export const MOUTH_SLEEPERS = [[-52.7, 147.3, 20.4, 19.86], [-49.6, 148.25, 20.12, 19.46], [-46.6, 149.2, 19.86, 19.16], [-43.5, 149.8, 19.66, 19.03], [-42.2, 150.65, 19.5, 18.96]];
export const FRONT_SLEEPERS = [[-57.84, 140.1, 21.65, 21.17], [-56.59, 139.52, 21.86, 21.36], [-54.94, 139.27, 21.95, 21.45], [-52.1, 139.24, 21.88, 21.4], [-49.83, 138.93, 21.98, 21.5], [-47.76, 138.3, 22.02, 21.6]];

/** The line moved by d metres towards its front, at the level that `pick` reads on each point. */
const aside = (line, d, pick) => line.map((p, i) => {
  const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] - ((b[1] - a[1]) / l) * d, p[1] + ((b[0] - a[0]) / l) * d, pick(p)];
});
export const orchardYardEdits = [LANE_SLEEPERS, MOUTH_SLEEPERS, FRONT_SLEEPERS].flatMap((line, i) => [
  { width: i === 2 ? 0.9 : 1.3, feather: i === 2 ? 0.4 : 0.9, points: aside(line, i === 2 ? -0.55 : -0.75, (p) => p[2] - 0.07) },
  { width: i === 2 ? 0.7 : 1, feather: 0.05, points: aside(line, i === 2 ? 0.25 : 0.4, (p) => p[3]) },
]);
export const orchardYardPatches = [["orchardYard134", [-69, 136, -40, 154], 0.2]];
