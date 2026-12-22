// Block shed 27 at the bottom of the old street of Le Villard and its lean-to over the kitchen garden, closed by wire
// mesh and white sheets. Panoramas OsHs3A, WOFY45 and 7Z4tWt (October 2024), Savoie PCRS.
import { mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { rubbleWall } from "../stonework.js";
import { beam, fixtureBox, segment } from "../primitives.js";
import { corrugated } from "./logShelters.js";

const FLOOR = -26.14, STONE = 0xa89d8b, WHITE = 0xc2c1ba, MESH = 0x4b3b34;
const SW = [-108.8, 329.7], NW = [-108.5, 325.4], SE = [-104.82, 330.48];
/** Eave of the lean-to over its three posts, a little under the sheets. */
const EAVE = { nw: -24.72, sw: -24.62, se: -23.35 };

/** Walls: the lean-to is open above its stone base, the rest is of blocks up to the roof. */
export function toolShedWalls(e, i) {
  if (i === 18) return [{ to: 99, bands: [[-26.7, "stone", STONE], [-25.85, "block", 0xaaa69a], [99, null]] }];
  if (i === 19 || i === 20) return [{ to: 99, bands: [[-26.2, "stone", STONE], [99, null]] }];
  if (i >= 13 && i < 18) return [{ to: 99, bands: [[99, "block", 0xacaaa0]] }];
  return null;
}

export function addToolShed() {
  const south = segment(SW, SE, 1), sheetEnd = 1.8, eave = (u) => mix(EAVE.sw, EAVE.se, u / south.len);
  const sheet = (a, b, lowA, lowB, highA, highB, seed) => corrugated([[a[0], lowA, a[1]], [b[0], lowB, b[1]], [b[0], highB, b[1]], [a[0], highA, a[1]]], WHITE, { rust: 0.12, seed });
  const at = (u, d = 0.02) => { const [x, , z] = south.at(u, 0, d); return [x, z]; };
  sheet(at(0), at(sheetEnd), -26.15, -26.0, eave(0), eave(sheetEnd), 5);
  sheet([NW[0] - 0.03, NW[1]], [SW[0] - 0.03, SW[1]], FLOOR - 0.1, FLOOR - 0.1, EAVE.nw, EAVE.sw, 9);
  // Wire mesh between two posts, one brace.
  const rail = -25.82;
  for (const u of [sheetEnd + 0.05, 3.1, south.len - 0.1]) beam("timber", south.at(u, FLOOR, -0.05), south.at(u, eave(u), -0.05), 0.12, 0x7b6350);
  beam("timber", south.at(1.95, -24.75, -0.07), south.at(3.05, eave(3.05) - 1.05, -0.07), 0.08, 0x8a705b);
  beam("timber", south.at(0, eave(0) - 0.05, -0.02), south.at(south.len, eave(south.len) - 0.05, -0.02), 0.12, 0x7b6350);
  for (let u = sheetEnd + 0.2; u < south.len - 0.1; u += 0.2) beam("paint", south.at(u, rail, 0), south.at(u, eave(u) - 0.1, 0), 0.014, MESH);
  for (let y = rail + 0.05; y < EAVE.se - 0.1; y += 0.2) {
    const from = Math.max(sheetEnd + 0.1, ((y + 0.1 - EAVE.sw) / (EAVE.se - EAVE.sw)) * south.len);
    if (from < south.len - 0.2) beam("paint", south.at(from, y, 0), south.at(south.len - 0.1, y, 0), 0.014, MESH);
  }
  fixtureBox(south, "block", (sheetEnd + south.len) / 2, -25.83, -0.1, south.len - sheetEnd, 0.08, 0.24, 0x9c978b);

  // Dry-stone wall that holds the garden above the road.
  const bank = [[-103.9, 335.75], [-106.3, 335.45], [-109, 334.95], [-112, 334.25]];
  rubbleWall(bank, { topAt: (x, z) => ground(x, z - 1) + 0.15, width: 0.5, shade: 0xa7a194, cap: 0xaaa598, seed: 27 });
}

/** Openings of the south gable of the barn of 28, over the garden: block wall raised on an older render. */
export function addBarnGable() {
  const front = segment([-118.5, 315.5], [-111.8, 320.6], -1), west = segment([-125.1, 306.7], [-118.5, 315.5], -1);
  const dark = (e, u, y, w, h) => {
    fixtureBox(e, "paint", u, y, 0.012, w, h, 0.02, 0x1d1a18);
    fixtureBox(e, "plaster", u, y - h / 2 - 0.04, 0.03, w + 0.1, 0.08, 0.1, 0x8f8b82);
  };
  dark(front, 2.05, -19.05, 0.85, 0.9);
  dark(front, 5.12, -22.85, 0.72, 1.15);
  dark(west, 6.7, -18.35, 0.65, 0.75);
  dark(west, 2.45, -18.25, 0.55, 0.75);
  for (const [u, y, h] of [[7.4, -20.75, 0.9], [7.4, -22.45, 1.1], [1.1, -22.5, 1.05]]) {
    dark(west, u, y, 0.55, h);
    for (const s of [-1, 1]) fixtureBox(west, "timber", u + s * 0.26, y, 0.03, 0.06, h, 0.05, 0x7a5a48);
  }
  // Tall window in its white frame.
  dark(front, 2.35, -22.85, 0.68, 1.6);
  for (const s of [-1, 1]) fixtureBox(front, "paint", 2.35 + s * 0.4, -22.85, 0.03, 0.12, 1.72, 0.05, 0xb9b7b0);
  fixtureBox(front, "paint", 2.35, -21.99, 0.03, 0.92, 0.12, 0.05, 0xb9b7b0);
}
