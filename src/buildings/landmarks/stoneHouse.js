// House 46 and 171, one building under a single roof of flat grey tiles. The front towards the lane is in sharedPorch.js
// (Street View); the garden front, seen by no panorama, comes from the aerial panorama DJI_0114 rectified on it, the
// roofs from the edges of the Savoie PCRS and the heights of the IGN LiDAR HD.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { glazedShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { openGlazing, paneWindow, setDoor } from "../primitives.js";
import { roofStack } from "../roofFittings.js";
import { deck, guard } from "./timberDecks.js";

/** u along the garden front from its west corner, v out of it. */
const plan = (u, v) => [-134.5 + 0.9043 * u - 0.4269 * v, -45 + 0.4269 * u + 0.9043 * v];
const RIDGE = 4.8, TOP = 76.45, WEST = -1.75, SOUTH = 1.35, BARN = -4, END = 9.84;
const slope = (u) => (u < RIDGE ? TOP - 0.385 * (RIDGE - u) : TOP - 0.372 * (u - RIDGE));
/** Edge of the roof over the lane. */
const verge = (u) => -8.5 - 0.034 * (u + 1.6);
const corner = (u, v) => [...plan(u, v), slope(u)];
const fan = (points) => points.slice(1, -1).flatMap((p, k) => [points[0], p, points[k + 2]]);
const MESH = [
  ...fan([corner(RIDGE, SOUTH), corner(RIDGE, verge(RIDGE)), corner(WEST, verge(WEST)), corner(WEST, SOUTH)]),
  ...fan([corner(11.35, BARN + 0.45), corner(17.45, BARN + 0.45), corner(17.45, verge(17.45)), corner(RIDGE, verge(RIDGE)), corner(RIDGE, SOUTH), corner(11.35, SOUTH)]),
];
/** Gable of 46 over the lane, 0.75 m behind its verge: end at the porch, corner on the garden (gJ0ncB, pnQHj0), and the garden corner of its side. */
export const GABLE_46 = [plan(9.2, -7.75), plan(0, -7.75), plan(0, 0)];
/** Height of the roof over that gable, `u` from the porch. */
export const gableRoof = (u) => slope(9.2 - u);
export const STONE_HOUSE = {
  from: "BATIMENT0000000216586882",
  ring: [GABLE_46[1], plan(0, -4), GABLE_46[2], [-125.6, -40.8], plan(10.1, BARN), plan(17.4, BARN), [-115.2, -45.4], GABLE_46[0]],
  runs: [[MESH.length / 3, "tiles", 0x82868a]],
  mesh: MESH,
};
/** The verge as [from, to, height along it], for the barge boards of sharedPorch.js. */
export const STONE_HOUSE_VERGES = [[17.45, RIDGE], [WEST, RIDGE]].map(([a, b]) => [plan(a, verge(a)), plan(b, verge(b)), slope(a), slope(b)]);

const WHITE = 0xd6d1c5, LARCH = 0xc27d54, FRAME = 0x5f4335, WARM = 0xb08066, DARK = 0x4a372c, NONE = [{ to: 99, bands: [[99, null]] }];
/** Walls of the ring; those drawn from photographs are left open. */
export function stoneHouseWalls(_e, i) {
  if (i < 3 || i === 7) return NONE;
  return [{ to: 99, bands: [[i === 5 ? 71.2 : 69.7, "plaster", WHITE], [99, "timber", DARK]] }];
}

/** Garden front with its balconies, barn front above the annex, chimneys. */
export function addStoneHouseGarden() {
  const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; }, { wall } = houseKit(plan), roof = (u) => slope(u);
  const front = wall([0, 0], [END, 0], -1, roof, [[99, [[68, "plaster", WHITE], [70.8, "plaster", WHITE], [73.9, "plaster", WHITE], [99, "timber", LARCH]]]], { ridge: RIDGE });
  const [UP, LOW] = [70.85, 68.2], OUT = 1.05;
  const glazed = (u, floor, w, h = 2.05, shutters = DARK) => { openGlazing(front, u, floor + h / 2 + 0.02, w, h, FRAME, true); if (shutters) glazedShutters(front, u, floor + h / 2 + 0.03, w, h, shutters); };
  glazed(1.55, UP, 1.0, 2.2);
  paneWindow(front, 6.75, 72.55, 1.5, 1.1, { columns: 2, frame: FRAME, pane: 0x3d444c });
  glazed(1.55, LOW, 1.0, 2.1, 0x8a6a5e);
  paneWindow(front, 4.7, 70.0, 0.55, 0.7, { columns: 1, frame: FRAME, pane: 0x2e3338 });
  glazed(7.5, LOW, 0.85, 2.05, null);
  // Garden floor: the door to the garden and two small windows.
  const foot = (u) => ground(...plan(u, 0.3));
  setDoor(front, 1.35, foot(1.35) + 0.02, 0.95, 1.95, color(FRAME));
  paneWindow(front, 3.7, 66.7, 0.55, 0.75, { columns: 1, frame: WARM, pane: 0x3a3f42 });
  paneWindow(front, 5.9, 66.9, 0.9, 0.85, { columns: 2, frame: WARM, pane: 0x3a3f42 });
  for (const [level, u0, u1] of [[UP, 0.05, 7.6], [LOW, 0.15, 2.6], [LOW, 4.4, 8.5]]) {
    deck(at, [u0, u1], [0, OUT], level, WARM);
    const v = OUT - 0.05, p = (u, d) => at(u, d, level);
    guard(p(u0 + 0.03, v), p(u1 - 0.03, v), WARM);
    guard(p(u0 + 0.03, 0.03), p(u0 + 0.03, v), WARM);
    guard(p(u1 - 0.03, v), p(u1 - 0.03, 0.03), WARM);
  }
  annex(wall);
  roofStack([-127.5, -46], slope(6.0) - 0.2, 77.1, 0.95, 0.44, 0xaaa396);
  roofStack([-125.75, -41.7], slope(9.35) - 0.2, 75.5, 0.6, 0.44, 0xaaa396);
}

/** Boards on a white base under brown sheets, against the barn. */
function annex(wall) {
  const [A, B, C, D] = [[12.5, BARN], [17.5, BARN], [18, 2.9], [11.6, 2.05]], low = (u) => 70.42 + 0.225 * (u - 13), boards = all([65.75, "plaster", WHITE], [99, "timber", 0x84543e]);
  const inset = [[12.85, BARN], [11.98, 1.75], [17.62, 2.52], [17.2, BARN]];
  wall(inset[0], inset[1], -1, low, boards);
  wall(inset[1], inset[2], -1, low, boards);
  wall(inset[2], inset[3], -1, low, boards);
  const height = (x, z) => low((x + 134.5) * 0.9043 + (z + 45) * 0.4269), uv = ([x, y, z]) => { const u = (x + 134.5) * 0.9043 + (z + 45) * 0.4269, v = (z + 45) * 0.9043 - (x + 134.5) * 0.4269; return [v * 0.28, u * 0.25 + y * 0.14]; };
  roofing([[[A, B, C, D].map((p) => plan(...p)), height, "zinc", 0x8f6a5c]], uv, { fascia: 0x6b3f34, timber: 0x6a4a3a });
}
