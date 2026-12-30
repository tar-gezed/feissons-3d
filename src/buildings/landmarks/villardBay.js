// Terrace bay of the Maison du Villard: honey-coloured sliding leaves, box of the roller shutter, hood of old boards under its shingles, and the
// wrought-iron lantern screwed to the end of the hood. From the photographs of January 2015 (hood, lantern) and July 2025 (leaves, box, sill).
import { color, noise } from "../../core/utils.js";
import { beam, fixtureBox } from "../primitives.js";
import { wallLantern } from "../wallLantern.js";
import { NET_PANE } from "../../world/paneViews.js";

const HONEY = color(0xb4702c).multiplyScalar(1.45), CREAM = 0xe6dfc8, BROWN = color(0x5a3524).multiplyScalar(1.1), OLD = [0x7a4a30, 0x6a3f29, 0x85543a, 0x5d3826, 0x734530];

/** Bay centred on `u`, from its sill at `y0` up to `y1` (top of the roller box), `w` wide over the brown trim. */
export function addVillardBay(e, u, y0, y1, w) {
  const a = u - w / 2, b = u + w / 2, trim = 0.07, box = 0.2, head = y1 - box;
  // Concrete sill, brown trim down to it on both sides.
  fixtureBox(e, "stone", u, y0 - 0.05, 0.1, w + 0.04, 0.1, 0.3, 0xb9b3a6);
  for (const s of [a + trim / 2, b - trim / 2]) fixtureBox(e, "homeTimber", s, (y0 + y1) / 2, 0.075, trim, y1 - y0, 0.15, BROWN);
  // Roller box: ribbed cream slats, a lip under them.
  const [l, r] = [a + trim, b - trim], span = r - l;
  fixtureBox(e, "paint", u, head + box / 2, 0.06, span, box, 0.12, CREAM);
  for (let k = 0; k < 4; k++) fixtureBox(e, "paint", u, head + 0.045 + k * 0.045, 0.123, span - 0.01, 0.036, 0.012, CREAM);
  fixtureBox(e, "paint", u, head + 0.008, 0.075, span, 0.016, 0.13, 0xd2cab2);
  // Frame, then the two leaves, the right one on the inner rail.
  const frame = 0.06, stile = 0.085, y = (y0 + head) / 2, high = head - y0;
  for (const s of [l + frame / 2, r - frame / 2]) fixtureBox(e, "homeTimber", s, y, 0.055, frame + 0.03, high, 0.11, HONEY);
  for (const [h, t] of [[y0 + 0.03, 0.06], [head - 0.03, 0.06]]) fixtureBox(e, "timber", u, h, 0.055, span - frame * 2, t, 0.11, HONEY);
  const from = l + frame, to = r - frame, low = y0 + 0.06, top = head - 0.06, half = (to - from) / 2;
  for (const [p, q, d] of [[from, from + half + stile / 2, 0.075], [to - half - stile / 2, to, 0.032]]) {
    const c = (p + q) / 2, t = 0.036;
    for (const s of [p + stile / 2, q - stile / 2]) fixtureBox(e, "homeTimber", s, (low + top) / 2, d, stile, top - low, t, HONEY);
    fixtureBox(e, "timber", c, low + 0.055, d, q - p - stile * 2, 0.11, t, HONEY);
    fixtureBox(e, "timber", c, top - 0.0425, d, q - p - stile * 2, 0.085, t, HONEY);
    fixtureBox(e, "homeGlass", c, (low + 0.11 + top - 0.085) / 2, d, q - p - stile * 2, top - low - 0.195, 0.012, NET_PANE);
  }
  // Handle of the outer leaf.
  fixtureBox(e, "paint", from + stile / 2, low + 0.98, 0.097, 0.026, 0.17, 0.01, 0xcfcbc0);
  fixtureBox(e, "paint", from + stile / 2, low + 0.98, 0.103, 0.012, 0.1, 0.006, 0x3b3935);

  // Hood: upright boards of uneven widths, a board across each end, three rows of thin shingles lapped over the top.
  const [h0, h1] = [y1 + 0.03, y1 + 0.33], [u0, u1] = [a - 0.13, b + 0.13], front = 0.33;
  const old = (k) => color(OLD[Math.floor(noise(k * 7.1 + 3) * OLD.length)]).multiplyScalar(1.05 + 0.35 * noise(k * 3.7));
  let s = u0;
  for (let k = 0; s < u1 - 0.03; k++) {
    let wide = 0.085 + 0.085 * noise(k * 5.3 + 1);
    if (u1 - s - wide < 0.07) wide = u1 - s;
    fixtureBox(e, "homeTimber", s + wide / 2, (h0 + h1) / 2 - 0.012 * noise(k * 2.9), front - 0.012 + 0.006 * noise(k * 9.1), wide - 0.0015, h1 - h0, 0.022, old(k));
    s += wide;
  }
  for (const [end, k] of [[u0 + 0.011, 41], [u1 - 0.011, 42]]) {
    fixtureBox(e, "homeTimber", end, (h0 + h1) / 2, (front - 0.024) / 2, 0.022, h1 - h0, front - 0.024, old(k));
    fixtureBox(e, "homeTimber", end, h1 + 0.02, 0.09, 0.022, 0.04, 0.18, old(k));
  }
  fixtureBox(e, "timber", u, h0 + 0.03, front - 0.04, u1 - u0 - 0.05, 0.05, 0.034, old(43));
  fixtureBox(e, "timber", u, h0 + 0.012, (front - 0.06) / 2, u1 - u0 - 0.05, 0.02, front - 0.06, old(44));
  for (let row = 0; row < 3; row++) {
    const near = front + 0.05 - row * 0.115, far = Math.max(0.004, near - 0.17), at = (d) => h1 - 0.004 + (front + 0.05 - d) * 0.16 + row * 0.011;
    for (let k = 0, v = u0 - 0.035 - row * 0.05; v < u1 + 0.03; k++) {
      const wide = 0.12 + 0.07 * noise(k * 4.1 + row * 17), p = Math.max(v, u0 - 0.035), q = Math.min(v + wide, u1 + 0.035), out = 0.018 * noise(k * 6.7 + row * 5);
      if (q - p > 0.03) beam("homeTimber", e.at((p + q) / 2, at(near) + 0.004 * noise(k * 8.3), near - out), e.at((p + q) / 2, at(far), far), 0.012, color(0x6f5c4e).multiplyScalar(0.95 + 0.5 * noise(k * 3.1 + row * 11)), false, q - p - 0.004);
      v += wide;
    }
  }
  wallLantern(e, u0, h0 + 0.235, { along: -0.27, drop: 0.075, depth: 0.19, bar: 0.012, high: 0.19, sides: 6, hat: "tent", glass: "clear", cross: true, iron: 0x1f2124, coat: "paint" });
}
