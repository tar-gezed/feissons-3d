// Between the barn and house 149: paved terrace behind its rubble wall, slabs in the lawn, the boulder wall that holds the garden of
// the annexe over the crossroads and its picket fence (UvUQ2P, MRh4PN, b4DaA_, Savoie PCRS).
import { color, noise } from "../../core/utils.js";
import { barnAt, longAt as plan, RETAINING, SLABS, TERRACE } from "../../world/barnRow.js";
import { ground } from "../../world/grids.js";
import { ROCK_WALL, ROCK_WALL_FENCE } from "../../world/rockWall.js";
import { getBuildingContext } from "../context.js";
import { carvedGuard, planSides, sawn } from "../planSides.js";
import { beam, box, polygonSurface, segment } from "../primitives.js";
import { climber } from "../facades/helpers.js";
import { signBoard } from "../signBoards.js";
import { ripRap } from "../ripRap.js";
import { curvedEdge, rubbleWall } from "../stonework.js";

function terrace() {
  const { batches } = getBuildingContext(), { v, from, to, thick } = RETAINING, TOP = TERRACE + 0.06, { south } = planSides(plan, { across: [-6, 21], along: [-10, 3] });
  south(v).panel("stone", from, to, (u) => ground(...plan(u, v + 0.35)) - 0.3, TOP, 0xb7b2a6);
  polygonSurface([[from, v - thick], [to, v - thick], [to, v], [from, v]].map((p) => plan(...p)), batches.rock, color(0xa9a59a), () => TOP);
  // Weathered pickets on the wall.
  const board = sawn([[0, -0.5], [0.5, -0.5], [0.5, 0.5]]);
  carvedGuard(plan, [[from + 0.12, v - 0.1], [to - 0.1, v - 0.1]], TOP + 0.05, TOP + 0.95, board, {
    width: 0.06, pitch: 0.125, wood: 0x9a9388, bays: 2.5, seed: 11,
    rail: (e) => beam("timber", e.at(0, TOP + 0.98, 0), e.at(e.len, TOP + 0.98, 0), 0.1, 0x857e74, false, 0.05),
  });
  board.dispose();
  // Table and its two benches.
  const [x, z] = barnAt(14.75, -6.9), yaw = 0.24 + Math.PI / 2, wood = 0x7a5c48, spot = (a, b) => [x + Math.cos(yaw) * a + Math.sin(yaw) * b, z - Math.sin(yaw) * a + Math.cos(yaw) * b];
  for (const [d, y, w, n] of [[0, 0.74, 0.78, 5], [-0.72, 0.44, 0.27, 2], [0.72, 0.44, 0.27, 2]]) for (let k = 0; k < n; k++) {
    const [px, pz] = spot(0, d + ((k + 0.5) / n - 0.5) * w);
    box("timber", px, TERRACE + y, pz, 1.8, 0.04, w / n - 0.012, yaw, color(wood).multiplyScalar(0.88 + 0.24 * noise(k * 3.3 + d)));
  }
  for (const a of [-0.65, 0.65]) {
    const p = (d, y) => { const [px, pz] = spot(a, d); return [px, TERRACE + y, pz]; };
    beam("timber", p(-0.82, 0.38), p(0.82, 0.38), 0.045, wood, false, 0.09);
    for (const s of [-1, 1]) beam("timber", p(s * 0.6, 0), p(s * 0.28, 0.71), 0.045, wood, false, 0.09);
  }
}

/** Flat stones laid one above the other in the bank. */
function slabs() {
  for (const [k, [x, z]] of SLABS.entries()) box("rock", x, ground(x, z) - 0.02, z, 1.15 + 0.2 * noise(k * 5.1), 0.16, 0.42, 0.3 + 0.12 * noise(k * 2.3), color(0xa39f94).multiplyScalar(0.9 + 0.2 * noise(k * 7.7)));
  const line = [[0.2, 3.4], [1.0, 3.6], [1.75, 3.45]].map((p) => plan(...p));
  rubbleWall(line, { width: 0.32, shade: 0xb7b2a6, seed: 77, topAt: (x, z) => ground(x, z) + 0.42 });
}

/** Boulders, their foot at the edge of the asphalt; the ground on both sides is set in world/rockWall.js. */
function boulders() {
  const wall = curvedEdge(ROCK_WALL, -1), top = (u) => wall.value(ROCK_WALL.map((p) => p[2]), u), low = (u) => { const [x, , z] = wall.at(u, 0, 0.35); return ground(x, z) - 0.12; };
  // The plate of the street is screwed on a wide flat stone, and leans with it.
  const U = 9.55, LEVEL = 58.02, LEAN = 0.12, { joints } = ripRap(wall, low, top, { shade: 0xf0ebe0, seed: 2903, largest: 0.45, batter: LEAN, plate: [U, LEVEL - 0.06, 0.42] });
  const [a, b] = [wall.at(U - 0.5, 0), wall.at(U + 0.5, 0)], flat = segment([a[0], a[2]], [b[0], b[2]], -1);
  signBoard("rueAncienFour", { ...flat, at: (u, y, d) => flat.at(u, y, d + 0.21 - (y - low(U)) * LEAN) }, flat.len / 2, LEVEL, 0.016, { thick: 0.012 });
  // Toadflax and small ferns in the joints (MRh4PN, b4DaA_).
  joints.filter((_, k) => k % 9 === 4).forEach(([x, y, z, nx, nz], k) => {
    const s = 0.6 + 0.7 * noise(k * 3.9), e = { at: (u, h, d) => [x + nz * u + nx * d, h, z - nx * u + nz * d] };
    climber(e, [[[0, y], [0.1 * s, y - 0.2 * s]], [[0, y], [-0.14 * s, y - 0.14 * s]], [[0, y], [0.02, y + 0.12 * s]]], { tones: [0x55753a, 0x6a8a44, 0x47632f, 0x7f9a50], size: 0.055, perMetre: 130, spread: 0.2 * s, deep: 0.16, seed: 700 + k * 90 });
  });
  // Grey pickets of uneven heights along its top, down to the corner of the log house.
  const fence = curvedEdge(ROCK_WALL_FENCE, -1), foot = (u) => { const [x, , z] = fence.at(u, 0); return ground(x, z); }, slats = Math.ceil(fence.len / 0.19);
  for (let j = 0; j < slats; j++) {
    const u = (fence.len * (j + 0.5)) / slats, h = 0.95 + noise(j * 1.7 + 3) * 0.3, [x, y, z] = fence.at(u, foot(u) + h / 2 - 0.06, 0.04), q = fence.at(u + 0.05, 0, 0.04);
    box("timber", x, y, z, 0.135, h, 0.03, -Math.atan2(q[2] - z, q[0] - x), noise(j * 3.1) > 0.75 ? 0x8c9094 : 0xa6abb0);
  }
  for (let u = 0; u < fence.len; u += 1.6) beam("timber", fence.at(u, foot(u) - 0.3, -0.05), fence.at(u, foot(u) + 1, -0.05), 0.09, 0x7f8386);
  const n = Math.ceil(fence.len / 1.6);
  for (const h of [0.25, 0.72]) for (let j = 0; j < n; j++) {
    const [a, b] = [j, j + 1].map((k) => (fence.len * k) / n);
    beam("timber", fence.at(a, foot(a) + h, -0.005), fence.at(b, foot(b) + h, -0.005), 0.05, 0x7f8386);
  }
}

export function addBarnTerrace() {
  terrace();
  slabs();
  boulders();
}
