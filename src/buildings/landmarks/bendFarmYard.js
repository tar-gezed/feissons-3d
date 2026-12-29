// Yard and garden of the farm at the bend: see world/bendFarm.js for the sources. Retaining wall of the lane, pool in the lawn, boarded fence on the lane.
import { color, mix } from "../../core/utils.js";
import { LANE_WALL, POOL, poolRing, TERRACE } from "../../world/bendFarm.js";
import { ground } from "../../world/grids.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import { beam, plank } from "../primitives.js";
import { renderedWall } from "../stonework.js";
import { stillWater } from "../trough.js";
import { wood } from "./bendFarm.js";

/** Ring of quads between two outlines of the pool, at the levels `y0` (first) and `y1`. */
function band(first, y0, second, y1, material, shade) {
  const { batches } = getBuildingContext(), tone = color(shade);
  let run = 0;
  for (let k = 0; k < first.length; k++) {
    const n = (k + 1) % first.length, [a, b, c, d] = [first[k], first[n], second[n], second[k]], step = Math.hypot(b[0] - a[0], b[1] - a[1]), rise = Math.hypot(d[0] - a[0], d[1] - a[1], y1 - y0);
    batches[material].quad([b[0], y0, b[1]], [a[0], y0, a[1]], [d[0], y1, d[1]], [c[0], y1, c[1]], tone, [[run + step, 0], [run, 0], [run, rise], [run + step, rise]]);
    run += step;
  }
}

/** Pool half sunk in the slope: boards outside, pale coping, blue lining, the same water as in every basin. */
function pool() {
  const { rim } = POOL, outer = poolRing(0), coping = poolRing(-0.06), lip = poolRing(0.3), wall = poolRing(0.32), water = rim - 0.16, { batches } = getBuildingContext();
  for (let k = 0; k < 8; k++) {
    const [a, b] = [outer[k], outer[(k + 1) % 8]], low = Math.min(ground(...a), ground(...b)) - 0.15, rows = Math.ceil((rim - 0.05 - low) / 0.14);
    for (let i = 0; i < rows; i++) { const y = rim - 0.12 - i * 0.14; beam("timber", [a[0], y, a[1]], [b[0], y, b[1]], 0.045, wood(0xa8764e, k + i * 3), false, 0.134); }
  }
  band(coping, rim - 0.05, coping, rim, "plaster", 0xd9cfbd);
  band(coping, rim, lip, rim, "plaster", 0xd9cfbd);
  band(lip, rim, wall, rim - 1.25, "paint", 0x5fb0d8);
  const floor = wall.map(([x, z]) => [x, rim - 1.25, z]);
  for (let k = 1; k < 7; k++) batches.paint.tri(floor[0], floor[k + 1], floor[k], color(0x5fb0d8), [[0, 0], [1, 0], [1, 1]]);
  stillWater(poolRing(0.303).map(([x, z]) => [x, water, z]));
  // Strip of deck between the pool and the lawn.
  for (let k = 0; k < 27; k++) { const z = 49.75 + k * 0.145, x0 = -97.92 + Math.max(0, 50.9 - z) * -0.55, y = 48.52; plank("timber", [x0, y, z], [-97.32, y, z], 0.137, 0.05, wood(0xc9b498, k)); }
  for (const x of [-97.85, -97.4]) beam("timber", [x, 48.42, 49.75], [x, 48.42, 53.5], 0.08, 0x8a7660, false, 0.16);
}

/** Joints of the slabs of the terrace. */
function slabs() {
  const { ring: [a, b, c, d], level } = TERRACE, at = (u, v) => { const p = [mix(a[0], b[0], u), mix(a[1], b[1], u)], q = [mix(d[0], c[0], u), mix(d[1], c[1], u)]; return [mix(p[0], q[0], v), mix(p[1], q[1], v)]; }, { batches } = getBuildingContext();
  const [nu, nv] = [8, 9], y = level + 0.03;
  for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) {
    const g = 0.0016, p = [[i / nu + g, k / nv + g], [i / nu + g, (k + 1) / nv - g], [(i + 1) / nu - g, (k + 1) / nv - g], [(i + 1) / nu - g, k / nv + g]].map(([u, v]) => { const [x, z] = at(u, v); return [x, y, z]; });
    batches.plaster.quad(...p, wood(0xcfc0a6, i * 3 + k), [[0, 0], [0, 0.6], [0.6, 0.6], [0.6, 0]]);
  }
}

export function addBendFarmYard() {
  renderedWall(LANE_WALL.map(([x, z]) => [x, z]), { width: 0.4, topAt: (x, z) => wallTop(LANE_WALL, x, z) + 0.12, shade: 0xd9d2c3, material: "plaster", base: (x, z) => { let best = LANE_WALL[0]; for (const p of LANE_WALL) if (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(best[0] - x, best[1] - z)) best = p; return best[3] - 0.5; } });
  pool();
  slabs();
}
