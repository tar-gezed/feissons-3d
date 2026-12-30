// Name of chalet 84 carved in wood on its gable: a board with its letters, a stem and two flowers. Outlines traced on the photograph of Christmas 2026.
import { color } from "../../core/utils.js";
import { worn } from "../boardFronts.js";
import { beam, object } from "../primitives.js";
import { shape } from "./carvedPieces.js";

const STEP = 0.0019, MIDDLE = [375, 440];
const BOARD = [[225, 298], [288, 282], [292, 318], [318, 372], [350, 412], [392, 440], [390, 480], [374, 502], [384, 560], [412, 640], [395, 656], [362, 666], [345, 620], [305, 550], [280, 450], [255, 380], [230, 340]];
const STEM = [[386, 350], [400, 318], [414, 350], [406, 480], [422, 580], [446, 645], [428, 685], [405, 655], [386, 560], [380, 470]];
const LEAF = [[404, 505], [440, 497], [463, 525], [472, 578], [445, 545], [410, 526]];
/** Strokes of the letters in a cell one unit high: pairs of points. */
const STROKES = {
  L: [[0, 1, 0, 0], [0, 0, 0.5, 0]], E: [[0, 1, 0, 0], [0, 0, 0.5, 0], [0, 0.5, 0.42, 0.5], [0, 1, 0.5, 1]], M: [[0, 0, 0, 1], [0, 1, 0.33, 0.4], [0.33, 0.4, 0.66, 1], [0.66, 1, 0.66, 0]],
  O: [[0.3, 1, 0, 0.5], [0, 0.5, 0.3, 0], [0.3, 0, 0.6, 0.5], [0.6, 0.5, 0.3, 1]], N: [[0, 0, 0, 1], [0, 1, 0.55, 0], [0.55, 0, 0.55, 1]], T: [[0, 1, 0.6, 1], [0.3, 1, 0.3, 0]], I: [[0.25, 0, 0.25, 1]],
  R: [[0, 0, 0, 1], [0, 1, 0.5, 0.78], [0.5, 0.78, 0, 0.52], [0.1, 0.52, 0.52, 0]],
};

/** Outline in pixels of the photograph → board of `thick` metres in relief on the side `f`, `out` in front of its wall, round the point (u0, y0). */
function relief(f, points, u0, y0, out, thick, tone) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), [a, b, c, d] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const e = f.e, way = Math.sign(Math.cos(e.yaw) * e.normal[1] + Math.sin(e.yaw) * e.normal[0]) || 1; // the reader's right
  const form = shape(points.map(([x, y]) => [way * ((x - a) / (b - a) - 0.5), 0.5 - (y - c) / (d - c)]));
  const [x, , z] = f.point(u0 - ((a + b) / 2 - MIDDLE[0]) * STEP, 0, out);
  object(form, "timber", x, y0 - ((c + d) / 2 - MIDDLE[1]) * STEP, z, (b - a) * STEP, (d - c) * STEP, thick, e.yaw, tone);
}

/** Flower of `n` pointed petals, uneven as a knife leaves them. */
const petals = ([cx, cy], r, n, seed) => Array.from({ length: n * 4 }, (_v, k) => {
  const a = ((k / 4 + seed) * 2 * Math.PI) / n, s = [1, 0.74, 0.46, 0.74][k % 4] * (k % 4 ? 1 : 0.86 + 0.14 * Math.sin(k * 2.7 + seed * 5)), twist = [0, 0.09, 0, -0.09][k % 4] / (n / 9);
  return [cx + r * s * Math.cos(a + twist), cy + r * s * Math.sin(a + twist)];
});

/** The whole carving on the side `f`, its middle at (u0, y0); u grows towards the reader's left. */
export function carvedName(f, u0, y0, wood) {
  const dark = color(0x2a2119), place = ([px, py], out) => f.point(u0 - (px - MIDDLE[0]) * STEP, y0 - (py - MIDDLE[1]) * STEP, out);
  relief(f, STEM, u0, y0, 0.02, 0.028, worn(wood, 1, 0.1));
  relief(f, LEAF, u0, y0, 0.026, 0.02, worn(wood, 2, 0.1));
  relief(f, BOARD, u0, y0, 0.03, 0.04, worn(wood, 3, 0.1));
  for (const [i, [middle, r, n]] of [[[437, 278], 88, 8], [[468, 422], 76, 10]].entries()) {
    relief(f, petals(middle, r, n, 0.3 + i * 0.4), u0, y0, 0.034, 0.034, worn(wood, 4 + i, 0.12));
    relief(f, Array.from({ length: 16 }, (_v, k) => [middle[0] + 30 * Math.cos((k * Math.PI) / 8), middle[1] + 30 * Math.sin((k * Math.PI) / 8)]), u0, y0, 0.048, 0.02, worn(wood, 6 + i, 0.1).multiplyScalar(0.7));
    for (let k = 0; k < 7; k++) { const a = (k * Math.PI) / 3, p = [middle[0] + (k ? 17 * Math.cos(a) : 0), middle[1] + (k ? 17 * Math.sin(a) : 0)]; beam("timber", place(p, 0.054), place(p, 0.065), 0.013, wood, true); }
  }
  // Letters burnt into the board, read from top to bottom along it.
  const from = [259, 318], along = [0.39, 0.921], rise = [0.921, -0.39], cell = 26.5, tall = 27;
  for (const [i, letter] of [..."LE MONTEILLER"].entries()) for (const [x0, h0, x1, h1] of STROKES[letter] ?? []) {
    const at = (x, h) => { const s = i * cell + x * tall, t = h * tall - 6; return place([from[0] + along[0] * s + rise[0] * t, from[1] + along[1] * s + rise[1] * t], 0.0505); };
    beam("paint", at(x0, h0), at(x1, h1), 0.006, dark, false, 0.0025);
  }
}
