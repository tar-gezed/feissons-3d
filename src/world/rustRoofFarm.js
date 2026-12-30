// Farm 160 along the road, west of the village: garage tower, white house with its gallery over the lane, low house with its balcony, block barn.
// IGN LiDAR HD for every roof plane and the ground, Savoie PCRS for the sheets, Street View of October 2024 for the fronts: (-148.7, 207.2),
// (-144.2, 216.5), (-139.5, 225.5) and (-134, 235) on the road, (-147.6, 193.5), (-140.3, 200.4), (-134.7, 205.4) and (-121.2, 217.2) on the lane.

const O = [-146.2, 198.1];
const frame = (degrees) => { const [c, s] = [Math.cos(degrees * Math.PI / 180), Math.sin(degrees * Math.PI / 180)]; return (u, v) => [O[0] + c * u - s * v, O[1] + s * u + c * v]; };
/** Frames of the farm, u along the lane from its north corner, v towards the road: tower and white house; low house and barn, turned a little more. */
export const upper = frame(41.2), lower = frame(43.5);
/** Sill of the garage of the tower, slab before the door of the white house, yard of the barn. */
export const GARAGE = -11, SLAB = -11.98, YARD = -13.88;
/** Planks between the yard and the bank of the garden, in the lower frame. */
export const YARD_EDGE = [[38.3, 10.1], [38.9, 12.3], [39.6, 14.6]];

export const rustRoofFarmEdits = [
  // Level ground before the garage doors: the lane passes a metre higher along the tower.
  { area: [upper(-0.5, 0.7), upper(-2.6, 0.9), upper(-3.4, 3.9), upper(-0.5, 3.95)], feather: 0.7, level: () => GARAGE - 0.05 },
  // Under the slab of the white house and its step.
  { area: [upper(4.9, 4.9), upper(11.3, 4.9), upper(10.5, 7.2), upper(4.9, 7.2)], feather: 0.5, level: () => SLAB - 0.12 },
  // Level yard before the barn, up to the planks of the bank: the survey let the bank run down to its second door.
  { area: [lower(27.6, 9.2), lower(38.1, 9.2), lower(38.15, 10.4), lower(38.7, 12.3), lower(39.35, 14.4), lower(33, 14.4), lower(27.6, 12.6)], feather: 0.55, level: () => YARD },
];
export const rustRoofFarmPatches = [["rustRoofFarm", [-156, 194, -144, 212], 0.25], ["rustRoofYard", [-138, 220, -120, 240], 0.25]];
