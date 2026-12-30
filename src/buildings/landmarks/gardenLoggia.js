// Garden side of the double house 78 (its long wall and the loggia of BD TOPO 216586909 beside it, under the same roof): old cream render patched with white,
// red-brown boards under the eave, louvred shutters, a balcony of waved boards under a boarded storey. Panoramas WUeMuJDJ and vAi1NJyB, October 2024, cast on
// the plane of the wall (10 cm between the two); what stands behind the trees and the foot of the loggia are completed by logic.
import { color, mix } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { lappedBoards, sawnShape, scallops, teeth } from "../chaletJoinery.js";
import { getBuildingContext } from "../context.js";
import { pierceWall } from "../openings.js";
import { plankDoor } from "../planSides.js";
import { beam, fixtureBox, object, sawnBoard, segment } from "../primitives.js";
import { skyward } from "../roofFittings.js";
import { sash } from "./crossedFarm.js";

const START = [118.9, -9.3], END = [121, -13], LOGGIA = 3.55, FLOOR = 68.55, HANG = 70.1, EAVE = 72.3;
const tone = (hex, k) => color(hex).multiplyScalar(k), BOARDS = tone(0xa05a38, 2.15), SHUTTER = tone(0xb8623a, 2.3), FRAME = tone(0xb86a3c, 2.2), DARK = tone(0x5c3a2a, 1.6), GUARD = tone(0xc0683e, 2.2);
const CREAM = tone(0xeadcbc, 2.3), WHITE = tone(0xf4f0e6, 2.3), CEMENT = tone(0xb8b2a2, 1.7), RUBBLE = tone(0xc8bfa8, 1.6);

/** Edge from a to b, seen from the garden. */
const garden = (a, b) => [1, -1].map((way) => segment(a, b, way)).find((e) => e.normal[0] > 0);
const side = (edge) => ({ e: edge, map: (t) => t, point: (t, y, d) => edge.at(t, y, d), put: (mat, t, y, d, w, h, depth, shade) => fixtureBox(edge, mat, t, y, d, w, h, depth, shade) });
const soil = (edge, t, d) => { const [x, , z] = edge.at(t, 0, d); return ground(x, z); };

/** Bands of the loggia's footprint: its open front and the walls against the house are drawn here. */
export function gardenLoggiaWalls(edge, i) {
  if (i) return [{ to: 99, bands: [[99, null]] }];
  return [{ to: 99, bands: [[HANG, "masonry", RUBBLE], [99, "timber", BOARDS]] }];
}

/** Louvres in its upper half, a panel below. */
function shutter(f, a, b, y0, y1) {
  const m = (a + b) / 2, w = b - a, h = y1 - y0, half = mix(y0, y1, 0.42), n = Math.round((y1 - half - 0.14) / 0.055);
  f.put("timber", m, (y0 + y1) / 2, 0.035, w, h, 0.018, SHUTTER.clone().multiplyScalar(0.72));
  for (const x of [a + 0.035, b - 0.035]) f.put("timber", x, (y0 + y1) / 2, 0.052, 0.07, h, 0.022, SHUTTER);
  for (const [y, t] of [[y0 + 0.05, 0.1], [half, 0.08], [y1 - 0.035, 0.07]]) f.put("timber", m, y, 0.052, w - 0.14, t, 0.021, SHUTTER);
  for (let k = 0; k < n; k++) f.put("timber", m, half + 0.07 + ((k + 0.5) * (y1 - half - 0.14)) / n, 0.05, w - 0.14, 0.03, 0.016, SHUTTER);
}

/** The long wall: `edge` runs towards the road, the places are counted from the road. */
function wall(edge) {
  const f = side(edge), l = edge.len, at = (t0, t1, y0, y1) => ({ a: l - t1, b: l - t0, y0, y1, depth: 0.2 });
  const small = at(2.62, 3.4, 69.27, 70.64), upper = at(5.34, 6.1, 69.36, 70.56), lower = at(5.4, 6.1, 66.95, 68.2);
  const openings = [small, upper, lower].map((h) => ({ u0: h.a, u1: h.b, y0: h.y0, y1: h.y1, depth: h.depth, reveal: h === small ? CEMENT : WHITE }));
  // Fresh white down the row of windows, bare cement round the small one, stains elsewhere.
  const tint = (u, y) => {
    const t = l - u, fresh = Math.max(0, Math.min(1, 1.6 - Math.abs(t - 5.8 + 0.25 * Math.sin(y * 3.1)) / 0.85)), grey = Math.max(0, Math.min(1, 2.2 - Math.abs(t - 3) / 0.4)) * Math.max(0, Math.min(1, (y - 68.9) * 2.5));
    return CREAM.clone().multiplyScalar(0.95 + 0.08 * Math.sin(t * 2.3 + 1.7 * Math.sin(y * 1.9))).lerp(WHITE, 0.9 * fresh).lerp(CEMENT, 0.8 * grey);
  };
  pierceWall(edge, "aged", { from: 0, to: l, low: (u) => soil(edge, u, 0.15) - 0.35, high: 70.8, openings, shade: CREAM, tint });
  for (const h of [small, upper, lower]) sash(f, h, h === lower ? 2 : 1, { shade: FRAME });
  for (const h of [upper, lower]) for (const s of [-1, 1]) { const hinge = s < 0 ? h.a - 0.03 : h.b + 0.03, far = hinge + s * 0.45; shutter(f, Math.min(hinge, far), Math.max(hinge, far), h.y0 - 0.02, h.y1 + 0.04); }
  lappedBoards(f, 0, l, 70.74, () => EAVE, BOARDS, { pitch: 0.15, lap: false, wear: true, batch: "timber" });
}

/** Board of the balcony, waved like a flame from its foot to its rounded head. */
const flame = () => sawnBoard(sawnShape([
  [-0.28, -0.5], [0.12, -0.5], [0.36, -0.44], [0.42, -0.34], [0.3, -0.2], [0.12, -0.06], [0.08, 0.08], [0.2, 0.22], [0.42, 0.34], [0.46, 0.43], [0.2, 0.5],
  [-0.2, 0.5], [-0.42, 0.43], [-0.4, 0.33], [-0.24, 0.22], [-0.4, 0.08], [-0.42, -0.06], [-0.24, -0.2], [-0.12, -0.32], [-0.3, -0.42],
]));

/** Void of two storeys behind the balcony; boards hang above it from the eave. */
function loggia() {
  const { timber, aged } = getBuildingContext().batches, e = garden(START, END), f = side(e), deep = -1.45;
  const inner = garden(...[0, LOGGIA].map((t) => { const [x, , z] = e.at(t, 0, deep); return [x, z]; })), g = side(inner);
  const pane = { a: 0.35, b: 1.4, y0: 70.62, y1: 71.42, depth: 0.12 };
  lappedBoards(f, 0, LOGGIA, HANG, () => EAVE, BOARDS, { pitch: 0.15, lap: false, wear: true, holes: [pane], batch: "timber" });
  sash(f, { ...pane, depth: 0.04 }, 1, { shade: FRAME });
  const door = { a: 1.75, b: 2.6, y0: FLOOR + 0.02, y1: 69.98, depth: 0.11 }, cellar = { a: 1.2, b: 2.15, y0: soil(e, 1.6, deep + 0.2), y1: 0, depth: 0.11 };
  cellar.y1 = cellar.y0 + 1.95;
  const open = (h) => ({ u0: h.a, u1: h.b, y0: h.y0, y1: h.y1, depth: h.depth, reveal: CEMENT, solid: true });
  pierceWall(inner, "aged", { from: 0, to: LOGGIA, low: () => FLOOR - 0.05, high: HANG + 0.1, openings: [open(door)], shade: CREAM });
  pierceWall(inner, "masonry", { from: 0, to: LOGGIA, low: (u) => Math.min(cellar.y0, soil(inner, u, 0.2)) - 0.35, high: FLOOR - 0.05, openings: [open(cellar)], shade: RUBBLE });
  for (const h of [door, cellar]) plankDoor(g, h, h === door ? FRAME : DARK, 7);
  // Pier of rubble at the end, with its cheek towards the loggia; the storey of boards goes on above it.
  const cheek = (y0, y1) => aged.quad(...[[LOGGIA, y0, deep], [LOGGIA, y0, 0], [LOGGIA, y1, 0], [LOGGIA, y1, deep]].map((p) => e.at(...p)), CREAM, [[0, y0 * 0.38], [0.55, y0 * 0.38], [0.55, y1 * 0.38], [0, y1 * 0.38]]);
  cheek(soil(e, LOGGIA, -0.7) - 0.4, HANG + 0.1);
  pierceWall(e, "masonry", { from: LOGGIA, to: e.len, low: (u) => soil(e, u, 0.15) - 0.35, high: HANG, shade: RUBBLE });
  lappedBoards(f, LOGGIA, e.len, HANG, () => EAVE, BOARDS, { pitch: 0.15, lap: false, wear: true, batch: "timber" });
  // Floor, its joists and its waved edge; ceiling under the boards.
  const sheet = (y) => [[0, y, deep], [LOGGIA, y, deep], [LOGGIA, y, 0.1], [0, y, 0.1]].map((p) => e.at(...p)), uv = [[0, 0], [0, LOGGIA], [1.55, LOGGIA], [1.55, 0]];
  timber.quad(...skyward(sheet(FLOOR)), DARK, uv);
  timber.quad(...skyward(sheet(FLOOR - 0.16)).reverse(), DARK, uv);
  timber.quad(...skyward(sheet(HANG + 0.02).map((p, k) => (k > 1 ? e.at(k === 2 ? LOGGIA : 0, HANG + 0.02, -0.01) : p))).reverse(), tone(0xb89a78, 1.5), uv);
  f.put("timber", LOGGIA / 2, FLOOR - 0.08, 0.1, LOGGIA + 0.1, 0.16, 0.05, DARK);
  for (let k = 0; k < 5; k++) beam("timber", e.at(0.2 + k * 0.78, FLOOR - 0.24, deep), e.at(0.2 + k * 0.78, FLOOR - 0.24, 0.04), 0.1, DARK, false, 0.15);
  // Guard: waved boards hung on two rails, their feet in front of the edge of the floor.
  const board = flame(), count = 22, step = (LOGGIA - 0.2) / count;
  for (let k = 0; k < count; k++) { const [x, , z] = e.at(0.1 + step * (k + 0.5), 0, 0.15); object(board, "timber", x, FLOOR + 0.42, z, step * 1.12, 0.92, 0.026, e.yaw, GUARD.clone().multiplyScalar(0.82 + 0.36 * (((k * 7) % 11) / 10))); }
  for (const h of [0.16, 0.74]) beam("timber", e.at(0.02, FLOOR + h, 0.11), e.at(LOGGIA - 0.02, FLOOR + h, 0.11), 0.05, DARK, false, 0.09);
  const saw = teeth();
  scallops(saw, e.at(0, HANG + 0.02, 0.055), e.at(LOGGIA, HANG + 0.02, 0.055), 0.13, BOARDS);
  scallops(saw, e.at(0, FLOOR - 0.14, 0.14), e.at(LOGGIA, FLOOR - 0.14, 0.14), 0.14, DARK);
  for (const t of [0.07, LOGGIA - 0.07]) beam("timber", e.at(t, FLOOR, 0.02), e.at(t, HANG, 0.02), 0.13, DARK);
  beam("timber", e.at(LOGGIA - 0.12, 69.5, 0.03), e.at(LOGGIA - 0.75, HANG, 0.03), 0.1, DARK, false, 0.1);
  saw.dispose();
  board.dispose();
}

/** `edge`: long wall of 78 on the garden. */
export function addGardenLoggia(edge) {
  wall(edge);
  loggia();
}
