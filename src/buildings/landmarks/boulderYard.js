// Yard of chalet 72: open shed of round-faced boards on its concrete kerb (BD TOPO 2331805700), wall of big stones under it, boulders along the drive,
// rails, palisade of the garden, two huts by the lane. Photographs of December 2026, plan from the Savoie PCRS, roof of the shed from the IGN LiDAR.
import { color, mix, seedRandom } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { boulderAt, YARD } from "../../world/boulderYard.js";
import { lying } from "../boardFronts.js";
import { all, houseKit, roofing } from "../houseKit.js";
import { logPile } from "../logPile.js";
import { planSides } from "../planSides.js";
import { beam, box, fixtureBox, plank, segment, setDoor } from "../primitives.js";
import { snowStops } from "../roofFittings.js";
import { steelSheets } from "../steelSheets.js";
import { boulder, renderedWall } from "../stonework.js";
import { castSlab } from "../trough.js";
import { boarded, wood } from "./bendFarm.js";

const STEEL = 0x4e5459, SHEET = 0x626d72, GUTTER = 0x6d7678, KERB = 0xc9c4b6, STONE = color(0xc6beb0).multiplyScalar(1.5), BACKING = 0x33221a;
const HALF_LOG = color(0xe39c48).multiplyScalar(1.65), POST = color(0xd8954e).multiplyScalar(1.6), RAIL = color(0xc0a680).multiplyScalar(1.4), INSIDE = color(0xb87038).multiplyScalar(1.6);
const kit = houseKit(boulderAt), point = (u, v, y) => { const [x, z] = boulderAt(u, v); return [x, y, z]; };

/** Open shed: posts towards the yard, boards on the three other sides, gables open under the roof. */
function shed() {
  const [w, e, n, s, crest] = [1, 7, 16.05, 21.35, 4.05], roof = (u) => 52.64 - 0.411 * Math.abs(u - crest), floor = YARD + 0.03, plate = 51.13;
  const level = { foot: YARD - 0.3 }, lying = all([99, "timber", INSIDE, true]), top = () => plate;
  kit.wall([w, n], [w, s], -1, top, lying, level);
  kit.wall([w, n], [e, n], 1, top, lying, level);
  const f = kit.wall([w, s], [e, s], -1, top, lying, level);
  // Half logs lying between the posts of the south side, a brace in each end bay.
  const bays = [0.02, 2, 4, f.len - 0.02], rows = 13, tall = (plate - 0.14 - floor) / rows;
  for (let b = 1; b < bays.length; b++) for (let k = 0; k < rows; k++) beam("timber", f.at(bays[b - 1] + 0.06, floor + tall * (k + 0.5), 0.015), f.at(bays[b] - 0.06, floor + tall * (k + 0.5), 0.015), tall / 2 + 0.003, wood(HALF_LOG, k * 3 + b), true);
  for (const [k, u] of bays.entries()) fixtureBox(f, "timber", u, (floor + plate) / 2, 0.06, 0.15, plate - floor, 0.15, wood(POST, k));
  fixtureBox(f, "timber", f.len / 2, plate - 0.02, 0.07, f.len + 0.25, 0.2, 0.17, POST);
  for (const [a, b] of [[0.12, 0.62], [f.len - 0.12, f.len - 0.62]]) beam("timber", f.at(a, floor + 0.1, 0.115), f.at(b, plate - 0.14, 0.115), 0.1, wood(POST, 5), false, 0.05);
  // Open side: posts under the plate, struts.
  for (const [k, v] of [16.12, 18.9, 19.45].entries()) beam("timber", point(e - 0.08, v, YARD - 0.1), point(e - 0.08, v, plate), 0.16, wood(POST, k + 1), false, 0.16);
  for (const u of [w + 0.08, e - 0.08]) plank("timber", point(u, 15.6, plate + 0.1), point(u, 22, plate + 0.1), 0.15, 0.2, wood(POST, 2));
  plank("timber", point(crest, 15.55, roof(crest) - 0.23), point(crest, 22.05, roof(crest) - 0.23), 0.15, 0.22, wood(POST, 4));
  for (const v of [n, 18.9, s - 0.02]) {
    plank("timber", point(w - 0.05, v, plate + 0.08), point(e + 0.05, v, plate + 0.08), 0.13, 0.18, wood(POST, 3));
    plank("timber", point(crest, v, plate + 0.16), point(crest, v + 0.001, roof(crest) - 0.33), 0.13, 0.13, POST);
    beam("timber", point(crest, v, plate + 0.16), point(crest, v, roof(crest) - 0.33), 0.13, POST, false, 0.13);
  }
  for (const [v, k] of [[20.95, 1], [16.55, -1]]) beam("timber", point(e - 0.08, v + 0.38 * k, 50.6), point(e - 0.08, v - 0.1 * k, plate), 0.09, wood(POST, 6), false, 0.09);
  // Firewood along the back, two shelves.
  const back = kit.side([w + 0.06, n + 0.1], [w + 0.06, s - 0.1], 1);
  logPile(back, 0.2, 3.1, () => floor, (u) => floor + 1.35 + 0.05 * Math.sin(u * 3), 0.42, 7301, 0xc9a478);

  const plan = (points) => points.map((p) => boulderAt(...p)), across = (x, z) => 0.981 * (x - 92) + 0.192 * (z - 40), on = (x, z) => roof(across(x, z)), [west, east, north, south] = [0.45, 7.62, 15.45, 22.2];
  roofing([[plan([[west, north], [crest, north], [crest, south], [west, south]]), on, "zinc", STEEL], [plan([[crest, north], [east, north], [east, south], [crest, south]]), on, "zinc", STEEL]],
    ([x, , z]) => [(0.981 * (z - 40) - 0.192 * (x - 92)) / 1.6, across(x, z) / 1.6], { fascia: 0xc9c2ac, timber: 0xc09058, gutters: GUTTER });
  for (const [v, out] of [[north, -1], [south, 1]]) for (const u of [west, east]) {
    plank("paint", point(u, v + 0.02 * out, roof(u) - 0.01), point(crest, v + 0.02 * out, roof(crest) - 0.01), 0.05, 0.06, 0x8f9896);
    plank("timber", point(u, v + 0.012 * out, roof(u) - 0.12), point(crest, v + 0.012 * out, roof(crest) - 0.12), 0.03, 0.16, wood(0xd8cfb8, 2));
  }
  for (const q of [-1, 1]) plank("paint", point(crest + 0.085 * q, north, roof(crest) - 0.012), point(crest + 0.085 * q, south, roof(crest) - 0.012), 0.19, 0.012, 0x62686c);
  snowStops((v, u, y) => point(u, v, y), (u) => roof(u), crest, [north + 0.3, south - 0.4], [0.6, 1.75, 2.9, 5.2, 6.35, 7.42], 0.84);
}

/** Wall of big rough stones under its kerb of concrete, corner towards the drive. */
function stoneWall() {
  const line = [[-3.85, 21.72], [14.25, 21.72], [15.75, 19.65]].map((p) => boulderAt(...p)), top = YARD + 0.05, random = seedRandom(7340);
  renderedWall(line, { width: 0.3, topAt: () => top, shade: KERB, base: (x, z) => Math.min(ground(x, z), 48.3) - 0.7 });
  for (let i = 1; i < line.length; i++) {
    const e0 = segment(line[i - 1], line[i], 1), [cx, cz] = boulderAt(6, 17), mid = e0.at(e0.len / 2, 0, 1), base = e0.at(e0.len / 2, 0, 0);
    const e = Math.hypot(mid[0] - cx, mid[2] - cz) > Math.hypot(base[0] - cx, base[2] - cz) ? e0 : segment(line[i - 1], line[i], -1);
    // Piles side by side, each with stones of its own height: no courses.
    for (let u = 0; u < e.len;) {
      const wide = Math.min(mix(0.42, 0.8, random()), e.len - u + 0.2);
      for (let y = top - mix(0.28, 0.42, random()); ;) {
        const high = mix(0.2, 0.62, random() ** 1.3), long = wide * mix(0.95, 1.5, random()), [x, , z] = e.at(Math.min(u + wide * mix(0.3, 0.7, random()), e.len), 0, 0.1 + (top - y) * 0.16 + 0.1 * random());
        if (ground(x, z) > y - 0.05) break;
        boulder(x, y - high / 2, z, long * 0.56, high * 0.6, mix(0.22, 0.32, random()), e.yaw + (random() - 0.5) * 0.3, wood(STONE, Math.floor(random() * 9)), random() * 50);
        y -= high * 0.93;
      }
      u += wide * 0.9;
    }
  }
}

/** Boulders that hold the drive on the valley side. */
function driveStones() {
  const line = [[103.7, 62.35], [106, 63.1], [108.5, 64.25], [110.6, 64.95], [112.4, 65.75], [114.6, 66.9]], random = seedRandom(7360);
  for (let i = 1; i < line.length; i++) {
    const e = segment(line[i - 1], line[i], 1);
    for (let u = 0; u < e.len;) {
      const long = mix(0.6, 1.25, random()), [x, , z] = e.at(u + long / 2, 0, (random() - 0.5) * 0.25), high = mix(0.3, 0.46, random());
      boulder(x, ground(x, z) + high * 0.2, z, long * 0.54, high, mix(0.34, 0.5, random()), e.yaw + (random() - 0.5) * 0.4, wood(0xc3beb2, Math.floor(random() * 9)), random() * 50);
      u += long;
    }
  }
}

/** Two round rails on round posts, their feet painted white. `line` in the frame of the house; `foot`: level of a kerb. */
function rails(line, { high = 0.98, foot = null, step = 2.1, seed = 1 } = {}) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]].map((p) => boulderAt(...p)), n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    const at = (k) => { const t = k / n, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t); return [x, foot ?? ground(x, z), z]; };
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const [x, y, z] = at(k);
      beam("timber", [x, y + 0.18, z], [x, y + high, z], 0.052, wood(RAIL, k + seed), true);
      beam("paint", [x, y - 0.25, z], [x, y + 0.18, z], 0.056, 0xd9d8d0, true);
    }
    for (let k = 1; k <= n; k++) for (const h of [0.42, 0.86]) { const [p, q] = [at(k - 1), at(k)]; beam("timber", [p[0], p[1] + h * high, p[2]], [q[0], q[1] + h * high, q[2]], 0.043, wood(RAIL, k * 2 + seed), true); }
  }
}

/** Palisade of the garden: weathered boards lying between posts, a level cap. */
function palisade() {
  const [a, b] = [boulderAt(-0.3, -6.15), boulderAt(7.2, -5.3)], e = segment(a, b, 1), n = 4, step = e.len / n, old = color(0x9c948a).multiplyScalar(2.35);
  for (let k = 0; k <= n; k++) { const [x, , z] = e.at(step * k, 0, 0), y = ground(x, z); box("timber", x, y + 0.8, z, 0.1, 2.05, 0.1, e.yaw, wood(old, k)); }
  for (let k = 0; k < n; k++) {
    const u = step * (k + 0.5), levels = [0.1, 0.5, 0.9].map((t) => { const [x, , z] = e.at(step * (k + t), 0, 0); return ground(x, z); }), base = Math.min(...levels) - 0.05, top = Math.max(...levels) + 1.72, rows = Math.round((top - base) / 0.165);
    for (let r = 0; r < rows; r++) fixtureBox(e, "timber", u, base + ((top - base) * (r + 0.5)) / rows, r % 2 ? 0.024 : -0.024, step - 0.1, (top - base) / rows - 0.006, 0.022, wood(r % 2 ? old : old.clone().multiplyScalar(0.72), r * 3 + k));
    fixtureBox(e, "timber", u, top + 0.02, 0.003, step - 0.1, 0.04, 0.12, wood(old, k + 2));
  }
}

/** Hut of planks under a lean-to roof. `corners`: ground plan; `door`: [middle, width] along the first side, the one towards the lane. */
function hut(corners, high, rise, shade, door, doorShade, seed) {
  const local = houseKit((x, z) => [x, z]), foot = Math.max(...corners.map(([x, z]) => ground(x, z))) + 0.06, [a, b, c, d] = corners, front = segment(a, b, 1);
  const inside = (x, z) => (x - a[0]) * front.normal[0] + (z - a[1]) * front.normal[1], turn = inside(...c) > 0 ? -1 : 1, deep = Math.abs(inside(...c)), roof = (x, z) => foot + high + rise * (Math.abs(inside(x, z)) / deep);
  const low = Math.min(...corners.map(([x, z]) => ground(x, z))) - 0.3;
  for (const [k, [p, q]] of [[a, b], [b, c], [c, d], [d, a]].entries()) {
    const e = local.wall(p, q, turn, (x, z) => roof(x, z) - 0.02, all([foot, "aged", 0x9b968a], [99, "paint", BACKING]), { foot: low });
    boarded(e, 0, e.len, () => foot, (u) => { const [x, , z] = e.at(u, 0, 0); return roof(x, z) - 0.1; }, shade, { width: 0.2, seed: seed + k }, k ? [] : [[door[0] - door[1] / 2, door[0] + door[1] / 2, foot, foot + 1.68]]);
    if (!k) setDoor(e, door[0], foot + 0.01, door[1], 1.66, doorShade);
  }
  const grow = (p) => { const [mx, mz] = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], l = Math.hypot(p[0] - mx, p[1] - mz); return [mx + ((p[0] - mx) * (l + 0.3)) / l, mz + ((p[1] - mz) * (l + 0.3)) / l]; };
  const signed = (x, z) => foot + high + rise * ((inside(x, z) * Math.sign(inside(...c))) / deep);
  roofing([[corners.map(grow), signed, "paint", SHEET]], ([x, , z]) => [((x - a[0]) * front.along[0] + (z - a[1]) * front.along[1]) / 1.6, inside(x, z) / 1.6], { fascia: 0x7d7568, timber: 0x9a7a58, gutters: false });
  // Ribs of the sheets, down the slope.
  const wise = Math.sign(inside(...c)), run = deep + 0.4, down = rise > 0 ? (d) => run - d - 0.2 : (d) => d - 0.2;
  steelSheets((d, v, h) => {
    const q = wise * down(d), t = v - 0.2, x = a[0] + front.along[0] * t + front.normal[0] * q, z = a[1] + front.along[1] * t + front.normal[1] * q;
    return [x, signed(x, z) + h, z];
  }, () => run, 0, front.len + 0.4, { cap: 0x7a868b, stops: Infinity, turned: rise > 0 });
}

/** Tool hut by the lane (photograph p91): grey boards lying under its open gable, new wood on the side, porch on two posts under a ribbed steel roof. */
function gabledHut() {
  // `u` along the ridge from the meadow to the lane, `v` across towards the gate.
  const at = (u, v) => [119.34 - 0.38 * u - 0.925 * v, 64.35 + 0.925 * u - 0.38 * v], P = (u, v, y) => { const [x, z] = at(u, v); return [x, y, z]; };
  const [N, IN, S, W, E] = [-0.85, 0.05, 0.8, -1.05, 1.05], corners = [[N, W], [N, E], [S, W], [S, E]], foot = Math.max(...corners.map((p) => ground(...at(...p)))) + 0.05;
  const flat = foot + 1.66, top = (v) => flat + 0.72 - 0.42 * Math.abs(v), low = (u, v) => ground(...at(u, v)) - 0.3, f = planSides(at, { across: [N, IN], along: [W, E] });
  const grey = color(0x8c7a68).multiplyScalar(1.4), fresh = color(0xb8804a).multiplyScalar(1.4), dark = 0x2a2018;
  for (const [side, u] of [[f.west(N), N], [f.east(IN), IN]]) { side.panel("aged", W, E, (v) => low(u, v), foot, 0xa39e92); side.panel("paint", W, E, foot, flat, dark); lying(side, W, E, foot, flat, [], grey, { high: 0.17, seed: 5 + u }); }
  for (const [side, v] of [[f.north(W), W], [f.south(E), E]]) { side.panel("aged", N, IN, (u) => low(u, v), foot, 0xa39e92); side.panel("paint", N, IN, foot, flat, dark); lying(side, N, IN, foot, flat, [], fresh, { high: 0.17, seed: 9 + v }); }
  castSlab(P, [[IN, W], [S, W], [S, E], [IN, E]], () => foot, foot - 0.5, 0xa39e92, 3);
  for (const v of [W + 0.06, E - 0.06]) {
    beam("timber", P(S - 0.08, v, foot), P(S - 0.08, v, flat), 0.12, fresh);
    plank("timber", P(N, v, flat + 0.06), P(S + 0.12, v, flat + 0.06), 0.1, 0.12, fresh);
    beam("timber", P(S - 0.08, v, flat - 0.5), P(IN + 0.3, v, flat), 0.07, fresh);
  }
  for (const u of [N + 0.05, S - 0.08]) { plank("timber", P(u, W, flat + 0.06), P(u, E, flat + 0.06), 0.09, 0.12, fresh); beam("timber", P(u, 0, flat + 0.1), P(u, 0, top(0) - 0.2), 0.09, fresh); }
  plank("timber", P(N - 0.12, 0, top(0) - 0.19), P(S + 0.12, 0, top(0) - 0.19), 0.1, 0.14, fresh);
  const across = (x, z) => -0.925 * (x - 119.34) - 0.38 * (z - 64.35), on = (x, z) => top(across(x, z)), ring = (points) => points.map((p) => at(...p)), [n, s, w, e] = [-1.08, 1.08, -1.27, 1.27];
  roofing([[ring([[n, w], [s, w], [s, 0], [n, 0]]), on, "paint", SHEET], [ring([[n, 0], [s, 0], [s, e], [n, e]]), on, "paint", SHEET]], ([x, , z]) => [x / 1.6, z / 1.6], { fascia: 0x8a7a66, timber: 0xb08a5c, gutters: false });
  for (const side of [-1, 1]) steelSheets((d, u, h) => P(n + u, side * d, top(d) + h), () => e, 0, s - n, { cap: 0x7a868b, stops: Infinity, turned: side < 0 });
}

/** Rough pickets between two round rails before the hut of the drive. */
function pickets() {
  const e = segment([121.95, 64], [121.25, 66.05], 1), n = 11, step = e.len / n, base = (u) => { const [x, , z] = e.at(u, 0, 0); return ground(x, z); };
  for (let k = 0; k < n; k++) { const u = step * (k + 0.5), y = base(u); fixtureBox(e, "timber", u, y + 0.38, 0.03, step * 0.8, 0.86, 0.022, wood(0xa8906f, k)); }
  for (const h of [0.18, 0.72]) beam("timber", e.at(0, base(0) + h, 0.075), e.at(e.len, base(e.len) + h, 0.075), 0.045, wood(0xa8906f, 3), true);
  for (const u of [0, e.len]) { const y = base(u); beam("timber", e.at(u, y - 0.2, 0), e.at(u, y + 0.88, 0), 0.075, wood(0xa8906f, 5), true); }
}

export function addBoulderYard() {
  shed();
  stoneWall();
  driveStones();
  // Rails: on the kerb of the stone wall, on the edge of the yard to the west, along the meadow to the east.
  rails([[8, 21.72], [14.25, 21.72], [15.75, 19.65]], { foot: YARD + 0.05, step: 2.2 });
  rails([[-3.72, 21.72], [0.3, 21.72]], { foot: YARD + 0.05, step: 1.35, seed: 4 });
  renderedWall([[-2.5, 11.35], [-3.05, 16], [-3.72, 21.57]].map((p) => boulderAt(...p)), { width: 0.26, topAt: () => YARD + 0.05, shade: KERB, foot: 0.4 });
  rails([[-2.5, 11.35], [-3.05, 16], [-3.72, 21.72]], { foot: YARD + 0.05, seed: 7 });
  rails([[17.25, 9.2], [17.8, 14]], { seed: 11 });
  palisade();
  // Stack of split wood west of the shed, under two planks.
  const e = kit.side([-1.3, 21.2], [0.7, 21.2], -1);
  logPile(e, 0, 1.9, () => YARD, (u) => YARD + 1.32 - 0.12 * u, 0, 7380, 0xc2a07c, 0.45);
  for (const d of [-0.12, -0.36]) beam("timber", e.at(-0.15, YARD + 1.4, d), e.at(2.05, YARD + 1.17, d), 0.2, wood(RAIL, 4), false, 0.035);
  gabledHut();
  hut([[121.95, 76.75], [118.4, 75.75], [119.05, 73.6], [122.5, 74.6]], 2.25, -0.55, color(0x8a7a6a).multiplyScalar(1.45), [2.35, 0.85], color(0xa8552c).multiplyScalar(1.3), 61);
  pickets();
}
