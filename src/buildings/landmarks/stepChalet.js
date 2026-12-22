// House 55, under the D89B at Le Villard: three blocks stepping down the slope, each with its own roof. Roofs from the
// LiDAR returns, plan and openings from the panoramas 8oNLYp, 0O6tLN, wOhI7n, qzf7yZ and R4YwA- (October 2024), the
// valley side from an aerial view of 2022.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { FORECOURT, FORECOURT_EDGE, onChalet as at, PATIO } from "../../world/stepChalet.js";
import { getBuildingContext } from "../context.js";
import { door, metalRail, plankGuard, sheet } from "../facades/helpers.js";
import { beam, box, facadePanel, fixtureBox, flowerBox, openGlazing, plank, polygonSurface, segment, setDoor, windowFrame } from "../primitives.js";
import { eaveCarpentry } from "../roofEaves.js";
import { addReconstructedRoof, meshOutline } from "../roofs.js";

const STONE = 0x96968f, RENDER = 0xc3b59c, BOARDS = 0xab917a, HONEY = 0xbfa384, DARK = 0x7d6252, FRAME = 0x5a3d2b, TILES = 0x4a4f53, CAP = 0xb4afa0, IRON = 0x53575a;
// Walls: north block, middle block, south block.
const N = { w: -4.4, e: 3.9, n: 1.55, s: 6.5 }, M = { w: -6.75, n: 5, s: 12.5 }, V = { w: -2.9, s: 16.3 };
const gable = (ridge, top, pitch) => (u) => top - pitch * Math.abs(u - ridge);
const north = gable(0.05, 17.72, 0.41), middle = gable(-1.75, 16.5, 0.405), south = gable(0.4, 13.62, 0.42), porch = (u) => 13.98 - 0.43 * (u - 3.9);

const side = (a, b, orient) => segment(at(...a), at(...b), orient);

/** Wall from the ground (or `foot`) to a roof. `bands`: [end along the wall, [[level, material, shade, level boards], ...]]. */
function wall(a, b, orient, roof, bands, { foot = null, ridge = null } = {}) {
  const e = side(a, b, orient), across = a[1] === b[1];
  const roofAt = (t) => roof(mix(a[0], b[0], t)) - 0.05;
  const low = (t) => { if (foot !== null) return foot; const [x, , z] = e.at(e.len * t, 0, 0.15); return ground(x, z) - 0.25; };
  const cuts = [0, ...bands.map(([end]) => end / e.len), ...(across && ridge !== null ? [(ridge - a[0]) / (b[0] - a[0])] : []), 1].filter((t) => t >= 0 && t <= 1).sort((p, q) => p - q);
  for (let k = 1; k < cuts.length; k++) {
    const [s, t] = [cuts[k - 1], cuts[k]];
    if (t - s < 0.002) continue;
    const list = (bands.find(([end]) => ((s + t) / 2) * e.len < end) ?? bands.at(-1))[1];
    let [y0, y1] = [low(s), low(t)];
    for (const [level, material, shade, lying] of list) {
      const [h0, h1] = [Math.max(y0, Math.min(level, roofAt(s))), Math.max(y1, Math.min(level, roofAt(t)))];
      if (h0 > y0 + 0.01 || h1 > y1 + 0.01) facadePanel(e, material, e.len * s, e.len * t, y0, y1, h0, h1, color(shade), 0, Boolean(lying));
      [y0, y1] = [h0, h1];
    }
  }
  return e;
}

const all = (...bands) => [[99, bands]];
const stone = (level = 99) => [level, "stone", STONE];

function walls() {
  const { w, e, n, s } = N;
  const gate = wall([w, n], [e, n], 1, north, all(stone()), { ridge: 0.05 });
  const roadWest = wall([w, n], [w, M.n], -1, north, [[1.45, [stone()]], [99, [stone(13.75), [99, "timber", DARK]]]]);
  wall([w, M.n], [w, s], -1, north, all([99, "timber", DARK]), { foot: 14.6 });
  wall([w, s], [e, s], -1, north, all([99, "timber", BOARDS]), { foot: 13.7, ridge: 0.05 });
  const roadEast = wall([e, n], [e, s], 1, north, [[1.45, [stone()]], [99, [[13.6, "plaster", RENDER], [99, "timber", BOARDS]]]]);
  const nook = wall([M.w, M.n], [w, M.n], 1, middle, all(stone()));
  const west = wall([M.w, M.n], [M.w, M.s], -1, middle, [[2.2, [stone()]], [99, [stone(12.75), [99, "timber", BOARDS]]]]);
  const east = wall([e, s], [e, M.s], 1, middle, [[3.1, [[11.6, "plaster", RENDER], [99, "timber", HONEY, true]]], [99, [[10.3, "plaster", RENDER], [99, "timber", HONEY, true]]]]);
  const terrace = wall([M.w, M.s], [V.w, M.s], -1, middle, all(stone(9.6), [99, "timber", BOARDS]));
  wall([V.w, M.s], [e, M.s], -1, middle, all([99, "timber", BOARDS]), { foot: 11.9, ridge: -1.75 });
  wall([V.w, M.s], [V.w, V.s], -1, south, all(stone(9.5), [99, "timber", BOARDS]));
  const front = wall([V.w, V.s], [e, V.s], -1, south, all(stone(9.5), [99, "timber", BOARDS]), { ridge: 0.4 });
  const garden = wall([e, M.s], [e, V.s], 1, south, all([10, "plaster", RENDER], [99, "timber", BOARDS]));
  return { gate, roadWest, roadEast, nook, west, east, terrace, front, garden };
}

/** Tiled roof on its eaves; `parts` = [u0, u1, v0, v1] rectangles of one slope each. */
function roof(height, parts, gutters = true) {
  const { batches } = getBuildingContext(), mesh = [];
  for (const [u0, u1, v0, v1] of parts) {
    const [a, b, c, d] = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const [x, z] = at(u, v); return [x, z, height(u)]; });
    mesh.push(...a, ...b, ...c, ...a, ...c, ...d);
  }
  const uv = ([x, y, z]) => [(x * 0.2425 + z * 0.97) * 0.28, (x * 0.97 - z * 0.2425) * 0.25 + y * 0.14], timber = color(0x7a5a43);
  addReconstructedRoof({ mesh }, "tiles", color(TILES), color(0x4c4f4e), timber, uv);
  eaveCarpentry(batches, mesh, meshOutline(mesh), timber, gutters, (_a, _b, level) => level, () => false);
}

/** Barge boards with their scalloped lower edge, along the slopes [u0, u1] of a gable at `v`. */
function barge(height, v, slopes) {
  for (const [u0, u1] of slopes) {
    const p = (u, drop) => { const [x, z] = at(u, v); return [x, height(u) - drop, z]; }, n = Math.round(Math.abs(u1 - u0) / 0.24);
    plank("timber", p(u0, 0.23), p(u1, 0.23), 0.045, 0.22, 0x6f4c37);
    for (let k = 0; k < n; k++) plank("timber", p(mix(u0, u1, (k + 0.2) / n), 0.35), p(mix(u0, u1, (k + 0.8) / n), 0.35), 0.045, 0.07, 0x6f4c37);
  }
}

function roofs() {
  roof(north, [[-5.2, 0.05, 0.4, 7.85], [0.05, 4.75, 0.4, 7.85]]);
  roof(middle, [[-7.45, N.w, 4.4, N.s], [-7.45, -1.75, N.s, 13.95], [-1.75, 4.65, N.s, 13.95]]);
  roof(south, [[-3.6, 0.4, M.s, 17.45], [0.4, 4.6, M.s, 17.45]]);
  roof(porch, [[3.9, 5.7, 2.95, 6.95]]);
  barge(north, 0.36, [[-5.15, 0.05], [0.05, 4.7]]);
  barge(north, 7.89, [[-5.15, 0.05], [0.05, 4.7]]);
  barge(middle, 4.36, [[-7.4, -5.2]]);
  barge(middle, 13.99, [[-7.4, -1.75], [-1.75, 4.6]]);
  barge(south, 17.49, [[-3.55, 0.4], [0.4, 4.55]]);
  // Purlins on their corbels.
  const purlins = (height, list, v0, v1) => {
    for (const u of list) { const [a, b] = [at(u, v0), at(u, v1)], y = height(u) - 0.27; beam("timber", [a[0], y, a[1]], [b[0], y, b[1]], 0.22, FRAME); }
  };
  purlins(north, [N.w + 0.12, -2.2, 0.05, 2.1, N.e - 0.12], 0.5, N.n + 0.1);
  purlins(middle, [M.w + 0.12, -4.2, -1.75, 1, N.e - 0.12], M.s - 0.1, 13.85);
  purlins(south, [V.w + 0.12, 0.4, N.e - 0.12], V.s - 0.1, 17.35);
  for (const v of [3.15, 6.75]) { const [a, b] = [at(N.e, v), at(5.35, v)]; beam("timber", [a[0], 12.7, a[1]], [b[0], porch(5.35) - 0.24, b[1]], 0.13, FRAME); }
  const [px, pz] = at(5.35, 3.1), [qx, qz] = at(5.35, 6.8);
  beam("timber", [px, porch(5.35) - 0.25, pz], [qx, porch(5.35) - 0.25, qz], 0.16, FRAME);
  for (const [u, v, height, top] of [[0.62, 6.35, north, 18.2], [2.35, 11.7, middle, 16.0]]) {
    const [x, z] = at(u, v), foot = height(u) - 0.4, yaw = 0.245;
    box("plaster", x, (foot + top) / 2, z, 0.52, top - foot, 0.52, yaw, 0xc0b49e);
    box("paint", x, height(u) + 0.08, z, 0.58, 0.5, 0.58, yaw, 0x565a5b);
    for (let k = 0; k < 3; k++) {
      box("paint", x, top + 0.045 + k * 0.13, z, 0.4, 0.09, 0.4, yaw, 0x2b2927);
      box("plaster", x, top + 0.115 + k * 0.13, z, 0.6, 0.05, 0.6, yaw, 0x9a958b);
    }
  }
}

/** Two garage doors with their medallion under one long lintel. */
function garages(gate) {
  const u = (v) => v - N.w;
  for (const middleOf of [0.95, -2.05]) {
    setDoor(gate, u(middleOf), FORECOURT + 0.03, 2.5, 2.38, 0xab8a75);
    fixtureBox(gate, "timber", u(middleOf), FORECOURT + 1.9, 0.14, 0.34, 0.42, 0.03, 0x6b5240);
  }
  beam("timber", gate.at(u(-4.2), FORECOURT + 2.56, 0.02), gate.at(u(2.5), FORECOURT + 2.56, 0.02), 0.27, 0x6a3f29);
  fixtureBox(gate, "plaster", gate.len / 2, FORECOURT - 0.08, 0.18, gate.len, 0.22, 0.36, 0x9b978c);
}

/** Windows of the garden side, the porch with its door, and the open shutters. */
function gardenSide({ roadEast, east, garden, front, terrace, west, nook, roadWest }) {
  const v = (value, from) => value - from;
  openGlazing(roadEast, v(4.15, N.n), 15.2, 0.8, 0.85, FRAME);
  openGlazing(roadEast, v(6.02, N.n), 11.75, 0.85, 2.05, FRAME, true);
  const wide = (e, u, y, w, h) => {
    openGlazing(e, u, y, w, h, FRAME);
    beam("timber", e.at(u - w / 2 - 0.22, y + h / 2 + 0.13, 0.07), e.at(u + w / 2 + 0.22, y + h / 2 + 0.13, 0.07), 0.17, HONEY);
  };
  openGlazing(east, v(9.02, N.s), 13.32, 0.86, 0.52, FRAME);
  for (const s of [-1, 1]) fixtureBox(east, "timber", v(9.02, N.s) + s * 0.68, 13.32, 0.045, 0.42, 0.56, 0.035, HONEY);
  wide(east, v(11.2, N.s), 11.2, 0.9, 0.82);
  wide(east, v(9.1, N.s), 11.2, 0.82, 0.82);
  openGlazing(garden, 1.9, 10.75, 0.8, 0.95, FRAME);
  // Valley side: balcony with its glass guard over the stone storey.
  const w = front.len, deck = 9.5, g = ground(...at(0.5, V.s + 0.5));
  fixtureBox(front, "plaster", w / 2, deck - 0.08, 0.75, w, 0.16, 1.5, CAP);
  fixtureBox(front, "glass", w / 2, deck + 0.52, 1.46, w - 0.1, 0.92, 0.03, 0x3c5272);
  for (const u of [0.03, w - 0.03]) fixtureBox(front, "glass", u, deck + 0.52, 0.76, 0.03, 0.92, 1.4, 0x3c5272);
  fixtureBox(front, "paint", w / 2, deck + 1, 1.46, w, 0.05, 0.06, 0x4a4d4f);
  for (const f of [0.27, 0.73]) openGlazing(front, w * f, deck + 1.08, 1.3, 2.1, FRAME, true);
  openGlazing(front, w / 2, g + 1.1, 1.3, 2.1, FRAME, true);
  openGlazing(terrace, 2.6, 13.6, 1.0, 1.1, FRAME);
  openGlazing(west, 5.2, 13.45, 0.8, 0.7, FRAME);
  windowFrame(roadWest, 2.35, 14.75, 0.7, 0.75, FRAME);
  windowFrame(nook, 1.05, 12.65, 0.85, 0.8, FRAME);
  beam("timber", nook.at(0.4, 13.18, 0.05), nook.at(1.75, 13.18, 0.05), 0.2, FRAME);
}

/** Forecourt over the garden: rendered retaining wall, coping, carved guard, then the garden fence and its gate. */
function garden() {
  for (let i = 1; i < FORECOURT_EDGE.length; i++) {
    const e = side(FORECOURT_EDGE[i - 1], FORECOURT_EDGE[i], i === 1 ? 1 : -1), n = Math.ceil(e.len / 0.7);
    const outward = i === 1 ? e : side(FORECOURT_EDGE[i], FORECOURT_EDGE[i - 1], 1);
    const foot = (u) => { const [x, , z] = outward.at(u, 0, 0.15); return Math.min(ground(x, z), FORECOURT - 0.1) - 0.25; };
    for (let k = 0; k < n; k++) {
      const [a, b] = [(outward.len * k) / n, (outward.len * (k + 1)) / n];
      facadePanel(outward, "plaster", a, b, foot(a), foot(b), FORECOURT, FORECOURT, color(RENDER));
    }
    fixtureBox(outward, "plaster", outward.len / 2, FORECOURT + 0.03, -0.16, outward.len + 0.02, 0.1, 0.42, 0xa29b8b);
    if (i === 2) plankGuard(outward, 0.05, outward.len - 0.1, FORECOURT + 0.06, -0.06, 0x6d5842, { seed: 5 });
    else plankGuard(outward, outward.len - 1.9, outward.len, FORECOURT + 0.06, -0.06, 0x6d5842, { seed: 9 });
  }
  // Arched panels of woven slats, then the gate against the retaining wall.
  const slats = (from, to, height, rise, shade, pitch) => {
    const e = side([7.05, from], [7.05, to], 1), y = (u) => { const [x, , z] = e.at(u, 0); return ground(x, z); }, base = (y(0) + y(e.len)) / 2 + 0.05, w = e.len;
    const top = (u) => base + height + rise * (1 - ((2 * u) / w - 1) ** 2);
    for (const u of [0.04, w - 0.04]) beam("timber", e.at(u, y(u) - 0.2, 0), e.at(u, base + height + 0.02, 0), 0.075, shade);
    for (let k = 0; k < 6; k++) beam("timber", e.at((w * k) / 6, top((w * k) / 6), 0), e.at((w * (k + 1)) / 6, top((w * (k + 1)) / 6), 0), 0.055, shade);
    for (let h = 0.06, k = 0; h < height + rise - 0.05; h += pitch, k++) {
      const half = h <= height ? w / 2 - 0.05 : (w / 2) * Math.sqrt(Math.max(0, 1 - (h - height) / rise)) - 0.03;
      if (half > 0.1) fixtureBox(e, "timber", w / 2, base + h, k % 2 ? 0.012 : -0.012, half * 2, pitch * 0.84, 0.014, color(shade).multiplyScalar(k % 3 ? 1 : 0.85));
    }
  };
  for (let k = 0; k < 3; k++) slats(3.35 + k * 1.86, 5.15 + k * 1.86, 0.95, 0.2, 0x5c5f5b, 0.095);
  slats(2.35, 3.25, 1.25, 0.25, 0x6d4a35, 0.12);
}

/** Road side of the west: parapets with their planters, steps down to the patio, its slab and railings. */
function patio() {
  const { batches } = getBuildingContext();
  const slab = [[-10.3, -0.1], [-6.5, -0.1], [-6.5, 2.1], [N.w, 2.1], [N.w, M.n], [M.w, M.n], [M.w, 6.7], [-10.3, 6.7]];
  polygonSurface(slab.map(([u, v]) => at(u, v)), batches.plaster, color(0xa8a297), () => PATIO);
  const masonry = (a, b, orient, top, cap = true) => {
    const e = side(a, b, orient), n = Math.max(1, Math.ceil(e.len / 0.8));
    const foot = (u) => { const [x, , z] = e.at(u, 0, 0.15); return Math.min(top - 0.25, ground(x, z)) - 0.2; };
    for (let k = 0; k < n; k++) facadePanel(e, "stone", (e.len * k) / n, (e.len * (k + 1)) / n, foot((e.len * k) / n), foot((e.len * (k + 1)) / n), top, top, color(STONE));
    if (cap) fixtureBox(e, "plaster", e.len / 2, top + 0.01, -0.14, e.len + 0.04, 0.08, 0.42, CAP);
    return e;
  };
  const outer = masonry([-10.3, -0.35], [-10.3, 6.7], -1, PATIO), end = masonry([-10.3, 6.7], [M.w, 6.7], -1, PATIO);
  metalRail(outer, 0.4, outer.len - 0.03, PATIO + 0.05, -0.05, IRON);
  metalRail(end, 0.03, end.len, PATIO + 0.05, -0.05, IRON);
  // The forecourt stands over the patio: two retaining faces and a railing between the pillar and the house.
  masonry([-6.5, -0.1], [-6.5, 2.1], -1, FORECOURT);
  const over = masonry([-6.5, 2.1], [N.w, 2.1], -1, FORECOURT);
  metalRail(over, 0.25, over.len, FORECOURT + 0.05, -0.1, IRON);
  metalRail(side([-6.5, 1.3], [-6.5, 2.1], -1), 0, 0.75, FORECOURT + 0.05, -0.1, IRON);
  for (const [from, to, top] of [[-10.3, -8.45, 13.15], [-8.45, -6.6, 13.75]]) {
    masonry([from, -0.35], [to, -0.35], 1, top);
    masonry([from, -0.08], [to, -0.08], -1, top, false);
  }
  // Pillar at the corner of the forecourt.
  const [px, pz] = at(-6.35, -0.2), foot = ground(px, pz) - 0.3;
  box("stone", px, (foot + 14.75) / 2, pz, 0.62, 14.75 - foot, 0.62, 0.245, 0xa9a79e);
  box("plaster", px, 14.8, pz, 0.74, 0.1, 0.74, 0.245, CAP);
  // Steps from the forecourt, behind the parapet, and their railing over the patio.
  const steps = side([-9.3, 0.6], [-6.5, 0.6], -1), count = 11, going = steps.len / count, drop = FORECOURT - PATIO;
  for (let k = 0; k < count - 1; k++) {
    const y = PATIO + (drop * (k + 1)) / count;
    fixtureBox(steps, "plaster", going * (k + 1.5), (y + PATIO - 0.3) / 2, 0, going + 0.02, y - PATIO + 0.3, 1.3, 0x9a958a);
  }
  const bar = (t, h) => steps.at(steps.len * t, PATIO + drop * t + h, 0.6);
  for (const h of [0.12, 0.9]) beam("paint", bar(0.08, h), bar(1, h), 0.04, IRON);
  for (let k = 0; k <= 16; k++) beam("paint", bar(mix(0.08, 1, k / 16), k % 8 ? 0.12 : -0.05), bar(mix(0.08, 1, k / 16), 0.9), k % 8 ? 0.018 : 0.04, IRON);
  // Grey planters on the parapet and round the patio.
  for (const [u, v, y, turned, seed] of [[-9.35, -0.2, 13.2, 0, 1], [-7.7, -0.2, 13.8, 0, 2], [-9.85, 4.2, PATIO, 1, 3], [-9.85, 5.9, PATIO, 1, 4]]) {
    const e = turned ? side([u, v - 0.6], [u, v + 0.6], -1) : side([u - 0.6, v], [u + 0.6, v], 1);
    fixtureBox(e, "paint", 0.6, y + 0.21, 0, 1.15, 0.42, 0.42, 0x4d5257);
    flowerBox(e, 0.6, y + 0.4, 0, 1.1, seed === 4 ? [0x8f7a34, 0x7c7838] : [0x5f6e30, 0x74803c], { box: null, seed: seed * 31 });
    flowerBox(e, 0.6, y + 0.46, 0.05, 0.9, [0x56682c, 0x667636], { box: null, seed: seed * 17 + 5 });
  }
}

/** Tiled annex against the west wall, with its boarded gable, and the glazed terrace beside it. */
function annex() {
  const { batches } = getBuildingContext(), front = -9.25, [n, s] = [8.5, 12.55], ridge = 10.55, eave = 12.62, top = 13.5, base = 9.94;
  const height = (v) => top - ((top - eave) / (ridge - n + 0.15)) * Math.abs(v - ridge);
  for (const [a, b] of [[n - 0.15, ridge], [ridge, s + 0.15]]) {
    const p = (u, v, drop = 0) => { const [x, z] = at(u, v); return [x, height(v) - drop, z]; }, uv = ([x, y, z]) => [(x * 0.97 - z * 0.2425) * 0.28, (x * 0.2425 + z * 0.97) * 0.25 + y * 0.14];
    const mesh = [];
    for (const [u, v] of [[front - 0.25, a], [M.w, a], [M.w, b], [front - 0.25, a], [M.w, b], [front - 0.25, b]]) { const [x, y, z] = p(u, v); mesh.push(x, z, y); }
    addReconstructedRoof({ mesh }, "tiles", color(TILES), color(0x4c4f4e), color(0x7a5a43), uv);
    plank("timber", p(front - 0.28, a, 0.2), p(front - 0.28, b, 0.2), 0.045, 0.2, 0x6f4c37);
  }
  const west = side([front, n], [front, s], -1), flank = side([front, n], [M.w, n], 1), back = side([front, s], [M.w, s], -1);
  const foot = (e, u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; };
  const cuts = [0, 1.05, ridge - n, 3.05, s - n];
  for (let k = 1; k < cuts.length; k++) {
    const [a, b] = [cuts[k - 1], cuts[k]], [ha, hb] = [height(n + a) - 0.05, height(n + b) - 0.05], boarded = k === 2 || k === 3, sill = boarded ? base + 0.3 : null;
    facadePanel(west, "stone", a, b, foot(west, a), foot(west, b), sill ?? ha, sill ?? hb, color(STONE));
    if (boarded) facadePanel(west, "timber", a, b, sill, sill, ha, hb, color(BOARDS));
  }
  for (const [e, v] of [[flank, n], [back, s]]) facadePanel(e, "stone", 0, e.len, foot(e, 0), foot(e, e.len), height(v) - 0.05, height(v) - 0.05, color(STONE));
  door(flank, 0.62, ground(...at(-7.75, n - 0.5)) + 0.03, 0.85, 1.95, FRAME);
  const [cx, cz] = at(-7.5, 10.9);
  box("stone", cx, 13.4, cz, 0.55, 1.5, 0.55, 0.245, 0xa9a79e);
  for (const [du, dv] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const [x, z] = at(-7.5 + du, 10.9 + dv); box("stone", x, 14.27, z, 0.12, 0.26, 0.12, 0.245, 0x8f8d85); }
  box("plaster", cx, 14.43, cz, 0.74, 0.08, 0.74, 0.245, 0x9a958b);
  // Glazed terrace on its stone base.
  const deck = [[front, s], [-5.35, s], [-5.35, 15.7], [front, 15.7]], planes = deck.map(([u, v], j) => { const [x, z] = at(u, v); return [x, 12.25 - (j > 1 ? 0.07 : 0), z]; });
  sheet(batches, "zinc", ...planes, 0x59646a, "double");
  polygonSurface(deck.map(([u, v]) => at(u, v)), batches.plaster, color(0x9d978b), () => base);
  for (let j = 1; j < 4; j++) {
    const a = deck[j], b = deck[(j + 1) % 4], e = side(a, b, 1), n2 = Math.max(2, Math.round(e.len / 1.3));
    const parts = Math.ceil(e.len / 0.8);
    for (let k = 0; k < parts; k++) facadePanel(e, "stone", (e.len * k) / parts, (e.len * (k + 1)) / parts, foot(e, (e.len * k) / parts), foot(e, (e.len * (k + 1)) / parts), base, base, color(STONE));
    fixtureBox(e, "paint", e.len / 2, base + 0.03, -0.06, e.len, 0.08, 0.16, 0x3f4648);
    fixtureBox(e, "paint", e.len / 2, 12.12, -0.06, e.len, 0.16, 0.14, 0x3f4648);
    fixtureBox(e, "paint", e.len / 2, 10.9, -0.06, e.len, 0.06, 0.08, 0x3f4648);
    for (let k = 0; k <= n2; k++) fixtureBox(e, "paint", mix(0.05, e.len - 0.05, k / n2), 11.05, -0.06, 0.09, 2.2, 0.1, 0x3f4648);
    fixtureBox(e, "paint", e.len / 2, 10.45, -0.06, e.len - 0.05, 0.85, 0.03, 0x50585b);
  }
}

export function addStepChalet() {
  const faces = walls();
  roofs();
  garages(faces.gate);
  gardenSide(faces);
  garden();
  patio();
  annex();
}
