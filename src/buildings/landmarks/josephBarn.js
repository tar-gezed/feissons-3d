import { color, mix, seedRandom } from "../../core/utils.js";
import { archFace, beam, bottomTri, box, facadePanel, fittedBalcony, fixtureBox, openGlazing, segment, topTri, windowFrame } from "../primitives.js";
import { emitOrientedStep, planesHeightAt } from "../roofs.js";
import { addJosephEaves, addJosephGarden } from "./josephSurroundings.js";
import { boardWall } from "../facades/helpers.js";
import { bindBuildings, getBuildingContext } from "../context.js";

export function addJosephBarn(ctx = null) {
  const { geo, batches, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  const { planes, walls, steps } = geo.josephBarn;
  const toWorld = ([x, z, y]) => [x, y, z];
  // Savoie PCRS 5 cm: light standing-seam sheet on the west slope of the house, orange tiles on the
  // east slope, rusty corrugated sheet on the north barn and on the whole southern barn.
  const roofColors = [0xc0c8cc, 0xf3c0a4, 0xd3cec6, 0xc9c2b8, 0xd3cec6, 0xc9c2b8, 0xd3cec6];
  const roofMaterials = ["zinc", "slate", "rustedZinc", "rustedZinc", "rustedZinc", "rustedZinc", "rustedZinc"];
  const roofJoin = (point) => -0.1263 * (point[0] + 90) + 0.992 * (point[2] - 225) + 9.4;
  const uv = ([x, y, z]) => [(-x * 0.1263 + z * 0.992) * 0.36, (x * 0.992 + z * 0.1263) * 0.42 + y * 0.12];
  function clipRoof(poly, side) {
    const result = [];
    for (let i = 0; i < poly.length; i++) {
      const current = poly[i];
      const next = poly[(i + 1) % poly.length];
      const a = roofJoin(current) * side;
      const b = roofJoin(next) * side;
      if (a >= 0) result.push(current);
      if (a >= 0 !== b >= 0) result.push(current.map((v, k) => mix(v, next[k], a / (a - b))));
    }
    return result;
  }
  const drop = ([x, y, z]) => [x, y - 0.05, z];
  const roofGroups = [new Map(), new Map(), new Map()];
  const edgeKey = (p, q) => {
    const ka = p.map((v) => v.toFixed(3)).join(",");
    const kb = q.map((v) => v.toFixed(3)).join(",");
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };
  function roofPatch(points, material, shade, groupIdx = 2) {
    const underShade = shade.clone().multiplyScalar(0.8);
    const map = roofGroups[groupIdx];
    for (let i = 1; i < points.length - 1; i++) {
      const [a, b, c] = [points[0], points[i], points[i + 1]];
      topTri(batches[material], a, b, c, shade, [uv(a), uv(b), uv(c)]);
      bottomTri(batches[material], drop(a), drop(b), drop(c), underShade, [uv(a), uv(b), uv(c)]);
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        const k = edgeKey(p, q);
        if (map.has(k)) map.delete(k);
        else map.set(k, [p, q, material, shade]);
      }
    }
  }
  for (const [j, vertices] of planes.entries()) {
    for (let i = 0; i < vertices.length; i += 9) {
      const points = [0, 3, 6].map((k) => toWorld(vertices.slice(i + k, i + k + 3)));
      const shade = color(roofColors[j]);
      if (j >= 2) {
        roofPatch(points, roofMaterials[j], shade, 2);
        continue;
      }
      const house = clipRoof(points, 1);
      const barn = clipRoof(points, -1);
      roofPatch(house, roofMaterials[j], shade, 0);
      const tinLift = -0.13;
      const lower = (point) => [point[0], point[1] + tinLift, point[2]];
      roofPatch(barn.map(lower), "rustedZinc", color(0x93796c), 1);
      const border = house.filter((point) => Math.abs(roofJoin(point)) < 0.0001);
      if (border.length === 2) {
        const p0 = border[0], p1 = border[1], p2 = lower(border[1]), p3 = lower(border[0]);
        const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
        const dotJoin = dz * -0.1263 + -dx * 0.992;
        if (dotJoin > 0) batches.timber.quad(p1, p0, p3, p2, color(0x84776a));
        else batches.timber.quad(p0, p1, p2, p3, color(0x84776a));
      }
    }
  }
  for (const map of roofGroups) {
    for (const [a, b, material, shade] of map.values()) {
      const c = drop(b), d = drop(a);
      const dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz);
      let flip = false, skip = false;
      if (len > 1e-6) {
        const nx = dz / len, nz = -dx / len;
        const mx = (a[0] + b[0]) * 0.5, mz = (a[2] + b[2]) * 0.5;
        for (const dist of [0.08, 0.25, 0.55]) {
          const hP = planesHeightAt(planes, mx + nx * dist, mz + nz * dist);
          const hM = planesHeightAt(planes, mx - nx * dist, mz - nz * dist);
          if ((hP !== null) !== (hM !== null)) { flip = hP !== null; break; }
          if (hP !== null && hM !== null) {
            if (Math.abs(hP - hM) > 0.08) { flip = hP > hM; break; }
            if (dist === 0.08) skip = true;
          }
        }
      }
      if (!skip) batches[material].quad(...(flip ? [b, a, d, c] : [a, b, c, d]), shade);
    }
  }
  for (const [x, z, foot, top] of [
    [-93.1, 220.3, 5.55, 7.69],
    [-87.25, 221.25, 6.02, 7.92],
  ]) {
    box("plaster", x, (foot + top) * 0.5, z, 0.52, top - foot, 0.47, -0.127, 0xbdb4a3);
    for (const h of [top, top + 0.145]) {
      box("stone", x, h, z, 0.64, 0.076, 0.59, -0.127, 0x9a8e79);
    }
    for (const [dx, dz] of [
      [-0.18, -0.15],
      [-0.18, 0.15],
      [0.18, -0.15],
      [0.18, 0.15],
    ]) {
      box("stone", x + dx, top + 0.073, z + dz, 0.071, 0.15, 0.068, -0.127, 0x9a8e79);
    }
  }

  // Step faces: the walls of a taller piece above a lower roof, up to 7 m high. They were one stone
  // quad each with unit UVs, so a single stone tile stretched over the whole face (the owner's
  // screenshot), and stone even on the white house. Each face is now split into the finish bands of
  // the wall it belongs to, with world-scaled UVs like facadePanel (Street View K6VuW5, -q5yMr).
  for (const vertices of steps) {
    const point = vertices.map(toWorld);
    const cols = [];
    for (const p of point) {
      const c = cols.find((q) => Math.hypot(q.x - p[0], q.z - p[2]) < 0.01);
      if (c) {
        c.lo = Math.min(c.lo, p[1]);
        c.hi = Math.max(c.hi, p[1]);
      } else {
        cols.push({ x: p[0], z: p[2], lo: p[1], hi: p[1] });
      }
    }
    if (cols.length !== 2) continue;
    const [A, B] = cols;
    const len = Math.hypot(B.x - A.x, B.z - A.z);
    const mx = (A.x + B.x) / 2;
    const mz = (A.z + B.z) / 2;
    // The two faces at the south end (white house south wall, upper barn south gable) lie in the
    // plane of walls that are already drawn: drawn again they z-fought ("double texture").
    if (mz < 225.2 && mx < -93) continue;
    const bands =
      mz > 232.8 && mx < -94.2
        ? [
            [-99, 0.66, "aged", 0xa4a7a6],
            [0.66, 99, "timber", 0x6c5d4f],
          ]
        : mz > 232.8 && mx < -91.5
          ? [[-99, 99, "stone", 0xbab4a6]]
          : mz > 232.8 && mx < -88.2
            ? [
                [-99, -1.0, "aged", 0xd2d1ca],
                [-1.0, 0.66, "stone", 0xbab4a6],
                [0.66, 99, "timber", 0x6c5d4f],
              ]
            : mz > 232.8
          ? [
              [-99, -3.6, "aged", 0xdad6cc],
              [-3.6, 99, "stone", 0xb3ad9f],
            ]
          : mx > -87.5
            ? [[-99, 99, "plaster", 0xe6e2d6]]
            : [[-99, 99, "stone", 0xb3ad9f]];
    for (const [lo, hi, mat, shade] of bands) {
      const a0 = Math.max(A.lo, lo);
      const a1 = Math.min(A.hi, hi);
      const b0 = Math.max(B.lo, lo);
      const b1 = Math.min(B.hi, hi);
      if (a1 <= a0 + 0.01 && b1 <= b0 + 0.01) continue;
      const q = [
        [A.x, a0, A.z],
        [B.x, b0, B.z],
        [B.x, Math.max(b1, b0), B.z],
        [A.x, Math.max(a1, a0), A.z],
      ];
      const uvs = [
        [0, a0 * 0.39],
        [len * 0.44, b0 * 0.39],
        [len * 0.44, Math.max(b1, b0) * 0.39],
        [0, Math.max(a1, a0) * 0.39],
      ];
      emitOrientedStep(batches[mat], q, color(shade), (x, z) => planesHeightAt(planes, x, z), uvs);
    }
  }
  for (const [a, b, k] of walls) {
    let e = segment(a, b, 1);
    if (e.len < 0.06) continue;
    const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
    let flip = false;
    for (const dist of [0.9, 1.8, 0.35]) {
      const hP = planesHeightAt(planes, mx + e.normal[0] * dist, mz + e.normal[1] * dist);
      const hM = planesHeightAt(planes, mx - e.normal[0] * dist, mz - e.normal[1] * dist);
      if ((hP !== null) !== (hM !== null)) { flip = hP !== null; break; }
      if (hP !== null && hM !== null && Math.abs(hP - hM) > 0.08) { flip = hP > hM; break; }
    }
    if (flip) e = segment(a, b, -1);
    const [ha, hb] = [a[2] - 0.025, b[2] - 0.025];
    const y0 = Math.min(ha - 0.2, ground(a[0], a[1]) - 0.28);
    const y1 = Math.min(hb - 0.2, ground(b[0], b[1]) - 0.28);
    const frontal = e.normal[0] * -0.1263 + e.normal[1] * 0.992;
    const lowWing = k >= 4;
    const northGable = k < 2 && frontal < -0.66;
    const eastHouse = k === 1 && e.normal[0] > 0.79 && Math.min(a[1], b[1]) >= 216.18;
    if (northGable || eastHouse) {
      facadePanel(e, northGable ? "timber" : "plaster", 0, e.len, y0, y1, ha, hb, color(northGable ? 0x8d8173 : 0xe6e2d6));
      if (northGable) beam("timber", e.at(0, ha - 0.1, 0.15), e.at(e.len, hb - 0.1, 0.15), 0.119, 0x6d6254);
      continue;
    }
    const material = lowWing ? "timber" : "stone";
    const tint = lowWing ? 0x74685a : 0xc4c5bf;
    const opening = k === 6 && frontal > 0.38 && e.len > 1.65;
    if (opening) {
      const foot = Math.max(y0, y1) + 0.07;
      const head = Math.min(ha, hb) - 0.14;
      facadePanel(e, "timber", 0, 0.21, y0, y0, ha, ha, color(0x62554a));
      facadePanel(e, "timber", e.len - 0.18, e.len, y1, y1, hb, hb, color(0x62554a));
      facadePanel(e, "timber", 0.2, e.len - 0.18, head, head, ha, hb, color(0x62554a));
      facadePanel(e, "paint", 0.18, e.len - 0.17, foot, foot, head, head, color(0x3e3329), -0.48);
      beam("timber", e.at(0.14, head, 0.075), e.at(e.len - 0.12, head, 0.075), 0.115, 0x68564a);
      const rnd = seedRandom(6293 + Math.round(a[0] * 113));
      for (let row = 0; row < 9; row++) {
        for (let j = 0.28; j < e.len - 0.2; ) {
          const r = 0.047 + rnd() * 0.065;
          const y = foot + 0.11 + row * 0.141 + (rnd() - 0.5) * 0.04;
          if (y + r < head) beam("timber", e.at(j, y, -0.43), e.at(j, y, -0.04 + rnd() * 0.055), r, 0x9e825f, true);
          j += r * 1.98;
        }
      }
      continue;
    }
    // Oct. 2024 Street View K6VuW5 (the owner's photo of 45 ruelle de la Chapelle), -q5yMr, J2ej4F
    // and _gWUoN: white render on the tall west house (piece 0); grey roughcast on the lower walls of
    // the middle block (piece 2) under exposed rubble and a boarded gable above the eaves (0.66 m);
    // weathered vertical boards over a rubble base on the south-east barn (piece 3).
    const band = (lo, hi, mat, shade) => {
      const ba = Math.max(y0, lo);
      const bb = Math.max(y1, lo);
      const ta = Math.min(ha, hi);
      const tb = Math.min(hb, hi);
      if (ta <= ba + 0.01 && tb <= bb + 0.01) return;
      facadePanel(e, mat, 0, e.len, ba, bb, Math.max(ta, ba), Math.max(tb, bb), color(shade));
    };
    if (k === 0 && frontal > 0.9) {
      band(-99, 2.0, "plaster", 0xe4e0d5);
      band(2.0, 99, "timber", 0x6c5d4f);
    } else if (k === 0) facadePanel(e, "plaster", 0, e.len, y0, y1, ha, hb, color(0xe4e0d5));
    else if (k === 2) {
      // The west front is roughcast up to the eaves (-q5yMr); the south front shows its rubble above
      // the first floor (K6VuW5).
      const split = frontal < 0.5 || e.len < 1.2 ? 0.66 : -1.0;
      band(-99, split, "aged", frontal < 0.5 ? 0x8f8e89 : 0xd2d1ca);
      band(split, 0.66, "stone", 0xbab4a6);
      band(0.66, 99, "timber", 0x6c5d4f);
    } else if (k === 3) {
      // Old lime render to 2.3 m, then rubble on the south front and at the corner, boards elsewhere
      // (Street View of the ruelle de la Chapelle, Oct. 2024).
      const split = Math.max(y0, y1) + 2.3;
      const corner = Math.min(e.len, 1.15);
      const atEnd = e.at(e.len, 0)[2] > e.at(0, 0)[2];
      band(-99, split, "aged", 0xdad6cc);
      if (frontal > 0.6 || Math.max(a[1], b[1]) < 231.5) band(split, 99, frontal > 0.6 ? "stone" : "timber", frontal > 0.6 ? 0xb3ad9f : 0x8f6a52);
      else {
        const cut = atEnd ? e.len - corner : corner;
        const eave = (u) => mix(ha, hb, u / e.len);
        const panel = (u0, u1, mat, shade) => {
          if (u1 <= u0 + 0.01) return;
          facadePanel(e, mat, u0, u1, split, split, eave(u0), eave(u1), color(mat === "timber" ? 0x3a2a20 : shade));
          // Old boards nailed one by one, their feet broken off at different heights (57:1).
          if (mat === "timber") boardWall(e, u0, u1, (u) => split - 0.12 + 0.3 * Math.abs(Math.sin(u * 3.7)), (u) => eave(u) - 0.02, 0x84553d, { width: 0.21, depth: 0.03, seed: 11, spread: 0.6, back: null });
        };
        panel(0, cut, atEnd ? "timber" : "stone", atEnd ? 0x8f6a52 : 0xb3ad9f);
        panel(cut, e.len, atEnd ? "stone" : "timber", atEnd ? 0xb3ad9f : 0x8f6a52);
      }
    } else facadePanel(e, material, 0, e.len, y0, y1, ha, hb, color(tint));
    // The grey cement band at the wall foot was a guess and read as a separate beige plinth; the
    // photographs show the rubble down to the ground, with the lime-washed chapel next to it.
    if (lowWing) {
      for (let h = Math.max(y0, y1) + 0.28; h < Math.min(ha, hb) - 0.12; h += 0.23) {
        beam("timber", e.at(0, h, 0.043), e.at(e.len, h, 0.043), 0.065, 0x63503e, false, 0.04);
      }
    } else if (k >= 2 && frontal > 0.66 && e.len > 1.58) {
      windowFrame(e, e.len * 0.53, Math.min(ha, hb) - 0.97, 0.61, 0.72, color(0x68594c), false);
    }
  }
  const barn = segment([-95.0, 210.5], [-84.0, 211.9], 1);
  const grade = (e, u) => {
    const [x, , z] = e.at(u, 0, 0.14);
    return ground(x, z);
  };
  // West face of the middle block (-q5yMr, K6VuW5): an arched plank door on the ground storey and
  // a balcony with a metal railing across the first floor.
  {
    const w2 = segment([-95.9, 232.7], [-95.3, 226.5], 1);
    archFace(w2, 5.0, grade(w2, 5.0), 1.45, 2.35, "timber", 0x84868a, 0.19, "plaster");
    // Balcony on the south half of that front, at the arch springing level (-q5yMr) and seen from
    // the lane in K6VuW5: slab on brackets, dark slatted railing, glazed door behind.
    const deck = -3.9;
    const a = 0.25;
    const b = 3.85;
    const depth = 1.05;
    const rail = 0x77736b;
    fixtureBox(w2, "plaster", (a + b) / 2, deck - 0.08, depth / 2, b - a, 0.16, depth, 0xb9b5aa);
    for (const h of [0.1, 0.95]) fixtureBox(w2, "timber", (a + b) / 2, deck + h, depth - 0.03, b - a, 0.06, 0.06, rail);
    for (const u of [a, b]) for (const h of [0.1, 0.95]) fixtureBox(w2, "timber", u, deck + h, depth / 2, 0.06, 0.06, depth, rail);
    for (let u = a + 0.06; u <= b - 0.05; u += 0.12) fixtureBox(w2, "timber", u, deck + 0.52, depth - 0.03, 0.075, 0.84, 0.022, rail);
    for (const u of [a + 0.3, (a + b) / 2, b - 0.3]) fixtureBox(w2, "timber", u, deck - 0.26, depth * 0.45, 0.12, 0.22, depth * 0.9, 0x4f4237);
    openGlazing(w2, 2.05, deck + 1.02, 0.82, 1.95, 0x6b5444, true);
    // White house, south front on the lane (K6VuW5): a terrace on a rubble wall with a slatted
    // railing, an entrance door and a shuttered window on the ground floor, a first-floor balcony
    // across the front, a shuttered window under the boarded gable.
    {
      const S0 = segment([-98.6, 224.2], [-95.1, 224.5], -1);
      const L = S0.len;
      const floor = -4.55;
      const wood = 0x7f6c5a;
      const shut = 0x7a5a40;
      const td = 2.0;
      const lane = Math.min(grade(S0, 0.3), grade(S0, L - 0.3)) - 0.15;
      const tw = segment(
        S0.at(-0.15, 0, 0).filter((_, i) => i !== 1),
        S0.at(-0.15, 0, td).filter((_, i) => i !== 1),
        1
      );
      fixtureBox(S0, "stone", L / 2 - 0.075, (floor + lane - 0.3) / 2, td - 0.15, L + 0.15, floor - lane + 0.3, 0.3, 0xa9a295);
      fixtureBox(tw, "stone", td / 2, (floor + lane - 0.3) / 2, -0.15, td, floor - lane + 0.3, 0.3, 0xa9a295);
      fixtureBox(S0, "plaster", L / 2, floor - 0.05, td / 2, L, 0.1, td, 0xa8a49b);
      const slats = (e, u0, u1, d, h0) => {
        for (const h of [h0 + 0.08, h0 + 0.92]) fixtureBox(e, "timber", (u0 + u1) / 2, h, d, u1 - u0, 0.07, 0.07, wood);
        for (let u = u0 + 0.05; u <= u1 - 0.04; u += 0.11) fixtureBox(e, "timber", u, h0 + 0.5, d, 0.08, 0.86, 0.025, wood);
      };
      slats(S0, 0, L, td - 0.1, floor);
      slats(tw, 0.05, td, 0.12, floor);
      fixtureBox(S0, "timber", L * 0.68, floor + 1.01, 0.06, 0.9, 2.02, 0.14, 0x6b4630);
      fixtureBox(S0, "iron", L * 0.68 + 0.29, floor + 0.99, 0.145, 0.06, 0.11, 0.04, 0x625951);
      windowFrame(S0, L * 0.2, floor + 1.45, 0.62, 0.85, color(shut), true);
      fittedBalcony(S0, L / 2, floor + 2.75, L - 0.2, 0.95, wood);
      openGlazing(S0, L * 0.66, floor + 2.75 + 0.98, 0.78, 1.85, 0x6b4630, true);
      windowFrame(S0, L * 0.22, floor + 2.75 + 1.15, 0.6, 0.9, color(shut), true);
      windowFrame(S0, L * 0.5, 1.25, 0.62, 0.82, color(shut), true);
    }
    // White house, south end of its west front (-q5yMr): a high and a low shuttered window.
    {
      const ws = segment([-98.6, 224.2], [-98.2, 221.05], 1);
      const L = ws.len;
      windowFrame(ws, L * 0.55, 1.0, 0.66, 0.95, color(0x5c4a3c), true);
      windowFrame(ws, L * 0.5, -2.0, 0.7, 1.0, color(0x3d3a36), true);
    }
    // Front lean-to (piece 4) on the lane, K6VuW5: a weathered plank door in its log wall with a
    // small white notice beside it.
    const w4 = segment([-94.6, 236.9], [-95.05, 233.75], 1);
    const g4 = grade(w4, 1.35);
    fixtureBox(w4, "timber", 1.35, g4 + 0.95, 0.06, 0.95, 1.9, 0.07, 0x6a5c4c);
    for (let k = 0; k < 6; k++) fixtureBox(w4, "timber", 1.35 - 0.4 + k * 0.16, g4 + 0.95, 0.1, 0.012, 1.86, 0.015, 0x4a3f34);
    for (const h of [0.35, 1.55]) fixtureBox(w4, "timber", 1.35, g4 + h, 0.105, 0.9, 0.12, 0.03, 0x5e5244);
    fixtureBox(w4, "paint", 2.15, g4 + 1.5, 0.07, 0.3, 0.24, 0.015, 0xeeebe3);
    // Tall west house: shuttered windows on its rendered west front.
    const w0 = segment([-98.2, 221.05], [-97.63, 216.58], 1);
    for (const f of [0.28, 0.72]) windowFrame(w0, w0.len * f, 0.15, 0.66, 1.02, color(0x7a6250), true);
    windowFrame(w0, w0.len * 0.5, -2.35, 0.55, 0.62, color(0x7a6250), false);
  }
  const head = 3.54;
  const infill = (a, b, material, shade, offset) => {
    facadePanel(barn, material, a, b, grade(barn, a) - 0.11, grade(barn, b) - 0.11, head, head, color(shade), offset);
  };
  infill(5.85, 10.25, "block", 0xcbc5b5, 0.083);
  infill(3.08, 5.84, "timber", 0x8e8174, 0.081);
  for (const u of [0.44, 3.08, 5.85, 10.25]) {
    beam("timber", barn.at(u, grade(barn, u) - 0.09, 0.118), barn.at(u, head + 0.065, 0.118), 0.165, 0x655648);
  }
  beam("timber", barn.at(0.42, head, 0.105), barn.at(10.27, head, 0.105), 0.137, 0x706052);
  beam("timber", barn.at(3.17, grade(barn, 3.17) + 0.22, 0.12), barn.at(5.76, head - 0.21, 0.12), 0.1, 0x7a6c5e);
  fixtureBox(barn, "paint", 1.82, head - 0.55, 0.151, 1.61, 0.94, 0.063, 0x9ba6a7);
  fixtureBox(barn, "timber", 1.82, head - 1.055, 0.166, 1.76, 0.105, 0.077, 0x75695e);
  fixtureBox(barn, "paint", 2.14, head - 1.56, 0.139, 0.41, 0.7, 0.052, 0x739482);
  for (const u of [1.5, 4.42, 7.65, 10.1]) {
    const y = u < 6.0 ? 4.18 + u * 0.508 : 7.15 - (u - 6) * 0.5;
    beam("timber", barn.at(u, y - 0.12, -0.06), barn.at(u, y - 0.16, 0.32), 0.106, 0x726457);
  }
  const facade = segment([-80.0, 216.3], [-81.154, 226.59], 1);
  const deck = 0.13;
  const from = 1.45;
  const end = 9.47;
  const depth = 0.94;
  fixtureBox(facade, "plaster", (from + end) * 0.5, deck - 0.081, depth * 0.5, end - from, 0.16, depth, 0xcac0ac);
  for (const lift of [0.22, 0.5, 0.81]) {
    fixtureBox(facade, "iron", (from + end) * 0.5, deck + lift, depth - 0.03, end - from, 0.034, 0.036, 0xa8ada0);
  }
  for (let u = from; u <= end + 0.01; u += (end - from) / 7) {
    fixtureBox(facade, "iron", u, deck + 0.43, depth - 0.03, 0.041, 0.87, 0.042, 0x989e91);
  }
  for (const u of [from, end]) {
    fixtureBox(facade, "iron", u, deck + 0.81, depth * 0.49, 0.04, 0.034, depth, 0xa8ada0);
    fixtureBox(facade, "iron", u, deck + 0.42, 0.055, 0.04, 0.841, 0.04, 0xa8ada0);
  }
  for (const [u, span] of [
    [2.89, 1.36],
    [7.59, 1.28],
  ]) {
    windowFrame(facade, u, deck + 1.44, span, 1.23, color(0x81634c), true);
  }
  openGlazing(facade, 5.17, deck + 1.03, 0.75, 1.88, 0x87684d, true);
  for (const u of [5.61, 7.97]) {
    const base = grade(facade, u);
    if (base < deck - 1.63) openGlazing(facade, u, deck - 1.03, 0.71, 1.61, 0x846952, true);
  }
  for (const u of [from + 0.06, 4.69, 9.35]) {
    beam("iron", facade.at(u, deck - 0.63, 0.045), facade.at(u, deck - 0.15, depth * 0.79), 0.071, 0x8b877d);
  }
  addJosephEaves();
  addJosephGarden();
  addSaintJosephBarnFront(ctx);
}

export function addSaintJosephBarnFront(ctx = null) {
  const { geo, batches, ground } = getBuildingContext(ctx);
  // South-facing gable of the upper barn, behind the lower lean-to roofs.
  const at = (u, v) => [-90 + 0.992 * u - 0.1263 * v, 225 + 0.1263 * u + 0.992 * v];
  const e = segment(at(-8.22, 0.48), at(8.51, 0.48), -1);
  // Gable top and verge follow the LiDAR roof planes of geo.josephBarn sampled on the gable line: the
  // former analytic slope stood up to 0.4 m above the real planes, so the gable boards rose out of the
  // east slope and the verge rafters showed as blocks on the roof (owner's review, 22 Nov 2026).
  const planeTris = geo.josephBarn.planes.flatMap((v) => {
    const t = [];
    for (let i = 0; i < v.length; i += 9) t.push(v.slice(i, i + 9));
    return t;
  });
  const planeY = (x, z) => {
    let best = null;
    for (const [ax, az, ay, bx, bz, by, cx, cz, cy] of planeTris) {
      const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(den) < 1e-9) continue;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den;
      const l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den;
      if (Math.min(l1, l2, 1 - l1 - l2) >= -1e-6) {
        const y = l1 * ay + l2 * by + (1 - l1 - l2) * cy;
        best = best == null ? y : Math.max(best, y);
      }
    }
    return best;
  };
  const analytic = (u) => 7.53 - Math.max(0, -0.8 - u) * 0.498 - Math.max(0, u + 0.8) * 0.5;
  const roof = (u) => {
    const [x, , z] = e.at(u + 8.22, 0, -0.08);
    const y = planeY(x, z);
    return y == null ? analytic(u) : Math.min(y, analytic(u)) - 0.02;
  };
  const balcony = segment(at(-8.65, -7.12), at(-8.65, -0.56), -1);
  // Only the north part of the west front carries this balcony (-q5yMr shows bare render with two
  // windows and a small metal balcony on its south part).
  fittedBalcony(balcony, balcony.len * 0.24, 0.88, balcony.len * 0.4, 0.72, 0x8c8271);
  // Verge overhang: the roof sheet carried 0.5 m past the gable at the sampled height, with a verge
  // board; it starts at the white house's east wall (u = -5.37), not over the white house.
  for (const [a, b, material, tint] of [
    [-5.37, -0.8, "zinc", 0xaab5b8],
    [-0.8, 4.46, "slate", 0xc4825b],
  ]) {
    const uv = ([x, y, z]) => [(-x * 0.1263 + z * 0.992) * 0.36, (x * 0.992 + z * 0.1263) * 0.42 + y * 0.12];
    const shade = color(tint);
    const n = Math.max(2, Math.ceil((b - a) / 0.5));
    for (let k = 0; k < n; k++) {
      const u0 = mix(a, b, k / n);
      const u1 = mix(a, b, (k + 1) / n);
      const y0 = roof(u0) + 0.035;
      const y1 = roof(u1) + 0.035;
      const p = e.at(u0 + 8.22, y0, 0.52);
      const q = e.at(u1 + 8.22, y1, 0.52);
      const r = e.at(u1 + 8.22, y1, -0.1);
      const s = e.at(u0 + 8.22, y0, -0.1);
      topTri(batches[material], p, q, r, shade, [uv(p), uv(q), uv(r)]);
      topTri(batches[material], p, r, s, shade, [uv(p), uv(r), uv(s)]);
      const drop = ([x, y, z]) => [x, y - 0.06, z];
      const soffitCol = color(0x5b4436);
      bottomTri(batches.timber, drop(p), drop(q), drop(r), soffitCol, [uv(p), uv(q), uv(r)]);
      bottomTri(batches.timber, drop(p), drop(r), drop(s), soffitCol, [uv(p), uv(r), uv(s)]);
      beam("timber", e.at(u0 + 8.22, y0 - 0.09, 0.52), e.at(u1 + 8.22, y1 - 0.09, 0.52), 0.05, 0x6d5143, false, 0.16);
    }
  }
  // Downpipe: K6VuW5 shows it down the north-west corner of the tall rubble block (piece 2), not at
  // the white house, where it stood detached from the wall.
  const corner = [-95.72, 232.8];
  beam("zinc", [corner[0], ground(...corner) + 0.05, corner[1]], [corner[0], 0.52, corner[1]], 0.062, 0x929b96, true);
  const gable = (lo, hi, base, mat, shade, depth = 0) => {
    const cuts = [lo, ...(-0.8 > lo && -0.8 < hi ? [-0.8] : []), hi];
    for (let i = 1; i < cuts.length; i++) {
      const a = cuts[i - 1];
      const b = cuts[i];
      facadePanel(e, mat, a + 8.22, b + 8.22, base, base, roof(a), roof(b), color(shade), depth);
    }
  };
  // The left rubble panel started at u = -8.22 (x = -98.2), over the white rendered house (piece 0):
  // it stops at its east wall now (x = -95.0).
  // The upper barn gable starts at the east wall of the white house (u = -5.37, x = -95.33): it
  // used to run on over the white house and stood above its roof.
  // The gable stops at u = 4.46 (x = -85.6): east of it the white east house runs on 1.1 m further
  // south under the same roof, so a gable there stood inside its roof slope (owner's review). The
  // house's own south wall above the barn roof is the plaster step face of geo.josephBarn.
  facadePanel(e, "stone", -5.37 + 8.22, -2.35 + 8.22, 0.86, 0.86, 4.28, 4.28, color(0x989084), 0.03);
  facadePanel(e, "timber", 5.87, 12.68, 1.36, 1.36, 4.36, 4.36, color(0x523e34), 0.05);
  gable(-5.37, 4.46, 4.27, "timber", 0x4d3930, 0.055);

  for (const [u, y, w, h] of [
    [-1.23, 2.53, 1.45, 1.56],
    [1.0, 2.55, 1.72, 1.46],
    [1.45, 5.16, 0.76, 1.14],
  ]) {
    windowFrame(e, u + 8.22, y, w, h, color(0x715748), false);
  }
  for (const u of [-2.25, -0.12, 2.18, 3.1, 4.33]) {
    fixtureBox(e, "timber", u + 8.22, 3.49, 0.19, 0.17, 1.6, 0.19, 0x695041);
  }
  beam("timber", e.at(5.9, 3.52, 0.19), e.at(12.68, 3.52, 0.19), 0.19, 0x795b44);
  // Street view resolves the overhanging gable of the middle volume.
  const middleLeft = -5.51;
  const middleRight = 8.43;
  const midPeak = 1.71;
  const lower = segment(at(middleLeft, 8.66), at(middleRight, 8.66), -1);
  const midRoof = (u) => Math.min(0.393 * u + 2.59, -0.412 * u + 4.0);
  const timberLine = 1.21;
  for (const [a, b] of [
    [middleLeft, midPeak],
    [midPeak, middleRight],
  ]) {
    const point = (u, v, lift = 0) => {
      const q = at(u, v);
      return [q[0], midRoof(u) + lift, q[1]];
    };
    const p = point(a, 9.1);
    const q = point(b, 9.1);
    const r = point(b, 7.81);
    const t = point(a, 7.81);
    const tint = color(a < 0 ? 0xa6a6a0 : 0x988d83);
    topTri(batches.rustedZinc, p, q, r, tint, [
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
    topTri(batches.rustedZinc, p, r, t, tint, [
      [0, 0],
      [1, 1],
      [0, 1],
    ]);
    const drop = ([x, y, z]) => [x, y - 0.085, z];
    const underTint = tint.clone().multiplyScalar(0.8);
    bottomTri(batches.rustedZinc, drop(p), drop(q), drop(r), underTint, [
      [0, 0],
      [1, 0],
      [1, 1],
    ]);
    bottomTri(batches.rustedZinc, drop(p), drop(r), drop(t), underTint, [
      [0, 0],
      [1, 1],
      [0, 1],
    ]);
    const mx = (p[0] + q[0] + r[0] + t[0]) * 0.25, mz = (p[2] + q[2] + r[2] + t[2]) * 0.25;
    for (const [qa, qb] of [[p, q], [q, r], [r, t], [t, p]]) {
      const nx = qb[2] - qa[2], nz = -(qb[0] - qa[0]);
      const cx = (qa[0] + qb[0]) * 0.5 - mx, cz = (qa[2] + qb[2]) * 0.5 - mz;
      if (nx * cx + nz * cz < 0) batches.rustedZinc.quad(qb, qa, drop(qa), drop(qb), tint);
      else batches.rustedZinc.quad(qa, qb, drop(qb), drop(qa), tint);
    }
    beam("zinc", p, q, 0.105, 0xa7aeaa, false, 0.096);
    for (let u = a + 0.27; u < b - 0.04; u += 0.44) {
      beam("timber", point(u, 9.09, -0.105), point(u, 8.01, -0.119), 0.087, 0x705747);
    }
    const h0 = midRoof(a) - 0.08;
    const h1 = midRoof(b) - 0.08;
    facadePanel(lower, "timber", a - middleLeft, b - middleLeft, Math.min(timberLine, h0), Math.min(timberLine, h1), h0, h1, color(0x695040), 0.032);
  }
  function portion(lo, hi, base, top, mat, tint, depth = 0.033) {
    const w0 = lo - middleLeft;
    const w1 = hi - middleLeft;
    facadePanel(lower, mat, w0, w1, base, base, Math.min(top, midRoof(lo) - 0.09), Math.min(top, midRoof(hi) - 0.09), color(tint), depth);
  }
  portion(-3.42, -0.75, -5.6, timberLine, "stone", 0xb8b9b2);
  portion(5.48, 8.24, -3.88, timberLine, "stone", 0xafb2ad);
  portion(-0.75, 5.47, -1.63, timberLine, "timber", 0x705343);
  portion(-0.64, 5.47, -4.85, -1.63, "plaster", 0xbab9ac, 0.035);
  const grain = seedRandom(2254);
  for (let u = -0.67; u < 5.44; u += 0.22) {
    const top = Math.min(timberLine, midRoof(u) - 0.18);
    const lo = -1.55 + grain() * 0.26;
    fixtureBox(
      lower,
      "timber",
      u - middleLeft,
      (top + lo) * 0.5,
      0.079,
      0.166,
      top - lo,
      0.052,
      [0x7b5b47, 0x957456, 0x695040, 0x806251][Math.floor(grain() * 4)]
    );
  }
  for (const [u, h, w, t] of [
    [0.22, 1.96, 0.63, 0.94],
    [0.67, -0.57, 0.87, 1.22],
    [2.14, -0.55, 1.03, 1.26],
    [6.17, -2.27, 0.69, 0.65],
  ]) {
    windowFrame(lower, u - middleLeft, h, w, t, color(0x76624f), false);
  }
  for (const h of [timberLine, -1.56]) {
    beam("timber", lower.at(-0.72 - middleLeft, h, 0.139), lower.at(5.49 - middleLeft, h, 0.139), 0.093, 0x755745);
  }
}
