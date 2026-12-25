// Chalet with the carved tulips (BD TOPO 216583878): three garages and a store on the yard, two balconies of sawn boards whose middle bays are cut out in
// tulips, gable of upright boards, open corner under the big roof with its door and its gate on the garden, solar collectors before a wall of big stones.
// South and east sides from three photographs of December 2026 (1 to 2 pixels of residual), roofs from the IGN LiDAR and the PCRS; the north and west sides,
// which no picture shows, follow the plan.
import * as T from "three";
import { color, mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { GARDEN, tulipAt, YARD } from "../../world/tulipChalet.js";
import { closedShutters, openShutters } from "../facades/helpers.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { beam, box, fixtureBox, object, openGlazing, paneWindow, plank, profile, sawnBoard, segment, setWindow } from "../primitives.js";
import { getBuildingContext } from "../context.js";
import { skyward, snowStops } from "../roofFittings.js";
import { boulder, crazyPaving } from "../stonework.js";
import { castSlab } from "../trough.js";
import { boarded, hole, wood } from "./bendFarm.js";
import { reshape } from "./heartChalet.js";

const RENDER = 0xeee1c9, STEEL = 0x545b60, CAP = 0x60655f, GUTTER = 0x6f7676, PIPE = 0xb9bdbc, BACKING = 0x2e1c14, FLOOR = 0x938b7d;
const BOARDS = color(0xb67238).multiplyScalar(1.8), INNER = color(0x9c5c32).multiplyScalar(1.65), GUARD = color(0x7c5a3c).multiplyScalar(1.3), RAIL = color(0x8b7a66).multiplyScalar(1.2);
const ROSE = color(0xc08a6c).multiplyScalar(1.5), SHUTTER = color(0xac6c3a).multiplyScalar(1.6), DARK = color(0x7c4a2c).multiplyScalar(1.8), OAK = color(0xb8783c).multiplyScalar(1.35);
const BEAM = color(0xb87c4a).multiplyScalar(1.6), LINTEL = color(0xc88a4a).multiplyScalar(1.7), DOOR = color(0x966638).multiplyScalar(1.35), EDGE = color(0x84735f).multiplyScalar(1.15);

/** Walls: west, east, back, garage front; the open corner starts at `LU` and `LV`. Balconies stand out to `OUT`. */
const W = 0.8, E = 13.2, N = -1.45, S = 7.7, LU = 10.2, LV = 2.9, OUT = 8.95, ATTIC = 47.95, BELT = 48.2;
/** Store under the low roof. */
const STORE = { w: -3.45, n: -0.5, s: 6.6 };
const RIDGE = 5.7, roof = (u) => 52.68 - (u < RIDGE ? 0.451 * (RIDGE - u) : 0.4456 * (u - RIDGE)), under = (u) => roof(u) - 0.12;
const low = (u) => 44.35 + 0.38 * (u + 3.75);
const kit = houseKit(tulipAt), point = (u, v, y) => { const [x, z] = tulipAt(u, v); return [x, y, z]; }, YAW = -Math.atan2(0.3663, 0.9305);
const white = [99, "plaster", RENDER], backing = [99, "paint", BACKING];
const soil = (u, v) => ground(...tulipAt(u, v));
const put = (material, u, v, y, su, sy, sv, shade) => { const [x, z] = tulipAt(u, v); box(material, x, y, z, su, sy, sv, YAW, shade); };

const shape = (ring) => new T.Shape(ring.map((p) => new T.Vector2(...p)));
const mirrored = (half) => [...half, ...half.map(([y, x]) => [y, -x]).reverse()].map(([y, x]) => [x, y]);
/** Pieces of the guards, 1 by 1: slat with two notches on each side, wavy post, panel with its three tulips. */
function pieces() {
  const slat = [[0.5, 0.485], [0.42, 0.485], [0.36, 0.41], [0.3, 0.24], [0.24, 0.2], [0.17, 0.3], [0.08, 0.43], [0, 0.485], [-0.16, 0.485], [-0.21, 0.39], [-0.26, 0.26], [-0.31, 0.25], [-0.37, 0.38], [-0.42, 0.485], [-0.5, 0.485]];
  const post = Array.from({ length: 25 }, (_, k) => [0.5 - k / 24, 0.41 + 0.09 * Math.cos((k / 24) * 8 * Math.PI)]);
  // Cut-outs in metres on a panel of 1.14 by 0.76.
  const flower = (x, y, size, turn) => [[-0.047, 0.055], [-0.022, 0.02], [0, 0.06], [0.022, 0.02], [0.047, 0.055], [0.044, -0.022], [0, -0.055], [-0.044, -0.022]].map(([a, b]) => [x + size * (a * Math.cos(turn) - b * Math.sin(turn)), y + size * (a * Math.sin(turn) + b * Math.cos(turn))]);
  const flip = (ring) => ring.map(([x, y]) => [-x, y]), side = [
    flower(0.175, 0.075, 0.9, -0.25),
    [[0.02, -0.115], [0.075, -0.05], [0.12, -0.015], [0.165, 0.005], [0.135, -0.045], [0.09, -0.09]],
    [[0.03, -0.185], [0.03, -0.155], [0.15, -0.14], [0.25, -0.095], [0.3, -0.02], [0.335, -0.005], [0.325, -0.085], [0.27, -0.155], [0.16, -0.19]],
  ];
  const panel = shape([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]]);
  for (const ring of [flower(0, 0.19, 1.05, 0), [[0, 0.115], [0.013, -0.03], [0, -0.15], [-0.013, -0.03]], ...side, ...side.map(flip)]) panel.holes.push(new T.Path(ring.map(([x, y]) => new T.Vector2(x / 1.14, y / 0.76))));
  const teeth = Array.from({ length: 5 }, (_, k) => k).flatMap((k) => [[-0.5 + k / 5, -0.2], [-0.5 + (k + 0.2) / 5, -0.4], [-0.5 + (k + 0.5) / 5, -0.5], [-0.5 + (k + 0.8) / 5, -0.4]]);
  return { slat: sawnBoard(shape(mirrored(slat))), post: sawnBoard(shape(mirrored(post))), panel: sawnBoard(panel), teeth: sawnBoard(shape([[-0.5, 0.5], ...teeth, [0.5, -0.2], [0.5, 0.5]])) };
}

/** Scalloped board from `a` to `b`, both on its upper edge. */
function scallops(cut, a, b, high, shade) {
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(run / 0.6)), yaw = -Math.atan2(b[2] - a[2], b[0] - a[0]), slope = (b[1] - a[1]) / run;
  for (let k = 0; k < n; k++) {
    const [x, y, z] = [0, 1, 2].map((i) => mix(a[i], b[i], (k + 0.5) / n));
    reshape(() => object(cut.teeth, "timber", x, y - high / 2, z, run / n, high, 0.024, yaw, wood(shade, k)), ({ p }, i) => { p[3 * i + 1] += slope * ((p[3 * i] - x) * Math.cos(yaw) - (p[3 * i + 2] - z) * Math.sin(yaw)); });
  }
}

/**
 * Guard along `e` over the level `floor`. `bays`: [from, to, "slats" or "panels"]; every bay stands between two sawn posts. Below: gap for the snow, board
 * against the slab and its scallops.
 */
function guard(cut, e, floor, bays, { ends = [true, true], skirt = true } = {}) {
  const top = floor + 1.1, from = bays[0][0], to = bays.at(-1)[1], put = (piece, u, y, d, w, h, thick, shade) => { const [x, , z] = e.at(u, 0, d); object(piece, "timber", x, y, z, w, h, thick, e.yaw, shade); };
  fixtureBox(e, "timber", (from + to) / 2, top - 0.02, 0.01, to - from + 0.12, 0.04, 0.13, RAIL);
  for (const [k, [a, b, kind]] of bays.entries()) {
    const c = (a + b) / 2, w = b - a - 0.1;
    fixtureBox(e, "timber", c, top - 0.085, -0.012, w, 0.09, 0.034, wood(GUARD, k + 1));
    fixtureBox(e, "timber", c, floor + 0.255, -0.012, w, 0.09, 0.034, wood(GUARD, k + 2));
    if (kind === "slats") {
      const n = Math.round(w / 0.1), step = w / n;
      for (let i = 0; i < n; i++) put(cut.slat, a + 0.05 + step * (i + 0.5), floor + 0.635, 0.012, step, 0.85, 0.022, wood(GUARD, i * 3 + k));
    } else {
      const m = kind === "panels" ? 2 : 1;
      for (let i = 0; i < m; i++) put(cut.panel, a + 0.05 + (w * (i + 0.5)) / m, floor + 0.635, 0.012, w / m - (m > 1 ? 0.03 : 0), 0.84, 0.024, wood(GUARD, i + k + 1).multiplyScalar(1.12));
      if (m > 1) fixtureBox(e, "timber", c, floor + 0.635, 0.03, 0.08, 0.86, 0.03, wood(GUARD, k));
    }
    if (skirt) fixtureBox(e, "timber", c, floor + 0.04, -0.008, w, 0.15, 0.036, wood(GUARD, k + 3));
  }
  if (skirt) scallops(cut, e.at(from, floor - 0.02, 0.018), e.at(to, floor - 0.02, 0.018), 0.09, wood(GUARD, 2));
  const posts = [...(ends[0] ? [from] : []), ...bays.slice(1).map(([a]) => a), ...(ends[1] ? [to] : [])];
  for (const [k, u] of posts.entries()) put(cut.post, u, floor + 0.5, 0.012, 0.115, 1.15, 0.075, wood(GUARD, k * 2).multiplyScalar(0.82));
}

/** Folding shutters, Z brace on each leaf; `low`: top of the first leaf, cut under the slope of the roof. */
function leaves(e, a, b, foot, top, shade, { off = 0, sides = [-1, 1], brace = 1, low = top } = {}) {
  const leaf = (b - a) / 2, full = top;
  for (const s of sides) {
    const c = (s < 0 ? a : b) + s * (0.03 + leaf / 2);
    top = s < 0 ? low : full;
    const h = (top - foot) / brace;
    closedShutters(e, c, (foot + top) / 2, leaf, top - foot, shade, { leaves: 1, off });
    for (let k = 0; k < brace; k++) beam("timber", e.at(c + s * (leaf / 2 - 0.07), foot + h * (k + 0.21), 0.088 + off), e.at(c - s * (leaf / 2 - 0.07), foot + h * (k + 0.79), 0.088 + off), 0.07, shade, false, 0.028);
  }
}

/**
 * Openings lined with boards, their window at the back of the wall. `list`: [from, to, foot, head] in metres along the wall; `stack(u)`: bands of the wall
 * beside them. Gives the bands to kit.wall; `lined` draws the reveals and the windows.
 */
function pierced(list, ends, stack) {
  const cuts = [...new Set([...ends, ...list.flatMap(([a, b]) => [a, b])])].sort((a, b) => a - b);
  return cuts.map((end, k) => {
    const mid = ((k ? cuts[k - 1] : 0) + end) / 2, skin = stack(mid), bands = [];
    let from = 0;
    for (const [, , foot, head] of list.filter(([a, b]) => mid > a && mid < b).sort((p, q) => p[2] - q[2])) {
      bands.push(...skin.filter(([level]) => level > from && level < foot), [foot, ...skin.find(([level]) => level >= foot).slice(1)], [head, null]);
      from = head;
    }
    return [end, [...bands, ...skin.filter(([level]) => level > from)]];
  });
}
function lined(e, [a, b, foot, head], shade, { deep = 0.24, door = false, out = 0.03 } = {}) {
  const at = (u, d) => e.at(u, 0, d), local = houseKit((u, d) => { const [x, , z] = at(u, d); return [x, z]; }), lid = () => head + 0.05, skin = all([99, "timber", shade]), foot2 = { foot };
  const back = segment([at(a, -deep)[0], at(a, -deep)[2]], [at(b, -deep)[0], at(b, -deep)[2]], 1), away = back.normal[0] * e.normal[0] + back.normal[1] * e.normal[1] > 0 ? 1 : -1;
  const inner = local.wall([a, -deep], [b, -deep], away, lid, skin, foot2);
  openGlazing(inner, (b - a) / 2, (foot + head) / 2 + (door ? -0.02 : 0), b - a - 0.13, head - foot - (door ? 0.08 : 0.13), OAK, door);
  for (const [u, toward] of [[a, 1], [b, -1]]) {
    const side = segment([at(u, -deep)[0], at(u, -deep)[2]], [at(u, out)[0], at(u, out)[2]], 1), turn = Math.sign((side.normal[0] * e.along[0] + side.normal[1] * e.along[1]) * toward);
    local.wall([u, -deep], [u, out], turn, lid, skin, foot2);
  }
  plank("timber", e.at(a, head + 0.012, (out - deep) / 2), e.at(b, head + 0.012, (out - deep) / 2), deep + out, 0.024, shade);
  if (!door) plank("timber", e.at(a, foot - 0.012, (out - deep) / 2), e.at(b, foot - 0.012, (out - deep) / 2), deep + out + 0.03, 0.024, shade);
}

/** Sectional door at the back of its reveal: four boards with their panels, row of panes above. */
function garageDoor(e, u, foot, top, w, front, { wicket = false, seed = 0 } = {}) {
  const h = top - foot, rows = 4, tall = h / rows, cells = 4;
  setWindow(e, u, (foot + top) / 2, w, h, 0, front, [() => {
    fixtureBox(e, "timber", u, (foot + top) / 2, 0, w, h, 0.02, BACKING);
    for (let r = 0; r < rows; r++) {
      const y = foot + tall * (r + 0.5);
      fixtureBox(e, "timber", u, y, 0.025, w, tall - 0.008, 0.035, wood(DOOR, r + seed));
      for (let k = 0; k < cells; k++) {
        const c = u - w / 2 + (w * (k + 0.5)) / cells;
        if (r === rows - 1) {
          fixtureBox(e, "timber", c, y, 0.045, 0.5, 0.33, 0.016, wood(DOOR, k + 1));
          fixtureBox(e, "paint", c, y, 0.054, 0.41, 0.24, 0.012, 0xdcdcd2);
        } else {
          fixtureBox(e, "timber", c, y, 0.044, 0.5, tall - 0.14, 0.012, wood(DOOR, r + k).multiplyScalar(0.8));
          fixtureBox(e, "timber", c, y, 0.052, 0.4, tall - 0.24, 0.018, wood(DOOR, r * 2 + k));
        }
      }
    }
    if (!wicket) { fixtureBox(e, "iron", u, foot + 0.12, 0.05, 0.14, 0.03, 0.03, 0xb9b6ac); return; }
    for (const q of [-0.27, 0.64]) fixtureBox(e, "timber", u + q, (foot + top) / 2, 0.055, 0.018, h, 0.02, wood(DOOR, 0).multiplyScalar(0.55));
    fixtureBox(e, "iron", u - 0.2, foot + 1, 0.075, 0.035, 0.2, 0.03, 0xc4c4be);
    fixtureBox(e, "iron", u - 0.14, foot + 1.04, 0.1, 0.12, 0.025, 0.025, 0xc4c4be);
  }, null]);
  fixtureBox(e, "timber", u, top + 0.095, 0.045, w + 0.2, 0.19, 0.12, wood(LINTEL, seed));
}

function southFront(cut) {
  const u = (s) => s - W, foot = { foot: YARD - 0.3 };
  // Storey of the garages.
  const g = kit.wall([W, S], [E, S], -1, () => GARDEN - 0.1, all(white), foot);
  for (const [k, c] of [2.44, 5.5, 8.5].entries()) garageDoor(g, u(c), YARD + 0.02, 44.63, 2.64, 0.26, { wicket: k === 2, seed: k });
  closedShutters(g, u(11.52), (YARD + 44.65) / 2, 2.04, 44.61 - YARD, color(0x985c38).multiplyScalar(1.5));
  for (const s of [-1, 1]) for (const y of [YARD + 0.45, YARD + 1.3, 44.35]) fixtureBox(g, "iron", u(11.52 + 0.62 * s), y, 0.105, 0.72, 0.045, 0.012, 0x4a453f);
  fixtureBox(g, "timber", u(11.52), 44.73, 0.045, 2.3, 0.19, 0.12, wood(LINTEL, 4));
  fixtureBox(g, "paint", u(10.2), 44.87, 0.09, 0.17, 0.13, 0.16, 0xc8c8c0);

  // First floor and gable, boards between two strips of render.
  const attic = [[2.5, 3.98, 49.5, 50.8], [6.48, 7.96, ATTIC + 0.02, 50.8]], first = [[2.65, 4.11, 46.45, 47.75], [6.2, 8.64, GARDEN + 0.02, 47.78]], shift = ([a, b, y0, y1]) => [u(a), u(b), y0, y1];
  const s = kit.wall([W, S], [LU, S], -1, under, pierced([...attic, ...first].map(shift), [u(1.15), u(9.38), 99], (q) => (q < u(1.15) || q > u(9.38) ? [white] : [[BELT, "plaster", RENDER], backing])), { ridge: RIDGE, foot: GARDEN - 0.15 });
  const top = (q) => under(q + W) - 0.03, look = { width: 0.19, spread: 0.34 }, vents = [[4.0, 4.2, 51.62, 51.82], [6.25, 6.45, 51.65, 51.85]];
  boarded(s, u(1.15), u(9.38), () => BELT - 0.03, top, BOARDS, { ...look, seed: 5 }, [...attic.map(shift), ...vents.map(([a, b, y0, y1]) => [u(a), u(b), y0, y1])]);
  for (const [k, opening] of attic.entries()) {
    const [a, b, y0, y1] = shift(opening), door = k > 0;
    lined(s, [a, b, y0, y1], BOARDS, { door, out: 0.115 });
    leaves(s, a, b, door ? y0 + 0.08 : y0, y1, ROSE, { off: 0.045, brace: door ? 2 : 1, low: door ? y1 : y1 - 0.24 });
  }
  // Rail over the joints of the boards, small frames of the vents.
  fixtureBox(s, "timber", u((3 + 8.45) / 2), 51.23, 0.075, 5.45, 0.14, 0.03, wood(BOARDS, 2));
  for (const [a, b, y0, y1] of vents) for (const q of [-1, 1]) { fixtureBox(s, "timber", u((a + b) / 2 + 0.115 * q), (y0 + y1) / 2, 0.06, 0.035, 0.27, 0.05, wood(BOARDS, 3)); fixtureBox(s, "timber", u((a + b) / 2), (y0 + y1) / 2 + 0.115 * q, 0.06, 0.2, 0.035, 0.05, wood(BOARDS, 1)); }
  lined(s, shift(first[0]), SHUTTER);
  openShutters(s, u(2.65), u(4.11), 46.45, 47.75, SHUTTER, {});
  lined(s, shift(first[1]), SHUTTER, { door: true });
  openShutters(s, u(6.2), u(8.64), GARDEN + 0.08, 47.78, SHUTTER, { fold: 2 });

  // Slabs of the balconies, the lower one round the corner to the terrace.
  castSlab(point, [[W - 0.3, S - 0.1], [W - 0.3, OUT], [E, OUT], [E, S - 0.1]], () => GARDEN, GARDEN - 0.18, FLOOR, 3);
  castSlab(point, [[1.68, S - 0.1], [1.68, OUT], [9.72, OUT], [9.72, S - 0.1]], () => ATTIC, ATTIC - 0.17, FLOOR, 3);
  for (const [a, b, y] of [[W - 0.3, E, GARDEN - 0.18], [1.68, 9.72, ATTIC - 0.17]]) castSlab(point, [[a, S - 0.1], [a, OUT], [b, OUT], [b, S - 0.1]], () => y, y + 0.02, RENDER, 0);
  const l = kit.side([W - 0.3, OUT], [E, OUT], -1), q = (p) => p - W + 0.3, m = kit.side([1.68, OUT], [9.72, OUT], -1), p = (t) => t - 1.68;
  guard(cut, l, GARDEN, [[0.02, q(1.92), "slats"], [q(1.92), q(3.3), "slats"], [q(3.3), q(5.84), "panels"], [q(5.84), q(7.12), "slats"], [q(7.12), q(8.39), "slats"], [q(8.39), q(10.8), "panels"], [q(10.8), q(12.01), "slats"], [q(12.01), l.len - 0.02, "slats"]]);
  guard(cut, m, ATTIC, [[0.02, p(3.16), "slats"], [p(3.16), p(4.64), "slats"], [p(4.64), p(6.99), "panels"], [p(6.99), p(8.36), "slats"], [p(8.36), m.len - 0.02, "slats"]]);
  for (const [t, y, orient, kind] of [[W - 0.3, GARDEN, -1, "slats"], [1.68, ATTIC, -1, "panel"], [9.72, ATTIC, 1, "panel"]]) guard(cut, kit.side([t, S + 0.05], [t, OUT - 0.06], orient), y, [[0.05, OUT - S - 0.11, kind]], { ends: [false, false] });
}

/** Open corner under the big roof: door of the house, window doors, frame of the roof on its post. */
function openCorner(cut) {
  const v = (t) => t - LV, window = [v(5.06), v(6.62), GARDEN + 0.02, 47.55];
  const w = kit.wall([LU, LV], [LU, S], 1, under, pierced([window], [v(6.82), 99], (q) => (q < v(6.82) ? [[BELT, "plaster", RENDER], backing] : [white])), { foot: GARDEN - 0.15 });
  boarded(w, 0.02, v(6.82), () => BELT, () => under(LU) - 0.03, INNER, { width: 0.33, spread: 0.2, seed: 11 });
  lined(w, window, INNER, { door: true });
  leaves(w, v(5.06), v(6.62), GARDEN + 0.08, 47.55, INNER, { brace: 2 });
  // Front door: glazed leaf under a low arch, ironwork before the glass.
  const [c, foot, head] = [v(3.52), GARDEN + 0.02, 47.6];
  setWindow(w, c, (foot + head) / 2, 0.98, head - foot, 0, 0.1, [() => {
    fixtureBox(w, "timber", c, (foot + head) / 2, 0, 0.98, head - foot, 0.02, BACKING);
    for (const s of [-1, 1]) fixtureBox(w, "timber", c + 0.44 * s, (foot + head) / 2, 0.07, 0.1, head - foot, 0.12, DARK);
    for (const [y, h] of [[head - 0.12, 0.24], [foot + 0.42, 0.84]]) fixtureBox(w, "timber", c, y, 0.05, 0.78, h, 0.06, DARK);
    for (const s of [-1, 1]) fixtureBox(w, "timber", c + 0.335 * s, foot + 1.5, 0.05, 0.11, 1.35, 0.06, DARK);
    fixtureBox(w, "timber", c, foot + 0.44, 0.085, 0.5, 0.5, 0.02, wood(DARK, 4));
    fixtureBox(w, "glass", c, foot + 1.5, 0.03, 0.56, 1.32, 0.012, 0xb9b09a);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) for (let i = 0; i < 6; i++) {
      const at = (a) => w.at(c + s * (0.13 - 0.1 * Math.cos(a)), foot + 1 + 0.3 * k + 0.12 * Math.sin(a), 0.062);
      beam("paint", at(i), at(i + 1), 0.008, 0x1d1b19, true);
    }
    for (const q of [-0.26, 0, 0.26]) beam("paint", w.at(c + q, foot + 0.86, 0.06), w.at(c + q, foot + 2.14, 0.06), 0.008, 0x1d1b19, true);
    fixtureBox(w, "iron", c - 0.36, foot + 1.02, 0.1, 0.03, 0.16, 0.04, 0x55504a);
  }, null]);

  const u = (t) => t - LU, side = [u(10.35), u(11.71), 46.42, 47.78];
  const n = kit.wall([LU, LV], [E, LV], -1, under, pierced([side], [12.1 - LU, 99], (q) => (q < 12.1 - LU ? [[48.45, "plaster", RENDER], backing] : [white])), { foot: GARDEN - 0.15 });
  boarded(n, 0.02, u(12.1), () => 48.45, (q) => under(q + LU) - 0.03, INNER, { width: 0.3, spread: 0.2, seed: 23 });
  lined(n, side, SHUTTER);
  openShutters(n, u(10.35), u(11.71), 46.42, 47.78, SHUTTER, { sides: "right", fold: 2 });

  // Post on the corner of the balcony, level beam, braces, sloping piece under the rafters; half post against the wall.
  const line = S - 0.12, [pu, head2] = [E - 0.1, 48.86];
  put("timber", pu, line, (GARDEN + head2) / 2, 0.17, head2 - GARDEN, 0.17, wood(BEAM, 1));
  put("timber", LU + 0.05, S - 0.05, (GARDEN + 50.42) / 2, 0.1, 50.42 - GARDEN, 0.12, wood(BEAM, 0));
  beam("timber", point(LU + 0.02, line, 48.94), point(E + 0.2, line, 48.94), 0.15, wood(BEAM, 2), false, 0.17);
  plank("timber", point(LU + 0.06, line, 50.13), point(12.74, line, 48.99), 0.13, 0.18, wood(BEAM, 4));
  beam("timber", point(pu - 0.04, line, 47.74), point(11.8, line, 48.9), 0.12, wood(BEAM, 3), false, 0.12);
  beam("timber", point(pu, line - 0.04, 47.78), point(pu, 6.45, 48.88), 0.12, wood(BEAM, 1), false, 0.12);
  beam("timber", point(pu, LV, 48.98), point(pu, S + 0.95, 48.98), 0.17, wood(BEAM, 2), false, 0.2);
  // Old cooking pot on its chain, lantern of the corner.
  const [x, z] = tulipAt(11.85, line);
  profile(x, 47.42, z, [[0.0, 0], [0.17, 0.01], [0.2, 0.05], [0.245, 0.3], [0.265, 0.31], [0.24, 0.31], [0.19, 0.05], [0, 0.04]], 0, "paint", 0x34322e, 22);
  beam("paint", [x, 47.98, z], [x, 48.86, z], 0.012, 0x3f3d39, true);
  for (const s of [-1, 1]) beam("paint", [x + 0.23 * s * 0.93, 47.72, z + 0.23 * s * 0.366], [x, 48, z], 0.009, 0x3f3d39, true);
  const [lx, lz] = tulipAt(12.4, 5.5);
  beam("paint", [lx, 48.95, lz], [lx, 49.5, lz], 0.007, 0x2c2a28, true);
  profile(lx, 48.62, lz, [[0.045, 0], [0.05, 0.02], [0.075, 0.2], [0.1, 0.21], [0.03, 0.29], [0.012, 0.33], [0, 0.33]], 0, "paint", 0x8a7a55, 8);

  // Floor: slab over the garages, level with the paving of the garden. Guard on the garden with its gate of two leaves.
  castSlab(point, [[E + 0.1, LV - 0.1], [LU, LV - 0.1], [LU, S], [E + 0.1, S]], () => GARDEN + 0.012, GARDEN - 0.18, FLOOR, 0);
  const e = kit.side([E, LV + 0.02], [E, OUT - 0.02], 1), q = (t) => t - LV - 0.02;
  guard(cut, e, GARDEN, [[0.05, q(3.83), "slats"]], { ends: [false, true], skirt: false });
  guard(cut, e, GARDEN, [[q(5.56), q(6.55), "slats"], [q(6.55), q(7.5), "slats"]], { ends: [true, false], skirt: false });
  guard(cut, e, GARDEN, [[q(7.68), q(OUT - 0.06), "slats"]], { ends: [false, false] });
  for (const [a, b] of [[3.89, 4.69], [4.71, 5.5]]) {
    const c1 = q((a + b) / 2), [gx, , gz] = e.at(c1, 0, 0.012), deep = GUARD.clone().multiplyScalar(0.85);
    object(cut.panel, "timber", gx, GARDEN + 0.5, gz, b - a - 0.08, 0.76, 0.022, e.yaw, wood(deep, 2));
    for (const y of [0.09, 0.92]) fixtureBox(e, "timber", c1, GARDEN + y, 0.012, b - a - 0.01, 0.09, 0.035, wood(deep, 3));
    for (const s of [-1, 1]) fixtureBox(e, "timber", c1 + s * ((b - a) / 2 - 0.035), GARDEN + 0.5, 0.012, 0.06, 0.92, 0.035, wood(deep, 1));
  }
}

function otherSides() {
  const v = (t) => t - N, high = 48.17;
  // Towards the garden: wide window, boards under the eave.
  const deep = { foot: YARD - 0.3 }, e = kit.wall([E, N], [E, LV], 1, under, [[v(-1.2), [white]], [v(2.14), [[high, "plaster", RENDER], backing]], [99, [white]]], deep);
  kit.wall([E, LV], [E, S], 1, () => GARDEN - 0.1, all(white), deep);
  boarded(e, v(-1.2), v(2.14), () => high - 0.03, () => under(E) - 0.03, INNER, { width: 0.2, seed: 31 });
  paneWindow(e, v(0.32), 47.18, 1.55, 1.22, { columns: 2, frame: DARK, pane: 0x59656c });
  leaves(e, v(-0.455), v(1.095), 46.57, 47.79, INNER);
  fixtureBox(e, "timber", v(0.32), 46.53, 0.06, 1.62, 0.06, 0.14, DARK);

  const w = kit.wall([W, N], [W, S], -1, under, [[v(-1.1), [white]], [v(7), [[high, "plaster", RENDER], backing]], [99, [white]]], deep);
  boarded(w, v(-1.1), v(7), () => high - 0.03, () => under(W) - 0.03, INNER, { width: 0.2, seed: 43 });
  for (const t of [1.1, 4.6]) { paneWindow(w, v(t), 47.18, 1.1, 1.1, { columns: 2, frame: OAK, pane: 0x59656c }); leaves(w, v(t) - 0.55, v(t) + 0.55, 46.63, 47.73, SHUTTER); }

  const u = (t) => t - W, n = kit.wall([W, N], [E, N], 1, under, [[u(1.15), [white]], [u(12.85), [[high, "plaster", RENDER], backing]], [99, [white]]], { ...deep, ridge: RIDGE }), attic = [[3.2, 4.4], [7.1, 8.3]];
  boarded(n, u(1.15), u(12.85), () => high - 0.03, (q) => under(q + W) - 0.03, BOARDS, { width: 0.19, seed: 57 }, attic.map(([a, b]) => hole(u((a + b) / 2), 50.05, b - a - 0.13, 1.07)));
  for (const [a, b] of attic) { openGlazing(n, u((a + b) / 2), 50.05, b - a - 0.13, 1.07, OAK); leaves(n, u(a), u(b), 49.45, 50.65, SHUTTER, { off: 0.045 }); }
  for (const t of [3.2, 7, 10.8]) { paneWindow(n, u(t), 47.18, 1.1, 1.1, { columns: 2, frame: OAK, pane: 0x59656c }); leaves(n, u(t) - 0.55, u(t) + 0.55, 46.63, 47.73, SHUTTER); }

  // Low store with the fourth door.
  const under2 = (t) => low(t) - 0.12, x = (t) => t - STORE.w, f = kit.wall([STORE.w, STORE.s], [W, STORE.s], -1, under2, all(white), deep);
  garageDoor(f, x(-1.13), YARD + 0.02, 44.28, 2.6, 0.2, { seed: 4 });
  kit.wall([STORE.w, STORE.n], [STORE.w, STORE.s], -1, under2, all(white), deep);
  kit.wall([STORE.w, STORE.n], [W, STORE.n], 1, under2, all(white), deep);
}

function roofs(cut) {
  const plan = (points) => points.map((p) => tulipAt(...p)), across = (x, z) => 0.9305 * (x - 127.3) + 0.3663 * (z - 83.1), depth = (x, z) => 0.9305 * (z - 83.1) - 0.3663 * (x - 127.3), on = (g) => (x, z) => g(across(x, z));
  const down = ([x, , z]) => [depth(x, z) / 1.6, across(x, z) / 1.6], look = { fascia: 0x8a7a68, timber: 0x9a5f3c, gutters: GUTTER }, near = (value, target) => Math.abs(value - target) < 0.03;
  const [w, e, n, s] = [-0.15, 14.52, -2.4, 9.1];
  roofing([[plan([[w, n], [RIDGE, n], [RIDGE, s], [w, s]]), on(roof), "zinc", STEEL], [plan([[RIDGE, n], [e, n], [e, s], [RIDGE, s]]), on(roof), "zinc", STEEL]], down, look);
  roofing([[plan([[-3.75, -0.75], [W - 0.01, -0.75], [W - 0.01, 7.68], [-3.75, 7.68]]), on(low), "zinc", STEEL]], down, { ...look, skip: (a, b) => near(across(a[0], a[2]), W - 0.01) && near(across(b[0], b[2]), W - 0.01) });
  // Verges: folded cap and a board sawn in small scallops.
  const verge = (g, v, a, b, out) => {
    plank("paint", point(a, v + 0.025 * out, g(a) + 0.005), point(b, v + 0.025 * out, g(b) + 0.005), 0.07, 0.13, CAP);
    scallops(cut, point(a, v + 0.012 * out, g(a) - 0.06), point(b, v + 0.012 * out, g(b) - 0.06), 0.21, EDGE);
  };
  for (const [v, out] of [[n, -1], [s, 1]]) { verge(roof, v, w, RIDGE, out); verge(roof, v, RIDGE, e, out); }
  verge(low, 7.68, -3.75, W - 0.02, 1); verge(low, -0.75, -3.75, W - 0.02, -1);
  for (const q of [-1, 1]) plank("tiles", point(RIDGE + 0.085 * q, n, roof(RIDGE) - 0.012), point(RIDGE + 0.085 * q, s, roof(RIDGE) - 0.012), 0.19, 0.012, 0x5b6267);

  // Purlins, their ends rounded off under the verge.
  const swan = sawnBoard(shape([[-0.5, 0.5], [0.5, 0.5], [0.44, 0.1], [0.2, -0.3], [-0.12, -0.5], [-0.5, -0.5]]));
  for (const [k, u] of [0.94, 2.6, 4.14, RIDGE, 7.27, 8.84, 10.32, 11.77, 13.2].entries()) for (const [a, b] of [[S - 0.1, s - 0.36], [N + 0.1, n + 0.36]]) {
    const y = roof(u) - 0.3, out = Math.sign(b - a), [x, z] = tulipAt(u, b + 0.13 * out);
    beam("timber", point(u, u > LU && out > 0 ? LV : a, y), point(u, b, y), 0.17, wood(BEAM, k), false, 0.24);
    object(swan, "timber", x, y, z, 0.26, 0.24, 0.17, YAW - (out * Math.PI) / 2, wood(BEAM, k).multiplyScalar(0.6));
  }
  swan.dispose();
  for (const u of [-3.4, -1.9, 0.2]) beam("timber", point(u, STORE.s - 0.1, low(u) - 0.25), point(u, 7.55, low(u) - 0.25), 0.12, wood(BEAM, 2), false, 0.18);

  const place = (v, u, y) => point(u, v, y);
  snowStops(place, (u) => roof(u), RIDGE, [n + 0.3, s - 0.3], [0.15, 1.3, 2.45, 3.6, 4.75, 6.5, 7.65, 8.8, 9.95, 11.1, 12.25, 13.4, 14.2]);
  snowStops(place, (u) => low(u), W, [-0.45, 7.4], [-3.45, -2.5]);

  // Big chimney of the garden side under its raised slab, steel cowl by the ridge.
  put("plaster", 9.75, -0.48, 51.4, 0.62, 1.7, 0.86, RENDER);
  put("paint", 9.75, -0.48, 52.29, 0.82, 0.08, 1.06, 0x9d998e);
  for (const a of [-1, 1]) for (const b of [-1, 1]) put("paint", 9.75 + 0.26 * a, -0.48 + 0.38 * b, 52.42, 0.08, 0.2, 0.08, 0xa9a59a);
  put("paint", 9.75, -0.48, 52.56, 0.86, 0.08, 1.1, 0x9d998e);
  put("paint", 4.65, 3.75, 52.52, 0.38, 1.12, 0.44, 0x33373a);
  for (const a of [-1, 1]) for (const b of [-1, 1]) put("paint", 4.65 + 0.16 * a, 3.75 + 0.19 * b, 53.13, 0.05, 0.18, 0.05, 0x33373a);
  put("paint", 4.65, 3.75, 53.24, 0.48, 0.07, 0.54, 0x2b2f32);

  // Rain pipe of the corner: from the eave to the wall, then down to the yard.
  const pipe = (...points) => { for (let k = 1; k < points.length; k++) beam("paint", points[k - 1], points[k], 0.048, PIPE, true); };
  pipe(point(e + 0.05, S + 0.12, 48.6), point(e - 0.02, S + 0.12, 48.42), point(E + 0.17, S + 0.12, 47.9), point(E + 0.17, S + 0.12, YARD - 0.05));
  pipe(point(w - 0.05, N - 0.12, 49.9), point(W - 0.1, N - 0.12, 49.35), point(W - 0.1, N - 0.12, soil(W - 0.1, N - 0.12) - 0.05));
}

/** Wall of big stones under its cast edge, planks before the drop, two solar collectors leaning on them. */
function collectors() {
  const [from, to, face] = [E + 0.02, 18.3, 7.22], random = seedRandom(8310);
  // Big flat stones bedded in the wall, under the cast edge.
  const e = kit.wall([from, face], [to, face], -1, () => 45.05, all([99, "masonry", 0xcfc2a4]), { foot: 42 });
  plank("plaster", point(from, face - 0.12, 45.19), point(to, face - 0.12, 45.19), 0.3, 0.36, 0xdccba6);
  for (let y = 44.98, row = 0; y > 42.3; row++) {
    const high = mix(0.38, 0.62, random());
    for (let u = row % 2 ? 0.05 : 0.02; u < e.len - 0.1;) {
      const long = Math.min(mix(0.75, 1.55, random()), e.len - u), [x, , z] = e.at(u + long / 2, 0, 0.02 + random() * 0.05);
      if (long > 0.3 && ground(x, z) < y - 0.12) boulder(x, y - high / 2, z, long * 0.56, high * 0.6, 0.13, e.yaw + (random() - 0.5) * 0.07, wood(color(0xc6b592).multiplyScalar(1.4), Math.floor(random() * 9)), random() * 50);
      u += long * 0.98;
    }
    y -= high * 0.96;
  }
  const f = kit.side([from + 0.1, 6.98], [to - 0.1, 6.98], -1), n = 33, step = f.len / n;
  for (let k = 0; k < n; k++) fixtureBox(f, "timber", step * (k + 0.5), 45.87, 0.02, step * 0.72, 0.92, 0.024, wood(INNER, k));
  for (const y of [45.5, 46.2]) fixtureBox(f, "timber", f.len / 2, y, -0.02, f.len, 0.08, 0.04, wood(INNER, 2));
  fixtureBox(f, "timber", f.len / 2, 46.36, 0.02, f.len + 0.1, 0.045, 0.15, RAIL);
  for (const u of [0, f.len / 2, f.len]) fixtureBox(f, "iron", u, 45.75, -0.07, 0.08, 1.2, 0.08, 0x3c3f40);

  // Collectors: a pane over fine tubes, in an aluminium frame.
  const at = (u, t, lift = 0) => point(u, mix(8.32, 7.06, t) - 0.56 * lift, mix(45.36, 46.22, t) + 0.83 * lift), frame = 0x747979;
  for (const [a, b] of [[14.5, 16.34], [16.38, 18.22]]) {
    sheet4([at(a, 0), at(b, 0), at(b, 1), at(a, 1)], 0x8f9595);
    sheet4([at(a, 0, 0.085), at(b, 0, 0.085), at(b, 1, 0.085), at(a, 1, 0.085)], 0x10162c);
    for (const [p, q] of [[[a, 0], [b, 0]], [[b, 0], [b, 1]], [[b, 1], [a, 1]], [[a, 1], [a, 0]]]) beam("paint", at(...p, 0.045), at(...q, 0.045), 0.055, frame, false, 0.1);
    for (let k = 1; k < 11; k++) beam("paint", at(a + 0.05, k / 11, 0.087), at(b - 0.05, k / 11, 0.087), 0.0035, 0x4c5880, true);
  }
  for (const u of [14.9, 16.36, 17.9]) { beam("iron", at(u, 0.04, -0.03), point(u, 7.3, 45.3), 0.022, 0xb4b8b8, true); beam("iron", at(u, 0.03, -0.03), at(u, 0.98, -0.03), 0.024, 0xb4b8b8, true); }
  beam("iron", at(14.42, 0.02, -0.03), at(18.3, 0.02, -0.03), 0.026, 0xc6cacb, true);
}

/** Flat sheet between four corners. */
function sheet4(corners, shade) {
  const { paint } = getBuildingContext().batches, [a, b, c, d] = skyward(corners), tone = color(shade), uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  paint.tri(a, b, c, tone, [uv[0], uv[1], uv[2]]);
  paint.tri(a, c, d, tone, [uv[0], uv[2], uv[3]]);
}

/** Garden: flagstones to the gate, firewood, table, ring of the apple tree, hearth, letter box and bench of the yard. */
function garden() {
  const tones = [0x9a9385, 0x8a8478, 0xa59d8c, 0x7f7b72], mortar = 0x7d7a6c;
  crazyPaving([[13.35, 3.5], [15.1, 3.6], [15.1, 6.3], [13.35, 6.7]].map((p) => tulipAt(...p)), GARDEN + 0.03, { size: 0.5, tones, mortar, seed: 5 });
  const e = kit.side([E, N], [E, LV], 1), q = (t) => t - N;
  logPile(e, q(-1.3), q(0.95), () => GARDEN, (u) => GARDEN + 1.02 - 0.1 * u, 0.5, 8320, 0xc9a478, 0.42);

  // Table and its two benches on trestles.
  const table = kit.side([15.3, -0.15], [15.3, 1.85], 1), grey = color(0x9a8f7e).multiplyScalar(1.2);
  for (let k = 0; k < 4; k++) fixtureBox(table, "timber", 1, GARDEN + 0.74, -0.27 + 0.18 * k, 2, 0.04, 0.172, wood(grey, k));
  for (const d of [-0.72, 0.72]) for (const k of [-1, 1]) fixtureBox(table, "timber", 1, GARDEN + 0.44, d + 0.07 * k, 2, 0.04, 0.132, wood(grey, k + 3));
  for (const u of [0.3, 1.7]) {
    for (const k of [-1, 1]) beam("timber", table.at(u, GARDEN - 0.03, 0.5 * k), table.at(u, GARDEN + 0.72, 0.2 * k), 0.07, wood(grey, 2), false, 0.09);
    for (const h of [0.4, 0.68]) beam("timber", table.at(u + 0.05, GARDEN + h, h < 0.5 ? -0.82 : -0.33), table.at(u + 0.05, GARDEN + h, h < 0.5 ? 0.82 : 0.33), 0.045, wood(grey, 4), false, 0.09);
  }
  // Edging stones round the old apple tree.
  for (let k = 0; k < 18; k++) { const a = (k * Math.PI) / 9, [x, z] = [143.5 + 0.62 * Math.cos(a), 92.1 + 0.62 * Math.sin(a)]; box("aged", x, ground(x, z) + 0.05, z, 0.2, 0.2, 0.09, Math.PI / 2 - a, wood(0xb3aa9b, k)); }
  // Hearth: rendered block, slab, back of dark stone.
  const [x, z] = tulipAt(22.55, 1.75), y = ground(x, z), yaw = YAW - 0.5;
  box("plaster", x, y + 0.42, z, 0.95, 1.05, 1.3, yaw, 0xdccba8);
  box("aged", x, y + 0.98, z, 1.08, 0.08, 1.42, yaw, 0xa7a193);

  // Letter box on its post, under two boards.
  const [bx, bz] = tulipAt(18.05, 12.78), g = ground(bx, bz), turn = -0.38, wise = [Math.cos(turn), -Math.sin(turn)];
  beam("timber", [bx, g - 0.2, bz], [bx, g + 0.72, bz], 0.07, 0xb07a4a, true);
  box("paint", bx, g + 0.96, bz, 0.36, 0.34, 0.3, turn, 0xa08f62);
  box("paint", bx - 0.152 * wise[1], g + 1.05, bz + 0.152 * wise[0], 0.28, 0.035, 0.012, turn, 0x857b62);
  for (const s of [-1, 1]) box("timber", bx + 0.2 * s * wise[0], g + 0.95, bz + 0.2 * s * wise[1], 0.025, 0.42, 0.36, turn, wood(RAIL, s + 2));
  for (const s of [-1, 1]) plank("timber", [bx, g + 1.3, bz], [bx + 0.31 * s * wise[0], g + 1.14, bz + 0.31 * s * wise[1]], 0.46, 0.025, wood(RAIL, s + 3));

  // Bench before the closed shutters.
  const b = kit.side([10.35, S + 0.35], [11.95, S + 0.35], -1), old = color(0x8d7352).multiplyScalar(1.2);
  for (const d of [-0.12, 0.06, 0.24]) fixtureBox(b, "timber", 0.8, YARD + 0.45, d, 1.6, 0.045, 0.165, wood(old, d * 20 | 0));
  for (const [k, h] of [0.68, 0.9].entries()) fixtureBox(b, "timber", 0.8, YARD + h, -0.24, 1.6, 0.13, 0.035, wood(old, k + 2));
  for (const t of [0.06, 1.54]) { fixtureBox(b, "timber", t, YARD + 0.47, -0.25, 0.08, 1, 0.07, wood(old, 1)); fixtureBox(b, "timber", t, YARD + 0.32, 0.3, 0.08, 0.68, 0.07, wood(old, 3)); fixtureBox(b, "timber", t, YARD + 0.68, 0.02, 0.09, 0.045, 0.62, wood(old, 4)); }
}

export function addTulipChalet() {
  const cut = pieces();
  southFront(cut);
  openCorner(cut);
  otherSides();
  roofs(cut);
  for (const piece of Object.values(cut)) piece.dispose();
  collectors();
  garden();
}
