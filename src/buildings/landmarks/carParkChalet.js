// Chalet 31, below the car park of the church: boards with cover strips over a low white base, broad roof of grey steel with its rows of snow stops.
// East and north fronts measured on the panoramas BGK_W6, 8mpWlK and Z56dnu (October 2024); roof, chimneys and balcony on the PCRS orthophoto,
// levels of the roof on the LiDAR. The west and south fronts are seen by no photograph: their openings follow the floors and the balcony.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { carParkChaletAt as plan, ENTRANCE } from "../../world/carParkChalet.js";
import { getBuildingContext } from "../context.js";
import { closedShutters } from "../facades/helpers.js";
import { roofing } from "../houseKit.js";
import { casement, door, leaf } from "../joinery.js";
import { battens, planSides } from "../planSides.js";
import { beam, box, fixtureBox, segment } from "../primitives.js";
import { roofStack } from "../roofFittings.js";

const W = 2.42, E = 10.3, N = 0.92, S = 14.93, RIDGE = 10.5, ROOF = { w: 0, e: 11.15, n: 0, s: 16.35 };
const BASE = 56.06, DECK = 53.38, YAW = Math.atan2(0.4155, 0.9096);
const WHITE = 0xd3cfc2, BOARDS = 0xe39052, HONEY = 0xe0ac66, FRAME = 0x4b2c20, SHEET = 0x87949a, TIMBER = 0x8a5a3a;
const { south, north, east, west } = planSides(plan, { across: [W, E], along: [N, S] });
const slope = (v) => (v < RIDGE ? 57 + 0.4035 * v : 61.237 - 0.418 * (v - RIDGE)), under = (v) => slope(v) - 0.07;
const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const hole = (a, b, y0, y1) => ({ a: Math.min(a, b), b: Math.max(a, b), y0, y1, depth: 0.12, reveal: FRAME });
const meadow = (u, v) => ground(...plan(u, v)) - 0.3;

/** Window of the side `f` in the place `h` left in its wall. */
function glaze(f, h, columns = 1) {
  const [u0, u1] = [f.map(h.a), f.map(h.b)].sort((p, q) => p - q);
  casement(f.e, { ...h, u0, u1 }, { columns, rows: 1, shade: FRAME, pane: 0x39434a });
}
const shut = (f, h) => closedShutters(f.e, f.map((h.a + h.b) / 2), (h.y0 + h.y1) / 2, h.b - h.a, h.y1 - h.y0, HONEY, { leaves: 1 });

function eastFront() {
  const f = east(E), foot = (v) => meadow(E + 0.15, v), low = [hole(9.99, 10.56, 55.16, 56.0), hole(7.55, 8.12, 55.16, 56.0)];
  const high = [hole(11.72, 12.57, 57.56, 58.84), hole(8.17, 9.02, 57.56, 58.84), hole(5.58, 6.2, 57.22, 58.08)], store = hole(12.78, 14.05, 54.8, 55.98), hatch = hole(2.94, 4.22, 54.38, 55.46);
  f.panel("plaster", 6.75, S, foot, BASE, WHITE, low);
  f.panel("plaster", N, 2.9, foot, 55.5, WHITE);
  f.panel("timber", 6.75, S, BASE, under, BOARDS, high.slice(0, 2), [RIDGE]);
  f.panel("timber", 2.9, 6.75, foot, under, BOARDS, [high[2]]);
  f.panel("timber", N, 2.9, 55.5, under, BOARDS);
  battens(f, 6.8, S, BASE - 0.03, under, BOARDS, 0.23, high);
  battens(f, 2.95, 6.75, (v) => foot(v) + 0.2, under, BOARDS, 0.23, [high[2], hatch]);
  battens(f, N, 2.9, 55.47, under, BOARDS, 0.23);
  for (const h of [...low, ...high]) glaze(f, h);
  for (const h of low) f.put("aged", (h.a + h.b) / 2, h.y0 - 0.03, 0.05, 0.72, 0.06, 0.14, 0xb5b2a8);
  shut(f, store);
  shut(f, hatch);
}

function northFront() {
  const f = north(N), foot = (u) => meadow(u, N - 0.15), top = () => under(N), small = hole(7.38, 8.04, 55.82, 56.45), wide = hole(4.29, 5.42, 54.0, 55.44), entry = { ...hole(3.22, 4.18, ENTRANCE, 53.08), depth: 0.2, solid: true };
  f.panel("plaster", W, 9.45, foot, 53.26, WHITE, [entry]);
  f.panel("plaster", W, 3.83, 53.26, top, WHITE);
  f.panel("plaster", 9.45, E, foot, 55.52, WHITE);
  f.panel("timber", 3.83, 9.45, 53.26, top, BOARDS, [small, wide]);
  f.panel("timber", 9.45, E, 55.52, top, BOARDS);
  battens(f, 3.86, 9.42, 53.24, top, BOARDS, 0.23, [small, wide]);
  battens(f, 9.48, E, 55.5, top, BOARDS, 0.23);
  glaze(f, small);
  glaze(f, wide, 2);
  // Entrance on the drive, its number beside it.
  const inner = { ...f.e, at: (u, y, d) => f.e.at(u, y, d - 0.2) };
  door(inner, Math.min(f.map(entry.a), f.map(entry.b)), Math.max(f.map(entry.a), f.map(entry.b)), entry.y0, entry.y1, { glazed: true, shade: FRAME });
  f.put("aged", 3.7, ENTRANCE - 0.09, 0.42, 1.5, 0.18, 0.96, 0xa9a69c);
  f.put("paint", 2.86, 52.75, 0.012, 0.2, 0.14, 0.02, 0x2f4a86);
}

/** The two fronts on the balcony: garages under it, french windows on it. */
function valleyFronts() {
  const f = west(W), foot = (v) => meadow(W - 0.15, v), doors = [hole(9.2, 10.9, DECK + 0.06, 55.5), hole(4.4, 6.1, DECK + 0.06, 55.5)], bays = [hole(8.1, 10.6, 50.5, 52.7), hole(4.6, 7.1, 50.5, 52.7)].map((h) => ({ ...h, solid: true, reveal: WHITE })), high = [hole(9.8, 10.8, 57.4, 58.6)], attic = [...doors, ...high];
  f.panel("plaster", N, S, foot, DECK, WHITE, bays);
  f.panel("timber", N, S, DECK, under, BOARDS, attic, [RIDGE]);
  battens(f, N, S, DECK - 0.02, under, BOARDS, 0.23, doors);
  for (const h of attic) glaze(f, h, 2);
  for (const h of bays) for (let k = 0; k < 11; k++) f.put("timber", mix(h.a, h.b, (k + 0.5) / 11), (h.y0 + h.y1) / 2, -0.08, (h.b - h.a) / 11 - 0.008, h.y1 - h.y0, 0.05, color(0x9a6238).multiplyScalar(0.92 + 0.05 * ((k * 5) % 4)));
  const g = south(S), below = (u) => meadow(u, S + 0.15), way = hole(2.75, 3.75, DECK + 0.06, 55.5), rooms = [hole(5.4, 6.6, 54.3, 55.5), hole(8.0, 9.2, 54.3, 55.5)], loft = [hole(4.2, 5.1, 57.0, 58.1), hole(7.4, 8.3, 57.0, 58.1)];
  g.panel("plaster", W, E, below, BASE, WHITE, [way, ...rooms]);
  g.panel("timber", W, E, BASE, () => under(S), BOARDS, loft);
  battens(g, W, E, BASE - 0.03, () => under(S), BOARDS, 0.23, loft);
  for (const h of [way, ...loft]) glaze(g, h);
  for (const h of rooms) { glaze(g, h, 2); g.put("aged", (h.a + h.b) / 2, h.y0 - 0.03, 0.05, 1.4, 0.06, 0.14, 0xb5b2a8); for (const s of [-1, 1]) { const c = [s < 0 ? h.a - 0.63 : h.b + 0.03, s < 0 ? h.a - 0.03 : h.b + 0.63].map(g.map); leaf(g.e, Math.min(...c), Math.max(...c), h.y0, h.y1, HONEY, { hinge: -s }); } }
}

/** Balcony under the deep eave of the west side, carried round the corner as far as the french window of the south front. */
function balcony() {
  const out = 0.72, end = 16.75, stop = 3.95, plank = (a, b, y, tone) => beam("timber", at(...a, y), at(...b, y), 0.135, color(BOARDS).multiplyScalar(tone), false, 0.04);
  for (let k = 0; k < 12; k++) plank([mix(out, W, (k + 0.5) / 12), N], [mix(out, W, (k + 0.5) / 12), end], DECK - 0.02, 0.8 + 0.05 * ((k * 5) % 6));
  for (let k = 0; k < 13; k++) plank([W, mix(S, end, (k + 0.5) / 13)], [stop, mix(S, end, (k + 0.5) / 13)], DECK - 0.02, 0.8 + 0.05 * ((k * 5) % 6));
  for (let v = N + 0.12; v < end; v += 1.96) beam("timber", at(v > S ? stop : W + 0.1, v, DECK - 0.13), at(out + 0.02, v, DECK - 0.13), 0.12, TIMBER, false, 0.18);
  beam("timber", at(out + 0.05, N, DECK - 0.31), at(out + 0.05, end, DECK - 0.31), 0.16, TIMBER, false, 0.18);
  for (const [u, v] of [[out + 0.05, N + 0.1], [out + 0.05, 5.4], [out + 0.05, 10], [out + 0.05, 14.4], [out + 0.05, end - 0.1], [stop - 0.1, end - 0.1]]) {
    const low = ground(...plan(u, v)), [x, z] = plan(u, v);
    box("timber", x, (low + 0.12 + DECK - 0.4) / 2, z, 0.17, DECK - 0.4 - low - 0.12, 0.17, YAW, TIMBER);
    box("aged", x, low + 0.02, z, 0.34, 0.24, 0.34, YAW, 0xa3a096);
  }
  // Upright boards between two rails, as on the orthophoto.
  const line = [[W, N + 0.05], [out + 0.05, N + 0.05], [out + 0.05, end - 0.05], [stop - 0.05, end - 0.05], [stop - 0.05, S]];
  for (let i = 1; i < line.length; i++) {
    const e = segment(plan(...line[i - 1]), plan(...line[i]), 1), n = Math.round(e.len / 0.19);
    for (const [y, high] of [[0.14, 0.09], [0.86, 0.09]]) beam("timber", e.at(0, DECK + y, 0), e.at(e.len, DECK + y, 0), 0.045, TIMBER, false, high);
    beam("timber", e.at(-0.04, DECK + 0.99, 0), e.at(e.len + 0.04, DECK + 0.99, 0), 0.13, TIMBER, false, 0.05);
    for (let k = 0; k < n; k++) fixtureBox(e, "timber", (e.len * (k + 0.5)) / n, DECK + 0.51, 0, 0.12, 0.88, 0.028, color(0x9c5a3a).multiplyScalar(0.9 + 0.05 * ((k * 5) % 5)));
    for (let k = 0, m = Math.max(1, Math.round(e.len / 2.2)); k <= m; k++) beam("timber", e.at((e.len * k) / m, DECK - 0.02, 0), e.at((e.len * k) / m, DECK + 0.97, 0), 0.09, TIMBER);
  }
}

function roof() {
  const { batches } = getBuildingContext(), v = (x, z) => 0.4155 * (x - 194) + 0.9096 * (z - 120.1), u = (x, z) => 0.9096 * (x - 194) - 0.4155 * (z - 120.1);
  const ring = (v0, v1) => [[ROOF.w, v0], [ROOF.e, v0], [ROOF.e, v1], [ROOF.w, v1]].map((p) => plan(...p)), on = (x, z) => slope(v(x, z));
  roofing([[ring(ROOF.n, RIDGE), on, "zinc", SHEET], [ring(RIDGE, ROOF.s), on, "zinc", SHEET]], ([x, , z]) => [u(x, z), v(x, z)], { fascia: 0x9a938a, timber: TIMBER });
  // Ridge cap, then the rows of folded stops that hold the snow.
  for (const s of [-1, 1]) beam("paint", at(ROOF.w, RIDGE + s * 0.09, slope(RIDGE) - 0.015), at(ROOF.e, RIDGE + s * 0.09, slope(RIDGE) - 0.015), 0.2, 0x8f999c, false, 0.025);
  const hook = color(0x3f494e), row = (line, turned) => {
    const s = line < RIDGE ? -1 : 1, front = line + s * 0.05;
    for (let k = 0; k < 20; k++) {
      const a = ROOF.w + 0.42 + (k + (turned ? 0.5 : 0)) * 0.524;
      if (a > ROOF.e - 0.3) continue;
      const list = [at(a, line, slope(line) + 0.012), at(a + 0.25, line, slope(line) + 0.012), at(a + 0.25, front, slope(front) + 0.075), at(a, front, slope(front) + 0.075)], back = [at(a, front, slope(front)), at(a + 0.25, front, slope(front)), list[2], list[3]];
      for (const q of [list, back]) { batches.paint.quad(...q, hook); batches.paint.quad(...q.slice().reverse(), hook); }
    }
  };
  for (const [k, line] of [0.5, 2.1, 3.75, 5.4, 7.05, 8.7, 12.0, 13.4, 14.7, 15.8].entries()) row(line, k % 2 === 1);
  for (const [a, b, wide, top] of [[4.25, 4.8, 0.52, 60.42], [6.4, 9.35, 0.72, 62.0]]) roofStack(plan(a, b), slope(b) - 0.25, top, wide, YAW, 0xc2baa9);
}

export function addCarParkChalet() {
  eastFront();
  northFront();
  valleyFronts();
  balcony();
  roof();
}
