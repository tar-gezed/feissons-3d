// Hen house on the meadow below the D89B, east of the parish room: one slope of blue-grey sheets that falls to the east, and the low
// shelter of the hens against that end. Plan from the Savoie PCRS, set 50 cm to the east by the panoramas 2OGQcnC, qesK60 and hBUe91 (October 2024),
// which give the levels.
import { color } from "../../core/utils.js";
import { plankHut } from "./plankHut.js";

/** Frame of the roof: from its north-west corner, `u` along the ribs to the east, `v` away from the road. */
const at = (u, v) => [80.5 + 0.952 * u - 0.306 * v, 17.8 + 0.306 * u + 0.952 * v];
const FRESH = color(0xc08455).multiplyScalar(1.6), DOOR = color(0x9a7350).multiplyScalar(1.3);

export function addHenHouse() {
  plankHut([at(0.2, 0.2), at(0.2, 2.3), at(3.92, 2.3), at(3.92, 0.2)], 2.1, -0.25, FRESH, [0.75, 0.8], DOOR, 83, { sheet: 0x7d909e, rib: 0xa9b8c3, pan: 0.4 });
  plankHut([at(4.2, 0.28), at(5.45, 0.28), at(5.45, 1.1), at(4.2, 1.1)], 1.22, -0.05, FRESH, [0.5, 0.5, 0.85], color(0x4a3a2e), 84, { crest: 0.22, sheet: 0x4b4d50, rib: 0x55585b, pan: 0.62 });
}
