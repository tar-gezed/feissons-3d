// House 133, on the slope under the main street: see world/slopeHouse.js for the sources and the plan.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { COURT, slopeHouseAt as plan, SOUTH_FLOOR, YARD_FLOOR } from "../../world/slopeHouse.js";
import { letterBox, meterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, facadePanel, fixtureBox, paneWindow, plank, polygonSurface, segment, setDoor } from "../primitives.js";
import { roofStack, snowStops } from "../roofFittings.js";

const { side, wall } = houseKit(plan);
const local = (x, z) => [(x - 32) * 0.998 + (z - 4.5) * 0.0665, (z - 4.5) * 0.998 - (x - 32) * 0.0665];
const upper = (u) => 61.75 - 0.446 * Math.abs(u), lower = (u) => 60.98 - (u < 0 ? 0.425 : 0.465) * Math.abs(u);
const RENDER = 0xcfc6b0, BOARDS = 0x74452f, STREET = 0xa87656, OLD = 0x66503f, SHUTTER = 0x86412c, DOOR = 0xc06a3e, RAIL = 0x86654d, SURROUND = 0xc3bfb2, CONCRETE = 0x98958a;
/** Fronts: upper west, lower west, east; joint between the two halves; south gable. */
const W = -4.1, LOW_W = -4.75, E = 4.6, N = 0.55, JOINT = 8.5, S = 14.55;
/** Terrace that turns round the south-east corner. */
const DECK = 55.1, OUT = 6.05, SOUTH = 15.5, END = 8.95, WEST_END = -3.9;

const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const yard = (u, v) => ground(...plan(u, v));

/** Laths nailed over the joints of a boarded front. */
function battens(e, from, to, low, high, shade) {
  const n = Math.round((to - from) / 0.27);
  for (let k = 1; k < n; k++) {
    const u = from + ((to - from) * k) / n, [a, b] = [low(u), high(u)];
    if (b - a > 0.1) fixtureBox(e, "timber", u, (a + b) / 2, 0.012, 0.06, b - a, 0.024, color(shade).multiplyScalar(0.84 + 0.22 * (((k * 7) % 5) / 4)));
  }
}

/** Opening with its plank shutters folded back on the sides asked for (see openShutters). */
function opening(e, a, b, foot, top, { shutters = null, fold = 1, columns = 2, frame = 0x8d8069, pane = 0x343c42 } = {}) {
  const y = (foot + top) / 2, h = top - foot;
  paneWindow(e, (a + b) / 2, y, b - a, h, { columns, frame, pane });
  if (shutters) openShutters(e, a, b, foot, top, SHUTTER, { sides: shutters, fold });
}

function walls() {
  const boarded = (level, wood = BOARDS) => [[56.6, "plaster", RENDER], [level, "plaster", RENDER], [99, "timber", wood]];
  const both = (roof) => (u) => roof(u);
  // Street gable: two barn doors in white surrounds, a vent under the ridge.
  const street = wall([W, N], [E, N], 1, both(upper), all([99, "timber", STREET]), { ridge: 0, foot: COURT - 0.35 });
  // Wide boards, their joints covered.
  battens(street, 0, E - W, (u) => (u + W > 0.85 && u + W < 3.55) || (u + W > -3.28 && u + W < -0.44) ? 59.18 : yard(u + W, N - 0.2), (u) => upper(u + W) - 0.1, STREET);
  for (const [a, b, lights] of [[1.05, 3.35, [1.32, 2.2, 3.05]], [-3.08, -0.64, []]]) {
    const u = (a + b) / 2 - W, w = b - a, foot = yard((a + b) / 2, N - 0.3) + 0.01, h = 58.95 - foot;
    for (const s of [-1, 1]) fixtureBox(street, "plaster", u + s * (w / 2 + 0.1), foot + h / 2, 0.035, 0.19, h, 0.09, SURROUND);
    fixtureBox(street, "plaster", u, foot + h + 0.1, 0.035, w + 0.39, 0.2, 0.09, SURROUND);
    setDoor(street, u, foot, w, h, color(DOOR), 0.02);
    if (!lights.length) for (const t of [0.42, 0.86]) for (const s of [-1, 1]) fixtureBox(street, "paint", u + s * (w / 2 - 0.42), foot + h * t, 0.1, 0.72, 0.05, 0.014, 0x232222);
    for (const l of lights) fixtureBox(street, "glass", l - W, foot + h * 0.76, 0.105, 0.2, 0.36, 0.02, 0x3a4247);
  }
  paneWindow(street, 0.22 - W, 60.4, 0.48, 0.66, { columns: 1, frame: 0x6b4a38, pane: 0x8b8d80 });
  // Meters, letter box.
  for (const [x, y, wide, high] of [[3.98, 58.42, 0.36, 0.62], [4.35, 58.36, 0.3, 0.72]]) meterBox(street, x - W, y, { wide, high, deep: 0.17, shade: 0xc9c7bd });
  letterBox(street, 4.2 - W, 57.6, 0.01, { wide: 0.32, high: 0.38, deep: 0.16, shade: 0xb9ac8c });
  // Upper west front, then the lower half, 65 cm further out.
  const west = wall([W, N], [W, JOINT], -1, both(upper), all(...boarded(56.72, OLD)));
  battens(west, 0, west.len, () => 56.72, () => upper(W) - 0.1, OLD);
  closedShutters(west, 6.95 - N, 55.62, 1.2, 1.25, SHUTTER);
  fixtureBox(west, "plaster", 6.95 - N, 54.95, 0.08, 1.4, 0.08, 0.18, CONCRETE);
  wall([LOW_W, JOINT], [W, JOINT], 1, both(lower), all(...boarded(57.05, OLD)));
  const low = wall([LOW_W, JOINT], [LOW_W, S], -1, both(lower), [[0.85, boarded(57.05, OLD)], [5.25, [[55.62, "plaster", RENDER], [56.6, "timber", OLD], [57.05, "timber", OLD], [99, "timber", OLD]]], [99, boarded(57.05, OLD)]]);
  for (const v of [10.2, 12.9]) opening(low, v - JOINT - 0.45, v - JOINT + 0.45, 55.68, 56.82, { shutters: "both" });
  for (const [v, w] of [[10.55, 0.85], [12.4, 0.9]]) {
    const foot = Math.max(52.75, yard(LOW_W - 0.3, v) + 0.03);
    closedShutters(low, v - JOINT, (foot + 54) / 2, w, 54 - foot, SHUTTER, { leaves: 1 });
  }
  // South gable: three glazed doors on the terrace, one more under the ridge.
  const south = wall([LOW_W, S], [E, S], -1, both(lower), all([56.6, "plaster", RENDER], [57.15, "plaster", RENDER], [99, "timber", BOARDS]), { ridge: 0 });
  const u = (x) => x - LOW_W;
  opening(south, u(-2.85), u(-1.8), DECK + 0.03, 56.98, { shutters: "left", fold: 2 });
  opening(south, u(-0.35), u(0.27), DECK + 0.03, 56.98, { shutters: "left", columns: 1, pane: 0x9d9c92 });
  opening(south, u(0.96), u(1.7), DECK + 0.03, 56.98, { shutters: "right", columns: 1 });
  paneWindow(south, u(-0.2), 58.35, 1.35, 1.95, { columns: 2, frame: 0xc9c7be, pane: 0x3b4449 });
  closedShutters(south, u(-2.25), 53.62, 1.2, 1.05, SHUTTER);
  setDoor(south, u(0.25), SOUTH_FLOOR + 0.03, 0.85, 2.05, color(DOOR));
  opening(south, u(2.12), u(2.75), 53.4, 54.4, { shutters: "left", columns: 1 });
  // East front, on the garden.
  const east = wall([E, N], [E, JOINT], 1, both(upper), all([56.6, "plaster", RENDER], [57.05, "timber", BOARDS], [99, "timber", BOARDS]));
  opening(east, 2.45 - N, 3.6 - N, 57.85, 58.95, { shutters: "both", pane: 0x5d6562 });
  opening(east, 5.6 - N, 6.55 - N, 57.85, 58.95, { shutters: "both", pane: 0x5d6562 });
  setDoor(east, 6.9 - N, YARD_FLOOR + 0.03, 0.9, 2.05, color(DOOR));
  closedShutters(east, 4.9 - N, 55.85, 1.25, 0.86, SHUTTER);
  const garden = wall([E, JOINT], [E, S], 1, both(lower), all(...boarded(57.05)));
  opening(garden, 9.02 - JOINT, 9.55 - JOINT, 56.25, 56.95, { shutters: "right", columns: 1 });
  setDoor(garden, 11.2 - JOINT, DECK + 0.02, 0.82, 1.85, color(DOOR));
  opening(garden, 12.72 - JOINT, 13.72 - JOINT, 55.9, 56.93, { shutters: "both" });
  // What the taller half shows above the roof of the other.
  const step = side([W, JOINT], [E, JOINT], -1);
  for (const [a, b] of [[W, 0], [0, E]]) facadePanel(step, "timber", a - W, b - W, lower(a) - 0.04, lower(b) - 0.04, upper(a) - 0.06, upper(b) - 0.06, color(BOARDS));
}

function roofs() {
  const uv = ([x, y, z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.25 + y * 0.14]; }, sheet = 0x94a8b0;
  const on = (roof) => (x, z) => roof(local(x, z)[0]), look = { fascia: 0x59656a, timber: 0x6b412e }, ring = (...points) => points.map(([u, v]) => plan(u, v));
  roofing([
    [ring([0, 9.2], [-5.11, 9.15], [-5.12, 5.15], [-4.22, 5.09], [-4.26, -0.07], [0, 0]), on(upper), "zinc", sheet],
    [ring([0, 0], [5.61, 0], [5.6, 9.2], [0, 9.2]), on(upper), "zinc", sheet],
  ], uv, look);
  roofing([
    [ring([0, JOINT], [-5.8, JOINT], [-5.75, 15.32], [0, 15.32]), on(lower), "zinc", sheet],
    [ring([0, 15.32], [5.58, 15.32], [5.58, JOINT], [0, JOINT]), on(lower), "zinc", sheet],
  ], uv, look);
  for (const [x, z, roof, top, width] of [[31.35, 5.85, upper, 62.5, 0.48], [29.05, 13, upper, 61.7, 0.54]]) roofStack([x, z], roof(local(x, z)[0]) - 0.4, top, width, -0.0665, 0x9a948a);
  const across = (a, line, y) => at(line, a, y);
  snowStops(across, upper, 0, [0.3, 9.0], [-4.6, -3.7, -2.8, -1.9, -1.0, 1.0, 1.9, 2.8, 3.7, 4.6].filter((u) => u > -4.2));
  snowStops(across, upper, 0, [5.35, 9.0], [-4.6]);
  snowStops(across, lower, 0, [9.4, 15.1], [-5.2, -4.3, -3.4, -2.5, -1.6, 1.6, 2.5, 3.4, 4.3, 5.1]);
  // Ends of the purlins under the gable.
  for (const u of [-3.7, -1.9, 0, 1.9, 3.7]) beam("timber", at(u, N + 0.02, upper(u) - 0.34), at(u, 0.14, upper(u) - 0.34), 0.18, 0x8a5a40, false, 0.18);
  // Gutter of the upper half, brought down along the joint.
  const eave = upper(5.6) - 0.16;
  beam("zinc", at(5.67, 0.05, eave), at(5.66, 9.15, eave), 0.065, 0x9aa3a4, true);
  beam("zinc", at(5.64, 15.28, lower(5.58) - 0.16), at(5.64, 9.3, lower(5.58) - 0.16), 0.065, 0x9aa3a4, true);
  beam("zinc", at(5.62, 8.9, eave - 0.04), at(E + 0.09, JOINT, eave - 0.55), 0.045, 0x9aa3a4, true);
  beam("zinc", at(E + 0.09, JOINT, eave - 0.55), at(E + 0.09, JOINT, YARD_FLOOR), 0.045, 0x9aa3a4, true);
}

/** Railing between two floor points: flat balusters between two rails, a post at each end. */
function railing(a, b, { posts = 1, height = 0.95 } = {}) {
  const e = segment([a[0], a[2]], [b[0], b[2]], 1), n = Math.max(2, Math.round(e.len / 0.17)), floor = (u) => mix(a[1], b[1], u / e.len);
  for (let k = 0; k < n; k++) {
    const u = (e.len * (k + 0.5)) / n;
    beam("timber", e.at(u, floor(u) + 0.1, 0), e.at(u, floor(u) + height - 0.04, 0), 0.075, color(RAIL).multiplyScalar(0.85 + 0.3 * (((k * 7) % 5) / 4)), false, 0.025);
  }
  for (const h of [0.13, height]) beam("timber", e.at(0, a[1] + h, 0), e.at(e.len, b[1] + h, 0), h > 0.5 ? 0.1 : 0.06, RAIL, false, 0.05);
  for (let k = 0; k <= posts; k++) { const u = (e.len * k) / posts; beam("timber", e.at(u, floor(u) - 0.05, 0), e.at(u, floor(u) + height + 0.02, 0), 0.085, RAIL); }
}

/** Open wooden stair along the east front: two strings and the treads between them. */
function stair(u0, u1, from, to, count) {
  const [v0, y0] = from, [v1, y1] = to;
  for (let k = 1; k < count; k++) {
    const t = k / count, v = mix(v0, v1, (k - 0.5) / (count - 1));
    plank("timber", at(u0 + 0.05, v, mix(y0, y1, t)), at(u1 - 0.05, v, mix(y0, y1, t)), 0.27, 0.045, color(RAIL).multiplyScalar(0.9 + 0.2 * ((k * 3) % 4) / 3));
  }
  for (const u of [u0 + 0.03, u1 - 0.03]) beam("timber", at(u, v0, y0 - 0.12), at(u, v1, y1 + 0.02), 0.06, 0x6d4633, false, 0.24);
}

function terraces() {
  const { batches } = getBuildingContext(), pale = color(0xb5b1a5);
  // Terrace in L round the south-east corner, on posts.
  const ring = [[E, END], [OUT, END], [OUT, SOUTH], [WEST_END, SOUTH], [WEST_END, S], [E, S]];
  const outline = ring.map(([u, v]) => plan(u, v));
  polygonSurface(outline, batches.plaster, pale, () => DECK);
  polygonSurface(outline, batches.plaster, pale, () => DECK - 0.18, true);
  for (let k = 0; k < 4; k++) { const e = segment(outline[k], outline[k + 1], 1); facadePanel(e, "plaster", 0, e.len, DECK - 0.18, DECK - 0.18, DECK, DECK, pale); }
  const [o, s] = [OUT - 0.05, SOUTH - 0.05];
  railing(at(o, END + 0.03, DECK), at(o, s, DECK), { posts: 4 });
  railing(at(o, s, DECK), at(WEST_END + 0.05, s, DECK), { posts: 5 });
  railing(at(WEST_END + 0.05, s, DECK), at(WEST_END + 0.05, S + 0.05, DECK), { posts: 1 });
  for (const [u, v] of [[OUT - 0.12, END + 0.2], [OUT - 0.12, 12.2], [OUT - 0.12, SOUTH - 0.12], [E, SOUTH - 0.12]]) beam("timber", at(u, v, yard(u, v) - 0.1), at(u, v, DECK - 0.18), 0.13, 0x7d5a44);
  // Five steps from the terrace to the garden door, then the stair of the forecourt.
  stair(E + 0.03, OUT - 0.15, [END, DECK], [7.75, YARD_FLOOR + 0.02], 6);
  railing(at(o, END, DECK), at(o, 7.75, YARD_FLOOR + 0.1), { posts: 1 });
  const top = [2.5, COURT - 0.02], foot = [5.75, YARD_FLOOR + 0.02], edge = E + 1.2;
  for (let k = 0; k < 12; k++) { const v = 0.52 + (1.98 * (k + 0.5)) / 12; plank("timber", at(E + 0.04, v, top[1] - 0.025), at(edge, v, top[1] - 0.025), 0.155, 0.045, color(RAIL).multiplyScalar(0.9 + 0.2 * (((k * 5) % 4) / 3))); }
  for (const u of [E + 0.1, edge - 0.06]) beam("timber", at(u, 0.5, top[1] - 0.13), at(u, 2.5, top[1] - 0.13), 0.08, 0x6d4633, false, 0.16);
  for (const v of [0.75, 2.42]) beam("timber", at(edge - 0.06, v, yard(edge, v) - 0.1), at(edge - 0.06, v, top[1] - 0.2), 0.11, 0x6d4633);
  stair(E + 0.03, edge, top, foot, 15);
  railing(at(edge - 0.04, 0.55, top[1]), at(edge - 0.04, 2.5, top[1]), { posts: 1 });
  for (const u of [E + 0.06, edge - 0.04]) {
    for (const h of [0.5, 0.95]) beam("timber", at(u, top[0], top[1] + h), at(u, foot[0], foot[1] + h), 0.09, RAIL, false, 0.045);
    beam("timber", at(u, foot[0], foot[1] - 0.05), at(u, foot[0], foot[1] + 0.97), 0.085, RAIL);
  }
  // Balcony under the ridge of the south gable.
  const e = side([-1.9, S], [2.4, S], -1), floor = 57.3, deep = 0.72;
  fixtureBox(e, "timber", e.len / 2, floor - 0.05, deep / 2, e.len, 0.1, deep, 0x7d5a44);
  for (const u of [0.3, e.len / 2, e.len - 0.3]) beam("timber", e.at(u, floor - 0.17, 0), e.at(u, floor - 0.17, deep), 0.12, 0x6d4633);
  const front = (u) => e.at(u, floor, deep - 0.05), back = (u) => e.at(u, floor, 0.04);
  railing(front(0.04), front(e.len - 0.04), { posts: 2, height: 0.92 });
  railing(back(0.04), front(0.04), { posts: 1, height: 0.92 });
  railing(front(e.len - 0.04), back(e.len - 0.04), { posts: 1, height: 0.92 });
  // Wood store leaning on the terrace, under steel sheets.
  const roof = (u) => 54.62 - 0.42 * (u - OUT), store = [[OUT - 0.1, 9.1], [7.2, 9.1], [7.2, 12.6], [OUT - 0.1, 12.6]].map(([u, v]) => plan(u, v)), height = (x, z) => roof(local(x, z)[0]);
  polygonSurface(store, batches.zinc, color(0x8b9596), height);
  polygonSurface(store, batches.zinc, color(0x6d7272), (x, z) => height(x, z) - 0.03, true);
  for (const v of [9.2, 10.85, 12.5]) beam("timber", at(7.1, v, yard(7.1, v) - 0.1), at(7.1, v, roof(7.1) - 0.03), 0.1, 0x7f6a58);
  beam("timber", at(7.1, 9.1, roof(7.1) - 0.09), at(7.1, 12.6, roof(7.1) - 0.09), 0.09, 0x7f6a58);
  for (let k = 0; k < 13; k++) { const v = 9.28 + k * 0.265, y = yard(7.12, v), h = 0.62 + 0.12 * ((k * 5) % 4) / 3; beam("timber", at(7.14, v, y - 0.05), at(7.14, v, y + h), 0.11, color(0x8a7462).multiplyScalar(0.85 + 0.3 * (((k * 7) % 5) / 4)), false, 0.022); }
}

/** Walls and rails of the forecourt, bench and flower boxes. */
function forecourt() {
  const { batches } = getBuildingContext(), aged = batches.aged ? "aged" : "plaster", shade = color(CONCRETE), thick = 0.22;
  for (const [a, b, out] of [[[27.62, -0.4], [27.62, 4.95], -1], [[37.6, 0.3], [37.6, 4.9], 1]]) {
    const e = segment(a, b, out), inner = segment(b, a, out), n = 4, top = (u) => Math.max(COURT, ground(...e.at(u, 0, -0.5).filter((_, k) => k !== 1))) + 0.09;
    for (let k = 0; k < n; k++) {
      const [s, t] = [(e.len * k) / n, (e.len * (k + 1)) / n], foot = (u, d) => { const [x, , z] = e.at(u, 0, d); return ground(x, z) - 0.2; };
      facadePanel(e, aged, s, t, Math.min(foot(s, 0.25), top(s) - 0.1), Math.min(foot(t, 0.25), top(t) - 0.1), top(s), top(t), shade);
      facadePanel(inner, aged, e.len - t, e.len - s, top(t) - 0.35, top(s) - 0.35, top(t), top(s), shade, thick);
      const cap = [e.at(s, 0), e.at(t, 0), e.at(t, 0, -thick), e.at(s, 0, -thick)].map(([x, , z]) => [x, z]);
      polygonSurface(cap, batches[aged], shade, (x, z) => { const u = (x - e.a[0]) * e.along[0] + (z - e.a[1]) * e.along[1]; return mix(top(s), top(t), (u - s) / (t - s)); });
    }
    const end = segment(e.at(0, 0, -thick).filter((_, k) => k !== 1), e.a, out), [x, , z] = end.at(thick / 2, 0, 0.2);
    facadePanel(end, aged, 0, thick, ground(x, z) - 0.2, ground(x, z) - 0.2, top(0), top(0), shade);
    for (let k = 0; k <= 3; k++) { const u = 0.08 + ((e.len - 0.16) * k) / 3; beam("timber", e.at(u, top(u) - 0.02, -thick / 2), e.at(u, top(u) + 0.86, -thick / 2), 0.1, 0x8d7f6d); }
    for (const h of [0.42, 0.88]) beam("timber", e.at(0, top(0) + h, -thick / 2), e.at(e.len, top(e.len) + h, -thick / 2), 0.09, 0x988a77, true);
  }
  const [x, z] = plan(3.95, 0.12), y = ground(x, z);
  box("timber", x, y + 0.2, z, 0.95, 0.4, 0.36, -0.0665, 0x6f5a49);
  box("paint", x, y + 0.41, z, 0.85, 0.03, 0.27, -0.0665, 0x4a3d31);
}

/** Swing and picnic table on the lawn, east of the house. */
function lawn() {
  const [a, b] = [[38.45, 7.55], [40.75, 8.35]], e = segment(a, b, 1), top = ground(39.6, 8) + 2.05, wood = 0x8f8069;
  beam("timber", e.at(-0.15, top, 0), e.at(e.len + 0.15, top, 0), 0.055, wood, true);
  for (const u of [0.05, e.len - 0.05]) for (const d of [-0.85, 0.85]) { const [x, , z] = e.at(u, 0, d); beam("timber", [x, ground(x, z) - 0.05, z], e.at(u, top - 0.02, 0), 0.045, wood, true); }
  for (const d of [-0.2, 0.2]) beam("iron", e.at(e.len / 2 + d, top - 0.05, 0), e.at(e.len / 2 + d, top - 1.6, 0), 0.012, 0x8c8c85, true);
  fixtureBox(e, "paint", e.len / 2, top - 1.61, 0, 0.46, 0.04, 0.17, 0xa89b92);
  const [cx, cz] = [41.4, 9.9], turn = -0.07, y = ground(cx, cz), p = (u, v, h) => [cx + u * Math.cos(turn) + v * Math.sin(turn), y + h, cz - u * Math.sin(turn) + v * Math.cos(turn)], grey = 0x9b8e7c;
  for (const [u, h] of [[-0.3, 0.74], [-0.1, 0.74], [0.1, 0.74], [0.3, 0.74], [-0.74, 0.45], [0.74, 0.45]]) plank("timber", p(u, -0.95, h), p(u, 0.95, h), 0.185, 0.04, grey);
  for (const v of [-0.62, 0.62]) {
    beam("timber", p(-0.86, v, 0.41), p(0.86, v, 0.41), 0.045, grey, false, 0.09);
    for (const s of [-1, 1]) beam("timber", p(s * 0.62, v, -0.03), p(s * 0.22, v, 0.72), 0.045, grey, false, 0.09);
  }
}

/** Posts and wires of the kitchen garden, west of the house. */
function gardenFence() {
  const line = [[19.5, 1.75], [22.92, 2.24], [25.2, 2.66], [26.35, 3.3]];
  for (let i = 1; i < line.length; i++) {
    const e = segment(line[i - 1], line[i], 1), n = Math.max(1, Math.round(e.len / 1.7)), y = (u) => { const [x, , z] = e.at(u, 0); return ground(x, z); };
    for (let k = i > 1 ? 1 : 0; k <= n; k++) { const u = (e.len * k) / n; beam("timber", e.at(u, y(u) - 0.1), e.at(u, y(u) + 0.95), 0.07, 0x857866, true); }
    for (let k = 0; k < n; k++) for (const h of [0.25, 0.55, 0.85]) { const [s, t] = [(e.len * k) / n, (e.len * (k + 1)) / n]; beam("iron", e.at(s, y(s) + h), e.at(t, y(t) + h), 0.007, 0x8c9088); }
  }
}

export function addSlopeHouse() {
  walls();
  roofs();
  terraces();
  forecourt();
  lawn();
  gardenFence();
}
