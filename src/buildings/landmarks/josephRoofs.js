import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { boardWall } from "../facades/helpers.js";
import { beam, bottomTri, segment, topTri } from "../primitives.js";

// Frame of the building: u to the east, v to the south, along its walls.
const at = (u, v) => [-90 + 0.992 * u - 0.1263 * v, 225 + 0.1263 * u + 0.992 * v];

/** Height of a roof plane stored as x, z, y triangles, read on its largest one. */
function planeHeight(vertices) {
  let best = null, size = 0;
  for (let i = 0; i < vertices.length; i += 9) {
    const [x0, z0, y0, x1, z1, y1, x2, z2, y2] = vertices.slice(i, i + 9);
    const det = (x1 - x0) * (z2 - z0) - (x2 - x0) * (z1 - z0);
    if (Math.abs(det) <= size) continue;
    size = Math.abs(det);
    const a = ((y1 - y0) * (z2 - z0) - (y2 - y0) * (z1 - z0)) / det;
    const b = ((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)) / det;
    best = (x, z) => y0 + a * (x - x0) + b * (z - z0);
  }
  return best;
}

// The survey sees the lean-to and the eaves of the chapel above it as one surface.
export const LEAN_TO_DROP = 0.45;

// Slopes of house 57 and its barns: plane of the LiDAR survey, covering and tint (Savoie PCRS 5 cm), outline with
// its overhangs, then the sides of the outline that carry a board. Each slope is one surface.
const slopes = [
  { plane: 0, material: "zinc", tint: 0xc0c8cc, outline: [[-9.4, 1], [-9.4, -11], [-0.75, -10.95], [-0.75, 1]], boards: [0, 1, 3] },
  { plane: 1, material: "tiles", tint: 0xcb8860, outline: [[-0.75, 1], [-0.75, -10.95], [9.85, -10.1], [9.9, 1]], boards: [2, 3] },
  // North barn, its rusty sheets a little lower.
  { plane: 0, drop: 0.13, material: "rustedZinc", tint: 0x93796c, outline: [[-7, -10.9], [-7, -14.1], [-0.75, -14.1], [-0.75, -10.9]], boards: [0, 1] },
  { plane: 1, drop: 0.13, material: "rustedZinc", tint: 0x93796c, outline: [[-0.75, -10.9], [-0.75, -14.1], [4.45, -14.1], [7.7, -12.2], [7.8, -10.25]], boards: [1, 2, 3] },
  // South barn, under the wall of the house.
  { plane: 2, material: "rustedZinc", tint: 0xd3cec6, outline: [[-5.75, 0.5], [1.73, 0.5], [1.73, 9.15], [-5.75, 9.15]], boards: [2, 3] },
  { plane: 3, material: "rustedZinc", tint: 0xc9c2b8, outline: [[1.73, 0.5], [8.55, 0.5], [8.55, 9.15], [1.73, 9.15]], boards: [1, 2] },
  // Lean-to west of the chapel, under its eaves (K6VuW5, RhUU0z), then the wood shed east of it.
  { plane: 4, drop: LEAN_TO_DROP, material: "rustedZinc", tint: 0xd3cec6, outline: [[-4.5, 8.38], [-1.2, 8.38], [-1.2, 12.68], [-3.35, 12.62]], boards: [2, 3] },
  { plane: 6, material: "rustedZinc", tint: 0xd3cec6, outline: [[4.37, 8.38], [8, 8.38], [7.14, 9.32], [5.41, 11], [4.37, 11.29]], boards: [1, 2, 3] },
];

// Lower edges with rafter tails: plane, façade, reach of the roof beyond it, band of old boards hung on the wall.
const eaves = [
  { plane: 2, wall: [[-95.9, 232.7], [-95.3, 226.5]], out: 0.5, band: 0.75 },
  { plane: 0, wall: [[-98.6, 224.2], [-97.2, 213.2]], out: 0.72, band: 1.1 },
  { plane: 1, wall: [[-80.0, 216.3], [-81.2, 227.0]], out: 0.95 },
];

/** Height functions of the surveyed roof planes. */
export const josephRoofHeights = () => getBuildingContext().geo.josephBarn.planes.map(planeHeight);

/** Roofs of house 57 and its barns (57:0, 57:3, 57:4, Oct. 2024). */
export function addJosephRoofs() {
  const { batches } = getBuildingContext();
  const heights = josephRoofHeights();
  const uv = ([x, y, z]) => [(-x * 0.1263 + z * 0.992) * 0.36, (x * 0.992 + z * 0.1263) * 0.42 + y * 0.12];
  for (const { plane, drop = 0, material, tint, outline, boards } of slopes) {
    const point = (k, lift) => {
      const [x, z] = at(...outline[k % outline.length]);
      return [x, heights[plane](x, z) - drop + lift, z];
    };
    const triangles = T.ShapeUtils.triangulateShape(outline.map((p) => new T.Vector2(...p)), []);
    for (const corners of triangles) {
      const top = corners.map((k) => point(k, 0)), low = corners.map((k) => point(k, -0.05));
      topTri(batches[material], ...top, color(tint), top.map(uv));
      bottomTri(batches.timber, ...low, color(0x5d4637), low.map(uv));
    }
    for (const k of boards) beam("timber", point(k, -0.09), point(k + 1, -0.09), 0.045, 0x54412f, false, 0.16);
  }
  for (const { plane, wall, out, band } of eaves) {
    const e = segment(...wall, 1), tails = Math.round(e.len / 0.9);
    const under = (u, d) => {
      const [x, , z] = e.at(u, 0, d);
      return heights[plane](x, z);
    };
    for (let k = 0; k <= tails; k++) {
      const u = mix(0.12, e.len - 0.12, k / tails);
      beam("timber", e.at(u, under(u, 0) - 0.11, 0), e.at(u, under(u, out - 0.08) - 0.11, out - 0.08), 0.1, 0x4f3c2d);
    }
    if (band) boardWall(e, 0.02, e.len - 0.02, (u) => under(u, 0) - band + 0.12 * Math.abs(Math.sin(u * 5.1)), (u) => under(u, 0.06) - 0.07, 0x5b4536, { width: 0.19, depth: 0.05, seed: 3, spread: 0.5, back: null });
  }
}
