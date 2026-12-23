// House 6 on the lane, with the car port that BD TOPO counts as building 5: walls, porch and roofs measured on the
// panoramas kfnzgX, V49zEd, AqQRKl, choq6o, _WAslk, GOx3G8 and l6HRuz (October 2024, cameras placed again from the
// corners of the walls) and on the PCRS orthophoto. s runs along the lane, t down the slope, from the north-west corner.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { boardWall, metalRail, plankGuard } from "../facades/helpers.js";
import { beam, box, facadePanel, fixtureBox, groundPolygon, latticeShutters, panelDoor, ribbedDoor, segment, setDoor, windowFrame } from "../primitives.js";
import { signBoard } from "../signBoards.js";

const ALONG = [0.8505, 0.526], DOWN = [-0.526, 0.8505], ORIGIN = [36.2, 113.9];
const place = (s, t) => [ORIGIN[0] + ALONG[0] * s + DOWN[0] * t, ORIGIN[1] + ALONG[1] * s + DOWN[1] * t];
const YAW = -Math.atan2(ALONG[1], ALONG[0]);

const RENDER = 0xbcb1a8, BOARDS = 0x978b80, BAND = { side: 0.17, shade: 0xc4c1b6 };
const RED = 0x6e2222, PANE = 0xb9a3a6, POST = 0x85523a, PLANK = 0x8a5238, CONCRETE = 0x8f8b80;
const LOFT = 38.2, FLOOR = 32.6, DECK = 32.72, WIDTH = 9.03, DEPTH = 8.48, PORCH = 11.4, TERRACE = 11.35;
const carPortRoof = (t) => 35.65 + 0.19 * t, canopy = (s) => 36.15 - 0.38 * (s - WIDTH);

/** Render up to the loft, boards above; the wing keeps boards under its eaves on the lane side only. */
export function porchHouseWalls(e, i) {
  const boards = i === 2 ? 37.9 : i >= 3 && i <= 5 ? 99 : LOFT;
  return [{ to: e.len, bands: boards < 99 ? [[boards, "plaster", RENDER], [99, "timber", BOARDS]] : [[99, "plaster", RENDER]] }];
}

/** Box between two corners of the local frame. */
function block(mat, [s0, s1], [t0, t1], [y0, y1], shade) {
  const [x, z] = place((s0 + s1) / 2, (t0 + t1) / 2);
  box(mat, x, (y0 + y1) / 2, z, s1 - s0, y1 - y0, t1 - t0, YAW, shade);
}
const at = (s, y, t) => { const [x, z] = place(s, t); return [x, y, z]; };
const level = (s, t) => ground(...place(s, t));
/** Vertical face from one point to another, its outside on the left of the way. */
const wall = (from, to) => segment(place(...from), place(...to), 1);

export function addPorchHouse({ edges }) {
  const [north, west, wing, , , , south, east] = edges;
  // `north` runs from the corner of the porch to that of the car port.
  latticeShutters(north, WIDTH - 5.0, 34.95, 0.8, 0.96, RED, PANE, { leaves: 1, columns: 2, rows: 2, band: BAND });
  latticeShutters(north, WIDTH - 5.0, 37.5, 0.7, 0.92, RED, PANE, { leaves: 1, columns: 2, rows: 2, band: BAND });
  windowFrame(north, WIDTH - 4.4, 39.7, 0.55, 0.75, color(0x4b3a30));
  for (const y of [34.15, 37.15]) latticeShutters(west, 2.02, y, 1.3, 1.42, y < 36 ? 0x3f241f : RED, PANE, { columns: 2, rows: 4, band: BAND });
  fixtureBox(west, "paint", 2.3, 32.98, 0.05, 0.46, 0.56, 0.1, 0xa5a294);
  fixtureBox(west, "paint", 2.36, 33.05, 0.105, 0.15, 0.2, 0.012, 0x5c5a52);
  // Wall of the house above the roof of the wing.
  const upper = wall([0, DEPTH], [0, 3.6]);
  facadePanel(upper, "timber", 0, upper.len, 39.35, 39.35, 40.3, 40.3, color(BOARDS));

  ribbedDoor(wing, 3.0, FLOOR, 2.42, 2.5, 0x8f8c6c, { ...BAND, side: 0.13 });
  setDoor(wing, 3.03, 36.5, 1.6, 2.1, 0x85786d);
  // Metal sheets and boards leaning in the corner of the car port.
  for (const [s, w, h, t, shade] of [[-4.75, 0.7, 1.15, 3.42, 0x3f4647], [-5.0, 0.62, 0.9, 3.34, 0x4b5254]]) block("paint", [s - w / 2, s + w / 2], [t, t + 0.03], [FLOOR, FLOOR + h], shade);
  for (const [s, h] of [[-5.45, 1.9], [-5.58, 1.3]]) beam("timber", at(s, FLOOR, 3.2), at(s - 0.05, FLOOR + h, 3.5), 0.12, 0x6f5a49, false, 0.03);

  for (const [t, w, columns] of [[1.74, 1.12, 2], [3.85, 1.0, 1], [6.9, 1.2, 2]]) {
    const u = DEPTH - t;
    latticeShutters(east, u, 37.4, w, 1.18, RED, PANE, { columns, rows: 4, band: { side: 0.12, shade: BAND.shade }, sill: 0xb7b0a4 });
    if (t !== 3.85) latticeShutters(east, u, DECK + 1.5, w, 1.3, RED, PANE, { columns: 2, rows: 4, band: BAND });
  }
  panelDoor(east, DEPTH - 3.72, DECK, 0.98, 2.15, 0x7a4526);

  for (const f of [0.17, 0.5, 0.83]) {
    if (f === 0.5) panelDoor(south, south.len * f, DECK, 1.3, 2.12, 0x6f4029);
    else latticeShutters(south, south.len * f, DECK + 1.5, 1.15, 1.3, RED, PANE, { columns: 2, rows: 4, band: BAND });
    latticeShutters(south, south.len * f, 37.4, 1.05, 1.18, RED, PANE, { columns: 2, rows: 4, band: BAND });
  }
  windowFrame(south, south.len / 2, 39.8, 0.75, 0.85, color(0x4b3a30));
  const cellar = level(3, DEPTH + 0.6);
  setDoor(south, south.len * 0.3, cellar + 0.02, 1.0, 2.05, 0x6b4a36);
  windowFrame(south, south.len * 0.68, cellar + 1.45, 0.8, 0.7, color(0x6b4a36));

  carPort();
  porch();
  leanTo();
  yardStairs();
  flagstones();
}

/** Open on the lane: slab, four posts, rail and sheet on the garden side, gutter pipe on the corner post. */
function carPort() {
  const [x0, x1] = [-5.95, 0];
  block("plaster", [x0, x1], [0.12, 3.6], [FLOOR - 0.2, FLOOR], 0x77736a);
  const side = wall([x0, 3.62], [x0, 0.12]);
  facadePanel(side, "plaster", 0, side.len, level(x0, 3.6) - 0.3, level(x0, 0.1) - 0.3, FLOOR - 0.18, FLOOR - 0.18, color(RENDER));
  for (const [s, t] of [[-0.13, 0.12], [-5.82, 0.12], [-0.12, 3.48], [-5.82, 3.48]]) {
    block("plaster", [s - 0.12, s + 0.12], [t - 0.12, t + 0.12], [FLOOR - 0.25, FLOOR + 0.12], 0xaba79c);
    block("timber", [s - 0.09, s + 0.09], [t - 0.09, t + 0.09], [FLOOR + 0.1, carPortRoof(t) - 0.3], POST);
  }
  for (const t of [0.12, 3.48]) beam("timber", at(-6.1, carPortRoof(t) - 0.24, t), at(-0.02, carPortRoof(t) - 0.24, t), 0.15, POST, false, 0.22);
  for (const s of [-5.82, -3.0, -0.12]) beam("timber", at(s, carPortRoof(-0.85) - 0.19, -0.85), at(s, carPortRoof(3.55) - 0.19, 3.55), 0.12, POST, false, 0.14);
  beam("timber", at(-5.82, 34.75, 0.12), at(-5.15, 35.32, 0.12), 0.1, POST);
  metalRail(side, 0.25, side.len - 0.12, FLOOR - 0.02, -0.05, 0xaaa89f);
  fixtureBox(side, "paint", side.len / 2, FLOOR + 0.5, -0.14, side.len - 0.45, 0.92, 0.025, 0x474a48);
  const pipe = [at(-6.0, 35.36, -1.0), at(-5.98, 35.1, -0.9), at(-5.86, 34.5, -0.04), at(-5.86, level(-5.86, -0.04), -0.04)];
  for (let k = 0; k < 3; k++) beam("zinc", pipe[k], pipe[k + 1], 0.045, 0x9da19b, true);
}

/** Long porch of the east side: plank wall with the entrance on the lane, posts with braces, plank guard; terrace behind. */
function porch() {
  // One slab turns round the house: timber porch, concrete terrace.
  block("plaster", [WIDTH, PORCH], [0.02, DEPTH], [DECK - 0.18, DECK], CONCRETE);
  block("plaster", [0.05, PORCH], [DEPTH, TERRACE], [DECK - 0.18, DECK], CONCRETE);
  const foot = (s, t) => level(s, t) - 0.7, open = 6.2, base = PORCH - 0.06;
  const front = wall([base, 0.02], [base, open]), back = wall([base, open], [WIDTH, open]);
  facadePanel(front, "plaster", 0, front.len, foot(base, 0), foot(base, open), DECK - 0.17, DECK - 0.17, color(RENDER));
  facadePanel(back, "plaster", 0, back.len, foot(base, open), foot(WIDTH, open), DECK - 0.17, DECK - 0.17, color(RENDER));

  const planks = wall([WIDTH, 0], [PORCH + 0.05, 0]), inner = wall([PORCH, 0.05], [WIDTH, 0.05]);
  const roof = (u) => canopy(WIDTH + u) - 0.13;
  boardWall(planks, 0.02, planks.len, () => FLOOR - 0.08, roof, PLANK, { width: 0.17, seed: 4, spread: 0.3, back: null });
  facadePanel(planks, "timber", 0, planks.len, FLOOR - 0.1, FLOOR - 0.1, roof(0), roof(planks.len), color(PLANK).multiplyScalar(0.6));
  facadePanel(inner, "timber", 0, inner.len, DECK, DECK, roof(PORCH - WIDTH), roof(0), color(0x96603f));
  fixtureBox(planks, "timber", planks.len / 2, 35.02, 0.075, planks.len, 0.09, 0.04, PLANK);
  for (const u of [0.06, 1.03]) fixtureBox(planks, "timber", u, (FLOOR + 35) / 2, 0.075, 0.07, 35 - FLOOR, 0.03, PLANK);
  fixtureBox(planks, "iron", 0.94, FLOOR + 1.15, 0.09, 0.05, 0.19, 0.04, 0x4a4038);
  signBoard("number146", planks, 1.02, 35.17, 0.1);
  // Letterbox in the shape of a little house.
  fixtureBox(planks, "timber", 1.85, 34.38, 0.17, 0.3, 0.44, 0.22, 0x4a3024);
  fixtureBox(planks, "iron", 1.85, 34.45, 0.285, 0.2, 0.035, 0.012, 0x22201e);
  for (const [y, w, d] of [[34.62, 0.42, 0.34], [34.66, 0.28, 0.32], [34.7, 0.13, 0.3]]) fixtureBox(planks, "timber", 1.85, y, 0.19, w, 0.042, d, 0x4a3226);

  const top = canopy(PORCH) - 0.13, line = wall([PORCH, 0], [PORCH, 9.4]);
  for (const t of [0.1, 2.87, 5.9, 9.3]) {
    block("timber", [PORCH - 0.09, PORCH + 0.09], [t - 0.09, t + 0.09], [DECK, top - 0.18], POST);
    for (const s of [-1, 1]) {
      if (t + s * 0.6 > 0 && t + s * 0.6 < 9.4) beam("timber", at(PORCH, top - 0.75, t), at(PORCH, top - 0.17, t + s * 0.58), 0.09, POST);
    }
  }
  beam("timber", at(PORCH, top - 0.09, -0.6), at(PORCH, top - 0.09, 9.4), 0.15, POST, false, 0.18);
  plankGuard(line, 0.2, 9.3, DECK - 0.04, 0.1, PLANK, { height: 0.95, width: 0.15, pitch: 0.175, seed: 2 });

  const edge = wall([PORCH - 0.08, TERRACE - 0.08], [0.1, TERRACE - 0.08]), end = wall([PORCH - 0.08, 9.4], [PORCH - 0.08, TERRACE - 0.08]);
  metalRail(edge, 0, edge.len, DECK, 0, 0x4a4a48);
  metalRail(end, 0, end.len, DECK, 0, 0x4a4a48);
  for (const s of [0.3, 3.0, 5.8, 8.6, 11.15]) block("plaster", [s - 0.12, s + 0.12], [TERRACE - 0.32, TERRACE - 0.08], [level(s, TERRACE) - 0.3, DECK - 0.17], CONCRETE);
}

/** Low lean-to against the wing: rendered walls, door on the garden. */
function leanTo() {
  const [w, e, n, s] = [-6.97, -2.0, 10.9, 14.7], roof = (t) => 30.36 - 0.17 * (t - 10.93) - 0.13;
  for (const [a, b] of [[[w, s], [w, n]], [[e, s], [w, s]], [[e, n], [e, s]]]) {
    const side = wall(a, b);
    facadePanel(side, "plaster", 0, side.len, level(...a) - 0.3, level(...b) - 0.3, roof(a[1]), roof(b[1]), color(RENDER));
    if (a[0] !== b[0]) setDoor(side, side.len * 0.4, level(-4.4, s + 0.3), 0.9, Math.min(1.9, roof(s) - level(-4.4, s + 0.3) - 0.12), 0x7b6350);
  }
}

/** Concrete steps along the foot of the porch, from the lane down to the yard, wooden handrail on the outside. */
function yardStairs() {
  const top = FLOOR - 0.06, bottom = 29.95, from = 0.35, count = 15, tread = 0.3, s0 = PORCH + 0.08, s1 = s0 + 1.1;
  block("plaster", [s0 - 0.1, s1 + 0.15], [-0.85, from], [top - 0.3, top], CONCRETE);
  for (let k = 1; k < count; k++) {
    const t = from + tread * (k - 1), y = mix(top, bottom, k / count);
    block("plaster", [s0, s1], [t, t + tread + 0.02], [y - 0.2, y], CONCRETE);
  }
  // Rendered cheek under the steps.
  const end = from + tread * (count - 1), cheek = wall([s1 - 0.03, from], [s1 - 0.03, end]);
  facadePanel(cheek, "plaster", 0, cheek.len, top - 0.9, bottom - 0.7, top - 0.2, bottom - 0.03, color(CONCRETE));
  const rail = (t) => mix(top, bottom, (t - from) / (tread * count)) + 0.88;
  for (const t of [from + 0.1, from + 2.1, end - 0.1]) beam("iron", at(s1 - 0.05, rail(t) - 1.1, t), at(s1 - 0.05, rail(t), t), 0.022, 0x6b3a30, true);
  beam("timber", at(s1 - 0.05, rail(from - 0.2), from - 0.2), at(s1 - 0.05, rail(end + 0.1), end + 0.1), 0.09, 0xa5794f, false, 0.05);
}

/** Dark slate flags in a pale joint along the wall on the lane. */
function flagstones() {
  const { batches } = getBuildingContext(), rows = [-0.84, -0.57, -0.3, -0.03], count = 27, length = PORCH;
  const shift = (i, j) => 0.055 * Math.sin(i * 12.9 + j * 7.3);
  const lay = (points, batch, shade, lift) => groundPolygon(points.map(([s, d]) => place(s, d)), batch, shade, lift);
  lay([[0, rows[0]], [length, rows[0]], [length, 0], [0, 0]], batches.plaster, color(0x8a877e), 0.03);
  for (let j = 0; j < 3; j++) {
    const [t0, t1] = [rows[j] + 0.012, rows[j + 1] - 0.012], step = length / count;
    for (let i = 0; i < count; i++) {
      const a = i ? step * i + shift(i, j) : 0, b = i < count - 1 ? step * (i + 1) + shift(i + 1, j) : length, lean = shift(i, j + 5) * 0.5;
      const tone = color(0x8b9093).multiplyScalar(0.8 + 0.45 * (((i * 7 + j * 5) % 9) / 8));
      lay([[a + 0.014 + (i ? lean : 0), t0], [b - 0.014, t0], [b - 0.014, t1], [a + 0.014, t1]], batches.rock, tone, 0.042);
    }
  }
}
