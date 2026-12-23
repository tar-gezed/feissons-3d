// Carpentry workshop between the main street and house 133, two joined halls: the west one is rendered white up to the
// eaves with boards in its gable, the taller one is boarded over a wall of pale blocks. Levels and openings read on the
// rectified aerial panorama DJI_0114 and on the street views 3EONzD, wyP0ru, eo8QBM and -RAmQU.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam, fixtureBox, mergedEdges, paneWindow, setDoor, sign } from "../primitives.js";
import { closedShutters } from "../facades/helpers.js";

const RENDER = 0xd9d8d2, BLOCKS = 0xb9b7ae, WEST_BOARDS = 0x86543a, ROAD_BOARDS = 0xb06c3f, LARCH = 0x9c5c34;
const DOOR = { from: 7, to: 11.9, top: 50.92, inset: 0.16 };

const kind = (e) => (e.normal[1] > 0.38 ? (Math.min(e.a[0], e.b[0]) < 10 ? "west" : "road") : e.normal[0] < -0.88 && Math.min(e.a[0], e.b[0]) > 18 ? "return" : null);

/** Bands of the walls seen from the street, for `drawStretches` (wallRenders.js). */
export function workshopWalls(e) {
  const which = kind(e);
  if (which === "west") {
    const wall = [[49.8, "plaster", RENDER], [99, "timber", WEST_BOARDS]];
    return [{ to: DOOR.from, bands: wall }, { to: DOOR.to, bands: [[DOOR.top, null, 0], [99, "timber", WEST_BOARDS]] }, { to: 99, bands: wall }];
  }
  if (which === "road") return [{ to: 99, bands: [[49.8, "block", BLOCKS], [99, "timber", ROAD_BOARDS]] }];
  return null;
}

/** Sectional door in the depth of the wall, with the trade sign painted on it. */
function sectionalDoor(e) {
  const { from, to, top, inset } = DOOR, middle = (from + to) / 2, wide = to - from;
  const [x, , z] = e.at(middle, 0, 0.1), foot = ground(x, z) - 0.02, high = top - foot, panels = 7;
  for (let k = 0; k < panels; k++) fixtureBox(e, "paint", middle, foot + (high * (k + 0.5)) / panels, -inset, wide, high / panels - 0.012, 0.05, 0xcfd0ca);
  for (const u of [from + 0.03, to - 0.03]) fixtureBox(e, "paint", u, foot + high / 2, -inset / 2, 0.06, high, inset + 0.05, 0xbdbdb6);
  fixtureBox(e, "timber", middle, top - 0.05, -inset / 2 + 0.03, wide, 0.1, inset + 0.06, 0x5f4433);
  sign(e, from + 2.45, foot + high * 0.72, -inset + 0.031, 3.7, 1.15, (ctx, W, H) => {
    ctx.fillStyle = "#e9e9e4";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#26272b";
    ctx.font = "italic 700 84px Georgia";
    ctx.fillText("APARICIO CHARPENTE", W / 2, H * 0.48, W - 40);
    ctx.fillStyle = "#3f7a52";
    ctx.font = "600 40px Arial";
    ctx.fillText("CHARPENTE - COUVERTURE - ZINGUERIE - ISOLATION - BARDAGE", W / 2, H * 0.78, W - 40);
  });
}

/** Purlins under the boards of a gable: seven sawn ends that stop short of the fascia. */
function purlins([d, ridge, f], inward) {
  const at = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
  for (const p of [at(d, ridge, 0.08), at(d, ridge, 0.38), at(d, ridge, 0.7), ridge, at(ridge, f, 0.3), at(ridge, f, 0.62), at(ridge, f, 0.92)])
    beam("timber", [p[0] + inward[0] * 0.12, p[1] - 0.24, p[2] + inward[1] * 0.12], [p[0] + inward[0] * 0.9, p[1] - 0.24, p[2] + inward[1] * 0.9], 0.17, 0x7d5237);
}

export function addWorkshop({ edges }, trim) {
  for (const { gable, gutters } of trim) {
    purlins(gable, [0.348, -0.9375]);
    for (const [a, b] of gutters) beam("zinc", [a[0], a[1] - 0.096, a[2]], [b[0], b[1] - 0.096, b[2]], 0.07, 0x9fa6a0, true);
  }
  const fronts = mergedEdges(edges), west = fronts.find((e) => kind(e) === "west"), road = fronts.find((e) => kind(e) === "road");
  const back = edges.find((e) => kind(e) === "return" && e.len > 4);
  if (west) {
    sectionalDoor(west);
    paneWindow(west, 4.2, 48.95, 1.75, 0.95, { columns: 2, frame: 0x7a4c2f, pane: 0x2b3135 });
    closedShutters(west, 13.8, 49.05, 1.5, 0.75, 0x6a432d);
  }
  if (road) {
    for (const [u, w, columns, blind] of [[3.6, 2, 4, 0x6d6a4c], [7.2, 1.45, 3, 0x6d6a4c], [10.5, 2.15, 4, 0x8c8a78]]) paneWindow(road, u, 51.75, w, 1.2, { columns, frame: LARCH, pane: blind });
    for (const [u, w, columns, blind] of [[3.4, 1.4, 2, 0x252c30], [7.1, 1.5, 3, 0x7a6748], [10.2, 1.4, 2, 0x3a4348], [11.75, 1.2, 2, 0x3a4348]]) paneWindow(road, u, 49.2, w, 1.05, { columns, frame: LARCH, pane: blind });
  }
  if (back) {
    const [x, , z] = back.at(back.len * 0.5, 0, 0.3);
    setDoor(back, back.len * 0.55, ground(x, z) + 0.01, 3.6, 3.35, color(0x7c5338));
  }
}
