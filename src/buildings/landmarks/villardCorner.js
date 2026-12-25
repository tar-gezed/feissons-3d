// Corner of the car park at Le Villard: the end of house 41 beside the farm 42 (house 40 is in villageCorner.js). Panoramas DcE6HI, Wg7TZo and iWeUCX (October 2024) matched together to 0.6 degrees.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { closedShutters } from "../facades/helpers.js";
import { beam, fixtureBox, object, segment, setDoor, shapedBaluster } from "../primitives.js";

/** Guard along world points [x, floor, z]: square bars, or carved planks. */
export function guard(points, shade, { carved = false, spacing = 0.15, height = 1 } = {}) {
  const plank = carved ? shapedBaluster() : null;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], [dx, dy, dz] = a.map((v, k) => b[k] - v), long = Math.hypot(dx, dz), n = Math.round(long / spacing);
    const p = (t, h) => [a[0] + dx * t, a[1] + dy * t + h, a[2] + dz * t];
    beam("timber", p(0, height), p(1, height), 0.09, shade, false, 0.07);
    beam("timber", p(0, 0.13), p(1, 0.13), 0.06, shade, false, 0.06);
    for (let k = 0; k < n; k++) {
      const tone = color(shade).multiplyScalar(0.88 + 0.24 * noise(k * 3.9 + a[0])), t = (k + 0.5) / n;
      if (plank) object(plank, "timber", ...p(t, 0.57), spacing * 0.76, 0.84, 0.03, Math.atan2(-dz, dx), tone);
      else beam("timber", p(t, 0.13), p(t, height - 0.03), 0.04, tone);
    }
    for (const t of i > 1 ? [1] : [0, 1]) beam("timber", p(t, -0.15), p(t, height + 0.06), 0.09, shade);
  }
  plank?.dispose();
}

// ---- End of house 41 ------------------------------------------------------------------------------------------------
const CORNER = [-86.9, 283], LANDING = -15.95, BOARDS = -13.45;

/** Render on the two lower storeys, boards above. */
export const rowEndWalls = (e) => (e.a[1] < 289.5 && e.b[1] < 289.5 && e.a[0] < -85 && e.normal[0] > -0.5 ? [{ to: 99, bands: [[BOARDS, "plaster", 0xc4b8ad], [99, "timber", 0x6b4a3b]] }] : null);

export function addRowEnd() {
  const e = segment(CORNER, [-85.6, 289], 1), out = 1, end = 2.5;
  // Landing with carved planks in front of the upper door, and its stair along the wall.
  fixtureBox(e, "timber", end / 2 + 0.05, LANDING - 0.06, out / 2, end - 0.1, 0.12, out, 0x8a5f48);
  const p = (u, y, d = out - 0.05) => e.at(u, y, d), foot = (() => { const [x, , z] = e.at(end + 2.6, 0, 0.5); return ground(x, z); })();
  const count = Math.max(3, Math.round((LANDING - foot) / 0.19)), rise = (LANDING - foot) / count, run = 0.25;
  guard([p(0.1, LANDING, 0.03), p(0.1, LANDING), p(end, LANDING), p(end + (count - 1) * run, foot + rise)], 0x4f3a31, { carved: true, spacing: 0.17 });
  for (let k = 1; k < count; k++) fixtureBox(e, "timber", end + (k - 0.5) * run, LANDING - k * rise - 0.025, out / 2, run + 0.03, 0.05, out - 0.06, 0x85604a);
  for (const d of [0.05, out - 0.05]) beam("timber", p(end, LANDING - 0.16, d), p(end + count * run, foot, d), 0.05, 0x5d4437, false, 0.2);
  for (const u of [0.2, end - 0.1]) { const [x, , z] = p(u, 0); beam("timber", [x, ground(x, z) - 0.2, z], p(u, LANDING - 0.1), 0.11, 0x5d4437); }
  setDoor(e, 1.35, LANDING, 0.85, 1.98, 0x7c563f);
  closedShutters(e, 4.3, -14.55, 0.8, 1.05, 0x7c563f);
  fixtureBox(e, "timber", 1, -17.25, 0.05, 0.8, 1.75, 0.08, 0x6e4e3c);
}
