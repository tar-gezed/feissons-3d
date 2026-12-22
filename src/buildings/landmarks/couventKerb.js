// Bend of the Route du Couvent above the D89B, from the panoramas taBQjS, 49FxC9, MKbOq9 and qfAsB9 (October 2024) and
// the Savoie PCRS 5 cm orthophoto: a kerb of cast blocks on a rubble retaining wall, and a log rail held by collars.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { beam, box, facadePanel, segment } from "../primitives.js";

/** x, z and level of the kerb; terrainEdits in terrainMath.js hold the upper road 0.26 m below it. */
const LINE = [
  [-73.59, 37.27, 53.16], [-73.14, 39.09, 53.01], [-72.23, 41.82, 52.81], [-70.64, 44.55, 52.56], [-68.82, 46.36, 52.34],
  [-66.55, 47.5, 52.18], [-63.82, 48.0, 52.04], [-61.09, 48.18, 51.9], [-59.05, 48.0, 51.76],
  [-55.4, 47.62, 51.42], [-51.1, 47.17, 51.04],
];
const HALF = 0.15, BLOCK = 1.05, SPACING = 2.2;
/** The rail stops here, along chalet 4; the kerb alone carries on. */
const RAIL_END = LINE.length - 2;

/** Points at `offset` metres towards the lower road, on the lines that halve the bends: neighbours share their edges. */
function offsetLine(offset) {
  return LINE.map(([x, z, y], i) => {
    const [px, pz] = LINE[Math.max(0, i - 1)], [qx, qz] = LINE[Math.min(LINE.length - 1, i + 1)];
    const before = i ? Math.atan2(z - pz, x - px) : Math.atan2(qz - z, qx - x);
    const after = i < LINE.length - 1 ? Math.atan2(qz - z, qx - x) : before;
    const angle = (before + after) / 2, reach = offset / Math.cos((after - before) / 2);
    return [x - Math.sin(angle) * reach, y, z + Math.cos(angle) * reach];
  });
}

export function addCouventKerb() {
  const { batches } = getBuildingContext(), inner = offsetLine(-HALF), outer = offsetLine(HALF);
  const chamferIn = offsetLine(-HALF + 0.07), chamferOut = offsetLine(HALF - 0.04);
  const between = (p, q, t, lift = 0) => [mix(p[0], q[0], t), mix(p[1], q[1], t) + lift, mix(p[2], q[2], t)];
  let run = 0, next = 0.5;
  const posts = [];
  for (let i = 1; i < LINE.length; i++) {
    const [a, b] = [LINE[i - 1], LINE[i]], length = Math.hypot(b[0] - a[0], b[1] - a[1]), blocks = Math.max(1, Math.round(length / BLOCK));
    for (let k = 0; k < blocks; k++) {
      const gap = 0.012 / length, s = k / blocks + gap, t = (k + 1) / blocks - gap;
      const shade = color(0xb3aea2).multiplyScalar(0.88 + 0.2 * noise(i * 31 + k * 7)), at = (line, lift) => [between(line[i - 1], line[i], s, lift), between(line[i - 1], line[i], t, lift)];
      const u = run + s * length, v = run + t * length, uv = (h0, h1) => [[u * 0.44, h0], [v * 0.44, h0], [v * 0.44, h1], [u * 0.44, h1]];
      // Road face, sloping edge, top, outer edge, outer face.
      const rows = [at(inner, -0.5), at(inner, -0.08), at(chamferIn, 0), at(chamferOut, 0), at(outer, -0.04), at(outer, -0.5)];
      rows.slice(1).forEach(([c, d], j) => batches.aged.quad(rows[j][1], rows[j][0], c, d, shade, uv(j * 0.1, j * 0.1 + 0.1)));
      const dark = shade.clone().multiplyScalar(0.45);
      const joint = (line, lift) => [between(line[i - 1], line[i], t - 0.4 * gap, lift), between(line[i - 1], line[i], t + 2.4 * gap, lift)];
      const cut = [joint(offsetLine(-HALF + 0.02), -0.5), joint(offsetLine(-HALF + 0.02), -0.09), joint(offsetLine(-HALF + 0.08), -0.02), joint(offsetLine(HALF - 0.05), -0.02), joint(offsetLine(HALF - 0.02), -0.06), joint(offsetLine(HALF - 0.02), -0.5)];
      cut.slice(1).forEach(([c, d], j) => batches.aged.quad(cut[j][1], cut[j][0], c, d, dark, [[0, 0], [0.01, 0], [0.01, 0.1], [0, 0.1]]));
    }
    // Rubble retaining wall under the kerb.
    const wall = segment([outer[i - 1][0], outer[i - 1][2]], [outer[i][0], outer[i][2]], 1);
    const face = wall.normal[0] * (outer[i][0] - inner[i][0]) + wall.normal[1] * (outer[i][2] - inner[i][2]) > 0 ? wall : segment([outer[i][0], outer[i][2]], [outer[i - 1][0], outer[i - 1][2]], 1);
    const level = (u) => { const [x, , z] = face.at(u, 0, 0.35); return ground(x, z) - 0.3; };
    const [ta, tb] = face === wall ? [a[2], b[2]] : [b[2], a[2]];
    if (Math.max(ta - level(0), tb - level(face.len)) > 0.9) facadePanel(face, "stone", 0, face.len, level(0), level(face.len), ta - 0.46, tb - 0.46, color(0xa39d8f), -0.015);
    if (i <= RAIL_END) for (; next < run + length; next += SPACING) posts.push(between(chamferOut[i - 1], chamferOut[i], (next - run) / length));
    run += length;
  }
  for (const i of [0, LINE.length - 1]) {
    const ring = [outer[i], chamferOut[i], chamferIn[i], inner[i]].map(([x, y, z], j) => [x, y - [0.04, 0, 0, 0.08][j], z]), foot = (p) => [p[0], p[1] - 0.6, p[2]];
    const [p, q, r, s] = i ? ring : ring.reverse(), shade = color(0xa9a498), uv = [[0, 0], [0.13, 0], [0.13, 0.2], [0, 0.2]];
    batches.aged.quad(foot(p), foot(s), s, p, shade, uv);
    batches.aged.quad(p, s, r, q, shade, uv);
  }
  // The last post stands at the end of the kerb; the regular one just before it is left out.
  posts.pop();
  posts.push(between(chamferOut[RAIL_END - 1], chamferOut[RAIL_END], 0.98));
  posts.forEach(([x, y, z], k) => {
    beam("timber", [x, y - 0.25, z], [x, y + 0.72, z], 0.085, 0xc4bcaa, true);
    const [px, , pz] = posts[Math.max(0, k - 1)], [qx, , qz] = posts[Math.min(posts.length - 1, k + 1)];
    const yaw = -Math.atan2(qz - pz, qx - px);
    // Galvanised collar over the log, bolted on both sides of the post.
    for (const s of [-1, 1]) box("zinc", x - Math.sin(-yaw) * 0.1 * s, y + 0.7, z + Math.cos(-yaw) * 0.1 * s, 0.17, 0.32, 0.012, yaw, 0xb4bab9);
    box("zinc", x, y + 0.865, z, 0.17, 0.014, 0.212, yaw, 0xb4bab9);
    if (k) beam("timber", [posts[k - 1][0], posts[k - 1][1] + 0.765, posts[k - 1][2]], [x, y + 0.765, z], 0.088, 0xa79c86, true);
  });
}
