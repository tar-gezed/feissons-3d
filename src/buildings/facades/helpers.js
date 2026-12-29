import { color, mix } from "../../core/utils.js";
import { beam, bottomTri, box, chimneyHead, facadePanel, faceToward, fixtureBox, setDoor, topTri, windowFrame } from "../primitives.js";
import { getBuildingContext } from "../context.js";

export function face(site, x, z) {
  return faceToward(site, [x, z]);
}

export function facadeWindow(e, f, y, w, h, wood = 0x715343, shutters = false) {
  windowFrame(e, e.len * f, y, w, h, wood, shutters);
}

/** Leaf of slats slanting in their frame, a rail across the middle; `louvres` "upper": a panel below it. */
function louvredLeaf(e, c, y, w, h, off, shade, louvres) {
  const bar = 0.065, inner = w - 2 * bar, d = 0.05 + off;
  for (const s of [-1, 1]) {
    fixtureBox(e, "timber", c + (s * (w - bar - 0.012)) / 2, y, d, bar, h, 0.045, shade);
    if (s < 0 && louvres === "upper") {
      fixtureBox(e, "timber", c, y - h / 4, d - 0.008, inner, h / 2 - bar, 0.022, color(shade).multiplyScalar(0.92));
      continue;
    }
    const middle = y + (s * h) / 4, n = Math.max(3, Math.round((h / 2 - bar) / 0.062)), pitch = (h / 2 - bar) / n;
    for (let k = 0; k < n; k++) {
      const at = middle + (k - (n - 1) / 2) * pitch;
      beam("timber", e.at(c - inner / 2, at, d), e.at(c + inner / 2, at, d), 0.034, color(shade).multiplyScalar(0.88 + 0.16 * (((k * 7) % 5) / 4)), false, pitch * 0.8);
    }
  }
  for (const v of [-0.5, 0, 0.5]) fixtureBox(e, "timber", c, y + v * (h - bar), d, inner, bar, 0.045, shade);
}

/** Plank shutters closed over a window, on their battens; a timber lintel and a sill if asked; `off` in front of the wall. */
export function closedShutters(e, u, y, w, h, shade, { leaves = 2, lintel = null, sill = null, panels = false, louvres = false, off = 0 } = {}) {
  const leaf = w / leaves;
  for (let i = 0; i < leaves; i++) {
    const c = u - w / 2 + leaf * (i + 0.5);
    if (louvres) {
      louvredLeaf(e, c, y, leaf, h, off, shade, louvres);
      continue;
    }
    if (panels) {
      fixtureBox(e, "paint", c, y, 0.045, leaf - 0.02, h, 0.05, shade);
      for (const v of [-0.48, -0.17, 0.17, 0.48]) fixtureBox(e, "paint", c, y + h * v * 0.98, 0.085, leaf - 0.02, 0.07, 0.035, shade);
      for (const s of [-1, 1]) fixtureBox(e, "paint", c + s * (leaf / 2 - 0.045), y, 0.085, 0.07, h, 0.035, shade);
      continue;
    }
    const n = Math.max(2, Math.round(leaf / 0.13));
    for (let k = 0; k < n; k++) {
      // Tongued boards: every other one 5 mm back, its edges behind its neighbours, no daylight between them.
      const back = k % 2;
      fixtureBox(e, "timber", c - leaf / 2 + (leaf * (k + 0.5)) / n, y, 0.05 + off - 0.005 * back, leaf / n + (back && k < n - 1 ? 0.004 : -0.002), h - 0.004 * back, 0.05, color(shade).multiplyScalar(0.9 + 0.2 * (((k * 7 + i * 3) % 5) / 4)));
    }
    for (const v of [-0.33, 0.33]) fixtureBox(e, "timber", c, y + h * v, 0.09 + off, leaf - 0.05, 0.08, 0.03, shade);
  }
  if (lintel != null) fixtureBox(e, "timber", u, y + h / 2 + 0.08, 0.07, w + 0.35, 0.15, 0.13, lintel);
  if (sill != null) fixtureBox(e, "plaster", u, y - h / 2 - 0.05, 0.08, w + 0.2, 0.09, 0.2, sill);
}

/**
 * Leaves of the window from `a` to `b`, folded back on the wall. Closed, they cover it exactly: every leaf has the height of
 * the window and an equal share of its width. `sides`: "both", "left" or "right"; `fold`: leaves folded on each other per side; `off`: thickness of the boards they lie on.
 */
export function openShutters(e, a, b, foot, top, shade, { sides = "both", fold = 1, gap = 0.02, louvres = false, panels = false, off = 0 } = {}) {
  const both = sides === "both", leaf = (b - a) / (fold * (both ? 2 : 1));
  for (const s of both ? [-1, 1] : [sides === "left" ? -1 : 1]) {
    const c = (s < 0 ? a : b) + s * (gap + leaf / 2);
    for (let k = 0; k < fold; k++) closedShutters(e, c, (foot + top) / 2, leaf, top - foot, shade, { leaves: 1, off: off + 0.085 * k, louvres, panels });
  }
}

/** The same for a window drawn by openGlazing at (u, y), `w` by `h` of glass: the leaves cover its frame and stop over its sill. */
export function glazedShutters(e, u, y, w, h, shade, options) {
  const half = w / 2 + 0.063;
  openShutters(e, u - half, u + half, y - h / 2 - 0.015, y + h / 2 + 0.063, shade, options);
}

/** Old barn cladding, plank by plank: grey-brown tones, uneven widths and ends, dark gaps. `low` and `high` take u. `tight`: new boards,
 * tongued and grooved, all of one width with their ends in line. */
export function boardWall(e, from, to, low, high, shade, { width = 0.2, depth = 0.03, seed = 0, spread = 0.5, back = 0x2c251f, tight = false } = {}) {
  const n = Math.max(1, Math.round((to - from) / width));
  const pitch = (to - from) / n;
  for (let k = 0; k < n; k++) {
    const u = from + pitch * (k + 0.5), i = k + seed;
    const a = low(u) - (tight ? 0 : (((i * 7 + 3) % 5) / 4 - 0.5) * 0.05), b = high(u);
    if (b - a < 0.05) continue;
    const tone = color(shade).multiplyScalar(1 - spread / 2 + spread * (((i * 11 + 2) % 7) / 6));
    fixtureBox(e, "timber", u, (a + b) / 2, depth + (tight ? (i % 2) * 0.002 : (i % 3) * 0.008), tight ? pitch - 0.005 : pitch * (0.86 + 0.1 * (((i * 5) % 4) / 3)), b - a, 0.028, tone);
  }
  if (back != null) facadePanel(e, "paint", from, to, low(from), low(to), high(from), high(to), color(back), depth - 0.018);
}

/** Crossed laths in a frame, between two distances along the wall `e` and two levels, `d` in front of it. */
export function lattice(e, from, to, low, high, d, shade, step = 0.17) {
  const tone = color(shade), wide = to - from, tall = high - low;
  for (const y of [low, high]) fixtureBox(e, "timber", (from + to) / 2, y, d, wide, 0.06, 0.05, tone);
  for (const u of [from, to]) fixtureBox(e, "timber", u, (low + high) / 2, d, 0.05, tall, 0.05, tone);
  for (const s of [1, -1]) {
    for (let k = step * 0.5; k < wide + tall; k += step) {
      const [a, b] = [Math.max(0, k - tall), Math.min(wide, k)], x = (t) => (s > 0 ? from + t : to - t);
      beam("timber", e.at(x(a), low + k - a, d + s * 0.008), e.at(x(b), low + k - b, d + s * 0.008), 0.028, tone, false, 0.012);
    }
  }
}

/** Guard of upright planks nailed on two rails under a flat handrail, `d` in front of the wall; `planks`: tone of planks bleached by the sun. */
export function plankGuard(e, u0, u1, floor, d, shade, { height = 1.03, width = 0.105, pitch = 0.165, seed = 0, planks = null } = {}) {
  const middle = (u0 + u1) / 2, span = u1 - u0;
  for (const h of [0.2, 0.83 * height]) fixtureBox(e, "timber", middle, floor + h, d - 0.04, span, 0.07, 0.05, shade);
  fixtureBox(e, "timber", middle, floor + height, d - 0.02, span + 0.04, 0.05, 0.12, shade);
  const n = Math.max(1, Math.round(span / pitch));
  for (let i = 0; i < n; i++) {
    const tone = planks ? color(planks).multiplyScalar(0.92 + 0.12 * (((i * 7 + seed) % 5) / 4)) : color(shade).multiplyScalar(0.8 + 0.34 * (((i * 7 + seed) % 5) / 4));
    fixtureBox(e, planks ? "freshTimber" : "timber", u0 + (span * (i + 0.5)) / n, floor + height / 2 + 0.01, d, width, height - 0.1, 0.025, tone);
  }
}

/**
 * Gallery of the old chalets: deck boards on joists, guard of uneven planks nailed outside two rails and hanging
 * below the deck, carved corbels on the wall. `shades` are the tones of the planks, `y` the level of the deck.
 */
export function plankBalcony(e, center, y, span, depth, shades, { frame = 0x6f452b, seed = 0, corbels = 0, pitch = 0.178, drop = 0.24 } = {}) {
  const left = center - span / 2, out = depth - 0.05;
  const tone = (i) => color(shades[i % shades.length]).multiplyScalar(0.82 + 0.3 * (((i * 11 + 5) % 7) / 6));
  const strips = Math.max(3, Math.round(depth / 0.17));
  for (let i = 0; i < strips; i++) {
    fixtureBox(e, "timber", center, y - 0.03, (depth * (i + 0.5)) / strips, span, 0.04, depth / strips - 0.012, color(frame).multiplyScalar(0.8 + 0.12 * (i % 3)));
  }
  const joists = Math.max(2, Math.round(span / 0.75));
  for (let i = 0; i <= joists; i++) fixtureBox(e, "timber", left + 0.06 + ((span - 0.12) * i) / joists, y - 0.13, depth / 2, 0.1, 0.15, depth, frame);
  fixtureBox(e, "timber", center, y - 0.13, out - 0.05, span, 0.16, 0.08, frame);
  for (const h of [0.22, 0.8]) fixtureBox(e, "timber", center, y + h, out, span, 0.09, 0.05, frame);
  fixtureBox(e, "timber", center, y + 0.98, out + 0.02, span + 0.04, 0.045, 0.13, frame);
  const n = Math.round(span / pitch);
  for (let k = 0; k < n; k++) {
    const i = k + seed, u = left + ((k + 0.5) * span) / n;
    const lean = (((i * 13 + 4) % 9) / 8 - 0.5) * 0.045, low = y - drop - (((i * 7 + 1) % 5) / 4) * 0.05, high = y + 0.93;
    const w = pitch * (0.6 + 0.14 * (((i * 5) % 6) / 5));
    // Two halves, the upper one shifted: a warped plank without a turned box.
    fixtureBox(e, "timber", u - lean / 4, (low * 3 + high) / 4, out + 0.05, w, (high - low) / 2 + 0.002, 0.026, tone(i));
    fixtureBox(e, "timber", u + lean / 4, (low + high * 3) / 4, out + 0.05, w, (high - low) / 2 + 0.002, 0.026, tone(i));
  }
  const side = Math.max(2, Math.round(depth / pitch) - 1);
  for (const u of [left + 0.025, left + span - 0.025]) {
    fixtureBox(e, "timber", u, y + 0.98, depth / 2, 0.1, 0.045, depth, frame);
    for (const h of [0.22, 0.8]) fixtureBox(e, "timber", u, y + h, depth / 2, 0.05, 0.09, depth, frame);
    for (let k = 0; k < side; k++) fixtureBox(e, "timber", u, y + 0.35, (depth * (k + 0.5)) / side, 0.03, 0.93 + drop, pitch * 0.66, tone(k * 3 + seed));
  }
  for (let i = 0; i < corbels; i++) {
    const u = left + 0.3 + ((span - 0.6) * i) / Math.max(1, corbels - 1);
    fixtureBox(e, "timber", u, y - 0.3, depth * 0.36, 0.17, 0.2, depth * 0.72, frame);
    fixtureBox(e, "timber", u, y - 0.48, depth * 0.24, 0.16, 0.18, depth * 0.48, frame);
    fixtureBox(e, "timber", u, y - 0.78, 0.09, 0.16, 0.5, 0.18, frame);
    beam("timber", e.at(u, y - 0.95, 0.12), e.at(u, y - 0.5, depth * 0.42), 0.13, frame);
  }
}

/** Loose lower ends of the boards that stop over a render: `spans` = [from, to, bottom], a few centimetres of play each. */
export function boardSkirt(e, spans, shade, { drop = 0.45, width = 0.17, depth = 0.05 } = {}) {
  for (const [from, to, bottom] of spans) {
    const n = Math.max(1, Math.round((to - from) / width));
    for (let k = 0; k < n; k++) {
      const low = bottom + (((k * 7 + 3) % 5) / 4 - 0.5) * 0.09 - (k % 2) * 0.05;
      const tone = color(shade).multiplyScalar(0.84 + 0.3 * (((k * 11 + 2) % 7) / 6));
      fixtureBox(e, "timber", from + ((to - from) * (k + 0.5)) / n, (low + bottom + drop) / 2, depth + (k % 2) * 0.014, (to - from) / n - 0.006, bottom + drop - low, 0.03, tone);
    }
  }
}

export function door(e, f, b, w, h, wood = 0x755744, depth = 0.06) {
  setDoor(e, e.len * f, b, w, h, wood, depth);
}

export function chimney(x, z, y, shade) {
  box("plaster", x, y + 0.22, z, 0.46, 0.6, 0.46, 0, shade);
  chimneyHead(x, y + 0.82, z, 0.46, 0, shade);
}

export function sheet(batches, material, a, b, c, d, shade, mode = "top") {
  const shadeColor = color(shade);
  const uv = [a, b, c, d].map(([x, y, z]) => [(x + z) * 0.22, y * 0.69]);
  if (mode === "bottom" || mode === true) {
    bottomTri(batches[material], a, b, c, shadeColor, [uv[0], uv[1], uv[2]]);
    bottomTri(batches[material], a, c, d, shadeColor, [uv[0], uv[2], uv[3]]);
    return;
  }
  topTri(batches[material], a, b, c, shadeColor, [uv[0], uv[1], uv[2]]);
  topTri(batches[material], a, c, d, shadeColor, [uv[0], uv[2], uv[3]]);
  if (mode === "double") {
    const drop = (p) => [p[0], p[1] - 0.04, p[2]];
    const under = shadeColor.clone().multiplyScalar(0.85);
    bottomTri(batches[material], drop(a), drop(b), drop(c), under, [uv[0], uv[1], uv[2]]);
    bottomTri(batches[material], drop(a), drop(c), drop(d), under, [uv[0], uv[2], uv[3]]);
  }
}

export function rail(e, from, to, y, depth, shade) {
  const span = to - from;
  fixtureBox(e, "timber", (to + from) / 2, y + 0.87, depth, span, 0.09, 0.095, shade);
  fixtureBox(e, "timber", (to + from) / 2, y + 0.12, depth, span, 0.066, 0.074, shade);
  const n = Math.ceil(span / 0.22);
  for (let i = 0; i <= n; i++) {
    fixtureBox(e, "timber", mix(from, to, i / n), y + 0.48, depth, 0.061, 0.79, 0.07, shade);
  }
}

export function metalRail(e, a, b, y, d, shade) {
  const w = b - a;
  for (const h of [0.09, 0.87]) fixtureBox(e, "iron", (a + b) / 2, y + h, d, w, 0.039, 0.044, shade);
  const bars = Math.ceil(w / 0.18);
  for (let i = 0; i <= bars; i++) {
    fixtureBox(e, "iron", a + (w * i) / bars, y + 0.46, d, i % 8 === 0 ? 0.039 : 0.023, 0.81, 0.036, shade);
  }
}

export function eaves(batches, sides, roofAt, depth) {
  for (const e of sides) {
    const point = (u, d, lift) => {
      const [x, , z] = e.at(u, 0, d);
      return [x, roofAt(x, z) + lift, z];
    };
    const n = Math.ceil(e.len / 0.54);
    for (let i = 0; i < n; i++) {
      const l = (e.len * i) / n;
      const r = (e.len * (i + 1)) / n;
      const u = (l + r) / 2;
      const a = point(l, depth, -0.145);
      const b = point(r, depth, -0.145);
      const c = point(r, 0.05, -0.18);
      const d = point(l, 0.05, -0.18);
      if (Math.abs(a[1] - b[1]) > 0.42 || Math.abs(d[1] - a[1]) > 0.62) continue;
      sheet(batches, "timber", a, b, c, d, 0x76624e, "bottom");
      beam("zinc", a, b, 0.1, 0x868981);
      beam("timber", point(u, -0.08, -0.225), point(u, depth - 0.06, -0.205), 0.085, 0x78614d);
    }
  }
}

export function createFacadeHelpers(site, batches) {
  return {
    face: (x, z) => face(site, x, z),
    window: facadeWindow,
    door,
    chimney,
    sheet: (material, a, b, c, d, shade, mode = "top") => sheet(batches, material, a, b, c, d, shade, mode),
    rail,
    metalRail,
    eaves: (sides, roofAt, depth) => eaves(batches, sides, roofAt, depth),
  };
}

/** Creeper on a wall: `stems` are lists of [u, y] from the foot up, `spread` how far the leaves stand from them, `deep` how thick the foliage is. */
export function climber(e, stems, { tones = [0x7f9a48, 0xb0b45a, 0xa08a48], size = 0.1, perMetre = 60, spread = 0.2, deep = 0.09, seed = 0 } = {}) {
  const { batches } = getBuildingContext();
  const uv = [[0.4, 0.4], [0.46, 0.5], [0.52, 0.42]];
  let k = seed;
  for (const stem of stems) {
    for (let i = 1; i < stem.length; i++) {
      const [u0, y0] = stem[i - 1], [u1, y1] = stem[i], count = Math.round(Math.hypot(u1 - u0, y1 - y0) * perMetre);
      beam("timber", e.at(u0, y0, 0.02), e.at(u1, y1, 0.02), 0.012, 0x6b5a44);
      for (let n = 0; n < count; n++, k++) {
        const draw = (s) => (Math.abs(Math.sin(k * 12.9898 + s) * 43758.5453)) % 1, a = draw(1), b = draw(2), c = draw(3), t = (n + a) / count;
        const u = mix(u0, u1, t) + (b - 0.5) * spread * (0.6 + c), y = mix(y0, y1, t) + (draw(4) - 0.5) * spread * 0.6;
        // A leaf of three lobes, folded about its midrib, hanging a little out of the wall.
        const s = size * (0.6 + 0.7 * c), turn = (a - 0.5) * 1.5, d = 0.03 + deep * draw(5), tilt = 0.25 + 0.5 * a;
        const at = (across, down, out) => e.at(u + s * (across * Math.cos(turn) - down * Math.sin(turn)), y - s * (down * Math.cos(turn) + across * Math.sin(turn)), d + s * out);
        const tip = at(0, 0.65, tilt), foot = at(0, -0.5, 0), lobes = [at(-0.52, 0.02, 0.1), at(-0.2, 0.14, 0.13), tip, at(0.21, 0.13, 0.14), at(0.5, 0.05, 0.12)], tone = color(tones[(k * 7) % tones.length]).multiplyScalar(0.8 + 0.5 * b);
        for (let v = 1; v < 5; v++) {
          const [p, q, r] = [foot, lobes[v - 1], lobes[v]];
          batches.hedge.tri(p, q, r, tone, uv);
        }
      }
    }
  }
}
