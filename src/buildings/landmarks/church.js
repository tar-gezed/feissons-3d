import { color, mix } from "../../core/utils.js";
import { archFace, ball, beam, box, facadePanel, faceToward, fixtureBox, profile, rectEdge, segment, sign } from "../primitives.js";
import { getBuildingContext } from "../context.js";
import { copingStones } from "../stonework.js";

export function sundial(edge, w, y, side) {
  sign(edge, w, y, 0.13, side, side, (ctx, W, H) => {
    ctx.fillStyle = "#d39972";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#244cb7";
    ctx.fillRect(35, 27, W - 70, H - 54);
    ctx.strokeStyle = "#e6c97f";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(W * 0.49, 62, 55, 0.13, Math.PI * 0.88);
    ctx.stroke();
    ctx.strokeStyle = "#242f46";
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.moveTo(W * 0.5, 63);
      ctx.lineTo(54 + 36 * i, 217);
      ctx.stroke();
      ctx.fillStyle = "#f0d1a5";
      ctx.font = "12px Georgia";
      ctx.fillText(i + 6, 50 + 36 * i, 235);
    }
    ctx.font = "14px Georgia";
    ctx.fillStyle = "#5f2e29";
    ctx.textAlign = "center";
    ctx.fillText("LA VIE PASSE COMME L’OMBRE", W / 2, 20);
  });
  beam("iron", edge.at(w, y + 0.12, 0.17), edge.at(w + 0.13, y + 0.36, 0.58), 0.036, 0x413a36, true);
}

export function addChurch(site, ctx = null) {
  if (!site) return;
  const { ground } = getBuildingContext(ctx);
  // The roof centre and silhouette use classified LiDAR returns, with the copper work read from Facim.
  const towerX = 273.4;
  const towerZ = 79.98;
  const yaw = -Math.atan2(site.axis[1], site.axis[0]);
  const tBase = ground(towerX, towerZ) - 0.06;
  box("stone", towerX, (tBase + 80.75) / 2, towerZ, 4.62, 80.75 - tBase, 4.56, yaw, 0xaaa08e);
  box("plaster", towerX, 84.25, towerZ, 4.54, 7, 4.47, yaw, 0xf1e6d1);
  box("stone", towerX, 87.77, towerZ, 4.85, 0.38, 4.77, yaw, 0xcdc1a5);
  for (let i = 0; i < 4; i++) {
    const a = yaw + (i * Math.PI) / 2;
    const edge = rectEdge(towerX + Math.sin(a) * 2.269, towerZ + Math.cos(a) * 2.247, 4.45, a);
    archFace(edge, 2.225, 82.1, 1.18, 2.82, "darkPaint", 0xc7c1b1, 0.13);
    fixtureBox(edge, "stone", 2.225, 82.09, 0.136, 1.29, 0.13, 0.25, 0xa89c8e);
    if (i === 3) {
      for (const d of [-1, 1]) {
        beam("timber", edge.at(2.225 - 0.51 * d, 82.32, 0.193), edge.at(2.225 + 0.47 * d, 83.27, 0.192), 0.087, 0x8a7967);
      }
      fixtureBox(edge, "timber", 2.225, 82.28, 0.197, 1.08, 0.11, 0.15, 0x806f5d);
      const rain = edge.at(0.25, 87.75, 0.19);
      const lower = edge.at(0.22, ground(rain[0], rain[2]) + 0.14, 0.21);
      beam("iron", lower, rain, 0.064, 0x58544e, true);
    } else {
      for (let j = 0; j < 7; j++) fixtureBox(edge, "iron", 2.225, 82.38 + j * 0.3, 0.17, 1.07, 0.07, 0.1, 0x514d45);
    }
  }
  profile(
    towerX,
    87.91,
    towerZ,
    [
      [0, 0],
      [4.03, 0],
      [3.92, 0.11],
      [3.46, 0.29],
      [3.13, 0.49],
      [2.84, 0.73],
      [2.56, 1.04],
      [2.35, 1.44],
      [2.23, 1.9],
      [2.12, 2.35],
      [1.96, 2.73],
      [1.74, 3.12],
      [1.53, 3.43],
      [1.29, 3.68],
      [1.16, 3.83],
      [0, 3.83],
    ],
    yaw + Math.PI / 4,
    "churchPatina",
    0xe0ded6,
    4
  );
  profile(
    towerX,
    91.71,
    towerZ,
    [
      [0, 0],
      [1.23, 0],
      [1.22, 0.17],
      [1.17, 0.35],
      [1.08, 0.48],
      [1.06, 2.51],
      [1.23, 2.65],
      [1.38, 2.79],
      [1.42, 2.99],
      [0, 2.99],
    ],
    yaw,
    "zinc",
    0x75616a,
    8
  );
  for (let i = 0; i < 8; i++) {
    const a = yaw + (i * Math.PI) / 4;
    const corner = (r, y) => [towerX + Math.sin(a) * r, y, towerZ + Math.cos(a) * r];
    beam("zinc", corner(1.086, 92.21), corner(1.076, 94.2), 0.026, 0x9a7374);
  }
  profile(
    towerX,
    94.68,
    towerZ,
    [
      [0, 0],
      [1.45, 0],
      [1.42, 0.14],
      [1.29, 0.39],
      [1.2, 0.72],
      [1.07, 1.05],
      [0.93, 1.32],
      [0.71, 1.68],
      [0.48, 1.94],
      [0.29, 2.18],
      [0.145, 2.43],
      [0.081, 2.71],
      [0.056, 2.94],
      [0, 2.94],
    ],
    yaw,
    "zinc",
    0x7c6570,
    8
  );
  ball("iron", towerX, 97.91, towerZ, 0.173, 0.191, 0.173, 0, 0x756152);
  beam("iron", [towerX, 98.1, towerZ], [273.3, 100.83, 79.78], 0.037, 0x464042, true);

  const front = segment([259.9, 86.5, 0], [255, 74.9, 0], 1);
  const frontY = ground(257.1, 80.8) + 0.11;
  const middle = front.len * 0.49;
  archFace(front, middle, frontY + 0.27, 2.12, 3.19, "timber", 0xb6a488);
  fixtureBox(front, "timber", middle, frontY + 1.49, 0.11, 0.066, 2.37, 0.07, 0x5a3d30);
  fixtureBox(front, "iron", middle + 0.14, frontY + 1.38, 0.23, 0.1, 0.1, 0.08, 0x473c34);
  const low = Math.min(...[-1.35, 0, 1.35].map((u) => ground(front.at(middle + u, 0, 0.89)[0], front.at(middle + u, 0, 0.89)[2])));
  for (let i = 0; i < 3; i++) {
    // Each step is a solid block that goes down into the sloping ground.
    const top = frontY + 0.0925 + i * 0.092, foot = low - 0.15;
    fixtureBox(front, "stone", middle, (top + foot) / 2, 0.45 - i * 0.1, 2.7 - i * 0.21, top - foot, 0.89 - i * 0.13, 0xc7bba9);
  }
  for (const off of [-0.69, 0, 0.69]) {
    archFace(front, middle + off, frontY + 6.28, 0.57, off === 0 ? 1.89 : 1.65, "glass", 0x9e5d49, 0.19);
  }
  // Niche and the small equestrian Saint Maurice are read from the Facim front view.
  archFace(front, middle, frontY + 4.18, 0.77, 1.35, "timber", 0xc79c67, 0.2);
  const statue = front.at(middle, frontY + 4.49, 0.35);
  const horseColor = 0xd2d2c3;
  ball("stone", statue[0], statue[1], statue[2], 0.25, 0.12, 0.08, front.yaw, horseColor);
  for (const i of [-1, 1]) {
    for (const j of [-1, 1]) {
      const foot = front.at(middle + i * 0.17, frontY + 4.25, 0.35 + j * 0.043);
      const hip = front.at(middle + i * 0.15, frontY + 4.47, 0.35 + j * 0.043);
      beam("stone", foot, hip, 0.027, horseColor, true);
    }
  }
  const neck = front.at(middle + 0.2, frontY + 4.64, 0.35);
  const head = front.at(middle + 0.25, frontY + 4.74, 0.35);
  beam("stone", statue, neck, 0.069, horseColor, true);
  ball("stone", ...head, 0.081, 0.055, 0.052, front.yaw, horseColor);
  const body = front.at(middle, frontY + 4.74, 0.36);
  const helmet = front.at(middle, frontY + 4.99, 0.36);
  beam("stone", statue, body, 0.088, 0x9e7057, true);
  ball("stone", ...helmet, 0.064, 0.078, 0.066, 0, 0xb6a597);
  beam("iron", front.at(middle - 0.18, frontY + 4.73, 0.37), front.at(middle - 0.23, frontY + 5.16, 0.37), 0.019, 0xa7a59a, true);
  sundial(front, front.len * 0.22, frontY + 6.05, 1.05);
  const side = faceToward(site, [0.24, 0.96]);
  if (side) {
    for (let i = 1; i <= 2; i++) archFace(side, (side.len * i) / 3, site.base + 3.45, 1.04, 2.57, "glass", 0xb7a78e);
    if (side.len > 7) sundial(side, side.len * 0.81, site.base + 5.65, 0.88);
  }
  const north = faceToward(site, [-0.31, -0.95]);
  if (north && north.len > 8) {
    for (const fraction of [0.19, 0.47, 0.8]) {
      archFace(north, north.len * fraction, 74.11, 0.94, 1.78, "glass", 0xd9d6c9, 0.112);
    }
    const w = north.len * 0.82;
    const at = north.at(w, 0, 0.117);
    beam("zinc", north.at(w, ground(at[0], at[2]) + 0.22, 0.117), north.at(w, 78.54, 0.117), 0.05, 0x989b94, true);
  }
  // Corners re-measured on the Savoie PCRS 5 cm (30 px/m crop): the west wall follows its shadow line
  // from (248.1, 62) to (252, 70) and runs on north to the corner at z = 58.9.
  const border = [
    [246.6, 58.9],
    [269.0, 53.3],
    [272.2, 63.3],
    [252.5, 71.0],
  ];
  // BGK_W6 / 8mpWlK0O (2024): the cemetery is a terrace at about 69.8 m closed by one wall of rubble
  // under a grey lime render with a light coping, higher on the lane side than on the road side.
  {
    const cx = border.reduce((s, p) => s + p[0], 0) / 4;
    const cz = border.reduce((s, p) => s + p[1], 0) / 4;
    // Level of the coping at a point of side s. Lane side (west, s = 3): near 70.9 m as projected from
    // 8mpWlK0O; the road side (north) shows about 1.6 m of wall in BGK_W6; never less than 0.6 m above
    // the graves. The coping follows the slope without a step, corners included.
    const lineAt = (s, t) => {
      const a = border[s];
      const b = border[(s + 1) % 4];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let ox = (b[1] - a[1]) / len;
      let oz = -(b[0] - a[0]) / len;
      if (((a[0] + b[0]) / 2 - cx) * ox + ((a[1] + b[1]) / 2 - cz) * oz < 0) {
        ox = -ox;
        oz = -oz;
      }
      const x = mix(a[0], b[0], t);
      const z = mix(a[1], b[1], t);
      const outside = ground(x + ox * 1.1, z + oz * 1.1);
      const inside = ground(x - ox * 1.2, z - oz * 1.2);
      return { x, z, len, low: Math.min(outside, ground(x, z), inside) - 0.2, high: Math.max(s === 3 ? Math.max(70.9, outside + 1.9) : outside + 1.6, inside + 0.6) };
    };
    // Straight copings from corner to corner, as in the photos: each corner takes the mean level of both
    // sides next to it.
    const corner = border.map((_, s) => [0.02, 0.12, 0.25].reduce((sum, t) => sum + lineAt(s, t).high + lineAt((s + 3) % 4, 1 - t).high, 0) / 6);
    const lime = color(0x9b9f9d);
    for (let s = 0; s < 4; s++) {
      const a = border[s];
      const b = border[(s + 1) % 4];
      const e = segment(a, b, 1);
      const back = segment(b, a, 1);
      const n = Math.max(4, Math.round(e.len / 1.2));
      const points = Array.from({ length: n + 1 }, (_, i) => lineAt(s, i / n));
      const top = points.map((_, i) => mix(corner[s], corner[(s + 1) % 4], i / n));
      for (let i = 0; i < n; i++) {
        for (const side of [-0.21, 0.21]) {
          // The outer faces meet at the corners; the inner ones stop short of the next wall.
          const middle = e.at(e.len / 2, 0, side);
          const spare = Math.hypot(middle[0] - cx, middle[2] - cz) > Math.hypot((a[0] + b[0]) / 2 - cx, (a[1] + b[1]) / 2 - cz) ? 0.21 : -0.21;
          const u0 = i === 0 ? -spare : (e.len * i) / n;
          const u1 = i === n - 1 ? e.len + spare : (e.len * (i + 1)) / n;
          if (side > 0) facadePanel(e, "aged", u0, u1, points[i].low, points[i + 1].low, top[i], top[i + 1], lime, side);
          else facadePanel(back, "aged", e.len - u1, e.len - u0, points[i + 1].low, points[i].low, top[i + 1], top[i], lime, -side);
        }
      }
      const level = (u) => {
        const k = Math.max(0, Math.min(n - 1e-6, (u / e.len) * n));
        return mix(top[Math.floor(k)], top[Math.floor(k) + 1], k % 1);
      };
      copingStones(e, -0.26, e.len + 0.2, level, 0, 0.52, 0x7f817b, 811 + s * 7);
    }
    // 8mpWlK0O: at the end of the lane wall two rendered pillars carry a black iron gate across the
    // lane down to the church door (pillar shadows on the PCRS at (251.7, 70.0) and (248.2, 71.5)).
    const p0 = [252.1, 70.35];
    const p1 = [248.2, 71.65];
    const gy = -Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    for (const [x, z] of [p0, p1]) {
      const y = ground(x, z);
      box("plaster", x, y + 1.0, z, 0.52, 2.0, 0.52, gy, 0xc3c1b9);
      box("plaster", x, y + 2.05, z, 0.62, 0.1, 0.62, gy, 0xd6d4cc);
    }
    const span = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) - 0.52;
    const bars = Math.round(span / 0.13);
    for (let k = 0; k <= bars; k++) {
      const t = (0.26 + (k * span) / bars) / (span + 0.52);
      const x = mix(p0[0], p1[0], t);
      const z = mix(p0[1], p1[1], t);
      const y = ground(x, z);
      box("iron", x, y + 0.82, z, 0.025, 1.5, 0.025, gy, 0x26292a);
    }
    for (const h of [0.18, 0.95, 1.52]) {
      const ya = ground(...p0) + h;
      const yb = ground(...p1) + h;
      const ux = p1[0] - p0[0];
      const uz = p1[1] - p0[1];
      const L = Math.hypot(ux, uz);
      beam("iron", [p0[0] + (ux / L) * 0.26, ya, p0[1] + (uz / L) * 0.26], [p1[0] - (ux / L) * 0.26, yb, p1[1] - (uz / L) * 0.26], 0.035, 0x26292a, true);
    }
    // PCRS + 8mpWlK0O: a galvanised tube handrail on the kerb between the lane and the grass strip, and a
    // timber post-and-rail fence along the edge of the path below it.
    const run = (a, b, step, post) => {
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
      for (let k = 0; k <= n; k++) {
        const x = mix(a[0], b[0], k / n);
        const z = mix(a[1], b[1], k / n);
        post(x, z, ground(x, z), k);
      }
    };
    let prev = null;
    run([244.5, 65.7], [247.6, 72.3], 1.6, (x, z, g) => {
      beam("iron", [x, g - 0.05, z], [x, g + 1.0, z], 0.045, 0x9aa09c, true);
      if (prev) for (const h of [0.98, 0.5]) beam("iron", [prev[0], prev[1] + h, prev[2]], [x, g + h, z], 0.04, 0x9aa09c, true);
      prev = [x, g, z];
    });
    prev = null;
    run([242.3, 64.3], [246.7, 76.3], 2.0, (x, z, g) => {
      box("timber", x, g + 0.45, z, 0.12, 1.0, 0.12, 0, 0x7a6249);
      if (prev) for (const h of [0.42, 0.85]) beam("timber", [prev[0], prev[1] + h, prev[2]], [x, g + h, z], 0.075, 0x86705a, true);
      prev = [x, g, z];
    });
  }
  for (let i = 0; i < 10; i++) {
    for (let j = 0; j < 2; j++) {
      const f = (i + 0.85) / 11;
      const t = j === 0 ? 0.29 : 0.73;
      const x = mix(mix(border[0][0], border[1][0], f), mix(border[3][0], border[2][0], f), t);
      const z = mix(mix(border[0][1], border[1][1], f), mix(border[3][1], border[2][1], f), t);
      const y = ground(x, z);
      box("stone", x, y + 0.08, z, 1.34, 0.18, 0.79, yaw, i % 4 ? 0xa9a49a : 0xc3b69e);
      box("stone", x + Math.sin(yaw) * 0.38, y + 0.4, z + Math.cos(yaw) * 0.38, 0.56, 0.73, 0.13, yaw, i % 3 ? 0x918c83 : 0xa59e91);
    }
  }
}
