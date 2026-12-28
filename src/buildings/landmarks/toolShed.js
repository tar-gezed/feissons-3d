// Shed 27 at the foot of the old street of Le Villard: bare cinder blocks under brown boards bleached by the rain, a door of old planks on its rail along the
// street, a red-brown one above, and the lean-to over the kitchen garden. Panoramas ysMQ7m13, xjxAK4Vq (street), HPncx6R1, WOFY45BA, OsHs3A1K (south), 7Z4tWtiN
// (north), October 2024, on the IGN LiDAR and the Savoie PCRS. The slates stored on its roof, the machines and the pipes of the works are left out.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { LANE_SILL, laneShedAt } from "../../world/laneShed.js";
import { weathered, worn } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { planSides } from "../planSides.js";
import { beam, fixtureBox, plank, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets, zincPatches } from "../rustySheets.js";
import { signBoard } from "../signBoards.js";
import { PAN, sheetRib, snowStop } from "../steelSheets.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { wireMesh } from "../wireMesh.js";
import { sash } from "./crossedFarm.js";
import { corrugated } from "./logShelters.js";

const S = 9.53, RIDGE = 4, EAST = 0.68, NORTH = -0.62, SOUTH = 10.54, BLOCK = 0xc2bfb3, CEMENT = 0xb9b4a6;
const tone = (hex, k) => color(hex).multiplyScalar(k);
const RED = tone(0x7c4630, 1.6), DARK = tone(0x6a3c2a, 1.5), SILVER = tone(0xa89a86, 1.7), GREY = tone(0x7c6c5e, 1.65), FRAME = tone(0x8c4a2c, 1.5), SOFFIT = tone(0x6c3a26, 1.5);
const SHEET = 0x68757a, RIB = 0x748287, GUTTER = 0x6c7476;
const roof = (v) => -21.3 - (v < RIDGE ? 0.2 * (RIDGE - v) : 0.17 * (v - RIDGE)), under = (v) => roof(v) - 0.14;
/** West walls: of the north part, of the south one; edges of their roofs. */
const westN = (v) => mix(-4.73, -5.33, v / RIDGE), westS = (v) => mix(-4.05, -5.8, (v - RIDGE) / (S - RIDGE)), edgeN = (v) => mix(-5, -5.75, (v - NORTH) / (RIDGE - NORTH)), edgeS = (v) => mix(-4.2, -6.2, (v - RIDGE) / (SOUTH - RIDGE));
const at = (u, v, y) => { const [x, z] = laneShedAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...laneShedAt(u, v));
const f = planSides(laneShedAt, { across: [-6, 0], along: [0, S] });

/** Upright boards as far as the roof: the rain has silvered them from the foot, `rain(t)` its height there. */
const boards = (s, a, b, low, high, { rain = () => 0, holes = [] } = {}) => weathered(s, a, b, low, high, (k, t) => {
  const own = noise(k * 5.3 + a * 2.1), red = RED.clone().lerp(DARK, noise(k * 3.1 + a)).multiplyScalar(0.86 + 0.3 * own), silver = SILVER.clone().lerp(GREY, 0.8 * noise(k * 7.7 + b)), wet = rain(t) * (0.75 + 0.5 * own);
  return wet ? { shade: (y) => silver.clone().lerp(red, Math.min(1, Math.max(0, (y - low - wet + 0.3) / 0.6))), levels: [low + wet - 0.3, low + wet, low + wet + 0.3] } : { shade: () => red };
}, { holes });

function street() {
  const s = f.east(0), pane = { a: 2.28, b: 3.68, y0: -24.1, y1: -22.86, depth: 0.2 }, door = { a: 4.68, b: 8.61, y0: LANE_SILL, y1: -25.79, depth: 0.16, solid: true, reveal: CEMENT };
  s.panel("block", 0, S, (v) => Math.min(soil(0.5, v), soil(-0.3, v)) - 0.5, under, BLOCK, [pane, door], [RIDGE]);
  sash(s, pane, 2, { shade: FRAME });
  boards(s, -0.02, pane.b + 0.02, -22.82, under);
  boards(s, pane.b + 0.03, S + 0.04, -24.1, under, { rain: (v) => 1.15 - 0.045 * (v - 4) });
  // Bond course and rough mortar over the door.
  s.put("aged", 2.3, -25.42, 0.006, 4.5, 0.2, 0.014, CEMENT);
  s.put("roughcast", 6.45, -25.42, 0.008, 3.8, 0.44, 0.02, 0xaaa698);
  s.put("aged", 6.65, -25.71, 0.012, 4.1, 0.15, 0.03, CEMENT);
  // Sliding door of old planks on its rail.
  const n = 26, w = (door.b - door.a) / n;
  s.put("paint", (door.a + door.b) / 2, (door.y0 + door.y1) / 2, -0.13, door.b - door.a, door.y1 - door.y0, 0.02, 0x171310);
  for (let k = 0; k < n; k++) s.put("timber", door.a + w * (k + 0.5), (door.y0 + door.y1) / 2, -0.09, w - 0.007, door.y1 - door.y0 - 0.02, 0.035, worn(GREY, k * 2.3, 0.4));
  s.put("paint", 7.02, -25.76, 0.075, 4.9, 0.055, 0.05, 0x5c4034);
  for (const v of [5.05, 6.2, 7.94, 8.9]) s.put("paint", v, -25.7, 0.045, 0.06, 0.12, 0.09, 0x6a4c3e);
  for (const v of [6.2, 7.94]) s.put("timber", v, -26.02, 0.012, 0.07, 0.5, 0.05, worn(FRAME, v));
  s.put("paint", 4.8, -27.1, -0.05, 0.2, 0.06, 0.05, 0x7c5a48);
  // Ledge of the house, held by white stones beside the door.
  renderedWall([laneShedAt(0.42, 2.75), laneShedAt(0.42, 4.6)], { width: 0.84, topAt: () => -27.3, shade: 0xbab5a8, material: "masonry", base: (x, z) => ground(x, z) - 0.4 });
  signBoard("piedRoche", s.e, s.map(8.98), -25.33, 0.04, { thick: 0.016, rear: 0x6b3a26 });
}

function south() {
  const s = f.south(S), W = westS(S), step = -3.04, high = [{ a: -4.68, b: -3.53, y0: -24.32, y1: -23.14 }, { a: -2.5, b: -1.33, y0: -24.32, y1: -23.14 }], low = [{ a: -4.82, b: -3.56, y0: -26.94, y1: -25.87 }, { a: -2.58, b: -1.42, y0: -26.94, y1: -25.82 }].map((h) => ({ ...h, depth: 0.2 }));
  const holes = high.map((h) => ({ ...h, depth: 0.26, reveal: RED })), top = () => under(S);
  s.panel("block", W, 0, (u) => Math.min(soil(u, S + 0.3), soil(u, S - 0.3)) - 0.4, top, BLOCK, [...holes, ...low]);
  boards(s, W - 0.03, step, -25.84, top, { holes: high });
  boards(s, step, 0.05, -25.27, top, { holes: high });
  for (const h of [...holes, ...low]) sash(s, h, 2, { shade: FRAME });
  for (const h of holes) for (const u of [h.a - 0.035, h.b + 0.035]) s.put("timber", u, (h.y0 + h.y1) / 2, 0.04, 0.07, h.y1 - h.y0 + 0.02, 0.07, worn(RED, u, 0.1));
  for (const h of holes) for (const y of [h.y0 - 0.03, h.y1 + 0.03]) s.put("timber", (h.a + h.b) / 2, y, 0.045, h.b - h.a + 0.14, 0.06, 0.08, worn(RED, y, 0.1));
  // Mesh behind one leaf.
  const [first] = holes;
  for (let k = 1; k < 7; k++) s.put("paint", mix(-4.1, first.b - 0.05, k / 7), (first.y0 + first.y1) / 2, -0.1, 0.012, 1.1, 0.012, 0x2c2724);
  for (let k = 1; k < 13; k++) s.put("paint", (-4.1 + first.b - 0.05) / 2, mix(first.y0 + 0.05, first.y1 - 0.05, k / 13), -0.1, 0.5, 0.012, 0.012, 0x2c2724);
}

function north() {
  const s = f.north(0), W = westN(0), foot = -25.74, head = -22.66;
  s.panel("block", W, 0, (u) => Math.min(-26.4, soil(u, -0.3) - 0.4), () => under(0), BLOCK);
  s.put("aged", W / 2, foot - 0.33, 0.12, -W - 0.02, 0.62, 0.26, 0xaaa69a);
  // Panel of ribbed sheets painted red brown, on its rail of wood.
  const [a, b] = [-4.4, -0.05], n = 16;
  s.put("paint", (a + b) / 2, (foot + head) / 2, 0.07, b - a, head - foot - 0.04, 0.04, 0x9a5c4e);
  for (let k = 0; k <= n; k++) s.put("paint", mix(a + 0.02, b - 0.02, k / n), (foot + head) / 2, 0.1, 0.03, head - foot - 0.04, 0.026, 0xa86858);
  s.put("timber", W / 2 + 0.05, head + 0.06, 0.11, -W, 0.15, 0.12, worn(SILVER, 4));
  for (const u of [-3.95, -0.7]) s.put("paint", u, head, 0.17, 0.06, 0.2, 0.03, 0x4a3a32);
  const w = planSides((u, v) => laneShedAt(westN(v) + u, v), { across: [-1, 1], along: [0, RIDGE] }).west(0), back = planSides((u, v) => laneShedAt(westS(v) + u, v), { across: [-1, 1], along: [RIDGE, S] }).west(0);
  w.panel("block", 0, RIDGE, (v) => Math.min(soil(westN(v) - 0.3, v), -26) - 0.5, under, BLOCK);
  back.panel("block", RIDGE, S, (v) => soil(westS(v) - 0.3, v) - 0.5, under, BLOCK);
  f.south(RIDGE).panel("block", westN(RIDGE), westS(RIDGE), soil(-4.8, 4.4) - 0.5, () => under(RIDGE), BLOCK);
  // Bond courses seen on the garden side.
  back.put("aged", (RIDGE + S) / 2, -24.05, 0.006, S - RIDGE, 0.2, 0.014, CEMENT);
}

function covering() {
  const { paint, timber } = getBuildingContext().batches, lid = color(RIB), hollow = color(0x23282a);
  for (const [end, edge, way] of [[NORTH, edgeN, -1], [SOUTH, edgeS, 1]]) {
    const run = Math.abs(end - RIDGE), slope = (d, u, h) => at(u, RIDGE + way * d, roof(RIDGE + way * d) + h), v = (d) => RIDGE + way * d;
    const outline = (h) => [slope(0, EAST, h), slope(run, EAST, h), slope(run, edge(end), h), slope(0, edge(RIDGE), h)];
    paint.quad(...skyward(outline(0)), color(SHEET));
    timber.quad(...skyward(outline(-0.12)).reverse(), SOFFIT, [[0, 0], [run, 0], [run, 6], [0, 6]]);
    // The west edge cuts the sheets on the bias: every rib has its own two ends.
    const wide = edge(end) < edge(RIDGE), slant = (u) => ((u - edge(RIDGE)) / (edge(end) - edge(RIDGE))) * run, span = (u) => (u >= Math.max(edge(end), edge(RIDGE)) ? [0.12, run - 0.01] : wide ? [slant(u) + 0.03, run - 0.01] : [0.12, slant(u) - 0.03]);
    for (let k = Math.ceil((Math.min(edge(end), edge(RIDGE)) + 0.05) / PAN); k * PAN < EAST; k++) {
      const [from, to] = span(k * PAN);
      if (to - from > 0.15) sheetRib(slope, k * PAN, from, to, lid);
      if ((k + 1) * PAN > EAST) continue;
      const low = Math.max(from, span((k + 1) * PAN)[0]), long = Math.min(to, span((k + 1) * PAN)[1]);
      for (let d = long - 0.2 - (Math.abs(k % 2) * 1.1) / 2; d > low + 0.3; d -= 1.1) snowStop(slope, k * PAN + 0.04, (k + 1) * PAN - 0.04, d, lid, hollow, way < 0);
    }
    // Ridge sheet, planks of the verges, board and gutter of the eave.
    paint.quad(...skyward([slope(0, EAST + 0.02, 0.05), slope(0.16, EAST + 0.02, 0.042), slope(0.16, edge(RIDGE) - 0.02, 0.042), slope(0, edge(RIDGE) - 0.02, 0.05)]), lid);
    for (const [p, q] of [[EAST + 0.015, EAST + 0.015], [edge(RIDGE) - 0.015, edge(end) - 0.015]]) plank("paint", slope(0, p, -0.045), slope(run, q, -0.045), 0.02, 0.17, 0x5c6568);
    plank("timber", at(edge(end), end, roof(end) - 0.085), at(EAST, end, roof(end) - 0.085), 0.025, 0.15, SOFFIT);
    const g = (u) => at(u, v(run + 0.075), roof(end) - 0.09 - 0.012 * (EAST - u));
    beam("paint", g(EAST + 0.03), g(edge(end) - 0.03), 0.052, GUTTER, true);
  }
  // Purlins under the overhang of the street.
  for (const v of [0.12, RIDGE, S - 0.12]) beam("timber", at(-0.1, v, under(v) - 0.1), at(EAST - 0.1, v, under(v) - 0.1), 0.085, worn(RED, v));
  // Down pipe of the south eave, back to the corner of the wall.
  const u = edgeS(SOUTH) + 0.12, y = roof(SOUTH) - 0.2, corner = westS(S) - 0.07;
  beam("paint", at(u, SOUTH + 0.07, y), at(corner, S + 0.05, y - 0.72), 0.04, GUTTER, true);
  beam("paint", at(corner, S + 0.05, y - 0.7), at(corner, S + 0.05, soil(corner, S + 0.05) + 0.03), 0.04, GUTTER, true);
}

const NE = [-103.57, 325.62], NW = [-108.35, 325.2], SW = [-108.7, 328.75], SE = [-103.57, 329.3], FLOOR = -26, WHITE = 0xaeb0ab;

/** Lean-to over the garden: rusty sheets, posts, mesh and old white sheets on the south and the west, open to the north. */
function leanTo() {
  const height = (x) => -23.07 - 0.265 * (NE[0] - x), spot = (s, t) => [mix(mix(NE[0], NW[0], s), mix(SE[0], SW[0], s), t), mix(mix(NE[1], NW[1], s), mix(SE[1], SW[1], s), t)], run = 5, long = 3.7;
  rustySheets((d, t, h) => { const [x, z] = spot(d / run, t / long); return [x, height(x) + h, z]; }, run, long, { seed: 14, bare: zincPatches([[0.2, 5, 0, 3.7, 0.22], [4, 4.95, 0.1, 0.9, 0.85], [3.4, 5, 3.2, 3.7, 0.8], [1.6, 2.4, 3.3, 3.7, 0.5]]) });
  const south = segment(SW, SE, -1), front = segment(NW, NE, 1), end = segment(NW, SW, -1), half = 2.45, rail = -25.75;
  const under = ([x]) => height(x) - 0.06, stand = ([x, z], w = 0.13, low = FLOOR) => beam("timber", [x, low, z], [x, under([x]) - 0.02, z], w, worn(GREY, x + z));
  const along = (e, u, y = 0, d = 0) => { const [x, , z] = e.at(u, 0, d); return [x, y, z]; };
  castSlab((x, z, y) => [x, y, z], [[NE[0], NE[1] + 3.6], [SW[0], SW[1]], [NW[0], NW[1] - 0.6], [NE[0], NE[1] - 0.35]], () => FLOOR, -27, 0xa9a598, 3);
  for (const e of [south, end]) for (let k = 0, n = 6; k < n; k++) fixtureBox(e, "block", (e.len * (k + 0.5)) / n, (FLOOR - 28.3) / 2, -0.09, e.len / n, FLOOR + 28.3, 0.2, 0xaaa69a);
  for (const [e, spots] of [[south, [0.07, half, 3.85, south.len - 0.08]], [front, [0.07, 1.55, 3.15, front.len - 0.08]]]) {
    for (const u of spots) { const [x, , z] = along(e, u, 0, -0.08); stand([x, z]); }
    const [p, q] = [along(e, 0, 0, -0.08), along(e, e.len, 0, -0.08)];
    beam("timber", [p[0], height(p[0]) - 0.1, p[2]], [q[0], height(q[0]) - 0.1, q[2]], 0.1, worn(SILVER, e.len), false, 0.13);
  }
  // White sheets on the west half and round the corner, mesh as far as the wall of the shed.
  const sheet = (e, a, b, seed) => { const [p, q] = [along(e, a, 0, 0.02), along(e, b, 0, 0.02)]; corrugated([[p[0], FLOOR - 0.12, p[2]], [q[0], FLOOR - 0.12, q[2]], [q[0], under(q), q[2]], [p[0], under(p), p[2]]], WHITE, { rust: 0.15, seed }); };
  sheet(south, 0, half, 5); sheet(end, 0, end.len, 9);
  const [m, n] = [along(south, half + 0.05), along(south, south.len - 0.05)];
  wireMesh([[m[0], rail, under(m) - 0.04, m[2]], [n[0], rail, under(n) - 0.04, n[2]]], 0x6a5a50, { plain: true });
  beam("timber", along(south, half, rail, -0.03), along(south, south.len, rail, -0.03), 0.09, worn(SILVER, 2));
  beam("timber", along(south, half + 0.05, -24.95, -0.08), along(south, 3.8, -24.05, -0.08), 0.08, worn(FRAME, 3));

  // Dry-stone wall that holds the garden above the road.
  const bank = [[-103.9, 335.75], [-106.3, 335.45], [-109, 334.95], [-112, 334.25]];
  rubbleWall(bank, { topAt: (x, z) => ground(x, z - 1) + 0.15, width: 0.5, shade: 0xa7a194, cap: 0xaaa598, seed: 27 });
}

export function addToolShed() {
  street();
  south();
  north();
  covering();
  leanTo();
}

/** Openings of the south gable of the barn of 28, over the garden: block wall raised on an older render. */
export function addBarnGable() {
  const front = segment([-118.5, 315.5], [-111.8, 320.6], -1), west = segment([-125.1, 306.7], [-118.5, 315.5], -1);
  const dark = (e, u, y, w, h) => {
    fixtureBox(e, "paint", u, y, 0.012, w, h, 0.02, 0x1d1a18);
    fixtureBox(e, "plaster", u, y - h / 2 - 0.04, 0.03, w + 0.1, 0.08, 0.1, 0x8f8b82);
  };
  dark(front, 2.05, -19.05, 0.85, 0.9);
  dark(front, 5.12, -22.85, 0.72, 1.15);
  dark(west, 6.7, -18.35, 0.65, 0.75);
  dark(west, 2.45, -18.25, 0.55, 0.75);
  for (const [u, y, h] of [[7.4, -20.75, 0.9], [7.4, -22.45, 1.1], [1.1, -22.5, 1.05]]) {
    dark(west, u, y, 0.55, h);
    for (const s of [-1, 1]) fixtureBox(west, "timber", u + s * 0.26, y, 0.03, 0.06, h, 0.05, 0x7a5a48);
  }
  // Tall window in its white frame.
  dark(front, 2.35, -22.85, 0.68, 1.6);
  for (const s of [-1, 1]) fixtureBox(front, "paint", 2.35 + s * 0.4, -22.85, 0.03, 0.12, 1.72, 0.05, 0xb9b7b0);
  fixtureBox(front, "paint", 2.35, -21.99, 0.03, 0.92, 0.12, 0.05, 0xb9b7b0);
}
