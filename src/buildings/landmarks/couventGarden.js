// Terraced kitchen garden and car park of Le Couvent, below the big yellow house (51): panoramas Z48HXH, cNxKTe,
// 9zSi7Q and ESHjD5 (Oct. 2024), plan in world/couventGarden.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { aside, COURT_WALL, LOT_WALL, TRACK_WALL } from "../../world/couventGarden.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import { irisLeaves } from "../dryGrass.js";
import { flowerBed } from "../flowerBeds.js";
import { beam, facadePanel, groundPolygon, plank, polygonSurface, segment } from "../primitives.js";
import { coatedHydrant } from "../hydrant.js";
import { signBoard } from "../signBoards.js";
import { rubbleWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { vegetableRow } from "./kitchenGardens.js";

const BROWN = 0x54402f, WIRE = 0x9aa39c, CAST = 0xa19d92;

/** Wall under a flat coping, both faces down into the ground. */
function copedWall(line, { material, shade, cap, width, lip = 0.03, thick = 0.1 }) {
  const { batches } = getBuildingContext(), half = width / 2;
  const right = aside(line, half), left = aside(line, -half), over = aside(line, half + lip), under = aside(line, -half - lip);
  const skirt = (a, b) => {
    const e = segment(a, b, 1), n = Math.max(1, Math.ceil(e.len / 0.8)), top = (u) => mix(a[2], b[2], u / e.len) - thick;
    const foot = (u) => { const [x, , z] = e.at(u, 0, 0.12); return Math.min(ground(x, z), top(u) - 0.02) - 0.22; };
    for (let k = 0; k < n; k++) {
      const u = (e.len * k) / n, v = (e.len * (k + 1)) / n;
      facadePanel(e, material, u, v, foot(u), foot(v), top(u), top(v), color(shade));
    }
  };
  for (let i = 1; i < line.length; i++) {
    skirt(right[i], right[i - 1]);
    skirt(left[i - 1], left[i]);
    const [ax, az, ah] = line[i - 1], [bx, bz, bh] = line[i], l2 = (bx - ax) ** 2 + (bz - az) ** 2;
    const level = (x, z) => mix(ah, bh, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l2);
    const slab = [over[i - 1], over[i], under[i], under[i - 1]].map(([x, z]) => [x, z]);
    polygonSurface(slab, batches.plaster, color(cap), level);
    for (const [a, b] of [[over[i], over[i - 1]], [under[i - 1], under[i]]]) {
      const e = segment(a, b, 1);
      facadePanel(e, "plaster", 0, e.len, a[2] - thick, b[2] - thick, a[2], b[2], color(cap));
    }
  }
  for (const [a, b] of [[left[0], right[0]], [right.at(-1), left.at(-1)]]) skirt([a[0], a[1], a[2] + thick], [b[0], b[1], b[2] + thick]);
}

/** Fence of flat steel, painted brown: frames of two bays, welded mesh inside. */
function meshFence(line, height, lift = 0) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1]), bays = Math.max(1, Math.round(len / 2));
    const at = (t, h) => [mix(a[0], b[0], t), mix(a[2], b[2], t) + lift + h, mix(a[1], b[1], t)];
    for (let k = 0; k < bays; k++) {
      const t0 = k / bays + 0.05 / len, t1 = (k + 1) / bays - 0.05 / len, n = Math.round(len / bays / 0.22);
      plank("paint", at(t0, height), at(t1, height), 0.045, 0.04, BROWN);
      plank("paint", at(t0, 0.07), at(t1, 0.07), 0.03, 0.035, BROWN);
      for (const t of [t0, t1]) beam("paint", at(t, -0.04), at(t, height + 0.02), 0.042, BROWN);
      for (let j = 1; j < 7; j++) beam("iron", at(t0, 0.07 + (j * (height - 0.07)) / 7), at(t1, 0.07 + (j * (height - 0.07)) / 7), 0.005, WIRE, true);
      for (let j = 1; j < n; j++) beam("iron", at(mix(t0, t1, j / n), 0.07), at(mix(t0, t1, j / n), height), 0.005, WIRE, true);
    }
  }
}

/**
 * The flower bed under the wall of the court, along the fence (Z48HXH, sDH9N-, cNxKTe): salmon dahlias, coral zinnias
 * beyond them, crimson ones low by the fence, iris and crocosmia at both ends, a few lavender asters.
 */
function flowerGarden() {
  // Four rows between the fence and the wall, the plants touching.
  const salmon = [], coral = [], crimson = [], cream = [];
  for (let k = 0; k < 48; k++) {
    const row = k % 4, x = -101.7 + Math.floor(k / 4) * 0.55 + 0.27 * (row % 2) + 0.14 * noise(k * 3.7), deep = 0.16 + 0.24 * row + 0.05 * noise(k * 5.3);
    const place = [x, -113.0 - 0.24 * (x + 101) - 2.6 * deep, 0.86 + 0.09 * row + 0.1 * noise(k * 1.9)];
    if (row === 0) (k % 3 ? crimson : salmon).push([place[0], place[1], 0.72]);
    else if (k === 7) cream.push(place);
    else (x > -98.6 && k % 5 !== 2 ? coral : salmon).push(place);
  }
  flowerBed("dahlia", salmon, [0xf08c84, 0xf9bdb2], { seed: 3 });
  flowerBed("dahlia", cream, [0xf6e7b8, 0xfaf0d2]);
  flowerBed("zinnia", coral, [0xea6a55, 0xf4a08e], { seed: 1 });
  flowerBed("zinnia", crimson, [0xc8264a, 0xe0567a], { seed: 5 });
  flowerBed("blades", [[-102.0, -113.6, 1.1], [-101.6, -114.6, 1.15], [-101.2, -113.2], [-100.5, -112.9, 0.95], [-99.8, -112.8], [-99.1, -112.95, 0.9], [-98.4, -113.2, 0.95], [-100.1, -116.0, 1.2], [-99.4, -116.2, 1.1]], [0xffffff, 0xffffff], { seed: 2 });
  flowerBed("aster", [[-98.6, -116.4, 0.95], [-95.5, -116.2, 0.9], [-98.7, -113.7, 0.6]], [0x8a7ac0, 0xa89ad4], { seed: 4 });
}

function kitchenGarden() {
  // Rows of the orthophoto, leeks and cabbages of October between the dahlias and the potato bed.
  const row = (crop, x, seed, z0 = -114.5, z1 = -118.4) => vegetableRow(crop, [x, z0], [x - 0.55, z1], seed);
  for (const [i, crop] of ["cabbage", "cabbage", "leek", "leek", "leek", "leek", "leek", "beet", "cabbage", "leek", "leek", "beet"].entries()) row(crop, -94.1 + i * 0.45, 300 + i, -114.7 - i * 0.05);
  for (let i = 0; i < 6; i++) vegetableRow("tuft", [-87.9 + i * 0.5, -115.8], [-88.4 + i * 0.5, -119.2], 320 + i);
  // Board across the beds.
  plank("timber", [-95.0, ground(-95, -113.9) + 0.03, -113.9], [-95.35, ground(-95.35, -117.2) + 0.03, -117.2], 0.2, 0.04, 0x8f887a);
  // Lean-to for the stakes: thin poles, old grey sheets.
  const at = (u, v) => [-91.3 + u * 0.93 + v * 0.37, -119.55 - u * 0.37 + v * 0.93], high = (v) => 84.62 - v * 0.05;
  for (const u of [0.1, 1.15, 2.2]) for (const v of [0, -1.15]) {
    const [x, z] = at(u, v);
    beam("timber", [x, ground(x, z) - 0.2, z], [x, high(v), z], 0.07, 0x8c7f6b, true);
  }
  for (const v of [0, -1.15]) { const [ax, az] = at(-0.15, v), [bx, bz] = at(2.45, v); beam("timber", [ax, high(v) + 0.03, az], [bx, high(v) + 0.03, bz], 0.06, 0x80745f, true); }
  const roof = [at(-0.25, 0.22), at(2.55, 0.22), at(2.55, -1.4), at(-0.25, -1.4)], { batches } = getBuildingContext();
  for (const down of [false, true]) polygonSurface(roof, batches.zinc, color(0x8d8f8a), (x, z) => high((x + 91.3) * 0.37 + (z + 119.55) * 0.93) + (down ? 0.06 : 0.08), down);
}

/**
 * Niche of the hydrant at the head of the car park (Oty_Qs, 9zSi7Q, grlYUJ, PCRS): two walls cast in concrete, stained by the
 * rain, that go down towards the road, and a slab with its edge painted white.
 */
function recess() {
  const floor = 81.72, outline = [[-107.98, -111.02], [-106.7, -110.72], [-105.2, -110.72], [-104.78, -110.92], [-106.3, -112.75], [-107.98, -112.15]], at = (u, v, y) => [u, y, v];
  copedWall([[-108.06, -110.98, floor + 0.62], [-108.06, -112.22, floor + 1.08]], { material: "aged", shade: CAST, cap: 0x8f8b80, width: 0.17, lip: 0, thick: 0.02 });
  copedWall([[-108.14, -112.2, floor + 1.08], [-106.3, -112.86, floor + 0.74]], { material: "aged", shade: CAST, cap: 0x8f8b80, width: 0.17, lip: 0, thick: 0.02 });
  castSlab(at, outline, () => floor, 81.3, 0xd6d3ca, 3);
  irisLeaves(getBuildingContext().batches.standingGrass, [[-106.2, -111.75], [-105.85, -111.2], [-105.3, -111.2], [-104.9, -111.4]].map(([x, z]) => [x, ground(x, z), z]), 5130, 0.62, 0.5);
  coatedHydrant(-107.3, floor, -111.62, [0.35, 0.94], "1");
  // Arrow of the hamlets above, on its white post at the corner; under it, the plate of the waymarked tour, the same way.
  const [x, z] = [-108.3, -110.86], base = ground(x, z), e = segment([x - 0.42, z], [x + 0.42, z], -1);
  beam("paint", [x, base - 0.1, z], [x, base + 2.3, z], 0.028, 0xd2d0c8, true);
  signBoard("boardHamlets", e, 0.42, base + 2.02, 0.034, { rear: 0x6b3a26 });
  signBoard("tourRight", e, 0.42, base + 1.52, 0.044, { thick: 0.012, scale: 1.1 });
}

/** Name of the lane, on the verge at the entrance of the car park. */
function laneSign() {
  const [x, z] = [-108.0, -105.6], y = ground(x, z), e = segment([x, z - 0.3], [x, z + 0.3], -1);
  beam("paint", [x, y - 0.1, z], [x, y + 2.12, z], 0.028, 0xd2d0c8, true);
  signBoard("monteeSalette", e, 0.3, y + 1.92, 0.047, { thick: 0.017, rear: 0x6b3a26 });
}

/** White bays of the car park, each line closed by a short bar. */
function bays() {
  const { batches } = getBuildingContext(), white = color(0x9f9e97);
  const stroke = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(-(b[1] - a[1]) / l) * 0.038, ((b[0] - a[0]) / l) * 0.038];
    groundPolygon([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], batches.paint, white, 0.012);
  };
  for (const [ax, az, bx, bz] of [
    [-107.8, -106.0, -106.1, -102.6], [-105.15, -106.5, -103.45, -102.95], [-102.86, -107.6, -100.93, -103.4], [-100.3, -108.15, -98.4, -104.0], [-97.8, -108.7, -95.8, -104.4], [-95.2, -109.15, -93.1, -104.75],
    [-92.55, -109.65, -90.45, -105.05], [-89.95, -110.15, -87.7, -105.35], [-87.35, -110.6, -85.05, -105.7], [-84.75, -111.1, -82.4, -106.1], [-82.15, -111.55, -79.8, -106.55], [-79.65, -111.95, -77.9, -108.3],
  ]) { stroke([ax, az], [bx, bz]); if (ax > -105) stroke([ax - 0.42, az + 0.07], [ax + 0.42, az - 0.07]); }
}

/** Stone wall of the track and the bar that closes the track to cars. */
function track() {
  rubbleWall(TRACK_WALL.map(([x, z]) => [x, z]), { width: 0.42, shade: 0xa8a598, cap: 0x9a968a, seed: 88, topAt: (x, z) => wallTop(TRACK_WALL, x, z) });
  const posts = [[-65.7, -118.0], [-65.2, -114.9]].map(([x, z]) => [x, ground(x, z), z]), wood = color(0x8c7a62).multiplyScalar(1.4);
  for (const [x, y, z] of posts) beam("timber", [x, y - 0.3, z], [x, y + 0.98, z], 0.15, wood, true);
  const [a, b] = posts.map(([x, y, z]) => [x + 0.13, y + 0.8, z]);
  plank("timber", a, b, 0.05, 0.13, wood);
}

export function addCouventGarden() {
  copedWall(COURT_WALL, { material: "stone", shade: 0xd2ccbd, cap: 0x9d978a, width: 0.42 });
  copedWall(LOT_WALL, { material: "aged", shade: 0xb4b0a4, cap: 0x9b968a, width: 0.24, lip: 0, thick: 0.03 });
  meshFence(COURT_WALL.map(([x, z, top]) => [x - 0.03, z - 0.08, top]), 0.78);
  meshFence(aside(LOT_WALL, -0.03), 0.86);
  flowerGarden();
  kitchenGarden();
  recess();
  laneSign();
  bays();
  track();
}
