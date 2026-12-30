// Overgrown bank along the lane below the covered fountain: big stones at its foot, cement walls of the lay-by, tall dry grass hanging from the crest.
import { color, mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BANK, BANK_SHRUBS, LAYBY, LOW_BANK } from "../../world/laneBank.js";
import { getBuildingContext } from "../context.js";
import { segment, topTri } from "../primitives.js";
import { ripRap } from "../ripRap.js";
import { renderedWall } from "../stonework.js";

const CEMENT = 0xb6afa1;

function layby() {
  const { from, left, right, to, floor, top } = LAYBY, rake = Math.hypot(left[0] - from[0], left[1] - from[1]);
  const along = (x, z) => Math.min(1, Math.hypot(x - from[0], z - from[1]) / rake);
  renderedWall([from, left], { width: 0.2, topAt: (x, z) => mix(floor + 0.3, top, along(x, z)), shade: CEMENT, foot: 0.5, base: () => floor - 0.4 });
  renderedWall([left, right, to], { width: 0.22, topAt: () => top, shade: CEMENT, base: () => floor - 0.4 });
}

/** Few big stones, one on the other, that hold the foot of the bank beside the cabinet. */
function stones() {
  const [[a, up], [b]] = [BANK[1], BANK[2]], l = Math.hypot(up[0] - a[0], up[1] - a[1]), [nx, nz] = [((up[0] - a[0]) / l) * -0.04, ((up[1] - a[1]) / l) * -0.04];
  const e = segment([a[0] + nx, a[1] + nz], [mix(a[0], b[0], 1.05) + nx, mix(a[1], b[1], 1.05) + nz], -1), foot = (u) => mix(a[2], b[2], u / e.len);
  ripRap(e, (u) => foot(u) - 0.1, (u) => foot(u) + 0.95 - 0.5 * Math.abs(u / e.len - 0.45), { shade: 0xa39c8e, seed: 1407, largest: 0.3, batter: 0.36, thick: 0.45 });
}

/** Tussocks along the crest, their long dead leaves hanging over the bank, green ones among them. */
function tussocks() {
  const { batches } = getBuildingContext(), tones = [0xe2c996, 0xcdb27c, 0xb39a68, 0xa9a262, 0xd8bd8c, 0x93a052].map((hex) => color(hex));
  for (const [bank, count, seed] of [[BANK, 70, 1401], [LOW_BANK, 74, 1402]]) {
    const random = seedRandom(seed);
    for (let c = 0; c < count; c++) {
      const t = random() * (bank.length - 1), k = Math.min(bank.length - 2, Math.floor(t)), f = t - k, s = mix(0.3, 1.2, random() ** 0.55);
      const [px, pz] = [0, 1].map((n) => mix(mix(bank[k][0][n], bank[k][1][n], s), mix(bank[k + 1][0][n], bank[k + 1][1][n], s), f));
      const [dx, dz] = [0, 1].map((n) => bank[k][0][n] - bank[k][1][n]), l = Math.hypot(dx, dz), size = mix(0.4, 0.85, random()), blades = Math.round(size * 95), dead = random() < 0.7;
      for (let b = 0; b < blades; b++) {
        const turn = random() * Math.PI * 2, x = px + 0.11 * Math.cos(turn), z = pz + 0.11 * Math.sin(turn), y = ground(x, z) - 0.03, high = size * mix(0.35, 0.75, random()), reach = size * mix(0.25, 0.8, random());
        const ox = Math.cos(turn) * 0.6 + (dx / l) * 0.7, oz = Math.sin(turn) * 0.6 + (dz / l) * 0.7, w = mix(0.0022, 0.0048, random()), sx = (-oz / Math.hypot(ox, oz)) * w, sz = (ox / Math.hypot(ox, oz)) * w;
        const end = dead ? mix(-0.35, 0.35, random()) : mix(0.2, 0.9, random()), shade = tones[dead ? Math.floor(random() * 5) : 3 + (b % 3)].clone().multiplyScalar(mix(0.65, 1.15, random()));
        // An arc in four pieces, from the foot over its bend to the tip.
        const arc = [0, 0.25, 0.5, 0.75, 1].map((q) => {
          const out = reach * q ** 1.35, up = high * (Math.sin(q * 1.9) * (1 - q) * 1.3 + end * q * q), wide = 1 - q * q;
          return [[x + ox * out - sx * wide, y + up, z + oz * out - sz * wide], [x + ox * out + sx * wide, y + up, z + oz * out + sz * wide]];
        });
        // No leaf across the stems of a shrub.
        if (BANK_SHRUBS.some(([a, b, r]) => arc.some(([[u, , v]]) => Math.hypot(u - a, v - b) < r * 0.9 + 0.14))) continue;
        for (let q = 1; q < 5; q++) {
          const [[a, d], [m, n]] = [arc[q - 1], arc[q]], [u, v] = [(q - 1) / 4, q / 4];
          topTri(batches.timber, a, d, n, shade, [[0, u], [1, u], [1, v]]);
          if (q < 4) topTri(batches.timber, a, n, m, shade, [[0, u], [1, v], [0, v]]);
        }
      }
    }
  }
}

export function addLaneBank() {
  layby();
  stones();
  tussocks();
}
