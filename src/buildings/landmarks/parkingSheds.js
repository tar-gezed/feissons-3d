// Below the car park of the hamlet (footprint 176 of the cadastre): tool hut, wood shelter and lean-to in a row against the bank, garden shed and kitchen garden in the
// lawn. Outlines, sheets and rows of vegetables from the Savoie PCRS (5 cm), levels of the roofs from the IGN LiDAR; from the car park only the sheets show over the
// edge of the bank (panoramas sDH9N-k0, V9nlIKgW, October 2024). No photograph shows the sides towards the lawn: drawn by logic, open where the wood dries.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { logPile } from "../logPile.js";
import { beam, box, plank, segment } from "../primitives.js";
import { boarded, wood } from "./bendFarm.js";
import { vegetableRow } from "./kitchenGardens.js";
import { corrugated } from "./logShelters.js";
import { plankHut } from "./plankHut.js";

const GREY_BOARDS = color(0x8a7a6a).multiplyScalar(1.3), BROWN = color(0x7a5a42).multiplyScalar(1.35), OLD_OAK = color(0x93826c).multiplyScalar(1.3);
/** Sheets of the wood shelter from west to east: end of each strip along the front, how far it comes out, tint, rust. */
const STRIPS = [[0.95, 0.12, 0x8f8a86, 0.35], [1.75, 0.34, 0x9a8a82, 0.55], [2.55, 0.2, 0xaebdc2, 0.05], [3.0, 0.24, 0x9fb2ba, 0.05], [3.95, 0.18, 0x99999a, 0.3], [4.25, 0.26, 0xa9bcc2, 0.05], [5.05, 0.32, 0x74868f, 0.1]];

/** Open shelter of 5 m by 3.2 m: posts, plate and rafters, three bays of firewood, seven odd sheets laid down the slope and held by planks and flat stones. */
function woodShelter() {
  const [w, e, n, s] = [-87.98, -82.98, -101.6, -98.62], front = segment([w, s], [e, s], -1), deep = s - n, roof = (d) => 80.2 - 0.045 * d;
  const soil = (u, d) => { const [x, , z] = front.at(u, 0, d); return ground(x, z); }, posts = [0.09, 1.7, 3.3, front.len - 0.09];
  // Boards behind and on both sides, nailed on the posts.
  const back = segment([e, n], [w, n], -1), sides = [segment([w, n], [w, s], -1), segment([e, s], [e, n], -1)];
  const over = (edge) => (u) => { const [x, , z] = edge.at(u, 0, 0.12); return ground(x, z) + 0.04; }, under = (edge) => (u) => { const [, , z] = edge.at(u, 0, 0); return roof(z - s) - 0.13; };
  for (const [k, edge] of [back, ...sides].entries()) boarded(edge, 0, edge.len, over(edge), under(edge), BROWN, { width: 0.19, seed: 40 + k * 9 });
  for (const [k, u] of posts.entries()) {
    beam("timber", front.at(u, soil(u, -0.08) - 0.3, -0.08), front.at(u, roof(-0.08) - 0.27, -0.08), 0.13, wood(OLD_OAK, k), false, 0.13);
    beam("timber", front.at(u, soil(u, 0.05 - deep) - 0.1, 0.06 - deep), front.at(u, roof(-deep) - 0.27, 0.06 - deep), 0.12, wood(OLD_OAK, k + 5), false, 0.12);
    plank("timber", front.at(u, roof(0.16) - 0.1, 0.16), front.at(u, roof(-deep) - 0.1, -deep - 0.12), 0.08, 0.12, wood(OLD_OAK, k + 2));
  }
  for (const [d, k] of [[-0.08, 1], [0.06 - deep, 3]]) plank("timber", front.at(-0.04, roof(d) - 0.215, d), front.at(front.len + 0.04, roof(d) - 0.215, d), 0.12, 0.12, wood(OLD_OAK, k));
  for (const d of [-0.75, -1.5, -2.25]) plank("timber", front.at(0, roof(d) - 0.03, d), front.at(front.len, roof(d) - 0.03, d), 0.09, 0.035, wood(OLD_OAK, 4));
  for (const [k, top] of [1.42, 1.18, 1.5].entries()) logPile(front, posts[k] + 0.12, posts[k + 1] - 0.12, (u) => soil(u, -0.4) + 0.03, (u) => soil(u, -0.4) + top - 0.1 * Math.abs(Math.sin(u * 2.3)), -0.32, 1760 + k, 0xc2a07c, 1.1);
  let from = -0.06;
  for (const [k, [to, out, tint, rust]] of STRIPS.entries()) {
    const lift = 0.014 + (k % 2) * 0.014, at = (u, d) => front.at(u, roof(d) + lift, d);
    corrugated([at(from, out), at(to + 0.05, out), at(to + 0.05, -deep - 0.2), at(from, -deep - 0.2 - 0.1 * (k % 3))], tint, { rust, seed: 176 + k });
    from = to;
  }
  const on = (u, d, h) => front.at(u, roof(d) + h, d);
  for (const [a, b, d] of [[0.1, 2.5, -2.72], [2.62, 5.0, -2.66], [1.0, 3.3, -0.5]]) plank("timber", on(a, d, 0.062), on(b, d - 0.05, 0.062), 0.16, 0.04, color(0x9a8e7c).multiplyScalar(1.25));
  for (const [u, d, size] of [[0.62, -0.7, 0.34], [3.5, -0.62, 0.3], [4.62, -0.45, 0.32]]) box("rock", ...on(u, d, 0.06), size, 0.07, size * 0.66, u, 0x9a938a);
}

/** Lower lean-to at the east end: boards, sheets lying along the row. */
function leanTo() {
  const [w, e, n, s] = [-82.86, -79.95, -101.35, -99.32], roof = (z) => 80.2 - 0.03 * (z - s), corners = [[w, s], [e, s - 0.18], [e, n - 0.18], [w, n]];
  for (const k of [0, 1, 2]) {
    const edge = segment(corners[k], corners[k + 1], -1), over = (u) => { const [x, , z] = edge.at(u, 0, 0.12); return ground(x, z) + 0.04; }, under = (u) => { const [, , z] = edge.at(u, 0, 0); return roof(z) - 0.06; };
    boarded(edge, 0, edge.len, over, under, GREY_BOARDS, { width: 0.18, seed: 80 + k * 7 });
    for (const u of [0.06, edge.len - 0.06]) beam("timber", edge.at(u, over(u) - 0.3, -0.08), edge.at(u, under(u), -0.08), 0.11, wood(OLD_OAK, k), false, 0.11);
    plank("timber", edge.at(-0.1, roof(edge.at(0, 0)[2]) - 0.03, 0.02), edge.at(edge.len + 0.1, roof(edge.at(edge.len, 0)[2]) - 0.03, 0.02), 0.08, 0.05, wood(OLD_OAK, 6));
  }
  const rows = 4, front = segment(corners[0], corners[1], -1);
  for (let k = 0; k < rows; k++) {
    const [d0, d1] = [mix(0.16, n - s - 0.14, k / rows), mix(0.16, n - s - 0.14, (k + 1) / rows) - 0.06], at = (u, d) => front.at(u, roof(s + d) + 0.012 + 0.012 * k, d), end = front.len + [0.3, 0.12, 0.22, 0.05][k];
    corrugated([at(-0.08, d0), at(end, d0), at(end, d1), at(-0.08, d1)], [0xb2c2c6, 0xa4b4ba, 0xb6c4c8, 0x8f9596][k], { lying: true, rust: [0.05, 0.1, 0.05, 0.45][k], seed: 190 + k });
  }
}

/** Kitchen garden on the west side, its rows down the slope. */
function rows() {
  for (const [i, [crop, x, z0, z1]] of [["leek", -102.6, -97.9, -94.4], ["leek", -101.8, -98.2, -94.2], ["beet", -101.2, -98.2, -94.2], ["cabbage", -100.4, -98.2, -94.6], ["cabbage", -99.6, -98.0, -95.0], ["cabbage", -99.0, -97.9, -95.0], ["tuft", -98.2, -97.8, -94.3], ["beet", -97.5, -97.6, -94.4]].entries()) vegetableRow(crop, [x, z0], [x + 0.12, z1], 176 + i);
}

/** Tall grass left by the mower between the asphalt and the bank: it hides the foot of the sheds from the car park. */
function verge() {
  const edge = [[-104.5, -102.7], [-100.8, -103.2], [-96, -104.2], [-93, -104.7], [-88, -105.3], [-84, -105.9], [-80, -106.1]].map(([x, z]) => [x, z - 0.42]);
  dryGrass(getBuildingContext().batches.standingGrass, 5200, (random) => {
    const t = random() * (edge.length - 1), k = Math.floor(t), [a, b] = [edge[k], edge[k + 1]], x = mix(a[0], b[0], t - k), z = mix(a[1], b[1], t - k) + 1.05 * random();
    return [x, ground(x, z) - 0.02, z];
  }, 1761, 0.3, [0x879546, 0x9aa259, 0x7a8a3c, 0xa19365]);
}

export function addParkingSheds() {
  verge();
  plankHut([[-90.85, -98.42], [-88.12, -98.72], [-88.45, -101.6], [-91.18, -101.3]], 2.08, -0.02, GREY_BOARDS, [1.5, 0.95], color(0x8f8a7e).multiplyScalar(1.6), 176, { crest: 0.24, sheet: 0x929ea2, rib: 0xa6b1b4, pan: 0.52 });
  woodShelter();
  leanTo();
  plankHut([[-95.0, -89.3], [-90.35, -90.4], [-91.15, -92.95], [-95.65, -91.85]], 2.06, 0.12, BROWN, [3.2, 1.0], color(0x7d6b56).multiplyScalar(1.5), 190, { sheet: 0x4a555b, rib: 0x5c686e });
  rows();
}
