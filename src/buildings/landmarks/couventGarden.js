// Terraced kitchen garden and car park of Le Couvent, below the big yellow house (51): panoramas Z48HXH, cNxKTe,
// 9zSi7Q and ESHjD5 (Oct. 2024), plan in world/couventGarden.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { aside, COURT_WALL, LOT_WALL } from "../../world/couventGarden.js";
import { getBuildingContext } from "../context.js";
import { ball, beam, box, facadePanel, groundPolygon, plank, polygonSurface, segment, sign } from "../primitives.js";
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

/** Dahlias: heads standing out of the bushes that gardenShrubs.js plants at the same places. */
export const DAHLIAS = [[-101.2, -114.4], [-100.1, -115.0], [-99.0, -115.4], [-97.9, -116.0], [-96.8, -116.5], [-100.3, -113.7], [-99.0, -114.2], [-97.8, -114.7], [-96.5, -115.2]];
function dahlias() {
  const tints = [0x9e4f47, 0xa65d54, 0x8f3937, 0xa35c58, 0x7f282d];
  for (const [i, [x, z]] of DAHLIAS.entries()) for (let k = 0; k < 17; k++) {
    const a = noise(i * 17 + k * 3.1) * 6.283, r = 0.62 * Math.sqrt(noise(i * 5 + k * 7.7)), h = 0.72 + 0.4 * noise(i * 11 + k * 1.9) + 0.18 * (0.5 - r), s = 0.026 + 0.026 * noise(k * 9.1 + i);
    const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    ball("paint", px, ground(px, pz) + h, pz, s, s * 0.7, s, a, tints[(i + k) % 5]);
  }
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

/** Concrete recess at the head of the car park, with the lamp and the direction signs beside it. */
function recess() {
  copedWall([[-108.3, -112.35, 82.62], [-106.15, -113.2, 82.66]], { material: "aged", shade: CAST, cap: 0x8f8b80, width: 0.17, lip: 0, thick: 0.02 });
  copedWall([[-106.15, -113.0, 82.6], [-105.05, -110.8, 82.2]], { material: "aged", shade: CAST, cap: 0x8f8b80, width: 0.17, lip: 0, thick: 0.02 });
  const [x, z] = [-108.75, -112.2], y = ground(x, z), black = 0x191c1f;
  beam("iron", [x, y - 0.1, z], [x, y + 2.2, z], 0.11, black, true);
  beam("iron", [x, y + 2.2, z], [x, y + 6.1, z], 0.08, black, true);
  beam("iron", [x, y + 6.0, z], [x - 0.55, y + 6.1, z + 0.55], 0.06, black, true);
  box("paint", x - 0.75, y + 6.12, z + 0.75, 0.62, 0.09, 0.24, Math.PI / 4, black);
  // Arrow of the hamlets above, on its white post.
  const [px, pz] = [-108.35, -111.55], base = ground(px, pz), e = segment([px - 0.42, pz + 0.05], [px + 0.42, pz - 0.1], -1);
  beam("paint", [px, base - 0.1, pz], [px, base + 2.45, pz], 0.03, 0xc9c7c0, true);
  const board = (u0, u1, low, high, tint) => { facadePanel(e, "paint", u0, u1, base + low, base + low, base + high, base + high, color(tint), 0.045); const back = segment(e.at(e.len, 0).filter((_v, i) => i !== 1), e.at(0, 0).filter((_v, i) => i !== 1), -1); facadePanel(back, "paint", e.len - u1, e.len - u0, base + low, base + low, base + high, base + high, color(0x6d6e6c), -0.035); };
  board(0, 0.84, 1.82, 2.3, 0x6b3a26);
  sign(e, 0.42, base + 2.06, 0.051, 0.84, 0.48, (ctx, W, H) => {
    ctx.fillStyle = "#6e3c28"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#d8d4ca"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.font = "600 44px Arial";
    ["CROIX de FEISSONS", "PRÉ BENOIT", "GRAND PRÉ", "MONTJOVET"].forEach((t, i) => ctx.fillText(t, 22, 40 + i * 58, W - 44));
  });
}

/** Name of the lane, on the verge at the entrance of the car park. */
function laneSign() {
  const [x, z] = [-108.9, -104.3], y = ground(x, z), e = segment([x - 0.36, z + 0.1], [x + 0.36, z - 0.1], -1);
  beam("paint", [x, y - 0.1, z], [x, y + 2.05, z], 0.028, 0xa9a58f, true);
  sign(e, e.len / 2, y + 1.86, 0.04, 0.7, 0.36, (ctx, W, H) => {
    ctx.fillStyle = "#5b3425"; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#cfcbc2"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "600 78px Arial";
    ctx.fillText("Montée de", W / 2, 84); ctx.fillText("la Salette", W / 2, 172);
  });
  box("paint", x, y + 1.86, z, 0.7, 0.36, 0.03, Math.atan2(0.2, 0.72), 0x5b3425);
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

export function addCouventGarden() {
  copedWall(COURT_WALL, { material: "stone", shade: 0xd2ccbd, cap: 0x9d978a, width: 0.42 });
  copedWall(LOT_WALL, { material: "aged", shade: 0xb4b0a4, cap: 0x9b968a, width: 0.24, lip: 0, thick: 0.03 });
  meshFence(COURT_WALL.map(([x, z, top]) => [x - 0.03, z - 0.08, top]), 0.78);
  meshFence(aside(LOT_WALL, -0.03), 0.86);
  dahlias();
  kitchenGarden();
  recess();
  laneSign();
  bays();
}
