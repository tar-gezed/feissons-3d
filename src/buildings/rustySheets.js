// Slope of old corrugated sheets gone to rust: one skin with its true waves, every sheet its own tint, laid over the next one down; bare zinc or new sheets
// are the colour of the skin, never a second one.
import { color, noise, smooth } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { skyward } from "./roofFittings.js";

const WAVE = 0.076, STEPS = 3, WIDE = 0.836, LONG = 2, LAP = 0.016;
const RUST = color(0x5b3d34), DARK = color(0x46342f), ORANGE = color(0x70482f), ZINC = color(0x827f76);

/**
 * `at(d, t, h)`: point `d` metres down the slope, `t` along the ridge, `h` above the sheets; `run` metres down, `long` along.
 * `bare(d, t)`: share of zinc still seen, 0 to 1. `cap`: half width of the ridge sheet, `capBare`: its share of zinc; `zinc`: its colour bare; `hollows`: share of the light
 * lost in the troughs, where the dirt stays; `breaks`: distances down the slope where its outline turns.
 */
export function rustySheets(at, run, long, { seed = 1, bare = () => 0, cap = 0, zinc = ZINC, breaks = [], capBare = 0.12, hollows = 0 } = {}) {
  const { paint } = getBuildingContext().batches, columns = Math.round(long / WAVE) * STEPS, rows = Math.max(1, Math.round(run / LONG));
  const turned = skyward([at(0, 0, 0), at(0, 1, 0), at(1, 1, 0), at(1, 0, 0)])[0][0] !== at(0, 0, 0)[0];
  const pale = color(zinc);
  const tint = (row, d, t) => {
    const sheet = Math.floor(t / WIDE + 0.4 * (row % 2)), k = sheet * 3.7 + row * 11.3 + seed, edge = (t / WIDE + 0.4 * (row % 2)) % 1, own = noise(k);
    const patch = 0.5 + 0.5 * Math.sin(d * 2.1 + 2.3 * Math.sin(t * 1.3 + seed)) * Math.sin(t * 2.4 + 1.7 * Math.sin(d * 1.1 + k));
    const tone = RUST.clone().lerp(DARK, 0.75 * own).lerp(ORANGE, Math.max(0, 0.5 * patch - 0.12) + (edge < 0.09 ? 0.3 : 0));
    return tone.multiplyScalar(0.86 + 0.28 * noise(k * 1.9)).lerp(pale, Math.min(0.96, Math.max(0, bare(d, t))));
  };
  for (let row = 0; row < rows; row++) {
    const own = [0, 0.3, 0.65, 1].map((s) => (run * (row + s)) / rows), cuts = [...own, ...breaks.filter((d) => d > own[0] + 0.01 && d < own[3] - 0.01)].sort((p, q) => p - q);
    for (let i = 0; i < columns; i++) for (let j = 0; j + 1 < cuts.length; j++) {
      const corner = (c, l) => { const t = (long * c) / columns, d = cuts[l]; return [at(d, t, 0.009 * Math.sin((c / STEPS) * 2 * Math.PI) + (LAP * (d - own[0])) / (own[3] - own[0])), tint(row, d, t + 0.001).multiplyScalar(c % STEPS === 2 ? 1 - hollows : 1), [t, d]]; };
      const list = [corner(i, j), corner(i + 1, j), corner(i + 1, j + 1), corner(i, j + 1)];
      if (turned) list.reverse();
      paint.blend(list.map(([p]) => p), list.map(([, c]) => c), list.map(([, , uv]) => uv));
    }
  }
  if (cap) for (let k = 0, n = Math.round(long / LONG); k < n; k++) paint.quad(...skyward([at(0, (long * k) / n, 0.045), at(0, (long * (k + 1)) / n, 0.045), at(cap, (long * (k + 1)) / n, 0.03), at(cap, (long * k) / n, 0.03)]), DARK.clone().lerp(pale, capBare + 0.12 * noise(k + seed)));
}

/** Patches of bare zinc: [from, to] down the slope, [from, to] along it, strength; ragged edges. */
export const zincPatches = (patches) => (d, t) => patches.reduce((most, [d0, d1, t0, t1, strength]) => {
  const x = d + 0.1 * Math.sin(t * 9.1), y = t + 0.12 * Math.sin(d * 7.3), inside = Math.min(x - d0, d1 - x, y - t0, t1 - y);
  return Math.max(most, strength * smooth(-0.05, 0.1, inside));
}, 0);
