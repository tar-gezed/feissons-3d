// Shed 63 along the lane of the old village: one slope of rusty sheets over silvered doors on the lane, boards burnt by the sun on the gables, a lower storey set
// back down the slope. Panoramas 50X9Ev0g (doors), 2r1Q8lJb, 3EONzDUE (east), baU4klUv, NUKbr1IS (west), October 2024, solved together on the IGN LiDAR and the
// Savoie PCRS. The south side, which no picture shows, is drawn by logic; the parking sign is left out.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { longShedAt, shedForecourt } from "../../world/longShed.js";
import { worn } from "../boardFronts.js";
import { lappedBoards } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { planSides, plankDoor } from "../planSides.js";
import { beam, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets, zincPatches } from "../rustySheets.js";
import { rock } from "../stonework.js";

const U = 10.2, N = 0.15, S = 5.45, LOW = 4.95, FOOT = 48.1, WEST = -0.42, EAST = 10.68, TOP = -0.28, EAVE = 5.74;
const tone = (hex, k) => color(hex).multiplyScalar(k), roof = (u, v) => 51.6 - 0.2355 * v - 0.0155 * u, under = (u, v) => roof(u, v) - 0.11;
const SILVER = tone(0xa49a8e, 1.95), GREY = tone(0x7e746a, 1.85), RED = tone(0x96441e, 1.75), TAR = tone(0x2a1e1b, 0.55), PALE = tone(0x86705e, 1.4), BEAM = tone(0x5a4436, 1.4), RUST = 0x5a3a30;
const at = (u, v, y) => { const [x, z] = longShedAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...longShedAt(u, v)), f = planSides(longShedAt, { across: [0, U], along: [N, S] });

/** Doors of the lane: silvered planks, no two alike, under a skirt of boards that hangs from the eave. */
function doors() {
  const s = f.north(N), head = (u) => 50.33 - 0.024 * u, sill = (u) => shedForecourt(u) + 0.14;
  s.panel("paint", 0, U, (u) => shedForecourt(u) - 0.5, (u) => under(u, N), 0x1c1815);
  const joints = [0, 1.1, 2.6, 3.66, 4.92, 5.3, 6.82, 8.24, 9.02, U];
  for (let j = 0; j + 1 < joints.length; j++) {
    const [a, b] = [joints[j] + 0.014, joints[j + 1] - 0.014], n = Math.max(2, Math.round((b - a) / 0.155)), w = (b - a) / n, sag = 0.03 * noise(j * 3.7) - 0.015;
    for (let k = 0; k < n; k++) {
      const u = a + w * (k + 0.5), own = noise(j * 7.3 + k * 3.1), low = sill(u) + sag - 0.02 * own, high = head(u) + sag + 0.04;
      s.put("timber", u, (low + high) / 2, 0.045 + 0.006 * (k % 2), w - 0.006, high - low, 0.026, SILVER.clone().lerp(GREY, own).multiplyScalar(0.88 + 0.22 * noise(k * 5.9 + j)));
    }
  }
  // Long strap hinges, gone to rust.
  for (const [a, b] of [[0.15, 0.98], [1.98, 2.44], [2.74, 3.56], [3.76, 4.84], [5.4, 6.74], [6.9, 8.16], [9.1, 10.05]]) for (const [y, h] of [[50.03, 0.055], [49.16, 0.055], [48.36, 0.05]]) { const t = (a + b) / 2; s.put("paint", t, y - 0.02 * t, 0.069, b - a, h, 0.012, tone(RUST, 0.8 + 0.4 * noise(t * 3 + y))); }
  for (const y of [49.98, 49.1]) s.put("paint", 2.44, y, 0.07, 0.045, 0.28, 0.012, RUST);
  // Skirt: every other board in front, ragged ends.
  const n = 66, w = (U + 0.06) / n;
  for (let k = 0; k < n; k++) {
    const u = -0.03 + w * (k + 0.5), own = noise(k * 4.3), low = head(u) - 0.06 * own, high = under(u, N) + 0.02, front = k % 2;
    s.put("timber", u, (low + high) / 2, front ? 0.1 : 0.078, front ? w + 0.02 : w, high - low, 0.024, SILVER.clone().lerp(GREY, noise(k * 9.1)).multiplyScalar(0.8 + 0.28 * own));
  }
  s.put("timber", U / 2, 50.12, 0.03, U, 0.12, 0.06, GREY);
  // Rough sill and the stones that wedge it.
  for (let k = 0; k < 9; k++) { const u = (k + 0.5) * (U / 9); s.put("aged", u, shedForecourt(u) - 0.12, 0.06, U / 9 + 0.01, 0.42, 0.26 + 0.05 * noise(k * 3.3), 0x9a9486); }
  for (const [u, w, d] of [[1.05, 0.62, 0.32], [5.5, 1.15, 0.28], [6.5, 0.5, 0.22], [9.05, 0.36, 0.3]]) s.put("rock", u, shedForecourt(u) + 0.05, d, w, 0.13, 0.26, tone(0xa49a88, 1.25));
}

/** Upright boards of a gable, bleached here and there, over a lower storey set back from the south. */
function gable(s, u, sun) {
  const shade = sun ? RED : TAR, side = u ? 0.3 : -0.3, base = (v) => Math.min(soil(u, v), soil(u + side, v)) - 0.35;
  s.panel("paint", N, S, FOOT, (v) => under(u, v), 0x17110e);
  s.panel("paint", N, LOW, (v) => Math.min(base(v), FOOT - 0.4), FOOT + 0.02, 0x17110e);
  const n = 30, w = (S - N) / n;
  for (let k = 0; k < n; k++) {
    const v = N + w * (k + 0.5), own = noise(k * 5.7 + u), low = FOOT - 0.05 - 0.05 * own, high = under(u, v) + 0.03 * w, bleached = !sun && [5, 8, 11, 24, 25].includes(k);
    const board = bleached ? TAR.clone().lerp(PALE, 0.08 + 0.14 * own) : shade.clone().lerp(sun ? TAR : GREY, (sun ? 0.5 : 0.07) * own);
    s.put("timber", v, (low + high) / 2, k % 2 ? 0.052 : 0.03, w + (k % 2 ? 0.02 : 0), high - low, 0.024, board.multiplyScalar(0.8 + 0.35 * noise(k * 3.3)));
    if (sun && k % 2) s.put("timber", v + w / 2, (low + high) / 2, 0.072, 0.035, high - low - 0.04, 0.022, TAR.clone().multiplyScalar(0.9 + 0.3 * own));
  }
  s.put("timber", (N + S) / 2, FOOT - 0.09, 0, S - N, 0.13, 0.14, worn(sun ? BEAM : TAR, u));
  const hatch = { a: 2.25, b: 3.42 }, foot = 47.4, m = 24, p = (LOW - N) / m;
  for (let k = 0; k < m; k++) {
    const v = N + p * (k + 0.5), own = noise(k * 8.1 + u * 2), low = base(v) + 0.3, here = sun && v > hatch.a && v < hatch.b;
    if (low > FOOT - 0.15) continue;
    for (const [y0, y1] of here && low < foot - 0.05 ? [[low, foot], [foot + 0.03, FOOT - 0.14]] : [[low, FOOT - 0.14]]) s.put("timber", v, (y0 + y1) / 2, 0.026 + 0.012 * (k % 2), p + 0.004, y1 - y0, 0.024, (sun ? RED.clone().lerp(k % 5 < 2 ? SILVER : TAR, 0.45 * own) : TAR.clone()).multiplyScalar(0.8 + 0.35 * own));
  }
  if (sun) { s.put("timber", 2.95, FOOT - 0.02, 0.11, 1.75, 0.045, 0.24, worn(SILVER, 3)); s.put("timber", 2.84, foot, 0.06, 1.26, 0.06, 0.05, worn(SILVER, 6)); }
}

function covering() {
  const { timber } = getBuildingContext().batches, plane = (d, t, h) => at(WEST + t, TOP + d, roof(WEST + t, TOP + d) + h), run = EAVE - TOP, long = EAST - WEST;
  const speckle = (d, t) => (t < 3.55 ? 0 : 0.3 + 0.55 * noise(Math.floor(d * 1.35) * 3.1 + Math.floor(t * 1.25) * 7.7) * (0.6 + 0.4 * Math.sin(d * 11 + 3 * Math.sin(t * 9)))), seams = zincPatches([[0, 6, 0, 0.16, 0.7], [0, 2.1, 2.05, 2.3, 0.8], [0, 2.1, 2.9, 3.2, 0.85], [4.4, 6, 0.3, 0.55, 0.7], [0, 6, 3.4, 3.62, 0.75], [4.9, 6, 3.6, 11.2, 0.7]]);
  rustySheets(plane, run, long, { seed: 63, bare: (d, t) => Math.max(speckle(d, t), seams(d, t)) });
  const c = [plane(0.03, 0.03, -0.045), plane(0.03, long - 0.03, -0.045), plane(run - 0.03, long - 0.03, -0.045), plane(run - 0.03, 0.03, -0.045)];
  timber.quad(...skyward(c).reverse(), BEAM, [[0, 0], [long, 0], [long, run], [0, run]]);
  // Bent sheets of the edges, on their planks.
  for (const t of [-0.012, long + 0.012]) { plank("paint", plane(0, t, 0), plane(run, t, 0), 0.03, 0.1, 0x7d8480); plank("timber", plane(0.02, t * 0.999 + (t < 0 ? 0.03 : -0.03), -0.1), plane(run - 0.02, t * 0.999 + (t < 0 ? 0.03 : -0.03), -0.1), 0.03, 0.12, BEAM); }
  plank("paint", plane(-0.012, 0, 0.01), plane(-0.012, long, 0.01), 0.03, 0.08, 0x7d8480);
  // Round rafters over the lane, purlins through the gables.
  for (let k = 0; k < 14; k++) { const u = mix(WEST + 0.2, EAST - 0.2, k / 13); for (const [p, q] of [[TOP + 0.05, N + 0.02], [S - 0.02, EAVE - 0.05]]) beam("timber", at(u, p, under(u, p) - 0.03), at(u, q, under(u, q) - 0.03), 0.052, worn(BEAM, k + p), true); }
  for (const v of [N + 0.1, 2.75, S - 0.12]) for (const [p, q] of [[WEST + 0.08, 0.02], [U - 0.02, EAST - 0.08]]) beam("timber", at(p, v, under(p, v) - 0.13), at(q, v, under(q, v) - 0.13), 0.15, worn(BEAM, v + p));
}

export function addLongShed() {
  doors();
  gable(f.west(0), 0, false);
  gable(f.east(U), U, true);
  // South side: boards over the set-back storey, its door on the garden.
  const high = f.south(S), low = f.south(LOW), door = { a: 6.6, b: 7.75, y0: soil(7.2, LOW) + 0.06, y1: soil(7.2, LOW) + 2.06, depth: 0.1, solid: true, reveal: BEAM };
  high.panel("paint", 0, U, FOOT, (u) => under(u, S), 0x17110e);
  lappedBoards(high, 0, U, FOOT - 0.06, (u) => under(u, S) + 0.01, RED, { pitch: 0.17, batch: "timber" });
  low.panel("aged", 0, U, (u) => soil(u, LOW) - 0.4, FOOT, 0x9d978a, [door]);
  plankDoor(low, door, tone(0x6c4a38, 1.5), 7);
  getBuildingContext().batches.timber.quad(...skyward([at(0, LOW, FOOT), at(U, LOW, FOOT), at(U, S, FOOT), at(0, S, FOOT)]).reverse(), BEAM);
  covering();
  // Boulders of the bank at the western corner.
  for (const [k, [x, z, a, b, c]] of [[-18.4, 44.9, 1.05, 0.55, 0.62], [-19.35, 45.75, 0.85, 0.6, 0.95], [-18.35, 46, 0.95, 0.5, 0.75], [-18.25, 47.2, 1.1, 0.55, 0.65], [-19.5, 47.05, 0.75, 0.5, 0.9], [-19.0, 48.5, 0.5, 0.35, 0.45], [-17.75, 48.6, 0.42, 0.3, 0.4]].entries()) rock(x, ground(x, z) + b * 0.18, z, a, b, c, k * 0.7, tone([0xc6b698, 0xb4a88e, 0xd2be9c][k % 3], 1.4), 0.6 + k * 0.004);
}
