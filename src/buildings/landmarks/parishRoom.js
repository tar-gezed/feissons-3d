// Parish room by the road (35), a low white house under corrugated iron. Roof fitted on the IGN LiDAR HD, front solved on
// qesK60, 2OGQcn, hBUe91 and p-w0as (October 2024). Frame: u along the front from the west eave, v out to the road.
import { color, noise, smooth } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { all, houseKit } from "../houseKit.js";
import { beam, box, chimneyHead, fixtureBox, paneWindow, plank, setWindow } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets } from "../rustySheets.js";
import { signBoard } from "../signBoards.js";
import { NET_PANE } from "../../world/paneViews.js";

const [WEST, EAST, BACK] = [0.6, 11.2, -5.15], RIDGE = 7.55, TOP = 64.73, OAK = 0x7d5238, WOOD = 0x7b5a45;
const plan = (u, v) => [77.35 + 0.9905 * u - 0.1375 * v, -0.6 + 0.1375 * u + 0.9905 * v];
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const roof = (u) => TOP - (u < RIDGE ? 0.372 * (RIDGE - u) : 0.382 * (u - RIDGE));

export function addParishRoom() {
  const { wall } = houseKit(plan), white = all([99, "plaster", 0xe4e1d9]), height = (u) => roof(u);
  const e = wall([WEST, 0], [EAST, 0], -1, height, white, { ridge: RIDGE });
  const west = wall([WEST, BACK], [WEST, 0], -1, height, white);
  wall([EAST, BACK], [EAST, 0], 1, height, white);
  wall([WEST, BACK], [EAST, BACK], 1, height, white, { ridge: RIDGE });
  covering();
  front(e, (u) => u - WEST);
  // Meter box of the lane side, on its two tubes.
  fixtureBox(west, "paint", west.len - 1.55, 61.1, 0.09, 0.62, 0.42, 0.18, 0xb3aa94);
  for (const s of [-0.14, 0.02]) beam("paint", west.at(west.len - 1.55 + s, 60.9, 0.06), west.at(west.len - 1.55 + s, ground(...plan(WEST, -1.5)) - 0.05, 0.06), 0.025, 0x9b9484, true);
}

function covering() {
  // Corrugated sheets once painted light grey, rust in streaks down the waves and below the nails, rows of small snow hooks (p-w0as, PCRS).
  const { timber } = getBuildingContext().batches, long = 0.85 - BACK;
  for (const [side, eave] of [[-1, -0.05], [1, 11.75]]) {
    const run = Math.abs(eave - RIDGE), slope = (d, t, h) => { const u = RIDGE + side * d; return at(u, BACK - 0.4 + t, roof(u) + h); };
    const bare = (d, t) => {
      const streak = noise(Math.floor(t / 0.076) * 1.7 + side), band = Math.floor(d / 1.02 + 0.5 * noise(Math.floor(t / 0.45) * 3.3)), along = d / 1.02 + 0.5 * noise(Math.floor(t / 0.45) * 3.3) - band;
      const heavy = noise(band * 5.7 + Math.floor(t / 0.45) * 2.9 + side) > 0.3 ? smooth(0.2, 0.75, streak) * smooth(0, 0.12, along) * smooth(1, 0.55, along) : 0;
      return 1 - 0.85 * heavy - 0.1 * streak;
    };
    rustySheets(slope, run, long, { seed: 35 + side, bare, zinc: 0x8b8f8d });
    timber.quad(...skyward([slope(0.03, 0.03, -0.045), slope(0.03, long - 0.03, -0.045), slope(run - 0.03, long - 0.03, -0.045), slope(run - 0.03, 0.03, -0.045)]).reverse(), color(0x8a6a50), [[0, 0], [long, 0], [long, run], [0, run]]);
    // Galvanised verge over the last rafter, which shows brown below it.
    for (const t of [0, long]) {
      plank("paint", slope(-0.01, t, -0.01), slope(run, t, -0.01), 0.02, 0.17, 0x545c5e);
      const inward = t ? -0.045 : 0.045;
      plank("timber", slope(0, t + inward, -0.115), slope(run - 0.02, t + inward, -0.115), 0.06, 0.13, 0x6f4a34);
    }
    for (let row = 0; row < Math.floor(run / 0.95); row++) for (let k = 0; k < 6; k++) {
      const p = slope(run - 0.35 - row * 0.95, 0.5 + k * 1.02 + (row % 2) * 0.5, 0.03);
      if (0.5 + k * 1.02 + (row % 2) * 0.5 < long - 0.1) box("paint", ...p, 0.05, 0.06, 0.075, -0.138, 0x4d5552);
    }
  }
  for (const side of [-1, 1]) plank("paint", at(RIDGE + side * 0.1, BACK - 0.4, roof(RIDGE + side * 0.1) + 0.03), at(RIDGE + side * 0.1, 0.45, roof(RIDGE + side * 0.1) + 0.03), 0.21, 0.012, 0x858a88);
  // Purlins, clear of the small window (hBUe91, qesK60).
  for (const u of [0.72, 2.32, 4.75, RIDGE, 9.4, 11]) plank("timber", at(u, -0.1, roof(u) - (u === RIDGE ? 0.37 : 0.28)), at(u, 0.36, roof(u) - (u === RIDGE ? 0.37 : 0.28)), 0.17, 0.2, 0x7a4f37);
  const [x, y, z] = at(10.05, -4.65, roof(10.05));
  box("plaster", x, y + 0.6, z, 0.46, 1.7, 0.46, -0.138, 0xbcb09c);
  chimneyHead(x, y + 1.78, z, 0.46, -0.138, 0xb3a894);
  // Gutters, and their pipes at the corners of the front.
  for (const [side, u, corner] of [[-1, -0.05, WEST], [1, 11.75, EAST]]) {
    const eave = roof(u) - 0.07, wallSide = corner + side * 0.06, foot = ground(...plan(wallSide, -0.1)) - 0.05, tone = 0xa4acad;
    beam("zinc", at(u + side * 0.05, BACK - 0.35, eave), at(u + side * 0.05, 0.42, eave), 0.06, tone, true);
    const line = [[u + side * 0.03, -0.1, eave - 0.05], [u, -0.1, eave - 0.14], [wallSide, -0.1, eave - 0.36], [wallSide, -0.1, foot]];
    for (let k = 1; k < line.length; k++) beam("zinc", at(...line[k - 1]), at(...line[k]), 0.04, tone, true);
  }
}

/** One leaf, two rows alike: boards in the middle, a small and a long panel on each side, rails bleached by the weather (hBUe91). */
function oldDoor(e, u, sill, w, h) {
  const front = 0.06, RED = 0x8a4a30, DARK = 0x55352a, BLEACHED = 0x9a8270, half = (h - 0.36) / 2;
  setWindow(e, u, sill + h / 2, w, h, 0, front, [() => {
    const put = (x, y, wide, tall, d, shade) => fixtureBox(e, "timber", u + x, sill + y, d, wide, tall, 0.035, shade);
    put(0, h / 2, w, h, front - 0.06, DARK);
    for (const s of [-1, 1]) put(s * (w / 2 - 0.045), h / 2, 0.09, h, front - 0.012, DARK);
    for (const [y, tall] of [[0.05, 0.1], [h / 2 - 0.045, 0.085], [h / 2 + 0.045, 0.085], [h - 0.045, 0.09]]) put(0, y, w - 0.18, tall, front - 0.018, BLEACHED);
    for (const foot of [0.1, h / 2 + 0.09]) {
      const y = foot + half / 2;
      for (const s of [-1, 1]) {
        put(s * 0.165, y, 0.07, half, front - 0.02, DARK);
        put(s * 0.065, y, 0.125, half, front - 0.034, RED);
        put(s * 0.265, foot + half * 0.55, 0.13, 0.085, front - 0.022, BLEACHED);
        put(s * 0.265, foot + half * 0.23, 0.13, half * 0.46, front - 0.038, RED);
        put(s * 0.265, foot + half * 0.82, 0.13, half * 0.36, front - 0.038, RED);
      }
    }
    // Lining of the opening, from the leaf out to the frame on the wall.
    for (const s of [-1, 1]) fixtureBox(e, "timber", u + s * (w / 2 - 0.011), sill + h / 2, front + 0.03, 0.022, h, 0.14, DARK);
    fixtureBox(e, "timber", u, sill + h - 0.011, front + 0.03, w - 0.044, 0.022, 0.14, DARK);
    fixtureBox(e, "iron", u + w / 2 - 0.05, sill + 0.98, front + 0.009, 0.035, 0.24, 0.008, 0xa9aaa6);
    fixtureBox(e, "iron", u + w / 2 - 0.1, sill + 1.03, front + 0.04, 0.12, 0.018, 0.018, 0x3f3d3a);
  }, null]);
}

function front(e, s) {
  for (const [u, y, w, h, columns] of [[1.51, 61.9, 0.4, 0.5, 2], [3.92, 62.03, 1.12, 1.04, 2], [7.94, 62.02, 1.2, 1.04, 2]]) {
    const small = w < 0.5;
    paneWindow(e, s(u), y, w, h, { columns, frame: OAK, pane: small ? 0x6b6f70 : NET_PANE, ...(small ? { bar: 0.04, parted: true } : { sill: 0xd4d1c8 }) });
    fixtureBox(e, "timber", s(u), y + h * 0.14, 0.035, w - 0.06, small ? 0.018 : 0.045, 0.05, OAK);
  }
  // Full wooden door over its whitewashed step, the name of the room burnt in a slab of wood above it.
  const sill = 60.6, high = 1.86, low = ground(...plan(5.4, 0.4)) - 0.12;
  oldDoor(e, s(5.49), sill, 0.84, high);
  for (const t of [-1, 1]) fixtureBox(e, "timber", s(5.49) + t * 0.46, sill + high / 2, 0.02, 0.07, high + 0.06, 0.06, 0x6b4735);
  fixtureBox(e, "timber", s(5.49), sill + high + 0.03, 0.02, 0.99, 0.07, 0.06, 0x6b4735);
  box("stone", ...e.at(s(5.4), (sill - 0.02 + low) / 2, 0.24), 1.55, sill - 0.02 - low, 0.48, e.yaw, 0xd9d5ca);
  signBoard("salleParoissiale", e, s(5.49), 62.79, 0.03, { thick: 0.045 });
  signBoard("rueAncienFour", e, s(10.6), 62.93, 0.014, { thick: 0.012 });
  // Notice case under its little gable roof.
  const n = s(6.57), y = 61.99;
  fixtureBox(e, "timber", n, y, 0.05, 0.6, 0.5, 0.09, 0x80543c);
  fixtureBox(e, "timber", n, y, 0.1, 0.52, 0.42, 0.012, 0x5f3c2b);
  fixtureBox(e, "paint", n - 0.1, y + 0.02, 0.108, 0.2, 0.3, 0.004, 0xc9cac6);
  for (const [dx, dy, shade] of [[-0.14, 0.09, 0x4c6f9e], [-0.05, 0.09, 0x9e5a4c], [-0.1, -0.06, 0x5b7f58]]) fixtureBox(e, "paint", n + dx, y + dy, 0.111, 0.07, 0.07, 0.003, shade);
  for (const t of [-1, 1]) {
    plank("timber", e.at(n - t * 0.012, y + 0.43, 0.1), e.at(n + t * 0.41, y + 0.25, 0.1), 0.24, 0.028, WOOD);
    fixtureBox(e, "timber", n + t * 0.27, y + 0.25, 0.06, 0.04, 0.1, 0.12, WOOD);
  }
  // Long bench: a thick plank on two trestles.
  const seat = ground(...plan(7.6, 0.45)), place = (u, d, h) => e.at(s(u), seat + h, d);
  plank("timber", place(6.55, 0.42, 0.47), place(8.63, 0.42, 0.47), 0.36, 0.07, 0xa8855f);
  for (const u of [6.85, 8.33]) {
    for (const d of [0.3, 0.54]) beam("timber", place(u, d, -0.06), place(u, d, 0.435), 0.08, 0x8f6f4e);
    beam("timber", place(u, 0.26, 0.39), place(u, 0.58, 0.39), 0.07, color(0x8f6f4e));
  }
  beam("timber", place(6.85, 0.42, 0.25), place(8.33, 0.42, 0.25), 0.07, 0x8f6f4e);
}
