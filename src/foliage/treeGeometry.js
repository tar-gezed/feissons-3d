import * as T from "three";
import { mix, smooth, seedRandom, vector } from "../core/utils.js";

export async function foliageAtlas(type, variant, opts = {}) {
  const { anisotropy = (w) => w, slice = async () => {} } = typeof opts === "function" ? { slice: opts } : opts;
  const W = 768;
  const H = 1024;
  const rng = seedRandom(41991 + type * 1098 + variant * 713);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, W, H);
  const stemX = W * 0.5;
  const branch = (a, b, width, shade) => {
    ctx.lineCap = "round";
    ctx.lineWidth = width;
    ctx.strokeStyle = shade;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  };
  const foliage = (x, y, r, light = 1) => {
    const green = type === 1 ? [79, 93, 51] : type === 2 ? [147, 123, 49] : [49, 75, 57];
    for (let i = 0; i < 6; i++) {
      const angle = rng() * Math.PI * 2;
      const rad = Math.sqrt(rng()) * r;
      const xx = x + Math.cos(angle) * rad;
      const yy = y + Math.sin(angle) * rad * 0.65;
      const q = 0.67 + rng() * 0.64;
      const v = light * q;
      ctx.fillStyle = "rgb(" + green.map((c) => Math.floor(c * v)).join(",") + ")";
      ctx.beginPath();
      ctx.ellipse(xx, yy, 1.1 + rng() * 3.5, 1.2 + rng() * 3.3, rng() * Math.PI, 0, 2 * Math.PI);
      ctx.fill();
    }
  };
  branch([stemX, H - 1], [stemX + 3, H * 0.035], W * 0.02, "#736148");
  if (type === 0 || type === 2) {
    for (let tier = 0; tier < 33; tier++) {
      await slice();
      const t = tier / 32;
      const yy = H * (0.105 + 0.78 * t);
      const spread = W * (0.045 + 0.45 * t) * (0.89 + 0.19 * rng()) * (1 - 0.34 * smooth(0.77, 1, t));
      const bend = (rng() - 0.5) * W * 0.048;
      for (const side of [-1, 1]) {
        if (tier > 23 && rng() < 0.13) continue;
        const reach = spread * (0.78 + rng() * 0.29);
        const ex = stemX + side * reach;
        const ey = yy + 12 + 62 * t * (0.35 + rng() * 0.9);
        branch([stemX + bend, yy], [ex, ey], 0.8 + t * 3.8, "#5c5d3a");
        const twigs = Math.floor(12 + 40 * t);
        for (let j = 0; j < twigs; j++) {
          const f = j / twigs;
          const bx = mix(stemX + bend, ex, f);
          const by = mix(yy, ey, f);
          const len = (8 + 18 * t) * (1 - f * 0.47);
          const angle = side * (0.7 + rng() * 0.5);
          const tx = bx + Math.sin(angle) * len;
          const ty = by - Math.cos(angle) * len;
          branch([bx, by], [tx, ty], 0.8, "#53603b");
          for (let k = 0; k < 7; k++) foliage(mix(bx, tx, k / 7), mix(by, ty, k / 7), 3 + 4 * t, 0.73 + rng() * 0.54);
        }
      }
    }
    for (let i = 0; i < 500; i++) {
      const t = rng();
      const spread = (0.02 + t * 0.36) * W;
      foliage(stemX + (rng() - 0.5) * spread, H * (0.04 + 0.9 * t), 2.5 + t * 4, 0.9);
    }
  } else {
    const lobes = [];
    for (let i = 0; i < 36; i++) {
      const angle = i * 2.39996 + rng() * 0.19;
      const radius = Math.sqrt((i + 0.4) / 36);
      const x = stemX + Math.cos(angle) * radius * W * 0.388;
      const y = H * (0.395 + Math.sin(angle) * radius * 0.285);
      lobes.push({ x, y, r: W * (0.054 + rng() * 0.044) });
    }
    for (const { x, y, r } of lobes) {
      await slice();
      const start = [stemX, H * (0.7 + 0.12 * rng())];
      const elbow = [mix(stemX, x, 0.48), mix(start[1], y, 0.54)];
      branch(start, elbow, 2.6 + rng() * 3.1, "#5f533a");
      branch(elbow, [x, y], 1.3 + rng() * 2.0, "#6a5a40");
      for (let j = 0; j < 98; j++) {
        const angle = rng() * Math.PI * 2;
        const radius = Math.sqrt(rng()) * r;
        const edge = 0.9 + Math.sin(angle * 5 + x) * 0.095;
        const px = x + Math.cos(angle) * radius * edge;
        const py = y + Math.sin(angle) * radius * 0.82 * edge;
        const light = 0.8 + (1 - py / H) * 0.44 + (rng() - 0.5) * 0.27;
        foliage(px, py, 2.1 + rng() * 4.0, light);
      }
    }
  }
  // Pack the side silhouette and the plan-view crown into one procedural atlas.
  const atlas = document.createElement("canvas");
  atlas.width = W * 2;
  atlas.height = H;
  const paint = atlas.getContext("2d");
  paint.drawImage(canvas, 0, 0);
  const cx = W * 1.5;
  const cy = H * 0.5;
  const radius = W * 0.438;
  const hue = type === 1 ? [78, 102, 49] : type === 2 ? [129, 113, 53] : [45, 77, 53];
  const leafColor = (light) => "rgb(" + hue.map((value) => Math.round(value * light)).join(",") + ")";
  const leaf = (x, y, rx, ry, angle, light) => {
    paint.fillStyle = leafColor(light);
    paint.beginPath();
    paint.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
    paint.fill();
  };
  if (type === 1) {
    for (let i = 0; i < 34; i++) {
      const theta = i * 2.39996;
      const r = Math.sqrt((i + 0.5) / 34) * radius * 0.77;
      const x = cx + Math.cos(theta) * r;
      const y = cy + Math.sin(theta) * r;
      const cluster = radius * (0.135 + rng() * 0.13);
      const light = 0.82 + 0.21 * rng() + (1 - r / radius) * 0.16;
      leaf(x, y, cluster * 0.9, cluster * 0.69, theta, light * 0.76);
      for (let j = 0; j < 175; j++) {
        const angle = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * cluster;
        const k = 0.86 + rng() * 0.27;
        leaf(x + Math.cos(angle) * d, y + Math.sin(angle) * d * 0.9, 3 + rng() * 11, 2 + rng() * 7, angle, light * k);
      }
    }
  } else {
    for (let tier = 0; tier < 6; tier++) {
      const extent = radius * (1 - tier * 0.13);
      const count = 11 - tier;
      for (let i = 0; i < count; i++) {
        const theta = ((i + rng() * 0.32) / count) * Math.PI * 2 + tier * 0.99;
        const length = extent * (0.8 + rng() * 0.22);
        for (let j = 0; j < 85; j++) {
          const t = rng();
          const spread = (rng() - 0.5) * (1 - t) * extent * 0.35;
          const x = cx + Math.cos(theta) * length * t - Math.sin(theta) * spread;
          const y = cy + Math.sin(theta) * length * t + Math.cos(theta) * spread;
          leaf(x, y, 4 + rng() * 17, 1.5 + rng() * 5, theta + (rng() - 0.5) * 1.7, 0.72 + tier * 0.071 + rng() * 0.3);
        }
      }
    }
  }
  paint.fillStyle = "#6b5340";
  paint.fillRect(W * 1.005, H * 0.894, W * 0.083, H * 0.092);
  for (let i = 0; i < 40; i++) {
    const gray = 45 + Math.floor(rng() * 54);
    paint.fillStyle = "rgb(" + [gray + 19, gray + 5, gray - 9].join(",") + ")";
    paint.fillRect(W * 1.005 + rng() * W * 0.081, H * 0.894, 0.6 + rng() * 2.4, H * 0.092);
  }
  const tex = new T.CanvasTexture(atlas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = anisotropy(8);
  return tex;
}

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
