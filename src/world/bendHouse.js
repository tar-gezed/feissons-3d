// House 3 in the bend of Le Villard: terrace over its garage, steps down from the road, lawn and bank. Panoramas VDHGHQ,
// WP0wsJ, 7DNfy9, fabnS8, SiJxNk and 0ABRCE (October 2024) solved together on the corners of the roof, Savoie PCRS.
const COS = 0.906, SIN = 0.423;
/** Plan of the house: x along its gables towards the terrace, t towards the valley; roof from t = 0 to 9.97. */
export const bendAt = (x, t) => [-50.7 + COS * x + SIN * t, 276.8 - SIN * x + COS * t];
export const TERRACE = -21.05, LANDING = -19.48, COURT = -24.35;
/** Steps from the road to the landing, from the landing to the terrace, from the terrace to the court: middle of both ends. */
export const STEPS = {
  road: { from: [-49.05, 269.75, -17.78], to: [-48.15, 274.45, LANDING], width: 1.3, count: 11 },
  terrace: { from: [-48.02, 276.5, LANDING], to: [-47.82, 278.75, TERRACE], width: 1.3, count: 9 },
  court: { from: [-40.05, 279.15, TERRACE], to: [-41.95, 284.7, -24.15], width: 1.1, count: 17 },
};
/** Wall that holds the road: [x, z, top]. */
export const ROAD_WALL = [[-48.1, 269.75, -17.72], [-45.9, 269.95, -17.62], [-43.9, 270.2, -17.6], [-41.7, 271.65, -17.68], [-39.6, 273.35, -17.76], [-38.1, 275, -17.86], [-36.7, 277.3, -18.02], [-35.4, 279.9, -18.2], [-34.3, 282.6, -18.4]];

const slope = ({ from, to, width }, drop) => ({ width: width + 0.1, feather: 0.25, points: [[from[0], from[1], from[2] - drop], [to[0], to[1], to[2] - drop]] });
const band = (width, ...points) => ({ width, feather: 0.6, points });
export const bendHouseEdits = [
  // Lawn between the steps and the road wall, level edge over the terrace.
  band(2.4, [-46.2, 271.2, -18.75], [-46, 274.6, -19.55], [-45.8, 278, -20.32]),
  band(2.2, [-44.2, 271.6, -18.85], [-44, 274.6, -19.6], [-43.8, 277.4, -20.34]),
  band(2, [-42.3, 273, -19.2], [-42, 275, -19.75], [-41.9, 276.7, -20.3]),
  { width: 1.2, feather: 0.4, points: [[-40.7, 273.8, -19.4], [-40.4, 275.4, -19.9]] },
  // Garden on the other side of the steps, foot of the north wall.
  band(1.6, [-50.6, 271.4, -18.3], [-50.3, 274.2, -19.45]),
  { width: 1.6, feather: 0.4, points: [[-51.7, 277, LANDING - 0.05], [-50.4, 276.2, LANDING - 0.05], [-48.2, 275.4, LANDING - 0.05]] },
  { width: 1.3, feather: 0.4, points: [[-53.2, 277.2, -20.05], [-54.2, 277.6, -20.3], [-59.2, 280.1, -20.75]] },
  slope(STEPS.road, 0.2),
  // The road keeps its level against the wall.
  { width: 0.9, feather: 0.3, points: [[-47.6, 269.05, -17.85], [-43.7, 269.35, -18.28], [-41.1, 271, -18.42], [-37.4, 274.6, -18.62], [-34.6, 279.7, -19.05], [-33.5, 282.4, -19.25]] },
  // Floor of the shed, bank under it, steps to the court.
  { width: 2, feather: 0.3, points: [[-39.6, 277.2, TERRACE - 0.03], [-37.4, 281.8, TERRACE - 0.03]] },
  { width: 1.5, feather: 0.12, points: [[-39.3, 275.2, TERRACE - 0.03], [-38.8, 275.5, TERRACE - 0.03], [-37.4, 277.75, TERRACE - 0.03], [-36.15, 280.3, TERRACE - 0.03], [-35.4, 282.1, TERRACE - 0.03]] },
  { width: 2, feather: 0.8, points: [[-38.6, 284, -22.4], [-39.6, 287, -23.9]] },
  slope(STEPS.court, 0.3),
  { width: 1.7, feather: 0.2, points: [[-52.7, 288.4, COURT - 0.15], [-47.9, 286.2, COURT - 0.05]] },
  // Court up to the garage and to the cellar door.
  { width: 1.3, feather: 1.4, points: [[-52.4, 289.7, COURT - 0.2], [-47.6, 287.5, COURT], [-43.1, 285.4, -24.15]] },
];
const floor = (u, d, level) => ({ a: [-50.7, 276.8], along: [COS, -SIN], u, d, level, feather: 0.1 });
/** Hollow under the terrace: the survey stopped on it. */
export const bendHouseFloors = [
  floor([-0.9, 2.55], [2.9, 9], TERRACE - 0.5),
  floor([2.2, 5.4], [4.2, 5], TERRACE - 0.5),
  floor([5.2, 8.2], [4.5, 5], TERRACE - 0.5),
  floor([2.5, 8], [5, 6.2], TERRACE - 0.5),
  floor([2.5, 6], [6.2, 8.2], TERRACE - 0.5),
  floor([2.5, 4.4], [8.2, 9.8], TERRACE - 0.5),
];
export const bendHousePatches = [["roadsideBendHouse", [-62, 268, -33, 291], 0.2]];
