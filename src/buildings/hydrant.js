import * as T from "three";
import { color, mix } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { object } from "./primitives.js";

const RED = 0x99402f, GREY = 0xa9aaa6, PLATE = 0x7f8486, LETTER = 0xd9d6cd;
/** Moulded coat of the village's hydrants, foot to top: [level, radius] (UvUQ2P, n21lfl, Oty_Qs). */
const COAT = [[0, 0.104], [0.2, 0.118], [0.42, 0.147], [0.53, 0.154], [0.63, 0.151], [0.76, 0.135], [0.835, 0.123], [0.868, 0.112], [0.884, 0.085], [0.89, 0]];
const COLLAR = [[-0.07, 0.128], [-0.02, 0.126], [0.0, 0.1]];
/** Strokes of its painted mark, in a unit square: left, bottom, right, top. */
const STROKES = {
  P: [[0, 0, 0.27, 1], [0.27, 0.79, 0.76, 1], [0.27, 0.38, 0.76, 0.59], [0.7, 0.45, 1, 0.92]],
  I: [[0.3, 0, 0.6, 1]],
  1: [[0.4, 0, 0.68, 1], [0.12, 0.7, 0.4, 0.86]],
  3: [[0.08, 0.79, 0.76, 1], [0.08, 0, 0.76, 0.21], [0.25, 0.4, 0.76, 0.6], [0.7, 0.08, 1, 0.45], [0.7, 0.55, 1, 0.92]],
};

const turned = (rows) => {
  const model = new T.LatheGeometry(rows.map(([h, r]) => new T.Vector2(Math.max(r, 1e-4), h)), 20);
  model.userData.turned = true;
  return model;
};
let coat = null, collar = null;

/**
 * Red hydrant in its moulded coat, standing at the level `y`: visor and lock towards `front` ([x, z]), a small plate on
 * each side, "PI" and its `number` painted under the lock.
 */
export function coatedHydrant(x, y, z, front, number = "") {
  const { paint } = getBuildingContext().batches, ahead = Math.atan2(front[1], front[0]);
  coat ??= turned(COAT);
  collar ??= turned(COLLAR);
  const foot = y + 0.07;
  object(coat, "paint", x, foot, z, 1, 1, 1, 0, RED);
  object(collar, "paint", x, foot, z, 1, 1, 1, 0, 0x6f726f);
  const radius = (h) => { const i = Math.max(1, COAT.findIndex((p) => p[0] >= h)), [a, b] = [COAT[i - 1], COAT[i]]; return mix(a[1], b[1], (h - a[0]) / (b[0] - a[0])); };
  /** Point of the coat, `turn` radians to the left of the reader. */
  const on = (turn, h, lift) => { const r = radius(h) + lift; return [x + Math.cos(ahead + turn) * r, foot + h, z + Math.sin(ahead + turn) * r]; };
  /** Piece laid on the coat between two levels, its half widths given at the foot and at the top. */
  const patch = (middle, low, high, [narrow, wide], shade, lift = 0.004, across = 4, up = 3) => {
    const at = (i, k) => { const t = k / up, half = mix(narrow, wide, t); return on(middle + mix(half, -half, i / across), mix(low, high, t), lift); };
    for (let k = 0; k < up; k++) for (let i = 0; i < across; i++) paint.quad(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), color(shade));
  };
  patch(0, 0.61, 0.832, [0.24, 0.74], GREY);
  for (const [r, lift, shade] of [[0.027, 0.012, 0x8d8f8c], [0.017, 0.015, 0x1f2122]]) for (let k = 0; k < 10; k++) {
    const rim = (n) => on((Math.cos((n * Math.PI) / 5) * r) / 0.15, 0.655 + Math.sin((n * Math.PI) / 5) * r, lift);
    paint.tri(on(0, 0.655, lift), rim(k + 1), rim(k), color(shade), [[0, 0], [1, 0], [1, 1]]);
  }
  for (const side of [-1, 1]) patch(side * 1.42, 0.43, 0.545, [0.27, 0.27], PLATE, 0.004, 3, 1);
  const mark = `PI${number}`, high = 0.088, wide = 0.052, step = 0.068, r = 0.152;
  [...mark].forEach((sign, n) => {
    const left = ((mark.length - 1) / 2 - n) * step + wide / 2 - (n > 1 ? 0.012 : 0);
    for (const [a, b, c, d] of STROKES[sign]) patch((left - ((a + c) / 2) * wide) / r, 0.46 + b * high, 0.46 + d * high, Array(2).fill(((c - a) * wide) / 2 / r), LETTER, 0.003, 1, 1);
  });
}
