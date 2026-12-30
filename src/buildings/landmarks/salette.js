// Chapel Notre-Dame de la Salette (Pré Benoît, 1779): painted front, rubble sides, broad roof on stepped purlins, gravel
// forecourt. Measured on two photographs set in the frame of its surveyed roof: 27 August 2016 (valleedebozel.com) and
// March 2022 (visorando.com). The painted front and the stones of the sides come from scripts/bake_salette.py.
import { color, mix } from "../../core/utils.js";
import { FORECOURT, PAINTED, salettePlan } from "../../world/salette.js";
import { getBuildingContext } from "../context.js";
import { pierceWall } from "../openings.js";
import { plantFlower } from "../planting.js";
import { beam, box, fixtureBox, groundPolygon, plank, segment } from "../primitives.js";
import { shakeRoof } from "../shakes.js";
import { signBoard } from "../signBoards.js";
import { rock } from "../stonework.js";
import { picnicTable } from "./churchYard.js";

// u along the front from west to east, v from the back towards the reader, metres; the walls stand between these lines.
const [WEST, EAST, BACK, FRONT] = [-1.86, 1.85, 0.98, 5.73], RIDGE = -0.0543;
const [EAVE_W, EAVE_E, REAR, VERGE] = [-2.7, 2.82, -0.1, 6.6];
const at = (u, v, y) => { const [x, z] = salettePlan(u, v); return [x, y, z]; };
/** Top of the tiles (IGN LiDAR HD), then the boards seen from below. */
const slope = (u, v) => 239.953 - 0.47249 * Math.max(0, RIDGE - u) - 0.48302 * Math.max(0, u - RIDGE) - 0.00277 * v;
const soffit = (u, v) => slope(u, v) - 0.085;

const DOOR = { u0: -0.39, u1: 0.4, y0: 235.5, y1: 237.08 }, LEFT = { u0: -1.07, u1: -0.64, y0: 236.55, y1: 237.15 }, RIGHT = { u0: 0.69, u1: 1.16, y0: 236.47, y1: 237.07 };
const NICHE = { u0: -0.195, u1: 0.2, y0: 237.64, y1: 238.25, arch: true, rise: 0.2 };
const LARCH = 0xd3a57a, INK = 0x0f0d0c, BARS = 0x2f2d2c;

/** Wall whose abscissa is read on the painted sheet: `start` is the place of its zero, `ahead` that of one metre. */
function paintedEdge(start, ahead, normal) {
  const a = salettePlan(...start), b = salettePlan(...ahead), l = Math.hypot(b[0] - a[0], b[1] - a[1]), far = [a[0] + ((b[0] - a[0]) / l) * 12, a[1] + ((b[1] - a[1]) / l) * 12];
  const e = segment(a, far, 1), n = [normal[0] * 0.892 + normal[1] * 0.453, -normal[0] * 0.453 + normal[1] * 0.892];
  return e.normal[0] * n[0] + e.normal[1] * n[1] > 0 ? e : segment(a, far, -1);
}

function walls() {
  const { ground } = getBuildingContext(), white = color(0xffffff);
  const footOf = (e) => (w) => { const [x, , z] = e.at(w, 0, 0.1); return ground(x, z) - 0.25; };
  // Front: w = u + 1.9 on the sheet.
  const shift = -PAINTED.front, hole = (o, depth, reveal, solid = false) => ({ ...o, u0: o.u0 + shift, u1: o.u1 + shift, depth, reveal: color(reveal), solid });
  const front = paintedEdge([PAINTED.front, FRONT], [PAINTED.front + 1, FRONT], [0, 1]);
  pierceWall(front, "fresco", {
    from: WEST + shift, to: EAST + shift, low: footOf(front), high: (w) => soffit(w - shift, FRONT) + 0.02, cuts: [RIDGE + shift], shade: white,
    openings: [hole(DOOR, 0.36, 0xd8b5a4, true), hole(LEFT, 0.34, 0xd9a595), hole(RIGHT, 0.34, 0xd9a595), hole(NICHE, 0.34, 0xd9a595)],
  });
  // Sides and back share the measured stones: the east side mirrored, the back further along.
  const [left, v0] = PAINTED.side, high = (place) => (w) => soffit(...place(w)) + 0.02;
  const side = (start, ahead, normal, place, from, to, cuts = []) => { const e = paintedEdge(start, ahead, normal); pierceWall(e, "fresco", { from, to, low: footOf(e), high: high(place), cuts, shade: white }); };
  const origin = v0 - left; // v of the zero of the sheet, on the west side
  side([WEST, origin], [WEST, origin + 1], [-1, 0], (w) => [WEST, w + origin], BACK - origin, FRONT - origin);
  const mirror = FRONT + BACK - origin;
  side([EAST, mirror], [EAST, mirror - 1], [1, 0], (w) => [EAST, mirror - w], mirror - FRONT, mirror - BACK);
  const rear = WEST - left - 1.1;
  side([rear, BACK], [rear + 1, BACK], [0, -1], (w) => [rear + w, BACK], WEST - rear, EAST - rear, [RIDGE - rear]);
  return front;
}

function openings(e) {
  const at0 = (u) => u - PAINTED.front, dark = (o, depth) => fixtureBox(e, "paint", at0((o.u0 + o.u1) / 2), (o.y0 + o.y1) / 2, -depth - 0.01, o.u1 - o.u0 + 0.02, o.y1 - o.y0 + 0.02, 0.02, INK);
  for (const o of [LEFT, RIGHT, NICHE]) dark(o, 0.33);
  const bar = (u0, y0, u1, y1, d) => beam("paint", e.at(at0(u0), y0, -d), e.at(at0(u1), y1, -d), 0.0075, BARS, true);
  for (const o of [LEFT, RIGHT]) {
    for (const t of [0.34, 0.68]) bar(mix(o.u0, o.u1, t), o.y0, mix(o.u0, o.u1, t), o.y1, 0.17);
    bar(o.u0, mix(o.y0, o.y1, 0.52), o.u1, mix(o.y0, o.y1, 0.52), 0.185);
  }
  for (const t of [0.35, 0.67]) bar(mix(NICHE.u0, NICHE.u1, t), NICHE.y0, mix(NICHE.u0, NICHE.u1, t), NICHE.y1 - 0.02, 0.17);
  // Door of broad boards laid level, the lowest one bleached by the snow, behind a worn sill of cement.
  const joints = [235.63, 235.93, 236.22, 236.48, 236.77, DOOR.y1 + 0.02], tones = [0xa8a08f, 0x6b4a34, 0x744f36, 0x64442f, 0x6f4c35], middle = at0((DOOR.u0 + DOOR.u1) / 2), wide = DOOR.u1 - DOOR.u0;
  for (let k = 1; k < joints.length; k++) {
    fixtureBox(e, "timber", middle, (joints[k - 1] + joints[k]) / 2, -0.345 + 0.003 * (k % 2), wide, joints[k] - joints[k - 1] - 0.004, 0.036, tones[k - 1]);
    for (const u of [-0.32, 0.33]) for (const t of [0.25, 0.75]) fixtureBox(e, "paint", at0(u), mix(joints[k - 1], joints[k], t), -0.325, 0.014, 0.014, 0.008, 0x37302b);
  }
  fixtureBox(e, "paint", at0(0.3), 236.56, -0.322, 0.075, 0.12, 0.012, 0x3a3531);
  beam("paint", e.at(at0(0.265), 236.6, -0.3), e.at(at0(0.34), 236.6, -0.3), 0.009, 0x4a443e, true);
  const [x, , z] = e.at(middle, 0, -0.16);
  box("aged", x, DOOR.y0 - 0.06, z, wide, 0.32, 0.46, e.yaw, 0xb9b3a3);
  // Small cast plate left of the window.
  fixtureBox(e, "paint", at0(-1.545), 236.87, 0.006, 0.112, 0.235, 0.012, 0x4b4a43);
  for (const dy of [-0.075, 0, 0.075]) fixtureBox(e, "paint", at0(-1.545), 236.87 + dy, 0.0125, 0.086, 0.052, 0.003, 0x2f302c);
}

/** Solid of a side view [v, y] between u0 and u1, its grain along v. */
function prism(outline, u0, u1, shade) {
  const { freshTimber } = getBuildingContext().batches, tone = color(shade), n = outline.length, uv = ([v, y]) => [5 + y, 5 + v];
  const facing = (points, spots, out) => {
    const [a, b, c] = points, p = b.map((q, k) => q - a[k]), q = c.map((r, k) => r - a[k]);
    const dot = (p[1] * q[2] - p[2] * q[1]) * out[0] + (p[2] * q[0] - p[0] * q[2]) * out[1] + (p[0] * q[1] - p[1] * q[0]) * out[2];
    if (dot > 0) for (let k = 2; k < points.length; k++) freshTimber.tri(points[0], points[k - 1], points[k], tone, [spots[0], spots[k - 1], spots[k]]);
    else for (let k = 2; k < points.length; k++) freshTimber.tri(points[0], points[k], points[k - 1], tone, [spots[0], spots[k], spots[k - 1]]);
  };
  for (const [u, s] of [[u0, -1], [u1, 1]]) facing(outline.map(([v, y]) => at(u, v, y)), outline.map(uv), [0.892 * s, 0, -0.453 * s]);
  const area = outline.reduce((s, [v, y], k) => { const [w, h] = outline[(k + 1) % n]; return s + v * h - w * y; }, 0);
  for (let k = 0; k < n; k++) {
    const [p, q] = [outline[k], outline[(k + 1) % n]], [dv, dy] = [q[0] - p[0], q[1] - p[1]], [nv, ny] = area > 0 ? [dy, -dv] : [-dy, dv];
    facing([at(u0, ...p), at(u1, ...p), at(u1, ...q), at(u0, ...q)], [[5, 5], [5 + u1 - u0, 5], [5 + u1 - u0, 5 + Math.hypot(dv, dy)], [5, 5 + Math.hypot(dv, dy)]], [0.453 * nv, ny, 0.892 * nv]);
  }
}

function roof() {
  const base = 0.03, corner = (u, v) => at(u, v, slope(u, v) - base), tile = { gauge: 0.185, wide: 0.205, under: 0.055, edge: LARCH, tiles: "stone", soffit: "freshTimber" };
  shakeRoof(corner(RIDGE, REAR), corner(RIDGE, VERGE), corner(EAVE_W, VERGE), corner(EAVE_W, REAR), 0x4f555e, { ...tile, seed: 3 });
  shakeRoof(corner(RIDGE, REAR), corner(RIDGE, VERGE), corner(EAVE_E, VERGE), corner(EAVE_E, REAR), 0x4f555e, { ...tile, seed: 8 });
  const dark = 0x3b3c40, along = (v, lift, from, to) => [at(from, v, slope(from, v) + lift), at(to, v, slope(to, v) + lift)];
  for (const [v, out] of [[VERGE, 1], [REAR, -1]]) for (const [a, b] of [[EAVE_W, RIDGE], [RIDGE, EAVE_E]]) {
    // Barge board, then the folded trim that covers the ends of the tiles.
    plank("timber", ...along(v + out * 0.016, -0.135, a, b), 0.032, 0.175, 0xb39a80);
    plank("paint", ...along(v + out * 0.03, -0.012, a, b), 0.028, 0.115, dark);
    plank("paint", ...along(v - out * 0.035, 0.036, a, b), 0.145, 0.012, dark);
    // A pair of rafters halfway under the overhang.
    plank("freshTimber", ...along(mix(out > 0 ? FRONT : BACK, v, 0.46), -0.137, a, b), 0.075, 0.1, 0xd2a478);
  }
  // Ridge cap in short lengths that lap over one another.
  for (let k = 0, n = 16; k < n; k++) for (const s of [-1, 1]) {
    const [v0, v1] = [k, k + 1.06].map((t) => mix(REAR, VERGE, Math.min(1, t / n))), lift = [0.034, 0.05], { batches } = getBuildingContext();
    const ridge = (v, l) => at(RIDGE, v, slope(RIDGE, v) + l + 0.012), low = (v, l) => at(RIDGE + s * 0.13, v, slope(RIDGE + s * 0.13, v) + l);
    const q = [ridge(v0, lift[0]), ridge(v1, lift[1]), low(v1, lift[1]), low(v0, lift[0])];
    batches.paint.quad(...(s > 0 ? q.reverse() : q), color(dark), [[0, 0], [1, 0], [1, 1], [0, 1]]);
  }
  // Purlins: the ridge one and those of the walls come out in three steps under both gables.
  for (const [u, half] of [[RIDGE + 0.05, 0.085], [WEST + 0.14, 0.08], [EAST - 0.14, 0.08]]) for (const [wall, end, s] of [[FRONT, VERGE - 0.03, 1], [BACK, REAR + 0.03, -1]]) {
    const top = Math.min(soffit(u - half, wall), soffit(u + half, wall)) - 0.1;
    let y = top;
    for (const [k, [out, high]] of [[end, 0.22], [mix(wall, end, 0.55), 0.19], [mix(wall, end, 0.34), 0.1]].entries()) {
      const cut = Math.min(0.13, high * 0.7);
      prism([[wall - s * 0.12, y], [out, y], [out, y - high + cut], [out - s * cut, y - high], [wall - s * 0.12, y - high]], u - half, u + half, [0xd8ab7f, 0xcb9c70, 0xdcb086][k]);
      y -= high;
    }
  }
  for (const [u, s] of [[EAVE_W, -1], [EAVE_E, 1]]) {
    beam("freshTimber", at(u - s * 0.018, REAR, slope(u, REAR) - 0.115), at(u - s * 0.018, VERGE, slope(u, VERGE) - 0.115), 0.03, 0xcf9f6c, false, 0.155);
    gutter(u + s * 0.062, slope(u, 3) - 0.055, s);
  }
}

/** Half-round zinc gutter on its hooks; at the back its pipe returns to the corner of the wall and down it. */
function gutter(u, y, s) {
  const { batches, ground } = getBuildingContext(), r = 0.062, zinc = 0x747b78, [v0, v1] = [REAR - 0.02, VERGE + 0.02];
  const P = (t, v, k) => at(u + k * Math.cos(t), v, y - k * Math.sin(t)), n = 10;
  const arc = (a, b, k, shade, flip) => {
    for (let i = 0; i < n; i++) {
      const [t0, t1] = [i, i + 1].map((j) => (Math.PI * j) / n), q = [P(t0, a, k), P(t0, b, k), P(t1, b, k), P(t1, a, k)];
      batches.paint.quad(...(flip ? q.reverse() : q), color(shade), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  };
  arc(v0, v1, r, zinc, false);
  arc(v0, v1, r - 0.004, 0x4f5452, true);
  for (const [v, flip] of [[v0, false], [v1, true]]) for (let i = 0; i < n; i++) {
    const [t0, t1] = [i, i + 1].map((j) => (Math.PI * j) / n), q = [at(u, v, y), P(t0, v, r), P(t1, v, r)];
    batches.paint.tri(...(flip ? q.reverse() : q), color(zinc), [[0, 0], [1, 0], [1, 1]]);
  }
  for (const side of [-1, 1]) beam("paint", at(u + side * r, v0, y), at(u + side * r, v1, y), 0.006, zinc, true);
  for (let v = v0 + 0.3; v < v1; v += 0.62) { arc(v, v + 0.026, r + 0.004, 0x626866, false); beam("paint", at(u + s * r, v + 0.013, y + 0.004), at(u - s * (r + 0.05), v + 0.013, y + 0.03), 0.012, 0x626866, false, 0.004); }
  const wall = s < 0 ? WEST - 0.07 : EAST + 0.07, spout = REAR + 0.35, corner = BACK + 0.12, [x, z] = salettePlan(wall, corner), foot = ground(x, z) + 0.12, pipe = [at(u, spout, y - r + 0.01), at(u, spout, y - 0.14), at(wall, corner, y - 0.72), at(wall, corner, foot + 0.12), at(wall - s * -0.12, corner - 0.02, foot)];
  for (let k = 1; k < pipe.length; k++) beam("paint", pipe[k - 1], pipe[k], 0.04, 0x7b8280, true);
}

/** Terracotta planter with its saucer and geraniums, `turn` from the line of the front. */
function planter(u, v, tints, seed) {
  const { ground } = getBuildingContext(), [x, z] = salettePlan(u, v), y = ground(x, z) + 0.03, clay = 0x8a4d37, yaw = Math.atan2(0.453, 0.892);
  box("paint", x, y + 0.012, z, 0.6, 0.024, 0.21, yaw, 0x7b4431);
  box("paint", x, y + 0.1, z, 0.55, 0.155, 0.165, yaw, clay);
  box("paint", x, y + 0.187, z, 0.585, 0.026, 0.195, yaw, 0x96553d);
  for (let k = 0; k < 4; k++) { const [px, pz] = salettePlan(u + (k - 1.5) * 0.14, v + 0.02 * ((k % 3) - 1)); plantFlower(k % 3 === 1 ? "trailing" : "geranium", px, y + 0.19, pz, { size: 0.92 + 0.06 * (k % 3), yaw: seed + k * 1.9, tints, seed: seed + k }); }
}

/** Gravel levelled in front of the door, held at its edge by a larch log; signs, flowers, loose stones. */
function forecourt() {
  const { batches, ground } = getBuildingContext(), floor = (u, v) => { const [x, z] = salettePlan(u, v); return ground(x, z); };
  groundPolygon(FORECOURT.map((p) => salettePlan(...p)), batches.gravelGround, color(0xb3b0a8), 0.024, 0.4);
  const log = [[2.02, 9.6], [0.62, 10.02], [-1, 10.24], [-2.85, 10.26]];
  for (let k = 1; k < log.length; k++) beam("timber", at(...log[k - 1], floor(...log[k - 1]) + 0.02), at(...log[k], floor(...log[k]) + 0.02), 0.075, 0x8d7a66, true);
  planter(-0.72, 6, [0xb30f1e, 0xc81a2a], 2);
  planter(1.28, 6.06, [0xc81a2a, 0xd23a86], 5);
  // Post and board of the path, turned to those who come up it.
  const [pu, pv] = [-2.92, 5.78], foot = floor(pu, pv), yaw = Math.atan2(0.892 * -0.6 + 0.453 * 0.8, 0.453 * 0.6 + 0.892 * 0.8), [px, pz] = salettePlan(pu, pv);
  box("timber", px, foot + 0.86, pz, 0.105, 2.2, 0.105, yaw, 0x6e5140);
  const tip = [px, foot + 2.02, pz];
  for (let k = 0; k < 4; k++) {
    const c = [k, k + 1].map((j) => { const t = yaw + Math.PI / 4 + (j * Math.PI) / 2; return [px + 0.0742 * Math.sin(t), foot + 1.96, pz + 0.0742 * Math.cos(t)]; });
    batches.timber.tri(c[0], c[1], tip, color(0x9b7c62), [[5, 5], [5.1, 5], [5.05, 5.06]]);
  }
  const facing = (x, z, turn, wide) => { const n = [Math.sin(turn), Math.cos(turn)], a = [n[1], -n[0]]; return { normal: n, along: a, yaw: turn, at: (w, y, d = 0) => [x + a[0] * (w - wide / 2) + n[0] * d, y, z + a[1] * (w - wide / 2) + n[1] * d] }; };
  signBoard("salettePost", facing(px, pz, yaw, 0), 0, foot + 1.72, 0.084, { thick: 0.03, rear: 0x5b4333 });
  const [iu, iv] = [3.35, 6.75], [ix, iz] = salettePlan(iu, iv), low = floor(iu, iv), turn = Math.atan2(0.453, 0.892) - 0.25;
  box("timber", ix, low + 0.42, iz, 0.07, 1.16, 0.07, turn, 0xa2623a);
  signBoard("saletteInfo", facing(ix, iz, turn, 0), 0.21, low + 0.87, 0.02, { thick: 0.008, rear: 0x8b8f8e });
  // Slabs left at the corner and stones under the pipe.
  for (const [u, v, lift, a, b, turned, tone] of [[-2.12, 5.52, 0.03, 0.24, 0.17, 0.2, 0x9b978c], [-2.08, 5.5, 0.1, 0.21, 0.15, 0.5, 0xa9a497], [-2.14, 5.47, 0.17, 0.2, 0.14, -0.1, 0x8f8c84], [-2.1, 5.45, 0.235, 0.15, 0.12, 0.7, 0xa5a093], [-2.4, 5.2, 0.02, 0.2, 0.15, 1.2, 0x96928a], [-2.25, 4.85, 0.02, 0.17, 0.12, 0.3, 0x8d8a83]]) {
    const [x, z] = salettePlan(u, v);
    rock(x, ground(...salettePlan(u, 5.45)) + lift, z, a, 0.042, b, turned, tone);
  }
  for (const [u, v, r, tone] of [[-2.12, 1.32, 0.15, 0x9d978b], [-2.36, 1.05, 0.13, 0x8f8a80], [-2.18, 0.82, 0.12, 0xa39c8e], [2.1, 0.9, 0.13, 0x918c82], [2.24, 1.24, 0.1, 0xa29b8e]]) { const [x, z] = salettePlan(u, v); rock(x, ground(x, z) + r * 0.3, z, r, r * 0.7, r * 0.85, u * 9, tone); }
}

export function addSalette() {
  openings(walls());
  roof();
  forecourt();
  // Two picnic tables on the flat ground to the east (IGN orthophoto).
  picnicTable(-32.75, -522.45, 0.62);
  picnicTable(-30.75, -523.45, 0.55);
}
