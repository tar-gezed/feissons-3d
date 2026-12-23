import { getBuildingContext } from "../context.js";
import { beam } from "../primitives.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { plasticTunnel, vegetableRow } from "./kitchenGardens.js";

/**
 * Kitchen garden west of 57 (57:3, 57:5, 79:2, Oct. 2024; plan on the PCRS orthophoto): mossy retaining wall along
 * the lane, rows of leeks and cabbages in bare earth, a plastic tunnel, a rendered low wall round its end.
 */
export function addJosephGarden() {
  const { ground } = getBuildingContext();
  const line = [[-113.4, 222.2], [-109.6, 225.7], [-104.9, 229.9], [-102.4, 231.8]];
  const inward = [0.674, -0.739], along = [0.739, 0.674];
  rubbleWall(line, { topAt: (x, z) => ground(x + inward[0] * 0.5, z + inward[1] * 0.5) + 0.12, width: 0.4, shade: 0x8f8d80, cap: 0x86897a, seed: 57 });
  const spot = (u, v) => {
    const x = -113.4 + along[0] * u + inward[0] * v, z = 222.2 + along[1] * u + inward[1] * v;
    return [x, ground(x, z), z];
  };
  const at = (u, v) => { const [x, , z] = spot(u, v); return [x, z]; };
  for (let row = 0; row < 4; row++) vegetableRow("leek", at(1.3, 0.95 + row * 0.42), at(5.3, 0.95 + row * 0.42), 60 + row, 0);
  for (let row = 0; row < 4; row++) vegetableRow(row % 3 ? "cabbage" : "beet", at(5.9, 0.9 + row * 0.55), at(10.4, 0.9 + row * 0.55), 70 + row, 0.16);
  plasticTunnel(at(8.4, 4.1), along);
  // Rounded end of the garden towards the chapel: rendered low wall, rusty posts and their wires (K6VuW5).
  const edge = [[-102.4, 231.8], [-100.9, 232.9], [-99.7, 233], [-98.95, 232.3], [-98.8, 231.2], [-99.2, 230], [-100.3, 228.4], [-101.1, 226.6]];
  const top = (x, z) => Math.max(ground(x - 0.5, z - 0.4), ground(x, z)) + 0.16;
  renderedWall(edge, { width: 0.3, topAt: top, shade: 0xa9a398 });
  const posts = edge.slice(1).map(([x, z]) => [x, top(x, z), z]);
  posts.forEach(([x, y, z], k) => {
    beam("paint", [x, y - 0.1, z], [x + 0.02 * ((k * 3) % 4) - 0.03, y + 0.75, z], 0.035, 0x6b4636, true);
    if (k) for (const h of [0.12, 0.42, 0.7]) { const [a, b, c] = posts[k - 1]; beam("paint", [a, b + h, c], [x, y + h, z], 0.007, 0x7b7d7a, true); }
  });
}
