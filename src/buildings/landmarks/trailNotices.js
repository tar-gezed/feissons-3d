// Notice board of Le Villard at the crossroads of the D89B: painted panel cut to a point, two boards laid flat over it for a roof, round post
// that rises behind them with the red arrow of the trail and the name of the hamlet. Read on the panoramas J7e8LR and R4YwA- (October 2024).
import { color } from "../../core/utils.js";
import { ground } from "../../world/grids.js";
import { getBuildingContext } from "../context.js";
import { beam, fixtureBox, object } from "../primitives.js";
import { signBoard, signFace } from "../signBoards.js";
import { shape } from "./carvedPieces.js";

/** Half width of the panel, height of its sides and of its point; thickness, overhang of the roof boards, their back and front edges. */
const HALF = 0.52, SIDE = 0.36, POINT = 0.61, THICK = 0.036, OVER = 0.07, BACK = -0.028, FRONT = 0.115, RISE = (POINT - SIDE) / HALF;
const panel = shape([[-0.5, -0.5], [0.5, -0.5], [0.5, SIDE / POINT - 0.5], [0, 0.5], [-0.5, SIDE / POINT - 0.5]]);
/** Sheets of paper: name, centre and top from the middle of the foot of the panel, width, height, tilt, order. */
const SHEETS = [["noticeLetter", -0.285, 0.44, 0.21, 0.32, 0.012, 1], ["noticePhotos", -0.005, 0.5, 0.215, 0.315, -0.01, 1], ["noticeList", 0.235, 0.378, 0.21, 0.32, 0.035, 1], ["noticeBlue", -0.1, 0.208, 0.225, 0.32, 0.004, 2]];

/** Two boards that meet on the ridge in one mitred joint, broad face to the sky. */
function boardRoof(at, middle, low) {
  const { timber } = getBuildingContext().batches, top = color(0xa8967c).multiplyScalar(1.2), under = color(0x7d6b56), edge = color(0xb39a78).multiplyScalar(1.15), fall = Math.hypot(1, RISE), full = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const s of [-1, 1]) {
    // In section: ridge and eave, under and over; the eave is cut square to the board.
    const reach = HALF + OVER, dx = (THICK * RISE) / fall, dy = THICK / fall, p = (x, y, d) => at(middle + s * x, low + POINT + y, d);
    const [a, b, c, d] = [[0, 0.002], [reach, 0.002 - reach * RISE], [reach + dx, 0.002 - reach * RISE + dy], [0, 0.002 + THICK * fall]];
    const face = (q, tone) => timber.quad(...(s > 0 ? q.reverse() : q), tone, s > 0 ? [full[3], full[2], full[1], full[0]] : full);
    face([p(...d, BACK), p(...d, FRONT), p(...c, FRONT), p(...c, BACK)], top);
    face([p(...a, FRONT), p(...a, BACK), p(...b, BACK), p(...b, FRONT)], under);
    face([p(...d, FRONT), p(...a, FRONT), p(...b, FRONT), p(...c, FRONT)], edge);
    face([p(...a, BACK), p(...d, BACK), p(...c, BACK), p(...b, BACK)], edge);
    face([p(...c, FRONT), p(...b, FRONT), p(...b, BACK), p(...c, BACK)], edge);
  }
}

/** On the edge `e`, whose normal looks at the road. */
export function trailNotices(e, middle) {
  const [x, , z] = e.at(middle, 0, 0), foot = ground(x, z), low = foot + 0.55, reader = Math.sign(e.normal[1] * e.along[0] - e.normal[0] * e.along[1]) || 1, { batches } = getBuildingContext();
  beam("timber", e.at(middle, foot - 0.3, -0.08), e.at(middle, foot + 1.79, -0.08), 0.048, color(0x9a917c).multiplyScalar(1.25), true);
  object(panel, "paint", ...e.at(middle, low + POINT / 2, -0.015), 2 * HALF, POINT, 0.024, e.yaw, 0x5a3426);
  boardRoof(e.at, middle, low);
  for (const [name, u, top, wide, high, tilt, order] of SHEETS) {
    const corner = (s, t) => e.at(middle + reader * (u + (s * wide) / 2 - t * high * tilt), low + top - t * high + (s * wide * tilt) / 2, 0.002 + order * 0.0035), ring = [corner(-1, 1), corner(1, 1), corner(1, 0), corner(-1, 0)];
    signFace(name, ring);
    // Back of the sheet that hangs under the panel.
    if (order > 1) { const [a, b, c, d] = ring.map((q) => [q[0] - 0.001 * e.normal[0], q[1], q[2] - 0.001 * e.normal[1]]), tone = color(0xaeb8c8); batches.paint.tri(a, c, b, tone, [[0, 0], [1, 1], [1, 0]]); batches.paint.tri(a, d, c, tone, [[0, 0], [0, 1], [1, 1]]); }
  }
  // Clear of the ridge, flat against the post.
  signBoard("chevronRight", e, middle, foot + 1.44, -0.026, { thick: 0.004, rear: 0x8f9596, scale: 0.92 });
  fixtureBox(e, "timber", middle, foot + 1.68, -0.02, 0.51, 0.12, 0.024, color(0x8c7a60).multiplyScalar(1.3));
  signBoard("leVillard", e, middle, foot + 1.68, -0.006);
}
