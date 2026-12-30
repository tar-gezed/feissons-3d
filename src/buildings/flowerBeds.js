// Beds and banks of the gardens: rows of plants (planting.js) laid out as on the panoramas.
import { mix, seedRandom } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { plantFlower } from "./planting.js";

/** Plants of one kind at the places [x, z, size], on the ground. */
export function flowerBed(kind, places, tints, { seed = 0, high } = {}) {
  const { ground } = getBuildingContext();
  for (const [i, [x, z, size = 1]] of places.entries()) plantFlower(kind, x, ground(x, z) - 0.01, z, { size, yaw: (i + seed) * 2.4, tints, seed: i + seed, high });
}

/**
 * Plants that grow behind a wall and trail over it. `line`: [x, z, top] of the wall, its face on the right hand of the
 * way; `kind`: "cotoneaster", or "russet" once
 * its leaves turn; `deep`: width of the bank they cover behind it; `size` of the plants, `pitch` between two of them.
 */
export function trailingBank(line, { kind = "cotoneaster", deep = 0.85, size = 1, pitch = 0.42, tints, seed = 1 }) {
  const random = seedRandom(6300 + seed * 19);
  for (let i = 1; i < line.length; i++) {
    const [p, q] = [line[i - 1], line[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), out = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l], yaw = Math.atan2(out[0], out[1]);
    for (let row = 0; row * 0.45 < deep; row++) for (let k = 0, n = Math.round(l / pitch); k < n; k++) {
      const t = (k + 0.25 + 0.5 * random()) / n, d = -0.12 - row * 0.45 - 0.1 * random();
      plantFlower(kind, mix(p[0], q[0], t) + out[0] * d, mix(p[2], q[2], t) - 0.03 + 0.05 * row, mix(p[1], q[1], t) + out[1] * d, { size: size * (0.85 + 0.3 * random()), yaw: yaw + (row ? 6.28 * random() : 0.7 * (random() - 0.5)), tints, seed: k + row });
    }
  }
}

/** Dense low greens over a polygon of [x, z]: green manure. `density`: tufts per square metre. */
export function groundCover(outline, density, size, seed = 1) {
  const random = seedRandom(7400 + seed * 23), xs = outline.map((p) => p[0]), zs = outline.map((p) => p[1]), places = [];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const inside = (x, z) => outline.reduce((hit, [ax, az], i) => { const [bx, bz] = outline[(i + 1) % outline.length]; return az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax ? !hit : hit; }, false);
  for (let k = 0, n = Math.round((x1 - x0) * (z1 - z0) * density); k < n; k++) {
    const x = mix(x0, x1, random()), z = mix(z0, z1, random());
    if (inside(x, z)) places.push([x, z, size * (0.75 + 0.5 * random())]);
  }
  flowerBed("greens", places, [0xffffff, 0xffffff], { seed });
}
