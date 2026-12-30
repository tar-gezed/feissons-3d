// Windows stand in the thickness of their wall. The façades give each of them a place on the line of the wall; the
// render, stones or boards drawn there may be a few centimetres in front of that line. Once everything is drawn, each
// window looks for the surface people see, its joinery goes behind it, the reveals join the two and the wall is cut
// round the opening (wallCuts.js). Nothing is laid over a wall and no wall hides a window.

import { color } from "../core/utils.js";
import { LEVEL } from "./wallCuts.js";

// Where the visible wall may be, from the line of the façade; beyond REACH only when there is no wall nearer.
const NEAR = -0.6, REACH = 0.135, FAR = 0.52;
const REVEAL = { plaster: 0.11, homePlaster: 0.11, aged: 0.13, limed: 0.13, roughcast: 0.13, stone: 0.15, masonry: 0.17, block: 0.11 };
const CLADDING = new Set(["boards", "timber", "homeTimber"]);
const PROUD = 0.045; // how far a frame stands out of the boards around it
const CLADDING_AREA = 0.2; // square metres: smaller pieces of timber are not a wall
const BRUSH = 0.004;
const CELL = 3;
const cellKey = (x, z) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;

/** Depth of the triangle at `i` in front of the point (x, y, z) of a façade, along its normal; null when beside. */
function depthAt(p, i, x, y, z, [nx, nz]) {
  const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2];
  const vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2];
  const qx = uy * vz - uz * vy, qy = uz * vx - ux * vz, qz = ux * vy - uy * vx, l = Math.hypot(qx, qy, qz);
  const facing = (qx * nx + qz * nz) / l;
  if (!(Math.abs(facing) > 0.985)) return null;
  const t = ((p[i] - x) * qx + (p[i + 1] - y) * qy + (p[i + 2] - z) * qz) / l / facing;
  if (t < NEAR || t > FAR) return null;
  const ax = x + nx * t - p[i], ay = y - p[i + 1], az = z + nz * t - p[i + 2];
  const uu = ux * ux + uy * uy + uz * uz, vv = vx * vx + vy * vy + vz * vz, uv = ux * vx + uy * vy + uz * vz;
  const au = ax * ux + ay * uy + az * uz, av = ax * vx + ay * vy + az * vz, det = uu * vv - uv * uv;
  const s = (vv * au - uv * av) / det, r = (uu * av - uv * au) / det;
  return s >= -1e-4 && r >= -1e-4 && s + r <= 1.0001 ? t : null;
}

/** Finds, for a few points of each window, the wall seen in front of it; planks drawn after it are its shutters. */
function readWalls(batches, windows) {
  const cells = new Map();
  for (const window of windows) {
    const { edge, u, y, w, h } = window;
    window.points = [[0, 0], [-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]].map(([a, b]) => {
      const [px, py, pz] = edge.at(u + a * w, y + b * h);
      return { x: px, y: py, z: pz, depth: null, mat: null, shade: null };
    });
    const k = cellKey(window.points[0].x, window.points[0].z);
    if (cells.has(k)) cells.get(k).push(window);
    else cells.set(k, [window]);
  }
  const seen = new Set();
  for (const [mat, batch] of Object.entries(batches)) {
    if ((!REVEAL[mat] && !CLADDING.has(mat)) || !batch?.n || seen.has(batch)) continue;
    seen.add(batch);
    const { p, c, n } = batch;
    for (let i = 0; i < 3 * n; i += 9) {
      const ux = p[i + 3] - p[i], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vz = p[i + 8] - p[i + 2];
      const uy = p[i + 4] - p[i + 1], vy = p[i + 7] - p[i + 1];
      const area = Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
      if (area < (REVEAL[mat] ? 0.02 : CLADDING_AREA / 2)) continue;
      const x0 = p[i] + Math.min(0, ux, vx) - 1.5, x1 = p[i] + Math.max(0, ux, vx) + 1.5;
      const z0 = p[i + 2] + Math.min(0, uz, vz) - 1.5, z1 = p[i + 2] + Math.max(0, uz, vz) + 1.5;
      for (let x = Math.floor(x0 / CELL); x <= Math.floor(x1 / CELL); x++) for (let z = Math.floor(z0 / CELL); z <= Math.floor(z1 / CELL); z++) {
        const near = cells.get((x + 4096) * 8192 + z + 4096);
        if (!near) continue;
        for (const window of near) if (mat !== "timber" || i < 3 * window.order) for (const q of window.points) {
          const depth = depthAt(p, i, q.x, q.y, q.z, window.edge.normal);
          if (depth == null) continue;
          // The outermost surface near the line, or else the first one beyond it.
          if (q.depth != null && (depth > REACH ? depth >= q.depth : q.depth <= REACH && depth <= q.depth + 1e-4)) continue;
          q.depth = depth;
          q.mat = mat;
          q.shade = { r: c[i], g: c[i + 1], b: c[i + 2] };
        }
      }
    }
  }
}

/** Moves the vertices of a drawn part along the normal of its façade: `place` gives the new depth of each. */
function move({ batch, from, to }, edge, place) {
  const [nx, nz] = edge.normal, [ox, oz] = edge.a, p = batch.p;
  for (let i = 3 * from; i < 3 * to; i += 3) {
    const depth = (p[i] - ox) * nx + (p[i + 2] - oz) * nz, d = place(depth) - depth;
    p[i] += nx * d;
    p[i + 2] += nz * d;
  }
}

/** The sides of an opening get less sky than the wall around it. */
const shaded = ({ r, g, b }) => ({ r: r * 0.5, g: g * 0.53, b: b * 0.58 });

function drawReveals(batch, { edge, u, y, w, h }, front, back, shade) {
  const x0 = u - w / 2, x1 = u + w / 2, y0 = y - h / 2, y1 = y + h / 2;
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  // Seen from the middle of the opening, whichever way the façade is described.
  const turned = edge.along[1] * edge.normal[0] - edge.along[0] * edge.normal[1] > 0;
  corners.forEach(([a, b], i) => {
    const [c, d] = corners[(i + 1) % 4];
    const ring = [[a, b, front], [c, d, front], [c, d, back], [a, b, back]];
    if (!turned) ring.reverse();
    batch.quad(...ring.map(([s, t, depth]) => edge.at(s, t, depth)), shade, ring.map(([s, t, depth]) => [(s + depth) * 0.44, (t + depth) * 0.39]));
  });
}

/** Painted surround: four pieces level with the wall (a brush stroke proud), which is cut along their outline. */
function drawBand(batch, { edge, u, y, w, h, band }, depth) {
  const x = w / 2, z = h / 2, { side } = band, d = depth + BRUSH;
  const turned = edge.along[1] * edge.normal[0] - edge.along[0] * edge.normal[1] > 0;
  for (const [x0, x1, y0, y1] of [[-x - side, -x, -z - side, z + side], [x, x + side, -z - side, z + side], [-x, x, z, z + side], [-x, x, -z - side, -z]]) {
    const ring = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([a, b]) => [u + a, y + b]);
    if (turned) ring.reverse();
    batch.quad(...ring.map(([s, t]) => edge.at(s, t, d)), color(band.shade), ring.map(([s, t]) => [s * 0.44, t * 0.39]));
  }
}

/**
 * Sets the windows in their walls; returns the openings to cut (wallCuts.js) and the windows without a wall.
 * `windows` and `fixtures` come from primitives.js.
 */
export function setWindowsBack(batches, windows, fixtures) {
  readWalls(batches, windows);
  const openings = [];
  let alone = 0;
  for (const window of windows) {
    const { edge, u, y, w, h, front, joinery, sill, outside } = window;
    const found = window.points.filter((q) => q.depth != null);
    if (!found.length) {
      alone++;
      continue;
    }
    const seen = found.reduce((best, q) => (q.depth > best.depth ? q : best));
    const depth = seen.depth, clad = found.some((q) => CLADDING.has(q.mat)) || found.length < 5;
    const reveal = clad ? 0 : REVEAL[seen.mat];
    // In masonry the frame is at the back of the reveal; among boards it stands a little out of them.
    const step = clad ? depth + PROUD - front : depth - reveal - front;
    if (Math.abs(step) > 1e-4) {
      for (const part of joinery) move(part, edge, (d) => d + step);
      // Glazing bars and other details that the façade adds to this window go with it.
      for (const f of fixtures.get(edge) ?? []) {
        if (Math.abs(f.u - u) + f.w / 2 < w / 2 + 0.02 && Math.abs(f.y - y) + f.h / 2 < h / 2 + 0.02 && f.d < front + 0.12) move(f, edge, (d) => d + step);
      }
    }
    if (Math.abs(depth) > 1e-4) for (const part of outside) move(part, edge, (d) => d + depth);
    if (sill) {
      const from = clad ? depth : depth - reveal, to = depth + (clad ? 0.1 : 0.055);
      move(sill, edge, (d) => from + ((d - sill.d0) / (sill.d1 - sill.d0)) * (to - from));
    }
    if (!clad) drawReveals(batches[seen.mat], window, depth, depth - reveal - 0.02, shaded(seen.shade));
    const band = !clad && window.band;
    if (band) drawBand(batches[band.mat ?? seen.mat], window, depth);
    const grow = band ? 2 * band.side : 0;
    openings.push({ edge, u, y, w: w + grow, h: h + grow, front: band ? depth + BRUSH / 2 - LEVEL : depth, back: depth - reveal - 0.14 });
  }
  return { openings, alone };
}
