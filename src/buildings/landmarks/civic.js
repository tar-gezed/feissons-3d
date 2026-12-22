import { clamp, color, mix } from "../../core/utils.js";
import {
  beam,
  benchAt,
  bottomTri,
  box,
  facadePanel,
  fixtureBox,
  groundPolygon,
  gutterEdge,
  roofSurface,
  segment,
  signedArea,
  surveyWalls,
  windowFrame,
} from "../primitives.js";
import { getBuildingContext } from "../context.js";
import { civicParts } from "./ids.js";
import { addTownHall } from "./townHall.js";

export { civicParts };

export function addCivicCampus(ctx = null) {
  const { geo, ground } = getBuildingContext(ctx);
  const survey = geo.civicSurvey;
  const [ox, oz] = survey.origin;
  const [ax, az] = survey.axis;
  const [bx, bz] = survey.depth;
  const at = (u, v) => [ox + ax * u + bx * v, oz + az * u + bz * v];
  const hall = addTownHall(survey, at);
  const [sx, sz, px, pz, sy] = survey.schoolRoof;
  const wingHeight = (x, z) => sy + px * (x - sx) + pz * (z - sz);
  // The wing and its roof stop at the west wall of the town hall (PCRS).
  const [corner0, , , corner3] = hall;
  const party = (d) => [mix(corner0[0], corner3[0], d), mix(corner0[1], corner3[1], d)];
  const school = [[-36.55, 9.06], corner0, corner3, [-23.5, 20.95], [-33.97, 23.56]];
  const eave = [[-36.93, 8.8], party(-0.045), corner3, [-23.3, 21.3], [-34.13, 23.95]];
  // Open bay of the bicycles between the town hall and the sliding sheet (100:0, 100:1): the wall steps back.
  const street = segment(school[0], school[1], 1);
  const bay = 7.6, recess = 1.55;
  const corner = (u, d) => [street.at(u, 0, d)].map((p) => [p[0], p[2]])[0];
  const depth = Math.hypot(corner3[0] - corner0[0], corner3[1] - corner0[1]);
  const plan = [school[0], corner(bay, 0), corner(bay, -recess), party(recess / depth), ...school.slice(2)];
  // The fourth side is the wall of the town hall itself.
  const wing = surveyWalls(plan, (x, z) => wingHeight(x, z) - 0.117, "plaster", color(0xc9bcab), 51.91, [3]);
  roofSurface(eave, wingHeight, "zinc", color(0xa4a8a9));
  roofSurface(eave, (x, z) => wingHeight(x, z) - 0.117, "timber", color(0x5b3d2a), true);
  for (let i = 0; i < eave.length; i++) if (i !== 1) gutterEdge(eave[i], eave[(i + 1) % eave.length], wingHeight);
  const windows = wing[5];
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
  const side = wing[6];
  const back = street;
  {
    // Street frontage of the wing (Street View n21lflZk, 2024, columns projected on the wall): red-brown
    // boards over a corrugated skirt, a 3.5 m corrugated sliding door, a small window, the notice board,
    // a wall cupboard and the picket fence along the parking.
    const L = back.len;
    const base = 55.42;
    const top = (u) => wingHeight(...[back.at(u, 0, 0)].map((p) => [p[0], p[2]])[0]) - 0.14;
    const boards = color(0x9a5636);
    for (const [a, b, lo] of [
      [0.1, 4.0, 56.2],
    ]) {
      const n = Math.ceil((b - a) / 1.2);
      for (let k = 0; k < n; k++) {
        const p = a + ((b - a) * k) / n;
        const q = a + ((b - a) * (k + 1)) / n;
        facadePanel(back, "timber", p, q, lo, lo, top(p), top(q), boards, 0.03, true);
      }
    }
    facadePanel(back, "timber", 4.0, bay, 58.25, 58.25, top(4.0), top(bay), boards, 0.03);
    facadePanel(back, "zinc", 0.1, 4.0, base, base, 56.2, 56.2, color(0xa6acab), 0.05);
    fixtureBox(back, "zinc", 5.78, (base + 58.25) / 2, 0.09, 3.55, 58.25 - base, 0.06, 0xb3b8b6);
    for (let k = 0; k <= 24; k++) fixtureBox(back, "zinc", 4.0 + (3.55 * k) / 24, (base + 58.25) / 2, 0.125, 0.035, 58.25 - base, 0.02, 0x8f9694);
    beam("iron", back.at(3.85, 58.32, 0.16), back.at(bay, 58.32, 0.16), 0.04, 0x4b4e4c);
    windowFrame(back, 2.95, 57.45, 0.55, 1.0, color(0x3f3a35), false);
    fixtureBox(back, "paint", 1.65, 57.0, 0.07, 0.82, 0.56, 0.04, 0xe7d9a9);
    {
      // Horizontal boards with round black portholes, the book cupboard, the green defibrillator box, two bicycles.
      const x0 = bay + 0.05, x1 = L - 0.05, d = -recess + 0.05;
      const [gx, , gz] = back.at((x0 + x1) / 2, 0, 0.1), floor = ground(gx, gz) + 0.04;
      fixtureBox(back, "plaster", (x0 + x1) / 2, floor - 0.2, -recess / 2 + 0.05, x1 - x0 + 0.3, 0.4, recess + 0.1, 0x8f8e8a);
      const rows = Math.ceil((58.2 - floor - 0.3) / 0.16);
      for (let k = 0; k < rows; k++) fixtureBox(back, "timber", (x0 + x1) / 2, floor + 0.38 + k * 0.16, d, x1 - x0, 0.15, 0.03, color(0x87492e).multiplyScalar(0.85 + 0.25 * (((k * 7) % 5) / 4)));
      fixtureBox(back, "zinc", (x0 + x1) / 2, floor + 0.15, d, x1 - x0, 0.3, 0.05, 0xa6acab);
      for (const [u, y] of [[8.2, floor + 1.95], [8.75, floor + 1.0], [9.5, floor + 1.25]]) {
        for (const [r, off, tint] of [[0.29, 0.04, 0x3a3936], [0.235, 0.055, 0x15171a]]) beam("iron", back.at(u, y, d), back.at(u, y, d + off), r, tint, true);
      }
      fixtureBox(back, "timber", 9.05, floor + 1.85, d + 0.13, 0.5, 0.85, 0.24, 0xa5683f);
      for (const s of [-1, 1]) fixtureBox(back, "glass", 9.05 + s * 0.12, floor + 1.88, d + 0.26, 0.16, 0.62, 0.02, 0x5d6a6e);
      fixtureBox(back, "paint", 7.98, floor + 1.35, d + 0.1, 0.42, 0.42, 0.16, 0x2f8f57);
      for (const [u, tint, off] of [[8.3, 0xc98aa0, 0.75], [9.4, 0x3b4a3e, 0.95]]) {
        const z = d + off, P = (a, h) => back.at(u + a, floor + h, z);
        for (const w of [-0.48, 0.48]) {
          for (let k = 0; k < 14; k++) {
            const t = (k / 14) * Math.PI * 2, s = ((k + 1) / 14) * Math.PI * 2;
            beam("iron", P(w + Math.cos(t) * 0.3, 0.32 + Math.sin(t) * 0.3), P(w + Math.cos(s) * 0.3, 0.32 + Math.sin(s) * 0.3), 0.035, 0x26282a, true);
          }
          for (let k = 0; k < 4; k++) beam("iron", P(w - Math.cos(k * 0.785) * 0.29, 0.32 - Math.sin(k * 0.785) * 0.29), P(w + Math.cos(k * 0.785) * 0.29, 0.32 + Math.sin(k * 0.785) * 0.29), 0.008, 0x9da1a3, true);
        }
        for (const [a, h, b, g] of [[-0.48, 0.32, -0.2, 0.74], [-0.2, 0.74, 0.33, 0.78], [-0.2, 0.74, -0.02, 0.3], [-0.02, 0.3, 0.33, 0.78], [-0.48, 0.32, -0.02, 0.3], [0.48, 0.32, 0.3, 0.95]]) beam("paint", P(a, h), P(b, g), 0.036, tint, true);
        fixtureBox(back, "iron", u - 0.24, floor + 0.86, z, 0.24, 0.05, 0.1, 0x222325);
        fixtureBox(back, "iron", u + 0.28, floor + 0.98, z, 0.04, 0.03, 0.5, 0x33363a);
      }
      for (const s of [-1, 1]) facadePanel(segment(corner(bay + 0.03, 0.02), corner(bay + 0.03, -recess), s), "zinc", 0, recess, floor, floor, 58.24, 58.24, color(0x9aa09f), 0.004);
      // Yellow letterbox, then the yellow and green one, on the return wall of the town hall.
      const flank = segment(corner0, corner3, -1), post = 55.4;
      fixtureBox(flank, "paint", 0.3, post + 1.4, 0.15, 0.36, 0.52, 0.3, 0xd8c583);
      fixtureBox(flank, "paint", 0.3, post + 1.45, 0.305, 0.24, 0.2, 0.012, 0xc9b469);
      fixtureBox(flank, "paint", 0.82, post + 1.52, 0.15, 0.42, 0.3, 0.3, 0xd8c583);
      fixtureBox(flank, "paint", 0.82, post + 1.23, 0.15, 0.42, 0.28, 0.3, 0x2c5a44);
    }
    fixtureBox(back, "iron", 2.1, 58.1, 0.1, 0.22, 0.1, 0.12, 0x2f3130);
    for (let k = 0; k <= 70; k++) {
      const u = 0.5 + ((L - 0.6) * k) / 70;
      const [x, , z] = back.at(u, 0, 1.45);
      if (u > 9.3) break;
      const g = ground(x, z);
      box("timber", x, g + 0.5 + (k % 2) * 0.04, z, 0.09, 1.0 + (k % 2) * 0.08, 0.025, back.yaw, 0x8c8172);
    }
    for (const hh of [0.3, 0.8]) {
      beam(
        "timber",
        back.at(0.5, ground(...[back.at(0.5, 0, 1.47)].map((p) => [p[0], p[2]])[0]) + hh, 1.47),
        back.at(9.3, ground(...[back.at(9.3, 0, 1.47)].map((p) => [p[0], p[2]])[0]) + hh, 1.47),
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
    hall[3],
    hall[2],
    [-10.1, 18.2],
    [-23.5, 20.95],
  ];
  const roofLow = (x, z) => 55.43 + 0.009 * (z - 15);
  const lower = surveyWalls(rear, roofLow, "plaster", color(0xd8caba), 51.78, [0, 3]);
  roofSurface(rear, roofLow, "asphalt", color(0xb3b1a5));
  for (const i of [1, 2]) {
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
      facadePanel(e, "aged", 0, left, floor - 0.67, floor - 0.56, t0, top(left), color(0xbdbfb8));
      facadePanel(e, "aged", right, e.len, floor - 0.46, ground(...e.b) - 0.26, top(right), t1, color(0xbdbfb8));
      facadePanel(e, "aged", left, right, soffit(left), soffit(right), top(left), top(right), color(0xcbd0c9));
      const recessed = (w, y) => e.at(w, y, -0.78);
      const pa = recessed(left, 0);
      const pb = recessed(right, 0);
      const entry = segment([pa[0], pa[2]], [pb[0], pb[2]], o);
      facadePanel(entry, "glass", 0, entry.len, floor + 0.21, floor + 0.21, soffit(left) - 0.09, soffit(right) - 0.09, color(0x66736f));
      for (const [u, dir] of [[left, -o], [right, o]]) {
        const ra = e.at(u, 0, 0), rb = e.at(u, 0, -0.78);
        const rw = segment([ra[0], ra[2]], [rb[0], rb[2]], dir);
        facadePanel(rw, "aged", 0, rw.len, floor - 0.5, floor - 0.5, soffit(u), soffit(u), color(0xbdbfb8));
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
      facadePanel(side, "aged", 0, side.len, A - 0.29, B - 0.19, A + 0.87, B + 0.26, color(0xc3c7bd));
      facadePanel(sideBack, "aged", 0, sideBack.len, B - 0.19, A - 0.29, B + 0.26, A + 0.87, color(0xc3c7bd), 0.14);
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
    facadePanel(e, "aged", 0, first, floor - 0.53, floor - 0.45, t0, top(first), color(0xa7aca7));
    facadePanel(e, "aged", last, e.len, floor - 0.45, floor - 0.65, top(last), t1, color(0xa8afab));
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
