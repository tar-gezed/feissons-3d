// Kitchen gardens on both sides of the lane between house 57 and house 159, from the panoramas duNlDw, K6VuW5 and
// FTfixD (October 2024); plan on the PCRS orthophoto.
import { color, mix, noise } from "../../core/utils.js";
import { GARDEN_WALL, ORCHARD_WALL, bedAt } from "../../world/josephGarden.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { beam } from "../primitives.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { wireMesh } from "../wireMesh.js";
import { vegetableRow } from "./kitchenGardens.js";

const STRAW = [0xb8a878, 0xa8976a, 0x8a8148, 0x747a3c];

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

/** Dark moss of the old wall: one thin mat over its edge, from the crest down the face; its border fades to black, where the material eats it away. */
function mossyCrest(line, crown) {
  const { batches } = getBuildingContext(), rows = 12, half = 0.16, tones = [0x3a3326, 0x2b2720, 0x4a412f, 0x363823];
  const soft = (k) => k * k * (3 - 2 * k), wave = (x, y, seed) => {
    const [i, j] = [Math.floor(x), Math.floor(y)], [s, t] = [soft(x - i), soft(y - j)], at = (a, b) => noise(a * 3.7 + b * 11.3 + seed);
    return mix(mix(at(i, j), at(i + 1, j), s), mix(at(i, j + 1), at(i + 1, j + 1), s), t);
  };
  for (let leg = 1, before = 0; leg < line.length; leg++) {
    const [p, q] = [line[leg - 1], line[leg]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), way = [(q[0] - p[0]) / long, (q[1] - p[1]) / long], out = [-way[1], way[0]], columns = Math.round(long / 0.05);
    const spot = (i, j) => {
      const s = (long * i) / columns, run = s + before, from = -0.12 - 0.16 * wave(run * 2.1, 4, 5), depth = 0.1 + 0.55 * wave(run * 0.8, 1, 9) ** 1.6 * (0.3 + wave(run * 4.1, 2, 17)) + 0.12 * wave(run * 9, 3, 23) ** 2;
      // `t`: along the section, from the crest (negative) over the edge down the face (positive).
      const t = mix(from, depth, j / rows), rim = Math.min(1, j / 2, (rows - j) / 2, leg > 1 ? 1 : i / 2, leg < line.length - 1 ? 1 : (columns - i) / 2), thick = rim ? 0.004 + rim * (0.006 + 0.02 * wave(run * 8, t * 13, 31)) : -0.02;
      const [x, z] = [p[0] + way[0] * s, p[1] + way[1] * s], d = half + (t < 0 ? t + thick * 0.4 : thick), y = crown(x, z) + (t < 0 ? thick : -t + thick * 0.2);
      return { p: [x + out[0] * d, y, z + out[1] * d], tone: color(tones[Math.min(3, Math.floor(4 * wave(run * 3, t * 6, 51)))]).multiplyScalar(mix(0.7, 1.3, wave(run * 7, t * 11, 41)) * soft(Math.min(1, j / 4, (rows - j) / 7))), uv: [run, t] };
    };
    const grid = Array.from({ length: columns + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => spot(i, j)));
    for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
      const c = [grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]];
      batches.moss.blend(c.map((k) => k.p), c.map((k) => k.tone), c.map((k) => k.uv));
    }
    before += long;
  }
}

/** Above the lane: cast wall eaten away at its foot, mossy on top, a rusty netting, leeks, cabbages and beets in bare earth. */
export function addJosephGarden() {
  const { batches, ground } = getBuildingContext();
  const line = GARDEN_WALL.map(([x, z]) => [x, z]), inward = [0.674, -0.739], at = bedAt;
  const crown = (x, z) => wallTop(GARDEN_WALL, x, z) + 0.06, spot = (u, v) => { const [x, z] = at(u, v); return [x, ground(x, z), z]; };
  renderedWall(line, { width: 0.32, topAt: crown, shade: 0x83847f });
  mossyCrest(line, crown);
  // Orchard over the beds, held by a dry-stone wall.
  rubbleWall(ORCHARD_WALL.map(([x, z]) => [x, z]), { topAt: (x, z) => wallTop(ORCHARD_WALL, x, z) + 0.05, width: 0.44, shade: 0x9d978a, cap: 0x99937f, seed: 571 });
  // Grass and long straw between the wall and the beds.
  dryGrass(batches.standingGrass, 1500, (random) => spot(random() * 14.2, 0.22 + 0.4 * random() ** 1.5), 572, 0.42, [...STRAW, 0x66803a, 0x7d9444]);
  netting(line.map(([x, z]) => [x + inward[0] * 0.24, z + inward[1] * 0.24]), crown, 0.95, 0x46342b, 0x574a40);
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
