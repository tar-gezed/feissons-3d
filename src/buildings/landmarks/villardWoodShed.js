// Wood shed 44 beside the oven shelter of Le Villard, dug into the bank at the edge of the road (Street View VDHGHQ, WP0wsJ,
// 7DNfy9, October 2024). The footprint of the BD TOPO lies 2 m too far north, under the walnut tree: its place comes from the PCRS.
// Lean-to that rises towards the bank: an open bay with its firewood under rusty sheets, a cast pillar, then a sliding door of
// wide boards hung under its rail, larch red under the eave and silver at the foot, and three old boards that close the end.
import { color, mix } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";
import { logPile } from "../logPile.js";
import { beam, facadePanel, fixtureBox, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { weatheredBoards } from "../weatheredBoards.js";
import { corrugated } from "./logShelters.js";

const START = [-56.55, 262.45], WAY = [0.9947, -0.1024], LONG = 6.8, DEEP = -2.7, PILLAR = 3.55;
const FLOOR = -17.35, BAY = -16.95, EAVE = -14.92, RISE = 0.4 / 2.7, OVER = 0.35;
const at = (u, v) => [START[0] + WAY[0] * u - WAY[1] * v, START[1] + WAY[1] * u + WAY[0] * v];
const front = segment(at(0, 0), at(LONG, 0), -1), P = (u, y, v) => front.at(u, y, v);
const roof = (v) => EAVE - RISE * v;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const DARK = color(0x4c3f33), INSIDE = color(0x7d6b57);

/** Boards at the back and at both ends, one skin outside and one inside, down to the floor. */
function walls() {
  const wall = (a, b, orient, low, out, shade) => {
    const e = segment(at(...a), at(...b), orient);
    facadePanel(e, "timber", 0, e.len, low - 0.1, low - 0.1, roof(a[1]) - 0.06, roof(b[1]) - 0.06, shade, out);
  };
  for (const [a, b, low] of [[0, PILLAR, BAY], [PILLAR, LONG, FLOOR]]) { wall([a, DEEP], [b, DEEP], -1, low, 0.03, INSIDE); wall([b, DEEP], [a, DEEP], -1, low, 0, INSIDE); }
  for (const [u, side, low] of [[0, 1, BAY], [LONG, -1, FLOOR]]) { wall([u, 0], [u, DEEP], side, low, 0, INSIDE); wall([u, 0], [u, DEEP], -side, low, 0.03, INSIDE); }
  // Pillar cast against a board, its front rough, and the blocks behind it towards the wood.
  fixtureBox(front, "aged", PILLAR + 0.08, (FLOOR + EAVE) / 2 - 0.1, -0.16, 0.24, EAVE - FLOOR + 0.1, 0.32, 0xb9b3a4);
}

function door() {
  const from = PILLAR + 0.2, middle = 5.02, end = 6.12, rail = EAVE - 0.4, head = rail - 0.08, foot = () => FLOOR - 0.06;
  const larch = [0xb5ab9d, 0x8a4c30], old = [0xaca498, 0x86786a];
  // Two leaves with a joint between them, then the old boards that stay in place.
  weatheredBoards(front, from, middle - 0.008, foot, () => head, larch, { width: 0.175, depth: 0.03, seed: 3, dry: 0.3, ragged: 0.02 });
  weatheredBoards(front, middle + 0.008, end, foot, () => head + 0.03, larch, { width: 0.15, depth: 0.036, seed: 19, dry: 0.24, ragged: 0.02 });
  weatheredBoards(front, end + 0.01, LONG, foot, () => rail + 0.06, old, { width: 0.165, depth: 0, seed: 31, dry: 0.4, ragged: 0.06 });
  facadePanel(segment(at(LONG, 0), at(0, 0), -1), "timber", 0, LONG - PILLAR, FLOOR - 0.1, FLOOR - 0.1, rail, rail, INSIDE, 0.03);
  for (const u of [middle - 0.05, middle + 0.05]) beam("paint", P(u, FLOOR + 1.02, 0.066), P(u, FLOOR + 1.02, 0.074), 0.02, 0x4a4540, true);
  // Rail board, steel track and its two galvanised brackets.
  fixtureBox(front, "timber", (from + 5.6) / 2, rail, 0.05, 5.6 - from, 0.17, 0.05, tone(0x86796a, 1.7));
  fixtureBox(front, "timber", (5.6 + LONG) / 2, rail + 0.02, 0.04, LONG - 5.6, 0.12, 0.04, tone(0x7a6a5a, 1.5));
  beam("paint", P(from - 0.1, rail + 0.13, 0.08), P(end, rail + 0.12, 0.08), 0.045, 0x5a4238);
  for (const u of [from + 0.32, from + 1.62]) {
    fixtureBox(front, "paint", u, rail + 0.035, 0.09, 0.11, 0.25, 0.012, 0x9ba3a2);
    fixtureBox(front, "paint", u + 0.02, rail - 0.13, 0.086, 0.06, 0.12, 0.01, 0x8f9897);
    for (const y of [rail + 0.11, rail - 0.04]) for (const s of [-0.035, 0.035]) beam("paint", P(u + s, y, 0.096), P(u + s, y, 0.102), 0.007, 0x4b4d4c, true);
  }
  signBoard("villardPlate", front, 4.62, rail - 0.225, 0.075, { thick: 0.012 });
}

function cover() {
  const lay = (u, v, lift = 0) => P(u, roof(v) + lift, v), back = DEEP - 0.6;
  // Sheets laid one over the other, none quite as long as the next: rust over the wood, zinc gone grey and brown leaves over the door.
  const sheets = [[-0.55, 0x66483a, 0.7], [0.3, 0x5c4034, 0.8], [1.13, 0x6a4e40, 0.6], [1.95, 0x5e4336, 0.8], [2.78, 0x64493c, 0.6], [3.6, 0x747a78, 0.6], [4.42, 0x6d7472, 0.46], [5.24, 0x7a7f7a, 0.56], [6.06, 0x707674, 0.4]];
  for (const [i, [u, shade, rust]] of sheets.entries()) {
    const over = OVER + [0.03, -0.03, 0.05, 0, 0.02, -0.02, 0.04, 0.01, 0.05][i], lift = (i % 2) * 0.012 + 0.012, to = i === 8 ? LONG + 0.3 : u + 0.88;
    corrugated([lay(u, over, lift), lay(to, over, lift), lay(to, back, lift), lay(u, back, lift)], shade, { rust, seed: 11 + i * 3 });
  }
  // Battens, rafters with their weathered ends, wall plate of two old beams.
  for (const v of [0.24, -0.7, -1.7, -2.6, back + 0.1]) beam("timber", P(-0.5, roof(v) - 0.035, v), P(LONG + 0.25, roof(v) - 0.035, v), 0.07, DARK, false, 0.045);
  for (const [k, u] of [-0.36, 0.55, 1.5, 2.45, 3.4, 4.3, 5.2, 6.05, LONG + 0.1].entries()) beam("timber", P(u, roof(0.26) - 0.11, 0.26), P(u, roof(back + 0.05) - 0.11, back + 0.05), 0.09, tone(k % 2 ? 0x7d6a56 : 0x8c7a66, 1.35), false, 0.11);
  beam("timber", P(-0.42, EAVE - 0.24, -0.1), P(PILLAR + 0.12, EAVE - 0.215, -0.1), 0.17, tone(0x8f7c66, 1.45), false, 0.15);
  beam("timber", P(PILLAR - 0.1, EAVE - 0.21, -0.06), P(LONG + 0.05, EAVE - 0.2, -0.06), 0.15, tone(0x7f6b58, 1.4), false, 0.13);
  // Old gutter of two lengths over the door, which sags where they meet; it empties on the bank side of the road.
  const drip = (u) => roof(OVER) - 0.115 - 0.035 * Math.sin((Math.PI * (u - 3.1)) / 3.95) - 0.01 * (u - 3.1);
  const batch = getBuildingContext().batches.paint, steps = 14;
  for (let i = 0; i < steps; i++) {
    const [a, b] = [mix(3.1, 7.05, i / steps), mix(3.1, 7.05, (i + 1) / steps)], shade = [a, b].map((u) => color(0x8b8a80).lerp(color(0x7a5743), 0.35 + 0.35 * Math.sin(u * 4.1)));
    for (let k = 0; k < 6; k++) {
      const point = (u, j) => { const t = Math.PI * (1 + j / 6); return P(u, drip(u) + 0.055 * Math.sin(t), OVER + 0.075 - 0.055 * Math.cos(t)); };
      batch.blend([point(a, k), point(b, k), point(b, k + 1), point(a, k + 1)], [shade[0], shade[1], shade[1], shade[0]], [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
  for (const u of [3.4, 4.3, 5.2, 6.05, LONG + 0.05]) beam("paint", P(u, roof(0.26) - 0.075, 0.26), P(u, drip(u) + 0.005, OVER + 0.13), 0.02, 0x6a5a4c, false, 0.006);
}

export function woodShed() {
  walls(); door(); cover();
  // Rusty pipe that carries the plate of the open bay, on its stone.
  beam("paint", P(0.62, BAY - 0.3, 0), P(0.62, EAVE - 0.31, -0.06), 0.03, 0x74503c, true);
  // Split firewood, higher towards the pillar.
  const top = (u) => mix(-15.62, -15.3, Math.min(1, u / 2.6)) + 0.06 * Math.sin(u * 5.3);
  logPile(front, 0.72, PILLAR - 0.06, () => BAY - 0.05, top, -0.3, 44044, 0xa09a90, 1.7);
}
