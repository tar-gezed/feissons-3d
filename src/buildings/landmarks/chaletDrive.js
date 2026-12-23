// Drive of the chalet 105: see world/chaletDrive.js for the sources and the lines.
import { color, mix, seedRandom } from "../../core/utils.js";
import { GARDEN_WALL_HIGH, GARDEN_WALL_LOW, LANE_WALL } from "../../world/chaletDrive.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { box, facadePanel, fixtureBox, plank, polygonSurface, segment } from "../primitives.js";
import { boulder, rubbleWall } from "../stonework.js";

const CONCRETE = 0x8b8b80, RUST = 0x5e4438, THICK = 0.26;

/** Wall that holds the bank above the lane, with the iron beam laid along its top. */
function laneWall() {
  const { batches } = getBuildingContext(), mat = batches.aged ? "aged" : "plaster", shade = color(CONCRETE);
  for (let i = 1; i < LANE_WALL.length; i++) {
    const [a, b] = [LANE_WALL[i - 1], LANE_WALL[i]], e = segment(a, b, -1), back = [e.normal[0] * THICK, e.normal[1] * THICK];
    const foot = (p) => Math.min(ground(p[0] + e.normal[0] * 0.2, p[1] + e.normal[1] * 0.2), p[2] - 0.2) - 0.25;
    facadePanel(e, mat, 0, e.len, foot(a), foot(b), a[2], b[2], shade);
    const level = (x, z) => mix(a[2], b[2], ((x - a[0]) * e.along[0] + (z - a[1]) * e.along[1]) / e.len);
    polygonSurface([[a[0], a[1]], [b[0], b[1]], [b[0] - back[0], b[1] - back[1]], [a[0] - back[0], a[1] - back[1]]], batches[mat], shade, level);
    plank("paint", e.at(0, a[2] + 0.1, -0.1), e.at(e.len, b[2] + 0.1, -0.1), 0.08, 0.2, RUST);
  }
  const [last, before] = [LANE_WALL.at(-1), LANE_WALL.at(-2)], l = Math.hypot(last[0] - before[0], last[1] - before[1]);
  const n = [-(last[1] - before[1]) / l, (last[0] - before[0]) / l], end = segment([last[0], last[1]], [last[0] - n[0] * THICK, last[1] - n[1] * THICK], 1);
  facadePanel(end, mat, 0, end.len, last[2] - 1.6, last[2] - 1.6, last[2], last[2], shade);
}

/** Blocks tipped at the head of the wall, and the flat stones stacked beside them. */
function heap() {
  const random = seedRandom(10511), from = [-136.7, 201.2], to = [-133.6, 203.7];
  for (let k = 0; k < 150; k++) {
    const t = random(), off = (random() + random() - 1) * 1.15, l = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const x = mix(from[0], to[0], t) - ((to[1] - from[1]) / l) * off, z = mix(from[1], to[1], t) + ((to[0] - from[0]) / l) * off;
    const rise = (1 - Math.abs(off) / 1.1) * 0.75 * Math.sin(Math.PI * mix(0.18, 0.9, t)) * random(), s = mix(0.09, 0.27, random() ** 1.7);
    boulder(x, ground(x, z) + rise + s * 0.25, z, s * 1.25, s * 0.62, s * 0.85, random() * 3.1, 0xb3b1a8);
  }
  for (const [sx, sz, count] of [[-136.7, 199.75, 9], [-135.9, 200.45, 6]]) {
    let y = ground(sx, sz);
    for (let k = 0; k < count; k++) {
      const thick = mix(0.03, 0.055, random());
      boulder(sx + (random() - 0.5) * 0.3, y + thick * 0.8, sz + (random() - 0.5) * 0.3, mix(0.24, 0.5, random()), thick, mix(0.18, 0.32, random()), 0.7 + (random() - 0.5) * 1.1, 0xa5a297);
      y += thick * 1.7;
    }
  }
}

function gardenWall() {
  for (const [i, line] of [GARDEN_WALL_LOW, GARDEN_WALL_HIGH].entries()) {
    const [a, b] = line, e = segment(a, b, -1);
    const topAt = (x, z) => mix(a[2], b[2], Math.min(1, Math.max(0, ((x - a[0]) * e.along[0] + (z - a[1]) * e.along[1]) / e.len)));
    rubbleWall(line.map(([x, z]) => [x, z]), { width: 0.4, shade: 0x9c9a92, cap: 0x8f8c84, seed: 1050 + i, topAt });
    // Small recess under a cut lintel.
    const u = e.len * (i ? 0.66 : 0.6), y = topAt(...[0, 2].map((k) => e.at(u, 0)[k])) - (i ? 1.05 : 0.95);
    fixtureBox(e, "paint", u, y, 0.21, 0.62, 0.42, 0.02, 0x2a2824);
    fixtureBox(e, "plaster", u, y + 0.29, 0.22, 0.95, 0.16, 0.08, 0xa9a497);
  }
  // Letter box on its post, beside the drive.
  const x = -131.7, z = 199.5, y = ground(x, z);
  box("timber", x, y + 0.5, z, 0.09, 1.1, 0.09, 0.7, 0x8f8778);
  box("paint", x, y + 1.17, z, 0.3, 0.26, 0.36, 0.7, 0x8e9a8e);
}

export function addChaletDrive() {
  laneWall();
  heap();
  gardenWall();
}
