// Larch chalet at the bend of the D89B (BD TOPO 216583868), an old barn widened by a flat-roofed house: gravel roof with a high grey edge, lower
// zinc canopy over the terrace, floor carried by round concrete columns, square ones above, glass guards, white base. Roof of the barn from the IGN
// LiDAR (older than the works); plan of the rest from the PCRS; every height and opening from a photograph of December 2026 (1 pixel of residual)
// and four Street View panoramas solved with it (October 2024: cW2s4R, 74tMXR, ANC0ER, hrP3-g, about 5 cm); west side and hut of the garden checked at
// Christmas 2026 (photographs 123 to 125).
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { virageAt } from "../../world/virageYard.js";
import { letterBox, meterBox } from "../boxes.js";
import { getBuildingContext } from "../context.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { beam, box, facadePanel, fixtureBox, groundPolygon, plank, polygonSurface, profile, setWindow } from "../primitives.js";
import { snowStops, solarPanels } from "../roofFittings.js";
import { castSlab } from "../trough.js";
import { boarded, wood } from "./bendFarm.js";
import { addVirageYard } from "./virageYard.js";

const RENDER = 0xeeebe4, TILES = 0x50534f, BACKING = 0x4a2f1c, EDGE = 0x34414b, ZINC = 0x737e82, CONCRETE = 0xcac7bc, FLOOR = 0xc2beb4, PIPE = 0x9a9c98, GUTTER = 0x454e52, STEEL = 0x555d61;
const LARCH = color(0xdd9338).multiplyScalar(1.52), TRIM = color(0xdb9a54).multiplyScalar(1.75), JOINERY = color(0xc6824c).multiplyScalar(1.35), BARK = color(0xd08a48).multiplyScalar(1.4), DOOR = 0xa87350, PINE = color(0xc98f4a).multiplyScalar(1.3), SHUTTER = color(0x86604a).multiplyScalar(1.3);
/** Walls: west, end of the flat house and gable of the barn, east, north of the wing and of the barn, south. */
const WEST = -1.6, BARN = 1, EAST = 13.55, WING = -2.85, NORTH = -3.93, SOUTH = 8.55;
/** Levels: basement, terrace, slab under it, soffit of the flat roof, gravel and top of its edge, top of the canopy. */
const BASE = 59.7, DECK = 63.04, UNDER = 62.65, SOFFIT = 65.53, GRAVEL = 66, CROWN = 66.11, CANOPY = 65.81;
/** Porch: its two sides, its back, its ceiling. */
const PORCH = [0.98, 2.68], INNER = 12.3, LOW = 65.38;
const YAW = -Math.atan2(0.408, 0.913);

const roof = (v) => 67.74 - 0.462 * Math.abs(v), barn = (_u, v) => roof(v) - 0.12, flat = () => SOFFIT + 0.05;
const kit = houseKit(virageAt), point = (u, v, y) => { const [x, z] = virageAt(u, v); return [x, y, z]; }, plan = (points) => points.map(([u, v]) => virageAt(u, v));

/**
 * Opening at the back of a deep reveal lined with larch. `lights`: ends of the panes along the opening, from 0 to 1; `shutter`: roller shutter down;
 * `door`: to the floor; `bare`: nothing hung behind the pane.
 */
function opening(e, u, low, high, w, { lights = [0, 1], shutter = false, door = false, reveal = 0.16, trim = 0.05, boards = false, pane = 0x6a7a80, bare = false } = {}) {
  const y = (low + high) / 2, h = high - low, front = reveal + 0.01, step = boards ? front - 0.045 : front, foot = low + (door ? 0.02 : trim), inner = w - 2 * trim, tall = high - trim - foot, mid = foot + tall / 2;
  setWindow(e, u, y, w, h, 0, front, [() => {
    for (const s of [-1, 1]) fixtureBox(e, "timber", u + s * (w / 2 - trim / 2), y, step / 2 + 0.06, trim, h, step + 0.1, wood(TRIM, s + 2));
    for (const s of door ? [1] : [-1, 1]) fixtureBox(e, "timber", u, y + s * (h / 2 - trim / 2), step / 2 + 0.06, inner, trim, step + 0.1, wood(TRIM, s + 4));
    if (shutter) {
      const n = Math.round(tall / 0.06);
      for (let k = 0; k < n; k++) fixtureBox(e, "paint", u, foot + (tall * (k + 0.5)) / n, 0.05 + 0.006 * (k % 2), inner, tall / n - 0.006, 0.02, wood(SHUTTER, k));
      return;
    }
    if (bare) {
      const p = [[u - inner / 2, mid - tall / 2], [u + inner / 2, mid - tall / 2], [u + inner / 2, mid + tall / 2], [u - inner / 2, mid + tall / 2]].map(([t, h2]) => e.at(t, h2, 0.035)), uv = [[1.1, 0], [1.9, 0], [1.9, 0.8], [1.1, 0.8]];
      const turn = e.normal[0] * e.along[1] - e.normal[1] * e.along[0] < 0;
      getBuildingContext().batches.glass.quad(...(turn ? p : p.reverse()), color(pane), turn ? uv : uv.reverse());
    } else fixtureBox(e, "glass", u, mid, 0.02, inner, tall, 0.03, pane);
    for (let k = 1; k < lights.length; k++) {
      const [a, b] = [u - inner / 2 + lights[k - 1] * inner, u - inner / 2 + lights[k] * inner];
      for (const x of [a + 0.035, b - 0.035]) fixtureBox(e, "timber", x, mid, 0.045 + 0.012 * (k % 2), 0.07, tall, 0.05, JOINERY);
      for (const s of [-1, 1]) fixtureBox(e, "timber", (a + b) / 2, mid + s * (tall / 2 - 0.04), 0.045 + 0.012 * (k % 2), b - a - 0.14, 0.08, 0.05, JOINERY);
    }
  }, null]);
}
const around = (u, low, high, w) => [u - w / 2, u + w / 2, low, high];

/** Sectional door that looks like dark wood: three panes above, sections with two grooves each below. */
function garage(e, u, low, high, w) {
  const h = high - low, trim = 0.05, rows = 11, glazed = 0.4, tall = (h - trim - glazed) / rows, inner = w - 2 * trim, case_ = 0x5d3a28;
  setWindow(e, u, low + h / 2, w, h, 0, 0.14, [() => {
    for (const s of [-1, 1]) fixtureBox(e, "paint", u + s * (w / 2 - trim / 2), low + h / 2, 0.085, trim, h, 0.13, case_);
    fixtureBox(e, "paint", u, high - trim / 2, 0.085, inner, trim, 0.13, case_);
    for (let k = 0; k < rows; k++) fixtureBox(e, "timber", u, low + tall * (k + 0.5), 0.05, inner, tall - (k % 3 ? 0.006 : 0.012), 0.03, wood(DOOR, (k % 5) + 3));
    const y = high - trim - glazed / 2;
    fixtureBox(e, "paint", u, y, 0.02, inner, glazed, 0.02, 0x2b2a27);
    for (const s of [-1, 1]) fixtureBox(e, "paint", u, y + s * (glazed / 2 - 0.035), 0.05, inner, 0.07, 0.03, case_);
    for (const t of [-0.5, -1 / 6, 1 / 6, 0.5]) fixtureBox(e, "paint", u + t * (inner - 0.05), y, 0.05, 0.05, glazed - 0.14, 0.03, case_);
    for (const t of [-1 / 3, 0, 1 / 3]) fixtureBox(e, "glass", u + t * (inner - 0.05), y, 0.035, (inner - 0.05) / 3 - 0.05, glazed - 0.14, 0.012, 0x59605c);
  }, null]);
}

function walls() {
  const white = all([99, "plaster", RENDER]), upper = [99, "paint", BACKING], skin = all([DECK - 0.02, "plaster", RENDER], upper), boards = { width: 0.14, spread: 0.22, tight: true };
  // South: white base, long boards lying under the canopy, upright ones beyond.
  const joint = 4.1 - WEST, s = kit.wall([WEST, SOUTH], [EAST, SOUTH], -1, flat, [[joint, [[DECK - 0.02, "plaster", RENDER], [99, "timber", LARCH, true]]], [99, [[DECK - 0.02, "plaster", RENDER], upper]]], { foot: BASE - 0.5 }), u = (x) => x - WEST;
  const wide = [[u(1.35), u(3.1), 64.82, [0, 0.36, 1]], [u(5.05), u(7.4), 64.92, [0, 0.3, 1]], [u(9.33), u(11.68), 64.94, [0, 0.54, 1]]];
  boarded(s, joint, s.len - 0.01, () => DECK, () => SOFFIT, LARCH, { ...boards, seed: 3 }, wide.slice(1).map(([a, b, top]) => [a, b, DECK, top + 0.19]));
  for (const [k, [a, b, top, lights]] of wide.entries()) {
    opening(s, (a + b) / 2, DECK, top, b - a, { lights, door: true, boards: k > 0 });
    if (k) fixtureBox(s, "timber", (a + b) / 2, top + 0.095, 0.035, b - a, 0.17, 0.05, wood(TRIM, k));
  }
  opening(s, u(1.2), BASE + 0.02, 61.96, 1.64, { lights: [0, 0.5, 1], door: true, reveal: 0.26 });
  fixtureBox(s, "timber", u(1.36), 62.05, 0.03, 2, 0.16, 0.07, wood(TRIM, 5));
  opening(s, u(6.05), BASE + 0.02, 61.94, 1.4, { lights: [0, 0.5, 1], door: true, reveal: 0.26 });
  opening(s, u(10.8), 60.98, 61.94, 2.08, { reveal: 0.26 });

  // West: render, then the boards above the walkway.
  const w = kit.wall([WEST, WING], [WEST, 3.59], -1, flat, white), v = (t) => t - WING;
  opening(w, v(-1.76), 64.28, 65.24, 0.62, { shutter: true });
  opening(w, v(0.59), 64, 65.24, 1.34, { shutter: true });
  const b = kit.wall([WEST, 3.59], [WEST, SOUTH], -1, flat, skin, { foot: BASE - 0.5 }), t = (q) => q - 3.59;
  boarded(b, 0.01, b.len - 0.01, () => DECK, () => SOFFIT, LARCH, { ...boards, seed: 17 }, [around(t(5.52), 64.18, 65.16, 1.48)]);
  opening(b, t(5.52), 64.18, 65.16, 1.48, { boards: true, pane: 0x39424a, bare: true });
  opening(b, t(5.4), 61.33, 62.36, 1.26, { shutter: true });
  fixtureBox(b, "paint", t(4.17), 64.87, 0.05, 0.14, 0.14, 0.05, 0xd8d6cd);

  // Wing and back of the barn along the road: render as far as the boards.
  kit.wall([WEST, WING], [BARN, WING], 1, flat, white);
  kit.wall([BARN, NORTH], [BARN, WING], -1, barn, white);
  const n = kit.wall([BARN, NORTH], [EAST, NORTH], 1, barn, [[1.2, [[99, "plaster", RENDER]]], [99, [[63.2, "aged", 0x6c6a64], upper]]]);
  boarded(n, 1.2, n.len - 0.01, () => 63.2, () => barn(0, NORTH) + 0.05, LARCH, { ...boards, width: 0.075, seed: 29 });
  letterBox(n, 12.1 - BARN, 64.31, 0.03, { wide: 0.36, high: 0.3, deep: 0.12, shade: 0x2f3230 });
  // Its west gable above the gravel.
  const g = kit.wall([BARN, WING], [BARN, 3.3], -1, barn, all(upper), { foot: GRAVEL - 0.05, ridge: 0 });
  boarded(g, 0.01, g.len - 0.01, () => GRAVEL + 0.02, (q) => barn(0, WING + q) + 0.05, LARCH, { ...boards, seed: 41 }, [around(v(-0.03), 66.3, 67.14, 0.74)]);
  opening(g, v(-0.03), 66.3, 67.14, 0.74, { boards: true, reveal: 0.1, pane: 0x39424a, bare: true });
  east(boards, upper, skin);
}

/** East gable on the court: garage, porch cut in the corner, flat house. */
function east(boards, upper, skin) {
  const high = (from) => (q) => barn(0, from + q) + 0.05, belt = [65.17, LOW];
  const a = kit.wall([EAST, NORTH], [EAST, PORCH[0]], 1, barn, all(upper), { foot: BASE + 3, ridge: 0 }), v = (t) => t - NORTH;
  boarded(a, 0.01, a.len - 0.01, () => DECK - 0.02, () => belt[0], BARK, { ...boards, seed: 53 }, [around(v(-1.39), DECK - 0.02, belt[0], 2.87)]);
  boarded(a, 0.01, a.len - 0.01, () => belt[1], high(NORTH), BARK, { ...boards, seed: 59 }, [around(v(0.02), 65.92, 66.72, 0.6)]);
  for (const [from, to, k] of [[0.01, a.len * 0.42, 1], [a.len * 0.42 + 0.004, a.len - 0.01, 3]]) fixtureBox(a, "timber", (from + to) / 2, (belt[0] + belt[1]) / 2, 0.022, to - from, belt[1] - belt[0] - 0.008, 0.035, wood(BARK, k));
  garage(a, v(-1.39), DECK - 0.02, belt[0], 2.87);
  opening(a, v(0.02), 65.92, 66.72, 0.6, { boards: true, reveal: 0.1 });
  fixtureBox(a, "paint", v(-0.4), 65.66, 0.06, 0.26, 0.07, 0.06, 0x3c4040);

  const over = kit.wall([EAST, PORCH[0]], [EAST, PORCH[1]], 1, barn, all(upper), { foot: LOW });
  boarded(over, 0, over.len, () => LOW, high(PORCH[0]), BARK, { ...boards, seed: 61 });
  const side = kit.wall([EAST, PORCH[1]], [EAST, 3.35], 1, barn, skin, { foot: BASE - 0.5 }), c = kit.wall([EAST, 3.35], [EAST, SOUTH], 1, flat, skin, { foot: BASE - 0.5 }), s = (t) => t - 3.35;
  boarded(side, 0.01, side.len, () => DECK, (q) => Math.min(high(PORCH[1])(q), SOFFIT), BARK, { ...boards, seed: 67 });
  boarded(c, 0, c.len - 0.01, () => DECK, () => SOFFIT, LARCH, { ...boards, seed: 71 }, [[s(4.21) - 0.47, s(4.21) + 0.47, 64.06, 65.14]]);
  opening(c, s(4.21), 64.12, 65, 0.68, { boards: true, pane: 0x3a413f });
  fixtureBox(c, "timber", s(4.21), 65.07, 0.035, 0.94, 0.13, 0.05, wood(TRIM, 3));
  for (const k of [-1, 1]) fixtureBox(c, "timber", s(4.21) + k * 0.403, 64.56, 0.028, 0.125, 0.87, 0.036, wood(TRIM, k + 4));
  fixtureBox(c, "timber", s(4.21), 64.09, 0.035, 0.94, 0.05, 0.06, wood(TRIM, 6));
  garage(c, s(6.62), BASE - 0.06, 62.05, 3.2);
  beam("paint", point(EAST + 0.12, 3.14, SOFFIT), point(EAST + 0.12, 3.14, DECK - 0.1), 0.045, GUTTER, true);

  // Twin meter boxes at the corner, number of the house in black figures.
  for (const k of [0, 1]) meterBox(a, v(-3.79 + 0.235 * k), 63.43, { wide: 0.222, high: 0.6, deep: 0.2, back: 0.04, shade: 0xc9c8bf });
  const digit = (t, y, w, h) => fixtureBox(a, "paint", v(-3.74 + t), 64.58 + y, 0.055, w, h, 0.012, 0x26282a);
  digit(0.05, 0, 0.018, 0.13);
  for (const [t, y, w, h] of [[-0.018, 0, 0.018, 0.13], [-0.055, 0.056, 0.056, 0.018], [-0.055, 0, 0.056, 0.018], [-0.055, -0.056, 0.056, 0.018], [-0.074, -0.028, 0.018, 0.038]]) digit(t, y, w, h);

  // Porch: boards lying on its south side, render round the door at its back.
  const { batches } = getBuildingContext(), top = () => LOW, floor = { foot: DECK - 0.4 };
  kit.wall([INNER, PORCH[1]], [EAST, PORCH[1]], 1, () => LOW + 0.05, all([99, "timber", BARK, true]), floor);
  kit.wall([INNER, PORCH[0]], [EAST, PORCH[0]], -1, () => LOW + 0.05, all([99, "timber", BARK, true]), floor);
  const back = kit.wall([INNER, PORCH[0]], [INNER, PORCH[1]], 1, () => LOW + 0.05, all([99, "plaster", RENDER]), floor);
  polygonSurface(plan([[INNER, PORCH[0]], [EAST, PORCH[0]], [EAST, PORCH[1]], [INNER, PORCH[1]]]), batches.timber, LARCH, top, true);
  castSlab(point, [[EAST + 0.02, PORCH[1]], [EAST + 0.02, PORCH[0]], [INNER, PORCH[0]], [INNER, PORCH[1]]], () => DECK, DECK - 0.4, 0xa9a59c, 1);
  const door = 1.84 - PORCH[0], [low, head] = [DECK + 0.01, 64.98];
  setWindow(back, door, (low + head) / 2, 1.18, head - low, 0, 0.1, [() => {
    for (const x of [-0.56, 0.56]) fixtureBox(back, "timber", door + x, (low + head) / 2, 0.08, 0.06, head - low, 0.12, TRIM);
    fixtureBox(back, "timber", door, head - 0.03, 0.08, 1.06, 0.06, 0.12, TRIM);
    // Leaf of lying boards, its narrow pane on the north side, long handle plate on the other.
    const foot = low + 0.01, tall = head - 0.06 - foot, n = 13, pane = [door - 0.36, door - 0.17], glass = [foot + 0.16, foot + tall - 0.17];
    for (let k = 0; k < n; k++) {
      const [a, b] = [foot + (tall * k) / n, foot + (tall * (k + 1)) / n - 0.004];
      const lay = (from, to, y0, y1) => y1 - y0 > 0.005 && fixtureBox(back, "timber", (from + to) / 2, (y0 + y1) / 2, 0.05, to - from, y1 - y0, 0.05, wood(PINE, k));
      lay(pane[1], door + 0.53, a, b);
      lay(door - 0.53, pane[0], a, b);
      lay(...pane, a, Math.min(b, glass[0]));
      lay(...pane, Math.max(a, glass[1]), b);
    }
    fixtureBox(back, "glass", (pane[0] + pane[1]) / 2, (glass[0] + glass[1]) / 2, 0.045, pane[1] - pane[0], glass[1] - glass[0], 0.03, 0xa9987a);
    for (const x of pane) fixtureBox(back, "timber", x, (glass[0] + glass[1]) / 2, 0.075, 0.016, glass[1] - glass[0], 0.02, 0x4a3524);
    fixtureBox(back, "iron", door + 0.44, low + 1.02, 0.079, 0.04, 0.26, 0.008, 0xb9b6ac);
    fixtureBox(back, "iron", door + 0.38, low + 1.06, 0.115, 0.13, 0.02, 0.02, 0xb9b6ac);
  }, null]);
}

/** Vertical band along the open line `ring` in (u, v), outside on the right hand of the way, one sheet for each length. */
function band(ring, low, high, shade, closed = true) {
  const { paint } = getBuildingContext().batches;
  for (let k = 0; k < ring.length - (closed ? 0 : 1); k++) {
    const [p, q] = [ring[k], ring[(k + 1) % ring.length]], long = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(long / 1.9));
    for (let i = 0; i < n; i++) {
      const [a, b] = [i / n + (i ? 0.004 / long : 0), (i + 1) / n - (i < n - 1 ? 0.004 / long : 0)], at = (t, y) => point(mix(p[0], q[0], t), mix(p[1], q[1], t), y);
      paint.quad(at(a, low), at(b, low), at(b, high), at(a, high), wood(shade, i * 3 + k), [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
  }
}

/** Gravel roof with its raised edge; canopy of zinc sheets with its roof light, a step lower. */
function flatRoofs() {
  const { batches } = getBuildingContext(), face = (points, batch, shade, y, down = false) => polygonSurface(plan(points), batches[batch] ?? batches.plaster, color(shade), () => y, down);
  const [W, E, S, R] = [-2.4, 14.33, 9.6, 0.14], notch = [[5.02, S], [3.95, SOUTH + 0.05]];
  const outer = [[W, -3.35], [W, notch[1][1]], notch[1], notch[0], [E, S], [E, 2.8], [EAST, 2.8]], inner = [[W + R, -3.35 + R], [W + R, notch[1][1] - R], [notch[1][0] + 0.06, notch[1][1] - R], [notch[0][0] + 0.06, S - R], [E - R, S - R], [E - R, 3.42], [BARN, 3.42], [BARN, -3.35 + R]];
  band([[BARN, -3.35], ...outer], SOFFIT - 0.01, CROWN, EDGE, false);
  const rim = [[BARN, -3.35], ...outer.slice(0, 6), [E, 3.42]], lip = [inner[7], ...inner.slice(0, 6)];
  for (let k = 1; k < lip.length; k++) face([rim[k - 1], rim[k], lip[k], lip[k - 1]], "paint", EDGE, CROWN);
  band(lip.slice().reverse(), GRAVEL - 0.02, CROWN, EDGE, false);
  face(inner, "washedGravel", 0xe9e4da, GRAVEL);
  // Soffits beyond the walls.
  for (const strip of [[[W, -3.35], [BARN, -3.35], [BARN, WING], [W, WING]], [[W, WING], [WEST, WING], [WEST, SOUTH], [W, SOUTH]], [[4.03, SOUTH], [EAST, SOUTH], [EAST, S], [5.02, S]], [[EAST, 2.8], [E, 2.8], [E, S], [EAST, S]]]) face(strip, "plaster", RENDER, SOFFIT, true);

  const [w, e, s, n] = [-2.42, 5.05, 12.42, SOUTH], light = [0.5, 2.2, 9, 10.7];
  band([[w, n + 0.05], [w, s], [e, s], [e, S]], SOFFIT - 0.01, CANOPY, EDGE, false);
  face([[w, n + 0.05], [3.95, n + 0.05], [5.02, S], [e, S], [e, s], [w, s]], "zinc", ZINC, CANOPY);
  for (const v of [9.65, 10.62, 11.55]) plank("paint", point(w + 0.02, v, CANOPY + 0.015), point(e - 0.02, v, CANOPY + 0.015), 0.03, 0.03, ZINC);
  // Underside in four pieces round the well of the roof light.
  for (const [a, b, c, d] of [[w, light[0], n, s], [light[1], e, n, s], [light[0], light[1], n, light[2]], [light[0], light[1], light[3], s]]) face([[a, c], [b, c], [b, d], [a, d]], "plaster", RENDER, SOFFIT, true);
  const well = [[light[0], light[2]], [light[1], light[2]], [light[1], light[3]], [light[0], light[3]]];
  band(well, SOFFIT, CANOPY + 0.2, 0xe6e6e2);
  face(well, "paint", 0xf2f3f1, CANOPY + 0.2);
  // Its diffuser seen from the terrace, bright with the sky above.
  polygonSurface(plan(well), batches.paint, color(0xeef2f4).multiplyScalar(2.6), () => SOFFIT + 0.16, true);
  for (const [u, v] of [[-1.2, 10.4], [1.35, 11.4], [3.3, 10.4]]) beam("paint", point(u, v, SOFFIT), point(u, v, SOFFIT - 0.13), 0.05, 0x2b2d2d, true);
}

/** Floor of the terrace and of the walkway round the house, its columns, its beams, its panes of glass. */
function terrace() {
  const { batches } = getBuildingContext(), [w, e, s, north, court] = [-2.64, 14.42, 12.4, 3.56, 4.25];
  const top = [[w, north], [w, s], [e, s], [e, court], [EAST, court], [EAST, SOUTH], [WEST, SOUTH], [WEST, north]];
  polygonSurface(plan(top), batches.plaster, color(FLOOR), () => DECK);
  polygonSurface(plan(top), batches.plaster, color(RENDER), () => UNDER, true);
  band([[WEST, north], [w, north], [w, s], [e, s], [e, court]], UNDER - 0.01, DECK + 0.01, EDGE, false);
  for (const u of [-1.6, 4.05, 8.45, 12.78]) {
    const [x, z] = virageAt(u, 11.9), foot = ground(x, z) - 0.3, [bx, bz] = virageAt(u, (SOUTH + 11.86) / 2);
    profile(x, foot, z, [[0.155, 0], [0.155, UNDER - foot]], 0, "plaster", CONCRETE, 24);
    box("plaster", bx, UNDER - 0.2, bz, 0.44, 0.4, 11.86 - SOUTH, YAW, RENDER);
  }
  for (const u of [-1.6, 4.1]) { const [x, z] = virageAt(u, 11.9); box("plaster", x, (DECK + SOFFIT) / 2, z, 0.33, SOFFIT - DECK, 0.33, YAW, CONCRETE); }

  const run = (a, b, orient, joints) => {
    const g = kit.side(a, b, orient), rail = DECK + 0.93;
    fixtureBox(g, "paint", g.len / 2, rail, 0, g.len + 0.04, 0.03, 0.05, STEEL);
    for (let k = 1; k < joints.length; k++) fixtureBox(g, "balustradeGlass", (joints[k - 1] + joints[k]) / 2, DECK + 0.5, 0, joints[k] - joints[k - 1] - 0.02, 0.82, 0.014, 0x5c4038);
    for (const [k, t] of joints.entries()) fixtureBox(g, "paint", t, DECK + 0.45, -0.02, k % 2 ? 0.012 : 0.04, 0.93, 0.045, STEEL);
  };
  const [gw, ge, gs] = [w + 0.06, e - 0.06, s - 0.08], even = (len, n) => Array.from({ length: n + 1 }, (_, k) => mix(0.02, len - 0.02, k / n));
  run([gw, gs], [ge, gs], -1, [0.02, 1.4, 2.75, 4.05, 5.4, 7, 8.43, 9.86, 11.27, 12.74, 14.15, 15.58, ge - gw - 0.02]);
  run([gw, north + 0.05], [gw, gs - 0.03], -1, even(gs - 0.08 - north, 6));
  run([ge, 4.3], [ge, gs - 0.03], 1, even(gs - 0.03 - 4.3, 6));
  // End of the retaining wall of the court under the walkway, whose way in stays open.
  kit.wall([EAST, 4.2], [e + 0.1, 4.2], -1, () => UNDER + 0.06, all([99, "masonry", 0xd9d6cc]), { foot: BASE - 0.3 });
  // Steel gate at the head of the stair.
  const gate = kit.side([w + 0.06, north + 0.03], [WEST - 0.03, north + 0.03], 1), bars = 7;
  for (const h of [0.08, 1.12]) fixtureBox(gate, "paint", gate.len / 2, DECK + h, 0, gate.len, 0.05, 0.04, EDGE);
  for (let k = 0; k <= bars; k++) fixtureBox(gate, "paint", mix(0.03, gate.len - 0.03, k / bars), DECK + 0.6, 0, k % bars ? 0.075 : 0.05, k % bars ? 1 : 1.2, k % bars ? 0.02 : 0.05, EDGE);
  // Open stair up to the walkway, along the west wall.
  const [head, foot] = [[DECK, north], [ground(...virageAt(-2.05, 1.9)) + 0.02, 1.9]], steps = 8, at = (t, y = 0, u = -2.1) => point(u, mix(head[1], foot[1], t), mix(head[0], foot[0], t) + y);
  for (let k = 1; k < steps; k++) { const [a, b, c] = at(k / steps); box("timber", a, b, c, 0.72, 0.045, 0.24, YAW, wood(0xaaa59b, k)); }
  for (const u of [-2.49, -1.71]) plank("timber", at(0, -0.12, u), at(1, -0.02, u), 0.05, 0.22, 0xa19c92);
}

function barnRoof() {
  const along = (x, z) => 0.913 * (x - 130.68) + 0.408 * (z - 15), across = (x, z) => 0.913 * (z - 15) - 0.408 * (x - 130.68), on = (x, z) => roof(across(x, z)), [N, S, W, E] = [-4.2, 3.4, 0.1, 14.65];
  roofing([[plan([[W, N], [W, 0], [E, 0], [E, N]]), on, "tiles", TILES], [plan([[W, 0], [W, S], [E, S], [E, 0]]), on, "tiles", TILES]], ([x, , z]) => [along(x, z) / 1.6, across(x, z) / 1.6], { fascia: 0x4d575b, timber: 0xb9824f, gutters: 0x8f918c, skip: (a, b) => across(...a) > 3 && across(...b) > 3 });
  snowStops((u, v, y) => point(u, v, y), (v) => roof(v), 0, [W + 0.1, E - 0.1], [-3.75, -3.1, -2.4, -1.7, 1.7, 2.4, 3.05]);
  for (const u of [W, E]) for (const v of [N, S]) plank("paint", point(u + (u > 5 ? 0.02 : -0.02), v, roof(v) - 0.05), point(u + (u > 5 ? 0.02 : -0.02), 0, roof(0) - 0.05), 0.03, 0.2, 0x4d575b);
  for (let k = 0; k < 24; k++) { const t = (q) => point(mix(W, E, q / 24), 0, roof(0) + 0.025); beam("tiles", t(k), t(k + 1), 0.09, wood(0x4d504d, k), true); }
  // Purlins under both verges.
  for (const v of [-3.7, -1.85, 0, 1.75, 3.15]) {
    beam("timber", point(EAST - 0.1, v, roof(v) - 0.29), point(E - 0.12, v, roof(v) - 0.29), 0.17, wood(TRIM, Math.round(v + 9)), false, 0.22);
    if (v < 3) beam("timber", point(BARN + 0.1, v, roof(v) - 0.29), point(W + 0.12, v, roof(v) - 0.29), 0.17, wood(TRIM, Math.round(v + 9)), false, 0.22);
  }
  const [x, z] = virageAt(1.7, 2.45), stack = 68.1;
  box("plaster", x, (66.2 + stack) / 2, z, 0.56, stack - 66.2, 0.56, YAW, 0x5a6462);
  box("paint", x, stack + 0.03, z, 0.72, 0.06, 0.72, YAW, 0x9a9a92);
  for (const a of [-0.22, 0.22]) for (const b of [-0.22, 0.22]) { const [px, pz] = virageAt(1.7 + a, 2.45 + b); box("paint", px, stack + 0.13, pz, 0.1, 0.14, 0.1, YAW, 0x5a6462); }
  box("paint", x, stack + 0.23, z, 0.72, 0.06, 0.72, YAW, 0x9a9a92);
}

/** Row of solar panels on their frames across the gravel, turned full south; rain pipes. */
function fittings() {
  const [a, b] = [[1.15, 7.4], [11.35, 5.65]], long = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / long, (b[1] - a[1]) / long], back = [along[1], -along[0]], count = 10, wide = long / count, [rise, run] = [1.02, 0.6];
  const at = (t, d, y) => point(a[0] + along[0] * t + back[0] * d, a[1] + along[1] * t + back[1] * d, y), foot = GRAVEL + 0.18, slope = Math.hypot(rise, run);
  solarPanels((u, v, lift) => { const k = 1 - v / slope; return at(u, run * k - (lift * rise) / slope, foot + rise * k + (lift * run) / slope); }, count, 1, [wide, slope], { cell: 0x34525c });
  // Their backs: one bright sheet, thickness of the panels before it.
  const rear = (t, q) => at(t, run * q + (0.045 * rise) / slope, foot + rise * q - (0.045 * run) / slope), { batches } = getBuildingContext();
  for (let k = 0; k < count; k++) batches.paint.quad(rear(wide * (k + 1) - 0.01, 0), rear(wide * k + 0.01, 0), rear(wide * k + 0.01, 1), rear(wide * (k + 1) - 0.01, 1), color(0xb4bcc0).multiplyScalar(2.1 + 0.12 * (k % 3)));
  for (let k = 0; k <= 5; k++) {
    const t = (long * k) / 5;
    beam("paint", at(t, 0, GRAVEL), at(t, 0, foot + 0.02), 0.034, 0xb9bdbb);
    beam("paint", at(t, 0, GRAVEL + 0.04), at(t, 1.15, GRAVEL + 0.04), 0.034, 0xb9bdbb);
    beam("paint", at(t, 1.12, GRAVEL + 0.04), at(t, run + 0.02, foot + rise - 0.06), 0.034, 0xb9bdbb);
    beam("paint", at(t, 0.55, GRAVEL + 0.04), at(t, run + 0.02, foot + rise - 0.06), 0.026, 0xb9bdbb);
  }
  for (const v of [-2.72, 2.8]) {
    const [x, z] = virageAt(WEST - 0.09, v);
    beam("paint", [x, SOFFIT, z], [x, ground(x, z) - 0.05, z], 0.05, PIPE, true);
  }
  const [x, z] = virageAt(BARN - 0.08, -3.5), way = [point(0.16, -4.24, 65.66), point(0.3, -4.1, 65.42), point(BARN - 0.08, -3.55, 65.2), [x, 65.02, z], [x, ground(x, z) - 0.05, z]];
  for (let k = 1; k < way.length; k++) beam("paint", way[k - 1], way[k], 0.05, PIPE, true);
  beam("paint", point(12.85, SOUTH + 0.08, UNDER), point(12.85, SOUTH + 0.08, BASE - 0.05), 0.045, color(0xb06a40), true);
}

/** Hot tub under its padded cover: ribbed skirt. */
function hotTub() {
  // Band of white pebbles at the foot of the west wall, square of decking under the terrace.
  const { batches } = getBuildingContext(), v0 = -2.6, count = 16;
  for (let k = 0; k < count; k++) { const [a, b] = [mix(v0, SOUTH, k / count), mix(v0, SOUTH, (k + 1) / count)]; groundPolygon(plan([[WEST - 0.5, a], [WEST, a], [WEST, b], [WEST - 0.5, b]]), batches.washedGravel, color(0xcfcbc2), 0.03, 0.3); }
  for (let k = 0; k < 14; k++) { const [x, z] = virageAt(-0.75, 9 + k * 0.135); box("timber", x, BASE + 0.07, z, 1.9, 0.09, 0.128, YAW, wood(PINE, k)); }
  const [from, to, back, front, low, high] = [6.15, 8.5, 12.7, 14.75, BASE - 0.03, 60.72], shade = 0x9a9383;
  for (const [a, b, orient] of [[[from, front], [to, front], -1], [[from, back], [to, back], 1], [[from, back], [from, front], -1], [[to, back], [to, front], 1]]) {
    const e = kit.side(a, b, orient), n = Math.round(e.len / 0.075);
    facadePanel(e, "paint", 0, e.len, low, low, high, high, color(shade).multiplyScalar(0.62));
    for (let k = 0; k < n; k++) fixtureBox(e, "paint", (e.len * (k + 0.5)) / n, (low + high) / 2 + 0.01, 0.012, e.len / n - 0.014, high - low - 0.06, 0.03, wood(shade, k));
  }
  const [x, z] = virageAt((from + to) / 2, (back + front) / 2);
  box("paint", x, high + 0.05, z, to - from + 0.1, 0.1, front - back + 0.1, YAW, 0xa7a08f);
}

export function addVirageChalet() {
  walls();
  terrace();
  flatRoofs();
  barnRoof();
  fittings();
  hotTub();
  addVirageYard();
}
