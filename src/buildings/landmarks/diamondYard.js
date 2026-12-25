// Around the house n° 40 (diamondChalet.js): stone walls of the garden and of the grass ramp with its rail, concrete wall and brown cabin on the north
// yard, boulders that carry the lane, small larch cabin with a loft under blue sheets. Plan of the Savoie PCRS, heights of the IGN LiDAR and of the
// photographs of December 2026.
import { color, mix } from "../../core/utils.js";
import { diamondAt, GARDEN_WALL, LANE_WALL, loftAt, NORTH_WALL, ROCKERY, YARD, inScene } from "../../world/diamondChalet.js";
import { ground } from "../../world/grids.js";
import { wallTop } from "../../world/wallBanks.js";
import { boardWall } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { beam, box, fixtureBox, openGlazing } from "../primitives.js";
import { renderedWall } from "../stonework.js";
import { snowStops } from "../roofFittings.js";
import { boulder, rubbleWall } from "../stonework.js";
import { boarded, hole, wood } from "./bendFarm.js";
import { vegetableRow } from "./kitchenGardens.js";

const STONES = 0xa59f92, LARCH = color(0xcb7c36).multiplyScalar(1.15), DARK = color(0x6b5042).multiplyScalar(1.25), GREY = color(0xa08c78).multiplyScalar(1.15), SHEETS = 0x5f7486;
const plan = (line) => line.map(([x, z]) => [x, z]);

function walls() {
  // Wall of the garden: a niche near the garages, so it is built in three lengths.
  const garden = inScene(GARDEN_WALL), top = (x, z) => wallTop(garden, x, z), [a, b, c] = garden, at = (t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)], stone = { height: 2.4, width: 0.34, shade: STONES };
  const [n0, n1] = [0.8, 0.96];
  rubbleWall([[a[0], a[1]], at(n0)], { ...stone, seed: 401, topAt: top });
  rubbleWall([at(n0), at(n1)], { ...stone, seed: 402, topAt: () => 43.6 });
  rubbleWall([at(n1), [b[0], b[1]], [c[0], c[1]]], { ...stone, seed: 403, topAt: top });
  const [x, z] = at((n0 + n1) / 2), yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]), wide = (n1 - n0) * Math.hypot(b[0] - a[0], b[1] - a[1]);
  box("stone", x, 44.34, z, wide + 0.02, 0.32, 0.34, yaw, 0xb0a897);
  const inside = [0.866 * 0.11, -0.5 * 0.11];
  box("stone", x + inside[0], 43.89, z + inside[1], wide + 0.02, 0.58, 0.1, yaw, 0x8d877b);
  // Wall of the ramp along the lane and its rail of barked poles.
  const lane = inScene(LANE_WALL), rail = [[15.6, 0.95], [17.1, 0.85], [18.5, 0.75]].map((p) => diamondAt(...p));
  rubbleWall(plan(lane), { ...stone, height: 1.7, seed: 404, topAt: (p, q) => wallTop(lane, p, q) });
  const foot = rail.map(([p, q]) => ground(p, q));
  for (const [k, [p, q]] of rail.entries()) beam("timber", [p, foot[k] - 0.25, q], [p, foot[k] + 1.02, q], 0.085, wood(GREY, k), false, 0.085);
  for (const h of [0.45, 0.9]) for (let k = 1; k < rail.length; k++) beam("timber", [rail[k - 1][0], foot[k - 1] + h, rail[k - 1][1]], [rail[k][0], foot[k] + h, rail[k][1]], 0.045, wood(GREY, k + h * 5), false, 0.11);
  // Old cast wall behind the north yard.
  const north = inScene(NORTH_WALL);
  renderedWall(plan(north), { width: 0.26, topAt: (p, q) => wallTop(north, p, q), shade: 0xb9b2a4, material: "aged", base: () => YARD - 0.3 });
}

/** Blocks of the quarry stacked under the edge of the lane, large ones below, and the nest box beside them. */
function rockery() {
  const line = inScene(ROCKERY), tones = [0xb3aa98, 0x9f978a, 0xbfb29b, 0x979389];
  for (let row = 0; row < 4; row++) for (let i = 1, k = row * 7; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], run = Math.hypot(b[0] - a[0], b[1] - a[1]), [dx, dz] = [(b[0] - a[0]) / run, (b[1] - a[1]) / run], yaw = -Math.atan2(dz, dx);
    for (let s = 0.12 + 0.35 * (row % 2); s < run - 0.1; k++) {
      const wide = [1.02, 0.72, 0.88, 0.6, 1.15][(k * 3 + row) % 5], t = Math.min(1, (s + wide / 2) / run), top = mix(a[2], b[2], t), foot = mix(a[3], b[3], t), y = foot + 0.12 + row * 0.42, lean = 0.3 - row * 0.13;
      s += wide * 0.9;
      if (y > top - 0.4) continue;
      // The low side is on the right hand of the line.
      boulder(mix(a[0], b[0], t) - dz * lean, y, mix(a[1], b[1], t) + dx * lean, wide * 1.12, 0.56, 0.72, yaw + 0.12 * (((k * 5) % 7) / 3 - 1), tones[(k + row) % 4], k * 1.9 + row * 0.7);
    }
  }
  const [x, z] = diamondAt(1.6, -6.2), y = ground(x, z), wall = color(0xd98a4c).multiplyScalar(1.2);
  beam("timber", [x, y - 0.2, z], [x + 0.05, y + 1.28, z], 0.07, GREY, false, 0.07);
  box("timber", x + 0.05, y + 1.46, z, 0.26, 0.34, 0.26, -1.04, wall);
  for (const s of [-1, 1]) beam("timber", [x + 0.05 + s * 0.08 * 0.506, y + 1.665, z + s * 0.08 * 0.8625], [x + 0.05 + s * 0.24 * 0.506, y + 1.565, z + s * 0.24 * 0.8625], 0.42, 0x9a4238, false, 0.025);
}

/** Rows of the kitchen garden between the lane and the lawn (PCRS, photographs p06 and p10). */
function rows() {
  const [a, b] = [[153.4, 140.9], [160.1, 153.4]], away = [-0.894, 0.447], place = (t, d) => [mix(a[0], b[0], t) + away[0] * d, mix(a[1], b[1], t) + away[1] * d];
  for (let k = 0; k < 7; k++) {
    vegetableRow(["cabbage", "beet", "cabbage", "tuft"][k % 4], place(0.04, 0.5 + k * 0.95), place(0.53, 0.5 + k * 0.95), 420 + k, 0.1);
    vegetableRow(["leek", "tuft", "leek", "beet"][k % 4], place(0.6, 0.5 + k * 1.1), place(0.96, 0.5 + k * 1.1), 430 + k, 0.2);
  }
}

/** Larch cabin: closed box, shelf on brackets, loft with one window, wide roof of blue-grey ribbed sheets. */
function loftCabin() {
  const kit = houseKit(loftAt), point = (p, q, y) => { const [x, z] = loftAt(p, q); return [x, y, z]; }, [A, B, Q0, Q1] = [1.25, 5.35, 0.95, 4.35], [L, D] = [6.6, 4.75], crest = 3.3, top = 46.8, roof = (p) => top - 0.47 * Math.abs(p - crest), shelf = 44.62;
  const inside = (x, z) => { const [dx, dz] = [x - 163.85, z - 144.35]; return 0.5 * dx + 0.866 * dz; }, on = (x, z) => roof(inside(x, z));
  const corners = (list) => list.map((p) => loftAt(...p));
  roofing([[corners([[0, 0], [0, D], [crest, D], [crest, 0]]), on, "paint", SHEETS], [corners([[crest, 0], [crest, D], [L, D], [L, 0]]), on, "paint", SHEETS]], ([x, , z]) => [x, z], { fascia: GREY, timber: 0xa8663e, gutters: false });
  // Standing ribs of the sheets, ridge, broad weathered verge boards.
  for (let k = 0; k <= 10; k++) for (const [a, b] of [[0.02, crest], [L - 0.02, crest]]) { const q = 0.03 + ((D - 0.06) * k) / 10; beam("paint", point(a, q, roof(a) + 0.022), point(b, q, roof(b) + 0.022), 0.05, wood(SHEETS, k), false, 0.045); }
  beam("paint", point(crest, 0, top + 0.03), point(crest, D, top + 0.03), 0.13, 0x6b7f90, true);
  for (const q of [-0.03, D + 0.03]) for (const end of [0, L]) { beam("timber", point(end, q, roof(end) - 0.02), point(crest, q, top - 0.02), 0.045, wood(GREY, end ? 2 : 5), false, 0.17); beam("timber", point(end, q * 0.4 + (q > 0 ? D * 0.6 : 0.03), roof(end) - 0.17), point(crest, q * 0.4 + (q > 0 ? D * 0.6 : 0.03), top - 0.17), 0.04, wood(GREY, end ? 6 : 1), false, 0.13); }
  const low = (p, q) => ground(...loftAt(p, q)) - 0.25, high = (from) => (u) => roof(from + u) - 0.1;
  const f = kit.side([A, Q0], [B, Q0], -1), sides = [[kit.side([A, Q0], [A, Q1], 1), A], [kit.side([B, Q0], [B, Q1], -1), B]], back = kit.side([A, Q1], [B, Q1], 1), light = [1.55, 45.5, 0.4, 1.05], door = [2.7, 43.4, 0.95, 1.85];
  const opts = { width: 0.17, spread: 0.26 };
  boarded(f, 0, f.len, (u) => low(A + u, Q0), high(A), LARCH, { ...opts, seed: 61 }, [hole(...light)]);
  openGlazing(f, ...light, wood(LARCH, 3));
  fixtureBox(f, "timber", light[0], light[1] + 0.66, 0.075, 0.85, 0.12, 0.05, wood(LARCH, 5));
  // Door of the box: boards on two bars.
  for (const s of [-1, 1]) fixtureBox(f, "timber", door[0] + s * 0.52, door[1], 0.07, 0.09, door[3], 0.05, wood(LARCH, 1));
  for (const h of [-0.6, 0.55]) fixtureBox(f, "timber", door[0], door[1] + h, 0.075, 0.95, 0.11, 0.035, wood(LARCH, 0));
  fixtureBox(f, "iron", door[0] + 0.36, door[1] - 0.05, 0.085, 0.05, 0.14, 0.03, 0x3c3a38);
  for (const [e, p] of sides) { boardWall(e, 0, e.len, (u) => low(p, Q0 + u), () => roof(p) - 0.1, LARCH, { ...opts, seed: 71 + p, back: null }); }
  boardWall(back, 0, back.len, (u) => low(A + u, Q1), high(A), LARCH, { ...opts, seed: 83, back: null });
  // Shelf in front of the loft on short brackets, purlins with rounded ends.
  beam("timber", point(A - 0.45, Q0 - 0.42, shelf), point(B + 0.5, Q0 - 0.42, shelf), 0.7, wood(LARCH, 4), false, 0.13);
  for (let k = 0; k < 5; k++) { const p = mix(A + 0.1, B - 0.1, k / 4); beam("timber", point(p, Q0 + 0.05, shelf - 0.13), point(p, 0.28, shelf - 0.13), 0.1, wood(LARCH, k), false, 0.13); }
  for (const p of [A - 0.35, crest, B + 0.35, A + 0.95, B - 0.95]) beam("timber", point(p, 0.12, roof(p) - 0.21), point(p, D - 0.12, roof(p) - 0.21), 0.14, wood(LARCH, Math.round(p * 3)), false, 0.17);
}

/** Dark cabin of planks on the north yard: two-leaved door on its gable, roof of small grey tiles. */
function brownCabin() {
  const at = (a, b) => [150.62 - 0.19 * a + 0.972 * b, 115.3 + 0.982 * a + 0.235 * b], kit = houseKit(at), point = (a, b, y) => { const [x, z] = at(a, b); return [x, y, z]; }, [L, W] = [3.15, 3.35], crest = W / 2, top = 44.3, roof = (b) => top - 0.4 * Math.abs(b - crest), floor = 41.75;
  const across = (x, z) => 0.972 * (x - 150.62) + 0.235 * (z - 115.3), on = (x, z) => roof(across(x, z)), corners = (list) => list.map((p) => at(...p));
  roofing([[corners([[0, 0], [L, 0], [L, crest], [0, crest]]), on, "tiles", 0x5e5d50], [corners([[0, crest], [L, crest], [L, W], [0, W]]), on, "tiles", 0x5e5d50]], ([x, , z]) => [(x * 0.19 - z * 0.982) / 1.1, across(x, z) / 1.1], { fascia: DARK, timber: 0x6b4a38, gutters: false });
  snowStops((a, b, y) => point(a, b, y), (b) => roof(b), crest, [0.15, L - 0.2], [0.35, 0.75, 1.15, W - 1.15, W - 0.75, W - 0.35]);
  for (const a of [-0.02, L + 0.02]) for (const end of [0, W]) beam("tiles", point(a, end, roof(end)), point(a, crest, top), 0.05, 0x6e6d60, false, 0.13);
  const [a0, a1, b0, b1] = [0.25, L - 0.35, 0.4, W - 0.4], foot = floor - 0.25, sides = [[kit.side([a0, b0], [a1, b0], 1), () => roof(b0) - 0.08], [kit.side([a0, b1], [a1, b1], -1), () => roof(b1) - 0.08], [kit.side([a0, b0], [a0, b1], -1), (u) => roof(b0 + u) - 0.08], [kit.side([a1, b0], [a1, b1], 1), (u) => roof(b0 + u) - 0.08]];
  for (const [i, [e, high]] of sides.entries()) {
    // Planks laid flat, each in its own tone; the gables step in under the roof.
    for (let y = foot, k = 0; y < top; y += 0.135, k++) { let [p, q] = [0, e.len]; while (p < q && high(p) < y + 0.12) p += 0.05; while (q > p && high(q) < y + 0.12) q -= 0.05; if (q - p > 0.1) fixtureBox(e, "timber", (p + q) / 2, y + 0.067, 0, q - p, 0.128, 0.04, wood(DARK, k + i)); }
    for (const u of [0.05, e.len - 0.05]) fixtureBox(e, "timber", u, (foot + high(u)) / 2, 0.03, 0.13, high(u) - foot, 0.06, wood(DARK, 3));
  }
  const g = sides[3][0], m = g.len / 2, warm = color(0x8a5a40).multiplyScalar(1.1);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) fixtureBox(g, "timber", m + s * (0.08 + 0.155 * k), floor + 0.93, 0.045, 0.148, 1.8, 0.03, wood(warm, k + s));
    for (const h of [0.2, 1.1, 1.65]) fixtureBox(g, "iron", m + s * 0.33, floor + h, 0.066, 0.5, 0.045, 0.012, 0x2b2a29);
    fixtureBox(g, "timber", m + s * 0.68, floor + 0.93, 0.045, 0.08, 1.9, 0.05, wood(DARK, 4));
  }
}

export function addDiamondYard() {
  walls();
  rockery();
  rows();
  loftCabin();
  brownCabin();
}
