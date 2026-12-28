// Barn 117 beside the bend of the village street: two sliding doors of silvered boards under a beam, dark sheets with folded snow stops, a storey of
// concrete blocks down the bank. Panoramas nDkDBQnF (front), pLE1HE and iW2WS_80 (west), L4sGqdo5 (east), October 2024; roof of the IGN LiDAR and
// lean-to of the Savoie PCRS. The back, which no picture shows, is drawn by logic; the bus sign, the meter box and the pole are left out.
import { color, noise } from "../../core/utils.js";
import { busBarnAt, busBarnSill as SILL } from "../../world/busBarn.js";
import { ground } from "../../world/grids.js";
import { weathered, worn } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { roofing } from "../houseKit.js";
import { planSides, plankDoor } from "../planSides.js";
import { beam } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { sheetRib, steelSheets } from "../steelSheets.js";

const at = busBarnAt;
const back = (x, z) => { const [dx, dz] = [x + 136.8, z - 240.6]; return [-0.68 * dx - 0.7333 * dz, 0.7333 * dx - 0.68 * dz]; };
const EAST = -0.1, WEST = 5.8, FRONT = 0.85, BACK = -4.6, BEAM = -11.12, BOARDS = -13.72, RIDGE = 2.86;
const [U0, U1, V0, V1] = [-0.72, 6.42, -5.4, 1.5];
const roof = (u) => (u < RIDGE ? -11 + 0.585 * u : -9.327 - 0.565 * (u - RIDGE)), under = (u) => roof(u) - 0.1;
const tone = (hex, k) => color(hex).multiplyScalar(k), spot = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; };
const SILVER = tone(0xa09584, 1.85), GREY = tone(0x7c7062, 1.75), TAR = tone(0x5e3c28, 1.6), EMBER = tone(0xa2561f, 1.75), WOOD = tone(0x7e5c42, 1.6), SHEET = 0x3f474a, RIB = 0x4c5558, BLOCK = 0xbab6aa;
const f = planSides(at, { across: [EAST, WEST], along: [BACK, FRONT] });

/** Boards bleached at their foot, still brown where the eave keeps them dry, a few of them with an ember streak. */
const bleached = (seed, foot, head) => (k) => {
  const own = noise(k * 5.7 + seed), pale = SILVER.clone().lerp(GREY, own).multiplyScalar(0.84 + 0.26 * noise(k * 8.9 + seed)), dark = TAR.clone().lerp(EMBER, noise(k * 3.1 + seed) ** 3).multiplyScalar(0.86 + 0.24 * own), turn = foot + (head - foot) * (0.45 + 0.3 * noise(k * 7.7 + seed));
  return { levels: [turn, (turn + head) / 2], shade: (y) => pale.clone().lerp(dark, Math.min(1, Math.max(0, (y - turn + 0.5) / (head - turn + 0.2)))) };
};
const brown = (seed) => (k) => { const own = TAR.clone().lerp(EMBER, 0.55 * noise(k * 4.3 + seed) ** 2).multiplyScalar(0.8 + 0.34 * noise(k * 9.1 + seed)); return { shade: () => own }; };

function front() {
  const s = f.south(FRONT), soil = (u) => ground(...at(u, FRONT + 0.2)) - 0.3;
  s.panel("timber", EAST, WEST, SILL, under, 0x2c2018, [], [RIDGE]);
  s.panel("aged", EAST, WEST, soil, SILL + 0.02, 0xa8a294);
  weathered(s, EAST, WEST, BEAM, (u) => under(u) - 0.02, brown(2), { pitch: 0.16 });
  weathered(s, EAST, 0.32, SILL, () => BEAM, bleached(3, SILL, BEAM), { pitch: 0.16 });
  weathered(s, 5.12, WEST, SILL, () => BEAM, brown(4), { pitch: 0.165 });
  // The two leaves, hung before the wall from a rail of steel.
  for (const [a, b, seed] of [[0.26, 2.86, 5], [2.89, 5.16, 6]]) weathered(s, a, b, SILL + 0.05, () => BEAM - 0.16, bleached(seed, SILL, BEAM), { pitch: 0.125, out: 0.115, ragged: 0.012 });
  s.put("timber", 2.85, SILL + 0.2, 0.09, 5.2, 0.12, 0.05, GREY);
  s.put("paint", 3.02, SILL + 0.62, 0.155, 0.19, 1.15, 0.012, 0xa9aaa4);
  s.put("timber", 2.86, BEAM + 0.03, 0.1, 5.2, 0.2, 0.2, WOOD);
  s.put("paint", 2.86, BEAM - 0.13, 0.16, 5.5, 0.06, 0.05, 0x4a3f38);
  for (const u of [0.55, 1.75, 2.72, 3.03, 3.8, 4.8]) s.put("paint", u, BEAM - 0.16, 0.18, 0.06, u > 2.6 && u < 3.1 ? 0.75 : 0.42, 0.02, 0x3c3431);
  s.put("aged", 2.85, SILL - 0.05, 0.16, WEST - EAST + 0.1, 0.12, 0.36, 0xb2a488);
}

/** West side on its storey of blocks, with the cellar door; east side behind its hedge, back over the garden. */
function sides() {
  const soil = (s) => (t) => { const [x, , z] = s.point(t, 0, 0.25); return ground(x, z) - 0.35; };
  const w = f.west(EAST), e = f.east(WEST), n = f.north(BACK), door = { a: -0.55, b: 0.35, y0: ground(...at(WEST + 0.3, -0.1)) + 0.05, y1: -14.2, depth: 0.11, solid: true, reveal: 0x5c5850 };
  for (const [s, edge, seed, holes] of [[w, EAST, 7, []], [e, WEST, 8, [door]]]) {
    s.panel("timber", BACK, FRONT, BOARDS, () => under(edge), 0x2c2018);
    weathered(s, BACK, FRONT, BOARDS - 0.08, () => under(edge) - 0.02, bleached(seed, BOARDS, -11), { pitch: 0.15, ragged: 0.07 });
    s.panel("block", BACK, FRONT, soil(s), BOARDS + 0.02, BLOCK, holes);
  }
  plankDoor(e, door, 0x5a4636, 7);
  n.panel("timber", EAST, WEST, BOARDS, under, 0x2c2018, [], [RIDGE]);
  weathered(n, EAST, WEST, BOARDS - 0.08, (u) => under(u) - 0.02, bleached(9, BOARDS, -10.4), { pitch: 0.16, ragged: 0.06 });
  const gate = { a: 1.4, b: 3.4, y0: -18.05, y1: -16.15, depth: 0.11, solid: true };
  n.panel("block", EAST, WEST, soil(n), BOARDS + 0.02, BLOCK, [gate]);
  plankDoor(n, gate, 0x7a5f48, 14);

  // Lean-to of pale sheets on its posts, along the garden.
  const { paint, timber } = getBuildingContext().batches, slope = (v) => -15.85 + 0.27 * (v - BACK), p = (u, v, h) => spot(u, v, slope(v) + h), [a, b, low] = [-0.15, 5.35, -6.75];
  paint.quad(...skyward([p(a, BACK, 0), p(b, BACK, 0), p(b, low, 0), p(a, low, 0)]), color(0x6e7f86), [[0, 0], [5.5, 0], [5.5, 2.2], [0, 2.2]]);
  timber.quad(...skyward([p(a, BACK, -0.04), p(b, BACK, -0.04), p(b, low, -0.04), p(a, low, -0.04)]).reverse(), WOOD, [[0, 0], [0, 5.5], [2.2, 5.5], [2.2, 0]]);
  for (let u = a + 0.1; u < b; u += 0.33) sheetRib((d, x, h) => p(x, BACK - d, h), u, 0.02, BACK - low, color(0x7c8c92));
  for (const u of [0.1, 1.8, 3.5, 5.1]) { beam("timber", p(u, low + 0.2, -0.12), spot(u, low + 0.2, ground(...at(u, low + 0.2)) - 0.2), 0.13, WOOD); beam("timber", p(u, BACK, -0.1), p(u, low + 0.05, -0.1), 0.09, WOOD, false, 0.12); }
  beam("timber", p(a, low + 0.2, -0.2), p(b, low + 0.2, -0.2), 0.12, WOOD, false, 0.14);

  // Rail of the bank at the corner of the street.
  const stake = (u, v) => ground(...at(u, v)), [g, h] = [stake(6.25, 1.7), stake(7.05, 0.95)];
  for (const [u, v, y] of [[6.25, 1.7, g], [7.05, 0.95, h]]) beam("paint", spot(u, v, y - 0.2), spot(u, v, y + 0.92), 0.022, 0x6a625a, true);
  beam("paint", spot(6.25, 1.7, g + 0.92), spot(7.05, 0.95, h + 0.92), 0.022, 0x6a625a, true);
}

function covering() {
  const uv = ([x, , z]) => back(x, z).map((t) => t / 2), slope = (x, z) => roof(back(x, z)[0]), plan = (a, b) => [at(a, V0), at(b, V0), at(b, V1), at(a, V1)];
  roofing([[plan(U0, RIDGE), slope, "paint", SHEET], [plan(RIDGE, U1), slope, "paint", SHEET]], uv, { fascia: 0x4b5254, timber: WOOD, gutters: 0x5c6466 });
  for (const way of [-1, 1]) steelSheets((d, v, h) => spot(RIDGE + way * d, v, roof(RIDGE + way * d) + h), () => (way < 0 ? RIDGE - U0 : U1 - RIDGE), V0, V1, { cap: RIB, stops: 1.15, turned: way < 0 });
  const { paint } = getBuildingContext().batches;
  for (const [end, way] of [[U0, -1], [U1, 1]]) {
    const cap = [spot(RIDGE, V0, roof(RIDGE) + 0.06), spot(RIDGE, V1, roof(RIDGE) + 0.06), spot(RIDGE + 0.16 * way, V1, roof(RIDGE + 0.16 * way) + 0.045), spot(RIDGE + 0.16 * way, V0, roof(RIDGE + 0.16 * way) + 0.045)];
    paint.quad(...skyward(cap), color(RIB), [[0, 0], [7, 0], [7, 0.16], [0, 0.16]]);
    // Verges: broad folded cap over the edge of the sheets.
    for (const v of [V0 - 0.02, V1 + 0.02]) beam("paint", spot(RIDGE, v, roof(RIDGE) - 0.06), spot(end, v, roof(end) - 0.06), 0.035, 0x565e60, false, 0.24);
  }
  for (const u of [0.1, 1.5, RIDGE, 4.25, 5.65]) for (const [a, b] of [[FRONT - 0.1, V1 - 0.06], [BACK + 0.1, V0 + 0.06]]) beam("timber", spot(u, a, roof(u) - 0.26), spot(u, b, roof(u) - 0.26), 0.17, worn(WOOD, u + 2), false, 0.2);
}

export function addBusBarn() {
  front();
  sides();
  covering();
}
