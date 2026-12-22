import { color, mix } from "../../core/utils.js";
import {
  beam,
  benchAt,
  bottomTri,
  facadePanel,
  fixtureBox,
  groundPolygon,
  roofSurface,
  segment,
  signedArea,
} from "../primitives.js";
import { getBuildingContext } from "../context.js";
import { civicParts } from "./ids.js";
import { addSchoolWing } from "./schoolWing.js";
import { addTownHall } from "./townHall.js";

export { civicParts };

/** Town hall and school wing, terrace included. */
export function addCivicCampus(ctx = null) {
  const { geo } = getBuildingContext(ctx);
  const survey = geo.civicSurvey;
  const [ox, oz] = survey.origin;
  const [ax, az] = survey.axis;
  const [bx, bz] = survey.depth;
  const at = (u, v) => [ox + ax * u + bx * v, oz + az * u + bz * v];
  const hall = addTownHall(survey, at);
  addSchoolWing(survey.schoolRoof, hall);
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
