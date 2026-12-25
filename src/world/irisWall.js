// Dry-stone wall under the irises, on the grass bank between barn 13 and the lower lane. The LiDAR smoothed it into a slope;
// line and levels from the panoramas 0NAm4D, pnQHj0 and CdxSmu (October 2024).
import { wallBanks } from "./wallBanks.js";

/** x, z, top of the wall, ground at its foot. */
export const IRIS_WALL = [
  [-139.4, -78.0, 72.8, 72.1], [-136.6, -76.6, 73.15, 72.35], [-134.2, -75.8, 73.55, 72.72], [-131.8, -75.2, 73.92, 73.1], [-129.4, -74.85, 74.25, 73.52], [-127.4, -74.65, 74.5, 73.86],
  [-127.2, -75.5, 74.62, 73.95], [-125.2, -75.3, 74.75, 74.28], [-123.4, -75.0, 74.82, 74.52],
];
export const HYDRANT_13 = [-135.25, -73.45];

export const irisWallEdits = wallBanks(IRIS_WALL, { skip: [6] });
export const irisWallPatches = [["irisWall13", [-141, -79, -122, -72.5], 0.25]];
