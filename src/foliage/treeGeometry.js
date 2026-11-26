import * as T from "three";
import { smooth, seedRandom, vector } from "../core/utils.js";

export function treeGeometry(type, quality, variant) {
  const p = [];
  const uv = [];
  const normals = [];
  const colors = [];
  const rng = seedRandom(512 + type * 813 + variant * 173);
  const yaw = variant * 0.93 + type * 0.48;
  function quad(points, coords, normal, tint = 1) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      p.push(...points[i]);
      uv.push(...coords[i]);
      normals.push(...normal);
      colors.push(tint, tint, tint);
    }
  }
  const patchUV = [
    [0.508, 0.137],
    [0.992, 0.137],
    [0.992, 0.863],
    [0.508, 0.863],
  ];
  const atlasWidth = type === 1 ? 0.54 : 0.46;
  function cluster(x, y, z, angle, rx, rz, tilt, tint) {
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const xx = dx * rx;
    const xz = dz * rx;
    const zx = -dz * rz;
    const zz = dx * rz;
    const f = (u, v) => [x + xx * u + zx * v, y + tilt * v, z + xz * u + zz * v];
    const n = vector(dz * tilt, rz, -dx * tilt).normalize();
    quad([f(-1, -1), f(1, -1), f(1, 1), f(-1, 1)], patchUV, n, tint);
  }
  if (!quality) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + yaw;
      const x = Math.cos(a) * atlasWidth * 0.53;
      const z = Math.sin(a) * atlasWidth * 0.53;
      const h = 0.988 + 0.01 * rng();
      const leanX = (rng() - 0.5) * 0.023;
      const leanZ = (rng() - 0.5) * 0.023;
      quad(
        [
          [-x, 0, -z],
          [x, 0, z],
          [x + leanX, h, z + leanZ],
          [-x + leanX, h, -z + leanZ],
        ],
        [
          [0, 0],
          [0.499, 0],
          [0.499, 1],
          [0, 1],
        ],
        vector(-z, 0.14, x).normalize()
      );
    }
    for (let i = 0; i < 3; i++) {
      const angle = yaw + i * 2.39996;
      const r = atlasWidth * (0.29 - 0.045 * i);
      const y = type === 1 ? 0.69 + 0.077 * i : 0.45 + 0.139 * i;
      cluster(Math.cos(angle) * r * 0.22, y, Math.sin(angle) * r * 0.22, angle, r, r * 0.84, (i - 1) * 0.026, 0.82);
    }
  } else {
    const barkUV = [
      [0.508, 0.018],
      [0.54, 0.018],
      [0.54, 0.102],
      [0.508, 0.102],
    ];
    function limb(a, b, r0, r1, sides = 5) {
      const center = vector(...a);
      const tip = vector(...b);
      const axis = tip.clone().sub(center).normalize();
      const t = vector(1, 0, 0).cross(axis);
      if (t.lengthSq() < 0.003) t.set(0, 0, 1).cross(axis);
      t.normalize();
      const side = axis.clone().cross(t);
      for (let i = 0; i < sides; i++) {
        const radial = (n) =>
          t
            .clone()
            .multiplyScalar(Math.cos((n * 2 * Math.PI) / sides))
            .addScaledVector(side, Math.sin((n * 2 * Math.PI) / sides));
        const d = radial(i);
        const e = radial(i + 1);
        const v = (o, w, r) => o.clone().addScaledVector(w, r);
        quad([v(center, d, r0), v(center, e, r0), v(tip, e, r1), v(tip, d, r1)], barkUV, d.clone().add(e).normalize());
      }
    }
    const leanX = (rng() - 0.5) * 0.038;
    const leanZ = (rng() - 0.5) * 0.04;
    limb([0, 0, 0], [leanX, 0.98, leanZ], type === 1 ? 0.016 : 0.013, 0.0035);
    if (type === 1) {
      for (let i = 0; i < 24; i++) {
        const t = (i + 0.48) / 24;
        const theta = yaw + i * 2.39996 + (rng() - 0.5) * 0.26;
        const y = 0.68 + (t - 0.5) * 0.55 + (rng() - 0.5) * 0.049;
        const radius = Math.sqrt(Math.max(0.08, 1 - ((y - 0.682) / 0.32) ** 2)) * (0.125 + rng() * 0.072);
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius;
        const w = 0.082 + rng() * 0.048;
        const tint = 0.84 + rng() * 0.22;
        cluster(x, y, z, theta, w, w * 0.91, 0.028, tint);
        cluster(x * 0.96, y + 0.006, z * 0.98, theta + 1.1, w * 0.83, 0.036, 0.103, tint);
        cluster(x, y + 0.012, z, theta - 0.8, w * 0.77, 0.027, -0.083, tint * 0.94);
        if (i % 4 === 1) limb([leanX * 0.44, 0.33 + t * 0.28, leanZ * 0.44], [x * 0.89, y, z * 0.89], 0.008, 0.002, 3);
      }
    } else {
      for (let tier = 0; tier < 14; tier++) {
        const t = tier / 14;
        const y = 0.16 + 0.8 * t;
        const spread = 0.218 * Math.pow(1 - t, 0.82) * (0.89 + 0.19 * rng()) * (0.8 + 0.25 * smooth(0, 0.24, t));
        const count = tier > 9 ? 4 : 5;
        for (let j = 0; j < count; j++) {
          const theta = yaw + (j * 2 * Math.PI) / count + tier * 2.39996 + (rng() - 0.5) * 0.46;
          const r = spread * (0.73 + rng() * 0.4);
          const x = Math.cos(theta) * r * 0.73 + leanX * y;
          const z = Math.sin(theta) * r * 0.73 + leanZ * y;
          const h = y + (rng() - 0.5) * 0.032;
          const width = r * (0.38 + 0.22 * rng());
          const length = r * (0.48 + 0.21 * rng());
          cluster(x, h, z, theta, length, width, -0.028 * (1 - t), 0.79 + 0.31 * rng());
          cluster(x * 0.97, h + 0.018, z * 0.97, theta + 0.64, length * 0.88, width * 0.53, 0.063 * (1 - t * 0.65), 0.86 + 0.29 * rng());
          if (tier >= 4 && j % 2 === 0) {
            cluster(x * 0.58, h + 0.03, z * 0.58, theta - 0.35, length * 0.81, width * 0.66, 0.046, 0.91 + rng() * 0.13);
          }
          if (tier < 5 && j % 2 === 0) limb([leanX * y, h + 0.017, leanZ * y], [x, h - 0.033, z], 0.0058, 0.0015, 3);
        }
      }
      for (let i = 0; i < 3; i++) {
        cluster(leanX * 0.98, 0.948 + i * 0.017, leanZ * 0.98, yaw + i * 2.39996, 0.024 - i * 0.003, 0.019, 0.031, 0.94 + i * 0.026);
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setAttribute("normal", new T.Float32BufferAttribute(normals, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  return g;
}
