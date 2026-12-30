// Yard of the long barn of Le Villard: concrete cellar under the canopy, its guard, the boulder wall and the ramp
// (panoramas c1SbMO and pVV2ir, Oct. 2024; plan and levels in world/barnYard.js).
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BOULDERS, CELLAR, cellarPoint, RAMP_WALL } from "../../world/barnYard.js";
import { getBuildingContext } from "../context.js";
import { beam, facadePanel, polygonSurface, segment } from "../primitives.js";
import { ripRap } from "../ripRap.js";
import { rubbleWall } from "../stonework.js";

const CONCRETE = 0xa9a69c, SOFFIT = 0x77746b, RUST = 0x5a4238, WOOD = 0x83786a, THICK = 0.2;
const { from, to, depth, wall, floor, porch, slab } = CELLAR;

function cellar() {
  const { batches } = getBuildingContext(), under = slab - THICK, p = cellarPoint;
  const left = to + wall, right = from - 0.55, heel = 4.27, inner = [p(from, 0), p(to, 0), p(to, depth), p(from, depth)];
  const cover = [p(right, -0.12), p(left, -0.12), p(left, heel), p(right, heel)];
  polygonSurface(cover, batches.plaster, color(0x827f76), () => slab);
  polygonSurface(inner, batches.plaster, color(SOFFIT), () => under, true);
  const face = (a, b, low, high, shade) => { const e = segment(a, b, 1); facadePanel(e, "plaster", 0, e.len, low, low, high, high, color(shade)); };
  // Edge of the slab, end of both walls, then the inside.
  face(p(left, -0.12), p(right, -0.12), under, slab, CONCRETE);
  polygonSurface([p(right, -0.12), p(left, -0.12), p(left, 0), p(right, 0)], batches.plaster, color(SOFFIT), () => under, true);
  face(p(left, 0), p(to, 0), floor - 0.25, under, CONCRETE);
  face(p(from, 0), p(right, 0), floor - 0.25, under, CONCRETE);
  face(p(to, 0), p(to, depth), floor - 0.2, under, CONCRETE);
  face(p(from, depth), p(from, 0), floor - 0.2, under, CONCRETE);
  face(p(to, depth), p(from, depth), floor - 0.2, under, SOFFIT);
  // Side of the box above the lower porch.
  face(p(left, heel), p(left, -0.12), porch - 0.2, slab, CONCRETE);
}

/** Guard of the slab: rusty bars between two rails, along the edge and down the west side. */
function guard() {
  for (const [a, b] of [[cellarPoint(0.3, 0), cellarPoint(to + 0.1, 0)], [cellarPoint(to + 0.1, 0), cellarPoint(to + 0.1, depth - 0.1)]]) {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(len / 0.13);
    const at = (k, h) => [mix(a[0], b[0], k / n), slab + h, mix(a[1], b[1], k / n)];
    for (const h of [0.12, 0.86]) beam("iron", at(0, h), at(n, h), 0.034, RUST);
    for (let k = 0; k <= n; k++) beam("iron", at(k, k % 12 ? 0.12 : -0.02), at(k, 0.86), k % 12 ? 0.015 : 0.036, RUST, true);
  }
}

/** Old wooden rails: posts, two poles. */
function rails(line, seed) {
  for (const [i, [x, y, z]] of line.entries()) {
    const lean = 0.05 * (noise(seed + i * 3.7) - 0.5);
    beam("timber", [x, y - 0.3, z], [x + lean, y + 0.98, z - lean], 0.115, color(WOOD).multiplyScalar(0.9 + 0.2 * noise(seed + i)), true);
    if (i) for (const h of [0.45, 0.86]) {
      const [px, py, pz] = line[i - 1];
      beam("timber", [px, py + h + 0.03 * (noise(seed + i * 9 + h) - 0.5), pz], [x, y + h, z], 0.085, WOOD, true);
    }
  }
}

export function addBarnYard() {
  cellar();
  guard();
  for (let i = 1; i < BOULDERS.length; i++) {
    const [ax, az, al, ah] = BOULDERS[i - 1], [bx, bz, bl, bh] = BOULDERS[i];
    let e = segment([ax, az], [bx, bz], 1), first = true;
    if (e.normal[0] > 0) { e = segment([bx, bz], [ax, az], 1); first = false; }
    const share = (u) => (first ? u / e.len : 1 - u / e.len);
    ripRap(e, (u) => mix(al, bl, share(u)) - 0.12, (u) => mix(ah, bh, share(u)), { shade: 0xa39f94, seed: 5200 + i, largest: 0.5, batter: 0.16 });
  }
  rails(BOULDERS.map(([x, z]) => [x + 0.75, ground(x + 0.75, z + 0.2), z + 0.2]), 11);
  rubbleWall(RAMP_WALL.map(([x, z]) => [x, z]), {
    height: 0.6, width: 0.3, shade: 0xa7a398, seed: 5301,
    topAt: (_x, z) => { const [a, , b] = RAMP_WALL; const t = Math.max(0, Math.min(1, (z - a[1]) / (b[1] - a[1]))); return mix(a[2], b[2], t); },
  });
  rails(RAMP_WALL.map(([x, z, top]) => [x - 0.28, top - 0.02, z - 0.02]), 23);
}
