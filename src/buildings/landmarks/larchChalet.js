// Larch chalet above the car park: great roof of folded sheets stepped at both eaves, balcony of grey boards with hearts on three sides, open shelter
// under it. Roof from the IGN LiDAR; walls and openings from Street View panoramas (October 2024) solved on it: cxYDtN, YrUZL-, mTTlcl and 8OSBMf from
// the east, OwuV7a, CGH9qL, lALM4H and jFlrzw from the south. Frame: `u` from the west eave, `v` from the north eave down to the car park.
import * as T from "three";
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { boardWall } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, benchAt, box, fixtureBox, object, openGlazing, sawnBoard, segment, setDoor } from "../primitives.js";
import { snowStops } from "../roofFittings.js";
import { ripRap } from "../stonework.js";
import { pipe } from "./heartChalet.js";
import { corrugated } from "./logShelters.js";

const at = (u, v) => [74.8 + 0.96358 * u - 0.26749 * v, -73.4 + 0.26749 * u + 0.96358 * v];
const LARCH = color(0xea8448).multiplyScalar(1.22), SHADED = color(0xe28a50).multiplyScalar(1.25), BEAMS = color(0xd27e4c).multiplyScalar(1.2), RAIL = 0xd6cfc2, GREYED = 0x9a9284, PALE = 0xe0b27c, CREAM = 0xe6dcc6, CAST = 0xaaa79d, SHEETS = 0x7d7b68;
/** Walls: west, east, north, south; edges of the balcony; levels. */
const W = 3.75, E = 12.45, N = 1.4, S = 9.5, OUT = { west: 0.55, east: 16.42, south: 11.2, north: 1.3 }, FLOOR = 74.5, RAILING = 75.58, YARD = 71.4, RIDGE = 8.35, STEP = 6.7;

const west = (u, v) => 77.66 + 0.4259 * u + 0.0132 * v, east = (u, v) => 84.717 - 0.4206 * u - 0.0092 * v, roof = (u, v) => Math.min(west(u, v), east(u, v)), under = (u, v) => roof(u, v) - 0.12;
const kit = houseKit(at), point = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; }, wood = (shade, k) => color(shade).multiplyScalar(0.86 + 0.06 * ((k * 7) % 5));

/** Two boards of the railing with the heart sawn across their joint. */
const HEART = (() => {
  const board = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map((p) => new T.Vector2(...p))), side = [[0, 0.13], [0.1, 0.175], [0.2, 0.17], [0.23, 0.12], [0.16, 0.05]];
  board.holes.push(new T.Path([...side, [0, -0.02], ...side.slice(1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new T.Vector2(x, y + 0.16))));
  return sawnBoard(board);
})();
/** Bracket curved from the wall (0, -1) to the purlin (1, 0). */
const BRACKET = sawnBoard(new T.Shape([[0, -1], [0.16, -0.98], [0.3, -0.7], [0.55, -0.42], [0.98, -0.2], [1, 0], [0.82, -0.02], [0.45, -0.2], [0.16, -0.5], [0, -0.78]].map((p) => new T.Vector2(...p))));

/** Railing from `a` to `b` on the edge `e`: wide boards, a heart every 1.25 m, handrail. */
function railing(e, a, b, shade) {
  const n = Math.round((b - a) / 0.139), w = (b - a) / n, yaw = Math.atan2(e.normal[0], e.normal[1]), low = FLOOR - 0.06, y = (low + RAILING) / 2, high = RAILING - low;
  for (let k = 0; k < n; k++) {
    if (k % 9 === 4 && k + 1 < n) { const [x, , z] = e.at(a + w * (k + 1), 0, 0); object(HEART, "timber", x, y, z, 2 * w - 0.006, high, 0.028, yaw, wood(shade, k)); k++; continue; }
    fixtureBox(e, "timber", a + w * (k + 0.5), y + 0.008 * (((k * 5) % 5) - 2), 0, w - 0.006, high, 0.028, wood(shade, k));
  }
  fixtureBox(e, "timber", (a + b) / 2, RAILING + 0.025, -0.03, b - a + 0.04, 0.05, 0.15, 0xc0ab8c);
  for (const h of [low + 0.2, RAILING - 0.2]) fixtureBox(e, "timber", (a + b) / 2, h, -0.045, b - a, 0.09, 0.05, wood(shade, 2));
}

/** Window in its deep frame of pale wood, under a lintel board. */
function framed(e, a, b, low, high, { door = false, lintel = true } = {}) {
  const u = (a + b) / 2, y = (low + high) / 2;
  openGlazing(e, u, y, b - a, high - low, PALE, door);
  if (lintel) fixtureBox(e, "timber", u, high + 0.19, 0.05, b - a + 0.5, 0.2, 0.09, LARCH);
}

function walls() {
  const larch = all([99, "timber", LARCH]), base = all([72.1, "plaster", CAST], [FLOOR, "plaster", CREAM]);
  // Upper storeys, between the balcony and the roof.
  const s = kit.wall([W, S], [E, S], -1, under, larch, { foot: FLOOR - 0.1, ridge: RIDGE }), x = (u) => u - W;
  const e = kit.wall([E, N], [E, S], 1, under, [[STEP - N, larch[0][1]], [99, larch[0][1]]], { foot: FLOOR - 0.1 }), v = (t) => t - N;
  kit.wall([W, N], [W, S], -1, under, [[STEP - N, larch[0][1]], [99, larch[0][1]]], { foot: FLOOR - 0.1 });
  const n = kit.wall([W, N], [E, N], 1, under, all([FLOOR + 0.35, "plaster", CAST], [78.3, "timber", GREYED], [99, "timber", 0x9c7a58]), { foot: YARD - 0.2, ridge: RIDGE });
  fixtureBox(s, "timber", x((W + E) / 2), 77.05, 0.045, E - W, 0.17, 0.09, wood(LARCH, 3));
  for (const [a, b] of [[5.4, 7.45], [8.45, 10.6]]) framed(s, x(a), x(b), FLOOR + 0.03, 76.86, { door: true, lintel: false });
  for (const [a, b] of [[6.35, 7.15], [8.85, 9.7]]) framed(s, x(a), x(b), 78.58, 79.32, { lintel: false });
  framed(e, v(5.6), v(7.85), FLOOR + 0.03, 76.84, { door: true });
  framed(e, v(3.42), v(4.68), 76.26, 77.02);
  framed(n, x(9.3), x(10.4), 76.25, 76.98);
  for (const [a, b] of [[9.45, 10.15], [7.45, 7.95]]) framed(n, x(a), x(b), 78.75, 79.45, { lintel: false });
  fixtureBox(n, "timber", x((W + E) / 2), 77.2, 0.04, E - W, 0.05, 0.06, 0x8b8272);
  pipe(point(7.0, N - 0.1, 80.35), point(7.0, N - 0.1, FLOOR + 0.45));

  // Ground floor: cream render, workshop door under the balcony, wide windows on the garden.
  const g = kit.wall([W, S], [E, S], -1, () => FLOOR - 0.05, base, { foot: YARD - 0.3 }), f = kit.wall([E, N], [E, S], 1, () => FLOOR - 0.05, base, { foot: YARD - 0.3 });
  kit.wall([W, N], [W, S], -1, () => FLOOR - 0.05, base, { foot: YARD - 0.3 });
  for (const [a, b] of [[5.2, 6.95], [8.3, 10.1]]) framed(g, x(a), x(b), 73.0, 74.0, { lintel: false });
  for (const [p, q] of [[6.2, 7.08], [7.12, 8]]) setDoor(f, v((p + q) / 2), YARD + 0.03, q - p, 2.45, color(0xe48a4a).multiplyScalar(1.3));
  // Storeroom of boards under the balcony, on its concrete foot.
  const room = [[E, 2.15], [16.2, 2.15], [16.2, 5.05], [E, 5.05]];
  for (const [p, q, orient] of [[room[0], room[1], 1], [room[1], room[2], 1], [room[2], room[3], -1]]) {
    const r = kit.side(p, q, orient === 1 && p[1] === q[1] ? 1 : orient), low = (u) => { const [a, , b] = r.at(u, 0, 0.1); return ground(a, b) - 0.15; };
    boardWall(r, 0, r.len, low, () => FLOOR - 0.12, color(0xdca676).multiplyScalar(1.25), { width: 0.19, depth: 0.03, seed: Math.round(p[0] + p[1] * 3), back: 0x6b4a34 });
  }
}

function balcony() {
  const { west: A, east: B, south: C, north: D } = OUT;
  // Floor: boards along the walls, joists under them, edge beam on its posts.
  const south = kit.side([A, S], [B, S], -1), strips = (e, from, to, reach, tone) => { const n = Math.round(reach / 0.142); for (let k = 0; k < n; k++) fixtureBox(e, "timber", (from + to) / 2, FLOOR - 0.022, (reach * (k + 0.5)) / n, to - from, 0.044, reach / n - 0.006, wood(tone, k)); };
  strips(south, 0, B - A, C - S, 0xa89e90);
  strips(kit.side([E, D], [E, S], 1), 0, S - D, B - E, 0xa89e90);
  strips(kit.side([W, D], [W, S], -1), 0, S - D, W - A, 0xa89e90);
  const joist = (p, q, k) => beam("timber", point(...p, FLOOR - 0.13), point(...q, FLOOR - 0.13), 0.09, wood(0x9c7454, k), false, 0.17);
  for (let k = 0; k <= 8; k++) { const v = mix(D + 0.1, S - 0.1, k / 8); joist([E, v], [B + 0.1, v], k); joist([W, v], [A - 0.1, v], k + 3); }
  for (let k = 0; k <= 13; k++) { const u = mix(A + 0.2, B - 0.2, k / 13); joist([u, S], [u, C + 0.1], k); }
  const edge = (p, q) => beam("timber", point(...p, FLOOR - 0.32), point(...q, FLOOR - 0.32), 0.16, BEAMS, false, 0.21);
  edge([B - 0.22, D + 0.05], [B - 0.22, C - 0.05]);
  edge([A + 0.22, D + 0.05], [A + 0.22, C - 0.05]);
  for (const [u, vs] of [[B - 0.22, [2.15, 5.3, 8.85, 10.95]], [A + 0.22, [2.15, 5.3, 8.1, 10.95]]]) for (const v of vs) {
    const foot = ground(...at(u, v));
    beam("timber", point(u, v, foot + 0.25), point(u, v, FLOOR - 0.42), 0.22, wood(RAIL, Math.round(v)), false, 0.22);
    box("plaster", ...point(u, v, foot + 0.08), 0.32, 0.4, 0.32, -0.27, CAST);
  }
  // Curved struts from the wall to the front edge.
  for (const u of [4.4, 8.2, 11.9]) strut(kit.side([W, S], [E, S], -1), u - W, FLOOR - 0.2, C - S - 0.1, 2.2, 0xa8683f);
  railing(kit.side([A, C], [B, C], -1), 0, B - A, 0xcfc8ba);
  railing(kit.side([B, D], [B, C], 1), 0, C - D, RAIL);
  railing(kit.side([A, D], [A, C], -1), 0, C - D, 0xb9b2a5);
  for (const [p, q] of [[E, B], [A, W]]) railing(kit.side([p, D], [q, D], 1), 0, q - p, 0xb0a99c);
  const [x, z] = at(11.55, S + 0.4);
  benchAt(x, z, -0.27 , FLOOR);
}
function strut(e, u, y, reach, drop, shade) {
  const [x, , z] = e.at(u, 0, 0);
  object(BRACKET, "timber", x, y, z, reach, drop, 0.13, Math.atan2(e.normal[0], e.normal[1]) - Math.PI / 2, shade);
}

function roofs() {
  const plan = (...points) => points.map((p) => at(...p)), back = (x, z) => [0.96358 * (x - 74.8) + 0.26749 * (z + 73.4), -0.26749 * (x - 74.8) + 0.96358 * (z + 73.4)], on = (g) => (x, z) => g(...back(x, z));
  const [NE, SE, wide, tight] = [0.32, 11.05, [0.38, 16.58], [2.85, 13.35]];
  roofing([
    [plan([wide[0], NE], [RIDGE, NE], [RIDGE, STEP], [tight[0], STEP], [wide[0], STEP]), on(west), "zinc", SHEETS], [plan([tight[0], STEP], [RIDGE, STEP], [RIDGE, SE], [tight[0], SE]), on(west), "zinc", SHEETS],
    [plan([RIDGE, NE], [wide[1], NE], [wide[1], STEP], [tight[1], STEP], [RIDGE, STEP]), on(east), "zinc", SHEETS], [plan([RIDGE, STEP], [tight[1], STEP], [tight[1], SE], [RIDGE, SE]), on(east), "zinc", SHEETS],
  ], ([x, , z]) => { const [u, v] = back(x, z); return [v / 1.6, u / 1.6]; }, { fascia: 0x8f9a92, timber: SHADED });
  snowStops((v, u, y) => point(u, v, y), (u, v) => roof(u, v), RIDGE, [0.5, 6.5], [1.1, 2.4, 14.6, 15.9]);
  snowStops((v, u, y) => point(u, v, y), (u, v) => roof(u, v), RIDGE, [6.9, 10.9], [3.5, 13.0]);
  // Purlins and their curved brackets under the south verge, the ridge beam longer than the others.
  const s = kit.side([W, S], [E, S], -1), n = kit.side([W, N], [E, N], 1);
  for (const u of [4, 6.15, RIDGE, 10.5, 12.25]) {
    const y = roof(u, S) - 0.3, reach = u === RIDGE ? SE + 0.65 : SE - 0.12;
    beam("timber", point(u, S - 0.1, y), point(u, reach, y), 0.19, BEAMS, false, 0.24);
    strut(s, u - W, y - 0.12, 1.15, 1.25, BEAMS);
    beam("timber", point(u, N + 0.1, y), point(u, NE + 0.1, y), 0.19, wood(0x8a6a50, 2), false, 0.24);
    strut(n, u - W, y - 0.12, 0.75, 0.9, 0x8a6a50);
  }
  // Outer eaves: plate on two posts that stand on the balcony, with their braces.
  for (const [u, sign] of [[16.12, 1], [0.86, -1]]) {
    const y = roof(u, 3.5) - 0.3;
    beam("timber", point(u, NE + 0.1, y), point(u, STEP - 0.1, y), 0.2, BEAMS, false, 0.24);
    for (const v of [2.2, 5.3]) {
      beam("timber", point(u, v, FLOOR), point(u, v, y - 0.1), 0.21, 0xc49a72, false, 0.21);
      for (const t of [-1, 1]) beam("timber", point(u, v + t * 0.08, y - 1.05), point(u, v + t * 0.98, y - 0.1), 0.13, 0xc08055, false, 0.15);
      beam("timber", point(u, v, y), point(sign > 0 ? E : W, v, y), 0.16, BEAMS, false, 0.2);
    }
  }
  const [px, pz] = at(7.87, 4.81), foot = roof(7.87, 4.81);
  beam("paint", [px, foot - 0.1, pz], [px, foot + 1.0, pz], 0.11, 0xa8adab, true);
  beam("paint", [px, foot + 1.02, pz], [px, foot + 1.08, pz], 0.17, 0x6d7371, true);
  for (const [u, side] of [[16.66, 1], [0.3, -1]]) { const y = roof(u, 5.6) - 0.1, p = u - side * 0.32; pipe(point(u, 5.55, y), point(p, 5.5, y - 0.45), point(p, 5.5, 72)); }
}

/** Behind the house: firewood under a low roof of sheets. In the meadow, a long shed of corrugated sheets. */
function sheds() {
  const e = kit.side([4.4, N], [11.6, N], 1), deep = 1.5, level = (d) => 74.55 - 0.16 * d, yard = (u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z); };
  for (let k = 0; k < 4; k++) { const [p, q] = [(e.len * k) / 4, (e.len * (k + 1)) / 4 + 0.03], y = 0.012 * (k % 2), c = (u, d) => e.at(u, level(d) + y, d); corrugated([c(p, deep), c(q, deep), c(q, 0.03), c(p, 0.03)], [0x6f7573, 0x7d8280][k % 2], { rust: 0.25, seed: 730 + k }); }
  for (let k = 0; k < 4; k++) { const u = mix(0.1, e.len - 0.1, k / 3); beam("timber", e.at(u, yard(u, deep - 0.15) - 0.15, deep - 0.15), e.at(u, level(deep) - 0.05, deep - 0.15), 0.12, wood(0x8a7763, k), false, 0.12); }
  beam("timber", e.at(0, level(deep) - 0.09, deep - 0.15), e.at(e.len, level(deep) - 0.09, deep - 0.15), 0.11, 0x8a7763, false, 0.13);
  logPile(e, 0.25, e.len - 0.25, (u) => yard(u, 0.9) + 0.05, () => 73.95, 1.15, 731, 0xb0a698, 0.9);

  const c = [[92.45, -69.15], [98.9, -66.3], [98.2, -64.45], [91.75, -67.35]], [a, b, far, near] = c, top = [74.0, 73.75, 73.3, 73.5], wall = (p, q, y0, y1, shade, seed) => { const g = (t) => ground(mix(p[0], q[0], t), mix(p[1], q[1], t)) - 0.05; corrugated([[p[0], g(0), p[1]], [q[0], g(1), q[1]], [q[0], y1, q[1]], [p[0], y0, p[1]]], shade, { rust: 0.3, seed }); };
  const inner = (p, t = 0.12) => { const [mx, mz] = [95.3, -66.8]; return [mix(p[0], mx, t * 0.35), mix(p[1], mz, t)]; }, [A, B, F, G] = [a, b, far, near].map((p) => inner(p));
  wall(A, B, top[0] - 0.08, top[1] - 0.08, 0xa3aaa8, 71);
  wall(B, F, top[1] - 0.08, top[2] - 0.08, 0x9aa09e, 72);
  wall(G, A, top[3] - 0.08, top[0] - 0.08, 0x8f8a83, 73);
  wall(G, [mix(G[0], F[0], 0.45), mix(G[1], F[1], 0.45)], top[3] - 0.08, mix(top[3], top[2], 0.45) - 0.08, 0xa3aaa8, 74);
  corrugated([[near[0], top[3], near[1]], [far[0], top[2], far[1]], [b[0], top[1], b[1]], [a[0], top[0], a[1]]], 0x8d938f, { rust: 0.35, seed: 75 });
  for (const t of [0.46, 0.72, 0.99]) { const [x, z] = [mix(G[0], F[0], t), mix(G[1], F[1], t)]; beam("timber", [x, ground(x, z) - 0.15, z], [x, mix(top[3], top[2], t) - 0.05, z], 0.11, 0x8a7763, false, 0.11); }
}

export function addLarchChalet() {
  walls();
  balcony();
  roofs();
  sheds();
  // Boulders that hold the bank along the car park.
  const g = segment([63.02, -43.43], [68.4, -42.23], 1), level = (u, d) => { const [x, , z] = g.at(u, 0, d); return ground(x, z); };
  ripRap(g, (u) => level(u, 0.42) - 0.16, (u) => level(u, -0.55) + 0.35, { shade: 0xb7b8b4, seed: 17000, largest: 0.4 });
}
