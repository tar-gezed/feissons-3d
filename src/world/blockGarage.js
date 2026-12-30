// Plan and ground of garage 26 on the south road (BD TOPO 216583834): u runs towards the road, v along the front to the south, from the north corner of the front.
// Five panoramas solved together; heights from the roof of the IGN LiDAR, 0.72 m under those of the panoramas.
import { clamp, mix, smooth } from "../core/utils.js";

const [X, Z, C, D] = [-163.136, 196.663, 0.8039, 0.5948];
export const blockGarageAt = (u, v) => [X + C * u + D * v, Z - D * u + C * v];
const planOf = (x, z) => [C * (x - X) - D * (z - Z), D * (x - X) + C * (z - Z)];

/** Yard before the doors. */
export const YARD = -11.36;
/** Low walls that hold the yard, from the corners of the house to the road, and their top. */
export const NORTH_WALL = [blockGarageAt(-0.12, 0.1), [-159.35, 193.85]], FENCE_WALL = [blockGarageAt(0.02, 7.62), [-151.35, 208.65]];
const along = ([[x0, z0], [x1, z1]]) => { const l = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / l, dz = (z1 - z0) / l; return { long: l, place: (t, k) => [x0 + dx * t - dz * k, z0 + dz * t + dx * k], of: (x, z) => [(x - x0) * dx + (z - z0) * dz, (z - z0) * dx - (x - x0) * dz] }; };
const north = along(NORTH_WALL), fence = along(FENCE_WALL);
const northTop = (t) => YARD + 0.02 * t, fenceTop = (t) => mix(YARD - 0.02, -12.3, clamp(t / fence.long));
export const northWallTop = (x, z) => northTop(north.of(x, z)[0]) + 0.05, fenceWallTop = (x, z) => fenceTop(fence.of(x, z)[0]) + 0.07;

/** Strip along one side of a wall that gives way to the surveyed ground further out and at the end of the wall. */
const strip = (line, side, wide, target, from = -0.2) => ({
  area: [[from, 0], [line.long + 0.8, 0], [line.long + 0.8, side * wide], [from, side * wide]].map((p) => line.place(...p)), feather: 0.05,
  level: (x, z, height) => { const [t, k] = line.of(x, z); return mix(target(t), height, Math.max(smooth(wide * 0.45, wide, Math.abs(k)), smooth(line.long - 0.6, line.long + 0.8, t))); },
});
const side = (points, target, gone) => ({ area: points.map((p) => blockGarageAt(...p)), feather: 0.05, level: (x, z, height) => { const p = planOf(x, z); return mix(target(...p), height, gone(...p)); } });
export const blockGarageEdits = [
  side([[-0.2, 0], [1.6, 0], [1.6, 7.5], [-0.2, 7.5]], () => YARD, (u) => smooth(0.7, 1.6, u)),
  side([[-6.6, 7.35], [0.1, 7.35], [0.4, 9.4], [-6.6, 9.4]], (u) => mix(-14.54, -15.8, clamp((-u - 2.9) / 3.6)), (_u, v) => smooth(8.3, 9.4, v)),
  side([[-6.6, 0.15], [-0.1, 0.15], [-0.1, -1.7], [-6.6, -1.7]], (u) => -13.95 + 0.36 * u, (_u, v) => smooth(-0.7, -1.7, v)),
  strip(north, -1, 1.7, (t) => -13.95 + 0.52 * t), strip(north, 1, 1.2, northTop),
  strip(fence, 1, 1.8, (t) => mix(-14.5, -12.75, clamp(t / fence.long))), strip(fence, -1, 1.2, fenceTop),
];
export const blockGaragePatches = [["blockGarage", [-171, 191, -156, 211], 0.2]];
