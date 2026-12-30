// Farm at the bend above the prairie, first half: the house with the great boarded gable on the road, its mossy canopy over the arched barn door, and the
// red annex behind it with its landing. Roofs from the IGN LiDAR; walls and openings from Street View panoramas (October 2024) solved on them: MKbOq9 and
// l5l04W from the bend, qfAsB9 and 49FxC9 from the road below. Frame: `s` from the west along the gable, `t` from the road down the slope.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { boardWall, openShutters, plankBalcony } from "../facades/helpers.js";
import { dryGrass } from "../dryGrass.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { beam, fixtureBox, flowerBox, object, openGlazing, sawnBoard, setDoor } from "../primitives.js";
import { roofStack, roofWindow, skyward, snowStops } from "../roofFittings.js";
import { rubbleWall } from "../stonework.js";
import { pipe } from "./heartChalet.js";

export const farmAt = (s, t) => [-92 + 0.99958 * s + 0.029 * t, 46.9 - 0.029 * s + 0.99958 * t];
const inFrame = (x, z) => [0.99958 * (x + 92) - 0.029 * (z - 46.9), 0.029 * (x + 92) + 0.99958 * (z - 46.9)];
/** Lime render, old red boards, newer boards of the annex, dark wood, joinery, red leaves, cement, sheets of the roofs. */
export const LIME = 0xf5ead2, BOARDS = color(0xb86a44).multiplyScalar(1.45), NEW = color(0xcc6c3c).multiplyScalar(1.35), DARK = 0x3a2a22, BEAMS = 0x8a5a40, JOINERY = 0xb5683c, LEAF = 0x7c3630, CEMENT = 0xa49c8e, SHEETS = 0x4f4e42, ZINC = 0x6c7476;
/** Walls of the house: west, east, north, south; end of the annex. */
const W = 3.9, E = 15.4, N = 0.2, S = 6.3, END = 12.2, NEWEL = 8.72, SILL = 51.25;

/** Planes of the roofs in the scene: the house, the annex behind it, the long west slope. */
export const PLANES = {
  west: (x, z) => 0.3781 * x - 0.042 * z + 93.008, east: (x, z) => -0.3696 * x - 0.0204 * z + 30.672,
  annexWest: (x, z) => 0.347 * x + 0.0444 * z + 83.843, annexEast: (x, z) => -0.3436 * x - 0.0357 * z + 31.267, long: (x, z) => 0.3526 * x + 0.0501 * z + 82.894,
};
export const ridgeOf = (p, q, z) => { let [a, b] = [-90, -76]; for (let k = 0; k < 40; k++) { const m = (a + b) / 2; if (p(m, z) < q(m, z)) a = m; else b = m; } return a; };
const on = (f) => (s, t) => f(...farmAt(s, t)), house = on((x, z) => Math.min(PLANES.west(x, z), PLANES.east(x, z))), annex = on((x, z) => Math.min(PLANES.annexWest(x, z), PLANES.annexEast(x, z)));
const under = (roof) => (s, t) => roof(s, t) - 0.12;
const kit = houseKit(farmAt), point = (s, t, y) => { const [x, z] = farmAt(s, t); return [x, y, z]; };
const crest = (t) => inFrame(ridgeOf(PLANES.west, PLANES.east, farmAt(10, t)[1]), farmAt(10, t)[1])[0];
/** Joint of the annex with the south wall of the house, on the ground plan. */
export const joint = (x) => farmAt(x + 92 - 0.18, S)[1];
export const wood = (shade, k) => color(shade).multiplyScalar(0.86 + 0.06 * ((k * 7) % 5));

/**
 * Real boards from `from` to `to`, left out round the windows: `holes` = [from, to, foot, top] of each opening with its frame. `low` and `high` take u.
 */
export function boarded(e, from, to, low, high, shade, options, holes = []) {
  const cuts = [from, to, ...holes.flatMap(([a, b]) => [a, b])].filter((u) => u >= from && u <= to).sort((a, b) => a - b), put = (a, b, y0, y1, seed) => boardWall(e, a, b, y0, y1, shade, { spread: 0.36, ...options, seed: (options.seed ?? 0) + seed, back: null });
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]];
    if (b - a < 0.03) continue;
    // Openings one above the other share their boards; an opening whose head is Infinity goes up to the roof.
    let from = low;
    for (const [, , foot, head] of holes.filter(([p, q]) => (a + b) / 2 > p && (a + b) / 2 < q).sort((p, q) => p[2] - q[2])) { put(a, b, from, () => foot, k * 7); from = head === Infinity ? null : () => head; }
    if (from) put(a, b, from, high, k * 7);
  }
}
/** Outline for `boarded` of a window drawn by openGlazing. */
export const hole = (u, y, w, h) => [u - w / 2 - 0.063, u + w / 2 + 0.063, y - h / 2 - 0.07, y + h / 2 + 0.063];

/** Purlins of a gable from the wall `t` out to the verge. */
function purlins(roof, places, t, reach) {
  for (const [k, s] of places.entries()) beam("timber", point(s, t, roof(s, t) - 0.32), point(s, t + reach, roof(s, t + reach) - 0.32), 0.2, wood(BEAMS, k), false, 0.26);
}

function gable() {
  const lime = ["limed", LIME], n = kit.wall([W, N], [E, N], 1, under(house), [
    [6.8, [[52.05, "plaster", CEMENT], [56.45, ...lime], [99, "paint", DARK]]], [8.05, [[52.05, "plaster", CEMENT], [56, ...lime], [99, "paint", DARK]]], [9.95, [[56, ...lime], [99, "paint", DARK]]], [99, [[56.7, ...lime], [99, "paint", DARK]]],
  ], { ridge: crest(N) }), u = (s) => s - W, high = (v) => under(house)(v + W, N) - 0.03;
  // Boards down to the render, over the frame of the wide window.
  const lights = [[10.55, 58.88], [8.62, 58.83]];
  boarded(n, 0.02, u(E), (v) => (v < u(10.72) ? 56.38 : v < u(13.88) ? 57.02 : 56.66), high, BOARDS, { width: 0.215, seed: 3 }, [[u(10.72), u(10.72), 0, 0], [u(13.88), u(13.88), 0, 0], ...lights.map(([s, y]) => hole(u(s), y, 0.62, 0.62))]);
  boardWall(n, u(10.72), u(11.05), () => 55.98, () => 57.02, color(0x9a5a38).multiplyScalar(1.4), { width: 0.17, seed: 5, back: null });
  boardWall(n, u(11.78), u(12.27), () => 55.98, () => 57.02, color(0x9a5a38).multiplyScalar(1.4), { width: 0.17, seed: 6, back: null });
  boardWall(n, u(13.38), u(13.88), () => 55.98, () => 57.02, color(0x9a5a38).multiplyScalar(1.4), { width: 0.17, seed: 7, back: null });
  openGlazing(n, u(11.42), 56.5, 0.56, 0.82, JOINERY);
  openGlazing(n, u(12.83), 56.5, 0.96, 0.82, JOINERY);
  fixtureBox(n, "timber", u(12.3), 57.04, 0.1, 3.2, 0.1, 0.12, color(0x9a5a38).multiplyScalar(1.4));
  for (const [s, y] of lights) openGlazing(n, u(s), y, 0.62, 0.62, JOINERY);
  // Three small windows, each with one red leaf folded on the side of the door.
  for (const [a, low] of [[9.5, 52.84], [7.65, 52.15], [5.37, 52.15]]) {
    openGlazing(n, u(a + 0.34), low + 0.6, 0.56, 1.14, 0x7a4632);
    openShutters(n, u(a), u(a + 0.68), low, low + 1.2, LEAF, { sides: "right" });
  }
  // Barn door under its carved wooden arch.
  const [left, right] = [12.75, 14.85], middle = (left + right) / 2, foot = ground(...farmAt(middle, N - 0.3)) - 0.02;
  setDoor(n, u(middle), foot, right - left, 54.02 - foot, color(0xc97a48).multiplyScalar(1.15));
  const arch = new T.Shape([[-1.05, 0], [1.05, 0], ...Array.from({ length: 13 }, (_, k) => { const a = 1 - k / 6; return [1.05 * a, 0.5 * Math.sqrt(1 - 0.92 * a * a)]; })].map((p) => new T.Vector2(...p)));
  const [x, , z] = n.at(u(middle), 0, 0.075);
  object(sawnBoard(arch), "timber", x, 54.02, z, 1, 1, 0.05, Math.atan2(n.normal[0], n.normal[1]), 0xb27046);
  for (let k = 0; k < 11; k++) { // Dressed stones round the arch.
    const a = 1 - k / 5, s = middle + 1.13 * a, y = 54.06 + 0.56 * Math.sqrt(1 - 0.92 * a * a);
    fixtureBox(n, "plaster", u(s), y + 0.03, 0.02, 0.23, 0.2, 0.05, wood(0xe9dcc0, k));
  }
  fixtureBox(n, "paint", u(12.0), 53.25, 0.13, 0.34, 0.42, 0.2, 0x7a2c2c);
  fixtureBox(n, "paint", u(12.0), 53.48, 0.14, 0.4, 0.05, 0.26, 0x6a2626);
  canopy(n, u);
  purlins(house, [5.1, 7.5, crest(N), 12.4, 14.7], N + 0.1, -0.95);
  beam("timber", n.at(0.05, 55.75, 0.05), n.at(-1.35, 56.6, 0.05), 0.15, BEAMS, false, 0.16);
}

/** Moss grown thick over a slope of sheets: one uneven mat, thin at its border, with grass come up through it. */
function mossMat(n, { from, out, edge, level }) {
  const { batches } = getBuildingContext(), columns = 46, rows = 13, tones = [0x8a9b36, 0xa3ad42, 0x7a8c34, 0x93863c];
  const swell = (i, j) => { const [a, b] = [Math.floor(i / 3), Math.floor(j / 3)], soft = (k) => k * k * (3 - 2 * k), [s, t] = [soft(i / 3 - a), soft(j / 3 - b)], at = (x, y) => noise(x * 3.7 + y * 11.3 + 5); return mix(mix(at(a, b), at(a + 1, b), s), mix(at(a, b + 1), at(a + 1, b + 1), s), t); };
  const spot = (i, j) => {
    const d = mix(0.03, out - 0.015, j / rows), v = mix(from + 0.14 * (noise(j * 2.3) - 0.5), edge(d) + 0.03, i / columns), rim = Math.min(1, i / 2, (columns - i) / 2, j / 2 + 0.3, (rows - j) / 1.5 + 0.35);
    return { p: n.at(v, level(v, d) + 0.004 + rim * (0.022 + 0.062 * swell(i, j) + 0.012 * noise(i * 7.3 + j * 3.1)), d), tone: mix(0.78, 1.16, swell(i, j)) * mix(0.93, 1.07, noise(i * 1.9 + j * 5.7)), uv: [v * 0.9, d * 0.9] };
  };
  const grid = Array.from({ length: columns + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => spot(i, j)));
  for (let i = 0; i < columns; i++) for (let j = 0; j < rows; j++) {
    const patch = color(tones[Math.min(3, Math.floor(4 * swell(i + 31, j + 17)))]), corners = [grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j]];
    const [a, b, c] = corners.map((k) => k.p), up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0, turned = up ? corners : [...corners].reverse();
    batches.hedge.blend(turned.map((k) => k.p), turned.map((k) => patch.clone().multiplyScalar(k.tone)), turned.map((k) => k.uv));
  }
  dryGrass(batches.standingGrass, 420, (random) => { const d = mix(0.05, out - 0.03, random()), v = mix(from + 0.1, edge(d), random()); return n.at(v, level(v, d) + 0.05, d); }, 126, 0.15, [0x9fae3c, 0x7f9436, 0xb0b24c, 0xb09a58]);
}

/** Canopy of the barn door: sheets under a thick moss, cut on the bias to the west; two posts on the wall with their braces. */
function canopy(n, u) {
  const { batches } = getBuildingContext(), wall = 55.86, eave = 55.24, out = 1.45, [a, tip, front, b] = [u(16.7), u(8.45), u(12.3), u(10.9)], high = (d) => mix(wall, eave, d / out);
  const p = (at, d, y = high(d)) => n.at(at, y, d), quad = (corners, batch, shade, lift = 0) => batch.quad(...skyward(corners.map(([x, y, z]) => [x, y + lift, z])), color(shade));
  const mossFrom = u(15.9), corner = [p(b, 0.02), p(front, out), p(tip, 0.02, 55.32)];
  quad([p(a, 0.02), p(a, out), p(mossFrom, out), p(mossFrom, 0.02)], batches.paint, SHEETS);
  quad([p(mossFrom, 0.02), p(mossFrom, out), p(front, out), p(b, 0.02)], batches.paint, SHEETS);
  batches.paint.tri(...skyward(corner), color(SHEETS), [[0, 0], [1, 0], [1, 1]]);
  mossMat(n, { from: mossFrom, out, edge: (d) => mix(tip, front, d / out), level: (v, d) => {
    const [fold, rim] = [mix(b, front, d / out), mix(tip, front, d / out)];
    return v > fold || fold - rim < 0.01 ? high(d) : mix(mix(55.32, high(out), d / out), high(d), (v - rim) / (fold - rim));
  } });
  // Ceiling of boards on its rafters, fascias and gutter.
  const low = -0.1, ceiling = [p(a, 0.02, wall + low), p(b, 0.02, wall + low), p(front, out, eave + low), p(a, out, eave + low)];
  batches.timber.quad(...skyward(ceiling).slice().reverse(), color(0x8f6244));
  batches.timber.tri(...skyward([p(b, 0.02, wall + low), p(front, out, eave + low), p(tip, 0.02, 55.32 + low)]).slice().reverse(), color(0x8f6244), [[0, 0], [1, 0], [1, 1]]);
  beam("timber", p(a, 0.02, wall - 0.04), p(a, out, eave - 0.04), 0.05, BEAMS, false, 0.17);
  beam("timber", p(a, out, eave - 0.04), p(front, out, eave - 0.04), 0.05, BEAMS, false, 0.17);
  beam("timber", p(front, out, eave - 0.04), p(tip, 0.02, 55.28), 0.05, BEAMS, false, 0.17);
  beam("timber", p(a, out - 0.2, eave - 0.17), p(front, out - 0.2, eave - 0.17), 0.13, BEAMS, false, 0.15);
  beam("paint", p(a, out + 0.07, eave - 0.05), p(front, out + 0.07, eave - 0.03), 0.065, ZINC, true);
  for (const s of [12.2, 15.02]) {
    const [x, , z] = n.at(u(s), 0, 0.2);
    beam("timber", p(u(s), 0.1, ground(x, z) - 0.05), p(u(s), 0.1, wall - 0.12), 0.2, 0x6f4630, false, 0.18);
    beam("timber", p(u(s), 0.18, 53.75), p(u(s), out - 0.2, eave - 0.24), 0.15, 0x7a4c33, false, 0.15);
  }
  pipe(p(u(16.55), out + 0.07, eave - 0.08), point(E + 0.09, N + 0.1, 54.62), point(E + 0.09, N + 0.42, 54.55), point(E + 0.09, N + 0.42, 52.3), point(E + 0.09, N + 0.42, ground(...farmAt(E + 0.3, N + 0.4))));
}

function eastSide() {
  // Two stone piers, and the boards with their windows set back between them.
  const lime = [[56.7, "limed", LIME], [99, "timber", BOARDS]], BACK = E - 0.22, [p, q] = [1.95, 4.3], TOP = 57.0;
  kit.wall([E, N], [E, p], 1, under(house), all(...lime));
  kit.wall([E, q], [E, S], 1, under(house), all(...lime));
  const over = kit.wall([E, p], [E, q], 1, under(house), all([53, "limed", LIME], [TOP, null, 0], [99, "timber", BOARDS]));
  const e = kit.wall([BACK, p], [BACK, q], 1, () => TOP + 0.15, all([99, "timber", BOARDS]), { foot: 52.9 }), v = (t) => t - p;
  kit.wall([BACK, p], [E, p], -1, () => TOP + 0.05, all([99, "limed", LIME]), { foot: 52.95 });
  kit.wall([BACK, q], [E, q], 1, () => TOP + 0.05, all([99, "limed", LIME]), { foot: 52.95 });
  fixtureBox(over, "stone", v((p + q) / 2), 52.97, -0.08, q - p + 0.1, 0.1, 0.36, 0xbeb3a0);
  fixtureBox(over, "timber", v((p + q) / 2), TOP + 0.02, -0.08, q - p + 0.3, 0.16, 0.24, 0x7a4c36);
  boardWall(e, 0.02, v(q) - 0.02, () => 54.5, () => 55.88, color(0xb05838).multiplyScalar(1.4), { width: 0.16, spread: 0.3, seed: 11, back: null });
  openGlazing(e, v(2.88), 56.42, 1.2, 0.88, JOINERY);
  openGlazing(e, v(3.42), 53.75, 1.15, 1.2, 0x9c4e34, true);
  openGlazing(e, v(2.36), 53.75, 0.45, 1.2, 0x9c4e34);
  flowerBox(e, v(2.95), 55.92, 0.2, 0.75, undefined, { box: 0xb06a3c, seed: 126 });
  const pier = kit.side([E, N], [E, S], 1), at = (t) => t - N;
  openGlazing(pier, at(0.98), 55.2, 0.14, 0.38, 0x8a4630);
  boardWall(pier, at(4.35), at(S), () => 56.62, (k) => under(house)(E, k + N) - 0.02, BOARDS, { width: 0.18, seed: 17, back: null });
  boardWall(pier, 0.02, at(1.9), () => 56.68, (k) => under(house)(E, k + N) - 0.02, BOARDS, { width: 0.18, seed: 9, back: null });
  // Lean-to of dark sheets over the cellar steps.
  const [a, b, out] = [at(1.75), at(6.1), 1.3], { batches } = getBuildingContext(), c = (u, d) => pier.at(u, mix(52.92, 52.42, d / out), d);
  batches.paint.quad(...skyward([c(a, 0.02), c(a, out), c(b, out), c(b, 0.02)]), color(0x4c4a42));
  for (const [i, j] of [[c(a, 0.02), c(a, out)], [c(a, out), c(b, out)], [c(b, out), c(b, 0.02)]]) beam("timber", [i[0], i[1] - 0.07, i[2]], [j[0], j[1] - 0.07, j[2]], 0.06, 0x6f4a36, false, 0.12);
  for (const k of [0.1, 0.9]) {
    const u = mix(a, b, k), [x, , z] = pier.at(u, 0, out - 0.15);
    beam("timber", pier.at(u, 52.82, 0.04), pier.at(u, 52.36, out - 0.05), 0.09, 0x6f4a36, false, 0.12);
    beam("timber", pier.at(u, ground(x, z) - 0.1, out - 0.15), pier.at(u, 52.3, out - 0.15), 0.12, 0x6f4a36, false, 0.12);
  }
  setDoor(pier, at(3.3), ground(...farmAt(E + 0.2, 3.3)), 0.9, 1.85, 0x7a4c36);
  pipe(point(16.45, 6.5, 57.2), point(E + 0.1, 5.95, 56.65), point(E + 0.1, 5.95, 53.05));
}

function backs() {
  const lime = all([56.2, "limed", LIME], [99, "timber", BOARDS]), balcony = 53.4;
  const w = kit.wall([W, N], [W, S], -1, under(house), lime), v = (t) => t - N;
  openGlazing(w, v(3.05), balcony + 1.08, 1.1, 2.05, JOINERY, true);
  openGlazing(w, v(5.2), 54.6, 0.8, 1.0, JOINERY);
  openShutters(w, v(4.76), v(5.64), 54.07, 55.17, LEAF);
  openGlazing(w, v(4.4), 51.2, 0.7, 0.9, JOINERY);
  plankBalcony(w, v(3.05), balcony, 2.9, 1.25, [0x9a5638, 0x874a30, 0xa8603e], { frame: 0x7a4c36, seed: 4, corbels: 2, drop: 0.1 });
  const s = kit.wall([W, S], [E, S], -1, under(house), all([99, "timber", BOARDS]), { foot: (a, b) => annex(a, b) - 0.3, ridge: crest(S) });
  openGlazing(s, 7.4, 58.75, 0.7, 0.55, JOINERY);
}

function redAnnex() {
  const boards = all([51.1, "masonry", 0xa39b8c], [99, "paint", DARK]), e = kit.wall([E, S], [E, END], 1, under(annex), boards), v = (t) => t - S, roof = (u) => under(annex)(E, u + S) - 0.03;
  const [p, q] = [v(6.65), v(8.45)], lights = [[7.6, 8.5], [10.75, 11.5]];
  boardWall(e, 0, p, () => 51.05, () => 53.32, NEW, { width: 0.19, spread: 0.3, seed: 2, back: null });
  boardWall(e, q, e.len, () => 51.05, () => 53.32, NEW, { width: 0.19, spread: 0.3, seed: 8, back: null });
  boardWall(e, 0, e.len, () => 53.4, () => 54.28, color(0xc06440).multiplyScalar(1.35), { width: 0.2, spread: 0.3, seed: 12, back: null });
  boarded(e, 0, e.len, () => 54.28, roof, color(0xa65c3a).multiplyScalar(1.3), { width: 0.2, seed: 31 }, lights.map(([a, b]) => hole(v((a + b) / 2), 54.85, b - a - 0.13, 0.6)));
  fixtureBox(e, "timber", e.len / 2, 53.36, 0.1, e.len, 0.13, 0.13, 0xb98a68);
  setDoor(e, (p + q) / 2, SILL, q - p, 53.28 - SILL, color(0xd8743c).multiplyScalar(1.1));
  for (const [a, b] of lights) {
    openGlazing(e, v((a + b) / 2), 54.85, b - a - 0.13, 0.6, 0x9a5434);
    openShutters(e, v(a), v(b), 54.49, 55.21, 0x9c5232);
  }
  const garden = kit.wall([W, S], [W, 11.4], -1, under(annex), all([99, "plaster", LIME]));
  openGlazing(garden, 1.35, ground(...farmAt(W - 0.3, 7.65)) + 1.08, 1.2, 2.05, JOINERY, true);
  for (const u of [1.35, 3.6]) { openGlazing(garden, u, 52.1, 0.8, 0.95, JOINERY); openShutters(garden, u - 0.463, u + 0.463, 51.6, 52.64, LEAF); }
  // Landing of the door on its stones, wooden stair down to the yard, their railing.
  const [a, wide] = [6.5, 1.05], yard = (t) => ground(...farmAt(E + 0.6, t)), foot = 12.5, low = yard(foot), count = Math.round((SILL - 0.06 - low) / 0.2);
  rubbleWall([farmAt(E + wide / 2, a), farmAt(E + wide / 2, NEWEL)], { height: 1, width: wide, topAt: () => SILL - 0.1, shade: 0xa79f90, seed: 126, flat: 0xb1aa9c });
  const top = kit.side([E, a], [E, NEWEL], 1);
  for (let k = 0; k < 7; k++) fixtureBox(top, "timber", top.len / 2, SILL - 0.07, 0.075 + 0.15 * k, top.len, 0.05, 0.143, wood(0x9c7454, k));
  flight({ from: [...farmAt(E + wide / 2, NEWEL), SILL - 0.05], to: [...farmAt(E + wide / 2, foot), low], width: wide - 0.08, count }, 0x8a5f42, "timber");
  const rail = (t0, y0, t1, y1, d = wide - 0.04) => {
    const n = Math.max(1, Math.round(Math.hypot(t1 - t0, y1 - y0) / 0.16)), at = (k, h) => point(E + d, mix(t0, t1, k), mix(y0, y1, k) + h);
    beam("timber", at(0, 0.95), at(1, 0.95), 0.06, 0x8a5a3c, false, 0.1);
    beam("timber", at(0, 0.14), at(1, 0.14), 0.05, 0x8a5a3c, false, 0.07);
    for (let k = 0; k <= n; k++) beam("timber", at(k / n, k % n ? 0.1 : -0.1), at(k / n, 0.95), k % n ? 0.045 : 0.09, wood(0x9c6440, k), false, k % n ? 0.045 : 0.09);
  };
  rail(a + 0.05, SILL - 0.05, NEWEL, SILL - 0.05);
  rail(NEWEL + 0.12, SILL - 0.05, foot - 0.1, low + 0.12);
  for (let k = 0; k <= 7; k++) beam("timber", point(E + mix(0.1, wide - 0.1, k / 7), a + 0.05, SILL - 0.05), point(E + mix(0.1, wide - 0.1, k / 7), a + 0.05, SILL + 0.9), 0.045, wood(0x9c6440, k));
  beam("timber", point(E + 0.05, a + 0.05, SILL + 0.9), point(E + wide, a + 0.05, SILL + 0.9), 0.06, 0x8a5a3c, false, 0.1);
}

function roofs() {
  const plan = (...points) => points.map((p) => farmAt(...p)), [north, south, w, e] = [-0.42, 6.85, 1.06, 16.57], look = { fascia: 0x9aa29c, timber: BEAMS };
  const uv = ([x, , z]) => { const [s, t] = inFrame(x, z); return [t / 1.6, s / 1.6]; };
  roofing([
    [plan([w, north], [crest(north), north], [crest(south), south], [w, south]), PLANES.west, "zinc", SHEETS],
    [plan([crest(north), north], [e, north], [e, south], [crest(south), south]), PLANES.east, "zinc", SHEETS],
  ], uv, look);
  // The annex starts against the house, and its ridge moves east where the long west slope takes over.
  const { annexWest, annexEast, long } = PLANES, top = (z) => ridgeOf(annexWest, annexEast, z), meet = (z) => ridgeOf(long, annexEast, z), head = joint(-82.4), step = 58.7, back = 62.9;
  const [m, eave] = [meet(step), -74.6];
  roofing([
    [[[-89.2, joint(-89.2)], [top(head), head], [top(step), step], [-89.2, step]], annexWest, "zinc", SHEETS],
    [[[top(head), head], [m, joint(m)], [m, step], [top(step), step]], annexEast, "zinc", SHEETS],
    [[[m, joint(m)], [eave, joint(eave)], [eave, step], [m, step]], annexEast, "zinc", SHEETS],
    [[[m, step], [eave, step], [eave, back], [meet(back), back]], annexEast, "zinc", SHEETS],
  ], uv, { ...look, skip: (a, b) => (Math.abs(a[2] - joint(a[0])) < 0.06 && Math.abs(b[2] - joint(b[0])) < 0.06) || (Math.max(a[0], b[0]) <= m + 0.02 && Math.min(a[2], b[2]) >= step - 0.01 && Math.abs(a[2] - b[2]) > 1) });
  const stops = (s) => (t, u, y) => point(u, t, y + s);
  snowStops(stops(0), house, crest(3), [-0.2, 6.6], [2.0, 4.4, 6.9, 12.2, 14.4, 16.0]);
  snowStops(stops(0), annex, 9.2, [6.6, 11.6], [4.4, 6.6, 12, 14.2, 16.2]);
  roofWindow((u, v) => [u, v], -83.9, 49.5, PLANES.west, 0.9, 0.7);
  roofWindow((u, v) => [u, v], -80.4, 57.2, annexEast, 0.9, 0.7);
  roofStack([-83.2, 47.9], PLANES.west(-83.2, 47.9) - 0.3, 61.3, 0.42, 0.029, 0x7d8688);
  roofStack([-84.7, 52.2], PLANES.west(-84.7, 52.2) - 0.3, 59.85, 0.45, 0.029, 0xd9d0bd);
  roofStack([-83.9, 55.6], annexWest(-83.9, 55.6) - 0.3, 58.45, 0.45, 0.029, 0xd9d0bd);
}

export function addBendFarm() {
  gable();
  eastSide();
  backs();
  redAnnex();
  roofs();
}
