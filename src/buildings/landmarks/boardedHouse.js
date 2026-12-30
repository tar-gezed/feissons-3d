// North front of house 130, on the lane of Le Villard (panorama of Oct. 2024): render with the stones showing through,
// cement skirting, boards still orange under the roof and washed grey lower down. West side: the same render, red-brown boards over the terrace.
import { color } from "../../core/utils.js";
import { cappedStack } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { boardedValleyWalls } from "./boardedValley.js";

const tone = (hex, k) => color(hex).multiplyScalar(k);
// The north side never sees the sun: its colours are read in the shade. A render a shade greener than red shows scattered stones (material "limed").
const RENDER = tone(0xe6d6b8, 1.7), POINTED = tone(0xe2e4b4, 1.75), SUNNY = tone(0xd6d8ac, 0.86), CEMENT = tone(0xaaa598, 1.5), DARK = 0x2c251f;
const LOFT = 2.92, DADO = 5.62, SILL = -2.48, STABLE = -3.16; // metres from the east corner, level of the foot of the boards
export const QUOIN = 0.95, BOARDED = 4.72, BALCONY = -3.45; // west side: the boards between two strips of render, their foot

/** Bands of the two edges of the front, for `stretches` (wallRenders.js); the boards are nailed on the dark one. */
export function boardedHouseWalls(e, i) {
  const stones = getBuildingContext().batches.limed ? "limed" : "plaster", west = [[-5.55, "aged", CEMENT], [SILL, stones, POINTED], [99, "plaster", DARK]];
  if (i === 1) return [{ to: 99, bands: west }];
  if (i === 3) return [{ to: QUOIN, bands: [[99, stones, SUNNY]] }, { to: BOARDED, bands: [[-6, stones, SUNNY], [BALCONY, "plaster", 0xe2d8c0], [99, "plaster", DARK]] }, { to: 99, bands: [[99, stones, SUNNY]] }];
  if (i === 2 || i === 4) return [{ to: 99, bands: [[99, stones, SUNNY]] }];
  if (i === 9) return [{ to: 99, bands: [[STABLE, "masonry", 0xaea698], [99, "plaster", DARK]] }];
  if (i === 10) return [{ to: 99, bands: [[-4.3, "plaster", RENDER], [99, "plaster", DARK]] }];
  if (i >= 5 && i <= 7) return boardedValleyWalls(i);
  if (i !== 0) return null;
  return [{ to: LOFT, bands: [[-4.3, "plaster", RENDER], [99, "plaster", DARK]] }, { to: DADO, bands: west.slice(1) }, { to: 99, bands: west }];
}

/** The boards of the front; `under(e, u)` is the level just below the roof. */
export function addBoardedFront([north, northEnd, court, side], under) {
  const burnt = [tone(0x544c44, 1.5), tone(0xc06a26, 2.2)], washed = [tone(0x8c8880, 1.5), tone(0xc87a2a, 2.2)], golden = [tone(0xb4a284, 1.6), tone(0xd48c34, 2.2)];
  const window = (f, y, w, h) => [north.len * f - w / 2 + 0.03, north.len * f + w / 2 - 0.03, y - h / 2 - 0.05, y + h / 2 + 0.05];
  weatheredBoards(north, 0, LOFT, () => -4.3, (u) => under(north, u), burnt, { batch: "freshTimber", seed: 5, holes: [window(0.188, -2.44, 0.73, 1.04)] });
  weatheredBoards(north, DADO + 0.5, north.len, () => SILL, (u) => under(north, u), golden, { batch: "freshTimber", seed: 33 });
  weatheredBoards(north, LOFT, DADO + 0.5, () => SILL, (u) => under(north, u), washed, { batch: "freshTimber", seed: 21, holes: [window(0.64, -1.68, 0.51, 0.51)] });
  weatheredBoards(court, 0, court.len, () => STABLE, (u) => under(court, u), [tone(0x6c665e, 1.35), tone(0x74604c, 1.5)], { batch: "freshTimber", seed: 71, width: 0.17 });
  weatheredBoards(side, 0, side.len, () => -4.3, (u) => under(side, u), burnt, { batch: "freshTimber", seed: 13 });
  cappedStack([-59.55, 234.95], -2.1, 0.8, [0.36, 0.36], 0, 0xa8a496);
  weatheredBoards(northEnd, 0, northEnd.len, () => SILL, (u) => under(northEnd, u), golden, { batch: "freshTimber", seed: 47 });
}
