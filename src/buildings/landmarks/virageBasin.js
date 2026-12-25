// "Bassin du virage": trough against the garden wall, its pipe and niche, fire hydrant on the slab (Street View OwuV7a,
// qK-6YK and C7anFV, October 2024; plan and levels in world/virageBasin.js).
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beside, WALL_FACE, WALL_WIDTH } from "../../world/virageBasin.js";
import { beam, facadePanel, fixtureBox, plank, profile, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { renderedWall } from "../stonework.js";
import { castSlab, trough, waterJet } from "../trough.js";

const COPING = 0.2, STONES = 0xb3afa5, CEMENT = 0xaaa79f, TROUGH = 0x73716a;
const topOf = (x, z) => {
  let best = WALL_FACE[0], near = Infinity;
  for (let i = 1; i < WALL_FACE.length; i++) {
    const [a, b] = [WALL_FACE[i - 1], WALL_FACE[i]], dx = b[0] - a[0], dz = b[1] - a[1];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
    if (d < near) [near, best] = [d, a[3] + t * (b[3] - a[3])];
  }
  return best;
};

function wall() {
  const line = beside(-WALL_WIDTH / 2).map(([x, z]) => [x, z]);
  renderedWall(line, { width: WALL_WIDTH, material: "stone", shade: STONES, topAt: (x, z) => topOf(x, z) - COPING, foot: 1.5 });
  renderedWall(line, { width: WALL_WIDTH + 0.05, shade: CEMENT, base: (x, z) => topOf(x, z) - COPING, topAt: topOf });
}

/** Hydrant with its bulging red coat and its white hood, on a block of concrete. */
export function hydrant(x, z, yaw, floor = ground(x, z)) {
  const e = segment([x - Math.cos(yaw) * 0.42, z - Math.sin(yaw) * 0.42], [x + Math.cos(yaw) * 0.42, z + Math.sin(yaw) * 0.42], -1), y = floor;
  fixtureBox(e, "aged", 0.42, y + 0.09, 0, 0.84, 0.36, 0.62, 0x77756a);
  const foot = y + 0.27, red = 0x96352c;
  profile(x, foot, z, [[0.15, 0], [0.15, 0.06], [0.115, 0.1], [0.112, 0.24], [0.15, 0.46], [0.172, 0.6]], 0, "paint", red, 20);
  profile(x, foot, z, [[0.172, 0.6], [0.178, 0.72], [0.17, 0.82]], 0, "paint", red, 20);
  profile(x, foot, z, [[0.17, 0.82], [0.168, 0.845], [0.12, 0.862], [0.001, 0.866]], 0, "paint", 0xc4c4be, 20);
  fixtureBox(e, "paint", 0.52, foot + 0.72, 0.13, 0.13, 0.2, 0.1, 0xc4c4be);
}

export function addVirageBasin() {
  wall();
  // Frame of the trough: along the road, then into the bank.
  const [ax, az] = [81.46, -32.75], d = [0.76, 0.65], at = (u, v, y) => [ax + d[0] * u + d[1] * v, y, az + d[1] * u - d[0] * v];
  const foot = 66.12, rim = 67.06, front = segment([WALL_FACE[4][0], WALL_FACE[4][1]], [WALL_FACE[5][0], WALL_FACE[5][1]], -1), [fx, , fz] = front.at(2.13, 0, 0.2), fall = [fx + 0.02, fz + 0.06];
  trough(at, { length: 2.56, width: 1.33, top: rim, foot, floor: 66.52, wall: 0.13, lean: 0.07, corner: 0.09, water: rim - 0.09, spout: fall, shade: TROUGH, inside: 0x5c5a48 });
  plank("timber", at(1.44, -0.04, rim + 0.022), at(1.4, 1.29, rim + 0.022), 0.1, 0.045, 0x8f7450);
  // Slab of the hydrant, sloping towards the road.
  const level = (u, v) => 66.4 - 0.05 * (u - 2.6) + 0.06 * v;
  castSlab(at, [[2.6, -0.06], [4.55, -0.05], [4.74, 0.03], [4.8, 0.2], [4.8, 1.39], [2.6, 1.39]], level, 66.0, 0x85827a, 4);
  const [hx, , hz] = at(4.02, 0.8, 0);
  hydrant(hx, hz, Math.atan2(d[1], d[0]));
  // The niche of the pipe: two rendered cheeks against the wall, the tap water sign on the right one.
  const face = front, u = 5.45, base = 66.2;
  fixtureBox(face, "plaster", u - 0.19, (base + 67.02) / 2, 0.09, 0.15, 67.02 - base, 0.22, 0xc9b49a);
  fixtureBox(face, "plaster", u + 0.2, (base + 67.36) / 2, 0.1, 0.17, 67.36 - base, 0.24, 0xd9d6cd);
  facadePanel(face, "plaster", u - 0.12, u + 0.12, base, base, 67.0, 67.0, color(0xa98f6c), 0.012);
  signBoard("eauPotable", face, u + 0.05, 67.24, 0.262, { thick: 0.04, scale: 0.95 });
  const pipe = 0.028, elbow = face.at(u - 0.02, 67.02, 0.12), end = face.at(2.2, 67.32, 0.12);
  beam("zinc", face.at(u - 0.02, base, 0.12), elbow, pipe, 0x8b9194, true);
  beam("zinc", elbow, end, pipe, 0x8b9194, true);
  const spout = face.at(2.13, 67.3, 0.2);
  beam("zinc", end, spout, pipe, 0x8b9194, true);
  waterJet([spout[0], spout[1] - 0.02, spout[2]], [fall[0], rim - 0.09, fall[1]]);
}
