// Corner of the fountain at Le Villard: trough hollowed out of a trunk on its slab, boulders along the road, meter
// boxes, notice board of the car park, fence above the bank and drain across the lane. From the panoramas iWeUCX,
// eUdkw1, OqPqJJ, DcE6HI and okPx8e (October 2024); positions from the Savoie PCRS.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { BLOCK_WALL, FOUNTAIN_KERB, SCHIST_CUT, SORTING } from "../../world/fountainCorner.js";
import { getBuildingContext } from "../context.js";
import { dryGrass } from "../dryGrass.js";
import { plantFlower } from "../planting.js";
import { ball, beam, box, fixtureBox, groundPolygon, segment } from "../primitives.js";
import { pinned } from "../signBoards.js";
import { ripRap } from "../ripRap.js";
import { curvedEdge, renderedWall, rock, schistFace } from "../stonework.js";
import { sortingBoard, sunkContainer } from "../sunkContainer.js";
import { stillWater, waterJet } from "../trough.js";
import { DRAINS } from "../../world/roadIron.js";

const OLD_WOOD = color(0xa39882).multiplyScalar(1.45), GREY_WOOD = color(0xaea27a).multiplyScalar(1.3);

/** Quad turned so that it is seen from the side of `out`. */
function facing(batch, p, out, tint, uv) {
  const a = [0, 1, 2].map((k) => p[1][k] - p[0][k]), b = [0, 1, 2].map((k) => p[2][k] - p[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n[0] * out[0] + n[1] * out[1] + n[2] * out[2] > 0) batch.quad(p[0], p[1], p[2], p[3], tint, uv);
  else batch.quad(p[3], p[2], p[1], p[0], tint, [uv[3], uv[2], uv[1], uv[0]]);
}

/** Trunk of 2.75 m lying north-south, open on top between its two solid ends. */
function trough(x, z) {
  const { batches } = getBuildingContext(), foot = ground(x, z) + 0.03, LONG = 2.75, R = 0.37, HOLLOW = 0.27, y = foot + 0.17 + R;
  const SIDES = 20, lip = 0.62; // half angle of the opening, from the top
  const at = (s, angle, r) => {
    const knot = r === R ? 1 + 0.035 * Math.sin(angle * 3 + s * 1.7) + 0.02 * Math.sin(angle * 7 - s * 4) + 0.05 * Math.max(0, 1 - s * 2.5) : 1;
    return [x + Math.sin(angle) * r * knot, y + Math.cos(angle) * r * knot, z - LONG / 2 + s];
  };
  const stations = [0, 0.25, 0.5, 0.9, 1.4, 1.9, 2.35, 2.55, LONG], bark = color(OLD_WOOD), inside = color(0x4a443a);
  for (let i = 1; i < stations.length; i++) {
    const s = stations[i - 1], t = stations[i], open = s >= 0.5 && t <= 2.4, from = open ? lip : 0, to = Math.PI * 2 - from;
    for (let k = 0; k < SIDES; k++) {
      const a = mix(from, to, k / SIDES), b = mix(from, to, (k + 1) / SIDES), m = (a + b) / 2, out = [Math.sin(m), Math.cos(m), 0];
      // The grain runs along the trunk.
      const uv = (r) => [[5 + a * r, 5 + s], [5 + a * r, 5 + t], [5 + b * r, 5 + t], [5 + b * r, 5 + s]]; // metres, not a box of 0 to 1
      facing(batches.timber, [at(s, a, R), at(t, a, R), at(t, b, R), at(s, b, R)], out, bark.clone().multiplyScalar(0.82 + 0.3 * noise(k * 2.3 + i)), uv(R));
      if (open) facing(batches.timber, [at(s, a, HOLLOW), at(t, a, HOLLOW), at(t, b, HOLLOW), at(s, b, HOLLOW)], out.map((v) => -v), inside, uv(HOLLOW));
    }
    if (open) for (const a of [lip, Math.PI * 2 - lip]) facing(batches.timber, [at(s, a, R), at(t, a, R), at(t, a, HOLLOW), at(s, a, HOLLOW)], [0, 1, 0], color(0x6d6455), [[0, s], [0, t], [0.1, t], [0.1, s]]);
  }
  for (const s of [0.5, 2.35]) for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, b = ((k + 1) / 10) * Math.PI * 2, c = [x, y, z - LONG / 2 + s];
    facing(batches.timber, [c, at(s, a, HOLLOW), at(s, b, HOLLOW), c], [0, 0, s < 1 ? 1 : -1], inside, [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]]);
  }
  for (const [s, side, tint] of [[0, -1, 0x877c70], [LONG, 1, 0x666260]]) for (let k = 0; k < SIDES; k++) {
    const a = (k / SIDES) * Math.PI * 2, b = ((k + 1) / SIDES) * Math.PI * 2, uv = (g) => [0.5 + Math.sin(g) * 0.47, 0.5 + Math.cos(g) * 0.47];
    const c = [x, y, z - LONG / 2 + s], tri = side > 0 ? [c, at(s, b, R), at(s, a, R)] : [c, at(s, a, R), at(s, b, R)];
    batches.logEnd.tri(...tri, color(tint), side > 0 ? [[0.5, 0.5], uv(b), uv(a)] : [[0.5, 0.5], uv(a), uv(b)]);
  }

  for (const s of [-0.85, 0.8]) rock(x, foot + 0.08, z + s, 0.62, 0.24, 0.3, 0.1, 0x8f897d);
  // Bent branch that carries the spout, on its pale stone.
  const head = z - LONG / 2 + 0.3, bend = [[0, 0.3], [0.02, 0.62], [0.1, 0.84], [0.3, 0.95]];
  box("stone", x, y + 0.36, head, 0.3, 0.14, 0.24, 0.1, 0xb9b3a5);
  for (let i = 1; i < bend.length; i++) {
    beam("timber", [x, y + bend[i - 1][1], head + bend[i - 1][0]], [x, y + bend[i][1], head + bend[i][0]], 0.095 - i * 0.008, 0x8d7d68, true);
    ball("timber", x, y + bend[i][1], head + bend[i][0], 0.092 - i * 0.008, 0.092 - i * 0.008, 0.092 - i * 0.008, 0, 0x8d7d68);
  }
  stillWater([[x - 0.23, y + 0.14, z - 0.87], [x + 0.23, y + 0.14, z - 0.87], [x + 0.23, y + 0.14, z + 0.97], [x - 0.23, y + 0.14, z + 0.97]], [x, head + 0.37]);
  waterJet([x, y + 0.93, head + 0.37], [x, y + 0.14, head + 0.37], 0.008);
  box("paint", x - 0.345, y + 0.16, head + 0.02, 0.012, 0.07, 0.13, 0, 0x2f5fa0);
}

function boulders() {
  // The shelf of the trough stands on two courses of big quarry blocks, their feet in the ground (6ZpM35, iWeUCX).
  const wall = curvedEdge(BLOCK_WALL, -1), column = (k) => BLOCK_WALL.map((p) => p[k]), [tops, feet] = [column(2), column(3)];
  ripRap(wall, (u) => wall.value(feet, u) - 0.22, (u) => wall.value(tops, u), { shade: 0xd8cdb8, seed: 1590, largest: 0.43, batter: 0.2, rows: 2 });
  // Grass of the shelf hangs over the crest, more of it grows on the verge at the foot.
  dryGrass(getBuildingContext().batches.standingGrass, 1500, (random) => {
    const u = wall.len * random(), crest = random() < 0.6, [x, , z] = wall.at(u, 0, crest ? -0.32 - 0.3 * random() : 0.2 + 0.25 * random());
    return noise(Math.floor(u * 1.7) * 7.1 + (crest ? 0 : 5)) < 0.3 ? null : [x, ground(x, z), z];
  }, 1592, 0.34, [0x8a9440, 0xb0a662, 0x77863a, 0xa89a62]);
  // Schist cut by the car park at the foot of the bank; the long dry grass of the bank hangs over it (DcE6HI, Wg7TZo).
  const cut = curvedEdge(SCHIST_CUT, -1), row = (k) => SCHIST_CUT.map((p) => p[k]), [crests, toes] = [row(2), row(3)];
  schistFace(cut, (u) => cut.value(toes, u) - 0.12, (u) => cut.value(crests, u), { shade: 0xb4ad9d, seed: 159 });
  for (let k = 0; k < 600; k++) {
    // Rows of tussocks from the fence down to the crest, some more at the foot of the rock.
    const w = -2.6 + (cut.len + 3.6) * noise(k * 1.37 + 3), down = noise(k * 2.71 + 9), foot = k % 6 === 0 && w > 0.3, [x0, , z] = cut.at(w, 0, foot ? 0.42 + 0.35 * down : -0.3 - 3.2 * down ** 1.5), x = x0 + Math.min(0, w) + Math.max(0, w - cut.len);
    if (w < 0 && (z < 257.2 || noise(k * 6.1) < -w / 2.6)) continue; // thinner towards the mown corner, none on the lane
    plantFlower("blades", x, ground(x, z) - 0.05, z, { size: foot ? 0.3 + 0.25 * noise(k * 0.7) : 0.55 + 0.4 * noise(k * 0.7), yaw: k * 2.4, seed: k + 1590, up: foot ? null : [0.1 * (noise(k * 3.1) - 0.5), 1, 0.75], tints: [foot || noise(k * 5.3) < 0.24 ? 0x7d8a45 : noise(k * 4.1) < 0.5 ? 0xd8bd8c : 0xb9a468] });
  }
  dryGrass(getBuildingContext().batches.standingGrass, 3600, (random) => { const [x, , z] = cut.at(cut.len * random(), 0, -0.4 - 3 * random()); return [x, ground(x, z), z]; }, 1590, 0.4);
  for (const [x, z, s] of [[-103.2, 261.0, 0.6]])
    rock(x, ground(x, z) - s * 0.1, z, s * 0.8, s * 0.5, s * 0.6, x * 2.7, 0xaaa393);
  // Kerb of old concrete, weeds in front of it, white lines of the car park (PCRS).
  const road = FOUNTAIN_KERB.map(([x, z], i) => [x, z, Math.max(...[[0, 0.45], [i > 5 && i < 10 ? 0.45 : 0, 0.3], [0, 0]].map(([a, b]) => ground(x + a, z + b))) + 0.1]);
  const level = (x, z) => road.reduce((best, p) => (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(best[0] - x, best[1] - z) ? p : best))[2];
  renderedWall(FOUNTAIN_KERB, { width: 0.15, topAt: level, shade: 0xc9c1ae, foot: 0.3 });
  const { paintThin, standingGrass } = getBuildingContext().batches;
  dryGrass(standingGrass, 420, (random) => { const k = Math.floor(random() * 5), t = random(), [a, b] = [FOUNTAIN_KERB[k], FOUNTAIN_KERB[k + 1]], x = mix(a[0], b[0], t), z = mix(a[1], b[1], t) + 0.1 + 0.2 * random() ** 2; return [x, ground(x, z), z]; }, 1591, 0.1, [0x6f7a34, 0x8a8440, 0x5d6a2e]);
  for (const x of [-90.6, -88.15, -85.7, -83.25, -80.8, -78.35, -75.94]) groundPolygon([[x - 0.045, 260.35], [x + 0.045, 260.35], [x + 0.045, 264.85], [x - 0.045, 264.85]], paintThin, color(0xd9d6cb), 0.014, 0.5);
}

/** Two meter boxes of moulded concrete; the hose of the fountain hangs in the open one. */
function meterBoxes() {
  const e = segment([-102.35, 262.75], [-101.05, 263.62], 1), S = e.normal[1] > 0 ? e : segment([-101.05, 263.62], [-102.35, 262.75], 1), open = e === S ? 0 : 1;
  const [mx, , mz] = S.at(0.78, 0), foot = ground(mx + S.normal[0] * 0.4, mz + S.normal[1] * 0.4), C = 0xded9cc, H = 1.12;
  for (let k = 0; k < 2; k++) {
    const u = 0.4 + k * 0.74, hollow = k === open;
    for (const s of [-1, 1]) fixtureBox(S, "plaster", u + s * 0.33, foot + H / 2 - 0.1, 0.12, 0.05, H + 0.2, 0.42, C);
    fixtureBox(S, "plaster", u, foot + H + 0.03, 0.12, 0.735, 0.06, 0.47, C);
    fixtureBox(S, "plaster", u, foot + H / 2 - 0.05, hollow ? -0.06 : 0.29, 0.62, H + 0.08, 0.04, hollow ? 0x9d988e : 0xe0dccf);
    if (hollow) {
      fixtureBox(S, "plaster", u, foot + 0.04, 0.12, 0.62, 0.08, 0.38, C);
      fixtureBox(S, "timber", u, foot + 0.98, 0.0, 0.6, 0.12, 0.04, 0xa5663f);
      for (let q = 0; q < 12; q++) {
        const p = (i) => S.at(u + Math.cos((i / 12) * 6.283) * 0.2, foot + 0.62 + Math.sin((i / 12) * 6.283) * 0.34, 0.06);
        beam("iron", p(q), p(q + 1), 0.012, 0x23262a, true);
      }
    } else for (const y of [0.33, 0.72]) fixtureBox(S, "plaster", u, foot + y, 0.312, 0.6, 0.012, 0.006, 0x7e776a);
  }
}

/** Notice board under its little roof and the red box beside it, facing the car park. */
function noticeBoard() {
  const T = segment([-94.05, 263.0], [-94.05, 260.95], 1), N = T.normal[0] > 0 ? T : segment([-94.05, 260.95], [-94.05, 263.0], 1), w = N.len, foot = ground(-93.7, 262);
  const flipU = N === T ? (u) => u : (u) => w - u; // u from the south end
  for (const u of [0.03, w / 2, w - 0.03]) fixtureBox(N, "paint", u, foot + 1.02, 0, 0.06, 2.24, 0.1, 0x77766e);
  fixtureBox(N, "timber", w / 2, foot + 1.45, -0.03, w - 0.06, 1.24, 0.03, 0x2f4238);
  const SOUTH = flipU(w * 0.25), NORTH = flipU(w * 0.75);
  fixtureBox(N, "paint", SOUTH, foot + 1.45, 0.0, w / 2 - 0.08, 1.22, 0.02, 0x9a4f24);
  fixtureBox(N, "paint", NORTH, foot + 1.45, 0.0, w / 2 - 0.08, 1.22, 0.02, 0x2d4a40);
  for (let k = 0; k < 11; k++) {
    const u = (k < 6 ? SOUTH : NORTH) + ((k % 3) - 1) * 0.29 + 0.03 * noise(k * 3), y = foot + 1.78 - Math.floor((k % 6) / 3) * 0.42 - 0.08 * noise(k * 5);
    pinned(k * 2 + (k >> 2), N, u, y, 0.011, 0.2);
  }
  for (const s of [-1, 1]) {
    beam("slate", N.at(w / 2 + s * (w / 2 + 0.18), foot + 2.13, 0.02), N.at(w / 2, foot + 2.42, 0.02), 0.62, 0x5a5f62, false, 0.035);
    beam("freshTimber", N.at(w / 2 + s * (w / 2 + 0.18), foot + 2.1, 0.345), N.at(w / 2, foot + 2.39, 0.345), 0.02, 0xa9602f, false, 0.12);
  }
  // Red box on two galvanised posts.
  const B = 263.75;
  for (const s of [-0.46, 0.46]) box("zinc", -94.0, foot + 0.75, B + s, 0.06, 1.7, 0.05, 0, 0xaab0b0);
  box("paint", -93.86, foot + 1.2, B, 0.34, 0.8, 1.02, 0, 0x9c2b31);
  box("paint", -93.685, foot + 1.2, B, 0.012, 0.72, 0.92, 0, 0xa32f35);
  box("paint", -93.67, foot + 1.25, B + 0.36, 0.03, 0.16, 0.09, 0, 0x7d2227);
}

/** Three sunk containers and the board of the sorting rules at the end of the car park; the yellow cross keeps them free (Wg7TZo, 08j6eR, PCRS). */
function sortingPoint() {
  for (const [x, z, facing, kind] of SORTING) sunkContainer(x, z, facing, kind, { planked: true });
  const e = segment([-77.75, 258.72], [-76.15, 258.72], 1), S = e.normal[1] > 0 ? e : segment([-76.15, 258.72], [-77.75, 258.72], 1);
  sortingBoard(S, ground(-76.9, 258.9));
  // Long dry grass of the bank behind them.
  const { paintThin, standingGrass } = getBuildingContext().batches, clear = (x, z) => z < 258.2 + 0.62 * (x + 77.5) && Math.min(...SORTING.map(([a, b]) => Math.hypot(x - a, z - b))) > 1.15;
  const spot = (p, q) => [-78.2 + 8.6 * p, 254.6 + 8.4 * q];
  for (let k = 0; k < 420; k++) {
    const [x, z] = spot(noise(k * 1.31 + 7), noise(k * 2.17 + 4));
    if (!clear(x, z)) continue;
    plantFlower("blades", x, ground(x, z) - 0.05, z, { size: 0.5 + 0.4 * noise(k * 0.7), yaw: k * 2.4, seed: k + 2610, up: [-0.45, 1, 0.45], tints: [[0xd8bd8c, 0xb9a468, 0xc9b27a, 0x7d8a45][k % 4]] });
  }
  dryGrass(standingGrass, 2600, (random) => { const [x, z] = spot(random(), random()); return clear(x, z) ? [x, ground(x, z), z] : null; }, 2611, 0.42);
  for (const [[ax, az], [bx, bz]] of [[[-75.78, 261.25], [-73.67, 264.7]], [[-74.28, 262.3], [-75.75, 264.7]]]) {
    const l = Math.hypot(bx - ax, bz - az), n = [(-(bz - az) / l) * 0.05, ((bx - ax) / l) * 0.05];
    groundPolygon([[ax + n[0], az + n[1]], [bx + n[0], bz + n[1]], [bx - n[0], bz - n[1]], [ax - n[0], az - n[1]]], paintThin, color(0xc7a552), 0.014, 0.5);
  }
}

/** Weathered fence with upright bars above the bank, and the cast drain across the lane. */
function fenceAndDrain() {
  const { batches } = getBuildingContext(), line = [[-94.3, 257.5], [-92.7, 256.35], [-90.6, 255.35], [-88.4, 254.95], [-86.2, 254.75], [-84, 254.6], [-81.8, 254.35], [-79.6, 254.05], [-77.4, 253.8], [-75.6, 253.6]];
  for (let i = 1; i < line.length; i++) {
    const e = segment(line[i - 1], line[i], 1), g = (u) => { const [x, , z] = e.at(u, 0); return ground(x, z); }, a = g(0), b = g(e.len), y = (u) => mix(a, b, u / e.len);
    for (const u of i === 1 ? [0, e.len] : [e.len]) beam("freshTimber", e.at(u, y(u) - 0.3, 0), e.at(u, y(u) + 1.14, 0), 0.12, GREY_WOOD);
    for (const h of [0.2, 0.98]) beam("freshTimber", e.at(0.05, y(0) + h, 0), e.at(e.len - 0.05, y(e.len) + h, 0), 0.05, GREY_WOOD, false, 0.09);
    const n = Math.floor((e.len - 0.12) / 0.16);
    for (let k = 1; k < n; k++) { const u = (e.len * k) / n; beam("freshTimber", e.at(u, y(u) + 0.21, 0), e.at(u, y(u) + 0.97, 0), 0.042, color(GREY_WOOD).multiplyScalar(0.85 + 0.3 * noise(k * 3.3 + i)), false, 0.032); }
  }
  const d = DRAINS.fountainLane, l = Math.hypot(2.9, 3.35), n = [3.35 / l, -2.9 / l];
  const strip = (from, to, half, tint, lift) => {
    const p = (s, k) => [mix(d[0][0], d[1][0], s) + n[0] * half * k, mix(d[0][1], d[1][1], s) + n[1] * half * k];
    groundPolygon([p(from, -1), p(to, -1), p(to, 1), p(from, 1)], batches.iron, color(tint), lift, 0.5);
  };
  strip(0, 1, 0.17, 0x24272a, 0.012);
  for (let k = 0; k < 44; k++) strip((k + 0.2) / 44, (k + 0.75) / 44, 0.14, 0x70757a, 0.02);
}

export function addFountainCorner() {
  trough(-96.95, 261.5);
  boulders();
  meterBoxes();
  noticeBoard();
  fenceAndDrain();
  sortingPoint();
}
