import { color, mix } from "../../core/utils.js";
import { beam, bottomTri, box, facadePanel, fitWallTop, fixtureBox, segment, topTri, windowFrame } from "../primitives.js";
import { emitOrientedStep, planesHeightAt } from "../roofs.js";
import { bindBuildings, getBuildingContext } from "../context.js";
import { addStreetFacade } from "../facades/index.js";

export function sampleWallBaseProfile(edge, ground, maxTop, { maxStep = 0.3, embed = 0.28, thickness = 0.03 } = {}) {
  const steps = Math.max(1, Math.ceil(edge.len / maxStep));
  const samples = [];
  for (let i = 0; i <= steps; i++) {
    const w = (edge.len * i) / steps;
    const pOut = edge.at(w, 0, 0);
    const pIn = edge.at(w, 0, -thickness);
    const minGround = Math.min(ground(pOut[0], pOut[2]), ground(pIn[0], pIn[2]));
    const y = Math.min(maxTop - 0.05, minGround - embed);
    samples.push({ w, y });
  }
  return samples;
}

export function addVillardComplex(ctx = null) {
  const { geo, batches, ground } = ctx ? bindBuildings(ctx) : getBuildingContext();
  const { planes, walls, steps } = geo.villardComplex;
  const toWorld = ([x, z, y]) => [x, y, z];
  // Street View 0kBZla / EBiHEQ / Pus67R (2024): dark teal-grey corrugated sheet on every roof plane.
  const colorFor = [0x5f7076, 0x66777d, 0x5a6a70, 0x5c6c72, 0x627379, 0x5e6f75];
  const uv = ([x, y, z]) => [(x * 0.8448 + z * 0.5351) * 0.31, (-x * 0.5351 + z * 0.8448) * 0.3 + y * 0.11];
  const drop = ([x, y, z]) => [x, y - 0.06, z];
  const roofEdges = new Map();
  const edgeKey = (p, q) => {
    const ka = p.map((v) => v.toFixed(3)).join(",");
    const kb = q.map((v) => v.toFixed(3)).join(",");
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };
  for (const [j, vertices] of planes.entries()) {
    const shade = color(colorFor[j]);
    const isCanopy = j >= 4;
    const underBatch = isCanopy ? batches.zinc : batches.timber;
    const underShade = isCanopy ? shade.clone().multiplyScalar(0.8) : color(0x3a241a);
    for (let i = 0; i < vertices.length; i += 9) {
      const a = toWorld(vertices.slice(i, i + 3));
      const b = toWorld(vertices.slice(i + 3, i + 6));
      const c = toWorld(vertices.slice(i + 6, i + 9));
      topTri(batches.zinc, a, b, c, shade, [uv(a), uv(b), uv(c)]);
      bottomTri(underBatch, drop(a), drop(b), drop(c), underShade, [uv(a), uv(b), uv(c)]);
      for (const [p, q] of [[a, b], [b, c], [c, a]]) {
        const k = edgeKey(p, q);
        if (roofEdges.has(k)) roofEdges.delete(k);
        else roofEdges.set(k, [p, q, shade]);
      }
    }
  }
  for (const [a, b, shade] of roofEdges.values()) {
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
    if (!skip) batches.zinc.quad(...(flip ? [b, a, d, c] : [a, b, c, d]), shade);
  }
  const stepHeightAt = (x, z) => planesHeightAt(planes, x, z);
  for (const vertices of steps) emitOrientedStep(batches.timber, vertices.map(toWorld), color(0x785345), stepHeightAt);

  // Extended SW gable overhang + dark soffit + purlins + ridge chimney on the foreground house block (Planes 2 & 3)
  const L_b = [51.65, 34.28, 168.21];
  const R_b = [56.864, 36.79, 171.305];
  const S_b = [63.26, 33.66, 175.07];
  const oSW = [-0.51 * 0.72, 0, 0.86 * 0.72];
  const L_f = [L_b[0] + oSW[0], L_b[1], L_b[2] + oSW[2]];
  const R_f = [R_b[0] + oSW[0], R_b[1], R_b[2] + oSW[2]];
  const S_f = [S_b[0] + oSW[0], S_b[1], S_b[2] + oSW[2]];
  const L_ne = [58.58, 34.31, 157.69];
  const L_nw = [51.65, 34.28, 168.21];
  const L_nw_b = [52.099, 34.5, 168.5];
  const L_ne_b = [59.049, 34.526, 157.993];
  const soffitCol = color(0x3a241a);
  const vergeCol = color(0x5b646d);
  const purlinCol = 0x4a2f21;
  topTri(batches.zinc, L_b, R_b, R_f, vergeCol, [uv(L_b), uv(R_b), uv(R_f)]);
  topTri(batches.zinc, L_b, R_f, L_f, vergeCol, [uv(L_b), uv(R_f), uv(L_f)]);
  topTri(batches.zinc, R_b, S_b, S_f, vergeCol, [uv(R_b), uv(S_b), uv(S_f)]);
  topTri(batches.zinc, R_b, S_f, R_f, vergeCol, [uv(R_b), uv(S_f), uv(R_f)]);
  const sUv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const dropS = ([x, y, z]) => [x, y - 0.05, z];
  bottomTri(batches.timber, dropS(L_f), dropS(R_f), dropS(R_b), soffitCol, [sUv[0], sUv[1], sUv[2]]);
  bottomTri(batches.timber, dropS(L_f), dropS(R_b), dropS(L_b), soffitCol, [sUv[0], sUv[2], sUv[3]]);
  bottomTri(batches.timber, dropS(R_f), dropS(S_f), dropS(S_b), soffitCol, [sUv[0], sUv[1], sUv[2]]);
  bottomTri(batches.timber, dropS(R_f), dropS(S_b), dropS(R_b), soffitCol, [sUv[0], sUv[2], sUv[3]]);
  bottomTri(batches.timber, dropS(L_nw), dropS(L_ne), dropS(L_ne_b), soffitCol, [sUv[0], sUv[1], sUv[2]]);
  bottomTri(batches.timber, dropS(L_nw), dropS(L_ne_b), dropS(L_nw_b), soffitCol, [sUv[0], sUv[2], sUv[3]]);
  // Gable bargeboard fascia & projecting purlin beams
  beam("timber", L_f, R_f, 0.09, purlinCol, false, 0.14);
  beam("timber", R_f, S_f, 0.09, purlinCol, false, 0.14);
  for (const frac of [0.02, 0.36, 0.68, 1.0]) {
    const b1 = frac <= 0.5 ? L_b.map((v, i) => mix(v, R_b[i], frac * 2)) : R_b.map((v, i) => mix(v, S_b[i], (frac - 0.5) * 2));
    const f1 = frac <= 0.5 ? L_f.map((v, i) => mix(v, R_f[i], frac * 2)) : R_f.map((v, i) => mix(v, S_f[i], (frac - 0.5) * 2));
    beam("timber", [b1[0], b1[1] - 0.16, b1[2]], [f1[0], f1[1] - 0.16, f1[2]], 0.09, purlinCol, false, 0.13);
  }
  box("plaster", 58.2, 37.25, 168.4, 0.72, 1.25, 0.58, -0.98, 0xc4beb3);
  box("zinc", 58.2, 37.9, 168.4, 0.82, 0.09, 0.68, -0.98, 0x6f7780);

  for (const [a, b, k] of walls) {
    let e = segment(a, b, 1);
    if (e.len < 0.07) continue;
    const mx = (a[0] + b[0]) * 0.5, mz = (a[1] + b[1]) * 0.5;
    let flip = false;
    for (const dist of [0.9, 1.8, 0.35]) {
      const hP = planesHeightAt(planes, mx + e.normal[0] * dist, mz + e.normal[1] * dist);
      const hM = planesHeightAt(planes, mx - e.normal[0] * dist, mz - e.normal[1] * dist);
      if ((hP !== null) !== (hM !== null)) { flip = hP !== null; break; }
      if (hP !== null && hM !== null && Math.abs(hP - hM) > 0.08) { flip = hP > hM; break; }
    }
    if (flip) e = segment(a, b, -1);
    const inE = segment(b, a, flip ? -1 : 1);
    const baseA = ground(a[0], a[1]) - 0.28;
    const baseB = ground(b[0], b[1]) - 0.28;
    const front = e.normal[0] * -0.5351 + e.normal[1] * 0.8448;
    const towardLeft = e.normal[0] * -0.8448 + e.normal[1] * -0.5351;
    const mainBlock = k === 2 || k === 3;
    const tops = [a[2] - 0.025, b[2] - 0.025];

    if (mainBlock) {
      const ySplit = 31.82;
      const split = tops.map((h, i) => Math.min(h, Math.max([baseA, baseB][i] + 0.5, ySplit)));
      // Lower cement-grey plaster walls + darker concrete base skirt + floor slab bands
      const skirt = [Math.min(split[0], baseA + 1.15), Math.min(split[1], baseB + 1.15)];
      facadePanel(e, "plaster", 0, e.len, baseA, baseB, skirt[0], skirt[1], color(0xb0aaa0));
      facadePanel(e, "plaster", 0, e.len, skirt[0], skirt[1], split[0], split[1], color(0xc9c2b4));
      // Upper dark-brown vertical timber cladding (bardage) above y = 31.82
      if (tops[0] > split[0] + 0.04 || tops[1] > split[1] + 0.04) {
        facadePanel(e, "timber", 0, e.len, split[0], split[1], tops[0], tops[1], color(0x5d3726), 0, false);
        const nb = Math.max(2, Math.floor(e.len / 0.72));
        for (let bi = 1; bi < nb; bi++) {
          const bw = e.len * (bi / nb);
          const byTop = mix(tops[0], tops[1], bi / nb);
          const byBot = mix(split[0], split[1], bi / nb);
          if (byTop > byBot + 0.2) fixtureBox(e, "timber", bw, (byBot + byTop) * 0.5, 0.018, 0.045, byTop - byBot, 0.032, 0x422518);
        }
      }
      beam("zinc", e.at(0, tops[0] - 0.09, 0.12), e.at(e.len, tops[1] - 0.09, 0.12), 0.1, 0x6e767e);
      // Horizontal floor slab concrete bands at 26.80, 29.25, 31.78
      for (const [bandY, colHex, outD] of [
        [26.82, 0xa7a196, 0.04],
        [29.26, 0xb3ada2, 0.045],
        [31.76, 0xeae5dc, 0.07],
      ]) {
        const y0 = Math.max(baseA, baseB);
        const y1 = Math.min(split[0], split[1]);
        if (bandY > y0 + 0.15 && bandY < y1 + 0.25) fixtureBox(e, "plaster", e.len * 0.5, bandY, outD * 0.5, e.len + 0.06, 0.21, outD, colHex);
      }

      // Camera-facing WNW main facade: Wall 4 (10.40m) & Wall 3 (2.20m)
      if (towardLeft > 0.8 && k === 2) {
        if (e.len > 8) {
          // Upper timber cladding windows (w=0 is SW front corner on right, w=10.4 is NE left)
          windowFrame(e, 2.05, 33.15, 0.78, 0.94, color(0x3f2418), false);
          windowFrame(e, 5.85, 33.15, 0.98, 0.94, color(0x3f2418), false);
          windowFrame(e, 9.35, 33.15, 0.85, 1.12, color(0x3f2418), false);
          // 2nd floor plaster windows (29.25..31.82)
          windowFrame(e, 3.45, 30.48, 0.76, 0.98, color(0x4b3b32), false);
          windowFrame(e, 7.4, 30.65, 1.05, 0.52, color(0x4b3b32), false);
          // 1st floor plaster windows (26.80..29.25)
          windowFrame(e, 3.95, 27.88, 0.84, 0.88, color(0x4b3b32), false);
          // Lower WNW lean-to shed (appentis) on lower left/center
          const shedBase = ground(e.at(4.5, 0, 0.9)[0], e.at(4.5, 0, 0.9)[2]);
          fixtureBox(e, "timber", 4.6, shedBase + 0.95, 0.78, 5.6, 1.95, 1.56, 0x3a251a);
          const sA = e.at(1.75, 26.82, 0.02);
          const sB = e.at(7.45, 26.82, 0.02);
          const sC = e.at(7.45, 26.08, 1.72);
          const sD = e.at(1.75, 26.08, 1.72);
          const shedCol = color(0x4e545b);
          const shedUnder = shedCol.clone().multiplyScalar(0.85);
          const shedUv = [[0, 0], [1, 0], [1, 1], [0, 1]];
          topTri(batches.zinc, sA, sB, sC, shedCol, [shedUv[0], shedUv[1], shedUv[2]]);
          topTri(batches.zinc, sA, sC, sD, shedCol, [shedUv[0], shedUv[2], shedUv[3]]);
          const drop = (p) => [p[0], p[1] - 0.04, p[2]];
          bottomTri(batches.zinc, drop(sA), drop(sB), drop(sC), shedUnder, [shedUv[0], shedUv[1], shedUv[2]]);
          bottomTri(batches.zinc, drop(sA), drop(sC), drop(sD), shedUnder, [shedUv[0], shedUv[2], shedUv[3]]);
          for (const px of [1.85, 4.6, 7.35]) fixtureBox(e, "timber", px, shedBase + 0.95, 1.54, 0.11, 2.0, 0.11, 0x2e1c14);
        } else if (e.len > 1.8) {
          // Wall 3 left end bay
          windowFrame(e, 1.1, 30.48, 0.74, 0.96, color(0x4b3b32), false);
        }
      }

      // SW Gable right half (Wall 37: (62.80,174.80)->(56.86,171.31)) + left half (Wall 36)
      if (front > 0.8) {
        // White balcony fascia band across SW gable
        fixtureBox(e, "plaster", e.len * 0.5, 31.76, 0.12, e.len + 0.18, 0.26, 0.24, 0xefeae1);
        if (k === 3) {
          // Right half (SE corner w=0 to ridge center w=6.89): wrap-around balcony + dark balustrade
          const bStart = -1.0;
          const bEnd = e.len - 0.9;
          const bLen = bEnd - bStart;
          const bMid = (bStart + bEnd) * 0.5;
          fixtureBox(e, "timber", bMid, 31.72, 0.52, bLen, 0.16, 1.02, 0x492c1f);
          fixtureBox(e, "plaster", bMid, 31.76, 0.98, bLen + 0.04, 0.24, 0.1, 0xf0ebe3);
          fixtureBox(e, "iron", bMid, 32.78, 1.0, bLen, 0.06, 0.06, 0x33302d);
          fixtureBox(e, "iron", bStart, 32.78, 0.52, 0.06, 0.06, 1.0, 0x33302d);
          for (let ri = 0; ri <= Math.floor(bLen / 0.65); ri++) fixtureBox(e, "iron", bStart + ri * 0.65, 32.3, 1.0, 0.04, 0.96, 0.04, 0x383430);
          windowFrame(e, 2.3, 32.9, 1.15, 1.5, color(0x3f2418), false);
          windowFrame(e, 4.8, 33.15, 0.95, 1.15, color(0x3f2418), false);
          windowFrame(e, 2.6, 30.35, 1.05, 1.15, color(0x4b3b32), false);
          windowFrame(e, 5.0, 30.35, 0.95, 1.1, color(0x4b3b32), false);
          windowFrame(e, 2.6, 27.85, 1.05, 1.15, color(0x4b3b32), false);
        } else {
          // Wall 36 left half of SW gable
          windowFrame(e, 2.0, 33.45, 0.92, 1.15, color(0x3f2418), false);
          windowFrame(e, 2.1, 30.35, 0.92, 1.1, color(0x4b3b32), false);
          windowFrame(e, 2.1, 27.85, 0.92, 1.1, color(0x4b3b32), false);
        }
      }

      // ESE side return (Wall 35: (68.77,166.75) -> (62.80,174.80))
      if (k === 3 && front < 0.4) {
        const rStart = e.len - 5.8;
        const rEnd = e.len + 0.05;
        const rMid = (rStart + rEnd) * 0.5;
        const rLen = rEnd - rStart;
        fixtureBox(e, "timber", rMid, 31.72, 0.52, rLen, 0.16, 1.02, 0x492c1f);
        fixtureBox(e, "plaster", rMid, 31.76, 0.98, rLen + 0.04, 0.24, 0.1, 0xf0ebe3);
        fixtureBox(e, "iron", rMid, 32.78, 1.0, rLen, 0.06, 0.06, 0x33302d);
        for (let ri = 0; ri <= Math.floor(rLen / 0.65); ri++) fixtureBox(e, "iron", rStart + ri * 0.65, 32.3, 1.0, 0.04, 0.96, 0.04, 0x383430);
        windowFrame(e, e.len - 2.2, 32.9, 1.1, 1.5, color(0x3f2418), false);
        windowFrame(e, e.len - 4.5, 33.05, 0.95, 1.2, color(0x3f2418), false);
        windowFrame(e, e.len - 2.2, 30.35, 1.0, 1.15, color(0x4b3b32), false);
        windowFrame(e, e.len - 4.8, 30.35, 0.95, 1.15, color(0x4b3b32), false);
      }
      continue;
    }

    // The two low roof planes form an open working canopy on the east end.
    if (k === 5 || (k === 4 && Math.max(...tops) < 30.0)) continue;
    if (k === 0 && e.a[0] >= 76.39 && e.b[0] <= 108.0) {
      const split = tops.map((h, i) => Math.max([baseA, baseB][i] + 0.12, h - 0.87));
      facadePanel(e, "block", 0, e.len, baseA, baseB, split[0], split[1], color(0xa6a69c));
      facadePanel(e, "timber", 0, e.len, split[0], split[1], ...tops, color(0x716554));
      facadePanel(inE, "block", 0, inE.len, baseB, baseA, split[1], split[0], color(0xa6a69c), 0.03);
      facadePanel(inE, "timber", 0, inE.len, split[1], split[0], tops[1], tops[0], color(0x716554), 0.03);
      continue;
    }
    if (k === 1 && e.normal[1] > 0.62 && e.a[0] >= 69.08 && e.b[0] >= 69.08) {
      facadePanel(e, "block", 0, e.len, baseA, baseB, 28.44, 28.44, color(0xb1aa98));
      facadePanel(e, "timber", 0, e.len, 28.44, 28.44, ...tops, color(0x92634f));
      facadePanel(inE, "block", 0, inE.len, baseB, baseA, 28.44, 28.44, color(0xb1aa98), 0.03);
      facadePanel(inE, "timber", 0, inE.len, 28.44, 28.44, tops[1], tops[0], color(0x92634f), 0.03);
      continue;
    }
    fitWallTop(
      e,
      "plaster",
      (x, z) => mix(tops[0], tops[1], ((x - e.a[0]) * e.along[0] + (z - e.a[1]) * e.along[1]) / e.len),
      color(0xd5cdbf),
      Math.min(baseA, baseB)
    );
    if (k === 0 || k === 1 || a[0] >= 87 || b[0] >= 87) {
      facadePanel(inE, "plaster", 0, inE.len, baseB, baseA, tops[1], tops[0], color(0xd5cdbf), 0.03);
    }
  }
  for (const [pa, pb, topA, topB] of [
    [[105.90, 174.10], [98.17, 185.38], 31.44, 31.56],
    [[98.17, 185.38], [90.15, 180.29], 31.36, 31.28],
  ]) {
    const we = segment(pa, pb, 1);
    const weIn = segment(pb, pa, 1);
    const mid = 28.6;
    const baseProfile = sampleWallBaseProfile(we, ground, mid);
    for (let i = 0; i < baseProfile.length - 1; i++) {
      const { w: w0, y: b0 } = baseProfile[i];
      const { w: w1, y: b1 } = baseProfile[i + 1];
      facadePanel(we, "block", w0, w1, b0, b1, mid, mid, color(0xa6a69c));
      facadePanel(weIn, "block", we.len - w1, we.len - w0, b1, b0, mid, mid, color(0xa6a69c), 0.03);
    }
    facadePanel(we, "timber", 0, we.len, mid, mid, topA, topB, color(0x6c4c38));
    facadePanel(weIn, "timber", 0, weIn.len, mid, mid, topB, topA, color(0x6c4c38), 0.03);
  }
  const ring = geo.buildings.find((b) => b[8] === geo.villardComplex.id)[0][0];
  const edges = ring.map((p, i) => segment(p, ring[(i + 1) % ring.length], 1));
  addStreetFacade({ number: 82 }, { edges }, ctx);
}
