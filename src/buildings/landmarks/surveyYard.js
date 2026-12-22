// Ground floor side of the Maison du Villard under its terrace, from the drone photos DJI_0126 and DJI_0134: boulders
// left showing in the render, the long wood pile a metre in front of the wall, and what stands against it.
import { color, noise } from "../../core/utils.js";
import { ball } from "../primitives.js";
import { logPile } from "../logPile.js";

/** Boulders of the wall that the render leaves bare: metres along the façade `f`, height, half sizes, colour. */
export function addBareBoulders(f, batches) {
  const batch = batches.rock ?? batches.stone;
  for (const [w, y, rw, rh, shade] of [[0.53, 7.47, 0.19, 0.09, 0xb3a98c], [1.38, 7.0, 0.2, 0.15, 0xa09a90], [4.77, 7.51, 0.17, 0.12, 0xa89c6c], [6.31, 7.27, 0.21, 0.17, 0x9c9a66], [8.89, 7.05, 0.23, 0.14, 0x9a9286]]) {
    // A broken block: straight sides of uneven length, its face a little out of the render.
    const rim = Array.from({ length: 8 }, (_, k) => {
      const a = (k / 8) * Math.PI * 2 + 0.25 * noise(k * 3.1 + w * 7), r = 0.8 + 0.28 * noise(k * 5.7 + w * 11), square = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      return [Math.cos(a) * rw * r * square ** 0.6, Math.sin(a) * rh * r * square ** 0.6];
    });
    const tint = color(shade), ring = (size, d) => rim.map(([x, h]) => f.at(w + x * size, y + h * size, d)), center = f.at(w, y, 0.034), inner = ring(0.7, 0.031), outer = ring(1, -0.012);
    for (let k = 0; k < 8; k++) {
      const n = (k + 1) % 8, uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
      batch.tri(center, inner[k], inner[n], tint, uv.slice(0, 3));
      batch.quad(inner[k], outer[k], outer[n], inner[n], tint, uv);
    }
  }
}

/** `house`: the frame of surveyHouse.js (u along the front, v towards the back). `f`: the front façade, `start` its u. */
export function addSurveyYard({ localBox, localBeam, position, sample }, f, start) {
  const FRONT = 1.72, foot = (u) => sample(u + start, -FRONT + 0.1) + 0.03;
  const top = (u) => foot(u) + 1.19 + 0.07 * noise(u * 1.7) + 0.05 * Math.sin(u * 0.9);
  // Two bays held by upright boards.
  const bays = [[0.12, 4.02], [4.12, 5.78], [5.88, 9.66]];
  bays.forEach(([a, b], k) => logPile(f, a, b, foot, top, FRONT, 6228 + k, 0xc4b6a6, 0.46));
  for (const u of [4.07, 5.83]) localBox("timber", u + start, -FRONT + 0.2, foot(u) + 0.6, 0.035, 0.5, 1.34, 0x7a5a3e);

  const u0 = -0.83 - (557 / 135), at = (px) => u0 + px / 135; // columns of DJI_0134 reduced to 1500 pixels
  const ground = (u, v) => sample(u, v) + 0.03;
  // Boards of all kinds left on the pile.
  for (let k = 0; k < 9; k++) {
    const u = at(800) + 0.5 * (noise(k * 4.3) - 0.5), h = top(u - start) + 0.03 + k * 0.022, l = 0.55 + 0.45 * noise(k * 2.9 + 1), tilt = 0.12 * (noise(k * 7.7) - 0.5);
    localBeam("timber", [u - l, -1.5 + 0.09 * (k % 4) - 0.1, h], [u + l, -1.42 + 0.07 * (k % 3) - 0.1 + tilt, h + tilt * 0.4], 0.09, [0x9a7a56, 0x7c5a3c, 0xb08c62, 0x6d5644][k % 4], false, 0.022);
  }
  // Blue crate at the end of the pile.
  const crate = at(240), rim = top(crate - start) + 0.02;
  for (const s of [-1, 1]) {
    localBox("paint", crate, -1.52 + s * 0.17, rim + 0.13, 0.56, 0.018, 0.27, 0x174276);
    localBox("paint", crate + s * 0.27, -1.52, rim + 0.13, 0.018, 0.34, 0.27, 0x174276);
  }
  localBox("paint", crate, -1.52, rim + 0.012, 0.55, 0.34, 0.02, 0x12355e);
  // Panels leaning on the logs.
  const lean = (px, w, h, shade) => {
    const u = at(px), v = -FRONT - 0.2, y = ground(u, v);
    localBeam("timber", [u, v, y], [u, v + 0.13, y + h], w, shade, false, 0.022);
  };
  lean(294, 0.9, 0.46, 0xb08d5e);
  lean(551, 2.15, 0.66, 0xb9aa94);
  // Planters of washed gravel with what is left of the summer.
  for (const px of [509, 879]) {
    const u = at(px), v = -FRONT - 0.5, y = ground(u, v);
    for (const s of [-1, 1]) {
      localBox("stone", u + s * 0.2, v, y + 0.2, 0.05, 0.45, 0.4, 0xd9d4cb);
      localBox("stone", u, v + s * 0.2, y + 0.2, 0.36, 0.05, 0.4, 0xd9d4cb);
    }
    localBox("aged", u, v, y + 0.17, 0.36, 0.36, 0.34, 0x4c3f33);
    for (let k = 0; k < 13; k++) {
      const a = k * 2.4, r = 0.05 + 0.1 * noise(k * 3.3 + px), h = 0.28 + 0.34 * noise(k * 5.1 + px);
      const tip = [u + Math.cos(a) * r * 2.4, v + Math.sin(a) * r * 2.4, y + 0.34 + h];
      localBeam("timber", [u + Math.cos(a) * r, v + Math.sin(a) * r, y + 0.3], tip, 0.006, 0x6b5a3c, true);
      for (let j = 0; j < 9; j++) {
        const t = 0.25 + 0.09 * j, [x, ty, z] = position(u + Math.cos(a) * r * (1 + 1.4 * t), v + Math.sin(a) * r * (1 + 1.4 * t), y + 0.32 + h * t);
        ball("hedge", x + 0.03 * Math.cos(j * 2 + k), ty, z + 0.03 * Math.sin(j * 2 + k), 0.026, 0.006, 0.016, j * 2 + k, [0x6d6038, 0x545f33, 0x74583a][(j + k) % 3]);
      }
    }
  }
  // Green table, chair, and the two bins.
  const table = at(1170), tv = -FRONT - 0.62, ty = ground(table, tv);
  localBox("paint", table, tv, ty + 0.71, 0.95, 0.72, 0.035, 0x2c4a48);
  for (const a of [-1, 1]) for (const b of [-1, 1]) localBeam("paint", [table + a * 0.4, tv + b * 0.28, ty], [table + a * 0.36, tv + b * 0.25, ty + 0.7], 0.05, 0x2c4a48, false, 0.05);
  const chair = at(1060), cy = ground(chair, tv + 0.15);
  localBox("paint", chair, tv + 0.15, cy + 0.42, 0.44, 0.44, 0.035, 0x4c4845);
  localBeam("paint", [chair, tv + 0.35, cy + 0.42], [chair, tv + 0.47, cy + 0.98], 0.42, 0x4c4845, false, 0.03);
  for (const a of [-1, 1]) for (const b of [-1, 1]) localBeam("paint", [chair + a * 0.22, tv + 0.15 + b * 0.22, cy], [chair + a * 0.19, tv + 0.15 + b * 0.19, cy + 0.6], 0.04, 0x4c4845, false, 0.04);
  const bin = (px, shade, lid) => {
    const u = at(px), v = -FRONT - 0.42, y = ground(u, v);
    localBox("paint", u, v, y + 0.45, 0.48, 0.5, 0.82, shade);
    localBox("paint", u, v, y + 0.89, 0.54, 0.57, 0.06, lid);
    localBeam("iron", [u - 0.24, v + 0.22, y + 0.1], [u + 0.24, v + 0.22, y + 0.1], 0.1, 0x22211f, true);
  };
  bin(1262, 0x9b9a96, 0x1c7a44);
  bin(978, 0x12503f, 0x0f4336);
  // Two tyres and the watering can at the west corner.
  for (const [k, u] of [at(28), at(80)].entries()) {
    const v = -FRONT - 0.15 - k * 0.1, y = ground(u, v) + 0.31, turn = 0.5;
    const end = (d) => [u + d * Math.sin(turn), v - d * Math.cos(turn), y + d * 0.12];
    localBeam("iron", end(-0.1), end(0.1), 0.31, 0x34322f, true, 0.31);
    localBeam("iron", end(0.07), end(0.112), 0.19, 0x8b8e91, true, 0.19);
  }
  const can = at(114), cv = -FRONT - 0.45, base = ground(can, cv);
  localBeam("paint", [can, cv, base], [can, cv, base + 0.3], 0.12, 0x0c5a58, true, 0.12);
  localBeam("paint", [can + 0.1, cv, base + 0.12], [can + 0.34, cv, base + 0.36], 0.022, 0x0c5a58, true, 0.022);
}
