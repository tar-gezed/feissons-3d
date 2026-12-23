// North front of house 130, on the lane of Le Villard (panorama of Oct. 2024): render with the stones showing through,
// cement skirting, boards still orange under the roof and washed grey lower down.
import { color } from "../../core/utils.js";
import { getBuildingContext } from "../context.js";

const RENDER = 0xc6bfae, POINTED = 0xe2dccd, CEMENT = 0x9b978d, DARK = 0x2c251f;
const LOFT = 2.92, DADO = 5.62, SILL = -2.48; // metres from the east corner, level of the foot of the boards

/** Bands of the two edges of the front, for `stretches` (wallRenders.js); the boards are nailed on the dark one. */
export function boardedHouseWalls(e, i) {
  const west = [[-5.55, "plaster", CEMENT], [SILL, getBuildingContext().batches.limed ? "limed" : "plaster", POINTED], [99, "paint", DARK]];
  if (i === 1) return [{ to: 99, bands: west }];
  if (i !== 0) return null;
  return [{ to: LOFT, bands: [[-4.3, "plaster", RENDER], [99, "paint", DARK]] }, { to: DADO, bands: west.slice(1) }, { to: 99, bands: west }];
}

/**
 * Upright boards whose colour runs from the foot to the eaves: rain reaches the foot, the roof keeps the top dry.
 * `low` and `high` give the levels at u; `holes` are windows, [left, right, bottom, top].
 */
export function weatheredBoards(e, from, to, low, high, [foot, top], { width = 0.2, depth = 0.02, seed = 0, holes = [] } = {}) {
  const { timber } = getBuildingContext().batches, n = Math.max(1, Math.round((to - from) / width)), pitch = (to - from) / n;
  const along = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0;
  for (let k = 0; k < n; k++) {
    const chance = (s) => (Math.abs(Math.sin((k + seed) * 127.1 + s * 311.7) * 4375.85)) % 1;
    const a = from + pitch * k + 0.006, b = a + pitch - 0.012, d = depth + 0.012 * (k % 2), y = low((a + b) / 2) - 0.05 * chance(1);
    const tone = 0.82 + 0.34 * chance(2), wet = 0.3 + 0.35 * chance(3);
    const middle = (a + b) / 2, end = high(middle), knee = y + (end - y) * wet, half = 0.22 + 0.3 * chance(4), hole = holes.find((h) => middle > h[0] && middle < h[1]);
    const at = (v) => (v < knee ? (half * (v - y)) / (knee - y) : half + ((1 - half) * (v - knee)) / (end - knee));
    const shade = (t) => color(foot).lerp(color(top), t).multiplyScalar(tone);
    const levels = [y, knee, end, ...(hole ? hole.slice(2) : [])].sort((p, q) => p - q);
    for (let j = 1; j < levels.length; j++) {
      const [y0, y1] = [levels[j - 1], levels[j]], [t0, t1] = [at(y0), at(y1)];
      if (y1 - y0 < 0.02 || (hole && (y0 + y1) / 2 > hole[2] && (y0 + y1) / 2 < hole[3])) continue;
      const [ya, yb] = y1 === end ? [high(a), high(b)] : [y1, y1];
      const corners = [e.at(a, y0, d), e.at(b, y0, d), e.at(b, yb, d), e.at(a, ya, d)], tones = [shade(t0), shade(t0), shade(t1), shade(t1)];
      // From 0 to 1 over the whole board: the fibres run along it (material "timber").
      const uv = [[0, y0], [1, y0], [1, y1], [0, y1]].map(([u, v]) => [u, (v - y) / (end - y)]);
      if (along) timber.blend(corners, tones, uv);
      else timber.blend(corners.reverse(), tones.reverse(), uv.reverse());
    }
  }
}

/** The boards of the front; `under(e, u)` is the level just below the roof. */
export function addBoardedFront(north, northEnd, under) {
  const washed = [0x8b877f, 0xe8a56c];
  const window = (f, y, w, h) => [north.len * f - w / 2 + 0.03, north.len * f + w / 2 - 0.03, y - h / 2 - 0.05, y + h / 2 + 0.05];
  weatheredBoards(north, 0, LOFT, () => -4.3, (u) => under(north, u), [0x6a655c, 0xcc8a5c], { seed: 5, holes: [window(0.188, -2.44, 0.73, 1.04)] });
  weatheredBoards(north, LOFT, north.len, () => SILL, (u) => under(north, u), washed, { seed: 21, holes: [window(0.64, -1.68, 0.51, 0.51)] });
  weatheredBoards(northEnd, 0, northEnd.len, () => SILL, (u) => under(northEnd, u), washed, { seed: 47 });
}
