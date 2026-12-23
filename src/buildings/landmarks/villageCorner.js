// House 40, no. 476 of the road at Le Villard: rough render under a hipped roof of folded sheet, a loggia cut in its
// north-east corner. Roof planes fitted on the IGN LiDAR HD (2 cm); walls, doors and rails measured on seven panoramas
// (DcE6HI, iWeUCX, 6ZpM35, X1r5UQ, eUdkw1, Wg7TZo, 08j6eR, October 2024) solved together on its corners, to 10 cm.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { TERRACE } from "../../world/villageCorner.js";
import { getBuildingContext } from "../context.js";
import { floweringPlant } from "../flowerBeds.js";
import { roofing } from "../houseKit.js";
import { headOf, pierceWall, wallQuad } from "../openings.js";
import { beam, box, facadePanel, fixtureBox, plank, polygonSurface, profile, segment } from "../primitives.js";
import { signBoard } from "../signBoards.js";
import { castSlab } from "../trough.js";

/** Corners of the walls: the loggia lies between NE, IN and NP. */
const NW = [-97.51, 275.41], NE = [-90.6, 274.88], IN = [-90.21, 277.69], NP = [-88.75, 277.79], SE = [-88.47, 281.68], SW = [-97.38, 283.05];
/** Corners of the eaves, and both ends of the ridge. */
const EAVES = { nw: [-98.3, 275.18], ne: [-88.5, 273.98], se: [-87.65, 282.0], sw: [-98.2, 283.45] }, APEX = [-93.28, 277.91], RIDGE = [-93.0, 282.75];
const PLANES = {
  east: (x, z) => -0.5201 * x + 0.0455 * z - 68.0536,
  west: (x, z) => 0.555 * x - 0.0127 * z + 48.4031,
  north: (x, z) => 0.1093 * x + 0.8103 * z - 221.8912,
};
const roofAt = (x, z) => Math.min(PLANES.east(x, z), PLANES.west(x, z), PLANES.north(x, z));
const PLATE = -9.92, BALCONY = -12.72, CEILING = -9.64;
const ROUGH = color(0xc9bda9), SMOOTH = color(0xd3cabb), REVEAL = color(0xd9d2c4), CREAM = 0xd2c9b6, SHUTTER = 0xb57a50, OAK = 0x7a5344, PALE = 0xa58a72, BEAM = 0x7d5a48, RED = 0x84463d, WHITE = 0xcbc7bb, HOOK = 0x6b6a64;

const plan = (x, z) => [x, z], world = (x, z, y) => [x, y, z];
const jitter = (k, wide = 0.2) => 1 - wide / 2 + wide * (((k * 7 + 3) % 11) / 10);

/** Plank of any outline [u, y] with four corners, from depth `back` to depth `front`. */
function slab(e, points, back, front, shade) {
  const { timber } = getBuildingContext().batches, square = [[0, 0], [1, 0], [1, 1], [0, 1]], turn = e.along[0] * e.normal[1] - e.along[1] * e.normal[0] > 0;
  const quad = (list) => timber.quad(...(turn ? list : list.slice().reverse()), shade, square);
  quad(points.map(([u, y]) => e.at(u, y, front)));
  for (let k = 0; k < 4; k++) { const [p, q] = [points[k], points[(k + 1) % 4]]; quad([e.at(...p, back), e.at(...q, back), e.at(...q, front), e.at(...p, front)]); }
}

/** Leaf of upright planks from `a` to `b`, cut to the arch it closes, two battens across, pintles on the side of the window. */
function leaf(e, a, b, foot, top, shade, { rise = 0, hinge = 1 } = {}) {
  const w = b - a, n = Math.max(4, Math.round(w / 0.115)), head = (u) => top - rise * ((2 * (u - a)) / w - 1) ** 2;
  for (let k = 0; k < n; k++) {
    const [p, q] = [a + (w * k) / n + 0.003, a + (w * (k + 1)) / n - 0.003], tone = color(shade).multiplyScalar(jitter(k + Math.round(a * 9)));
    if (!rise) { fixtureBox(e, "timber", (p + q) / 2, (foot + top) / 2, 0.055, q - p, top - foot, 0.032, tone); continue; }
    slab(e, [[p, foot], [q, foot], [q, head(q)], [p, head(p)]], 0.039, 0.071, tone);
  }
  const spring = top - rise - 0.09;
  for (const y of [foot + 0.13, spring]) {
    fixtureBox(e, "timber", (a + b) / 2, y, 0.082, w - 0.03, 0.095, 0.024, color(shade).multiplyScalar(0.92));
    fixtureBox(e, "paint", hinge > 0 ? b - 0.06 : a + 0.06, y, 0.099, 0.16, 0.035, 0.008, 0x3a342f);
  }
  fixtureBox(e, "paint", (a + b) / 2, mix(foot, top, 0.5), 0.077, 0.14, 0.03, 0.012, 0x3a342f);
}

/** Casement with small panes at the back of its opening; under an arch the frame stays square and render fills the rest. */
function casement(e, hole, { columns = 2, rows = 3, shade = WHITE, pane = 0x3f484d } = {}) {
  const d = 0.03 - hole.depth, bar = 0.055, { u0, u1, y0 } = hole, top = hole.arch ? hole.y1 - hole.rise : hole.y1, u = (u0 + u1) / 2, y = (y0 + top) / 2, w = u1 - u0, h = top - y0;
  if (hole.arch) {
    const head = headOf(hole);
    for (let i = 1; i < head.length; i++) wallQuad(e, "plaster", [[head[i - 1][0], top], [head[i][0], top], head[i], head[i - 1]].map((p) => [...p, 0.02 - hole.depth]), [u, y, 1], REVEAL);
  }
  fixtureBox(e, "glass", u, y, d - 0.02, w - 0.04, h - 0.04, 0.012, pane);
  for (const s of [-1, 1]) {
    fixtureBox(e, "paint", u + (s * (w - bar)) / 2, y, d, bar, h, 0.05, shade);
    fixtureBox(e, "paint", u, y + (s * (h - bar)) / 2, d, w - 2 * bar, bar, 0.05, shade);
  }
  for (let k = 1; k < columns; k++) fixtureBox(e, "paint", u - w / 2 + bar + ((w - 2 * bar) * k) / columns, y, d + 0.003, 0.062, h - 2 * bar, 0.05, shade);
  for (let k = 1; k < rows; k++) fixtureBox(e, "paint", u, y0 + bar + ((h - 2 * bar) * k) / rows, d - 0.004, w - 2 * bar, 0.026, 0.036, shade);
}

/** Lane front: four small windows under flat arches, each with the one shutter that closes it. */
function lane() {
  const e = segment(NW, SW, -1), foot = (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; };
  const joint = (u) => -14.5 - 0.055 * u + 0.05 * Math.sin(u * 2.3), hole = (u0, u1, y0, y1, rise) => ({ u0, u1, y0, y1, depth: 0.2, reveal: REVEAL, ...(rise && { arch: "flat", rise }) });
  const high = [hole(1.68, 2.3, -11.82, -10.7), hole(4.52, 5.14, -11.92, -10.7, 0.12)], low = [hole(2.14, 2.82, -14.02, -12.8, 0.14), hole(3.77, 4.62, -14.03, -12.93, 0.14)];
  const vent = { u0: 1.88, u1: 2.16, y0: -15.5, y1: -15.06, depth: 0.3, reveal: color(0x6d675d) };
  pierceWall(e, "roughcast", { low: foot, high: joint, openings: [vent], shade: SMOOTH });
  pierceWall(e, "roughcast", { low: joint, high: PLATE, openings: [...high, ...low], shade: ROUGH });
  wallQuad(e, "paint", [[vent.u0, vent.y0], [vent.u1, vent.y0], [vent.u1, vent.y1], [vent.u0, vent.y1]].map((p) => [...p, -vent.depth]), [2, -15.2, 1], color(0x24211f));
  for (const k of [1, 2]) fixtureBox(e, "paint", mix(vent.u0, vent.u1, k / 3), -15.28, -0.08, 0.018, 0.44, 0.018, 0x3a3531);
  for (const o of [...high, ...low]) casement(e, o);
  const closing = (o, side, shade) => { const w = o.u1 - o.u0, a = side < 0 ? o.u0 - 0.03 - w : o.u1 + 0.03; leaf(e, a, a + w, o.y0, o.y1, shade, { rise: o.rise, hinge: -side }); };
  closing(high[0], -1, 0xa06c4c);
  closing(high[1], 1, 0xb07a68);
  closing(low[0], -1, 0xae7546);
  closing(low[1], 1, SHUTTER);
  // Meter box, cable duct from the eave.
  fixtureBox(e, "paint", 3.5, -15.45, 0.055, 0.27, 0.42, 0.11, 0xc9c8c0);
  const duct = [[3.34, PLATE], [3.35, -12.6], [3.33, -12.78], [3.25, -12.93]];
  for (let k = 1; k < duct.length; k++) beam("paint", e.at(...duct[k - 1], 0.02), e.at(...duct[k], 0.02), 0.016, 0xa39c90, true);
  for (const y of [-10.7, -11.5, -12.3]) fixtureBox(e, "paint", 3.345, y, 0.018, 0.05, 0.03, 0.045, 0x4a4844);
  return e;
}

/** Front on the road: one wide low window, the joint of the two renders over it. */
function road() {
  const e = segment(NW, NE, 1), at = (u) => e.len - u, foot = (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.25; };
  const joint = (u) => -12.55 - 0.03 * at(u) + 0.025 * Math.sin(u * 3.1), hole = { u0: at(4.0), u1: at(2.68), y0: -13.81, y1: -13.18, depth: 0.16, reveal: REVEAL };
  pierceWall(e, "roughcast", { low: foot, high: joint, openings: [hole], shade: SMOOTH });
  pierceWall(e, "roughcast", { low: joint, high: PLATE, shade: ROUGH });
  casement(e, hole, { columns: 1, rows: 1, shade: 0xc9c2b2, pane: 0x4b5257 });
  const half = (hole.u1 - hole.u0) / 2;
  leaf(e, hole.u0 - 0.03 - half, hole.u0 - 0.03, hole.y0, hole.y1, 0x94603f, { hinge: 1 });
  leaf(e, hole.u1 + 0.03, hole.u1 + 0.03 + half, hole.y0, hole.y1, 0x94603f, { hinge: -1 });
  signBoard("noParking", e, hole.u1 + 0.03 + half / 2, -13.5, 0.106, { scale: 0.5 });
  signBoard("number470", e, at(0.15), -13.58, 0.02);
  fixtureBox(e, "paint", at(5.33), -13.04, 0.008, 0.15, 0.09, 0.02, 0x2a2624);
  return e;
}

/** Door of boards framed in a wall: `glazed` has two panes over a panel, `panels` two tall panels over a low one. */
function door(e, a, b, foot, top, { glazed = false, panels = false, shade = CREAM } = {}) {
  const w = b - a, u = (a + b) / 2, h = top - foot, dark = color(shade).multiplyScalar(0.72), rail = (y, tall, d = 0.05) => fixtureBox(e, "paint", u, foot + y, d, w - 0.12, tall, 0.03, shade);
  for (const s of [-1, 1]) fixtureBox(e, "paint", u + s * (w / 2 - 0.03), foot + h / 2, 0.04, 0.06, h, 0.09, color(shade).multiplyScalar(0.94));
  fixtureBox(e, "paint", u, top - 0.03, 0.04, w - 0.12, 0.06, 0.09, color(shade).multiplyScalar(0.94));
  const inner = w - 0.12, low = 0.02, high = h - 0.06;
  fixtureBox(e, "paint", u, foot + (glazed ? 0.55 : (low + high) / 2), 0.022, inner, glazed ? 1.06 : high - low, 0.03, dark);
  for (const v of [-1, 1]) fixtureBox(e, "paint", u + v * (inner / 2 - 0.05), foot + (low + high) / 2, 0.05, 0.1, high - low, 0.03, shade);
  rail(0.1, 0.16);
  rail(high - 0.05, 0.1);
  const lock = glazed ? 1.1 : panels ? 0.72 : 0.95;
  rail(lock, 0.13);
  fixtureBox(e, "paint", u, foot + (lock + high) / 2, 0.05, 0.07, high - lock - 0.12, 0.03, shade);
  if (glazed) fixtureBox(e, "glass", u, foot + (lock + high) / 2, 0.03, inner - 0.18, high - lock - 0.16, 0.02, 0x424a4e);
  else for (const s of [-1, 1]) fixtureBox(e, "paint", u + (s * (inner - 0.13)) / 4, foot + (lock + high) / 2, 0.036, inner / 2 - 0.19, high - lock - 0.24, 0.024, shade);
  fixtureBox(e, "paint", u, foot + (0.18 + lock) / 2, 0.036, inner - 0.27, lock - 0.34, 0.024, shade);
  fixtureBox(e, "paint", u + (glazed ? -1 : 1) * (inner / 2 - 0.05), foot + 1.0, 0.075, 0.035, 0.15, 0.02, 0x5d5348);
}

/** Bay of a rail between two points: square bars nailed on two rails under a broad hand rail. */
function bay(a, b, foot, top, wood, hand, spacing = 0.155) {
  const e = segment(a, b, 1), n = Math.max(2, Math.round(e.len / spacing)), at = (u, y) => e.at(u, y, 0);
  beam("timber", at(0, foot + 0.12), at(e.len, foot + 0.12), 0.045, wood, false, 0.07);
  beam("timber", at(0, top - 0.02), at(e.len, top - 0.02), 0.095, hand, false, 0.05);
  for (let k = 0; k < n; k++) fixtureBox(e, "timber", (e.len * (k + 0.5)) / n, (foot + top) / 2 + 0.035, 0, 0.042, top - foot - 0.2, 0.034, color(wood).multiplyScalar(jitter(k, 0.26)));
}

/** Post with a pointed head. */
function post([x, z], foot, top, wood, wide = 0.1, yaw = 0.12) {
  box("timber", x, (foot + top) / 2, z, wide, top - foot, wide, yaw, wood);
  profile(x, top, z, [[wide * 0.72, 0], [wide * 0.72, 0.012], [0, 0.055]], yaw + Math.PI / 4, "timber", wood, 4);
}

function loggia() {
  const { batches } = getBuildingContext(), recess = segment(NE, IN, 1), nook = segment(IN, NP, 1), foot = (e) => (u) => { const [x, , z] = e.at(u, 0, 0.1); return ground(x, z) - 0.3; };
  const flight = { u0: 0.77, u1: 1.13, y0: -13.62, y1: -13.1, depth: 0.22, reveal: REVEAL };
  pierceWall(recess, "roughcast", { low: foot(recess), high: BALCONY - 0.02, openings: [flight], shade: SMOOTH });
  pierceWall(recess, "roughcast", { low: () => BALCONY - 0.02, high: CEILING + 0.02, shade: ROUGH });
  casement(recess, flight, { columns: 1, rows: 1, shade: 0x8d8577, pane: 0x343a3e });
  for (const k of [1, 2, 3]) fixtureBox(recess, "paint", mix(flight.u0, flight.u1, k / 4), -13.36, -0.03, 0.016, 0.52, 0.016, 0x2f2c2a);
  for (const y of [-13.48, -13.24]) fixtureBox(recess, "paint", 0.95, y, -0.03, 0.36, 0.014, 0.014, 0x2f2c2a);
  pierceWall(nook, "roughcast", { low: foot(nook), high: BALCONY - 0.02, shade: SMOOTH });
  pierceWall(nook, "roughcast", { low: () => BALCONY - 0.02, high: -10.38, shade: ROUGH });
  // Old boards close the top of the back wall, up to the ceiling.
  facadePanel(nook, "roughcast", 1.22, nook.len, -10.38, -10.38, CEILING + 0.02, CEILING + 0.02, ROUGH);
  for (let k = 0; k < 8; k++) facadePanel(nook, "timber", 0.1525 * k, 0.1525 * (k + 1), -10.38, -10.38, CEILING + 0.02, CEILING + 0.02, color(0x6b5145).multiplyScalar(jitter(k, 0.3)));
  door(nook, 0.1, 0.98, TERRACE, -13.24, { panels: true });
  door(nook, 0.07, 0.98, BALCONY, -11.0, { panels: true });
  door(recess, 1.79, 2.62, TERRACE, -13.13, { glazed: true, shade: 0xdedbd2 });
  door(recess, 1.88, 2.7, BALCONY, -10.88, { shade: 0xc6c8c2 });

  // Terrace: a slab level with the road; the cellar is open under its southern half.
  const slab = [[-90.62, 274.62], [-89.12, 274.5], [-88.67, 277.78], NP, IN, NE];
  castSlab(world, slab, () => TERRACE, TERRACE - 0.17, 0xb5ab9b, 3);
  const outer = segment([-89.18, 274.58], [-88.93, 276.42], 1), end = segment([-90.6, 274.7], [-89.18, 274.58], 1);
  for (const e of [outer, end]) facadePanel(e, "roughcast", 0, e.len, foot(e)(0), foot(e)(e.len), TERRACE - 0.16, TERRACE - 0.16, SMOOTH);
  const jamb = segment([-88.93, 276.42], [-89.2, 276.46], 1);
  facadePanel(jamb, "roughcast", 0, jamb.len, -17, -17, TERRACE - 0.16, TERRACE - 0.16, SMOOTH);

  // Rail of the terrace; its gate is on the side of the road, against the house.
  const top = TERRACE + 1.06, wood = 0x8b6450, corner = [-89.17, 274.65], gate = [-89.6, 274.69], hung = [-90.5, 274.76], mid = [-88.95, 276.2], last = [-88.76, 277.7];
  for (const p of [corner, gate, hung, mid, last]) post(p, TERRACE - 0.1, top + 0.03, wood);
  const short = (a, b, d) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = d / l; return [[mix(a[0], b[0], t), mix(a[1], b[1], t)], [mix(b[0], a[0], t), mix(b[1], a[1], t)]]; };
  bay(...short(corner, mid, 0.05), TERRACE, top, wood, PALE);
  bay(...short(mid, last, 0.05), TERRACE, top, wood, PALE);
  bay(...short(gate, corner, 0.05), TERRACE, top, wood, PALE);
  bay(...short(hung, gate, 0.065), TERRACE - 0.02, top - 0.03, OAK, OAK);
  const latch = segment(gate, corner, 1);
  fixtureBox(latch, "paint", latch.len / 2, TERRACE + 0.86, 0.12, 0.3, 0.34, 0.15, 0x34302e);
  fixtureBox(latch, "paint", latch.len / 2, TERRACE + 0.97, 0.198, 0.22, 0.03, 0.006, 0x8a8780);

  // Balcony: boards on three red joists that come out of the back wall.
  const floor = [[-90.52, 275.42], [-89.3, 275.32], [-88.98, 277.78], IN], under = floor.map(([x, z]) => [x, z]);
  polygonSurface(floor, batches.timber, color(0x86655a), () => BALCONY);
  polygonSurface(under, batches.timber, color(0x7d4a40), () => BALCONY - 0.045, true);
  const front = segment(floor[1], floor[2], 1), north = segment(floor[0], floor[1], 1);
  for (const e of [front, north]) facadePanel(e, "timber", 0, e.len, BALCONY - 0.045, BALCONY - 0.045, BALCONY, BALCONY, color(0x7d5a4c));
  for (const [t, over] of [[0.045, 0.05], [0.53, 0.05], [0.95, 0.02]]) {
    const a = [mix(NE[0], IN[0], mix(0.2, 1, t)), mix(NE[1], IN[1], mix(0.2, 1, t))], b = [mix(floor[1][0], floor[2][0], t) + over, mix(floor[1][1], floor[2][1], t)];
    beam("timber", [a[0], BALCONY - 0.135, a[1]], [b[0], BALCONY - 0.135, b[1]], 0.14, RED, false, 0.18);
  }
  const rail = BALCONY + 1.0, posts = [[-90.43, 275.5], [-89.37, 275.41], [-89.06, 277.72]];
  for (const p of posts) post(p, BALCONY - 0.12, rail + 0.04, OAK, 0.095);
  bay(...short(posts[0], posts[1], 0.048), BALCONY, rail, OAK, OAK);
  bay(...short(posts[1], posts[2], 0.048), BALCONY, rail, OAK, OAK);

  // Lantern under the balcony.
  const [lx, lz] = [-89.93, 275.95];
  beam("paint", [lx, BALCONY - 0.05, lz], [lx, -12.98, lz], 0.007, 0x2c2927, true);
  profile(lx, -13.27, lz, [[0.02, 0], [0.045, 0.02], [0.05, 0.03]], 0.4, "paint", 0x2c2927, 6);
  profile(lx, -13.24, lz, [[0.05, 0], [0.082, 0.17]], 0.4, "glass", 0x9aa0a0, 6);
  profile(lx, -13.07, lz, [[0.1, 0], [0.05, 0.055], [0.012, 0.075], [0.004, 0.11]], 0.4, "paint", 0x2c2927, 6);
  // Ladder to the loft.
  const lean = (s, t) => recess.at(1.38 + s * 0.17, mix(BALCONY, -10.36, t), mix(0.62, 0.05, t));
  for (const s of [-1, 1]) beam("timber", lean(s, 0), lean(s, 1), 0.035, 0x7d5347, false, 0.075);
  for (let k = 1; k < 9; k++) beam("timber", lean(-1, k / 9 + 0.03), lean(1, k / 9 + 0.03), 0.028, 0x8a6a58);

  // Ceiling of red boards on two trimmers; raking struts carry them.
  const J = [-89.44, 274.57], hatch = 2.0;
  const cover = [[NE[0], 274.5], [-89.36, 274.42], [NP[0] + 0.12, NP[1]], IN, NE];
  polygonSurface(cover, batches.timber, color(0x9a5244).multiplyScalar(1.7), () => CEILING, true);
  polygonSurface(cover, batches.timber, color(0x5b4438), () => CEILING + 0.03);
  const [hx, hz] = recess.at(hatch, 0, 0.42).filter((_, i) => i !== 1);
  box("timber", hx, CEILING - 0.012, hz, 0.62, 0.02, 0.72, 0.14, 0x4b332b);
  const tie = CEILING - 0.12;
  beam("timber", [NE[0] - 0.1, tie, 274.66], [J[0] + 0.16, tie, J[1]], 0.17, BEAM, false, 0.22);
  beam("timber", [J[0], tie - 0.01, J[1] - 0.12], [NP[0] - 0.02, tie - 0.01, NP[1] + 0.03], 0.17, BEAM, false, 0.22);
  beam("timber", [-90.53, -11.24, 274.8], [-89.6, tie - 0.1, 274.62], 0.12, 0xb08a72, false, 0.14);
  beam("timber", [-88.86, -11.5, 277.76], [-89.15, tie - 0.1, 276.35], 0.12, 0x94705c, false, 0.14);
}

/** The part that stands forward, and the back against house 41. */
function forward() {
  const e = segment(NP, SE, 1), foot = (u) => { const [x, , z] = e.at(u, 0, 0.15); return ground(x, z) - 0.3; };
  const holes = [[-11.75, -10.6], [-14.4, -13.07]].map(([y0, y1]) => ({ u0: 1.45, u1: 2.12, y0, y1, arch: "flat", rise: 0.13, depth: 0.2, reveal: REVEAL }));
  pierceWall(e, "roughcast", { low: foot, high: PLATE, openings: holes, shade: ROUGH });
  for (const o of holes) {
    casement(e, o, { shade: CREAM });
    leaf(e, o.u0 - 0.7, o.u0 - 0.03, o.y0, o.y1, o.y0 > -12 ? 0xb57a56 : 0xa87350, { rise: o.rise });
  }
  const back = segment(SW, SE, -1);
  for (let k = 0; k < 9; k++) {
    const [a, b] = [(back.len * k) / 9, (back.len * (k + 1)) / 9], y = [a, b].map((u) => { const [x, , z] = back.at(u, 0, 0); return [ground(x, z) - 0.3, roofAt(x, z) - 0.1]; });
    facadePanel(back, "roughcast", a, b, y[0][0], y[1][0], y[0][1], y[1][1], ROUGH);
  }
  return e;
}

/** Wall plate, rafters and purlin ends under the eaves, dark boards between them and the roof. */
function carpentry(walls) {
  const wood = (k) => color(BEAM).multiplyScalar(jitter(k, 0.24));
  for (const [e, from, to] of walls) {
    beam("timber", e.at(from, PLATE + 0.09, -0.02), e.at(to, PLATE + 0.09, -0.02), 0.2, BEAM, false, 0.18);
    const n = Math.max(1, Math.round((to - from) / 1.1)), y = (u) => { const [x, , z] = e.at(u, 0, -0.03); return roofAt(x, z) - 0.1; };
    for (let k = 0; k < n; k++) { const [a, b] = [mix(from, to, k / n), mix(from, to, (k + 1) / n)]; facadePanel(e, "timber", a, b, PLATE + 0.17, PLATE + 0.17, y(a), y(b), color(0x54402f), -0.03); }
  }
  const rafters = (a, b, count, into) => {
    for (let k = 0; k <= count; k++) {
      const t = 0.02 + (0.96 * k) / count, [x, z] = [mix(a[0], b[0], t), mix(a[1], b[1], t)], low = (d) => { const p = [x + into[0] * d, z + into[1] * d]; return [p[0], roofAt(...p) - 0.19, p[1]]; };
      beam("timber", low(0.06), low(1.15), 0.09, wood(k), false, 0.12);
    }
  };
  rafters(EAVES.nw, EAVES.ne, 13, [0.12, 0.993]);
  rafters(EAVES.nw, EAVES.sw, 11, [1, 0]);
  rafters(EAVES.ne, EAVES.se, 11, [-0.994, 0.1]);
  // Heads of three purlins over the lane.
  const lane = walls[0][0];
  for (const [u, wide, out] of [[2.1, 0.24, 0.42], [2.72, 0.2, 0.5], [4.62, 0.17, 0.3]]) beam("timber", lane.at(u, PLATE + 0.08, -0.05), lane.at(u, PLATE + 0.08, out), wide, wood(Math.round(u * 7)), false, 0.17);
}

function roof() {
  const { nw, ne, se, sw } = EAVES, sheet = 0xb4c0c8, sides = [["west", [nw, APEX, RIDGE, sw], [0.01, 1]], ["east", [APEX, ne, se, RIDGE], [0.09, 0.996]], ["north", [nw, ne, APEX], [0.993, -0.121]]];
  // The seams run down each slope: a point takes the axes of the slope its triangle lies on.
  const uv = ([x, , z], _i, three) => {
    const c = three.reduce((s, p) => [s[0] + p[0] / three.length, s[1] + p[2] / three.length], [0, 0]);
    const [name, , [ax, az]] = sides.reduce((best, s) => (PLANES[s[0]](...c) < PLANES[best[0]](...c) ? s : best));
    return [(x * ax + z * az) * 0.28, (name === "north" ? z : x) * 0.33];
  };
  roofing(sides.map(([name, outline]) => [outline, PLANES[name], "slate", sheet]), uv, { fascia: 0x59636a, timber: 0x6a4a3a, overhang: false });
  // Folded caps on the ridge and both hips.
  const cap = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = 0.06 / l, y = (p) => roofAt(...p) + 0.012, p = (s) => plan(mix(a[0], b[0], s), mix(a[1], b[1], s)); plank("paint", [p(t)[0], y(p(t)), p(t)[1]], [p(1 - t)[0], y(p(1 - t)), p(1 - t)[1]], 0.12, 0.025, 0x87939a); };
  cap(APEX, RIDGE);
  cap(nw, APEX);
  cap(ne, APEX);
  // Snow hooks: small crosses, two rows on the road side, two on each long slope.
  const cross = (x, z, [dx, dz]) => {
    const at = (s, d, lift = 0.05) => { const p = [x + dx * s - dz * d, z + dz * s + dx * d]; return [p[0], roofAt(...p) + lift, p[1]]; };
    beam("paint", at(0, -0.17), at(0, 0.17), 0.035, HOOK, false, 0.022);
    for (const d of [-0.05, 0.07]) beam("paint", at(-0.13, d, 0.075), at(0.13, d, 0.075), 0.02, HOOK, false, 0.035);
    for (const d of [-0.12, 0.12]) beam("paint", at(0, d, 0), at(0, d, 0.05), 0.02, HOOK);
  };
  const row = (a, b, count, into, d, axis) => { for (let k = 0; k < count; k++) { const t = (k + 0.5) / count; cross(mix(a[0], b[0], t) + into[0] * d, mix(a[1], b[1], t) + into[1] * d, axis); } };
  const inward = (a, b, s) => [mix(a[0], b[0], s), mix(a[1], b[1], s)];
  row(inward(nw, ne, 0.12), inward(nw, ne, 0.88), 5, [0.12, 0.993], 0.85, [0.993, -0.121]);
  row(inward(nw, ne, 0.4), inward(nw, ne, 0.6), 2, [0.12, 0.993], 2.1, [0.993, -0.121]);
  for (const [a, b, into] of [[nw, sw, [1, 0]], [ne, se, [-0.994, 0.1]]]) {
    row(inward(a, b, 0.14), b, 7, into, 0.9, [0.05, 0.998]);
    row(inward(a, b, 0.36), b, 5, into, 2.5, [0.05, 0.998]);
  }
  // Half-round gutter on three sides; its pipe goes back to the lane wall and down.
  const tube = 0x7f898c, lip = ([x, z], out) => [x + out[0], roofAt(x, z) - 0.1, z + out[1]];
  beam("paint", lip(nw, [-0.06, -0.06]), lip(ne, [0.06, -0.06]), 0.062, tube, true);
  beam("paint", lip(nw, [-0.06, -0.06]), lip(sw, [-0.06, 0]), 0.062, tube, true);
  beam("paint", lip(ne, [0.06, -0.06]), lip(se, [0.06, 0]), 0.062, tube, true);
  const e = segment(NW, SW, -1), high = e.at(0.24, -10.45, 0.07), [x, , z] = high, turn = [-98.34, -9.86, 275.55], floor = ground(x, z);
  beam("paint", turn, high, 0.04, tube, true);
  beam("paint", high, [x, floor - 0.05, z], 0.04, tube, true);
  for (const y of [-11.0, -12.9, -14.6]) beam("paint", [x, y, z], [x, y - 0.05, z], 0.05, 0x868e90, true);
  // Chimney with its lid on four posts, television aerial against it.
  const [cx, cz] = [-93.95, 278.65], lid = -5.52, foot = -7.75, tone = color(0xb3a794);
  box("plaster", cx, (foot + lid - 0.3) / 2, cz, 0.95, lid - 0.3 - foot, 0.88, 0.1, tone);
  box("paint", cx, lid - 0.19, cz, 0.6, 0.22, 0.54, 0.1, 0x2b2927);
  for (const i of [-1, 1]) for (const j of [-1, 1]) box("plaster", cx + i * 0.4, lid - 0.19, cz + j * 0.36, 0.13, 0.24, 0.13, 0.1, tone);
  box("plaster", cx, lid - 0.035, cz, 1.08, 0.07, 1.0, 0.1, color(0x9a9284));
  const mast = [cx + 0.52, cz + 0.2];
  beam("paint", [mast[0], roofAt(...mast) + 0.4, mast[1]], [mast[0], -4.1, mast[1]], 0.018, 0x8d9496, true);
  beam("paint", [mast[0] - 0.55, -4.25, mast[1] + 0.2], [mast[0] + 0.5, -4.25, mast[1] - 0.18], 0.01, 0x9aa1a3, true);
  for (let k = 0; k < 7; k++) { const s = mix(-0.5, 0.46, k / 6), r = 0.2 - 0.015 * k; beam("paint", [mast[0] + s - r * 0.34, -4.25, mast[1] - s * 0.36 - r * 0.94], [mast[0] + s + r * 0.34, -4.25, mast[1] - s * 0.36 + r * 0.94], 0.006, 0x9aa1a3, true); }
}

/** Weeds at the foot of the wall and against the terrace, dry in October. */
function weeds() {
  const green = [0x5f6b3a, 0x6f7a45, 0x4d5a33, 0x7d7f4c], dry = [0xa58d62, 0x8d7850, 0xb39c72, 0x77693f];
  for (const [k, [x, z, high, wide, tones]] of [
    [-96.6, 275.1, 0.34, 0.24, green], [-96.1, 275.08, 0.22, 0.2, green], [-95.3, 275.02, 0.16, 0.18, green], [-93.6, 274.9, 0.26, 0.12, dry], [-93.0, 274.86, 0.12, 0.2, green],
    [-91.2, 274.7, 0.5, 0.16, dry], [-89.0, 274.35, 0.8, 0.26, dry], [-88.8, 274.8, 0.95, 0.3, dry], [-88.7, 275.4, 0.7, 0.28, dry], [-88.5, 276.2, 0.55, 0.3, green],
  ].entries()) floweringPlant(x, z, high, wide, [0x8f7f5a], { heads: tones === dry ? 7 : 0, size: 0.02, core: false, leaves: Math.round(30 + wide * 170), seed: 60 + k, foliage: tones });
}

export function addVillageCorner() {
  const west = lane(), north = road(), east = forward();
  loggia();
  weeds();
  carpentry([[west, 0, west.len], [north, 0, north.len], [east, 0, east.len]]);
  roof();
}
