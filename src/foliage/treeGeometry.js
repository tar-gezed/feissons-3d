import * as T from "three";
import { smooth, seedRandom, vector } from "../core/utils.js";

const SIDE_PROFILES = [
  {
    vs: [0.0, 0.06, 0.25, 0.55, 0.976],
    xL: [0.129, 0.161, 0.088, 0.208, 0.489],
    xR: [0.909, 0.872, 0.965, 0.761, 0.516],
  },
  {
    vs: [0.0, 0.2, 0.35, 0.62, 0.85, 0.976],
    xL: [0.484, 0.484, 0.144, 0.032, 0.159, 0.498],
    xR: [0.516, 0.522, 0.814, 0.981, 0.831, 0.51],
  },
  {
    vs: [0.0, 0.06, 0.25, 0.55, 0.976],
    xL: [0.489, 0.171, 0.063, 0.244, 0.466],
    xR: [0.745, 0.906, 0.923, 0.763, 0.518],
  },
];

const PATCH_OCTAGONS = [
  [
    [0.931, -0.284],
    [0.931, 0.26],
    [0.336, 0.855],
    [-0.371, 0.855],
    [-0.89, 0.336],
    [-0.89, -0.363],
    [-0.417, -0.836],
    [0.379, -0.836],
  ],
  [
    [0.777, -0.366],
    [0.777, 0.401],
    [0.336, 0.842],
    [-0.486, 0.842],
    [-0.831, 0.497],
    [-0.831, -0.307],
    [-0.302, -0.836],
    [0.307, -0.836],
  ],
  [
    [0.836, -0.503],
    [0.836, 0.417],
    [0.339, 0.914],
    [-0.318, 0.914],
    [-0.912, 0.32],
    [-0.912, -0.346],
    [-0.408, -0.85],
    [0.489, -0.85],
  ],
];

export function treeGeometry(type, quality, variant) {
  const p = [];
  const uv = [];
  const normals = [];
  const colors = [];
  const rng = seedRandom(512 + type * 813 + variant * 173);
  const yaw = variant * 0.93 + type * 0.48;
  const CROWN_BLEND = 0.75;
  const crownCy = type === 1 ? 0.68 : 0.48;
  const crownRyScale = type === 1 ? 1.0 : 0.65;

  function crownNormal(pt, normal) {
    const nx = normal.x ?? normal[0];
    const ny = normal.y ?? normal[1];
    const nz = normal.z ?? normal[2];
    const rx = pt[0];
    const ry = (pt[1] - crownCy) * crownRyScale;
    const rz = pt[2];
    const rLen = Math.hypot(rx, ry, rz);
    if (rLen < 1e-6) {
      const nLen = Math.hypot(nx, ny, nz);
      return nLen > 1e-6 ? [nx / nLen, ny / nLen, nz / nLen] : [0, 1, 0];
    }
    const sx = rx / rLen;
    const sy = ry / rLen;
    const sz = rz / rLen;
    const bx = nx + (sx - nx) * CROWN_BLEND;
    const by = ny + (sy - ny) * CROWN_BLEND;
    const bz = nz + (sz - nz) * CROWN_BLEND;
    const bLen = Math.hypot(bx, by, bz);
    if (bLen < 1e-6) return [sx, sy, sz];
    return [bx / bLen, by / bLen, bz / bLen];
  }

  function tri(points, coords, normal, tint = 1, isCrown = true) {
    for (let i = 0; i < 3; i++) {
      const pt = points[i];
      p.push(...pt);
      uv.push(...coords[i]);
      if (isCrown) normals.push(...crownNormal(pt, normal));
      else normals.push(...normal);
      colors.push(tint, tint, tint);
    }
  }
  function quad(points, coords, normal, tint = 1, isCrown = true) {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const pt = points[i];
      p.push(...pt);
      uv.push(...coords[i]);
      if (isCrown) normals.push(...crownNormal(pt, normal));
      else normals.push(...normal);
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
  function cluster(x, y, z, angle, rx, rz, tilt, tint, octagon = null) {
    const dx = Math.cos(angle);
    const dz = Math.sin(angle);
    const xx = dx * rx;
    const xz = dz * rx;
    const zx = -dz * rz;
    const zz = dx * rz;
    const f = (u, v) => [x + xx * u + zx * v, y + tilt * v, z + xz * u + zz * v];
    const n = vector(dz * tilt, rz, -dx * tilt).normalize();
    if (octagon) {
      const uvPt = ([nx, ny]) => [0.75 + 0.242 * nx, 0.5 + 0.363 * ny];
      const p0 = f(octagon[0][0], octagon[0][1]);
      const c0 = uvPt(octagon[0]);
      for (let k = 1; k < octagon.length - 1; k++) {
        tri(
          [p0, f(octagon[k][0], octagon[k][1]), f(octagon[k + 1][0], octagon[k + 1][1])],
          [c0, uvPt(octagon[k]), uvPt(octagon[k + 1])],
          n,
          tint
        );
      }
    } else {
      quad([f(-1, -1), f(1, -1), f(1, 1), f(-1, 1)], patchUV, n, tint);
    }
  }
  if (quality === 2) {
    // Distant level (profiles with treeLiteDistance, trees a few pixels tall): LOD0's three side
    // cards as one quad each over the extent of the side profile, and its middle crown patch as one
    // quad. 8 triangles instead of 42-48; the silhouettes come from the same texture alpha.
    const { vs, xL, xR } = SIDE_PROFILES[type];
    const fx0 = Math.min(...xL);
    const fx1 = Math.max(...xR);
    const v0 = vs[0];
    const v1 = vs[vs.length - 1];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + yaw;
      const x = Math.cos(a) * atlasWidth * 0.53;
      const z = Math.sin(a) * atlasWidth * 0.53;
      const n = vector(-z, 0.14, x).normalize();
      const pt = (fx, v) => [(fx * 2 - 1) * x, v, (fx * 2 - 1) * z];
      const uvPt = (fx, v) => [fx * 0.499, v];
      quad(
        [pt(fx0, v0), pt(fx1, v0), pt(fx1, v1), pt(fx0, v1)],
        [uvPt(fx0, v0), uvPt(fx1, v0), uvPt(fx1, v1), uvPt(fx0, v1)],
        n
      );
    }
    const angle = yaw + 2.39996;
    const r = atlasWidth * (0.29 - 0.045);
    const y = type === 1 ? 0.69 + 0.077 : 0.45 + 0.139;
    cluster(Math.cos(angle) * r * 0.22, y, Math.sin(angle) * r * 0.22, angle, r, r * 0.84, 0, 0.82);
  } else if (!quality) {
    const { vs, xL, xR } = SIDE_PROFILES[type];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI + yaw;
      const x = Math.cos(a) * atlasWidth * 0.53;
      const z = Math.sin(a) * atlasWidth * 0.53;
      const h = 0.988 + 0.01 * rng();
      const leanX = (rng() - 0.5) * 0.023;
      const leanZ = (rng() - 0.5) * 0.023;
      const n = vector(-z, 0.14, x).normalize();
      const pt = (fx, v) => {
        const s = fx * 2 - 1;
        return [s * x + v * leanX, v * h, s * z + v * leanZ];
      };
      const uvPt = (fx, v) => [fx * 0.499, v];
      for (let k = 0; k < vs.length - 1; k++) {
        const v0 = vs[k];
        const v1 = vs[k + 1];
        quad(
          [pt(xL[k], v0), pt(xR[k], v0), pt(xR[k + 1], v1), pt(xL[k + 1], v1)],
          [uvPt(xL[k], v0), uvPt(xR[k], v0), uvPt(xR[k + 1], v1), uvPt(xL[k + 1], v1)],
          n,
          1,
          !(type === 1 && k === 0)
        );
      }
    }
    const octagon = PATCH_OCTAGONS[type];
    for (let i = 0; i < 3; i++) {
      const angle = yaw + i * 2.39996;
      const r = atlasWidth * (0.29 - 0.045 * i);
      const y = type === 1 ? 0.69 + 0.077 * i : 0.45 + 0.139 * i;
      cluster(
        Math.cos(angle) * r * 0.22,
        y,
        Math.sin(angle) * r * 0.22,
        angle,
        r,
        r * 0.84,
        (i - 1) * 0.026,
        0.82,
        octagon
      );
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
        quad([v(center, d, r0), v(center, e, r0), v(tip, e, r1), v(tip, d, r1)], barkUV, d.clone().add(e).normalize(), 1, false);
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
