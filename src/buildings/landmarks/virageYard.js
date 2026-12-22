// Court of the larch chalet at the bend: its white retaining wall, fence, seats and the walkway to the terrace
// (Street View 74tMXR, cW2s4R, OA9K5Q and AyVlo4, Oct. 2024; plan in world/virageYard.js).
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { besideWall, WALL_TOP, WALL_WIDTH } from "../../world/virageYard.js";
import { getBuildingContext } from "../context.js";
import { beam, box, facadePanel, plank, polygonSurface, segment } from "../primitives.js";

const STONE = 0xd9d6cc, COPING = 0xaeaba2, WHITE = 0xc9c8c2, STEEL = 0x858b8c, RUST = 0x6b2f24, WOOD = 0x8d8166;

/** Retaining wall in white stone; smooth concrete coping, block of white marble at the end. */
function wall() {
  const { batches } = getBuildingContext();
  const face = besideWall(0), back = besideWall(-WALL_WIDTH), lip = besideWall(0.045), heel = besideWall(-WALL_WIDTH - 0.03);
  const under = WALL_TOP - 0.13;
  for (let i = 1; i < face.length; i++) {
    const front = segment(face[i], face[i - 1], 1), rear = segment(back[i - 1], back[i], 1);
    for (const [e, deep] of [[front, 0.25], [rear, 0.2]]) {
      const n = Math.max(1, Math.ceil(e.len / 0.8)), foot = (u) => { const [x, , z] = e.at(u, 0, 0.1); return Math.min(ground(x, z), under - 0.02) - deep; };
      for (let k = 0; k < n; k++) facadePanel(e, "stone", (e.len * k) / n, (e.len * (k + 1)) / n, foot((e.len * k) / n), foot((e.len * (k + 1)) / n), under, under, color(STONE));
    }
    const slab = [lip[i - 1], lip[i], heel[i], heel[i - 1]].map(([x, z]) => [x, z]);
    polygonSurface(slab, batches.plaster, color(COPING), () => WALL_TOP);
    polygonSurface(slab, batches.plaster, color(COPING), () => under, true);
    for (const [a, b] of [[lip[i], lip[i - 1]], [heel[i - 1], heel[i]]]) {
      const e = segment(a, b, 1);
      facadePanel(e, "plaster", 0, e.len, under, under, WALL_TOP, WALL_TOP, color(COPING));
    }
  }
  const a = face.at(-2), b = face.at(-1), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const [px, pz] = [(b[0] + back.at(-1)[0]) / 2 + 0.12, (b[1] + back.at(-1)[1]) / 2 - 0.24], low = ground(px, pz) - 0.3;
  box("aged", px, (low + WALL_TOP + 0.2) / 2, pz, 0.62, WALL_TOP + 0.2 - low, 0.6, yaw, 0xd6d6d2);
}

/** Rusty reinforcing bars in the coping and the two wires they carry. */
function wires() {
  const line = besideWall(-0.2), rods = [];
  for (let i = 1; i < line.length - 1; i++) {
    const a = line[i - 1], b = line[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2.1));
    for (let k = i === 1 ? 1 : 0; k < n; k++) rods.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
  }
  rods.push(line.at(-2));
  for (const [i, [x, z]] of rods.entries()) beam("iron", [x, WALL_TOP - 0.05, z], [x + 0.05 * (noise(i * 3.1) - 0.5), WALL_TOP + 0.95, z + 0.05 * (noise(i * 5.3) - 0.5)], 0.03, RUST, true);
  for (let i = 1; i < rods.length; i++) for (const h of [0.45, 0.88]) beam("iron", [rods[i - 1][0], WALL_TOP + h, rods[i - 1][1]], [rods[i][0], WALL_TOP + h, rods[i][1]], 0.007, 0x55585a, true);
}

/** Picnic table: five boards, two benches, slanted legs. */
function picnicTable(x, z, yaw) {
  const y = ground(x, z), c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, h) => [x + a * c + b * s, y + h, z - a * s + b * c];
  const board = (b, h, w, i) => plank("timber", at(-0.95, b, h), at(0.95, b, h), w, 0.045, color(WOOD).multiplyScalar(0.88 + 0.22 * noise(i * 4.7)));
  for (let i = 0; i < 5; i++) board((i - 2) * 0.148, 0.75, 0.138, i);
  for (const d of [-1, 1]) for (const i of [0, 1]) board(d * (0.66 + i * 0.145), 0.45, 0.135, 7 + i + d);
  for (const a of [-0.68, 0.68]) {
    for (const d of [-1, 1]) plank("timber", at(a, d * 0.68, -0.05), at(a, d * 0.24, 0.72), 0.045, 0.1, WOOD);
    plank("timber", at(a, -0.8, 0.385), at(a, 0.8, 0.385), 0.045, 0.095, WOOD);
    plank("timber", at(a, -0.34, 0.68), at(a, 0.34, 0.68), 0.045, 0.09, WOOD);
    plank("timber", at(a, 0, 0.4), at(a * 0.35, 0, 0.7), 0.045, 0.08, WOOD);
  }
}

/** Garden bench: dark cast-iron ends, lattice back, slats. Its front towards +b. */
function castBench(x, z, yaw) {
  const y = ground(x, z), c = Math.cos(yaw), s = Math.sin(yaw), at = (a, b, h) => [x + a * c + b * s, y + h, z - a * s + b * c], dark = 0x2e2c2a;
  for (const a of [-0.6, 0.6]) {
    for (const [p, q] of [[[0.24, 0], [0.2, 0.42]], [[-0.26, 0], [-0.2, 0.42]], [[-0.2, 0.42], [-0.34, 0.84]], [[-0.22, 0.42], [0.22, 0.42]], [[-0.26, 0.62], [0.2, 0.63]], [[0.2, 0.42], [0.2, 0.63]]]) beam("iron", at(a, ...p), at(a, ...q), 0.035, dark);
  }
  for (let i = 0; i < 5; i++) plank("timber", at(-0.6, -0.16 + i * 0.085, 0.45), at(0.6, -0.16 + i * 0.085, 0.45), 0.065, 0.022, 0x5d4a38);
  for (const [b, h] of [[-0.225, 0.52], [-0.34, 0.86]]) plank("iron", at(-0.6, b, h), at(0.6, b, h), 0.03, 0.05, dark);
  for (let i = 0; i < 9; i++) for (const d of [-1, 1]) {
    const m = -0.52 + i * 0.13;
    beam("iron", at(m - d * 0.065, -0.23, 0.54), at(m + d * 0.065, -0.335, 0.84), 0.016, dark);
  }
}

/** Provisional guard of the terrace: galvanised posts and two white boards. */
export function whiteGuard(points, floor) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 2.2));
    const out = [-(b[1] - a[1]) / len * 0.045, (b[0] - a[0]) / len * 0.045], at = (t, h, k = 1) => [mix(a[0], b[0], t) + out[0] * k, floor + h, mix(a[1], b[1], t) + out[1] * k];
    for (let k = i > 1 ? 1 : 0; k <= n; k++) beam("iron", at(k / n, -0.2, 0), at(k / n, 1.06, 0), 0.042, STEEL);
    for (const [j, h] of [0.5, 0.94].entries()) for (let k = 0; k < n; k += 2) plank("paint", at(Math.max(0, k / n - 0.002), h), at(Math.min(1, (k + 2) / n - 0.004), h), 0.03, 0.15, color(WHITE).multiplyScalar(0.92 + 0.12 * noise(k * 3.7 + j * 5 + i)));
  }
}

export function addVirageYard() {
  wall();
  wires();
  picnicTable(157.2, 26.0, -0.12);
  castBench(160.35, 24.1, -2.05);
}
