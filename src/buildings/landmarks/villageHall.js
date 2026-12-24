// Village hall: flat planted roof on a deep white fascia, larch glazing on the lawn front, entrance set back behind
// three leaning steel posts, end of the north wall cut down to a sloping parapet (F1sfrJ, 8mpWlK, i7LLT1; aerial
// view of 2017; edge of the roof from the PCRS). The back yard is in hallYard.js.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { HALL_FLOOR as FLOOR, HALL_LENGTH as LENGTH, HALL_ROOF as ROOF, HALL_TERRACE, hallAt, PARAPET } from "../../world/villageHall.js";
import { getBuildingContext } from "../context.js";
import { door } from "../joinery.js";
import { pierceWall, wallQuad } from "../openings.js";
import { beam, box, fixtureBox, groundPolygon, polygonSurface, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { rock } from "../stonework.js";
import { addHallYard } from "./hallYard.js";

const RENDER = 0xcfcec8, SOFFIT = 0xc6c7c1, CONCRETE = 0xcfcdc3, JOINT = 0x8d8f8c, TRUMEAU = 0x9b9d9b, LARCH = 0xa8683a, GLASS = 0x4c5754, STEEL = 0x8f979a, SHEET = 0x747b80;
/** Fascia, inset of the glazed front, of the entrance; middle of the transom of the glazing. */
const FASCIA = 1.22, FRONT = 1.5, ENTRY = 3.25, TRANSOM = 73.18;
/** End of the glazed front on the south wall, which is not quite square to it. */
const END = LENGTH + 0.066;
/** Along the north wall, from the corner: end of the opening, start of the slope of its parapet. */
const GAP = 3.95, SLOPE = 2.55;

/** Underside of the overhang; walls and glazing stop there. */
const soffitOf = (rim) => (x, z) => rim(x, z) - FASCIA + 0.02;

/** Straight run of bays, from the floor to the overhang, between posts at `marks`; those listed in `doors` have a middle rail and a handle. */
function glazing(e, marks, doors, headAt) {
  for (let k = 1; k < marks.length; k++) {
    const a = marks[k - 1], b = marks[k], u = (a + b) / 2, w = b - a - 0.09, leaf = doors.includes(k), head = headAt(u);
    fixtureBox(e, "glass", u, (FLOOR + 0.1 + head) / 2, -0.05, w, head - FLOOR - 0.12, 0.02, GLASS);
    fixtureBox(e, "freshTimber", u, FLOOR + 0.07, 0, w, 0.14, 0.11, LARCH);
    fixtureBox(e, "freshTimber", u, TRANSOM, 0, w, 0.1, 0.11, LARCH);
    fixtureBox(e, "freshTimber", u, head - 0.05, 0, w, 0.1, 0.11, LARCH);
    if (!leaf) continue;
    for (const s of [-1, 1]) fixtureBox(e, "freshTimber", u + s * (w / 2 - 0.05), (FLOOR + 0.14 + TRANSOM - 0.05) / 2, 0.005, 0.1, TRANSOM - FLOOR - 0.19, 0.08, 0x9d5f34);
    fixtureBox(e, "freshTimber", u, TRANSOM - 0.1, 0.005, w - 0.2, 0.1, 0.08, 0x9d5f34);
    fixtureBox(e, "freshTimber", u, FLOOR + 0.92, 0.005, w - 0.2, 0.11, 0.08, 0x9d5f34);
    fixtureBox(e, "paint", u + w / 2 - 0.05, FLOOR + 1.12, 0.065, 0.03, 0.2, 0.04, 0x8b8f90);
  }
  marks.forEach((u, k) => fixtureBox(e, "freshTimber", u + (k ? (k < marks.length - 1 ? 0 : -0.05) : 0.05), (FLOOR + headAt(u)) / 2, 0.05, 0.09, headAt(u) - FLOOR, 0.24, k % 2 ? LARCH : 0xa26337));
}

/** Bench of bent green wire on two legs, looking at the lawn: eleven rods along the curve of the seat and the back. */
function wireBench(u, inset) {
  const [x, z] = hallAt(u, inset), y = ground(x, z), green = 0x23574a, at = (s, back, h) => { const p = hallAt(u + s, inset + back); return [p[0], y + h, p[1]]; };
  const curve = [[-0.36, 0.37], [-0.29, 0.42], [-0.2, 0.42], [-0.11, 0.405], [-0.02, 0.39], [0.07, 0.385], [0.15, 0.42], [0.2, 0.5], [0.235, 0.59], [0.265, 0.68], [0.29, 0.77]];
  for (const [d, h] of curve) beam("paint", at(-0.72, d, h), at(0.72, d, h), 0.014, green, true);
  for (const s of [-0.71, 0, 0.71]) for (let k = 1; k < curve.length; k++) beam("paint", at(s, ...curve[k - 1]), at(s, ...curve[k]), 0.012, green, true);
  for (const s of [-0.5, 0.5]) { beam("paint", at(s, -0.2, 0.41), at(s, -0.25, 0), 0.02, green, true); beam("paint", at(s, 0.1, 0.39), at(s, 0.22, 0), 0.02, green, true); }
}

/** Bench of brown slats against the glazing of the entrance. */
function slatBench(u, inset) {
  const [ox, oz] = hallAt(u, inset), y = ground(ox, oz), put = (s, back, h, w, high, deep, shade) => { const [x, z] = hallAt(u + s, inset + back); box("timber", x, y + h, z, deep, high, w, -Math.atan2(-0.4307, 0.9025), shade); };
  for (const [k, d] of [-0.36, -0.24, -0.12, 0].entries()) put(0, d, 0.44, 1.5, 0.035, 0.1, [0x8a5f41, 0x7f5739, 0x916545][k % 3]);
  for (const [k, h] of [0.6, 0.73, 0.86].entries()) put(0, 0.09, h, 1.5, 0.1, 0.03, [0x8a5f41, 0x7b5438, 0x8f6343][k]);
  for (const s of [-0.62, 0.62]) { put(s, -0.34, 0.21, 0.07, 0.42, 0.07, 0x6f4c33); put(s, 0.05, 0.45, 0.07, 0.9, 0.05, 0x6f4c33); }
}

function lawnFront(rim) {
  const line = (inset) => { const e = segment(hallAt(0, inset), hallAt(LENGTH, inset), 1); return e.normal[0] < 0 ? e : segment(hallAt(0, inset), hallAt(LENGTH, inset), -1); };
  const front = line(FRONT), entry = line(ENTRY), steps = (from, n, w) => Array.from({ length: n + 1 }, (_, k) => from + w * k);
  const soffit = soffitOf(rim), head = (e) => (u) => { const [x, , z] = e.at(u, 0, 0); return soffit(x, z) + 0.004; }, high = head(front), deep = head(entry);
  glazing(front, steps(10.95, 9, 1.352), [2, 4, 6, 8], high);
  glazing(front, steps(25.35, 3, 1.352), [2], high);
  glazing(entry, [2.42, 4.3, 5.55, 6.85, 8.85, 10.72], [2, 4], deep);
  // Piers between the bays, return from the entrance to the front, end of the south wall.
  for (const [a, b] of [[23.118, 25.35], [29.406, END]]) wallQuad(front, "plaster", [[a, FLOOR - 0.35, 0], [b, FLOOR - 0.35, 0], [b, high(b), 0], [a, high(a), 0]], [(a + b) / 2, 72, 2], color(TRUMEAU));
  wallQuad(front, "plaster", [[10.95, FLOOR - 0.35, 0], [10.72, FLOOR - 0.35, FRONT - ENTRY - 0.1], [10.72, deep(10.72), FRONT - ENTRY - 0.1], [10.95, high(10.95), 0]], [6, 72, 0], color(TRUMEAU));
  polygonSurface([hallAt(0, 0), ROOF[3], hallAt(END, FRONT), hallAt(10.95, FRONT + 0.1), hallAt(10.7, ENTRY + 0.1), [ROOF[0][0] + 0.9907 * GAP, ROOF[0][1] + 0.1354 * GAP]], getBuildingContext().batches.plaster, color(SOFFIT), soffit, true);
  const post = (u, inset, y) => { const [x, z] = hallAt(u, inset); return [x, y, z]; };
  const [bx, bz] = hallAt(5.55, 0.78);
  box("aged", bx, FLOOR + 0.03, bz, 1.0, 0.18, 0.42, front.yaw, 0xb9b8b2);
  for (const [foot, top, back] of [[5.2, 4.9, 0.5], [5.5, 5.5, 1.05], [5.9, 6.6, 0.65]]) {
    const [x, z] = hallAt(top, back);
    beam("paint", post(foot, 0.78, FLOOR + 0.1), [x, rim(x, z) - FASCIA + 0.03, z], 0.057, STEEL, true);
  }
  // Panels of the overhang, its lamps, the joints of the fascia, the downpipe beside the entrance.
  const under = (u, inset) => { const [x, z] = hallAt(u, inset); return [x, soffit(x, z) - 0.002, z]; };
  for (let u = 1.35; u < LENGTH; u += 1.352) if (u > 2.6) beam("paint", under(u, 0.03), under(u, u < 10.8 ? ENTRY - 0.08 : FRONT - 0.08), 0.009, JOINT, false, 0.003);
  for (const [u, inset] of [[3.38, 1.6], [6.08, 1.6], [8.79, 1.6], [12.8, 0.75], [15.5, 0.75], [18.2, 0.75], [20.95, 0.75], [23.65, 0.75], [27.7, 0.75]]) { const p = under(u, inset); beam("paint", p, [p[0], p[1] - 0.012, p[2]], 0.075, 0xdddcd6, true); }
  const face = line(0);
  for (let u = 3.3; u < LENGTH - 1; u += 3.29) { const [x, , z] = face.at(u, 0, 0); fixtureBox(face, "paint", u, rim(x, z) - FASCIA / 2 - 0.05, 0.0005, 0.009, FASCIA - 0.1, 0.005, JOINT); }
  beam("paint", post(10.55, 3.12, FLOOR), post(10.55, 3.12, deep(10.55)), 0.05, 0x8f9694, true);
  slatBench(3.35, 2.72);
  for (const u of [9.2, 13.1]) wireBench(u, 0.35);
}

/** North wall: buried in the bank, open at its west end above a parapet that slopes down to the terrace. */
function northWall(rim) {
  const e = segment(ROOF[0], ROOF[1], 1), out = e.normal[1] < 0 ? e : segment(ROOF[0], ROOF[1], -1), top = (u) => { const [x, , z] = out.at(u, 0, 0); return rim(x, z); }, shade = color(CONCRETE);
  const foot = (u) => { const [x, , z] = out.at(u, 0, 0.1); return Math.min(ground(x, z), FLOOR) - 0.35; }, parapet = (u) => mix(71.55, 73.35, Math.min(1, Math.max(0, (u - 0.1) / (SLOPE - 0.1)))), thick = PARAPET, soffit = soffitOf(rim)(...ROOF[0].map((c, k) => c + [0.9907, 0.1354][k] * GAP));
  pierceWall(out, "plaster", { from: 0, to: GAP, low: (u) => top(u) - FASCIA, high: top, openings: [], shade });
  pierceWall(out, "plaster", { from: GAP, to: out.len, low: foot, high: top, openings: [], shade });
  // Notices for those who would climb on the roof from the bank, round vent, spout of the overflow (i7LLT1, e5RyDr).
  const [vx, , vz] = out.at(13.36, 0, 0.02), vent = Math.max(74.8, ground(vx, vz) + 0.24);
  for (const [u, y] of [[4.8, 73.86], [out.len - 0.32, 75.42]]) signBoard("roofForbidden", out, u, y, 0.012, { thick: 0.01 });
  beam("paint", out.at(13.36, vent, -0.02), out.at(13.36, vent, 0.012), 0.33, 0x6d706e, true);
  beam("paint", out.at(13.36, vent, 0), out.at(13.36, vent, 0.016), 0.29, 0x0c0d0d, true);
  beam("paint", out.at(5.03, 75.1, 0), out.at(5.03, 75.09, 0.24), 0.035, STEEL, true);
  for (const [a, b] of [[0.1, SLOPE], [SLOPE, GAP]]) {
    const y0 = FLOOR - 0.35, ya = parapet(a), yb = parapet(b), u = (a + b) / 2;
    wallQuad(out, "plaster", [[a, y0, 0], [b, y0, 0], [b, yb, 0], [a, ya, 0]], [u, 72, 2], shade);
    wallQuad(out, "plaster", [[a, y0, -thick], [b, y0, -thick], [b, yb, -thick], [a, ya, -thick]], [u, 72, -2], shade);
    wallQuad(out, "plaster", [[a, ya, 0], [b, yb, 0], [b, yb, -thick], [a, ya, -thick]], [u, 90, -0.1], shade);
  }
  wallQuad(out, "plaster", [[0.1, FLOOR - 0.35, 0], [0.1, FLOOR - 0.35, -thick], [0.1, parapet(0.1), -thick], [0.1, parapet(0.1), 0]], [-3, 71, -0.1], shade);
  wallQuad(out, "plaster", [[GAP, parapet(GAP), 0], [GAP, parapet(GAP), -thick], [GAP, soffit, -thick], [GAP, soffit, 0]], [0, 73, 0], shade);
}

/** Yard side: white wall level with the fascia, window band, dark door and two white service doors under the canopy. */
function southWall(rim) {
  const e = segment(ROOF[3], ROOF[2], 1), out = e.normal[1] > 0 ? e : segment(ROOF[3], ROOF[2], -1), top = (u) => { const [x, , z] = out.at(u, 0, 0); return rim(x, z); };
  const low = () => FLOOR - 0.35, reveal = color(0xc4c5c0), frame = { y0: FLOOR + 0.06, y1: FLOOR + 2.16, depth: 0.12, reveal, solid: true }, joint = () => 73.05;
  const band = { u0: 3.85, u1: 7.65, y0: 71.75, y1: 72.8, depth: 0.16, reveal, solid: true }, dark = { ...frame, u0: 8.65, u1: 9.85 }, service = [{ ...frame, u0: 10.75, u1: 11.62 }, { ...frame, u0: 11.85, u1: 12.72 }];
  pierceWall(out, "plaster", { from: 0, to: FRONT, low: (u) => top(u) - FASCIA, high: top, openings: [], shade: color(RENDER) });
  pierceWall(out, "plaster", { from: FRONT, to: out.len, low, high: joint, openings: [band, dark, ...service], shade: color(0xc4c5c0) });
  pierceWall(out, "plaster", { from: FRONT, to: out.len, low: joint, high: top, openings: [], shade: color(RENDER) });
  const w = (band.u1 - band.u0) / 3;
  fixtureBox(out, "glass", (band.u0 + band.u1) / 2, 72.275, -0.12, 3.76, 1.01, 0.012, GLASS);
  for (let k = 0; k < 4; k++) fixtureBox(out, "timber", band.u0 + w * k + [0.04, 0, 0, -0.04][k], 72.275, -0.09, 0.08, 1.05, 0.08, LARCH);
  for (const y of [71.79, 72.76]) fixtureBox(out, "timber", (band.u0 + band.u1) / 2, y, -0.09, 3.72, 0.08, 0.08, LARCH);
  box("aged", ...out.at((band.u0 + band.u1) / 2, 71.725, 0.0), 3.9, 0.05, 0.14, out.yaw, 0xbfbdb5);
  const u = (dark.u0 + dark.u1) / 2;
  fixtureBox(out, "glass", u, (dark.y0 + dark.y1) / 2, -0.09, 1.16, 2.06, 0.012, 0x39423f);
  for (const s of [-1, 0, 1]) fixtureBox(out, "freshTimber", u + s * 0.55, (dark.y0 + dark.y1) / 2, -0.06, 0.1, 2.1, 0.07, 0x7d5631);
  for (const y of [dark.y0 + 0.08, FLOOR + 1.02, dark.y1 - 0.05]) fixtureBox(out, "freshTimber", u, y, -0.055, 1.0, 0.11, 0.06, 0x7d5631);
  const sunk = { ...out, at: (a, y, d) => out.at(a, y, d - 0.11) };
  for (const hole of service) door(sunk, hole.u0, hole.u1, hole.y0, hole.y1, { glazed: true, shade: 0xc9c9c2 });
}

/** Back wall against the bank, the casing of the air intake and the flue beside it. */
function eastWall(rim) {
  const e = segment(ROOF[1], ROOF[2], 1), out = e.normal[0] > 0 ? e : segment(ROOF[1], ROOF[2], -1), top = (u) => { const [x, , z] = out.at(u, 0, 0); return rim(x, z); };
  pierceWall(out, "plaster", { low: () => FLOOR - 0.35, high: top, openings: [], shade: color(RENDER) });
  const [ax, , az] = out.at(11.6, 0, 0.3), low = ground(ax, az) - 0.3, [fx, , fz] = out.at(19.1, 0, 0.16);
  box("paint", ax, (low + 75.55) / 2, az, 2.1, 75.55 - low, 0.58, out.yaw, 0xb3aea2);
  beam("paint", [fx, ground(fx, fz) - 0.2, fz], [fx, 76.75, fz], 0.06, STEEL, true);
  beam("paint", [fx, 76.75, fz], [fx, 76.86, fz], 0.1, STEEL, true);
}

/** Planted roof: sedum, strip of gravel along the edge, folded metal cap. */
function planted(rim) {
  const { batches } = getBuildingContext(), centre = ROOF.reduce(([x, z], p) => [x + p[0] / 4, z + p[1] / 4], [0, 0]);
  const inner = (d) => ROOF.map((p, k) => {
    const [a, b] = [ROOF[(k + 3) % 4], ROOF[(k + 1) % 4]], unit = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }, [s, t] = [unit(a), unit(b)], sine = Math.abs(s[0] * t[1] - s[1] * t[0]);
    return [p[0] + ((s[0] + t[0]) * d) / sine, p[1] + ((s[1] + t[1]) * d) / sine];
  });
  const ring = (d0, d1, y0, y1, batch, shade) => { const [p, q] = [inner(d0), inner(d1)]; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4, at = ([x, z], y) => [x, rim(x, z) + y, z], quad = [at(p[k], y0), at(p[j], y0), at(q[j], y1), at(q[k], y1)], up = (quad[1][2] - quad[0][2]) * (quad[2][0] - quad[0][0]) - (quad[1][0] - quad[0][0]) * (quad[2][2] - quad[0][2]) > 0, list = up ? quad : quad.reverse(); batches[batch].quad(...list, color(shade), list.map(([x, , z]) => [(x - centre[0]) * 0.5 + 5, (z - centre[1]) * 0.5 + 5])); } };
  ring(-0.03, -0.03, -0.09, 0.03, "paint", SHEET);
  ring(-0.03, 0.27, 0.03, 0.03, "paint", SHEET);
  ring(0.27, 0.27, 0.03, -0.06, "paint", SHEET);
  ring(0.27, 0.78, -0.06, -0.06, "roughcast", 0xb3ad9f);
  polygonSurface(inner(0.78), batches.sedum, color(0xd3c6c0), (x, z) => rim(x, z) - 0.06);
}

/** Under the willow: sawn logs, a stone post and a flat rock left at the edge of the car park, the red cabinet of the hydrant (hHiPD7, F1sfrJ, i7LLT1). */
function willowCorner() {
  const log = (a, b, r, shade, lift = 0) => beam("timber", [a[0], ground(...a) + r * 0.8, a[1]], [b[0], ground(...b) + r * 0.8 + lift, b[1]], r, shade, true);
  log([263.0, 14.4], [262.3, 15.65], 0.17, 0xa39a8b);
  log([262.45, 14.5], [262.0, 15.5], 0.14, 0x8f8473, 0.24);
  rock(261.65, ground(261.65, 15.3) + 0.24, 15.3, 0.3, 0.52, 0.2, 0.5, 0x9a968c);
  rock(262.35, ground(262.35, 13.95) - 0.02, 13.95, 0.62, 0.2, 0.42, 0.35, 0xa19d92);
  const [x, z] = [258.1, 17.1], y = ground(x, z);
  box("paint", x, y + 0.18, z, 0.32, 0.5, 0.28, 0.45, 0x8e231d);
  box("paint", x, y + 0.45, z, 0.37, 0.04, 0.33, 0.45, 0x7d1f1a);
}

export function addVillageHall(ctx = null) {
  const { geo, batches } = getBuildingContext(ctx), [ox, oz, a, b, h] = geo.civicSurvey.hallRoof, rim = (x, z) => h + a * (x - ox) + b * (z - oz) + 0.1;
  planted(rim);
  lawnFront(rim);
  const line = segment(ROOF[0], ROOF[3], 1), west = line.normal[0] < 0 ? line : segment(ROOF[0], ROOF[3], -1), top = (u) => { const [x, , z] = west.at(u, 0, 0); return rim(x, z); };
  pierceWall(west, "plaster", { low: (u) => top(u) - FASCIA, high: top, openings: [], shade: color(RENDER) });
  northWall(rim);
  southWall(rim);
  eastWall(rim);
  groundPolygon(HALL_TERRACE, batches.roughcast, color(0xc3ae8a), 0.02);
  // Stepping stones from the road to the terrace, two by two (PCRS, i7LLT1).
  for (const [k, [x, z]] of [[243.4, 22.5], [244.75, 22.5], [246, 22.75], [248.6, 23.4], [249.87, 22.85], [250.9, 22.6], [252.1, 22.6], [243.9, 23.3], [245.2, 23.45], [246.6, 23.7], [247.9, 24.0], [249.38, 23.75], [250.4, 23.65], [251.65, 23.25]].entries()) box("aged", x, ground(x, z) - 0.032, z, 0.56 + 0.12 * noise(k * 3.1), 0.09, 0.5 + 0.1 * noise(k * 5.3), 0.1 + 0.5 * (noise(k * 7.7) - 0.5), 0xb3b0a5);
  willowCorner();
  addHallYard();
}
