// Two dry walls of white limestone blocks at the foot of the drive opposite farm 22, with the long dry grass that hangs over
// them and the old concrete marker of the bank. From the panoramas CGH9qL, xyOp_p, lALM4H and jFlrzw (October 2024).
import { noise } from "../../core/utils.js";
import { GARDEN_BLOCKS, ROAD_BLOCKS } from "../../world/driveRockery.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { plantFlower } from "../planting.js";
import { box } from "../primitives.js";
import { ripRap } from "../ripRap.js";
import { curvedEdge } from "../stonework.js";

const STRAW = 0xd8bd8c, PALE = 0xe6c896, GREEN = 0x7d8a45;

function blocks(line, options) {
  const wall = curvedEdge(line, -1), [tops, feet] = [2, 3].map((k) => line.map((p) => p[k]));
  ripRap(wall, (u) => wall.value(feet, u) - 0.2, (u) => wall.value(tops, u), { shade: 0xe4e0d6, ...options });
  return wall;
}

/** Tussock with its foot in the ground, leaning towards the wall when it grows on the crest. */
function tussock(wall, u, d, k, size, straw) {
  const [x, , z] = wall.at(u, 0, d), tone = noise(k * 4.1);
  plantFlower("blades", x, ground(x, z) - 0.05, z, { size, yaw: k * 2.4, seed: k + 2200, tints: [tone > straw ? GREEN : tone < straw / 2 ? STRAW : PALE] });
}

export function addDriveRockery() {
  const { batches } = getBuildingContext();
  const garden = blocks(GARDEN_BLOCKS, { seed: 7300, largest: 0.4, batter: 0.16, rows: 3 }), road = blocks(ROAD_BLOCKS, { seed: 7310, largest: 0.42, batter: 0.24, rows: 2 });
  // Shelf between the road and the drive: rank grass, bleached by the autumn.
  for (let k = 0; k < 90; k++) tussock(road, (road.len - 0.7) * noise(k * 1.37 + 3), -0.32 - 0.55 * noise(k * 2.7), k, 0.35 + 0.3 * noise(k * 0.7), 0.75);
  dryGrass(batches.standingGrass, 1500, (random) => { const [x, , z] = road.at((road.len - 0.7) * random(), 0, -0.25 - 0.8 * random()); return [x, ground(x, z), z]; }, 7311, 0.4);
  // Some of it between the drive and the foot of the upper blocks, none on the asphalt.
  for (let k = 0; k < 16; k++) tussock(garden, 0.4 + (garden.len - 1) * noise(k * 1.9 + 7), 0.2 + 0.1 * noise(k * 3.3), k + 100, 0.2 + 0.15 * noise(k * 0.9), 0.4);
  for (let k = 0; k < 40; k++) tussock(garden, 0.2 + (garden.len - 0.6) * noise(k * 1.6 + 5), -0.4 - 0.4 * noise(k * 2.2), k + 200, 0.25 + 0.2 * noise(k * 1.1), 0.5);
  // Bank of the bare tree, between the mown verge and the marker.
  const bank = (a, b) => { const x = 43.6 + 4.6 * a; return [x, -52.2 - (2.9 - 0.35 * (x - 43.6)) * b]; };
  dryGrass(batches.standingGrass, 3200, (random) => { const [x, z] = bank(random(), random()); return [x, ground(x, z), z]; }, 7312, 0.5);
  // Rank strip behind the crest of the garden and at the head of the wall.
  dryGrass(batches.standingGrass, 3000, (random) => {
    if (random() < 0.45) { const [x, , z] = garden.at(garden.len * random(), 0, -0.35 - 0.45 * random()); return [x, ground(x, z), z]; }
    const t = random(), x = 48.8 + 4.6 * t, z = -57 + 2.5 * t - 1.6 * random(); return [x, ground(x, z), z];
  }, 7313, 0.45);
  for (let k = 0; k < 110; k++) {
    const [x, z] = bank(noise(k * 1.31), noise(k * 2.17));
    plantFlower("blades", x, ground(x, z) - 0.05, z, { size: 0.4 + 0.4 * noise(k * 0.7), yaw: k * 2.4, seed: k + 2600, tints: [noise(k * 5.3) < 0.6 ? STRAW : noise(k * 4.7) < 0.5 ? PALE : GREEN] });
  }
  const [mx, mz] = [46.95, -52.05], foot = ground(mx, mz);
  box("aged", mx, foot + 0.42, mz, 0.56, 1.2, 0.3, 0.42, 0xd9d2c2);
}
