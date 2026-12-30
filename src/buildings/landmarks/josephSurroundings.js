// Kitchen gardens on both sides of the lane between house 57 and house 159, from the panoramas duNlDw, K6VuW5 and
// FTfixD (October 2024); plan on the PCRS orthophoto.
import { mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { beam } from "../primitives.js";
import { renderedWall } from "../stonework.js";
import { wireMesh } from "../wireMesh.js";
import { vegetableRow } from "./kitchenGardens.js";

const MOSS = [0x5d5a34, 0x6f6838, 0x8a7c4e, 0x9a8a5c], STRAW = [0xb8a878, 0xa8976a, 0x8a8148, 0x747a3c];

/** Points every `step` metres along a line. */
function stations(line, step) {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
  }
  return out;
}

/** Wire netting on thin steel posts, `foot(x, z)` its lower edge. */
function netting(line, foot, high, post, mesh, step = 2.1) {
  const posts = stations(line, step).map(([x, z]) => [x, foot(x, z), z]);
  posts.forEach(([x, y, z], k) => beam("paint", [x, y - 0.12, z], [x + 0.03 * ((k % 3) - 1), y + high + 0.08, z], 0.034, post, false, 0.034));
  wireMesh(posts.map(([x, y, z]) => [x, y + 0.03, y + high, z]), mesh, { cell: [0.07, 0.07], plain: true });
}

/** Above the lane: cast wall eaten away at its foot, mossy on top, a rusty netting, leeks, cabbages and beets in bare earth. */
export function addJosephGarden() {
  const { batches, ground } = getBuildingContext();
  const line = [[-113.4, 222.2], [-109.6, 225.7], [-104.9, 229.9], [-102.4, 231.8]];
  const inward = [0.674, -0.739], along = [0.739, 0.674];
  const crown = (x, z) => ground(x + inward[0] * 0.5, z + inward[1] * 0.5) + 0.12;
  renderedWall(line, { width: 0.36, topAt: crown, shade: 0xa39b8a });
  const spot = (u, v) => {
    const x = -113.4 + along[0] * u + inward[0] * v, z = 222.2 + along[1] * u + inward[1] * v;
    return [x, ground(x, z), z];
  };
  const at = (u, v) => { const [x, , z] = spot(u, v); return [x, z]; };
  // Moss on the crown, long straw behind it.
  dryGrass(batches.standingGrass, 2600, (random) => { const [x, , z] = spot(random() * 14.4, 0.02 + 0.22 * random()); return [x, crown(x, z), z]; }, 571, 0.07, MOSS);
  dryGrass(batches.standingGrass, 900, (random) => spot(random() * 14.2, 0.3 + 0.35 * random()), 572, 0.62, STRAW);
  netting(line.map(([x, z]) => [x + inward[0] * 0.26, z + inward[1] * 0.26]), crown, 0.95, 0x5e4436, 0x7a6256);
  for (let row = 0; row < 4; row++) vegetableRow("leek", at(1.3, 1.05 + row * 0.42), at(5.3, 1.05 + row * 0.42), 60 + row, 0);
  for (let row = 0; row < 8; row++) vegetableRow(["beet", "cabbage", "cabbage", "tuft"][row % 4], at(5.9, 0.95 + row * 0.58), at(10.4, 0.95 + row * 0.58), 70 + row, 0.14);
  for (let row = 0; row < 4; row++) vegetableRow(row % 2 ? "cabbage" : "beet", at(1.4, 2.9 + row * 0.55), at(5.2, 2.9 + row * 0.55), 80 + row, 0.12);
  // Rounded end of the garden towards the chapel: rendered low wall, rusty posts and their netting (K6VuW5).
  const edge = [[-102.4, 231.8], [-100.9, 232.9], [-99.7, 233], [-98.95, 232.3], [-98.8, 231.2], [-99.2, 230], [-100.3, 228.4], [-101.1, 226.6]];
  const top = (x, z) => Math.max(ground(x - 0.5, z - 0.4), ground(x, z)) + 0.16;
  renderedWall(edge, { width: 0.3, topAt: top, shade: 0xc4beb0 });
  netting(edge.slice(1), top, 0.78, 0x6b4636, 0x8c8a82, 1.7);
  addLowerGarden();
}

/** Below the lane: kerb of old concrete, green netting, beds in rows across the slope (duNlDw, PCRS). */
function addLowerGarden() {
  const { batches, ground } = getBuildingContext(), kerb = [[-116.3, 225.05], [-112.2, 228.5], [-108.4, 231.75]];
  const crown = (x, z) => ground(x + 0.35, z - 0.4) + 0.13;
  renderedWall(kerb, { width: 0.17, topAt: crown, shade: 0xb5ae9e });
  netting(kerb.map(([x, z]) => [x - 0.14, z + 0.16]), (x, z) => crown(x, z) - 0.1, 1.05, 0x2f6b4c, 0x5f8a70);
  const at = (u, v) => [-116.3 + 0.76 * u - 0.65 * v, 225.05 + 0.65 * u + 0.76 * v];
  ["tuft", "leek", "cabbage", "tuft", "beet", "cabbage", "leek", "tuft"].forEach((crop, k) => vegetableRow(crop, at(1.6, 1.3 + k * 0.62), at(8.6, 1.3 + k * 0.62), 90 + k, 0.18));
  dryGrass(batches.standingGrass, 700, (random) => { const [x, z] = at(random() * 10.2, 0.25 + 0.5 * random()); return [x, ground(x, z), z]; }, 573, 0.4, STRAW);
}
