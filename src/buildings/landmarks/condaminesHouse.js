// House of the Rue des Condamines, 16, 145 and 146 on the plan: white house under a two-slope roof, west wing in two steps,
// outer balconies and stairs, terrace over the garage and fenced yard. Nine panoramas of October 2024 (wRDzMK, grlYUJ, 9zSi7Q,
// sIo6om, Uo3ooU, 5YKehl, rqsbWm, S1Rk1U, NyFLvc) solved on the corners of the LiDAR roofs: within 15 cm.
import * as T from "three";
import { clamp, color, mix, seedRandom, smooth } from "../../core/utils.js";
import { GATE, TERRACE, YARD_KERB } from "../../world/condamines.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { closedShutters } from "../facades/helpers.js";
import { all, flight, houseKit, roofing } from "../houseKit.js";
import { beam, box, facadePanel, fixtureBox, object, plank as plankOf, polygonSurface, segment, setDoor, sawnBoard } from "../primitives.js";
import { plantFlower } from "../planting.js";
import { signBoard } from "../signBoards.js";
import { roofStack, skyward } from "../roofFittings.js";
import { rustySheets } from "../rustySheets.js";
import { steelSheets } from "../steelSheets.js";
import { castSlab } from "../trough.js";
import { corrugated } from "./logShelters.js";

// Origin in the corner between the house and its wing: u towards the east along the front, v towards the road.
const plan = (u, v) => [-123.05 + 0.992 * u - 0.124 * v, -120.9 + 0.124 * u + 0.992 * v], { side, wall } = houseKit(plan);
const local = (x, z) => [(x + 123.05) * 0.992 + (z + 120.9) * 0.124, (z + 120.9) * 0.992 - (x + 123.05) * 0.124];
const slope = (dx, dz, level) => (x, z) => level + dx * (x + 118.5) + dz * (z + 120);
const EAST = slope(-0.514, -0.0451, 91.435), WEST = slope(0.5072, 0.0462, 92.487), WING = slope(0.1763, 0.031, 90.005), LOW = slope(0.0978, 0.0099, 86.946);
const onPlan = (roof) => (u, v) => roof(...plan(u, v));
const main = (u, v) => Math.min(onPlan(EAST)(u, v), onPlan(WEST)(u, v)), wing = onPlan(WING), low = onPlan(LOW);
const RENDER = 0xe8dfca, RED = 0x8e4a34, SHUTTER = 0x94583c, SALMON = 0xb08264, CONCRETE = 0xb6b2a6, PLANK = 0xa68e74, METAL = 0x4d5659;
const DECK = 83.33, HIGH = 85.36, STEP = 2.0;

/** Boards of a wall from their uneven lower ends to the roof: they are the wall there. `spans`: [end, bottom]. */
function cladding(e, spans, roofAt) {
  let from = 0;
  for (const [end, bottom] of spans) {
    const to = Math.min(end, e.len), n = Math.max(1, Math.round((to - from) / 0.18)), wide = (to - from) / n;
    for (let k = 0; k < n; k++) {
      const u = from + wide * (k + 0.5), foot = bottom - 0.05 * (k % 2) + (((k * 7 + 3) % 5) / 4 - 0.5) * 0.07, top = roofAt(u) - 0.13;
      if (top - foot > 0.05) fixtureBox(e, "timber", u, (foot + top) / 2, 0.012 + 0.016 * (k % 2), wide + 0.01, top - foot, 0.034, color(RED).multiplyScalar(0.86 + 0.28 * (((k * 11 + 2) % 7) / 6)));
    }
    from = to;
  }
}

/** Rendered wall that stops under its boards. */
function facade(a, b, orient, roof, spans, options) {
  const e = side(a, b, orient);
  wall(a, b, orient, roof, spans.map(([end, bottom]) => [end, [[bottom + 0.07, "plaster", RENDER]]]), options);
  cladding(e, spans, (t) => { const s = t / e.len; return roof(mix(a[0], b[0], s), mix(a[1], b[1], s)); });
  return e;
}

/** Closed plank shutters on their straps, with a concrete sill for a window. */
function shutters(e, a, b, foot, top, sill = true, leaves = 2) {
  const u = (a + b) / 2, w = b - a, h = top - foot;
  closedShutters(e, u, (foot + top) / 2, w, h, SHUTTER, { leaves });
  for (const s of leaves === 2 ? [-1, 1] : [1]) for (const v of [0.12, 0.88]) fixtureBox(e, "paint", u + (leaves === 2 ? s * w * 0.27 : 0), foot + h * v, 0.108, leaves === 2 ? w * 0.42 : w * 0.8, 0.045, 0.012, 0x3b3330);
  if (sill) fixtureBox(e, "plaster", u, foot - 0.05, 0.09, w + 0.22, 0.09, 0.2, CONCRETE);
}

/** Plank cut with two waists, one metre high. */
function wavedPlank() {
  const n = 12, half = (t) => 0.5 * (0.85 + 0.15 * Math.cos(4 * Math.PI * t)), s = new T.Shape();
  for (let k = 0; k <= n; k++) s[k ? "lineTo" : "moveTo"](half(k / n), k / n - 0.5);
  for (let k = n; k >= 0; k--) s.lineTo(-half(k / n), k / n - 0.5);
  return sawnBoard(s);
}

/** Guard between two floor points: waved planks outside two salmon tubes and a hand-rail. */
function guard(plank, a, b, { height = 0.95, posts = 2, out = 1 } = {}) {
  const e = segment([a[0], a[2]], [b[0], b[2]], out), n = Math.max(2, Math.round(e.len / 0.205)), floor = (u) => mix(a[1], b[1], u / e.len);
  for (let k = 0; k < n; k++) {
    const u = (e.len * (k + 0.5)) / n, [x, y, z] = e.at(u, floor(u) + 0.07 + (height - 0.1) / 2, 0.035);
    object(plank, "timber", x, y, z, 0.145, height - 0.1, 0.026, e.yaw, color(PLANK).multiplyScalar(0.82 + 0.34 * (((k * 7 + 3) % 6) / 5)));
  }
  for (const h of [0.2, 0.74, height + 0.02]) beam("paint", e.at(0, a[1] + h, 0), e.at(e.len, b[1] + h, 0), h > 0.8 ? 0.055 : 0.035, SALMON);
  for (let k = 0; k <= posts; k++) { const u = 0.03 + ((e.len - 0.06) * k) / posts; beam("paint", e.at(u, floor(u) - 0.06, 0), e.at(u, floor(u) + height, 0), 0.045, SALMON); }
}

function walls() {
  // Front, on the yard: five shuttered openings on two storeys, a row of small ones under the balcony.
  const s = facade([0, 0], [7.58, 0], -1, main, [[0.45, 87.7], [6.43, 88.7], [99, 87.67]], { ridge: 3.5 });
  shutters(s, 1.6, 2.87, 87.22, 88.58);
  shutters(s, 4.58, 5.73, 87.2, 88.56);
  shutters(s, 1.65, 2.85, DECK + 0.03, 85.56, false);
  shutters(s, 4.58, 5.75, DECK + 0.03, 85.6, false);
  shutters(s, 1.46, 2.07, 81.75, 82.44, true, 1);
  shutters(s, 5.1, 5.72, 81.85, 82.53, true, 1);
  const p = s.at(3.48, 0, 0.3), step = ground(p[0], p[2]);
  setDoor(s, 3.48, step + 0.01, 0.8, 1.68, 0x8a4a31);
  fixtureBox(s, "glass", 3.48, step + 1.32, 0.13, 0.26, 0.26, 0.02, 0x707a7c);
  fixtureBox(s, "timber", 3.65, 90.0, 0.06, 1.15, 0.62, 0.03, RED);
  fixtureBox(s, "plaster", 3.65, 89.66, 0.1, 1.2, 0.06, 0.12, CONCRETE);
  // East front over the terrace, from the road to the back.
  const e = facade([7.58, 0], [7.37, -9.1], -1, main, [[1.25, 87.97], [3.93, 88.74], [5.7, 87.94], [8.42, 88.74], [99, 87.94]]);
  shutters(e, 1.93, 3.16, 87.5, 88.72);
  shutters(e, 6.45, 7.66, 87.5, 88.72);
  shutters(e, 1.92, 3.16, 85.15, 86.33);
  shutters(e, 6.44, 7.65, 85.15, 86.34);
  shutters(e, 4.5, 5.42, TERRACE + 0.03, 86.36, false);
  for (const [w, u, y] of [[s, 3.65, 85.65], [e, 5.04, 86.78]]) object(new T.SphereGeometry(0.5, 10, 8), "paint", ...w.at(u, y, 0.1), 0.2, 0.2, 0.17, w.yaw, 0xd9d8d2);
  // Blind back wall and the strip of the west front above the wing.
  const n = facade([-0.1, -9.74], [7.37, -9.1], 1, main, [[1.2, 87.9], [6.3, 88.7], [99, 87.9]], { ridge: 3.5 });
  fixtureBox(n, "plaster", 3.6, 89.7, 0.1, 1.1, 0.06, 0.12, CONCRETE);
  const w = side([-0.1, -9.74], [0, 0], -1), over = (t) => { const v = -9.74 + t; return wing(0, Math.max(v, -4.6)) - 0.1; };
  wall([-0.1, -9.74], [-0.05, -4.6], -1, main, all([88.05, "plaster", RENDER]));
  cladding(side([-0.1, -9.74], [-0.05, -4.6], -1), [[99, 88]], (t) => main(-0.08, -9.74 + t));
  facadePanel(w, "timber", 5.14, w.len, over(5.14), over(w.len), main(-0.05, -4.6) - 0.1, main(0, 0) - 0.1, color(RED));

  // West wing: upper step against the house, lower one with the garage.
  facade([-4.77, -4.55], [-0.05, -4.55], 1, wing, [[99, 87.3]]);
  facade([-4.77, -4.55], [-4.77, STEP], -1, wing, [[99, 87.2]]);
  wall([-4.77, STEP], [0, STEP], -1, wing, [[99, [[99, "timber", RED]]]], { foot: 85.9 });
  const u = facade([0, 0], [0, STEP], 1, wing, [[1.25, 87.55], [99, 87.05]]);
  shutters(u, 0.08, 0.86, HIGH + 0.03, 87.5, false, 1);
  shutters(u, 0.06, 0.88, DECK + 0.03, 85.2, false, 1);
  facade([-4.77, STEP], [-4.77, 7.37], -1, low, [[4.5, 85.3], [99, 84.8]]);
  const l = facade([0, STEP], [0, 7.37], 1, low, [[4.42, 85.33], [99, 84.8]]);
  shutters(l, 2.0, 3.2, DECK + 0.03, 85.26, false);
  const yard = (edge, t) => { const [x, , z] = edge.at(t, 0, 0.3); return ground(x, z); };
  setDoor(l, 2.65, yard(l, 2.65) + 0.01, 0.92, 1.5, 0x8a4a31);
  setDoor(u, 0.58, yard(u, 0.58) + 0.01, 0.86, 1.72, 0x8a4a31);
  const g = facade([-4.77, 7.37], [0, 7.37], -1, low, [[0.82, 84.8], [3.87, 85.38], [99, 84.77]]);
  shutters(g, 1.74, 3.08, 83.92, 85.24);
  const foot = Math.min(yard(g, 1.2), yard(g, 3.55)), top = 82.5;
  fixtureBox(g, "paint", 2.38, (foot + top) / 2 + 0.03, 0.03, 2.5, top - foot + 0.06, 0.07, 0x4e5254);
  fixtureBox(g, "zinc", 2.38, (foot + top) / 2, 0.07, 2.36, top - foot, 0.05, 0xb3b8b8);
  for (let k = 1; k < 8; k++) fixtureBox(g, "zinc", 1.2 + (2.36 * k) / 8, (foot + top) / 2, 0.1, 0.035, top - foot - 0.04, 0.02, 0x8b9293);
}

function roofs() {
  const uv = ([x, y, z]) => { const [u, v] = local(x, z); return [v * 0.28, u * 0.25 + y * 0.14]; }, tone = 0x4b5358, look = { fascia: METAL, timber: 0x8a5138 };
  const at = (z) => { const k = -(1.052 + 0.0913 * (z + 120)) / 1.0212; return [k - 118.5, z]; }, [south, north] = [at(-119.47), at(-130.63)];
  roofing([[[south, [-114.5, -118.87], [-113.45, -129.55], north], EAST, "paint", tone], [[north, [-123.35, -131.68], [-124.45, -120.1], south], WEST, "paint", tone]], uv, look);
  // Ribs and staggered snow stops, as on photograph p88 of December 2026.
  const long = 10.9, ribs = (roof, [a, b], turned) => {
    const to = (d, v) => { const t = v / long, p = [mix(south[0], north[0], t), mix(south[1], north[1], t)], q = [mix(a[0], b[0], t), mix(a[1], b[1], t)], k = d / Math.hypot(q[0] - p[0], q[1] - p[1]); return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
    steelSheets((d, v, h) => { const [x, z] = to(d, v); return [x, roof(x, z) + h, z]; }, (v) => { const t = v / long; return Math.hypot(mix(a[0], b[0], t) - mix(south[0], north[0], t), mix(a[1], b[1], t) - mix(south[1], north[1], t)); }, 0.1, long - 0.1, { cap: 0x565f64, dark: 0x23282b, stops: 1.9, turned });
  };
  ribs(EAST, [[-114.5, -118.87], [-113.45, -129.55]], true);
  ribs(WEST, [[-124.45, -120.1], [-123.35, -131.68]], false);
  const corner = plan(-0.05, 0.02);
  roofing([[[[-128.12, -127.05], plan(-0.1, -5.15), corner, plan(-0.05, 2.7), [-128.95, -118.7]], WING, "paint", tone], [[corner, plan(0.64, 0.02), plan(0.64, 2.7), plan(-0.05, 2.7)], WING, "paint", tone]], uv, look);
  roofing([[[plan(-5.42, STEP + 0.03), plan(0.48, STEP + 0.03), plan(0.48, 7.85), plan(-5.44, 8.02)], LOW, "paint", tone]], uv, look);
  roofStack([-117.38, -124.17], EAST(-117.38, -124.17) - 0.4, 92.5, 0.46, -0.124, 0xa8a59d);
  roofStack([-118.34, -129.3], EAST(-118.34, -129.3) - 0.4, 92.78, 0.46, -0.124, 0xa8a59d);
  roofStack([-126.95, -120.2], WING(-126.95, -120.2) - 0.4, 90.0, 0.42, -0.124, 0x8d8a83);
}

/** Outer balconies with their two flights, on round posts. */
function balconies(plank) {
  const { batches } = getBuildingContext(), grey = color(CONCRETE), at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; }, D = 0.95, OUT = 1.8, END = 6.3, HEAD = 5.2;
  const slab = (outline, level, thick) => {
    const ring = outline.map(([u, v]) => plan(u, v));
    polygonSurface(ring, batches.plaster, grey, () => level);
    polygonSurface(ring, batches.plaster, grey, () => level - thick, true);
    ring.forEach((p, k) => {
      const q = ring[(k + 1) % ring.length], [a, b] = [outline[k], outline[(k + 1) % ring.length]];
      if (a[0] === b[0] && a[0] === 0 || a[1] === b[1] && a[1] === 0) return;
      const e = segment(p, q, 1);
      facadePanel(e, "plaster", 0, e.len, level - thick, level - thick, level, level, grey);
    });
  };
  // One slab in L from the head of the east flight to the landing of the west one.
  slab([[0, 0], [0, END], [OUT, END], [OUT, HEAD], [D, HEAD], [D, D], [6.1, D], [6.1, 0]], DECK, 0.19);
  slab([[0, 0], [0, 2.03], [0.8, 2.03], [0.8, 0]], HIGH, 0.16);
  const rail = (a, b, options) => guard(plank, at(...a), at(...b), { out: -1, ...options });
  rail([0.03, END - 0.03, DECK], [OUT - 0.03, END - 0.03, DECK], { posts: 1 });
  rail([OUT - 0.03, END - 0.03, DECK], [OUT - 0.03, HEAD, DECK], { posts: 1 });
  rail([D - 0.03, HEAD - 0.02, DECK], [D - 0.03, D - 0.03, DECK], { posts: 3 });
  rail([D - 0.03, D - 0.03, DECK], [6.1, D - 0.03, DECK], { posts: 3 });
  rail([0.03, 2.0, HIGH], [0.77, 2.0, HIGH], { posts: 1, height: 0.9 });
  rail([0.77, 2.0, HIGH], [0.77, 0.03, HIGH], { posts: 1, height: 0.9 });
  // Flights: towards the house along the wing, towards the garage along the front.
  const yard = (u, v) => ground(...plan(u, v));
  const down = (from, to, width, count) => flight({ from: [...plan(...from), DECK], to: [...plan(...to), yard(...to)], width, count }, CONCRETE, "plaster");
  down([1.38, HEAD], [1.38, 2.62], 0.82, 12);
  rail([OUT - 0.03, HEAD, DECK], [OUT - 0.03, 2.62, yard(1.8, 2.62) + 0.12], { posts: 2 });
  down([6.1, 0.5], [8.2, 0.5], 0.9, 10);
  rail([6.1, D - 0.03, DECK], [8.2, D - 0.03, yard(8.2, 0.9) + 0.12], { posts: 2 });
  for (const [u, v] of [[1.55, 5.95], [0.78, 2.3], [2.3, 0.78], [5.8, 0.78]]) beam("plaster", at(u, v, yard(u, v) - 0.1), at(u, v, DECK - 0.18), 0.19, 0xdedbd2, true);
}

/** Terrace over the garage, its retaining walls and the walls towards the lane. */
function terrace(plank) {
  const { batches } = getBuildingContext(), grey = color(CONCRETE), aged = batches.aged ? "aged" : "plaster";
  const [SW, SE, NE, NW] = [plan(7.58, 0.02), [-111.78, -119.72], [-111.33, -128.42], plan(7.38, -8.75)];
  polygonSurface([SW, SE, NE, NW], batches[batches.roughcast ? "roughcast" : "plaster"], color(0xbfae8e), () => TERRACE);
  const front = segment(SW, SE, -1), east = segment(SE, NE, -1), foot = (e, u) => { const [x, , z] = e.at(u, 0, 0.25); return ground(x, z); };
  for (const e of [front, east]) facadePanel(e, "plaster", 0, e.len, TERRACE - 0.17, TERRACE - 0.17, TERRACE, TERRACE, grey, 0.08);
  polygonSurface([SE, front.at(front.len, 0, 0.08), front.at(0, 0, 0.08), SW].map((p) => (p.length === 3 ? [p[0], p[2]] : p)), batches.plaster, grey, () => TERRACE);
  polygonSurface([NE, east.at(east.len, 0, 0.08), east.at(0, 0, 0.08), SE].map((p) => (p.length === 3 ? [p[0], p[2]] : p)), batches.plaster, grey, () => TERRACE);
  // Garage door between its two piers.
  const [a, b, top] = [0.78, 3.12, 83.5], sill = Math.max(foot(front, a), foot(front, b)), bottom = Math.min(foot(front, 0), foot(front, front.len)) - 0.25;
  for (const [s, t] of [[0, a], [b, front.len]]) facadePanel(front, "plaster", s, t, bottom, bottom, top, top, color(RENDER));
  facadePanel(front, "plaster", 0, front.len, top, top, TERRACE - 0.17, TERRACE - 0.17, color(RENDER));
  fixtureBox(front, "paint", (a + b) / 2, (sill + top) / 2, -0.03, b - a, top - sill, 0.06, 0xc3c4c0);
  for (let k = 1; k < 15; k++) fixtureBox(front, "paint", a + ((b - a) * k) / 15, (sill + top) / 2, 0.004, 0.02, top - sill, 0.01, 0x9c9e9a);
  for (let k = 0; k < 4; k++) {
    const [s, t] = [(east.len * k) / 4, (east.len * (k + 1)) / 4], [p, q] = [foot(east, s) - 0.25, foot(east, t) - 0.25], under = TERRACE - 0.17;
    if (Math.min(p, q) < under) facadePanel(east, aged, s, t, Math.min(p, under), Math.min(q, under), under, under, color(0xb5afa0));
  }
  const rail = (p, q, posts) => guard(plank, [p[0], TERRACE, p[1]], [q[0], TERRACE, q[1]], { out: -1, height: 0.98, posts });
  rail([-114.35, -120.02], [-111.82, -119.77], 1);
  rail([-111.82, -119.77], [-111.4, -128.38], 5);
  rail([-111.4, -128.38], [-113.4, -128.75], 1);
  corner();
  // Beige meter cabinet against the wall, sunk in the weeds of the verge.
  const lane = segment([-111.68, -121.2], [-111.64, -122.0], -1), box0 = foot(lane, 0.4) - 0.1;
  fixtureBox(lane, "paint", 0.4, (box0 + 83.84) / 2, 0.2, 0.62, 83.84 - box0, 0.26, 0xa9a594);
  for (const y of [83.18, 83.21]) fixtureBox(lane, "paint", 0.4, y, 0.332, 0.62, 0.008, 0.006, 0x7f7c6e);
}

/** Old stone wall between the yard and the lane, its render half gone, under a thick cement coping; street name, low pillar of the gate and letter boxes. */
function corner() {
  const kit = houseKit((x, z) => [x, z]), [A, B, C, D] = [[-112.28, -119.74], [-111.7, -119.74], [-111.74, -117.4], [-112.32, -117.4]], top = 83.72;
  const old = all([99, "limed", 0xcfc6b0]), under = () => top;
  kit.wall(B, C, 1, under, old);
  kit.wall(D, C, -1, under, old);
  kit.wall(A, D, -1, under, old);
  castSlab((x, z, y) => [x, y, z], [[-112.36, -119.74], [-111.62, -119.74], [-111.66, -117.32], [-112.4, -117.32]], () => top + 0.08, top - 0.01, 0xb4ae9d);
  signBoard("rueCondamines", segment(D, C, -1), 0.25, 83.45, 0.03, { thick: 0.02 });
  // Stub of wall that holds the rail of the gate.
  const y = ground(-112.4, -117.1);
  box("plaster", -112.32, y + 0.28, -117.16, 0.42, 0.86, 0.46, 0.05, 0xc3bcab);
  // Three boxes side by side on two posts, their flaps towards the road.
  const row = segment([-111.42, -118.08], [-110.42, -118.36], -1), base = ground(-110.9, -118.3) + 1.02;
  for (const u of [0.24, 0.8]) { const p = row.at(u, 0, -0.12), q = ground(p[0], p[2]); beam("timber", [p[0], q - 0.07, p[2]], [p[0], base, p[2]], 0.056, 0xa09484); }
  fixtureBox(row, "timber", 0.52, base + 0.015, -0.17, 1.02, 0.03, 0.3, 0x8a7d6c);
  for (const [k, shade] of [0xc6c1aa, 0xc2bda8, 0xc4c3bb].entries()) {
    const u = 0.19 + k * 0.33, c = base + 0.18;
    fixtureBox(row, "paint", u, c, -0.17, 0.3, 0.3, 0.34, shade);
    fixtureBox(row, "paint", u, base + 0.34, -0.165, 0.316, 0.022, 0.37, shade);
    fixtureBox(row, "paint", u, c + 0.065, 0.006, 0.24, 0.045, 0.012, color(shade).multiplyScalar(0.72));
    fixtureBox(row, "paint", u + 0.05, c - 0.015, 0.004, 0.1, 0.035, 0.008, 0xe9e7dd);
    fixtureBox(row, "paint", u - 0.1, c - 0.01, 0.006, 0.024, 0.024, 0.012, 0x4a4a46);
  }
  // Weeds that took the foot of the walls.
  const random = seedRandom(1616);
  for (let k = 0; k < 46; k++) {
    const z = -118.6 - 5.6 * random(), x = -111.45 + 0.9 * random() ** 1.6;
    if (z > -119 && x > -111.2) continue;
    plantFlower(k % 7 ? "greens" : "dry", x, ground(x, z) - 0.02, z, { size: 0.24 + 0.34 * random(), yaw: random() * 6.28, seed: Math.floor(random() * 99), high: 0.1 });
  }
}

/** Plank fence on its kerb and sliding gate, closed. */
function fence(plank) {
  YARD_KERB.slice(1).forEach(([x1, z1, y1], k) => {
    const [x0, z0, y0] = YARD_KERB[k], e = segment([x0, z0], [x1, z1], -1), n = Math.ceil(e.len / 1.5);
    for (let i = 0; i < n; i++) fixtureBoxAlong(e, (e.len * i) / n, (e.len * (i + 1)) / n, mix(y0, y1, i / n), mix(y0, y1, (i + 1) / n));
    guard(plank, [x0, y0 + 0.1, z0], [x1, y1 + 0.1, z1], { out: -1, height: 1.02, posts: Math.round(e.len / 2.1) });
  });
  const [[x0, z0, y0], [x1, z1, y1]] = GATE;
  beam("zinc", [x0, y0 + 0.02, z0], [x1, y1 + 0.02, z1], 0.07, 0x9aa0a0);
  guard(plank, [x0, y0 + 0.05, z0], [x1, y1 + 0.05, z1], { out: -1, height: 1.05, posts: 2 });
  box("plaster", x1 + 0.2, y1 + 0.32, z1 + 0.02, 0.28, 1.2, 0.3, 0.4, 0xb5b0a3);
}

/** One length of kerb following the slope of the lane. */
function fixtureBoxAlong(e, a, b, ya, yb) {
  const { batches } = getBuildingContext(), stone = color(0xb7b2a5);
  for (const [d, turn] of [[0.09, 1], [-0.09, -1]]) {
    const f = turn > 0 ? e : segment(e.b, e.a, -1), [s, t] = turn > 0 ? [a, b] : [e.len - b, e.len - a], [p, q] = turn > 0 ? [ya, yb] : [yb, ya];
    facadePanel(f, "plaster", s, t, p - 0.25, q - 0.25, p + 0.1, q + 0.1, stone, Math.abs(d));
  }
  const level = (x, z) => { const u = (x - e.a[0]) * e.along[0] + (z - e.a[1]) * e.along[1]; return mix(ya, yb, clamp((u - a) / (b - a))) + 0.1; };
  polygonSurface([e.at(a, 0, -0.09), e.at(b, 0, -0.09), e.at(b, 0, 0.09), e.at(a, 0, 0.09)].map(([x, , z]) => [x, z]), batches.plaster, stone, level);
}

/** Tool shed west of the wing: old corrugated sheets towards the road and the house, a braced door between them, grey boards behind, rust in squares on the roof. */
function shed() {
  const kit = houseKit((x, z) => [x, z]), roof = (x, z) => 84.843 + 0.04989 * (x + 121) - 0.19916 * (z + 121), GREY = color(0x7f7466).multiplyScalar(1.4), BROWN = color(0x7a4c38).multiplyScalar(1.5);
  const [a, b, c, d] = [[-136.5, -115.8], [-131.95, -115.42], [-131.7, -119.35], [-136.1, -119.9]];
  kit.wall(d, c, 1, roof, all([99, "timber", GREY]));
  kit.wall(d, a, -1, roof, all([99, "timber", GREY]));
  const s = segment(a, b, -1), e = segment(b, c, -1), foot = (f, u) => { const [x, , z] = f.at(u, 0, 0.1); return ground(x, z) - 0.12; }, head = (f, u) => { const [x, , z] = f.at(u, 0, 0); return roof(x, z) - 0.06; };
  // One skin, which is the wall there: lengths of sheet side by side, a line of boards under the roof.
  const skin = (f, u0, u1, rust, seed, drop = 0.16) => {
    corrugated([f.at(u0, foot(f, u0)), f.at(u1, foot(f, u1)), f.at(u1, head(f, u1) - drop), f.at(u0, head(f, u0) - drop)], 0xf4f5ef, { rust, seed });
    facadePanel(f, "timber", u0, u1, head(f, u0) - drop, head(f, u1) - drop, head(f, u0), head(f, u1), color(0x5b4a3c).multiplyScalar(1.3), -0.02);
  };
  skin(s, 0, 0.9, 0.42, 1);
  skin(s, 0.9, 2.32, 0.3, 4);
  skin(s, 3.8, s.len, 0.18, 7);
  skin(e, 0, 1.75, 0.34, 9, 0.42);
  skin(e, 1.75, e.len, 0.22, 12, 0.3);
  facadePanel(s, "timber", 2.32, 3.8, foot(s, 2.32), foot(s, 3.8), head(s, 2.32), head(s, 3.8), color(0x634636).multiplyScalar(1.45));
  const p = s.at(3.3, 0, 0.3), sill = ground(p[0], p[2]) + 0.01;
  setDoor(s, 3.3, sill, 0.87, 1.75, BROWN);
  for (const [y0, y1] of [[0.2, 1.55], [1.55, 0.2]]) beam("timber", s.at(2.94, sill + y0, 0.05), s.at(3.66, sill + y1, 0.05), 0.09, color(0x6d4a3a).multiplyScalar(1.7), false, 0.025);
  for (const f of [s, e]) for (const u of [0, f.len]) beam("timber", f.at(u, foot(f, u), 0), f.at(u, head(f, u), 0), 0.09, GREY);
  // Roof: pale sheets with a square of rust on each between the laps.
  const [nw, ne, se, sw] = [[-136.3, -120.13], [-131.49, -119.54], [-131.75, -115.15], [-136.73, -115.55]], long = 4.9, run = 4.5;
  const over = (q, t, h) => { const [x, z] = [0, 1].map((k) => mix(mix(nw[k], ne[k], t / long), mix(sw[k], se[k], t / long), q / run)); return [x, roof(x, z) + h, z]; };
  const patch = (v, size, from, to) => smooth(from, from + 0.12, v % size) * smooth(to, to - 0.12, v % size);
  rustySheets(over, run, long, { seed: 16, zinc: 0x7b807e, bare: (q, t) => 1 - 0.85 * patch(t, 0.8, 0.12, 0.66) * Math.max(patch(q, 9, 0.35, 1.7), patch(q, 9, 2.35, 4.25)) * (0.55 + 0.45 * Math.sin(t * 5.1 + q)) });
  getBuildingContext().batches.timber.quad(...skyward([over(0.03, 0.03, -0.045), over(0.03, long - 0.03, -0.045), over(run - 0.03, long - 0.03, -0.045), over(run - 0.03, 0.03, -0.045)]).reverse(), GREY, [[0, 0], [long, 0], [long, run], [0, run]]);
  for (const t of [0, long]) plankOf("timber", over(-0.02, t, -0.03), over(run + 0.02, t, -0.03), 0.03, 0.14, GREY);
  for (const q of [0, run]) plankOf("timber", over(q, -0.02, -0.03), over(q, long + 0.02, -0.03), 0.03, 0.12, GREY);
}

export function addCondaminesHouse() {
  const plank = wavedPlank();
  walls();
  roofs();
  balconies(plank);
  terrace(plank);
  fence(plank);
  shed();
  plank.dispose();
}
