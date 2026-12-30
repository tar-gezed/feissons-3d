// Bend of the Route du Couvent above the D89B, from the panoramas taBQjS, 49FxC9, MKbOq9 and qfAsB9 (October 2024) and
// the Savoie PCRS 5 cm orthophoto: a kerb of cast blocks on a rubble retaining wall, and a log rail held by collars.
import { between, castKerb, strides } from "../castKerb.js";
import { beam, box } from "../primitives.js";

/** x, z and level of the kerb; terrainEdits in terrainMath.js hold the upper road 0.26 m below it. */
const LINE = [
  [-73.59, 37.27, 53.16], [-73.14, 39.09, 53.01], [-72.23, 41.82, 52.81], [-70.64, 44.55, 52.56], [-68.82, 46.36, 52.34],
  [-66.55, 47.5, 52.18], [-63.82, 48.0, 52.04], [-61.09, 48.18, 51.9], [-59.05, 48.0, 51.76],
  [-57.15, 47.72, 51.6],
];
/** The rail stops at the last block, along garage 4: a kerb wall cast in one piece carries on (shelterGarage.js). */
const RAIL_END = LINE.length - 1;

export function addCouventKerb() {
  const outer = castKerb(LINE), posts = strides(outer.slice(0, RAIL_END + 1), 2.2);
  // The last post stands at the end of the kerb; the regular one just before it is left out.
  posts.pop();
  posts.push(between(outer[RAIL_END - 1], outer[RAIL_END], 0.98));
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
