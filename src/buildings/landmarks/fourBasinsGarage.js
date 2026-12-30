// Garage of the route des Quatre Bassins (BD TOPO 216583936, n° 141): cinder blocks under a slope of old corrugated sheets, dark boarded doors with two
// louvred leaves between them; the rubble wall of the garden beside it, hung with stonecrop and dry stems. Panoramas AyVlo4kY, WUeMuJDJ, vAi1NJyB and
// ANC0ERQ4, October 2024; the logs, the sheets of plastic on the roof and the pole of the road are left out. The west and north sides stand in the garden.
import * as T from "three";
import { color, mix, noise } from "../../core/utils.js";
import { CHEEK, FLOOR, GARDEN_WALL, fourBasinsAt } from "../../world/fourBasinsGarage.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { getBuildingContext } from "../context.js";
import { climber } from "../facades/helpers.js";
import { planSides } from "../planSides.js";
import { beam, object, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { rustySheets } from "../rustySheets.js";
import { signBoard } from "../signBoards.js";
import { renderedWall } from "../stonework.js";
import { wireMesh } from "../wireMesh.js";
import { addGardenWall, gardenWallTop } from "./gardenCorner.js";

const E = 4.05, N = -5.65, BLOCK = 0xb4b2a8, SHADED = color(0xe4dfd0).multiplyScalar(2.5), CEMENT = 0xc2beb2;
const tone = (hex, k) => color(hex).multiplyScalar(k), BROWN = tone(0x4e382c, 1.5), RUBBED = tone(0x7c6a58, 1.45), LOUVRE = tone(0x80705a, 1.5), ORANGE = tone(0x9a5a2a, 1.4), STEEL = 0x6c706e;
const roof = (v) => 65.885 - 0.09 * v, under = (v) => roof(v) - 0.12, LINTEL = 65.48;
const at = (u, v, y) => { const [x, z] = fourBasinsAt(u, v); return [x, y, z]; }, soil = (u, v) => ground(...fourBasinsAt(u, v));
const f = planSides(fourBasinsAt, { across: [0, E], along: [N, 0] });

/** Leaf of narrow moulded boards, their foot washed pale by the rain. */
function boards(s, a, b, foot, top) {
  const { timber } = getBuildingContext().batches, n = Math.round((b - a) / 0.083), w = (b - a) / n, levels = [foot, foot + 0.12, foot + 0.4, top - 0.25, top];
  for (let k = 0; k < n; k++) {
    const p = a + w * k + 0.005, q = p + w - 0.01, r = noise(k * 3.7 + a * 5.1), own = BROWN.clone().multiplyScalar(0.8 + 0.4 * r), shades = [RUBBED, own.clone().lerp(RUBBED, 0.35 + 0.3 * r), own, own, own.clone().multiplyScalar(0.75)];
    for (let i = 0; i + 1 < levels.length; i++) for (const [x0, x1, d0, d1] of [[p, p + 0.014, -0.075, -0.06], [p + 0.014, q - 0.014, -0.06, -0.06], [q - 0.014, q, -0.06, -0.075]])
      timber.blend([s.point(x0, levels[i], d0), s.point(x1, levels[i], d1), s.point(x1, levels[i + 1], d1), s.point(x0, levels[i + 1], d0)], [shades[i], shades[i], shades[i + 1], shades[i + 1]], [[k * 0.37 + x0 - p, levels[i]], [k * 0.37 + x1 - p, levels[i]], [k * 0.37 + x1 - p, levels[i + 1]], [k * 0.37 + x0 - p, levels[i + 1]]]);
  }
}

function front() {
  const s = f.south(0), door = { a: 0.47, b: 3.4, y0: FLOOR, y1: LINTEL, depth: 0.11, solid: true, reveal: CEMENT }, m = (door.y0 + door.y1) / 2, high = LINTEL - FLOOR;
  s.panel("block", 0, E, (u) => soil(u, 0.25) - 0.4, under(0), BLOCK, [door]);
  s.put("paint", 1.935, m, -0.1, 2.93, high, 0.02, 0x15110f);
  boards(s, 0.49, 1.54, FLOOR + 0.03, LINTEL - 0.02);
  boards(s, 2.42, 3.38, FLOOR + 0.03, LINTEL - 0.02);
  // The two leaves of the middle: a frame, louvres above, a board varnished long ago below.
  for (const [a, b] of [[1.56, 1.975], [1.985, 2.4]]) {
    const w = b - a, c = (a + b) / 2, rail = 64.52;
    for (const x of [a + 0.035, b - 0.035]) s.put("timber", x, m + 0.015, -0.055, 0.07, high - 0.04, 0.045, worn(LOUVRE, x * 3));
    for (const [y, h] of [[LINTEL - 0.06, 0.08], [rail, 0.1], [FLOOR + 0.09, 0.12]]) s.put("timber", c, y, -0.056, w - 0.14, h, 0.04, worn(LOUVRE, y));
    for (let k = 0; k < 13; k++) {
      const y = rail + 0.09 + k * 0.0625, shade = worn(LOUVRE, k * 1.7 + a);
      getBuildingContext().batches.timber.quad(s.point(a + 0.07, y - 0.026, -0.045), s.point(b - 0.07, y - 0.026, -0.045), s.point(b - 0.07, y + 0.022, -0.078), s.point(a + 0.07, y + 0.022, -0.078), shade, [[0, a], [0, b], [0.05, b], [0.05, a]]);
      s.put("timber", c, y - 0.031, -0.05, w - 0.14, 0.01, 0.012, shade);
    }
    s.put("timber", c, (rail + FLOOR + 0.1) / 2, -0.066, w - 0.14, rail - FLOOR - 0.2, 0.02, ORANGE);
  }
  s.put("iron", 2.02, 64.4, -0.025, 0.05, 0.16, 0.02, 0x3a3835);
  for (const y of [63.72, 64.5, 65.3]) for (const [hook, way] of [[0.5, 1], [3.37, -1]]) s.put("paint", hook + way * 0.21, y, -0.042, 0.42, 0.045, 0.012, STEEL);
  // Beam over the doors, under the ends of the rafters.
  s.put("timber", E / 2, LINTEL + 0.12, 0.03, E - 0.1, 0.2, 0.1, worn(tone(0x55402f, 1.4), 2));
  for (let k = 0; k < 6; k++) beam("timber", at(0.12 + k * 0.76, 0.05, roof(0.05) - 0.075), at(0.12 + k * 0.76, 0.76, roof(0.76) - 0.075), 0.08, worn(tone(0x6a5240, 1.4), k), false, 0.11);
}

function covering() {
  const { timber } = getBuildingContext().batches, WEST = -0.22, EAST = 4.24, NORTH = -5.9, SOUTH = 0.86, long = EAST - WEST;
  const worse = (d, t) => 0.93 - 0.5 * Math.max(0, Math.sin(d * 1.7 + 1.9 * Math.sin(t * 1.1)) * Math.sin(t * 2.1 + d * 0.6) - 0.35);
  rustySheets((d, t, h) => at(EAST - t, NORTH + d, roof(NORTH + d) + h + 0.012), SOUTH - NORTH, long, { seed: 141, bare: worse, zinc: color(0x77726a) });
  timber.quad(...skyward([at(WEST, NORTH, roof(NORTH) - 0.02), at(EAST, NORTH, roof(NORTH) - 0.02), at(EAST, SOUTH, roof(SOUTH) - 0.02), at(WEST, SOUTH, roof(SOUTH) - 0.02)]).reverse(), color(0x6a4c38), [[0, 0], [0, long], [6.7, long], [6.7, 0]]);
  for (const u of [WEST + 0.02, EAST - 0.02]) beam("timber", at(u, NORTH, roof(NORTH) - 0.08), at(u, SOUTH, roof(SOUTH) - 0.08), 0.03, worn(tone(0x6e5846, 1.5), u), false, 0.13);
  // Gutter of dull zinc and its pipe, back to the corner and down.
  const drop = roof(SOUTH) - 0.075, gutter = 0x363c38;
  beam("paint", at(WEST - 0.03, SOUTH + 0.05, drop + 0.01), at(EAST + 0.05, SOUTH + 0.05, drop - 0.015), 0.062, gutter, true);
  const way = [at(EAST - 0.1, SOUTH + 0.04, drop - 0.05), at(EAST - 0.1, SOUTH - 0.08, drop - 0.2), at(3.86, 0.085, drop - 0.52), at(3.86, 0.085, FLOOR + 0.02)];
  for (let k = 1; k < way.length; k++) beam("paint", way[k - 1], way[k], 0.042, 0x4a524c, true);
}

const PEBBLE = new T.IcosahedronGeometry(1, 0);
/** What grows on the garden wall: grey stonecrop, trailing stems gone dry; the mesh of the garden behind it; the berries of the bush over the cheek. */
function hangings() {
  for (let i = 4; i < GARDEN_WALL.length; i++) {
    const a = GARDEN_WALL[i - 1], b = GARDEN_WALL[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), out = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], e = segment([a[0] + out[0] * 0.21, a[1] + out[1] * 0.21], [b[0] + out[0] * 0.21, b[1] + out[1] * 0.21], out[1] * 1 > 0 ? -1 : 1);
    const stems = [[], []], n = Math.round(l / 0.24), [px, , pz] = plate().at(PLATE, 0, 0);
    for (let k = 0; k < n; k++) {
      const u = ((k + 0.5) / n) * l, r = noise(k * 3.1 + i * 7.7), [x, , z] = e.at(u, 0, 0.1), top = gardenWallTop(x) + 0.05, low = Math.max(ground(x, z) + 0.12, top - 0.35 - 0.8 * r);
      // The name of the lane and the arrows of the corner stay clear.
      if (Math.hypot(x - px, z - pz) < 0.5 || Math.hypot(x - 118, z - 1.02) < 0.3) continue;
      stems[noise(k * 1.7 + i) < 0.45 ? 0 : 1].push([[u, top], [u + 0.1 * (r - 0.5), (top + low) / 2], [u + 0.2 * (r - 0.5), low]]);
    }
    climber(e, stems[0], { tones: [0x5c6a50, 0x4c5c3e, 0x6c7658], size: 0.05, perMetre: 170, spread: 0.32, deep: 0.13, seed: i * 1000 });
    climber(e, stems[1], { tones: [0x6a4c2a, 0x545a26, 0x7a5a34, 0x444f20], size: 0.055, perMetre: 150, spread: 0.3, deep: 0.16, seed: i * 1700 });
  }
  // Green mesh of the garden on its posts, a step behind the wall.
  const line = [[119.55, 1.2], [122.8, 1.98], [124.9, 2.65], [126.4, 3.08]], mesh = [];
  for (let i = 1; i < line.length; i++) for (let k = i > 1 ? 1 : 0; k <= 5; k++) { const x = mix(line[i - 1][0], line[i][0], k / 5), z = mix(line[i - 1][1], line[i][1], k / 5), y = ground(x, z); mesh.push([x, y + 0.02, y + 1.02, z]); }
  wireMesh(mesh, 0x2f5a40, { plain: true });
  for (const [x, z] of line) beam("paint", [x, ground(x, z) - 0.2, z], [x, ground(x, z) + 1.1, z], 0.022, 0x2c5038, true);
  const [bx, bz] = BUSH, foot = ground(bx, bz);
  for (let k = 0; k < 170; k++) {
    const y = 0.25 + 0.7 * noise(k * 1.31), a = k * 2.4 + noise(k * 5.1), r = 1.2 * (1 - 0.6 * y * y) * (0.8 + 0.25 * noise(k * 7.3));
    for (let i = 0; i < 3; i++) object(PEBBLE, "paint", bx + Math.cos(a) * r + 0.05 * (noise(k + i * 3.1) - 0.5), foot + y * 2.6 + 0.05 * (noise(k * 2 + i * 1.7) - 0.5), bz + Math.sin(a) * r + 0.05 * (noise(k * 3 + i * 2.3) - 0.5), 0.012, 0.012, 0.012, 0, i % 2 ? 0xa8281c : 0xc04a20);
  }
}
const BUSH = [126.95, 2.3], PLATE = 0.45;
/** Edge of the wall that carries the name of the lane, seen from it. */
function plate() {
  const e = segment([119.75, 1.68], [122.69, 2.4], -1);
  return e.normal[1] > 0 ? e : segment([119.75, 1.68], [122.69, 2.4], 1);
}

export function addFourBasinsGarage() {
  front();
  f.east(E).panel("block", N, 0, (v) => soil(E + 0.25, v) - 0.4, under, SHADED);
  f.west(0).panel("block", N, 0, (v) => soil(-0.25, v) - 0.4, under, BLOCK);
  f.north(N).panel("block", 0, E, (u) => Math.min(soil(u, N - 0.25), under(N)) - 0.4, under(N), SHADED);
  covering();
  addGardenWall();
  renderedWall(CHEEK, { width: 0.34, topAt: (x) => mix(64.62, 65.02, (x - CHEEK[0][0]) / (CHEEK[1][0] - CHEEK[0][0])), shade: 0xbab4a4, material: "aged" });
  hangings();
  const e = plate(), [x, , z] = e.at(PLATE, 0, 0.4);
  signBoard("routeQuatreBassins", e, PLATE, ground(x, z) + 0.82, 0.25, { thick: 0.02 });
}
