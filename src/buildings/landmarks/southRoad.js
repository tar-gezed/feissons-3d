// Edges of the road where it enters the village from the south: boulder walls, cast parapet, log rail and sign of the lower lane.
import { BOULDER_WALLS, LANE, OUTER, SCREE_TOP, VERGE, beside } from "../../world/southRoad.js";
import { mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { castKerb, strides } from "../castKerb.js";
import { beam, box, segment } from "../primitives.js";
import { plantFlower } from "../planting.js";
import { signBoard } from "../signBoards.js";
import { ripRap } from "../ripRap.js";
import { curvedEdge } from "../stonework.js";

const STRAW = 0xe8c98a, GREEN = 0xc4cc8e;
/** Width of the parapet and of the kerb: their inner face stands on the edge of the asphalt. */
const HALF = 0.175;

/** Log rail of the lane: short posts bolted on the kerb, one thick log against them, its last length down to the ground. */
function logRail(top) {
  const posts = strides(top, 1.55, 0.4);
  const side = (k) => {
    const [px, , pz] = posts[Math.max(0, k - 1)], [qx, , qz] = posts[Math.min(posts.length - 1, k + 1)], l = Math.hypot(qx - px, qz - pz);
    return [(qx - px) / l, (qz - pz) / l];
  };
  const rail = posts.map(([x, y, z], k) => { const [dx, dz] = side(k); return [x + dz * 0.13, y + 0.5, z - dx * 0.13]; });
  posts.forEach(([x, y, z], k) => {
    const [dx, dz] = side(k), yaw = -Math.atan2(dz, dx);
    beam("freshTimber", [x, y + 0.012, z], [x, y + 0.6, z], 0.085, 0x9a8c76, true);
    box("zinc", x, y + 0.006, z, 0.27, 0.014, 0.27, yaw, 0xa9afae);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box("zinc", x + (dx * s - dz * t) * 0.105, y + 0.025, z + (dz * s + dx * t) * 0.105, 0.03, 0.028, 0.03, yaw, 0x8d9392);
    if (k) beam("freshTimber", rail[k - 1], rail[k], 0.1, 0xa39b8c, true);
  });
  const [a, b] = rail.slice(-2), l = Math.hypot(b[0] - a[0], b[2] - a[2]), x = b[0] + ((b[0] - a[0]) / l) * 2.6, z = b[2] + ((b[2] - a[2]) / l) * 2.6;
  beam("freshTimber", b, [x, ground(x, z) - 0.02, z], 0.1, 0xa39b8c, true);
}

/** Tall grass hanging over the first wall, in its joints and at its foot. */
function wallGrass({ line, batter }) {
  const crown = beside(line, -0.12), toe = beside(line, 0.2);
  let k = 0;
  for (let i = 1; i < line.length; i++) for (let u = 0; u < Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]); u += 0.42, k++) {
    const t = u / Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]), h = mix(line[i - 1][3], line[i][3], t), n = noise(k * 1.7), dry = noise(k * 3.1) < 0.45;
    const at = (row, back) => [mix(row[i - 1][0], row[i][0], t) + (line[i][1] - line[i - 1][1]) * back, mix(row[i - 1][1], row[i][1], t) - (line[i][0] - line[i - 1][0]) * back];
    const lean = (h * batter) / Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]), [x, z] = at(crown, lean), y = mix(line[i - 1][2], line[i][2], t);
    if (n < 0.8) plantFlower("blades", x, Math.max(ground(x, z), y + h - 0.16) - 0.05, z, { size: 0.55 + 0.35 * n, yaw: k * 2.3, seed: k, tints: [dry ? STRAW : GREEN] });
    if (n > 0.62) { const [fx, fz] = at(toe, 0); plantFlower("blades", fx, ground(fx, fz) - 0.04, fz, { size: 0.4 + 0.35 * noise(k), yaw: k * 1.9, seed: k + 7, tints: [n > 0.9 ? STRAW : GREEN] }); }
  }
}

/** Weeds between the second wall and the asphalt. */
function vergeGrass() {
  strides(VERGE.slice(0, VERGE.length / 2).map(([x, z]) => [x, 0, z]), 0.5).forEach(([x, , z], k) => {
    if (noise(k * 1.9) < 0.4) return;
    const px = x + 0.14 * noise(k * 2.3), pz = z - 0.15 - 0.5 * noise(k * 1.7);
    plantFlower("blades", px, ground(px, pz) - 0.05, pz, { size: 0.22 + 0.2 * noise(k * 0.7), yaw: k * 2.7, seed: k + 90, tints: [noise(k * 3.7) < 0.4 ? STRAW : GREEN] });
  });
}

/** Tufts of dry grass along the top of the broken stone. */
function screeGrass() {
  strides(SCREE_TOP.map(([x, z]) => [x, 0, z]), 0.55).forEach(([x, , z], k) => {
    const px = x + (noise(k * 2.7) - 0.5) * 0.7, pz = z + (noise(k * 1.3) - 0.5) * 0.8;
    plantFlower("blades", px, ground(px, pz) - 0.05, pz, { size: 0.5 + 0.5 * noise(k * 0.9), yaw: k * 2.1, seed: k + 40, tints: [noise(k * 3.3) < 0.8 ? STRAW : GREEN] });
  });
}

export function addSouthRoad() {
  screeGrass();
  vergeGrass();
  wallGrass(BOULDER_WALLS[0]);
  BOULDER_WALLS.forEach(({ line, batter, largest }, i) => {
    const e = curvedEdge(line, -1), levels = line.map((p) => p[2]), heights = line.map((p) => p[3]);
    ripRap(e, (u) => e.value(levels, u) - 0.2, (u) => e.value(levels, u) + e.value(heights, u), { shade: i ? 0xc9c8c1 : 0xc4bba8, seed: 4100 + i, largest, batter });
  });
  castKerb(beside(OUTER, HALF).map(([x, z, y]) => [x, z, y + 0.55]), { half: HALF, block: 2, deep: 0.95, shade: 0xc2bbab, ends: 0xb5ae9f, wall: ["masonry", 0xcfc8b8] });
  logRail(castKerb(beside(LANE, HALF).map(([x, z, y]) => [x, z, y + 0.16]), { half: HALF, block: 3, deep: 0.35, shade: 0xc2bbab, ends: 0xb5ae9f, wall: ["masonry", 0xcfc8b8] }));

  // Street sign on its cream post, behind the kerb of the lane.
  const x = -11.3, z = 328.15, foot = ground(x, z), e = segment([x - 0.33, z - 0.38], [x + 0.33, z + 0.38], 1), level = Math.max(foot, -23.7);
  beam("paint", [x, foot - 0.2, z], [x, level + 2.02, z], 0.032, 0xcfc8b4, true);
  signBoard("piedRoche", e, 0.5, level + 1.8, 0.05, { thick: 0.016, rear: 0x6b3a26, scale: 1.2 });
}
