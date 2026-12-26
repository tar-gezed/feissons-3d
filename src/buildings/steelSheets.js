// Ribs of a roof of folded steel sheets and the small snow stops folded across them.
import { color } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { plank } from "./primitives.js";
import { skyward } from "./roofFittings.js";

/**
 * One slope: `at(d, v, h)` is the point `d` metres down from the ridge, `v` along it, `h` above the sheets, and `run(v)` the length of the slope there.
 * `turned`: the slope that looks to the other side; `stops`: metres between two stops of the same sheet.
 */
export function steelSheets(at, run, from, to, { pan = 0.48, cap = 0x424446, dark = 0x1f2224, stops = 0.84, turned = false } = {}) {
  const { batches } = getBuildingContext(), hollow = color(dark), lid = color(cap), first = Math.ceil(from / pan), last = Math.floor(to / pan);
  for (let k = first; k <= last; k++) plank("paint", at(0.12, k * pan, 0.012), at(run(k * pan) - 0.01, k * pan, 0.012), 0.032, 0.034, cap);
  for (let k = first; k < last; k++) {
    const long = Math.min(run(k * pan), run((k + 1) * pan));
    for (let d = long - 0.16 - (Math.abs(k % 2) * stops) / 2; d > 0.4; d -= stops) {
      const [a, b] = [k * pan + 0.035, (k + 1) * pan - 0.035], up = [at(d, a, 0.062), at(d, b, 0.062)], front = [at(d + 0.012, a, 0.004), at(d + 0.012, b, 0.004), up[1], up[0]];
      batches.paint.quad(...(turned ? front.reverse() : front), hollow);
      batches.paint.quad(...skyward([at(d - 0.13, a, 0.004), at(d - 0.13, b, 0.004), up[1], up[0]]), lid);
    }
  }
}
