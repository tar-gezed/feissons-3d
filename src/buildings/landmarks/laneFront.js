// Fronts of the old street of Le Villard, placed by the z coordinate of the scene: walls, doors, shutters and guards.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { beam, facadePanel, fixtureBox, object, segment, setDoor, shapedBaluster } from "../primitives.js";
import { mortaredRubble } from "../stonework.js";


/** Quad turned towards `dir`. */
export function facing(batch, points, dir, shade) {
  const [a, b, c] = points, p = b.map((v, i) => v - a[i]), q = c.map((v, i) => v - a[i]);
  const n = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  batch.quad(...(n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2] < 0 ? [...points].reverse() : points), shade);
}

/** Tools for the wall along `line`, points [x, z] from north to south; `orientation` as in `segment`. */
export function laneFront(line, orientation) {
  let faces;
  /** Edge of the wall at `z`, and the position along it. */
  function on(z) {
    faces ??= line.slice(1).map((b, i) => ({ e: segment(line[i], b, orientation), from: line[i][1], to: b[1] }));
    const { e, from, to } = faces.find((f) => z <= f.to) ?? faces.at(-1);
    return [e, (e.len * (z - from)) / (to - from)];
  }
  const at = (z, y, d) => { const [e, u] = on(z); return e.at(u, y, d); };
  const level = (z, d = 0.4) => { const [x, , w] = at(z, 0, d); return ground(x, w); };
  const fix = (mat, z, y, d, sx, sy, sz, shade) => { const [e, u] = on(z); fixtureBox(e, mat, u, y, d, sx, sy, sz, shade); };
  const bar = (mat, a, b, r, shade, round) => beam(mat, at(...a), at(...b), r, shade, round);
  /** Rainwater pipe: from the edge of the roof, `out` before the wall at the level `eave`, back to the wall at `top` and down to the ground. */
  const pipe = (z, top, shade, [out, eave]) => {
    bar("paint", [z, top, 0.1], [z, level(z, 0.1) + 0.05, 0.1], 0.05, shade, true);
    bar("paint", [z, top - 0.02, 0.1], [z, eave, out], 0.05, shade, true);
  };

  /** Planks side by side, each with its own tone; `topAt` and `lowAt` take the position across. */
  function planks(z0, z1, lowAt, topAt, d, shade, { width = 0.17, seed = 0, ragged = 0, thick = 0.03, slanted = false } = {}) {
    const n = Math.round(Math.abs(z1 - z0) / width), w = Math.abs(z1 - z0) / n;
    for (let k = 0; k < n; k++) {
      const z = mix(z0, z1, (k + 0.5) / n), low = lowAt(z), half = w / 2 - 0.004, [ta, tb] = slanted ? [topAt(z - half), topAt(z + half)] : [topAt(z), topAt(z)];
      const top = Math.min(ta, tb) - ragged * noise(k * 7.7 + seed), tone = color(shade).multiplyScalar(0.82 + 0.34 * noise(k * 4.3 + seed));
      if (top <= low + 0.05) continue;
      fix("timber", z, (low + top) / 2, d, w - 0.002, top - low, thick, tone);
      if (Math.abs(ta - tb) > 0.01) { const [e, u] = on(z); facadePanel(e, "timber", u - half, u + half, top, top, ta, tb, tone, d + thick / 2); }
    }
  }

  /** Cellar door under an arch of rough thin stones set on edge, each with its own length (X1r5UQ); the boards follow the curve. */
  function cellarDoor(z, w, spring, rise, shade, stones) {
    const [e, u] = on(z), foot = level(z) - 0.05, half = w / 2, wide = half + 0.14, ragged = (s) => stones * (0.09 * Math.sin(s * 31 + z) + 0.11 * Math.sin(s * 57 + z));
    const curve = (v) => spring + rise * (1 - (Math.min(half, Math.abs(v)) / half) ** 2);
    setDoor(e, u, foot, w, spring - foot, shade);
    planks(z - half + 0.01, z + half - 0.01, () => spring - 0.03, (at) => curve(at - z), 0.075, shade, { seed: z, thick: 0.05, slanted: true });
    const place = (s, up, out) => { const v = orientation * (wide - s), lean = (0.5 * v) / half; return e.at(u + v + up * lean * 0.8, curve(v) + up * (1 - 0.18 * lean * lean), out + 0.006); };
    const tones = [0x9c9484, 0x8b857a, 0xaaa08d, 0x8f8d80, 0xa08c70].map((hex) => color(hex).multiplyScalar(1.45));
    mortaredRubble({ length: 2 * wide, low: (s) => 0.5 * ragged(s + 3), high: (s) => stones + ragged(s), place, tones, size: [0.085, stones], joint: 0.006, proud: 0.05, seed: Math.round(z) });
  }

  function openShutter(z, y, w, h, shade) {
    planks(z - w / 2, z + w / 2, () => y - h / 2, () => y + h / 2, 0.05, shade, { width: 0.12, seed: z });
    for (const v of [-0.34, 0.34]) fix("timber", z, y + h * v, 0.08, w - 0.05, 0.07, 0.025, shade);
  }

  /** Guard with sawn balusters along `path`, points [z, distance to the wall]; `dive` is how far the boards hang below the floor. */
  function guard(path, floor, shade, { dive = 0, spacing = 0.185, posts = 2.4 } = {}) {
    const carved = shapedBaluster(), high = 0.86 + dive;
    for (let i = 1; i < path.length; i++) {
      const [a, b] = [path[i - 1], path[i]], drop = (b[2] ?? 0) - (a[2] ?? 0), long = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(long / spacing);
      const p = (t, h) => at(mix(a[0], b[0], t), floor + (a[2] ?? 0) + drop * t + h, mix(a[1], b[1], t)), across = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]), [e] = on(a[0]);
      beam("timber", p(0, 1.02), p(1, 1.02), 0.1, shade, false, 0.06);
      beam("timber", p(0, 0.13), p(1, 0.13), 0.05, shade, false, 0.08);
      for (let k = 0; k < n; k++) {
        const [x, y, z] = p((k + 0.5) / n, 1 - high / 2);
        object(carved, "timber", x, y, z, spacing * 0.76, high, 0.03, e.yaw + (across ? Math.PI / 2 : 0), color(shade).multiplyScalar(0.88 + 0.24 * noise(k * 3.9 + a[0])));
      }
      const count = Math.max(1, Math.round(long / posts));
      for (let k = i > 1 ? 1 : 0; k <= count; k++) if (k < count || b[1] > 0.2) beam("timber", p(k / count, -0.25), p(k / count, 1.06), 0.09, shade);
    }
    carved.dispose();
  }

  return { on, at, level, fix, bar, pipe, planks, cellarDoor, openShutter, guard };
}
