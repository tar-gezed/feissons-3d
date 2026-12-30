// Porch 47 before barn 17, at the foot of the « Montée de la Salette »: weathered logs under rusted sheets, dry-stone pier, low wall
// around a concrete floor. Panoramas Fz-Tvx, 6iLYAr, v4VaY6, DYYMb4 and e720PZ (October 2024); roof plane from the IGN LiDAR HD.
import { mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { PORCH_FLOOR as FLOOR, porchAt as plan } from "../../world/saletteRow.js";
import { planSides } from "../planSides.js";
import { plank, beam } from "../primitives.js";
import { pinned } from "../signBoards.js";
import { tones } from "./saletteRoofs.js";

const { south, north, east, west } = planSides(plan, { across: [-6, 1], along: [7, -1] });
const at = (u, t, y) => { const [x, z] = plan(u, t); return [x, y, z]; };
const roof = (u, t) => { const [x, z] = plan(u, t); return 76.41 - 0.39906 * (x + 112) - 0.13568 * (z + 56); };
/** Line of the barn wall behind the porch. */
const back = (t) => -5.2 + 0.282 * t;
const LOG = 0xdccbb0, OLD = 0xc2a88a, STONE = 0xd2cab9, N = 5.55, EAVE = 1.52;

export function addCartPorch() {
  const log = (a, b, r, k, shade = LOG) => beam("timber", a, b, r, tones(shade, k), true), squared = (a, b, w, k, shade = LOG, h = w) => beam("timber", a, b, w, tones(shade, k), false, h);
  // Low wall on the two streets, its cement cap; open towards the lane before the pier.
  const T = 0.32, CAP = FLOOR + 0.5, END = 2.9, low = (u, t) => ground(...plan(u, t)) - 0.3, W = back(0) + 0.2;
  south(0).panel("stone", W, 0, (u) => low(u, -0.1), CAP - 0.07, STONE);
  north(T).panel("stone", W, -T, FLOOR - 0.25, CAP - 0.07, STONE);
  east(0).panel("stone", 0, END, (t) => low(0.1, t), CAP - 0.07, STONE);
  west(-T).panel("stone", T, END, FLOOR - 0.25, CAP - 0.07, STONE);
  north(END).panel("stone", -T, 0, FLOOR - 0.3, CAP - 0.07, STONE);
  beam("plaster", at(W, T / 2, CAP - 0.035), at(-T, T / 2, CAP - 0.035), T + 0.04, 0xb5b0a4, false, 0.07);
  beam("plaster", at(-T / 2, 0, CAP - 0.035), at(-T / 2, END + 0.02, CAP - 0.035), T + 0.04, 0xb5b0a4, false, 0.07);
  // Pier of dry stone at the uphill corner.
  const [P0, P1, P] = [4.75, N, 74.12];
  east(0).panel("stone", P0, P1, low(0.1, 5), P, STONE);
  west(-0.75).panel("stone", P0, P1, FLOOR - 0.3, P, STONE);
  south(P0).panel("stone", -0.75, 0, FLOOR - 0.3, P, STONE);
  beam("rock", at(-0.375, P0 - 0.03, P + 0.03), at(-0.375, P1, P + 0.03), 0.8, 0xa9a598, false, 0.07);

  // Long beam on the lane, beam of the road front, their posts.
  const L = 74.32, side = 0.15;
  log(at(-side, -0.25, L), at(-side, N, L - 0.02), 0.15, 2);
  log(at(0.15, side, L + 0.24), at(back(side) + 0.1, side, L + 0.24), 0.12, 3, OLD);
  squared(at(-side, side, CAP), at(-side, side, L - 0.13), 0.25, 4, OLD);
  log(at(-side, 1.6, CAP), at(-side, 1.6, L - 0.13), 0.1, 5);
  for (const [k, u] of [-1.75, -3.35, back(side) + 0.14].entries()) log(at(u, side, k < 2 ? CAP : FLOOR), at(u, side, roof(u, side) - 0.36), 0.095, 6 + k, k % 2 ? OLD : LOG);
  // Tie beams, purlins on their posts, struts.
  for (const [k, t] of [1.6, 3.6].entries()) log(at(0.12, t, L + 0.25), at(back(t) + 0.05, t, L + 0.2), 0.12, 10 + k, k ? OLD : LOG);
  for (const [k, u] of [-1.9, -3.3].entries()) {
    const end = Math.min(N, (u + 5.2) / 0.282 - 0.1), y = (t) => roof(u, t) - 0.27;
    log(at(u, -0.2, y(-0.2)), at(u, end, y(end)), 0.11, 13 + k, OLD);
    for (const t of [1.6, 3.6]) if (t < end) log(at(u, t, L + 0.34), at(u, t, y(t) - 0.08), 0.085, 15 + k + t, LOG);
  }
  squared(at(-0.2, 5.15, P + 0.06), at(-0.2, 5.15, roof(-0.2, 5.15) - 0.24), 0.2, 20);
  squared(at(-0.2, 4.95, P + 0.06), at(-1.15, 4.95, roof(-1.15, 4.95) - 0.28), 0.14, 21);
  for (const t of [0.4, 2.6]) log(at(-side, t, L + 0.1), at(-side, t + 0.62, roof(-side, t + 0.62) - 0.24), 0.06, 22 + t);
  // Rafters, round, down the slope of the sheets.
  for (let k = 0; k < 7; k++) { const t = mix(0.02, N - 0.1, k / 6), u = back(t) + 0.03; log(at(u, t, roof(u, t) - 0.17), at(EAVE - 0.08, t, roof(EAVE - 0.08, t) - 0.17), 0.055, 30 + k, k % 2 ? OLD : 0x94765c); }
  // Gutter and pipe at the corner of the road.
  const zinc = 0x9aa0a2, g = (t) => at(EAVE + 0.05, t, roof(EAVE, t) - 0.09);
  beam("paint", g(-0.1), g(N), 0.06, zinc, true);
  const pipe = [g(-0.02), at(0.12, -0.1, 73.8), at(0.12, -0.1, ground(...plan(0.12, -0.1)) - 0.05)];
  for (let k = 1; k < pipe.length; k++) beam("paint", pipe[k - 1], pipe[k], 0.045, zinc, true);
  // Notice board under its own small roof.
  const f = south(-0.02), [u, y] = [-0.62, FLOOR + 0.72], RED = 0xb0603c;
  f.put("timber", u, y, 0.06, 0.78, 0.5, 0.12, RED);
  for (const [k, c] of [-0.24, 0.02, 0.25].entries()) pinned(k + 1, f.e, f.map(u + c), y - 0.02 + 0.03 * (k % 2), 0.122, 0.19);
  for (const s of [-1, 1]) plank("timber", f.point(u + s * 0.47, y + 0.225, 0.12), f.point(u - s * 0.008, y + 0.475, 0.12), 0.3, 0.026, RED);
}
