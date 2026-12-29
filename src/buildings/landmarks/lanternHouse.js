// House 127 at the bend of the Route du Couvent: lime-washed south front with a landing reached by two stairs, a balcony
// and a pierced gable under a half-hipped roof. Panoramas inScsJ and 2SNm3K (October 2024), aerial panorama DJI_0114
// rectified on the front.
import { color, mix, noise } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { openShutters } from "../facades/helpers.js";
import { flight, houseKit, roofing } from "../houseKit.js";
import { beam, facadePanel, fixtureBox, openGlazing, paneWindow, plank, polygonSurface, segment, setDoor } from "../primitives.js";
import { wallQuad } from "../openings.js";
import { roofHeightAt } from "../roofs.js";
import { squaredRubble } from "../stonework.js";

/** u along the south front from its west end, v out of it, towards the garden. */
const plan = (u, v) => [-72.1 + 0.9956 * u + 0.0941 * v, 68.5 - 0.0941 * u + 0.9956 * v], { side, wall } = houseKit(plan);
const LIME = 0xd9d2c4, STONE = 0xd2c3a6, BOARDS = 0x6e4a37, BROWN = 0x64402f, OLD = 0x84705c, GREY = 0x9f988c;
const WEST = 0.8, EAST = 14.2, LANDING = 48.1, FLOOR = 50.05, OUT = 1.05;

// Roof: ridge, half hip over the front, eaves (LiDAR heights on the edges of the PCRS).
const NORTH = [-65.42, 59.35, 55.62], APEX = [-64.85, 67.1, 55.46], HIP = [[-66.6, 69.5, 54.62], [-62.35, 69.05, 54.72]];
const ROAD = [[-59.35, 58.75, 53.34], [-56.62, 68.18, 52.72]], PASSAGE = [[-72.9, 60.08, 52.28], [-71.7, 69.9, 52.3]];
const SLOPES = [[NORTH, ROAD[0], ROAD[1], HIP[1], APEX], [APEX, HIP[1], HIP[0]], [NORTH, APEX, HIP[0], PASSAGE[1], PASSAGE[0]]];
const ROOF = SLOPES.flatMap((p) => p.slice(1, -1).flatMap((q, k) => [...p[0], ...q, ...p[k + 2]]));

const at = (u, v, y) => { const [x, z] = plan(u, v); return [x, y, z]; };
const yard = (u, v) => ground(...plan(u, v));

/** Old doorway of the road side closed with flat stones, its lime surround still on the wall (mMI_6t, o9W1sf). */
function walledDoor(e, u) {
  const foot = 48.75, spring = 50.1, half = 0.41, lime = color(0xc8b3a2), rise = 0.16;
  const tones = [0xc9b79a, 0xb7a68a, 0xd6c4a4, 0xa99c86, 0xb3795c, 0xbcae95, 0xcbb488, 0xc0b190, 0xad9f84, 0xd2c1a6].map((hex) => color(hex).multiplyScalar(1.1));
  const flip = e.along[1] * e.normal[0] - e.along[0] * e.normal[1] > 0 ? 1 : -1, place = (q, y, out) => e.at(u + flip * (q - half), y, 0.004 + out);
  squaredRubble({ length: 2 * half, low: () => foot, high: spring + 0.06, place, tones, mortar: color(0x94866f), module: [0.13, 0.062], joint: 0.018, proud: 0.03, seed: 127 });
  // Band of lime round them, its outer edge torn.
  const inner = [], outer = [], n = 26, long = spring - foot;
  for (let k = 0; k <= n; k++) {
    const t = k / n, torn = 0.07 + 0.09 * noise(k * 4.1);
    if (t < 0.35) { const y = foot + (long * t) / 0.35; inner.push([u - half, y]); outer.push([u - half - torn, y]); }
    else if (t > 0.65) { const y = foot + (long * (1 - t)) / 0.35; inner.push([u + half, y]); outer.push([u + half + torn, y]); }
    else { const a = Math.PI * (1 - (t - 0.35) / 0.3), [c, s] = [Math.cos(a), Math.sin(a)]; inner.push([u + half * c, spring + rise * s]); outer.push([u + (half + torn) * c, spring + (rise + torn) * s]); }
  }
  for (let k = 0; k < n; k++) {
    wallQuad(e, "roughcast", [[...inner[k], 0.06], [...inner[k + 1], 0.06], [...outer[k + 1], 0.012], [...outer[k], 0.012]], [u, spring, 5], lime);
    wallQuad(e, "roughcast", [[...inner[k], -0.02], [...inner[k + 1], -0.02], [...inner[k + 1], 0.06], [...inner[k], 0.06]], [u, spring - 0.3, 5], lime);
  }
}

/** Pierced boards of the gable: small diamonds in staggered rows, dark behind. */
function claustra(e, u0, u1, low, roof) {
  const { batches } = getBuildingContext(), dark = color(0x120e0b), step = 0.17, r = 0.042;
  for (let row = 0; row < 14; row++) for (let u = u0 + (row % 2) * step * 0.5; u < u1; u += step) {
    const y = low + row * step * 0.62;
    if (y + 0.2 > Math.min(roof(u - 0.1), roof(u + 0.1))) continue;
    const points = [[u - r, y], [u, y - r * 1.25], [u + r, y], [u, y + r * 1.25]].map(([s, h]) => e.at(s, h, 0.012));
    batches.paint.quad(...points, dark);
  }
}

/** Railing between two floor points: pickets, two or three rails, posts at the ends. */
function railing(a, b, shade, { height = 0.95, rails = [0.1, height], picket = 0.035, step = 0.13 } = {}) {
  const e = segment([a[0], a[2]], [b[0], b[2]], 1), n = Math.max(2, Math.round(e.len / step)), floor = (u) => mix(a[1], b[1], u / e.len);
  for (let k = 1; k < n; k++) { const u = (e.len * k) / n; beam("timber", e.at(u, floor(u) + rails[0], 0), e.at(u, floor(u) + height, 0), picket, color(shade).multiplyScalar(0.88 + 0.24 * (((k * 7) % 5) / 4))); }
  for (const h of rails) beam("timber", e.at(0, a[1] + h, 0), e.at(e.len, b[1] + h, 0), 0.065, shade, false, 0.05);
  for (const u of [0, e.len]) beam("timber", e.at(u, floor(u) - 0.08, 0), e.at(u, floor(u) + height + 0.05, 0), 0.075, shade);
}

function walls(roof) {
  const lime = (level) => [level, "plaster", LIME], boards = [99, "timber", BOARDS];
  const levels = (from) => [48, 51.1, 52.95].filter((y) => y < from).map(lime);
  const south = wall([WEST, 0], [EAST, 0], -1, roof, [
    [4.5, [...levels(99), lime(99)]], [6.7, [...levels(51.1), lime(51.1), boards]], [7.8, [...levels(51.1), lime(51.1), boards]],
    [8.1, [...levels(52.95), lime(52.95), boards]], [99, [...levels(52.95), lime(52.95), boards]],
  ]);
  const u = (s) => s - WEST, over = (s) => roof(s + WEST, 0);
  claustra(south, u(5.6), u(12.4), 53.05, over);
  // Two small windows and a door on the landing, the old door under its arch, the window beside the stair.
  for (const s of [3.08, 6.45]) { paneWindow(south, u(s) + 0.12, 49.72, 0.42, 0.75, { columns: 1, frame: BROWN, pane: 0x3b464e }); openShutters(south, u(s) - 0.09, u(s) + 0.33, 49.345, 50.095, BROWN, { sides: "left" }); }
  setDoor(south, u(4.9), LANDING + 0.02, 0.72, 1.76, color(0x7f4632));
  setDoor(south, u(8.88), LANDING + 0.02, 0.72, 1.78, color(BROWN));
  paneWindow(south, u(10.7), 49.12, 0.95, 1.15, { columns: 2, frame: BROWN, pane: 0x8d877a });
  paneWindow(south, u(11.75), 47.02, 0.42, 0.55, { columns: 1, frame: BROWN, pane: 0x2b2a27 });
  // Balcony: a glazed door and a window.
  openGlazing(south, u(8.8), FLOOR + 1.05, 0.66, 1.98, BROWN, true);
  paneWindow(south, u(10.7), 51.48, 0.62, 0.84, { columns: 2, frame: BROWN, pane: 0x4b555b });
  openShutters(south, u(10.39), u(11.01), 51.06, 51.9, BROWN);
  // Over the road, the same bare rubble as the barn next door, a coat of cement at the foot of the corner; blind wall over the passage.
  const east = wall([12.37, -8.07], [EAST, 0], 1, roof, [[6.55, [[99, "stone", STONE]]], [99, [[49.25, "aged", 0xb7ac97], [99, "stone", STONE]]]]);
  paneWindow(east, 0.42, 52.3, 0.5, 0.5, { columns: 1, frame: 0x6b4a3a, pane: 0x2d3336 });
  for (const s of [-1, 1]) fixtureBox(east, "plaster", 0.42 + s * 0.33, 52.3, 0.01, 0.16, 0.82, 0.04, 0xc9bbab);
  for (const s of [-1, 1]) fixtureBox(east, "plaster", 0.42, 52.3 + s * 0.33, 0.01, 0.5, 0.16, 0.04, 0xc9bbab);
  walledDoor(east, 1.75);
  wall([0.58, -8.2], [WEST, 0], -1, roof, [[99, [lime(99)]]]);
  // Gutter of the road side and its pipe down the corner.
  const eave = (x, z, y) => [x, y - 0.14, z];
  beam("zinc", eave(-59.28, 58.75, 53.34), eave(-56.56, 68.15, 52.72), 0.065, 0x9aa3a4, true);
  beam("zinc", eave(-56.6, 67.9, 52.7), at(EAST + 0.03, 0.1, 51.75), 0.045, 0x9aa3a4, true);
  beam("zinc", at(EAST + 0.03, 0.1, 51.75), at(EAST + 0.03, 0.1, 46.7), 0.045, 0x9aa3a4, true);
  beam("paint", at(EAST + 0.03, 0.1, 46.7), at(EAST + 0.03, 0.1, yard(EAST, 0.2) + 0.02), 0.05, 0x5f3b30, true);
}

/** Landing on its storeroom, timber stair on the garden side, stone stair on the road side. */
function landing() {
  const { batches } = getBuildingContext(), aged = batches.aged ? "aged" : "plaster", concrete = color(GREY), [a, b] = [3.5, 9.55];
  const outline = [[a, 0], [b, 0], [b, OUT], [a, OUT]].map(([u, v]) => plan(u, v));
  polygonSurface(outline, batches[aged], concrete, () => LANDING);
  polygonSurface(outline, batches[aged], concrete, () => LANDING - 0.16, true);
  const front = side([a, OUT], [b, OUT], -1), under = LANDING - 0.16, foot = (u) => yard(u, OUT + 0.15) - 0.25;
  facadePanel(front, aged, 0, front.len, under, under, LANDING, LANDING, concrete);
  for (const [u, o] of [[a, -1], [b, 1]]) { const e = side([u, 0], [u, OUT], o); facadePanel(e, aged, 0, OUT, under, under, LANDING, LANDING, concrete); }
  // Piers of the storeroom; the doors hang between them, the bay under the steps of each stair stays open.
  const piers = [[4.75, 5.55], [6.5, 7.15], [8, 8.5], [9.35, b]], doors = [[5.55, 6.5, 0x9a5c38], [7.15, 8, 0x7c4c36]];
  for (const [s, t] of piers) {
    facadePanel(front, aged, s - a, t - a, foot(s), foot(t), under, under, concrete);
    for (const [u, o] of [[s, -1], [t, 1]]) { const e = side([u, OUT - 0.28], [u, OUT], o); facadePanel(e, aged, 0, 0.28, foot(u), foot(u), under, under, concrete); }
  }
  for (const [s, t, shade] of doors) { const middle = (s + t) / 2 - a, sill = foot((s + t) / 2) + 0.26, h = under - sill; fixtureBox(front, "timber", middle, sill + h / 2, -0.1, t - s, h, 0.05, shade); for (const y of [0.2, 0.8]) fixtureBox(front, "timber", middle, sill + h * y, -0.06, t - s - 0.08, 0.1, 0.03, color(shade).multiplyScalar(0.8)); }
  railing(at(a, OUT - 0.05, LANDING), at(b, OUT - 0.05, LANDING), BROWN);
  // Timber stair down to the garden, boarded under its string.
  const low = [1.1, yard(1, 0.55) + 0.02], mid = OUT / 2;
  flight({ from: [...plan(a, mid), LANDING], to: [...plan(low[0], mid), low[1]], width: 0.92, count: 14 }, 0x6b4a39, "timber");
  railing(at(a, OUT - 0.05, LANDING), at(low[0] + 0.1, OUT - 0.05, low[1] + 0.12), BROWN);
  // Stone stair down to the road, with its sloping parapet.
  const end = [12.75, yard(12.9, 0.55) + 0.02], base = yard(b + 1.5, OUT) - 0.4;
  flight({ from: [...plan(b, 0.5), LANDING], to: [...plan(end[0], 0.5), end[1]], width: 1, count: 17, base, flanks: false }, 0xb3aa9a, aged, "timber");
  const line = [[b, LANDING + 0.22], [end[0] - 0.15, end[1] + 0.34]], outer = side([b, OUT + 0.16], [end[0] - 0.15, OUT + 0.16], -1), inner = side([end[0] - 0.15, OUT - 0.04], [b, OUT - 0.04], -1);
  facadePanel(outer, aged, 0, outer.len, base, base, line[0][1], line[1][1], concrete);
  facadePanel(inner, aged, 0, inner.len, line[1][1] - 0.6, line[0][1] - 0.45, line[1][1], line[0][1], concrete);
  polygonSurface([outer.at(0, 0), outer.at(outer.len, 0), inner.at(0, 0), inner.at(inner.len, 0)].map(([x, , z]) => [x, z]), batches[aged], color(0xaaa395), (x, z) => mix(line[0][1], line[1][1], ((x - outer.a[0]) * outer.along[0] + (z - outer.a[1]) * outer.along[1]) / outer.len));
  for (const [u, y, o] of [[b, line[0][1], -1], [end[0] - 0.15, line[1][1], 1]]) { const e = side([u, OUT - 0.04], [u, OUT + 0.16], o); facadePanel(e, aged, 0, 0.2, base, base, y, y, concrete); }
}

/** Balcony of the upper floor on three long joists, grey pickets between three rails. */
function balcony() {
  const [a, b, v] = [8.3, 12.7, OUT], shade = 0x8f8577, n = Math.round((b - a) / 0.2);
  for (let k = 0; k < n; k++) { const u = mix(a, b, (k + 0.5) / n); plank("timber", at(u, 0.02, FLOOR - 0.02), at(u, v, FLOOR - 0.02), (b - a) / n - 0.012, 0.035, color(OLD).multiplyScalar(0.8 + 0.35 * (((k * 5) % 7) / 6))); }
  for (const u of [a + 0.35, (a + b) / 2, b - 0.35]) beam("timber", at(u, 0, FLOOR - 0.13), at(u, v - 0.06, FLOOR - 0.13), 0.16, 0x6a5446, false, 0.18);
  beam("timber", at(a, v - 0.08, FLOOR - 0.09), at(b, v - 0.08, FLOOR - 0.09), 0.08, 0x6a5446, false, 0.1);
  const look = { height: 0.98, rails: [0.12, 0.72, 0.98], picket: 0.028, step: 0.15 }, d = v - 0.05;
  railing(at(a + 0.04, d, FLOOR), at(b - 0.04, d, FLOOR), shade, look);
  railing(at(a + 0.04, 0.05, FLOOR), at(a + 0.04, d, FLOOR), shade, look);
  railing(at(b - 0.04, d, FLOOR), at(b - 0.04, 0.05, FLOOR), shade, look);
}

export function addLanternHouse() {
  walls((u, v) => roofHeightAt(ROOF, ...plan(u, v)) ?? 52);
  const hip = SLOPES[1], uv = ([x, y, z], _i, piece) => {
    const u = (x + 72.1) * 0.9956 - (z - 68.5) * 0.0941, v = (x + 72.1) * 0.0941 + (z - 68.5) * 0.9956;
    // The seams run down each slope.
    return piece.every((q) => hip.some((h) => h[0] === q[0] && h[1] === q[2])) ? [u * 0.28, v * 0.25 + y * 0.14] : [v * 0.28, u * 0.25 + y * 0.14];
  };
  const level = (x, z) => SLOPES.flat().find((p) => p[0] === x && p[1] === z)[2];
  roofing(SLOPES.map((p) => [p, level, "zinc", 0xa9b2b5]), uv, { fascia: 0x8d9698, timber: 0x6b4634 });
  landing();
  balcony();
}
