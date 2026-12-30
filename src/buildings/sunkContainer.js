// Sunk waste containers of the valley and the board of the sorting rules that goes with them: the same model stands on the car park
// of the rescue centre and at Le Villard. Shapes read on KS8TqF, q8Vq25, Wg7TZo and 08j6eR (October 2024).
import * as T from "three";
import { color, mix, noise } from "../core/utils.js";
import { ground } from "../world/grids.js";
import { getBuildingContext } from "./context.js";
import { beam, fixtureBox, object } from "./primitives.js";
import { signBoard } from "./signBoards.js";

const RADIUS = 0.94, LID = 0x474d4b, FRONT = 0.72, HALF = 0.48, SILL = 0.1, ARCH = 0.32;
/** Height of the lid above its rim, `r` metres from its axis: nearly flat at the edge, a blunt cone in the middle. */
const dome = (r) => 0.075 + 0.345 * (1 - Math.min(1, r / RADIUS) ** 1.7) ** 1.2;
/** Round hatch: distance of its middle from the axis, level of that middle, fall towards the rim. */
const HATCH = 0.5, LEVEL = dome(HATCH) + 0.03, FALL = -0.42;

/** Grid of points closed into one model that keeps its own soft normals in the batch. */
function shell(rows) {
  const wide = rows[0].length, index = [];
  for (let i = 1; i < rows.length; i++) for (let k = 1; k < wide; k++) {
    const [a, b, c, d] = [(i - 1) * wide + k - 1, (i - 1) * wide + k, i * wide + k, i * wide + k - 1];
    index.push(a, c, b, a, d, c);
  }
  const model = new T.BufferGeometry();
  model.setAttribute("position", new T.Float32BufferAttribute(rows.flat(2), 3));
  model.setIndex(index);
  model.computeVertexNormals();
  // The first and the last point of a full turn are one point: they share their normal.
  const n = model.attributes.normal;
  if (Math.hypot(rows[1][0][0] - rows[1][wide - 1][0], rows[1][0][2] - rows[1][wide - 1][2]) < 1e-6)
    for (let i = 0; i < rows.length; i++) {
      const a = i * wide, b = a + wide - 1, s = [n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)], l = Math.hypot(...s) || 1;
      for (const at of [a, b]) n.setXYZ(at, s[0] / l, s[1] / l, s[2] / l);
    }
  model.userData.turned = true;
  return model;
}

const turn = (count, at) => Array.from({ length: count + 1 }, (_v, k) => at((2 * Math.PI * k) / count));
let models = null;
/** Round lid with its rolled rim; hood that runs from the coloured front up to the lifting post. */
function lidModels() {
  if (models) return models;
  const rim = [[RADIUS - 0.03, -0.03], [RADIUS + 0.045, -0.028], [RADIUS + 0.06, 0.01], [RADIUS + 0.05, 0.05], [RADIUS + 0.01, 0.072]];
  const rings = [...rim, ...[0.9, 0.8, 0.68, 0.55, 0.42, 0.29, 0.16, 0.02].map((r) => [r, dome(r)])];
  const lid = shell(rings.map(([r, y]) => turn(36, (a) => [r * Math.cos(a), y, r * Math.sin(a)])));
  const hood = shell(Array.from({ length: 7 }, (_v, i) => {
    const t = i / 6, half = HALF + 0.09 * t, crest = mix(SILL + ARCH, 0.405, t);
    return Array.from({ length: 13 }, (_w, k) => {
      const a = (Math.PI * k) / 12, up = Math.sin(a) ** 0.85;
      return [mix(FRONT - 0.1 * up, 0.1, t), mix(mix(SILL, 0.05, Math.min(1, t * 3)), crest, up), -half * Math.cos(a)];
    });
  }));
  const seat = (r) => turn(28, (a) => { const p = HATCH + r * Math.cos(a), w = r * Math.sin(a); return [p, Math.min(LEVEL + (p - HATCH) * FALL - 0.012, dome(Math.hypot(p, w)) - 0.012), w]; });
  const hatch = shell([seat(0.385), ...[[0.38, 0], [0.374, 0.02], [0.36, 0.029], [0.33, 0.031], [0.001, 0.035]].map(([r, lift]) => turn(28, (a) => [HATCH + r * Math.cos(a), LEVEL + r * Math.cos(a) * FALL + lift, r * Math.sin(a)]))]);
  return (models = { lid, hood, hatch });
}

/**
 * Container at (x, z), its opening towards `facing` (direction in the plan). `kind`: "glass", "packaging" or "household", which has a round
 * hatch in place of the coloured front. `rise`: height of the concrete above the ground; `planked`: cast between grained boards.
 */
export function sunkContainer(x, z, facing, kind, { rise = 0.72, planked = false } = {}) {
  const { batches } = getBuildingContext(), { lid, hood, hatch } = lidModels(), y = ground(x, z), top = y + rise, yaw = Math.atan2(-facing[1], facing[0]), [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const at = (a, h, w) => [x + a * c + w * s, top + h, z - a * s + w * c], household = kind === "household";
  // Skirt cast between boards: one flat face for each board, a groove between two of them.
  const boards = 30, on = (a, r, h) => [x + r * Math.cos(a), h, z + r * Math.sin(a)], wood = planked ? "timber" : "plaster";
  for (let k = 0; k < boards; k++) {
    const [a, b] = [k, k + 1].map((i) => (i * 2 * Math.PI) / boards), g = 0.006, tone = color(planked ? 0xc6c0a8 : 0xc3bfb2).multiplyScalar((planked ? 1.6 : 0.95) * (0.93 + 0.14 * noise(k * 7.3 + x)));
    batches[wood].quad(on(b - g, RADIUS, y - 0.25), on(a + g, RADIUS, y - 0.25), on(a + g, RADIUS, top), on(b - g, RADIUS, top), tone, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    for (const [p, q, rp, rq] of [[a, a + g, RADIUS - 0.012, RADIUS], [b - g, b, RADIUS, RADIUS - 0.012]]) batches.plaster.quad(on(q, rq, y - 0.25), on(p, rp, y - 0.25), on(p, rp, top), on(q, rq, top), color(planked ? 0x8f887a : 0xa8a498));
  }
  object(lid, "paint", x, top, z, 1, 1, 1, yaw, LID);
  // A patch laid on the slope of the lid, `lift` above it.
  const patch = (a0, a1, w0, w1, lift, shade) => {
    for (let k = 0; k < 3; k++) {
      const p = (i, j) => { const a = mix(a0, a1, i / 3), w = j ? w1 : w0; return at(a, dome(Math.hypot(a, w)) + lift, w); };
      batches.paint.quad(p(k, 0), p(k, 1), p(k + 1, 1), p(k + 1, 0), color(shade));
    }
  };
  if (!household) {
    object(hood, "paint", x, top, z, 1, 1, 1, yaw, LID);
    // Coloured front with its opening, a dark rubber edge round it.
    const arch = (grow, out) => Array.from({ length: 17 }, (_v, k) => { const a = (Math.PI * k) / 16, up = Math.sin(a) ** 0.85; return at(FRONT + out - 0.1 * up, SILL + (ARCH + grow) * up - (up < 0.01 ? grow : 0), (HALF + grow) * Math.cos(a)); });
    const fan = (ring, middle, shade) => { for (let k = 1; k < ring.length; k++) batches.paint.tri(ring[k - 1], ring[k], middle, color(shade), [[0, 0], [1, 0], [1, 1]]); };
    fan(arch(0.012, 0.012), at(FRONT - 0.018, SILL + 0.1, 0), 0x2b3031);
    fan(arch(-0.012, 0.02), at(FRONT - 0.01, SILL + 0.1, 0), kind === "glass" ? 0x2f9c3a : 0xd0c22a);
    const lean = (h, w, out = 0.026) => at(FRONT + out - (0.1 * (h - SILL)) / ARCH, h, w);
    if (kind === "glass") {
      const ring = turn(14, (a) => lean(SILL + 0.14 + 0.1 * Math.sin(a), 0.1 * Math.cos(a)));
      fan(ring, lean(SILL + 0.14, 0), 0x101213);
    } else batches.paint.quad(lean(SILL + 0.075, 0.17), lean(SILL + 0.075, -0.17), lean(SILL + 0.2, -0.17), lean(SILL + 0.2, 0.17), color(0x121415));
  }
  // Round hatch on the slope: on the opening side of a household container, behind the hood of the others.
  const way = household ? 1 : -1, mid = way * HATCH, high = LEVEL, fall = way * FALL, hinge = way * 0.17;
  object(hatch, "paint", x, top, z, 1, 1, 1, household ? yaw : yaw + Math.PI, household ? 0x3c4445 : LID);
  beam("paint", at(hinge, dome(0.17) + 0.045, -0.13), at(hinge, dome(0.17) + 0.045, 0.13), 0.035, LID);
  if (household) {
    // White oval with two lines of print, handle under it.
    const oval = (r, q, lift, p0 = 0) => turn(18, (a) => { const p = 0.02 + p0 + q * Math.cos(a), w = r * Math.sin(a); return at(mid + p, high + p * fall + lift, w); }), label = oval(0.17, 0.105, 0.05);
    for (let k = 1; k < label.length; k++) batches.paint.tri(label[k], label[k - 1], at(mid + 0.02, high + 0.02 * fall + 0.051, 0), color(0xd6d8d5), [[0, 0], [1, 0], [1, 1]]);
    for (const [p, w] of [[0, 0.075], [0.035, 0.1]]) beam("paint", at(mid + p, high + p * fall + 0.051, -w), at(mid + p, high + p * fall + 0.051, w), 0.012, 0x42484a, false, 0.004);
    beam("paint", at(mid + 0.29, high + 0.29 * fall + 0.055, -0.1), at(mid + 0.29, high + 0.29 * fall + 0.055, 0.1), 0.012, 0x2b3031, true);
  }
  // Orange sticker of the lifting hazard, plates of the maker and of the number on the rim.
  patch(-0.1, 0.1, -0.62, -0.76, 0.006, 0xc05a34);
  for (const a of [-0.06, 0.01]) patch(a, a + 0.05, -0.65, -0.73, 0.009, 0x2a2624);
  for (const [a, w, shade] of [[0.05, 0.05, 0xd3d5d0], [-1.25, 0.075, 0xaeb4b4]]) {
    const p = (o, h) => at((RADIUS + 0.064) * Math.cos(a + o * w), h, (RADIUS + 0.064) * Math.sin(a + o * w));
    batches.paint.quad(p(1, 0.005), p(-1, 0.005), p(-1, 0.045), p(1, 0.045), color(shade));
  }
  // Galvanised post by which the crane lifts the bag.
  const peak = dome(0) - 0.01, post = (a, b, r, shade = 0x868d8e) => beam("paint", at(0, peak + a, 0), at(0, peak + b, 0), r, shade, true);
  post(-0.02, 0.02, 0.12);
  post(0, 0.2, 0.034);
  post(0.115, 0.135, 0.068);
  post(0.19, 0.215, 0.074);
}

/** Board of the sorting rules between its two posts, from `a` to `b`: narrow bent sheet for a roof, disc and warning on the taller grey post. */
export function sortingBoard(e, base, mid = e.len / 2) {
  // From the reader's left to the right, whichever way the edge runs.
  const side = Math.sign(e.normal[1] * e.along[0] - e.normal[0] * e.along[1]) || 1, [left, right] = [mid - 0.68 * side, mid + 0.68 * side], sheet = getBuildingContext().batches.paint, RED = 0x9a5638;
  beam("timber", e.at(left, base - 0.3, 0), e.at(left, base + 2.06, 0), 0.1, color(RED).multiplyScalar(1.5));
  beam("paint", e.at(left, base + 2.05, 0), e.at(left, base + 2.13, 0), 0.085, 0x2b2c2c);
  beam("timber", e.at(right, base - 0.3, 0), e.at(right, base + 2.46, 0), 0.115, color(0x9b9182).multiplyScalar(1.6));
  beam("timber", e.at(left + 0.05 * side, base + 1.86, 0), e.at(right - 0.055 * side, base + 1.86, 0), 0.085, color(RED).multiplyScalar(1.4), false, 0.045);
  fixtureBox(e, "paint", mid, base + 1.37, 0.0, 1.25, 0.88, 0.016, 0xb9bcbb);
  signBoard("sortingRules", e, mid, base + 1.37, 0.013);
  for (const u of [left, right]) beam("zinc", e.at(u, base + 0.93, -0.03), e.at(u, base + 1.02, -0.03), 0.02, 0x8b9191, true);
  // The sheet bends down to the right, past the grey post.
  const line = Array.from({ length: 11 }, (_v, k) => { const t = k / 10; return [mix(left - 0.27 * side, right + 0.28 * side, t), base + 2.14 - 0.3 * Math.max(0, t - 0.15) ** 1.6]; });
  for (let k = 1; k < line.length; k++) {
    const [p, q] = [line[k - 1], line[k]], n = (o, h) => (v) => e.at(v[0], v[1] + h, o), [a, b, c, d] = [n(0.13, 0)(p), n(0.13, 0)(q), n(-0.13, 0)(q), n(-0.13, 0)(p)], drop = ([X, Y, Z]) => [X, Y - 0.012, Z];
    sheet.quad(a, b, c, d, color(0x8f9797));
    sheet.quad(drop(d), drop(c), drop(b), drop(a), color(0x7e8686));
    sheet.quad(drop(a), drop(b), b, a, color(0xa3aaaa));
    sheet.quad(drop(c), drop(d), d, c, color(0xa3aaaa));
  }
  signBoard("recyclingDisc", e, right - 0.16 * side, base + 2.27, 0.066, { rear: 0x8f9596 });
  signBoard("noFlyTipping", e, right + 0.03 * side, base + 1.62, 0.066, { rear: 0x8f9596 });
}
