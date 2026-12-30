// Old barn 52-53 between the Route du Couvent and the parish room: plank gables under moss-grown tiles, wing under rusted
// sheets on the road, open lean-to on the garden. Roof planes from the IGN LiDAR; walls from the panoramas hBUe91, 2OGQcn,
// qK-6YK, C7anFV and hBElfF (October 2024) placed on its corners.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { boardWall } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { beam, fixtureBox, followMovedWalls } from "../primitives.js";

const at = (u, v) => [80.4 + 0.89 * u + 0.455 * v, -16 + 0.455 * u - 0.89 * v];
const west = (x, z) => 0.4485 * x + 0.2146 * z + 36.695, east = (x, z) => -0.427 * x - 0.224 * z + 103.14;
const sheets = (x, z) => -0.2149 * x - 0.127 * z + 85.914, leanTo = (x, z) => 65.66 + 0.2 * (0.455 * (x - 80.4) - 0.89 * (z + 16)) - 0.02 * (0.89 * (x - 80.4) + 0.455 * (z + 16));

const RIDGE = 3.1, JOINT = 5.7, LAP = 6.25, SOUTH = 0.35, NORTH = 6.6, WEST = 0.65, POST = 5.35, EAST = 11.25, LOFT = 67.95, SILL = 67.45;
const SUNNY = 0x785b49, LOWER = 0x5d392d, SHADY = 0x878d90, SLATS = 0x9c9486, FRAME = 0x584a3f;

export function addStreetBarn() {
  followMovedWalls(null);
  const plan = (...points) => points.map(([u, v]) => at(u, v)), wood = { fascia: 0x4e423a, timber: 0x5a4637 };
  const uv = ([x, , z]) => [0.28 * (0.455 * (x - 80.4) - 0.89 * (z + 16)), 0.28 * (0.89 * (x - 80.4) + 0.455 * (z + 16))];
  roofing([
    [plan([JOINT, 0], [12.2, 0], [12.8, 4.6], [JOINT, 7.35]), sheets, "rustedZinc", 0x7d5b50],
    [plan([0, 0], [RIDGE, 0], [RIDGE, 7.15], [-0.2, 7]), west, "tiles", 0x8f8074],
    [plan([RIDGE, 0], [LAP, 0], [LAP, 7.35], [RIDGE, 7.15]), east, "tiles", 0xb39077],
  ], uv, wood);
  roofing([[plan([1.3, SOUTH - 0.02], [2.3, -2.95], [EAST, -0.9], [EAST, SOUTH - 0.02]), leanTo, "zinc", 0x7b7f6f]], uv, wood);
  const { side, wall } = houseKit(at);
  // Boards that close the step between the tiles and the sheets.
  wall([LAP, 0.05], [LAP, 7.05], -1, (u, v) => east(...at(u, v)), [[99, [[99, "timber", 0x5a4637]]]], { foot: (u, v) => sheets(...at(u, v)) });

  const roofOver = (e, height, drop = 0.09) => (u) => { const [x, , z] = e.at(u, 0, 0); return height(x, z) - drop; };
  const tiles = (x, z) => Math.min(west(x, z), east(x, z)), foot = (e, lift = -0.1) => (u) => { const [x, , z] = e.at(u, 0, 0.12); return ground(x, z) + lift; };
  gardenSide(side([WEST, SOUTH], [EAST, SOUTH], -1), foot, roofOver, tiles);
  roadSide(side([WEST, NORTH], [POST, NORTH], 1), side([POST, NORTH], [EAST, 4.35], 1), foot, roofOver, tiles);
  const left = side([WEST, SOUTH], [WEST, NORTH], 1), right = side([EAST, SOUTH], [EAST, 4.35], -1);
  boardWall(left, 0, left.len, foot(left), roofOver(left, west), 0x6d5b4e, { width: 0.2, seed: 9 });
  boardWall(right, 0, right.len, foot(right), roofOver(right, sheets), 0x655449, { width: 0.19, seed: 4 });
  shelterFrame();
}

/** Gable on the garden: loft boards nailed in front of the lower ones, a gap under the joint of the roofs, then the wing. */
function gardenSide(e, foot, roofOver, tiles) {
  const low = foot(e), gable = 5.2, gap = JOINT - WEST;
  boardWall(e, 0, gable, low, () => LOFT + 0.15, LOWER, { width: 0.16, seed: 1, spread: 0.55 });
  const loft = roofOver(e, tiles, 0.12);
  boardWall(e, 0, gable, (u) => LOFT - 0.012 * u, (u) => Math.min(loft(u), 70.4), SUNNY, { width: 0.13, depth: 0.2, seed: 6, spread: 0.85 });
  fixtureBox(e, "timber", gable / 2, LOFT + 0.08, 0.11, gable, 0.12, 0.16, FRAME);
  for (const u of [0.09, gable - 0.09]) fixtureBox(e, "timber", u, (low(u) + LOFT) / 2, 0.07, 0.17, LOFT - low(u), 0.13, FRAME);
  boardWall(e, gable, gap, low, () => 67.2, LOWER, { width: 0.2, seed: 3 });
  boardWall(e, gable, gap, () => 67.2, roofOver(e, tiles, 0.14), 0x4b443e, { width: 0.25, seed: 8, spread: 0.25, depth: -0.12 });
  fixtureBox(e, "timber", (gable + gap) / 2, 67.24, 0.05, gap - gable, 0.18, 0.12, 0x857d73);
  boardWall(e, gap, e.len, low, roofOver(e, sheets), 0x633f31, { width: 0.15, seed: 12, spread: 0.65 });
}

/** Old boards of the shaded side: read on a panorama under an open sky (C7anFVgT). */
const lit = (shade) => color(shade).multiplyScalar(1.9);

/** Road side: silver planks in two rows with the great door, then the wing of lying planks and its small door. */
function roadSide(gable, wing, foot, roofOver, tiles) {
  const low = foot(gable, 0.06), w = gable.len;
  boardWall(gable, 0, w, () => SILL, roofOver(gable, tiles, 0.12), lit(SHADY), { width: 0.15, depth: 0.2, seed: 11, spread: 0.6 });
  boardWall(gable, 0, w, low, () => SILL + 0.1, lit(0x82888b), { width: 0.21, seed: 3, spread: 0.45 });
  fixtureBox(gable, "timber", w / 2, SILL - 0.1, 0.1, w, 0.17, 0.16, lit(0x5f5850));
  for (const u of [0.06, w - 0.06]) { const top = roofOver(gable, tiles, 0.12)(u); fixtureBox(gable, "timber", u, (SILL + top) / 2, 0.08, 0.12, top - SILL, 0.27, lit(0x6f7274)); }
  // Great door in two leaves; a sliding wicket hangs from its rail in the right one.
  for (const h of [0.35, 1.12]) fixtureBox(gable, "timber", w * 0.68, low(w * 0.68) + h, 0.075, w * 0.5, 0.1, 0.04, lit(0x6b645b));
  boardWall(gable, 1.2, 2.05, (u) => low(u) + 0.42, () => 67.18, lit(0x8c9294), { width: 0.21, depth: 0.09, seed: 5, spread: 0.3 });
  for (const y of [66.35, 66.95]) fixtureBox(gable, "timber", 1.62, y, 0.135, 0.85, 0.09, 0.035, lit(0x605950));
  for (const u of [0.1, w - 0.1]) fixtureBox(gable, "timber", u, (low(u) + SILL) / 2, 0.08, 0.2, SILL - low(u), 0.16, lit(FRAME));

  const l = wing.len, base = foot(wing, 0.12), split = (u) => mix(67.35, 67.15, u / l), door = [4.55, 5.35];
  boardWall(wing, 0, l, split, roofOver(wing, sheets), lit(0x857b6f), { width: 0.17, depth: 0.07, seed: 2, spread: 0.55 });
  const rows = 10;
  for (const [a, b] of [[0, door[0]], [door[1], l]]) {
    const m = (a + b) / 2;
    for (let k = 0; k < rows; k++) {
      const [y0, y1] = [k, k + 1].map((n) => mix(base(m), split(m), n / rows));
      fixtureBox(wing, "timber", m, (y0 + y1) / 2, 0.03 + (k % 3) * 0.006, b - a, y1 - y0 - 0.012, 0.05, color(SLATS).multiplyScalar(1.35 + 0.75 * (((k * 5 + 2) % 7) / 6)));
    }
    fixtureBox(wing, "rock", m, base(m) - 0.2, 0, b - a, 0.42, 0.14, lit(0x8f887c));
  }
  boardWall(wing, ...door, (u) => base(u) + 0.02, split, lit(0x989083), { width: 0.16, seed: 7, spread: 0.35 });
  fixtureBox(wing, "rock", (door[0] + door[1]) / 2, base(4.95) - 0.12, 0.1, 0.9, 0.24, 0.34, lit(0x8f887c));
  for (const u of door) fixtureBox(wing, "timber", u, (base(u) + split(u)) / 2, 0.06, 0.12, split(u) - base(u), 0.11, lit(0x6b6359));
  fixtureBox(wing, "iron", 4.68, 66.3, 0.07, 0.06, 0.12, 0.04, lit(0x6a6a66));
}

/** Posts and plate of the open lean-to on the garden. */
function shelterFrame() {
  const edge = (t) => at(mix(2.42, EAST - 0.12, t), mix(-2.8, -0.82, t)), top = ([x, z]) => leanTo(x, z) - 0.14;
  const point = (p, y) => [p[0], y, p[1]], ends = [edge(0), edge(1)];
  beam("timber", point(ends[0], top(ends[0])), point(ends[1], top(ends[1])), 0.13, FRAME);
  for (const t of [0.01, 0.26, 0.5, 0.75, 0.99]) { const p = edge(t); beam("timber", point(p, ground(...p) - 0.2), point(p, top(p)), 0.13, 0x6b5a4c, true); }
}
