// Kerb or low parapet of cast concrete blocks along a road above a drop, on its retaining wall.
import { color, mix, noise } from "../core/utils.js";
import { ground } from "../world/grids.js";
import { getBuildingContext } from "./context.js";
import { facadePanel, segment } from "./primitives.js";

/** Points at `offset` metres on the right of the way, on the lines that halve the bends: neighbours share their edges. */
export function offsetLine(line, offset) {
  return line.map(([x, z, y], i) => {
    const [px, pz] = line[Math.max(0, i - 1)], [qx, qz] = line[Math.min(line.length - 1, i + 1)];
    const before = i ? Math.atan2(z - pz, x - px) : Math.atan2(qz - z, qx - x);
    const after = i < line.length - 1 ? Math.atan2(qz - z, qx - x) : before;
    const angle = (before + after) / 2, reach = offset / Math.cos((after - before) / 2);
    return [x - Math.sin(angle) * reach, y, z + Math.cos(angle) * reach];
  });
}

export const between = (p, q, t, lift = 0) => [mix(p[0], q[0], t), mix(p[1], q[1], t) + lift, mix(p[2], q[2], t)];

/**
 * `line`: x, z and level of the top, the drop on the right hand of the way; `half` the width of the blocks, `block` their length, `deep` how
 * far they go down; `wall`: material and tint of the wall under them. Returns the outer edge of their top, where the posts of a rail stand.
 */
export function castKerb(line, { half = 0.15, block = 1.05, deep = 0.5, shade = 0xb3aea2, ends = 0xa9a498, wall = ["stone", 0xa39d8f] } = {}) {
  const { batches } = getBuildingContext(), inner = offsetLine(line, -half), outer = offsetLine(line, half);
  const chamferIn = offsetLine(line, -half + 0.07), chamferOut = offsetLine(line, half - 0.04);
  const seam = [[-half + 0.02, -deep], [-half + 0.02, -0.09], [-half + 0.08, -0.02], [half - 0.05, -0.02], [half - 0.02, -0.06], [half - 0.02, -deep]].map(([d, lift]) => [offsetLine(line, d), lift]);
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1]), blocks = Math.max(1, Math.round(length / block));
    for (let k = 0; k < blocks; k++) {
      const gap = 0.012 / length, s = k / blocks + gap, t = (k + 1) / blocks - gap;
      const tone = color(shade).multiplyScalar(0.88 + 0.2 * noise(i * 31 + k * 7)), at = (row, lift) => [between(row[i - 1], row[i], s, lift), between(row[i - 1], row[i], t, lift)];
      const u = run + s * length, v = run + t * length, uv = (h0, h1) => [[u * 0.44, h0], [v * 0.44, h0], [v * 0.44, h1], [u * 0.44, h1]];
      // Road face, sloping edge, top, outer edge, outer face.
      const rows = [at(inner, -deep), at(inner, -0.08), at(chamferIn, 0), at(chamferOut, 0), at(outer, -0.04), at(outer, -deep)];
      rows.slice(1).forEach(([c, d], j) => batches.aged.quad(rows[j][1], rows[j][0], c, d, tone, uv(j * 0.1, j * 0.1 + 0.1)));
      const dark = tone.clone().multiplyScalar(0.45);
      const cut = seam.map(([row, lift]) => [between(row[i - 1], row[i], t - 0.4 * gap, lift), between(row[i - 1], row[i], t + 2.4 * gap, lift)]);
      cut.slice(1).forEach(([c, d], j) => batches.aged.quad(cut[j][1], cut[j][0], c, d, dark, [[0, 0], [0.01, 0], [0.01, 0.1], [0, 0.1]]));
    }
    const right = segment([outer[i - 1][0], outer[i - 1][2]], [outer[i][0], outer[i][2]], 1);
    const face = right.normal[0] * (outer[i][0] - inner[i][0]) + right.normal[1] * (outer[i][2] - inner[i][2]) > 0 ? right : segment([outer[i][0], outer[i][2]], [outer[i - 1][0], outer[i - 1][2]], 1);
    const level = (u) => { const [x, , z] = face.at(u, 0, 0.35); return ground(x, z) - 0.3; };
    const [ta, tb] = face === right ? [a[2], b[2]] : [b[2], a[2]];
    if (Math.max(ta - level(0), tb - level(face.len)) > deep + 0.4) facadePanel(face, wall[0], 0, face.len, Math.min(level(0), ta - deep), Math.min(level(face.len), tb - deep), ta - deep + 0.04, tb - deep + 0.04, color(wall[1]), -0.015);
    run += length;
  }
  for (const i of [0, line.length - 1]) {
    const ring = [outer[i], chamferOut[i], chamferIn[i], inner[i]].map(([x, y, z], j) => [x, y - [0.04, 0, 0, 0.08][j], z]), foot = (p) => [p[0], p[1] - deep - 0.1, p[2]];
    const [p, q, r, s] = i ? ring : ring.reverse(), tone = color(ends), uv = [[0, 0], [0.13, 0], [0.13, 0.2], [0, 0.2]];
    batches.aged.quad(foot(p), foot(s), s, p, tone, uv);
    batches.aged.quad(p, s, r, q, tone, uv);
  }
  return chamferOut;
}

/** Places every `spacing` metres along a line of [x, y, z]. */
export function strides(line, spacing, first = 0.5) {
  const places = [];
  let run = 0, next = first;
  for (let i = 1; i < line.length; i++) {
    const length = Math.hypot(line[i][0] - line[i - 1][0], line[i][2] - line[i - 1][2]);
    for (; next < run + length; next += spacing) places.push(between(line[i - 1], line[i], (next - run) / length));
    run += length;
  }
  return places;
}
