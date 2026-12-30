// House 61, between the lane and the paved yard west of house 8. IGN LiDAR HD and Savoie PCRS for the roof and the ground; panoramas 2SNm3K,
// pA-qMT, QAS1tw, inScsJ and -ZaOS6 (October 2024) solved together on the corners of the walls; drone photograph DJI_0118 for the valley front.
import { wallBanks } from "./wallBanks.js";

/** Low side on the right hand: x, z, top, ground at the foot. Dry stone wall that holds the lawn above the way down along the west wall. */
export const LAWN_WALL = [[-49.2, 84.1, 39.3, 37.5], [-48.95, 82.6, 41.1, 39], [-48.45, 79.5, 42.6, 41.1], [-47.75, 75.6, 43.08, 42.45]];
/** Concrete platform before the arched door: outline and level. */
export const PLATFORM = { ring: [[-24.62, 77.45], [-19.35, 77.65], [-19.3, 80], [-24.33, 80.25]], level: 38.75 };

export const hipBarnEdits = [
  { area: [[-24.8, 80.25], [-19.6, 80], [-19.8, 84], [-23.9, 84]], feather: 0.12, level: (_x, z) => 36.25 - 0.06 * (z - 80) },
  { area: PLATFORM.ring, feather: 0.12, level: () => PLATFORM.level - 0.12 },
  ...wallBanks(LAWN_WALL, { behind: 0.6, before: 0.55 }),
];
export const hipBarnPatches = [["hipBarn", [-52, 74, -14, 88], 0.25]];
