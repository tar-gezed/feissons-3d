// Small roofs covered with split shakes or with pressed tiles that copy them: every shake is drawn, its butt proud of the course below.
import { color, seedRandom } from "../core/utils.js";
import { getBuildingContext } from "./context.js";

/**
 * Slope between its upper corners `a`, `b` and its lower ones `d`, `c` [x, y, z] (a above d). `gauge`: what shows of a course;
 * `under`: thickness of the boards that carry it, closed all round in the colour `edge`; `soffit`: material that shows them one by one from below.
 * `tiles`: material of pressed tiles, all of one width and set half a tile aside from one course to the next.
 */
export function shakeRoof(a, b, c, d, shade, { gauge = 0.17, wide = 0.115, seed = 1, under = 0.07, edge = 0x6b5546, tiles = null, soffit = null } = {}) {
  const { batches } = getBuildingContext(), { timber } = batches, random = seedRandom(700 + seed);
  const minus = (p, q) => p.map((v, k) => v - q[k]), size = (p) => Math.hypot(...p);
  const [across, down] = [minus(b, a), minus(d, a)], [long, deep] = [size(across), size(down)];
  let normal = [across[1] * down[2] - across[2] * down[1], across[2] * down[0] - across[0] * down[2], across[0] * down[1] - across[1] * down[0]];
  const flip = normal[1] < 0, l = size(normal) * (flip ? -1 : 1);
  normal = normal.map((v) => v / l);
  const at = (u, s, lift) => a.map((v, k) => v + (across[k] * u) / long + (down[k] * s) / deep + normal[k] * lift);
  // Metres from 5 on: the grain of a plank along the slope, no joints (materials.js reads 0 to 1 as a squared timber).
  const quad = (list, tone, batch = timber) => {
    const points = flip ? list : list.slice().reverse(); // counter-clockwise from outside
    batch.quad(...points.map((p) => at(...p)), tone, points.map(([u, s, lift]) => (list.board && soffit ? [u / long, s / deep] : [5 + u, 5 + s + lift])));
  };
  const dark = color(edge).multiplyScalar(0.45), trim = color(edge);
  quad([[0, deep, 0], [long, deep, 0], [long, 0, 0], [0, 0, 0]], dark);
  quad(Object.assign([[0, 0, -under], [long, 0, -under], [long, deep, -under], [0, deep, -under]], { board: true }), trim, batches[soffit ?? "timber"]);
  for (const [p, q] of [[[0, deep], [long, deep]], [[long, deep], [long, 0]], [[long, 0], [0, 0]], [[0, 0], [0, deep]]]) quad([[...p, -under], [...q, -under], [...q, 0], [...p, 0]], trim);
  const rows = Math.round(deep / gauge), step = deep / rows, skin = tiles ? batches[tiles] : timber;
  for (let row = 0; row < rows; row++) {
    for (let u = 0; u < long - 0.02;) {
      const width = tiles ? wide * (u === 0 && row % 2 ? 0.5 : 1) : wide * (0.65 + 0.8 * random());
      const w = Math.min(width, long - u), end = u + w > long - 0.04 ? long : u + w;
      const foot = (row + 1) * step + (random() - 0.4) * (tiles ? 0.012 : 0.028), thick = (tiles ? 0.024 : 0.02) + (tiles ? 0.006 : 0.014) * random();
      const tone = color(shade).multiplyScalar(tiles ? 0.86 + 0.28 * random() : 0.72 + 0.5 * random());
      const [p, q] = [u + 0.003, end - 0.003], top = row * step - 0.02;
      quad([[p, foot, thick], [q, foot, thick], [q, Math.max(0, top), 0.007], [p, Math.max(0, top), 0.007]], tone, skin);
      quad([[p, foot, 0], [q, foot, 0], [q, foot, thick], [p, foot, thick]], tone, skin);
      for (const [x, one] of [[p, 1], [q, -1]]) if (random() < 0.5 || x === 0.003 || end === long) quad(one > 0 ? [[x, Math.max(0, top), 0], [x, foot, 0], [x, foot, thick], [x, Math.max(0, top), 0.007]] : [[x, foot, 0], [x, Math.max(0, top), 0], [x, Math.max(0, top), 0.007], [x, foot, thick]], tone, skin);
      u = end;
    }
  }
}
