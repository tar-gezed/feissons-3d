// Entrance side of the Maison du Villard: door, windows with their shutters open, lantern, downpipe, foot of the garage wing. Every place was
// measured on five photos of the owner matched to the house (2026).
import { color, noise } from "../../core/utils.js";
import { homeAt, PARKING, PARKING_WALL } from "../../world/villardYard.js";
import { getBuildingContext } from "../context.js";
import { facing } from "../paving.js";
import { beam, facadePanel, fixtureBox, polygonSurface, setWindow } from "../primitives.js";
import { EAST, p3 } from "./villardFrame.js";
import { downpipe } from "./villardRoof.js";

const wood = (hex, k) => color(hex).multiplyScalar(k), HONEY = wood(0xe08a50, 1.5), CASING = wood(0xb87048, 1.35), WORN = wood(0xa86c46, 1.35), DARK = wood(0x8f5c42, 1.15), BLACK = 0x26231f;
/** Joinery drawn at `d` ends up REVEAL further in, in the render as among the boards (`front` of setWindow, windowRecess.js). */
const REVEAL = 0.11, AMONG_BOARDS = 0.155;

/** Opening from u0 to u1, y0 to y1: a wooden lining from the face of the wall to the window at its back, `leaves` sashes, a stout sill. */
function linedWindow(e, u0, u1, y0, y1, { leaves = 2, sash = HONEY, lining = CASING, white = 0, plain = false, pane = 0xc9d4da, boards = false } = {}) {
  const u = (u0 + u1) / 2, y = (y0 + y1) / 2, w = u1 - u0, h = y1 - y0, t = 0.055;
  const a = u0 + t + white, b = u1 - t, low = y0 + t, high = y1 - t - white, leaf = (b - a) / leaves, bar = 0.058;
  const sashes = (mat, back) => {
    for (let k = 0; k < leaves; k++) {
      const m = a + leaf * (k + 0.5);
      for (const s of [-1, 1]) {
        fixtureBox(e, mat, m + (s * (leaf - bar)) / 2, (low + high) / 2, -0.008 - back, bar, high - low, 0.045, sash);
        fixtureBox(e, mat, m, (low + high) / 2 + (s * (high - low - bar)) / 2, -0.008 - back, leaf - 2 * bar, bar, 0.045, sash);
      }
      if (k) fixtureBox(e, mat, a + leaf * k, (low + high) / 2, 0.018 - back, 0.045, high - low, 0.014, sash);
    }
  };
  setWindow(e, u, y, w, h, 0, boards ? AMONG_BOARDS : 0, [() => {
    for (const s of [-1, 1]) {
      fixtureBox(e, "timber", u + (s * (w - t)) / 2, y, 0.04, t, h, 0.17, lining);
      fixtureBox(e, "timber", u, y + (s * (h - t)) / 2, 0.04, w - 2 * t, t, 0.17, lining);
    }
    fixtureBox(e, "glass", (a + b) / 2, (low + high) / 2, -0.03, b - a, high - low, 0.012, pane);
    if (!plain) sashes("timber", 0);
  }, null]);
  // Lacquered sashes are paint, which the window does not carry along: drawn at their final place.
  if (plain) sashes("paint", REVEAL);
  // White box and guide of the roller blind, inside the lining.
  if (white) {
    fixtureBox(e, "paint", u, y1 - t - white / 2, 0.012 - REVEAL, w - 2 * t, white, 0.06, 0xf1efe8);
    fixtureBox(e, "paint", u0 + t + white / 2, y - white / 2, 0.012 - REVEAL, white, h - 2 * t - white, 0.05, 0xf1efe8);
  }
  fixtureBox(e, "timber", u, y0 - 0.02, 0.04, w + 0.14, 0.045, 0.1, WORN);
}

/**
 * Shutter folded back on the wall: upright boards with their gaps, cross-bars, one brace between two bars. `hinge`: side of its hinges, `rise`:
 * end where the brace is higher (1: greater u).
 */
function leafShutter(e, u0, u1, y0, y1, { hinge = -1, rise = 1, shade = WORN, bars = [0.1, 0.9], off = 0.035, seed = 0 } = {}) {
  const w = u1 - u0, h = y1 - y0, n = Math.max(3, Math.round(w / 0.11)), u = (u0 + u1) / 2, across = (t) => y0 + h * t, tone = (k) => color(shade).multiplyScalar(0.84 + 0.3 * noise(k * 5.3 + seed));
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", u0 + (w * (k + 0.5)) / n, (y0 + y1) / 2, off, w / n - 0.0025, h, 0.026, tone(k));
  for (const [k, t] of bars.entries()) {
    fixtureBox(e, "timber", u, across(t), off + 0.027, w - 0.02, 0.095, 0.026, tone(k + 20));
    fixtureBox(e, "iron", (hinge < 0 ? u0 : u1) + hinge * 0.012, across(t), off + 0.012, 0.045, 0.035, 0.05, BLACK);
    if (!k) continue;
    const a = across(bars[k - 1]) + 0.06, b = across(t) - 0.06, x = w / 2 - 0.05;
    beam("timber", e.at(u - x, rise > 0 ? a : b, off + 0.027), e.at(u + x, rise > 0 ? b : a, off + 0.027), 0.026, tone(k + 30), false, 0.085);
  }
  fixtureBox(e, "iron", hinge < 0 ? u1 - 0.09 : u0 + 0.09, across(0.42), off + 0.035, 0.022, 0.11, 0.018, BLACK);
}

/** Wrought scroll in a pane: a stem between two volutes. */
function scroll(e, u, y0, y1, s, d) {
  const points = [], r = 0.042, mid = (y0 + y1) / 2;
  for (const way of [1, -1]) {
    const cy = way > 0 ? y1 - r : y0 + r, turn = [];
    for (let i = 0; i <= 11; i++) { const a = (i / 11) * Math.PI * 2.4, q = r * (1 - 0.62 * (i / 11)); turn.push([u + s * way * (r - q * Math.cos(a)) - s * way * r * 0.5, cy + way * q * Math.sin(a)]); }
    points.push(...(way > 0 ? turn.reverse() : [[u - s * 0.012, mid], ...turn]));
  }
  for (let i = 1; i < points.length; i++) beam("iron", e.at(points[i - 1][0], points[i - 1][1], d), e.at(points[i][0], points[i][1], d), 0.0055, 0x9b958c);
}

/** Front door: two arched panes with their scrolls over two moulded panels, in a dark casing. */
function entranceDoor(e, u0, u1, y0, y1) {
  const { batches } = getBuildingContext(), OAK = wood(0xe8944e, 1.75), u = (u0 + u1) / 2, w = u1 - u0, h = y1 - y0, t = 0.06, a = u0 + t, b = u1 - t, stile = 0.115, inner = b - a - 2 * stile, low = y0 + 1.0, spring = y1 - t - 0.29, rise = 0.11, D = -0.02;
  setWindow(e, u, y0 + h / 2, w, h, 0, 0, [() => {
    for (const s of [-1, 1]) {
      fixtureBox(e, "timber", u + (s * (w - t)) / 2, y0 + h / 2, 0.04, t, h, 0.17, CASING);
      fixtureBox(e, "timber", s < 0 ? a + stile / 2 : b - stile / 2, y0 + (h - t) / 2, D, stile, h - t, 0.05, OAK);
    }
    fixtureBox(e, "timber", u, y1 - t / 2, 0.04, w - 2 * t, t, 0.17, CASING);
    fixtureBox(e, "glass", u, (low + y1) / 2 - 0.05, D - 0.012, inner, y1 - low - 0.15, 0.01, 0x8f9a8c);
    // Rail over the panes, its lower edge in a basket arch, and the bar between them.
    const arch = (x) => spring + rise * Math.sqrt(Math.max(0, 1 - ((x - u) / (inner / 2)) ** 2)), n = 12, top = y1 - t;
    for (let k = 0; k < n; k++) {
      const x0 = u - inner / 2 + (inner * k) / n, x1 = x0 + inner / n, front = D + 0.025, back = D - 0.012, out = [e.normal[0], 0, e.normal[1]];
      facing(batches.timber, [e.at(x0, arch(x0), front), e.at(x1, arch(x1), front), e.at(x1, top, front), e.at(x0, top, front)], out, color(OAK), [[x0 * 0.4, 0], [x1 * 0.4, 0], [x1 * 0.4, 0.08], [x0 * 0.4, 0.08]]);
      facing(batches.timber, [e.at(x0, arch(x0), back), e.at(x1, arch(x1), back), e.at(x1, arch(x1), front), e.at(x0, arch(x0), front)], [0, -1, 0], color(OAK));
    }
    fixtureBox(e, "timber", u, (low + spring + rise) / 2, D, 0.07, spring + rise - low, 0.045, OAK);
    fixtureBox(e, "timber", u, low - 0.06, D, inner, 0.13, 0.05, OAK);
    fixtureBox(e, "timber", u, y0 + 0.1, D, inner, 0.2, 0.05, OAK);
    fixtureBox(e, "timber", u, y0 + 0.565, D - 0.015, inner, 0.76, 0.02, color(OAK).multiplyScalar(0.72));
    fixtureBox(e, "timber", u, y0 + 0.565, D, 0.06, 0.74, 0.045, OAK);
    for (const s of [-1, 1]) {
      const c = u + s * (inner / 4 + 0.015), half = inner / 2 - 0.03;
      fixtureBox(e, "timber", c, y0 + 0.565, D - 0.002, half - 0.06, 0.64, 0.02, OAK);
      fixtureBox(e, "timber", c, y0 + 0.565, D + 0.008, half - 0.12, 0.56, 0.02, color(OAK).multiplyScalar(1.05));
      for (const q of [-1, 1]) scroll(e, c + q * 0.052, low + 0.05, arch(c) - 0.05, q, D + 0.004);
    }
    fixtureBox(e, "iron", a + 0.055, y0 + 1.02, D + 0.03, 0.04, 0.2, 0.012, 0x6d6353);
    fixtureBox(e, "iron", a + 0.1, y0 + 1.05, D + 0.065, 0.12, 0.018, 0.018, 0x6d6353);
    fixtureBox(e, "iron", u, y0 + 0.1, D + 0.03, w - 2 * t, 0.1, 0.012, 0x8d8f8e);
  }, null]);
  fixtureBox(e, "stone", u, y0 - 0.005, 0.1, w + 0.06, 0.03, 0.26, 0xb8b2a6);
}

/** Lantern of black iron: bracket on the wall, six tapering panes, a pointed hat. */
export function lantern(e, u, y) {
  const at = (r, k, h) => { const t = (k * Math.PI) / 3; return e.at(u + r * Math.cos(t), y + h, 0.19 + r * Math.sin(t)); };
  const { batches } = getBuildingContext(), centre = e.at(u, y, 0.19);
  fixtureBox(e, "iron", u, y + 0.02, 0.012, 0.07, 0.17, 0.02, BLACK);
  beam("iron", e.at(u, y - 0.03, 0.02), e.at(u, y - 0.12, 0.12), 0.01, BLACK, true);
  beam("iron", e.at(u, y - 0.12, 0.12), e.at(u, y - 0.15, 0.19), 0.01, BLACK, true);
  const ring = (batch, r0, h0, r1, h1, shade) => { for (let k = 0; k < 6; k++) { const q = [at(r0, k, h0), at(r0, k + 1, h0), at(r1, k + 1, h1), at(r1, k, h1)]; facing(batch, q, [q[0][0] + q[1][0] - 2 * centre[0], 0.02, q[0][2] + q[1][2] - 2 * centre[2]], color(shade)); } };
  ring(batches.paint, 0.05, -0.13, 0.082, 0.07, 0xd9c79a);
  ring(batches.iron, 0.02, -0.2, 0.056, -0.13, BLACK);
  ring(batches.iron, 0.108, 0.07, 0.05, 0.14, BLACK);
  ring(batches.iron, 0.05, 0.14, 0.006, 0.19, BLACK);
  for (let k = 0; k < 6; k++) { beam("iron", at(0.054, k, -0.13), at(0.086, k, 0.07), 0.008, BLACK); beam("iron", at(0.088, k, 0.068), at(0.088, k + 1, 0.068), 0.012, BLACK); }
  beam("iron", e.at(u, y + 0.18, 0.19), e.at(u, y + 0.235, 0.19), 0.008, BLACK, true);
}

/** `east`: wall of the entrance, u from the front corner; `wing`: south wall of the garage wing, u from the inner corner; its foot is below. */
export function addVillardEntrance(east, wing, spout) {
  linedWindow(east, 1.0, 2.29, 9.08, 10.14, { white: 0.045 });
  leafShutter(east, 0.42, 0.99, 9.12, 10.1, { hinge: 1, rise: 1, seed: 1 });
  leafShutter(east, 2.3, 2.85, 9.12, 10.1, { hinge: -1, rise: -1, seed: 2 });
  fixtureBox(east, "paint", 3.05, 10.385, 0.012, 0.155, 0.155, 0.02, 0xe9e7e0);
  for (let k = 0; k < 4; k++) fixtureBox(east, "paint", 3.05, 10.34 + k * 0.03, 0.025, 0.125, 0.012, 0.01, 0xcfcdc6);
  lantern(east, 3.64, 10.56);
  entranceDoor(east, 3.15, 4.11, 7.95, 10.155);
  leafShutter(east, 4.12, 4.95, 7.99, 10.1, { hinge: -1, rise: -1, bars: [0.06, 0.52, 0.94], seed: 3 });
  // Upstairs, over the footbridge: kept open, as the owner wants it.
  linedWindow(east, 1.41, 2.71, 11.6, 12.88, { boards: true });
  leafShutter(east, 0.79, 1.4, 11.64, 12.84, { hinge: 1, rise: 1, off: 0.06, seed: 7 });
  leafShutter(east, 2.72, 3.33, 11.64, 12.84, { hinge: -1, rise: -1, off: 0.06, seed: 8 });
  linedWindow(east, 4.71, 5.52, 10.68, 11.71, { leaves: 1, boards: true });
  leafShutter(east, 4.31, 4.7, 10.72, 11.69, { hinge: 1, rise: -1, shade: DARK, off: 0.06, seed: 4 });
  leafShutter(east, 5.53, 5.94, 10.72, 11.69, { hinge: -1, rise: 1, shade: DARK, off: 0.13, seed: 5 });
  downpipe([[spout, 4.83, 12.41], [spout, 4.85, 12.26], [6.4, 5.8, 11.8], [6.345, 5.85, 11.66]], 0xb9bfbe);
  linedWindow(wing, 0.246, 1.085, 8.81, 10.15, { leaves: 1, white: 0.05, sash: 0xf1efe8, plain: true, pane: 0xaab4ba });
  leafShutter(wing, 1.095, 1.9, 8.84, 10.11, { hinge: -1, rise: 1, seed: 6 });

  // Rendered wall under the threshold of the garage, from the wing to the concrete of the parking, and its ledge of slates.
  const { batches } = getBuildingContext(), from = EAST + wing.len, to = PARKING_WALL.from, V = 5.96, top = PARKING + 0.02;
  facadePanel(wing, "homePlaster", wing.len, to - EAST, 7.6, 7.6, top, top, color(0xfaf6ee));
  polygonSurface([[from - 0.02, V], [to, V], [to, V + 0.42], [from - 0.02, V + 0.42]].map((p) => homeAt(...p)), batches.aged, color(0xb9b6ae), () => top);
  const n = 7, w = (to - from) / n;
  for (let k = 0; k < n; k++) {
    const u0 = from + k * w + 0.003, u1 = u0 + w - 0.006, tone = color(0x5d6067).multiplyScalar(0.85 + 0.3 * noise(k * 4.7));
    facing(batches.slate, [p3(u0, V - 0.1, top - 0.03), p3(u1, V - 0.1, top - 0.03), p3(u1, V + 0.12, top + 0.055), p3(u0, V + 0.12, top + 0.055)], [0, 1, 0], tone);
    facing(batches.slate, [p3(u0, V - 0.1, top - 0.045), p3(u1, V - 0.1, top - 0.045), p3(u1, V - 0.1, top - 0.03), p3(u0, V - 0.1, top - 0.03)], [p3(0, -1, 0)[0] - p3(0, 0, 0)[0], 0, p3(0, -1, 0)[2] - p3(0, 0, 0)[2]], tone);
  }
}
