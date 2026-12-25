// Below barn 13: dry-stone wall and its irises, gone dry in October, that hang over the stones; green hydrant on its concrete
// block (panoramas 0NAm4D, pnQHj0 and CdxSmu).
import { mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { HYDRANT_13, IRIS_WALL } from "../../world/irisWall.js";
import { plantFlower } from "../planting.js";
import { beam, box, profile } from "../primitives.js";
import { rubbleWall } from "../stonework.js";

export function addIrisWall() {
  const topAt = (x, z) => {
    let best = Infinity, y = 0;
    for (let k = 1; k < IRIS_WALL.length; k++) {
      const [a, b] = [IRIS_WALL[k - 1], IRIS_WALL[k]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz)));
      const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (d < best) [best, y] = [d, mix(a[2], b[2], t)];
    }
    return y;
  };
  rubbleWall(IRIS_WALL.map(([x, z]) => [x, z]), { topAt, width: 0.44, shade: 0xb9b3a6, cap: 0xa7a194, seed: 131 });
  let step = 0;
  for (let k = 1; k < IRIS_WALL.length; k++) {
    const [a, b] = [IRIS_WALL[k - 1], IRIS_WALL[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.21);
    if (l < 1) continue;
    for (let i = 0; i < n; i++, step++) {
      const row = 0.3 + 0.42 * (i % 3) + 0.22 * noise(step * 3.3), t = (i + noise(step * 1.7)) / n, x = mix(a[0], b[0], t) + ((b[1] - a[1]) / l) * row, z = mix(a[1], b[1], t) - ((b[0] - a[0]) / l) * row;
      plantFlower("blades", x, ground(x, z) - 0.04, z, { size: 1.05 + 0.5 * noise(step * 2.9), yaw: step * 1.9, seed: step, tints: step % 5 === 1 ? [0xffffff, 0xe9efdc] : [0xfff6ea, 0xf0dfd0] });
    }
  }
  const [x, z] = HYDRANT_13, y = ground(x, z), green = 0x3f5f57, yaw = -0.3;
  box("aged", x + 0.12, y + 0.06, z, 0.86, 0.34, 0.5, yaw, 0xb4ad9f);
  profile(x, y + 0.22, z, [[0.17, 0], [0.17, 0.035], [0.125, 0.06], [0.125, 0.5], [0.14, 0.52], [0.14, 0.56], [0.128, 0.58], [0.128, 0.9], [0.142, 0.92], [0.142, 0.97], [0.1, 1.03], [0.03, 1.06], [0.001, 1.06]], 0, "paint", green, 20);
  beam("paint", [x - 0.09, y + 0.7, z + 0.125], [x + 0.09, y + 0.7, z + 0.125], 0.045, green, false, 0.04);
}
