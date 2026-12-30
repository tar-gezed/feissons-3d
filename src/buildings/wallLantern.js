// Wrought-iron lanterns of the façades: a tapering cage of glass under a hat, hung from a swan neck with its two scrolls and its plate screwed to the wall.
// Drawn from the lantern of the Maison du Villard (2015) and that of the arched door of house 60 (MKbOq9, October 2024).
import { color } from "../core/utils.js";
import { rod } from "./bentRod.js";
import { getBuildingContext } from "./context.js";
import { facing } from "./paving.js";
import { beam } from "./primitives.js";

const IRON = 0x23262a, OPAL = 0xe2d8b8, CLEAR = 0x8f9c98;
/** Outlines from top to bottom, for a cage one unit high: [radius, height] of the hat, then rim and foot of the glass. */
const HATS = {
  tent: [[0.05, 0.36], [0.09, 0.32], [0.7, 0.02], [0.7, 0]],
  pagoda: [[0.03, 0.56], [0.12, 0.47], [0.24, 0.34], [0.44, 0.17], [0.72, 0.03], [0.72, 0]],
  chapel: [[0.1, 0.5], [0.34, 0.5], [0.36, 0.44], [0.3, 0.43], [0.52, 0.06], [0.62, 0.03], [0.62, 0]],
};

/** Points of a spiral from its outer end inwards. `from`: angle of the outer end; `turns`: signed. */
const spiral = ([s, h], radius, from, turns, n = 13) => Array.from({ length: n }, (_, k) => {
  const t = k / (n - 1), a = from + turns * 2 * Math.PI * t, r = radius * (1 - 0.74 * t);
  return [s + r * Math.cos(a), h + r * Math.sin(a)];
});

/** Swan neck from the plate at `foot` ([x, y, z] on the wall) to the ring at `tip`: level bar, quarter turn down, S of two scrolls under it. */
function swanNeck(foot, tip, normal, iron, bar) {
  const reach = Math.hypot(tip[0] - foot[0], tip[2] - foot[2]), d = [(tip[0] - foot[0]) / reach, (tip[2] - foot[2]) / reach], drop = foot[1] - tip[1], bend = Math.min(0.07, reach * 0.35, Math.abs(drop));
  const at = ([s, h]) => [foot[0] + d[0] * s, foot[1] + h, foot[2] + d[1] * s], run = (points, size) => rod(points.map(at), size, iron);
  run([[0, 0], [reach - bend, 0], ...[1, 2, 3, 4, 5].map((k) => { const a = (k / 5) * (Math.PI / 2); return [reach - bend + bend * Math.sin(a), -bend * (1 - Math.cos(a))]; }), [reach, -drop]], bar);
  // The S: large scroll against the plate, small one against the bend.
  const R = Math.min(0.04, reach * 0.19), r = R * 0.62, a = [R + bar, -R * 1.25], b = [reach - bend - r * 0.4, -r - bar * 0.8], thin = bar * 0.62;
  const first = spiral(a, R, -Math.PI / 2, -1.35), last = spiral(b, r, Math.PI / 2, -1.35), from = first[0], to = last[0];
  const link = Array.from({ length: 9 }, (_, k) => { const t = k / 8, m = t * t * (3 - 2 * t); return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * m]; });
  run([...first.reverse(), ...link.slice(1, -1), ...last], thin);
  // Plate and its two screws.
  const [px, py, pz] = foot, half = R * 1.9, out = (k, h) => [px + normal[0] * k, py + h, pz + normal[1] * k];
  beam("iron", out(0.002, -half - R * 0.6), out(0.002, half - R * 0.6), bar * 2.8, iron, false, bar * 0.9);
  for (const s of [-1, 1]) rod([out(0, s * half * 0.75 - R * 0.6), out(bar * 0.95, s * half * 0.75 - R * 0.6)], bar * 0.95, 0x55585a);
}

/**
 * Cage of a lantern hung by its top at `tip`. `high`: height of the glass; `sides`: 4 or 6; `hat`: "tent", "pagoda" or "chapel"; `glass`: "opal" or "clear", with its
 * bulb; `cross`: crossed bars on each pane; `coat`: "iron" for bare metal that shines; `yaw`: heading of a side.
 */
export function lanternCage([x, y, z], { high = 0.2, sides = 6, hat = "tent", glass = "opal", cross = false, yaw = 0, iron = IRON, coat = "paint", wide = 1 } = {}) {
  const { batches } = getBuildingContext(), outline = HATS[hat], tall = outline[0][1] * high, rim = y - tall - 0.012, W = (sides === 4 ? 1.18 : 1) * wide * high, shade = color(iron);
  const at = (r, k, h) => { const a = yaw + ((k + 0.5) * 2 * Math.PI) / sides; return [x + r * W * Math.cos(a), h, z + r * W * Math.sin(a)]; };
  const ring = (batch, [r0, h0], [r1, h1], tints, outwards = 1) => {
    for (let k = 0; k < sides; k++) {
      const q = [at(r0, k, h0), at(r0, k + 1, h0), at(r1, k + 1, h1), at(r1, k, h1)], a = yaw + ((k + 1) * 2 * Math.PI) / sides, flat = Math.abs(h1 - h0) < 0.003;
      facing(batch, q, flat ? [0, outwards, 0] : [Math.cos(a) * outwards, r0 === r1 ? 0 : (0.3 * Math.sign(r1 - r0) * Math.sign(h0 - h1)), Math.sin(a) * outwards], Array.isArray(tints) ? tints[k % tints.length] : tints);
    }
  };
  for (let k = 1; k < outline.length; k++) ring(batches[coat], [outline[k - 1][0], rim + outline[k - 1][1] * high], [outline[k][0], rim + outline[k][1] * high], shade);
  const [top, foot] = [0.5, 0.29], low = rim - high, thin = Math.max(0.006, 0.042 * high);
  ring(batches[coat], [outline.at(-1)[0], rim], [0, rim], shade, -1);
  if (glass === "opal") ring(batches.paint, [top, rim], [foot, low], color(OPAL));
  else {
    ring(batches.balustradeGlass, [top, rim], [foot, low], color(CLEAR));
    rod([[x, rim, z], [x, rim - high * 0.2, z]], high * 0.17, 0x4a443a, "paint");
    rod([[x, rim - high * 0.2, z], [x, rim - high * 0.62, z]], high * 0.24, 0xf4eee0, "paint");
  }
  for (let k = 0; k < sides; k++) {
    rod([at(top, k, rim), at(foot, k, low)], thin, iron);
    beam("iron", at(foot, k, low), at(foot, k + 1, low), thin * 1.15, iron);
    beam("iron", at(top + 0.02, k, rim - thin * 0.4), at(top + 0.02, k + 1, rim - thin * 0.4), thin * 1.1, iron);
    if (cross) for (const [p, q] of [[k, k + 1], [k + 1, k]]) rod([at(top, p, rim - thin), at(foot, q, low + thin)], thin * 0.5, iron);
  }
  // Foot drawn in to a small drop, ring of the hook.
  ring(batches[coat], [foot, low], [0.12, low - 0.09 * high], shade);
  ring(batches[coat], [0.12, low - 0.09 * high], [0.05, low - 0.2 * high], shade);
  rod([[x, y - tall * 0.04, z], [x, y + 0.012, z]], thin * 1.3, iron);
}

/**
 * Lantern on the wall `e`, the plate at (u, y). `reach`: how far it hangs in front, `drop`: how much lower than the plate; `along`: hung beside the wall, at that
 * distance along it, the plate then standing `depth` in front of the wall; the rest as for `lanternCage`.
 */
export function wallLantern(e, u, y, { reach = 0.24, drop = 0.075, along = 0, depth = 0, bar = 0.011, ...cage } = {}) {
  const foot = e.at(u, y, depth), tip = along ? e.at(u + along, y - drop, depth) : e.at(u, y - drop, depth + reach), l = Math.hypot(tip[0] - foot[0], tip[2] - foot[2]), normal = [(tip[0] - foot[0]) / l, (tip[2] - foot[2]) / l];
  swanNeck(foot, tip, normal, cage.iron ?? IRON, bar);
  lanternCage(tip, { yaw: Math.atan2(normal[1], normal[0]), ...cage });
}

/**
 * Lantern standing on a bracket: the plate at (u, y), an arm that dips and rises again under the foot of the cage, `reach` in front of the wall. Hat with
 * a knob at each corner and one on top (door of chalet 84, Christmas 2026; Maison du Villard).
 */
export function bracketLantern(e, u, y, { reach = 0.2, high = 0.2, iron = IRON, ...cage } = {}) {
  const [x, , z] = e.at(u, 0, reach), low = y + 0.03, rim = low + 1.2 * high, top = rim + 0.56 * high + 0.012, yaw = Math.atan2(e.normal[1], e.normal[0]), run = (points, size) => rod(points.map(([s, h]) => e.at(u, y + h, s)), size, iron);
  lanternCage([x, top, z], { hat: "pagoda", high, iron, yaw, ...cage });
  // Arm: out of the plate, down, then up into the foot; a scroll fills the bend.
  const arm = Array.from({ length: 13 }, (_, k) => { const t = k / 12; return [reach * (1 - (1 - t) ** 1.6), -0.045 * Math.sin(Math.PI * Math.min(1, t * 1.1)) - 0.015 + 0.05 * t ** 4]; });
  run(arm, 0.015);
  run(spiral([reach * 0.36, -0.004], 0.026, -Math.PI / 2, 1.3), 0.008);
  for (const [h, tall, wide, out] of [[-0.02, 0.2, 0.05, 0.012], [-0.02, 0.14, 0.08, 0.01]]) beam("paint", e.at(u, y + h - tall / 2, out / 2), e.at(u, y + h + tall / 2, out / 2), wide, iron, false, out);
  // Knobs.
  const knob = (px, py, pz, size) => { rod([[px, py - size, pz], [px, py + size * 1.5, pz]], size * 0.7, iron); rod([[px, py, pz], [px, py + size, pz]], size * 1.7, iron); };
  knob(x, top - 0.004, z, 0.012);
  for (let k = 0; k < 6; k++) { const a = yaw + ((k + 0.5) * Math.PI) / 3, r = 0.7 * high; knob(x + r * Math.cos(a), rim + 0.006, z + r * Math.sin(a), 0.006); }
}

/** Lantern hung by a chain or a rod of `length` metres from a beam or a ceiling, `tip` being the hook ([x, y, z]). */
export function hungLantern([x, y, z], length, cage = {}) {
  rod([[x, y, z], [x, y - length, z]], 0.007, cage.iron ?? IRON);
  rod([[x, y - 0.012, z], [x, y + 0.004, z]], 0.04, cage.iron ?? IRON);
  lanternCage([x, y - length, z], cage);
}
