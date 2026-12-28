// Meadow below the lance chalet: shed of red boards, firewood under its sheets, kitchen garden, hydrant in its concrete niche at
// the bend of the D89B (panoramas NzDP1L, Kj05x7 and MZWWl0 of October 2024, photographs 12 and 13 of Christmas 2026; plan of the Savoie PCRS, heights of the IGN LiDAR).
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { NICHE, NICHE_FLOOR } from "../../world/lanceChalet.js";
import { weathered, worn } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { beam, object, sawnBoard, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { rock } from "../stonework.js";
import { castSlab } from "../trough.js";
import { vegetableRow } from "./kitchenGardens.js";
import { corrugated } from "./logShelters.js";
import { hydrant } from "./virageBasin.js";

const STAKE = 0x9a8c78;

/** Frame of the shed: `u` down the slope from the ridge, `v` from the back to the door. */
const shedAt = (u, v) => [184.7 + 0.4313 * u - 0.9022 * v, 232.8 + 0.9022 * u + 0.4313 * v];
const tone = (hex, k) => color(hex).multiplyScalar(k), RED = tone(0x9a5630, 1.62), HONEY = tone(0xb8743c, 1.6), SOFFIT = tone(0x7a4526, 1.5), PALE = tone(0xb0a894, 1.35);
const [N, S, BACK, FRONT, TIP, REAR] = [-3.4, 3.9, -4.3, -0.35, 0.18, -4.7], roof = (u) => 41 + (u < 0 ? 0.4 : -0.44) * u, under = (u) => roof(u) - 0.09;
const spot = (u, v, y) => { const [x, z] = shedAt(u, v); return [x, y, z]; };
/** Boards with their live edge, each its own red. */
const live = (seed) => (k) => { const own = RED.clone().lerp(HONEY, noise(k * 4.7 + seed) ** 1.6).multiplyScalar(0.78 + 0.34 * noise(k * 8.3 + seed)); return { shade: () => own }; };

/** Gable on the meadow, photograph 13 of Christmas 2026: two loft panes, door of two leaves under its plank canopy, pane in the low corner. */
function shed() {
  const f = planSides(shedAt, { across: [N, S], along: [BACK, FRONT] }), s = f.south(FRONT), base = 38.12, rim = tone(0x8a4c2a, 1.5);
  const door = { a: -0.98, b: 0.4, y0: 37.56, y1: 39.6, depth: 0.12, solid: true }, panes = [[-0.93, -0.64, 39.98, 40.36], [-0.02, 0.27, 39.98, 40.36], [2.44, 2.92, 39, 39.36]].map(([a, b, y0, y1]) => ({ a, b, y0, y1, depth: 0.08, solid: true }));
  const boarded = (e, a, b, low, high, seed, holes = [], cuts = []) => { e.panel("timber", a, b, low, high, 0x4a2c1c, holes, cuts); weathered(e, a, b, low, high, live(seed), { pitch: 0.235, holes, lap: 0.022 }); };
  const soil = (e) => (t) => { const [x, , z] = e.point(t, 0, 0.2); return ground(x, z) - 0.3; };
  boarded(s, N, S, () => base, under, 1, [{ ...door, y0: base }, ...panes], [0]);
  s.panel("aged", N, S, soil(s), base + 0.02, 0xd2ccbc, [{ ...door, y1: base }]);
  for (const h of panes) {
    s.put("paint", (h.a + h.b) / 2, (h.y0 + h.y1) / 2, -0.03, h.b - h.a, h.y1 - h.y0, 0.02, 0x9aa8a4);
    for (const [y, w] of [[h.y0 - 0.03, 0.14], [h.y1 + 0.03, 0.08]]) s.put("timber", (h.a + h.b) / 2, y, 0.075, h.b - h.a + w, 0.06, 0.04, rim);
  }
  s.put("timber", 2.75, 38.82, 0.07, 1.9, 0.17, 0.04, HONEY);
  // Door: glazed leaf, cream leaf over its brown foot.
  const middle = (door.a + door.b) / 2, high = door.y1 - door.y0;
  for (const t of [door.a - 0.05, door.b + 0.05]) s.put("timber", t, door.y0 + high / 2, 0.07, 0.11, high, 0.05, rim);
  s.put("timber", middle, door.y1 + 0.05, 0.075, door.b - door.a + 0.24, 0.1, 0.05, rim);
  for (const [a, b, panel] of [[door.a + 0.03, middle - 0.02, 0x8f9b95], [middle + 0.02, door.b - 0.03, 0xe6cd98]]) {
    const m = (a + b) / 2, w = b - a;
    s.put("timber", m, door.y0 + 0.36, -0.07, w, 0.66, 0.05, tone(0x8a4a24, 1.6));
    s.put("paint", m, door.y0 + 1.36, -0.08, w - 0.12, 1.28, 0.03, panel);
    for (const t of [a + 0.035, b - 0.035]) s.put("timber", t, door.y0 + 1.36, -0.06, 0.07, 1.34, 0.05, SOFFIT);
    for (const y of [door.y0 + 0.71, door.y1 - 0.05]) s.put("timber", m, y, -0.058, w, 0.07, 0.05, SOFFIT);
  }
  for (const u of [-1.22, 0.78]) { beam("timber", s.point(u, 39.68, 0), s.point(u, 39.68, 0.52), 0.09, SOFFIT, true); beam("logEnd", s.point(u, 39.68, 0.52), s.point(u, 39.68, 0.53), 0.088, tone(0x9a7050, 1), true); }
  for (const d of [0.12, 0.27, 0.42]) s.put("timber", -0.22, 39.79 - d * 0.06, d, 2.5, 0.035, 0.14, worn(RED, d * 9));

  // The three other sides.
  const back = f.north(BACK), up = f.west(N), low = f.east(S);
  boarded(back, N, S, (t) => Math.max(38.2, soil(back)(t) + 0.45), under, 2, [], [0]);
  back.panel("aged", N, S, soil(back), (t) => Math.max(38.2, soil(back)(t) + 0.45) + 0.02, 0xc8c2b2);
  for (const [e, u, seed] of [[up, N, 3], [low, S, 4]]) { boarded(e, BACK, FRONT, () => 38.4, () => under(u), seed); e.panel("aged", BACK, FRONT, soil(e), 38.42, 0xc8c2b2); }
  covering();
}

/** Ribbed sheets, soffit of brown boards on round purlins, pale scalloped board under the cap of the verge. */
function covering() {
  const { paint, timber } = getBuildingContext().batches, SHEET = color(0x6c7672), CAP = color(0x8b968c), [U0, U1] = [-3.75, 4.45], point = (u, v, h) => spot(u, v, roof(u) + h);
  for (const [a, b] of [[U0, 0], [0, U1]]) {
    const run = Math.abs(b - a), n = Math.round(run / 0.2), way = a < 0 ? -1 : 1;
    paint.quad(...skyward([point(a, TIP, 0), point(b, TIP, 0), point(b, REAR, 0), point(a, REAR, 0)]), SHEET, [[0, 0], [run, 0], [run, 4.9], [0, 4.9]]);
    for (let k = 0; k < n; k++) {
      const [p, q] = [a + ((b - a) * k) / n, a + ((b - a) * (k + 1)) / n - 0.006];
      timber.quad(...skyward([point(p, TIP - 0.02, -0.055), point(q, TIP - 0.02, -0.055), point(q, REAR + 0.02, -0.055), point(p, REAR + 0.02, -0.055)]).reverse(), worn(SOFFIT, k + a), [[0, 0], [0.2, 0], [0.2, 4.9], [0, 4.9]]);
    }
    steelSheets((d, v, h) => point(way * d, v, h), () => run, REAR, TIP, { cap: 0x7b8681, stops: Infinity, turned: way < 0 });
    const end = way * run;
    for (const v of [TIP, REAR]) {
      const out = v === TIP ? 0.02 : -0.02;
      // Cap of the verge, folded over the edge.
      for (const [h0, h1, d0, d1] of [[0.05, 0.05, -0.12, 0.03], [0.05, -0.07, 0.03, 0.03]]) { const side = Math.sign(out), c = [point(0, v + side * d0, h0), point(end, v + side * d0, h0), point(end, v + side * d1, h1), point(0, v + side * d1, h1)]; paint.quad(...(h0 === h1 ? skyward(c) : way * side > 0 ? c.reverse() : c), CAP, [[0, 0], [run, 0], [run, 0.12], [0, 0.12]]); }
      const waves = Math.round(run / 0.29), from = spot(0, v + out * 0.5, 0), to = spot(end, v + out * 0.5, 0);
      const line = Array.from({ length: waves * 6 + 1 }, (_, k) => k / (waves * 6));
      const outline = new T.Shape([[0, -0.03], [1, -0.03], ...line.reverse().map((t) => [t, -0.17 - 0.045 * Math.abs(Math.sin(t * waves * Math.PI))])].map(([t, h]) => new T.Vector2((t - 0.5) * run, roof(end * t) - roof(end / 2) + h)));
      object(sawnBoard(outline, 1), "timber", (from[0] + to[0]) / 2, roof(end / 2), (from[2] + to[2]) / 2, 1, 1, 0.026, -Math.atan2(to[2] - from[2], to[0] - from[0]), PALE);
    }
    beam("paint", spot(end + way * 0.05, TIP, roof(end) - 0.08), spot(end + way * 0.05, REAR, roof(end) - 0.08), 0.06, 0x68726e, true);
  }
  paint.quad(...skyward([point(-0.13, TIP, 0.05), point(-0.13, REAR, 0.05), spot(0, REAR, roof(0) + 0.075), spot(0, TIP, roof(0) + 0.075)]), CAP, [[0, 0], [4.9, 0], [4.9, 0.14], [0, 0.14]]);
  paint.quad(...skyward([point(0.13, TIP, 0.05), point(0.13, REAR, 0.05), spot(0, REAR, roof(0) + 0.075), spot(0, TIP, roof(0) + 0.075)]), CAP, [[0, 0], [4.9, 0], [4.9, 0.14], [0, 0.14]]);
  for (const u of [-3.1, 0, 2.05, 3.65]) for (const [a, b] of [[FRONT - 0.05, TIP - 0.08], [BACK + 0.05, REAR + 0.08]]) {
    const y = roof(u) - 0.24;
    beam("timber", spot(u, a, y), spot(u, b, y), 0.11, worn(SOFFIT, u + 5), true);
    beam("logEnd", spot(u, b, y), spot(u, b + Math.sign(b - a) * 0.008, y), 0.108, tone(0x8a6248, 1), true);
  }
}

/** Thick logs put away against the low side of the gable, a trunk before them, stones at the other corner. */
function trunks() {
  for (let row = 0; row < 3; row++) for (let k = 0; k < 6 - row; k++) {
    const r = 0.15 + 0.035 * noise(k * 5.1 + row), u = 2.35 + (k + row / 2) * 0.36, y = 37.36 + 0.16 + row * 0.3, end = 0.98 + 0.12 * noise(k * 3.3 + row * 7), bark = tone(0x7c6450, 1.1 + 0.4 * noise(k + row * 2.7));
    beam("timber", spot(u, -0.2, y), spot(u, end, y), r, bark, true);
    beam("logEnd", spot(u, end, y), spot(u, end + 0.012, y), r * 0.97, tone(0x9a8468, 0.9 + 0.3 * noise(k * 9.1 + row)), true);
  }
  const lie = (u, v) => ground(...shedAt(u, v)) + 0.19, ends = [[3.7, 1.55], [5.2, 1.3]].map(([u, v]) => spot(u, v, lie(u, v)));
  beam("timber", ...ends, 0.23, tone(0x9a8468, 1.35), true);
  for (const [u, v, k, out] of [[3.692, 1.552, 0, -0.01], [5.208, 1.298, 1, 0.01]]) beam("logEnd", spot(u, v, ends[k][1]), spot(u + out, v, ends[k][1]), 0.225, tone(0xa8906c, 1.1), true);
  for (const [k, [u, v, w, h]] of [[-3.75, 0.25, 0.5, 0.3], [-4.15, 0.05, 0.42, 0.26], [-3.85, -0.35, 0.46, 0.34], [-4.35, -0.5, 0.4, 0.28], [-3.95, 0.6, 0.38, 0.2], [-4.1, -0.15, 0.34, 0.5]].entries()) { const [x, y, z] = spot(u, v, 0); rock(x, ground(x, z) + h * 0.32 + y, z, w, h, w * 0.8, k * 1.3, tone(0xb4a896, 1.4), k); }
}

/** Two rows of logs back to back from `a` to `b` under a sheet: `high`, its height over the ground at both ends. */
function pile(a, b, wide, high, tone, seed, rust = 0.1) {
  const top = [ground(...a) + high, ground(...b) + high], e = [1, -1].map((orient) => segment(a, b, orient)), level = (u) => mix(top[0], top[1], u / e[0].len), foot = (u) => ground(...[e[0].at(u, 0)].map(([x, , z]) => [x, z])[0]) + 0.02;
  for (const [k, side] of e.entries()) logPile(side, 0, side.len, foot, (u) => level(u) - 0.06, wide / 2, seed + k, 0xa8937a, wide / 2);
  const cover = (u, d, lift) => e[0].at(u, level(u) + lift, d), over = wide / 2 + 0.14, len = e[0].len;
  corrugated([cover(-0.15, -over, 0.02), cover(len + 0.15, -over, 0.02), cover(len + 0.15, over, 0.1), cover(-0.15, over, 0.1)], tone, { rust, seed });
}

function garden() {
  for (const [k, crop] of ["leek", "cabbage", "leek", "beet", "tuft", "cabbage"].entries()) vegetableRow(crop, [171.9 + k * 0.62, 240.2 + k * 0.1], [174.6 + k * 0.62, 244.6 + k * 0.1 - k * 0.35], 880 + k, 0.35);
  for (const [k, [x, z]] of [[171, 240.2], [172.9, 238.6], [175.2, 240.7], [177.4, 238.6], [180.2, 243.1], [177.6, 244.8], [175, 246.3], [173.1, 243.4], [178.9, 240.8]].entries()) { const y = ground(x, z); beam("timber", [x, y - 0.1, z], [x + 0.03, y + 0.95 + 0.12 * (k % 4), z - 0.02], 0.035, STAKE, true); }
}

/** Moulded concrete niche open to the road, its cheeks cut back towards the foot. */
function niche() {
  const [x, z] = NICHE, yaw = 0.86, c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v, h) => [x + c * u - s * v, h, z + s * u + c * v], base = NICHE_FLOOR, tone = 0xc9c5ba;
  castSlab(at, [[-0.72, -0.42], [0.72, -0.42], [0.72, 0.6], [-0.72, 0.6]], () => base, base - 0.5, tone);
  castSlab(at, [[-0.72, -0.52], [0.72, -0.52], [0.72, -0.42], [-0.72, -0.42]], () => base + 1, base - 0.5, tone);
  const cheek = sawnBoard(new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, -0.44], [0.18, -0.2], [0.02, 0], [-0.04, 0.44], [-0.07, 0.5], [-0.5, 0.5]].map((q) => new T.Vector2(...q))));
  for (const u of [-0.67, 0.67]) { const [cx, , cz] = at(u, 0.08, 0); object(cheek, "plaster", cx, base + 0.5, cz, 1, 1, 0.1, -yaw - Math.PI / 2, tone); }
  const [hx, , hz] = at(0.08, 0.02, 0);
  hydrant(hx, hz, yaw, base - 0.24);
}

export function addMeadowShed() {
  shed();
  trunks();
  pile([167.2, 242.7], [171.9, 249.1], 1.3, 1.45, 0xa4aaa8, 900, 0.2);
  // Below the road, under the ashes: where the cadastre still has building 108.
  pile([196.4, 288.3], [200.6, 294], 1.2, 1.25, 0x9aa19f, 904, 0.35);
  garden();
  niche();
}
