// Bank below 119, along the road that climbs to the village hall: gate of red pickets between two white pillars, its letter box, the fence of old boards behind
// the row of fruit trees. F1sfrJ, i7LLT1 and 6ysgMG (October 2024), the first two solved on the roof of the hall; pillar on the PCRS.
import { color, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { worn } from "../boardFronts.js";
import { letterBox } from "../boxes.js";
import { beam, box, fixtureBox, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";

const GATE = [[243.28, 12.62], [245.2, 10.72]], PICKET = color(0x8c3a20).multiplyScalar(1.5), RAIL = color(0xb0441f).multiplyScalar(1.3), WIDE = 0.36;
const GREY = color(0x968b7b).multiplyScalar(1.5), WHITE = color(0xdedacf).multiplyScalar(2.5), ORANGE = color(0xb8481e).multiplyScalar(1.9);
// Posts of the fence from the west; for each bay its two boards [height at one end, at the other, paint].
const POSTS = [[229.95, 16.75], [231.7, 16.35], [233.3, 15.95], [234.95, 15.5], [236.6, 15.05], [238.25, 14.65], [239.85, 13.95], [241.4, 13.1]];
const BAYS = [[[0.86, 0.8, GREY], [0.4, 0.34, ORANGE]], [[0.8, 0.98, ORANGE], [0.36, 0.42, GREY]], [[0.94, 1.02, WHITE], [0.44, 0.42, WHITE]], [[0.9, 1.02, ORANGE], [0.4, 0.36, GREY]], [[1.0, 0.9, GREY], [0.34, 0.44, GREY]], [[0.98, 1.0, WHITE], [0.52, 0.5, WHITE]], [[1.0, 0.92, WHITE], [0.5, 0.44, WHITE]]];

function pillar([x, z], yaw) {
  const y = ground(x, z), top = y + 1.52;
  box("plaster", x, (y - 0.35 + top) / 2, z, WIDE, top - y + 0.35, WIDE, yaw, 0xe9e4d6);
  box("aged", x, top + 0.035, z, WIDE + 0.12, 0.07, WIDE + 0.12, yaw, 0xa39a86);
  return top;
}

/** Two leaves of pickets on two rails and a brace, closed by two wide boards each and their cleats, a little above the slope of the drive. */
function gate(e) {
  const lift = (u) => { const [x, , z] = e.at(u, 0, 0); return ground(x, z); }, [a, b] = [lift(0), lift(e.len)], foot = (u) => a + ((b - a) * u) / e.len + 0.1, half = e.len / 2, gap = 0.03;
  const rail = (u, v, low, high, shade) => beam("timber", e.at(u, foot(u) + low, -0.03), e.at(v, foot(v) + high, -0.03), 0.032, shade, false, 0.09);
  for (const [k, [u, v]] of [[gap, half - 0.008], [half + 0.008, e.len - gap]].entries()) {
    for (const h of [0.16, 0.92]) rail(u, v, h, h, worn(RAIL, k + h, 0.1));
    if (k) rail(v - 0.05, u + 0.3, 0.2, 0.88, worn(RAIL, 5, 0.1)); else rail(u + 0.05, v - 0.3, 0.88, 0.2, worn(RAIL, 6, 0.1));
    const slim = k ? [u + 0.36, v - 0.05] : [u + 0.05, v - 0.36], n = 7;
    for (let i = 0; i < n; i++) { const m = slim[0] + ((slim[1] - slim[0]) * i) / (n - 1); const high = 1.12 + 0.02 * noise(i * 3.3 + k); fixtureBox(e, "timber", m, foot(m) + high / 2, 0, 0.085, high, 0.022, worn(PICKET, i * 1.9 + k, 0.24)); }
    for (const s of [0.07, 0.205]) { const m = k ? u + s : v - s; fixtureBox(e, "timber", m, foot(m) + 0.55, 0, 0.128, 1.14, 0.024, worn(PICKET, s * 40 + k, 0.2)); }
  }
  for (const h of [0.08, 1.0]) fixtureBox(e, "timber", half - 0.02, foot(half) + h, 0.024, 0.36, 0.09, 0.022, worn(PICKET, h * 7, 0.2));
  signBoard("noParking", e, half - 0.62, foot(half - 0.62) + 0.92, 0.03, { thick: 0.006, scale: 0.42 });
}

/** Letter box on its arm: a board held by the pillar and by a strut from its foot. */
function letters(e, top) {
  const y = top - 0.72, u = -WIDE / 2;
  beam("timber", e.at(u + 0.02, y, 0.08), e.at(u - 0.62, y + 0.01, 0.08), 0.035, GREY, false, 0.1);
  beam("timber", e.at(u + 0.02, y - 0.6, 0.08), e.at(u - 0.42, y - 0.03, 0.08), 0.04, GREY, false, 0.07);
  letterBox(e, u - 0.26, y + 0.225, -0.06, { wide: 0.4, high: 0.34, deep: 0.3, shade: 0xe3dcc3 });
}

function fence() {
  const head = POSTS.map(([x, z], k) => { const y = ground(x, z), lean = 0.05 * noise(k * 4.7) - 0.025, top = [x + lean, y + 1.12 + 0.1 * noise(k * 2.9), z + lean]; beam("timber", [x, y - 0.4, z], top, 0.052, worn(GREY, k * 1.7, 0.2).multiplyScalar(0.8), true); return y; });
  BAYS.forEach((boards, k) => {
    const [a, b] = [POSTS[k], POSTS[k + 1]], e = segment(a, b, -1);
    for (const [i, [p, q, paint]] of boards.entries()) beam("timber", e.at(-0.08, head[k] + p, 0.06 + 0.026 * (k % 2)), e.at(e.len + 0.08, head[k + 1] + q, 0.06 + 0.026 * (k % 2)), 0.024, worn(paint, k * 2.3 + i, 0.16), false, 0.13);
  });
}

export function addRedGateBank() {
  const e = segment(...GATE, -1), yaw = Math.atan2(e.normal[0], e.normal[1]), stand = (u) => { const [x, , z] = e.at(u, 0, 0); return [x, z]; };
  const top = pillar(stand(-WIDE / 2), yaw);
  pillar(stand(e.len + WIDE / 2), yaw);
  gate(e);
  letters({ ...e, at: (u, y, d) => e.at(u - WIDE / 2, y, d) }, top);
  fence();
}
