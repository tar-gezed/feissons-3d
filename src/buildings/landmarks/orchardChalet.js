// Chalet of the orchard, 134 on the plan: larch boards laid flat between posts on a white base, ribbed brown sheets. Elevations
// rectified from the panoramas 0O6tLN, 8oNLYp, wOhI7n, iupHTK and J7e8LR (October 2024), set on the LiDAR roof; terrace, garage,
// panels and drive from DJI_0118 and the Savoie PCRS. The north and west sides, seen by no photograph, follow the others.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FRONT_SLEEPERS, LANE_SLEEPERS, MOUTH_SLEEPERS } from "../../world/orchardYard.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { houseKit, roofing } from "../houseKit.js";
import { ball, beam, facadePanel, fixtureBox, gutterEdge, openGlazing, paneWindow, rectEdge, segment, setDoor } from "../primitives.js";
import { roofStack, solarPanels } from "../roofFittings.js";
import { sleeperWall } from "../sleepers.js";
import { thuja } from "../thuja.js";
import { deck, guard } from "./timberDecks.js";

/** u along the front from its west end, v from the back to the front. */
const plan = (u, v) => [-55.63 + 0.99836 * u + 0.0572 * v, 129.01 - 0.0572 * u + 0.99836 * v];
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const west = (x, z) => 30.71882 + 0.40396 * (x + 52) - 0.01973 * (z - 133), east = (x, z) => 30.74707 - 0.39849 * (x + 52) + 0.01931 * (z - 133);
const ridge = (z) => [-52 + (0.02825 + 0.03904 * (z - 133)) / 0.80245, z];
const roof = (u, v) => { const [x, z] = plan(u, v); return Math.min(west(x, z), east(x, z)); };

const WIDE = 8.2, DEEP = 7.6, CREST = 3.44, BASE = 24.35, FLOOR = 24.46;
const WHITE = 0xe6e1d5, BOARDS = 0xb2644a, POST = 0xf0a078, UPRIGHT = 0xe0906a, BEAM = 0x9c5a42, SHUTTER = 0xd9875f, FRAME = 0x9a5d43, SHEET = 0x7d6c5e, SOFFIT = 0x9a6a50;
const lying = [99, "timber", BOARDS, true], base = [BASE, "plaster", WHITE];

function roofs() {
  const [nw, ne, sw, se] = [[-58.46, 127.97], [-45.71, 127.35], [-58.23, 138.06], [-45.49, 137.52]], [n, s] = [ridge(127.65), ridge(137.79)];
  const uv = ([x, , z]) => [z / 1.6, x / 1.6];
  roofing([[[nw, n, s, sw], west, "tiles", SHEET], [[n, ne, se, s], east, "tiles", SHEET]], uv, { fascia: 0x6d5a4c, timber: SOFFIT });
  roofStack([-49.0, 135.4], 28.9, 30.62, 0.72, 0.06, 0xe4dfd3);
  roofStack([-50.7, 128.85], 29.6, 30.75, 0.46, 0.06, 0xd8d3c8);
  // Purlins carrying the verge over the front, braced where the roof covers the terrace.
  for (const u of [-2.55, 0.12, CREST, 6.4, WIDE - 0.1]) {
    const y = roof(u, 8) - 0.25;
    beam("timber", at(u, DEEP - 0.1, y), at(u, 8.72, y), 0.17, POST, false, 0.2);
    if (u === 0.12 || u === CREST) beam("timber", at(u, DEEP + 0.04, y - 0.72), at(u, 8.4, y - 0.12), 0.12, POST);
  }
}

/** Front towards the road: posts and two beams over flat boards, tall window under the slope at the east end. */
function front(wall) {
  const upright = [99, "timber", UPRIGHT], e = wall([0, DEEP], [WIDE, DEEP], -1, roof, [
    [1.62, [base, lying]], [4.85, [base, [29.12, "timber", BOARDS, true], upright]], [6.5, [base, [27.68, "timber", BOARDS, true], upright]],
    [6.7, [base, lying]], [7.9, [base, [25.36, "timber", BOARDS, true], [99, null]]], [99, [base, lying]],
  ], { ridge: CREST });
  const post = (u, y0, y1) => fixtureBox(e, "timber", u, (y0 + y1) / 2, 0.035, 0.2, y1 - y0, 0.09, POST);
  for (const [u, y0, y1] of [[0.12, BASE, 29.3], [1.62, BASE, 29.12], [3.25, 26.86, 29.12], [4.85, BASE, 29.12], [6.5, BASE, 28.1], [8.08, BASE, 27.6]]) post(u, y0, y1);
  for (const y of [26.78, 27.68]) beam("timber", e.at(-0.05, y, 0.12), e.at(6.62, y, 0.12), 0.18, BEAM, false, 0.17);
  beam("timber", e.at(6.3, 25.24, 0.1), e.at(WIDE + 0.05, 25.24, 0.1), 0.17, BEAM, false, 0.15);
  // Tall window, its head cut along the slope of the roof.
  const [u0, u1, foot, left, right] = [6.7, 7.9, 25.36, 27.98, 27.5], { glass } = getBuildingContext().batches, head = (u) => mix(left, right, (u - u0) / (u1 - u0));
  const flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0, pane = [e.at(u0, foot, -0.07), e.at(u1, foot, -0.07), e.at(u1, right, -0.07), e.at(u0, left, -0.07)], uv = [[2, 2], [3, 2], [3, 3], [2, 3]]; // past 1: no net curtains
  glass.quad(...(flip ? pane.reverse() : pane), color(0x4b5762), flip ? uv.reverse() : uv);
  facadePanel(e, "timber", u0, u1, left, right, roof(u0, DEEP) - 0.05, roof(u1, DEEP) - 0.05, color(UPRIGHT));
  for (const [a, b] of [[[u0, foot], [u0, left]], [[u1, foot], [u1, right]], [[u0, foot + 0.03], [u1, foot + 0.03]], [[u0, left], [u1, head(u1)]]]) beam("timber", e.at(a[0], a[1], -0.02), e.at(b[0], b[1], -0.02), 0.09, FRAME, false, 0.2);
  paneWindow(e, 0.93, 28.38, 1.1, 1.14, { columns: 1, frame: POST, pane: 0xbdb8ab });
  closedShutters(e, 2.72, 28.36, 0.78, 1.08, SHUTTER, { leaves: 1 });
  closedShutters(e, 3.78, 28.36, 0.78, 1.08, SHUTTER, { leaves: 1 });
  paneWindow(e, 0.9, 25.86, 1.12, 1.1, { columns: 1, frame: FRAME, pane: 0x4c5862 });
  paneWindow(e, 3.25, FLOOR + 1.0, 2.7, 1.98, { columns: 2, frame: FRAME, pane: 0x4c5862 });
  fixtureBox(e, "paint", 2.5, 26.6, 0.06, 0.3, 0.1, 0.1, 0xe6e3da);
  for (const [u, w] of [[1.5, 1.0], [4.2, 0.55]]) paneWindow(e, u, 23.86, w, 0.32, { columns: 1, frame: FRAME, pane: 0x2c2a28 });
}

/** East side on the drive, with the garage under the floor; back and west side towards the bank. */
function sides(wall) {
  const e = wall([WIDE, 0], [WIDE, DEEP], 1, roof, [[3.5, [[25.2, "plaster", WHITE], lying]], [99, [[24.42, "plaster", WHITE], lying]]]);
  fixtureBox(e, "timber", 3.5, 26.36, 0.035, 0.2, 2.28, 0.09, POST);
  openGlazing(e, 5.48, 26.0, 1.1, 0.95, FRAME);
  openShutters(e, 4.86, 6.1, 25.48, 26.54, SHUTTER, { gap: 0.03 });
  closedShutters(e, 1.95, 26.0, 1.5, 1.0, SHUTTER);
  // Sectional door of the garage, small door of the cellar beside it with its shutter folded back (photograph 4 of Christmas 2026).
  const sill = (u) => { const [x, , z] = e.at(u, 0, 0.3); return ground(x, z) + 0.02; }, foot = sill(5.24), step = sill(2.84);
  setDoor(e, 5.24, foot, 2.94, 23.97 - foot, color(0x7c4c34));
  setDoor(e, 2.84, step, 0.96, 23.92 - step, color(0x7a4a34));
  const back = wall([0, 0], [WIDE, 0], 1, roof, [[99, [[24.75, "plaster", WHITE], lying]]], { ridge: CREST + 0.05 });
  for (const [u, w] of [[2.0, 1.0], [5.4, 0.7]]) openGlazing(back, u, 26.0, w, 0.95, FRAME);
  const side = wall([0, 0], [0, DEEP], -1, roof, [[99, [[FLOOR, "plaster", WHITE], lying]]]);
  openGlazing(side, 1.6, FLOOR + 1.06, 1.5, 1.96, FRAME, true);
  openGlazing(side, 6.1, FLOOR + 1.06, 0.95, 1.96, FRAME, true);
}

const OUT = 8.92, LEFT = -2.55, RIGHT = 5.15;

/** Terrace round the south-west corner, landing and lower deck on the bank. */
function terraces() {
  const tone = 0xcdb394, rail = 0xa57a62, edge = (points, level) => {
    for (let k = 1; k < points.length; k++) {
      const [[a, b], [c, d]] = [points[k - 1], points[k]], run = Math.hypot(c - a, d - b), n = Math.max(1, Math.round(run / 1.75));
      guard(at(a, b, level), at(c, d, level), rail, { width: 0.075, step: 0.18 });
      for (let i = 0; i <= n; i++) { const [x, , z] = at(mix(a, c, i / n), mix(b, d, i / n), 0); beam("timber", [x, level - 0.3, z], [x, level + 0.98, z], 0.1, 0xc9b49a); }
    }
  };
  deck(at, [LEFT, RIGHT], [DEEP + 0.02, OUT], FLOOR, tone);
  deck(at, [LEFT, -0.02], [4.95, DEEP + 0.02], FLOOR, tone);
  edge([[LEFT + 0.05, 5.0], [LEFT + 0.05, OUT - 0.05], [RIGHT - 0.05, OUT - 0.05], [RIGHT - 0.05, DEEP + 0.08]], FLOOR);
  for (const v of [OUT - 0.08, 5.05]) { const [x, , z] = at(LEFT + 0.05, v, 0); beam("timber", [x, ground(x, z) - 0.1, z], [x, roof(LEFT, v) - 0.2, z], 0.16, POST); }
  // Along the front, the terrace hangs on struts from the foot of the wall.
  for (const u of [0.35, 2.7, RIGHT - 0.15]) beam("timber", at(u, DEEP - 0.02, 23.35), at(u, OUT - 0.15, FLOOR - 0.2), 0.14, POST);
  // Stone landing between the terrace and the deck laid on the bank.
  const [p, q] = [segment(plan(LEFT, 4.95), plan(-1.0, 4.95), 1), segment(plan(-4.45, 2.92), plan(-0.03, 2.92), 1)];
  fixtureBox(p, "stone", p.len / 2, FLOOR - 0.55, p.normal[1] > 0 ? -1.0 : 1.0, p.len, 1.1, 2.02, 0xb6ae9e);
  deck(at, [-4.45, -0.03], [-1.0, 2.92], FLOOR + 0.02, tone);
  const low = (e, u) => { const [x, , z] = e.at(u, 0); return ground(x, z) - 0.25; };
  for (const e of [p.normal[1] > 0 ? q : segment(plan(-4.45, 2.92), plan(-0.03, 2.92), -1), segment(plan(-4.45, -1), plan(-4.45, 2.92), -1), segment(plan(-4.45, -1), plan(-0.03, -1), 1)]) {
    facadePanel(e, "stone", 0, e.len, low(e, 0), low(e, e.len), FLOOR - 0.04, FLOOR - 0.04, color(0xa7a096), -0.06);
  }
  edge([[-4.4, -0.95], [-4.4, 2.87], [LEFT - 0.15, 2.87]], FLOOR + 0.02);
}

/** Low garage of two bays at the head of the drive, dark red doors between pale posts. */
function garage() {
  const height = (x, z) => 25.52 + 0.013 * (x + 44.52) - 0.52 * Math.abs(z - (128.24 - 0.037 * (x + 44.52)));
  const [a, b, c, d] = [[-44.6, 127.26], [-36.43, 126.96], [-36.29, 129.26], [-44.45, 129.6]], [p, q] = [[-44.52, 128.24], [-36.35, 127.94]];
  roofing([[[a, b, q, p], height, "tiles", 0x94887c], [[p, q, c, d], height, "tiles", 0x94887c]], ([x, , z]) => [x / 1.6, z / 1.6], { fascia: 0x6b4a3e, timber: SOFFIT, gutters: false });
  gutterEdge(d, c, height, 0x8b817d);
  const shell = [[-44.38, 128.23], [-44.43, 127.48], [-36.66, 127.17], [-36.6, 127.96], [-36.53, 129.05], [-44.31, 129.39]], floor = 22.03;
  for (let i = 0; i < shell.length; i++) {
    const [s, t] = [shell[i], shell[(i + 1) % shell.length]];
    if (i !== 4) facadePanel(segment(s, t, 1), "timber", 0, Math.hypot(t[0] - s[0], t[1] - s[1]), Math.min(ground(...s), floor) - 0.12, Math.min(ground(...t), floor) - 0.12, height(...s) - 0.065, height(...t) - 0.065, color(0x9b7a66));
  }
  const e = segment(shell[5], shell[4], -1), top = (u) => { const [x, , z] = e.at(u, 0); return height(x, z) - 0.065; }, foot = (u) => { const [x, , z] = e.at(u, 0, 0.3); return ground(x, z); };
  facadePanel(e, "timber", 0, e.len, floor - 0.3, floor - 0.3, top(0), top(e.len), color(0x8f4a3a));
  for (const u of [2.15, 5.65]) setDoor(e, u, foot(u) + 0.02, 3.0, 2.12, color(0xa04a3a));
  for (const u of [0.32, 3.9, e.len - 0.32]) fixtureBox(e, "plaster", u, (foot(u) + top(u)) / 2 - 0.1, 0.1, 0.26, top(u) - foot(u) + 0.1, 0.22, 0xe0d8c8);
}

/** Lawns held by old sleepers (world/orchardYard.js), shallow steps of the garden, clipped shrubs, solar panels on the bank. */
function garden() {
  for (const [i, line] of [LANE_SLEEPERS, MOUTH_SLEEPERS, FRONT_SLEEPERS].entries()) sleeperWall(line, { seed: i + 1 });
  for (const [x, z, w, turn] of [[-60.62, 147.12, 4.12, -0.12], [-60.56, 145.62, 4.23, -0.14], [-60.3, 144.05, 4.23, -0.16]]) {
    const e = rectEdge(x, z, w, turn);
    for (let j = 0; j < 8; j++) {
      const u = ((j + 0.5) * w) / 8, [a, , b] = e.at(u, 0), y = ground(a, b - 0.22) + 0.052;
      fixtureBox(e, "stone", u, y - 0.151, 0, w / 8 + 0.006, 0.302, 0.54, 0xcdc0aa);
      fixtureBox(e, "stone", u, y + 0.013, 0, w / 8 + 0.007, 0.05, 0.58, 0xd3c7b1);
    }
  }
  // Clipped island in the bend of the drive, copper beech and box at its mouth, round beech beside the steps, tall one behind the sleepers.
  for (const [x, z, r, h, shade] of [[-51.5, 145.5, 1.65, 1.65, 0x6f6d3a], [-41.3, 150.3, 0.8, 1.3, 0x4c2832], [-46.0, 148.35, 0.62, 1.1, 0x3f5230], [-63.9, 145.1, 1.2, 2, 0x6e4a2a], [-65.4, 150.7, 1.15, 2.1, 0x8a6a34]]) ball("hedge", x, ground(x, z) + h * 0.3, z, r, h * 0.7, r, 0, shade);
  // Yew and browned thuja between the steps and the terrace.
  thuja([-60.3, 141.7], 5.3, 1.6, { seed: 41, tip: 0.45, tones: [0x56632a, 0x4a5824, 0x626c2e, 0x445020] });
  thuja([-61.4, 139.4], 3.9, 0.85, { seed: 42, tip: 0.6, tones: [0x5e6a2c, 0x526026, 0x6a7230, 0x4c5824] });
  thuja([-62, 136.8], 5.8, 1.25, { seed: 43, tip: 0.5, tones: [0x74502e, 0x65452a, 0x7e5a34, 0x5a5028] });
  // Two rows of panels leaning on a low frame at the foot of the front.
  const level = ground(-52, 138.6), panel = (u, v, lift) => at(1.55 + u, DEEP + 1.45 + v * 0.8, level + 0.95 - v * 0.6 + lift * 0.8);
  solarPanels(panel, 4, 1, [1.0, 1.1], { cell: 0x2b3b5a, frame: 0x8f979c });
  for (const u of [0.1, 2.0, 3.88]) for (const [v, h] of [[0.05, 0.98], [1.02, 0.42]]) { const [x, , z] = panel(u, v, 0); beam("iron", [x, ground(x, z) - 0.1, z], [x, level + h, z], 0.045, 0x8c9397); }
}

export function addOrchardChalet() {
  const { wall } = houseKit(plan);
  roofs();
  front(wall);
  sides(wall);
  terraces();
  garage();
  garden();
}
