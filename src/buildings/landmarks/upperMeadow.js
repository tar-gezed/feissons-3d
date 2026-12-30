// Above the last chalets: firewood under old sheets where the cadastre draws building 107, openings of the hay barn 109. No street view climbs there:
// outlines and sheets of the Savoie PCRS (5 cm), heights of the IGN LiDAR (sheets 1.8 m over the meadow), the hidden sides of the barn by logic.
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { logPile } from "../logPile.js";
import { plank, segment } from "../primitives.js";
import { coveredPile, sheets } from "./logShelters.js";

const SILVER = 0xb4bbbd, PALE = 0xa3adb3, OLD = 0x8b8f8c;

/** Stack of several rows, as deep as it is long: billets on its four sides, two lengths of sheets from a low ridge, planks across them. */
function stack([x0, z0], [x1, z1], high, tones, seed) {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2], level = (px, pz) => ground(x, z) + high + ((ground(px, z1) - ground(px, z0)) * (pz - z)) / (z1 - z0) - 0.05 * Math.abs(pz - z);
  const corners = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], faces = corners.map((p, k) => segment(p, corners[(k + 1) % 4], -1));
  for (const [k, e] of faces.entries()) {
    const spot = (u, d) => { const [px, , pz] = e.at(u, 0, d); return [px, pz]; };
    logPile(e, 0, e.len, (u) => ground(...spot(u, 0.1)) - 0.04, (u) => level(...spot(u, 0)) - 0.05, 0, seed + k, 0xa08d78);
  }
  const [south] = faces, deep = z1 - z0, on = (u, d) => { const [px, , pz] = south.at(u, 0, d); return level(px, pz); };
  sheets(south, -0.12, south.len + 0.12, -deep / 2 + 0.15, -deep - 0.18, on, tones, seed + 10);
  sheets(south, -0.12, south.len + 0.12, 0.18, -deep / 2 - 0.15, (u, d) => on(u, d) + 0.03, tones, seed + 40);
  for (const [k, d] of [0.25, 0.68].entries()) for (let u = 0.5; u + 2.4 < south.len; u += 2.75) {
    const out = -deep * d - 0.3 * Math.sin(u * 3 + k), [a, b] = [u, u + 2.4].map((t) => south.at(t, on(t, out) + 0.052, out));
    plank("timber", a, b, 0.17, 0.045, color(0x9a8e7c).multiplyScalar(1.2 + 0.25 * Math.sin(u * 7 + k)));
  }
}

function firewood() {
  const mixed = [[SILVER, 0.1], [PALE, 0.15], [SILVER, 0.35], [OLD, 0.6], [PALE, 0.05]];
  stack([-284.3, -255.4], [-275.9, -247.9], 1.8, mixed, 1070);
  stack([-289.6, -251.7], [-284.45, -248.0], 1.65, [[OLD, 0.75], [OLD, 0.95], [PALE, 0.4]], 1130);
  coveredPile([-282.3, -256.5], [-274.2, -256.5], 0.95, 1.35, OLD, 1190, 0.5);
  coveredPile([-273.9, -256.7], [-268.8, -256.7], 1.3, 1.5, PALE, 1194, 0.1);
}

/** `edges`, `door`, `window`: outline and helpers of barn 109, its lower gable facing the track. */
export function addUpperMeadow(edges, door, window) {
  firewood();
  const [gable, side] = edges, [x, , z] = gable.at(gable.len * 0.42, 0, 0.3), sill = ground(x, z);
  door(gable, 0.42, sill + 0.04, 2.3, 2.35, 0x7d6b56);
  door(gable, 0.5, sill + 3.2, 1.0, 1.25, 0x7d6b56);
  window(side, 0.55, sill + 1.75, 0.6, 0.5, 0x7a6a58);
}
