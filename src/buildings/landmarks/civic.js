import * as T from "three";
import { clamp, color, mix } from "../../core/utils.js";
import {
  archFace,
  ball,
  beam,
  benchAt,
  bottomTri,
  box,
  facadePanel,
  fitWallTop,
  fittedBalcony,
  fixtureBox,
  groundPolygon,
  gutterEdge,
  roofSurface,
  segment,
  signedArea,
  surveyWalls,
  textSign,
  topTri,
  windowFrame,
} from "../primitives.js";
import { getBuildingContext } from "../context.js";

export const civicParts = new Set([
  "BATIMENT0000000216583908",
  "BATIMENT0000002008963814",
  "BATIMENT0000000216583907",
  "BATIMENT0000000295082975",
]);

export function addCivicCampus(ctx = null) {
  const { geo, batches, ground } = getBuildingContext(ctx);
  const survey = geo.civicSurvey;
  const [ox, oz] = survey.origin;
  const [ax, az] = survey.axis;
  const [bx, bz] = survey.depth;
  const at = (u, v) => [ox + ax * u + bx * v, oz + az * u + bz * v];
  const local = (x, z) => [(x - ox) * ax + (z - oz) * az, (x - ox) * bx + (z - oz) * bz];
  const [h, v, u0, u1, sl, sr, sw, se] = survey.hip;
  const planes = [
    [0, sl, h - sl * v],
    [0, -sr, h + sr * v],
    [sw, 0, h - sw * u0],
    [-se, 0, h + se * u1],
  ];
  const height = (x, z) => {
    const [u, vv] = local(x, z);
    return Math.min(...planes.map(([a, b, c]) => a * u + b * vv + c));
  };
  const house = [
    [-0.5, 0.42],
    [12.79, 0.47],
    [12.76, 8.81],
    [-0.45, 8.79],
  ].map((q) => at(...q));
  // LqfyHs / n21lfl (2024): deep eaves, about 0.8 m, with a dark boarded soffit and a thick fascia.
  const outside = [
    [-1.3, -0.42],
    [13.55, -0.41],
    [13.53, 9.62],
    [-1.23, 9.59],
  ];
  // Street View LqfyHs / n21lfl (2024): salmon roughcast, smooth light grey surrounds and door arch.
  const wallEdges = surveyWalls(house, (x, z) => height(x, z) - 0.095, "plaster", color(0xffcfae), 52.53);
  const front = wallEdges[0];
  const east = wallEdges[1];
  const south = wallEdges[2];
  fitWallTop(front, "plaster", (x, z) => height(x, z) - 0.084, color(0xedc39d), 52.5, 0.011);
  for (const [i, P] of planes.entries()) {
    let polygon = outside;
    for (const [j, Q] of planes.entries()) {
      if (i === j) continue;
      const difference = ([u, vv]) => (Q[0] - P[0]) * u + (Q[1] - P[1]) * vv + Q[2] - P[2];
      const clipped = [];
      for (let k = 0; k < polygon.length; k++) {
        const a = polygon[k];
        const b = polygon[(k + 1) % polygon.length];
        const d = difference(a);
        const e = difference(b);
        if (d >= 0) clipped.push(a);
        if (d >= 0 !== e >= 0) {
          const t = d / (d - e);
          clipped.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]);
        }
      }
      polygon = clipped;
    }
    if (polygon.length >= 3) {
      const pts = polygon.map((q) => at(...q));
      roofSurface(pts, height, "zinc", color(0xa2a5a4));
      // Boarded soffit under the whole roof (seen from below between the wall and the fascia).
      const idx = T.ShapeUtils.triangulateShape(
        pts.map((p) => new T.Vector2(...p)),
        []
      );
      const under = ([x, z]) => [x, height(x, z) - 0.16, z];
      const soffit = color(0x5b3d2a);
      for (const [a, b, c] of idx) {
        const A = under(pts[a]);
        const B = under(pts[b]);
        const C = under(pts[c]);
        const uv = [
          [A[0] * 0.5, A[2] * 0.5],
          [B[0] * 0.5, B[2] * 0.5],
          [C[0] * 0.5, C[2] * 0.5],
        ];
        bottomTri(batches.timber, A, B, C, soffit, uv);
      }
    }
  }
  const eaves = outside.map((q) => at(...q));
  const [rcx, rcz] = at(6.1, 4.6);
  const fascia = color(0x4f3524);
  for (let i = 0; i < eaves.length; i++) {
    const a = eaves[i];
    const b = eaves[(i + 1) % eaves.length];
    // Fascia board along the eave, subdivided so it tracks the gable/hip ridge peaks and wraps cleanly.
    let edge = segment(a, b, 1);
    const mid = edge.at(edge.len * 0.5, 0);
    if ((mid[0] - rcx) * edge.normal[0] + (mid[2] - rcz) * edge.normal[1] < 0) edge = segment(b, a, 1);
    const edgeIn = segment(edge.b, edge.a, 1);
    const n = Math.max(4, Math.ceil(edge.len / 0.5));
    for (let j = 0; j < n; j++) {
      const u0 = (edge.len * j) / n;
      const u1 = (edge.len * (j + 1)) / n;
      const p0 = edge.at(u0, 0);
      const p1 = edge.at(u1, 0);
      const h0 = height(p0[0], p0[2]);
      const h1 = height(p1[0], p1[2]);
      facadePanel(edge, "timber", u0, u1, h0 - 0.22, h1 - 0.22, h0 + 0.015, h1 + 0.015, fascia, 0);
      facadePanel(edgeIn, "timber", edge.len - u1, edge.len - u0, h1 - 0.22, h0 - 0.22, h1 - 0.02, h0 - 0.02, fascia, 0.03);
    }
  }
  const threshold = front.at(front.len * 0.163, 0, 0.31);
  const floor = ground(threshold[0], threshold[2]) + 0.115;
  const door = front.len * 0.163;
  const width = 1.44;
  const spring = floor + 1.86;
  archFace(front, door, floor, width, 2.57, "glass", 0xe2e3de, 0.145, "plaster");
  for (const dx of [-0.69, 0, 0.69]) fixtureBox(front, "timber", door + dx, floor + 0.926, 0.19, 0.07, 1.85, 0.069, 0x765443);
  fixtureBox(front, "timber", door, spring, 0.192, 1.46, 0.097, 0.069, 0x7e5b43);
  for (let i = 1; i < 8; i++) {
    const a = (Math.PI * i) / 8;
    beam("timber", front.at(door, spring, 0.213), front.at(door + 0.697 * Math.cos(a), spring + 0.697 * Math.sin(a), 0.213), 0.024, 0x8e6c53);
  }
  for (const q of [-0.34, 0.34]) fixtureBox(front, "timber", door + q, floor + 0.36, 0.218, 0.61, 0.61, 0.061, 0x71513b);
  fixtureBox(front, "iron", door + 0.105, floor + 1.015, 0.252, 0.03, 0.15, 0.046, 0xc4bfab);
  fixtureBox(front, "stone", door, floor - 0.06, 0.39, 1.72, 0.151, 0.7, 0x898985);
  textSign(front, door, floor + 2.88, 0.16, 1.47, 0.22, "MAIRIE", "#344a71", "#9c6f51");
  textSign(front, door, spring - 0.095, 0.245, 0.18, 0.11, "50", "#f0e7d4", "#624638");
  const shutter = color(0x714638);
  for (const frac of [0.148, 0.378, 0.612, 0.85]) {
    const pos = front.len * frac;
    const y = floor + 4.18;
    fixtureBox(front, "plaster", pos, y, 0.06, 1.121, 1.73, 0.136, 0xe4e6e2);
    fixtureBox(front, "timber", pos, y, 0.136, 0.956, 1.556, 0.085, 0x674f43);
    fixtureBox(front, "homeGlass", pos, y, 0.186, 0.831, 1.421, 0.024, 0xa6b6c1);
    fixtureBox(front, "timber", pos, y, 0.203, 0.058, 1.42, 0.052, 0x7e6050);
    fixtureBox(front, "timber", pos, y + 0.22, 0.203, 0.83, 0.055, 0.052, 0x7e6050);
    for (const side of [-1, 1]) {
      const u = pos + side * 0.779;
      fixtureBox(front, "timber", u, y, 0.089, 0.498, 1.626, 0.093, shutter);
      for (let j = 0; j < 18; j++) {
        const hh = y - 0.665 + j * 0.078;
        fixtureBox(front, "timber", u, hh, 0.146, 0.443, 0.026, 0.035, j % 2 ? 0x805c4c : 0x67483c);
      }
      for (const d of [-0.221, 0.221]) fixtureBox(front, "timber", u + d, y, 0.153, 0.035, 1.55, 0.038, 0x7c5646);
    }
    fixtureBox(front, "plaster", pos, y - 0.81, 0.158, 1.38, 0.11, 0.263, 0xdfe1dc);
    const a = front.at(pos - 0.49, y - 0.54, 0.245);
    const b = front.at(pos + 0.49, y - 0.54, 0.245);
    beam("iron", a, b, 0.026, 0x514f49);
    for (let j = 0; j < 7; j++) {
      const q = pos - 0.44 + j * 0.145;
      beam("iron", front.at(q, y - 0.78, 0.25), front.at(q, y - 0.54, 0.25), 0.016, 0x514f49);
    }
  }
  for (const [f, isGlass] of [
    [0.418, false],
    [0.665, true],
  ]) {
    const w = front.len * f;
    fixtureBox(front, "plaster", w, floor + 1.13, 0.074, 1.35, 1.91, 0.121, 0xdcdfdb);
    fixtureBox(front, isGlass ? "glass" : "paint", w, floor + 1.15, 0.143, 1.11, 1.66, 0.039, isGlass ? 0x6a7a81 : 0xa9adaa);
    if (isGlass) fixtureBox(front, "timber", w, floor + 1.15, 0.176, 0.054, 1.65, 0.059, 0x6e5344);
    fixtureBox(front, "plaster", w, floor + 0.244, 0.169, 1.43, 0.115, 0.28, 0xd8dad5);
  }
  const plaque = front.len * 0.532;
  archFace(front, plaque, floor + 1.68, 0.62, 1.05, "paint", 0xe0e1dc, 0.101, "plaster");
  textSign(front, plaque, floor + 2.18, 0.197, 0.5, 0.48, "1914–1918", "#62665f", "#e6e5d8");
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI) / 6;
    const p = front.at(plaque + 0.122 * Math.cos(a), floor + 2.47 + 0.13 * Math.sin(a), 0.204);
    ball("paint", ...p, 0.023, 0.042, 0.019, a, 0x596052);
  }
  fixtureBox(front, "plaster", plaque, floor + 1.6, 0.245, 0.87, 0.18, 0.32, 0xd2d4cf);
  for (const f of [0.25, 0.309, 0.77, 0.837]) {
    fixtureBox(front, "paint", front.len * f, floor + 1.26, 0.108, 0.67, 0.68, 0.11, 0xb0b6af);
    fixtureBox(front, "paint", front.len * f, floor + 1.26, 0.175, 0.59, 0.6, 0.022, 0xe4e4d7);
  }
  const mast = front.at(door + 0.26, floor + 3.96, 0.16);
  const tip = front.at(door + 0.26, floor + 4.15, 0.82);
  beam("iron", mast, tip, 0.026, 0x757676, true);
  for (const [i, c] of [0x264779, 0xe5e7df, 0x963c3f].entries()) {
    fixtureBox(front, "paint", door + 0.06 + i * 0.125, floor + 3.66, 0.61, 0.125, 0.51, 0.025, c);
  }
  fitWallTop(east, "plaster", (x, z) => height(x, z) - 0.083, color(0xffcfae), 52.53, 0.012);
  for (const [u, ww, hh] of [
    [east.len * 0.21, 0.91, 1.15],
    [east.len * 0.6, 0.45, 0.54],
  ]) {
    const y = floor + 4.51;
    fixtureBox(east, "stone", u, y, 0.076, ww + 0.21, hh + 0.23, 0.14, 0xc5cac4);
    fixtureBox(east, "timber", u, y, 0.144, ww, hh, 0.056, 0x695145);
    fixtureBox(east, "glass", u, y, 0.18, ww - 0.126, hh - 0.14, 0.027, 0x626f72);
    if (ww > 0.6) fixtureBox(east, "timber", u, y, 0.202, 0.058, hh - 0.1, 0.038, 0x695043);
  }
  const down = () => {
    const a = east.at(east.len - 0.29, 0, 0.13);
    return [a[0], a[2]];
  };
  const dp = down();
  beam("zinc", east.at(east.len - 0.29, ground(...dp) + 0.17, 0.13), east.at(east.len - 0.29, height(...dp) - 0.2, 0.13), 0.063, 0x8d9691, true);
  fitWallTop(south, "plaster", (x, z) => height(x, z) - 0.083, color(0xf0e7d7), 52.53, 0.01);
  for (let i = 0; i < 4; i++) {
    const u = south.len * (0.137 + i * 0.244);
    fixtureBox(south, "stone", u, 61.04, 0.082, 1.03, 1.32, 0.11, 0xc8c9c0);
    windowFrame(south, u, 61.06, 0.82, 1.09, color(i % 3 === 0 ? 0xa57152 : 0x8a694f), true);
  }
  fittedBalcony(south, south.len * 0.49, 60.37, south.len * 0.91, 0.66, 0xa67d59);
  for (const f of [0.31, 0.68]) {
    const u = south.len * f;
    const p = south.at(u, 0, 0.12);
    if (57.14 > ground(p[0], p[2])) windowFrame(south, u, 57.46, 0.58, 0.59, color(0x827970), false);
  }
  const [sx, sz, px, pz, sy] = survey.schoolRoof;
  const wingHeight = (x, z) => sy + px * (x - sx) + pz * (z - sz);
  const school = [
    [-36.55, 9.06],
    [-25.32, 6.58],
    [-22.22, 20.96],
    [-33.97, 23.56],
  ];
  const eave = [
    [-36.93, 8.8],
    [-25.29, 6.14],
    [-22.03, 21.28],
    [-34.13, 23.95],
  ];
  const wing = surveyWalls(school, (x, z) => wingHeight(x, z) - 0.117, "plaster", color(0xc9bcab), 51.91);
  roofSurface(eave, wingHeight, "zinc", color(0xa4a8a9));
  roofSurface(eave, (x, z) => wingHeight(x, z) - 0.117, "timber", color(0x5b3d2a), true);
  for (let i = 0; i < eave.length; i++) gutterEdge(eave[i], eave[(i + 1) % eave.length], wingHeight);
  const windows = wing[2];
  const sFloor = 55.73;
  facadePanel(windows, "timber", 0.16, windows.len - 0.11, sFloor + 0.44, sFloor + 0.44, sFloor + 2.58, sFloor + 2.58, color(0xae8055), 0.079);
  facadePanel(windows, "zinc", 0.13, windows.len - 0.1, sFloor + 0.02, sFloor + 0.02, sFloor + 0.5, sFloor + 0.5, color(0xa1a7a6), 0.084);
  for (let i = 0; i < 5; i++) {
    const lo = 0.49 + (i * (windows.len - 0.93)) / 5;
    const hi = lo + (windows.len - 0.93) / 5 - 0.15;
    facadePanel(windows, "glass", lo, hi, sFloor + 0.68, sFloor + 0.68, sFloor + 2.49, sFloor + 2.49, color(0x576971), 0.135);
    for (const off of [lo - 0.05, hi + 0.02]) fixtureBox(windows, "timber", off, sFloor + 1.6, 0.152, 0.075, 1.9, 0.076, 0x8b684b);
    fixtureBox(windows, "timber", (lo + hi) / 2, sFloor + 1.48, 0.154, hi - lo, 0.056, 0.073, 0x8d6b4f);
  }
  const galleryY = sFloor + 0.105;
  const galleryDepth = 0.97;
  const edge0 = 0.16;
  const edge1 = windows.len - 0.11;
  fixtureBox(windows, "timber", (edge0 + edge1) * 0.5, galleryY - 0.105, galleryDepth * 0.48, edge1 - edge0, 0.201, galleryDepth, 0x967358);
  for (let i = 0; i < 8; i++) {
    const a = mix(edge0, edge1, i / 8);
    const b = mix(edge0, edge1, (i + 1) / 8);
    const depth = galleryDepth - 0.055;
    facadePanel(windows, "glass", a + 0.065, b - 0.065, galleryY + 0.1, galleryY + 0.1, galleryY + 0.84, galleryY + 0.84, color(0x718389), depth);
    fixtureBox(windows, "timber", a, galleryY + 0.5, depth, 0.063, 0.96, 0.071, 0x946a4b);
  }
  fixtureBox(windows, "timber", edge1, galleryY + 0.5, galleryDepth - 0.055, 0.07, 0.96, 0.073, 0x946a4b);
  for (const hh of [0.067, 0.93]) {
    beam("timber", windows.at(edge0, galleryY + hh, galleryDepth), windows.at(edge1, galleryY + hh, galleryDepth), 0.057, 0x99765a);
  }
  for (const u of [1.11, 4.6, 8.02]) {
    if (u >= edge1 - 0.17) continue;
    const [x, , z] = windows.at(u, 0, galleryDepth * 0.75);
    beam("timber", [x, ground(x, z) - 0.13, z], [x, galleryY - 0.19, z], 0.143, 0x8c674b);
  }
  const side = wing[3];
  const back = wing[0];
  {
    // Street frontage of the wing (Street View n21lflZk, 2024, columns projected on the wall): red-brown
    // boards over a corrugated skirt, a 3.5 m corrugated sliding door, a small window, the notice board,
    // a wall cupboard and the picket fence along the parking.
    const L = back.len;
    const base = 55.42;
    const top = (u) => wingHeight(...[back.at(u, 0, 0)].map((p) => [p[0], p[2]])[0]) - 0.14;
    const boards = color(0x8a4f33);
    for (const [a, b, lo] of [
      [0.1, 4.75, 56.2],
      [8.3, L - 0.3, base],
    ]) {
      const n = Math.ceil((b - a) / 1.2);
      for (let k = 0; k < n; k++) {
        const p = a + ((b - a) * k) / n;
        const q = a + ((b - a) * (k + 1)) / n;
        facadePanel(back, "timber", p, q, lo, lo, top(p), top(q), boards, 0.03);
      }
    }
    facadePanel(back, "timber", 4.75, 8.3, 58.25, 58.25, top(4.75), top(8.3), boards, 0.03);
    facadePanel(back, "zinc", 0.1, 4.75, base, base, 56.2, 56.2, color(0xa6acab), 0.05);
    fixtureBox(back, "zinc", 6.52, (base + 58.25) / 2, 0.09, 3.55, 58.25 - base, 0.06, 0xb3b8b6);
    for (let k = 0; k <= 24; k++) fixtureBox(back, "zinc", 4.75 + (3.55 * k) / 24, (base + 58.25) / 2, 0.125, 0.035, 58.25 - base, 0.02, 0x8f9694);
    beam("iron", back.at(4.6, 58.32, 0.16), back.at(10.2, 58.32, 0.16), 0.04, 0x4b4e4c);
    windowFrame(back, 3.65, 57.45, 0.55, 1.0, color(0x3f3a35), false);
    fixtureBox(back, "paint", 2.4, 57.0, 0.07, 0.82, 0.56, 0.04, 0xe7d9a9);
    fixtureBox(back, "timber", 9.4, 57.3, 0.12, 0.46, 0.62, 0.2, 0x7a5a3f);
    fixtureBox(back, "iron", 2.85, 58.1, 0.1, 0.22, 0.1, 0.12, 0x2f3130);
    for (let k = 0; k <= 70; k++) {
      const u = 0.5 + ((L - 0.6) * k) / 70;
      const [x, , z] = back.at(u, 0, 1.45);
      const g = ground(x, z);
      box("timber", x, g + 0.5 + (k % 2) * 0.04, z, 0.09, 1.0 + (k % 2) * 0.08, 0.025, back.yaw, 0x8c8172);
    }
    for (const hh of [0.3, 0.8]) {
      beam(
        "timber",
        back.at(0.5, ground(...[back.at(0.5, 0, 1.47)].map((p) => [p[0], p[2]])[0]) + hh, 1.47),
        back.at(L - 0.1, ground(...[back.at(L - 0.1, 0, 1.47)].map((p) => [p[0], p[2]])[0]) + hh, 1.47),
        0.04,
        0x7a6f60
      );
    }
  }
  for (const e of [side]) {
    for (let i = 1; i <= 3; i++) {
      const u = (e.len * i) / 4;
      for (const yy of [53.92, 56.86]) {
        const pos = e.at(u, 0, 0.19);
        if (yy - 0.55 < ground(pos[0], pos[2])) continue;
        windowFrame(e, u, yy, 1.02, 1.25, color(0x6f574a), yy > 55);
      }
    }
  }
  const rear = [
    [-24.2, 15.15],
    [-11.02, 12.48],
    [-9.55, 17.89],
    [-22.61, 21.18],
  ];
  const roofLow = (x, z) => 55.43 + 0.009 * (z - 15);
  const lower = surveyWalls(rear, roofLow, "plaster", color(0xd8caba), 51.78);
  roofSurface(rear, roofLow, "asphalt", color(0xb3b1a5));
  for (let i = 0; i < 3; i++) {
    const e = lower[i];
    const a = e.at(0, 0, 0.044);
    const b = e.at(e.len, 0, 0.044);
    const yA = roofLow(a[0], a[2]);
    const yB = roofLow(b[0], b[2]);
    beam("iron", e.at(0, yA + 0.86, 0.04), e.at(e.len, yB + 0.86, 0.04), 0.041, 0x5b5951, true);
    const n = Math.ceil(e.len / (i === 2 ? 1.54 : 0.66));
    const rail = (f, hh) => e.at(f * e.len, mix(yA, yB, f) + hh, 0.045);
    for (let j = 0; j <= n; j++) {
      const t = j / n;
      beam("iron", rail(t, 0), rail(t, 0.87), 0.036, 0x666159, true);
      if (i === 2 && j < n) {
        const u = (j + 1) / n;
        for (const hh of [0.1, 0.84]) beam("timber", rail(t, hh), rail(u, hh), 0.04, 0x6e5d4b);
        for (let k = -2; k < 4; k++) {
          const aa = clamp(k / 4);
          const bb = clamp((k + 3) / 4);
          if (bb - aa < 0.04) continue;
          const h0 = 0.12 + (aa * 4 - k) * 0.23;
          const h1 = 0.12 + (bb * 4 - k) * 0.23;
          beam("timber", rail(mix(t, u, aa), h0), rail(mix(t, u, bb), h1), 0.03, 0x756452);
          beam("timber", rail(mix(t, u, aa), 0.92 - h0), rail(mix(t, u, bb), 0.92 - h1), 0.03, 0x756452);
        }
      }
    }
  }
}

export function addVillageHall(ctx = null) {
  const { geo, batches, ground } = getBuildingContext(ctx);
  const [ox, oz, a, b, h] = geo.civicSurvey.hallRoof;
  const height = (x, z) => h + a * (x - ox) + b * (z - oz);
  const body = [
    [253.75, 20.6],
    [268.62, 22.94],
    [277.41, 40.47],
    [265.08, 45.51],
  ];
  const roof = [
    [251.99, 19.78],
    [269.41, 22.16],
    [278.69, 40.63],
    [264.76, 46.54],
  ];
  const rim = (x, z) => height(x, z) + 0.076;
  const o = Math.sign(signedArea(body));
  const edges = body.map((p, i) => segment(p, body[(i + 1) % body.length], o));
  const floor = 71.1;
  roofSurface(roof, rim, "sedum", color(0xc2ab80));
  roofSurface(roof, (x, z) => rim(x, z) - 0.32, "paint", color(0xd3d4cb), true);
  for (let i = 0; i < roof.length; i++) {
    const p = roof[i];
    const q = roof[(i + 1) % roof.length];
    const p0 = rim(...p);
    const q0 = rim(...q);
    const edge = segment(p, q, o);
    facadePanel(edge, "paint", 0, edge.len, p0 - 0.33, q0 - 0.33, p0 + 0.025, q0 + 0.025, color(0xe5e8e1), 0.028);
    beam("zinc", edge.at(0, p0 + 0.031), edge.at(edge.len, q0 + 0.031), 0.052, 0xb6bdbb);
  }
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i];
    const t0 = height(...e.a) - 0.27;
    const t1 = height(...e.b) - 0.27;
    const top = (w) => mix(t0, t1, w / e.len);
    if (i === 0) {
      const left = 0.64;
      const right = e.len * 0.56;
      const soffit = (w) => top(w) - 0.48;
      facadePanel(e, "plaster", 0, left, floor - 0.67, floor - 0.56, t0, top(left), color(0xbdbfb8));
      facadePanel(e, "plaster", right, e.len, floor - 0.46, ground(...e.b) - 0.26, top(right), t1, color(0xbdbfb8));
      facadePanel(e, "plaster", left, right, soffit(left), soffit(right), top(left), top(right), color(0xcbd0c9));
      const recessed = (w, y) => e.at(w, y, -0.78);
      const pa = recessed(left, 0);
      const pb = recessed(right, 0);
      const entry = segment([pa[0], pa[2]], [pb[0], pb[2]], o);
      facadePanel(entry, "glass", 0, entry.len, floor + 0.21, floor + 0.21, soffit(left) - 0.09, soffit(right) - 0.09, color(0x66736f));
      for (const [u, dir] of [[left, -o], [right, o]]) {
        const ra = e.at(u, 0, 0), rb = e.at(u, 0, -0.78);
        const rw = segment([ra[0], ra[2]], [rb[0], rb[2]], dir);
        facadePanel(rw, "plaster", 0, rw.len, floor - 0.5, floor - 0.5, soffit(u), soffit(u), color(0xbdbfb8));
      }
      const s0 = e.at(left, soffit(left), 0), s1 = e.at(right, soffit(right), 0);
      const s2 = e.at(right, soffit(right), -0.78), s3 = e.at(left, soffit(left), -0.78);
      bottomTri(batches.plaster, s0, s1, s2, color(0xbdbfb8), [[0, 0], [1, 0], [1, 1]]);
      bottomTri(batches.plaster, s0, s2, s3, color(0xbdbfb8), [[0, 0], [1, 1], [0, 1]]);
      for (let j = 0; j <= 5; j++) {
        const u = (entry.len * j) / 5;
        const head = mix(soffit(left), soffit(right), j / 5);
        fixtureBox(entry, "timber", u, (head + floor) * 0.5, 0.051, 0.08, head - floor, 0.09, 0xb08b69);
      }
      for (const hh of [floor + 0.24, floor + 1.38]) beam("timber", entry.at(0, hh, 0.041), entry.at(entry.len, hh, 0.041), 0.075, 0xb08b69);
      for (const [f, lean] of [
        [0.28, -0.13],
        [0.42, 0.13],
      ]) {
        const u = mix(left, right, f);
        const [x, , z] = e.at(u, 0, -0.11);
        beam("iron", [x, floor + 0.05, z], e.at(u + lean, soffit(u) + 0.015, -0.08), 0.1, 0x737b77, true);
      }
      const p = e.at(right + 0.13, 0, 0.13);
      const q = e.at(right - 0.06, 0, 3.3);
      const side = segment([p[0], p[2]], [q[0], q[2]], 1);
      const sideBack = segment([q[0], q[2]], [p[0], p[2]], 1);
      const A = ground(p[0], p[2]);
      const B = ground(q[0], q[2]);
      facadePanel(side, "plaster", 0, side.len, A - 0.29, B - 0.19, A + 0.87, B + 0.26, color(0xc3c7bd));
      facadePanel(sideBack, "plaster", 0, sideBack.len, B - 0.19, A - 0.29, B + 0.26, A + 0.87, color(0xc3c7bd), 0.14);
      beam("stone", [p[0], A + 0.87, p[2]], [q[0], B + 0.26, q[2]], 0.073, 0xcdd0c7, false, 0.17);
      continue;
    }
    if (i !== 3) {
      facadePanel(
        e,
        "plaster",
        0,
        e.len,
        Math.min(ground(...e.a), floor) - 0.25,
        Math.min(ground(...e.b), floor) - 0.25,
        t0,
        t1,
        color(0xbcbfb7)
      );
      if (i === 2) {
        for (let j = 0; j < 5; j++) {
          const x = 1.04 + j * 1.12;
          facadePanel(e, "glass", x, x + 0.87, floor + 0.48, floor + 0.48, top(x) - 0.21, top(x + 0.87) - 0.21, color(0x526260), 0.072);
          fixtureBox(e, "timber", x, 72.86, 0.085, 0.085, 3.05, 0.094, 0x8c6747);
        }
      }
      continue;
    }
    const first = 3.38;
    const last = e.len - 2.45;
    for (const [u, d, lean] of [
      [first + 0.49, 1.19, 0.12],
      [first + 2.23, 1.19, -0.16],
    ]) {
      const [x, , z] = e.at(u, 0, d);
      const [tx, , tz] = e.at(u + lean, 0, d + 0.12);
      beam("iron", [x, ground(x, z) + 0.052, z], [tx, rim(tx, tz) - 0.33, tz], 0.093, 0x777d78, true);
    }
    for (let u = last + 0.1; u < e.len - 0.13; u += 0.123) {
      fixtureBox(e, "timber", u, (floor + top(u)) * 0.5, 0.075, 0.091, Math.max(0.3, top(u) - floor - 0.18), 0.081, 0xb88963);
    }
    facadePanel(e, "plaster", 0, first, floor - 0.53, floor - 0.45, t0, top(first), color(0xa7aca7));
    facadePanel(e, "plaster", last, e.len, floor - 0.45, floor - 0.65, top(last), t1, color(0xa8afab));
    facadePanel(e, "glass", first, last, floor + 0.13, floor + 0.13, top(first) - 0.1, top(last) - 0.1, color(0x5e6c6a), 0.013);
    const cells = 17;
    for (let k = 0; k <= cells; k++) {
      const u = mix(first, last, k / cells);
      const head = top(u) - 0.062;
      fixtureBox(e, "timber", u, (floor + head) / 2, 0.057, k % 4 ? 0.08 : 0.12, head - floor, 0.086, 0xab8057);
      if (k % 4 === 0 && k < cells) fixtureBox(e, "iron", u + 0.119, floor + 1.19, 0.112, 0.025, 0.18, 0.024, 0x8b8375);
    }
    beam("timber", e.at(first, floor + 0.06, 0.078), e.at(last, floor + 0.06, 0.078), 0.076, 0xa07855);
    beam("timber", e.at(first, top(first) - 0.079, 0.069), e.at(last, top(last) - 0.079, 0.069), 0.11, 0xa07855);
    const path = [e.at(0, 0, 0.09), e.at(e.len, 0, 0.09), e.at(e.len + 1.35, 0, 2.65), e.at(-1.1, 0, 2.4)].map(([x, , z]) => [x, z]);
    groundPolygon(path, batches.stone, color(0xc7bcaa), 0.085, 0.56);
    const p = e.at(e.len - 0.9, 0, 0.55);
    const q = e.at(e.len + 0.27, 0, 3.1);
    const wall = segment([p[0], p[2]], [q[0], q[2]], 1);
    const wallBack = segment([q[0], q[2]], [p[0], p[2]], 1);
    const p0 = ground(p[0], p[2]);
    const p1 = ground(q[0], q[2]);
    facadePanel(wall, "plaster", 0, wall.len, p0 - 0.16, p1 - 0.14, p0 + 1.13, p1 + 0.17, color(0xd6d7cc));
    facadePanel(wallBack, "plaster", 0, wallBack.len, p1 - 0.14, p0 - 0.16, p1 + 0.17, p0 + 1.13, color(0xd6d7cc), 0.14);
    beam("stone", [p[0], p0 + 1.13, p[2]], [q[0], p1 + 0.17, q[2]], 0.08, 0xd6d7cc, false, 0.16);
    for (const u of [first + 0.76, first + 3.4, last - 1.13]) {
      const [x, , z] = e.at(u, 0, 1.18);
      benchAt(x, z, e.yaw, ground(x, z));
    }
  }
}
