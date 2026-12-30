// Garden fences read on the street panoramas of October 2024: polylines on the ground, one style each.
import { color, seedRandom } from "../../core/utils.js";
import { TERRACE_WALL } from "../../world/terraceFarm.js";
import { wallTop } from "../../world/wallBanks.js";
import { getBuildingContext } from "../context.js";
import * as T from "three";
import { beam, box, object, segment, sawnBoard } from "../primitives.js";

const WIRE = 0x7c837e;

/** Regular stations along a polyline: [x, ground, z, yaw], and the length walked. */
function stations(line, step, ground) {
  const out = [];
  for (let k = 1; k < line.length; k++) {
    const e = segment(line[k - 1], line[k], 1);
    const n = Math.max(1, Math.round(e.len / step));
    for (let i = k === 1 ? 0 : 1; i <= n; i++) {
      const [x, , z] = e.at((e.len * i) / n, 0);
      out.push([x, ground(x, z), z, e.yaw]);
    }
  }
  return out;
}

let pointedPale = null;
function makePointedPale() {
  const s = new T.Shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.44], [0, 0.5], [-0.5, 0.44]].map(([x, y]) => new T.Vector2(x, y)));
  return sawnBoard(s);
}

const STYLES = {
  // Posts, five horizontal wires and one upright out of three: what is left of a mesh at a few metres.
  mesh(line, { height = 1.2, post = 0x6b5444, wood = true, step = 2.4, wire = WIRE }, ground, random) {
    const posts = stations(line, step, ground);
    for (const [x, y, z] of posts) {
      const lean = (random() - 0.5) * 0.12;
      beam(wood ? "timber" : "iron", [x, y - 0.2, z], [x + lean, y + height + random() * 0.12, z - lean], wood ? 0.05 : 0.025, post, true);
    }
    for (let i = 1; i < posts.length; i++) {
      const [ax, ay, az] = posts[i - 1], [bx, by, bz] = posts[i];
      const at = (t, h) => [ax + (bx - ax) * t, ay + (by - ay) * t + h - Math.sin(t * Math.PI) * 0.04, az + (bz - az) * t];
      for (let k = 0; k <= 5; k++) beam("iron", at(0, 0.06 + (k * (height - 0.12)) / 5), at(1, 0.06 + (k * (height - 0.12)) / 5), 0.008, wire, true);
      for (let k = 1; k < 9; k++) beam("iron", at(k / 9, 0.06), at(k / 9, height - 0.06), 0.006, wire, true);
    }
  },
  // Pointed or flat pales on two rails. The rails run straight from post to post and the pales end at one height above them, whatever the ground does in between.
  pales(line, { pointed = false, height = 1, width = 0.09, gap = 0.06, shade = 0x9a927f, post = shade }, ground, random) {
    const rails = stations(line, 1.9, ground);
    const level = (x, z, foot) => {
      let best = [Infinity, foot];
      for (let i = 1; i < rails.length; i++) {
        const [ax, ay, az] = rails[i - 1], [bx, by, bz] = rails[i], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
        if (d < best[0]) best = [d, ay + (by - ay) * t];
      }
      return best[1];
    };
    for (const [x, foot, z, yaw] of stations(line, width + gap, ground)) {
      const top = level(x, z, foot) + height * (0.95 + random() * 0.08), y = Math.min(foot, top - height * 0.8), h = top - y;
      if (pointed) object((pointedPale ??= makePointedPale()), "timber", x, y + h / 2 + 0.03, z, width, h, 0.028, yaw, color(shade).multiplyScalar(0.82 + random() * 0.36));
      else box("timber", x, y + h / 2 + 0.03, z, width, h, 0.025, yaw, color(shade).multiplyScalar(0.82 + random() * 0.36));
    }
    rails.forEach(([x, y, z, yaw], i) => {
      box("timber", x, y + height * 0.45, z, 0.1, height * 1.05, 0.09, yaw, post);
      if (!i) return;
      const [px, py, pz] = rails[i - 1];
      for (const h of [0.24, 0.78]) beam("timber", [px, py + height * h, pz], [x, y + height * h, z], 0.05, post);
    });
  },
  // Posts and two or three horizontal rails or boards.
  rails(line, { height = 1, count = 2, thick = 0.09, shade = 0x8f806c, step = 2.2 }, ground, random) {
    const posts = stations(line, step, ground);
    posts.forEach(([x, y, z, yaw], i) => {
      box("timber", x, y + height / 2 - 0.1, z, 0.11, height + 0.2, 0.11, yaw, color(shade).multiplyScalar(0.85 + random() * 0.25));
      if (!i) return;
      const [px, py, pz] = posts[i - 1];
      for (let k = 0; k < count; k++) {
        const h = height * (1 - (k * 0.75) / count) - 0.07;
        beam("timber", [px, py + h, pz], [x, y + h, z], thick, color(shade).multiplyScalar(0.9 + random() * 0.2));
      }
    });
  },
};

// [style, polyline (x, z), options]
export const FENCES = [
  // Stakes round the kitchen garden below the big yellow house (p88, PCRS).
  ["pales", [[-65.6, -121.1], [-72.7, -121.7], [-73.1, -124.3], [-72.7, -126.5], [-71, -127.6], [-68.6, -128.1]], { height: 0.95, width: 0.045, gap: 0.07, shade: 0x8f8474 }],
  // Heavy weathered logs between the meadow and house 97, in the stretches still standing (p79, lVZC, photographs 96 and 109 of Christmas 2026).
  ["rails", [[-40.05, -99.55], [-39.75, -97.2], [-39.4, -94.85]], { height: 0.98, count: 1, thick: 0.17, shade: 0x968e80, step: 2.4 }],
  ["rails", [[-39.55, -92.2], [-39.5, -89.95]], { height: 0.95, count: 1, thick: 0.16, shade: 0x968e80, step: 2.4 }],
  ["rails", [[-38.4, -87], [-37.4, -83.4], [-35.6, -80.2]], { height: 0.85, count: 1, thick: 0.17, shade: 0xa69e8e, step: 3.4 }],
  ["rails", [[-44.2, -101.1], [-46.4, -101.05]], { height: 0.85, count: 1, thick: 0.16, shade: 0x968e80, step: 2.4 }],
  ["mesh", [[207.4, 31.35], [210.4, 30.75], [213.85, 29.95], [216.3, 29.3], [218.4, 28.75], [220.6, 28.0], [223.0, 26.1], [225.6, 24.0], [227.5, 22.65]], { height: 1.05, post: 0x2f6b4c, wood: false, step: 2.2, wire: 0x3f7a5c }],
  // One weathered rail in front of the thicket of 154 (rIJnm9).
  ["rails", [[-46.4, -49.3], [-41.6, -49.15], [-37.2, -49]], { height: 0.72, count: 1, thick: 0.12, shade: 0x8a7d6c }],
  ["rails", [[116.9, 62.3], [114.9, 61.65], [112.6, 60.95], [110.6, 60.2], [108.85, 59.55], [108, 58.3]], { height: 1.02, count: 2, thick: 0.1, shade: 0x9c8f7c, step: 2.2 }], // meadow above the lane, up to the tool hut
  ["mesh", [[117.15, 63.75], [116.85, 62.45]], { height: 1.15, post: 0x9a8a72, step: 1.3 }],
  ["mesh", [[119.4, 0.55], [121.2, 1.2], [122.9, 1.75], [125.0, 2.4]], { height: 1.2, post: 0x1a352c, wood: false }], // garden above the lane beside 78
  // Tall pointed boards from the corner of 18 to the garden above 59, and the low pales round its small shed (59:0, vhLdBV).
  ["pales", [[-88.35, -46.95], [-84.3, -46.75], [-80.2, -46.35], [-78.6, -45.6], [-75.2, -43.9], [-75.4, -41.2]], { pointed: true, height: 1.75, width: 0.17, gap: 0.03, shade: 0xa5623f, post: 0x6b4a35 }],
  ["pales", [[-62, -32.3], [-65.1, -34], [-67.1, -35.2], [-69.7, -36.1]], { height: 0.98, width: 0.085, gap: 0.06, shade: 0xa39880, post: 0x8a7f69 }], // before the shed 59 (BbXvGl, vSuQ8E)
  // Mesh behind the balustrade of 16, green posts (145:0, 145:1).
  ["mesh", [[-113.7, -129.6], [-114.3, -131.6], [-115.6, -134.4], [-119.6, -135.2], [-124.2, -135.6]], { height: 1.25, post: 0x5d7062, wood: false }],
  // Uneven pales on the low wall of the garden of 60 (CWw02z).
  // Garden of the farm at the bend (CWw02z, PCRS, 0114): boards on the lane, pickets by the house, rails over the retaining wall and along the lane.
  ["pales", [[-92.95, 47.25], [-95, 47.75], [-97.3, 48.62], [-100, 49.05], [-103.8, 48.8]], { height: 1.5, width: 0.14, gap: 0.015, shade: 0xc99a68 }],
  ["pales", [[-88.4, 47], [-92.8, 47.2]], { height: 0.95, width: 0.08, gap: 0.06, shade: 0x6a4a38 }],
  ["rails", [[-113.1, 63.35], [-111.7, 64.45], [-109.7, 65.95], [-107.85, 67.1], [-106, 67.8], [-103.9, 68.5], [-101.9, 69.1], [-99.9, 69.7]], { height: 0.95, count: 2, thick: 0.08, shade: 0xa39787, step: 2 }],
  ["rails", [[-94.2, 71.2], [-91, 72], [-88.5, 72.6], [-86.9, 72.8]], { height: 0.95, count: 2, thick: 0.08, shade: 0xa39787, step: 1.9 }],
  ["rails", [[-108, 59.9], [-106.3, 62.2], [-105, 64.3], [-103.2, 66], [-102, 66.9]], { height: 0.42, count: 1, thick: 0.17, shade: 0x8f8372, step: 2.4 }],
  ["pales", [[-80.55, 40.3], [-82.0, 41.9], [-85.2, 42.75], [-91.2, 43.45]], { height: 0.95, width: 0.09, gap: 0.05, shade: 0x9d9485 }],
  // Low pales between shed 48 and the foot of 170 (MMMds5, KVqp8K).
  ["pales", [[-114.9, -13.2], [-115.4, -15.6], [-115.6, -18]], { height: 0.95, width: 0.085, gap: 0.035, shade: 0x917a68 }],
  // Kitchen garden of 128: grey stakes and sheep wire on its three open sides (0O6tLN, IibQbZ, 8oNLYp).
  ["mesh", [[-42.4, 168.3], [-37.9, 167.7], [-34.5, 166.2], [-31.2, 164.2], [-29.1, 162.6], [-29.1, 158.6], [-29.8, 154.95], [-37.2, 155.6], [-42.6, 156.2]], { height: 1.15, post: 0x9a8f7e, step: 2.6 }],
  // Terrace of 130: grey posts and three bars on its wall (08j6eR, VDHGHQ).
  ["rails", [[-72.3, 252.35], [-70, 251.78], [-66, 251.08], [-61, 250.08], [-58.1, 249.08], [-55.6, 247.88], [-52.6, 246.58], [-50.5, 245.55]], { height: 1.05, count: 3, thick: 0.065, shade: 0xa29b8f, step: 2.6 }],
  // Farm 42 at Le Villard: grey rails along both sides of the ramp, rounded pales on the wall of the terrace (WP0wsJ, rkezi0).
  ["rails", [[-60.45, 273.05], [-61.75, 274.85], [-63.5, 277.95], [-65.2, 280.75], [-66.9, 283.35], [-68.2, 285.3]], { height: 0.95, count: 2, thick: 0.08, shade: 0xa0988a, step: 1.9 }],
  ["rails", [[-64.32, 272.8], [-67.22, 277.1], [-69.4, 280.5]], { height: 0.95, count: 2, thick: 0.07, shade: 0xa0988a, step: 2 }],
  ["pales", [[-68.35, 285.95], [-66.45, 288.95], [-64.65, 291.7], [-66.7, 294.25], [-70.05, 297.6]], { height: 0.85, width: 0.1, gap: 0.09, shade: 0xb3ab9c, base: (x, z) => wallTop(TERRACE_WALL, x, z) + 0.05 }],
];

export function addGardenFences(ctx = null) {
  const { ground } = getBuildingContext(ctx);
  FENCES.forEach(([style, line, options = {}], i) => STYLES[style](line, options, options.base ?? ground, seedRandom(7100 + i * 37)));
}
