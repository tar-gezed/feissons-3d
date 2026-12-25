// North front of house 130, on the lane of Le Villard (panorama of Oct. 2024): render with the stones showing through,
// cement skirting, boards still orange under the roof and washed grey lower down.
import { getBuildingContext } from "../context.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { boardedValleyWalls } from "./boardedValley.js";

const RENDER = 0xc6bfae, POINTED = 0xe2dccd, CEMENT = 0x9b978d, DARK = 0x2c251f;
const LOFT = 2.92, DADO = 5.62, SILL = -2.48; // metres from the east corner, level of the foot of the boards

/** Bands of the two edges of the front, for `stretches` (wallRenders.js); the boards are nailed on the dark one. */
export function boardedHouseWalls(e, i) {
  const west = [[-5.55, "plaster", CEMENT], [SILL, getBuildingContext().batches.limed ? "limed" : "plaster", POINTED], [99, "paint", DARK]];
  if (i === 1) return [{ to: 99, bands: west }];
  if (i >= 5 && i <= 7) return boardedValleyWalls(i);
  if (i !== 0) return null;
  return [{ to: LOFT, bands: [[-4.3, "plaster", RENDER], [99, "paint", DARK]] }, { to: DADO, bands: west.slice(1) }, { to: 99, bands: west }];
}

/** The boards of the front; `under(e, u)` is the level just below the roof. */
export function addBoardedFront(north, northEnd, under) {
  const washed = [0x8b877f, 0xe8a56c];
  const window = (f, y, w, h) => [north.len * f - w / 2 + 0.03, north.len * f + w / 2 - 0.03, y - h / 2 - 0.05, y + h / 2 + 0.05];
  weatheredBoards(north, 0, LOFT, () => -4.3, (u) => under(north, u), [0x6a655c, 0xcc8a5c], { seed: 5, holes: [window(0.188, -2.44, 0.73, 1.04)] });
  weatheredBoards(north, LOFT, north.len, () => SILL, (u) => under(north, u), washed, { seed: 21, holes: [window(0.64, -1.68, 0.51, 0.51)] });
  weatheredBoards(northEnd, 0, northEnd.len, () => SILL, (u) => under(northEnd, u), washed, { seed: 47 });
}
