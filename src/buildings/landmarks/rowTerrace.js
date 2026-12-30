// Garden side of house 41 at Le Villard, facing the farm 42: middle house and its lower bay with their balcony, the terrace on its rubble base, the picket
// fence, the hut of the garden. Places and sources: src/world/rowTerrace.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARDEN_WALL, PICKETS, TERRACE, TERRACE_EDGE, WEDGE_WALL } from "../../world/rowTerrace.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { houseKit } from "../houseKit.js";
import { beam, box, chimneyHead, fixtureBox, openGlazing, paneWindow, plank, segment, setDoor } from "../primitives.js";
import { renderedWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { corrugated } from "./logShelters.js";
import { plankHut } from "./plankHut.js";
import { guard } from "./villardCorner.js";

const wood = (hex, k) => color(hex).multiplyScalar(k);
const WHITE = 0xddd8cc, BOARDS = wood(0x7c523c, 1.75), RAIL = wood(0x7d5f4a, 1.85), SHUTTER = wood(0xa65634, 1.9), FRAME = wood(0x7a4a34, 1.4), BARN = wood(0x8a6650, 1.6), RUBBLE = 0xd9c4ac, CONCRETE = 0xaaa497;
/** Upper balcony: floor, end beyond the lower bay, depth. */
const FLOOR = -15.77, END = 6.89, DEPTH = 0.9;

/** Walls drawn by builder.js for the corners of GARDEN_CORNERS. */
export function gardenWalls(i) {
  if (i === 6) return [{ to: 99, bands: [[-13.45, "plaster", 0xc4b8ad], [99, "timber", 0x6b4a3b]] }];
  if (i === 7) return [{ to: 99, bands: [[FLOOR, "plaster", WHITE], [99, "timber", BOARDS]] }];
  if (i === 8) return [{ to: 99, bands: [[-15.45, "plaster", WHITE], [99, "timber", BOARDS]] }];
  if (i === 15 || i === 16) return [{ to: 99, bands: [[99, "masonry", RUBBLE]] }];
  if (i === 9) return [{ to: 99, bands: [[-17.3, "masonry", RUBBLE], [99, "timber", BARN]] }];
  return null;
}

function fronts() {
  const e = segment(...GARDEN_WALL, 1);
  // Balcony of the middle house, its French window and shutters.
  for (let k = 0; k < 6; k++) plank("timber", e.at(0.04, FLOOR - 0.015, 0.09 + k * 0.15), e.at(END, FLOOR - 0.015, 0.09 + k * 0.15), 0.142, 0.03, wood(0x8a6a52, 1.2 + 0.15 * noise(k * 3.7)));
  for (let k = 0; k < 7; k++) beam("timber", e.at(0.12 + (k * (END - 0.24)) / 6, FLOOR - 0.1, 0), e.at(0.12 + (k * (END - 0.24)) / 6, FLOOR - 0.1, DEPTH), 0.09, RAIL, false, 0.14);
  for (const u of [1.2, 3.5, 5.75]) beam("timber", e.at(u, FLOOR - 0.95, 0.03), e.at(u, FLOOR - 0.17, DEPTH - 0.14), 0.09, RAIL);
  guard([e.at(0.06, FLOOR, DEPTH - 0.05), e.at(END - 0.05, FLOOR, DEPTH - 0.05), e.at(END - 0.05, FLOOR, 0.05)], RAIL, { carved: true, spacing: 0.145 });
  // Bay in three parts: the French window in the middle, the leaves closed on both sides of it.
  openGlazing(e, 5.12, FLOOR + 1.1, 0.54, 2.08, FRAME, true);
  for (const [u, w] of [[4.475, 0.65], [5.8, 0.7]]) closedShutters(e, u, FLOOR + 1.12, w, 2.12, SHUTTER, { leaves: 1 });
  paneWindow(e, 1.95, FLOOR + 1.5, 0.95, 1.05, { columns: 2, frame: FRAME, pane: 0x515c62, sill: 0xd8d4ca });
  openShutters(e, 1.475, 2.425, FLOOR + 0.97, FLOOR + 2.03, SHUTTER);
  // Lower bay: small window over its white sill.
  paneWindow(e, 8.58, -14.82, 0.74, 0.87, { columns: 2, frame: FRAME, pane: 0x454f55, sill: 0xe2ded4 });
  // Living room on the terrace: glazed door, windows, one with its shutters drawn.
  openGlazing(e, 7.74, TERRACE + 1.16, 1.3, 2.24, FRAME, true);
  openGlazing(e, 9.35, -16.94, 1.26, 1.3, FRAME);
  paneWindow(e, 3.1, -16.94, 1.3, 1.3, { columns: 2, frame: FRAME, pane: 0x515c62, sill: 0xd8d4ca });
  openShutters(e, 2.45, 3.75, -17.6, -16.28, SHUTTER);
  setDoor(e, 5.35, TERRACE, 0.92, 2.05, wood(0x7c503a, 1.4));
  // Old corrugated sheets over the glazed door, on rafters.
  const low = (u) => -15.9 - 0.02 * noise(u * 9), sheet = (a, b, from, tint, seed) => corrugated([e.at(a, low(a), 1.02), e.at(b, low(b), 1.02), e.at(b, from, 0.03), e.at(a, from, 0.03)], tint, { rust: 0.3, seed });
  sheet(7, 8.24, -15.56, 0x8b8276, 3);
  sheet(8.2, 9.44, -15.56, 0x786f64, 5);
  beam("timber", e.at(7, -15.95, 0.92), e.at(9.44, -15.95, 0.92), 0.06, RAIL);
  for (const u of [7.15, 8.3, 9.3]) beam("timber", e.at(u, -15.63, 0.03), e.at(u, -15.96, 0.98), 0.055, RAIL);
  // Boards of the barn beside the terrace: a loft door under the tiles.
  closedShutters(segment(GARDEN_WALL[1], [-82.25, 299.87], 1), 0.95, -16.55, 0.8, 1.1, wood(0x86624c, 1.4), { leaves: 1 });
}

function terrace() {
  const [north, south, corner] = TERRACE_EDGE, at = (t) => [mix(north[0], south[0], t), mix(north[1], south[1], t)], split = at(0.58), wall = GARDEN_WALL, in1 = [mix(wall[0][0], wall[1][0], 0.52), mix(wall[0][1], wall[1][1], 0.52)];
  const place = (x, z, y) => [x, y, z], top = () => TERRACE;
  castSlab(place, [[-86.6, 290.15], north, split, in1], top, TERRACE - 0.17, 0xb8b1a3, 4);
  castSlab(place, [in1, split, south, corner, [-84.06, 300.3]], top, TERRACE - 0.17, CONCRETE, 5);
  // Base under the slab, a hand behind its edge: rubble, then render round the cellar door.
  const kit = houseKit((x, z) => [x, z]), back = (p) => [p[0] - 0.17, p[1] + 0.05], [a, b] = [back(north), back(south)], under = () => TERRACE - 0.1;
  const e = kit.wall(a, b, 1, under, [[5.6, [[99, "masonry", RUBBLE]]], [99, [[99, "plaster", WHITE]]]]);
  kit.wall([a[0] - 2.8, a[1]], a, 1, under, [[99, [[99, "masonry", RUBBLE]]]]);
  kit.wall(b, [corner[0], corner[1] - 0.1], 1, under, [[99, [[99, "plaster", WHITE]]]]);
  const [x, , z] = e.at(6.6, 0, 0.3), sill = ground(x, z) + 0.03;
  setDoor(e, 6.6, sill, 0.82, TERRACE - 0.27 - sill, wood(0x5c4436, 1.4));
  // Guard of carved planks, open at the head of the two steps against the house.
  const inner = ([px, pz], d) => [px - d, pz + d * 0.3], [n, s] = [inner(north, 0.09), inner(south, 0.09)];
  guard([[n[0], TERRACE, n[1]], [split[0] - 0.09, TERRACE, split[1]], [s[0], TERRACE, s[1] - 0.05], [corner[0] + 0.02, TERRACE, corner[1] - 0.12]], RAIL, { carved: true, spacing: 0.15 });
  const low = ground(-84.5, 289.3), count = Math.max(1, Math.round((TERRACE - low) / 0.17));
  for (let k = 1; k < count; k++) { const y = TERRACE - ((TERRACE - low) * k) / count; box("plaster", -84.5, (y + low) / 2 - 0.1, 290.15 - 0.15 * k, 1.35, y - low + 0.2, 0.3 * k, 0, color(CONCRETE)); }
}

function garden() {
  renderedWall(WEDGE_WALL, { width: 0.18, topAt: () => -20.02, shade: 0xb2ac9e, foot: 0.4 });
  // Pickets on two rails between square posts, following the ground.
  for (let i = 1, seed = 0; i < PICKETS.length; i++) {
    const e = segment(PICKETS[i - 1], PICKETS[i], 1), n = Math.round(e.len / 0.165), foot = (u) => { const [x, , z] = e.at(u, 0, 0); return ground(x, z); }, a = foot(0), b = foot(e.len), line = (u) => mix(a, b, u / e.len);
    for (const h of [0.24, 0.74]) beam("timber", e.at(0, a + h, 0), e.at(e.len, b + h, 0), 0.07, wood(0x6a5140, 1.35), false, 0.035);
    for (const u of i > 1 ? [e.len] : [0, e.len]) beam("timber", e.at(u, foot(u) - 0.3, -0.05), e.at(u, foot(u) + 0.98, -0.05), 0.09, wood(0x5c4536, 1.35));
    for (let k = 0; k < n; k++, seed++) { const u = ((k + 0.5) * e.len) / n; fixtureBox(e, "timber", u, line(u) + 0.52 + 0.02 * noise(seed * 2.3), 0.03, 0.085, 0.92, 0.022, wood(0x6a5140, 1.2 + 0.4 * noise(seed * 5.1))); }
  }
  plankHut([[-77, 301.65], [-78.05, 299.95], [-76.75, 299.2], [-75.7, 300.9]], 1.78, 0.28, wood(0x86705c, 1.35), [0.95, 0.75], wood(0x6f5542, 1.4), 4100, { sheet: 0x8d979a, rib: 0xa3adb0 });
}

/** Chimneys of the north and middle houses, on the LiDAR. */
function chimneys() {
  for (const [x, z, foot, top, w] of [[-93.85, 285.65, -10.6, -8.55, 0.62], [-90.3, 290.05, -10, -8.5, 0.62], [-90.5, 297.7, -12, -9.75, 0.6]]) {
    box("plaster", x, (foot + top) / 2 - 0.15, z, w, top - foot - 0.3, w, 0.17, color(0xb9ad9b));
    chimneyHead(x, top, z, w, 0.17, 0xb0a596);
  }
}

export function addRowTerrace() {
  fronts();
  terrace();
  garden();
  chimneys();
}
