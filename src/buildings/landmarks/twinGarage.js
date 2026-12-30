// Garage of two doors on the lower lane: bare blocks between concrete posts and lintel, wide verge on heavy purlins, roof of dark ribbed
// sheets (IGN LiDAR; six Street View panoramas of October 2024 solved on it to 5 cm: PjAC9M, SjNOlY, Wqyzg3, CTnu5r, -1UfL1, EBiHEQ).
import { color } from "../../core/utils.js";
import { FRONT, twinGarageAt, YARD, YARD_WALL } from "../../world/twinGarage.js";
import { wallTop } from "../../world/wallBanks.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, fixtureBox, paneWindow, setDoor, setWindow } from "../primitives.js";
import { snowStops } from "../roofFittings.js";
import { rubbleWall } from "../stonework.js";
import { pipe } from "./heartChalet.js";

const CONCRETE = 0xa19d92, BLOCKS = 0xb8b7ae, DOORS = 0xf59a45, SHEETS = 0x6a6347, BEAMS = 0x9a5e48;
const WEST = 0.95, EAST = 8.1, BACK = 6.9, RIDGE = 4.52, LINTEL = 35.35, BAND = 35.62;

const west = (u) => 35.6476 + 0.4064 * u, east = (u) => 39.43 - 0.4305 * u, roof = (u) => Math.min(west(u), east(u)), under = (u) => roof(u) - 0.12;
const kit = houseKit(twinGarageAt), point = (u, v, y) => { const [x, z] = twinGarageAt(u, v); return [x, y, z]; };

/** Garage door of narrow boards, oiled orange, with its handle. */
function door(e, a, b) {
  const middle = (a + b) / 2, high = LINTEL - YARD, y = YARD + high / 2, n = Math.round((b - a) / 0.095), wide = (b - a) / n;
  setWindow(e, middle, y, b - a, high, 0, 0.1, [() => {
    fixtureBox(e, "timber", middle, y, 0.012, b - a, high, 0.02, color(DOORS).multiplyScalar(0.45));
    for (let k = 0; k < n; k++) fixtureBox(e, "timber", a + wide * (k + 0.5), y + 0.01, 0.034, wide - 0.012, high - 0.05, 0.02, color(DOORS).multiplyScalar(0.86 + 0.06 * ((k * 5) % 4)));
    fixtureBox(e, "iron", middle, YARD + 0.62, 0.055, 0.14, 0.05, 0.03, 0x2f2f2e);
    fixtureBox(e, "iron", middle + 0.02, YARD + 0.56, 0.06, 0.03, 0.11, 0.03, 0x2f2f2e);
  }, null]);
}

export function addTwinGarage() {
  const u = (x) => x - WEST;
  const front = kit.wall([WEST, FRONT], [EAST, FRONT], 1, under, all([BAND, "plaster", CONCRETE], [99, "block", BLOCKS]), { foot: YARD - 0.3, ridge: RIDGE });
  door(front, u(1.8), u(4.17));
  door(front, u(4.89), u(7.26));
  const post = (from) => [[0.32, [[99, "plaster", CONCRETE]]], [99, from]];
  const w = kit.wall([WEST, FRONT], [WEST, BACK], -1, under, post([[99, "block", BLOCKS]]), { foot: 29.9 });
  kit.wall([EAST, FRONT], [EAST, BACK], 1, under, post([[32.28, "plaster", 0xc3bfb4], [99, "block", BLOCKS]]), { foot: 29.5 });
  const s = kit.wall([WEST, BACK], [EAST, BACK], -1, under, all([32.28, "plaster", 0xc3bfb4], [99, "block", BLOCKS]), { foot: 29.5, ridge: RIDGE });
  // Meadow side (DJI_0118): two windows of the garage, door and window of the room under it.
  for (const [x, y, wide, high] of [[3.03, 34.25, 0.85, 0.75], [6.1, 34.25, 0.85, 0.75], [5.95, 31.35, 1, 0.85]]) {
    paneWindow(s, u(x), y, wide, high, { columns: 2, frame: 0x9a7058, pane: 0x5b666e });
    fixtureBox(s, "plaster", u(x), y - high / 2 - 0.06, 0.07, wide + 0.24, 0.09, 0.22, CONCRETE);
  }
  setDoor(s, u(3.65), 30.4, 0.95, 1.95, 0x9a6a4c);
  // Boarded opening at the back of the west side.
  setDoor(w, 4.55, 30.42, 0.86, 1.75, 0x9a6a4c);

  const plan = (...points) => points.map((p) => twinGarageAt(...p)), along = (x, z) => 0.84805 * (x - 60.2) + 0.52992 * (z - 131.1), on = (g) => (x, z) => g(along(x, z)), [W, E, N, S] = [0.07, 8.97, 0, 8.4];
  roofing([[plan([W, N], [RIDGE, N], [RIDGE, S], [W, S]), on(west), "slate", SHEETS], [plan([RIDGE, N], [E, N], [E, S], [RIDGE, S]), on(east), "slate", SHEETS]],
    ([x, , z]) => [(0.84805 * (z - 131.1) - 0.52992 * (x - 60.2)) / 1.6, along(x, z) / 1.6], { fascia: 0x474b48, timber: 0xb0694a });
  snowStops((v, s, y) => point(s, v, y), (s) => roof(s), RIDGE, [0.2, 8.2], [0.9, 1.9, 2.9, 6.2, 7.2, 8.2]);
  for (const s of [0.95, 2.7, RIDGE, 6.35, 8.1]) for (const [a, b] of [[FRONT + 0.1, N + 0.15], [BACK - 0.1, S - 0.15]]) beam("timber", point(s, a, roof(s) - 0.36), point(s, b, roof(s) - 0.36), 0.2, BEAMS, false, 0.34);
  pipe(point(0.02, 8.1, 35.53), point(0.2, 7.9, 35.2), point(WEST - 0.08, BACK + 0.08, 34.7), point(WEST - 0.08, BACK + 0.08, 29.9));
  pipe(point(9.02, 8.1, 35.48), point(8.85, 7.9, 35.15), point(EAST + 0.08, BACK + 0.08, 34.7), point(EAST + 0.08, BACK + 0.08, 29.6));

  // Concrete wall of the yard above the meadow.
  rubbleWall(YARD_WALL.map(([x, z]) => [x, z]), { height: 1, width: 0.3, material: "aged", shade: 0xbab6aa, flat: 0xc2beb2, seed: 137, topAt: (x, z) => wallTop(YARD_WALL, x, z) });
}
