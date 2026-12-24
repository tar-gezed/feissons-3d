// Chalet 120, between the road and the car park of the church (one roof over the pieces 120, 83, 162 and 163 of the BD TOPO).
// Levels and edges of the roof from the LiDAR HD; fronts measured on the panoramas BGK_W6, Z56dnu, IHmXat, 3_8KMG and GlJtp4
// (October 2024), solved on that roof. `u` runs from the gable of the valley to the gable of the road, `v` from the north eave to the south one.
const C = 0.85806, S = 0.51354;
/** Plan of the scene from the frame of the chalet, whose origin is near the north-west corner of its roof. */
export const loggiaChaletAt = (u, v) => [204.4 + C * u + S * v, 59.2 - S * u + C * v];
/** Flagstones of the porch, before the entrance, and floor of the terrace. */
export const PORCH = 63.13, TERRACE = 63.05;
/** Edge of the flagstones, past the posts of the porch. */
export const FLAGSTONES = [[10.6, 1.2], [12.2, 0.95], [13.1, 1.5], [13.35, 3.1], [13.0, 4.9], [13.15, 6.3], [12.1, 6.9], [10.6, 6.75]];
const plan = (points) => points.map(([u, v]) => loggiaChaletAt(u, v));
export const loggiaChaletEdits = [
  { area: plan(FLAGSTONES), level: () => PORCH - 0.05, feather: 1 },
  // The meadow passes below the terrace.
  { area: plan([[7.5, 13.1], [11.9, 13.1], [11.9, 14.2], [7.5, 14.2]]), level: () => 62.45, feather: 0.8 },
];
