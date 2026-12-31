// Hut of planks under folded steel sheets, shared by the yards of the village: lean-to roof, or two slopes from a low ridge.
import { ground } from "../../world/grids.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { segment, setDoor } from "../primitives.js";
import { steelSheets } from "../steelSheets.js";
import { boarded } from "./bendFarm.js";

const BACKING = 0x33221a;

/**
 * `corners`: ground plan, the side of the door first, then round the hut. `high`: walls on that side; `rise`: how much higher the far side is, `crest`: height of
 * the ridge over the straight line between both. `door`: [middle, width, height] along the first side. `sheet`: tint of the steel, `rib` of its folded ribs, `pan` metres apart.
 */
export function plankHut(corners, high, rise, shade, door, doorShade, seed, { crest = 0, sheet = 0x626d72, rib = 0x7a868b, pan = 0.333 } = {}) {
  const local = houseKit((x, z) => [x, z]), foot = Math.max(...corners.slice(0, 2).map(([x, z]) => ground(x, z))) + 0.06, [a, b, c, d] = corners, front = segment(a, b, 1);
  const out = (x, z) => (x - a[0]) * front.normal[0] + (z - a[1]) * front.normal[1], wise = Math.sign(out(...c)), deep = Math.abs(out(...c));
  const roof = (x, z) => { const t = (wise * out(x, z)) / deep; return foot + high + rise * t + crest * (1 - Math.abs(2 * t - 1)); };
  const tall = door[2] ?? 1.66, low = Math.min(...corners.map(([x, z]) => ground(x, z))) - 0.3;
  for (const [k, [p, q]] of [[a, b], [b, c], [c, d], [d, a]].entries()) {
    const e = local.wall(p, q, -wise, (x, z) => roof(x, z) - 0.02, all([foot, "aged", 0x9b968a], [99, "paint", BACKING]), { foot: low });
    // Against a bank the boards start over the earth.
    const sill = (u) => { const [x, , z] = e.at(u, 0, 0.1); return Math.max(foot, ground(x, z) + 0.05); }, top = (u) => { const [x, , z] = e.at(u, 0, 0); return roof(x, z) - 0.1; };
    // The ridge falls inside the gable walls: their boards stop on both slopes.
    boarded(e, 0, e.len, sill, top, shade, { width: 0.2, seed: seed + k }, k ? [] : [[door[0] - door[1] / 2, door[0] + door[1] / 2, foot, foot + tall + 0.02]]);
    if (!k) setDoor(e, door[0], foot + 0.01, door[1], tall, doorShade);
  }
  const grow = (p) => { const [mx, mz] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], l = Math.hypot(p[0] - mx, p[1] - mz); return [mx + ((p[0] - mx) * (l + 0.3)) / l, mz + ((p[1] - mz) * (l + 0.3)) / l]; };
  const [A, B, C, D] = corners.map(grow), half = (p, q) => { const [s, t] = [p, q].map((r) => (wise * out(...r)) / deep), f = (0.5 - s) / (t - s); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]; };
  const slopes = crest ? [[A, B, half(B, C), half(A, D)], [half(A, D), half(B, C), C, D]] : [[A, B, C, D]];
  roofing(slopes.map((outline) => [outline, roof, "paint", sheet]), ([x, , z]) => [((x - a[0]) * front.along[0] + (z - a[1]) * front.along[1]) / 1.6, out(x, z) / 1.6], { fascia: 0x7d7568, timber: 0x9a7a58, gutters: false });
  // Ribs of the sheets, down each slope from its high edge.
  const ribs = (from, run, down) => steelSheets((s, v, h) => {
    const q = wise * (from + (down ? 1 : -1) * s), t = v - 0.2, x = a[0] + front.along[0] * t + front.normal[0] * q, z = a[1] + front.along[1] * t + front.normal[1] * q;
    return [x, roof(x, z) + h, z];
  }, () => run, 0, front.len + 0.4, { pan, cap: rib, stops: Infinity, turned: !down });
  if (crest) { ribs(deep / 2, deep / 2 + 0.2, true); ribs(deep / 2, deep / 2 + 0.2, false); }
  else if (rise > 0) ribs(deep + 0.2, deep + 0.4, false);
  else ribs(-0.2, deep + 0.4, true);
}
