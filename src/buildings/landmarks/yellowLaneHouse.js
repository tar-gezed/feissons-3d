// House 169 on the village lane (BD TOPO 216583926): yellow render under a loft of waney boards, gabled canopy on carved brackets, shutters pierced with hearts,
// balcony of boards with four hearts each. Front, west and east sides measured on four panoramas of October 2024 (qFhOdK7N, cBqVvCkF, NUKbr1IS, 8E_SH6uT) solved
// together on the roof of the IGN LiDAR, a few centimetres between them, the valley side on three more from the foot of the slope (mMI_6tGY, o9W1sf4N, inScsJ4Y);
// stair behind the gate and cellar door by logic. The dish, the awning, the letter boxes, the meter box and the
// decorations are left out.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { apron, court, FENCE, LANDING, STEP, TERRACE, yellowLaneAt, yellowLanePlan } from "../../world/yellowLaneHouse.js";
import { worn } from "../boardFronts.js";
import { cappedStack, lappedBoards, sawnShape, scallops, waveBoard } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { flight, roofing } from "../houseKit.js";
import { planSides, plankDoor } from "../planSides.js";
import { ball, beam, object, plank, pottedFlowers, sawnBoard, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { crazyPaving, renderedWall, squaredRubble } from "../stonework.js";
import { castSlab } from "../trough.js";
import { sash } from "./crossedFarm.js";

const W = -0.73, E = 9.42, N = -1.65, S = 7.6, RIDGE = 4.41, ROOF = { w: -1.85, e: 11.05, n: -3.05, s: 9.7 };
const FLOOR = 50.2, UPPER = 52.72, DECK = 50.14, HIGH = 54.1, LOW = 52.85;
const roof = (u) => 58.42 - (u < RIDGE ? 0.415 * (RIDGE - u) : 0.42 * (u - RIDGE)), under = (u) => roof(u) - 0.12;
const at = (u, v, y) => { const [x, z] = yellowLaneAt(u, v); return [x, y, z]; }, foot = (u, v) => ground(...yellowLaneAt(u, v)) - 0.3;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const YELLOW = 0xf5dd98, BOARDS = tone(0x8c5232, 1.8), OAK = tone(0xb87a3a, 1.9), CASING = tone(0x6a4630, 1.5), BEAM = tone(0x7a4c36, 1.65), SOFFIT = tone(0x96583c, 1.7), VERGE = tone(0xa08c76, 1.7), FRETWORK = tone(0xcc8036, 1.8), BALCONY = tone(0x805038, 1.6), OLD = tone(0x7c7064, 1.5), GATE = tone(0xa04e2a, 1.45);
const SHEET = 0x5f6a6c, RIB = 0x6f7a7c, GUTTER = 0x3f474a, IRON = 0x24211f, STEEL = 0x2f3437;
const f = planSides(yellowLaneAt, { across: [-2, 11], along: [-4, 10] });
const opening = (a, b, y0, y1, more = {}) => ({ a, b, y0, y1, depth: 0.16, ...more }), solid = { solid: true };

/** Waney boards as far as the roof, on their dark backing, their feet uneven. */
function clad(s, a, b, from, top, holes = [], cuts = []) {
  s.panel("paint", a, b, from, top, 0x2a1710, holes, cuts);
  lappedBoards(s, a, b, from - 0.05, (t) => top(t) - 0.03, BOARDS, { pitch: 0.17, holes, batch: "timber", wear: 0.2 });
}

/** Outline of a heart `w` by `h` about (x, y), turned by `turn` quarters. */
function heart(x, y, w, h, turn = 0) {
  const points = Array.from({ length: 21 }, (_, k) => { const t = (k / 20) * 2 * Math.PI, c = Math.cos(t); return [Math.sin(t) ** 3, (13 * c - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t) + 2.5) / 14.5]; });
  const [cs, sn] = [Math.cos((turn * Math.PI) / 2), Math.sin((turn * Math.PI) / 2)];
  return points.map(([p, q]) => [x + ((p * cs - q * sn) * w) / 2, y + ((p * sn + q * cs) * h) / 2]);
}

/** Closed shutters of two framed leaves: panels, engraved heart, angle hinges; `s` side, `h` place, standing on the wall. */
function heartShutters(s, h, out = 0.02) {
  const m = (h.a + h.b) / 2, high = h.y1 - h.y0, middle = (h.y0 + h.y1) / 2;
  s.put("timber", m, h.y1 + 0.03, out + 0.02, h.b - h.a + 0.1, 0.05, 0.09, CASING);
  s.put("timber", m, h.y0 - 0.03, out + 0.03, h.b - h.a + 0.12, 0.05, 0.12, CASING);
  for (const t of [h.a - 0.025, h.b + 0.025]) s.put("timber", t, middle, out + 0.02, 0.05, high, 0.08, CASING);
  for (const way of [-1, 1]) {
    const [a, b] = way < 0 ? [h.a + 0.006, m - 0.005] : [m + 0.005, h.b - 0.006], c = (a + b) / 2, w = b - a, stile = 0.085, split = h.y0 + 0.44 * high, k = way + h.a * 3;
    s.put("timber", c, middle, out + 0.022, w, high - 0.01, 0.03, worn(OAK, k, 0.16).multiplyScalar(0.72));
    for (const t of [a + stile / 2, b - stile / 2]) s.put("timber", t, middle, out + 0.045, stile, high - 0.01, 0.03, worn(OAK, k + t, 0.16));
    for (const [y, r] of [[h.y0 + 0.055, 0.1], [split, 0.1], [h.y1 - 0.055, 0.1]]) s.put("timber", c, y, out + 0.045, w - 2 * stile, r, 0.03, worn(OAK, k + y, 0.16));
    for (const [low, top] of [[h.y0 + 0.105, split - 0.05], [split + 0.05, h.y1 - 0.105]]) s.put("timber", c, (low + top) / 2, out + 0.04, w - 2 * stile - 0.05, top - low - 0.05, 0.024, worn(OAK, k + low * 2, 0.16));
    const line = heart(c, mix(split, h.y1, 0.6), Math.min(0.17, w * 0.3), 0.18);
    for (let i = 1; i < line.length; i++) beam("timber", s.point(...line[i - 1], out + 0.054), s.point(...line[i], out + 0.054), 0.011, 0x4a2a18);
    const edge = way < 0 ? a : b;
    for (const [y, turn] of [[h.y0 + 0.05, 1], [h.y1 - 0.05, -1]]) { s.put("iron", edge - way * 0.17, y, out + 0.064, 0.3, 0.04, 0.008, IRON); s.put("iron", edge - way * 0.035, y + turn * 0.13, out + 0.0645, 0.04, 0.24, 0.008, IRON); }
    // Turn buckles of the open leaves, on the wall beside them.
    s.put("iron", edge + way * 0.5, h.y0 - 0.04, 0.035, 0.07, 0.022, 0.03, IRON);
  }
}

function front() {
  const s = f.north(N), door = opening(4.0, 4.93, FLOOR, 52.3, { ...solid, depth: 0.3, reveal: BEAM }), small = opening(3.27, 3.63, 51.88, 52.3, { depth: 0.28, reveal: BEAM });
  s.panel("plaster", W, E, (u) => foot(u, N + 0.1), HIGH, YELLOW, [door, small]);
  const loft = [opening(3.05, 4.12, 56.28, 56.84, { depth: 0.35, reveal: BEAM }), opening(4.7, 5.77, 56.28, 56.84, { depth: 0.35, reveal: BEAM })], niche = opening(4.18, 4.66, 54.16, 55.14, { depth: 0.42, reveal: BEAM });
  clad(s, W, E, HIGH, under, [...loft, niche], [RIDGE]);
  for (const h of [...loft, niche, small]) {
    sash(s, h, 1, { shade: OAK, pane: 0x4c5252 });
    s.put("timber", (h.a + h.b) / 2, h.y0 - 0.02, 0.03, h.b - h.a + 0.12, 0.05, 0.14, CASING);
  }
  { const [x, y, z] = s.point(4.42, 54.18, -0.1); beam("paint", [x, y, z], [x, y + 0.17, z], 0.075, 0xb4623a, true); pottedFlowers(x, y + 0.16, z, 0.13, [0xe08434, 0xeaa24a]); }
  for (const h of [opening(0.92, 2.1, 51.12, 52.28), opening(6.66, 7.8, 51.03, 52.28), opening(1.3, 2.2, 54.16, 55.12), opening(6.6, 7.48, 54.18, 55.14)]) heartShutters(s, h, h.y0 > 53 ? 0.06 : 0.012);

  // Door: moulded frame, a plain panel under a clover of four glazed hearts, a raised one below.
  const [a, b, d] = [door.a + 0.05, door.b - 0.05, 0.06 - door.depth], m = (a + b) / 2, stile = 0.11;
  s.put("timber", m, (door.y0 + door.y1) / 2, d - 0.03, door.b - door.a, door.y1 - door.y0, 0.04, worn(OAK, 1).multiplyScalar(0.7));
  for (const t of [door.a + 0.025, door.b - 0.025]) s.put("timber", t, (door.y0 + door.y1) / 2, d + 0.02, 0.05, door.y1 - door.y0, 0.09, CASING);
  for (const t of [a + stile / 2, b - stile / 2]) s.put("timber", t, (door.y0 + door.y1) / 2, d + 0.005, stile, door.y1 - door.y0 - 0.03, 0.035, worn(OAK, t, 0.16));
  for (const [y, r] of [[FLOOR + 0.12, 0.2], [FLOOR + 0.93, 0.13], [door.y1 - 0.1, 0.16]]) s.put("timber", m, y, d + 0.005, b - a - 2 * stile, r, 0.035, worn(OAK, y, 0.16));
  for (const [low, top] of [[FLOOR + 0.26, FLOOR + 0.83], [FLOOR + 1.03, door.y1 - 0.21]]) s.put("timber", m, (low + top) / 2, d - 0.002, b - a - 2 * stile - 0.06, top - low - 0.04, 0.03, worn(OAK, low, 0.16));
  const y = FLOOR + 1.5, { batches } = getBuildingContext();
  for (let k = 0; k < 4; k++) {
    const [dx, dy] = [[0, 0.125], [-0.125, 0], [0, -0.125], [0.125, 0]][k], line = heart(m + dx, y + dy, 0.19, 0.19, k), centre = s.point(m + dx, y + dy, d + 0.018), eye = s.point(m, y, 3);
    for (let i = 1; i < line.length; i++) {
      const [p, q] = [s.point(...line[i - 1], d + 0.018), s.point(...line[i], d + 0.018)], n = new T.Vector3(...p).sub(new T.Vector3(...centre)).cross(new T.Vector3(...q).sub(new T.Vector3(...centre)));
      batches.paint.tri(...(n.dot(new T.Vector3(...eye).sub(new T.Vector3(...centre))) > 0 ? [centre, p, q] : [centre, q, p]), color(0x9fb0a4), [[0, 0], [1, 0], [1, 1]]);
      beam("timber", p, q, 0.01, 0x4a2a18);
    }
  }
  s.put("iron", a + 0.06, FLOOR + 1.02, d + 0.03, 0.035, 0.2, 0.012, IRON);
  s.put("iron", a + 0.1, FLOOR + 1.06, d + 0.065, 0.12, 0.02, 0.02, IRON);
  s.put("aged", (door.a + door.b) / 2, FLOOR - 0.06, -0.08, door.b - door.a, 0.12, 0.34, 0xa8a598);

  // Course of pale stones along the foot of the wall.
  for (const [p, q] of [[W, door.a], [door.b, 9.08]]) {
    const n = Math.round((q - p) / 0.33);
    for (let k = 0; k < n; k++) s.put("aged", mix(p, q, (k + 0.5) / n), TERRACE + 0.05, 0.012, (q - p) / n - 0.012, 0.2 + 0.02 * ((k * 5) % 3), 0.045, worn(0xb3b0a6, k, 0.2));
  }
}

/** Canopy over the door: steel sheets on boards, sawn verge, king post on a tie beam, two carved brackets. */
function canopy() {
  const [m, half, top, out] = [4.36, 2.1, 53.76, -3.02], fall = 0.5, high = (u) => top - fall * Math.abs(u - m), { paint, timber } = getBuildingContext().batches;
  const tooth = sawnBoard(sawnShape([[-0.5, 0.5], [0.5, 0.5], [0.5, -0.1], [0.3, -0.42], [0.12, -0.5], [-0.05, -0.34], [-0.14, -0.05], [-0.3, -0.24], [-0.42, -0.2], [-0.5, -0.1]].reverse()));
  for (const way of [-1, 1]) {
    const e = m + way * half, corners = (h) => [at(m, N, high(m) + h), at(e, N, high(e) + h), at(e, out, high(e) + h), at(m, out, high(m) + h)];
    paint.quad(...skyward(corners(0)), color(SHEET));
    timber.quad(...skyward(corners(-0.055)).reverse(), SOFFIT);
    for (let k = 0; k <= 5; k++) { const v = mix(N - 0.03, out + 0.03, k / 5); plank("paint", at(m, v, high(m) + 0.014), at(e, v, high(e) + 0.014), 0.03, 0.03, RIB); }
    plank("paint", at(m, out - 0.012, high(m) - 0.04), at(e, out - 0.012, high(e) - 0.04), 0.022, 0.13, 0x7c878a);
    scallops(tooth, at(e, out + 0.02, high(e) - 0.09), at(m, out + 0.02, high(m) - 0.09), 0.13, FRETWORK);
    beam("paint", at(e + way * 0.04, N - 0.02, high(e) - 0.045), at(e + way * 0.04, out - 0.02, high(e) - 0.045), 0.05, GUTTER, true);
    for (const t of [0.28, 0.62, 0.93]) { const u = m + way * half * t; plank("timber", at(u, N, high(u) - 0.105), at(u, out + 0.06, high(u) - 0.105), 0.07, 0.09, worn(BEAM, t + way)); }
    // Bracket sawn in curves, its post on the wall, the beam it carries.
    const u = m + way * 1.4, e2 = segment(yellowLaneAt(u, N), yellowLaneAt(u, out + 0.1), 1), arm = sawnBoard(sawnShape([[-0.5, 0.5], [-0.5, -0.5], [-0.33, -0.5], [-0.32, -0.3], [-0.2, -0.24], [-0.22, -0.08], [-0.04, 0], [-0.06, 0.12], [0.16, 0.16], [0.18, 0.27], [0.42, 0.28], [0.5, 0.36], [0.5, 0.5]])), [x, , z] = e2.at(e2.len / 2, 0, 0);
    object(arm, "timber", x, 52.1, z, e2.len, 1.12, 0.15, e2.yaw, worn(BEAM, way, 0.16));
    beam("timber", at(u, N - 0.075, 51.45), at(u, N - 0.075, 52.66), 0.15, worn(BEAM, way + 4));
    plank("timber", at(u, N, 52.77), at(u, out + 0.08, 52.77), 0.16, 0.22, worn(BEAM, way + 5));
    plank("timber", at(m + way * 1.22, out + 0.2, 52.68), at(m + way * 0.06, out + 0.2, 53.2), 0.12, 0.14, worn(BEAM, way + 6));
  }
  plank("timber", at(m - 1.6, out + 0.2, 52.57), at(m + 1.6, out + 0.2, 52.57), 0.13, 0.17, worn(BEAM, 8));
  beam("timber", at(m, out + 0.19, 52.4), at(m, out + 0.19, high(m) - 0.12), 0.155, worn(BEAM, 9));
  plank("timber", at(m, N, high(m) - 0.16), at(m, out + 0.06, high(m) - 0.16), 0.13, 0.15, worn(BEAM, 10));
  // Lantern: iron cap over a globe.
  const [x, , z] = at(m, N - 0.32, 0);
  beam("iron", at(m, N, 52.62), at(m, N - 0.32, 52.62), 0.016, IRON, true);
  beam("iron", [x, 52.5, z], [x, 52.63, z], 0.05, IRON, true);
  ball("glass", x, 52.44, z, 0.15, 0.16, 0.15, 0, 0xd8d6c4);
}

/** Boards of the balconies: four hearts one under the other. */
function heartBoard() {
  const s = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => new T.Vector2(...p)));
  for (const [k, y] of [0.31, 0.08, -0.14, -0.33].entries()) s.holes.push(new T.Path(heart(0, y, 0.6 - 0.05 * k, 0.19 - 0.018 * k).slice(0, -1).map((p) => new T.Vector2(...p))));
  return sawnBoard(s);
}

/** Guard of a balcony standing at `base`; `line`: its edge, outside on its right; boards `gap` apart. */
function heartGuard(line, base, seed, shade = BALCONY, gap = 0.006) {
  const board = heartBoard();
  for (let i = 1; i < line.length; i++) {
    const e = segment(yellowLaneAt(...line[i - 1]), yellowLaneAt(...line[i]), -1), count = Math.max(1, Math.round(e.len / 0.33)), w = e.len / count;
    for (let k = 0; k < count; k++) { const [x, , z] = e.at(w * (k + 0.5), 0, 0.02); object(board, "timber", x, base + 0.6, z, w - gap, 0.9, 0.03, e.yaw, worn(shade, k * 1.7 + seed + i)); }
    plank("timber", e.at(-0.03, base - 0.01, 0.025), e.at(e.len + 0.03, base - 0.01, 0.025), 0.045, 0.26, worn(BALCONY, seed + i + 7));
    plank("timber", e.at(-0.05, base + 1.075, 0), e.at(e.len + 0.05, base + 1.075, 0), 0.14, 0.05, worn(BALCONY, seed + i + 9));
    for (const y of [base + 0.2, base + 0.98]) plank("timber", e.at(0, y, -0.03), e.at(e.len, y, -0.03), 0.05, 0.08, worn(BALCONY, y + i));
    if (i > 1) beam("timber", e.at(0, base - 0.1, -0.05), e.at(0, base + 1.05, -0.05), 0.09, worn(BALCONY, i + 3));
  }
}

/** Balcony of the west side, `v0` to `v1`, as far as `u0`, its floor at `base`: boards on joists. */
function westBalcony(v0, v1, u0, base, seed) {
  const n = Math.round((W - u0) / 0.15);
  for (let k = 0; k < n; k++) { const u = mix(u0, W, (k + 0.5) / n); plank("timber", at(u, v0, base - 0.02), at(u, v1, base - 0.02), (W - u0) / n - 0.006, 0.04, worn(BALCONY, k + seed)); }
  for (let k = 0; k < 4; k++) { const v = mix(v0 + 0.08, v1 - 0.08, k / 3); plank("timber", at(u0 + 0.03, v, base - 0.13), at(W, v, base - 0.13), 0.11, 0.17, worn(BEAM, k + seed)); }
  heartGuard([[W, v0 + 0.04], [u0 + 0.04, v0 + 0.04], [u0 + 0.04, v1 - 0.04], [W, v1 - 0.04]], base, seed);
}

/** Closed plain leaf with a heart, in the reveal of `h`. */
function heartDoor(s, h) {
  const m = (h.a + h.b) / 2, d = 0.05 - h.depth, line = heart(m, h.y1 - 0.42, 0.13, 0.15);
  plankDoor(s, h, OAK, 5);
  for (let i = 1; i < line.length; i++) beam("timber", s.point(...line[i - 1], d + 0.03), s.point(...line[i], d + 0.03), 0.012, 0x3a2114);
}

function west() {
  const s = f.west(W), french = opening(0.35, 1.25, UPPER + 0.03, 55.12, { ...solid, reveal: BEAM }), window = opening(3.02, 4.25, 52.05, 53.22, { depth: 0.26, reveal: BEAM }), leafed = opening(5.44, 6.14, DECK + 0.03, 52.37, solid), below = opening(3.15, 4.1, LANDING + 0.02, 50.77, { ...solid, depth: 0.2 }), step = 2.92;
  s.panel("plaster", N, step, (v) => foot(W + 0.1, v), HIGH, YELLOW, [{ ...french, y1: HIGH }]);
  s.panel("plaster", step, S, (v) => foot(W + 0.1, v), LOW, YELLOW, [{ ...window, y1: LOW }, leafed, below]);
  clad(s, N, step, HIGH, () => under(W), [{ ...french, y0: HIGH - 0.1 }]);
  clad(s, step, S, LOW, () => under(W), [{ ...window, y0: LOW - 0.1 }]);
  sash(s, french, 2, { shade: OAK, kick: 0.3 });
  // Folded shutters of the French window: on the boards above, thickened over the render below.
  for (const way of [-1, 1]) { const m = way < 0 ? french.a - 0.27 : french.b + 0.27; for (let k = 0; k < 4; k++) s.put("timber", m + 0.115 * (k - 1.5), 54, 0.09, 0.11, 2.2, 0.035, worn(OAK, k + way * 5)); for (const y of [53.2, 54.8]) s.put("timber", m, y, 0.12, 0.44, 0.1, 0.025, worn(OAK, y)); }
  sash(s, window, 2, { shade: CASING });
  s.put("timber", 3.635, 52.02, 0.05, 1.34, 0.06, 0.18, CASING);
  for (let k = 0; k < 5; k++) { const [x, y, z] = s.point(3.2 + 0.21 * k, 52.05, 0.02); beam("paint", [x, y, z], [x, y + 0.1, z], 0.05, 0xd8d6cf, true); pottedFlowers(x, y + 0.09, z, 0.07, [0xd8d0c0, 0xc8687a], { seed: k + 2 }); }
  heartDoor(s, leafed);
  // Glazed door of the lower storey, its shutter folded back beside it.
  sash(s, below, 1, { shade: OAK, kick: 0.5 });
  s.put("timber", 4.36, (below.y0 + below.y1) / 2, 0.035, 0.46, below.y1 - below.y0, 0.035, worn(OAK, 2));
  for (const y of [below.y0 + 0.25, below.y1 - 0.25]) s.put("timber", 4.36, y, 0.06, 0.4, 0.1, 0.02, worn(OAK, y));
  // Lantern under an iron hood.
  { const [x, y, z] = s.point(3.63, 51.0, 0.2); s.put("iron", 3.63, y + 0.1, 0.1, 0.02, 0.02, 0.2, IRON); beam("iron", [x, y + 0.04, z], [x, y + 0.1, z], 0.075, IRON, true); ball("glass", x, y - 0.02, z, 0.1, 0.13, 0.1, 0, 0xd8d6c4); }
  westBalcony(-0.72, 2.38, -1.9, UPPER, 11);
  westBalcony(4.66, 6.96, -1.68, DECK, 23);
}

function east() {
  const s = f.east(E), step = 2.64, window = opening(0.72, 1.72, 54.12, 55.18, { depth: 0.3, reveal: BEAM });
  s.panel("plaster", N, step, (v) => foot(E - 0.1, v), HIGH, YELLOW);
  s.panel("plaster", step, S, (v) => foot(E - 0.1, v), LOW, YELLOW);
  clad(s, N, step, HIGH, () => under(E), [window]);
  clad(s, step, S, LOW, () => under(E));
  sash(s, window, 1, { shade: OAK });
  s.put("timber", 1.22, 54.09, 0.05, 1.12, 0.05, 0.16, CASING);
  for (const [v, y] of [[2.36, 55.4], [-0.09, 55.74]]) { s.put("paint", v, y, 0.08, 0.24, 0.24, 0.03, 0xb6a684); s.put("paint", v, y, 0.097, 0.15, 0.15, 0.012, 0x4c443a); }
}

function south() {
  const s = f.south(S), high = opening(1.37, 2.39, UPPER + 0.03, 55.17, { ...solid, depth: 0.3, reveal: BEAM }), second = opening(6, 7.05, UPPER + 0.03, 55.17, { ...solid, depth: 0.3, reveal: BEAM });
  const loft = [[3.2, 4.45], [4.85, 6.1]].map(([a, b]) => opening(a, b, 56.26, 57.3, { depth: 0.5, reveal: BEAM })), main = [opening(1.4, 2.41, 51.35, 52.45), opening(6, 7.01, 51.35, 52.45)], low = Math.round((ground(...yellowLaneAt(4, S + 1)) + 0.06) * 100) / 100, cellar = opening(3.6, 4.6, low, low + 2.05, solid);
  s.panel("plaster", W, E, (u) => foot(u, S - 0.1), 52.9, YELLOW, [...main, cellar, ...[high, second].map((h) => ({ ...h, y1: 52.9 }))]);
  clad(s, W, E, 52.9, under, [...[high, second].map((h) => ({ ...h, y0: 52.8 })), ...loft], [RIDGE]);
  for (const h of [high, second]) sash(s, h, 2, { shade: CASING, kick: 0.3 });
  for (const h of loft) { sash(s, h, 2, { shade: OAK }); s.put("timber", (h.a + h.b) / 2, h.y0 - 0.02, 0.05, h.b - h.a + 0.1, 0.05, 0.16, CASING); }
  for (const h of main) {
    sash(s, h, 2, { shade: OAK });
    s.put("timber", (h.a + h.b) / 2, h.y0 - 0.03, 0.05, h.b - h.a + 0.1, 0.06, 0.16, CASING);
    // Panelled leaves folded against the render.
    for (const way of [-1, 1]) {
      const m = way < 0 ? h.a - 0.27 : h.b + 0.27, y = (h.y0 + h.y1) / 2, tall = h.y1 - h.y0;
      s.put("timber", m, y, 0.03, 0.5, tall, 0.03, worn(OAK, m, 0.16).multiplyScalar(0.8));
      for (const t of [-0.21, 0.21]) s.put("timber", m + t, y, 0.05, 0.08, tall, 0.025, worn(OAK, m + t, 0.16));
      for (const [q, r] of [[h.y0 + 0.05, 0.1], [h.y0 + 0.5 * tall, 0.09], [h.y1 - 0.05, 0.1]]) s.put("timber", m, q, 0.05, 0.34, r, 0.025, worn(OAK, q, 0.16));
    }
  }
  plankDoor(s, cellar, OAK, 6);
  // Balcony the whole length of the front: rendered slab, west end cut on the slant, boards bleached on the valley side.
  const [a, m, b, out] = [0.06, 0.93, 9.1, S + 1.25], edge = [[a, S], [m, out], [b, out], [b, S]], base = UPPER + 0.03;
  castSlab(at, edge, () => base, base - 0.17, 0xb3aea2, 3);
  const { plaster } = getBuildingContext().batches, soffit = skyward(edge.map(([u, v]) => at(u, v, base - 0.17))).reverse();
  plaster.quad(...soffit, color(YELLOW), edge);
  heartGuard([[a + 0.02, S], [m, out - 0.03]], base, 31);
  heartGuard([[m, out - 0.03], [b - 0.03, out - 0.03]], base, 37, tone(0x8e7a66, 1.6), 0.06);
  heartGuard([[b - 0.03, out - 0.03], [b - 0.03, S]], base, 41);
}

function covering() {
  const plan = (...points) => points.map((p) => yellowLaneAt(...p)), on = (x, z) => roof(yellowLanePlan(x, z)[0]);
  roofing([[plan([ROOF.w, ROOF.n], [RIDGE, ROOF.n], [RIDGE, ROOF.s], [ROOF.w, ROOF.s]), on, "paint", SHEET], [plan([RIDGE, ROOF.n], [ROOF.e, ROOF.n], [ROOF.e, ROOF.s], [RIDGE, ROOF.s]), on, "paint", SHEET]], ([x, , z]) => yellowLanePlan(x, z).map((k) => k / 1.6).reverse(), { fascia: 0x6f7a7c, timber: SOFFIT, gutters: GUTTER });
  for (const [way, end] of [[-1, RIDGE - ROOF.w], [1, ROOF.e - RIDGE]]) steelSheets((d, v, h) => at(RIDGE + way * d, v, roof(RIDGE + way * d) + h), () => end, ROOF.n, ROOF.s, { cap: RIB, stops: 1.5, turned: way > 0 });
  const { paint } = getBuildingContext().batches, lid = (v, d, h) => at(RIDGE + d, v, roof(RIDGE + d) + h);
  for (const d of [-0.2, 0.2]) paint.quad(...skyward([lid(ROOF.n, 0, 0.05), lid(ROOF.s, 0, 0.05), lid(ROOF.s, d, 0.05), lid(ROOF.n, d, 0.05)]), color(0x879193));
  // Verges: folded sheet over a board cut in shallow waves; ends of the purlins.
  const wave = waveBoard();
  for (const [v, out] of [[ROOF.n, -0.02], [ROOF.s, 0.02]]) for (const u of [ROOF.w, ROOF.e]) {
    plank("paint", at(RIDGE, v + out, roof(RIDGE) - 0.035), at(u, v + out, roof(u) - 0.035), 0.022, 0.12, 0x6f7a7c);
    scallops(wave, at(u, v + out * 0.4, roof(u) - 0.09), at(RIDGE, v + out * 0.4, roof(RIDGE) - 0.09), 0.24, VERGE);
  }
  for (const [v, wall, way] of [[ROOF.n, N, 1], [ROOF.s, S, -1]]) for (const u of [-0.5, 1.1, 2.75, RIDGE, 6.05, 7.7, 9.2]) plank("timber", at(u, wall, roof(u) - 0.27), at(u, v + 0.25 * way, roof(u) - 0.27), 0.17, 0.24, worn(BEAM, u + v));
  cappedStack(yellowLaneAt(5.15, 4.35), roof(5.15) - 0.5, 59.3, [0.62, 0.62], Math.atan2(0.2212, 0.9752), 0xb9ad98);
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", at(...points[k - 1]), at(...points[k]), 0.045, GUTTER, true); };
  pipe([ROOF.w - 0.04, S + 0.1, roof(ROOF.w) - 0.12], [ROOF.w + 0.2, S + 0.05, roof(ROOF.w) - 0.35], [W - 0.08, 7.12, roof(ROOF.w) - 0.7], [W - 0.08, 7.12, court(7) + 0.1]);
  pipe([ROOF.e + 0.04, S + 0.1, roof(ROOF.e) - 0.12], [ROOF.e - 0.2, S + 0.05, roof(ROOF.e) - 0.35], [E + 0.08, S - 0.12, roof(ROOF.e) - 0.65], [E + 0.08, S - 0.12, foot(E + 0.1, S) + 0.3]);
}

/** Flagged terrace on its low wall with a step to the lane, wall that parts it from the shed, gate, fence and stair down to the court. */
function surroundings() {
  const edge = -2.95, end = 9.1, [p, q] = STEP, back = edge + 0.36, slabs = [0xb4a88e, 0xa69b84, 0xbdb298, 0x9c9480, 0xb0a386], stones = [0xa8a496, 0x97948a, 0xb3a994, 0x8d8c82, 0xa59680].map((k) => color(k).multiplyScalar(1.5));
  for (const [k, ring] of [[[W - 0.1, edge], [p, edge], [p, N], [W - 0.1, N]], [[p, back], [q, back], [q, N], [p, N]], [[q, edge], [end, edge], [end, N], [q, N]]].entries()) crazyPaving(ring.map((c) => yellowLaneAt(...c)), TERRACE, { size: 0.62, joint: 0.024, tones: slabs, mortar: 0x77756a, seed: 169 + k });
  const wall = (from, to, v, seed) => squaredRubble({ length: to - from, low: (s) => ground(...yellowLaneAt(to - s, v - 0.12)) - 0.12, high: TERRACE + 0.004, place: (s, y, out) => at(to - s, v - out, y), tones: stones, mortar: color(0x8a877c).multiplyScalar(1.4), module: [0.17, 0.09], seed });
  wall(W - 0.1, p, edge, 1); wall(q, end, edge, 2); wall(p, q, back, 3);
  const { batches } = getBuildingContext();
  for (const [u, face] of [[p, f.east(p)], [q, f.west(q)]]) face.panel("stone", edge, back, foot(u, edge), TERRACE, 0xa8a496);
  castSlab(at, [[p, edge + 0.02], [q, edge + 0.02], [q, back], [p, back]], () => TERRACE - 0.2, TERRACE - 0.75, 0xa3a092, 1);
  // Wall between the terrace and the shed: stones towards the house, cement towards the shed.
  const [w, x, top] = [end, end + 0.4, 51.18];
  f.west(w).panel("stone", edge, N, TERRACE - 0.1, top, 0xa39f92);
  f.north(edge).panel("stone", w, x, (u) => foot(u, edge - 0.1), top, 0xa39f92);
  f.east(x).panel("aged", edge, N + 0.05, (v) => foot(x + 0.1, v), top, 0x9c988c);
  batches.aged.quad(...skyward([at(w, edge, top), at(x, edge, top), at(x, N, top), at(w, N, top)]), color(0xb3b0a4));

  // Landing behind the gate, stair along the wall to the door of the lower storey, then to the court; low wall under the fence.
  const gate = 0.62, top0 = 1.12, side = -1.86, level = apron(side), [door0, door1] = [3.02, 4.62], end0 = 6.1, paved = 0xb0ada2;
  castSlab(at, [[side, top0], [W, top0], [W, gate - 0.1], [side, gate - 0.1]], () => level + 0.01, LANDING - 0.4, paved, 1);
  f.west(side).panel("aged", FENCE[0][1] - 0.1, top0, court(1) - 0.3, level + 0.01, 0xa6a296);
  flight({ from: [...yellowLaneAt(-1.29, top0), level], to: [...yellowLaneAt(-1.29, door0), LANDING], width: 1.02, count: 9, base: LANDING - 0.6 }, paved);
  castSlab(at, [[side, door1], [W, door1], [W, door0], [side, door0]], () => LANDING, court(4) - 0.3, paved, 1);
  f.west(side).panel("aged", door0, door1, court(4) - 0.3, LANDING, 0xa6a296);
  flight({ from: [...yellowLaneAt(-1.29, door1), LANDING], to: [...yellowLaneAt(-1.29, end0), court(end0)], width: 1.02, count: 7, base: court(end0) - 0.2 }, paved);
  const tread = (v) => (v < top0 ? level : v < door0 ? mix(level, LANDING, (v - top0) / (door0 - top0)) : v < door1 ? LANDING : mix(LANDING, court(end0) + 0.1, (v - door1) / (end0 - door1))), stops = [top0 - 0.1, top0, door0, door1, end0 - 0.05], hand = (v, h) => at(-1.77, v, tread(v) + h);
  for (const v of [top0, 2.07, door0, door1, 5.35, end0 - 0.05]) beam("paint", hand(v, -0.05), hand(v, 0.95), 0.035, STEEL);
  for (const h of [0.95, 0.6, 0.3]) for (let k = 1; k < stops.length; k++) beam("paint", hand(stops[k - 1], h), hand(stops[k], h), h > 0.9 ? 0.035 : 0.018, STEEL);
  renderedWall([FENCE[0], [-8.3, 3.98]].map((c) => yellowLaneAt(...c)), { width: 0.24, topAt: (px, pz) => apron(yellowLanePlan(px, pz)[0]) + 0.02, shade: 0xaaa79c, base: () => court(1) - 0.35 });

  // Gate of upright boards in a frame of black steel, its narrow return.
  const leaf = f.north(gate), [a, b] = [-1.8, W - 0.06], base = level + 0.06, high = base + 1.98;
  for (const t of [a, b]) leaf.put("paint", t, (level + high) / 2, 0, 0.06, high - level + 0.02, 0.06, STEEL);
  for (const y of [base + 0.03, high]) leaf.put("paint", (a + b) / 2, y, 0, b - a, 0.045, 0.05, STEEL);
  for (const y of [base + 0.38, high - 0.4]) leaf.put("paint", (a + b) / 2, y, 0.034, b - a, 0.03, 0.012, STEEL);
  for (let k = 0; k < 6; k++) { const wide = (b - a - 0.08) / 6; leaf.put("timber", a + 0.04 + wide * (k + 0.5), (base + high) / 2, 0.01, wide - 0.035, high - base - 0.1, 0.03, worn(GATE, k * 2.3, 0.4)); }
  leaf.put("iron", a + 0.1, base + 1, 0.05, 0.05, 0.2, 0.05, IRON);
  const turn = f.west(a);
  turn.put("timber", (gate + FENCE[0][1] + 0.2) / 2 + 0.02, (base + high) / 2, 0, 0.26, high - base - 0.1, 0.03, worn(OLD, 3));
  for (const y of [base + 0.03, high]) turn.put("paint", gate + 0.16, y, 0, 0.3, 0.045, 0.05, STEEL);
  beam("paint", at(a, gate + 0.31, level), at(a, gate + 0.31, high), 0.055, STEEL);

  // Fence of old boards on two rails.
  const fence = segment(...FENCE.map((c) => yellowLaneAt(...c)), 1), out = Math.sign(yellowLanePlan(...[0, 2].map((i) => fence.at(1, 0, 1)[i]))[1] - yellowLanePlan(...[0, 2].map((i) => fence.at(1, 0, 0)[i]))[1]), soil = (t) => { const [px, , pz] = fence.at(t, 0, 0); return apron(yellowLanePlan(px, pz)[0]) + 0.02; }, n = Math.round(fence.len / 0.32);
  for (let k = 0; k < n; k++) { const t = (fence.len * (k + 0.5)) / n, y = soil(t) + 0.05 + 0.03 * ((k * 7) % 3), [px, , pz] = fence.at(t, 0, -0.03 * out), tall = 0.93 + 0.02 * ((k * 5) % 4); beam("timber", [px, y, pz], [px, y + tall, pz], 0.235, worn(OLD, k * 1.9, 0.4), false, 0.025); }
  for (const h of [0.3, 0.72, 1.06]) beam("paint", fence.at(0, soil(0) + h), fence.at(fence.len, soil(fence.len) + h), h > 1 ? 0.045 : 0.03, STEEL);
  for (let k = 0; k <= 4; k++) { const t = 0.04 + ((fence.len - 0.08) * k) / 4; beam("paint", fence.at(t, soil(t) - 0.05, 0.02 * out), fence.at(t, soil(t) + 1.06, 0.02 * out), 0.045, STEEL); }
}

export function addYellowLaneHouse() {
  front();
  canopy();
  west();
  east();
  south();
  covering();
  surroundings();
}
