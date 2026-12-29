// Around the church: cemetery behind its old rendered wall, gate, parapet of the forecourt, log rails of the lanes, bays of the car park.
// Plan of the graves, paths, walls and bays: PCRS orthophoto (5 cm). Shapes: panoramas 8mpWlK and BGK_W6 (October 2024). The stones bear no name.
import * as T from "three";
import { color, mix, seedRandom } from "../../core/utils.js";
import { KERB, END_WALL, FORECOURT_WALL, LANE_WALL, RAIL_WALL, TRACK_WALL } from "../../world/churchYard.js";
import { standing } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { plantFlower } from "../planting.js";
import { jitter, lath } from "../joinery.js";
import { beam, box, fixtureBox, groundPolygon, object, profile, sawnBoard, segment } from "../primitives.js";
import { pinned, signBoard } from "../signBoards.js";
import { renderedWall, rubbleWall } from "../stonework.js";
import { drainGrate } from "../trough.js";
import { DRAINS } from "../../world/roadIron.js";

/** Rows of graves: their long side runs along B, 21 degrees off the axes. */
const TURN = 0.3665, A = [Math.cos(TURN), -Math.sin(TURN)], B = [Math.sin(TURN), Math.cos(TURN)];
const OLD_LIME = 0xa2a59c, GRANITE = { grey: 0x73767a, pale: 0x93958f, white: 0xaeada7, dark: 0x3b3f44, blue: 0x59636d, pink: 0x94786e, sand: 0xb5a98f };

/** Upright stones: square, rounded, shouldered, waved, and a cross. */
let stones = null;
function headstones() {
  if (stones) return stones;
  const arc = (cx, cy, r, from, to, n = 10) => Array.from({ length: n + 1 }, (_, k) => { const a = mix(from, to, k / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const outlines = [
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.42], [0.42, 0.5], [-0.42, 0.5], [-0.5, 0.42]],
    [[-0.5, -0.5], [0.5, -0.5], ...arc(0, -0.05, 0.5, 0.18, Math.PI - 0.18).map(([x, y]) => [x, Math.min(0.5, y * 1.12)])],
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.12], [0.34, 0.2], ...arc(0, 0.2, 0.3, 0, Math.PI, 8), [-0.34, 0.2], [-0.5, 0.12]],
    [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.1], [0.3, 0.2], [0.1, 0.38], [-0.12, 0.49], [-0.34, 0.5], [-0.5, 0.42]],
    [[-0.13, -0.5], [0.13, -0.5], [0.1, 0.1], [0.42, 0.08], [0.42, 0.3], [0.1, 0.28], [0.11, 0.5], [-0.11, 0.5], [-0.1, 0.28], [-0.42, 0.3], [-0.42, 0.08], [-0.1, 0.1]],
  ];
  return (stones = outlines.map((list) => sawnBoard(new T.Shape(list.map(([x, y]) => new T.Vector2(x, y))))));
}

/**
 * Graves: x, z of the middle, width, stone, covering ("slab", "gravel", "plants" or "bare"), headstone (-1: none), side of
 * the headstone (1 along B, -1 against it), turned by a quarter for those of the west wall.
 */
const GRAVES = [
  // Under the north wall.
  [249.15, 60.6, 0.95, "sand", "gravel", 4, -1], [250.3, 60.4, 0.9, "sand", "plants", 0, -1], [251.4, 60.1, 0.9, "sand", "gravel", 2, -1], [252.55, 59.75, 1.25, "pale", "slab", 1, -1],
  [253.6, 59.35, 0.85, "pink", "gravel", 0, -1], [254.6, 59.0, 1.05, "white", "slab", 3, -1], [255.65, 58.7, 0.85, "sand", "plants", 4, -1], [256.6, 58.35, 0.9, "sand", "gravel", 2, -1],
  [257.65, 57.95, 1.0, "white", "slab", 0, -1], [258.65, 57.55, 0.85, "grey", "slab", 1, -1], [260.1, 56.95, 1.8, "pale", "slab", 3, -1], [261.75, 56.3, 0.95, "blue", "slab", 0, -1],
  [262.8, 55.95, 0.95, "pale", "slab", 2, -1], [263.75, 55.55, 0.85, "white", "plants", 1, -1], [265.0, 55.05, 1.45, "grey", "slab", 0, -1], [266.1, 54.6, 0.8, "sand", "gravel", 4, -1],
  [267.7, 53.95, 1.15, "pink", "slab", 1, -1],
  // Middle of the terrace, two rows back to back.
  [254.85, 63.2, 1.75, "pale", "slab", 0, 1], [256.3, 62.65, 0.9, "sand", "gravel", 1, 1], [257.35, 62.25, 0.95, "white", "slab", 2, 1], [258.45, 61.85, 1.05, "pale", "slab", 0, 1],
  [261.55, 60.75, 0.9, "sand", "gravel", 4, 1], [262.65, 60.35, 0.95, "grey", "slab", 1, 1], [263.6, 59.95, 0.9, "pale", "slab", 3, 1], [264.8, 59.45, 1.15, "white", "slab", 0, 1],
  [265.85, 59.0, 0.85, "sand", "plants", 2, 1], [266.9, 58.6, 0.95, "blue", "slab", 0, 1],
  [255.75, 65.45, 1.5, "sand", "gravel", 4, -1], [259.65, 64.15, 0.95, "white", "slab", 3, -1], [262.9, 62.9, 0.9, "sand", "gravel", 1, -1], [263.95, 62.5, 0.95, "dark", "slab", 0, -1],
  [265.0, 62.15, 0.9, "white", "slab", 2, -1], [266.0, 61.75, 0.85, "sand", "plants", 1, -1], [266.95, 61.4, 0.9, "grey", "plants", 0, -1], [268.05, 60.95, 1.05, "white", "slab", 3, -1],
  // Along the nave.
  [256.85, 69.6, 0.9, "sand", "gravel", 4, -1], [257.95, 69.2, 0.9, "sand", "bare", 2, -1], [258.95, 68.85, 0.85, "sand", "gravel", 4, -1], [259.95, 68.45, 0.9, "grey", "slab", 1, -1], [261.1, 68.05, 1.0, "grey", "slab", 0, -1],
  [262.2, 67.7, 0.9, "sand", "plants", 2, -1], [263.3, 67.35, 1.0, "pale", "slab", 3, -1], [264.4, 66.95, 0.9, "grey", "slab", 1, -1], [265.5, 66.5, 0.95, "dark", "slab", 0, -1], [266.6, 66.1, 0.95, "sand", "gravel", 4, -1],
  // West wall, heads against it.
  [250.75, 63.4, 0.9, "pale", "slab", 0, -1, 1], [251.15, 64.5, 0.95, "white", "slab", 2, -1, 1], [251.65, 65.45, 0.85, "sand", "slab", 1, -1, 1], [252.0, 66.4, 0.85, "sand", "gravel", 4, -1, 1], [252.6, 67.7, 1.5, "pale", "slab", 3, -1, 1],
  // Under the track.
  [269.85, 57.3, 0.95, "white", "slab", 1, -1], [271.3, 59.05, 1.05, "white", "slab", 0, -1],
];

function grave([x, z, w, stone, kind, head, side, quarter], k) {
  const { batches, ground } = getBuildingContext(), random = seedRandom(8800 + k * 31), long = 1.95, tone = color(GRANITE[stone]).multiplyScalar(jitter(k, 0.14)), yaw = quarter ? TURN + Math.PI / 2 : TURN;
  const across = quarter ? B : A, along = quarter ? A : B, at = (a, b) => [x + across[0] * a + along[0] * b, z + across[1] * a + along[1] * b];
  const base = Math.max(...[-1, 1].flatMap((i) => [-1, 1].map((j) => ground(...at((i * w) / 2, (j * long) / 2)))));
  const put = (material, a, b, y, sa, sy, sb, shade) => { const [px, pz] = at(a, b); box(material, px, y, pz, sa, sy, sb, yaw, shade); };
  const cement = color(0xb9b4a6).multiplyScalar(jitter(k + 3, 0.2));
  // Kerb round the grave, down into the ground.
  const edge = kind === "slab" ? tone : cement, wall = kind === "slab" ? "paint" : "plaster", rise = kind === "slab" ? 0.12 : 0.1;
  for (const s of [-1, 1]) { put(wall, (s * (w - 0.1)) / 2, 0, base + rise - 0.25, 0.1, 0.5, long, edge); put(wall, 0, (s * (long - 0.1)) / 2, base + rise - 0.25, w - 0.2, 0.5, 0.1, edge); }
  if (kind === "slab") put("paint", 0, -side * 0.06, base + rise + 0.045, w - 0.06, 0.09, long - 0.2, tone.clone().multiplyScalar(1.08));
  else {
    const bare = kind !== "gravel", fill = bare ? color(0x8b8069) : color([0xf4f1ea, 0xe4d8c2, 0xfbfaf6][k % 3]).multiplyScalar(1.3), inner = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [px, pz] = at((i * (w - 0.18)) / 2, (j * (long - 0.18)) / 2); return [px, base + 0.05, pz]; });
    batches[bare ? "dirt" : "gravelGround"].quad(...(quarter ? inner : [inner[0], inner[3], inner[2], inner[1]]), fill, [[0, 0], [0, 2], [1, 2], [1, 0]]);
  }
  // Headstone on its plinth.
  const tail = side * (long / 2 - 0.16);
  if (head >= 0) {
    const old = kind !== "slab", high = head === 4 ? 1.15 : 0.74 + 0.22 * random(), wide = head === 4 ? 0.7 : Math.min(w * 0.84, 1.15), [px, pz] = at(0, tail), plinth = 0.13;
    put(old ? "aged" : "paint", 0, tail, base + rise + plinth / 2, Math.min(w - 0.04, wide + 0.14), plinth, 0.26, tone);
    object(headstones()[head], old ? (head === 4 ? "paint" : "aged") : "paint", px, base + rise + plinth + high / 2 - 0.005, pz, wide, high, old ? 0.13 : 0.1, yaw + (old ? 0.02 * (random() - 0.5) : 0), old && head === 4 && k % 2 ? 0x34332f : tone.clone().multiplyScalar(old ? 1.05 : 0.92));
  }
  // A plaque or two, and the pots of All Saints' day.
  const top = kind === "slab" ? base + rise + 0.09 : base + 0.05;
  const flowers = [[0xe0a818, 0xf0c63a], [0x8e1c34, 0xa83248], [0xf0ece0, 0xfaf8f0], [0x9a4a90, 0xb870aa], [0xb4501c, 0xcc7434]];
  if (kind === "slab" && k % 3) for (let n = 0; n < 1 + (k % 2); n++) { const [px, pz] = at((random() - 0.5) * w * 0.5, tail * (0.45 - n * 0.35)); box("paint", px, top + 0.085, pz, 0.24, 0.17, 0.025, yaw + 0.3 * (random() - 0.5), n ? 0x8c8f92 : 0x3a3532); }
  const pots = kind === "plants" ? 0 : k % 4 === 0 ? 0 : 1 + (k % 2);
  for (let n = 0; n < pots; n++) {
    const [px, pz] = at((n ? 1 : -1) * w * 0.24, tail * (0.1 + 0.4 * random())), tones = flowers[(k + n * 2) % 5];
    profile(px, top, pz, [[0.055, 0], [0.085, 0.12], [0.08, 0.125]], 0, "paint", 0x7a4c38, 8);
    plantFlower("mum", px, top + 0.09, pz, { size: 0.7 + 0.12 * ((k + n) % 3), yaw: k * 1.7 + n, tints: tones, seed: k + n });
  }
  if (kind === "plants") for (const [i, [a, b, what, size]] of [[-0.14, -0.3, "heather", 0.8], [0.16, -0.12, "heather", 0.7], [-0.12, 0.12, "geranium", 0.9], [0.16, 0.42, "mum", 0.85], [-0.2, 0.62, "daisies", 0.7]].entries()) {
    const [px, pz] = at(a * w, tail * b);
    plantFlower(what, px, base + 0.03, pz, { size, yaw: k + i * 2, tints: what === "heather" ? [0xc070a4, 0xdca0c6] : flowers[(k + i) % 5], seed: k + i });
  }
}

/** Pale edging of the paths, a hand above the asphalt. */
function edging(line, closed = false, wide = 0.1, tone = 0xbdb39c) {
  const { ground } = getBuildingContext(), points = closed ? [...line, line[0]] : line;
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(len / 1.0));
    for (let k = 0; k < n; k++) {
      const p = [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)], q = [mix(a[0], b[0], (k + 1) / n), mix(a[1], b[1], (k + 1) / n)];
      lath("plaster", [p[0], ground(...p) - 0.02, p[1]], [q[0], ground(...q) - 0.02, q[1]], wide, 0.16, color(tone).multiplyScalar(jitter(k + i * 3, 0.16)));
    }
  }
}

/** Stone cross four metres high in the middle of the graves. */
function calvary() {
  const { ground } = getBuildingContext(), [x, z] = [260.4, 62.25], y = ground(x, z), stone = 0x84867f, yaw = TURN + Math.PI / 2;
  for (const [w, h, y0] of [[1.15, 0.3, -0.1], [0.86, 0.22, 0.2], [0.58, 0.62, 0.42], [0.7, 0.1, 1.04]]) box("rock", x, y + y0 + h / 2, z, w, h, w, yaw, stone);
  const s = 2.9, shaft = [[0.17, 0], [0.14, 0.5], [0.12, s - 0.95]];
  profile(x, y + 1.14, z, shaft, yaw + Math.PI / 4, "rock", stone, 4);
  const w = 0.085, r = 0.13, clover = (cx, cy, a) => Array.from({ length: 13 }, (_, k) => { const t = a - 2.1 + (4.2 * k) / 12, q = r * (1 + 0.24 * Math.cos(3 * (t - a))); return [cx + q * Math.cos(t), cy + q * Math.sin(t)]; });
  const arms = [[-w, -0.55], [w, -0.55], [w, -w], ...clover(0.46, 0, 0), [w, w], ...clover(0, 0.44, Math.PI / 2), [-w, w], ...clover(-0.46, 0, Math.PI), [-w, -w]];
  const cross = sawnBoard(new T.Shape(arms.map(([a, b]) => new T.Vector2(a, b))));
  object(cross, "rock", x, y + 1.14 + s - 0.45, z, 1.05, 1.05, 0.17, yaw, stone);
  cross.dispose();
}

/** Garden of remembrance: octagon of white pebbles in its kerb, a low stone in the middle. */
function remembrance() {
  const { batches, ground } = getBuildingContext(), [cx, cz] = [272.85, 62.1], ring = (r) => Array.from({ length: 8 }, (_, k) => [cx + r * Math.cos(k * 0.7854 + 0.2), cz + r * Math.sin(k * 0.7854 + 0.2)]), y = ground(cx, cz);
  groundPolygon(ring(0.86), batches.rock, color(0xe9e7e0), 0.05);
  edging(ring(0.92), true, 0.12, 0xd9d6cc);
  box("rock", cx, y + 0.22, cz, 0.42, 0.34, 0.34, 0.5, 0xb9b7ae);
  plantFlower("mum", cx + 0.42, y + 0.03, cz + 0.4, { size: 0.8, tints: [0xf0ece0, 0xfaf8f0], seed: 3 });
}

function cemetery() {
  const { ground } = getBuildingContext();
  const lanes = [END_WALL[0], ...LANE_WALL];
  renderedWall(lanes.map(([x, z]) => [x, z]), { width: 0.46, topAt: lineLevel(lanes), shade: OLD_LIME, foot: 1.3 });
  // Coping of long worn slabs under their moss.
  for (const [a, b, from, to] of [[...END_WALL, 0, 0.285], [LANE_WALL[0], LANE_WALL[6], -0.28, -0.28], [LANE_WALL[6], LANE_WALL.at(-1), 0.285, 0.2]]) {
    const e = segment(a, b, 1), high = (u) => mix(a[2], b[2], u / e.len);
    for (let u = from, k = 0; u < e.len - to - 0.01; k++) {
      const left = e.len - to - u, wish = [0.92, 0.74, 1.1, 0.83, 0.98][k % 5], long = left < wish + 0.45 ? left : wish, p = e.at(u + 0.004, high(u) + 0.045, 0), q = e.at(u + long - 0.004, high(u + long) + 0.045, 0);
      lath("rock", p, q, 0.56 * jitter(k, 0.05), 0.1 * jitter(k * 5, 0.14), color(0x666860).multiplyScalar(jitter(k * 3, 0.24)));
      u += long;
    }
  }
  rubbleWall(TRACK_WALL.map(([x, z]) => [x, z]), { topAt: lineLevel(TRACK_WALL), width: 0.46, shade: 0xbab6ab, cap: 0xaeaba1, seed: 61 });
  GRAVES.forEach(grave);
  edging([[248.6, 59.95], [249.2, 61.75], [269.3, 54.2]]);
  edging([[253.5, 62.6], [267.15, 57.35], [268.95, 61.85], [255.35, 67.05]], true);
  edging([[249.75, 62.95], [251.7, 62.5], [254.5, 69.55]]);
  edging([[255.95, 68.65], [269.7, 63.45], [270.55, 65.55]]);
  edging([[268.75, 56.65], [272.65, 66.55]]);
  calvary();
  remembrance();
  gate();

  const wall = segment([LANE_WALL[6][0], LANE_WALL[6][1]], [LANE_WALL[0][0], LANE_WALL[0][1]], 1);
  signBoard("wallToilets", wall, 0.95, 70.02, 0.235);
  // Notice pillar of moulded stone, white panel in a frame.
  const at = wall.at(3.15, 0, 0.42), y = ground(at[0], at[2]);
  box("aged", at[0], y + 0.52, at[2], 0.42, 1.26, 0.34, wall.yaw, 0x85888a);
  profile(at[0], y + 1.15, at[2], [[0.2, 0], [0.17, 0.06], [0.08, 0.1], [0, 0.11]], wall.yaw, "aged", 0x85888a, 12);
  fixtureBox(wall, "paint", 3.15, y + 0.78, 0.6, 0.33, 0.6, 0.014, 0xc9c9c4);
  for (const [k, up] of [[0, 0.92], [4, 0.63]]) pinned(k, wall, 3.15, y + up, 0.608, 0.19);
  fixtureBox(wall, "paint", 3.15, y + 0.27, 0.6, 0.33, 0.16, 0.014, 0xb9b9b4);
  weeds();
  const [gx, gz] = DRAINS.churchTrough[0];
  drainGrate(gx, ground(247.75, 62.4) + 0.012, gz, -1.19);
}

/** Grass and dandelions that grow at the foot of the wall, on the lanes. */
function weeds() {
  const { ground } = getBuildingContext(), random = seedRandom(4177);
  for (const [from, to, near] of [[LANE_WALL[6], LANE_WALL.at(-1), 0.32], [LANE_WALL[0], LANE_WALL[6], 0.9]]) {
    const e = segment(from, to, 1), out = e.at(1, 0, 1), away = Math.hypot(out[0] - 256, out[2] - 63) > Math.hypot(from[0] - 256, from[1] - 63) ? 1 : -1;
    for (let u = 0.5; u < e.len - 0.3; u += near * (0.7 + 0.9 * random())) {
      const [x, , z] = e.at(u, 0, away * (0.29 + 0.1 * random()));
      plantFlower("greens", x, ground(x, z) - 0.02, z, { size: 0.35 + 0.55 * random() ** 2, yaw: random() * 6.28, seed: Math.floor(random() * 99), high: 0.1 });
    }
  }
}

/** Level along a wall whose points carry their tops. */
const lineLevel = (line) => (x, z) => {
  let best = [1e9, 0];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
    if (d < best[0]) best = [d, mix(a[2], b[2], t)];
  }
  return best[1];
};

/** Two concrete posts and a black iron gate of two leaves, the wide one towards the lane; plates cut as four-pointed stars. */
function gate() {
  const { ground } = getBuildingContext(), p = [251.95, 70.45], q = [248.3, 71.42], e = segment(p, q, 1), iron = 0x24272a, y = Math.max(ground(...p), ground(...q), ground((p[0] + q[0]) / 2, (p[1] + q[1]) / 2)) + 0.07;
  for (const [x, z] of [p, q]) {
    const low = ground(x, z) - 0.4, high = y + 1.42;
    box("aged", x, (low + high) / 2, z, 0.44, high - low, 0.44, e.yaw, 0x9a9b97);
    box("aged", x, high + 0.045, z, 0.56, 0.09, 0.56, e.yaw, 0x8f908b);
    profile(x, high + 0.09, z, [[0.39, 0], [0.3, 0.04], [0, 0.1]], e.yaw + Math.PI / 4, "aged", 0x8f908b, 4);
  }
  const a = 0.27, b = e.len - 0.27, middle = 0.27 + 0.69 * (e.len - 0.54), bar = (u0, y0, u1, y1, w = 0.028) => beam("paint", e.at(u0, y + y0, 0), e.at(u1, y + y1, 0), w, iron);
  for (const [u0, u1] of [[a, middle - 0.015], [middle + 0.015, b]]) {
    for (const h of [0.03, 0.3, 1.12]) bar(u0, h, u1, h, 0.034);
    for (const u of [u0 + 0.018, u1 - 0.018]) bar(u, 0, u, 1.3, 0.04);
    fixtureBox(e, "paint", (u0 + u1) / 2, y + 0.165, 0, u1 - u0 - 0.05, 0.24, 0.008, iron);
    const n = Math.round((u1 - u0) / 0.125);
    for (let k = 1; k < n; k++) {
      const u = mix(u0, u1, k / n);
      bar(u, 0.3, u, 1.24, 0.016);
      const [x, , z] = e.at(u, 0, 0);
      profile(x, y + 1.24, z, [[0.008, 0], [0.024, 0.035], [0, 0.12]], e.yaw, "paint", iron, 4);
    }
  }
  const point = (k) => { const t = (k * Math.PI) / 4, r = k % 2 ? 0.17 : 0.5; return new T.Vector2(r * Math.cos(t), r * Math.sin(t)); };
  const star = sawnBoard(new T.Shape(Array.from({ length: 8 }, (_, k) => point(k)))), put = (u, wide, high, up) => object(star, "paint", ...e.at(u, y + up, 0), wide, high, 0.03, e.yaw, iron);
  put(middle, 0.34, 0.5, 0.74);
  put(mix(a, b, 0.2), 0.26, 0.36, 0.76);
  star.dispose();
  bar(middle, 0, middle, 1.36, 0.05);
  const [tx, , tz] = e.at(middle, 0, 0);
  profile(tx, y + 1.34, tz, [[0.012, 0], [0.036, 0.05], [0, 0.17]], e.yaw, "paint", iron, 4);
  // Notice under its small copper roof, on the post of the lane.
  const n = e.normal, [x, z] = q, sign = n[1] < 0 ? 1 : -1;
  box("paint", x + n[0] * 0.235 * sign, y + 1.08, z + n[1] * 0.235 * sign, 0.3, 0.42, 0.03, e.yaw, 0x8b6d45);
  pinned(3, standing(x, z, Math.atan2(n[0] * sign, n[1] * sign)), 0, y + 1.09, 0.25);
  box("paint", x + n[0] * 0.26 * sign, y + 1.32, z + n[1] * 0.26 * sign, 0.36, 0.025, 0.09, e.yaw, 0x6d4632);
}

function forecourt() {
  const drop = [...RAIL_WALL, ...FORECOURT_WALL];
  rubbleWall(drop.map(([x, z]) => [x, z]), { topAt: lineLevel(drop), width: 0.5, shade: 0x92918b, flat: 0x9fa09a, seed: 71 });
  // Galvanised guard over the drop, from the gate down to the log rail.
  const zinc = 0x646b70, line = RAIL_WALL.map(([x, z, y]) => [x, y, z]).reverse(), up = (p, h) => [p[0], p[1] + h, p[2]];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(len / 0.115), at = (t, h) => [mix(a[0], b[0], t), mix(a[1], b[1], t) + h, mix(a[2], b[2], t)];
    beam("paint", at(0, 1.0), at(1, 1.0), 0.026, zinc, true);
    lath("paint", at(0, 0.88), at(1, 0.88), 0.03, 0.012, zinc);
    lath("paint", at(0, 0.1), at(1, 0.1), 0.03, 0.012, zinc);
    for (let k = 1; k < n; k++) beam("paint", at(k / n, 0.1), at(k / n, 0.88), 0.012, zinc);
  }
  for (const p of line) beam("paint", up(p, -0.08), up(p, 1.0), 0.045, zinc);
  // Kerb at the end of the asphalt, before the lawn.
  edging([[255.35, 88.25], [258.1, 87.15]], false, 0.12, 0xb9b6ab);
}

/** Rail of one peeled log on short posts. */
function logRail(line, step = 2.1, high = 0.78) {
  const { ground } = getBuildingContext(), feet = [];
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) feet.push([mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]);
  }
  const top = feet.map(([x, z], k) => { const near = [feet[Math.max(0, k - 1)], feet[Math.min(feet.length - 1, k + 1)]].map((p) => ground(...p)); return (ground(x, z) * 2 + near[0] + near[1]) / 4 + high; });
  feet.forEach(([x, z], k) => {
    trunk([x, ground(x, z) - 0.25, z], [x, top[k] - 0.05, z], 0.062, color(0xa39175).multiplyScalar(jitter(k, 0.2)), "freshTimber");
    if (k) trunk([feet[k - 1][0], top[k - 1], feet[k - 1][1]], [x, top[k], z], 0.066, color(0xb8a687).multiplyScalar(jitter(k + 4, 0.16)), "freshTimber");
  });
}
const trunk = (a, b, r, shade, material = "timber") => beam(material, a, b, r, shade, true);

/** Low bench of two logs, crossed struts between them: three of them line the lanes. */
function logBench(x, z, yaw, length = 2.4) {
  const { ground } = getBuildingContext(), [c, s] = [Math.cos(yaw), -Math.sin(yaw)], y = (t) => ground(x + c * t, z + s * t), a = -length / 2, slope = (y(-a) - y(a)) / length, p = (t, h, d = 0) => [x + c * t - s * d, y(0) + slope * t + h, z + s * t + c * d], wood = 0x8f7f69;
  trunk(p(a, 0.1), p(-a, 0.1), 0.1, wood);
  for (const d of [-0.1, 0.1]) trunk(p(a - 0.05, 0.6, d), p(-a + 0.05, 0.6, d), 0.095, 0xa3927a);
  for (let k = 0; k < 4; k++) { const m = mix(a + 0.34, -a - 0.34, k / 3); trunk(p(m - 0.17, 0.16), p(m + 0.17, 0.54), 0.04, 0x7d6c57); trunk(p(m + 0.17, 0.16), p(m - 0.17, 0.54), 0.04, 0x7d6c57); }
}

/** Low rail that keeps the cars off the lawn of the village hall: half a log on three posts, thin crossed boards, two sleepers at the foot (F1sfrJ). */
function plankRail(x, z, yaw, length) {
  const { ground } = getBuildingContext(), [c, s] = [Math.cos(yaw), -Math.sin(yaw)], y = (t) => ground(x + c * t, z + s * t), half = length / 2, slope = (y(half) - y(-half)) / length, p = (t, h, d = 0) => [x + c * t - s * d, y(0) + slope * t + h, z + s * t + c * d], wood = 0x9a8a76;
  for (const [d, h, w] of [[0, 0.05, 0.2], [0.02, 0.2, 0.15]]) lath("timber", p(-half, h, d), p(half, h, d), w, 0.15, wood);
  lath("timber", p(-half, 0.62), p(half, 0.62), 0.2, 0.1, 0xa89a86);
  for (const t of [-half + 0.14, 0, half - 0.14]) lath("timber", p(t, 0.27), p(t, 0.57), 0.13, 0.1, 0x8b7a66);
  for (const [a, b] of [[-half + 0.21, -0.07], [0.07, half - 0.21]]) for (const [k, [h, i]] of [[0.3, 0.55], [0.55, 0.3]].entries()) lath("timber", p(a, h, 0.012 - 0.024 * k), p(b, i, 0.012 - 0.024 * k), 0.02, 0.07, 0x7d6c57);
}

/** Table of thick boards and its two benches in one frame. */
export function picnicTable(x, z, yaw) {
  const { ground } = getBuildingContext(), y = ground(x, z), wood = 0x9b968c, c = Math.cos(yaw), s = -Math.sin(yaw), p = (t, d) => [x + c * t - s * d, z + s * t + c * d];
  const board = (d, h, w, k) => { const [bx, bz] = p(0, d); box("timber", bx, y + h, bz, 2.0, 0.045, w, yaw, color(wood).multiplyScalar(jitter(k, 0.2))); };
  for (let k = 0; k < 5; k++) board(-0.3 + k * 0.15, 0.74, 0.14, k);
  for (const [k, d] of [-0.76, -0.62, 0.62, 0.76].entries()) board(d, 0.44, 0.13, k + 6);
  for (const t of [-0.7, 0.7]) {
    const f = (d, h) => { const [bx, bz] = p(t, d); return [bx, y + h, bz]; };
    lath("timber", f(-0.8, 0.385), f(0.8, 0.385), 0.045, 0.1, 0x857c6e);
    lath("timber", f(-0.34, 0.69), f(0.34, 0.69), 0.045, 0.08, 0x857c6e);
    for (const d of [-1, 1]) lath("timber", f(d * 0.62, -0.05), f(d * 0.26, 0.69), 0.05, 0.1, 0x857c6e);
  }
}

function lanes() {
  const { batches, ground } = getBuildingContext();
  logRail([[242.2, 64.4], [244.55, 70.5], [246.75, 76.5]]);
  logRail([[240.3, 53.75], [241.8, 54.3], [243.3, 54.2], [245.4, 53.6], [249.1, 52.2], [254.2, 50.35]], 1.95);
  // Kerb of the pavement, worn and hardly raised above the lane.
  const spline = new T.CatmullRomCurve3(KERB.map(([x, z]) => new T.Vector3(x, 0, z)), false, "centripetal");
  const count = Math.round(spline.getLength() / 0.5), kerb = spline.getSpacedPoints(count), levels = kerb.map((p) => ground(p.x, p.z)), level = (k) => { const near = levels.slice(Math.max(0, k - 1), k + 2); return near.reduce((s, y) => s + y, 0) / near.length - (k < 1 || k >= count ? 0.12 : 0.015); };
  for (let k = 0; k < count; k++) {
    const [p, q] = [kerb[k], kerb[k + 1]];
    lath("plaster", [p.x, level(k), p.z], [mix(p.x, q.x, 0.992), mix(level(k), level(k + 1), 0.992), mix(p.z, q.z, 0.992)], 0.14, 0.16, color(0xaaa79d).multiplyScalar(jitter(k, 0.14)));
  }
  logBench(256.3, 50.62, 0.4);
  logBench(260.85, 48.75, 0.4);
  logBench(295.0, 71.75, -0.82, 2.3);
  plankRail(242.5, 21.3, 0.24, 2.15);
  picnicTable(252.1, 48.3, -0.94);
  picnicTable(254.3, 47.0, -0.94);

  // Bays of the car park; the cross-strokes on the side of the road are worn away on the first ones.
  const line = (a, b, w = 0.05) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w]; groundPolygon([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], batches.paint, color(0xb5b4ad), 0.012); };
  for (const [ax, az, bx, bz, stroke = 1] of [[223.65, 55.45, 225.1, 54.2, 0], [226.05, 59.4, 227.0, 58.8, 0], [228.1, 63.75, 229.9, 62.8, 0], [230.4, 68.3, 232.5, 67.2, 0], [231.5, 70.6, 234.25, 69.0, 0], [232.4, 72.9, 235.7, 71.0, 0], [233.5, 75.2, 237.4, 72.9], [234.5, 77.5, 238.55, 75.1], [235.4, 79.8, 239.9, 77.1], [236.55, 82.1, 241.25, 79.25], [237.7, 84.25, 242.55, 81.4], [239.0, 86.45, 243.9, 83.55], [240.5, 88.35, 245.1, 85.7], [244.6, 88.9, 246.3, 87.75]]) {
    line([ax, az], [bx, bz]);
    if (!stroke) continue;
    const l = Math.hypot(bx - ax, bz - az), n = [-(bz - az) / l, (bx - ax) / l];
    line([bx - n[0] * 0.42, bz - n[1] * 0.42], [bx + n[0] * 0.42, bz + n[1] * 0.42]);
  }
}

/** Grey stele with a pointed head on the lawn beside the chancel, and the ring of stones round its dwarf fir. */
function stele() {
  const { ground } = getBuildingContext(), [x, z] = [270.75, 87.05], y = ground(x, z), shade = 0x9c9c97;
  box("aged", x, y + 0.08, z, 0.72, 0.24, 0.5, -0.42, 0xa8a69e);
  profile(x, y + 0.19, z, [[0.3, 0], [0.3, 0.1], [0.245, 0.16], [0.225, 0.95], [0.29, 1.0], [0.29, 1.06], [0.05, 1.24], [0.035, 1.28], [0.06, 1.33], [0.03, 1.39], [0, 1.41]], Math.PI / 4 - 0.42, "aged", shade, 4);
  for (let k = 0; k < 9; k++) { const a = (k / 9) * Math.PI * 2, px = 271.3 + 0.62 * Math.cos(a), pz = 86.5 + 0.62 * Math.sin(a); box("aged", px, ground(px, pz) + 0.03, pz, 0.16, 0.16, 0.4, -a, color(0xaaa79c).multiplyScalar(jitter(k, 0.2))); }
}

export function addChurchYard() {
  cemetery();
  forecourt();
  lanes();
  stele();
}
