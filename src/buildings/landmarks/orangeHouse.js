// House 154 on the Route du Couvent, from the panoramas rIJnm9, oIJib9 and lVZCnm (October 2024): boards still orange
// under the eaves and washed grey at the foot, a strip of orange render, a lean-to at the west corner.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam, facadePanel, fixtureBox, segment } from "../primitives.js";
import { getBuildingContext } from "../context.js";
import { weatheredBoards } from "../weatheredBoards.js";

const DARK = 0x2c251f, RENDER = 0xb97a62, SILL = 68.62;
const BARN = 0.44; // share of the front, from the east, where the boards go down to the ground

/** Bands of the front (edge 0) for `stretches` (wallRenders.js): the boards are nailed on the dark ones. */
export function orangeHouseWalls(e, i) {
  if (i !== 0) return null;
  return [{ to: e.len * BARN, bands: [[99, "paint", DARK]] }, { to: 99, bands: [[SILL, "plaster", RENDER], [99, "paint", DARK]] }];
}

export function addOrangeHouse(front, eaves) {
  const w = front.len, foot = (u) => { const [x, , z] = front.at(u, 0, 0.1); return ground(x, z) - 0.04; };
  weatheredBoards(front, 0, w * BARN, foot, eaves, [0x9c958a, 0xf0a062], { width: 0.19, seed: 3, dry: 0.35 });
  weatheredBoards(front, w * BARN, w, () => SILL - 0.05, eaves, [0xa89c8c, 0xf5a463], { width: 0.19, seed: 60, dry: 0.45 });
  leanTo();
}

/** Tool shed against the west gable: door of old planks, one slope of grey sheet falling away from the house. */
function leanTo() {
  const { batches } = getBuildingContext(), WALL = -34.06, OUT = -36.3, NORTH = -46.55, SOUTH = -44.2;
  const top = (x) => mix(69.55, 68.2, (WALL - x) / (WALL - OUT));
  const north = segment([WALL, NORTH], [OUT, NORTH], -1), west = segment([OUT, NORTH], [OUT, SOUTH], -1), south = segment([WALL, SOUTH], [OUT, SOUTH], 1);
  for (const [e, level] of [[north, (u) => top(WALL - u)], [west, () => top(OUT)], [south, (u) => top(WALL - u)]]) {
    const low = Math.min(...[0, 0.5, 1].map((t) => { const [x, , z] = e.at(e.len * t, 0); return ground(x, z); })) - 0.2;
    facadePanel(e, "timber", 0, e.len, low, low, level(0), level(e.len), color(0x86796a));
  }
  const [x, , z] = north.at(0.95, 0, 0.1), sill = ground(x, z) + 0.03, head = Math.min(top(WALL - 1.4) - 0.08, sill + 1.75);
  for (let k = 0; k < 6; k++) fixtureBox(north, "timber", 0.5 + k * 0.17, (sill + head) / 2, 0.03, 0.155, head - sill, 0.03, [0x94887a, 0x857a6d, 0x9d9184][k % 3]);
  for (const y of [sill + 0.25, head - 0.25]) fixtureBox(north, "timber", 0.93, y, 0.055, 0.98, 0.08, 0.025, 0x7d7164);
  // Sheet with its two sides and its verge board.
  const p = (px, pz, up) => [px, top(px) + up, pz], a = [WALL, NORTH - 0.25], b = [OUT - 0.25, NORTH - 0.25], c = [OUT - 0.25, SOUTH + 0.1], d = [WALL, SOUTH + 0.1];
  const slab = (up) => [a, b, c, d].map(([px, pz]) => p(px, pz, up));
  const [A, B, C, E] = slab(0.09), [a1, b1, c1, e1] = slab(0.03), shade = color(0x7b8284), uv = [[0, 0], [2.5, 0], [2.5, 2.7], [0, 2.7]];
  batches.zinc.quad(E, C, B, A, shade, uv);
  batches.timber.quad(a1, b1, c1, e1, color(0x5c4b3c), uv);
  beam("timber", [a[0], top(a[0]) + 0.02, a[1]], [b[0], top(b[0]) + 0.02, b[1]], 0.13, 0x84705a, false, 0.04);
  beam("timber", [b[0], top(b[0]) + 0.02, b[1]], [c[0], top(c[0]) + 0.02, c[1]], 0.12, 0x84705a, false, 0.04);
}
