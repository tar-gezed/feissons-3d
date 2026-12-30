// Back yard of the village hall: canopy of seamed sheet on the south wall, white wing wall with the service door,
// bay reserved for the disabled (Street View 8mpWlK, PCRS; plan in world/hallYard.js).
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { WING, YARD } from "../../world/hallYard.js";
import { letterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { beam, box, facadePanel, fixtureBox, groundPolygon, segment } from "../primitives.js";

/** Length of the wall hidden between the front and the door. */
const EXTRA = 0.5;
const RENDER = 0xd6d5cd, SHEET = 0xa9b1b2, GALVANISED = 0x8e9698;

/** White pictogram painted flat on the asphalt, read from the side of +z once turned by (c, s). */
export function paintedWheelchair([cx, cz], c, s) {
  const { batches } = getBuildingContext();
  const paint = (points) => groundPolygon(points, batches.paint, color(0xc4c3bb), 0.012);
  const put = (x, z) => [cx + x * c - z * s, cz + x * s + z * c];
  const stroke = (x0, z0, x1, z1, w = 0.05) => {
    const l = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / l) * w, nz = ((x1 - x0) / l) * w;
    paint([put(x0 + nx, z0 + nz), put(x1 + nx, z1 + nz), put(x1 - nx, z1 - nz), put(x0 - nx, z0 - nz)]);
  };
  for (let k = 0; k < 11; k++) {
    const t = -0.4 + k * 0.42, q = t + 0.44;
    stroke(0.36 * Math.cos(t), 0.36 * Math.sin(t), 0.36 * Math.cos(q), 0.36 * Math.sin(q));
  }
  for (const line of [[-0.05, -0.62, -0.02, -0.1], [-0.02, -0.1, 0.34, -0.1], [0.34, -0.1, 0.5, 0.36], [0.5, 0.36, 0.64, 0.32], [-0.03, -0.38, 0.24, -0.38]]) stroke(...line);
  paint(Array.from({ length: 9 }, (_, k) => put(-0.05 + 0.1 * Math.cos(k * 0.698), -0.78 + 0.1 * Math.sin(k * 0.698))));
}

/** Sheet with standing seams, fixed to the wall and sloping away from it; its gutter and the pipe at the wall. */
function canopy() {
  const { batches } = getBuildingContext();
  const inner = [[276.95, 41.37], [268.1, 45.13]], outer = [[277.75, 43.5], [268.75, 47.1]], high = 74.05, low = 73.55, folds = 17;
  const at = (t, d, y) => { const x0 = mix(inner[0][0], inner[1][0], t), z0 = mix(inner[0][1], inner[1][1], t), x1 = mix(outer[0][0], outer[1][0], t), z1 = mix(outer[0][1], outer[1][1], t); return [mix(x0, x1, d), mix(high, low, d) + y, mix(z0, z1, d)]; };
  const profile = [[0, 0], [0.955, 0], [0.96, 0.032], [0.995, 0.032], [1, 0]];
  for (let i = 0; i < folds; i++) for (let k = 1; k < profile.length; k++) {
    const [p, y] = profile[k - 1], [q, h] = profile[k], a = (i + p) / folds, b = (i + q) / folds;
    const quad = [at(a, 0, y), at(b, 0, h), at(b, 1, h), at(a, 1, y)];
    batches.paint.quad(quad[0], quad[1], quad[2], quad[3], color(SHEET));
    batches.paint.quad(quad[3], quad[2], quad[1], quad[0], color(SHEET));
  }
  beam("zinc", at(-0.005, 1.02, -0.07), at(1.005, 1.02, -0.07), 0.065, GALVANISED, true);
  for (const t of [0.04, 0.36, 0.68, 0.98]) {
    beam("iron", at(t, 0.02, -0.05), at(t, 0.97, -0.05), 0.05, GALVANISED, false, 0.09);
    beam("iron", at(t, 0.02, -0.75), at(t, 0.7, -0.09), 0.035, GALVANISED, true);
  }
}

function wingWall() {
  const { from, to, width, top } = WING, front = segment(from, to, 1), yard = front.normal[0] < 0 ? front : segment(from, to, -1), bank = segment(to, from, yard === front ? 1 : -1);
  const n = 8, half = width / 2;
  for (const [e, deep] of [[yard, 0.3], [bank, 0.3]]) for (let k = 0; k < n; k++) {
    const a = (e.len * k) / n, b = (e.len * (k + 1)) / n, foot = (u) => { return Math.min(...[0, half + 0.08, half + 0.4].map((d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); })) - deep; };
    facadePanel(e, "plaster", a, b, foot(a), foot(b), top, top, color(RENDER), half);
  }
  const [ex, , ez] = yard.at(yard.len - 0.01, 0, 0), low = ground(ex, ez) - 0.4;
  box("plaster", ex, (low + top) / 2, ez, 0.02, top - low, width, yard.yaw, RENDER);
  const [mx, , mz] = yard.at(yard.len / 2, 0, 0);
  box("paint", mx, top + 0.015, mz, yard.len + 0.06, 0.03, width + 0.08, yard.yaw, 0x8b8f90);
  // Service door under the canopy, meter cabinet beside it, red-brown letter box, downpipe.
  const u = (v) => (yard.along[1] > 0 ? v + EXTRA : yard.len - v - EXTRA);
  fixtureBox(yard, "timber", u(0.95), YARD + 1.05, half + 0.02, 1.08, 2.12, 0.07, 0x8d5f38);
  fixtureBox(yard, "timber", u(0.95), YARD + 1.03, half + 0.05, 0.94, 2.02, 0.05, 0xb0713c);
  fixtureBox(yard, "iron", u(1.32), YARD + 1.02, half + 0.09, 0.03, 0.14, 0.05, 0x9a9c9a);
  fixtureBox(yard, "plaster", u(2.15), YARD + 0.98, half + 0.14, 1.05, 1.96, 0.28, 0xc9c6bb);
  letterBox(yard, u(4.35), YARD + 1.45, half, { wide: 0.55, high: 0.42, deep: 0.2, shade: 0x5e2f22 });
  fixtureBox(yard, "iron", u(4.4), YARD + 1.12, half + 0.05, 0.16, 0.26, 0.08, 0x2c2e30);
  beam("zinc", yard.at(u(1.55), 73.42, half + 0.06), yard.at(u(1.55), YARD, half + 0.06), 0.045, GALVANISED, true);
}

/** Lines of the bay. */
function bay() {
  const { batches } = getBuildingContext();
  for (const [a, b] of [[[270.45, 46.65], [271.3, 48.65]], [[274.0, 45.25], [275.15, 48.05]], [[271.3, 48.65], [275.15, 48.05]]]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 0.05, nz = ((b[0] - a[0]) / l) * 0.05;
    groundPolygon([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]], batches.paint, color(0xc4c3bb), 0.012);
  }
  paintedWheelchair([272.75, 47.35], 0.92, -0.38);
}

export function addHallYard() {
  canopy();
  wingWall();
  bay();
}
