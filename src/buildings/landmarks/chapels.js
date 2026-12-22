import { color, mix } from "../../core/utils.js";
import { archFace, ball, beam, bottomTri, box, facadePanel, faceToward, fixtureBox, groundPolygon, profile, sign, topTri } from "../primitives.js";
import { getBuildingContext } from "../context.js";

export function finishSaintJoseph(e, m, y, roofTop, ctx = null) {
  const { batches } = getBuildingContext(ctx);
  const cream = 0xf0ead8;
  fixtureBox(e, "stone", m, y + 0.05, 0.45, 1.85, 0.2, 0.94, 0xb0a592);
  fixtureBox(e, "stone", m, y + 0.16, 0.25, 1.61, 0.2, 0.74, 0xbcb19e);
  fixtureBox(e, "paint", m, y + 1.12, 0.058, 1.045, 1.96, 0.092, 0xb9afa0);
  for (let i = 0; i < 8; i++) {
    fixtureBox(e, "plaster", m, y + 0.245 + i * 0.237, 0.12, 0.976, 0.231, 0.05, i % 3 === 1 ? 0xcac2b1 : 0xc0b8a9);
    for (const u of [-0.41, 0.41]) fixtureBox(e, "iron", m + u, y + 0.245 + i * 0.237, 0.151, 0.012, 0.012, 0.01, 0x756b60);
  }
  fixtureBox(e, "iron", m + 0.25, y + 1.08, 0.216, 0.09, 0.04, 0.035, 0x59584b);
  archFace(e, m, y + 2.41, 0.98, 0.53, "glass", 0xd9d3c2, 0.1);
  for (const side of [-1, 1]) {
    beam("iron", e.at(m, y + 2.43, 0.13), e.at(m + side * 0.3, y + 2.74, 0.13), 0.023, 0x5b554a);
    fixtureBox(e, "stone", m + side * 1.43, y + 1.63, 0.047, 0.34, 0.64, 0.1, 0xd9d2be);
    fixtureBox(e, "paint", m + side * 1.43, y + 1.64, 0.109, 0.255, 0.5, 0.029, 0x353632);
    fixtureBox(e, "iron", m + side * 1.43, y + 1.59, 0.133, 0.258, 0.022, 0.021, 0x474845);
  }
  fixtureBox(e, "iron", m - 1.02, y + 1.65, 0.075, 0.134, 0.248, 0.03, 0x777871);
  fixtureBox(e, "timber", m + 1.95, y + 1.26, 0.09, 0.3, 0.36, 0.155, 0xa38b68);
  fixtureBox(e, "glass", m + 1.95, y + 1.26, 0.18, 0.215, 0.255, 0.028, 0x96a0a0);
  fixtureBox(e, "timber", m, y + 2.23, 0.13, 0.67, 0.15, 0.048, 0x8b6045);
  sign(e, m, y + 2.23, 0.157, 0.65, 0.128, (ctx2d, W, H) => {
    ctx2d.fillStyle = "#825c42";
    ctx2d.fillRect(0, 0, W, H);
    ctx2d.fillStyle = "#f3e6c9";
    ctx2d.textAlign = "center";
    ctx2d.textBaseline = "middle";
    ctx2d.font = "600 139px Georgia";
    ctx2d.fillText("ST·JOSEPH", W / 2, H * 0.52, W * 0.92);
  });

  // The surveyed forecourt uses the same terrain surface mask as the village roads.
  fixtureBox(e, "paint", m, y + 3.39, 0.14, 0.4, 0.72, 0.065, 0x8b8172);
  // Painted statue of St Joseph in the gable niche (RhUU0z, okPx8e): robed figure, brown mantle,
  // pale face, about 0.6 m tall.
  const [sx, sy, sz] = e.at(m, y + 3.37, 0.2);
  profile(
    sx,
    sy - 0.33,
    sz,
    [
      [0.105, 0],
      [0.118, 0.05],
      [0.104, 0.22],
      [0.088, 0.36],
      [0.098, 0.43],
      [0.072, 0.49],
      [0.035, 0.52],
    ],
    0,
    "paint",
    0x7d6248,
    12
  );
  ball("paint", sx, sy + 0.25, sz, 0.052, 0.064, 0.052, 0, 0xd8bfa3);
  ball("paint", sx, sy + 0.29, sz - 0.01, 0.056, 0.04, 0.054, 0, 0x5a4632);
  const roofPoint = (w, v, h) => e.at(w, h, -v);
  const ridge = roofTop + 0.115;
  const height = (w, v) => ridge - Math.max(0, m - w) * 0.58 - Math.max(0, w - m) * 0.55 - 0.018 * v;
  const near = -0.67;
  const far = 5.83;
  const left = -0.61;
  const right = e.len + 0.66;
  for (const [a, b] of [
    [left, m],
    [m, right],
  ]) {
    const point = (w, v) => roofPoint(w, v, height(w, v));
    const p = point(a, near);
    const q = point(b, near);
    const r = point(b, far);
    const t = point(a, far);
    const shade = color(0xb88b6c);
    topTri(batches.rustedZinc, p, q, r, shade, [
      [0, 0],
      [1, 0],
      [1, 3],
    ]);
    topTri(batches.rustedZinc, p, r, t, shade, [
      [0, 0],
      [1, 3],
      [0, 3],
    ]);
    const under = (w, v) => roofPoint(w, v, height(w, v) - 0.105);
    const u = under(a, near);
    const v = under(b, near);
    const w = under(b, far);
    const x = under(a, far);
    const soffit = color(0x7b6253);
    bottomTri(batches.timber, u, v, w, soffit, [[0, 0], [1, 0], [1, 3]]);
    bottomTri(batches.timber, u, w, x, soffit, [[0, 0], [1, 3], [0, 3]]);
    beam("zinc", p, q, 0.105, 0xb5bcb8, false, 0.091);
    beam("timber", under(a, near), under(b, near), 0.076, 0x745747, false, 0.15);
    for (let j = 1; j < 6; j++) {
      const wj = mix(a, b, j / 6);
      beam("timber", under(wj, near + 0.04), under(wj, 0.45), 0.105, 0x815c45);
    }
  }
  beam("zinc", roofPoint(m, near, ridge + 0.018), roofPoint(m, far, height(m, far) + 0.018), 0.095, 0x9fa7a4);
  const bell = height(m, 0.48) - 0.21;
  const bellW = 0.83;
  const front = -0.27;
  const back = -0.91;
  const open = 0.41;
  const base = 0.38;
  fixtureBox(e, "plaster", m, bell + base / 2, front - 0.32, bellW, base, 0.69, cream);
  for (const side of [-1, 1]) {
    fixtureBox(e, "plaster", m + side * (bellW + open) * 0.25, bell + 0.71, front - 0.32, (bellW - open) * 0.5, 0.72, 0.69, cream);
  }
  fixtureBox(e, "plaster", m, bell + 0.71, back + 0.047, open, 0.72, 0.096, cream);
  fixtureBox(e, "plaster", m, bell + 1.15, front - 0.32, 0.96, 0.19, 0.74, cream);
  const q = e.at(m, bell + 0.5, front - 0.16);
  profile(
    q[0],
    q[1],
    q[2],
    [
      [0, 0.25],
      [0.055, 0.24],
      [0.08, 0.16],
      [0.115, 0.08],
      [0.14, 0.04],
      [0.142, 0],
      [0.162, 0],
      [0.165, 0.043],
      [0.139, 0.079],
      [0.105, 0.166],
      [0.084, 0.258],
      [0.064, 0.299],
      [0, 0.299],
    ],
    0,
    "iron",
    0x756251,
    18
  );
  ball("iron", q[0], q[1] - 0.012, q[2], 0.029, 0.055, 0.026, 0, 0x52483e);
  beam("iron", e.at(m, bell + 0.78, front - 0.16), e.at(m, bell + 1.1, front - 0.16), 0.032, 0x4d443d, true);
  const peak = bell + 1.58;
  const eaves = bell + 1.23;
  facadePanel(e, "plaster", m - 0.44, m, eaves, eaves, eaves, peak - 0.043, color(cream), front - 0.012);
  facadePanel(e, "plaster", m, m + 0.44, eaves, eaves, peak - 0.043, eaves, color(cream), front - 0.012);
  for (const [a, b] of [
    [-0.54, 0],
    [0, 0.54],
  ]) {
    const h = (w) => mix(peak, eaves, Math.abs(w) / 0.54);
    const p = e.at(m + a, h(a), back - 0.11);
    const qb = e.at(m + b, h(b), back - 0.11);
    const r = e.at(m + b, h(b), front + 0.12);
    const t = e.at(m + a, h(a), front + 0.12);
    const tint = color(0xb88b6c);
    topTri(batches.rustedZinc, p, qb, r, tint, [
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
    topTri(batches.rustedZinc, p, r, t, tint, [
      [0, 0],
      [1, 1],
      [0, 1],
    ]);
    const drop = ([x, y, z]) => [x, y - 0.05, z];
    const under = tint.clone().multiplyScalar(0.84);
    bottomTri(batches.rustedZinc, drop(p), drop(qb), drop(r), under, [
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
    bottomTri(batches.rustedZinc, drop(p), drop(r), drop(t), under, [
      [0, 0],
      [1, 1],
      [0, 1],
    ]);
    for (const [u, v] of [[p, qb], [qb, r], [r, t], [t, p]]) {
      batches.rustedZinc.quad(v, u, drop(u), drop(v), under);
    }
    beam("zinc", t, r, 0.059, 0x9ba29d);
  }
}

export function addChapels(p, hamlet, ctx = null) {
  const { batches, ground } = getBuildingContext(ctx);
  if (p) {
    const e = faceToward(p, [0.453, 0.892]);
    const mid = e.len * 0.51;
    const point = e.at(mid, 0, 0.18);
    const y = ground(point[0], point[2]) + 0.07;
    fixtureBox(e, "timber", mid, y + 0.98, 0.13, 0.86, 1.92, 0.11, 0x98755d);
    fixtureBox(e, "stone", mid, y + 0.023, 0.27, 1.06, 0.075, 0.44, 0xc8baa7);
    for (const side of [-1, 1]) {
      const w = mid + side * 0.9;
      fixtureBox(e, "stone", w, y + 1.15, 0.065, 0.53, 0.7, 0.14, 0xd4a990);
      fixtureBox(e, "glass", w, y + 1.17, 0.143, 0.39, 0.55, 0.038, 0x424445);
      fixtureBox(e, "timber", w, y + 0.145, 0.48, 0.47, 0.21, 0.33, 0x83644b);
      for (let j = 0; j < 5; j++) {
        const q = e.at(w - 0.18 + j * 0.09, y + 0.31, 0.46);
        ball("paint", ...q, 0.084, 0.078, 0.068, 0, j % 2 ? 0xbd3035 : 0xe35753);
      }
    }
    archFace(e, mid, y + 2.15, 0.34, 0.65, "timber", 0xc49e8a, 0.13);
    for (const h of [y + 2.62, y + 2.71]) beam("paint", e.at(0.04, h, 0.084), e.at(e.len - 0.04, h, 0.084), 0.022, 0xa06d5c);
    for (const side of [-1, 1]) {
      beam("paint", e.at(mid, y + 3.36, 0.08), e.at(mid + side * (e.len * 0.5 - 0.06), y + 2.7, 0.08), 0.034, 0xa06d5c);
    }
    const gravel = [e.at(0.02, 0, 0.11), e.at(e.len - 0.02, 0, 0.11), e.at(e.len + 0.59, 0, 2.28), e.at(-0.77, 0, 2.06)].map(([x, , z]) => [x, z]);
    groundPolygon(gravel, batches.stone, color(0xc2bdb1), 0.024);
    const marker = e.at(0.06, 0, 1.43);
    const markerY = ground(marker[0], marker[2]);
    box("timber", marker[0], markerY + 0.66, marker[2], 0.093, 1.31, 0.1, e.yaw, 0x7d6146);
    box("timber", marker[0], markerY + 1.1, marker[2], 0.52, 0.15, 0.052, e.yaw, 0x8e745b);
  }
  if (hamlet) {
    const e = faceToward(hamlet, [0.21, 0.98]);
    const m = e.len * 0.409;
    const pos = e.at(m, 0, 0.13);
    const y = ground(pos[0], pos[2]);
    finishSaintJoseph(e, m, y, hamlet.roofTop, ctx);
  }
}
