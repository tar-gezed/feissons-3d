// Chalet 121, on the drive below the church, solar panels on its south slope. Roof from the LiDAR HD, road gable and north side measured on the
// panoramas BGK_W6 and 8mpWlK (October 2024). `u` runs from the drive to the gable of the road, `v` from the north side to the terrace.
const C = 0.90996, S = 0.41469;
/** Plan of the scene from the frame of the chalet. */
export const solarChaletAt = (u, v) => [184.7 + C * u + S * v, 97.6 - S * u + C * v];
/** Slab of the terrace under the south eave. */
export const SLAB = 52.74;
export const SLAB_PLAN = [[3.4, 11.4], [9.0, 11.4], [9.0, 14.3], [3.4, 14.3]];
export const solarChaletEdits = [{ area: SLAB_PLAN.map(([u, v]) => solarChaletAt(u, v)), level: () => SLAB - 0.06, feather: 0.7 }];
