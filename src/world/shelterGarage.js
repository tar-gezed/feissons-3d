// Plan and ground of garage 4 (BD TOPO 216583890) over its open shelter, and of its walled garden: u runs eastwards along the road, v southwards along the ridge.
// Four panoramas of the road and of the court solved on the roof of the IGN LiDAR; lower side from three more in the lane.
const [X, Z, C, D] = [-54.2, 47.55, 0.97014, 0.24254];
export const shelterGarageAt = (u, v) => [X + C * u + D * v, Z - D * u + C * v];
export const shelterGaragePlan = (x, z) => [C * (x - X) - D * (z - Z), D * (x - X) + C * (z - Z)];

/** Floor of the shelter and lawn, almost level behind the wall of the lane. */
export const SHELTER = 47.12;
/** Garden wall with its fence, x, z and level of its top: along the lane, then above the yard of barn 136. */
export const GARDEN_FENCE = [[-55.75, 57.4, 48.05], [-54.2, 62.9, 47.65], [-46.35, 61.35, 47.6]];
/** Cast kerb wall between the road and the garage, x, z and level of its top. */
export const ROAD_KERB = [[-57.1, 47.7, 51.6], [-54.4, 47.1, 51.36], [-50.28, 46.2, 51.02]];

export const shelterGarageEdits = [
  { area: [[-55.55, 57.5], [-54.05, 62.72], [-46.4, 61.2], [-44.3, 60.3], [-45.6, 54.2], [-47.2, 54.6], [-48.0, 54.9], [-48.7, 54.95]], level: (_x, z) => SHELTER - 0.045 * Math.max(0, z - 57), feather: 0.06 },
  { area: [[-3.95, 5.05], [3.53, 5.05], [3.53, 10.4], [-3.95, 9.4]].map((p) => shelterGarageAt(...p)), level: () => SHELTER, feather: 0.05 },
];
