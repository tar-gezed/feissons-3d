// House 8, above the lower lane: three floors over a yard held by a white wall. IGN LiDAR HD for the roof and the ground, the owner's
// drone photographs DJI_0118 and DJI_0134 for the valley front, Savoie PCRS for the yard, panoramas QAS1twXr and veTC5Okm (October 2024) for the lane side.
import { wallBanks } from "./wallBanks.js";

/** Low side on the right hand: x, z, top, ground at the foot. White wall under the kitchen garden, then the wall that holds the garden west of the house. */
export const YARD_EDGE = [[-48, 112, 31.2, 29.8], [-40, 112.6, 31.25, 29.5], [-30, 112.95, 31.25, 29.6], [-22.9, 113.1, 31.25, 29.8], [-21.2, 110.4, 31.4, 30.7]];
export const GARDEN_WALL = [[-45, 98.9, 36.5, 32.7], [-39, 98.7, 36.5, 32.9], [-33.1, 98.4, 36.2, 33.1]];

/** Edge of the yard over the strip of kitchen garden: x, z. */
export const YARD_KERB = [[-48, 110.05], [-36, 110.45], [-30, 110.75], [-23.2, 111]];

const yard = (_x, z) => 32.12 - 0.03 * Math.max(0, z - 107);

export const latticeHouseEdits = [
  { area: [[-45, 99.3], [-39, 99.1], [-31.8, 98.7], [-31.8, 99.9], [-22.3, 97.9], [-21, 99.4], [-19.5, 101.5], [-20.6, 107.8], [-22.4, 110.95], [-30, 110.6], [-36, 110.3], [-45, 110]], feather: 0.12, level: yard },
  { area: [[-48, 110.2], [-36, 110.6], [-30, 110.9], [-22.9, 111.15], [-23, 112.95], [-30, 112.8], [-40, 112.45], [-48, 111.85]], feather: 0.1, level: () => 31.15 },
  ...wallBanks(YARD_EDGE, { behind: 0.5, before: 0.62, skip: [3] }),
  ...wallBanks(GARDEN_WALL, { behind: 0.62, before: 0.6 }),
];
export const latticeHousePatches = [["latticeHouse", [-50, 96, -18, 114], 0.25]];
