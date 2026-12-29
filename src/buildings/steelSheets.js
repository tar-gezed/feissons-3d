// Ribs of a roof of folded steel sheets and the small snow stops folded across them.
import { color } from "../core/utils.js";
import { getBuildingContext } from "./context.js";
import { skyward } from "./roofFittings.js";

/** Metres between two ribs of the usual sheet, and half widths and height of its folded ribs. */
export const PAN = 0.333;
const FOOT = 0.034, CREST = 0.013, HIGH = 0.036;

/** One folded rib down a slope, from `d0` to `d1`: two flanks, a crest and its lower end. `at(d, v, h)` as below. */
export function sheetRib(at, v, d0, d1, shade) {
  const { paint } = getBuildingContext().batches, line = (x, h) => [at(d0, v + x, h), at(d1, v + x, h)], [a, b, c, d] = [line(-FOOT, 0.002), line(-CREST, HIGH), line(CREST, HIGH), line(FOOT, 0.002)];
  for (const [p, q] of [[a, b], [b, c], [c, d]]) paint.quad(...skyward([p[0], p[1], q[1], q[0]]), shade);
  paint.quad(a[1], d[1], c[1], b[1], shade);
}

/** Snow stop folded across the pan from `a` to `b`, open towards the bottom of the slope. */
export function snowStop(at, a, b, d, lid, hollow, turned) {
  const { paint } = getBuildingContext().batches, up = [at(d, a, 0.042), at(d, b, 0.042)], front = [at(d + 0.012, a, 0.004), at(d + 0.012, b, 0.004), up[1], up[0]];
  paint.quad(...(turned ? front.reverse() : front), hollow);
  paint.quad(...skyward([at(d - 0.085, a, 0.004), at(d - 0.085, b, 0.004), up[1], up[0]]), lid);
}

/**
 * One slope: `at(d, v, h)` is the point `d` metres down from the ridge, `v` along it, `h` above the sheets, and `run(v)` the length of the slope there.
 * `turned`: the slope that looks to the other side; `stops`: metres between two stops of the same sheet.
 */
export function steelSheets(at, run, from, to, { pan = PAN, cap = 0x424446, dark = 0x565e62, stops = 1.1, turned = false } = {}) {
  const hollow = color(dark), lid = color(cap), first = Math.ceil(from / pan), last = Math.floor(to / pan);
  for (let k = first; k <= last; k++) sheetRib(at, k * pan, 0.12, run(k * pan) - 0.01, lid);
  for (let k = first; k < last; k++) {
    const long = Math.min(run(k * pan), run((k + 1) * pan));
    for (let d = long - 0.16 - (Math.abs(k % 2) * stops) / 2; d > 0.4; d -= stops) snowStop(at, k * pan + 0.04, (k + 1) * pan - 0.04, d, lid, hollow, turned);
  }
}
