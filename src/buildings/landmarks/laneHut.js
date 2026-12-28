// Hut 37 beside the lower lane of Le Villard: a garage of boards on posts, honey under the eaves and black at the foot on the north, brown red on the south, its
// timber frame bare in the gable, dark ribbed sheets. Panoramas rkezi01G, QzTm5t3K (lane), yOwysKYK, z9s3lGSc (south), Sh1AwQkx (north), October 2024, solved
// together on the IGN LiDAR and the Savoie PCRS. What is kept in it, the basket, the letter box and the cars are left out; the back is drawn by logic.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { HUT_FLOOR as FLOOR, laneHutAt } from "../../world/laneHut.js";
import { weathered, worn } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { planSides } from "../planSides.js";
import { beam, plank } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { PAN, sheetRib, snowStop } from "../steelSheets.js";

const P = 5.65, Q = 6.23, RIDGE = 3, FRONT = -0.58, BACK = 6.08, LOW = -0.64, HIGH = 6.64;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const HONEY = tone(0xcc8628, 1.75), AMBER = tone(0xb0661e, 1.65), BLACK = tone(0x453c34, 1.35), SILVER = tone(0x9a9080, 1.6), RED = tone(0x86390f, 1.2), FRAME = tone(0x4c372a, 1.35), POST = tone(0x6a4630, 1.4), OLD = tone(0x978668, 1.5);
const SHEET = 0x42484c, RIB = 0x4c5358, EDGE = 0x3e4448, GUTTER = 0x68706f;
const roof = (q) => -22.66 - 0.468 * Math.abs(q - RIDGE), under = (q) => roof(q) - 0.13;
const at = (p, q, y) => { const [x, z] = laneHutAt(p, q); return [x, y, z]; }, soil = (p, q) => ground(...laneHutAt(p, q)), f = planSides(laneHutAt, { across: [0, P], along: [0, Q] });
const door = { a: 1.98, b: 4.65, y0: FLOOR, y1: -24.84 }, side = { a: 0.9, b: 1.8, y0: -27.1, y1: -25.03 };

/** Boards of honey larch, blackened by the damp as far as `damp(t)` above their foot. */
const honey = (s, a, b, low, high, damp, holes = [], foul = BLACK) => weathered(s, a, b, low, high, (k, t) => {
  const own = noise(k * 4.7 + a), fresh = HONEY.clone().lerp(AMBER, noise(k * 2.9 + b)).multiplyScalar(0.84 + 0.3 * own), foot = typeof low === "function" ? low(t) : low, h = damp(t) * (0.7 + 0.6 * noise(k * 7.1 + a));
  const dull = foul.clone().multiplyScalar(0.8 + 0.4 * own);
  return h ? { shade: (y) => dull.clone().lerp(fresh, Math.min(1, Math.max(0, (y - foot - h * 0.45) / (h * 0.75)))), levels: [0.45, 0.7, 0.95, 1.2].map((r) => foot + h * r) } : { shade: () => fresh };
}, { pitch: 0.165, lap: 0.004, holes, ragged: 0.02 });

function gable() {
  const s = f.west(0), tie = -24.66;
  honey(s, -0.02, door.a, FLOOR - 0.02, tie, (q) => 0.7 + 0.5 * q);
  honey(s, door.b, Q + 0.02, FLOOR - 0.02, tie, () => 2.9, [], SILVER);
  for (const q of [door.a - 0.05, door.b + 0.05]) s.put("timber", q, (door.y0 + door.y1) / 2, 0.02, 0.11, door.y1 - door.y0, 0.14, worn(SILVER, q));
  s.put("timber", (door.a + door.b) / 2, (door.y1 + tie) / 2 - 0.02, 0.01, door.b - door.a, 0.16, 0.1, worn(FRAME, 2));
  // Frame of the roof, boarded behind.
  honey(s, 0, Q, tie, (q) => under(q) + 0.02, () => 0);
  const rail = (a, b, w = 0.12) => beam("timber", s.point(...a, 0.075), s.point(...b, 0.075), w, worn(FRAME, a[0] * 3 + b[1]), false, w);
  beam("timber", s.point(-0.06, tie, 0.09), s.point(Q + 0.06, tie, 0.09), 0.16, worn(FRAME, 5), false, 0.2);
  rail([RIDGE, tie + 0.1], [RIDGE, under(RIDGE) - 0.02], 0.13);
  for (const w of [-1, 1]) {
    rail([RIDGE + w * 0.05, under(RIDGE) - 0.18], [RIDGE + w * 2.62, tie + 0.12]);
    rail([RIDGE + w * 0.05, tie + 0.62], [RIDGE + w * 0.98, under(RIDGE + 0.98) - 0.28], 0.1);
    rail([RIDGE + w * 1.32, tie + 0.1], [RIDGE + w * 1.32, under(RIDGE + 1.32) - 0.02]);
    rail([RIDGE + w * 2.85, tie + 0.1], [RIDGE + w * 2.85, under(RIDGE + 2.85) - 0.02], 0.14);
  }
}

function sides() {
  const n = f.north(0), s = f.south(Q), e = f.east(P), eave = under(0), foot = (p) => mix(-27.0, -27.42, p / P);
  honey(n, 0, P, foot, eave, (p) => 1.35 + 0.16 * p, [side]);
  // Side door of lying boards in its frame.
  const m = (side.a + side.b) / 2, rows = 13, h = (side.y1 - side.y0) / rows;
  for (let k = 0; k < rows; k++) n.put("timber", m, side.y0 + h * (k + 0.5), 0.02, side.b - side.a, h - 0.006, 0.03, BLACK.clone().lerp(RED, Math.min(1, 0.15 + k / 8)).multiplyScalar(0.8 + 0.35 * noise(k * 3.3)));
  for (const p of [side.a - 0.02, side.b + 0.02]) n.put("timber", p, (side.y0 + side.y1) / 2, 0.055, 0.07, side.y1 - side.y0 + 0.04, 0.06, worn(AMBER, p));
  n.put("timber", m, side.y1 + 0.03, 0.06, 1.06, 0.07, 0.07, worn(AMBER, 4)); n.put("timber", m, side.y0 - 0.03, 0.07, 1, 0.06, 0.12, worn(SILVER, 7));
  // South: stained boards, grey at the corner of the lane.
  weathered(s, 0, P, FLOOR - 0.03, eave, (k, p) => {
    const red = RED.clone().lerp(AMBER, 0.45 * noise(k * 3.7)).multiplyScalar(0.84 + 0.28 * noise(k * 5.9)), dull = SILVER.clone().lerp(BLACK, 0.4 * noise(k * 2.2)), wet = Math.max(0, 1.15 - 0.75 * p);
    return wet ? { shade: (y) => dull.clone().lerp(red, Math.min(1, Math.max(0, (y - FLOOR - wet * 0.4) / 0.6))), levels: [0, 0.3, 0.6].map((r) => FLOOR + wet * 0.4 + r) } : { shade: (y) => red.clone().lerp(AMBER, 0.35 * Math.max(0, (y + 25.3) / 1)), levels: [-25.3] };
  }, { pitch: 0.165, lap: 0.004, ragged: 0.02 });
  weathered(e, 0, Q, FLOOR - 0.15, (q) => under(q) + 0.02, (k) => { const own = AMBER.clone().lerp(BLACK, 0.3 + 0.35 * noise(k * 4.1)); return { shade: () => own }; }, { pitch: 0.165, lap: 0.004 });
  // Studs and rails seen in the garage.
  for (const [w, d] of [[n, -0.05], [s, -0.05]]) for (const y of [-26.2, -25.4, -24.6]) w.put("timber", P / 2, y, d - 0.02, P - 0.1, 0.1, 0.07, worn(FRAME, y));
  for (const p of [1.9, 3.8]) for (const w of [n, s]) w.put("timber", p, (FLOOR + eave) / 2, -0.09, 0.12, eave - FLOOR, 0.12, worn(FRAME, p * 3));
}

function floor() {
  const { timber } = getBuildingContext().batches, n = 30, w = Q / n;
  for (let k = 0; k < n; k++) { const [a, b] = [w * k + 0.004, w * (k + 1) - 0.004], shade = OLD.clone().multiplyScalar(0.78 + 0.3 * noise(k * 5.1)); timber.quad(...skyward([at(0, a, FLOOR), at(P, a, FLOOR), at(P, b, FLOOR), at(0, b, FLOOR)]), shade, [[k * 0.3, 0], [k * 0.3, P], [k * 0.3 + w, P], [k * 0.3 + w, 0]]); }
  timber.quad(...skyward([at(0.02, 0.02, FLOOR - 0.05), at(P - 0.02, 0.02, FLOOR - 0.05), at(P - 0.02, Q - 0.02, FLOOR - 0.05), at(0.02, Q - 0.02, FLOOR - 0.05)]).reverse(), FRAME);
  // Sill of concrete on the lane, joists, posts and their struts.
  f.west(0).put("aged", Q / 2, FLOOR - 0.41, 0.13, Q + 0.3, 0.8, 0.5, 0xb2ada0);
  for (const q of [0.35, 1.7, 3.1, 4.5, Q - 0.35]) beam("timber", at(0.2, q, FLOOR - 0.15), at(P - 0.05, q, FLOOR - 0.15), 0.14, worn(FRAME, q), false, 0.18);
  for (const p of [2.95, P - 0.32]) {
    beam("timber", at(p, 0.1, FLOOR - 0.33), at(p, Q - 0.1, FLOOR - 0.33), 0.18, worn(FRAME, p), false, 0.2);
    for (const q of [0.35, 3.1, Q - 0.3]) {
      const foot = soil(p, q), top = FLOOR - 0.42;
      if (top - foot < 0.25) continue;
      beam("timber", at(p, q, foot - 0.05), at(p, q, top), 0.24, worn(POST, p + q), false, 0.24);
      f.south(q).put("aged", p, foot + 0.02, 0, 0.42, 0.3, 0.42, 0xaaa598);
      const drop = Math.min(0.85, (top - foot) * 0.7);
      for (const way of p > 4 ? [-1] : [-1, 1]) beam("timber", at(p + way * 0.08, q, top - drop), at(p + way * (0.1 + drop), q, FLOOR - 0.22), 0.11, worn(FRAME, q * way), false, 0.12);
    }
  }
}

function covering() {
  const { paint, timber } = getBuildingContext().batches, lid = color(RIB), hollow = color(0x1a1d1f);
  for (const way of [-1, 1]) {
    const run = way < 0 ? RIDGE - LOW : HIGH - RIDGE, on = (d, p, h) => at(p, RIDGE + way * d, roof(RIDGE + d) + h), c = (h) => [on(0, FRONT, h), on(run, FRONT, h), on(run, BACK, h), on(0, BACK, h)];
    paint.quad(...skyward(c(0)), color(SHEET));
    timber.quad(...skyward(c(-0.1)).reverse(), FRAME, [[0, 0], [0, run], [6.6, run], [6.6, 0]]);
    for (let k = Math.ceil((FRONT + 0.04) / PAN); k * PAN < BACK - 0.03; k++) {
      sheetRib(on, k * PAN, 0.12, run - 0.01, lid);
      // Three rows of stops near the eave.
      if ((k + 1) * PAN < BACK) for (const d of k % 2 ? [run - 0.16, run - 0.98] : [run - 0.57]) snowStop(on, k * PAN + 0.04, (k + 1) * PAN - 0.04, d, lid, hollow, way < 0);
    }
    paint.quad(...skyward([on(0, FRONT - 0.03, 0.055), on(0.17, FRONT - 0.03, 0.046), on(0.17, BACK + 0.03, 0.046), on(0, BACK + 0.03, 0.055)]), lid);
    // Verges: grey plank under a wide folded sheet.
    for (const [p, o] of [[FRONT, -1], [BACK, 1]]) { plank("timber", on(0, p + 0.02 * o, -0.15), on(run, p + 0.02 * o, -0.15), 0.03, 0.17, worn(OLD, p)); plank("paint", on(0, p + 0.045 * o, -0.02), on(run, p + 0.045 * o, -0.02), 0.02, 0.15, EDGE); }
    plank("timber", on(run - 0.02, FRONT + 0.05, -0.1), on(run - 0.02, BACK - 0.05, -0.1), 0.03, 0.14, FRAME);
    const g = (p) => on(run + 0.07, p, -0.09 - 0.008 * (way < 0 ? BACK - p : p));
    beam("paint", g(FRONT - 0.02), g(BACK + 0.02), 0.058, GUTTER, true);
    // Short spout that pours at the corner of the lane.
    const [q, a] = [RIDGE + way * run, on(run + 0.07, 0.12, -0.12)], b = at(-0.05, q - way * 0.18, a[1] - 0.42), t = at(-0.32, q - way * 0.26, a[1] - 0.62);
    if (way < 0) { beam("paint", a, b, 0.042, GUTTER, true); beam("paint", b, t, 0.042, GUTTER, true); }
    else { const r = at(0.12, Q + 0.07, a[1] - 0.4); beam("paint", a, r, 0.04, GUTTER, true); beam("paint", r, at(0.12, Q + 0.07, soil(0.12, Q + 0.07) + 0.02), 0.04, GUTTER, true); }
  }
  // Purlins and rafters under the overhangs.
  for (const q of [0.12, 1.55, RIDGE, 4.45, Q - 0.12]) for (const [a, b] of [[FRONT + 0.05, 0.02], [P - 0.02, BACK - 0.05]]) beam("timber", at(a, q, under(q) - 0.09), at(b, q, under(q) - 0.09), 0.17, worn(q === RIDGE ? OLD : FRAME, q + a), false, 0.18);
}

export function addLaneHut() {
  gable();
  sides();
  floor();
  covering();
}
